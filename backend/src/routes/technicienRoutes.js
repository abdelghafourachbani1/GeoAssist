import { Router } from 'express';
import { patchPosition , patchDisponibilite} from '../controllers/technicienController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = Router();
router.patch('/me/position', authenticate, authorize('technicien'), patchPosition);
router.patch('/me/disponibilite', authenticate, authorize('technicien'), patchDisponibilite);

export default router;