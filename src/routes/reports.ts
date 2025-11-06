import { Router } from 'express';
import {
  getDailyProductionSummary,
  getDistributionPerBranch,
  getBranchSalesPerformance,
  getRawMaterialUsage,
  getAlerts,
  exportPDFReport,
  exportExcelReport,
} from '../controllers/reports.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/daily-production', authenticate, authorize('super_admin', 'kitchen_admin'), getDailyProductionSummary);
router.get('/distribution', authenticate, authorize('super_admin', 'kitchen_admin'), getDistributionPerBranch);
router.get('/sales', authenticate, authorize('super_admin', 'kitchen_admin'), getBranchSalesPerformance);
router.get('/raw-materials-usage', authenticate, authorize('super_admin', 'kitchen_admin'), getRawMaterialUsage);
router.get('/alerts', authenticate, authorize('super_admin', 'kitchen_admin'), getAlerts);
router.get('/export/pdf', authenticate, authorize('super_admin', 'kitchen_admin'), exportPDFReport);
router.get('/export/excel', authenticate, authorize('super_admin', 'kitchen_admin'), exportExcelReport);

export default router;

