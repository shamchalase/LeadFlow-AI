import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as pipelineController from './pipeline.controller';

const router = Router();

router.use(authenticate);

router.get('/board', pipelineController.getBoard);
router.patch(
  '/move',
  validateRequest(pipelineController.moveStageSchema),
  pipelineController.moveStage
);

export default router;
