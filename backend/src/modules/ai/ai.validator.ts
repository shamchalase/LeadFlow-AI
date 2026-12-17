import { z } from 'zod';

export const emailDraftSchema = z.object({
  body: z.object({
    leadId: z.string().trim().optional(),
    customerName: z.string().trim().min(1).max(120).optional(),
    leadInfo: z.string().trim().max(2000).optional(),
    purpose: z.string().trim().min(3, 'Email purpose is required').max(300),
    tone: z.enum(['professional', 'friendly', 'persuasive', 'concise']).default('professional'),
  }),
});

export const leadIdAiSchema = z.object({
  body: z.object({
    leadId: z.string().trim().min(1, 'Lead ID is required'),
  }),
});

export const qualifyLeadSchema = z.object({
  body: z.object({
    leadId: z.string().trim().optional(),
    fullName: z.string().trim().optional(),
    companyName: z.string().trim().optional(),
    industry: z.string().trim().optional(),
    budget: z.coerce.number().optional(),
    source: z.string().trim().optional(),
    description: z.string().trim().optional(),
  }),
});

export const whatsappDraftSchema = z.object({
  body: z.object({
    leadId: z.string().trim().optional(),
    customerName: z.string().trim().optional(),
    context: z.string().trim().max(1500).optional(),
    goal: z.string().trim().min(2).max(300),
  }),
});

export const salesAssistantSchema = z.object({
  body: z.object({
    question: z.string().trim().min(2, 'Question is required').max(1000),
  }),
});

export const updateAiSettingsSchema = z.object({
  body: z.object({
    model: z.string().trim().min(1).max(80),
    enabled: z.boolean(),
  }),
});
