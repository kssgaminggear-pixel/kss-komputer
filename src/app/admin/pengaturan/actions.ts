'use server';

/** Hanya pemilik; diperiksa di DAL. */
import { refresh, updateTag } from 'next/cache';
import type { FormState } from '@/components/account/types';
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
