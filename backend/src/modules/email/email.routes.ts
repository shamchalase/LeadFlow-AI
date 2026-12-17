import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as emailController from './email.controller';
import { configureSmtpSchema, sendEmailSchema } from './email.controller';

const router = Router();

router.use(authenticate);

router.get('/templates', emailController.getTemplates);
router.get('/logs', emailController.listLogs);
router.post('/send', validateRequest(sendEmailSchema), emailController.sendEmail);
router.post('/logs/:id/retry', emailController.retryEmail);
router.put(
  '/smtp-config',
  requireRoles('organization_owner', 'super_admin'),
  validateRequest(configureSmtpSchema),
  emailController.configureSmtp
);

export default router;
