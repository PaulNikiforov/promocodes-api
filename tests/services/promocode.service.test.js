process.env.DB_USERNAME = process.env.DB_USERNAME || 'test-user';
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'test-password';

require('ts-node/register/transpile-only');

const assert = require('node:assert/strict');
const test = require('node:test');
const { QueryFailedError } = require('typeorm');

const { AppDataSource } = require('../../src/data-source');
const { PromocodeService } = require('../../src/services/PromocodeService');
const { ConflictError } = require('../../src/errors/ConflictError');
const { NotFoundError } = require('../../src/errors/NotFoundError');

test('PromocodeService.create maps unique violations to ConflictError', async () => {
  const service = new PromocodeService();
  const originalGetRepository = AppDataSource.getRepository;

  const repository = {
    findOneBy: async () => null,
    create: (entity) => entity,
    save: async () => {
      throw new QueryFailedError('INSERT INTO promocodes', [], { code: '23505' });
    },
  };

  AppDataSource.getRepository = () => repository;

  try {
    await assert.rejects(
      service.create({
        code: 'SUMMER2026',
        discount: 15,
        maxActivations: 10,
        expiresAt: '2026-12-31T23:59:59.000Z',
      }),
      (error) => {
        assert.ok(error instanceof ConflictError);
        assert.equal(error.message, "Promo code 'SUMMER2026' already exists");
        return true;
      },
    );
  } finally {
    AppDataSource.getRepository = originalGetRepository;
  }
});

test('PromocodeService.create throws ConflictError when promo code already exists before save', async () => {
  const service = new PromocodeService();
  const originalGetRepository = AppDataSource.getRepository;
  let saveCalled = false;

  const repository = {
    findOneBy: async () => ({ id: 'existing-id' }),
    create: (entity) => entity,
    save: async () => {
      saveCalled = true;
      return null;
    },
  };

  AppDataSource.getRepository = () => repository;

  try {
    await assert.rejects(
      service.create({
        code: 'SUMMER2026',
        discount: 15,
        maxActivations: 10,
        expiresAt: '2026-12-31T23:59:59.000Z',
      }),
      (error) => {
        assert.ok(error instanceof ConflictError);
        assert.equal(error.message, "Promo code 'SUMMER2026' already exists");
        assert.equal(saveCalled, false);
        return true;
      },
    );
  } finally {
    AppDataSource.getRepository = originalGetRepository;
  }
});

test('PromocodeService.deactivate throws NotFoundError when no active row is updated', async () => {
  const service = new PromocodeService();
  const originalGetRepository = AppDataSource.getRepository;

  const repository = {
    update: async () => ({ affected: 0 }),
    existsBy: async () => false,
  };

  AppDataSource.getRepository = () => repository;

  try {
    await assert.rejects(service.deactivate('550e8400-e29b-41d4-a716-446655440000'), (error) => {
      assert.ok(error instanceof NotFoundError);
      assert.equal(error.message, "Promo code with id '550e8400-e29b-41d4-a716-446655440000' not found");
      return true;
    });
  } finally {
    AppDataSource.getRepository = originalGetRepository;
  }
});

test('PromocodeService.deactivate is a no-op when promo code is already inactive', async () => {
  const service = new PromocodeService();
  const originalGetRepository = AppDataSource.getRepository;
  let existsByCalls = 0;

  const repository = {
    update: async () => ({ affected: 0 }),
    existsBy: async () => {
      existsByCalls += 1;
      return true;
    },
  };

  AppDataSource.getRepository = () => repository;

  try {
    await service.deactivate('550e8400-e29b-41d4-a716-446655440000');
    assert.equal(existsByCalls, 1);
  } finally {
    AppDataSource.getRepository = originalGetRepository;
  }
});
