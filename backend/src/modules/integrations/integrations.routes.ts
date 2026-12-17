import { Request, Response, Router } from 'express';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { authenticate } from '../../middleware/auth.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { OllamaProvider } from '../ai/ai.provider';

const router = Router();

router.use(authenticate);

router.get(
  '/overview',
  asyncHandler(async (req: Request, res: Response) => {
    const organizationId = req.auth!.organizationId;
    const [integrations, org, ollamaHealth] = await Promise.all([
      prisma.integration.findMany({ where: { organizationId } }),
      prisma.organization.findUnique({ where: { id: organizationId } }),
      new OllamaProvider().checkHealth(),
    ]);

    const byProvider = Object.fromEntries(
      integrations.map((i) => [i.provider, i])
    );
    const smtpCfg = (byProvider.smtp?.config || {}) as Record<string, unknown>;
    const waCfg = (byProvider.whatsapp?.config || {}) as Record<string, unknown>;

    return sendSuccess(res, 200, 'Integrations overview fetched', {
      ollama: {
        provider: 'ollama',
        mode: 'local',
        model: org?.aiModel || env.ollamaDefaultModel,
        enabled: org?.aiEnabled ?? true,
        available: ollamaHealth.available,
        installedModels: ollamaHealth.models,
        error: ollamaHealth.error,
      },
      smtp: {
        provider: 'smtp',
        isEnabled: byProvider.smtp?.isEnabled ?? true,
        mode: byProvider.smtp?.isEnabled ? 'custom_smtp' : 'mailpit_local',
        host: smtpCfg.host || env.smtpHost,
        port: smtpCfg.port || env.smtpPort,
        fromEmail: smtpCfg.fromEmail || env.smtpFromEmail,
      },
      whatsapp: {
        provider: 'whatsapp',
        isEnabled: byProvider.whatsapp?.isEnabled ?? true,
        mode: byProvider.whatsapp?.mode || env.whatsappMode,
        lastStatus: byProvider.whatsapp?.lastStatus || 'mock',
        phoneNumberId: waCfg.phoneNumberId || 'mock-adapter',
      },
      billing: {
        mode: env.billingMode,
        stripeConfigured: Boolean(env.stripeSecretKey && env.stripeWebhookSecret),
        razorpayConfigured: Boolean(env.razorpayKeyId && env.razorpayKeySecret),
      },
    });
  })
);

export default router;
