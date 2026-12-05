'use client';

import React, { useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload } from 'lucide-react';
import { FormMessage, SubmitButton } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import { MAX_PROOF_BYTES, type PaymentMethod } from '@/lib/orders/types';
import { cancelOrderAction, startPaymentAction } from '../actions';

const EMPTY: FormState = {};

export function PayForm({ code, methods }: { code: string; methods: PaymentMethod[] }) {
  const [state, action, pending] = useActionState(startPaymentAction, EMPTY);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="code" value={code} />
      <fieldset className="space-y-2">
        <legend className="kss-field-label">Cara bayar</legend>
        {methods.map((method, index) => (
          <label key={method.id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-3 text-body-sm font-semibold text-ink">
            <input type="radio" name="method" value={method.id} defaultChecked={index === 0} className="accent-ink" />
            {method.label}
          </label>
        ))}
      </fieldset>
      <FormMessage error={state.error} />
      <SubmitButton pending={pending}>Bayar sekarang</SubmitButton>
    </form>
  );
}

export function ProofForm({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) return setError('Pilih foto bukti transfer.');
    if (file.size > MAX_PROOF_BYTES) return setError('Gambar terlalu besar (maksimal 4 MB).');
    setPending(true);
    setError(undefined);
    const response = await fetch(`/api/payments/proof/${paymentId}`, { method: 'POST', body: form }).catch(() => null);
    setPending(false);
    if (response?.ok) return router.refresh();
    const body = await response?.json().catch(() => null);
    setError(body?.message ?? 'Unggah gagal. Coba lagi.');
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className="kss-field-label block">Foto bukti transfer (maksimal 4 MB)</span>
        <input
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="block w-full text-body-sm text-ink-soft file:mr-3 file:h-10 file:rounded-full file:border file:border-line file:bg-white file:px-4 file:font-semibold file:text-ink"
        />
      </label>
      <FormMessage error={error} />
      <button type="submit" disabled={pending} className="kss-btn-primary h-11 w-full">
        <Upload aria-hidden className="h-4 w-4" />
        {pending ? 'Mengunggah' : 'Kirim bukti'}
      </button>
    </form>
  );
}

export function CancelForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(cancelOrderAction, EMPTY);
  return (
    <details className="text-body-sm">
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold text-ink-soft">Batalkan pesanan</summary>
      <form action={action} className="space-y-2">
        <input type="hidden" name="code" value={code} />
        <FormMessage error={state.error} />
        <SubmitButton pending={pending} className="kss-btn-outline h-10">
          Ya, batalkan
        </SubmitButton>
      </form>
    </details>
  );
}
