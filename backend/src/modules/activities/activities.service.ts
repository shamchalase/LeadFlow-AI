import { ActivityType } from '@prisma/client';
import { prisma } from '../../config/database';
import { isManagementRole } from '../../middleware/rbac.middleware';
import { AuthContext } from '../../types/common';
import { ApiError } from '../../utils/ApiError';

export const listLeadActivities = async (auth: AuthContext, leadId: string) => {
  const lead = await prisma.lead.findFirst({
    where: {
      id: leadId,
      organizationId: auth.organizationId,
      isArchived: false,
    },
  });

  if (!lead) {
    throw new ApiError(404, 'Lead not found');
  }

  if (!isManagementRole(auth.role) && lead.assignedToId !== auth.userId) {
    throw new ApiError(403, 'Not authorized to view activities for this lead');
  }

  return prisma.leadActivity.findMany({
    where: {
      organizationId: auth.organizationId,
      leadId: lead.id,
    },
    include: {
      actor: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
};

export const addLeadActivity = async (
  auth: AuthContext,
  leadId: string,
  input: { type: ActivityType; title: string; description?: string }
) => {
  const lead = await prisma.lead.findFirst({
    where: {
      id: leadId,
      organizationId: auth.organizationId,
      isArchived: false,
    },
  });

  if (!lead) {
    throw new ApiError(404, 'Lead not found');
  }

  if (!isManagementRole(auth.role) && lead.assignedToId !== auth.userId) {
    throw new ApiError(403, 'Not authorized to add activities to this lead');
  }

  const activity = await prisma.leadActivity.create({
    data: {
      organizationId: auth.organizationId,
      leadId: lead.id,
      actorId: auth.userId,
      type: input.type,
      title: input.title,
      description: input.description || '',
    },
    include: {
      actor: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  await prisma.lead.update({
    where: { id: lead.id },
    data: { lastActivityAt: new Date() },
  });

  return activity;
};

export const getRecentOrganizationActivities = async (
  auth: AuthContext,
  limit = 15
) => {
  return prisma.leadActivity.findMany({
    where: {
      organizationId: auth.organizationId,
      ...(!isManagementRole(auth.role)
        ? { lead: { assignedToId: auth.userId, isArchived: false } }
        : {}),
    },
    include: {
      actor: { select: { id: true, name: true, email: true, role: true } },
      lead: { select: { id: true, fullName: true, status: true, companyName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(50, limit),
  });
};
