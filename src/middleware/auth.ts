import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../config/database';

export interface AuthRequest extends Request {
  user?: {
    user_id: number;
    email: string;
    role: string;
    branch_id?: number | null;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || '') as {
      user_id: number;
      email: string;
      role: string;
      branch_id?: number | null;
    };

    // Verify user still exists and is active
    const result = await query(
      'SELECT user_id, email, role, branch_id, status FROM Users WHERE user_id = $1',
      [decoded.user_id]
    );

    if (result.rows.length === 0 || result.rows[0].status !== 'active') {
      res.status(401).json({ error: 'User not found or inactive' });
      return;
    }

    const user = result.rows[0];

    req.user = {
      user_id: user.user_id,
      email: user.email,
      role: user.role,
      branch_id: user.branch_id,
    };

    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const authorize = (...allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
};

