import { Lead } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { isManagementRole } from '../../middleware/rbac.middleware';
import { AuthContext } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import { OllamaProvider } from './ai.provider';

const aiProvider = new OllamaProvider();
const AI_LABEL = 'AI-Generated Recommendation (Review before sending)';

const ensureAiAccess = async (auth: AuthContext) => {
  const [org, subscription] = await Promise.all([
    prisma.organization.findUnique({ where: { id: auth.organizationId } }),
    prisma.subscription.findUnique({ where: { organizationId: auth.organizationId } }),
  ]);

  if (!org) {
    throw new ApiError(404, 'Organization not found');
  }

  const plan = await prisma.plan.findUnique({
    where: { code: subscription?.planCode || org.planCode || 'free' },
  });
  const limits = (plan?.limits || {}) as { aiEnabled?: boolean };

  if (plan && !limits.aiEnabled && org.planCode === 'free') {
    throw new ApiError(
      403,
      'AI features require a Pro or Enterprise subscription (or active trial).'
    );
  }

  if (!org.aiEnabled) {
    throw new ApiError(403, 'AI features are disabled in organization settings.');
  }

  return org.aiModel || env.ollamaDefaultModel;
};

const getAuthorizedLead = async (auth: AuthContext, leadId: string): Promise<Lead> => {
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
    throw new ApiError(403, 'Not authorized to access AI insights for this lead');
  }

  return lead;
};

const tryParseJson = <T>(raw: string, schema: z.ZodType<T>): T | null => {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    const validated = schema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
};

export const getAiStatus = async (auth: AuthContext) => {
  const [health, org] = await Promise.all([
    aiProvider.checkHealth(),
    prisma.organization.findUnique({ where: { id: auth.organizationId } }),
  ]);

  return {
    provider: 'ollama',
    configuredModel: org?.aiModel || env.ollamaDefaultModel,
    enabled: org?.aiEnabled ?? true,
    ollamaAvailable: health.available,
    installedModels: health.models,
    error: health.error,
  };
};

export const updateAiSettings = async (
  auth: AuthContext,
  input: { model: string; enabled: boolean }
) => {
  const org = await prisma.organization.update({
    where: { id: auth.organizationId },
    data: {
      aiProvider: 'ollama',
      aiModel: input.model,
      aiEnabled: input.enabled,
    },
  });
  return {
    provider: org.aiProvider,
    model: org.aiModel,
    enabled: org.aiEnabled,
  };
};

export const generateEmailDraft = async (
  auth: AuthContext,
  input: {
    leadId?: string;
    customerName?: string;
    leadInfo?: string;
    purpose: string;
    tone: 'professional' | 'friendly' | 'persuasive' | 'concise';
  }
) => {
  const model = await ensureAiAccess(auth);
  let customerName = input.customerName || 'Valued Prospect';
  let leadContext = input.leadInfo || '';

  if (input.leadId) {
    const lead = await getAuthorizedLead(auth, input.leadId);
    customerName = lead.fullName;
    leadContext = `Company: ${lead.companyName || 'N/A'}, Industry: ${lead.industry || 'N/A'}, Status: ${lead.status}, Budget: ${lead.budget}, Notes: ${lead.description || 'None'}`;
  }

  const emailSchema = z.object({
    subject: z.string().min(2),
    body: z.string().min(5),
  });

  try {
    const result = await aiProvider.generate({
      model,
      systemPrompt:
        'You are a B2B CRM sales copywriter. Return ONLY valid JSON with keys "subject" and "body". Do not invent facts.',
      userPrompt: `Write a ${input.tone} email to ${customerName}.\nPurpose: ${input.purpose}\nLead details: ${leadContext}\nSign off as ${auth.name}.`,
    });

    const parsed = tryParseJson(result.text, emailSchema);
    if (parsed) {
      return {
        ...parsed,
        model: result.model,
        isFallback: false,
        aiLabel: AI_LABEL,
      };
    }
  } catch (err) {
    logger.warn('Ollama unavailable for email draft, returning safe template fallback', err);
  }

  return {
    subject: `${input.purpose} - Following up with ${customerName}`,
    body: `Hi ${customerName},\n\nI hope you are doing well. I am reaching out regarding ${input.purpose}.\n\nBased on our notes (${leadContext || 'your recent inquiry'}), I would love to schedule a quick call to discuss how we can help.\n\nBest regards,\n${auth.name}`,
    model,
    isFallback: true,
    aiLabel: `${AI_LABEL} (Local Ollama offline - structured draft template)`,
  };
};

export const summarizeLead = async (auth: AuthContext, leadId: string) => {
  const model = await ensureAiAccess(auth);
  const lead = await getAuthorizedLead(auth, leadId);
  const activities = await prisma.leadActivity.findMany({
    where: {
      organizationId: auth.organizationId,
      leadId: lead.id,
    },
    orderBy: { createdAt: 'desc' },
    take: 15,
  });

  const activityLines = activities
    .map((a) => `- [${a.createdAt.toISOString().slice(0, 10)}] ${a.title}: ${a.description || ''}`)
    .join('\n');

  try {
    const result = await aiProvider.generate({
      model,
      systemPrompt:
        'You are a concise CRM analyst. Summarize the lead status, key context, and recent activity in 3-5 bullet points.',
      userPrompt: `Lead: ${lead.fullName} (${lead.companyName || 'No company'})\nSource: ${lead.source}, Status: ${lead.status}, Priority: ${lead.priority}, Budget: ${lead.budget}\nDescription: ${lead.description || 'None'}\nRecent Activities:\n${activityLines || 'No activities yet.'}`,
    });

    return {
      summary: result.text,
      model: result.model,
      isFallback: false,
      aiLabel: AI_LABEL,
    };
  } catch (err) {
    logger.warn('Ollama unavailable for lead summary, returning structured fallback', err);
    return {
      summary: `• Lead ${lead.fullName} (${lead.companyName || 'Individual'}) is currently in stage "${lead.status}" with ${lead.priority} priority and an estimated budget of $${lead.budget}.\n• Source: ${lead.source}. Recorded activities: ${activities.length}.\n• Latest activity: ${activities[0]?.title || 'No activity recorded yet'}.`,
      model,
      isFallback: true,
      aiLabel: `${AI_LABEL} (Local Ollama offline - rule-based summary)`,
    };
  }
};

export const suggestFollowUp = async (auth: AuthContext, leadId: string) => {
  const model = await ensureAiAccess(auth);
  const lead = await getAuthorizedLead(auth, leadId);
  const activities = await prisma.leadActivity.findMany({
    where: {
      organizationId: auth.organizationId,
      leadId: lead.id,
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  const suggestionSchema = z.object({
    recommendedAction: z.string(),
    channel: z.enum(['Phone Call', 'Email', 'WhatsApp', 'Meeting']),
    timing: z.string(),
    talkingPoints: z.array(z.string()),
  });

  try {
    const result = await aiProvider.generate({
      model,
      systemPrompt:
        'Return ONLY valid JSON with keys: "recommendedAction" (string), "channel" ("Phone Call"|"Email"|"WhatsApp"|"Meeting"), "timing" (string), "talkingPoints" (string array).',
      userPrompt: `Lead: ${lead.fullName}, Status: ${lead.status}, Priority: ${lead.priority}, Budget: ${lead.budget}, Recent activities: ${activities.map((a) => a.title).join('; ') || 'None'}`,
    });

    const parsed = tryParseJson(result.text, suggestionSchema);
    if (parsed) {
      return { ...parsed, model: result.model, isFallback: false, aiLabel: AI_LABEL };
    }
  } catch (err) {
    logger.warn('Ollama unavailable for follow-up suggestion', err);
  }

  const stageMap: Record<string, { channel: 'Phone Call' | 'Email' | 'WhatsApp' | 'Meeting'; action: string }> = {
    New: { channel: 'Phone Call', action: 'Make an initial discovery call to qualify requirements and timeline.' },
    Contacted: { channel: 'Email', action: 'Send a tailored capability overview and propose a 15-minute demo.' },
    Interested: { channel: 'Meeting', action: 'Schedule a product walkthrough with key stakeholders.' },
    Qualified: { channel: 'Email', action: 'Share a formal proposal and pricing breakdown.' },
    Negotiation: { channel: 'Phone Call', action: 'Review contract terms and resolve remaining objections.' },
    Converted: { channel: 'Email', action: 'Send onboarding kickoff checklist and welcome note.' },
    Lost: { channel: 'Email', action: 'Send a polite check-in or archive for future quarterly nurture.' },
  };
  const fallback = stageMap[lead.status] || stageMap.New;

  return {
    recommendedAction: fallback.action,
    channel: fallback.channel,
    timing: lead.priority === 'Urgent' || lead.priority === 'High' ? 'Within 24 hours' : 'Within 2 business days',
    talkingPoints: [
      `Confirm budget alignment (${lead.budget ? `$${lead.budget}` : 'TBD'})`,
      'Clarify decision timeline and next milestone',
    ],
    model,
    isFallback: true,
    aiLabel: `${AI_LABEL} (Local Ollama offline - stage-based recommendation)`,
  };
};

export const qualifyLead = async (
  auth: AuthContext,
  input: {
    leadId?: string;
    fullName?: string;
    companyName?: string;
    industry?: string;
    budget?: number;
    source?: string;
    description?: string;
  }
) => {
  const model = await ensureAiAccess(auth);
  let context = input;

  if (input.leadId) {
    const lead = await getAuthorizedLead(auth, input.leadId);
    context = {
      leadId: lead.id,
      fullName: lead.fullName,
      companyName: lead.companyName,
      industry: lead.industry,
      budget: lead.budget,
      source: lead.source,
      description: lead.description,
    };
  }

  const qualificationSchema = z.object({
    potentialInterest: z.enum(['Low', 'Medium', 'High']),
    recommendedPriority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
    qualificationNotes: z.string(),
    suggestedNextStep: z.string(),
  });

  try {
    const result = await aiProvider.generate({
      model,
      systemPrompt:
        'Return ONLY valid JSON with keys: "potentialInterest" ("Low"|"Medium"|"High"), "recommendedPriority" ("Low"|"Medium"|"High"|"Urgent"), "qualificationNotes" (string), "suggestedNextStep" (string).',
      userPrompt: `Qualify this lead: ${JSON.stringify(context)}`,
    });

    const parsed = tryParseJson(result.text, qualificationSchema);
    if (parsed) {
      return { ...parsed, model: result.model, isFallback: false, aiLabel: AI_LABEL };
    }
  } catch (err) {
    logger.warn('Ollama unavailable for lead qualification', err);
  }

  const budget = context.budget || 0;
  const highSignal = budget >= 5000 || context.source === 'Referral';

  return {
    potentialInterest: highSignal ? 'High' : budget > 0 ? 'Medium' : 'Low',
    recommendedPriority: budget >= 15000 ? 'Urgent' : highSignal ? 'High' : 'Medium',
    qualificationNotes: `Evaluated ${context.fullName || 'lead'} from ${context.source || 'Unknown'} with budget $${budget}.`,
    suggestedNextStep: highSignal
      ? 'Assign to senior rep for discovery call within 24 hours.'
      : 'Send introductory email to gather scope and budget details.',
    model,
    isFallback: true,
    aiLabel: `${AI_LABEL} (Local Ollama offline - heuristic qualification)`,
  };
};

export const generateWhatsAppDraft = async (
  auth: AuthContext,
  input: {
    leadId?: string;
    customerName?: string;
    context?: string;
    goal: string;
  }
) => {
  const model = await ensureAiAccess(auth);
  let name = input.customerName || 'there';
  let extra = input.context || '';

  if (input.leadId) {
    const lead = await getAuthorizedLead(auth, input.leadId);
    name = lead.fullName.split(' ')[0] || lead.fullName;
    extra = `Company: ${lead.companyName || 'N/A'}, Stage: ${lead.status}`;
  }

  try {
    const result = await aiProvider.generate({
      model,
      systemPrompt:
        'Write a short, polite, opt-in compliant WhatsApp business message under 60 words. Return ONLY the message text.',
      userPrompt: `Recipient first name: ${name}\nGoal: ${input.goal}\nContext: ${extra}`,
    });

    return {
      message: result.text,
      model: result.model,
      isFallback: false,
      aiLabel: AI_LABEL,
    };
  } catch (err) {
    logger.warn('Ollama unavailable for WhatsApp draft', err);
    return {
      message: `Hi ${name}, this is ${auth.name}. Following up regarding ${input.goal}. Would you like to connect for a quick 10-minute chat this week?`,
      model,
      isFallback: true,
      aiLabel: `${AI_LABEL} (Local Ollama offline - draft template)`,
    };
  }
};

export const askSalesAssistant = async (auth: AuthContext, question: string) => {
  const model = await ensureAiAccess(auth);

  const [leads, tasks] = await Promise.all([
    prisma.lead.findMany({
      where: {
        organizationId: auth.organizationId,
        isArchived: false,
        ...(!isManagementRole(auth.role) ? { assignedToId: auth.userId } : {}),
      },
      select: {
        fullName: true,
        companyName: true,
        status: true,
        priority: true,
        budget: true,
        source: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 25,
    }),
    prisma.task.findMany({
      where: {
        organizationId: auth.organizationId,
        status: { not: 'completed' },
        ...(!isManagementRole(auth.role) ? { assignedToId: auth.userId } : {}),
      },
      select: { title: true, type: true, status: true, dueDate: true },
      orderBy: { dueDate: 'asc' },
      take: 15,
    }),
  ]);

  const contextSummary = {
    totalLeadsSampled: leads.length,
    leads: leads.map((l) => ({
      name: l.fullName,
      company: l.companyName,
      status: l.status,
      priority: l.priority,
      budget: l.budget,
      source: l.source,
    })),
    openTasks: tasks,
  };

  try {
    const result = await aiProvider.generate({
      model,
      systemPrompt:
        'You are the LeadFlow AI Sales Assistant. Answer ONLY using the provided authorized organization CRM data. Never fabricate records.',
      userPrompt: `Authorized CRM snapshot:\n${JSON.stringify(contextSummary)}\n\nUser question: ${question}`,
    });

    return {
      answer: result.text,
      referencedLeadCount: leads.length,
      model: result.model,
      isFallback: false,
      aiLabel: AI_LABEL,
    };
  } catch (err) {
    logger.warn('Ollama unavailable for sales assistant', err);
    const highPriority = leads.filter((l) => l.priority === 'High' || l.priority === 'Urgent');
    const overdueTasks = tasks.filter((t) => t.status === 'overdue');

    return {
      answer: `Local Ollama is currently offline, so here is a live summary from your authorized CRM records:\n• Active leads visible to you: ${leads.length} (${highPriority.length} High/Urgent priority).\n• Open follow-up tasks: ${tasks.length} (${overdueTasks.length} overdue).\n• Top leads: ${leads.slice(0, 3).map((l) => `${l.fullName} (${l.status}, $${l.budget})`).join(', ') || 'None yet'}.`,
      referencedLeadCount: leads.length,
      model,
      isFallback: true,
      aiLabel: `${AI_LABEL} (Local Ollama offline - live CRM summary)`,
    };
  }
};
