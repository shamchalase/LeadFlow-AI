import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { csvUpload } from '../../middleware/upload.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as leadsController from './leads.controller';
import {
  bulkAssignLeadsSchema,
  bulkStatusSchema,
  createLeadSchema,
  updateLeadSchema,
} from './leads.validator';

const router = Router();

router.use(authenticate);

router.get('/', leadsController.listLeads);
router.get('/export/csv', leadsController.exportCsv);
router.post('/import/csv', csvUpload.single('file'), leadsController.importCsv);

router.post(
  '/bulk/assign',
  requireRoles('organization_owner', 'manager', 'super_admin'),
  validateRequest(bulkAssignLeadsSchema),
  leadsController.bulkAssign
);

router.patch(
  '/bulk/status',
  validateRequest(bulkStatusSchema),
  leadsController.bulkStatus
);

router.post('/', validateRequest(createLeadSchema), leadsController.createLead);
router.get('/:id', leadsController.getLead);
router.patch('/:id', validateRequest(updateLeadSchema), leadsController.updateLead);
router.delete('/:id', leadsController.deleteLead);

export default router;
