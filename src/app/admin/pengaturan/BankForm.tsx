'use client';

import React, { useActionState } from 'react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import type { BankAccount } from '@/lib/content/types';
import { bankAction } from './actions';

export function BankForm({ bank }: { bank: BankAccount | null }) {
  const [state, action, pending] = useActionState(bankAction, {} as FormState);
  const value = (name: keyof BankAccount) => state.values?.[name] ?? bank?.[name] ?? '';
  return (
    <form action={action} className="space-y-3">
      <Field label="Nama bank" name="bank" required maxLength={60} defaultValue={value('bank')} />
      <Field label="Nomor rekening" name="number" required inputMode="numeric" maxLength={30} defaultValue={value('number')} />
      <Field label="Atas nama" name="holder" required maxLength={80} defaultValue={value('holder')} />
      <Field label="Catatan untuk pelanggan (opsional)" name="note" maxLength={200} defaultValue={value('note')} />
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending}>Simpan rekening</SubmitButton>
      {bank && (
        <button type="submit" name="intent" value="off" formNoValidate disabled={pending} className="kss-btn-outline h-10 w-full">
          Matikan transfer bank
        </button>
      )}
    </form>
  );
}
