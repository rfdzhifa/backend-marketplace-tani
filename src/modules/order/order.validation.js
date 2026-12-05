import { z } from 'zod';

const phoneRegex = /^[0-9+\-\s()]+$/;
const integerString = (message) => z.string().regex(/^\d+$/, message).transform(Number);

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

const optionalPhoneSchema = z.preprocess(
  (val) => {
    if (val === undefined || val === null) {
      return null;
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }
    return val;
  },
  z
    .string({ invalid_type_error: 'Nomor telepon harus berupa string' })
    .min(8, 'Nomor telepon minimal 8 karakter')
    .max(20, 'Nomor telepon maksimal 20 karakter')
    .regex(phoneRegex, 'Format nomor telepon tidak valid')
    .nullable()
    .optional(),
);

const optionalCatatanSchema = z.preprocess(
  (val) => {
    if (val === undefined || val === null) {
      return null;
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }
    return val;
  },
  z
    .string({ invalid_type_error: 'Catatan harus berupa string' })
    .max(500, 'Catatan maksimal 500 karakter')
    .nullable()
    .optional(),
);

const optionalNamaPenerimaOverrideSchema = z.preprocess((val) => {
  if (val === undefined || val === null) {
    return undefined;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? undefined : trimmed;
  }
  return val;
}, z.string({ invalid_type_error: 'Nama penerima harus berupa string' }).min(2, 'Nama penerima minimal 2 karakter').max(100, 'Nama penerima maksimal 100 karakter').optional());

const addressIdCheckoutSchema = z.object({
  addressId: z.coerce
    .number({ invalid_type_error: 'ID alamat tidak valid' })
    .int('ID alamat tidak valid')
    .positive('ID alamat tidak valid'),
  namaPenerima: optionalNamaPenerimaOverrideSchema,
  noTelepon: optionalPhoneSchema,
  catatan: optionalCatatanSchema,
});

const directAddressCheckoutSchema = z.object({
  namaPenerima: z
    .string({ required_error: 'Nama penerima wajib diisi', invalid_type_error: 'Nama penerima harus berupa string' })
    .trim()
    .min(2, 'Nama penerima minimal 2 karakter')
    .max(100, 'Nama penerima maksimal 100 karakter'),
  noTelepon: optionalPhoneSchema,
  provinsi: z
    .string({ required_error: 'Provinsi wajib diisi', invalid_type_error: 'Provinsi harus berupa string' })
    .trim()
    .min(2, 'Provinsi wajib diisi')
    .max(100, 'Provinsi maksimal 100 karakter'),
  kabupatenKota: z
    .string({ required_error: 'Kabupaten/Kota wajib diisi', invalid_type_error: 'Kabupaten/Kota harus berupa string' })
    .trim()
    .min(2, 'Kabupaten/Kota wajib diisi')
    .max(100, 'Kabupaten/Kota maksimal 100 karakter'),
  kecamatan: z
    .string({ required_error: 'Kecamatan wajib diisi', invalid_type_error: 'Kecamatan harus berupa string' })
    .trim()
    .min(2, 'Kecamatan wajib diisi')
    .max(100, 'Kecamatan maksimal 100 karakter'),
  kelurahan: z
    .string({ required_error: 'Kelurahan/Desa wajib diisi', invalid_type_error: 'Kelurahan/Desa harus berupa string' })
    .trim()
    .min(2, 'Kelurahan/Desa wajib diisi')
    .max(100, 'Kelurahan/Desa maksimal 100 karakter'),
  rt: optionalRtRwSchema.optional().default(null),
  rw: optionalRtRwSchema.optional().default(null),
  kodePos: z
    .string({ required_error: 'Kode pos wajib diisi', invalid_type_error: 'Kode pos harus berupa string' })
    .trim()
    .regex(/^\d{5}$/, 'Kode pos harus berupa 5 digit angka'),
  alamatLengkap: z
    .string({ required_error: 'Alamat lengkap wajib diisi', invalid_type_error: 'Alamat lengkap harus berupa string' })
    .trim()
    .min(5, 'Alamat lengkap minimal 5 karakter')
    .max(500, 'Alamat lengkap maksimal 500 karakter'),
  catatan: optionalCatatanSchema,
  saveAddress: z.boolean({ invalid_type_error: 'saveAddress harus berupa boolean' }).optional().default(false),
  addressLabel: z.preprocess(
    (val) => {
      if (val === undefined || val === null) {
        return null;
      }
      if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed === '' ? null : trimmed;
      }
      return val;
    },
    z
      .string({ invalid_type_error: 'Label alamat harus berupa string' })
      .max(50, 'Label alamat maksimal 50 karakter')
      .nullable()
      .optional(),
  ),
});

export const ORDER_STATUS_VALUES = [
  'MENUNGGU_PEMBAYARAN',
  'DIBAYAR',
  'DIPROSES',
  'DIKIRIM',
  'SELESAI',
  'DIBATALKAN',
];

export const orderIdParamSchema = z.object({
  id: integerString('ID pesanan harus berupa bilangan bulat positif').pipe(
    z.number().int().min(1, 'ID pesanan harus berupa bilangan bulat positif'),
  ),
});

export const orderListQuerySchema = z.object({
  page: integerString('Page harus berupa bilangan bulat')
    .pipe(z.number().int().min(1, 'Page minimal 1'))
    .default(1),
  limit: integerString('Limit harus berupa bilangan bulat')
    .pipe(z.number().int().min(1, 'Limit minimal 1').max(50, 'Limit maksimal 50'))
    .default(10),
  status: z
    .enum(ORDER_STATUS_VALUES, {
      errorMap: () => ({ message: 'Status pesanan tidak valid' }),
    })
    .optional(),
});

export const checkoutSchema = z
  .object({})
  .passthrough()
  .superRefine((val, ctx) => {
    const hasAddressId = val.addressId !== undefined && val.addressId !== null && val.addressId !== '';
    const schema = hasAddressId ? addressIdCheckoutSchema : directAddressCheckoutSchema;
    const result = schema.safeParse(val);

    if (!result.success) {
      for (const issue of result.error.issues) {
        ctx.addIssue(issue);
      }
    }
  })
  .transform((val) => {
    const hasAddressId = val.addressId !== undefined && val.addressId !== null && val.addressId !== '';
    const schema = hasAddressId ? addressIdCheckoutSchema : directAddressCheckoutSchema;
    return schema.parse(val);
  });

