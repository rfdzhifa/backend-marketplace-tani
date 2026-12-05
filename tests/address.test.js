import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../app.js';
import { prisma } from '../src/config/database.js';
import { env } from '../src/config/env.js';

const testRunId = Date.now();
const userAEmail = `addr.a.${testRunId}@mail.com`;
const userBEmail = `addr.b.${testRunId}@mail.com`;

let userA;
let userB;
let tokenA;
let tokenB;

const baseAddressPayload = {
  label: 'Rumah',
  namaPenerima: 'Andi Pembeli',
  noTelepon: '081234567890',
  provinsi: 'JAWA BARAT',
  kabupatenKota: 'KOTA BANDUNG',
  kecamatan: 'COBLONG',
  kelurahan: 'LEBAKGEDE',
  rt: '002',
  rw: '005',
  kodePos: '40132',
  alamatLengkap: 'Jl. Ganesha No. 10, Dekat Gerbang Utama',
};

describe('Module: Address Book', () => {
  beforeAll(async () => {
    userA = await prisma.user.create({
      data: {
        nama: 'Buyer Address A',
        email: userAEmail,
        noTelepon: '081211110001',
        passwordHash: 'secret-hash-a',
        role: 'BUYER',
      },
    });

    userB = await prisma.user.create({
      data: {
        nama: 'Seller Address B',
        email: userBEmail,
        noTelepon: '081211110002',
        passwordHash: 'secret-hash-b',
        role: 'SELLER',
      },
    });

    tokenA = jwt.sign({ sub: userA.id, role: userA.role }, env.JWT_SECRET, { expiresIn: '1h' });
    tokenB = jwt.sign({ sub: userB.id, role: userB.role }, env.JWT_SECRET, { expiresIn: '1h' });
  });

  afterAll(async () => {
    await prisma.address.deleteMany({
      where: { userId: { in: [userA.id, userB.id] } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [userAEmail, userBEmail] } },
    });
  });

  it('rejects unauthenticated requests with 401', async () => {
    expect((await request(app).get('/api/v1/addresses')).status).toBe(401);
    expect((await request(app).post('/api/v1/addresses').send(baseAddressPayload)).status).toBe(401);
    expect((await request(app).put('/api/v1/addresses/1').send(baseAddressPayload)).status).toBe(401);
    expect((await request(app).patch('/api/v1/addresses/1/default')).status).toBe(401);
    expect((await request(app).delete('/api/v1/addresses/1')).status).toBe(401);
  });

  it('validates required fields, 5-digit kodePos, optional 1-3 digit rt/rw, and param id', async () => {
    const invalidKodePos = await request(app)
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...baseAddressPayload, kodePos: '4013' });
    expect(invalidKodePos.status).toBe(400);

    const invalidRt = await request(app)
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...baseAddressPayload, rt: '1234' });
    expect(invalidRt.status).toBe(400);

    const missingRequired = await request(app)
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ label: 'Rumah' });
    expect(missingRequired.status).toBe(400);

    const invalidId = await request(app)
      .patch('/api/v1/addresses/abc/default')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(invalidId.status).toBe(400);
  });

  it('creates first address as default automatically and accepts omitted/empty rt and rw', async () => {
    const createRes = await request(app)
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        ...baseAddressPayload,
        rt: '',
        rw: undefined,
        isDefault: false,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.isDefault).toBe(true);
    expect(createRes.body.data.rt).toBeNull();
    expect(createRes.body.data.rw).toBeNull();
  });

  it('switches default atomically, sorts default first, and enforces strict ownership', async () => {
    const secondRes = await request(app)
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        ...baseAddressPayload,
        label: 'Kantor',
        alamatLengkap: 'Jl. Asia Afrika No. 88',
        rt: '01',
        rw: '02',
        isDefault: true,
      });

    expect(secondRes.status).toBe(201);
    expect(secondRes.body.data.isDefault).toBe(true);
    const secondId = secondRes.body.data.id;

    const listA = await request(app)
      .get('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(listA.status).toBe(200);
    expect(listA.body.data).toHaveLength(2);
    expect(listA.body.data[0].id).toBe(secondId);
    expect(listA.body.data.filter((a) => a.isDefault)).toHaveLength(1);

    const firstId = listA.body.data[1].id;

    // User B cannot see or mutate User A's addresses
    const listB = await request(app)
      .get('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.data).toHaveLength(0);

    const foreignUpdate = await request(app)
      .put(`/api/v1/addresses/${firstId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send(baseAddressPayload);
    expect(foreignUpdate.status).toBe(404);

    const foreignDefault = await request(app)
      .patch(`/api/v1/addresses/${firstId}/default`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(foreignDefault.status).toBe(404);

    const foreignDelete = await request(app)
      .delete(`/api/v1/addresses/${firstId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(foreignDelete.status).toBe(404);

    // User A switches default via PATCH /:id/default
    const patchDefault = await request(app)
      .patch(`/api/v1/addresses/${firstId}/default`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(patchDefault.status).toBe(200);
    expect(patchDefault.body.data.isDefault).toBe(true);

    // Updating current default with isDefault: false preserves isDefault: true
    const updateDefault = await request(app)
      .put(`/api/v1/addresses/${firstId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        ...baseAddressPayload,
        label: 'Rumah Utama',
        isDefault: false,
      });
    expect(updateDefault.status).toBe(200);
    expect(updateDefault.body.data.label).toBe('Rumah Utama');
    expect(updateDefault.body.data.isDefault).toBe(true);

    // Deleting current default automatically promotes remaining address to default
    const deleteRes = await request(app)
      .delete(`/api/v1/addresses/${firstId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleteRes.status).toBe(200);

    const afterDeleteList = await request(app)
      .get('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(afterDeleteList.status).toBe(200);
    expect(afterDeleteList.body.data).toHaveLength(1);
    expect(afterDeleteList.body.data[0].id).toBe(secondId);
    expect(afterDeleteList.body.data[0].isDefault).toBe(true);
  });
});
