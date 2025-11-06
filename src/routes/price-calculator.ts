import { Router } from 'express';
import {
  calculateOrderPrice,
  calculateProductionCostEndpoint,
  calculateProfitMarginEndpoint,
  getCurrentPriceEndpoint,
  getRawMaterialPriceEndpoint,
} from '../controllers/price-calculator.controller';
import { authenticate, authorize } from '../middleware/auth';
import { body } from 'express-validator';
import { validate } from '../middleware/validation';

const router = Router();

// Calculate order/bill price (real-time)
router.post(
  '/order',
  authenticate,
  authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'),
  validate([
    body('items').isArray({ min: 1 }).withMessage('Items array is required'),
    body('items.*.sweet_id').isInt().withMessage('Sweet ID must be an integer'),
    body('items.*.quantity').isFloat({ min: 0.01 }).withMessage('Quantity must be a positive number'),
  ]),
  calculateOrderPrice
);

router.get(
  '/order',
  authenticate,
  authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'),
  calculateOrderPrice
);

// Calculate production cost
router.get(
  '/production-cost/:sweet_id',
  authenticate,
  authorize('super_admin', 'kitchen_admin'),
  calculateProductionCostEndpoint
);

// Calculate profit margin
router.get(
  '/profit-margin/:sweet_id',
  authenticate,
  authorize('super_admin', 'kitchen_admin'),
  calculateProfitMarginEndpoint
);

// Get current price for finished good
router.get(
  '/price/:sweet_id',
  authenticate,
  authorize('super_admin', 'kitchen_admin', 'branch_admin', 'user'),
  getCurrentPriceEndpoint
);

// Get current price for raw material
router.get(
  '/raw-material-price/:material_id',
  authenticate,
  authorize('super_admin', 'kitchen_admin'),
  getRawMaterialPriceEndpoint
);

export default router;

