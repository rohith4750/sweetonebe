import { Router } from 'express';
import { login } from '../controllers/auth.controller';
import { validate, loginValidation } from '../middleware/validation';

const router = Router();

router.post('/login', validate(loginValidation), login);

export default router;

