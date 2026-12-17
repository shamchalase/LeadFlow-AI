import { EmailStatus, Prisma } from '@prisma/client';
import nodemailer from 'nodemailer';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { isManagementRole } from '../../middleware/rbac.middleware';
import { AuthContext } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import { decryptSecret, encryptSecret } from '../../utils/crypto';

export const EMAIL_TEMPLATES = [
  {
    name: 'welcome_intro',
    label: 'Initial Introduction',
    subject: 'Great connecting with you, {{name}}!',
    body: 'Hi {{name}},\n\nThank you for reaching out to us. I would love to learn more about your goals at {{company}} and share how we can help.\n\nAre you available for a quick 15-minute call this week?\n\nBest regards,\n{{sender}}',
  },
  {
    name: 'proposal_follow_up',
    label: 'Proposal Follow-Up',
    subject: 'Following up on our proposal for {{company}}',
    body: 'Hi {{name}},\n\nI wanted to check in and see if you had any questions regarding the proposal we shared.\n\nHappy to jump on a call anytime.\n\nBest regards,\n{{sender}}',
  },
  {
    name: 'meeting_confirmation',
    label: 'Meeting Confirmation',
    subject: 'Confirming our upcoming meeting',
    body: 'Hi {{name}},\n\nLooking forward to speaking with you soon. Please let me know if you need to reschedule.\n\nBest regards,\n{{sender}}',
  },
];

interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  fromName: string;
  fromEmail: string;
}

const getOrgSmtpSettings = async (organizationId?: string): Promise<SmtpSettings> => {
  if (organizationId) {
    const integration = await prisma.integration.findUnique({
      where: {
        organizationId_provider: { organizationId, provider: 'smtp' },
      },
    });

    const config = (integration?.config || {}) as Record<string, unknown>;
    if (integration && integration.isEnabled && config.host) {
      let pass = '';
      if (integration.encryptedSecrets) {
        try {
          pass = decryptSecret(integration.encryptedSecrets, env.jwtAccessSecret);
        } catch {
          pass = '';
        }
      }
      return {
        host: String(config.host),
        port: Number(config.port || 587),
        secure: Boolean(config.secure),
        user: config.user ? String(config.user) : undefined,
        pass: pass || undefined,
        fromName: String(config.fromName || env.smtpFromName),
        fromEmail: String(config.fromEmail || env.smtpFromEmail),
      };
    }
  }

  return {
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    user: env.smtpUser || undefined,
    pass: env.smtpPass || undefined,
    fromName: env.smtpFromName,
    fromEmail: env.smtpFromEmail,
  };
};

const createTransporter = (smtp: SmtpSettings) => {
  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    ...(smtp.user && smtp.pass
      ? { auth: { user: smtp.user, pass: smtp.pass } }
      : {}),
  });
};

export const sendTransactionalEmail = async (input: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}) => {
  const smtp = await getOrgSmtpSettings();
  const transporter = createTransporter(smtp);
  return transporter.sendMail({
    from: `"${smtp.fromName}" <${smtp.fromEmail}>`,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
};

export const sendCustomerEmail = async (
  auth: AuthContext,
  input: {
    leadId?: string;
    toEmail: string;
    subject: string;
    body: string;
    templateName?: string;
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
      throw new ApiError(403, 'Not authorized to email this lead');
    }
    validLeadId = lead.id;
  }

  const emailLog = await prisma.emailLog.create({
    data: {
      organizationId: auth.organizationId,
      leadId: validLeadId,
      sentById: auth.userId,
      toEmail: input.toEmail.toLowerCase(),
      subject: input.subject,
      body: input.body,
      templateName: input.templateName || null,
      status: 'queued',
    },
  });

  const smtp = await getOrgSmtpSettings(auth.organizationId);
  const transporter = createTransporter(smtp);

  try {
    const info = await transporter.sendMail({
      from: `"${smtp.fromName}" <${smtp.fromEmail}>`,
      to: input.toEmail,
      subject: input.subject,
      text: input.body,
      html: `<div style="font-family:sans-serif;white-space:pre-line;">${input.body.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>`,
    });

    const updated = await prisma.emailLog.update({
      where: { id: emailLog.id },
      data: {
        status: 'sent',
        messageId: info.messageId,
        sentAt: new Date(),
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
          type: 'email',
          title: `Email sent: ${input.subject}`,
          description: `Sent to ${input.toEmail}`,
        },
      });
    }
    return updated;
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'SMTP delivery error';
    logger.warn('Email sending failed', { emailLogId: emailLog.id, errMsg });
    return prisma.emailLog.update({
      where: { id: emailLog.id },
      data: { status: 'failed', errorMessage: errMsg },
    });
  }
};

export const retryFailedEmail = async (auth: AuthContext, emailLogId: string) => {
  const emailLog = await prisma.emailLog.findFirst({
    where: { id: emailLogId, organizationId: auth.organizationId },
  });

  if (!emailLog) {
    throw new ApiError(404, 'Email log not found');
  }
  if (emailLog.status !== 'failed') {
    throw new ApiError(400, 'Only failed emails can be retried');
  }

  const smtp = await getOrgSmtpSettings(auth.organizationId);
  const transporter = createTransporter(smtp);

  try {
    const info = await transporter.sendMail({
      from: `"${smtp.fromName}" <${smtp.fromEmail}>`,
      to: emailLog.toEmail,
      subject: emailLog.subject,
      text: emailLog.body,
    });
    return prisma.emailLog.update({
      where: { id: emailLog.id },
      data: {
        retryCount: { increment: 1 },
        status: 'sent',
        messageId: info.messageId,
        errorMessage: null,
        sentAt: new Date(),
      },
    });
  } catch (err) {
    return prisma.emailLog.update({
      where: { id: emailLog.id },
      data: {
        retryCount: { increment: 1 },
        status: 'failed',
        errorMessage: err instanceof Error ? err.message : 'Retry failed',
      },
    });
  }
};

export const listEmailLogs = async (
  auth: AuthContext,
  query: Record<string, unknown>
) => {
  const where: Prisma.EmailLogWhereInput = {
    organizationId: auth.organizationId,
  };
  if (typeof query.leadId === 'string' && query.leadId) {
    where.leadId = query.leadId;
  }
  if (typeof query.status === 'string' && query.status) {
    where.status = query.status as EmailStatus;
  }
  if (!isManagementRole(auth.role)) {
    where.sentById = auth.userId;
  }

  return prisma.emailLog.findMany({
    where,
    include: {
      lead: { select: { id: true, fullName: true, email: true } },
      sentBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
};

export const configureOrgSmtp = async (
  organizationId: string,
  input: {
    host: string;
    port: number;
    secure: boolean;
    user?: string;
    pass?: string;
    fromName: string;
    fromEmail: string;
    isEnabled: boolean;
  }
) => {
  const encryptedSecrets = input.pass
    ? encryptSecret(input.pass, env.jwtAccessSecret)
    : undefined;

  const configPayload = {
    host: input.host,
    port: input.port,
    secure: input.secure,
    user: input.user || '',
    fromName: input.fromName,
    fromEmail: input.fromEmail,
  };

  return prisma.integration.upsert({
    where: { organizationId_provider: { organizationId, provider: 'smtp' } },
    update: {
      isEnabled: input.isEnabled,
      mode: 'live',
      config: configPayload,
      ...(encryptedSecrets ? { encryptedSecrets } : {}),
      lastCheckedAt: new Date(),
      lastStatus: input.isEnabled ? 'connected' : 'disconnected',
    },
    create: {
      organizationId,
      provider: 'smtp',
      isEnabled: input.isEnabled,
      mode: 'live',
      config: configPayload,
      encryptedSecrets: encryptedSecrets || null,
      lastCheckedAt: new Date(),
      lastStatus: input.isEnabled ? 'connected' : 'disconnected',
    },
  });
};
