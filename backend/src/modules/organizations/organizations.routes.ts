import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { logoUpload } from '../../middleware/upload.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as orgController from './organizations.controller';
import {
  updateOrganizationSchema,
  updateOrgStatusSchema,
} from './organizations.validator';

const router = Router();

router.use(authenticate);

router.get('/current', orgController.getCurrent);

router.patch(
  '/current',
  requireRoles('organization_owner', 'super_admin'),
  validateRequest(updateOrganizationSchema),
  orgController.updateCurrent
);

router.post(
  '/current/logo',
  requireRoles('organization_owner', 'super_admin'),
  logoUpload.single('logo'),
  orgController.uploadLogo
);

router.get(
  '/current/audit-logs',
  requireRoles('organization_owner', 'manager', 'super_admin'),
  orgController.getAuditLogs
);

// Super Admin endpoints
router.get(
  '/platform/overview',
  requireRoles('super_admin'),
  orgController.getPlatformOverview
);

router.patch(
  '/platform/:id/status',
  requireRoles('super_admin'),
  validateRequest(updateOrgStatusSchema),
  orgController.updateOrganizationStatus
);

router.get(
  '/platform/audit-logs',
  requireRoles('super_admin'),
  orgController.getPlatformAuditLogs
);

export default router;
