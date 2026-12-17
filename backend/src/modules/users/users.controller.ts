import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as usersService from './users.service';

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const result = await usersService.listOrganizationUsers(
    req.auth!.organizationId,
    req.query as Record<string, unknown>
  );
  return sendSuccess(res, 200, 'Team members fetched', result);
});

export const inviteEmployee = asyncHandler(async (req: Request, res: Response) => {
  const result = await usersService.inviteOrCreateEmployee(
    req.auth!.organizationId,
    req.auth!.userId,
    req.body,
    req
  );
  return sendSuccess(res, 201, 'Team member processed', result);
});

export const updateEmployee = asyncHandler(async (req: Request, res: Response) => {
  const user = await usersService.updateEmployee(
    req.auth!.organizationId,
    req.params.id,
    req.auth!.userId,
    req.body,
    req
  );
  return sendSuccess(res, 200, 'Team member updated', user);
});

export const removeEmployee = asyncHandler(async (req: Request, res: Response) => {
  const result = await usersService.removeEmployee(
    req.auth!.organizationId,
    req.params.id,
    req.auth!.userId,
    req
  );
  return sendSuccess(res, 200, result.message);
});

export const revokeInvitation = asyncHandler(async (req: Request, res: Response) => {
  const invitation = await usersService.revokeInvitation(
    req.auth!.organizationId,
    req.params.id
  );
  return sendSuccess(res, 200, 'Invitation revoked', invitation);
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await usersService.updateOwnProfile(req.auth!.userId, req.body);
  return sendSuccess(res, 200, 'Profile updated', user);
});
