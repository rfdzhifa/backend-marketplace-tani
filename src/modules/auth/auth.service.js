import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../../shared/errors/AppError.js';
import { comparePassword, hashPassword } from '../../shared/utils/hash.js';
import { sendOtpEmail } from '../../shared/utils/mailer.js';
import { authRepository } from './auth.repository.js';

const INVALID_CREDENTIALS_MESSAGE = 'Email atau password salah';

const OTP_PURPOSE = Object.freeze({
  EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
});

function generateOtpCode() {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

function hashOtpCode(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

function isOtpMatch(otp, expectedHash) {
  const actualBuf = Buffer.from(hashOtpCode(otp), 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

async function issueOtp({ user, purpose, enforceCooldown = false }) {
  if (enforceCooldown) {
    const latestOtp = await authRepository.findLatestActiveOtp({ userId: user.id, purpose });
    if (latestOtp) {
      const elapsedSeconds = Math.floor((Date.now() - latestOtp.createdAt.getTime()) / 1000);
      if (elapsedSeconds < env.OTP_RESEND_COOLDOWN_SECONDS) {
        const remaining = env.OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
        throw new TooManyRequestsError(
          `Tunggu ${remaining} detik sebelum meminta kode OTP baru`,
          [],
          'OTP_RESEND_COOLDOWN',
        );
      }
    }
  }

  const otp = generateOtpCode();
  const codeHash = hashOtpCode(otp);
  const expiresAt = new Date(Date.now() + env.OTP_EXPIRES_MINUTES * 60 * 1000);

  await authRepository.runInTransaction(async (tx) => {
    await authRepository.invalidateActiveOtps({ userId: user.id, purpose }, tx);
    await authRepository.createOtp(
      {
        userId: user.id,
        email: user.email,
        purpose,
        codeHash,
        expiresAt,
      },
      tx,
    );
  });

  await sendOtpEmail({
    to: user.email,
    otp,
    purpose,
    expiresMinutes: env.OTP_EXPIRES_MINUTES,
  });
}

async function verifyActiveOtp({ userId, purpose, otp }) {
  const activeOtp = await authRepository.findLatestActiveOtp({ userId, purpose });
  if (!activeOtp) {
    throw new BadRequestError('Kode OTP tidak ditemukan atau sudah tidak berlaku');
  }

  if (activeOtp.expiresAt.getTime() < Date.now()) {
    await authRepository.markOtpConsumed(activeOtp.id);
    throw new BadRequestError('Kode OTP telah kedaluwarsa');
  }

  if (activeOtp.attempts >= env.OTP_MAX_ATTEMPTS) {
    await authRepository.markOtpConsumed(activeOtp.id);
    throw new BadRequestError('Batas percobaan OTP telah terlampaui. Silakan minta kode baru.');
  }

  if (!isOtpMatch(otp, activeOtp.codeHash)) {
    const updated = await authRepository.incrementOtpAttempts(activeOtp.id);
    if (updated.attempts >= env.OTP_MAX_ATTEMPTS) {
      await authRepository.markOtpConsumed(activeOtp.id);
      throw new BadRequestError('Kode OTP salah dan batas percobaan telah terlampaui. Silakan minta kode baru.');
    }
    throw new BadRequestError('Kode OTP tidak valid');
  }

  return activeOtp;
}

export const authService = {
  async register({ name, email, phone, password, role }) {
    const normalizedEmail = email.toLowerCase();
    const existingUser = await authRepository.findByEmail(normalizedEmail);

    if (existingUser) {
      throw new ConflictError('Email sudah terdaftar', [
        { field: 'email', message: 'Email sudah terdaftar' },
      ]);
    }

    const passwordHash = await hashPassword(password);

    const user = await authRepository.create({
      name,
      email: normalizedEmail,
      phone,
      passwordHash,
      role,
    });

    await issueOtp({
      user,
      purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    });

    return user;
  },

  async login({ email, password }) {
    const normalizedEmail = email.toLowerCase();
    const userWithHash = await authRepository.findByEmail(normalizedEmail);

    if (!userWithHash) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    const isPasswordValid = await comparePassword(password, userWithHash.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    if (!userWithHash.isVerified) {
      throw new ForbiddenError(
        'Email belum diverifikasi. Silakan verifikasi email Anda terlebih dahulu.',
        [],
        'EMAIL_NOT_VERIFIED',
      );
    }

    const { password_hash: _removed, ...user } = userWithHash;

    const token = jwt.sign(
      { sub: user.id, role: user.role },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN },
    );

    return { token, user };
  },

  async verifyOtp({ email, otp }) {
    const normalizedEmail = email.toLowerCase();
    const user = await authRepository.findByEmail(normalizedEmail);

    if (!user) {
      throw new BadRequestError('Kode OTP tidak valid');
    }

    if (user.isVerified) {
      throw new BadRequestError('Email sudah terverifikasi');
    }

    const activeOtp = await verifyActiveOtp({
      userId: user.id,
      purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
      otp,
    });

    const verifiedUser = await authRepository.runInTransaction(async (tx) => {
      await authRepository.markOtpConsumed(activeOtp.id, tx);
      return authRepository.verifyUserEmail(user.id, tx);
    });

    return { user: verifiedUser };
  },

  async resendOtp({ email, purpose = OTP_PURPOSE.EMAIL_VERIFICATION }) {
    const normalizedEmail = email.toLowerCase();
    const user = await authRepository.findByEmail(normalizedEmail);

    if (!user) {
      return { sent: true };
    }

    if (purpose === OTP_PURPOSE.EMAIL_VERIFICATION && user.isVerified) {
      throw new BadRequestError('Email sudah terverifikasi');
    }

    await issueOtp({
      user,
      purpose,
      enforceCooldown: true,
    });

    return { sent: true };
  },

  async forgotPassword({ email }) {
    const normalizedEmail = email.toLowerCase();
    const user = await authRepository.findByEmail(normalizedEmail);

    if (!user) {
      return { sent: true };
    }

    await issueOtp({
      user,
      purpose: OTP_PURPOSE.PASSWORD_RESET,
      enforceCooldown: true,
    });

    return { sent: true };
  },

  async resetPassword({ email, otp, newPassword }) {
    const normalizedEmail = email.toLowerCase();
    const user = await authRepository.findByEmail(normalizedEmail);

    if (!user) {
      throw new BadRequestError('Kode OTP tidak valid');
    }

    const activeOtp = await verifyActiveOtp({
      userId: user.id,
      purpose: OTP_PURPOSE.PASSWORD_RESET,
      otp,
    });

    const passwordHash = await hashPassword(newPassword);

    await authRepository.runInTransaction(async (tx) => {
      await authRepository.markOtpConsumed(activeOtp.id, tx);
      await authRepository.updatePassword(user.id, passwordHash, tx);
    });

    return { reset: true };
  },

  async getProfile(userId) {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('Pengguna tidak ditemukan');
    }
    return user;
  },

  async updateProfile(userId, { name, phone }) {
    const existing = await authRepository.findById(userId);
    if (!existing) {
      throw new UnauthorizedError('Pengguna tidak ditemukan');
    }

    return authRepository.updateProfile(userId, { name, phone });
  },
};
