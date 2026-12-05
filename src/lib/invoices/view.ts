/** Bentuk invoice yang boleh sampai ke tampilan: tanpa nomor telepon pembeli dan alasan batal. */
import type { Invoice } from '@/lib/data/repos/types';

export interface InvoiceView {
  number: string;
  status: Invoice['status'];
  issuedAt: Date;
  dueAt: Date;
  orderCode: string;
  seller: { name: string; address: string; npwp: string; footerNote: string };
  buyer: { name: string; address: string };
  lines: { name: string; qty: number; unitPriceIdr: number; lineTotalIdr: number }[];
  subtotalIdr: number;
  shippingIdr: number | null;
  totalIdr: number;
  /** Hanya untuk invoice yang belum lunas. */
  bank: { bank: string; number: string; holder: string } | null;
}

export function toInvoiceView({ number, status, issuedAt, dueAt, snapshot }: Invoice): InvoiceView {
  const { seller, buyer, bank } = snapshot;
  const address = buyer.address;
  return {
    number,
    status,
    issuedAt,
    dueAt,
    orderCode: snapshot.orderCode,
    seller: {
      name: seller.sellerName,
      address: seller.sellerAddress,
      npwp: seller.npwp ?? '',
      footerNote: seller.footerNote,
    },
    buyer: {
      name: buyer.name,
      address: address ? [address.line, address.city, address.postalCode].filter(Boolean).join(', ') : '',
    },
    lines: snapshot.lines.map(({ name, qty, unitPriceIdr, lineTotalIdr }) => ({ name, qty, unitPriceIdr, lineTotalIdr })),
    subtotalIdr: snapshot.subtotalIdr,
    shippingIdr: snapshot.shippingIdr,
    totalIdr: snapshot.totalIdr,
    bank: status === 'issued' && bank ? { bank: bank.bank, number: bank.number, holder: bank.holder } : null,
  };
}
