'use client';

import React, { useActionState } from 'react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import { useLabels } from '@/components/layout/SiteData';
import { stageLabel } from '@/lib/content/labels';
import { createTicketAction, ticketAction } from './actions';

const EMPTY: FormState = {};

function Area({ label, name, hint, required }: { label: string; name: string; hint?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={`area-${name}`} className="kss-field-label block">
        {label}
      </label>
      <textarea id={`area-${name}`} name={name} rows={3} required={required} maxLength={1000} className="kss-input h-auto w-full py-2" />
      {hint && <p className="mt-1 text-meta text-ink-soft">{hint}</p>}
    </div>
  );
}

export function NewTicketForm({ canLink }: { canLink: boolean }) {
  const [state, action, pending] = useActionState(createTicketAction, EMPTY);
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama pelanggan" name="name" required maxLength={80} defaultValue={v.name} />
        <Field label="Nomor WhatsApp" name="phoneWa" type="tel" required inputMode="tel" placeholder="0812xxxxxxxx" defaultValue={v.phoneWa} />
        <Field label="Perangkat" name="device" required maxLength={160} placeholder="Laptop ASUS, PC rakitan" defaultValue={v.device} />
        <Field label="Estimasi biaya (rupiah, boleh kosong)" name="estimate" inputMode="numeric" defaultValue={v.estimate} />
      </div>
      <Area label="Keluhan" name="complaint" required />
      {canLink && (
        <label className="flex items-start gap-2 text-body-sm text-ink">
          <input type="checkbox" name="linkAccount" className="mt-1" />
          <span>Tautkan ke akun pelanggan dengan nomor ini, bila ada. Centang hanya bila Anda yakin nomornya milik pemilik akun.</span>
        </label>
      )}
      <FormMessage error={state.error} />
      <SubmitButton pending={pending} className="kss-btn-primary h-11">
        Buat tiket
      </SubmitButton>
    </form>
  );
}

export function AdvanceForm({ code, options }: { code: string; options: string[] }) {
  const [state, action, pending] = useActionState(ticketAction, EMPTY);
  const labels = useLabels();
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="intent" value="advance" />
      <div>
        <label htmlFor="advance-stage" className="kss-field-label block">
          Pindah ke tahap
        </label>
        <select id="advance-stage" name="stage" className="kss-input h-11 w-full">
          {options.map((stage) => (
            <option key={stage} value={stage}>
              {stageLabel(labels, stage)}
            </option>
          ))}
        </select>
      </div>
      <Field label="Catatan untuk pelanggan (tampil di Cek pesanan)" name="notePublic" maxLength={500} />
      <Field label="Catatan internal" name="noteInternal" maxLength={500} />
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending}>Perbarui tahap</SubmitButton>
    </form>
  );
}

export function TicketNoteForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(ticketAction, EMPTY);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="intent" value="note" />
      <Field label="Catatan untuk pelanggan" name="notePublic" maxLength={500} />
      <Field label="Catatan internal" name="noteInternal" maxLength={500} />
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending} className="kss-btn-outline h-10">
        Simpan catatan
      </SubmitButton>
    </form>
  );
}
