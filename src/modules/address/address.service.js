import { prisma } from '../../config/database.js';
import { NotFoundError } from '../../shared/errors/AppError.js';
import { addressRepository } from './address.repository.js';

function pickAddressFields(payload) {
  return {
    label: payload.label,
    namaPenerima: payload.namaPenerima,
    noTelepon: payload.noTelepon,
    provinsi: payload.provinsi,
    kabupatenKota: payload.kabupatenKota,
    kecamatan: payload.kecamatan,
    kelurahan: payload.kelurahan,
    rt: payload.rt ?? null,
    rw: payload.rw ?? null,
    kodePos: payload.kodePos,
    alamatLengkap: payload.alamatLengkap,
  };
}

export const addressService = {
  listAddresses(userId) {
    return addressRepository.findAllByUser(userId);
  },

  async getAddressById(userId, addressId, client = prisma) {
    const address = await addressRepository.findByIdForUser(addressId, userId, client);
    if (!address) {
      throw new NotFoundError('Alamat tidak ditemukan');
    }
    return address;
  },

  async createAddress(userId, payload, client = null) {
    const execute = async (tx) => {
      const existingCount = await addressRepository.countByUser(userId, tx);
      const shouldBeDefault = existingCount === 0 ? true : Boolean(payload.isDefault);

      if (shouldBeDefault && existingCount > 0) {
        await addressRepository.unsetDefaultForUser(userId, tx);
      }

      return addressRepository.create(
        {
          userId,
          ...pickAddressFields(payload),
          isDefault: shouldBeDefault,
        },
        tx,
      );
    };

    return client ? execute(client) : prisma.$transaction(execute);
  },

  async updateAddress(userId, addressId, payload) {
    return prisma.$transaction(async (tx) => {
      const existing = await addressRepository.findByIdForUser(addressId, userId, tx);
      if (!existing) {
        throw new NotFoundError('Alamat tidak ditemukan');
      }

      const promoteToDefault = payload.isDefault === true && !existing.isDefault;
      if (promoteToDefault) {
        await addressRepository.unsetDefaultForUser(userId, tx);
      }

      return addressRepository.updateById(
        addressId,
        {
          ...pickAddressFields(payload),
          isDefault: payload.isDefault === true ? true : existing.isDefault,
        },
        tx,
      );
    });
  },

  async setDefaultAddress(userId, addressId) {
    return prisma.$transaction(async (tx) => {
      const existing = await addressRepository.findByIdForUser(addressId, userId, tx);
      if (!existing) {
        throw new NotFoundError('Alamat tidak ditemukan');
      }

      if (existing.isDefault) {
        return existing;
      }

      await addressRepository.unsetDefaultForUser(userId, tx);
      return addressRepository.updateById(addressId, { isDefault: true }, tx);
    });
  },

  async deleteAddress(userId, addressId) {
    return prisma.$transaction(async (tx) => {
      const existing = await addressRepository.findByIdForUser(addressId, userId, tx);
      if (!existing) {
        throw new NotFoundError('Alamat tidak ditemukan');
      }

      await addressRepository.deleteById(addressId, tx);

      if (existing.isDefault) {
        const nextAddress = await addressRepository.findLatestByUser(userId, tx);
        if (nextAddress) {
          await addressRepository.updateById(nextAddress.id, { isDefault: true }, tx);
        }
      }

      return { id: existing.id };
    });
  },
};
