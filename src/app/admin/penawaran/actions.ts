'use server';

/** Izin diperiksa ulang di DAL pada setiap aksi. */
import { refresh } from 'next/cache';
import type { FormState } from '@/components/account/types';
import { cancelQuoteAsAdmin, createQuoteAsAdmin, markQuoteSentAsAdmin } from '@/lib/dal/quotes';

export type CreateState = { error?: string; code?: string };

/** Formulir mengirim satu JSON; server memvalidasi ulang semuanya dan menghitung harga katalog sendiri. */
export async function createQuoteAction(payload: unknown): Promise<CreateState> {
  const result = await createQuoteAsAdmin(payload);
  return result.ok ? { code: result.code } : { error: result.error };
}

export async function quoteAction(_state: FormState, form: FormData): Promise<FormState> {
  const code = String(form.get('code') ?? '');
  const intent = String(form.get('intent') ?? '');
  const result = intent === 'cancel' ? await cancelQuoteAsAdmin(code) : await markQuoteSentAsAdmin(code);
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: intent === 'cancel' ? 'Tautan dicabut.' : 'Ditandai terkirim.' };
}
