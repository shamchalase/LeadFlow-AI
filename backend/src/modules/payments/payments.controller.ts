import { Request, Response } from 'express';
import { z } from 'zod';
import { PLAN_CODES } from '../../types/common';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import * as paymentsService from './payments.service';

export const checkoutSchema = z.object({
  body: z.object({
    planCode: z.enum(PLAN_CODES),
    billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
    provider: z.enum(['demo', 'stripe', 'razorpay']).optional(),
  }),
});

export const verifyOrderSchema = z.object({
  body: z.object({
    orderId: z.string().trim().min(1),
    paymentId: z.string().trim().optional(),
    signature: z.string().trim().min(1),
  }),
});

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  const result = await paymentsService.createCheckoutOrder(req.auth!, req.body);
  return sendSuccess(res, 200, 'Checkout order initialized', result);
});

export const verifyOrder = asyncHandler(async (req: Request, res: Response) => {
  const payment = await paymentsService.verifyPaymentOrder(req.auth!, req.body);
  return sendSuccess(res, 200, 'Payment verified and subscription activated', payment);
});

export const stripeWebhook = asyncHandler(async (req: Request, res: Response) => {
  const result = await paymentsService.handleStripeWebhook(
    req.rawBody,
    req.get('stripe-signature'),
    req.body
  );
  return sendSuccess(res, 200, 'Stripe webhook handled', result);
});

export const razorpayWebhook = asyncHandler(async (req: Request, res: Response) => {
  const result = await paymentsService.handleRazorpayWebhook(
    req.rawBody,
    req.get('x-razorpay-signature'),
    req.body
  );
  return sendSuccess(res, 200, 'Razorpay webhook handled', result);
});
