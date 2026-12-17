import { PlanCode } from '@prisma/client';
import crypto from 'crypto';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { AuthContext } from '../../types/common';
import { ApiError } from '../../utils/ApiError';
import { generateSecureToken, verifyHmacSignature } from '../../utils/crypto';
import { createNotification } from '../notifications/notifications.service';
import { ensureDefaultPlans } from '../subscriptions/plan.seed';
import { downgradeToFreePlan } from '../subscriptions/subscriptions.service';

const computeDemoOrderSignature = (
  orderId: string,
  organizationId: string,
  amount: number
): string => {
  return crypto
    .createHmac('sha256', env.jwtAccessSecret)
    .update(`${orderId}:${organizationId}:${amount}`)
    .digest('hex');
};

const activateSubscriptionFromPayment = async (paymentId: string) => {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) throw new ApiError(404, 'Payment record not found');

  const durationDays = payment.billingCycle === 'yearly' ? 365 : 30;
  const periodStart = new Date();
  const periodEnd = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.subscription.upsert({
      where: { organizationId: payment.organizationId },
      update: {
        planCode: payment.planCode,
        billingCycle: payment.billingCycle,
        status: 'active',
        provider: payment.provider,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
      create: {
        organizationId: payment.organizationId,
        planCode: payment.planCode,
        billingCycle: payment.billingCycle,
        status: 'active',
        provider: payment.provider,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    }),
    prisma.organization.update({
      where: { id: payment.organizationId },
      data: { planCode: payment.planCode },
    }),
  ]);

  if (payment.userId) {
    await createNotification({
      organizationId: payment.organizationId,
      userId: payment.userId,
      type: 'payment_successful',
      title: 'Subscription Updated',
      message: `Your organization is now on the ${payment.planCode.toUpperCase()} plan (${payment.billingCycle}).`,
      link: '/dashboard/billing',
    });
  }
};

export const createCheckoutOrder = async (
  auth: AuthContext,
  input: {
    planCode: PlanCode;
    billingCycle: 'monthly' | 'yearly';
    provider?: 'demo' | 'stripe' | 'razorpay';
  }
) => {
  await ensureDefaultPlans();

  if (input.planCode === 'free') {
    const subscription = await downgradeToFreePlan(auth.organizationId);
    return {
      mode: 'free_switch',
      subscription,
    };
  }

  const plan = await prisma.plan.findFirst({
    where: { code: input.planCode, isActive: true },
  });
  if (!plan) {
    throw new ApiError(404, 'Selected plan not found');
  }

  const amount =
    input.billingCycle === 'yearly' ? plan.yearlyPriceUsd : plan.monthlyPriceUsd;

  const provider =
    input.provider || (env.billingMode === 'demo' ? 'demo' : 'stripe');

  if (provider === 'stripe' && !env.stripeSecretKey) {
    throw new ApiError(
      400,
      'Stripe secret key is not configured. Switch to demo billing mode or configure STRIPE_SECRET_KEY.'
    );
  }
  if (provider === 'razorpay' && (!env.razorpayKeyId || !env.razorpayKeySecret)) {
    throw new ApiError(
      400,
      'Razorpay credentials are not configured. Switch to demo billing mode or configure RAZORPAY_KEY_ID/SECRET.'
    );
  }

  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: auth.organizationId },
  });
  if (!subscription) {
    throw new ApiError(404, 'Subscription record missing for organization');
  }

  const orderId = `ord_${provider}_${generateSecureToken(8)}`;
  const payment = await prisma.payment.create({
    data: {
      organizationId: auth.organizationId,
      subscriptionId: subscription.id,
      userId: auth.userId,
      planCode: plan.code,
      billingCycle: input.billingCycle,
      amount,
      currency: 'USD',
      provider,
      providerOrderId: orderId,
      status: 'pending',
    },
  });

  const demoSignature =
    provider === 'demo'
      ? computeDemoOrderSignature(orderId, auth.organizationId, amount)
      : undefined;

  return {
    mode: provider,
    orderId: payment.providerOrderId,
    paymentRecordId: payment.id,
    amount,
    currency: payment.currency,
    planCode: plan.code,
    billingCycle: input.billingCycle,
    ...(demoSignature ? { demoVerificationToken: demoSignature } : {}),
  };
};

export const verifyPaymentOrder = async (
  auth: AuthContext,
  input: {
    orderId: string;
    paymentId?: string;
    signature: string;
  }
) => {
  const payment = await prisma.payment.findFirst({
    where: {
      providerOrderId: input.orderId,
      organizationId: auth.organizationId,
    },
  });

  if (!payment) {
    throw new ApiError(404, 'Payment order not found');
  }

  if (payment.status === 'paid') {
    return payment;
  }

  if (payment.provider === 'demo') {
    const expected = computeDemoOrderSignature(
      payment.providerOrderId,
      payment.organizationId,
      payment.amount
    );

    const sigBuf = Buffer.from(input.signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'failed',
          failureReason: 'Invalid demo payment verification signature',
        },
      });
      throw new ApiError(400, 'Payment verification failed: invalid signature');
    }

    const paid = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'paid',
        providerPaymentId: input.paymentId || `pay_demo_${generateSecureToken(6)}`,
        paidAt: new Date(),
      },
    });

    await activateSubscriptionFromPayment(paid.id);
    return paid;
  }

  if (payment.provider === 'razorpay') {
    if (!input.paymentId || !env.razorpayKeySecret) {
      throw new ApiError(400, 'Missing Razorpay payment ID or secret');
    }
    const valid = verifyHmacSignature(
      `${payment.providerOrderId}|${input.paymentId}`,
      input.signature,
      env.razorpayKeySecret
    );
    if (!valid) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'failed', failureReason: 'Razorpay signature mismatch' },
      });
      throw new ApiError(400, 'Razorpay signature verification failed');
    }

    const paid = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'paid',
        providerPaymentId: input.paymentId,
        paidAt: new Date(),
      },
    });

    await activateSubscriptionFromPayment(paid.id);
    return paid;
  }

  throw new ApiError(
    400,
    'Stripe orders must be confirmed via signed Stripe webhook'
  );
};

export const handleRazorpayWebhook = async (
  rawBody: Buffer | undefined,
  signature: string | undefined,
  payload: Record<string, unknown>
) => {
  if (!env.razorpayWebhookSecret) {
    throw new ApiError(400, 'Razorpay webhook secret not configured');
  }
  if (!rawBody || !signature || !verifyHmacSignature(rawBody, signature, env.razorpayWebhookSecret)) {
    throw new ApiError(401, 'Invalid Razorpay webhook signature');
  }

  const event = String(payload.event || '');
  const paymentEntity = (
    ((payload.payload as Record<string, unknown>)?.payment as Record<string, unknown>)
      ?.entity || {}
  ) as Record<string, unknown>;
  const orderId = String(paymentEntity.order_id || '');

  if (!orderId) return { ignored: true };

  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: orderId },
  });
  if (!payment) return { ignored: true };

  if (event === 'payment.captured') {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'paid',
        verifiedViaWebhook: true,
        providerPaymentId: String(paymentEntity.id || ''),
        paidAt: new Date(),
      },
    });
    await activateSubscriptionFromPayment(payment.id);
  } else if (event === 'payment.failed') {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'failed',
        verifiedViaWebhook: true,
        failureReason: String(paymentEntity.error_description || 'Payment failed'),
      },
    });

    if (payment.userId) {
      await createNotification({
        organizationId: payment.organizationId,
        userId: payment.userId,
        type: 'payment_failed',
        title: 'Payment Failed',
        message: `Payment for ${payment.planCode.toUpperCase()} failed.`,
        link: '/dashboard/billing',
      });
    }
  }

  return { processed: true };
};

export const handleStripeWebhook = async (
  rawBody: Buffer | undefined,
  signatureHeader: string | undefined,
  payload: Record<string, unknown>
) => {
  if (!env.stripeWebhookSecret) {
    throw new ApiError(400, 'Stripe webhook secret not configured');
  }
  if (!rawBody || !signatureHeader) {
    throw new ApiError(401, 'Missing Stripe signature');
  }

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [k, v] = part.split('=');
      return [k, v];
    })
  );
  if (!parts.t || !parts.v1) {
    throw new ApiError(401, 'Malformed Stripe signature header');
  }

  const signedPayload = `${parts.t}.${rawBody.toString('utf8')}`;
  if (!verifyHmacSignature(signedPayload, parts.v1, env.stripeWebhookSecret)) {
    throw new ApiError(401, 'Invalid Stripe webhook signature');
  }

  const eventType = String(payload.type || '');
  const obj = ((payload.data as Record<string, unknown>)?.object || {}) as Record<
    string,
    unknown
  >;
  const metadata = (obj.metadata || {}) as Record<string, unknown>;
  const orderId = String(metadata.orderId || obj.client_reference_id || '');

  if (!orderId) return { ignored: true };
  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: orderId },
  });
  if (!payment) return { ignored: true };

  if (eventType === 'checkout.session.completed' || eventType === 'payment_intent.succeeded') {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'paid',
        verifiedViaWebhook: true,
        providerPaymentId: String(obj.id || ''),
        paidAt: new Date(),
      },
    });
    await activateSubscriptionFromPayment(payment.id);
  } else if (eventType === 'payment_intent.payment_failed') {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'failed',
        verifiedViaWebhook: true,
        failureReason: 'Stripe payment failed',
      },
    });
  }

  return { processed: true };
};
