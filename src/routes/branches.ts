import { Router } from 'express';
import {
  getBranches,
  getBranch,
  createBranch,
  updateBranch,
  deleteBranch,
} from '../controllers/branches.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, branchValidation } from '../middleware/validation';

const router = Router();

// Get branches - transport_admin needs to view branches for delivery operations
router.get('/', authenticate, authorize('super_admin', 'kitchen_admin', 'transport_admin', 'branch_admin'), getBranches);
router.get('/:id', authenticate, authorize('super_admin', 'kitchen_admin', 'transport_admin', 'branch_admin'), getBranch);
router.post('/', authenticate, authorize('super_admin'), validate(branchValidation), createBranch);
router.put('/:id', authenticate, authorize('super_admin'), validate(branchValidation), updateBranch);
router.delete('/:id', authenticate, authorize('super_admin'), deleteBranch);

export default router;

