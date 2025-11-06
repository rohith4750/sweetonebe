import { Router } from 'express';
import {
  getQuickBillProducts,
  createQuickBill,
  getBillHistory,
} from '../controllers/quick-bill.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, quickBillValidation } from '../middleware/validation';

const router = Router();

// Get available products for quick billing (branch stock only)
router.get('/products', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'), getQuickBillProducts);

// Get bill history - all quick bills (completed orders)
router.get('/history', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'), getBillHistory);

// Create quick bill/sale (branch users only)
router.post('/', authenticate, authorize('branch_admin', 'user'), validate(quickBillValidation), createQuickBill);

export default router;

