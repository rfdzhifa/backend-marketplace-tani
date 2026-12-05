import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { validate } from '../../middlewares/validate.js';
import { addressController } from './address.controller.js';
import {
  addressIdParamSchema,
  createAddressSchema,
  updateAddressSchema,
} from './address.validation.js';

const router = Router();

router.use(authenticate);

router.get('/', addressController.listAddresses);
router.post('/', validate(createAddressSchema), addressController.createAddress);
router.put(
  '/:id',
  validate(addressIdParamSchema, 'params'),
  validate(updateAddressSchema),
  addressController.updateAddress,
);
router.patch('/:id/default', validate(addressIdParamSchema, 'params'), addressController.setDefaultAddress);
router.delete('/:id', validate(addressIdParamSchema, 'params'), addressController.deleteAddress);

export default router;
