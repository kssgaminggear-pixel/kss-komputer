import React from 'react';
import { Price } from '@/components/ui/Price';
import { StatusPill } from '@/components/ui/StatusPill';
import { STORE_NAME } from '@/lib/constants';
import type { InvoiceView } from '@/lib/invoices/view';

const date = (value: Date) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(value);

export const INVOICE_STATUS = {
  issued: ['Belum dibayar', 'warn'],
  paid: ['Lunas', 'ok'],
  void: ['Dibatalkan', 'danger'],
} as const;

/** Lembar invoice, dipakai di layar dan cetak. Kolom penjual yang kosong tidak dicetak. */
export function InvoiceDocument({ invoice }: { invoice: InvoiceView }) {
  const [label, tone] = INVOICE_STATUS[invoice.status];
  const { seller, buyer, bank } = invoice;

  return (
    <article data-invoice aria-label={`Invoice ${invoice.number}`} className="rounded-lg border border-line bg-white p-5 text-body-sm text-ink sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
        <div className="min-w-0 max-w-[20rem]">
          <p className="font-display text-title font-extrabold">{seller.name || STORE_NAME}</p>
          {seller.address && <p className="text-ink-soft">{seller.address}</p>}
          {seller.npwp && (
            <p className="text-ink-soft">
              NPWP <span className="kss-num">{seller.npwp}</span>
            </p>
          )}
        </div>
        <div className="sm:text-right">
          <p className="kss-label text-ink-soft">Invoice</p>
          <p data-invoice-number className="kss-num text-body font-semibold">
            {invoice.number}
          </p>
          <p className="mt-1">
            <StatusPill tone={tone}>{label}</StatusPill>
          </p>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-4 py-4 sm:grid-cols-4">
        <div className="col-span-2">
          <dt className="kss-label text-ink-soft">Kepada</dt>
          <dd className="font-semibold">{buyer.name}</dd>
          {buyer.address && <dd className="text-ink-soft">{buyer.address}</dd>}
        </div>
        <div>
          <dt className="kss-label text-ink-soft">Tanggal</dt>
          <dd>{date(invoice.issuedAt)}</dd>
          {invoice.status === 'issued' && <dd className="text-ink-soft">Jatuh tempo {date(invoice.dueAt)}</dd>}
        </div>
        <div>
          <dt className="kss-label text-ink-soft">Pesanan</dt>
          <dd className="kss-num break-all">{invoice.orderCode}</dd>
        </div>
      </dl>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-y border-line text-left text-meta text-ink-soft">
            <th scope="col" className="py-2 pr-2 font-semibold">
              Barang
            </th>
            <th scope="col" className="w-12 py-2 text-right font-semibold">
              Qty
            </th>
            <th scope="col" className="py-2 pl-3 text-right font-semibold">
              Jumlah
            </th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((line, index) => (
            <tr key={index} className="border-b border-line align-top">
              <td className="py-2 pr-2">
                {line.name}
                {line.qty > 1 && (
                  <span className="block text-meta text-ink-soft">
                    <Price value={line.unitPriceIdr} /> per unit
                  </span>
                )}
              </td>
              <td className="kss-num py-2 text-right">{line.qty}</td>
              <td className="py-2 pl-3 text-right">
                <Price value={line.lineTotalIdr} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-3 max-w-xs space-y-1">
        {invoice.shippingIdr !== null && (
          <>
            <div className="flex justify-between gap-4">
              <dt>Subtotal</dt>
              <dd>
                <Price value={invoice.subtotalIdr} />
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Ongkir</dt>
              <dd>
                <Price value={invoice.shippingIdr} />
              </dd>
            </div>
          </>
        )}
        <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-2 font-semibold">
          <dt>Total</dt>
          <dd data-invoice-total>
            <Price value={invoice.totalIdr} className="text-title" />
          </dd>
        </div>
      </dl>

      {bank && (
        <p className="mt-4">
          Transfer ke {bank.bank} <span className="kss-num">{bank.number}</span> a.n. {bank.holder}.
        </p>
      )}
      {seller.footerNote && <p className="mt-6 whitespace-pre-line border-t border-line pt-3 text-ink-soft">{seller.footerNote}</p>}
    </article>
  );
}
