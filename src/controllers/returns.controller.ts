import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, getClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export const createReturn = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await getClient();
  
  try {
    const { branch_id, sweet_id, quantity, reason, date } = req.body;

    if (!req.user) {
      throw new AppError('User not authenticated', 401);
    }

    await client.query('BEGIN');

    // Determine branch_id
    let targetBranchId: number;
    if (req.user.role === 'branch_admin') {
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
      throw new AppError('Cannot create return for inactive branch', 400);
    }

    // Validate sweet exists
    const sweetResult = await client.query(
      'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
      [sweet_id]
    );

    if (sweetResult.rows.length === 0) {
      throw new AppError('Finished good not found', 404);
    }

    // Check branch stock
    const branchStockResult = await client.query(
      'SELECT * FROM BranchSweetsStock WHERE branch_id = $1 AND sweet_id = $2',
      [targetBranchId, sweet_id]
    );

    if (branchStockResult.rows.length === 0 || parseFloat(branchStockResult.rows[0].current_stock) < parseFloat(quantity)) {
      throw new AppError('Insufficient stock for return', 400);
    }

    // Create return log
    const returnResult = await client.query(
      `INSERT INTO ReturnsLog (branch_id, sweet_id, quantity, reason, date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [targetBranchId, sweet_id, quantity, reason, new Date(date)]
    );

    const returnLog = returnResult.rows[0];

    // Update branch stock (decrease)
    await client.query(
      `UPDATE BranchSweetsStock 
       SET current_stock = current_stock - $1, last_updated = CURRENT_TIMESTAMP
       WHERE branch_id = $2 AND sweet_id = $3`,
      [quantity, targetBranchId, sweet_id]
    );

    // Update finished goods stock (increase - returned to main stock)
    await client.query(
      `UPDATE FinishedGoods 
       SET current_stock = current_stock + $1, last_updated = CURRENT_TIMESTAMP
       WHERE sweet_id = $2`,
      [quantity, sweet_id]
    );

    await client.query('COMMIT');

    // Fetch full log with joins
    const fullResult = await query(
      `SELECT rl.*, fg.name as sweet_name, b.name as branch_name
       FROM ReturnsLog rl
       JOIN FinishedGoods fg ON rl.sweet_id = fg.sweet_id
       JOIN Branches b ON rl.branch_id = b.branch_id
       WHERE rl.return_id = $1`,
      [returnLog.return_id]
    );

    const row = fullResult.rows[0];
    res.status(201).json({
      ...returnLog,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
      },
      Branches: {
        branch_id: row.branch_id,
        name: row.branch_name,
      },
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

export const getReturns = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { branch_id, start_date, end_date } = (req as any).query;

    let sql = `
      SELECT rl.*, fg.sweet_id, fg.name as sweet_name, b.branch_id, b.name as branch_name
      FROM ReturnsLog rl
      JOIN FinishedGoods fg ON rl.sweet_id = fg.sweet_id
      JOIN Branches b ON rl.branch_id = b.branch_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (branch_id) {
      sql += ` AND rl.branch_id = $${paramCount}`;
      params.push(parseInt(branch_id as string));
      paramCount += 1;
    }
    if (start_date && end_date) {
      sql += ` AND rl.date >= $${paramCount} AND rl.date <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }

    sql += ' ORDER BY rl.date DESC';

    const result = await query(sql, params);

    const returns = result.rows.map(row => ({
      return_id: row.return_id,
      branch_id: row.branch_id,
      sweet_id: row.sweet_id,
      quantity: row.quantity,
      reason: row.reason,
      date: row.date,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
      },
      Branches: {
        branch_id: row.branch_id,
        name: row.branch_name,
      },
    }));

    res.json(returns);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
