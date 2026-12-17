import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Leads, Pipeline & Tasks Lifecycle', () => {
  it('supports lead CRUD, assignment, duplicate detection, pipeline move, and task creation', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Owner',
      email: 'owner@crm.test',
      password: 'Password@123',
      companyName: 'CRM Co',
    });
    const token = reg.body.data.accessToken;

    const empRes = await request(app)
      .post('/api/v1/users/invite')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Sales Rep',
        email: 'rep@crm.test',
        role: 'employee',
        temporaryPassword: 'Password@123',
      });
    const empId = empRes.body.data.user.id;

    const createRes = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'John Prospect',
        email: 'john@prospect.test',
        phone: '+1-555-8899',
        budget: 12000,
        source: 'Website',
      });
    expect(createRes.status).toBe(201);
    const leadId = createRes.body.data.id;

    const dupRes = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'John Duplicate',
        email: 'john@prospect.test',
      });
    expect(dupRes.status).toBe(409);

    const assignRes = await request(app)
      .patch(`/api/v1/leads/${leadId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ assignedTo: empId, priority: 'High' });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.priority).toBe('High');

    const moveRes = await request(app)
      .patch('/api/v1/pipeline/move')
      .set('Authorization', `Bearer ${token}`)
      .send({ leadId, stage: 'Qualified' });
    expect(moveRes.status).toBe(200);
    expect(moveRes.body.data.status).toBe('Qualified');

    const taskRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Call John Prospect',
        leadId,
        assignedTo: empId,
        type: 'Phone Call',
        dueDate: new Date(Date.now() + 3600 * 1000).toISOString(),
      });
    expect(taskRes.status).toBe(201);
    expect(taskRes.body.data.title).toBe('Call John Prospect');

    const delRes = await request(app)
      .delete(`/api/v1/leads/${leadId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
  });
});
