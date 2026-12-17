import { LeadStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { isManagementRole } from '../../middleware/rbac.middleware';
import { AuthContext, LEAD_STATUSES } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import { createNotification } from '../notifications/notifications.service';
import { DEFAULT_PIPELINE_STAGES, IPipelineStage } from './pipeline.model';

export const getPipelineBoard = async (
  auth: AuthContext,
  query: Record<string, unknown>
) => {
  let pipeline = await prisma.pipeline.findFirst({
    where: { organizationId: auth.organizationId, isDefault: true },
  });

  if (!pipeline) {
    pipeline = await prisma.pipeline.create({
      data: {
        organizationId: auth.organizationId,
        name: 'Default Sales Pipeline',
        isDefault: true,
        stages: DEFAULT_PIPELINE_STAGES as unknown as Prisma.InputJsonValue,
      },
    });
  }

  const where: Prisma.LeadWhereInput = {
    organizationId: auth.organizationId,
    isArchived: false,
  };

  if (!isManagementRole(auth.role)) {
    where.assignedToId = auth.userId;
  } else if (typeof query.assignedTo === 'string' && query.assignedTo) {
    where.assignedToId = query.assignedTo;
  }

  if (typeof query.source === 'string' && query.source) {
    where.source = query.source;
  }

  const leads = await prisma.lead.findMany({
    where,
    include: {
      assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const rawStages = Array.isArray(pipeline.stages)
    ? (pipeline.stages as unknown as IPipelineStage[])
    : DEFAULT_PIPELINE_STAGES;
  const stages = (rawStages.length > 0 ? rawStages : DEFAULT_PIPELINE_STAGES)
    .slice()
    .sort((a, b) => a.order - b.order);

  const columns = stages.map((stage) => {
    const stageLeads = leads.filter((lead) => lead.status === stage.name);
    const totalValue = stageLeads.reduce((sum, l) => sum + (l.budget || 0), 0);
    return {
      stage: stage.name,
      order: stage.order,
      color: stage.color,
      count: stageLeads.length,
      totalValue,
      leads: stageLeads,
    };
  });

  return {
    pipeline: {
      id: pipeline.id,
      name: pipeline.name,
    },
    columns,
  };
};

export const moveLeadStage = async (
  auth: AuthContext,
  leadId: string,
  targetStage: LeadStatus
) => {
  if (!(LEAD_STATUSES as readonly string[]).includes(targetStage)) {
    throw new ApiError(400, 'Invalid pipeline stage');
  }

  const lead = await prisma.lead.findFirst({
    where: {
      id: leadId,
      organizationId: auth.organizationId,
      isArchived: false,
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  });

  if (!lead) {
    throw new ApiError(404, 'Lead not found');
  }

  if (!isManagementRole(auth.role) && lead.assignedToId !== auth.userId) {
    throw new ApiError(403, 'You are not authorized to move this lead');
  }

  const previousStatus = lead.status;
  if (previousStatus === targetStage) {
    return lead;
  }

  const updated = await prisma.lead.update({
    where: { id: lead.id },
    data: {
      status: targetStage,
      lastActivityAt: new Date(),
      ...(targetStage === 'Converted' && !lead.convertedAt
        ? { convertedAt: new Date() }
        : {}),
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  });

  await prisma.leadActivity.create({
    data: {
      organizationId: auth.organizationId,
      leadId: lead.id,
      actorId: auth.userId,
      type: 'status_changed',
      title: `Pipeline stage: ${previousStatus} → ${targetStage}`,
      description: `${auth.name} moved lead from ${previousStatus} to ${targetStage}.`,
      metadata: { from: previousStatus, to: targetStage },
    },
  });

  if (updated.assignedToId && updated.assignedToId !== auth.userId) {
    await createNotification({
      organizationId: auth.organizationId,
      userId: updated.assignedToId,
      type: 'lead_status_changed',
      title: 'Pipeline Stage Changed',
      message: `"${updated.fullName}" moved from ${previousStatus} to ${targetStage}.`,
      link: '/dashboard/pipeline',
    });
  }

  return updated;
};
