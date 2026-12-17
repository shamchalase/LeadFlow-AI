import { api } from '@/services/api';
import { ApiEnvelope, LeadRecord, LeadStatus } from '@/types';

export interface PipelineColumn {
  stage: LeadStatus;
  order: number;
  color: string;
  count: number;
  totalValue: number;
  leads: LeadRecord[];
}

export const pipelineApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getPipelineBoard: builder.query<
      ApiEnvelope<{ pipeline: { id: string; name: string }; columns: PipelineColumn[] }>,
      Record<string, string | undefined>
    >({
      query: (params) => ({ url: '/pipeline/board', params }),
      providesTags: ['Pipeline'],
    }),
    movePipelineStage: builder.mutation<
      ApiEnvelope<LeadRecord>,
      { leadId: string; stage: LeadStatus }
    >({
      query: (body) => ({ url: '/pipeline/move', method: 'PATCH', body }),
      invalidatesTags: ['Pipeline', 'Leads', 'Analytics'],
    }),
  }),
});

export const { useGetPipelineBoardQuery, useMovePipelineStageMutation } =
  pipelineApi;
