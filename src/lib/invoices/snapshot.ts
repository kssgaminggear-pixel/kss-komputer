/** Isi invoice dibekukan saat terbit; perubahan pengaturan atau akun tidak mengubahnya. */
import type { BankAccount, InvoiceSettings } from '@/lib/content/types';
import type { InvoiceSnapshot, Order } from '@/lib/data/repos/types';

export function buildSnapshot(
  order: Order,
  seller: InvoiceSettings,
  bank: BankAccount | null,
  buyerName: string | null
): InvoiceSnapshot {
  return {
    seller,
    bank,
    buyer: { name: buyerName ?? order.address?.recipient ?? 'Pelanggan', address: order.address },
    // Satu baris per barang pesanan; paket tetap satu total tanpa rincian komponen.
    lines: order.items.map(({ name, qty, unitPriceIdr, lineTotalIdr }) => ({ name, qty, unitPriceIdr, lineTotalIdr })),
    subtotalIdr: order.subtotalIdr,
    shippingIdr: order.shippingIdr,
    // Total pesanan, bukan nominal transfer: kode unik tidak ikut.
    totalIdr: order.totalIdr,
    orderCode: order.code,
  };
}
