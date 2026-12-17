import { z } from 'zod';
import {
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LEAD_STATUSES,
} from '../../types/common';

export const createLeadSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    email: z.string().trim().email('Invalid email').toLowerCase().optional().or(z.literal('')),
    phone: z.string().trim().max(30).optional().or(z.literal('')),
    companyName: z.string().trim().max(120).optional().or(z.literal('')),
    source: z.enum(LEAD_SOURCES).default('Manual Entry'),
    industry: z.string().trim().max(80).optional().or(z.literal('')),
    budget: z.coerce.number().min(0).default(0),
    location: z.string().trim().max(120).optional().or(z.literal('')),
    description: z.string().trim().max(2000).optional().or(z.literal('')),
    status: z.enum(LEAD_STATUSES).default('New'),
    priority: z.enum(LEAD_PRIORITIES).default('Medium'),
    assignedTo: z.string().trim().optional().or(z.literal('')),
    nextFollowUpAt: z.string().datetime().optional().or(z.literal('')),
    whatsappOptIn: z.boolean().optional(),
    skipDuplicateCheck: z.boolean().optional(),
  }),
});

export const updateLeadSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().toLowerCase().optional().or(z.literal('')),
    phone: z.string().trim().max(30).optional().or(z.literal('')),
    companyName: z.string().trim().max(120).optional().or(z.literal('')),
    source: z.enum(LEAD_SOURCES).optional(),
    industry: z.string().trim().max(80).optional().or(z.literal('')),
    budget: z.coerce.number().min(0).optional(),
    location: z.string().trim().max(120).optional().or(z.literal('')),
    description: z.string().trim().max(2000).optional().or(z.literal('')),
    status: z.enum(LEAD_STATUSES).optional(),
    priority: z.enum(LEAD_PRIORITIES).optional(),
    assignedTo: z.string().trim().nullable().optional(),
    nextFollowUpAt: z.string().datetime().nullable().optional(),
    whatsappOptIn: z.boolean().optional(),
  }),
});

export const bulkAssignLeadsSchema = z.object({
  body: z.object({
    leadIds: z.array(z.string().trim().min(1)).min(1),
    assignedTo: z.string().trim().min(1),
  }),
});

export const bulkStatusSchema = z.object({
  body: z.object({
    leadIds: z.array(z.string().trim().min(1)).min(1),
    status: z.enum(LEAD_STATUSES),
  }),
});
