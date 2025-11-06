import { Router } from 'express';
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/users.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, userValidation } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, authorize('super_admin'), getUsers);
router.post('/', authenticate, authorize('super_admin'), validate(userValidation), createUser);
router.put('/:id', authenticate, authorize('super_admin'), updateUser);
router.delete('/:id', authenticate, authorize('super_admin'), deleteUser);

export default router;

