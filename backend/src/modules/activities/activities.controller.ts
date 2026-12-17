import { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as activitiesService from './activities.service';

export const createActivitySchema = z.object({
  params: z.object({ leadId: z.string().trim().min(1) }),
  body: z.object({
    type: z.enum(['note', 'call', 'email', 'whatsapp', 'task']).default('note'),
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().max(2000).optional(),
  }),
});

export const listRecent = asyncHandler(async (req: Request, res: Response) => {
  const items = await activitiesService.getRecentOrganizationActivities(
    req.auth!,
    Number(req.query.limit || 15)
  );
  return sendSuccess(res, 200, 'Recent activities fetched', items);
});

export const listByLead = asyncHandler(async (req: Request, res: Response) => {
  const items = await activitiesService.listLeadActivities(
    req.auth!,
    req.params.leadId
  );
  return sendSuccess(res, 200, 'Lead activities fetched', items);
});

export const createForLead = asyncHandler(async (req: Request, res: Response) => {
  const activity = await activitiesService.addLeadActivity(
    req.auth!,
    req.params.leadId,
    req.body
  );
  return sendSuccess(res, 201, 'Activity recorded', activity);
});
