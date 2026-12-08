import { Router } from 'express';
import { getSecteurs } from '../controllers/secteurSiteController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', authenticate, authorize('client'), getSecteurs);

export default router;