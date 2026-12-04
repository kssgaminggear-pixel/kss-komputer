import { describe, expect, it } from 'vitest';
import { scryptSync } from 'node:crypto';
import { hashPassword, passwordProblem, verifyPassword } from '@/lib/auth/password';
import { base32Encode, totpCode, verifyTotp } from '@/lib/auth/totp';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import { getStorageStatus, hidesSampleData, seedRefusal } from '@/lib/data/storage-status';

describe('pemilihan mode penyimpanan', () => {
  const cases: [Record<string, string>, string][] = [
    [{ NODE_ENV: 'production' }, 'off'],
    [{ NODE_ENV: 'production', VERCEL_ENV: 'production' }, 'off'],
    [{ NODE_ENV: 'production', VERCEL_ENV: 'preview' }, 'off'],
    [{ NODE_ENV: 'production', STORAGE_MODE: 'demo' }, 'off'],
    [{ NODE_ENV: 'production', STORAGE_MODE: 'demo', VERCEL_ENV: 'production' }, 'off'],
    [{ NODE_ENV: 'production', STORAGE_MODE: 'demo', VERCEL_ENV: 'preview' }, 'demo'],
    [{ NODE_ENV: 'production', DATABASE_URL: 'postgres://x' }, 'postgres'],
    [{ NODE_ENV: 'development', DATABASE_URL: 'postgres://x' }, 'postgres'],
    [{ NODE_ENV: 'development' }, 'local'],
    [{ NODE_ENV: 'test' }, 'local'],
  ];

  it.each(cases)('%o -> %s', (env, mode) => {
    const status = getStorageStatus(env);
    expect(status.mode).toBe(mode);
    expect(status.writable).toBe(mode !== 'off');
  });

  it('menyaring data contoh di produksi saja', () => {
    expect(hidesSampleData({ NODE_ENV: 'production' })).toBe(true);
    expect(hidesSampleData({ NODE_ENV: 'production', VERCEL_ENV: 'preview' })).toBe(false);
    expect(hidesSampleData({ NODE_ENV: 'development' })).toBe(false);
  });

  it('seed menolak produksi dan Postgres tanpa izin', () => {
    expect(seedRefusal({ NODE_ENV: 'production' }, true)).not.toBeNull();
    expect(seedRefusal({ VERCEL_ENV: 'production' }, true)).not.toBeNull();
    expect(seedRefusal({ DATABASE_URL: 'postgres://x' }, false)).not.toBeNull();
    expect(seedRefusal({ DATABASE_URL: 'postgres://x' }, true)).toBeNull();
    expect(seedRefusal({}, false)).toBeNull();
  });
});

describe('sandi', () => {
  it('memverifikasi hash bergaram acak', async () => {
    const first = await hashPassword('kuda-biru-lari-pagi');
    const second = await hashPassword('kuda-biru-lari-pagi');
    expect(first).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(first).not.toBe(second);
    expect(await verifyPassword('kuda-biru-lari-pagi', first)).toEqual({ ok: true, needsRehash: false });
    expect((await verifyPassword('kuda-biru-lari-sore', first)).ok).toBe(false);
  });

  it('meminta rehash untuk parameter lama', async () => {
    const salt = Buffer.from('garam-lama-16byt');
    const hash = scryptSync('kuda-biru-lari-pagi', salt, 64, { N: 16384, r: 8, p: 1 });
    const stored = `scrypt$16384$8$1$${salt.toString('base64')}$${hash.toString('base64')}`;
    expect(await verifyPassword('kuda-biru-lari-pagi', stored)).toEqual({ ok: true, needsRehash: true });
  });

  it('menolak hash kosong, rusak, atau terpotong', async () => {
    for (const stored of [null, '', 'plain', 'scrypt$32768$8$1$YWJj$']) {
      expect((await verifyPassword('apa saja', stored)).ok).toBe(false);
    }
  });

  it('menolak sandi pendek dan umum', () => {
    expect(passwordProblem('pendek')).not.toBeNull();
    expect(passwordProblem('Password123')).not.toBeNull();
    expect(passwordProblem('aaaaaaaaaaaa')).not.toBeNull();
    expect(passwordProblem('kuda-biru-lari-pagi')).toBeNull();
  });
});

describe('TOTP', () => {
  // Vektor RFC 6238 (SHA-1), dipotong ke 6 digit.
  const secret = base32Encode(Buffer.from('12345678901234567890'));

  it('cocok dengan vektor RFC', () => {
    expect(totpCode(secret, 59_000)).toBe('287082');
    expect(totpCode(secret, 1_111_111_109_000)).toBe('081804');
  });

  it('memberi toleransi satu langkah saja', () => {
    expect(verifyTotp(secret, '287082', 59_000 + 30_000)).toBe(true);
    expect(verifyTotp(secret, '287082', 59_000 + 90_000)).toBe(false);
    expect(verifyTotp(secret, 'abc', 59_000)).toBe(false);
  });
});

describe('validasi konten', () => {
  it('menolak tautan berbahaya', () => {
    const schema = CONTENT_SCHEMAS['site.announcement'];
    for (const href of ['javascript:alert(1)', '//contoh.test', '/\\contoh.test', 'http://contoh.test']) {
      expect(schema.safeParse({ enabled: true, text: 'Info', href }).success).toBe(false);
    }
    expect(schema.safeParse({ enabled: true, text: 'Info', href: '/toko' }).success).toBe(true);
  });
});
