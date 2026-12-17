import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { authRateLimiter } from '../../middleware/rateLimit.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import * as authController from './auth.controller';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerInvitedUserSchema,
  registerOrganizationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.validator';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validateRequest(registerOrganizationSchema),
  authController.registerOrganization
);

router.post(
  '/register-invited',
  authRateLimiter,
  validateRequest(registerInvitedUserSchema),
  authController.registerInvited
);

router.post('/login', authRateLimiter, validateRequest(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

router.post(
  '/forgot-password',
  authRateLimiter,
  validateRequest(forgotPasswordSchema),
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authRateLimiter,
  validateRequest(resetPasswordSchema),
  authController.resetPassword
);

router.post('/verify-email', validateRequest(verifyEmailSchema), authController.verifyEmail);

router.post(
  '/change-password',
  authenticate,
  validateRequest(changePasswordSchema),
  authController.changePassword
);

router.get('/me', authenticate, authController.getMe);

export default router;
