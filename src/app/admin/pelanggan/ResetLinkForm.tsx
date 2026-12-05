'use client';

import React, { useActionState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import { createResetLinkAction } from './actions';

export interface ResetLinkState {
  error?: string;
  name?: string;
  link?: string;
  waUrl?: string;
}

export function ResetLinkForm() {
  const [state, action, pending] = useActionState(createResetLinkAction, {} as ResetLinkState);
  return (
    <div className="max-w-md rounded-lg border border-line bg-white p-5">
      <form action={action} className="space-y-3">
        <FormMessage error={state.error} />
        <Field label="Nomor WhatsApp atau email pelanggan" name="identifier" required autoComplete="off" />
        <SubmitButton pending={pending}>Buat tautan atur sandi</SubmitButton>
      </form>
      {state.link && (
        <div className="mt-4 space-y-3">
          <Field label={`Tautan untuk ${state.name}`} readOnly value={state.link} onFocus={(event) => event.target.select()} />
          {state.waUrl && (
            <a href={state.waUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-wa">
              <MessageCircle aria-hidden className="h-4 w-4" />
              Kirim lewat WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  );
}
