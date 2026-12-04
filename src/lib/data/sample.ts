/**
 * Data contoh untuk dev dan mode demo (bertanda `is_sample`, tidak pernah untuk produksi).
 * Berupa SQL agar bisa dipakai driver demo maupun `scripts/db/seed.mjs`.
 * Tidak berisi akun yang bisa dipakai masuk.
 */
export const SAMPLE_STATEMENTS: string[] = [
  `insert into users (id, kind, name) values ('sample-customer', 'customer', 'Pelanggan Contoh')
   on conflict (id) do nothing`,
  `insert into orders (id, code, customer_id, status, fulfillment, subtotal_idr, total_idr, source, is_sample)
   values ('sample-order', 'KSS-CNTH-0001', 'sample-customer', 'awaiting_payment', 'pickup', 1000, 1000, 'web', true)
   on conflict (id) do nothing`,
  `insert into order_items (id, order_id, kind, name, unit_price_idr, qty, line_total_idr)
   values ('sample-order-item', 'sample-order', 'lain', 'Baris contoh', 1000, 1, 1000)
   on conflict (id) do nothing`,
];
