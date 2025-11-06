import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export const getRawMaterials = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await query('SELECT * FROM RawMaterials ORDER BY name ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getRawMaterial = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const materialResult = await query(
      'SELECT * FROM RawMaterials WHERE material_id = $1',
      [parseInt(id)]
    );

    if (materialResult.rows.length === 0) {
      throw new AppError('Raw material not found', 404);
    }

    const material = materialResult.rows[0];

    // Get recipes that use this material
    const recipesResult = await query(
      `SELECT r.*, fg.sweet_id, fg.name as sweet_name
       FROM Recipes r
       JOIN FinishedGoods fg ON r.sweet_id = fg.sweet_id
       WHERE r.material_id = $1`,
      [parseInt(id)]
    );

    res.json({
      ...material,
      Recipes: recipesResult.rows.map(row => ({
        recipe_id: row.recipe_id,
        sweet_id: row.sweet_id,
        material_id: row.material_id,
        quantity_required: row.quantity_required,
        FinishedGoods: {
          sweet_id: row.sweet_id,
          name: row.sweet_name,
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

export const createRawMaterial = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, unit, current_stock, reorder_level, price_per_unit } = req.body;

    const result = await query(
      `INSERT INTO RawMaterials (name, unit, current_stock, reorder_level, price_per_unit)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, unit, current_stock, reorder_level, price_per_unit]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateRawMaterial = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, unit, current_stock, reorder_level, price_per_unit } = req.body;

    const materialResult = await query(
      'SELECT * FROM RawMaterials WHERE material_id = $1',
      [parseInt(id)]
    );

    if (materialResult.rows.length === 0) {
      throw new AppError('Raw material not found', 404);
    }

    // Build update query dynamically
    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (name) {
      updates.push(`name = $${paramCount++}`);
      params.push(name);
    }
    if (unit) {
      updates.push(`unit = $${paramCount++}`);
      params.push(unit);
    }
    if (current_stock !== undefined) {
      updates.push(`current_stock = $${paramCount++}`);
      params.push(current_stock);
    }
    if (reorder_level !== undefined) {
      updates.push(`reorder_level = $${paramCount++}`);
      params.push(reorder_level);
    }
    if (price_per_unit !== undefined) {
      updates.push(`price_per_unit = $${paramCount++}`);
      params.push(price_per_unit);
    }

    updates.push(`last_updated = CURRENT_TIMESTAMP`);

    params.push(parseInt(id));
    const result = await query(
      `UPDATE RawMaterials SET ${updates.join(', ')} WHERE material_id = $${paramCount}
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

export const deleteRawMaterial = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const materialResult = await query(
      'SELECT * FROM RawMaterials WHERE material_id = $1',
      [parseInt(id)]
    );

    if (materialResult.rows.length === 0) {
      throw new AppError('Raw material not found', 404);
    }

    // Check if material is used in recipes
    const recipesResult = await query(
      'SELECT recipe_id FROM Recipes WHERE material_id = $1 LIMIT 1',
      [parseInt(id)]
    );

    if (recipesResult.rows.length > 0) {
      throw new AppError('Cannot delete material that is used in recipes', 400);
    }

    await query('DELETE FROM RawMaterials WHERE material_id = $1', [parseInt(id)]);

    res.json({ message: 'Raw material deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};
