import { LeadPriority, Prisma, TaskStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { isManagementRole } from '../../middleware/rbac.middleware';
import { AuthContext, TaskType } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import { createNotification } from '../notifications/notifications.service';

export const syncOverdueTasksForOrg = async (organizationId: string) => {
  await prisma.task.updateMany({
    where: {
      organizationId,
      status: 'pending',
      dueDate: { lt: new Date() },
    },
    data: { status: 'overdue' },
  });
};

export const listTasks = async (auth: AuthContext, query: Record<string, unknown>) => {
  await syncOverdueTasksForOrg(auth.organizationId);

  const where: Prisma.TaskWhereInput = {
    organizationId: auth.organizationId,
  };

  if (!isManagementRole(auth.role)) {
    where.assignedToId = auth.userId;
  } else if (typeof query.assignedTo === 'string' && query.assignedTo) {
    where.assignedToId = query.assignedTo;
  }

  if (typeof query.status === 'string' && query.status) {
    where.status = query.status as TaskStatus;
  }
  if (typeof query.type === 'string' && query.type) {
    where.type = query.type;
  }
  if (typeof query.leadId === 'string' && query.leadId) {
    where.leadId = query.leadId;
  }

  if (typeof query.startDate === 'string' || typeof query.endDate === 'string') {
    const dueDate: Prisma.DateTimeFilter = {};
    if (typeof query.startDate === 'string' && query.startDate) {
      dueDate.gte = new Date(query.startDate);
    }
    if (typeof query.endDate === 'string' && query.endDate) {
      dueDate.lte = new Date(query.endDate);
    }
    where.dueDate = dueDate;
  }

  return prisma.task.findMany({
    where,
    include: {
      assignedTo: { select: { id: true, name: true, email: true, role: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      lead: { select: { id: true, fullName: true, companyName: true, status: true } },
    },
    orderBy: { dueDate: 'asc' },
  });
};

export const createTask = async (
  auth: AuthContext,
  input: {
    title: string;
    description?: string;
    leadId?: string;
    assignedTo?: string;
    type?: TaskType;
    priority?: LeadPriority;
    dueDate: string;
    reminderAt?: string;
  }
) => {
  let assigneeId = auth.userId;
  if (input.assignedTo && isManagementRole(auth.role)) {
    const assignee = await prisma.user.findFirst({
      where: {
        id: input.assignedTo,
        organizationId: auth.organizationId,
        isActive: true,
      },
    });
    if (!assignee) {
      throw new ApiError(400, 'Assigned employee not found in your organization');
    }
    assigneeId = assignee.id;
  }

  let validLeadId: string | null = null;
  if (input.leadId) {
    const lead = await prisma.lead.findFirst({
      where: {
        id: input.leadId,
        organizationId: auth.organizationId,
        isArchived: false,
      },
    });
    if (!lead) {
      throw new ApiError(404, 'Referenced lead not found');
    }
    validLeadId = lead.id;

    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        nextFollowUpAt: new Date(input.dueDate),
        lastActivityAt: new Date(),
      },
    });

    await prisma.leadActivity.create({
      data: {
        organizationId: auth.organizationId,
        leadId: lead.id,
        actorId: auth.userId,
        type: 'task',
        title: `Scheduled ${input.type || 'Follow-up'}: ${input.title}`,
        description: `Due on ${new Date(input.dueDate).toLocaleString()}.`,
      },
    });
  }

  const dueDate = new Date(input.dueDate);
  const reminderAt = input.reminderAt
    ? new Date(input.reminderAt)
    : new Date(dueDate.getTime() - 30 * 60 * 1000);

  const task = await prisma.task.create({
    data: {
      organizationId: auth.organizationId,
      leadId: validLeadId,
      assignedToId: assigneeId,
      createdById: auth.userId,
      title: input.title,
      description: input.description || '',
      type: input.type || 'Follow-up',
      priority: input.priority || 'Medium',
      status: dueDate < new Date() ? 'overdue' : 'pending',
      dueDate,
      reminderAt,
      reminderSent: false,
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, role: true } },
      lead: { select: { id: true, fullName: true, companyName: true, status: true } },
    },
  });

  if (assigneeId !== auth.userId) {
    await createNotification({
      organizationId: auth.organizationId,
      userId: assigneeId,
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: `${auth.name} assigned task "${task.title}" to you.`,
      link: '/dashboard/tasks',
      metadata: { taskId: task.id },
    });
  }

  return task;
};

export const updateTask = async (
  auth: AuthContext,
  taskId: string,
  updates: Record<string, unknown>
) => {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, organizationId: auth.organizationId },
  });

  if (!existing) {
    throw new ApiError(404, 'Task not found');
  }

  if (!isManagementRole(auth.role) && existing.assignedToId !== auth.userId) {
    throw new ApiError(403, 'You are not authorized to update this task');
  }

  const data: Prisma.TaskUncheckedUpdateInput = {};

  if (updates.assignedTo && isManagementRole(auth.role)) {
    const assignee = await prisma.user.findFirst({
      where: {
        id: String(updates.assignedTo),
        organizationId: auth.organizationId,
        isActive: true,
      },
    });
    if (!assignee) {
      throw new ApiError(400, 'Assignee not found in organization');
    }
    data.assignedToId = assignee.id;
  }

  const fields = ['title', 'description', 'type', 'priority', 'status'] as const;
  for (const field of fields) {
    if (updates[field] !== undefined) {
      (data as Record<string, unknown>)[field] = updates[field];
    }
  }

  if (updates.dueDate !== undefined) {
    data.dueDate = new Date(String(updates.dueDate));
  }
  if (updates.reminderAt !== undefined) {
    data.reminderAt = updates.reminderAt
      ? new Date(String(updates.reminderAt))
      : null;
    data.reminderSent = false;
  }

  if (updates.status === 'completed' && !existing.completedAt) {
    data.completedAt = new Date();
  } else if (updates.status === 'pending') {
    data.completedAt = null;
  }

  return prisma.task.update({
    where: { id: existing.id },
    data,
    include: {
      assignedTo: { select: { id: true, name: true, email: true, role: true } },
      lead: { select: { id: true, fullName: true, companyName: true, status: true } },
    },
  });
};

export const deleteTask = async (auth: AuthContext, taskId: string) => {
  const task = await prisma.task.findFirst({
    where: { id: taskId, organizationId: auth.organizationId },
  });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  if (!isManagementRole(auth.role) && task.assignedToId !== auth.userId) {
    throw new ApiError(403, 'You are not authorized to delete this task');
  }

  await prisma.task.delete({ where: { id: task.id } });
  return { message: 'Task deleted successfully' };
};

export const processDueTaskReminders = async (): Promise<number> => {
  const now = new Date();
  let sentCount = 0;

  const dueTasks = await prisma.task.findMany({
    where: {
      status: { in: ['pending', 'overdue'] },
      reminderSent: false,
      reminderAt: { lte: now },
    },
    take: 100,
  });

  for (const task of dueTasks) {
    const claimed = await prisma.task.updateMany({
      where: { id: task.id, reminderSent: false },
      data: { reminderSent: true },
    });
    if (claimed.count === 0) continue;

    await createNotification({
      organizationId: task.organizationId,
      userId: task.assignedToId,
      type: 'follow_up_reminder',
      title: 'Follow-up Reminder',
      message: `Task "${task.title}" (${task.type}) is due at ${task.dueDate.toLocaleString()}.`,
      link: '/dashboard/tasks',
      metadata: { taskId: task.id },
    });
    sentCount += 1;
  }

  await prisma.task.updateMany({
    where: { status: 'pending', dueDate: { lt: now } },
    data: { status: 'overdue' },
  });

  return sentCount;
};
