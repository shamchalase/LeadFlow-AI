import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as aiController from './ai.controller';
import {
  emailDraftSchema,
  leadIdAiSchema,
  qualifyLeadSchema,
  salesAssistantSchema,
  updateAiSettingsSchema,
  whatsappDraftSchema,
} from './ai.validator';

const router = Router();

router.use(authenticate);

router.get('/status', aiController.getStatus);
router.patch(
  '/settings',
  requireRoles('organization_owner', 'super_admin'),
  validateRequest(updateAiSettingsSchema),
  aiController.updateSettings
);

router.post('/email-draft', validateRequest(emailDraftSchema), aiController.emailDraft);
router.post('/lead-summary', validateRequest(leadIdAiSchema), aiController.summarizeLead);
router.post(
  '/follow-up-suggestion',
  validateRequest(leadIdAiSchema),
  aiController.followUpSuggestion
);
router.post('/qualify-lead', validateRequest(qualifyLeadSchema), aiController.qualifyLead);
router.post(
  '/whatsapp-draft',
  validateRequest(whatsappDraftSchema),
  aiController.whatsappDraft
);
router.post(
  '/sales-assistant',
  validateRequest(salesAssistantSchema),
  aiController.salesAssistant
);

export default router;
