import { Organization } from '@prisma/client';
import { Request } from 'express';
import { prisma } from '../../config/database';
import { recordAuditLog } from '../../middleware/audit.middleware';
import { ApiError } from '../../utils/ApiError';

const formatOrg = (org: Organization) => ({
  id: org.id,
  name: org.name,
  slug: org.slug,
  logoUrl: org.logoUrl,
  industry: org.industry,
  website: org.website,
  phone: org.phone,
  address: org.address,
  timezone: org.timezone,
  currency: org.currency,
  status: org.status,
  planCode: org.planCode,
  ownerId: org.ownerId,
  aiSettings: {
    provider: 'ollama',
    model: org.aiModel,
    enabled: org.aiEnabled,
  },
  preferences: {
    autoAssignLeads: org.autoAssignLeads,
    followUpReminderMinutes: org.followUpReminderMinutes,
    allowEmployeeCsvExport: org.allowEmployeeCsvExport,
  },
  createdAt: org.createdAt,
  updatedAt: org.updatedAt,
});

export const getCurrentOrganization = async (organizationId: string) => {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
  });
  if (!organization) {
    throw new ApiError(404, 'Organization not found');
  }

  const [employeeCount, leadCount, subscription] = await Promise.all([
    prisma.user.count({ where: { organizationId, isActive: true } }),
    prisma.lead.count({ where: { organizationId, isArchived: false } }),
    prisma.subscription.findUnique({ where: { organizationId } }),
  ]);

  return {
    organization: formatOrg(organization),
    usage: { employeeCount, leadCount },
    subscription,
  };
};

export const updateCurrentOrganization = async (
  organizationId: string,
  updates: Record<string, unknown>,
  req: Request
) => {
  const data: Record<string, unknown> = {};
  const allowedFields = [
    'name',
    'industry',
    'website',
    'phone',
    'address',
    'timezone',
    'currency',
  ] as const;

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      data[field] = updates[field];
    }
  }

  if (updates.aiSettings && typeof updates.aiSettings === 'object') {
    const ai = updates.aiSettings as { model?: string; enabled?: boolean };
    if (ai.model !== undefined) data.aiModel = ai.model;
    if (ai.enabled !== undefined) data.aiEnabled = ai.enabled;
  }

  if (updates.preferences && typeof updates.preferences === 'object') {
    const prefs = updates.preferences as {
      autoAssignLeads?: boolean;
      followUpReminderMinutes?: number;
      allowEmployeeCsvExport?: boolean;
    };
    if (prefs.autoAssignLeads !== undefined)
      data.autoAssignLeads = prefs.autoAssignLeads;
    if (prefs.followUpReminderMinutes !== undefined)
      data.followUpReminderMinutes = prefs.followUpReminderMinutes;
    if (prefs.allowEmployeeCsvExport !== undefined)
      data.allowEmployeeCsvExport = prefs.allowEmployeeCsvExport;
  }

  const organization = await prisma.organization.update({
    where: { id: organizationId },
    data,
  });

  await recordAuditLog({
    req,
    action: 'organization.updated',
    resourceType: 'Organization',
    resourceId: organization.id,
  });

  return formatOrg(organization);
};

export const updateOrganizationLogo = async (
  organizationId: string,
  logoUrl: string,
  req: Request
) => {
  const organization = await prisma.organization.update({
    where: { id: organizationId },
    data: { logoUrl },
  });

  await recordAuditLog({
    req,
    action: 'organization.logo_updated',
    resourceType: 'Organization',
    resourceId: organization.id,
  });

  return formatOrg(organization);
};

export const getOrganizationAuditLogs = async (
  organizationId: string,
  limit = 50
) => {
  return prisma.auditLog.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'desc' },
    take: Math.min(200, limit),
  });
};

export const getPlatformOverview = async () => {
  const [totalOrganizations, activeOrganizations, totalUsers, totalLeads, revenueAgg, organizations] =
    await Promise.all([
      prisma.organization.count(),
      prisma.organization.count({ where: { status: 'active' } }),
      prisma.user.count(),
      prisma.lead.count({ where: { isArchived: false } }),
      prisma.payment.aggregate({
        where: { status: 'paid' },
        _sum: { amount: true },
      }),
      prisma.organization.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

  return {
    stats: {
      totalOrganizations,
      activeOrganizations,
      suspendedOrganizations: totalOrganizations - activeOrganizations,
      totalUsers,
      totalLeads,
      totalCollectedRevenue: revenueAgg._sum.amount || 0,
    },
    organizations,
  };
};

export const setOrganizationStatus = async (
  targetOrgId: string,
  status: 'active' | 'suspended',
  req: Request
) => {
  const org = await prisma.organization.update({
    where: { id: targetOrgId },
    data: { status },
  });

  await recordAuditLog({
    req,
    organizationId: org.id,
    action: `organization.${status}`,
    resourceType: 'Organization',
    resourceId: org.id,
  });

  return formatOrg(org);
};

export const getSystemAuditLogs = async (limit = 100) => {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: Math.min(300, limit),
  });
};
