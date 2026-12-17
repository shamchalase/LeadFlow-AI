import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('AI Service Resilience & Subscription Payment Verification', () => {
  it('handles unavailable local Ollama gracefully with labeled fallback', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'AI Owner',
      email: 'ai@org.test',
      password: 'Password@123',
      companyName: 'AI Org',
    });
    const token = reg.body.data.accessToken;

    const draftRes = await request(app)
      .post('/api/v1/ai/email-draft')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Maya',
        purpose: 'Product Demo Follow-up',
        tone: 'professional',
      });

    expect(draftRes.status).toBe(200);
    expect(draftRes.body.data.subject).toBeDefined();
    expect(draftRes.body.data.body).toBeDefined();
    expect(draftRes.body.data.aiLabel).toContain('AI-Generated');
  });

  it('verifies demo checkout signature and rejects forged payment verification', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Billing Owner',
      email: 'billing@org.test',
      password: 'Password@123',
      companyName: 'Billing Org',
    });
    const token = reg.body.data.accessToken;

    const checkoutRes = await request(app)
      .post('/api/v1/payments/checkout')
      .set('Authorization', `Bearer ${token}`)
      .send({
        planCode: 'enterprise',
        billingCycle: 'monthly',
        provider: 'demo',
      });
    expect(checkoutRes.status).toBe(200);
    const { orderId, demoVerificationToken } = checkoutRes.body.data;

    // Forged signature must be rejected
    const forgedRes = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId,
        signature: 'forged_signature_123',
      });
    expect(forgedRes.status).toBe(400);

    // Legitimate server-signed token succeeds
    const validRes = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId,
        signature: demoVerificationToken,
      });
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.status).toBe('paid');

    const subRes = await request(app)
      .get('/api/v1/subscriptions/current')
      .set('Authorization', `Bearer ${token}`);
    expect(subRes.status).toBe(200);
    expect(subRes.body.data.subscription.planCode).toBe('enterprise');
  });
});
