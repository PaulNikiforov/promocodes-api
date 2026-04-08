import { AppDataSource } from '../data-source';
import { Promocode } from '../entities/Promocode';
import { ConflictError } from '../errors/ConflictError';
import { NotFoundError } from '../errors/NotFoundError';
import { ValidationError } from '../errors/ValidationError';
import { isCheckViolation, isUniqueViolation } from '../utils/DatabaseErrorUtils';
import { CreatePromocodeDto } from '../validators/CreatePromocodeSchema';

export type PromocodeWithCount = Promocode & { currentActivations: number };

export class PromocodeService {
  async create(dto: CreatePromocodeDto): Promise<Promocode> {
    const repo = AppDataSource.getRepository(Promocode);

    const existing = await repo.findOneBy({ code: dto.code });
    if (existing) {
      throw new ConflictError(`Promo code '${dto.code.toString()}' already exists`);
    }

    const promocode = repo.create({
      code: dto.code,
      discount: dto.discount,
      maxActivations: dto.maxActivations,
      expiresAt: new Date(dto.expiresAt),
    });

    try {
      return await repo.save(promocode);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError(`Promo code '${dto.code.toString()}' already exists`);
      }

      if (isCheckViolation(error)) {
        throw new ValidationError('Promo code values violate database constraints');
      }

      throw error;
    }
  }

  async findAll(page: number, limit: number): Promise<{ data: PromocodeWithCount[]; total: number }> {
    const repo = AppDataSource.getRepository(Promocode);

    const [data, total] = await repo
      .createQueryBuilder('promocode')
      .loadRelationCountAndMap('promocode.currentActivations', 'promocode.activations')
      .orderBy('promocode.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data: data as PromocodeWithCount[], total };
  }

  async findById(id: string): Promise<PromocodeWithCount> {
    const repo = AppDataSource.getRepository(Promocode);

    const promocode = await repo
      .createQueryBuilder('promocode')
      .loadRelationCountAndMap('promocode.currentActivations', 'promocode.activations')
      .where('promocode.id = :id', { id })
      .getOne();

    if (!promocode) {
      throw new NotFoundError(`Promo code with id '${id}' not found`);
    }

    return promocode as PromocodeWithCount;
  }

  async deactivate(id: string): Promise<void> {
    const repo = AppDataSource.getRepository(Promocode);

    const result = await repo.update(
      { id, isActive: true },
      {
        isActive: false,
        // @UpdateDateColumn does not trigger on repo.update() — must be set manually
        updatedAt: new Date(),
      },
    );

    if (!result.affected) {
      const exists = await repo.existsBy({ id });
      if (!exists) {
        throw new NotFoundError(`Promo code with id '${id}' not found`);
      }
      // Already inactive — idempotent no-op
    }
  }
}
