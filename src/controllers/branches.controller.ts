import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import { query } from "../config/database";
import { AppError } from "../middleware/errorHandler";

export const getBranches = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { status } = (req as any).query;

    let sql = `
      SELECT branch_id, name, address, phone, status, created_at
      FROM Branches
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    // Filter by status if provided
    if (status) {
      sql += ` AND status = $${paramCount}`;
      params.push(status);
    }

    sql += ' ORDER BY created_at DESC';

    const result = await query(sql, params);

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching branches:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getBranch = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT branch_id, name, address, phone, status, created_at
       FROM Branches
       WHERE branch_id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError("Branch not found", 404);
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

export const createBranch = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { name, address, phone, status } = req.body;

    // Check if branch name already exists
    const existingBranchResult = await query(
      "SELECT branch_id FROM Branches WHERE name = $1",
      [name]
    );

    if (existingBranchResult.rows.length > 0) {
      throw new AppError("Branch name already exists", 400);
    }

    // Validate status if provided
    if (status && !['active', 'inactive'].includes(status)) {
      throw new AppError("Status must be 'active' or 'inactive'", 400);
    }

    const branchStatus = status || 'active';

    const result = await query(
      `INSERT INTO Branches (name, address, phone, status)
       VALUES ($1, $2, $3, $4)
       RETURNING branch_id, name, address, phone, status, created_at`,
      [name, address, phone || null, branchStatus]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateBranch = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, address, phone, status } = req.body;

    // Check if branch exists
    const branchResult = await query(
      "SELECT branch_id FROM Branches WHERE branch_id = $1",
      [id]
    );

    if (branchResult.rows.length === 0) {
      throw new AppError("Branch not found", 404);
    }

    // Check if name is being changed and if new name already exists
    if (name) {
      const existingBranchResult = await query(
        "SELECT branch_id FROM Branches WHERE name = $1 AND branch_id != $2",
        [name, id]
      );

      if (existingBranchResult.rows.length > 0) {
        throw new AppError("Branch name already exists", 400);
      }
    }

    // Validate status if provided
    if (status !== undefined && status !== null && !['active', 'inactive'].includes(status)) {
      throw new AppError("Status must be 'active' or 'inactive'", 400);
    }

    // Build update query dynamically
    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      params.push(name);
    }
    if (address !== undefined) {
      updates.push(`address = $${paramCount++}`);
      params.push(address);
    }
    if (phone !== undefined) {
      updates.push(`phone = $${paramCount++}`);
      params.push(phone || null);
    }
    if (status !== undefined) {
      updates.push(`status = $${paramCount++}`);
      params.push(status);
    }

    if (updates.length === 0) {
      throw new AppError("No fields to update", 400);
    }

    params.push(parseInt(id));
    const result = await query(
      `UPDATE Branches
       SET ${updates.join(', ')}
       WHERE branch_id = $${paramCount}
       RETURNING branch_id, name, address, phone, status, created_at`,
      params
    );

    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteBranch = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if branch exists
    const branchResult = await query(
      "SELECT branch_id FROM Branches WHERE branch_id = $1",
      [id]
    );

    if (branchResult.rows.length === 0) {
      throw new AppError("Branch not found", 404);
    }

    // Check if branch has users assigned
    const usersResult = await query(
      "SELECT COUNT(*) as count FROM Users WHERE branch_id = $1",
      [id]
    );

    if (parseInt(usersResult.rows[0].count) > 0) {
      throw new AppError(
        "Cannot delete branch with assigned users. Please reassign users first.",
        400
      );
    }

    // Check if branch has orders
    const ordersResult = await query(
      "SELECT COUNT(*) as count FROM Orders WHERE branch_id = $1",
      [id]
    );

    if (parseInt(ordersResult.rows[0].count) > 0) {
      throw new AppError("Cannot delete branch with existing orders.", 400);
    }

    await query("DELETE FROM Branches WHERE branch_id = $1", [id]);

    res.status(204).send();
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
};
