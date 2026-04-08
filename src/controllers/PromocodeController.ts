import { NextFunction, Request, Response } from 'express';
import { PromocodeService, PromocodeWithCount } from '../services/PromocodeService';
import { CreatePromocodeDto } from '../validators/CreatePromocodeSchema';
import { PaginationDto } from '../validators/PaginationSchema';

interface PromocodeResponse {
  id: string;
  code: string;
  discount: number;
  maxActivations: number;
  currentActivations: number;
  expiresAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface PromocodeListResponse {
  data: PromocodeResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class PromocodeController {
  constructor(private readonly promocodeService: PromocodeService = new PromocodeService()) {}

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = req.body as CreatePromocodeDto;
      const promocode = await this.promocodeService.create(dto);

      const response: PromocodeResponse = {
        id: promocode.id,
        code: promocode.code,
        discount: promocode.discount,
        maxActivations: promocode.maxActivations,
        currentActivations: 0,
        expiresAt: promocode.expiresAt,
        isActive: promocode.isActive,
        createdAt: promocode.createdAt,
        updatedAt: promocode.updatedAt,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // req.query is replaced with the parsed PaginationDto by ValidationMiddleware
      const { page, limit } = req.query as unknown as PaginationDto;
      const { data, total } = await this.promocodeService.findAll(page, limit);

      const response: PromocodeListResponse = {
        data: data.map((p: PromocodeWithCount) => ({
          id: p.id,
          code: p.code,
          discount: p.discount,
          maxActivations: p.maxActivations,
          currentActivations: (p.currentActivations as number | undefined) ?? 0,
          expiresAt: p.expiresAt,
          isActive: p.isActive,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        })),
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const promocode = await this.promocodeService.findById(id);

      const response: PromocodeResponse = {
        id: promocode.id,
        code: promocode.code,
        discount: promocode.discount,
        maxActivations: promocode.maxActivations,
        currentActivations: (promocode.currentActivations as number | undefined) ?? 0,
        expiresAt: promocode.expiresAt,
        isActive: promocode.isActive,
        createdAt: promocode.createdAt,
        updatedAt: promocode.updatedAt,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async deactivate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await this.promocodeService.deactivate(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}
