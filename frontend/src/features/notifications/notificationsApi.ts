import { api } from '@/services/api';
import { ApiEnvelope, NotificationRecord } from '@/types';

export const notificationsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<
      ApiEnvelope<{ items: NotificationRecord[]; unreadCount: number }>,
      number | void
    >({
      query: (limit = 30) => `/notifications?limit=${limit}`,
      providesTags: ['Notifications'],
    }),
    markNotificationRead: builder.mutation<ApiEnvelope<NotificationRecord>, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notifications'],
    }),
    markAllNotificationsRead: builder.mutation<ApiEnvelope<{ unreadCount: number }>, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notifications'],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
