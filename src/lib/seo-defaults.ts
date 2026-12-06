/**
 * Judul dan deskripsi meta bawaan tiap halaman. Dipakai halaman sebagai nilai cadangan dan
 * oleh editor SEO sebagai petunjuk; isi dari admin (`site.seo`) hanya menimpa bila diisi.
 */
import type { SeoPageId } from './content/types';

export interface SeoDefault {
  label: string;
  path: string;
  title: string;
  description: string;
}

export const SEO_DEFAULTS: Record<SeoPageId, SeoDefault> = {
  home: {
    label: 'Beranda dan bawaan situs',
    path: '/',
    title: 'Servis, Rakit & Upgrade PC di Mangga Dua Jakarta — KSS Komputer',
    description:
      'Jasa servis, rakit, cleaning, dan upgrade PC di Mangga Dua Jakarta. Paket PC siap pakai dengan satu harga total, plus toko komponen dan aksesori.',
  },
  'paket-rakitan': {
    label: 'Paket PC rakitan',
    path: '/paket-rakitan',
    title: 'Paket PC Rakitan Siap Pakai — KSS Komputer',
    description:
      'Paket PC rakitan KSS Komputer dengan satu harga total, sesuai paket yang dijual di Tokopedia. Sudah termasuk perakitan dan instalasi.',
  },
  toko: {
    label: 'Toko',
    path: '/toko',
    title: 'Toko KSS Komputer',
    description: 'Produk toko KSS Komputer di Tokopedia yang sudah terjual dan punya rating.',
  },
  jasa: {
    label: 'Jasa',
    path: '/jasa',
    title: 'Jasa Rakit, Servis & Maintenance PC — KSS Komputer',
    description:
      'Layanan rakit PC, servis, upgrade, instalasi ulang, dan maintenance oleh teknisi KSS Komputer di Mangga Dua, Jakarta. Booking via WhatsApp.',
  },
  'tentang-kami': {
    label: 'Tentang kami',
    path: '/tentang-kami',
    title: 'Tentang Kami — Bengkel Rakit & Servis PC KSS Komputer',
    description:
      'Profil KSS Komputer: bengkel rakit dan servis PC di Mangga Dua, Jakarta. Standar kerja, QC, lokasi, dan jam buka.',
  },
  konsultasi: {
    label: 'Konsultasi',
    path: '/konsultasi',
    title: 'Konsultasi Rakit & Servis PC Sesuai Budget — KSS Komputer',
    description:
      'Jawab empat pertanyaan: tujuan, budget, kebutuhan, dan preferensi. Lihat rekomendasi terdekat lalu kirim kebutuhan lewat WhatsApp.',
  },
};
