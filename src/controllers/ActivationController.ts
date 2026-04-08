import { NextFunction, Request, Response } from 'express';
import { ActivationService } from '../services/ActivationService';
import { ActivatePromocodeDto } from '../validators/ActivatePromocodeSchema';

interface ActivationResponse {
  id: string;
  promocodeId: string;
  email: string;
  discount: number;
  activatedAt: Date;
}

interface ActivationListResponse {
  data: {
    id: string;
    email: string;
    activatedAt: Date;
  }[];
}

export class ActivationController {
  constructor(private readonly activationService: ActivationService = new ActivationService()) {}

  async activate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id: promocodeId } = req.params;
      const { email } = req.body as ActivatePromocodeDto;

      const activation = await this.activationService.activate(promocodeId, email);

      const response: ActivationResponse = {
        id: activation.id,
        promocodeId: activation.promocode.id,
        email: activation.email,
        discount: activation.promocode.discount,
        activatedAt: activation.activatedAt,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getByPromocodeId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id: promocodeId } = req.params;
      const activations = await this.activationService.getByPromocodeId(promocodeId);

      const response: ActivationListResponse = {
        data: activations.map((a) => ({
          id: a.id,
          email: a.email,
          activatedAt: a.activatedAt,
        })),
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }
}
