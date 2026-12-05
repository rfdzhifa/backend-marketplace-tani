import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { regionController } from './region.controller.js';
import {
  districtIdParamSchema,
  provinceIdParamSchema,
  regencyIdParamSchema,
} from './region.validation.js';

const router = Router();

router.get('/provinces', regionController.getProvinces);
router.get('/regencies/:provinceId', validate(provinceIdParamSchema, 'params'), regionController.getRegencies);
router.get('/districts/:regencyId', validate(regencyIdParamSchema, 'params'), regionController.getDistricts);
router.get('/villages/:districtId', validate(districtIdParamSchema, 'params'), regionController.getVillages);

export default router;
