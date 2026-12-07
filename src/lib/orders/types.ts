/** Bentuk data keranjang dan checkout yang boleh dipakai di browser. */
export type CartKind = 'produk' | 'paket' | 'jasa';

/** Yang dikirim ke server saat checkout. Harga tidak pernah ikut. */
export interface CartRef {
  kind: CartKind;
  id: string;
  qty: number;
}

/** Baris dengan harga hasil hitung server. */
export interface QuoteLine extends CartRef {
  name: string;
  image: string | null;
  unitPriceIdr: number;
  lineTotalIdr: number;
}

export interface CartIssue {
  kind: CartKind;
  id: string;
  reason: string;
}

export interface CartQuote {
  lines: QuoteLine[];
  issues: CartIssue[];
  subtotalIdr: number;
}

export type PaymentMethodId = 'simulator' | 'manual' | 'midtrans' | 'xendit';

export interface PaymentMethod {
  id: PaymentMethodId;
  label: string;
}

export const MAX_QTY = 99;
export const MAX_LINES = 30;
export const MAX_PROOF_BYTES = 4 * 1024 * 1024;
