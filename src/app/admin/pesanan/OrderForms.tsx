'use client';

import React, { useActionState } from 'react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import { orderAction, verifyAction } from './actions';

const EMPTY: FormState = {};

export function ShippingForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(orderAction, EMPTY);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="intent" value="shipping" />
      <Field label="Ongkir (rupiah)" name="fee" inputMode="numeric" required />
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending}>Simpan ongkir</SubmitButton>
    </form>
  );
}

export function StatusForm({ code, options }: { code: string; options: [value: string, label: string][] }) {
  const [state, action, pending] = useActionState(orderAction, EMPTY);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="intent" value="move" />
      <Field label="Alasan atau catatan (internal)" name="note" maxLength={300} />
      <FormMessage error={state.error} done={state.done} />
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <button key={value} type="submit" name="to" value={value} disabled={pending} className="kss-btn-outline h-10">
            {label}
          </button>
        ))}
      </div>
    </form>
  );
}

export function NoteForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(orderAction, EMPTY);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="intent" value="note" />
      <Field label="Catatan internal" name="note" required maxLength={500} />
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending} className="kss-btn-outline h-10">
        Simpan catatan
      </SubmitButton>
    </form>
  );
}

export function VerifyForm({ paymentId }: { paymentId: string }) {
  const [state, action, pending] = useActionState(verifyAction, EMPTY);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="paymentId" value={paymentId} />
      <Field label="Alasan bila ditolak (dibaca pelanggan)" name="reason" maxLength={300} />
      <FormMessage error={state.error} done={state.done} />
      <div className="flex gap-2">
        <button type="submit" name="decision" value="approve" disabled={pending} className="kss-btn-dark h-10 flex-1">
          Setujui
        </button>
        <button type="submit" name="decision" value="reject" disabled={pending} className="kss-btn-outline h-10 flex-1">
          Tolak
        </button>
      </div>
    </form>
  );
}
