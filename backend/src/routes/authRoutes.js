import { Router } from 'express';
import { body } from 'express-validator';
import { login, me } from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateRequest.js';

const router = Router();

router.post('/login',[
    body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
    body('motDePasse').isString().notEmpty().withMessage('Password is required'),
    validateRequest,]
  ,login
);

router.get('/me', authenticate , me);

export default router;