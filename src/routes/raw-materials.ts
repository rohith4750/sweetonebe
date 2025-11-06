import { Router } from 'express';
import {
  getRawMaterials,
  getRawMaterial,
  createRawMaterial,
  updateRawMaterial,
  deleteRawMaterial,
} from '../controllers/raw-materials.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, rawMaterialValidation } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, authorize('super_admin', 'kitchen_admin'), getRawMaterials);
router.get('/:id', authenticate, authorize('super_admin', 'kitchen_admin'), getRawMaterial);
router.post('/', authenticate, authorize('super_admin', 'kitchen_admin'), validate(rawMaterialValidation), createRawMaterial);
router.put('/:id', authenticate, authorize('super_admin', 'kitchen_admin'), updateRawMaterial);
router.delete('/:id', authenticate, authorize('super_admin', 'kitchen_admin'), deleteRawMaterial);

export default router;

