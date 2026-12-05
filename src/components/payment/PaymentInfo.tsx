'use client';

import React from 'react';
import { whatsappDisplay } from '@/lib/contact';
import { useContact } from '@/components/layout/SiteData';

/** Cara memesan, ditampilkan di dekat tombol pemesanan. */
export function PaymentInfo() {
  const contact = useContact();
  return (
    <div data-cara-pesan className="rounded-md border border-zinc-200 bg-white p-3 text-meta text-zinc-600">
      <p className="font-semibold text-zinc-900">Cara pesan: WhatsApp admin atau Tokopedia</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-4">
        <li>WhatsApp: admin mengonfirmasi stok, ongkos kirim, total akhir, dan cara pembayaran.</li>
        <li>Tokopedia: pesan dan bayar mengikuti proses di Tokopedia.</li>
      </ul>
      <p className="mt-2">
        WhatsApp resmi toko: <span className="kss-num select-all">{whatsappDisplay(contact.whatsapp)}</span>. Abaikan permintaan pembayaran
        dari nomor lain.
      </p>
    </div>
  );
}
