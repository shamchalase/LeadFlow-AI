import { api } from '@/services/api';
import { ApiEnvelope, AuthUser, OrganizationSummary } from '@/types';

interface AuthResult {
  user: AuthUser;
  organization: OrganizationSummary | null;
  accessToken: string;
}

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    registerOrganization: builder.mutation<
      ApiEnvelope<AuthResult>,
      {
        name: string;
        email: string;
        password: string;
        companyName: string;
        industry?: string;
      }
    >({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    registerInvited: builder.mutation<
      ApiEnvelope<AuthResult>,
      { token: string; name: string; password: string }
    >({
      query: (body) => ({ url: '/auth/register-invited', method: 'POST', body }),
    }),
    login: builder.mutation<
      ApiEnvelope<AuthResult>,
      { email: string; password: string }
    >({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    logout: builder.mutation<ApiEnvelope<null>, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
    }),
    forgotPassword: builder.mutation<
      ApiEnvelope<{ resetTokenPreview?: string }>,
      { email: string }
    >({
      query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }),
    }),
    resetPassword: builder.mutation<
      ApiEnvelope<null>,
      { token: string; password: string }
    >({
      query: (body) => ({ url: '/auth/reset-password', method: 'POST', body }),
    }),
    getMe: builder.query<
      ApiEnvelope<{
        user: AuthUser;
        organization: OrganizationSummary | null;
        subscription: Record<string, unknown> | null;
      }>,
      void
    >({
      query: () => '/auth/me',
      providesTags: ['Auth'],
    }),
  }),
});

export const {
  useRegisterOrganizationMutation,
  useRegisterInvitedMutation,
  useLoginMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetMeQuery,
} = authApi;
