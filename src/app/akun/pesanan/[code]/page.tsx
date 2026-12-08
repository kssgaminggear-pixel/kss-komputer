import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle, ReceiptText } from 'lucide-react';
import { LineThumb } from '@/components/cart/CartLines';
import { Price } from '@/components/ui/Price';
import { getContent } from '@/lib/content/get';
import { orderLabel } from '@/lib/content/labels';
import { fillWa } from '@/lib/content/wa';
import { whatsappDisplay } from '@/lib/contact';
import { requireCustomer } from '@/lib/dal/customer';
import { customerInvoice } from '@/lib/dal/invoices';
import { customerOrder, type CustomerOrder } from '@/lib/dal/orders';
import { canCustomerCancel } from '@/lib/orders/transitions';
import { AccountPage } from '../../_components/AccountPage';
import { AccountTabs } from '../../_components/AccountTabs';
import { OrderStatusPill, orderDate } from '../../_components/OrderList';
import { CancelForm, PayForm, ProofForm } from './OrderActions';

type Props = { params: Promise<{ code: string }> };

const dateTime = (date: Date) =>
  `${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(date)} WIB`;

function PaymentPanel({ order, payment, methods, bank, whatsapp }: CustomerOrder & { whatsapp: string }) {
  if (order.status === 'awaiting_shipping_quote') {
    return <p className="text-body-sm text-ink-soft">Admin sedang menghitung ongkir. Total bayar muncul di sini.</p>;
  }
  if (order.status === 'payment_review') {
    return <p className="text-body-sm text-ink-soft">Bukti transfer sudah diterima dan sedang diperiksa admin.</p>;
  }
  if (order.status !== 'awaiting_payment') return null;

  const transfer = payment?.provider === 'manual' && payment.status === 'pending' ? payment : null;
  return (
    <div className="space-y-4">
      {payment?.status === 'failed' && payment.note && (
        <p role="alert" className="rounded-sm border border-red-700/25 bg-red-50 px-3 py-2 text-body-sm font-semibold text-red-700">
          Pembayaran sebelumnya ditolak: {payment.note}
        </p>
      )}
      {transfer && bank ? (
        <>
          <dl data-bank-instructions className="space-y-2 rounded-md bg-block-butter p-4 text-body-sm text-ink">
            <div>
              <dt className="kss-label text-ink-soft">Transfer tepat sebesar</dt>
              <dd data-transfer-amount>
                <Price value={transfer.amountIdr} className="text-2xl" />
              </dd>
              <dd className="text-meta text-ink-soft">
                Sudah termasuk kode unik <span className="kss-num">{transfer.amountIdr - order.totalIdr}</span> agar transfer Anda mudah dikenali.
              </dd>
            </div>
            <div>
              <dt className="kss-label text-ink-soft">{bank.bank}</dt>
              <dd className="kss-num select-all text-title">{bank.number}</dd>
              <dd>a.n. {bank.holder}</dd>
              {bank.note && <dd className="text-meta text-ink-soft">{bank.note}</dd>}
            </div>
            {transfer.expiresAt && <p className="text-meta">Bayar sebelum {dateTime(transfer.expiresAt)}.</p>}
          </dl>
          <ProofForm paymentId={transfer.id} />
          <p className="text-meta text-ink-soft">
            Cocokkan hanya dengan rekening di halaman ini. WhatsApp resmi toko: <span className="kss-num">{whatsappDisplay(whatsapp)}</span>.
          </p>
        </>
      ) : methods.length > 0 ? (
        <>
          {payment?.provider === 'simulator' && payment.status === 'pending' && (
            <a href={`/bayar/simulator/${payment.id}`} className="kss-link text-body-sm">
              Lanjutkan simulasi pembayaran
            </a>
          )}
          {(payment?.provider === 'midtrans' || payment?.provider === 'xendit') && payment.status === 'pending' && (
            <Link href={`/bayar/status/${payment.id}`} className="kss-link text-body-sm">
              Lanjutkan pembayaran online
            </Link>
          )}
          <PayForm code={order.code} methods={methods} />
        </>
      ) : (
        <p className="text-body-sm text-ink-soft">Pembayaran di situs belum aktif. Hubungi admin lewat WhatsApp.</p>
      )}
    </div>
  );
}

async function Detail({ params }: Props) {
  const { code } = await params;
  const customer = await requireCustomer('/akun/pesanan');
  const detail = await customerOrder(customer.id, code);
  if (!detail) notFound();
  const { order } = detail;
  const invoice = await customerInvoice(customer.id, order.code);
  const [{ whatsapp }, wa, labels] = await Promise.all([getContent('site.contact'), getContent('site.wa'), getContent('site.labels')]);
  const waUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(fillWa(wa.orderAsk, { kode: order.code }))}`;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="kss-code mb-4 text-h2 font-bold text-ink">{order.code}</h1>
      <AccountTabs current="/akun/pesanan" />
      <div className="mb-3 flex flex-wrap items-center gap-2 text-body-sm text-ink-soft">
        <span data-order-status={order.status}>
          <OrderStatusPill status={order.status} />
        </span>
        <span>{orderDate(order.createdAt)}</span>
        <span>{order.fulfillment === 'pickup' ? 'Ambil di toko' : 'Dikirim'}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-3">
          {/* Satu baris per barang, paket sebagai satu total: tanpa rincian harga komponen. */}
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {order.items.map((item, index) => (
              <li key={index} className="flex items-center gap-3 p-3">
                <LineThumb src={item.image} kind={item.kind} />
                <span className="min-w-0 flex-1 text-body-sm font-semibold text-ink">{item.name}</span>
                <span className="kss-num text-body-sm text-ink-soft">{item.qty}x</span>
                <Price value={item.lineTotalIdr} className="text-body-sm text-ink" />
              </li>
            ))}
          </ul>
          <dl className="space-y-1 rounded-lg border border-line bg-white p-4 text-body-sm text-ink">
            {order.shippingIdr !== null && (
              <div className="flex justify-between">
                <dt>Ongkir</dt>
                <dd>
                  <Price value={order.shippingIdr} />
                </dd>
              </div>
            )}
            <div className="flex items-baseline justify-between font-semibold">
              <dt>{order.status === 'awaiting_shipping_quote' ? 'Subtotal (belum ongkir)' : 'Total'}</dt>
              <dd>
                <Price value={order.totalIdr} className="text-title" />
              </dd>
            </div>
          </dl>
          {order.address && (
            <p className="text-meta text-ink-soft">
              Dikirim ke {order.address.recipient}, {order.address.line}, {order.address.city} {order.address.postalCode}
            </p>
          )}
          <details className="rounded-lg border border-line bg-white px-4">
            <summary className="min-h-12 cursor-pointer py-3 text-body-sm font-semibold text-ink">Riwayat status</summary>
            <ol className="space-y-1.5 pb-4 text-body-sm text-ink-soft">
              {order.events
                .filter((event) => event.from !== event.to)
                .map((event, index) => (
                  <li key={index} className="flex justify-between gap-3">
                    <span>{orderLabel(labels, event.to)}</span>
                    <span>{dateTime(event.createdAt)}</span>
                  </li>
                ))}
            </ol>
          </details>
        </div>

        <aside className="space-y-3 rounded-lg border border-line bg-white p-4">
          <PaymentPanel {...detail} whatsapp={whatsapp} />
          {invoice && (
            <Link href={`/akun/pesanan/${order.code}/invoice`} className="kss-btn-dark h-11 w-full">
              <ReceiptText aria-hidden className="h-4 w-4" />
              Lihat invoice
            </Link>
          )}
          <a href={waUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-wa h-11 w-full">
            <MessageCircle aria-hidden className="h-4 w-4" />
            Tanya admin
          </a>
          {canCustomerCancel(order.status) && <CancelForm code={order.code} />}
        </aside>
      </div>
    </div>
  );
}

export default function OrderDetailPage(props: Props) {
  return (
    <AccountPage>
      <Detail {...props} />
    </AccountPage>
  );
}
