import { api } from '@/services/api';
import { ApiEnvelope, LeadRecord } from '@/types';

interface LeadsListResponse {
  leads: LeadRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const leadsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getLeads: builder.query<
      ApiEnvelope<LeadsListResponse>,
      Record<string, string | number | undefined>
    >({
      query: (params) => ({ url: '/leads', params }),
      providesTags: ['Leads'],
    }),
    getLeadById: builder.query<
      ApiEnvelope<{ lead: LeadRecord; activities: Array<Record<string, unknown>> }>,
      string
    >({
      query: (id) => `/leads/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Leads', id }],
    }),
    createLead: builder.mutation<ApiEnvelope<LeadRecord>, Record<string, unknown>>({
      query: (body) => ({ url: '/leads', method: 'POST', body }),
      invalidatesTags: ['Leads', 'Pipeline', 'Analytics'],
    }),
    updateLead: builder.mutation<
      ApiEnvelope<LeadRecord>,
      { id: string; body: Record<string, unknown> }
    >({
      query: ({ id, body }) => ({ url: `/leads/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [
        'Leads',
        { type: 'Leads', id },
        'Pipeline',
        'Analytics',
      ],
    }),
    deleteLead: builder.mutation<ApiEnvelope<null>, string>({
      query: (id) => ({ url: `/leads/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Leads', 'Pipeline', 'Analytics'],
    }),
    bulkAssignLeads: builder.mutation<
      ApiEnvelope<{ updatedCount: number }>,
      { leadIds: string[]; assignedTo: string }
    >({
      query: (body) => ({ url: '/leads/bulk/assign', method: 'POST', body }),
      invalidatesTags: ['Leads', 'Pipeline', 'Analytics'],
    }),
    addLeadActivity: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      { leadId: string; type: string; title: string; description?: string }
    >({
      query: ({ leadId, ...body }) => ({
        url: `/activities/lead/${leadId}`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { leadId }) => [{ type: 'Leads', id: leadId }],
    }),
    importLeadsCsv: builder.mutation<
      ApiEnvelope<{ imported: number; skippedDuplicates: number; errors: string[] }>,
      FormData
    >({
      query: (body) => ({ url: '/leads/import/csv', method: 'POST', body }),
      invalidatesTags: ['Leads', 'Pipeline', 'Analytics'],
    }),
  }),
});

export const {
  useGetLeadsQuery,
  useGetLeadByIdQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useBulkAssignLeadsMutation,
  useAddLeadActivityMutation,
  useImportLeadsCsvMutation,
} = leadsApi;
