'use server';

import { refresh } from 'next/cache';
import { linkOrigin } from '@/app/akun/request';
import {
  ROLES,
  changeMemberRole,
  createMemberResetLink,
  inviteMember,
  resetMemberTotp,
  revokeMemberSessions,
  setMemberActive,
  type TeamResult,
} from '@/lib/dal/team';
import type { AdminRole } from '@/lib/data/repos/types';

export interface TeamState {
  error?: string;
  done?: string;
  /** Tautan sekali pakai yang ditampilkan sekali ke pemilik. */
  link?: string;
  linkFor?: string;
}

const read = (form: FormData, name: string) => String(form.get(name) ?? '').trim();
const role = (form: FormData): AdminRole => {
  const value = read(form, 'role');
  return ROLES.includes(value as AdminRole) ? (value as AdminRole) : 'viewer';
};

function outcome(result: TeamResult, done: string): TeamState {
  if (!result.ok) return { error: result.error };
  refresh();
  return { done };
}

/** Izin pemilik diperiksa ulang di DAL pada setiap aksi. */
export async function inviteAction(_state: TeamState, form: FormData): Promise<TeamState> {
  const result = await inviteMember({ name: read(form, 'name'), email: read(form, 'email'), role: role(form) }, await linkOrigin());
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: `Anggota ${result.name} dibuat. Kirim tautan ini; berlaku 72 jam dan sekali pakai.`, link: result.link, linkFor: result.name };
}

export async function memberAction(_state: TeamState, form: FormData): Promise<TeamState> {
  const id = read(form, 'id');
  switch (read(form, 'intent')) {
    case 'role':
      return outcome(await changeMemberRole(id, role(form)), 'Peran diperbarui.');
    case 'disable':
      return outcome(await setMemberActive(id, false), 'Akun dinonaktifkan dan semua sesinya dicabut.');
    case 'enable':
      return outcome(await setMemberActive(id, true), 'Akun diaktifkan lagi.');
    case 'revoke':
      return outcome(await revokeMemberSessions(id), 'Semua sesi anggota dicabut.');
    case 'totp':
      return outcome(await resetMemberTotp(id), '2FA direset. Anggota mendaftarkannya lagi saat masuk berikutnya.');
    case 'reset': {
      const result = await createMemberResetLink(id, await linkOrigin());
      if (!result.ok) return { error: result.error };
      return { done: 'Tautan atur ulang sandi dibuat. Berlaku 24 jam dan sekali pakai.', link: result.link, linkFor: result.name };
    }
    default:
      return { error: 'Aksi tidak dikenal.' };
  }
}