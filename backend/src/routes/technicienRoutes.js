import { Router } from 'express';
import { patchPosition } from '../controllers/technicienController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = Router();
router.patch('/me/position', authenticate, authorize('technicien'), patchPosition);

export default router;