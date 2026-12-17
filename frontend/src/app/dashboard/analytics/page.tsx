'use client';

import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Feedback';
import { Input, Select } from '@/components/ui/Input';
import { useGetDashboardAnalyticsQuery } from '@/features/analytics/analyticsApi';
import { useGetTeamMembersQuery } from '@/features/employees/employeesApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { API_BASE_URL } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { addToast } from '@/store/uiSlice';

export default function AnalyticsPage() {
  const dispatch = useAppDispatch();
  const { user, accessToken } = useAppSelector((s) => s.auth);
  const isManager =
    user?.role === 'organization_owner' ||
    user?.role === 'manager' ||
    user?.role === 'super_admin';

  const [employeeId, setEmployeeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading } = useGetDashboardAnalyticsQuery({
    ...(employeeId ? { employeeId } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  });
  const { data: teamData } = useGetTeamMembersQuery({});

  const report = data?.data;
  const team = teamData?.data?.users || [];

  const downloadReport = async (format: 'csv' | 'pdf') => {
    const token = accessToken || localStorage.getItem('leadflow_access_token');
    const qs = new URLSearchParams({
      ...(employeeId ? { employeeId } : {}),
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    }).toString();

    const res = await fetch(
      `${API_BASE_URL}/analytics/export/${format}${qs ? `?${qs}` : ''}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      }
    );

    if (!res.ok) {
      dispatch(addToast({ title: `Failed to export ${format.toUpperCase()}`, variant: 'error' }));
      return;
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leadflow-analytics.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Analytics & Reports
          </h1>
          <p className="text-sm text-slate-500">
            Clear distinction between active deal pipeline value, converted deal value,
            and collected subscription revenue.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => downloadReport('csv')}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button onClick={() => downloadReport('pdf')}>
            <FileText className="h-4 w-4" /> Export PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
          {isManager && (
            <Select
              label="Filter by Employee"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              <option value="">All Team Members</option>
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          )}
          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="End Date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </CardContent>
      </Card>

      {isLoading || !report ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-slate-500">Active Pipeline Value</p>
                <p className="mt-1 text-2xl font-bold text-indigo-600">
                  {formatCurrency(report.cards.pipelineValue)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-slate-500">Converted Deal Value</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">
                  {formatCurrency(report.cards.convertedDealValue)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-slate-500">Conversion Rate</p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {report.cards.conversionRate}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-slate-500">Follow-up Completion</p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {report.cards.followUpCompletionRate}%
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold">Monthly Deal Value Trend</h2>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.charts.leadsByMonth}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="dealValue"
                      name="Converted Deal Value ($)"
                      stroke="#10b981"
                      strokeWidth={2.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold">Stage Deal Value Breakdown</h2>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.charts.pipelineDistribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="status" fontSize={11} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="value" name="Pipeline Value ($)" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">Employee Performance Report</h2>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Assigned Leads</th>
                    <th className="px-4 py-3">Converted Leads</th>
                    <th className="px-4 py-3">Conversion Rate</th>
                    <th className="px-4 py-3">Converted Deal Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.charts.employeePerformance.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                        No assigned employee records found for this filter.
                      </td>
                    </tr>
                  ) : (
                    report.charts.employeePerformance.map((emp) => (
                      <tr key={emp.employeeId}>
                        <td className="px-4 py-3 font-medium">{emp.name}</td>
                        <td className="px-4 py-3">{emp.assignedLeads}</td>
                        <td className="px-4 py-3">{emp.convertedLeads}</td>
                        <td className="px-4 py-3">{emp.conversionRate}%</td>
                        <td className="px-4 py-3 font-semibold">
                          {formatCurrency(emp.dealValue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
