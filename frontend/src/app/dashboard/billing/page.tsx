'use client';

import React, { useState } from 'react';
import { Check, CreditCard, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge, Skeleton } from '@/components/ui/Feedback';
import {
  useCancelSubscriptionMutation,
  useCreateCheckoutOrderMutation,
  useGetCurrentSubscriptionQuery,
  useGetPlansQuery,
  useVerifyPaymentOrderMutation,
} from '@/features/subscriptions/billingApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { formatCurrency, formatDate } from '@/lib/utils';
import { addToast } from '@/store/uiSlice';
import { PlanCode } from '@/types';

export default function BillingPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isOwner =
    user?.role === 'organization_owner' || user?.role === 'super_admin';

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const { data: plansData, isLoading: loadingPlans } = useGetPlansQuery();
  const { data: subData, isLoading: loadingSub } =
    useGetCurrentSubscriptionQuery();
  const [createOrder, { isLoading: checkingOut }] =
    useCreateCheckoutOrderMutation();
  const [verifyOrder, { isLoading: verifying }] = useVerifyPaymentOrderMutation();
  const [cancelSub, { isLoading: cancelling }] = useCancelSubscriptionMutation();

  const plans = plansData?.data || [];
  const current = subData?.data;
  const activePlanCode = String(current?.subscription?.planCode || 'free');

  const handleSelectPlan = async (planCode: PlanCode) => {
    try {
      const orderRes = await createOrder({
        planCode,
        billingCycle,
        provider: 'demo',
      }).unwrap();

      if (orderRes.data.mode === 'free_switch') {
        dispatch(addToast({ title: 'Switched to Free plan', variant: 'success' }));
        return;
      }

      if (orderRes.data.orderId && orderRes.data.demoVerificationToken) {
        await verifyOrder({
          orderId: orderRes.data.orderId,
          signature: orderRes.data.demoVerificationToken,
        }).unwrap();
        dispatch(
          addToast({
            title: `Upgraded to ${planCode.toUpperCase()}`,
            description: 'Verified via server-signed Demo Checkout.',
            variant: 'success',
          })
        );
      }
    } catch (err: unknown) {
      dispatch(
        addToast({
          title: 'Subscription update failed',
          description:
            (err as { data?: { message?: string } })?.data?.message ||
            'Check permissions',
          variant: 'error',
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Billing & Subscription
          </h1>
          <p className="text-sm text-slate-500">
            Manage your SaaS plan, usage limits, and payment history (Demo Billing Mode
            active by default).
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              billingCycle === 'monthly'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('yearly')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              billingCycle === 'yearly'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Yearly
          </button>
        </div>
      </div>

      {/* Current Subscription & Usage */}
      {loadingSub || !current ? (
        <Skeleton className="h-36 w-full" />
      ) : (
        <Card>
          <CardContent className="grid gap-6 p-6 md:grid-cols-3">
            <div>
              <p className="text-xs uppercase text-slate-500">Current Plan</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-2xl font-bold uppercase text-indigo-600">
                  {activePlanCode}
                </span>
                <Badge className="bg-emerald-100 text-emerald-700">
                  {String(current.subscription.status)}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Renews / ends: {formatDate(String(current.subscription.currentPeriodEnd))}
              </p>
              {isOwner && activePlanCode !== 'free' && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => cancelSub()}
                  loading={cancelling}
                >
                  Cancel at Period End
                </Button>
              )}
            </div>

            <div>
              <p className="text-xs uppercase text-slate-500">Team Seats Usage</p>
              <p className="mt-1 text-xl font-bold">
                {current.usage.employees} / {current.usage.maxEmployees}
              </p>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-2 rounded-full bg-indigo-600"
                  style={{
                    width: `${Math.min(
                      100,
                      (current.usage.employees / current.usage.maxEmployees) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <p className="text-xs uppercase text-slate-500">Leads Usage</p>
              <p className="mt-1 text-xl font-bold">
                {current.usage.leads} / {current.usage.maxLeads}
              </p>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-2 rounded-full bg-emerald-600"
                  style={{
                    width: `${Math.min(
                      100,
                      (current.usage.leads / current.usage.maxLeads) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Plan Cards */}
      {loadingPlans ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            const code = String(plan.code) as PlanCode;
            const isCurrent = code === activePlanCode;
            const price =
              billingCycle === 'yearly'
                ? Number(plan.yearlyPriceUsd)
                : Number(plan.monthlyPriceUsd);
            const features = (plan.features || []) as string[];

            return (
              <Card
                key={code}
                className={
                  isCurrent ? 'border-indigo-600 ring-2 ring-indigo-600/20' : ''
                }
              >
                <CardContent className="flex h-full flex-col p-6">
                  <h2 className="text-lg font-bold">{String(plan.name)}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {String(plan.description)}
                  </p>
                  <p className="mt-4 text-3xl font-extrabold">
                    ${price}
                    <span className="text-xs font-normal text-slate-500">
                      /{billingCycle === 'yearly' ? 'yr' : 'mo'}
                    </span>
                  </p>
                  <ul className="mt-5 flex-1 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  {isOwner && (
                    <Button
                      className="mt-6 w-full"
                      variant={isCurrent ? 'outline' : 'primary'}
                      disabled={isCurrent}
                      loading={checkingOut || verifying}
                      onClick={() => handleSelectPlan(code)}
                    >
                      {isCurrent ? 'Current Plan' : `Switch to ${String(plan.name)}`}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Payment History */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <CreditCard className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-semibold">Billing History</h2>
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-emerald-600">
            <ShieldCheck className="h-3.5 w-3.5" /> Server-verified transactions
          </span>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(current?.payments || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No payment records yet.
                  </td>
                </tr>
              ) : (
                (current?.payments || []).map((p) => (
                  <tr key={String(p.id)}>
                    <td className="px-4 py-3 font-mono text-xs">
                      {String(p.providerOrderId)}
                    </td>
                    <td className="px-4 py-3 uppercase">{String(p.planCode)}</td>
                    <td className="px-4 py-3 font-medium">
                      {formatCurrency(Number(p.amount))}
                    </td>
                    <td className="px-4 py-3">{String(p.provider)}</td>
                    <td className="px-4 py-3">
                      <Badge
                        className={
                          p.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }
                      >
                        {String(p.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDate(String(p.createdAt))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
