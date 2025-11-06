import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, getClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { sendWhatsAppMessage, formatOrderConfirmationMessage, formatOrderUpdateMessage } from '../utils/whatsapp';

export const getOrders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { branch_id, status, start_date, end_date, include_completed } = (req as any).query;

    // Determine branch filtering based on user role
    // branch_admin and user: only see their branch orders
    // super_admin and kitchen_admin: see all orders (can filter by branch_id if provided)
    let targetBranchId: number | undefined;
    if (req.user?.role === 'branch_admin' || req.user?.role === 'user') {
      if (!req.user.branch_id) {
        throw new AppError('User is not assigned to a branch', 400);
      }
      targetBranchId = req.user.branch_id;
    } else if (req.user?.role === 'super_admin' || req.user?.role === 'kitchen_admin') {
      // Super admin and kitchen admin can see all orders, or filter by branch_id if provided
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
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    // Exclude completed orders (quick bills) by default, unless explicitly requested
    // Quick bills are stored with status='completed' and should be viewed in bill history
    if (include_completed !== 'true') {
      sql += ` AND o.status != 'completed'`;
    }

    if (targetBranchId) {
      sql += ` AND o.branch_id = $${paramCount}`;
      params.push(targetBranchId);
      paramCount += 1;
    }
    if (status) {
      sql += ` AND o.status = $${paramCount}`;
      params.push(status as string);
      paramCount += 1;
    }
    if (start_date && end_date) {
      sql += ` AND o.created_at >= $${paramCount} AND o.created_at <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }

    sql += ' ORDER BY o.created_at DESC';

    const ordersResult = await query(sql, params);
    const orders = ordersResult.rows;

    // Fetch order items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const itemsResult = await query(
          `SELECT oi.*, fg.sweet_id, fg.name as sweet_name
           FROM OrderItems oi
           JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
           WHERE oi.order_id = $1`,
          [order.order_id]
        );

        return {
          ...order,
          is_quick_bill: false, // Regular orders are not quick bills
          Branches: {
            branch_id: order.branch_id,
            name: order.branch_name,
          },
          Users: {
            user_id: order.user_id,
            name: order.user_name,
            email: order.user_email,
          },
          OrderItems: itemsResult.rows.map(item => ({
            ...item,
            FinishedGoods: {
              sweet_id: item.sweet_id,
              name: item.sweet_name,
            },
          })),
        };
      })
    );

    res.json(ordersWithItems);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const orderResult = await query(
      `SELECT o.*, b.*, u.name as user_name, u.email as user_email
       FROM Orders o
       JOIN Branches b ON o.branch_id = b.branch_id
       JOIN Users u ON o.created_by = u.user_id
       WHERE o.order_id = $1`,
      [parseInt(id)]
    );

    if (orderResult.rows.length === 0) {
      throw new AppError('Order not found', 404);
    }

    const order = orderResult.rows[0];

    // Check access permissions
    if (
      (req.user?.role === 'branch_admin' || req.user?.role === 'user') &&
      order.branch_id !== req.user?.branch_id
    ) {
      throw new AppError('Access denied', 403);
    }

    // Fetch order items
    const itemsResult = await query(
      `SELECT oi.*, fg.*
       FROM OrderItems oi
       JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
       WHERE oi.order_id = $1`,
      [parseInt(id)]
    );

    res.json({
      ...order,
      Users: {
        name: order.user_name,
        email: order.user_email,
      },
      OrderItems: itemsResult.rows,
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await getClient();
  
  try {
    const { branch_id, customer_name, customer_phone, customer_location, status, items } = req.body;

    if (!req.user) {
      throw new AppError('User not authenticated', 401);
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
      if (!branch_id) {
        throw new AppError('Branch ID is required', 400);
      }
      targetBranchId = branch_id;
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
      throw new AppError('Cannot create order for inactive branch', 400);
    }

    // Validate items and check stock
    // IMPORTANT: Always fetch fresh prices from database - never trust client prices
    let totalAmount = 0;
    const orderItems: any[] = [];

    for (const item of items) {
      // Fetch current price from database (real-time)
      const sweetResult = await client.query(
        'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
        [item.sweet_id]
      );

      if (sweetResult.rows.length === 0) {
        throw new AppError(`Sweet with ID ${item.sweet_id} not found`, 404);
      }

      const sweet = sweetResult.rows[0];

      // Check branch stock
      const branchStockResult = await client.query(
        'SELECT * FROM BranchSweetsStock WHERE branch_id = $1 AND sweet_id = $2',
        [targetBranchId, item.sweet_id]
      );

      if (branchStockResult.rows.length === 0 || parseFloat(branchStockResult.rows[0].current_stock) < parseFloat(item.quantity)) {
        throw new AppError(`Insufficient stock for ${sweet.name}`, 400);
      }

      // Calculate price using fresh database price (never use client-provided price)
      const currentUnitPrice = parseFloat(sweet.unit_price);
      const itemTotal = parseFloat(item.quantity) * currentUnitPrice;
      totalAmount += itemTotal;

      orderItems.push({
        sweet_id: item.sweet_id,
        quantity: item.quantity,
        unit_price: sweet.unit_price,
        total: itemTotal,
      });
    }

    // Create order with phone and location
    const orderResult = await client.query(
      `INSERT INTO Orders (branch_id, customer_name, customer_phone, customer_location, status, total_amount, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [targetBranchId, customer_name, customer_phone || null, customer_location || null, status || 'pending', totalAmount, req.user.user_id]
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
        };
      })
    );

    // Update branch stock
    for (const item of items) {
      await client.query(
        `UPDATE BranchSweetsStock 
         SET current_stock = current_stock - $1, last_updated = CURRENT_TIMESTAMP
         WHERE branch_id = $2 AND sweet_id = $3`,
        [item.quantity, targetBranchId, item.sweet_id]
      );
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

    const orderResponse = {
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

    // Send WhatsApp message to customer if phone number is provided
    if (customer_phone) {
      try {
        const message = formatOrderConfirmationMessage(orderResponse);
        await sendWhatsAppMessage({
          to: customer_phone,
          message,
          orderId: newOrder.order_id,
          orderDetails: orderResponse,
        });
        console.log(`✅ WhatsApp confirmation sent to ${customer_name} (${customer_phone})`);
      } catch (whatsappError) {
        // Don't fail the order creation if WhatsApp fails
        console.error('⚠️ Failed to send WhatsApp message (order still created):', whatsappError);
      }
    }

    res.status(201).json(orderResponse);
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

export const updateOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, customer_name, customer_phone, customer_location } = req.body;

    const orderResult = await query(
      'SELECT * FROM Orders WHERE order_id = $1',
      [parseInt(id)]
    );

    if (orderResult.rows.length === 0) {
      throw new AppError('Order not found', 404);
    }

    const order = orderResult.rows[0];
    const oldStatus = order.status;

    // Check access permissions
    if (
      (req.user?.role === 'branch_admin' || req.user?.role === 'user') &&
      order.branch_id !== req.user?.branch_id
    ) {
      throw new AppError('Access denied', 403);
    }

    // Build dynamic update query for all fields that can be updated
    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (status !== undefined) {
      updates.push(`status = $${paramCount++}`);
      params.push(status);
    }
    if (customer_name !== undefined) {
      updates.push(`customer_name = $${paramCount++}`);
      params.push(customer_name);
    }
    if (customer_phone !== undefined) {
      updates.push(`customer_phone = $${paramCount++}`);
      params.push(customer_phone || null);
    }
    if (customer_location !== undefined) {
      updates.push(`customer_location = $${paramCount++}`);
      params.push(customer_location || null);
    }

    if (updates.length === 0) {
      throw new AppError('No fields to update', 400);
    }

    params.push(parseInt(id));
    const updatedResult = await query(
      `UPDATE Orders SET ${updates.join(', ')} WHERE order_id = $${paramCount} RETURNING *`,
      params
    );

    // Fetch order items and branch info
    const itemsResult = await query(
      `SELECT oi.*, fg.*
       FROM OrderItems oi
       JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
       WHERE oi.order_id = $1`,
      [parseInt(id)]
    );

    const branchResult = await query(
      'SELECT * FROM Branches WHERE branch_id = $1',
      [order.branch_id]
    );

    const orderResponse = {
      ...updatedResult.rows[0],
      Branches: branchResult.rows[0] || null,
      OrderItems: itemsResult.rows,
    };

    // Send WhatsApp update message if status changed and phone number is available
    const phoneToUse = customer_phone || orderResponse.customer_phone;
    if (status !== undefined && status !== oldStatus && phoneToUse) {
      try {
        const message = formatOrderUpdateMessage(orderResponse, oldStatus);
        await sendWhatsAppMessage({
          to: phoneToUse,
          message,
          orderId: parseInt(id),
          orderDetails: orderResponse,
        });
        console.log(`✅ WhatsApp update sent for order #${id} (Status: ${oldStatus} → ${status})`);
      } catch (whatsappError) {
        // Don't fail the order update if WhatsApp fails
        console.error('⚠️ Failed to send WhatsApp update (order still updated):', whatsappError);
      }
    }

    res.json(orderResponse);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const orderResult = await query(
      'SELECT * FROM Orders WHERE order_id = $1',
      [parseInt(id)]
    );

    if (orderResult.rows.length === 0) {
      throw new AppError('Order not found', 404);
    }

    const order = orderResult.rows[0];

    // Check access permissions
    if (
      (req.user?.role === 'branch_admin' || req.user?.role === 'user') &&
      order.branch_id !== req.user?.branch_id
    ) {
      throw new AppError('Access denied', 403);
    }

    // Only allow deletion of pending orders
    if (order.status !== 'pending') {
      throw new AppError('Only pending orders can be deleted', 400);
    }

    await query('DELETE FROM Orders WHERE order_id = $1', [parseInt(id)]);

    res.json({ message: 'Order deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};
