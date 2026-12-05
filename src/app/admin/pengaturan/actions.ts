'use server';

/** Hanya pemilik; diperiksa di DAL. */
import { refresh, updateTag } from 'next/cache';
import type { FormState } from '@/components/account/types';
import { saveInvoiceSettings } from '@/lib/dal/invoices';
import { saveBankAccount } from '@/lib/dal/sales';

export async function bankAction(_state: FormState, form: FormData): Promise<FormState> {
  const read = (name: string) => String(form.get(name) ?? '').trim();
  const off = form.get('intent') === 'off';
  const result = await saveBankAccount(
    off ? null : { bank: read('bank'), number: read('number'), holder: read('holder'), note: read('note') || undefined }
  );
  if (!result.ok) return { error: result.error, values: { bank: read('bank'), number: read('number'), holder: read('holder'), note: read('note') } };
  updateTag('content:payment.bank');
  refresh();
  return { done: off ? 'Transfer bank dimatikan.' : 'Rekening disimpan. Transfer bank aktif di checkout.' };
}

export async function invoiceSettingsAction(_state: FormState, form: FormData): Promise<FormState> {
  const read = (name: string) => String(form.get(name) ?? '').trim();
  const values = Object.fromEntries(['sellerName', 'sellerAddress', 'npwp', 'footerNote', 'dueDays'].map((name) => [name, read(name)]));
  const result = await saveInvoiceSettings({
    ...values,
    npwp: values.npwp || undefined,
    dueDays: values.dueDays ? Number(values.dueDays) : 0,
    isPkp: false,
  });
  if (!result.ok) return { error: result.error, values };
  updateTag('content:invoice.settings');
  refresh();
  return { done: 'Pengaturan invoice disimpan. Berlaku untuk invoice berikutnya.' };
}
