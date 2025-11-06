import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, getClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { sendWhatsAppMessage } from '../utils/whatsapp';

export const getDistributionLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { start_date, end_date, branch_id, status, limit, offset } = (req as any).query;

    let sql = `
      SELECT dl.*, 
             fg.sweet_id, fg.name as sweet_name, fg.unit_price,
             b.branch_id, b.name as branch_name, b.address as branch_address,
             u1.user_id, u1.name as user_name, u1.email as user_email,
             u2.name as approved_by_name, u2.email as approved_by_email
      FROM DistributionLog dl
      JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
      JOIN Branches b ON dl.to_branch = b.branch_id
      JOIN Users u1 ON dl.distributed_by = u1.user_id
      LEFT JOIN Users u2 ON dl.approved_by = u2.user_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (start_date && end_date) {
      sql += ` AND dl.date >= $${paramCount} AND dl.date <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }
    if (branch_id) {
      sql += ` AND dl.to_branch = $${paramCount}`;
      params.push(parseInt(branch_id as string));
      paramCount += 1;
    }
    if (status) {
      sql += ` AND dl.status = $${paramCount}`;
      params.push(status as string);
      paramCount += 1;
    }

    sql += ' ORDER BY dl.date DESC, dl.distribution_id DESC';

    // Add pagination if provided
    if (limit) {
      sql += ` LIMIT $${paramCount}`;
      params.push(parseInt(limit as string));
      paramCount += 1;
      if (offset) {
        sql += ` OFFSET $${paramCount}`;
        params.push(parseInt(offset as string));
      }
    }

    const result = await query(sql, params);

    const logs = result.rows.map(row => {
      const quantity = parseFloat(row.quantity_sent);
      const unitPrice = parseFloat(row.unit_price || 0);
      const totalValue = quantity * unitPrice;

      return {
        distribution_id: row.distribution_id,
        sweet_id: row.sweet_id,
        to_branch: row.to_branch,
        quantity_sent: quantity,
        date: row.date,
        distributed_by: row.distributed_by,
        status: row.status || 'pending',
        approved_by: row.approved_by,
        approved_at: row.approved_at,
        FinishedGoods: {
          sweet_id: row.sweet_id,
          name: row.sweet_name,
          unit_price: unitPrice,
        },
        Branches: {
          branch_id: row.branch_id,
          name: row.branch_name,
          address: row.branch_address,
        },
        CreatedBy: {
          user_id: row.user_id,
          name: row.user_name,
          email: row.user_email,
        },
        ApprovedBy: row.approved_by ? {
          name: row.approved_by_name,
          email: row.approved_by_email,
        } : null,
        // Calculate stock value
        unit_price: unitPrice,
        total_value: totalValue,
      };
    });

    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createDistributionLog = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await getClient();
  
  try {
    const { sweet_id, to_branch, quantity_sent, date } = req.body;

    if (!req.user) {
      throw new AppError('User not authenticated', 401);
    }

    await client.query('BEGIN');

    // Validate sweet exists
    const sweetResult = await client.query(
      'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
      [sweet_id]
    );

    if (sweetResult.rows.length === 0) {
      throw new AppError('Finished good not found', 404);
    }

    const sweet = sweetResult.rows[0];

    // Check stock availability
    if (parseFloat(sweet.current_stock) < parseFloat(quantity_sent)) {
      throw new AppError('Insufficient stock for distribution', 400);
    }

    // Validate branch exists and is active
    const branchResult = await client.query(
      'SELECT * FROM Branches WHERE branch_id = $1',
      [to_branch]
    );

    if (branchResult.rows.length === 0) {
      throw new AppError('Branch not found', 404);
    }

    if (branchResult.rows[0].status !== 'active') {
      throw new AppError('Cannot distribute to inactive branch', 400);
    }

    // Create distribution log with status 'pending' - stock is NOT moved yet
    const distributionResult = await client.query(
      `INSERT INTO DistributionLog (sweet_id, to_branch, quantity_sent, date, distributed_by, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING *`,
      [sweet_id, to_branch, quantity_sent, new Date(date), req.user.user_id]
    );

    const distributionLog = distributionResult.rows[0];

    // NOTE: Stock is NOT moved here - it will be moved only when transport admin approves
    // This creates a pending distribution request

    await client.query('COMMIT');

    // Fetch full log with joins
    const fullResult = await query(
      `SELECT dl.*, fg.name as sweet_name, b.name as branch_name, u.name as user_name, u.email as user_email
       FROM DistributionLog dl
       JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
       JOIN Branches b ON dl.to_branch = b.branch_id
       JOIN Users u ON dl.distributed_by = u.user_id
       WHERE dl.distribution_id = $1`,
      [distributionLog.distribution_id]
    );

    const row = fullResult.rows[0];
    res.status(201).json({
      ...distributionLog,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
      },
      Branches: {
        branch_id: row.to_branch,
        name: row.branch_name,
      },
      Users: {
        name: row.user_name,
        email: row.user_email,
      },
      message: 'Distribution request created. Waiting for transport admin approval.',
    });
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

// Approve distribution - Transport admin approves when they deliver items to the branch
// When transport admin approves at branch location:
// 1. Status changes to 'approved' (marks delivery as complete)
// 2. Stock is removed from FinishedGoods (main warehouse)
// 3. Stock is added to BranchSweetsStock (branch inventory)
// This confirms the items were physically delivered and updates branch stock
export const approveDistribution = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await getClient();
  
  try {
    const { id } = req.params;

    if (!req.user) {
      throw new AppError('User not authenticated', 401);
    }

    // Only transport_admin can approve (they physically deliver to branches)
    // transport_admin belongs to all branches, so they can approve any distribution
    if (req.user.role !== 'transport_admin' && req.user.role !== 'super_admin') {
      throw new AppError('Only transport admin can approve distributions', 403);
    }

    await client.query('BEGIN');

    // Get distribution log
    const distributionResult = await client.query(
      'SELECT * FROM DistributionLog WHERE distribution_id = $1',
      [id]
    );

    if (distributionResult.rows.length === 0) {
      throw new AppError('Distribution not found', 404);
    }

    const distribution = distributionResult.rows[0];

    // Check if already approved or rejected
    if (distribution.status === 'approved') {
      throw new AppError('Distribution already approved', 400);
    }

    if (distribution.status === 'rejected') {
      throw new AppError('Distribution was rejected and cannot be approved', 400);
    }

    // Validate sweet exists and check stock availability
    const sweetResult = await client.query(
      'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
      [distribution.sweet_id]
    );

    if (sweetResult.rows.length === 0) {
      throw new AppError('Finished good not found', 404);
    }

    const sweet = sweetResult.rows[0];

    // Re-check stock availability (in case stock changed since request was created)
    if (parseFloat(sweet.current_stock) < parseFloat(distribution.quantity_sent)) {
      throw new AppError('Insufficient stock for distribution. Stock may have been used.', 400);
    }

    // Validate branch exists and is active
    const branchResult = await client.query(
      'SELECT * FROM Branches WHERE branch_id = $1',
      [distribution.to_branch]
    );

    if (branchResult.rows.length === 0) {
      throw new AppError('Branch not found', 404);
    }

    if (branchResult.rows[0].status !== 'active') {
      throw new AppError('Cannot approve distribution to inactive branch', 400);
    }

    // Mark distribution as approved - transport admin confirms delivery at branch
    await client.query(
      `UPDATE DistributionLog 
       SET status = 'approved', approved_by = $1, approved_at = CURRENT_TIMESTAMP
       WHERE distribution_id = $2`,
      [req.user.user_id, id]
    );

    // Move stock from main warehouse to branch (delivery confirmed)
    // Step 1: Decrease stock from FinishedGoods (main warehouse)
    await client.query(
      `UPDATE FinishedGoods 
       SET current_stock = current_stock - $1, last_updated = CURRENT_TIMESTAMP
       WHERE sweet_id = $2`,
      [distribution.quantity_sent, distribution.sweet_id]
    );

    // Step 2: Increase stock in branch inventory (delivery completed)
    const branchStockResult = await client.query(
      'SELECT * FROM BranchSweetsStock WHERE branch_id = $1 AND sweet_id = $2',
      [distribution.to_branch, distribution.sweet_id]
    );

    if (branchStockResult.rows.length > 0) {
      await client.query(
        `UPDATE BranchSweetsStock 
         SET current_stock = current_stock + $1, last_updated = CURRENT_TIMESTAMP
         WHERE branch_id = $2 AND sweet_id = $3`,
        [distribution.quantity_sent, distribution.to_branch, distribution.sweet_id]
      );
    } else {
      await client.query(
        `INSERT INTO BranchSweetsStock (branch_id, sweet_id, current_stock)
         VALUES ($1, $2, $3)`,
        [distribution.to_branch, distribution.sweet_id, distribution.quantity_sent]
      );
    }

    await client.query('COMMIT');

    // Fetch full log with joins
    const fullResult = await query(
      `SELECT dl.*, fg.name as sweet_name, fg.unit_price, b.name as branch_name, 
              u1.name as created_by_name, u1.email as created_by_email,
              u2.name as approved_by_name, u2.email as approved_by_email
       FROM DistributionLog dl
       JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
       JOIN Branches b ON dl.to_branch = b.branch_id
       JOIN Users u1 ON dl.distributed_by = u1.user_id
       LEFT JOIN Users u2 ON dl.approved_by = u2.user_id
       WHERE dl.distribution_id = $1`,
      [id]
    );

    const row = fullResult.rows[0];
    
    // Prepare distribution data for notifications
    const distributionData = {
      distribution_id: id,
      sweet_name: row.sweet_name,
      branch_name: row.branch_name,
      quantity_sent: distribution.quantity_sent,
      approved_by_name: row.approved_by_name,
      unit_price: row.unit_price,
    };

    // Send WhatsApp notifications to admins (non-blocking)
    // Get all admins who need to be notified
    const adminsResult = await query(
      `SELECT u.user_id, u.name, u.email, u.role, u.phone, u.branch_id
       FROM Users u
       WHERE u.status = 'active' 
       AND (
         u.role = 'super_admin' 
         OR u.role = 'kitchen_admin'
         OR (u.role = 'branch_admin' AND u.branch_id = $1)
       )`,
      [distribution.to_branch]
    );

    // Send notifications to all relevant admins
    const { formatDeliveryNotificationMessage } = await import('../utils/whatsapp');
    const notificationPromises = adminsResult.rows.map(async (admin: any) => {
      if (admin.phone) {
        try {
          const message = formatDeliveryNotificationMessage(distributionData);
          
          await sendWhatsAppMessage({
            to: admin.phone,
            message,
            orderId: parseInt(id),
          });
          
          console.log(`✅ Delivery notification sent to ${admin.name} (${admin.role}) - ${admin.phone}`);
        } catch (error) {
          console.error(`⚠️ Failed to send notification to ${admin.name}:`, error);
          // Don't fail the request if WhatsApp fails
        }
      } else {
        console.log(`ℹ️ Skipping notification to ${admin.name} - no phone number`);
      }
    });

    // Send notifications in background (don't wait for them)
    Promise.all(notificationPromises).catch(err => {
      console.error('⚠️ Some notifications failed:', err);
    });

    res.json({
      ...distribution,
      status: 'approved',
      approved_by: req.user.user_id,
      approved_at: new Date(),
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
        unit_price: row.unit_price,
      },
      Branches: {
        branch_id: row.to_branch,
        name: row.branch_name,
      },
      CreatedBy: {
        name: row.created_by_name,
        email: row.created_by_email,
      },
      ApprovedBy: {
        name: row.approved_by_name,
        email: row.approved_by_email,
      },
      message: 'Distribution approved and delivered. Stock has been moved to branch inventory. Notifications sent to admins.',
    });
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

// Reject distribution - Transport admin can reject
export const rejectDistribution = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await getClient();
  
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!req.user) {
      throw new AppError('User not authenticated', 401);
    }

    if (req.user.role !== 'transport_admin' && req.user.role !== 'super_admin') {
      throw new AppError('Only transport admin can reject distributions', 403);
    }

    await client.query('BEGIN');

    // Get distribution log
    const distributionResult = await client.query(
      'SELECT * FROM DistributionLog WHERE distribution_id = $1',
      [id]
    );

    if (distributionResult.rows.length === 0) {
      throw new AppError('Distribution not found', 404);
    }

    const distribution = distributionResult.rows[0];

    // Check if already processed
    if (distribution.status === 'approved') {
      throw new AppError('Distribution already approved. Cannot reject.', 400);
    }

    if (distribution.status === 'rejected') {
      throw new AppError('Distribution already rejected', 400);
    }

    // Update distribution status to rejected
    await client.query(
      `UPDATE DistributionLog 
       SET status = 'rejected', approved_by = $1, approved_at = CURRENT_TIMESTAMP
       WHERE distribution_id = $2`,
      [req.user.user_id, id]
    );

    await client.query('COMMIT');

    // Fetch full log with joins
    const fullResult = await query(
      `SELECT dl.*, fg.name as sweet_name, b.name as branch_name, 
              u1.name as created_by_name, u1.email as created_by_email,
              u2.name as rejected_by_name, u2.email as rejected_by_email
       FROM DistributionLog dl
       JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
       JOIN Branches b ON dl.to_branch = b.branch_id
       JOIN Users u1 ON dl.distributed_by = u1.user_id
       LEFT JOIN Users u2 ON dl.approved_by = u2.user_id
       WHERE dl.distribution_id = $1`,
      [id]
    );

    const row = fullResult.rows[0];
    res.json({
      ...distribution,
      status: 'rejected',
      rejected_by: req.user.user_id,
      rejected_at: new Date(),
      reason: reason || 'No reason provided',
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
      },
      Branches: {
        branch_id: row.to_branch,
        name: row.branch_name,
      },
      CreatedBy: {
        name: row.created_by_name,
        email: row.created_by_email,
      },
      RejectedBy: {
        name: row.rejected_by_name,
        email: row.rejected_by_email,
      },
      message: 'Distribution rejected. Stock remains unchanged.',
    });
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

// Get distribution history summary/statistics
export const getDistributionHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { start_date, end_date, branch_id } = (req as any).query;

    // Build base query for history
    let sql = `
      SELECT 
        dl.distribution_id,
        dl.date,
        dl.status,
        dl.quantity_sent,
        dl.approved_at,
        fg.name as sweet_name,
        fg.unit_price,
        b.name as branch_name,
        u1.name as created_by_name,
        u2.name as approved_by_name
      FROM DistributionLog dl
      JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
      JOIN Branches b ON dl.to_branch = b.branch_id
      JOIN Users u1 ON dl.distributed_by = u1.user_id
      LEFT JOIN Users u2 ON dl.approved_by = u2.user_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (start_date && end_date) {
      sql += ` AND dl.date >= $${paramCount} AND dl.date <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }
    if (branch_id) {
      sql += ` AND dl.to_branch = $${paramCount}`;
      params.push(parseInt(branch_id as string));
      paramCount += 1;
    }

    sql += ' ORDER BY dl.date DESC, dl.distribution_id DESC';

    const result = await query(sql, params);

    // Calculate statistics
    const totalDistributions = result.rows.length;
    const approvedCount = result.rows.filter(r => r.status === 'approved').length;
    const pendingCount = result.rows.filter(r => r.status === 'pending').length;
    const rejectedCount = result.rows.filter(r => r.status === 'rejected').length;
    
    const totalQuantity = result.rows.reduce((sum, row) => {
      return sum + parseFloat(row.quantity_sent || 0);
    }, 0);

    const totalValue = result.rows.reduce((sum, row) => {
      const quantity = parseFloat(row.quantity_sent || 0);
      const unitPrice = parseFloat(row.unit_price || 0);
      return sum + (quantity * unitPrice);
    }, 0);

    // Group by branch
    const branchSummary = result.rows.reduce((acc: any, row) => {
      const branchName = row.branch_name;
      if (!acc[branchName]) {
        acc[branchName] = {
          branch_name: branchName,
          total_distributions: 0,
          total_quantity: 0,
          total_value: 0,
        };
      }
      acc[branchName].total_distributions += 1;
      acc[branchName].total_quantity += parseFloat(row.quantity_sent || 0);
      acc[branchName].total_value += parseFloat(row.quantity_sent || 0) * parseFloat(row.unit_price || 0);
      return acc;
    }, {});

    // Group by product
    const productSummary = result.rows.reduce((acc: any, row) => {
      const productName = row.sweet_name;
      if (!acc[productName]) {
        acc[productName] = {
          product_name: productName,
          total_distributions: 0,
          total_quantity: 0,
          total_value: 0,
        };
      }
      acc[productName].total_distributions += 1;
      acc[productName].total_quantity += parseFloat(row.quantity_sent || 0);
      acc[productName].total_value += parseFloat(row.quantity_sent || 0) * parseFloat(row.unit_price || 0);
      return acc;
    }, {});

    // Format history records
    const history = result.rows.map(row => {
      const quantity = parseFloat(row.quantity_sent || 0);
      const unitPrice = parseFloat(row.unit_price || 0);
      
      return {
        distribution_id: row.distribution_id,
        date: row.date,
        status: row.status || 'pending',
        product: row.sweet_name,
        branch: row.branch_name,
        quantity: quantity,
        unit_price: unitPrice,
        total_value: quantity * unitPrice,
        created_by: row.created_by_name,
        approved_by: row.approved_by_name,
        approved_at: row.approved_at,
      };
    });

    res.json({
      summary: {
        total_distributions: totalDistributions,
        approved: approvedCount,
        pending: pendingCount,
        rejected: rejectedCount,
        total_quantity: totalQuantity,
        total_value: parseFloat(totalValue.toFixed(2)),
      },
      by_branch: Object.values(branchSummary),
      by_product: Object.values(productSummary),
      history: history,
    });
  } catch (error) {
    console.error('Error getting distribution history:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
