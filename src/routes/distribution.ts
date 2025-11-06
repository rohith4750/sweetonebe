import { Router } from 'express';
import {
  getDistributionLogs,
  createDistributionLog,
  approveDistribution,
  rejectDistribution,
  getDistributionHistory,
} from '../controllers/distribution.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, distributionValidation } from '../middleware/validation';

const router = Router();

// Get distribution logs (all admins can view)
router.get('/', authenticate, authorize('super_admin', 'kitchen_admin', 'transport_admin'), getDistributionLogs);

// Get distribution history with statistics (all admins can view)
router.get('/history', authenticate, authorize('super_admin', 'kitchen_admin', 'transport_admin'), getDistributionHistory);

// Create distribution request (kitchen admin creates pending request)
router.post('/', authenticate, authorize('super_admin', 'kitchen_admin'), validate(distributionValidation), createDistributionLog);

// Approve distribution (transport admin approves and stock moves)
router.put('/:id/approve', authenticate, authorize('super_admin', 'transport_admin'), approveDistribution);

// Reject distribution (transport admin rejects)
router.put('/:id/reject', authenticate, authorize('super_admin', 'transport_admin'), rejectDistribution);

export default router;

