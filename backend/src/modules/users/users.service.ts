import { Prisma, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { Request } from 'express';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { recordAuditLog } from '../../middleware/audit.middleware';
import { ApiError } from '../../utils/ApiError';
import { generateSecureToken, hashToken } from '../../utils/crypto';

const safeUserSelect = {
  id: true,
  organizationId: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  avatarUrl: true,
  jobTitle: true,
  isActive: true,
  isEmailVerified: true,
  lastLoginAt: true,
  isOnline: true,
  lastSeenAt: true,
  createdAt: true,
  updatedAt: true,
};

export const listOrganizationUsers = async (
  organizationId: string,
  query: Record<string, unknown>
) => {
  const where: Prisma.UserWhereInput = { organizationId };

  if (typeof query.role === 'string' && query.role) {
    where.role = query.role as UserRole;
  }
  if (typeof query.isActive === 'string') {
    where.isActive = query.isActive === 'true';
  }
  if (typeof query.search === 'string' && query.search.trim()) {
    const q = query.search.trim();
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { jobTitle: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [users, pendingInvitations] = await Promise.all([
    prisma.user.findMany({
      where,
      select: safeUserSelect,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.invitation.findMany({
      where: { organizationId, status: 'pending' },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return { users, pendingInvitations };
};

export const inviteOrCreateEmployee = async (
  organizationId: string,
  actorId: string,
  input: {
    name: string;
    email: string;
    role: 'organization_owner' | 'manager' | 'employee';
    jobTitle?: string;
    temporaryPassword?: string;
  },
  req: Request
) => {
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'A user with this email already exists');
  }

  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
  });
  const plan = await prisma.plan.findUnique({
    where: { code: subscription?.planCode || 'free' },
  });
  const limits = (plan?.limits || {}) as { maxEmployees?: number };
  const maxEmployees = limits.maxEmployees ?? 3;
  const currentUserCount = await prisma.user.count({
    where: { organizationId, isActive: true },
  });

  if (currentUserCount >= maxEmployees) {
    throw new ApiError(
      403,
      `Employee limit (${maxEmployees}) reached for your current plan. Upgrade to add more team members.`
    );
  }

  if (input.temporaryPassword) {
    const passwordHash = await bcrypt.hash(input.temporaryPassword, 10);
    const user = await prisma.user.create({
      data: {
        organizationId,
        name: input.name,
        email,
        passwordHash,
        role: input.role,
        jobTitle: input.jobTitle || '',
        isActive: true,
        isEmailVerified: true,
      },
      select: safeUserSelect,
    });

    await recordAuditLog({
      req,
      action: 'employee.created',
      resourceType: 'User',
      resourceId: user.id,
      details: { email: user.email, role: user.role },
    });

    return { mode: 'direct', user };
  }

  const rawToken = generateSecureToken(24);
  const invitation = await prisma.invitation.create({
    data: {
      organizationId,
      email,
      name: input.name,
      role: input.role,
      tokenHash: hashToken(rawToken),
      invitedById: actorId,
      status: 'pending',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  try {
    const { sendTransactionalEmail } = await import('../email/email.service');
    await sendTransactionalEmail({
      to: email,
      subject: 'You have been invited to LeadFlow AI',
      html: `<p>Hello ${input.name},</p><p>You were invited to join LeadFlow AI as <strong>${input.role}</strong>.</p><p>Invite token: <strong>${rawToken}</strong></p><p><a href="${env.frontendUrl}/register?invite=${rawToken}">Accept Invitation</a></p>`,
    });
  } catch (err) {
    logger.warn('Invitation email could not be delivered', err);
  }

  await recordAuditLog({
    req,
    action: 'employee.invited',
    resourceType: 'Invitation',
    resourceId: invitation.id,
    details: { email, role: input.role },
  });

  return {
    mode: 'invitation',
    invitation: {
      id: invitation.id,
      email: invitation.email,
      name: invitation.name,
      role: invitation.role,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
    },
    ...(env.isProd ? {} : { inviteTokenPreview: rawToken }),
  };
};

export const updateEmployee = async (
  organizationId: string,
  targetUserId: string,
  actorId: string,
  updates: {
    name?: string;
    role?: 'organization_owner' | 'manager' | 'employee';
    jobTitle?: string;
    phone?: string;
    isActive?: boolean;
  },
  req: Request
) => {
  const user = await prisma.user.findFirst({
    where: { id: targetUserId, organizationId },
  });
  if (!user) {
    throw new ApiError(404, 'Team member not found in your organization');
  }

  if (user.id === actorId && updates.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own account');
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: updates,
    select: safeUserSelect,
  });

  await recordAuditLog({
    req,
    action: 'employee.updated',
    resourceType: 'User',
    resourceId: user.id,
    details: updates,
  });

  return updated;
};

export const removeEmployee = async (
  organizationId: string,
  targetUserId: string,
  actorId: string,
  req: Request
) => {
  const user = await prisma.user.findFirst({
    where: { id: targetUserId, organizationId },
  });
  if (!user) {
    throw new ApiError(404, 'Team member not found in your organization');
  }

  if (user.id === actorId) {
    throw new ApiError(400, 'You cannot remove your own account');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { isActive: false, refreshTokens: [] },
  });

  await recordAuditLog({
    req,
    action: 'employee.deactivated',
    resourceType: 'User',
    resourceId: user.id,
    details: { email: user.email },
  });

  return { message: 'Team member removed successfully' };
};

export const revokeInvitation = async (
  organizationId: string,
  invitationId: string
) => {
  const invitation = await prisma.invitation.findFirst({
    where: { id: invitationId, organizationId, status: 'pending' },
  });
  if (!invitation) {
    throw new ApiError(404, 'Pending invitation not found');
  }

  return prisma.invitation.update({
    where: { id: invitation.id },
    data: { status: 'revoked' },
  });
};

export const updateOwnProfile = async (
  userId: string,
  updates: { name?: string; phone?: string; jobTitle?: string }
) => {
  return prisma.user.update({
    where: { id: userId },
    data: updates,
    select: safeUserSelect,
  });
};
