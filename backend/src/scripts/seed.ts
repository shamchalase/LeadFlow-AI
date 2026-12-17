import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase, prisma } from '../config/database';
import { logger } from '../config/logger';
import { DEFAULT_PIPELINE_STAGES } from '../modules/pipeline/pipeline.model';
import { ensureDefaultPlans } from '../modules/subscriptions/plan.seed';

const seed = async () => {
  await connectDatabase();
  await ensureDefaultPlans();

  const existingOwner = await prisma.user.findUnique({
    where: { email: 'owner@acme-demo.local' },
  });
  if (existingOwner) {
    logger.info('Seed data already exists. Skipping.');
    await disconnectDatabase();
    return;
  }

  const passwordHash = await bcrypt.hash('Demo@12345', 10);

  const org = await prisma.organization.create({
    data: {
      name: 'Acme Realty & Digital',
      slug: 'acme-realty-demo',
      industry: 'Real Estate & Marketing',
      website: 'https://acme-demo.example.com',
      timezone: 'UTC',
      currency: 'USD',
      planCode: 'pro',
      status: 'active',
    },
  });

  const owner = await prisma.user.create({
    data: {
      organizationId: org.id,
      name: 'Sarah Jenkins',
      email: 'owner@acme-demo.local',
      passwordHash,
      role: 'organization_owner',
      jobTitle: 'Managing Director',
      isActive: true,
      isEmailVerified: true,
    },
  });

  const manager = await prisma.user.create({
    data: {
      organizationId: org.id,
      name: 'David Chen',
      email: 'manager@acme-demo.local',
      passwordHash,
      role: 'manager',
      jobTitle: 'Sales Manager',
      isActive: true,
      isEmailVerified: true,
    },
  });

  const employee = await prisma.user.create({
    data: {
      organizationId: org.id,
      name: 'Priya Sharma',
      email: 'employee@acme-demo.local',
      passwordHash,
      role: 'employee',
      jobTitle: 'Account Executive',
      isActive: true,
      isEmailVerified: true,
    },
  });

  await prisma.user.create({
    data: {
      organizationId: org.id,
      name: 'Platform Super Admin',
      email: 'superadmin@leadflow.local',
      passwordHash,
      role: 'super_admin',
      jobTitle: 'System Administrator',
      isActive: true,
      isEmailVerified: true,
    },
  });

  await prisma.organization.update({
    where: { id: org.id },
    data: { ownerId: owner.id },
  });

  await prisma.pipeline.create({
    data: {
      organizationId: org.id,
      name: 'Default Sales Pipeline',
      isDefault: true,
      stages: DEFAULT_PIPELINE_STAGES as unknown as Prisma.InputJsonValue,
    },
  });

  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  await prisma.subscription.create({
    data: {
      organizationId: org.id,
      planCode: 'pro',
      billingCycle: 'monthly',
      status: 'trialing',
      provider: 'demo',
      trialEndsAt,
      currentPeriodStart: new Date(),
      currentPeriodEnd: trialEndsAt,
    },
  });

  const sampleLeads = [
    {
      fullName: 'Michael Torres',
      email: 'm.torres@horizonestates.example',
      phone: '+1-555-0101',
      companyName: 'Horizon Estates',
      source: 'Website',
      industry: 'Real Estate',
      budget: 18500,
      location: 'Austin, TX',
      description: 'Looking for CRM rollout for 20 real estate agents.',
      status: 'Qualified' as const,
      priority: 'High' as const,
      assignedToId: employee.id,
    },
    {
      fullName: 'Elena Rostova',
      email: 'elena@brightpixel.example',
      phone: '+1-555-0102',
      companyName: 'BrightPixel Agency',
      source: 'LinkedIn',
      industry: 'Digital Marketing',
      budget: 9600,
      location: 'New York, NY',
      description: 'Interested in lead tracking and automated follow-ups.',
      status: 'Negotiation' as const,
      priority: 'Urgent' as const,
      assignedToId: employee.id,
    },
    {
      fullName: 'Marcus Vance',
      email: 'marcus@apexcoaching.example',
      phone: '+1-555-0103',
      companyName: 'Apex Coaching Institute',
      source: 'Referral',
      industry: 'Education',
      budget: 12000,
      location: 'Chicago, IL',
      description: 'Converted annual plan for admissions team.',
      status: 'Converted' as const,
      priority: 'High' as const,
      assignedToId: manager.id,
      convertedAt: new Date(),
    },
    {
      fullName: 'Hannah Kim',
      email: 'hannah@oakridge.example',
      phone: '+1-555-0104',
      companyName: 'Oakridge Consulting',
      source: 'Google Ads',
      industry: 'Consulting',
      budget: 6500,
      location: 'Seattle, WA',
      description: 'Requested pricing comparison and demo.',
      status: 'New' as const,
      priority: 'Medium' as const,
      assignedToId: employee.id,
    },
    {
      fullName: 'Lucas Meyer',
      email: 'lucas@urbanbuilds.example',
      phone: '+1-555-0105',
      companyName: 'Urban Builds',
      source: 'WhatsApp',
      industry: 'Construction',
      budget: 4200,
      location: 'Denver, CO',
      description: 'Initial call completed; awaiting Q2 budget sign-off.',
      status: 'Contacted' as const,
      priority: 'Low' as const,
      assignedToId: employee.id,
    },
  ];

  for (const data of sampleLeads) {
    const lead = await prisma.lead.create({
      data: {
        ...data,
        organizationId: org.id,
        createdById: owner.id,
        lastActivityAt: new Date(),
        whatsappOptIn: true,
      },
    });

    await prisma.leadActivity.create({
      data: {
        organizationId: org.id,
        leadId: lead.id,
        actorId: owner.id,
        type: 'created',
        title: 'Lead imported in seed setup',
        description: `${lead.fullName} added from ${lead.source}.`,
      },
    });

    await prisma.task.create({
      data: {
        organizationId: org.id,
        leadId: lead.id,
        assignedToId: lead.assignedToId || employee.id,
        createdById: manager.id,
        title: `Follow up with ${lead.fullName}`,
        description: 'Review proposal requirements and timeline.',
        type: 'Follow-up',
        priority: lead.priority,
        status: 'pending',
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
        reminderAt: new Date(Date.now() + 23 * 60 * 60 * 1000),
      },
    });
  }

  logger.info('Seed completed! Demo credentials (password: Demo@12345):');
  logger.info(
    'Owner: owner@acme-demo.local | Manager: manager@acme-demo.local | Employee: employee@acme-demo.local | SuperAdmin: superadmin@leadflow.local'
  );

  await disconnectDatabase();
};

seed().catch((err) => {
  logger.error('Seed script failed', err);
  process.exit(1);
});
