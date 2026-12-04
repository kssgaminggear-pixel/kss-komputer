/**
 * Hash sandi dengan scrypt bawaan Node. Format: scrypt$N$r$p$garam$hash.
 * Hanya mengimpor modul bawaan karena juga dipakai `scripts/admin-create.mjs`.
 */
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const N = 32768;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;

export const MIN_PASSWORD_LENGTH = 10;
const MAX_PASSWORD_LENGTH = 200;

/** Sandi umum yang lolos batas panjang. Daftar pendek; yang lebih pendek sudah ditolak panjangnya. */
const COMMON = new Set([
  '0123456789',
  '1234567890',
  '0987654321',
  '12345678910',
  '123456789a',
  'a123456789',
  '1q2w3e4r5t',
  '1qaz2wsx3edc',
  'qwertyuiop',
  'qwerty12345',
  'qwerty123456',
  'password123',
  'password1234',
  'passw0rd123',
  'iloveyou123',
  'admin12345',
  'admin123456',
  'administrator',
  'indonesia123',
  'bismillah123',
  'sayangkamu',
  'sayang12345',
  'rahasia123',
  'rahasia12345',
  'komputer123',
  'ksskomputer',
  'ksskomputer123',
]);

function derive(password: string, salt: Buffer, n: number, r: number, p: number, length: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, length, { N: n, r, p, maxmem: 256 * n * r }, (error, key) =>
      error ? reject(error) : resolve(key)
    );
  });
}

export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;
  if (password.length > MAX_PASSWORD_LENGTH) return 'Sandi terlalu panjang.';
  if (COMMON.has(password.toLowerCase()) || /^(.)\1+$/.test(password)) return 'Sandi terlalu umum. Pilih yang lain.';
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, N, R, P, KEY_LENGTH);
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

/** `needsRehash` benar bila hash memakai parameter lama; simpan ulang saat login berhasil. */
export async function verifyPassword(
  password: string,
  stored: string | null | undefined
): Promise<{ ok: boolean; needsRehash: boolean }> {
  const [scheme, n, r, p, salt, hash] = (stored ?? '').split('$');
  if (scheme !== 'scrypt' || !hash || password.length > MAX_PASSWORD_LENGTH) {
    // Tetap menghitung satu hash supaya akun yang tidak ada tidak terbaca dari lama respons.
    await derive(password.slice(0, MAX_PASSWORD_LENGTH), Buffer.alloc(16), N, R, P, KEY_LENGTH);
    return { ok: false, needsRehash: false };
  }
  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(password, Buffer.from(salt, 'base64'), Number(n), Number(r), Number(p), expected.length);
  const ok = expected.length > 0 && timingSafeEqual(actual, expected);
  const needsRehash = ok && (Number(n) < N || Number(r) < R || Number(p) < P || expected.length < KEY_LENGTH);
  return { ok, needsRehash };
}
