import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as activitiesController from './activities.controller';

const router = Router();

router.use(authenticate);

router.get('/recent', activitiesController.listRecent);
router.get('/lead/:leadId', activitiesController.listByLead);
router.post(
  '/lead/:leadId',
  validateRequest(activitiesController.createActivitySchema),
  activitiesController.createForLead
);

export default router;
