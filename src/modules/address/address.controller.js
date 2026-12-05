import { sendSuccess } from '../../shared/utils/response.js';
import { addressService } from './address.service.js';

export const addressController = {
  async listAddresses(req, res, next) {
    try {
      const data = await addressService.listAddresses(req.user.id);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Daftar alamat berhasil diambil',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async createAddress(req, res, next) {
    try {
      const data = await addressService.createAddress(req.user.id, req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Alamat berhasil ditambahkan',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateAddress(req, res, next) {
    try {
      const data = await addressService.updateAddress(
        req.user.id,
        req.validated.params.id,
        req.body,
      );
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Alamat berhasil diperbarui',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async setDefaultAddress(req, res, next) {
    try {
      const data = await addressService.setDefaultAddress(req.user.id, req.validated.params.id);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Alamat utama berhasil diperbarui',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async deleteAddress(req, res, next) {
    try {
      const data = await addressService.deleteAddress(req.user.id, req.validated.params.id);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Alamat berhasil dihapus',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },
};
