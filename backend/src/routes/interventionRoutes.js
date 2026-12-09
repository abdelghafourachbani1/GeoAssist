import { Router } from 'express';
import { body } from 'express-validator';
import { getInterventionById,getInterventions,postIntervention , getProchesInterventions} from '../controllers/interventionController.js';import { authenticate, authorize } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateRequest.js';

const router = Router();

router.post('/',authenticate,authorize('client'),
  [
    body('titre').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    validateRequest,
  ],
  postIntervention
);
router.get('/', authenticate, getInterventions);
router.get('/proches', authenticate, authorize('technicien'), getProchesInterventions);
router.get('/:id', authenticate, getInterventionById);

export default router;