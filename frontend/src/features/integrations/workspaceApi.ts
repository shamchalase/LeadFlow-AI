import { api } from '@/services/api';
import { ApiEnvelope, OrganizationSummary } from '@/types';

export const workspaceApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Organization
    getOrganization: builder.query<
      ApiEnvelope<{
        organization: OrganizationSummary;
        usage: { employeeCount: number; leadCount: number };
        subscription: Record<string, unknown>;
      }>,
      void
    >({
      query: () => '/organizations/current',
      providesTags: ['Organization'],
    }),
    updateOrganization: builder.mutation<
      ApiEnvelope<OrganizationSummary>,
      Record<string, unknown>
    >({
      query: (body) => ({ url: '/organizations/current', method: 'PATCH', body }),
      invalidatesTags: ['Organization', 'Auth'],
    }),
    uploadOrganizationLogo: builder.mutation<ApiEnvelope<OrganizationSummary>, FormData>({
      query: (body) => ({
        url: '/organizations/current/logo',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Organization', 'Auth'],
    }),
    getAuditLogs: builder.query<ApiEnvelope<Array<Record<string, unknown>>>, void>({
      query: () => '/organizations/current/audit-logs',
    }),
    // Super Admin
    getPlatformOverview: builder.query<
      ApiEnvelope<{
        stats: Record<string, number>;
        organizations: Array<Record<string, unknown>>;
      }>,
      void
    >({
      query: () => '/organizations/platform/overview',
      providesTags: ['Organization'],
    }),
    updateOrgStatus: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      { id: string; status: 'active' | 'suspended' }
    >({
      query: ({ id, status }) => ({
        url: `/organizations/platform/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Organization'],
    }),
    // AI
    getAiStatus: builder.query<
      ApiEnvelope<{
        provider: string;
        configuredModel: string;
        enabled: boolean;
        ollamaAvailable: boolean;
        installedModels: string[];
        error?: string;
      }>,
      void
    >({
      query: () => '/ai/status',
      providesTags: ['Integrations'],
    }),
    updateAiSettings: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      { model: string; enabled: boolean }
    >({
      query: (body) => ({ url: '/ai/settings', method: 'PATCH', body }),
      invalidatesTags: ['Integrations', 'Organization'],
    }),
    aiEmailDraft: builder.mutation<
      ApiEnvelope<{ subject: string; body: string; isFallback: boolean; aiLabel: string }>,
      Record<string, unknown>
    >({
      query: (body) => ({ url: '/ai/email-draft', method: 'POST', body }),
    }),
    aiLeadSummary: builder.mutation<
      ApiEnvelope<{ summary: string; isFallback: boolean; aiLabel: string }>,
      { leadId: string }
    >({
      query: (body) => ({ url: '/ai/lead-summary', method: 'POST', body }),
    }),
    aiFollowUpSuggestion: builder.mutation<
      ApiEnvelope<{
        recommendedAction: string;
        channel: string;
        timing: string;
        talkingPoints: string[];
        isFallback: boolean;
        aiLabel: string;
      }>,
      { leadId: string }
    >({
      query: (body) => ({ url: '/ai/follow-up-suggestion', method: 'POST', body }),
    }),
    aiQualifyLead: builder.mutation<
      ApiEnvelope<{
        potentialInterest: string;
        recommendedPriority: string;
        qualificationNotes: string;
        suggestedNextStep: string;
        isFallback: boolean;
        aiLabel: string;
      }>,
      Record<string, unknown>
    >({
      query: (body) => ({ url: '/ai/qualify-lead', method: 'POST', body }),
    }),
    aiWhatsAppDraft: builder.mutation<
      ApiEnvelope<{ message: string; isFallback: boolean; aiLabel: string }>,
      Record<string, unknown>
    >({
      query: (body) => ({ url: '/ai/whatsapp-draft', method: 'POST', body }),
    }),
    aiSalesAssistant: builder.mutation<
      ApiEnvelope<{
        answer: string;
        referencedLeadCount: number;
        isFallback: boolean;
        aiLabel: string;
      }>,
      { question: string }
    >({
      query: (body) => ({ url: '/ai/sales-assistant', method: 'POST', body }),
    }),
    // Integrations, Email & WhatsApp
    getIntegrationsOverview: builder.query<
      ApiEnvelope<Record<string, Record<string, unknown>>>,
      void
    >({
      query: () => '/integrations/overview',
      providesTags: ['Integrations'],
    }),
    getEmailTemplates: builder.query<
      ApiEnvelope<Array<{ name: string; label: string; subject: string; body: string }>>,
      void
    >({
      query: () => '/email/templates',
    }),
    getEmailLogs: builder.query<
      ApiEnvelope<Array<Record<string, unknown>>>,
      Record<string, string | undefined>
    >({
      query: (params) => ({ url: '/email/logs', params }),
      providesTags: ['Integrations'],
    }),
    sendEmail: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      { leadId?: string; toEmail: string; subject: string; body: string; templateName?: string }
    >({
      query: (body) => ({ url: '/email/send', method: 'POST', body }),
      invalidatesTags: ['Integrations', 'Leads'],
    }),
    retryEmail: builder.mutation<ApiEnvelope<Record<string, unknown>>, string>({
      query: (id) => ({ url: `/email/logs/${id}/retry`, method: 'POST' }),
      invalidatesTags: ['Integrations'],
    }),
    configureSmtp: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      Record<string, unknown>
    >({
      query: (body) => ({ url: '/email/smtp-config', method: 'PUT', body }),
      invalidatesTags: ['Integrations'],
    }),
    getWhatsAppTemplates: builder.query<
      ApiEnvelope<Array<{ name: string; label: string; body: string }>>,
      void
    >({
      query: () => '/whatsapp/templates',
    }),
    getWhatsAppLogs: builder.query<
      ApiEnvelope<Array<Record<string, unknown>>>,
      Record<string, string | undefined>
    >({
      query: (params) => ({ url: '/whatsapp/logs', params }),
      providesTags: ['Integrations'],
    }),
    sendWhatsApp: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      {
        leadId?: string;
        phoneNumber: string;
        messageBody: string;
        templateName?: string;
        confirmOptIn?: boolean;
      }
    >({
      query: (body) => ({ url: '/whatsapp/send', method: 'POST', body }),
      invalidatesTags: ['Integrations', 'Leads'],
    }),
    simulateWhatsAppInbound: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      { leadId: string; messageBody: string }
    >({
      query: (body) => ({ url: '/whatsapp/mock-inbound', method: 'POST', body }),
      invalidatesTags: ['Integrations', 'Leads'],
    }),
    configureWhatsApp: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      Record<string, unknown>
    >({
      query: (body) => ({ url: '/whatsapp/config', method: 'PUT', body }),
      invalidatesTags: ['Integrations'],
    }),
    // Chat
    getConversations: builder.query<ApiEnvelope<Array<Record<string, unknown>>>, void>({
      query: () => '/chat/conversations',
      providesTags: ['Chat'],
    }),
    createConversation: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      { type: 'direct' | 'group'; name?: string; participantIds: string[] }
    >({
      query: (body) => ({ url: '/chat/conversations', method: 'POST', body }),
      invalidatesTags: ['Chat'],
    }),
    getMessages: builder.query<ApiEnvelope<Array<Record<string, unknown>>>, string>({
      query: (conversationId) => `/chat/conversations/${conversationId}/messages`,
      providesTags: (_r, _e, id) => [{ type: 'Chat', id }],
    }),
    sendChatMessage: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      { conversationId: string; content: string }
    >({
      query: ({ conversationId, content }) => ({
        url: `/chat/conversations/${conversationId}/messages`,
        method: 'POST',
        body: { content },
      }),
      invalidatesTags: (_r, _e, { conversationId }) => [
        'Chat',
        { type: 'Chat', id: conversationId },
      ],
    }),
    markConversationRead: builder.mutation<ApiEnvelope<Record<string, unknown>>, string>({
      query: (conversationId) => ({
        url: `/chat/conversations/${conversationId}/read`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Chat'],
    }),
  }),
});

export const {
  useGetOrganizationQuery,
  useUpdateOrganizationMutation,
  useUploadOrganizationLogoMutation,
  useGetAuditLogsQuery,
  useGetPlatformOverviewQuery,
  useUpdateOrgStatusMutation,
  useGetAiStatusQuery,
  useUpdateAiSettingsMutation,
  useAiEmailDraftMutation,
  useAiLeadSummaryMutation,
  useAiFollowUpSuggestionMutation,
  useAiQualifyLeadMutation,
  useAiWhatsAppDraftMutation,
  useAiSalesAssistantMutation,
  useGetIntegrationsOverviewQuery,
  useGetEmailTemplatesQuery,
  useGetEmailLogsQuery,
  useSendEmailMutation,
  useRetryEmailMutation,
  useConfigureSmtpMutation,
  useGetWhatsAppTemplatesQuery,
  useGetWhatsAppLogsQuery,
  useSendWhatsAppMutation,
  useSimulateWhatsAppInboundMutation,
  useConfigureWhatsAppMutation,
  useGetConversationsQuery,
  useCreateConversationMutation,
  useGetMessagesQuery,
  useSendChatMessageMutation,
  useMarkConversationReadMutation,
} = workspaceApi;
