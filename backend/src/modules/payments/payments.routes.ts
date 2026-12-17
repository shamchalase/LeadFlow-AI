import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as paymentsController from './payments.controller';
import { checkoutSchema, verifyOrderSchema } from './payments.controller';

const router = Router();

// Signed webhook endpoints (authenticated via cryptographic webhook signatures)
router.post('/webhooks/stripe', paymentsController.stripeWebhook);
router.post('/webhooks/razorpay', paymentsController.razorpayWebhook);

router.use(authenticate);

router.post(
  '/checkout',
  requireRoles('organization_owner', 'super_admin'),
  validateRequest(checkoutSchema),
  paymentsController.createOrder
);

router.post(
  '/verify',
  requireRoles('organization_owner', 'super_admin'),
  validateRequest(verifyOrderSchema),
  paymentsController.verifyOrder
);

export default router;
