import { Router } from 'express';
import { getStatsSecteurs } from '../controllers/statistiqueController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/secteurs', authenticate, authorize('client'), getStatsSecteurs);

export default router;
