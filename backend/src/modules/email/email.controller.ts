import { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as emailService from './email.service';

export const sendEmailSchema = z.object({
  body: z.object({
    leadId: z.string().trim().optional(),
    toEmail: z.string().trim().email('Valid recipient email is required'),
    subject: z.string().trim().min(1, 'Subject is required').max(200),
    body: z.string().trim().min(1, 'Email body is required').max(15000),
    templateName: z.string().trim().optional(),
  }),
});

export const configureSmtpSchema = z.object({
  body: z.object({
    host: z.string().trim().min(1),
    port: z.coerce.number().int().min(1).max(65535),
    secure: z.boolean().default(false),
    user: z.string().trim().optional(),
    pass: z.string().optional(),
    fromName: z.string().trim().min(1),
    fromEmail: z.string().trim().email(),
    isEnabled: z.boolean().default(true),
  }),
});

export const getTemplates = asyncHandler(async (_req: Request, res: Response) => {
  return sendSuccess(res, 200, 'Email templates fetched', emailService.EMAIL_TEMPLATES);
});

export const listLogs = asyncHandler(async (req: Request, res: Response) => {
  const logs = await emailService.listEmailLogs(
    req.auth!,
    req.query as Record<string, unknown>
  );
  return sendSuccess(res, 200, 'Email history fetched', logs);
});

export const sendEmail = asyncHandler(async (req: Request, res: Response) => {
  const log = await emailService.sendCustomerEmail(req.auth!, req.body);
  return sendSuccess(
    res,
    log.status === 'sent' ? 200 : 202,
    log.status === 'sent'
      ? 'Email sent successfully'
      : 'Email recorded as failed (check SMTP/Mailpit configuration)',
    log
  );
});

export const retryEmail = asyncHandler(async (req: Request, res: Response) => {
  const log = await emailService.retryFailedEmail(req.auth!, req.params.id);
  return sendSuccess(res, 200, 'Email retry processed', log);
});

export const configureSmtp = asyncHandler(async (req: Request, res: Response) => {
  const integration = await emailService.configureOrgSmtp(
    req.auth!.organizationId,
    req.body
  );
  return sendSuccess(res, 200, 'SMTP settings saved', integration);
});
