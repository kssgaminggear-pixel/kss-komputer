import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { OrderStatusPill } from '@/app/akun/_components/OrderList';
import { getContent } from '@/lib/content/get';
import { orderLabel } from '@/lib/content/labels';
import { AdminPage } from '@/components/admin/AdminPage';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { LineThumb } from '@/components/cart/CartLines';
import { Price } from '@/components/ui/Price';
import { invoiceForAdminOrder } from '@/lib/dal/invoices';
import { getOrderForAdmin, requireSales, salesStored } from '@/lib/dal/sales';
import { invoiceSlug } from '@/lib/invoices/numbering';
import { IssueInvoiceForm } from '../../invoice/InvoiceForms';
import { NoteForm, ShippingForm, StatusForm, VerifyForm } from '../OrderForms';

export const metadata: Metadata = { title: 'Detail pesanan — Admin KSS', robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }> };

const dateTime = (date: Date) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(date);

const PAYMENT_LABEL = {
  pending: 'Menunggu',
  review: 'Perlu diperiksa',
  paid: 'Lunas',
  failed: 'Gagal atau ditolak',
  expired: 'Kedaluwarsa',
  refunded: 'Dikembalikan',
} as const;

const PANEL = 'rounded-lg border border-line bg-white p-4';

async function Detail({ params }: Props) {
  await requireSales();
  if (!salesStored()) return <StorageOffNotice reason="Penyimpanan belum aktif." />;
  const detail = await getOrderForAdmin((await params).code);
  if (!detail) notFound();
  const { order, payments, customer, canContact, canWrite, canVerify, next } = detail;
  const invoice = await invoiceForAdminOrder(order.code);
  const labels = await getContent('site.labels');
  const waText = `Halo ${customer.name}, pesanan ${order.code} di KSS Komputer: ${orderLabel(labels, order.status)}.`;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="kss-code text-title text-ink">{order.code}</h2>
          <span data-order-status={order.status}>
            <OrderStatusPill status={order.status} />
          </span>
          <span className="text-body-sm text-ink-soft">{order.fulfillment === 'pickup' ? 'Ambil di toko' : 'Dikirim'}</span>
        </div>

        <ul className={`divide-y divide-line ${PANEL} py-0`}>
          {order.items.map((item, index) => (
            <li key={index} className="flex items-center gap-3 py-3">
              <LineThumb src={item.image} kind={item.kind} />
              <span className="min-w-0 flex-1 text-body-sm font-semibold text-ink">{item.name}</span>
              <span className="kss-num text-body-sm text-ink-soft">{item.qty}x</span>
              <Price value={item.lineTotalIdr} className="text-body-sm text-ink" />
            </li>
          ))}
          {order.shippingIdr !== null && (
            <li className="flex justify-between py-3 text-body-sm">
              <span>Ongkir</span>
              <Price value={order.shippingIdr} />
            </li>
          )}
          <li className="flex items-baseline justify-between py-3 text-body-sm font-semibold">
            <span>Total</span>
            <Price value={order.totalIdr} className="text-title" />
          </li>
        </ul>

        <section aria-label="Pelanggan" className={`${PANEL} text-body-sm text-ink`}>
          <p className="font-semibold">{customer.name}</p>
          <p className="kss-num text-ink-soft">{[customer.phoneWa, customer.email].filter(Boolean).join(' · ')}</p>
          {order.address && (
            <p className="mt-2">
              {[order.address.recipient, order.address.phoneWa, order.address.line, order.address.city, order.address.postalCode]
                .filter(Boolean)
                .join(', ')}
            </p>
          )}
          {order.notes && <p className="mt-2 text-ink-soft">Catatan pembeli: {order.notes}</p>}
          {canContact && customer.phoneWa && (
            <a
              href={`https://wa.me/${customer.phoneWa}?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="kss-btn-wa mt-3 h-10"
            >
              <MessageCircle aria-hidden className="h-4 w-4" />
              Kabari lewat WhatsApp
            </a>
          )}
        </section>

        <section aria-label="Riwayat" className={PANEL}>
          <h3 className="text-body font-semibold text-ink">Riwayat</h3>
          <ol className="mt-2 space-y-1.5 text-body-sm text-ink-soft">
            {order.events.map((event, index) => (
              <li key={index} className="flex flex-wrap justify-between gap-2">
                <span>
                  {event.from === event.to ? 'Catatan' : orderLabel(labels, event.to)}
                  {event.note && `: ${event.note}`}
                </span>
                <span>{dateTime(event.createdAt)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <aside className="space-y-4">
        {canWrite && order.status === 'awaiting_shipping_quote' && (
          <section className={PANEL}>
            <ShippingForm code={order.code} />
          </section>
        )}
        {next.length > 0 && (
          <section aria-label="Ubah status" className={PANEL}>
            <StatusForm code={order.code} options={next.map((status) => [status, orderLabel(labels, status)])} />
          </section>
        )}
        {(invoice.number || invoice.canIssue) && (
          <section aria-label="Invoice" className={PANEL}>
            <h3 className="mb-2 text-body font-semibold text-ink">Invoice</h3>
            {invoice.number ? (
              <Link href={`/admin/invoice/${invoiceSlug(invoice.number)}`} className="kss-link kss-code text-body-sm">
                {invoice.number}
              </Link>
            ) : (
              <IssueInvoiceForm code={order.code} />
            )}
          </section>
        )}
        <section aria-label="Pembayaran" className={PANEL}>
          <h3 className="text-body font-semibold text-ink">Pembayaran</h3>
          {payments.length === 0 && <p className="mt-1 text-body-sm text-ink-soft">Belum ada.</p>}
          <ul className="mt-2 divide-y divide-line">
            {payments.map((payment) => (
              <li key={payment.id} className="space-y-2 py-3 text-body-sm">
                <p className="flex items-baseline justify-between gap-2">
                  <span>
                    {{ manual: 'Transfer', simulator: 'Simulator', midtrans: 'Midtrans', xendit: 'Xendit' }[payment.provider]} ·{PAYMENT_LABEL[payment.status]}
                  </span>
                  <Price value={payment.amountIdr} />
                </p>
                {payment.note && <p className="text-meta text-ink-soft">{payment.note}</p>}
                {payment.hasProof && canVerify && (
                  <a href={`/api/payments/proof/${payment.id}`} target="_blank" rel="noopener noreferrer" className="kss-link">
                    Lihat bukti transfer
                  </a>
                )}
                {payment.status === 'review' && canVerify && <VerifyForm paymentId={payment.id} />}
              </li>
            ))}
          </ul>
        </section>
        {canWrite && (
          <section className={PANEL}>
            <NoteForm code={order.code} />
          </section>
        )}
      </aside>
    </div>
  );
}

export default function AdminOrderPage(props: Props) {
  return (
    <AdminPage title="Detail pesanan">
      <Detail {...props} />
    </AdminPage>
  );
}
