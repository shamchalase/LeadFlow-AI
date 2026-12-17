import { api } from '@/services/api';
import { ApiEnvelope, PlanCode } from '@/types';

export const billingApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getPlans: builder.query<ApiEnvelope<Array<Record<string, unknown>>>, void>({
      query: () => '/subscriptions/plans',
      providesTags: ['Billing'],
    }),
    getCurrentSubscription: builder.query<
      ApiEnvelope<{
        subscription: Record<string, unknown>;
        plan: Record<string, unknown>;
        usage: {
          employees: number;
          maxEmployees: number;
          leads: number;
          maxLeads: number;
        };
        payments: Array<Record<string, unknown>>;
      }>,
      void
    >({
      query: () => '/subscriptions/current',
      providesTags: ['Billing'],
    }),
    createCheckoutOrder: builder.mutation<
      ApiEnvelope<{
        mode: string;
        orderId?: string;
        amount?: number;
        demoVerificationToken?: string;
      }>,
      {
        planCode: PlanCode;
        billingCycle: 'monthly' | 'yearly';
        provider?: 'demo' | 'stripe' | 'razorpay';
      }
    >({
      query: (body) => ({ url: '/payments/checkout', method: 'POST', body }),
      invalidatesTags: ['Billing', 'Organization', 'Auth'],
    }),
    verifyPaymentOrder: builder.mutation<
      ApiEnvelope<Record<string, unknown>>,
      { orderId: string; paymentId?: string; signature: string }
    >({
      query: (body) => ({ url: '/payments/verify', method: 'POST', body }),
      invalidatesTags: ['Billing', 'Organization', 'Auth', 'Notifications'],
    }),
    cancelSubscription: builder.mutation<ApiEnvelope<Record<string, unknown>>, void>({
      query: () => ({ url: '/subscriptions/cancel', method: 'POST' }),
      invalidatesTags: ['Billing'],
    }),
  }),
});

export const {
  useGetPlansQuery,
  useGetCurrentSubscriptionQuery,
  useCreateCheckoutOrderMutation,
  useVerifyPaymentOrderMutation,
  useCancelSubscriptionMutation,
} = billingApi;
