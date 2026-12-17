import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as aiService from './ai.service';

export const getStatus = asyncHandler(async (req: Request, res: Response) => {
  const status = await aiService.getAiStatus(req.auth!);
  return sendSuccess(res, 200, 'AI status fetched', status);
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const settings = await aiService.updateAiSettings(req.auth!, req.body);
  return sendSuccess(res, 200, 'AI settings updated', settings);
});

export const emailDraft = asyncHandler(async (req: Request, res: Response) => {
  const draft = await aiService.generateEmailDraft(req.auth!, req.body);
  return sendSuccess(res, 200, 'AI email draft generated', draft);
});

export const summarizeLead = asyncHandler(async (req: Request, res: Response) => {
  const summary = await aiService.summarizeLead(req.auth!, req.body.leadId);
  return sendSuccess(res, 200, 'AI lead summary generated', summary);
});

export const followUpSuggestion = asyncHandler(async (req: Request, res: Response) => {
  const suggestion = await aiService.suggestFollowUp(req.auth!, req.body.leadId);
  return sendSuccess(res, 200, 'AI follow-up suggestion generated', suggestion);
});

export const qualifyLead = asyncHandler(async (req: Request, res: Response) => {
  const qualification = await aiService.qualifyLead(req.auth!, req.body);
  return sendSuccess(res, 200, 'AI lead qualification generated', qualification);
});

export const whatsappDraft = asyncHandler(async (req: Request, res: Response) => {
  const draft = await aiService.generateWhatsAppDraft(req.auth!, req.body);
  return sendSuccess(res, 200, 'AI WhatsApp draft generated', draft);
});

export const salesAssistant = asyncHandler(async (req: Request, res: Response) => {
  const reply = await aiService.askSalesAssistant(req.auth!, req.body.question);
  return sendSuccess(res, 200, 'AI assistant response generated', reply);
});
