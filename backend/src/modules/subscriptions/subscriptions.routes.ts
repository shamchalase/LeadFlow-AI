import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as subscriptionsController from './subscriptions.controller';
import { updatePlanSchema } from './subscriptions.controller';

const router = Router();

router.get('/plans', subscriptionsController.listPlans);

router.use(authenticate);

router.get('/current', subscriptionsController.getCurrent);
router.post(
  '/cancel',
  requireRoles('organization_owner', 'super_admin'),
  subscriptionsController.cancel
);

router.patch(
  '/plans/:code',
  requireRoles('super_admin'),
  validateRequest(updatePlanSchema),
  subscriptionsController.updatePlan
);

export default router;
