import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('RBAC & Multi-Tenant Organization Isolation', () => {
  it('prevents cross-organization access to leads and enforces employee permissions', async () => {
    const orgARes = await request(app).post('/api/v1/auth/register').send({
      name: 'Owner A',
      email: 'ownera@orga.test',
      password: 'Password@123',
      companyName: 'Org A',
    });
    const tokenA = orgARes.body.data.accessToken;

    const orgBRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Owner B',
      email: 'ownerb@orgb.test',
      password: 'Password@123',
      companyName: 'Org B',
    });
    const tokenB = orgBRes.body.data.accessToken;

    const leadRes = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        fullName: 'Secret Lead A',
        email: 'secret@clienta.test',
        budget: 5000,
      });
    expect(leadRes.status).toBe(201);
    const leadAId = leadRes.body.data.id;

    const crossGet = await request(app)
      .get(`/api/v1/leads/${leadAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossGet.status).toBe(404);

    const crossList = await request(app)
      .get('/api/v1/leads')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossList.status).toBe(200);
    expect(crossList.body.data.leads).toHaveLength(0);

    const empCreate = await request(app)
      .post('/api/v1/users/invite')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Employee One',
        email: 'emp1@orga.test',
        role: 'employee',
        temporaryPassword: 'Password@123',
      });
    expect(empCreate.status).toBe(201);

    const empLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'emp1@orga.test',
      password: 'Password@123',
    });
    const empToken = empLogin.body.data.accessToken;

    const forbiddenInvite = await request(app)
      .post('/api/v1/users/invite')
      .set('Authorization', `Bearer ${empToken}`)
      .send({
        name: 'Hacker',
        email: 'hacker@orga.test',
        role: 'manager',
      });
    expect(forbiddenInvite.status).toBe(403);

    const empLeadView = await request(app)
      .get(`/api/v1/leads/${leadAId}`)
      .set('Authorization', `Bearer ${empToken}`);
    expect(empLeadView.status).toBe(403);
  });
});
