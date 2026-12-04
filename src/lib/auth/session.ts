/**
 * Bagian sesi per akun yang tidak menyentuh database: token, hash, nama cookie, masa berlaku.
 * Dipakai repo sesi, Route Handler, dan Proxy.
 */
import { createHash, randomBytes } from 'node:crypto';

export const SESSION_COOKIES = { admin: 'kss_admin_sid', customer: 'kss_sid' } as const;

export const SESSION_POLICY = {
  admin: { ttlSeconds: 12 * 60 * 60, idleSeconds: 2 * 60 * 60, rolling: false },
  customer: { ttlSeconds: 30 * 24 * 60 * 60, idleSeconds: null, rolling: true },
} as const;

export const newToken = (bytes = 32): string => randomBytes(bytes).toString('base64url');

/** Database hanya menyimpan SHA-256; token asli hanya ada di cookie atau tautan. */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export function sessionCookie(kind: keyof typeof SESSION_COOKIES, token: string, maxAge: number) {
  return {
    name: SESSION_COOKIES[kind],
    value: token,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}
