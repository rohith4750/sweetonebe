import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, getClient } from '../config/database';
import { hashPassword } from '../utils/bcrypt';
import { AppError } from '../middleware/errorHandler';

export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await query(
      `SELECT u.user_id, u.name, u.email, u.role, u.branch_id, u.status, u.phone, u.created_at, b.name as branch_name
       FROM Users u
       LEFT JOIN Branches b ON u.branch_id = b.branch_id
       ORDER BY u.created_at DESC`
    );

    const users = result.rows.map(row => ({
      user_id: row.user_id,
      name: row.name,
      email: row.email,
      role: row.role,
      branch_id: row.branch_id,
      status: row.status,
      phone: row.phone,
      created_at: row.created_at,
      Branches: row.branch_name ? { name: row.branch_name } : null,
    }));

    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email, password, role, branch_id, phone } = req.body;

    // Check if email already exists
    const existingUserResult = await query(
      'SELECT user_id FROM Users WHERE email = $1',
      [email]
    );

    if (existingUserResult.rows.length > 0) {
      throw new AppError('Email already exists', 400);
    }

    // Validate branch_id if provided
    if (branch_id) {
      const branchResult = await query(
        'SELECT branch_id FROM Branches WHERE branch_id = $1',
        [branch_id]
      );

      if (branchResult.rows.length === 0) {
        throw new AppError('Branch not found', 404);
      }
    }

    const hashedPassword = await hashPassword(password);

    const result = await query(
      `INSERT INTO Users (name, email, password, role, branch_id, phone)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING user_id, name, email, role, branch_id, status, phone, created_at`,
      [name, email, hashedPassword, role, branch_id || null, phone || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, email, role, branch_id, status, phone } = req.body;

    const userResult = await query(
      'SELECT * FROM Users WHERE user_id = $1',
      [parseInt(id)]
    );

    if (userResult.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    const user = userResult.rows[0];

    // Check if email is being changed and already exists
    if (email && email !== user.email) {
      const existingUserResult = await query(
        'SELECT user_id FROM Users WHERE email = $1',
        [email]
      );

      if (existingUserResult.rows.length > 0) {
        throw new AppError('Email already exists', 400);
      }
    }

    // Validate branch_id if provided
    if (branch_id) {
      const branchResult = await query(
        'SELECT branch_id FROM Branches WHERE branch_id = $1',
        [branch_id]
      );

      if (branchResult.rows.length === 0) {
        throw new AppError('Branch not found', 404);
      }
    }

    // Build update query dynamically
    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (name) {
      updates.push(`name = $${paramCount++}`);
      params.push(name);
    }
    if (email) {
      updates.push(`email = $${paramCount++}`);
      params.push(email);
    }
    if (role) {
      updates.push(`role = $${paramCount++}`);
      params.push(role);
    }
    if (branch_id !== undefined) {
      updates.push(`branch_id = $${paramCount++}`);
      params.push(branch_id || null);
    }
    if (status) {
      updates.push(`status = $${paramCount++}`);
      params.push(status);
    }
    if (phone !== undefined) {
      updates.push(`phone = $${paramCount++}`);
      params.push(phone || null);
    }

    if (updates.length === 0) {
      throw new AppError('No fields to update', 400);
    }

    params.push(parseInt(id));
    const result = await query(
      `UPDATE Users SET ${updates.join(', ')} WHERE user_id = $${paramCount}
       RETURNING user_id, name, email, role, branch_id, status, phone, created_at`,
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

export const deleteUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const userResult = await query(
      'SELECT user_id FROM Users WHERE user_id = $1',
      [parseInt(id)]
    );

    if (userResult.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    await query('DELETE FROM Users WHERE user_id = $1', [parseInt(id)]);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};
