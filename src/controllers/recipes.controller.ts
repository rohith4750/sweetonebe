import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export const getRecipes = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sweet_id } = (req as any).query;

    let sql = `
      SELECT r.*, fg.sweet_id, fg.name as sweet_name, rm.material_id, rm.name as material_name, rm.unit
      FROM Recipes r
      JOIN FinishedGoods fg ON r.sweet_id = fg.sweet_id
      JOIN RawMaterials rm ON r.material_id = rm.material_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (sweet_id) {
      sql += ' AND r.sweet_id = $1';
      params.push(parseInt(sweet_id as string));
    }

    sql += ' ORDER BY r.recipe_id ASC';

    const result = await query(sql, params);

    const recipes = result.rows.map(row => ({
      recipe_id: row.recipe_id,
      sweet_id: row.sweet_id,
      material_id: row.material_id,
      quantity_required: row.quantity_required,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
      },
      RawMaterials: {
        material_id: row.material_id,
        name: row.material_name,
        unit: row.unit,
      },
    }));

    res.json(recipes);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getRecipe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const recipeResult = await query(
      `SELECT r.*, fg.*, rm.*
       FROM Recipes r
       JOIN FinishedGoods fg ON r.sweet_id = fg.sweet_id
       JOIN RawMaterials rm ON r.material_id = rm.material_id
       WHERE r.recipe_id = $1`,
      [parseInt(id)]
    );

    if (recipeResult.rows.length === 0) {
      throw new AppError('Recipe not found', 404);
    }

    const row = recipeResult.rows[0];
    res.json({
      recipe_id: row.recipe_id,
      sweet_id: row.sweet_id,
      material_id: row.material_id,
      quantity_required: row.quantity_required,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.name,
        unit_price: row.unit_price,
        current_stock: row.current_stock,
        reorder_level: row.reorder_level,
        last_updated: row.last_updated,
      },
      RawMaterials: {
        material_id: row.material_id,
        name: row.name,
        unit: row.unit,
        current_stock: row.current_stock,
        reorder_level: row.reorder_level,
        price_per_unit: row.price_per_unit,
        last_updated: row.last_updated,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createRecipe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sweet_id, material_id, quantity_required } = req.body;

    // Validate sweet exists
    const sweetResult = await query(
      'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
      [sweet_id]
    );

    if (sweetResult.rows.length === 0) {
      throw new AppError('Finished good not found', 404);
    }

    // Validate material exists
    const materialResult = await query(
      'SELECT * FROM RawMaterials WHERE material_id = $1',
      [material_id]
    );

    if (materialResult.rows.length === 0) {
      throw new AppError('Raw material not found', 404);
    }

    // Check if recipe already exists
    const existingRecipeResult = await query(
      'SELECT recipe_id FROM Recipes WHERE sweet_id = $1 AND material_id = $2',
      [sweet_id, material_id]
    );

    if (existingRecipeResult.rows.length > 0) {
      throw new AppError('Recipe already exists for this sweet and material', 400);
    }

    const result = await query(
      `INSERT INTO Recipes (sweet_id, material_id, quantity_required)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [sweet_id, material_id, quantity_required]
    );

    const recipe = result.rows[0];

    // Fetch with joins for response
    const fullResult = await query(
      `SELECT r.*, fg.*, rm.*
       FROM Recipes r
       JOIN FinishedGoods fg ON r.sweet_id = fg.sweet_id
       JOIN RawMaterials rm ON r.material_id = rm.material_id
       WHERE r.recipe_id = $1`,
      [recipe.recipe_id]
    );

    const row = fullResult.rows[0];
    res.status(201).json({
      recipe_id: row.recipe_id,
      sweet_id: row.sweet_id,
      material_id: row.material_id,
      quantity_required: row.quantity_required,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.name,
        unit_price: row.unit_price,
        current_stock: row.current_stock,
        reorder_level: row.reorder_level,
        last_updated: row.last_updated,
      },
      RawMaterials: {
        material_id: row.material_id,
        name: row.name,
        unit: row.unit,
        current_stock: row.current_stock,
        reorder_level: row.reorder_level,
        price_per_unit: row.price_per_unit,
        last_updated: row.last_updated,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateRecipe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { quantity_required } = req.body;

    const recipeResult = await query(
      'SELECT * FROM Recipes WHERE recipe_id = $1',
      [parseInt(id)]
    );

    if (recipeResult.rows.length === 0) {
      throw new AppError('Recipe not found', 404);
    }

    const result = await query(
      `UPDATE Recipes SET quantity_required = $1 WHERE recipe_id = $2 RETURNING *`,
      [quantity_required, parseInt(id)]
    );

    const recipe = result.rows[0];

    // Fetch with joins for response
    const fullResult = await query(
      `SELECT r.*, fg.*, rm.*
       FROM Recipes r
       JOIN FinishedGoods fg ON r.sweet_id = fg.sweet_id
       JOIN RawMaterials rm ON r.material_id = rm.material_id
       WHERE r.recipe_id = $1`,
      [recipe.recipe_id]
    );

    const row = fullResult.rows[0];
    res.json({
      recipe_id: row.recipe_id,
      sweet_id: row.sweet_id,
      material_id: row.material_id,
      quantity_required: row.quantity_required,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.name,
        unit_price: row.unit_price,
        current_stock: row.current_stock,
        reorder_level: row.reorder_level,
        last_updated: row.last_updated,
      },
      RawMaterials: {
        material_id: row.material_id,
        name: row.name,
        unit: row.unit,
        current_stock: row.current_stock,
        reorder_level: row.reorder_level,
        price_per_unit: row.price_per_unit,
        last_updated: row.last_updated,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteRecipe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const recipeResult = await query(
      'SELECT * FROM Recipes WHERE recipe_id = $1',
      [parseInt(id)]
    );

    if (recipeResult.rows.length === 0) {
      throw new AppError('Recipe not found', 404);
    }

    await query('DELETE FROM Recipes WHERE recipe_id = $1', [parseInt(id)]);

    res.json({ message: 'Recipe deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};
