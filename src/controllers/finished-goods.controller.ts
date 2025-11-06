import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export const getFinishedGoods = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await query('SELECT * FROM FinishedGoods ORDER BY name ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getFinishedGood = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const goodResult = await query(
      'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
      [parseInt(id)]
    );

    if (goodResult.rows.length === 0) {
      throw new AppError('Finished good not found', 404);
    }

    const good = goodResult.rows[0];

    // Get recipes for this finished good
    const recipesResult = await query(
      `SELECT r.*, rm.*
       FROM Recipes r
       JOIN RawMaterials rm ON r.material_id = rm.material_id
       WHERE r.sweet_id = $1`,
      [parseInt(id)]
    );

    res.json({
      ...good,
      Recipes: recipesResult.rows.map(row => ({
        recipe_id: row.recipe_id,
        sweet_id: row.sweet_id,
        material_id: row.material_id,
        quantity_required: row.quantity_required,
        RawMaterials: {
          material_id: row.material_id,
          name: row.name,
          unit: row.unit,
          current_stock: row.current_stock,
          reorder_level: row.reorder_level,
          price_per_unit: row.price_per_unit,
          last_updated: row.last_updated,
        },
      })),
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createFinishedGood = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, unit_price, current_stock, reorder_level } = req.body;

    const result = await query(
      `INSERT INTO FinishedGoods (name, unit_price, current_stock, reorder_level)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, unit_price, current_stock, reorder_level]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateFinishedGood = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, unit_price, current_stock, reorder_level } = req.body;

    const goodResult = await query(
      'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
      [parseInt(id)]
    );

    if (goodResult.rows.length === 0) {
      throw new AppError('Finished good not found', 404);
    }

    // Build update query dynamically
    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (name) {
      updates.push(`name = $${paramCount++}`);
      params.push(name);
    }
    if (unit_price !== undefined) {
      updates.push(`unit_price = $${paramCount++}`);
      params.push(unit_price);
    }
    if (current_stock !== undefined) {
      updates.push(`current_stock = $${paramCount++}`);
      params.push(current_stock);
    }
    if (reorder_level !== undefined) {
      updates.push(`reorder_level = $${paramCount++}`);
      params.push(reorder_level);
    }

    updates.push(`last_updated = CURRENT_TIMESTAMP`);

    params.push(parseInt(id));
    const result = await query(
      `UPDATE FinishedGoods SET ${updates.join(', ')} WHERE sweet_id = $${paramCount}
       RETURNING *`,
      params
    );

    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteFinishedGood = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const goodResult = await query(
      'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
      [parseInt(id)]
    );

    if (goodResult.rows.length === 0) {
      throw new AppError('Finished good not found', 404);
    }

    // Check if good is used in orders
    const orderItemsResult = await query(
      'SELECT item_id FROM OrderItems WHERE sweet_id = $1 LIMIT 1',
      [parseInt(id)]
    );

    if (orderItemsResult.rows.length > 0) {
      throw new AppError('Cannot delete finished good that is used in orders', 400);
    }

    await query('DELETE FROM FinishedGoods WHERE sweet_id = $1', [parseInt(id)]);

    res.json({ message: 'Finished good deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};
