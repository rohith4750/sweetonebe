import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, getClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export const getProductionLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { start_date, end_date, sweet_id } = (req as any).query;

    let sql = `
      SELECT pl.*, fg.sweet_id, fg.name as sweet_name, u.user_id, u.name as user_name, u.email as user_email
      FROM ProductionLog pl
      JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
      JOIN Users u ON pl.created_by = u.user_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (start_date && end_date) {
      sql += ` AND pl.production_date >= $${paramCount} AND pl.production_date <= $${paramCount + 1}`;
      params.push(new Date(start_date as string), new Date(end_date as string));
      paramCount += 2;
    }
    if (sweet_id) {
      sql += ` AND pl.sweet_id = $${paramCount}`;
      params.push(parseInt(sweet_id as string));
      paramCount += 1;
    }

    sql += ' ORDER BY pl.production_date DESC';

    const result = await query(sql, params);

    const logs = result.rows.map(row => ({
      production_id: row.production_id,
      sweet_id: row.sweet_id,
      quantity_produced: row.quantity_produced,
      production_date: row.production_date,
      created_by: row.created_by,
      wastage: row.wastage,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
      },
      Users: {
        user_id: row.user_id,
        name: row.user_name,
        email: row.user_email,
      },
    }));

    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createProductionLog = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await getClient();
  
  try {
    const { sweet_id, quantity_produced, production_date, wastage } = req.body;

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

    // Create production log
    const productionResult = await client.query(
      `INSERT INTO ProductionLog (sweet_id, quantity_produced, production_date, created_by, wastage)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [sweet_id, quantity_produced, new Date(production_date), req.user.user_id, wastage || 0]
    );

    const productionLog = productionResult.rows[0];

    // Update finished goods stock
    await client.query(
      `UPDATE FinishedGoods 
       SET current_stock = current_stock + $1, last_updated = CURRENT_TIMESTAMP
       WHERE sweet_id = $2`,
      [quantity_produced, sweet_id]
    );

    // Update raw materials based on recipe
    const recipesResult = await client.query(
      'SELECT * FROM Recipes WHERE sweet_id = $1',
      [sweet_id]
    );

    for (const recipe of recipesResult.rows) {
      const totalRequired = parseFloat(recipe.quantity_required) * parseFloat(quantity_produced);
      await client.query(
        `UPDATE RawMaterials 
         SET current_stock = current_stock - $1, last_updated = CURRENT_TIMESTAMP
         WHERE material_id = $2`,
        [totalRequired, recipe.material_id]
      );
    }

    await client.query('COMMIT');

    // Fetch full log with joins
    const fullResult = await query(
      `SELECT pl.*, fg.name as sweet_name, u.name as user_name, u.email as user_email
       FROM ProductionLog pl
       JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
       JOIN Users u ON pl.created_by = u.user_id
       WHERE pl.production_id = $1`,
      [productionLog.production_id]
    );

    const row = fullResult.rows[0];
    res.status(201).json({
      ...productionLog,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
      },
      Users: {
        name: row.user_name,
        email: row.user_email,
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
