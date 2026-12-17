'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { Badge, Skeleton } from '@/components/ui/Feedback';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useGetDashboardAnalyticsQuery } from '@/features/analytics/analyticsApi';
import { STATUS_COLORS } from '@/lib/constants';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

const PIE_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function DashboardPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading } = useGetDashboardAnalyticsQuery({
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  });

  const analytics = data?.data;

  const statCards = analytics
    ? [
        { label: 'Total Leads', value: analytics.cards.totalLeads, icon: Users, tone: 'text-indigo-600 bg-indigo-50' },
        { label: 'New Leads', value: analytics.cards.newLeads, icon: UserPlus, tone: 'text-blue-600 bg-blue-50' },
        { label: 'Contacted Leads', value: analytics.cards.contactedLeads, icon: TrendingUp, tone: 'text-sky-600 bg-sky-50' },
        { label: 'Interested Leads', value: analytics.cards.interestedLeads, icon: ArrowUpRight, tone: 'text-amber-600 bg-amber-50' },
        { label: 'Converted Leads', value: analytics.cards.convertedLeads, icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50' },
        { label: 'Lost Leads', value: analytics.cards.lostLeads, icon: XCircle, tone: 'text-rose-600 bg-rose-50' },
        { label: 'Total Employees', value: analytics.cards.totalEmployees, icon: Users, tone: 'text-slate-600 bg-slate-100' },
        { label: 'Monthly Deal Value', value: formatCurrency(analytics.cards.monthlyRevenue), icon: DollarSign, tone: 'text-emerald-600 bg-emerald-50' },
        { label: 'Conversion Rate', value: `${analytics.cards.conversionRate}%`, icon: TrendingUp, tone: 'text-indigo-600 bg-indigo-50' },
        { label: 'Pending Follow-ups', value: analytics.cards.pendingFollowUps, icon: CalendarClock, tone: 'text-amber-600 bg-amber-50' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            CRM Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Live metrics computed directly from your organization&apos;s PostgreSQL records.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <Input
            label="From"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9"
          />
          <Input
            label="To"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9"
          />
        </div>
      </div>

      {/* 10 Summary Cards */}
      {isLoading || !analytics ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {statCards.map((card) => (
            <Card key={card.label}>
              <CardContent className="flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">{card.label}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                    {card.value}
                  </p>
                </div>
                <div className={`rounded-lg p-2 ${card.tone}`}>
                  <card.icon className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Charts Row */}
      {analytics && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Leads & Conversions by Month
              </h2>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.charts.leadsByMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="leads" name="Total Leads" stroke="#4f46e5" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="converted" name="Converted" stroke="#10b981" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Pipeline Distribution
              </h2>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.charts.pipelineDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="status" fontSize={11} />
                  <YAxis fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Leads" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Leads by Source
              </h2>
            </CardHeader>
            <CardContent className="h-72">
              {analytics.charts.leadsBySource.length === 0 ? (
                <p className="py-20 text-center text-sm text-slate-500">
                  Add leads to view source breakdown.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.charts.leadsBySource}
                      dataKey="count"
                      nameKey="source"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >
                      {analytics.charts.leadsBySource.map((entry, idx) => (
                        <Cell
                          key={entry.source}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Employee Performance
              </h2>
            </CardHeader>
            <CardContent className="h-72">
              {analytics.charts.employeePerformance.length === 0 ? (
                <p className="py-20 text-center text-sm text-slate-500">
                  Assign leads to team members to track performance.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.charts.employeePerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="assignedLeads" name="Assigned" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="convertedLeads" name="Converted" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Leads, Upcoming Follow-ups, Recent Activities */}
      {analytics && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Leads
              </h2>
              <Link
                href="/dashboard/leads"
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
              {analytics.recentLeads.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">No leads yet.</p>
              ) : (
                analytics.recentLeads.map((lead) => (
                  <Link
                    key={lead.id}
                    href={`/dashboard/leads/${lead.id}`}
                    className="flex items-center justify-between px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {lead.fullName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {lead.companyName || lead.source} · {formatCurrency(lead.budget)}
                      </p>
                    </div>
                    <Badge className={STATUS_COLORS[lead.status]}>{lead.status}</Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Follow-ups
              </h2>
              <Link
                href="/dashboard/tasks"
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                Manage
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
              {analytics.upcomingFollowUps.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">No pending follow-ups.</p>
              ) : (
                analytics.upcomingFollowUps.map((task) => (
                  <div key={task.id} className="px-6 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {task.title}
                      </p>
                      <Badge
                        className={
                          task.status === 'overdue'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }
                      >
                        {task.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {task.type} · Due {formatDateTime(task.dueDate)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Activities
              </h2>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
              {analytics.recentActivities.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">No recent activities.</p>
              ) : (
                analytics.recentActivities.map((act) => (
                  <div key={String(act.id)} className="px-6 py-3.5">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {String(act.title)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(String(act.createdAt))}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
