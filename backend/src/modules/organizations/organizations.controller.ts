import { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as organizationsService from './organizations.service';

export const getCurrent = asyncHandler(async (req: Request, res: Response) => {
  const result = await organizationsService.getCurrentOrganization(
    req.auth!.organizationId
  );
  return sendSuccess(res, 200, 'Organization fetched', result);
});

export const updateCurrent = asyncHandler(async (req: Request, res: Response) => {
  const organization = await organizationsService.updateCurrentOrganization(
    req.auth!.organizationId,
    req.body,
    req
  );
  return sendSuccess(res, 200, 'Organization updated', organization);
});

export const uploadLogo = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, 'Logo image file is required');
  }
  const logoUrl = `/uploads/logos/${req.file.filename}`;
  const organization = await organizationsService.updateOrganizationLogo(
    req.auth!.organizationId,
    logoUrl,
    req
  );
  return sendSuccess(res, 200, 'Organization logo updated', organization);
});

export const getAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const logs = await organizationsService.getOrganizationAuditLogs(
    req.auth!.organizationId,
    Number(req.query.limit || 50)
  );
  return sendSuccess(res, 200, 'Audit logs fetched', logs);
});

export const getPlatformOverview = asyncHandler(async (_req: Request, res: Response) => {
  const overview = await organizationsService.getPlatformOverview();
  return sendSuccess(res, 200, 'Platform overview fetched', overview);
});

export const updateOrganizationStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const org = await organizationsService.setOrganizationStatus(
      req.params.id,
      req.body.status,
      req
    );
    return sendSuccess(res, 200, 'Organization status updated', org);
  }
);

export const getPlatformAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const logs = await organizationsService.getSystemAuditLogs(
    Number(req.query.limit || 100)
  );
  return sendSuccess(res, 200, 'System audit logs fetched', logs);
});
