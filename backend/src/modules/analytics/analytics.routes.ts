import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import * as analyticsController from './analytics.controller';

const router = Router();

router.use(authenticate);

router.get('/dashboard', analyticsController.getDashboard);
router.get('/export/csv', analyticsController.exportCsv);
router.get('/export/pdf', analyticsController.exportPdf);

export default router;
