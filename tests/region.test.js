import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import { regionService } from '../src/modules/region/index.js';

describe('Module: Region Proxy (emsifa)', () => {
  let fetchSpy;

  beforeEach(() => {
    regionService.clearCache();
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches provinces, regencies, districts, and villages and caches results', async () => {
    fetchSpy
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: '32', name: 'JAWA BARAT' }]), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: '3273', province_id: '32', name: 'KOTA BANDUNG' }]), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: '3273250', regency_id: '3273', name: 'COBLONG' }]), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([{ id: '3273250002', district_id: '3273250', name: 'LEBAKGEDE' }]),
          { status: 200 },
        ),
      );

    const provRes = await request(app).get('/api/v1/regions/provinces');
    expect(provRes.status).toBe(200);
    expect(provRes.body.success).toBe(true);
    expect(provRes.body.data).toEqual([{ id: '32', name: 'JAWA BARAT' }]);

    // Second call should hit in-memory cache without calling fetch again
    const provCachedRes = await request(app).get('/api/v1/regions/provinces');
    expect(provCachedRes.status).toBe(200);
    expect(provCachedRes.body.data).toEqual([{ id: '32', name: 'JAWA BARAT' }]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const regRes = await request(app).get('/api/v1/regions/regencies/32');
    expect(regRes.status).toBe(200);
    expect(regRes.body.data).toEqual([{ id: '3273', name: 'KOTA BANDUNG' }]);

    const distRes = await request(app).get('/api/v1/regions/districts/3273');
    expect(distRes.status).toBe(200);
    expect(distRes.body.data).toEqual([{ id: '3273250', name: 'COBLONG' }]);

    const vilRes = await request(app).get('/api/v1/regions/villages/3273250');
    expect(vilRes.status).toBe(200);
    expect(vilRes.body.data).toEqual([{ id: '3273250002', name: 'LEBAKGEDE' }]);

    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it('rejects non-numeric region IDs with 400', async () => {
    const regRes = await request(app).get('/api/v1/regions/regencies/abc');
    expect(regRes.status).toBe(400);

    const distRes = await request(app).get('/api/v1/regions/districts/32-ab');
    expect(distRes.status).toBe(400);

    const vilRes = await request(app).get('/api/v1/regions/villages/xyz');
    expect(vilRes.status).toBe(400);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns structured 503 fallback when upstream fails, returns non-OK, or times out', async () => {
    fetchSpy.mockRejectedValueOnce(new Error('Network failure'));
    const netErrRes = await request(app).get('/api/v1/regions/provinces');
    expect(netErrRes.status).toBe(503);
    expect(netErrRes.body.success).toBe(false);
    expect(netErrRes.body.code).toBe('REGION_SERVICE_UNAVAILABLE');

    fetchSpy.mockResolvedValueOnce(new Response('Internal Error', { status: 500 }));
    const httpErrRes = await request(app).get('/api/v1/regions/regencies/32');
    expect(httpErrRes.status).toBe(503);
    expect(httpErrRes.body.success).toBe(false);
    expect(httpErrRes.body.code).toBe('REGION_SERVICE_UNAVAILABLE');

    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    fetchSpy.mockRejectedValueOnce(abortErr);
    const timeoutRes = await request(app).get('/api/v1/regions/districts/3273');
    expect(timeoutRes.status).toBe(503);
    expect(timeoutRes.body.success).toBe(false);
    expect(timeoutRes.body.code).toBe('REGION_SERVICE_UNAVAILABLE');
  });
});
