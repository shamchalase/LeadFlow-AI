import { Prisma, WhatsAppStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { isManagementRole } from '../../middleware/rbac.middleware';
import { AuthContext } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import {
  decryptSecret,
  encryptSecret,
  generateSecureToken,
  verifyHmacSignature,
} from '../../utils/crypto';

export const APPROVED_WHATSAPP_TEMPLATES = [
  {
    name: 'welcome_optin',
    label: 'Welcome Opt-in Greeting',
    body: 'Hello {{1}}, thank you for opting in to updates from {{2}}. Reply anytime to speak with our team.',
  },
  {
    name: 'followup_reminder',
    label: 'Appointment / Follow-up Check-in',
    body: 'Hi {{1}}, checking in ahead of our scheduled discussion about {{2}}. Let us know if you need any changes.',
  },
  {
    name: 'proposal_ready',
    label: 'Proposal Ready Notification',
    body: 'Hi {{1}}, your tailored proposal from {{2}} has been sent to your email. Reply if you would like to review it together.',
  },
];

export const getWhatsAppStatus = async (organizationId: string) => {
  const integration = await prisma.integration.findUnique({
    where: {
      organizationId_provider: { organizationId, provider: 'whatsapp' },
    },
  });

  const config = (integration?.config || {}) as Record<string, unknown>;
  const mode =
    integration?.mode === 'live' && integration?.isEnabled
      ? 'meta'
      : env.whatsappMode;

  return {
    provider: 'whatsapp',
    mode,
    isEnabled: integration?.isEnabled ?? true,
    phoneNumberId: config.phoneNumberId || env.whatsappPhoneNumberId || 'mock-phone-id',
    lastStatus: mode === 'meta' ? integration?.lastStatus || 'connected' : 'mock',
    note:
      mode === 'mock'
        ? 'Running in local Mock WhatsApp Adapter mode (no Meta API credentials required).'
        : 'Configured for Meta WhatsApp Business Cloud API.',
  };
};

export const configureWhatsApp = async (
  organizationId: string,
  input: {
    mode: 'mock' | 'live';
    phoneNumberId?: string;
    businessAccountId?: string;
    accessToken?: string;
    isEnabled: boolean;
  }
) => {
  const encryptedSecrets = input.accessToken
    ? encryptSecret(input.accessToken, env.jwtAccessSecret)
    : undefined;

  const configPayload = {
    phoneNumberId: input.phoneNumberId || '',
    businessAccountId: input.businessAccountId || '',
  };

  const lastStatus =
    input.mode === 'mock'
      ? 'mock'
      : input.isEnabled
      ? 'connected'
      : 'disconnected';

  return prisma.integration.upsert({
    where: {
      organizationId_provider: { organizationId, provider: 'whatsapp' },
    },
    update: {
      mode: input.mode,
      isEnabled: input.isEnabled,
      config: configPayload,
      ...(encryptedSecrets ? { encryptedSecrets } : {}),
      lastCheckedAt: new Date(),
      lastStatus,
    },
    create: {
      organizationId,
      provider: 'whatsapp',
      mode: input.mode,
      isEnabled: input.isEnabled,
      config: configPayload,
      encryptedSecrets: encryptedSecrets || null,
      lastCheckedAt: new Date(),
      lastStatus,
    },
  });
};

export const sendWhatsAppMessage = async (
  auth: AuthContext,
  input: {
    leadId?: string;
    phoneNumber: string;
    messageBody: string;
    templateName?: string;
    confirmOptIn?: boolean;
  }
) => {
  let validLeadId: string | null = null;

  if (input.leadId) {
    const lead = await prisma.lead.findFirst({
      where: {
        id: input.leadId,
        organizationId: auth.organizationId,
        isArchived: false,
      },
    });
    if (!lead) throw new ApiError(404, 'Lead not found');
    if (!isManagementRole(auth.role) && lead.assignedToId !== auth.userId) {
      throw new ApiError(403, 'Not authorized to message this lead');
    }

    if (!lead.whatsappOptIn && !input.confirmOptIn) {
      throw new ApiError(
        400,
        'Lead has not opted in to WhatsApp messaging. Record opt-in consent before sending.'
      );
    }

    if (!lead.whatsappOptIn && input.confirmOptIn) {
      await prisma.lead.update({
        where: { id: lead.id },
        data: { whatsappOptIn: true },
      });
    }

    validLeadId = lead.id;
  }

  const integration = await prisma.integration.findUnique({
    where: {
      organizationId_provider: {
        organizationId: auth.organizationId,
        provider: 'whatsapp',
      },
    },
  });

  const config = (integration?.config || {}) as Record<string, unknown>;
  const useMetaLive =
    integration?.mode === 'live' &&
    integration?.isEnabled &&
    integration?.encryptedSecrets &&
    config.phoneNumberId;

  if (!useMetaLive) {
    const mockId = `wamid.mock.${generateSecureToken(8)}`;
    const log = await prisma.whatsAppLog.create({
      data: {
        organizationId: auth.organizationId,
        leadId: validLeadId,
        sentById: auth.userId,
        direction: 'outbound',
        phoneNumber: input.phoneNumber,
        templateName: input.templateName || null,
        messageBody: input.messageBody,
        providerMode: 'mock',
        externalMessageId: mockId,
        status: 'delivered',
      },
    });

    if (validLeadId) {
      await prisma.lead.update({
        where: { id: validLeadId },
        data: { lastActivityAt: new Date() },
      });
      await prisma.leadActivity.create({
        data: {
          organizationId: auth.organizationId,
          leadId: validLeadId,
          actorId: auth.userId,
          type: 'whatsapp',
          title: 'WhatsApp message sent (Mock Adapter)',
          description: input.messageBody,
        },
      });
    }

    return log;
  }

  const token = decryptSecret(integration.encryptedSecrets!, env.jwtAccessSecret);
  const phoneId = String(config.phoneNumberId);
  const log = await prisma.whatsAppLog.create({
    data: {
      organizationId: auth.organizationId,
      leadId: validLeadId,
      sentById: auth.userId,
      direction: 'outbound',
      phoneNumber: input.phoneNumber,
      templateName: input.templateName || null,
      messageBody: input.messageBody,
      providerMode: 'meta',
      status: 'queued',
    },
  });

  try {
    const res = await fetch(`${env.whatsappApiUrl}/${phoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: input.phoneNumber,
        type: 'text',
        text: { body: input.messageBody },
      }),
    });

    const payload = (await res.json()) as {
      messages?: Array<{ id: string }>;
      error?: { message: string };
    };

    if (!res.ok) {
      throw new Error(payload.error?.message || `Meta API error ${res.status}`);
    }

    const updated = await prisma.whatsAppLog.update({
      where: { id: log.id },
      data: {
        externalMessageId: payload.messages?.[0]?.id || null,
        status: 'sent',
      },
    });

    if (validLeadId) {
      await prisma.leadActivity.create({
        data: {
          organizationId: auth.organizationId,
          leadId: validLeadId,
          actorId: auth.userId,
          type: 'whatsapp',
          title: 'WhatsApp message sent',
          description: input.messageBody,
        },
      });
    }
    return updated;
  } catch (err) {
    return prisma.whatsAppLog.update({
      where: { id: log.id },
      data: {
        status: 'failed',
        errorMessage: err instanceof Error ? err.message : 'Meta API error',
      },
    });
  }
};

export const listWhatsAppLogs = async (
  auth: AuthContext,
  query: Record<string, unknown>
) => {
  const where: Prisma.WhatsAppLogWhereInput = {
    organizationId: auth.organizationId,
  };
  if (typeof query.leadId === 'string' && query.leadId) {
    where.leadId = query.leadId;
  }

  return prisma.whatsAppLog.findMany({
    where,
    include: {
      lead: { select: { id: true, fullName: true, phone: true } },
      sentBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
};

export const handleMetaWebhook = async (
  rawBody: Buffer | undefined,
  signatureHeader: string | undefined,
  body: Record<string, unknown>
) => {
  if (env.whatsappAppSecret) {
    const sig = (signatureHeader || '').replace(/^sha256=/, '');
    if (!rawBody || !verifyHmacSignature(rawBody, sig, env.whatsappAppSecret)) {
      throw new ApiError(401, 'Invalid WhatsApp webhook signature');
    }
  }

  const entries = Array.isArray(body.entry) ? body.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray((entry as Record<string, unknown>).changes)
      ? ((entry as Record<string, unknown>).changes as Array<Record<string, unknown>>)
      : [];
    for (const change of changes) {
      const value = (change.value || {}) as Record<string, unknown>;
      const statuses = Array.isArray(value.statuses)
        ? (value.statuses as Array<Record<string, unknown>>)
        : [];
      for (const st of statuses) {
        if (typeof st.id === 'string' && typeof st.status === 'string') {
          await prisma.whatsAppLog.updateMany({
            where: { externalMessageId: st.id },
            data: { status: st.status as WhatsAppStatus },
          });
        }
      }
    }
  }

  return { received: true };
};

export const simulateInboundMockMessage = async (
  auth: AuthContext,
  input: { leadId: string; messageBody: string }
) => {
  const lead = await prisma.lead.findFirst({
    where: {
      id: input.leadId,
      organizationId: auth.organizationId,
      isArchived: false,
    },
  });
  if (!lead) throw new ApiError(404, 'Lead not found');

  const log = await prisma.whatsAppLog.create({
    data: {
      organizationId: auth.organizationId,
      leadId: lead.id,
      direction: 'inbound',
      phoneNumber: lead.phone || '+10000000000',
      messageBody: input.messageBody,
      providerMode: 'mock',
      externalMessageId: `wamid.in.${generateSecureToken(8)}`,
      status: 'received',
    },
  });

  await prisma.leadActivity.create({
    data: {
      organizationId: auth.organizationId,
      leadId: lead.id,
      type: 'whatsapp',
      title: 'Inbound WhatsApp reply (Mock)',
      description: input.messageBody,
    },
  });

  return log;
};
