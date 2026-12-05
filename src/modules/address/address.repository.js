import { prisma } from '../../config/database.js';

const addressSelect = {
  id: true,
  userId: true,
  label: true,
  namaPenerima: true,
  noTelepon: true,
  provinsi: true,
  kabupatenKota: true,
  kecamatan: true,
  kelurahan: true,
  rt: true,
  rw: true,
  kodePos: true,
  alamatLengkap: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
};

export const addressRepository = {
  findAllByUser(userId, client = prisma) {
    return client.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }, { id: 'desc' }],
      select: addressSelect,
    });
  },

  findByIdForUser(id, userId, client = prisma) {
    return client.address.findFirst({
      where: { id, userId },
      select: addressSelect,
    });
  },

  countByUser(userId, client = prisma) {
    return client.address.count({
      where: { userId },
    });
  },

  unsetDefaultForUser(userId, client = prisma) {
    return client.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  },

  create(data, client = prisma) {
    return client.address.create({
      data,
      select: addressSelect,
    });
  },

  updateById(id, data, client = prisma) {
    return client.address.update({
      where: { id },
      data,
      select: addressSelect,
    });
  },

  deleteById(id, client = prisma) {
    return client.address.delete({
      where: { id },
    });
  },

  findLatestByUser(userId, client = prisma) {
    return client.address.findFirst({
      where: { userId },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      select: addressSelect,
    });
  },
};
