'use client';

import React, { useActionState } from 'react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import type { FormState } from '@/components/account/types';
import type { InvoiceSettings } from '@/lib/content/types';
import { invoiceSettingsAction } from './actions';

export function InvoiceSettingsForm({ settings }: { settings: InvoiceSettings }) {
  const [state, action, pending] = useActionState(invoiceSettingsAction, {} as FormState);
  const value = (name: 'sellerName' | 'sellerAddress' | 'npwp' | 'footerNote' | 'dueDays') =>
    state.values?.[name] ?? String(settings[name] ?? '');
  return (
    <form action={action} className="space-y-3">
      <Field label="Nama penjual" name="sellerName" maxLength={80} defaultValue={value('sellerName')} />
      <Field label="Alamat penjual" name="sellerAddress" maxLength={200} defaultValue={value('sellerAddress')} />
      <Field label="NPWP (opsional)" name="npwp" maxLength={30} defaultValue={value('npwp')} />
      <Field label="Catatan kaki invoice (opsional)" name="footerNote" maxLength={300} defaultValue={value('footerNote')} />
      <Field label="Jatuh tempo (hari)" name="dueDays" inputMode="numeric" maxLength={2} defaultValue={value('dueDays')} />
      <FormMessage error={state.error} done={state.done} />
      <SubmitButton pending={pending} className="kss-btn-dark h-11 w-full">
        Simpan pengaturan invoice
      </SubmitButton>
    </form>
  );
}
