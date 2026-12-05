import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { accountsEnabled, isPublicAccountPath, safeAccountPath } from '@/lib/auth/accounts-enabled';
import {
  authenticateCustomer,
  deleteCustomer,
  findOrderOf,
  registerCustomer,
  requestPasswordReset,
  resetPassword,
  startCustomerSession,
} from '@/lib/dal/customer';
import { getRepos } from '@/lib/data';
import { emailChannel } from '@/lib/email';

const PASSWORD = 'kuda-biru-lari-pagi';
const NEW_PASSWORD = 'gajah-hijau-tidur-siang';
const base = { name: 'Pelanggan Uji', phoneWa: '081200000001', email: 'uji@contoh.test', password: PASSWORD, consent: true };

let userId: string;

beforeAll(async () => {
  const result = await registerCustomer(base, 'ip-daftar');
  if (!result.ok) throw new Error(result.error);
  userId = result.userId;
}, 60_000);

afterAll(async () => {
  const store = globalThis as typeof globalThis & { __kssDb?: unknown };
  store.__kssDb = undefined;
});

describe('kapan akun aktif', () => {
  it('mati pada mode off dan postgres tanpa izin', () => {
    expect(accountsEnabled({ NODE_ENV: 'production' })).toBe(false);
    expect(accountsEnabled({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x' })).toBe(false);
    expect(accountsEnabled({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x', CUSTOMER_ACCOUNTS: 'on' })).toBe(true);
    expect(accountsEnabled({ NODE_ENV: 'development' })).toBe(true);
  });

  it('email hanya lewat Resend atau kotak keluar lokal', () => {
    expect(emailChannel({ NODE_ENV: 'development' })).toBe('outbox');
    expect(emailChannel({ NODE_ENV: 'production' })).toBeNull();
    expect(emailChannel({ NODE_ENV: 'production', RESEND_API_KEY: 'k', EMAIL_FROM: 'a@b.test' })).toBe('resend');
  });

  it('membatasi tujuan setelah masuk ke /akun', () => {
    expect(safeAccountPath('/akun/pesanan')).toBe('/akun/pesanan');
    for (const bad of ['//jahat.test', 'https://jahat.test', '/akun/../admin', '/admin', undefined]) {
      expect(safeAccountPath(bad)).toBe('/akun');
    }
    expect(isPublicAccountPath('/akun/atur-sandi/abc')).toBe(true);
    expect(isPublicAccountPath('/akun/profil')).toBe(false);
  });
});

describe('daftar dan masuk', () => {
  it('menolak isian tidak sah dan duplikat', async () => {
    expect((await registerCustomer({ ...base, phoneWa: '123' }, 'ip-a')).ok).toBe(false);
    expect((await registerCustomer({ ...base, password: 'pendek' }, 'ip-a')).ok).toBe(false);
    expect((await registerCustomer({ ...base, consent: false }, 'ip-a')).ok).toBe(false);
    expect((await registerCustomer(base, 'ip-a')).ok).toBe(false);
  });

  it('masuk dengan nomor atau email, galatnya generik', async () => {
    expect((await authenticateCustomer('+62 812-0000-0001', PASSWORD, 'ip-b')).ok).toBe(true);
    expect((await authenticateCustomer('UJI@contoh.test', PASSWORD, 'ip-b')).ok).toBe(true);
    const wrong = await authenticateCustomer(base.email, 'salah-sekali-ya', 'ip-b2');
    const unknown = await authenticateCustomer('tidak@ada.test', PASSWORD, 'ip-b2');
    expect(wrong).toEqual(unknown);
  });

  it('membatasi percobaan masuk', async () => {
    for (let attempt = 0; attempt < 5; attempt++) await authenticateCustomer('batas@contoh.test', 'x', 'ip-c');
    expect(await authenticateCustomer('batas@contoh.test', 'x', 'ip-c')).toMatchObject({
      ok: false,
      error: expect.stringContaining('Terlalu banyak'),
    });
  });
});

describe('lupa sandi, ekspor, hapus', () => {
  it('tautan sekali pakai mengganti sandi, mencabut sesi dan tautan lain', async () => {
    const { users, sessions } = await getRepos();
    const session = await startCustomerSession(userId, {});
    const first = await users.createPasswordReset(userId, 60);
    const second = await users.createPasswordReset(userId, 60);
    expect((await resetPassword(first.token, NEW_PASSWORD, 'ip-d')).ok).toBe(true);
    expect((await resetPassword(first.token, NEW_PASSWORD, 'ip-d')).ok).toBe(false);
    expect((await resetPassword(second.token, NEW_PASSWORD, 'ip-d')).ok).toBe(false);
    expect(await sessions.resolve(session.token, 'customer')).toBeNull();
    expect((await authenticateCustomer(base.email, NEW_PASSWORD, 'ip-d')).ok).toBe(true);
  });

  it('menjawab sama untuk akun yang tidak ada', async () => {
    const result = await requestPasswordReset('tidak@ada.test', 'ip-e', 'http://localhost');
    expect(result.ok).toBe(true);
  });

  it('pesanan hanya terbaca pemiliknya dan ikut diekspor tanpa harga satuan', async () => {
    const { orders, users } = await getRepos();
    const order = await orders.createFromCheckout(
      { customerId: userId, fulfillment: 'pickup', lines: [{ kind: 'produk', name: 'Barang uji', unitPriceIdr: 1000, qty: 2 }] },
      { kind: 'customer', id: userId }
    );
    expect(await findOrderOf(userId, order.code)).not.toBeNull();
    expect(await findOrderOf('orang-lain', order.code)).toBeNull();
    const data = await users.exportCustomer(userId);
    expect(data?.orders[0].items).toEqual([{ name: 'Barang uji', qty: 2 }]);
    expect(JSON.stringify(data)).not.toMatch(/passwordHash|tokenHash|unitPrice|scrypt/);
  });

  it('hapus akun butuh sandi dan mengosongkan data pribadi', async () => {
    const { users, sessions } = await getRepos();
    const session = await startCustomerSession(userId, {});
    expect((await deleteCustomer(userId, 'salah-sekali-ya')).ok).toBe(false);
    expect((await deleteCustomer(userId, NEW_PASSWORD)).ok).toBe(true);
    expect(await users.getById(userId)).toBeNull();
    expect(await users.exportCustomer(userId)).toBeNull();
    expect(await sessions.resolve(session.token, 'customer')).toBeNull();
    expect((await registerCustomer(base, 'ip-f')).ok).toBe(true);
  });
});
