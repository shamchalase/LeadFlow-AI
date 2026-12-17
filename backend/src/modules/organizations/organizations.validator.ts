import { z } from 'zod';

export const updateOrganizationSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    industry: z.string().trim().max(80).optional(),
    website: z.string().trim().max(200).optional(),
    phone: z.string().trim().max(30).optional(),
    address: z.string().trim().max(250).optional(),
    timezone: z.string().trim().max(60).optional(),
    currency: z.string().trim().max(10).optional(),
    aiSettings: z
      .object({
        model: z.string().trim().min(1).max(80).optional(),
        enabled: z.boolean().optional(),
      })
      .optional(),
    preferences: z
      .object({
        autoAssignLeads: z.boolean().optional(),
        followUpReminderMinutes: z.number().int().min(5).max(1440).optional(),
        allowEmployeeCsvExport: z.boolean().optional(),
      })
      .optional(),
  }),
});

export const updateOrgStatusSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    status: z.enum(['active', 'suspended']),
  }),
});
