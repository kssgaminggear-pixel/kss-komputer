import { SITE_URL } from './constants';
import { DEFAULT_LABELS, stageLabel } from './content/labels';
import type { SiteLabels } from './content/types';

/** Pesan WhatsApp untuk pelanggan; admin menekan kirim sendiri (tidak ada pengiriman otomatis). */
export function ticketWhatsAppUrl(input: {
  phone: string;
  name: string;
  code: string;
  stage: string;
  publicNote?: string | null;
  labels?: SiteLabels;
}): string {
  const label = stageLabel(input.labels ?? DEFAULT_LABELS, input.stage);
  const lines = [
    `Halo ${input.name.trim().split(/\s+/)[0]}, kabar servis di KSS Komputer.`,
    `Kode servis: ${input.code}`,
    `Status: ${label}`,
    ...(input.publicNote ? [`Catatan: ${input.publicNote}`] : []),
    `Cek kapan saja di ${SITE_URL}/cek-pesanan dengan kode di atas dan 4 digit akhir nomor WhatsApp Anda.`,
  ];
  return `https://wa.me/${input.phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}
