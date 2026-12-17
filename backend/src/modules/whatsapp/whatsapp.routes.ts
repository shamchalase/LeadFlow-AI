import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as whatsappController from './whatsapp.controller';
import {
  configureWhatsAppSchema,
  sendWhatsAppSchema,
  simulateInboundSchema,
} from './whatsapp.controller';

const router = Router();

// Public Meta webhook verification & events
router.get('/webhook', whatsappController.verifyWebhook);
router.post('/webhook', whatsappController.receiveWebhook);

router.use(authenticate);

router.get('/status', whatsappController.getStatus);
router.get('/templates', whatsappController.getTemplates);
router.get('/logs', whatsappController.listLogs);
router.post('/send', validateRequest(sendWhatsAppSchema), whatsappController.sendMessage);
router.post(
  '/mock-inbound',
  validateRequest(simulateInboundSchema),
  whatsappController.simulateInbound
);
router.put(
  '/config',
  requireRoles('organization_owner', 'super_admin'),
  validateRequest(configureWhatsAppSchema),
  whatsappController.configure
);

export default router;
