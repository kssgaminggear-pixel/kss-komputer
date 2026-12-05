'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { X, ShoppingBag, ExternalLink, MessageCircle } from 'lucide-react';
import { selectCartCount, selectCartTotal, useCartStore } from '@/store/useCartStore';
import { CartLines } from '@/components/cart/CartLines';
import { formatIDR } from '@/lib/format';
import { useContact } from '@/components/layout/SiteData';
import { useHydrated } from '@/lib/useHydrated';
import { PaymentInfo } from '@/components/payment/PaymentInfo';

/** `checkout` = pesanan dan bayar di situs aktif; tanpanya hanya WhatsApp dan Tokopedia. */
export function RetailCartDrawer({ checkout = false }: { checkout?: boolean }) {
  const contact = useContact();
  const isHydrated = useHydrated();
  const isOpen = useCartStore((state) => state.isOpen);
  const items = useCartStore((state) => state.items);
  const closeCart = useCartStore((state) => state.closeCart);
  const clearCart = useCartStore((state) => state.clearCart);
  const totalPrice = useCartStore(selectCartTotal);
  const totalCount = useCartStore(selectCartCount);
  const generateWhatsAppCheckoutUrl = useCartStore((state) => state.generateWhatsAppCheckoutUrl);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');

  // Fokus pindah ke tombol tutup saat panel dibuka, lalu kembali ke pemicunya.
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    return () => trigger?.focus();
  }, [isOpen]);

  const panel = useRef<HTMLDivElement>(null);

  // Tab berputar di dalam panel selama keranjang terbuka.
  useEffect(() => {
    if (!isOpen) return;
    const keepFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])'
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const outside = !panel.current.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || outside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || outside)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', keepFocus);
    return () => window.removeEventListener('keydown', keepFocus);
  }, [isOpen]);

  // Close with Esc key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        closeCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeCart]);

  if (!isHydrated || !isOpen) return null;

  const handleCheckoutWA = () => {
    if (items.length === 0) return;
    const url = generateWhatsAppCheckoutUrl(contact.whatsapp, customerName.trim() || undefined, notes.trim() || undefined);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 transition-opacity"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Keranjang toko"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <ShoppingBag aria-hidden className="h-5 w-5 text-ink" />
            <h2 className="text-sm font-bold text-zinc-900">
              Keranjang toko
            </h2>
            <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-meta font-semibold text-ink">
              {totalCount} item
            </span>
          </div>
          <button
            ref={closeButton}
            type="button"
            aria-label="Tutup keranjang"
            onClick={closeCart}
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700"
            title="Tutup (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Item List */}
        <div className="flex-1 overflow-y-auto px-4 py-2">
          {items.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-2 h-10 w-10 text-zinc-300" />
              <p className="text-xs font-medium text-zinc-500">
                Keranjang belanja eceran masih kosong
              </p>
              <p className="mt-1 text-meta text-zinc-500">
                Buka halaman Toko untuk menambahkan barang.
              </p>
            </div>
          ) : (
            <CartLines />
          )}
        </div>
        {/* Footer Checkout */}
        {items.length > 0 && (
          <div className="max-h-[65vh] overflow-y-auto border-t border-zinc-200 bg-zinc-50/70 p-4">
            <div className="mb-3 space-y-2">
              <input
                type="text"
                placeholder="Nama Anda (Opsional)"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-orange-600"
              />
              <input
                type="text"
                placeholder="Catatan pesanan / pertanyaan stok..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-orange-600"
              />
            </div>

            <div className="mb-3 flex items-baseline justify-between">
              <span className="text-xs font-medium text-zinc-500">Subtotal Belanja:</span>
              <span className="font-mono text-base font-bold text-zinc-900 tabular-nums">
                {formatIDR(totalPrice)}
              </span>
            </div>

            {checkout ? (
              <div className="mb-2 flex flex-col gap-2">
                <Link href="/checkout" onClick={closeCart} className="kss-btn-primary h-11 w-full">
                  Checkout
                </Link>
                <Link href="/keranjang" onClick={closeCart} className="kss-link text-center text-meta">
                  Lihat keranjang
                </Link>
              </div>
            ) : (
              <div className="mb-3">
                <PaymentInfo />
              </div>
            )}

            <div className="flex flex-col gap-2">
              <button
                onClick={handleCheckoutWA}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-zinc-900 hover:bg-zinc-700 px-4 py-2.5 text-xs font-bold text-white transition-colors shadow-xs"
              >
                <MessageCircle className="h-4 w-4" />
                Pesan via WhatsApp admin
              </button>

              <div className="flex gap-2">
                <a
                  href={contact.tokopediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-2 text-meta font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-emerald-700" />
                  Toko KSS di Tokopedia
                </a>
                <button
                  onClick={clearCart}
                  className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-meta font-medium text-zinc-500 hover:text-red-600"
                >
                  Kosongkan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
