process.env.DB_USERNAME = process.env.DB_USERNAME || 'test-user';
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'test-password';

require('ts-node/register/transpile-only');

const assert = require('node:assert/strict');
const test = require('node:test');

const { PromocodeController } = require('../../src/controllers/PromocodeController');
const { ActivationController } = require('../../src/controllers/ActivationController');

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('PromocodeController.getAll returns totalPages = 0 for empty result sets', async () => {
  const controller = new PromocodeController({
    findAll: async () => ({ data: [], total: 0 }),
  });

  const req = {
    query: {
      page: 1,
      limit: 20,
    },
  };
  const res = createResponse();
  const next = (error) => {
    throw error;
  };

  await controller.getAll(req, res, next);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    data: [],
    meta: {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    },
  });
});

test('PromocodeController.create maps service result to API response', async () => {
  const now = new Date('2026-04-07T10:00:00.000Z');
  const expiresAt = new Date('2027-01-01T00:00:00.000Z');
  const controller = new PromocodeController({
    create: async () => ({
      id: '550e8400-e29b-41d4-a716-446655440000',
      code: 'SPRING2027',
      discount: 20,
      maxActivations: 50,
      expiresAt,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }),
  });

  const req = {
    body: {
      code: 'SPRING2027',
      discount: 20,
      maxActivations: 50,
      expiresAt: '2027-01-01T00:00:00.000Z',
    },
  };
  const res = createResponse();
  const next = (error) => {
    throw error;
  };

  await controller.create(req, res, next);

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body, {
    id: '550e8400-e29b-41d4-a716-446655440000',
    code: 'SPRING2027',
    discount: 20,
    maxActivations: 50,
    currentActivations: 0,
    expiresAt,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
});

test('PromocodeController.getById maps currentActivations from service result', async () => {
  const now = new Date('2026-04-07T10:00:00.000Z');
  const expiresAt = new Date('2027-01-01T00:00:00.000Z');
  const controller = new PromocodeController({
    findById: async () => ({
      id: '550e8400-e29b-41d4-a716-446655440000',
      code: 'SPRING2027',
      discount: 20,
      maxActivations: 50,
      currentActivations: 7,
      expiresAt,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }),
  });

  const req = {
    params: { id: '550e8400-e29b-41d4-a716-446655440000' },
  };
  const res = createResponse();
  const next = (error) => {
    throw error;
  };

  await controller.getById(req, res, next);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    id: '550e8400-e29b-41d4-a716-446655440000',
    code: 'SPRING2027',
    discount: 20,
    maxActivations: 50,
    currentActivations: 7,
    expiresAt,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
});

test('PromocodeController.deactivate returns 204 with empty body', async () => {
  let receivedId = null;
  const controller = new PromocodeController({
    deactivate: async (id) => {
      receivedId = id;
    },
  });

  const req = {
    params: { id: '550e8400-e29b-41d4-a716-446655440000' },
  };
  const res = createResponse();
  const next = (error) => {
    throw error;
  };

  await controller.deactivate(req, res, next);

  assert.equal(receivedId, '550e8400-e29b-41d4-a716-446655440000');
  assert.equal(res.statusCode, 204);
  assert.equal(res.body, undefined);
});

test('ActivationController.activate maps service result to API response', async () => {
  const activatedAt = new Date('2026-04-06T12:00:00.000Z');
  const controller = new ActivationController({
    activate: async () => ({
      id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      email: 'user@example.com',
      activatedAt,
      promocode: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        discount: 15,
      },
    }),
  });

  const req = {
    params: { id: '550e8400-e29b-41d4-a716-446655440000' },
    body: { email: 'user@example.com' },
  };
  const res = createResponse();
  const next = (error) => {
    throw error;
  };

  await controller.activate(req, res, next);

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body, {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    promocodeId: '550e8400-e29b-41d4-a716-446655440000',
    email: 'user@example.com',
    discount: 15,
    activatedAt,
  });
});

test('ActivationController.getByPromocodeId maps activation list response', async () => {
  const firstActivatedAt = new Date('2026-04-07T12:00:00.000Z');
  const secondActivatedAt = new Date('2026-04-07T11:00:00.000Z');
  const controller = new ActivationController({
    getByPromocodeId: async () => [
      {
        id: '11111111-1111-1111-1111-111111111111',
        email: 'one@example.com',
        activatedAt: firstActivatedAt,
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        email: 'two@example.com',
        activatedAt: secondActivatedAt,
      },
    ],
  });

  const req = {
    params: { id: '550e8400-e29b-41d4-a716-446655440000' },
  };
  const res = createResponse();
  const next = (error) => {
    throw error;
  };

  await controller.getByPromocodeId(req, res, next);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    data: [
      {
        id: '11111111-1111-1111-1111-111111111111',
        email: 'one@example.com',
        activatedAt: firstActivatedAt,
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        email: 'two@example.com',
        activatedAt: secondActivatedAt,
      },
    ],
  });
});
