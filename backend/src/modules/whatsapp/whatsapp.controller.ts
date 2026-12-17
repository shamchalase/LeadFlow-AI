import { Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as whatsappService from './whatsapp.service';

export const sendWhatsAppSchema = z.object({
  body: z.object({
    leadId: z.string().trim().optional(),
    phoneNumber: z.string().trim().min(5, 'Phone number is required').max(30),
    messageBody: z.string().trim().min(1, 'Message is required').max(2000),
    templateName: z.string().trim().optional(),
    confirmOptIn: z.boolean().optional(),
  }),
});

export const configureWhatsAppSchema = z.object({
  body: z.object({
    mode: z.enum(['mock', 'live']).default('mock'),
    phoneNumberId: z.string().trim().optional(),
    businessAccountId: z.string().trim().optional(),
    accessToken: z.string().trim().optional(),
    isEnabled: z.boolean().default(true),
  }),
});

export const simulateInboundSchema = z.object({
  body: z.object({
    leadId: z.string().trim().min(1),
    messageBody: z.string().trim().min(1).max(2000),
  }),
});

export const getStatus = asyncHandler(async (req: Request, res: Response) => {
  const status = await whatsappService.getWhatsAppStatus(req.auth!.organizationId);
  return sendSuccess(res, 200, 'WhatsApp status fetched', status);
});

export const getTemplates = asyncHandler(async (_req: Request, res: Response) => {
  return sendSuccess(
    res,
    200,
    'WhatsApp templates fetched',
    whatsappService.APPROVED_WHATSAPP_TEMPLATES
  );
});

export const listLogs = asyncHandler(async (req: Request, res: Response) => {
  const logs = await whatsappService.listWhatsAppLogs(
    req.auth!,
    req.query as Record<string, unknown>
  );
  return sendSuccess(res, 200, 'WhatsApp history fetched', logs);
});

export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const log = await whatsappService.sendWhatsAppMessage(req.auth!, req.body);
  return sendSuccess(res, 200, 'WhatsApp message processed', log);
});

export const configure = asyncHandler(async (req: Request, res: Response) => {
  const integration = await whatsappService.configureWhatsApp(
    req.auth!.organizationId,
    req.body
  );
  return sendSuccess(res, 200, 'WhatsApp settings updated', integration);
});

export const simulateInbound = asyncHandler(async (req: Request, res: Response) => {
  const log = await whatsappService.simulateInboundMockMessage(req.auth!, req.body);
  return sendSuccess(res, 201, 'Simulated inbound WhatsApp message recorded', log);
});

export const verifyWebhook = asyncHandler(async (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === env.whatsappVerifyToken) {
    return res.status(200).send(String(challenge || ''));
  }
  throw new ApiError(403, 'Webhook verification failed');
});

export const receiveWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.get('x-hub-signature-256');
  const result = await whatsappService.handleMetaWebhook(
    req.rawBody,
    signature,
    req.body
  );
  return sendSuccess(res, 200, 'Webhook processed', result);
});
