import { Router } from 'express';
import {
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder,
} from '../controllers/orders.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, orderValidation } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'), getOrders);
router.get('/:id', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'), getOrder);
router.post('/', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'), validate(orderValidation), createOrder);
router.put('/:id', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'), updateOrder);
router.delete('/:id', authenticate, authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'), deleteOrder);

export default router;

