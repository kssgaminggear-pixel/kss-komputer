'use server';

/** Bisa dipanggil langsung lewat POST: sesi dibaca di sini, kepemilikan diperiksa di DAL. */
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormState } from '@/components/account/types';
import { getCustomer } from '@/lib/dal/customer';
import { cancelOrder, simulatePayment, startPayment } from '@/lib/dal/orders';
import { linkOrigin } from '../request';

const EXPIRED: FormState = { error: 'Sesi habis. Masuk lagi.' };
const field = (form: FormData, name: string) => String(form.get(name) ?? '');

export async function startPaymentAction(_state: FormState, form: FormData): Promise<FormState> {
  const customer = await getCustomer();
  if (!customer) return EXPIRED;
  const result = await startPayment(customer.id, field(form, 'code'), field(form, 'method'), { origin: await linkOrigin() });
  if (!result.ok) return { error: result.error };
  if (result.provider === 'simulator') redirect(`/bayar/simulator/${result.paymentId}`);
  // Alamat sudah diperiksa terhadap domain penyedia sebelum disimpan (adaptor.createCharge).
  if (result.redirectUrl) redirect(result.redirectUrl);
  refresh();
  return {};
}

export async function cancelOrderAction(_state: FormState, form: FormData): Promise<FormState> {
  const customer = await getCustomer();
  if (!customer) return EXPIRED;
  const result = await cancelOrder(customer.id, field(form, 'code'));
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: 'Pesanan dibatalkan.' };
}

export async function simulatePaymentAction(_state: FormState, form: FormData): Promise<FormState> {
  const customer = await getCustomer();
  if (!customer) return EXPIRED;
  const result = await simulatePayment(customer.id, field(form, 'paymentId'), field(form, 'outcome'));
  if (!result.ok) return { error: result.error };
  redirect(`/akun/pesanan/${result.code}`);
}
