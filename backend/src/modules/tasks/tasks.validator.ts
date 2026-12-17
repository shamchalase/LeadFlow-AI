import { z } from 'zod';
import { LEAD_PRIORITIES, TASK_TYPES } from '../../types/common';

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2, 'Task title is required').max(180),
    description: z.string().trim().max(2000).optional().or(z.literal('')),
    leadId: z.string().trim().optional().or(z.literal('')),
    assignedTo: z.string().trim().optional().or(z.literal('')),
    type: z.enum(TASK_TYPES).default('Follow-up'),
    priority: z.enum(LEAD_PRIORITIES).default('Medium'),
    dueDate: z.string().datetime('Valid ISO due date is required'),
    reminderAt: z.string().datetime().optional().or(z.literal('')),
  }),
});

export const updateTaskSchema = z.object({
  params: z.object({ id: z.string().trim().min(1) }),
  body: z.object({
    title: z.string().trim().min(2).max(180).optional(),
    description: z.string().trim().max(2000).optional().or(z.literal('')),
    leadId: z.string().trim().nullable().optional(),
    assignedTo: z.string().trim().optional(),
    type: z.enum(TASK_TYPES).optional(),
    priority: z.enum(LEAD_PRIORITIES).optional(),
    status: z.enum(['pending', 'completed', 'overdue']).optional(),
    dueDate: z.string().datetime().optional(),
    reminderAt: z.string().datetime().nullable().optional(),
  }),
});
