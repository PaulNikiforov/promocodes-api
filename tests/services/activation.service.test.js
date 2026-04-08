process.env.DB_USERNAME = process.env.DB_USERNAME || 'test-user';
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'test-password';

require('ts-node/register/transpile-only');

const assert = require('node:assert/strict');
const test = require('node:test');
const { QueryFailedError } = require('typeorm');

const { AppDataSource } = require('../../src/data-source');
const { ActivationService } = require('../../src/services/ActivationService');
const { ConflictError } = require('../../src/errors/ConflictError');
const { GoneError } = require('../../src/errors/GoneError');
const { NotFoundError } = require('../../src/errors/NotFoundError');

function createPromocode(overrides = {}) {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    discount: 15,
    isActive: true,
    maxActivations: 3,
    expiresAt: new Date('2027-12-31T23:59:59.000Z'),
    ...overrides,
  };
}

function createLockedQueryBuilder(promocode) {
  return {
    setLock() {
      return this;
    },
    where() {
      return this;
    },
    async getOne() {
      return promocode;
    },
  };
}

test('ActivationService.activate throws NotFoundError when promo code is missing or inactive', async () => {
  const service = new ActivationService();
  const originalTransaction = AppDataSource.transaction;

  AppDataSource.transaction = async (handler) =>
    handler({
      createQueryBuilder: () => createLockedQueryBuilder(createPromocode({ isActive: false })),
    });

  try {
    await assert.rejects(service.activate('promo-id', 'user@example.com'), (error) => {
      assert.ok(error instanceof NotFoundError);
      assert.equal(error.message, 'Promo code not found or deactivated');
      return true;
    });
  } finally {
    AppDataSource.transaction = originalTransaction;
  }
});

test('ActivationService.activate throws GoneError when promo code is expired', async () => {
  const service = new ActivationService();
  const originalTransaction = AppDataSource.transaction;

  AppDataSource.transaction = async (handler) =>
    handler({
      createQueryBuilder: () =>
        createLockedQueryBuilder(createPromocode({ expiresAt: new Date('2020-01-01T00:00:00.000Z') })),
      count: async () => 0,
      findOne: async () => null,
    });

  try {
    await assert.rejects(service.activate('promo-id', 'user@example.com'), (error) => {
      assert.ok(error instanceof GoneError);
      assert.equal(error.message, 'Promo code has expired');
      return true;
    });
  } finally {
    AppDataSource.transaction = originalTransaction;
  }
});

test('ActivationService.activate throws GoneError when activation limit is reached', async () => {
  const service = new ActivationService();
  const originalTransaction = AppDataSource.transaction;

  AppDataSource.transaction = async (handler) =>
    handler({
      createQueryBuilder: () => createLockedQueryBuilder(createPromocode({ maxActivations: 2 })),
      count: async () => 2,
      findOne: async () => null,
    });

  try {
    await assert.rejects(service.activate('promo-id', 'user@example.com'), (error) => {
      assert.ok(error instanceof GoneError);
      assert.equal(error.message, 'Activation limit reached');
      return true;
    });
  } finally {
    AppDataSource.transaction = originalTransaction;
  }
});

test('ActivationService.activate throws ConflictError when email already activated promo code', async () => {
  const service = new ActivationService();
  const originalTransaction = AppDataSource.transaction;

  AppDataSource.transaction = async (handler) =>
    handler({
      createQueryBuilder: () => createLockedQueryBuilder(createPromocode()),
      count: async () => 1,
      findOne: async () => ({ id: 'existing-activation' }),
    });

  try {
    await assert.rejects(service.activate('promo-id', 'user@example.com'), (error) => {
      assert.ok(error instanceof ConflictError);
      assert.equal(error.message, 'This email has already activated this promo code');
      return true;
    });
  } finally {
    AppDataSource.transaction = originalTransaction;
  }
});

test('ActivationService.activate maps unique violations on save to ConflictError', async () => {
  const service = new ActivationService();
  const originalTransaction = AppDataSource.transaction;

  AppDataSource.transaction = async (handler) =>
    handler({
      createQueryBuilder: () => createLockedQueryBuilder(createPromocode()),
      count: async () => 0,
      findOne: async () => null,
      create: (_entity, payload) => payload,
      save: async () => {
        throw new QueryFailedError('INSERT INTO activations', [], { code: '23505' });
      },
    });

  try {
    await assert.rejects(service.activate('promo-id', 'user@example.com'), (error) => {
      assert.ok(error instanceof ConflictError);
      assert.equal(error.message, 'This email has already activated this promo code');
      return true;
    });
  } finally {
    AppDataSource.transaction = originalTransaction;
  }
});

test('ActivationService.activate saves and returns activation on happy path', async () => {
  const service = new ActivationService();
  const originalTransaction = AppDataSource.transaction;
  const promocode = createPromocode({ id: 'promo-id', discount: 35 });
  let savedPayload = null;

  AppDataSource.transaction = async (handler) =>
    handler({
      createQueryBuilder: () => createLockedQueryBuilder(promocode),
      count: async () => 1,
      findOne: async () => null,
      create: (_entity, payload) => ({
        id: 'activation-id',
        activatedAt: new Date('2026-04-07T13:00:00.000Z'),
        ...payload,
      }),
      save: async (activation) => {
        savedPayload = activation;
        return activation;
      },
    });

  try {
    const activation = await service.activate('promo-id', 'user@example.com');

    assert.equal(savedPayload.promocodeId, 'promo-id');
    assert.equal(savedPayload.email, 'user@example.com');
    assert.equal(activation.id, 'activation-id');
    assert.equal(activation.promocode.discount, 35);
  } finally {
    AppDataSource.transaction = originalTransaction;
  }
});

test('ActivationService.getByPromocodeId throws NotFoundError when promo code does not exist', async () => {
  const service = new ActivationService();
  const originalGetRepository = AppDataSource.getRepository;

  AppDataSource.getRepository = (entity) => {
    if (entity && entity.name === 'Promocode') {
      return {
        existsBy: async () => false,
      };
    }

    return {
      find: async () => [],
    };
  };

  try {
    await assert.rejects(service.getByPromocodeId('promo-id'), (error) => {
      assert.ok(error instanceof NotFoundError);
      assert.equal(error.message, "Promo code with id 'promo-id' not found");
      return true;
    });
  } finally {
    AppDataSource.getRepository = originalGetRepository;
  }
});

test('ActivationService.getByPromocodeId returns activation list when promo code exists', async () => {
  const service = new ActivationService();
  const originalGetRepository = AppDataSource.getRepository;
  const activations = [{ id: 'activation-id', email: 'user@example.com' }];

  AppDataSource.getRepository = (entity) => {
    if (entity && entity.name === 'Promocode') {
      return {
        existsBy: async () => true,
      };
    }

    return {
      find: async () => activations,
    };
  };

  try {
    const result = await service.getByPromocodeId('promo-id');
    assert.deepEqual(result, activations);
  } finally {
    AppDataSource.getRepository = originalGetRepository;
  }
});
