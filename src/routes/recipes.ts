import { Router } from 'express';
import {
  getRecipes,
  getRecipe,
  createRecipe,
  updateRecipe,
  deleteRecipe,
} from '../controllers/recipes.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate, recipeValidation } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, authorize('super_admin', 'kitchen_admin'), getRecipes);
router.get('/:id', authenticate, authorize('super_admin', 'kitchen_admin'), getRecipe);
router.post('/', authenticate, authorize('super_admin', 'kitchen_admin'), validate(recipeValidation), createRecipe);
router.put('/:id', authenticate, authorize('super_admin', 'kitchen_admin'), updateRecipe);
router.delete('/:id', authenticate, authorize('super_admin', 'kitchen_admin'), deleteRecipe);

export default router;

