import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, getClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';

// Get available products from branch stock for quick billing
export const getQuickBillProducts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Determine branch_id
    let targetBranchId: number;
    if (req.user?.role === 'branch_admin' || req.user?.role === 'user') {
      if (!req.user.branch_id) {
        throw new AppError('User is not assigned to a branch', 400);
      }
      targetBranchId = req.user.branch_id;
    } else {
      const { branch_id } = (req as any).query;
      if (!branch_id) {
        throw new AppError('Branch ID is required', 400);
      }
      targetBranchId = parseInt(branch_id as string);
    }

    // Get all products available in branch stock
    const result = await query(
      `SELECT 
        bss.id,
        bss.branch_id,
        bss.sweet_id,
        bss.current_stock,
        bss.last_updated,
        fg.name as sweet_name,
        fg.unit_price,
        fg.reorder_level,
        b.name as branch_name
      FROM BranchSweetsStock bss
      JOIN FinishedGoods fg ON bss.sweet_id = fg.sweet_id
      JOIN Branches b ON bss.branch_id = b.branch_id
      WHERE bss.branch_id = $1 AND bss.current_stock > 0
      ORDER BY fg.name ASC`,
      [targetBranchId]
    );

    const products = result.rows.map(row => ({
      id: row.id,
      branch_id: row.branch_id,
      sweet_id: row.sweet_id,
      name: row.sweet_name,
      unit_price: parseFloat(row.unit_price),
      available_stock: parseFloat(row.current_stock),
      reorder_level: parseFloat(row.reorder_level),
      last_updated: row.last_updated,
      is_low_stock: parseFloat(row.current_stock) <= parseFloat(row.reorder_level),
      branch_name: row.branch_name,
    }));

    res.json(products);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create quick bill/sale
export const createQuickBill = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await getClient();
  
  try {
    const { customer_name, customer_phone, customer_location, items } = req.body;

    if (!req.user) {
      throw new AppError('User not authenticated', 401);
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new AppError('Items are required', 400);
    }

    await client.query('BEGIN');

    // Determine branch_id
    let targetBranchId: number;
    if (req.user.role === 'branch_admin' || req.user.role === 'user') {
      if (!req.user.branch_id) {
        throw new AppError('User is not assigned to a branch', 400);
      }
      targetBranchId = req.user.branch_id;
    } else {
      throw new AppError('Only branch users can create quick bills', 403);
    }

    // Validate branch exists and is active
    const branchResult = await client.query(
      'SELECT * FROM Branches WHERE branch_id = $1',
      [targetBranchId]
    );

    if (branchResult.rows.length === 0) {
      throw new AppError('Branch not found', 404);
    }

    if (branchResult.rows[0].status !== 'active') {
      throw new AppError('Cannot create bill for inactive branch', 400);
    }

    // Validate items and check stock availability
    let totalAmount = 0;
    const orderItems: any[] = [];
    const insufficientStockItems: any[] = [];
    const stockNotifications: any[] = [];

    for (const item of items) {
      const { sweet_id, quantity } = item;

      if (!sweet_id || !quantity || quantity <= 0) {
        throw new AppError('Invalid item: sweet_id and quantity are required', 400);
      }

      // Get sweet details - IMPORTANT: Always fetch fresh prices from database
      const sweetResult = await client.query(
        'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
        [sweet_id]
      );

      if (sweetResult.rows.length === 0) {
        throw new AppError(`Sweet with ID ${sweet_id} not found`, 404);
      }

      const sweet = sweetResult.rows[0];
      // Always use database price, never trust client-provided prices

      // Check branch stock
      const branchStockResult = await client.query(
        'SELECT * FROM BranchSweetsStock WHERE branch_id = $1 AND sweet_id = $2',
        [targetBranchId, sweet_id]
      );

      const availableStock = branchStockResult.rows.length > 0 
        ? parseFloat(branchStockResult.rows[0].current_stock) 
        : 0;

      if (availableStock < parseFloat(quantity)) {
        // Insufficient stock - add to notification list
        insufficientStockItems.push({
          sweet_id,
          sweet_name: sweet.name,
          requested_quantity: parseFloat(quantity),
          available_stock: availableStock,
          shortfall: parseFloat(quantity) - availableStock,
        });

        // If partially available, use what's available
        // Calculate using fresh database price
        if (availableStock > 0) {
          const currentUnitPrice = parseFloat(sweet.unit_price);
          const itemTotal = availableStock * currentUnitPrice;
          totalAmount += itemTotal;

          orderItems.push({
            sweet_id: item.sweet_id,
            quantity: availableStock,
            unit_price: sweet.unit_price,
            total: itemTotal,
            partial: true,
            requested: parseFloat(quantity),
          });
        }
      } else {
        // Sufficient stock available - calculate using fresh database price
        const currentUnitPrice = parseFloat(sweet.unit_price);
        const itemTotal = parseFloat(quantity) * currentUnitPrice;
        totalAmount += itemTotal;

        orderItems.push({
          sweet_id: item.sweet_id,
          quantity: parseFloat(quantity),
          unit_price: sweet.unit_price,
          total: itemTotal,
          partial: false,
        });
      }
    }

    // If no items can be fulfilled, inform kitchen admin
    if (orderItems.length === 0 && insufficientStockItems.length > 0) {
      await client.query('ROLLBACK');
      
      // Create notification for kitchen admin
      await notifyKitchenAdmin(targetBranchId, insufficientStockItems, req.user.user_id);

      res.status(400).json({
        error: 'Insufficient stock for all items',
        insufficient_stock: insufficientStockItems,
        message: 'Kitchen admin has been notified about stock requirements',
      });
      return;
    }

    // Create order with status 'completed' for quick bill (includes phone and location)
    const orderResult = await client.query(
      `INSERT INTO Orders (branch_id, customer_name, customer_phone, customer_location, status, total_amount, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        targetBranchId,
        customer_name || 'Walk-in Customer',
        customer_phone || null,
        customer_location || null,
        'completed',
        totalAmount,
        req.user.user_id
      ]
    );

    const newOrder = orderResult.rows[0];

    // Create order items
    const createdItems = await Promise.all(
      orderItems.map(async (item) => {
        const itemResult = await client.query(
          `INSERT INTO OrderItems (order_id, sweet_id, quantity, unit_price, total)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [newOrder.order_id, item.sweet_id, item.quantity, item.unit_price, item.total]
        );

        const itemRow = itemResult.rows[0];
        
        // Get sweet details
        const sweetResult = await client.query(
          'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
          [item.sweet_id]
        );

        return {
          ...itemRow,
          FinishedGoods: sweetResult.rows[0],
          partial_fulfillment: item.partial || false,
          requested_quantity: item.requested || item.quantity,
        };
      })
    );

    // Update branch stock (decrease for fulfilled items)
    for (const item of orderItems) {
      await client.query(
        `UPDATE BranchSweetsStock 
         SET current_stock = current_stock - $1, last_updated = CURRENT_TIMESTAMP
         WHERE branch_id = $2 AND sweet_id = $3`,
        [item.quantity, targetBranchId, item.sweet_id]
      );
    }

    // If there are insufficient stock items, notify kitchen admin
    if (insufficientStockItems.length > 0) {
      await notifyKitchenAdmin(targetBranchId, insufficientStockItems, req.user.user_id);
    }

    await client.query('COMMIT');

    // Fetch full order with joins
    const fullOrderResult = await query(
      `SELECT o.*, b.name as branch_name, u.name as user_name, u.email as user_email
       FROM Orders o
       JOIN Branches b ON o.branch_id = b.branch_id
       JOIN Users u ON o.created_by = u.user_id
       WHERE o.order_id = $1`,
      [newOrder.order_id]
    );

    const response: any = {
      ...newOrder,
      Branches: {
        branch_id: targetBranchId,
        name: fullOrderResult.rows[0].branch_name,
      },
      Users: {
        user_id: req.user.user_id,
        name: fullOrderResult.rows[0].user_name,
        email: fullOrderResult.rows[0].user_email,
      },
      OrderItems: createdItems,
    };

    // Include insufficient stock info if any
    if (insufficientStockItems.length > 0) {
      response.warnings = {
        insufficient_stock: insufficientStockItems,
        message: 'Some items had insufficient stock. Kitchen admin has been notified.',
      };
    }

    res.status(201).json(response);
  } catch (error) {
    await client.query('ROLLBACK');
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

// Get bill history - all quick bills (completed orders)
export const getBillHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { branch_id, start_date, end_date } = (req as any).query;

    // Determine branch filtering based on user role
    // branch_admin and user: only see their branch bills
    // super_admin and kitchen_admin: see all bills (can filter by branch_id if provided)
    let targetBranchId: number | undefined;
    if (req.user?.role === 'branch_admin' || req.user?.role === 'user') {
      if (!req.user.branch_id) {
        throw new AppError('User is not assigned to a branch', 400);
      }
      targetBranchId = req.user.branch_id;
    } else if (req.user?.role === 'super_admin' || req.user?.role === 'kitchen_admin') {
      // Super admin and kitchen admin can see all bills, or filter by branch_id if provided
      if (branch_id) {
        targetBranchId = parseInt(branch_id as string);
      }
    } else if (branch_id) {
      targetBranchId = parseInt(branch_id as string);
    }

    let sql = `
      SELECT o.*, b.branch_id, b.name as branch_name, u.user_id, u.name as user_name, u.email as user_email
      FROM Orders o
      JOIN Branches b ON o.branch_id = b.branch_id
      JOIN Users u ON o.created_by = u.user_id
      WHERE o.status = 'completed'
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (targetBranchId) {
      sql += ` AND o.branch_id = $${paramCount}`;
      params.push(targetBranchId);
      paramCount += 1;
    }
    if (start_date && end_date) {
      sql += ` AND o.created_at >= $${paramCount} AND o.created_at <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }

    sql += ' ORDER BY o.created_at DESC';

    const billsResult = await query(sql, params);
    const bills = billsResult.rows;

    // Optimize: Fetch all order items in a single query instead of N queries
    if (bills.length === 0) {
      res.json([]);
      return;
    }

    // Get all order IDs
    const orderIds = bills.map(bill => bill.order_id);

    // Fetch all order items in one query using IN clause
    const itemsResult = await query(
      `SELECT oi.*, fg.sweet_id, fg.name as sweet_name, fg.unit_price
       FROM OrderItems oi
       JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
       WHERE oi.order_id = ANY($1::int[])`,
      [orderIds]
    );

    // Group items by order_id
    const itemsByOrderId = itemsResult.rows.reduce((acc: any, item) => {
      if (!acc[item.order_id]) {
        acc[item.order_id] = [];
      }
      acc[item.order_id].push({
        ...item,
        FinishedGoods: {
          sweet_id: item.sweet_id,
          name: item.sweet_name,
          unit_price: item.unit_price,
        },
      });
      return acc;
    }, {});

    // Combine bills with their items
    const billsWithItems = bills.map(bill => ({
      ...bill,
      bill_id: bill.order_id, // Alias for clarity
      is_quick_bill: true, // Flag to identify quick bills
      Branches: {
        branch_id: bill.branch_id,
        name: bill.branch_name,
      },
      Users: {
        user_id: bill.user_id,
        name: bill.user_name,
        email: bill.user_email,
      },
      OrderItems: itemsByOrderId[bill.order_id] || [],
    }));

    res.json(billsWithItems);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Helper function to notify kitchen admin about stock requirements
async function notifyKitchenAdmin(
  branchId: number,
  insufficientItems: any[],
  requestedBy: number
): Promise<void> {
  try {
    // Get branch details
    const branchResult = await query(
      'SELECT name FROM Branches WHERE branch_id = $1',
      [branchId]
    );

    const branchName = branchResult.rows.length > 0 ? branchResult.rows[0].name : `Branch ${branchId}`;

    // Get user who requested
    const userResult = await query(
      'SELECT name, email FROM Users WHERE user_id = $1',
      [requestedBy]
    );

    const userName = userResult.rows.length > 0 ? userResult.rows[0].name : 'Unknown User';

    // Get all kitchen admins
    const kitchenAdminsResult = await query(
      "SELECT user_id, name, email FROM Users WHERE role = 'kitchen_admin' AND status = 'active'"
    );

    // Create notification log (we can extend this to email/notification system later)
    // For now, we'll log it - you can extend this to send emails or create notifications table
    const notificationMessage = {
      type: 'stock_requirement',
      branch_id: branchId,
      branch_name: branchName,
      requested_by: userName,
      requested_by_id: requestedBy,
      timestamp: new Date().toISOString(),
      items: insufficientItems.map(item => ({
        sweet_id: item.sweet_id,
        sweet_name: item.sweet_name,
        requested_quantity: item.requested_quantity,
        available_stock: item.available_stock,
        shortfall: item.shortfall,
      })),
      message: `Branch ${branchName} requires stock for ${insufficientItems.length} item(s)`,
    };

    // Log notification (you can extend this to create a notifications table or send emails)
    console.log('📧 Kitchen Admin Notification:', JSON.stringify(notificationMessage, null, 2));
    console.log(`   Notifying ${kitchenAdminsResult.rows.length} kitchen admin(s)`);

    // TODO: In future, you can:
    // 1. Create a notifications table and store this
    // 2. Send email to kitchen admins
    // 3. Create a real-time notification system
  } catch (error) {
    console.error('Error notifying kitchen admin:', error);
    // Don't throw - notification failure shouldn't break the order
  }
}

