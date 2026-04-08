import { Router } from 'express';
import { ActivationController } from '../controllers/ActivationController';
import { requireAdminRole } from '../middlewares/AuthenticationMiddleware';
import { activationRateLimit } from '../middlewares/RateLimitMiddleware';
import { validate } from '../middlewares/ValidationMiddleware';
import { ActivatePromocodeSchema } from '../validators/ActivatePromocodeSchema';
import { UuidParamSchema } from '../validators/UuidParamSchema';

const router = Router({ mergeParams: true });
const activationController = new ActivationController();

router.use(validate(UuidParamSchema, 'params'));
router.post('/', activationRateLimit, validate(ActivatePromocodeSchema), (req, res, next) =>
  activationController.activate(req, res, next),
);
router.get('/', requireAdminRole, (req, res, next) => activationController.getByPromocodeId(req, res, next));

export default router;
