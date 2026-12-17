import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Authentication & Organization Registration', () => {
  it('registers a new organization and owner user', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Founder',
      email: 'alice@alpha.test',
      password: 'Password@123',
      companyName: 'Alpha Agency',
      industry: 'Marketing',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('organization_owner');
    expect(res.body.data.organization.name).toBe('Alpha Agency');
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('logs in with valid credentials and rejects invalid credentials', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Bob Owner',
      email: 'bob@beta.test',
      password: 'Password@123',
      companyName: 'Beta CRM',
    });

    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'bob@beta.test',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.success).toBe(false);

    const goodLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'bob@beta.test',
      password: 'Password@123',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.data.accessToken).toBeDefined();

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${goodLogin.body.data.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('bob@beta.test');
  });

  it('rejects protected routes without JWT', async () => {
    const res = await request(app).get('/api/v1/leads');
    expect(res.status).toBe(401);
  });
});
