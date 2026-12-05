'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MessageCircle, Store, Truck } from 'lucide-react';
import { Field, FormMessage, SubmitButton } from '@/components/account/fields';
import { KIND_LABEL, LineThumb } from '@/components/cart/CartLines';
import { useContact } from '@/components/layout/SiteData';
import { EmptyState } from '@/components/ui/EmptyState';
import { Price } from '@/components/ui/Price';
import type { CartQuote, CartRef } from '@/lib/orders/types';
import { useHydrated } from '@/lib/useHydrated';
import { cartKey, useCartStore, type CartItem } from '@/store/useCartStore';
import { placeOrderAction, quoteCartAction } from './actions';

type Fulfillment = 'pickup' | 'delivery';

// Hanya jenis, ID, dan jumlah yang dikirim ke server.
const toRefs = (items: CartItem[]): CartRef[] => items.map(({ kind, id, quantity }) => ({ kind, id, qty: quantity }));

export function CheckoutClient({ canPay, address }: { canPay: boolean; address: Record<string, string> }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const contact = useContact();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const removeItem = useCartStore((state) => state.removeItem);
  const whatsAppUrl = useCartStore((state) => state.generateWhatsAppCheckoutUrl);

  const [quote, setQuote] = useState<{ key: string; value: CartQuote } | null>(null);
  const [error, setError] = useState<string>();
  const [fulfillment, setFulfillment] = useState<Fulfillment>('pickup');
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  const key = JSON.stringify(toRefs(items));

  useEffect(() => {
    if (!hydrated || key === '[]') return;
    let stale = false;
    quoteCartAction(JSON.parse(key)).then((result) => {
      if (stale) return;
      if (result.ok) setQuote({ key, value: result.quote });
      else setError(result.error);
    });
    return () => {
      stale = true;
    };
  }, [hydrated, key]);

  const current = quote?.key === key ? quote.value : null;

  if (!hydrated || sent) {
    return <div role="status" className="h-64 animate-pulse rounded-lg bg-paper-deep text-transparent">Memuat</div>;
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title="Keranjang masih kosong"
        description="Tambahkan produk, paket, atau jasa dulu."
        action={
          <Link href="/toko" className="kss-btn-primary">
            <Store aria-hidden className="h-4 w-4" />
            Lihat Toko
          </Link>
        }
      />
    );
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!current) return;
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? '');
    startTransition(async () => {
      setError(undefined);
      const result = await placeOrderAction({
        lines: toRefs(items),
        fulfillment,
        address:
          fulfillment === 'delivery'
            ? Object.fromEntries(['recipient', 'phoneWa', 'line', 'city', 'postalCode'].map((name) => [name, read(name)]))
            : undefined,
        notes: read('notes'),
        expectedTotalIdr: current.subtotalIdr,
      });
      if (result.ok) {
        setSent(true);
        clearCart();
        router.push(`/akun/pesanan/${result.code}`);
        return;
      }
      setError(result.error);
      if (result.quote) setQuote({ key, value: result.quote });
    });
  };

  const names = new Map(items.map((item) => [cartKey(item), item.name]));

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <fieldset>
          <legend className="kss-field-label">Cara terima</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['pickup', 'Ambil di toko', Store],
                ['delivery', 'Dikirim', Truck],
              ] as const
            ).map(([value, label, Icon]) => (
              <label
                key={value}
                className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-md border bg-white px-3 text-body-sm font-semibold text-ink ${
                  fulfillment === value ? 'border-ink ring-1 ring-ink' : 'border-line'
                }`}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  checked={fulfillment === value}
                  onChange={() => setFulfillment(value)}
                  className="accent-ink"
                />
                <Icon aria-hidden className="h-4 w-4" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {fulfillment === 'delivery' && (
          <div className="grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-2">
            <p className="text-body-sm text-ink-soft sm:col-span-2">Ongkir diisi admin dulu, baru Anda membayar.</p>
            <Field label="Nama penerima" name="recipient" required maxLength={80} autoComplete="name" defaultValue={address.recipient} />
            <Field label="WhatsApp penerima" name="phoneWa" type="tel" required autoComplete="tel" defaultValue={address.phoneWa} />
            <div className="sm:col-span-2">
              <Field label="Alamat lengkap" name="line" required maxLength={200} autoComplete="street-address" defaultValue={address.line} />
            </div>
            <Field label="Kota" name="city" required maxLength={80} autoComplete="address-level2" defaultValue={address.city} />
            <Field label="Kode pos" name="postalCode" required inputMode="numeric" pattern="\d{5}" autoComplete="postal-code" defaultValue={address.postalCode} />
          </div>
        )}

        <Field label="Catatan (opsional)" name="notes" maxLength={500} />
      </div>

      <aside className="space-y-3 rounded-lg border border-line bg-white p-4 lg:sticky lg:top-24">
        {current ? (
          <>
            <ul className="divide-y divide-line">
              {current.lines.map((line) => (
                <li key={cartKey(line)} className="flex items-center gap-3 py-2">
                  <LineThumb src={line.image} kind={line.kind} />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-body-sm font-semibold text-ink">{line.name}</span>
                    <span className="text-meta text-ink-soft">
                      {line.qty}x{line.kind === 'paket' && ` · ${KIND_LABEL.paket}`}
                    </span>
                  </span>
                  <Price value={line.lineTotalIdr} className="text-body-sm text-ink" />
                </li>
              ))}
            </ul>
            {current.issues.map((issue) => (
              <p key={cartKey(issue)} className="flex flex-wrap items-center gap-2 rounded-sm border border-amber-700/30 bg-amber-50 px-3 py-2 text-body-sm text-amber-800">
                <span className="min-w-0 flex-1">
                  <strong>{names.get(cartKey(issue))}</strong>: {issue.reason}
                </span>
                <button type="button" onClick={() => removeItem(cartKey(issue))} className="kss-link">
                  Hapus
                </button>
              </p>
            ))}
            <p className="flex items-baseline justify-between border-t border-line pt-3 text-body-sm font-semibold text-ink">
              <span>{fulfillment === 'delivery' ? 'Subtotal (belum ongkir)' : 'Total'}</span>
              <span data-checkout-total>
                <Price value={current.subtotalIdr} className="text-title" />
              </span>
            </p>
          </>
        ) : (
          <div role="status" className="h-32 animate-pulse rounded-md bg-paper-deep text-transparent">Menghitung harga</div>
        )}

        <FormMessage error={error} />
        {canPay ? (
          <>
            <SubmitButton pending={pending || !current || current.issues.length > 0}>Buat pesanan</SubmitButton>
            <p className="text-meta text-ink-soft">Stok dikonfirmasi admin. Bayar maksimal 24 jam setelah pesanan siap dibayar.</p>
          </>
        ) : (
          <>
            <p className="text-body-sm text-ink-soft">Pembayaran di situs belum aktif. Pesan lewat WhatsApp.</p>
            <button
              type="button"
              onClick={() => window.open(whatsAppUrl(contact.whatsapp), '_blank', 'noopener,noreferrer')}
              className="kss-btn-wa h-11 w-full"
            >
              <MessageCircle aria-hidden className="h-4 w-4" />
              Pesan via WhatsApp admin
            </button>
          </>
        )}
      </aside>
    </form>
  );
}
