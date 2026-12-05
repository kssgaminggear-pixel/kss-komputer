import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { formatIDR, DEFAULT_WHATSAPP_PHONE } from '../lib/format';
import { PAYMENT_WA_LINE } from '../lib/payment';
import { MAX_QTY, type CartKind } from '../lib/orders/types';

/**
 * Keranjang terpadu: produk Toko, paket (hanya total), dan jasa yang punya harga.
 * Harga di sini hanya untuk tampilan; server menghitung ulang saat checkout.
 */
export interface CartInput {
  /** Kosong = produk Toko. */
  kind?: CartKind;
  /** ID produk, atau slug paket/jasa. */
  id: string;
  slug: string;
  name: string;
  unitPrice: number;
  image?: string;
  tokopediaUrl?: string;
}

export interface CartItem extends CartInput {
  kind: CartKind;
  quantity: number;
}

export const cartKey = (item: { kind?: CartKind; id: string }) => `${item.kind ?? 'produk'}:${item.id}`;

export interface CartState {
  items: CartItem[];
  isOpen: boolean;

  addItem: (item: CartInput, quantity?: number) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;

  generateWhatsAppCheckoutUrl: (phone?: string, customerName?: string, notes?: string) => string;
}

export const selectCartCount = (state: CartState) => state.items.reduce((sum, item) => sum + item.quantity, 0);

export const selectCartTotal = (state: CartState) =>
  state.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const STORAGE_KEY = 'kss-cart-v4';
const LEGACY_KEY = 'kss-retail-cart-storage-v3';

/** Isi keranjang eceran versi sebelumnya dipindahkan sekali sebagai produk. */
function migrateLegacyCart() {
  try {
    const old = window.localStorage.getItem(LEGACY_KEY);
    if (old && !window.localStorage.getItem(STORAGE_KEY)) {
      const items = (JSON.parse(old)?.state?.items ?? []).map((item: CartInput) => ({ ...item, kind: 'produk' }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { items }, version: 0 }));
    }
    // Versi yang lebih lama berisi data contoh, harga komponen, atau harga diskon.
    for (const key of [LEGACY_KEY, 'kss-retail-cart-storage-v2', 'kss-retail-cart-storage-v1', 'kss-cart-storage']) {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* penyimpanan browser diblokir atau isinya rusak */
  }
}

// Harus sebelum store dibuat, karena persist langsung membaca penyimpanan.
if (typeof window !== 'undefined') migrateLegacyCart();

const clamp = (quantity: number) => Math.min(MAX_QTY, Math.round(quantity));

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (input, quantity = 1) => {
        const added = Math.max(1, clamp(quantity));
        const key = cartKey(input);
        set((state) => {
          const existing = state.items.find((item) => cartKey(item) === key);
          const next: CartItem = {
            ...input,
            kind: input.kind ?? 'produk',
            quantity: clamp((existing?.quantity ?? 0) + added),
          };
          // Data diambil dari yang terbaru saat barang ditambahkan lagi.
          const items = existing
            ? state.items.map((item) => (item === existing ? next : item))
            : [...state.items, next];
          return { items, isOpen: true };
        });
      },

      removeItem: (key) => set((state) => ({ items: state.items.filter((item) => cartKey(item) !== key) })),

      updateQuantity: (key, quantity) => {
        const safe = clamp(quantity);
        set((state) => ({
          items:
            safe <= 0
              ? state.items.filter((item) => cartKey(item) !== key)
              : state.items.map((item) => (cartKey(item) === key ? { ...item, quantity: safe } : item)),
        }));
      },

      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      generateWhatsAppCheckoutUrl: (phone = DEFAULT_WHATSAPP_PHONE, customerName, notes) => {
        const cleanPhone = phone.replace(/[^0-9]/g, '');
        const items = get().items;
        const lines: string[] = [`*PESANAN TOKO — KSS KOMPUTER*`];

        if (customerName) lines.push(`*Nama pemesan:* ${customerName}`);

        lines.push(`\n*DAFTAR BARANG:*`);
        items.forEach((item, index) => {
          const label = item.kind === 'paket' ? ' (total paket)' : item.kind === 'jasa' ? ' (jasa, mulai)' : '';
          lines.push(
            `${index + 1}. *${item.name}*${label}\n   ${item.quantity}x @ ${formatIDR(item.unitPrice)} = *${formatIDR(item.unitPrice * item.quantity)}*${item.tokopediaUrl ? `\n   ${item.tokopediaUrl}` : ''}`
          );
        });

        lines.push(`\n*TOTAL:* ${formatIDR(selectCartTotal(get()))}`);
        if (notes) lines.push(`\n*Catatan:* ${notes}`);
        lines.push(`\n${PAYMENT_WA_LINE}`);
        lines.push(`Mohon konfirmasi harga terbaru, ketersediaan stok, dan ongkos kirim. Terima kasih!`);

        return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
      },
    }),
    {
      name: STORAGE_KEY,
      // Hanya isi keranjang yang disimpan; panel tidak boleh terbuka sendiri setelah muat ulang.
      partialize: (state) => ({ items: state.items }),
      merge: (persisted, current) => ({
        ...current,
        items: (persisted as Partial<CartState> | undefined)?.items ?? current.items,
      }),
      storage: createJSONStorage(() => (typeof window !== 'undefined' ? window.localStorage : memoryStorage)),
    }
  )
);
