const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
process.env.NODE_ENV = 'test';
const app = require('../src/app');

let mongod;
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, 120000);
afterEach(async () => {
  for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({});
});
afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

const makeService = (over = {}) =>
  request(app).post('/api/services').send({ name: 'billing-api', cloudProvider: 'aws', monthlyCost: 120, ...over });

describe('services', () => {
  test('creates a service with defaults', async () => {
    const res = await makeService();
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'billing-api', environment: 'production', status: 'healthy' });
  });

  test('rejects invalid input with field details', async () => {
    const res = await makeService({ name: '', cloudProvider: 'mars', monthlyCost: -5 });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details)).toEqual(expect.arrayContaining(['name', 'cloudProvider', 'monthlyCost']));
  });

  test('ignores client-supplied status (mass assignment)', async () => {
    const res = await makeService({ status: 'down' });
    expect(res.body.status).toBe('healthy');
  });

  test('duplicate name+environment returns 409', async () => {
    await makeService();
    await syncAllIndexes();
    const res = await makeService();
    expect(res.status).toBe(409);
  });

  test('bad id returns 400, unknown id returns 404', async () => {
    expect((await request(app).get('/api/services/not-an-id')).status).toBe(400);
    expect((await request(app).get(`/api/services/${new mongoose.Types.ObjectId()}`)).status).toBe(404);
  });

  test('deleting a service cascades to its deployments and incidents', async () => {
    const { body: svc } = await makeService();
    await request(app).post('/api/deployments').send({ service: svc._id, version: 'v1', status: 'success' });
    await request(app).post('/api/incidents').send({ service: svc._id, title: 'Slow responses' });
    await request(app).delete(`/api/services/${svc._id}`).expect(204);
    expect((await request(app).get('/api/deployments')).body).toHaveLength(0);
    expect((await request(app).get('/api/incidents')).body).toHaveLength(0);
  });
});

describe('derived service health', () => {
  test('failed deployment -> degraded, later success -> healthy', async () => {
    const { body: svc } = await makeService();
    await request(app).post('/api/deployments').send({ service: svc._id, version: 'v2', status: 'failed' }).expect(201);
    expect((await request(app).get(`/api/services/${svc._id}`)).body.status).toBe('degraded');
    await request(app).post('/api/deployments').send({ service: svc._id, version: 'v2.1', status: 'success' });
    expect((await request(app).get(`/api/services/${svc._id}`)).body.status).toBe('healthy');
  });

  test('critical incident -> down; resolving it -> healthy and sets resolvedAt', async () => {
    const { body: svc } = await makeService();
    const { body: inc } = await request(app)
      .post('/api/incidents').send({ service: svc._id, title: 'DB unreachable', severity: 'critical' }).expect(201);
    expect((await request(app).get(`/api/services/${svc._id}`)).body.status).toBe('down');

    const res = await request(app).put(`/api/incidents/${inc._id}`).send({ status: 'resolved' });
    expect(res.body.resolvedAt).toBeTruthy();
    expect((await request(app).get(`/api/services/${svc._id}`)).body.status).toBe('healthy');
  });

  test('deployment for unknown service returns 404', async () => {
    const res = await request(app)
      .post('/api/deployments').send({ service: new mongoose.Types.ObjectId(), version: 'v1', status: 'success' });
    expect(res.status).toBe(404);
  });
});

describe('stats', () => {
  test('aggregates cost, deployment success rate and open incidents', async () => {
    const { body: a } = await makeService({ name: 'svc-a', monthlyCost: 100 }).expect(201);
    await makeService({ name: 'svc-b', cloudProvider: 'gcp', monthlyCost: 50 }).expect(201);
    await request(app).post('/api/deployments').send({ service: a._id, version: '1', status: 'success' });
    await request(app).post('/api/deployments').send({ service: a._id, version: '2', status: 'failed' });
    await request(app).post('/api/incidents').send({ service: a._id, title: 'Latency spike', severity: 'high' });

    const { body } = await request(app).get('/api/stats').expect(200);
    expect(body.totalServices).toBe(2);
    expect(body.totalMonthlyCost).toBe(150);
    expect(body.deploymentSuccessRate).toBe(50);
    expect(body.openIncidentsBySeverity.high).toBe(1);
  });
});

function syncAllIndexes() {
  // make sure the unique index exists before testing duplicates
  return Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}
