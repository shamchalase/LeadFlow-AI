import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as chatController from './chat.controller';
import { createConversationSchema, sendMessageSchema } from './chat.controller';

const router = Router();

router.use(authenticate);

router.get('/conversations', chatController.listConversations);
router.post(
  '/conversations',
  validateRequest(createConversationSchema),
  chatController.createConversation
);
router.get('/conversations/:id/messages', chatController.listMessages);
router.post(
  '/conversations/:id/messages',
  validateRequest(sendMessageSchema),
  chatController.sendMessage
);
router.patch('/conversations/:id/read', chatController.markRead);

export default router;
