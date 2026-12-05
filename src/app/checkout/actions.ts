'use server';

/** Bisa dipanggil langsung lewat POST: sesi dibaca di sini, harga dan isi diperiksa di DAL. */
import { getCustomer } from '@/lib/dal/customer';
import { placeOrder, quoteCart, type PlaceOrderResult } from '@/lib/dal/orders';

export async function quoteCartAction(lines: unknown) {
  return quoteCart(lines);
}

export async function placeOrderAction(input: unknown): Promise<PlaceOrderResult> {
  const customer = await getCustomer();
  if (!customer) return { ok: false, error: 'Sesi habis. Masuk lagi.' };
  return placeOrder(customer.id, input);
}
