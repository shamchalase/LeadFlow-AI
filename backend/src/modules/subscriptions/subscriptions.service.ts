import { PlanCode, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { AuthContext } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import { ensureDefaultPlans } from './plan.seed';

export const listPlans = async () => {
  await ensureDefaultPlans();
  return prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });
};

export const updatePlanByCode = async (
  code: PlanCode,
  updates: {
    monthlyPriceUsd?: number;
    yearlyPriceUsd?: number;
    limits?: Partial<{
      maxEmployees: number;
      maxLeads: number;
      aiEnabled: boolean;
      emailEnabled: boolean;
      whatsappEnabled: boolean;
      analyticsEnabled: boolean;
    }>;
    isActive?: boolean;
  }
) => {
  await ensureDefaultPlans();
  const plan = await prisma.plan.findUnique({ where: { code } });
  if (!plan) throw new ApiError(404, 'Plan not found');

  const currentLimits = (plan.limits || {}) as Record<string, unknown>;
  return prisma.plan.update({
    where: { code },
    data: {
      ...(updates.monthlyPriceUsd !== undefined
        ? { monthlyPriceUsd: updates.monthlyPriceUsd }
        : {}),
      ...(updates.yearlyPriceUsd !== undefined
        ? { yearlyPriceUsd: updates.yearlyPriceUsd }
        : {}),
      ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
      ...(updates.limits
        ? { limits: { ...currentLimits, ...updates.limits } as Prisma.InputJsonValue }
        : {}),
    },
  });
};

export const getCurrentSubscription = async (organizationId: string) => {
  await ensureDefaultPlans();

  let subscription = await prisma.subscription.findUnique({
    where: { organizationId },
  });
  if (!subscription) {
    subscription = await prisma.subscription.create({
      data: {
        organizationId,
        planCode: 'free',
        billingCycle: 'monthly',
        status: 'active',
        provider: 'demo',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  const [plan, employeeCount, leadCount, payments] = await Promise.all([
    prisma.plan.findUnique({ where: { code: subscription.planCode } }),
    prisma.user.count({ where: { organizationId, isActive: true } }),
    prisma.lead.count({ where: { organizationId, isArchived: false } }),
    prisma.payment.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ]);

  const limits = (plan?.limits || {}) as {
    maxEmployees?: number;
    maxLeads?: number;
  };

  return {
    subscription,
    plan,
    usage: {
      employees: employeeCount,
      maxEmployees: limits.maxEmployees ?? 3,
      leads: leadCount,
      maxLeads: limits.maxLeads ?? 100,
    },
    payments,
  };
};

export const cancelSubscription = async (auth: AuthContext) => {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: auth.organizationId },
  });
  if (!subscription) {
    throw new ApiError(404, 'Subscription not found');
  }

  return prisma.subscription.update({
    where: { id: subscription.id },
    data: { cancelAtPeriodEnd: true },
  });
};

export const downgradeToFreePlan = async (organizationId: string) => {
  const [subscription] = await prisma.$transaction([
    prisma.subscription.upsert({
      where: { organizationId },
      update: {
        planCode: 'free',
        status: 'active',
        cancelAtPeriodEnd: false,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
      create: {
        organizationId,
        planCode: 'free',
        billingCycle: 'monthly',
        status: 'active',
        provider: 'demo',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.organization.update({
      where: { id: organizationId },
      data: { planCode: 'free' },
    }),
  ]);

  return subscription;
};
