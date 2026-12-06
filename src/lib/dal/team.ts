/**
 * Tim admin, keamanan akun (2FA), dan log audit. Izin dan sesi diperiksa di sini;
 * rahasia TOTP hanya ada terenkripsi dan tidak pernah keluar dari modul ini.
 */
import 'server-only';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { newBackupCodes, hashBackupCode, looksLikeTotp } from '@/lib/auth/backup-codes';
import { hashPassword, passwordProblem } from '@/lib/auth/password';
import { newToken } from '@/lib/auth/session';
import { matchTotpStep, newTotpSecret, otpauthUri } from '@/lib/auth/totp';
import { getRepos } from '@/lib/data';
import { ConflictError, NotFoundError } from '@/lib/data/errors';
import { getStorageStatus } from '@/lib/data/mode';
import { decryptField, encryptField } from '@/lib/data/repos/drizzle/shared';
import type { Actor, AdminMember, AdminRole, AuditRecord, Page } from '@/lib/data/repos/types';
import { can, getAdmin, getAdminAccount, mfaRequired, requireAdmin, requireAdminAccount, type AdminUser } from './admin';

export type TeamResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

export const ROLE_LABEL: Record<AdminRole, string> = {
  owner: 'Pemilik',
  staff: 'Staf',
  technician: 'Teknisi',
  viewer: 'Pembaca',
};
export const ROLES = Object.keys(ROLE_LABEL) as AdminRole[];

const INVITE_SECONDS = 72 * 60 * 60;
const RESET_SECONDS = 24 * 60 * 60;
const TOTP_ATTEMPTS = { windowSec: 5 * 60, max: 5 };

const storage = () => getStorageStatus().mode !== 'off';
const resetLink = (origin: string, token: string) => `${origin}/admin/atur-sandi/${token}`;

/** Halaman pemilik: alihkan bila bukan pemilik atau penyimpanan mati. */
export async function requireOwner(): Promise<AdminUser> {
  const user = await requireAdmin();
  if (!can(user, 'team.manage')) redirect('/admin');
  await connection();
  return user;
}

/** Server Action pemilik: kembalikan alasan, jangan alihkan. */
async function ownerAct<T extends object>(task: (actor: Actor, user: AdminUser) => Promise<T>): Promise<TeamResult<T>> {
  const user = await getAdmin();
  if (!user) return fail('Sesi habis. Masuk lagi.');
  if (!can(user, 'team.manage')) return fail('Hanya pemilik yang boleh mengelola tim.');
  if (!storage()) return fail('Penyimpanan belum aktif.');
  try {
    return { ok: true, ...(await task({ kind: 'admin', id: user.id }, user)) };
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return fail(error.message);
    throw error;
  }
}

export async function listTeam(): Promise<AdminMember[]> {
  await requireOwner();
  return (await getRepos()).users.listAdmins();
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Membuat akun tanpa sandi yang bisa dipakai; anggota memilih sandi lewat tautan sekali pakai. */
export function inviteMember(input: { name: string; email: string; role: AdminRole }, origin: string) {
  return ownerAct(async (actor) => {
    const email = input.email.trim().toLowerCase();
    if (!input.name.trim()) throw new ConflictError('Nama wajib diisi.');
    if (!EMAIL.test(email)) throw new ConflictError('Email tidak sah.');
    if (!ROLES.includes(input.role)) throw new ConflictError('Peran tidak dikenal.');
    const { users } = await getRepos();
    const user = await users.createAdmin(
      { name: input.name, email, role: input.role, passwordHash: await hashPassword(newToken()) },
      actor
    );
    const { token, expiresAt } = await users.createPasswordReset(user.id, INVITE_SECONDS, actor.id);
    return { name: user.name, link: resetLink(origin, token), expiresAt };
  });
}

export function changeMemberRole(id: string, role: AdminRole) {
  return ownerAct(async (actor) => {
    if (!ROLES.includes(role)) throw new ConflictError('Peran tidak dikenal.');
    await (await getRepos()).users.setRole(id, role, actor);
    return {};
  });
}

export function setMemberActive(id: string, active: boolean) {
  return ownerAct(async (actor) => {
    await (await getRepos()).users.setStatus(id, active ? 'active' : 'disabled', actor);
    return {};
  });
}

export function revokeMemberSessions(id: string) {
  return ownerAct(async (actor) => {
    const { users, sessions, audit } = await getRepos();
    if (!(await users.getById(id))) throw new NotFoundError('Anggota tidak ditemukan.');
    await sessions.revokeAllForUser(id);
    await audit.log({ actorId: actor.id, action: 'admin.sessions-revoked', entity: 'user', entityId: id });
    return {};
  });
}

/** Tautan atur ulang sandi anggota; menampilkannya sekali, tidak dikirim lewat surel. */
export function createMemberResetLink(id: string, origin: string) {
  return ownerAct(async (actor) => {
    const { users, audit } = await getRepos();
    const member = await users.getById(id);
    if (!member || member.kind !== 'admin' || member.status !== 'active') throw new NotFoundError('Anggota aktif tidak ditemukan.');
    const { token, expiresAt } = await users.createPasswordReset(id, RESET_SECONDS, actor.id);
    await audit.log({ actorId: actor.id, action: 'admin.reset-link', entity: 'user', entityId: id });
    return { name: member.name, link: resetLink(origin, token), expiresAt };
  });
}

/** Untuk anggota yang kehilangan perangkat 2FA; mencabut sesinya dan memaksa mendaftar ulang. */
export function resetMemberTotp(id: string) {
  return ownerAct(async (actor) => {
    const { users } = await getRepos();
    if (!(await users.getById(id))) throw new NotFoundError('Anggota tidak ditemukan.');
    await users.clearTotp(id, actor);
    return {};
  });
}

/** Menukar tautan undangan atau atur ulang menjadi sandi baru. Hanya untuk akun admin. */
export async function consumeAdminReset(token: string, password: string, confirm: string, ip: string): Promise<TeamResult> {
  if (!storage()) return fail('Penyimpanan belum aktif.');
  if (password !== confirm) return fail('Kedua sandi tidak sama.');
  const problem = passwordProblem(password);
  if (problem) return fail(problem);
  const { users, rateLimit } = await getRepos();
  if (!(await rateLimit.hit('admin-reset', ip, 3600, 10)).allowed) return fail('Terlalu banyak percobaan. Coba lagi nanti.');
  const done = await users.consumePasswordReset(token, await hashPassword(password), 'admin');
  return done ? { ok: true } : fail('Tautan sudah dipakai atau kedaluwarsa. Minta pemilik membuat tautan baru.');
}

// Log audit

export interface AuditView {
  items: (AuditRecord & { actorName: string })[];
  total: number;
  page: number;
  pageSize: number;
  members: { id: string; name: string }[];
}

export async function listAudit(filter: { actorId?: string; action?: string; entity?: string; page?: number }): Promise<AuditView> {
  const user = await requireAdmin();
  if (!can(user, 'audit.read')) redirect('/admin');
  await connection();
  const { audit, users } = await getRepos();
  const [result, members]: [Page<AuditRecord>, AdminMember[]] = await Promise.all([
    audit.list({ ...filter, pageSize: 25 }),
    users.listAdmins(),
  ]);
  const names = new Map(members.map((member) => [member.id, member.name]));
  return {
    ...result,
    items: result.items.map((record) => ({ ...record, actorName: names.get(record.actorId) ?? (record.actorId === 'cli' ? 'Skrip admin:create' : record.actorId.slice(0, 8)) })),
    members: members.map(({ id, name }) => ({ id, name })),
  };
}

// Keamanan akun sendiri (2FA)

export interface SecurityView {
  user: AdminUser;
  totpEnabled: boolean;
  backupLeft: number;
  required: boolean;
  storage: boolean;
}

export async function getSecurityView(): Promise<SecurityView> {
  const user = await requireAdminAccount();
  await connection();
  const stored = storage();
  const totp = stored ? await (await getRepos()).users.getTotp(user.id) : null;
  return { user, totpEnabled: Boolean(totp?.enabled), backupLeft: totp?.backupLeft ?? 0, required: mfaRequired(user.role), storage: stored };
}

/** Rahasia baru untuk didaftarkan. Salinan terenkripsi dibawa formulir, jadi tidak ada yang disimpan sebelum kode benar. */
export async function beginTotpEnrollment(): Promise<{ secret: string; blob: string; uri: string }> {
  const user = await requireAdminAccount();
  const secret = newTotpSecret();
  return { secret, blob: encryptField(secret), uri: otpauthUri(secret, user.email ?? user.name) };
}

async function accountAct<T extends object>(task: (user: AdminUser, actor: Actor) => Promise<TeamResult<T>>): Promise<TeamResult<T>> {
  const user = await getAdminAccount();
  if (!user) return fail('Sesi habis. Masuk lagi.');
  if (!storage()) return fail('Penyimpanan belum aktif.');
  return task(user, { kind: 'admin', id: user.id });
}

/** Memeriksa kode TOTP 6 digit atau kode cadangan milik `user`, dengan batas percobaan di database. */
async function checkSecondFactor(user: AdminUser, code: string): Promise<TeamResult> {
  const { users, rateLimit } = await getRepos();
  const limit = await rateLimit.hit('admin-totp', user.id, TOTP_ATTEMPTS.windowSec, TOTP_ATTEMPTS.max);
  if (!limit.allowed) return fail('Terlalu banyak percobaan. Tunggu beberapa menit.');
  const state = await users.getTotp(user.id);
  if (!state?.enabled || !state.secretEnc) return fail('2FA belum aktif.');
  if (looksLikeTotp(code)) {
    const step = matchTotpStep(decryptField(state.secretEnc), code.replace(/\s/g, ''));
    if (step !== null && (await users.claimTotpStep(user.id, step))) return { ok: true };
  } else if (await users.useBackupCode(user.id, hashBackupCode(code))) {
    return { ok: true };
  }
  return fail('Kode salah atau sudah dipakai.');
}

export function confirmTotpEnrollment(blob: string, code: string) {
  return accountAct(async (user, actor) => {
    let secret: string;
    try {
      secret = decryptField(blob);
    } catch {
      return fail('Sesi pendaftaran tidak sah. Muat ulang halaman.');
    }
    const { users, rateLimit } = await getRepos();
    if ((await users.getTotp(user.id))?.enabled) return fail('2FA sudah aktif. Matikan atau atur ulang dulu.');
    if (!(await rateLimit.hit('admin-totp', user.id, TOTP_ATTEMPTS.windowSec, TOTP_ATTEMPTS.max)).allowed) {
      return fail('Terlalu banyak percobaan. Tunggu beberapa menit.');
    }
    const step = matchTotpStep(secret, code.replace(/\s/g, ''));
    if (step === null) return fail('Kode salah. Pastikan jam ponsel akurat lalu coba lagi.');
    const { codes, hashes } = newBackupCodes();
    await users.enableTotp(user.id, { secretEnc: encryptField(secret), backupHashes: hashes, step }, actor);
    return { ok: true, backupCodes: codes };
  });
}

export function regenerateBackupCodes(code: string) {
  return accountAct(async (user, actor) => {
    const check = await checkSecondFactor(user, code);
    if (!check.ok) return check;
    const { codes, hashes } = newBackupCodes();
    await (await getRepos()).users.replaceBackupCodes(user.id, hashes, actor);
    return { ok: true, backupCodes: codes };
  });
}

export function disableOwnTotp(code: string) {
  return accountAct(async (user, actor) => {
    if (mfaRequired(user.role)) return fail('Peran Anda wajib memakai 2FA.');
    const check = await checkSecondFactor(user, code);
    if (!check.ok) return check;
    await (await getRepos()).users.clearTotp(user.id, actor);
    return { ok: true };
  });
}

export function revokeOwnSessions() {
  return accountAct(async (user) => {
    const { sessions, audit } = await getRepos();
    await sessions.revokeAllForUser(user.id);
    await audit.log({ actorId: user.id, action: 'admin.sessions-revoked', entity: 'user', entityId: user.id });
    return { ok: true };
  });
}

/** Dipakai route login: penukaran kode 2FA untuk sesi yang menunggu. */
export async function verifyLoginSecondFactor(user: { id: string; role: AdminRole; name: string; email: string | null }, code: string) {
  return checkSecondFactor({ ...user, totpEnabled: true }, code);
}
