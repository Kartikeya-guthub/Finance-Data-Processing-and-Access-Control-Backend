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

describe('Focused Assignment Integration Tests', () => {
  beforeAll(async () => {
    execSync('npm run migrate && npm run seed', { stdio: 'inherit' });

    adminToken = await login('admin@finance.com', 'Admin@123');
    viewerToken = await login('viewer@finance.com', 'Viewer@123');

    const listRes = await request(app)
      .get('/api/records?page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`);

    categoryId = listRes.body?.data?.[0]?.categoryId;
  });

  test('viewer cannot create record -> 403', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        amount: 1000,
        type: 'income',
        category_id: categoryId,
        date: '2026-01-01'
      });

    expect(res.status).toBe(403);
  });

  test('invalid token returns 401', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', 'Bearer invalid-token');

    expect(res.status).toBe(401);
  });

  test('negative amount rejected -> 400', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        amount: -500,
        type: 'income',
        category_id: categoryId,
        date: '2026-01-01'
      });

    expect(res.status).toBe(400);
  });

  test('soft deleted record not in listing', async () => {
    const createRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        amount: 777,
        type: 'expense',
        category_id: categoryId,
        date: '2026-01-01',
        notes: 'jest-soft-delete-check'
      });

    expect(createRes.status).toBe(201);
    const createdId = createRes.body?.data?.id;

    const deleteRes = await request(app)
      .delete(`/api/records/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(200);

    const listRes = await request(app)
      .get('/api/records?page=1&limit=100')
      .set('Authorization', `Bearer ${adminToken}`);

    const exists = (listRes.body?.data || []).some((row) => row.id === createdId);
    expect(exists).toBe(false);
  });

  test('dashboard totals match records', async () => {
    const summaryRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    const listRes = await request(app)
      .get('/api/records?page=1&limit=100')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(summaryRes.status).toBe(200);
    expect(listRes.status).toBe(200);

    const records = listRes.body?.data || [];

    const expectedIncome = records
      .filter((row) => row.type === 'income')
      .reduce((sum, row) => sum + Number(row.amount), 0);

    const expectedExpenses = records
      .filter((row) => row.type === 'expense')
      .reduce((sum, row) => sum + Number(row.amount), 0);

    const expectedNet = expectedIncome - expectedExpenses;

    const actual = summaryRes.body?.data || {};

    expect(Number(actual.totalIncome)).toBeCloseTo(expectedIncome, 2);
    expect(Number(actual.totalExpenses)).toBeCloseTo(expectedExpenses, 2);
    expect(Number(actual.netBalance)).toBeCloseTo(expectedNet, 2);
  });
});
