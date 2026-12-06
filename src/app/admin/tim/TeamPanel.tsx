'use client';

import React, { useActionState } from 'react';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import type { AdminMember, AdminRole } from '@/lib/data/repos/types';
import { inviteAction, memberAction, type TeamState } from './actions';

const ROLE_LABEL: Record<AdminRole, string> = { owner: 'Pemilik', staff: 'Staf', technician: 'Teknisi', viewer: 'Pembaca' };
const ROLE_HELP: Record<AdminRole, string> = {
  owner: 'Semua akses, tim, pengaturan bayar, audit',
  staff: 'Konten, pesanan, pembayaran, servis',
  technician: 'Tiket servis; pesanan hanya baca, kontak pelanggan disamarkan',
  viewer: 'Hanya membaca',
};
const ROLES = Object.keys(ROLE_LABEL) as AdminRole[];
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

function LinkBox({ state }: { state: TeamState }) {
  if (!state.link) return null;
  return (
    <div className="mt-3">
      <Field label={`Tautan untuk ${state.linkFor}`} readOnly value={state.link} onFocus={(event) => event.target.select()} />
    </div>
  );
}

function InviteForm() {
  const [state, action, pending] = useActionState(inviteAction, {} as TeamState);
  return (
    <section aria-label="Undang anggota" className="rounded-lg border border-line bg-white p-5">
      <h2 className="flex items-center gap-2 text-title text-ink">
        <UserPlus aria-hidden className="h-4 w-4" />
        Undang anggota
      </h2>
      <form action={action} className="mt-3 space-y-3">
        <FormMessage error={state.error} done={state.done} />
        <Field label="Nama" name="name" required maxLength={80} autoComplete="off" />
        <Field label="Email" name="email" type="email" required autoComplete="off" />
        <div>
          <label htmlFor="invite-role" className="kss-field-label block">
            Peran
          </label>
          <select id="invite-role" name="role" defaultValue="staff" className="kss-input h-11">
            {ROLES.map((value) => (
              <option key={value} value={value}>
                {ROLE_LABEL[value]} — {ROLE_HELP[value]}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton pending={pending}>Buat undangan</SubmitButton>
      </form>
      <LinkBox state={state} />
    </section>
  );
}

function MemberCard({ member, self }: { member: AdminMember; self: boolean }) {
  const [state, action, pending] = useActionState(memberAction, {} as TeamState);
  const off = member.status === 'disabled';
  const confirm = (message: string) => (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!window.confirm(message)) event.preventDefault();
  };
  return (
    <li className="rounded-lg border border-line bg-white p-4" data-member={member.email ?? member.id}>
      <form action={action} className="space-y-3">
        <input type="hidden" name="id" value={member.id} />
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-body font-semibold text-ink">
              {member.name} {self && <span className="text-meta font-normal text-ink-soft">(Anda)</span>}
            </p>
            <p className="text-body-sm text-ink-soft">{member.email}</p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-meta font-semibold">
            <span className="rounded-full bg-paper-deep px-2.5 py-1 text-ink">{ROLE_LABEL[member.role]}</span>
            <span className={`rounded-full px-2.5 py-1 ${off ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
              {off ? 'Nonaktif' : 'Aktif'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-paper-deep px-2.5 py-1 text-ink">
              <ShieldCheck aria-hidden className="h-3.5 w-3.5" />
              {member.totpEnabled ? '2FA aktif' : '2FA belum'}
            </span>
          </div>
        </div>
        <p className="text-meta text-ink-soft">
          {member.sessionCount} sesi aktif{member.lastSeenAt ? ` · terakhir ${dateFormat.format(member.lastSeenAt)}` : ''}
        </p>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor={`role-${member.id}`} className="kss-field-label block">
              Peran
            </label>
            <select id={`role-${member.id}`} name="role" defaultValue={member.role} className="kss-input h-10">
              {ROLES.map((value) => (
                <option key={value} value={value}>
                  {ROLE_LABEL[value]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" name="intent" value="role" disabled={pending} className="kss-btn-outline h-10">
            Simpan peran
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="submit" name="intent" value="reset" disabled={pending || off} className="kss-btn-outline h-10">
            Atur ulang sandi
          </button>
          <button type="submit" name="intent" value="revoke" disabled={pending} className="kss-btn-outline h-10" onClick={confirm(`Cabut semua sesi ${member.name}?`)}>
            Cabut sesi
          </button>
          {member.totpEnabled && (
            <button type="submit" name="intent" value="totp" disabled={pending} className="kss-btn-outline h-10" onClick={confirm(`Reset 2FA ${member.name}? Sesinya ikut dicabut.`)}>
              Reset 2FA
            </button>
          )}
          <button
            type="submit"
            name="intent"
            value={off ? 'enable' : 'disable'}
            disabled={pending}
            className="kss-btn-outline h-10"
            onClick={off ? undefined : confirm(`Nonaktifkan ${member.name}? Semua sesinya dicabut.`)}
          >
            {off ? 'Aktifkan' : 'Nonaktifkan'}
          </button>
        </div>
        <FormMessage error={state.error} done={state.done} />
      </form>
      <LinkBox state={state} />
    </li>
  );
}

export function TeamPanel({ members, selfId }: { members: AdminMember[]; selfId: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <ul className="space-y-3" aria-label="Anggota tim">
        {members.map((member) => (
          <MemberCard key={member.id} member={member} self={member.id === selfId} />
        ))}
      </ul>
      <InviteForm />
    </div>
  );
}