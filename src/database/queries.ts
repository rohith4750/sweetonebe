import { query, getClient } from '../config/database';

// User queries
export const getUserByEmail = async (email: string) => {
  const result = await query(
    'SELECT * FROM Users WHERE email = $1',
    [email]
  );
  return result.rows[0];
};

export const getUserById = async (userId: number) => {
  const result = await query(
    'SELECT * FROM Users WHERE user_id = $1',
    [userId]
  );
  return result.rows[0];
};

// Branch queries
export const getBranchById = async (branchId: number) => {
  const result = await query(
    'SELECT * FROM Branches WHERE branch_id = $1',
    [branchId]
  );
  return result.rows[0];
};

// Raw Materials queries
export const getAllRawMaterials = async () => {
  const result = await query('SELECT * FROM RawMaterials ORDER BY name ASC');
  return result.rows;
};

export const getRawMaterialById = async (materialId: number) => {
  const result = await query(
    'SELECT * FROM RawMaterials WHERE material_id = $1',
    [materialId]
  );
  return result.rows[0];
};

// Finished Goods queries
export const getAllFinishedGoods = async () => {
  const result = await query('SELECT * FROM FinishedGoods ORDER BY name ASC');
  return result.rows;
};

export const getFinishedGoodById = async (sweetId: number) => {
  const result = await query(
    'SELECT * FROM FinishedGoods WHERE sweet_id = $1',
    [sweetId]
  );
  return result.rows[0];
};

// Recipe queries
export const getRecipesBySweetId = async (sweetId: number) => {
  const result = await query(
    `SELECT r.*, fg.name as sweet_name, rm.name as material_name, rm.unit 
     FROM Recipes r
     JOIN FinishedGoods fg ON r.sweet_id = fg.sweet_id
     JOIN RawMaterials rm ON r.material_id = rm.material_id
     WHERE r.sweet_id = $1`,
    [sweetId]
  );
  return result.rows;
};

// Production queries
export const getProductionLogs = async (filters: {
  start_date?: Date;
  end_date?: Date;
  sweet_id?: number;
}) => {
  let sql = `
    SELECT pl.*, fg.name as sweet_name, u.name as user_name, u.email as user_email
    FROM ProductionLog pl
    JOIN FinishedGoods fg ON pl.sweet_id = fg.sweet_id
    JOIN Users u ON pl.created_by = u.user_id
    WHERE 1=1
  `;
  const params: any[] = [];
  let paramCount = 1;

  if (filters.start_date && filters.end_date) {
    sql += ` AND pl.production_date >= $${paramCount} AND pl.production_date <= $${paramCount + 1}`;
    params.push(filters.start_date, filters.end_date);
    paramCount += 2;
  }
  if (filters.sweet_id) {
    sql += ` AND pl.sweet_id = $${paramCount}`;
    params.push(filters.sweet_id);
    paramCount += 1;
  }

  sql += ' ORDER BY pl.production_date DESC';

  const result = await query(sql, params);
  return result.rows;
};

// Distribution queries
export const getDistributionLogs = async (filters: {
  start_date?: Date;
  end_date?: Date;
  branch_id?: number;
}) => {
  let sql = `
    SELECT dl.*, fg.name as sweet_name, b.name as branch_name, u.name as user_name
    FROM DistributionLog dl
    JOIN FinishedGoods fg ON dl.sweet_id = fg.sweet_id
    JOIN Branches b ON dl.to_branch = b.branch_id
    JOIN Users u ON dl.distributed_by = u.user_id
    WHERE 1=1
  `;
  const params: any[] = [];
  let paramCount = 1;

  if (filters.start_date && filters.end_date) {
    sql += ` AND dl.date >= $${paramCount} AND dl.date <= $${paramCount + 1}`;
    params.push(filters.start_date, filters.end_date);
    paramCount += 2;
  }
  if (filters.branch_id) {
    sql += ` AND dl.to_branch = $${paramCount}`;
    params.push(filters.branch_id);
    paramCount += 1;
  }

  sql += ' ORDER BY dl.date DESC';

  const result = await query(sql, params);
  return result.rows;
};

// Branch Stock queries
export const getBranchStock = async (branchId?: number) => {
  let sql = `
    SELECT bss.*, fg.name as sweet_name, fg.unit_price, b.name as branch_name
    FROM BranchSweetsStock bss
    JOIN FinishedGoods fg ON bss.sweet_id = fg.sweet_id
    JOIN Branches b ON bss.branch_id = b.branch_id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (branchId) {
    sql += ' AND bss.branch_id = $1';
    params.push(branchId);
  }

  sql += ' ORDER BY bss.last_updated DESC';

  const result = await query(sql, params);
  return result.rows;
};

// Order queries
export const getOrders = async (filters: {
  branch_id?: number;
  status?: string;
  start_date?: Date;
  end_date?: Date;
}) => {
  let sql = `
    SELECT o.*, b.name as branch_name, u.name as user_name, u.email as user_email
    FROM Orders o
    JOIN Branches b ON o.branch_id = b.branch_id
    JOIN Users u ON o.created_by = u.user_id
    WHERE 1=1
  `;
  const params: any[] = [];
  let paramCount = 1;

  if (filters.branch_id) {
    sql += ` AND o.branch_id = $${paramCount}`;
    params.push(filters.branch_id);
    paramCount += 1;
  }
  if (filters.status) {
    sql += ` AND o.status = $${paramCount}`;
    params.push(filters.status);
    paramCount += 1;
  }
  if (filters.start_date && filters.end_date) {
    sql += ` AND o.created_at >= $${paramCount} AND o.created_at <= $${paramCount + 1}`;
    params.push(filters.start_date, filters.end_date);
    paramCount += 2;
  }

  sql += ' ORDER BY o.created_at DESC';

  const result = await query(sql, params);
  return result.rows;
};

export const getOrderById = async (orderId: number) => {
  const orderResult = await query(
    `SELECT o.*, b.name as branch_name, u.name as user_name, u.email as user_email
     FROM Orders o
     JOIN Branches b ON o.branch_id = b.branch_id
     JOIN Users u ON o.created_by = u.user_id
     WHERE o.order_id = $1`,
    [orderId]
  );

  if (orderResult.rows.length === 0) {
    return null;
  }

  const order = orderResult.rows[0];
  const itemsResult = await query(
    `SELECT oi.*, fg.name as sweet_name
     FROM OrderItems oi
     JOIN FinishedGoods fg ON oi.sweet_id = fg.sweet_id
     WHERE oi.order_id = $1`,
    [orderId]
  );

  return {
    ...order,
    items: itemsResult.rows,
  };
};

// Returns queries
export const getReturns = async (filters: {
  branch_id?: number;
  start_date?: Date;
  end_date?: Date;
}) => {
  let sql = `
    SELECT rl.*, fg.name as sweet_name, b.name as branch_name
    FROM ReturnsLog rl
    JOIN FinishedGoods fg ON rl.sweet_id = fg.sweet_id
    JOIN Branches b ON rl.branch_id = b.branch_id
    WHERE 1=1
  `;
  const params: any[] = [];
  let paramCount = 1;

  if (filters.branch_id) {
    sql += ` AND rl.branch_id = $${paramCount}`;
    params.push(filters.branch_id);
    paramCount += 1;
  }
  if (filters.start_date && filters.end_date) {
    sql += ` AND rl.date >= $${paramCount} AND rl.date <= $${paramCount + 1}`;
    params.push(filters.start_date, filters.end_date);
    paramCount += 2;
  }

  sql += ' ORDER BY rl.date DESC';

  const result = await query(sql, params);
  return result.rows;
};


