import { Prisma } from '@prisma/client';
import PDFDocument from 'pdfkit';
import { prisma } from '../../config/database';
import { isManagementRole } from '../../middleware/rbac.middleware';
import { AuthContext, LEAD_STATUSES } from '../../types/common';

const buildDateRange = (query: Record<string, unknown>) => {
  const range: Prisma.DateTimeFilter = {};
  if (typeof query.startDate === 'string' && query.startDate) {
    range.gte = new Date(query.startDate);
  }
  if (typeof query.endDate === 'string' && query.endDate) {
    range.lte = new Date(query.endDate);
  }
  return Object.keys(range).length > 0 ? range : undefined;
};

export const getDashboardAndReports = async (
  auth: AuthContext,
  query: Record<string, unknown>
) => {
  const leadWhere: Prisma.LeadWhereInput = {
    organizationId: auth.organizationId,
    isArchived: false,
  };
  const taskWhere: Prisma.TaskWhereInput = {
    organizationId: auth.organizationId,
  };

  if (!isManagementRole(auth.role)) {
    leadWhere.assignedToId = auth.userId;
    taskWhere.assignedToId = auth.userId;
  } else if (typeof query.employeeId === 'string' && query.employeeId) {
    leadWhere.assignedToId = query.employeeId;
    taskWhere.assignedToId = query.employeeId;
  }

  const dateRange = buildDateRange(query);
  if (dateRange) {
    leadWhere.createdAt = dateRange;
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    leads,
    totalEmployees,
    pendingFollowUps,
    completedTasks,
    totalTasks,
    recentLeads,
    upcomingFollowUps,
    recentActivities,
    monthlyPayments,
  ] = await Promise.all([
    prisma.lead.findMany({
      where: leadWhere,
      include: { assignedTo: { select: { id: true, name: true, email: true } } },
    }),
    prisma.user.count({ where: { organizationId: auth.organizationId, isActive: true } }),
    prisma.task.count({
      where: { ...taskWhere, status: { in: ['pending', 'overdue'] } },
    }),
    prisma.task.count({ where: { ...taskWhere, status: 'completed' } }),
    prisma.task.count({ where: taskWhere }),
    prisma.lead.findMany({
      where: leadWhere,
      include: { assignedTo: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.task.findMany({
      where: { ...taskWhere, status: { in: ['pending', 'overdue'] } },
      include: {
        lead: { select: { id: true, fullName: true, companyName: true } },
        assignedTo: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: 'asc' },
      take: 6,
    }),
    prisma.leadActivity.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        actor: { select: { id: true, name: true } },
        lead: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.payment.aggregate({
      where: {
        organizationId: auth.organizationId,
        status: 'paid',
        paidAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),
  ]);

  const totalLeads = leads.length;
  const countByStatus = (status: string) =>
    leads.filter((l) => l.status === status).length;

  const newLeads = countByStatus('New');
  const contactedLeads = countByStatus('Contacted');
  const interestedLeads = countByStatus('Interested');
  const convertedLeads = countByStatus('Converted');
  const lostLeads = countByStatus('Lost');

  const conversionRate =
    totalLeads > 0 ? Number(((convertedLeads / totalLeads) * 100).toFixed(1)) : 0;

  const pipelineValue = leads
    .filter((l) => l.status !== 'Lost' && l.status !== 'Converted')
    .reduce((sum, l) => sum + (l.budget || 0), 0);

  const convertedDealValue = leads
    .filter((l) => l.status === 'Converted')
    .reduce((sum, l) => sum + (l.budget || 0), 0);

  const monthlyConvertedDealValue = leads
    .filter(
      (l) =>
        l.status === 'Converted' &&
        (l.convertedAt ? l.convertedAt >= startOfMonth : l.updatedAt >= startOfMonth)
    )
    .reduce((sum, l) => sum + (l.budget || 0), 0);

  const collectedSubscriptionRevenue = monthlyPayments._sum.amount || 0;

  const monthlyMap = new Map<
    string,
    { month: string; leads: number; converted: number; dealValue: number }
  >();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    monthlyMap.set(key, { month: label, leads: 0, converted: 0, dealValue: 0 });
  }

  for (const lead of leads) {
    const key = `${lead.createdAt.getFullYear()}-${String(
      lead.createdAt.getMonth() + 1
    ).padStart(2, '0')}`;
    const bucket = monthlyMap.get(key);
    if (bucket) {
      bucket.leads += 1;
      if (lead.status === 'Converted') {
        bucket.converted += 1;
        bucket.dealValue += lead.budget || 0;
      }
    }
  }

  const sourceCounts = new Map<string, number>();
  for (const lead of leads) {
    sourceCounts.set(lead.source, (sourceCounts.get(lead.source) || 0) + 1);
  }
  const leadsBySource = Array.from(sourceCounts.entries()).map(([source, count]) => ({
    source,
    count,
  }));

  const pipelineDistribution = LEAD_STATUSES.map((status) => {
    const stageLeads = leads.filter((l) => l.status === status);
    return {
      status,
      count: stageLeads.length,
      value: stageLeads.reduce((sum, l) => sum + (l.budget || 0), 0),
    };
  });

  const empMap = new Map<
    string,
    {
      employeeId: string;
      name: string;
      assignedLeads: number;
      convertedLeads: number;
      dealValue: number;
    }
  >();

  for (const lead of leads) {
    if (!lead.assignedTo) continue;
    const id = lead.assignedTo.id;
    const existing = empMap.get(id) || {
      employeeId: id,
      name: lead.assignedTo.name || 'Team Member',
      assignedLeads: 0,
      convertedLeads: 0,
      dealValue: 0,
    };
    existing.assignedLeads += 1;
    if (lead.status === 'Converted') {
      existing.convertedLeads += 1;
      existing.dealValue += lead.budget || 0;
    }
    empMap.set(id, existing);
  }

  const employeePerformance = Array.from(empMap.values()).map((e) => ({
    ...e,
    conversionRate:
      e.assignedLeads > 0
        ? Number(((e.convertedLeads / e.assignedLeads) * 100).toFixed(1))
        : 0,
  }));

  return {
    cards: {
      totalLeads,
      newLeads,
      contactedLeads,
      interestedLeads,
      convertedLeads,
      lostLeads,
      totalEmployees,
      monthlyRevenue: monthlyConvertedDealValue,
      collectedSubscriptionRevenue,
      pipelineValue,
      convertedDealValue,
      conversionRate,
      pendingFollowUps,
      followUpCompletionRate:
        totalTasks > 0 ? Number(((completedTasks / totalTasks) * 100).toFixed(1)) : 0,
    },
    charts: {
      leadsByMonth: Array.from(monthlyMap.values()),
      leadsBySource,
      pipelineDistribution,
      employeePerformance,
    },
    recentLeads,
    upcomingFollowUps,
    recentActivities,
  };
};

export const exportAnalyticsCsv = async (
  auth: AuthContext,
  query: Record<string, unknown>
): Promise<string> => {
  const report = await getDashboardAndReports(auth, query);
  const rows: string[] = [
    'Metric,Value',
    `Total Leads,${report.cards.totalLeads}`,
    `New Leads,${report.cards.newLeads}`,
    `Contacted Leads,${report.cards.contactedLeads}`,
    `Interested Leads,${report.cards.interestedLeads}`,
    `Converted Leads,${report.cards.convertedLeads}`,
    `Lost Leads,${report.cards.lostLeads}`,
    `Conversion Rate (%),${report.cards.conversionRate}`,
    `Active Pipeline Value,${report.cards.pipelineValue}`,
    `Converted Deal Value,${report.cards.convertedDealValue}`,
    `Monthly Converted Value,${report.cards.monthlyRevenue}`,
    `Collected Subscription Revenue,${report.cards.collectedSubscriptionRevenue}`,
    `Pending Follow-ups,${report.cards.pendingFollowUps}`,
    `Follow-up Completion Rate (%),${report.cards.followUpCompletionRate}`,
    '',
    'Pipeline Stage,Count,Deal Value',
    ...report.charts.pipelineDistribution.map(
      (s) => `${s.status},${s.count},${s.value}`
    ),
    '',
    'Employee,Assigned Leads,Converted Leads,Conversion Rate (%),Converted Deal Value',
    ...report.charts.employeePerformance.map(
      (e) =>
        `"${e.name.replace(/"/g, '""')}",${e.assignedLeads},${e.convertedLeads},${e.conversionRate},${e.dealValue}`
    ),
  ];

  return rows.join('\n');
};

export const generateAnalyticsPdfBuffer = async (
  auth: AuthContext,
  query: Record<string, unknown>
): Promise<Buffer> => {
  const report = await getDashboardAndReports(auth, query);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('LeadFlow AI - CRM Analytics Report', { align: 'left' });
    doc
      .fontSize(10)
      .fillColor('#64748b')
      .text(`Generated on ${new Date().toUTCString()} by ${auth.name}`);
    doc.moveDown();

    doc.fillColor('#0f172a').fontSize(14).text('Key Performance Summary');
    doc.moveDown(0.5);
    doc.fontSize(11);
    const lines = [
      `Total Leads: ${report.cards.totalLeads}`,
      `Converted Leads: ${report.cards.convertedLeads} (${report.cards.conversionRate}%)`,
      `Lost Leads: ${report.cards.lostLeads}`,
      `Active Pipeline Value: $${report.cards.pipelineValue.toLocaleString()}`,
      `Converted Deal Value: $${report.cards.convertedDealValue.toLocaleString()}`,
      `Pending Follow-ups: ${report.cards.pendingFollowUps}`,
      `Follow-up Completion Rate: ${report.cards.followUpCompletionRate}%`,
    ];
    lines.forEach((line) => doc.text(`• ${line}`));

    doc.moveDown();
    doc.fontSize(14).text('Pipeline Distribution');
    doc.moveDown(0.5);
    doc.fontSize(11);
    report.charts.pipelineDistribution.forEach((stage) => {
      doc.text(`${stage.status}: ${stage.count} leads ($${stage.value.toLocaleString()})`);
    });

    doc.moveDown();
    doc.fontSize(14).text('Team Performance');
    doc.moveDown(0.5);
    doc.fontSize(11);
    if (report.charts.employeePerformance.length === 0) {
      doc.text('No employee assignment metrics recorded yet.');
    } else {
      report.charts.employeePerformance.forEach((emp) => {
        doc.text(
          `${emp.name}: ${emp.assignedLeads} assigned, ${emp.convertedLeads} converted (${emp.conversionRate}%), $${emp.dealValue.toLocaleString()}`
        );
      });
    }

    doc.end();
  });
};
