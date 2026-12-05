'use server';

/** Izin diperiksa ulang di DAL pada setiap aksi. */
import { refresh } from 'next/cache';
import type { FormState } from '@/components/account/types';
import type { Result } from '@/lib/dal/customer';
import { addOrderNoteAsAdmin, moveOrderAsAdmin, setShippingFeeAsAdmin, verifyTransfer } from '@/lib/dal/sales';

const field = (form: FormData, name: string) => String(form.get(name) ?? '');

function done(result: Result, message: string): FormState {
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: message };
}

export async function orderAction(_state: FormState, form: FormData): Promise<FormState> {
  const code = field(form, 'code');
  switch (field(form, 'intent')) {
    case 'move':
      return done(await moveOrderAsAdmin(code, field(form, 'to'), field(form, 'note')), 'Status diperbarui.');
    case 'shipping':
      return done(await setShippingFeeAsAdmin(code, field(form, 'fee')), 'Ongkir disimpan. Pesanan menunggu pembayaran.');
    case 'note':
      return done(await addOrderNoteAsAdmin(code, field(form, 'note')), 'Catatan disimpan.');
    default:
      return { error: 'Aksi tidak dikenal.' };
  }
}

export async function verifyAction(_state: FormState, form: FormData): Promise<FormState> {
  const approve = field(form, 'decision') === 'approve';
  return done(
    await verifyTransfer(field(form, 'paymentId'), approve, field(form, 'reason')),
    approve ? 'Pembayaran disetujui. Pesanan lunas.' : 'Bukti ditolak.'
  );
}
