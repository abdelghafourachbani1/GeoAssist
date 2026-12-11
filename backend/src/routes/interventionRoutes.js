import { Router } from 'express';
import { body } from 'express-validator';
import { getInterventionById,getInterventions,postIntervention , getProchesInterventions , patchDemarrer , postNote , patchCloturer , patchPriseEnCharge , patchStatut} from '../controllers/interventionController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateRequest.js';

const router = Router();

router.post('/',authenticate,authorize('client'),
  [
    body('titre').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    validateRequest,],postIntervention);
router.get('/', authenticate, getInterventions);
router.get('/proches', authenticate, authorize('technicien'), getProchesInterventions);
router.get('/:id', authenticate, getInterventionById);
router.patch('/:id/prise-en-charge', authenticate, authorize('technicien'), patchPriseEnCharge);
router.patch('/:id/statut', authenticate, authorize('technicien'), patchStatut);
router.patch('/:id/demarrer',authenticate,authorize('technicien'),patchDemarrer);
router.post('/:id/notes', authenticate,
  [
    body('texte').isString().withMessage('Note text is required').bail()
      .trim().isLength({ min: 1, max: 1000 }).withMessage('Note text must be between 1 and 1000 characters'),
    validateRequest,
  ],
  postNote);
router.patch('/:id/cloturer',authenticate,authorize('technicien'),patchCloturer);

export default router;
