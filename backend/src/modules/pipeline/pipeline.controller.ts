import { Request, Response } from 'express';
import { z } from 'zod';
import { LEAD_STATUSES } from '../../types/common';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as pipelineService from './pipeline.service';

export const moveStageSchema = z.object({
  body: z.object({
    leadId: z.string().trim().min(1),
    stage: z.enum(LEAD_STATUSES),
  }),
});

export const getBoard = asyncHandler(async (req: Request, res: Response) => {
  const board = await pipelineService.getPipelineBoard(
    req.auth!,
    req.query as Record<string, unknown>
  );
  return sendSuccess(res, 200, 'Pipeline board fetched', board);
});

export const moveStage = asyncHandler(async (req: Request, res: Response) => {
  const lead = await pipelineService.moveLeadStage(
    req.auth!,
    req.body.leadId,
    req.body.stage
  );
  return sendSuccess(res, 200, 'Lead stage updated', lead);
});
