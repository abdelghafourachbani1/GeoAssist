import { Router } from 'express';
import { body } from 'express-validator';
import { getSites, postSite } from '../controllers/secteurSiteController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateRequest.js';

const router = Router();

router.get('/', authenticate, authorize('client'), getSites);

router.post('/',authenticate,authorize('client'),
  [
    body('nom').trim().notEmpty().withMessage('Site name is required'),
    body('adresse').trim().notEmpty().withMessage('Site address is required'),
    validateRequest,
  ],
  postSite
);

export default router;