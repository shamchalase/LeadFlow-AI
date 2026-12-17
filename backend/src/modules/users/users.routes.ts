import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as usersController from './users.controller';
import {
  inviteEmployeeSchema,
  updateEmployeeSchema,
  updateProfileSchema,
} from './users.validator';

const router = Router();

router.use(authenticate);

router.get('/', usersController.listUsers);
router.patch('/me', validateRequest(updateProfileSchema), usersController.updateProfile);

router.post(
  '/invite',
  requireRoles('organization_owner', 'super_admin'),
  validateRequest(inviteEmployeeSchema),
  usersController.inviteEmployee
);

router.patch(
  '/:id',
  requireRoles('organization_owner', 'super_admin'),
  validateRequest(updateEmployeeSchema),
  usersController.updateEmployee
);

router.delete(
  '/:id',
  requireRoles('organization_owner', 'super_admin'),
  usersController.removeEmployee
);

router.delete(
  '/invitations/:id',
  requireRoles('organization_owner', 'super_admin'),
  usersController.revokeInvitation
);

export default router;
