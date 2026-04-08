import { Router } from 'express';
import { PromocodeController } from '../controllers/PromocodeController';
import activationRoutes from './ActivationRoutes';
import { authenticateApiKey, requireAdminRole } from '../middlewares/AuthenticationMiddleware';
import { validate } from '../middlewares/ValidationMiddleware';
import { CreatePromocodeSchema } from '../validators/CreatePromocodeSchema';
import { PaginationSchema } from '../validators/PaginationSchema';
import { UuidParamSchema } from '../validators/UuidParamSchema';

const router = Router();
const promocodeController = new PromocodeController();

router.use(authenticateApiKey);

router.post('/', requireAdminRole, validate(CreatePromocodeSchema), (req, res, next) =>
  promocodeController.create(req, res, next),
);
router.get('/', requireAdminRole, validate(PaginationSchema, 'query'), (req, res, next) =>
  promocodeController.getAll(req, res, next),
);
router.use('/:id/activations', activationRoutes);
router.get('/:id', requireAdminRole, validate(UuidParamSchema, 'params'), (req, res, next) =>
  promocodeController.getById(req, res, next),
);
router.delete('/:id', requireAdminRole, validate(UuidParamSchema, 'params'), (req, res, next) =>
  promocodeController.deactivate(req, res, next),
);

export default router;
