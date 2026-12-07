'use server';

import { redirect } from 'next/navigation';
import { requestMeta } from '@/app/akun/request';
import type { FormState } from '@/components/account/types';
import { acceptPublicQuote, rejectPublicQuote } from '@/lib/dal/quotes';

const field = (form: FormData, name: string) => String(form.get(name) ?? '');

/** Setujui menjadi pesanan; pelanggan masuk diarahkan ke pesanannya, tanpa akun diberi kode pesanan. */
export async function acceptQuoteAction(_state: FormState, form: FormData): Promise<FormState> {
  const { ip } = await requestMeta();
  const result = await acceptPublicQuote(field(form, 'code'), { ip });
  if (!result.ok) return { error: result.error };
  if (result.signedIn) redirect(`/akun/pesanan/${result.orderCode}`);
  return { done: `Penawaran disetujui. Nomor pesanan Anda ${result.orderCode}. Kami akan menghubungi Anda untuk pembayaran.` };
}

export async function rejectQuoteAction(_state: FormState, form: FormData): Promise<FormState> {
  const { ip } = await requestMeta();
  const result = await rejectPublicQuote(field(form, 'code'), { ip });
  if (!result.ok) return { error: result.error };
  return { done: 'Penawaran ditolak.' };
}
