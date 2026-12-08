import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hashBackupCode, newBackupCodes, normalizeBackupCode } from '@/lib/auth/backup-codes';
import { base32Encode, matchTotpStep, otpauthUri, totpCode } from '@/lib/auth/totp';
import { openPglite } from '@/lib/data/drivers/pglite';
import { ConflictError } from '@/lib/data/errors';
import { createDrizzleRepos } from '@/lib/data/repos/drizzle';
import { decryptField, encryptField } from '@/lib/data/repos/drizzle/shared';
import type { Actor, AdminRole, Repos } from '@/lib/data/repos/types';

import { can, hasRole, mfaRequired, type AdminUser } from '@/lib/dal/admin';

const user = (role: AdminRole): AdminUser => ({ id: role, name: role, email: `${role}@x.id`, role, totpEnabled: false });
const owner: Actor = { kind: 'admin', id: 'owner-1' };

describe('matriks izin (PLATFORM_PLAN 3.1)', () => {
  it('teknisi tidak punya kontak pelanggan, harga/penawaran, atau tulis penjualan', () => {
    const tech = user('technician');
    expect(can(tech, 'customers.contact')).toBe(false);
    expect(can(tech, 'sales.write')).toBe(false);
    expect(can(tech, 'sales.read')).toBe(true);
    expect(can(tech, 'tickets.write')).toBe(true);
    expect(hasRole(tech, ['owner', 'staff'])).toBe(false);
  });

  it('pembaca tidak punya satu pun izin tulis', () => {
    const viewer = user('viewer');
    const writes = ['content.write', 'sales.write', 'payments.verify', 'tickets.write', 'customers.contact', 'team.manage', 'settings.payment', 'audit.read'] as const;
    for (const permission of writes) expect(can(viewer, permission)).toBe(false);
  });

  it('tim, pengaturan bayar, dan audit hanya pemilik', () => {
    for (const permission of ['team.manage', 'settings.payment', 'audit.read'] as const) {
      expect(can(user('owner'), permission)).toBe(true);
      expect(can(user('staff'), permission)).toBe(false);
    }
  });

  it('2FA wajib hanya untuk pemilik dan staf di postgres', () => {
    expect(mfaRequired('owner', 'postgres')).toBe(true);
    expect(mfaRequired('staff', 'postgres')).toBe(true);
    expect(mfaRequired('technician', 'postgres')).toBe(false);
    expect(mfaRequired('owner', 'local')).toBe(false);
    expect(mfaRequired('owner', 'off')).toBe(false);
  });

  it('ADMIN_2FA=optional menunda kewajiban 2FA', () => {
    expect(mfaRequired('owner', 'postgres', { ADMIN_2FA: 'optional' })).toBe(false);
    expect(mfaRequired('staff', 'postgres', { ADMIN_2FA: 'optional' })).toBe(false);
    expect(mfaRequired('owner', 'postgres', { ADMIN_2FA: 'required' })).toBe(true);
  });
});

describe('TOTP dan kode cadangan', () => {
  const secret = base32Encode(Buffer.from('12345678901234567890'));

  it('menerima langkah sekarang, -1, dan +1, menolak yang lain', () => {
    const now = 1_700_000_000_000;
    const step = Math.floor(now / 30_000);
    expect(matchTotpStep(secret, totpCode(secret, now), now)).toBe(step);
    expect(matchTotpStep(secret, totpCode(secret, now - 30_000), now)).toBe(step - 1);
    expect(matchTotpStep(secret, totpCode(secret, now + 30_000), now)).toBe(step + 1);
    expect(matchTotpStep(secret, totpCode(secret, now - 90_000), now)).toBeNull();
    expect(matchTotpStep(secret, '12345', now)).toBeNull();
  });

  it('otpauth memuat penerbit dan rahasia', () => {
    expect(otpauthUri(secret, 'a@b.id')).toContain(`secret=${secret}`);
  });

  it('kode cadangan: unik, ternormalisasi, hanya hash yang dipakai', () => {
    const { codes, hashes } = newBackupCodes();
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes[0]).toMatch(/^[0-9A-Z]{5}-[0-9A-Z]{5}$/);
    expect(hashBackupCode(codes[0].toLowerCase().replace('-', ' '))).toBe(hashes[0]);
    expect(normalizeBackupCode(' ab-cd ')).toBe('ABCD');
    expect(hashes.join()).not.toContain(codes[0]);
  });

  it('enkripsi rahasia bolak-balik dan menolak data rusak', () => {
    const blob = encryptField(secret);
    expect(blob).not.toContain(secret);
    expect(decryptField(blob)).toBe(secret);
    expect(() => decryptField(`${blob.slice(0, -2)}AA`)).toThrow();
  });
});

describe('tim admin di database', () => {
  let handle: Awaited<ReturnType<typeof openPglite>>;
  let repos: Repos;
  let ownerId: string;

  beforeAll(async () => {
    handle = await openPglite();
    repos = createDrizzleRepos(handle.db);
    ownerId = (await repos.users.claimOwner({ name: 'Pemilik', email: 'owner@kss.id', passwordHash: 'x' }))!.id;
  }, 60_000);
  afterAll(() => handle.close());

  it('pemilik aktif terakhir tidak bisa dinonaktifkan atau diturunkan', async () => {
    await expect(repos.users.setStatus(ownerId, 'disabled', owner)).rejects.toBeInstanceOf(ConflictError);
    await expect(repos.users.setRole(ownerId, 'staff', owner)).rejects.toBeInstanceOf(ConflictError);

    const second = await repos.users.createAdmin({ name: 'Dua', email: 'dua@kss.id', passwordHash: 'x', role: 'owner' }, owner);
    await repos.users.setStatus(second.id, 'disabled', owner);
    await expect(repos.users.setRole(ownerId, 'viewer', owner)).rejects.toBeInstanceOf(ConflictError);
    await repos.users.setStatus(second.id, 'active', owner);
    await repos.users.setRole(ownerId, 'staff', owner);
    await repos.users.setRole(ownerId, 'owner', owner);
  });

  it('daftar anggota memuat peran, 2FA, dan jumlah sesi tanpa rahasia', async () => {
    await repos.sessions.create(ownerId, 'admin', {});
    const members = await repos.users.listAdmins();
    const me = members.find((member) => member.id === ownerId)!;
    expect(me.sessionCount).toBe(1);
    expect(me.totpEnabled).toBe(false);
    expect(JSON.stringify(members)).not.toMatch(/passwordHash|secret|backup/i);
  });

  it('sesi menunggu 2FA tidak berlaku sebagai sesi penuh dan hanya bisa dibaca lewat resolvePending', async () => {
    const { token } = await repos.sessions.create(ownerId, 'admin', { pending: true });
    expect(await repos.sessions.resolve(token, 'admin')).toBeNull();
    expect((await repos.sessions.resolvePending(token))?.id).toBe(ownerId);
    const { token: full } = await repos.sessions.create(ownerId, 'admin', {});
    expect(await repos.sessions.resolvePending(full)).toBeNull();
    expect((await repos.sessions.resolve(full, 'admin'))?.id).toBe(ownerId);
  });

  it('langkah TOTP tidak bisa dipakai ulang dan kode cadangan sekali pakai', async () => {
    const { codes, hashes } = newBackupCodes(2);
    await repos.users.enableTotp(ownerId, { secretEnc: encryptField('JBSWY3DPEHPK3PXP'), backupHashes: hashes, step: 100 }, owner);
    expect((await repos.users.getTotp(ownerId))?.enabled).toBe(true);
    expect(await repos.users.claimTotpStep(ownerId, 100)).toBe(false);
    expect(await repos.users.claimTotpStep(ownerId, 101)).toBe(true);
    expect(await repos.users.claimTotpStep(ownerId, 101)).toBe(false);
    expect(await repos.users.claimTotpStep(ownerId, 99)).toBe(false);

    expect(await repos.users.useBackupCode(ownerId, hashBackupCode(codes[0]))).toBe(true);
    expect(await repos.users.useBackupCode(ownerId, hashBackupCode(codes[0]))).toBe(false);
    expect((await repos.users.getTotp(ownerId))?.backupLeft).toBe(1);
  });

  it('reset 2FA menghapus rahasia, kode cadangan, dan sesi', async () => {
    await repos.sessions.create(ownerId, 'admin', {});
    await repos.users.clearTotp(ownerId, owner);
    const state = await repos.users.getTotp(ownerId);
    expect(state).toMatchObject({ enabled: false, secretEnc: null, backupLeft: 0 });
    expect((await repos.users.listAdmins()).find((member) => member.id === ownerId)?.sessionCount).toBe(0);
  });

  it('tautan atur sandi admin ditolak untuk pelanggan dan sekali pakai', async () => {
    const customer = await repos.users.createCustomer({ name: 'Pel', email: 'pel@x.id', passwordHash: 'x' });
    const forCustomer = await repos.users.createPasswordReset(customer.id, 60);
    expect(await repos.users.consumePasswordReset(forCustomer.token, 'h', 'admin')).toBe(false);

    const member = await repos.users.createAdmin({ name: 'Staf', email: 'staf@kss.id', passwordHash: 'x', role: 'staff' }, owner);
    const { token } = await repos.users.createPasswordReset(member.id, 60, ownerId);
    expect(await repos.users.consumePasswordReset(token, 'h2', 'admin')).toBe(true);
    expect(await repos.users.consumePasswordReset(token, 'h3', 'admin')).toBe(false);
    expect((await repos.users.findForLogin('admin', 'staf@kss.id'))?.passwordHash).toBe('h2');
  });

  it('pembatas percobaan memakai database, bukan memori proses', async () => {
    for (let i = 0; i < 3; i += 1) expect((await repos.rateLimit.hit('t', 'k', 60, 3)).allowed).toBe(true);
    expect((await repos.rateLimit.hit('t', 'k', 60, 3)).allowed).toBe(false);
  });

  it('log audit bisa disaring dan tidak memuat rahasia', async () => {
    const page = await repos.audit.list({ action: 'admin.totp' });
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items.every((record) => record.action.startsWith('admin.totp'))).toBe(true);
    expect(JSON.stringify(page.items)).not.toMatch(/JBSWY3DP|secret/i);
  });
});