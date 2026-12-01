import React from 'react';
import { DEFAULT_WHATSAPP_DISPLAY } from '@/lib/format';

/** Cara memesan, ditampilkan di dekat tombol pemesanan. */
export function PaymentInfo() {
  return (
    <div data-cara-pesan className="rounded-md border border-zinc-200 bg-white p-3 text-meta text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
      <p className="font-semibold text-zinc-900 dark:text-zinc-100">Cara pesan: WhatsApp admin atau Tokopedia</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-4">
        <li>WhatsApp: admin mengonfirmasi stok, ongkos kirim, total akhir, dan cara pembayaran.</li>
        <li>Tokopedia: pesan dan bayar mengikuti proses di Tokopedia.</li>
      </ul>
      <p className="mt-2">
        WhatsApp resmi toko: <span className="kss-num select-all">{DEFAULT_WHATSAPP_DISPLAY}</span>. Abaikan permintaan pembayaran
        dari nomor lain.
      </p>
    </div>
  );
}
