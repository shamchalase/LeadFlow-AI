import { api } from '@/services/api';
import { ApiEnvelope, TaskRecord } from '@/types';

export const tasksApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getTasks: builder.query<
      ApiEnvelope<TaskRecord[]>,
      Record<string, string | undefined>
    >({
      query: (params) => ({ url: '/tasks', params }),
      providesTags: ['Tasks'],
    }),
    createTask: builder.mutation<ApiEnvelope<TaskRecord>, Record<string, unknown>>({
      query: (body) => ({ url: '/tasks', method: 'POST', body }),
      invalidatesTags: ['Tasks', 'Analytics'],
    }),
    updateTask: builder.mutation<
      ApiEnvelope<TaskRecord>,
      { id: string; body: Record<string, unknown> }
    >({
      query: ({ id, body }) => ({ url: `/tasks/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Tasks', 'Analytics'],
    }),
    deleteTask: builder.mutation<ApiEnvelope<null>, string>({
      query: (id) => ({ url: `/tasks/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Tasks', 'Analytics'],
    }),
  }),
});

export const {
  useGetTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = tasksApi;
