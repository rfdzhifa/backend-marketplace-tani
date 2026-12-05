import { prisma } from '../../config/database.js';

function toPublicUser(userRecord) {
  if (!userRecord) return null;
  return {
    id: userRecord.id,
    name: userRecord.nama,
    email: userRecord.email,
    phone: userRecord.noTelepon,
    role: userRecord.role,
    isVerified: Boolean(userRecord.isVerified),
  };
}

export const authRepository = {
  async findByEmail(email) {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) return null;

    return {
      ...toPublicUser(user),
      password_hash: user.passwordHash,
    };
  },

  async findById(id) {
    const user = await prisma.user.findUnique({
      where: { id: Number(id) },
    });

    return toPublicUser(user);
  },

  async create({ name, email, phone, passwordHash, role }) {
    const created = await prisma.user.create({
      data: {
        nama: name,
        email: email.toLowerCase(),
        noTelepon: phone,
        passwordHash,
        role,
      },
    });

    return toPublicUser(created);
  },

  async updateProfile(id, { name, phone }) {
    const updated = await prisma.user.update({
      where: { id: Number(id) },
      data: {
        nama: name,
        noTelepon: phone,
      },
    });

    return toPublicUser(updated);
  },

  async createOtp({ userId, email, purpose, codeHash, expiresAt }, db = prisma) {
    return db.emailOtp.create({
      data: {
        userId: Number(userId),
        email: email.toLowerCase(),
        purpose,
        codeHash,
        expiresAt,
      },
    });
  },

  async findLatestActiveOtp({ userId, purpose }, db = prisma) {
    return db.emailOtp.findFirst({
      where: {
        userId: Number(userId),
        purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async invalidateActiveOtps({ userId, purpose }, db = prisma) {
    return db.emailOtp.updateMany({
      where: {
        userId: Number(userId),
        purpose,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
      },
    });
  },

  async incrementOtpAttempts(otpId, db = prisma) {
    return db.emailOtp.update({
      where: { id: Number(otpId) },
      data: {
        attempts: { increment: 1 },
      },
    });
  },

  async markOtpConsumed(otpId, db = prisma) {
    return db.emailOtp.update({
      where: { id: Number(otpId) },
      data: {
        consumedAt: new Date(),
      },
    });
  },

  async verifyUserEmail(userId, db = prisma) {
    const updated = await db.user.update({
      where: { id: Number(userId) },
      data: {
        isVerified: true,
        emailVerifiedAt: new Date(),
      },
    });

    return toPublicUser(updated);
  },

  async updatePassword(userId, passwordHash, db = prisma) {
    const updated = await db.user.update({
      where: { id: Number(userId) },
      data: { passwordHash },
    });

    return toPublicUser(updated);
  },

  async runInTransaction(callback) {
    return prisma.$transaction(callback);
  },
};

