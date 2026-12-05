import { ServiceUnavailableError } from '../../shared/errors/AppError.js';

const EMSIFA_BASE_URL = 'https://emsifa.github.io/api-wilayah-indonesia/api';
const REQUEST_TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const regionCache = new Map();

function buildUnavailableError() {
  return new ServiceUnavailableError(
    'Layanan data wilayah sedang tidak tersedia, silakan isi alamat secara manual',
    [],
    'REGION_SERVICE_UNAVAILABLE',
  );
}

async function fetchRegionList(cacheKey, path) {
  const cached = regionCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${EMSIFA_BASE_URL}/${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw buildUnavailableError();
    }

    const payload = await response.json();
    if (!Array.isArray(payload)) {
      throw buildUnavailableError();
    }

    const normalized = payload.map((item) => ({
      id: String(item.id),
      name: String(item.name),
    }));

    regionCache.set(cacheKey, {
      data: normalized,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return normalized;
  } catch (err) {
    if (err instanceof ServiceUnavailableError) {
      throw err;
    }
    throw buildUnavailableError();
  } finally {
    clearTimeout(timer);
  }
}

export const regionService = {
  getProvinces() {
    return fetchRegionList('provinces', 'provinces.json');
  },

  getRegencies(provinceId) {
    return fetchRegionList(`regencies:${provinceId}`, `regencies/${provinceId}.json`);
  },

  getDistricts(regencyId) {
    return fetchRegionList(`districts:${regencyId}`, `districts/${regencyId}.json`);
  },

  getVillages(districtId) {
    return fetchRegionList(`villages:${districtId}`, `villages/${districtId}.json`);
  },

  clearCache() {
    regionCache.clear();
  },
};
