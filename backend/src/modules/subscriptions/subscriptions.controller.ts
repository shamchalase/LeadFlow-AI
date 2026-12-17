import { Request, Response } from 'express';
import { z } from 'zod';
import { PLAN_CODES, PlanCode } from '../../types/common';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as subscriptionsService from './subscriptions.service';

export const updatePlanSchema = z.object({
  params: z.object({ code: z.enum(PLAN_CODES) }),
  body: z.object({
    monthlyPriceUsd: z.coerce.number().min(0).optional(),
    yearlyPriceUsd: z.coerce.number().min(0).optional(),
    isActive: z.boolean().optional(),
    limits: z
      .object({
        maxEmployees: z.coerce.number().int().min(1).optional(),
        maxLeads: z.coerce.number().int().min(10).optional(),
        aiEnabled: z.boolean().optional(),
        emailEnabled: z.boolean().optional(),
        whatsappEnabled: z.boolean().optional(),
        analyticsEnabled: z.boolean().optional(),
      })
      .optional(),
  }),
});

export const listPlans = asyncHandler(async (_req: Request, res: Response) => {
  const plans = await subscriptionsService.listPlans();
  return sendSuccess(res, 200, 'Plans fetched successfully', plans);
});

export const updatePlan = asyncHandler(async (req: Request, res: Response) => {
  const plan = await subscriptionsService.updatePlanByCode(
    req.params.code as PlanCode,
    req.body
  );
  return sendSuccess(res, 200, 'Plan updated successfully', plan);
});

export const getCurrent = asyncHandler(async (req: Request, res: Response) => {
  const result = await subscriptionsService.getCurrentSubscription(
    req.auth!.organizationId
  );
  return sendSuccess(res, 200, 'Subscription fetched successfully', result);
});

export const cancel = asyncHandler(async (req: Request, res: Response) => {
  const sub = await subscriptionsService.cancelSubscription(req.auth!);
  return sendSuccess(res, 200, 'Subscription will cancel at period end', sub);
});
