import 'dotenv/config';

export const env = Object.freeze({
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET || 'dev-marketplace-tani-jwt-secret-key',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  BCRYPT_COST: Number(process.env.BCRYPT_COST) || 10,
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  FRONTEND_URL: process.env.FRONTEND_URL || process.env.CORS_ORIGIN || 'http://localhost:5173',
  MIDTRANS_SERVER_KEY: (process.env.MIDTRANS_SERVER_KEY || '').trim(),
  MIDTRANS_CLIENT_KEY: (process.env.MIDTRANS_CLIENT_KEY || '').trim(),
  MIDTRANS_SIGNATURE_SECRET_KEY: (process.env.MIDTRANS_SIGNATURE_SECRET_KEY || '').trim(),
  MIDTRANS_IS_PRODUCTION: process.env.MIDTRANS_IS_PRODUCTION === 'true',
});

