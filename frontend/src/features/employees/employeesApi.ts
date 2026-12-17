import { api } from '@/services/api';
import { ApiEnvelope, AuthUser } from '@/types';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: AuthUser['role'];
  jobTitle?: string;
  phone?: string;
  isActive: boolean;
  isOnline?: boolean;
  lastSeenAt?: string;
  createdAt: string;
}

export const employeesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getTeamMembers: builder.query<
      ApiEnvelope<{
        users: TeamMember[];
        pendingInvitations: Array<Record<string, unknown>>;
      }>,
      Record<string, string | undefined>
    >({
      query: (params) => ({ url: '/users', params }),
      providesTags: ['Team'],
    }),
    inviteEmployee: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      {
        name: string;
        email: string;
        role: string;
        jobTitle?: string;
        temporaryPassword?: string;
      }
    >({
      query: (body) => ({ url: '/users/invite', method: 'POST', body }),
      invalidatesTags: ['Team'],
    }),
    updateEmployee: builder.mutation<
      ApiEnvelope<TeamMember>,
      { id: string; body: Record<string, unknown> }
    >({
      query: ({ id, body }) => ({ url: `/users/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Team'],
    }),
    removeEmployee: builder.mutation<ApiEnvelope<null>, string>({
      query: (id) => ({ url: `/users/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Team'],
    }),
    revokeInvitation: builder.mutation<ApiEnvelope<null>, string>({
      query: (id) => ({ url: `/users/invitations/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Team'],
    }),
  }),
});

export const {
  useGetTeamMembersQuery,
  useInviteEmployeeMutation,
  useUpdateEmployeeMutation,
  useRemoveEmployeeMutation,
  useRevokeInvitationMutation,
} = employeesApi;
