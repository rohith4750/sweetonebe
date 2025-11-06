import { Router } from 'express';
import {
  createReturn,
  getReturns,
} from '../controllers/returns.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, returnValidation } from '../middleware/validation';

const router = Router();

router.post('/', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin'), validate(returnValidation), createReturn);
router.get('/', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin'), getReturns);

export default router;

