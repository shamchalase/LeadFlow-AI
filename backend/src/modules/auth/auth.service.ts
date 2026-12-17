import { Prisma, User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { Request } from 'express';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { recordAuditLog } from '../../middleware/audit.middleware';
import { ApiError } from '../../utils/ApiError';
import { generateSecureToken, hashToken } from '../../utils/crypto';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt';
import { DEFAULT_PIPELINE_STAGES } from '../pipeline/pipeline.model';
import { ensureDefaultPlans } from '../subscriptions/plan.seed';
import { IRefreshTokenEntry } from '../users/user.model';

const BCRYPT_ROUNDS = 10;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const slugify = (name: string): string => {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${base || 'org'}-${generateSecureToken(3)}`;
};

export const sanitizeUserResponse = (user: User) => ({
  id: user.id,
  organizationId: user.organizationId,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  avatarUrl: user.avatarUrl,
  jobTitle: user.jobTitle,
  isActive: user.isActive,
  isEmailVerified: user.isEmailVerified,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

const parseRefreshTokens = (raw: Prisma.JsonValue): IRefreshTokenEntry[] => {
  if (!Array.isArray(raw)) return [];
  return raw as unknown as IRefreshTokenEntry[];
};

const issueTokensForUser = async (user: User) => {
  const tokenId = generateSecureToken(16);
  const accessToken = signAccessToken({
    sub: user.id,
    orgId: user.organizationId,
    role: user.role,
    email: user.email,
    name: user.name,
  });

  const refreshToken = signRefreshToken({
    sub: user.id,
    orgId: user.organizationId,
    tokenId,
  });

  const now = new Date();
  const existing = parseRefreshTokens(user.refreshTokens).filter(
    (t) => new Date(t.expiresAt) > now
  );
  existing.push({
    tokenId,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS).toISOString(),
    createdAt: now.toISOString(),
  });

  await prisma.user.update({
    where: { id: user.id },
    data: {
      refreshTokens: existing.slice(-5) as unknown as Prisma.InputJsonValue,
      lastLoginAt: now,
    },
  });

  return { accessToken, refreshToken };
};

export const registerOrganization = async (
  input: {
    name: string;
    email: string;
    password: string;
    companyName: string;
    industry?: string;
  },
  req: Request
) => {
  const normalizedEmail = input.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  await ensureDefaultPlans();

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const verificationToken = generateSecureToken(24);
  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  const { organization, user } = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: {
        name: input.companyName,
        slug: slugify(input.companyName),
        industry: input.industry || '',
        planCode: 'pro',
        status: 'active',
      },
    });

    const createdUser = await tx.user.create({
      data: {
        organizationId: org.id,
        name: input.name,
        email: normalizedEmail,
        passwordHash,
        role: 'organization_owner',
        jobTitle: 'Founder / Owner',
        isActive: true,
        isEmailVerified: false,
        emailVerificationTokenHash: hashToken(verificationToken),
      },
    });

    await tx.organization.update({
      where: { id: org.id },
      data: { ownerId: createdUser.id },
    });

    await tx.pipeline.create({
      data: {
        organizationId: org.id,
        name: 'Default Sales Pipeline',
        isDefault: true,
        stages: DEFAULT_PIPELINE_STAGES as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.subscription.create({
      data: {
        organizationId: org.id,
        planCode: 'pro',
        billingCycle: 'monthly',
        status: 'trialing',
        provider: 'demo',
        trialEndsAt,
        currentPeriodStart: new Date(),
        currentPeriodEnd: trialEndsAt,
      },
    });

    return { organization: org, user: createdUser };
  });

  const tokens = await issueTokensForUser(user);

  await recordAuditLog({
    req,
    organizationId: organization.id,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'organization.registered',
    resourceType: 'Organization',
    resourceId: organization.id,
    details: { companyName: organization.name },
  });

  return {
    user: sanitizeUserResponse(user),
    organization: {
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      planCode: organization.planCode,
      status: organization.status,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    verificationPreviewToken: env.isProd ? undefined : verificationToken,
  };
};

export const registerViaInvitation = async (
  input: { token: string; name: string; password: string },
  req: Request
) => {
  const tokenHash = hashToken(input.token);
  const invitation = await prisma.invitation.findFirst({
    where: { tokenHash, status: 'pending' },
    include: { organization: true },
  });

  if (!invitation) {
    throw new ApiError(400, 'Invalid or already used invitation token');
  }

  if (invitation.expiresAt < new Date()) {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: 'expired' },
    });
    throw new ApiError(400, 'This invitation has expired');
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: invitation.email },
  });
  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        organizationId: invitation.organizationId,
        name: input.name,
        email: invitation.email,
        passwordHash,
        role: invitation.role,
        isActive: true,
        isEmailVerified: true,
      },
    });

    await tx.invitation.update({
      where: { id: invitation.id },
      data: { status: 'accepted', acceptedAt: new Date() },
    });

    return created;
  });

  const tokens = await issueTokensForUser(user);

  await recordAuditLog({
    req,
    organizationId: invitation.organizationId,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'user.joined_via_invitation',
    resourceType: 'User',
    resourceId: user.id,
  });

  return {
    user: sanitizeUserResponse(user),
    organization: {
      id: invitation.organization.id,
      name: invitation.organization.name,
      slug: invitation.organization.slug,
      planCode: invitation.organization.planCode,
      status: invitation.organization.status,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

export const loginUser = async (
  input: { email: string; password: string },
  req: Request
) => {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    include: { organization: true },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated');
  }

  const isMatch = await bcrypt.compare(input.password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.organization.status === 'suspended' && user.role !== 'super_admin') {
    throw new ApiError(
      403,
      'Your organization is suspended. Please contact support.'
    );
  }

  const tokens = await issueTokensForUser(user);

  await recordAuditLog({
    req,
    organizationId: user.organizationId,
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'user.login',
    resourceType: 'User',
    resourceId: user.id,
  });

  return {
    user: sanitizeUserResponse(user),
    organization: {
      id: user.organization.id,
      name: user.organization.name,
      slug: user.organization.slug,
      logoUrl: user.organization.logoUrl,
      planCode: user.organization.planCode,
      status: user.organization.status,
      aiSettings: {
        provider: 'ollama',
        model: user.organization.aiModel,
        enabled: user.organization.aiEnabled,
      },
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

export const refreshSession = async (refreshToken: string | undefined) => {
  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token is missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account not found or inactive');
  }

  const incomingHash = hashToken(refreshToken);
  const tokensList = parseRefreshTokens(user.refreshTokens);
  const matchingIndex = tokensList.findIndex(
    (entry) =>
      entry.tokenId === decoded.tokenId &&
      entry.tokenHash === incomingHash &&
      new Date(entry.expiresAt) > new Date()
  );

  if (matchingIndex === -1) {
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokens: [] },
    });
    throw new ApiError(401, 'Refresh token invalidated. Please log in again.');
  }

  tokensList.splice(matchingIndex, 1);
  user.refreshTokens = tokensList as unknown as Prisma.JsonValue;
  const tokens = await issueTokensForUser(user);

  return {
    user: sanitizeUserResponse(user),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

export const logoutUser = async (
  refreshToken: string | undefined,
  userId?: string
) => {
  if (!refreshToken && !userId) return;

  if (refreshToken) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
      if (user) {
        const filtered = parseRefreshTokens(user.refreshTokens).filter(
          (entry) => entry.tokenId !== decoded.tokenId
        );
        await prisma.user.update({
          where: { id: user.id },
          data: { refreshTokens: filtered as unknown as Prisma.InputJsonValue },
        });
      }
      return;
    } catch {
      // Ignore expired/invalid cookie on logout
    }
  }

  if (userId) {
    await prisma.user.update({
      where: { id: userId },
      data: { refreshTokens: [] },
    });
  }
};

export const requestPasswordReset = async (email: string) => {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user) {
    return { message: 'If an account exists, a password reset link has been sent.' };
  }

  const rawToken = generateSecureToken(24);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordResetTokenHash: hashToken(rawToken),
      passwordResetExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  try {
    const { sendTransactionalEmail } = await import('../email/email.service');
    await sendTransactionalEmail({
      to: user.email,
      subject: 'LeadFlow AI - Reset Your Password',
      html: `<p>Hello ${user.name},</p><p>Use the reset token below or visit the reset link:</p><p><strong>${rawToken}</strong></p><p><a href="${env.frontendUrl}/forgot-password?token=${rawToken}">Reset Password</a></p><p>This link expires in 1 hour.</p>`,
    });
  } catch (err) {
    logger.warn('Password reset email dispatch skipped/failed', err);
  }

  return {
    message: 'If an account exists, a password reset link has been sent.',
    resetTokenPreview: env.isProd ? undefined : rawToken,
  };
};

export const resetPassword = async (token: string, newPassword: string) => {
  const tokenHash = hashToken(token);
  const user = await prisma.user.findFirst({
    where: {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { gt: new Date() },
    },
  });

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
      refreshTokens: [],
    },
  });

  return { message: 'Password has been reset successfully. Please log in.' };
};

export const verifyUserEmail = async (token: string) => {
  const tokenHash = hashToken(token);
  const user = await prisma.user.findFirst({
    where: { emailVerificationTokenHash: tokenHash },
  });

  if (!user) {
    throw new ApiError(400, 'Invalid email verification token');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      isEmailVerified: true,
      emailVerificationTokenHash: null,
    },
  });

  return { message: 'Email verified successfully' };
};

export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
  return { message: 'Password updated successfully' };
};

export const getCurrentProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { organization: true },
  });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: user.organizationId },
  });

  return {
    user: sanitizeUserResponse(user),
    organization: user.organization
      ? {
          id: user.organization.id,
          name: user.organization.name,
          slug: user.organization.slug,
          logoUrl: user.organization.logoUrl,
          industry: user.organization.industry,
          timezone: user.organization.timezone,
          currency: user.organization.currency,
          planCode: user.organization.planCode,
          status: user.organization.status,
          aiSettings: {
            provider: 'ollama',
            model: user.organization.aiModel,
            enabled: user.organization.aiEnabled,
          },
          preferences: {
            autoAssignLeads: user.organization.autoAssignLeads,
            followUpReminderMinutes: user.organization.followUpReminderMinutes,
            allowEmployeeCsvExport: user.organization.allowEmployeeCsvExport,
          },
        }
      : null,
    subscription: subscription
      ? {
          planCode: subscription.planCode,
          status: subscription.status,
          billingCycle: subscription.billingCycle,
          currentPeriodEnd: subscription.currentPeriodEnd,
          trialEndsAt: subscription.trialEndsAt,
        }
      : null,
  };
};
