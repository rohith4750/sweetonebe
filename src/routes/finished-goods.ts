import { Router } from 'express';
import {
  getFinishedGoods,
  getFinishedGood,
  createFinishedGood,
  updateFinishedGood,
  deleteFinishedGood,
} from '../controllers/finished-goods.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, finishedGoodsValidation } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, getFinishedGoods);
router.get('/:id', authenticate, getFinishedGood);
router.post('/', authenticate, authorize('super_admin', 'kitchen_admin'), validate(finishedGoodsValidation), createFinishedGood);
router.put('/:id', authenticate, authorize('super_admin', 'kitchen_admin'), updateFinishedGood);
router.delete('/:id', authenticate, authorize('super_admin', 'kitchen_admin'), deleteFinishedGood);

export default router;

