import { Router } from 'express';
import { getBranchStock } from '../controllers/branch-stock.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, authorize('super_admin', 'kitchen_admin', 'transport_admin', 'branch_admin', 'user'), getBranchStock);

export default router;

