/**
 * Kapan akun pelanggan hidup. Murni (hanya env) supaya bisa dipakai Proxy dan tes.
 * Mode `off` selalu mati. Di `postgres` perlu `CUSTOMER_ACCOUNTS=on`, karena akun produksi
 * baru boleh dibuka setelah Kebijakan Privasi dan Syarat terbit (docs/PLATFORM_PLAN.md §8).
 */
import { getStorageStatus } from '@/lib/data/storage-status';

export function accountsEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const { mode } = getStorageStatus(env);
  if (mode === 'off') return false;
  return mode !== 'postgres' || env.CUSTOMER_ACCOUNTS === 'on';
}

const PUBLIC_PREFIXES = ['/akun/masuk', '/akun/daftar', '/akun/lupa-sandi', '/akun/atur-sandi', '/akun/syarat'];

export const isPublicAccountPath = (pathname: string): boolean =>
  PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

/** Tujuan setelah masuk: jalur di bawah /akun, checkout, atau satu penawaran, tanpa alamat luar. */
export function safeAccountPath(next: unknown): string {
  return typeof next === 'string' && /^(\/akun(\/[A-Za-z0-9_-]+)*|\/checkout|\/penawaran\/PNW-[0-9A-Z]{4}-[0-9A-Z]{4})$/.test(next) ? next : '/akun';
}
