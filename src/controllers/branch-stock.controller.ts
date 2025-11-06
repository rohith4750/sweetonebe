import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../config/database';
import { AppError } from '../middleware/errorHandler';

export const getBranchStock = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { branch_id } = (req as any).query;

    // Determine which branch stock to fetch
    let targetBranchId: number | undefined;
    if (req.user?.role === 'branch_admin' || req.user?.role === 'user') {
      // Branch admin and regular users can only see their assigned branch
      if (!req.user.branch_id) {
        throw new AppError('User is not assigned to a branch', 400);
      }
      targetBranchId = req.user.branch_id;
    } else if (branch_id) {
      // For transport_admin, super_admin, kitchen_admin: can filter by branch_id if provided
      // transport_admin belongs to all branches, so they can view any branch or all branches
      targetBranchId = parseInt(branch_id as string);
    }
    // If no branch_id provided for transport_admin/super_admin/kitchen_admin, show all branches

    let sql = `
      SELECT bss.*, fg.sweet_id, fg.name as sweet_name, fg.unit_price, b.branch_id, b.name as branch_name
      FROM BranchSweetsStock bss
      JOIN FinishedGoods fg ON bss.sweet_id = fg.sweet_id
      JOIN Branches b ON bss.branch_id = b.branch_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (targetBranchId) {
      sql += ' AND bss.branch_id = $1';
      params.push(targetBranchId);
    }

    sql += ' ORDER BY bss.last_updated DESC';

    const result = await query(sql, params);

    const stock = result.rows.map(row => ({
      id: row.id,
      branch_id: row.branch_id,
      sweet_id: row.sweet_id,
      current_stock: row.current_stock,
      last_updated: row.last_updated,
      FinishedGoods: {
        sweet_id: row.sweet_id,
        name: row.sweet_name,
        unit_price: row.unit_price,
      },
      Branches: {
        branch_id: row.branch_id,
        name: row.branch_name,
      },
    }));

    res.json(stock);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};
