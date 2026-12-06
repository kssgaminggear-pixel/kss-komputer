/** Kode cadangan 2FA: sekali pakai, hanya hash SHA-256 yang disimpan. */
import { createHash, randomBytes } from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const BACKUP_CODE_COUNT = 8;

/** Bentuk yang disimpan dan dibandingkan: huruf besar tanpa spasi atau tanda hubung. */
export function normalizeBackupCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '');
}

export const hashBackupCode = (input: string): string =>
  createHash('sha256').update(normalizeBackupCode(input)).digest('hex');

/** 10 karakter (50 bit) ditampilkan sebagai XXXXX-XXXXX; alfabet Crockford tanpa I, L, O, U. */
export function newBackupCodes(count = BACKUP_CODE_COUNT): { codes: string[]; hashes: string[] } {
  const codes = Array.from({ length: count }, () => {
    const chars = [...randomBytes(10)].map((byte) => ALPHABET[byte & 31]).join('');
    return `${chars.slice(0, 5)}-${chars.slice(5)}`;
  });
  return { codes, hashes: codes.map(hashBackupCode) };
}

/** Kode cadangan atau 6 digit TOTP, apa pun spasi dan hurufnya. */
export const looksLikeTotp = (input: string): boolean => /^\d{6}$/.test(input.replace(/\s/g, ''));
