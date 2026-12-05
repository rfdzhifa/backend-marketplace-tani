import { sendSuccess } from '../../shared/utils/response.js';
import { regionService } from './region.service.js';

export const regionController = {
  async getProvinces(_req, res, next) {
    try {
      const data = await regionService.getProvinces();
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Daftar provinsi berhasil diambil',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getRegencies(req, res, next) {
    try {
      const data = await regionService.getRegencies(req.validated.params.provinceId);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Daftar kabupaten/kota berhasil diambil',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getDistricts(req, res, next) {
    try {
      const data = await regionService.getDistricts(req.validated.params.regencyId);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Daftar kecamatan berhasil diambil',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getVillages(req, res, next) {
    try {
      const data = await regionService.getVillages(req.validated.params.districtId);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Daftar kelurahan/desa berhasil diambil',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },
};
