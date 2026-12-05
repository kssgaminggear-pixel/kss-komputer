'use client';

import React, { useActionState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import { issueAction, linkAction, voidAction, type LinkState } from './actions';

const EMPTY: FormState = {};

export function LinkForm({ number, hasLink, phone }: { number: string; hasLink: boolean; phone: string | null }) {
  const [state, action, pending] = useActionState(linkAction, {} as LinkState);
  // Hanya tampil di klien setelah aksi, jadi `window` tersedia.
  const url = state.token && hasLink ? `${window.location.origin}/invoice/${state.token}` : null;
  const waText = `Invoice ${number} dari KSS Komputer: ${url}`;

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="number" value={number} />
      <p className="text-meta text-ink-soft">
        {hasLink
          ? 'Tautan aktif. Alamatnya hanya tampil saat dibuat; membuat baru mematikan yang lama.'
          : 'Siapa pun yang memegang tautan bisa melihat invoice ini.'}
      </p>
      {url && (
        <>
          <input readOnly value={url} aria-label="Tautan publik" onFocus={(event) => event.target.select()} className="kss-input kss-num w-full" />
          <a
            href={`https://wa.me/${phone ?? ''}?text=${encodeURIComponent(waText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="kss-btn-wa h-10 w-full"
          >
            <MessageCircle aria-hidden className="h-4 w-4" />
            Kirim lewat WhatsApp
          </a>
        </>
      )}
      <FormMessage error={state.error} done={state.done} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="intent" value="create" disabled={pending} className="kss-btn-dark h-10">
          {hasLink ? 'Buat tautan baru' : 'Buat tautan'}
        </button>
        {hasLink && (
          <button type="submit" name="intent" value="revoke" disabled={pending} className="kss-btn-outline h-10">
            Cabut tautan
          </button>
        )}
      </div>
    </form>
  );
}

export function VoidForm({ number }: { number: string }) {
  const [state, action, pending] = useActionState(voidAction, EMPTY);
  return (
    <details className="text-body-sm">
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold text-ink-soft">Batalkan invoice</summary>
      <form action={action} className="space-y-2">
        <input type="hidden" name="number" value={number} />
        <p className="text-meta text-ink-soft">Nomor tetap tercatat. Pesanan ini tidak bisa diterbitkan invoice lagi.</p>
        <Field label="Alasan (internal)" name="reason" required maxLength={300} />
        <FormMessage error={state.error} done={state.done} />
        <SubmitButton pending={pending} className="kss-btn-outline h-10">
          Ya, batalkan
        </SubmitButton>
      </form>
    </details>
  );
}

export function IssueInvoiceForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(issueAction, EMPTY);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="code" value={code} />
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending} className="kss-btn-outline h-10">
        Terbitkan invoice
      </SubmitButton>
    </form>
  );
}
