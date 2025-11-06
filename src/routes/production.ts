import { Router } from 'express';
import {
  getProductionLogs,
  createProductionLog,
} from '../controllers/production.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, productionValidation } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, authorize('super_admin', 'kitchen_admin'), getProductionLogs);
router.post('/', authenticate, authorize('super_admin', 'kitchen_admin'), validate(productionValidation), createProductionLog);

export default router;

