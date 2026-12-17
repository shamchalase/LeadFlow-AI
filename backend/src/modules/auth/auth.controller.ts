import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as authService from './auth.service';

export const registerOrganization = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerOrganization(req.body, req);
  res.cookie('leadflow_refresh_token', result.refreshToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') || 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return sendSuccess(res, 201, 'Organization registered successfully', {
    user: result.user,
    organization: result.organization,
    accessToken: result.accessToken,
    ...(result.verificationPreviewToken
      ? { verificationPreviewToken: result.verificationPreviewToken }
      : {}),
  });
});

export const registerInvited = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerViaInvitation(req.body, req);
  res.cookie('leadflow_refresh_token', result.refreshToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') || 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return sendSuccess(res, 201, 'Account created successfully', {
    user: result.user,
    organization: result.organization,
    accessToken: result.accessToken,
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body, req);
  res.cookie('leadflow_refresh_token', result.refreshToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') || 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return sendSuccess(res, 200, 'Login successful', {
    user: result.user,
    organization: result.organization,
    accessToken: result.accessToken,
  });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.leadflow_refresh_token;
  const result = await authService.refreshSession(token);
  res.cookie('leadflow_refresh_token', result.refreshToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') || 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return sendSuccess(res, 200, 'Session refreshed', {
    user: result.user,
    accessToken: result.accessToken,
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.leadflow_refresh_token;
  await authService.logoutUser(token, req.auth?.userId);
  res.clearCookie('leadflow_refresh_token', {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') || 'lax',
    path: '/api/v1/auth',
  });
  return sendSuccess(res, 200, 'Logged out successfully');
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.requestPasswordReset(req.body.email);
  return sendSuccess(res, 200, result.message, {
    ...(result.resetTokenPreview ? { resetTokenPreview: result.resetTokenPreview } : {}),
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.resetPassword(req.body.token, req.body.password);
  return sendSuccess(res, 200, result.message);
});

export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.verifyUserEmail(req.body.token);
  return sendSuccess(res, 200, result.message);
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.changePassword(
    req.auth!.userId,
    req.body.currentPassword,
    req.body.newPassword
  );
  return sendSuccess(res, 200, result.message);
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.getCurrentProfile(req.auth!.userId);
  return sendSuccess(res, 200, 'Profile fetched successfully', result);
});
