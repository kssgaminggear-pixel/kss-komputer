/**
 * Lapis keputusan akses admin. Proxy hanya menyaring kasar; setiap halaman,
 * Server Action, dan Route Handler admin wajib lewat sini.
 */
import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { ADMIN_COOKIE, verifySession } from '@/lib/admin-auth';
import { SESSION_COOKIES } from '@/lib/auth/session';
import { getRepos } from '@/lib/data';
import { getStorageStatus } from '@/lib/data/mode';
import type { AdminRole } from '@/lib/data/repos/types';

export type { AdminRole };

export interface AdminUser {
  id: string;
  name: string;
  email: string | null;
  role: AdminRole;
  /** 2FA TOTP aktif untuk akun ini (selalu false di mode `off`). */
  totpEnabled: boolean;
}

export type Permission =
  | 'content.read'
  | 'content.write'
  | 'sales.read'
  | 'sales.write'
  | 'payments.verify'
  | 'tickets.read'
  | 'tickets.write'
  | 'customers.read'
  | 'customers.contact'
  | 'team.manage'
  | 'settings.payment'
  | 'audit.read';

/** Matriks docs/PLATFORM_PLAN.md §3.1. Teknisi hanya melihat nama + 4 digit pelanggan. */
const PERMISSIONS: Record<Permission, AdminRole[]> = {
  'content.read': ['owner', 'staff', 'viewer'],
  'content.write': ['owner', 'staff'],
  'sales.read': ['owner', 'staff', 'technician', 'viewer'],
  'sales.write': ['owner', 'staff'],
  'payments.verify': ['owner', 'staff'],
  'tickets.read': ['owner', 'staff', 'technician', 'viewer'],
  'tickets.write': ['owner', 'staff', 'technician'],
  'customers.read': ['owner', 'staff', 'technician', 'viewer'],
  'customers.contact': ['owner', 'staff'],
  'team.manage': ['owner'],
  'settings.payment': ['owner'],
  'audit.read': ['owner'],
};

const RANK: Record<AdminRole, number> = { viewer: 0, technician: 1, staff: 2, owner: 3 };

export function can(user: AdminUser, permission: Permission): boolean {
  return PERMISSIONS[permission].includes(user.role);
}

/** Satu peran = peran itu atau di atasnya; daftar = harus salah satunya. */
export function hasRole(user: AdminUser, min: AdminRole | AdminRole[]): boolean {
  return Array.isArray(min) ? min.includes(user.role) : RANK[user.role] >= RANK[min];
}

/**
 * 2FA wajib bagi pemilik dan staf hanya di database terkelola (`postgres`); selain itu opsional.
 * `ADMIN_2FA=optional` menunda kewajiban itu atas keputusan pemilik (2FA tetap bisa dipasang).
 */
export function mfaRequired(
  role: AdminRole,
  mode = getStorageStatus().mode,
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.ADMIN_2FA?.trim().toLowerCase() === 'optional') return false;
  return mode === 'postgres' && (role === 'owner' || role === 'staff');
}

async function resolveAdmin(): Promise<AdminUser | null> {
  const store = await cookies();

  // Mode `off`: sandi bersama seperti sebelumnya, setara pemilik.
  if (getStorageStatus().mode === 'off') {
    const valid = await verifySession(store.get(ADMIN_COOKIE)?.value);
    return valid ? { id: 'shared', name: 'Admin', email: null, role: 'owner', totpEnabled: false } : null;
  }

  const token = store.get(SESSION_COOKIES.admin)?.value;
  if (!token) return null;
  // Sesi diperiksa per permintaan; driver database memakai waktu sekarang.
  await connection();
  const session = await (await getRepos()).sessions.resolve(token, 'admin');
  return session?.role
    ? { id: session.id, name: session.name, email: session.email, role: session.role, totpEnabled: session.totpEnabled }
    : null;
}

/** Peran wajib 2FA yang belum mengaktifkannya hanya boleh membuka `/admin/keamanan`. */
const needsSetup = (user: AdminUser): boolean => mfaRequired(user.role) && !user.totpEnabled;

/** Sesi sah tanpa memeriksa kewajiban 2FA; hanya untuk aksi keamanan akun. */
export const getAdminAccount = resolveAdmin;

/** Admin yang boleh bertindak: sesi sah dan, bila wajib, 2FA sudah aktif. Untuk Server Action dan Route Handler. */
export async function getAdmin(): Promise<AdminUser | null> {
  const user = await resolveAdmin();
  return user && !needsSetup(user) ? user : null;
}

/** Hanya untuk halaman dan aksi keamanan akun, yang harus terbuka sebelum 2FA aktif. */
export async function requireAdminAccount(): Promise<AdminUser> {
  const user = await resolveAdmin();
  if (!user) redirect('/admin/login');
  return user;
}

export async function requireAdmin(min?: AdminRole | AdminRole[]): Promise<AdminUser> {
  const user = await requireAdminAccount();
  if (needsSetup(user)) redirect('/admin/keamanan');
  if (min && !hasRole(user, min)) redirect('/admin');
  return user;
}
