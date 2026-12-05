import { z } from 'zod';

const numericRegionIdSchema = (label) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `ID ${label} harus berupa angka`);

export const provinceIdParamSchema = z.object({
  provinceId: numericRegionIdSchema('provinsi'),
});

export const regencyIdParamSchema = z.object({
  regencyId: numericRegionIdSchema('kabupaten/kota'),
});

export const districtIdParamSchema = z.object({
  districtId: numericRegionIdSchema('kecamatan'),
});
