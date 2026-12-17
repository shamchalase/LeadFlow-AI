import { Lead, LeadPriority, LeadStatus, Prisma } from '@prisma/client';
import { Request } from 'express';
import { prisma } from '../../config/database';
import { recordAuditLog } from '../../middleware/audit.middleware';
import { isManagementRole } from '../../middleware/rbac.middleware';
import { AuthContext, LEAD_SOURCES, LEAD_STATUSES, LeadSource } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import { parsePagination } from '../../utils/pagination';
import { createNotification } from '../notifications/notifications.service';

const leadInclude = {
  assignedTo: { select: { id: true, name: true, email: true, role: true, avatarUrl: true } },
  createdBy: { select: { id: true, name: true, email: true } },
};

const buildLeadWhere = (
  auth: AuthContext,
  query: Record<string, unknown>
): Prisma.LeadWhereInput => {
  const where: Prisma.LeadWhereInput = {
    organizationId: auth.organizationId,
    isArchived: false,
  };

  if (!isManagementRole(auth.role)) {
    where.assignedToId = auth.userId;
  } else if (typeof query.assignedTo === 'string' && query.assignedTo) {
    if (query.assignedTo === 'unassigned') {
      where.assignedToId = null;
    } else {
      where.assignedToId = query.assignedTo;
    }
  }

  if (typeof query.status === 'string' && query.status) {
    where.status = query.status as LeadStatus;
  }
  if (typeof query.priority === 'string' && query.priority) {
    where.priority = query.priority as LeadPriority;
  }
  if (typeof query.source === 'string' && query.source) {
    where.source = query.source;
  }

  if (typeof query.search === 'string' && query.search.trim()) {
    const q = query.search.trim();
    where.OR = [
      { fullName: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
      { companyName: { contains: q, mode: 'insensitive' } },
      { industry: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (typeof query.startDate === 'string' || typeof query.endDate === 'string') {
    const createdAt: Prisma.DateTimeFilter = {};
    if (typeof query.startDate === 'string' && query.startDate) {
      createdAt.gte = new Date(query.startDate);
    }
    if (typeof query.endDate === 'string' && query.endDate) {
      createdAt.lte = new Date(query.endDate);
    }
    where.createdAt = createdAt;
  }

  return where;
};

export const findDuplicateLead = async (
  organizationId: string,
  email?: string,
  phone?: string,
  excludeLeadId?: string
): Promise<Lead | null> => {
  const orConditions: Prisma.LeadWhereInput[] = [];
  if (email && email.trim()) {
    orConditions.push({ email: email.trim().toLowerCase() });
  }
  if (phone && phone.trim()) {
    orConditions.push({ phone: phone.trim() });
  }
  if (orConditions.length === 0) return null;

  return prisma.lead.findFirst({
    where: {
      organizationId,
      isArchived: false,
      ...(excludeLeadId ? { id: { not: excludeLeadId } } : {}),
      OR: orConditions,
    },
  });
};

const enforceLeadPlanLimit = async (organizationId: string, incomingCount = 1) => {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
  });
  const plan = await prisma.plan.findUnique({
    where: { code: subscription?.planCode || 'free' },
  });
  const limits = (plan?.limits || {}) as { maxLeads?: number };
  const maxLeads = limits.maxLeads ?? 100;
  const currentCount = await prisma.lead.count({
    where: { organizationId, isArchived: false },
  });

  if (currentCount + incomingCount > maxLeads) {
    throw new ApiError(
      403,
      `Lead limit (${maxLeads}) reached for your current subscription plan. Upgrade to add more leads.`
    );
  }
};

export const listLeads = async (auth: AuthContext, query: Record<string, unknown>) => {
  const where = buildLeadWhere(auth, query);
  const { page, limit, skip, sortBy, sortOrder } = parsePagination(
    query,
    ['createdAt', 'updatedAt', 'fullName', 'budget', 'status', 'priority'],
    'createdAt'
  );

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: leadInclude,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    }),
    prisma.lead.count({ where }),
  ]);

  return {
    leads,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getLeadById = async (auth: AuthContext, leadId: string) => {
  const lead = await prisma.lead.findFirst({
    where: {
      id: leadId,
      organizationId: auth.organizationId,
      isArchived: false,
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, role: true, jobTitle: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });

  if (!lead) {
    throw new ApiError(404, 'Lead not found');
  }

  if (!isManagementRole(auth.role) && lead.assignedToId !== auth.userId) {
    throw new ApiError(403, 'You are not authorized to view this lead');
  }

  const activities = await prisma.leadActivity.findMany({
    where: {
      organizationId: auth.organizationId,
      leadId: lead.id,
    },
    include: {
      actor: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return { lead, activities };
};

export const createLead = async (
  auth: AuthContext,
  input: {
    fullName: string;
    email?: string;
    phone?: string;
    companyName?: string;
    source?: LeadSource;
    industry?: string;
    budget?: number;
    location?: string;
    description?: string;
    status?: LeadStatus;
    priority?: LeadPriority;
    assignedTo?: string;
    nextFollowUpAt?: string;
    whatsappOptIn?: boolean;
    skipDuplicateCheck?: boolean;
  },
  req: Request
) => {
  await enforceLeadPlanLimit(auth.organizationId, 1);

  if (!input.skipDuplicateCheck) {
    const duplicate = await findDuplicateLead(
      auth.organizationId,
      input.email,
      input.phone
    );
    if (duplicate) {
      throw new ApiError(
        409,
        `Duplicate lead detected (${duplicate.fullName}). Confirm or update the existing lead.`,
        [{ existingLeadId: duplicate.id }]
      );
    }
  }

  let assigneeId: string | null = null;
  if (!isManagementRole(auth.role)) {
    assigneeId = auth.userId;
  } else if (input.assignedTo) {
    const assignee = await prisma.user.findFirst({
      where: {
        id: input.assignedTo,
        organizationId: auth.organizationId,
        isActive: true,
      },
    });
    if (!assignee) {
      throw new ApiError(400, 'Assigned employee does not belong to this organization');
    }
    assigneeId = assignee.id;
  }

  const now = new Date();
  const lead = await prisma.lead.create({
    data: {
      organizationId: auth.organizationId,
      fullName: input.fullName,
      email: (input.email || '').toLowerCase(),
      phone: input.phone || '',
      companyName: input.companyName || '',
      source: input.source || 'Manual Entry',
      industry: input.industry || '',
      budget: input.budget ?? 0,
      location: input.location || '',
      description: input.description || '',
      status: input.status || 'New',
      priority: input.priority || 'Medium',
      assignedToId: assigneeId,
      createdById: auth.userId,
      lastActivityAt: now,
      nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : null,
      convertedAt: input.status === 'Converted' ? now : null,
      whatsappOptIn: Boolean(input.whatsappOptIn),
    },
    include: leadInclude,
  });

  await prisma.leadActivity.create({
    data: {
      organizationId: auth.organizationId,
      leadId: lead.id,
      actorId: auth.userId,
      type: 'created',
      title: 'Lead created',
      description: `Lead "${lead.fullName}" added via ${lead.source}.`,
    },
  });

  if (assigneeId && assigneeId !== auth.userId) {
    await createNotification({
      organizationId: auth.organizationId,
      userId: assigneeId,
      type: 'lead_assigned',
      title: 'New Lead Assigned',
      message: `${auth.name} assigned "${lead.fullName}" to you.`,
      link: `/dashboard/leads/${lead.id}`,
      metadata: { leadId: lead.id },
    });
  }

  await recordAuditLog({
    req,
    action: 'lead.created',
    resourceType: 'Lead',
    resourceId: lead.id,
    details: { fullName: lead.fullName },
  });

  return lead;
};

export const updateLead = async (
  auth: AuthContext,
  leadId: string,
  updates: Record<string, unknown>,
  req: Request
) => {
  const existing = await prisma.lead.findFirst({
    where: {
      id: leadId,
      organizationId: auth.organizationId,
      isArchived: false,
    },
  });

  if (!existing) {
    throw new ApiError(404, 'Lead not found');
  }

  if (!isManagementRole(auth.role) && existing.assignedToId !== auth.userId) {
    throw new ApiError(403, 'You are not authorized to update this lead');
  }

  const data: Prisma.LeadUncheckedUpdateInput = {
    lastActivityAt: new Date(),
  };

  if (updates.assignedTo !== undefined) {
    if (!isManagementRole(auth.role)) {
      throw new ApiError(403, 'Only managers or owners can reassign leads');
    }
    if (updates.assignedTo === null || updates.assignedTo === '') {
      data.assignedToId = null;
    } else {
      const targetUser = await prisma.user.findFirst({
        where: {
          id: String(updates.assignedTo),
          organizationId: auth.organizationId,
          isActive: true,
        },
      });
      if (!targetUser) {
        throw new ApiError(400, 'Assignee must be an active member of your organization');
      }
      data.assignedToId = targetUser.id;
    }
  }

  const simpleFields = [
    'fullName',
    'email',
    'phone',
    'companyName',
    'source',
    'industry',
    'budget',
    'location',
    'description',
    'status',
    'priority',
    'whatsappOptIn',
  ] as const;

  for (const field of simpleFields) {
    if (updates[field] !== undefined) {
      (data as Record<string, unknown>)[field] = updates[field];
    }
  }

  if (updates.nextFollowUpAt !== undefined) {
    data.nextFollowUpAt = updates.nextFollowUpAt
      ? new Date(String(updates.nextFollowUpAt))
      : null;
  }

  if (updates.status === 'Converted' && existing.status !== 'Converted') {
    data.convertedAt = new Date();
  }

  const updated = await prisma.lead.update({
    where: { id: existing.id },
    data,
    include: leadInclude,
  });

  if (updated.status !== existing.status) {
    await prisma.leadActivity.create({
      data: {
        organizationId: auth.organizationId,
        leadId: updated.id,
        actorId: auth.userId,
        type: 'status_changed',
        title: `Status changed from ${existing.status} to ${updated.status}`,
        description: `${auth.name} moved lead from ${existing.status} to ${updated.status}.`,
        metadata: { from: existing.status, to: updated.status },
      },
    });

    if (updated.assignedToId && updated.assignedToId !== auth.userId) {
      await createNotification({
        organizationId: auth.organizationId,
        userId: updated.assignedToId,
        type: 'lead_status_changed',
        title: 'Lead Status Updated',
        message: `"${updated.fullName}" moved to ${updated.status}.`,
        link: `/dashboard/leads/${updated.id}`,
      });
    }
  } else {
    await prisma.leadActivity.create({
      data: {
        organizationId: auth.organizationId,
        leadId: updated.id,
        actorId: auth.userId,
        type: 'updated',
        title: 'Lead details updated',
        description: `${auth.name} updated lead details.`,
      },
    });
  }

  if (updated.assignedToId && updated.assignedToId !== existing.assignedToId) {
    await prisma.leadActivity.create({
      data: {
        organizationId: auth.organizationId,
        leadId: updated.id,
        actorId: auth.userId,
        type: 'assigned',
        title: 'Lead reassigned',
        description: `Lead assigned by ${auth.name}.`,
        metadata: { assignedTo: updated.assignedToId },
      },
    });

    if (updated.assignedToId !== auth.userId) {
      await createNotification({
        organizationId: auth.organizationId,
        userId: updated.assignedToId,
        type: 'lead_assigned',
        title: 'Lead Assigned to You',
        message: `${auth.name} assigned "${updated.fullName}" to you.`,
        link: `/dashboard/leads/${updated.id}`,
      });
    }
  }

  await recordAuditLog({
    req,
    action: 'lead.updated',
    resourceType: 'Lead',
    resourceId: updated.id,
  });

  return updated;
};

export const deleteLead = async (
  auth: AuthContext,
  leadId: string,
  req: Request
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
    throw new ApiError(403, 'You are not authorized to delete this lead');
  }

  await prisma.lead.update({
    where: { id: lead.id },
    data: { isArchived: true },
  });

  await recordAuditLog({
    req,
    action: 'lead.deleted',
    resourceType: 'Lead',
    resourceId: lead.id,
    details: { fullName: lead.fullName },
  });

  return { message: 'Lead deleted successfully' };
};

export const bulkAssignLeads = async (
  auth: AuthContext,
  leadIds: string[],
  assignedToId: string
) => {
  const assignee = await prisma.user.findFirst({
    where: {
      id: assignedToId,
      organizationId: auth.organizationId,
      isActive: true,
    },
  });

  if (!assignee) {
    throw new ApiError(400, 'Selected employee is not an active member of your organization');
  }

  const leads = await prisma.lead.findMany({
    where: {
      id: { in: leadIds },
      organizationId: auth.organizationId,
      isArchived: false,
    },
  });

  if (leads.length === 0) {
    throw new ApiError(404, 'No matching leads found');
  }

  await prisma.lead.updateMany({
    where: { id: { in: leads.map((l) => l.id) }, organizationId: auth.organizationId },
    data: { assignedToId: assignee.id, lastActivityAt: new Date() },
  });

  await prisma.leadActivity.createMany({
    data: leads.map((l) => ({
      organizationId: auth.organizationId,
      leadId: l.id,
      actorId: auth.userId,
      type: 'assigned',
      title: `Assigned to ${assignee.name}`,
      description: `Bulk assigned by ${auth.name}.`,
    })),
  });

  if (assignee.id !== auth.userId) {
    await createNotification({
      organizationId: auth.organizationId,
      userId: assignee.id,
      type: 'lead_assigned',
      title: 'Bulk Leads Assigned',
      message: `${auth.name} assigned ${leads.length} lead(s) to you.`,
      link: '/dashboard/leads',
    });
  }

  return { updatedCount: leads.length };
};

export const bulkUpdateStatus = async (
  auth: AuthContext,
  leadIds: string[],
  status: LeadStatus
) => {
  const where: Prisma.LeadWhereInput = {
    id: { in: leadIds },
    organizationId: auth.organizationId,
    isArchived: false,
    ...(!isManagementRole(auth.role) ? { assignedToId: auth.userId } : {}),
  };

  const leads = await prisma.lead.findMany({ where });
  if (leads.length === 0) {
    throw new ApiError(404, 'No authorized leads found to update');
  }

  const now = new Date();
  await prisma.lead.updateMany({
    where: { id: { in: leads.map((l) => l.id) } },
    data: {
      status,
      lastActivityAt: now,
      ...(status === 'Converted' ? { convertedAt: now } : {}),
    },
  });

  await prisma.leadActivity.createMany({
    data: leads.map((l) => ({
      organizationId: auth.organizationId,
      leadId: l.id,
      actorId: auth.userId,
      type: 'status_changed',
      title: `Status updated to ${status}`,
      description: `Bulk status update by ${auth.name}.`,
    })),
  });

  return { updatedCount: leads.length };
};

const parseCsvLine = (line: string): string[] => {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
};

export const importLeadsFromCsv = async (
  auth: AuthContext,
  csvBuffer: Buffer
) => {
  const raw = csvBuffer.toString('utf8').replace(/\r\n/g, '\n').trim();
  const lines = raw.split('\n').filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    throw new ApiError(400, 'CSV file must contain a header row and at least one lead row');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const rows = lines.slice(1);
  await enforceLeadPlanLimit(auth.organizationId, rows.length);

  let imported = 0;
  let skippedDuplicates = 0;
  const errors: string[] = [];

  for (let idx = 0; idx < rows.length; idx += 1) {
    const cols = parseCsvLine(rows[idx]);
    const rowObj: Record<string, string> = {};
    headers.forEach((header, i) => {
      rowObj[header] = cols[i] || '';
    });

    const fullName = rowObj.fullname || rowObj.full_name || rowObj.name;
    if (!fullName) {
      errors.push(`Row ${idx + 2}: missing fullName`);
      continue;
    }

    const email = (rowObj.email || '').toLowerCase();
    const phone = rowObj.phone || '';

    const duplicate = await findDuplicateLead(auth.organizationId, email, phone);
    if (duplicate) {
      skippedDuplicates += 1;
      continue;
    }

    const rawSource = rowObj.source || 'Manual Entry';
    const source = (LEAD_SOURCES as readonly string[]).includes(rawSource)
      ? (rawSource as LeadSource)
      : 'Manual Entry';

    const rawStatus = rowObj.status || 'New';
    const status = (LEAD_STATUSES as readonly string[]).includes(rawStatus)
      ? (rawStatus as LeadStatus)
      : 'New';

    await prisma.lead.create({
      data: {
        organizationId: auth.organizationId,
        fullName,
        email,
        phone,
        companyName: rowObj.companyname || rowObj.company || '',
        source,
        industry: rowObj.industry || '',
        budget: Number(rowObj.budget || 0) || 0,
        location: rowObj.location || '',
        description: rowObj.description || '',
        status,
        priority: 'Medium',
        assignedToId: isManagementRole(auth.role) ? null : auth.userId,
        createdById: auth.userId,
        lastActivityAt: new Date(),
      },
    });
    imported += 1;
  }

  return { imported, skippedDuplicates, errors };
};

export const exportLeadsToCsv = async (
  auth: AuthContext,
  query: Record<string, unknown>
): Promise<string> => {
  if (!isManagementRole(auth.role)) {
    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
    });
    if (!org?.allowEmployeeCsvExport) {
      throw new ApiError(403, 'CSV export is restricted to managers and owners');
    }
  }

  const where = buildLeadWhere(auth, query);
  const leads = await prisma.lead.findMany({
    where,
    include: { assignedTo: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 5000,
  });

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const header = [
    'Full Name',
    'Email',
    'Phone',
    'Company',
    'Source',
    'Industry',
    'Budget',
    'Location',
    'Status',
    'Priority',
    'Assigned To',
    'Created At',
  ].join(',');

  const lines = leads.map((lead) =>
    [
      escapeCsv(lead.fullName),
      escapeCsv(lead.email),
      escapeCsv(lead.phone),
      escapeCsv(lead.companyName),
      escapeCsv(lead.source),
      escapeCsv(lead.industry),
      escapeCsv(lead.budget),
      escapeCsv(lead.location),
      escapeCsv(lead.status),
      escapeCsv(lead.priority),
      escapeCsv(lead.assignedTo?.name || ''),
      escapeCsv(lead.createdAt.toISOString()),
    ].join(',')
  );

  return [header, ...lines].join('\n');
};
