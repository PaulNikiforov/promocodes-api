import { AppDataSource } from '../data-source';
import { Activation } from '../entities/Activation';
import { Promocode } from '../entities/Promocode';
import { ConflictError } from '../errors/ConflictError';
import { GoneError } from '../errors/GoneError';
import { NotFoundError } from '../errors/NotFoundError';
import { isUniqueViolation } from '../utils/DatabaseErrorUtils';

export class ActivationService {
  async activate(promocodeId: string, email: string): Promise<Activation> {
    return AppDataSource.transaction(async (manager) => {
      const promocode = await manager
        .createQueryBuilder(Promocode, 'promocode')
        .setLock('pessimistic_write')
        .where('promocode.id = :id', { id: promocodeId })
        .getOne();

      if (!promocode || !promocode.isActive) {
        throw new NotFoundError('Promo code not found or deactivated');
      }

      if (new Date() > promocode.expiresAt) {
        throw new GoneError('Promo code has expired');
      }

      const activationCount: number = await manager.count(Activation, {
        where: { promocodeId },
      });

      if (activationCount >= promocode.maxActivations) {
        throw new GoneError('Activation limit reached');
      }

      const existingActivation = await manager.findOne(Activation, {
        where: { promocodeId, email },
      });

      if (existingActivation) {
        throw new ConflictError('This email has already activated this promo code');
      }

      const activation = manager.create(Activation, { promocode, promocodeId, email });

      try {
        return await manager.save(activation);
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ConflictError('This email has already activated this promo code');
        }

        throw error;
      }
    });
  }

  async getByPromocodeId(promocodeId: string): Promise<Activation[]> {
    const promocodeRepo = AppDataSource.getRepository(Promocode);
    const activationRepo = AppDataSource.getRepository(Activation);

    const exists = await promocodeRepo.existsBy({ id: promocodeId });
    if (!exists) {
      throw new NotFoundError(`Promo code with id '${promocodeId}' not found`);
    }

    return activationRepo.find({
      where: { promocodeId },
      order: { activatedAt: 'DESC' },
    });
  }
}
