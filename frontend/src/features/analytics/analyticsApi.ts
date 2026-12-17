import { api } from '@/services/api';
import { ApiEnvelope, LeadRecord, TaskRecord } from '@/types';

export interface DashboardAnalytics {
  cards: {
    totalLeads: number;
    newLeads: number;
    contactedLeads: number;
    interestedLeads: number;
    convertedLeads: number;
    lostLeads: number;
    totalEmployees: number;
    monthlyRevenue: number;
    collectedSubscriptionRevenue: number;
    pipelineValue: number;
    convertedDealValue: number;
    conversionRate: number;
    pendingFollowUps: number;
    followUpCompletionRate: number;
  };
  charts: {
    leadsByMonth: Array<{
      month: string;
      leads: number;
      converted: number;
      dealValue: number;
    }>;
    leadsBySource: Array<{ source: string; count: number }>;
    pipelineDistribution: Array<{ status: string; count: number; value: number }>;
    employeePerformance: Array<{
      employeeId: string;
      name: string;
      assignedLeads: number;
      convertedLeads: number;
      conversionRate: number;
      dealValue: number;
    }>;
  };
  recentLeads: LeadRecord[];
  upcomingFollowUps: TaskRecord[];
  recentActivities: Array<Record<string, unknown>>;
}

export const analyticsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardAnalytics: builder.query<
      ApiEnvelope<DashboardAnalytics>,
      Record<string, string | undefined>
    >({
      query: (params) => ({ url: '/analytics/dashboard', params }),
      providesTags: ['Analytics'],
    }),
  }),
});

export const { useGetDashboardAnalyticsQuery } = analyticsApi;
