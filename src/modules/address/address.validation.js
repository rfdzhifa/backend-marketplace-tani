import { z } from 'zod';

const optionalRtRwSchema = z.preprocess((val) => {
  if (val === undefined || val === null) {
    return null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z.string().regex(/^\d{1,3}$/, 'RT/RW harus berupa 1-3 digit angka').nullable());

const addressBaseSchema = z.object({
  label: z
    .string({ required_error: 'Label alamat wajib diisi' })
    .trim()
    .min(1, 'Label alamat wajib diisi')
    .max(50, 'Label alamat maksimal 50 karakter'),
  namaPenerima: z
    .string({ required_error: 'Nama penerima wajib diisi' })
    .trim()
    .min(2, 'Nama penerima minimal 2 karakter')
    .max(100, 'Nama penerima maksimal 100 karakter'),
  noTelepon: z
    .string({ required_error: 'Nomor telepon wajib diisi' })
    .trim()
    .min(8, 'Nomor telepon minimal 8 karakter')
    .max(20, 'Nomor telepon maksimal 20 karakter')
    .regex(/^[0-9+\-\s()]+$/, 'Format nomor telepon tidak valid'),
  provinsi: z
    .string({ required_error: 'Provinsi wajib diisi' })
    .trim()
    .min(2, 'Provinsi wajib diisi')
    .max(100, 'Provinsi maksimal 100 karakter'),
  kabupatenKota: z
    .string({ required_error: 'Kabupaten/Kota wajib diisi' })
    .trim()
    .min(2, 'Kabupaten/Kota wajib diisi')
    .max(100, 'Kabupaten/Kota maksimal 100 karakter'),
  kecamatan: z
    .string({ required_error: 'Kecamatan wajib diisi' })
    .trim()
    .min(2, 'Kecamatan wajib diisi')
    .max(100, 'Kecamatan maksimal 100 karakter'),
  kelurahan: z
    .string({ required_error: 'Kelurahan/Desa wajib diisi' })
    .trim()
    .min(2, 'Kelurahan/Desa wajib diisi')
    .max(100, 'Kelurahan/Desa maksimal 100 karakter'),
  rt: optionalRtRwSchema.optional().default(null),
  rw: optionalRtRwSchema.optional().default(null),
  kodePos: z
    .string({ required_error: 'Kode pos wajib diisi' })
    .trim()
    .regex(/^\d{5}$/, 'Kode pos harus berupa 5 digit angka'),
  alamatLengkap: z
    .string({ required_error: 'Alamat lengkap wajib diisi' })
    .trim()
    .min(5, 'Alamat lengkap minimal 5 karakter')
    .max(500, 'Alamat lengkap maksimal 500 karakter'),
  isDefault: z.boolean().optional(),
});

export const createAddressSchema = addressBaseSchema;
export const updateAddressSchema = addressBaseSchema;

export const addressIdParamSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: 'ID alamat tidak valid' })
    .int('ID alamat tidak valid')
    .positive('ID alamat tidak valid'),
});
