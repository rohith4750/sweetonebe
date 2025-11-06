import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  calculateOrderTotal,
  calculateProductionCost,
  calculateProfitMargin,
  getCurrentPrice,
  getRawMaterialPrice,
} from '../utils/price-calculator';
import { AppError } from '../middleware/errorHandler';

/**
 * Calculate order/bill price in real-time
 * GET /api/price-calculator/order
 * Query params: items (JSON array of {sweet_id, quantity})
 * 
 * POST /api/price-calculator/order
 * Body: { items: [{ sweet_id, quantity }] }
 */
export const calculateOrderPrice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    let items: Array<{ sweet_id: number; quantity: number }>;

    if (req.method === 'POST') {
      items = req.body.items;
    } else {
      const itemsParam = (req as any).query.items;
      if (typeof itemsParam === 'string') {
        items = JSON.parse(itemsParam);
      } else {
        items = itemsParam;
      }
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new AppError('Items array is required', 400);
    }

    const result = await calculateOrderTotal(items);

    res.json({
      total_amount: result.total,
      items: result.items,
      calculated_at: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    if (error instanceof Error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Calculate production cost for a finished good
 * GET /api/price-calculator/production-cost/:sweet_id?quantity=10
 */
export const calculateProductionCostEndpoint = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sweet_id } = req.params;
    const { quantity } = (req as any).query;

    const quantityValue = quantity ? parseFloat(quantity as string) : 1;

    if (isNaN(quantityValue) || quantityValue <= 0) {
      throw new AppError('Quantity must be a positive number', 400);
    }

    const result = await calculateProductionCost(parseInt(sweet_id), quantityValue);

    res.json({
      ...result,
      quantity: quantityValue,
      calculated_at: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    if (error instanceof Error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Calculate profit margin for a finished good
 * GET /api/price-calculator/profit-margin/:sweet_id?quantity=1
 */
export const calculateProfitMarginEndpoint = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sweet_id } = req.params;
    const { quantity } = (req as any).query;

    const quantityValue = quantity ? parseFloat(quantity as string) : 1;

    if (isNaN(quantityValue) || quantityValue <= 0) {
      throw new AppError('Quantity must be a positive number', 400);
    }

    const result = await calculateProfitMargin(parseInt(sweet_id), quantityValue);

    res.json({
      ...result,
      quantity: quantityValue,
      calculated_at: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    if (error instanceof Error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Get current price for a finished good (real-time)
 * GET /api/price-calculator/price/:sweet_id
 */
export const getCurrentPriceEndpoint = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sweet_id } = req.params;

    const price = await getCurrentPrice(parseInt(sweet_id));

    res.json({
      sweet_id: parseInt(sweet_id),
      unit_price: price,
      fetched_at: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Get current price for a raw material (real-time)
 * GET /api/price-calculator/raw-material-price/:material_id
 */
export const getRawMaterialPriceEndpoint = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { material_id } = req.params;

    const price = await getRawMaterialPrice(parseInt(material_id));

    res.json({
      material_id: parseInt(material_id),
      price_per_unit: price,
      fetched_at: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

