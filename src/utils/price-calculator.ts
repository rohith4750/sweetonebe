import { query } from '../config/database';

/**
 * Calculate item total price from database prices
 * Always fetches fresh prices from database
 */
export async function calculateItemTotal(sweet_id: number, quantity: number): Promise<number> {
  const sweetResult = await query(
    'SELECT unit_price FROM FinishedGoods WHERE sweet_id = $1',
    [sweet_id]
  );

  if (sweetResult.rows.length === 0) {
    throw new Error(`Sweet with ID ${sweet_id} not found`);
  }

  const unitPrice = parseFloat(sweetResult.rows[0].unit_price);
  return unitPrice * quantity;
}

/**
 * Calculate order total from items
 * Always fetches fresh prices from database
 */
export async function calculateOrderTotal(items: Array<{ sweet_id: number; quantity: number }>): Promise<{
  total: number;
  items: Array<{
    sweet_id: number;
    quantity: number;
    unit_price: number;
    total: number;
    sweet_name: string;
  }>;
}> {
  let total = 0;
  const calculatedItems: Array<{
    sweet_id: number;
    quantity: number;
    unit_price: number;
    total: number;
    sweet_name: string;
  }> = [];

  for (const item of items) {
    const sweetResult = await query(
      'SELECT sweet_id, name, unit_price FROM FinishedGoods WHERE sweet_id = $1',
      [item.sweet_id]
    );

    if (sweetResult.rows.length === 0) {
      throw new Error(`Sweet with ID ${item.sweet_id} not found`);
    }

    const sweet = sweetResult.rows[0];
    const unitPrice = parseFloat(sweet.unit_price);
    const itemTotal = unitPrice * item.quantity;
    total += itemTotal;

    calculatedItems.push({
      sweet_id: item.sweet_id,
      quantity: item.quantity,
      unit_price: unitPrice,
      total: itemTotal,
      sweet_name: sweet.name,
    });
  }

  return { total, items: calculatedItems };
}

/**
 * Calculate production cost for a finished good based on raw materials
 * Always fetches fresh prices from database
 */
export async function calculateProductionCost(sweet_id: number, quantity: number): Promise<{
  total_cost: number;
  cost_per_unit: number;
  materials: Array<{
    material_id: number;
    material_name: string;
    quantity_required: number;
    price_per_unit: number;
    total_cost: number;
  }>;
}> {
  // Get recipe for the sweet
  const recipesResult = await query(
    `SELECT r.*, rm.name as material_name, rm.price_per_unit
     FROM Recipes r
     JOIN RawMaterials rm ON r.material_id = rm.material_id
     WHERE r.sweet_id = $1`,
    [sweet_id]
  );

  if (recipesResult.rows.length === 0) {
    throw new Error(`No recipe found for sweet with ID ${sweet_id}`);
  }

  let totalCost = 0;
  const materials = recipesResult.rows.map((recipe: any) => {
    const quantityRequired = parseFloat(recipe.quantity_required) * quantity;
    const pricePerUnit = parseFloat(recipe.price_per_unit);
    const materialCost = quantityRequired * pricePerUnit;
    totalCost += materialCost;

    return {
      material_id: recipe.material_id,
      material_name: recipe.material_name,
      quantity_required: quantityRequired,
      price_per_unit: pricePerUnit,
      total_cost: materialCost,
    };
  });

  const costPerUnit = quantity > 0 ? totalCost / quantity : 0;

  return {
    total_cost: totalCost,
    cost_per_unit: costPerUnit,
    materials,
  };
}

/**
 * Calculate profit margin for a finished good
 */
export async function calculateProfitMargin(sweet_id: number, quantity: number = 1): Promise<{
  selling_price: number;
  production_cost: number;
  profit: number;
  profit_margin_percentage: number;
}> {
  // Get selling price
  const sweetResult = await query(
    'SELECT unit_price FROM FinishedGoods WHERE sweet_id = $1',
    [sweet_id]
  );

  if (sweetResult.rows.length === 0) {
    throw new Error(`Sweet with ID ${sweet_id} not found`);
  }

  const sellingPrice = parseFloat(sweetResult.rows[0].unit_price) * quantity;

  // Get production cost
  const costData = await calculateProductionCost(sweet_id, quantity);
  const productionCost = costData.total_cost;

  const profit = sellingPrice - productionCost;
  const profitMarginPercentage = sellingPrice > 0 ? (profit / sellingPrice) * 100 : 0;

  return {
    selling_price: sellingPrice,
    production_cost: productionCost,
    profit: profit,
    profit_margin_percentage: profitMarginPercentage,
  };
}

/**
 * Get current price for a finished good (real-time)
 */
export async function getCurrentPrice(sweet_id: number): Promise<number> {
  const result = await query(
    'SELECT unit_price FROM FinishedGoods WHERE sweet_id = $1',
    [sweet_id]
  );

  if (result.rows.length === 0) {
    throw new Error(`Sweet with ID ${sweet_id} not found`);
  }

  return parseFloat(result.rows[0].unit_price);
}

/**
 * Get current price for a raw material (real-time)
 */
export async function getRawMaterialPrice(material_id: number): Promise<number> {
  const result = await query(
    'SELECT price_per_unit FROM RawMaterials WHERE material_id = $1',
    [material_id]
  );

  if (result.rows.length === 0) {
    throw new Error(`Raw material with ID ${material_id} not found`);
  }

  return parseFloat(result.rows[0].price_per_unit);
}

