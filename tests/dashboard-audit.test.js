const { execSync } = require('child_process');
const request = require('supertest');
const app = require('../src/app');

jest.setTimeout(120000);

let adminToken;
let viewerToken;
let categoryId;

const login = async (email, password) => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password });

  return res.body?.data?.token;
};

describe('Dashboard and Audit Integration Tests', () => {
  beforeAll(async () => {
    execSync('npm run migrate && npm run seed', { stdio: 'inherit' });

    adminToken = await login('admin@finance.com', 'Admin@123');
    viewerToken = await login('viewer@finance.com', 'Viewer@123');

    const listRes = await request(app)
      .get('/api/records?page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`);

    categoryId = listRes.body?.data?.[0]?.categoryId;
  });

  test('dashboard summary returns aggregate fields', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(typeof res.body?.data?.totalIncome).toBe('number');
    expect(typeof res.body?.data?.totalExpenses).toBe('number');
    expect(typeof res.body?.data?.netBalance).toBe('number');
    expect(typeof res.body?.data?.recordCount).toBe('number');
  });

  test('dashboard trends endpoint supports yearly monthly query', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends?period=monthly&year=2026')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body?.data?.period).toBe('monthly');
    expect(res.body?.data?.year).toBe(2026);
    expect(Array.isArray(res.body?.data?.data)).toBe(true);
  });

  test('dashboard recent endpoint enforces limit', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent?limit=5')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body?.data)).toBe(true);
    expect(res.body?.data.length).toBeLessThanOrEqual(5);
  });

  test('admin can list audit logs', async () => {
    // Create one auditable event to ensure there is recent data.
    const createRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        amount: 321.45,
        type: 'expense',
        category_id: categoryId,
        date: '2026-01-02',
        notes: 'audit-check-create'
      });

    expect(createRes.status).toBe(201);

    const logsRes = await request(app)
      .get('/api/audit-logs?entity=financial_record&from=2026-01-01&page=1&limit=20')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(logsRes.status).toBe(200);
    expect(Array.isArray(logsRes.body?.data)).toBe(true);
    expect(logsRes.body?.metadata).toBeTruthy();
  });

  test('viewer cannot list audit logs -> 403', async () => {
    const res = await request(app)
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(403);
  });
});
