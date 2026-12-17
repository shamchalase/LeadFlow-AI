import { PlanCode } from '@prisma/client';
import { prisma } from '../../config/database';

export const DEFAULT_PLANS = [
  {
    code: 'free' as PlanCode,
    name: 'Free',
    description: 'Essential CRM tools for solo founders and tiny teams starting out.',
    monthlyPriceUsd: 0,
    yearlyPriceUsd: 0,
    limits: {
      maxEmployees: 3,
      maxLeads: 100,
      aiEnabled: false,
      emailEnabled: false,
      whatsappEnabled: false,
      analyticsEnabled: false,
    },
    features: [
      'Up to 3 team members',
      'Up to 100 active leads',
      'Basic sales pipeline & tasks',
      'Internal team chat',
    ],
    sortOrder: 1,
  },
  {
    code: 'basic' as PlanCode,
    name: 'Basic',
    description: 'Growing sales teams needing email outreach and structured reports.',
    monthlyPriceUsd: 29,
    yearlyPriceUsd: 290,
    limits: {
      maxEmployees: 15,
      maxLeads: 2500,
      aiEnabled: false,
      emailEnabled: true,
      whatsappEnabled: false,
      analyticsEnabled: true,
    },
    features: [
      'Up to 15 team members',
      'Up to 2,500 leads',
      'SMTP Email integration & templates',
      'Standard analytics & CSV export',
    ],
    sortOrder: 2,
  },
  {
    code: 'pro' as PlanCode,
    name: 'Pro',
    description: 'AI-powered lead scoring, drafting, WhatsApp adapter, and full analytics.',
    monthlyPriceUsd: 79,
    yearlyPriceUsd: 790,
    limits: {
      maxEmployees: 50,
      maxLeads: 25000,
      aiEnabled: true,
      emailEnabled: true,
      whatsappEnabled: true,
      analyticsEnabled: true,
    },
    features: [
      'Up to 50 team members',
      'Up to 25,000 leads',
      'Local Ollama AI assistant & drafts',
      'WhatsApp Cloud API & Mock adapter',
      'PDF & CSV executive reports',
    ],
    sortOrder: 3,
  },
  {
    code: 'enterprise' as PlanCode,
    name: 'Enterprise',
    description: 'High-volume multi-team CRM with custom limits and dedicated audit controls.',
    monthlyPriceUsd: 199,
    yearlyPriceUsd: 1990,
    limits: {
      maxEmployees: 500,
      maxLeads: 500000,
      aiEnabled: true,
      emailEnabled: true,
      whatsappEnabled: true,
      analyticsEnabled: true,
    },
    features: [
      'Up to 500 team members',
      'Up to 500,000 leads',
      'Full AI suite & custom Ollama models',
      'Organization audit logs & priority support',
    ],
    sortOrder: 4,
  },
];

export const ensureDefaultPlans = async (): Promise<void> => {
  for (const plan of DEFAULT_PLANS) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: {},
      create: plan,
    });
  }
};
