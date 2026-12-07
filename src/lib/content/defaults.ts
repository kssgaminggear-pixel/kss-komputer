/**
 * Nilai awal footer, Tentang kami, dan kebijakan: salinan persis teks yang dulu tertulis di
 * komponen. Tidak ada klaim baru. Kebijakan sengaja kosong sampai pemilik menulis dan menerbitkan.
 */
import { STORE_WARRANTY_TEXT } from '@/lib/constants';
import type { AboutContent, FooterContent, HomeBlocks, PolicyPage, PolicySlug } from './types';

export const DEFAULT_FOOTER: FooterContent = {
  description: 'Pusat rakit PC dan jasa komputer. Paket siap pakai, upgrade terukur, dan jasa servis.',
  links: [
    { href: '/jasa', label: 'Layanan jasa & servis' },
    { href: '/konsultasi', label: 'Konsultasi budget' },
    { href: '/paket-rakitan', label: 'Paket PC siap pakai' },
    { href: '/cek-pesanan', label: 'Cek status servis' },
    { href: '/toko', label: 'Toko produk' },
    { href: '/tentang-kami', label: 'Tentang KSS Komputer' },
  ],
  distributors: [
    { name: 'PT Astrindo Senayasa', brands: 'ASUS, Intel, ASRock' },
    { name: 'PT EMD Pratama', brands: 'AMD, Sapphire' },
    { name: 'PT Nusantara Jaya Teknologi (NJT)', brands: 'Gigabyte, Kingston' },
    { name: 'PT WPG Indonesia', brands: 'Corsair, MSI, Lexar' },
    { name: 'PT Synnex Metrodata', brands: 'Samsung, HP, Dell' },
    { name: 'PT Cahaya Distribusi', brands: 'Thermalright, Tecware' },
  ],
  warranty: STORE_WARRANTY_TEXT,
  warrantyShort: 'Garansi distributor',
  payment: 'Pembayaran dikonfirmasi lewat WhatsApp.',
};

export const DEFAULT_ABOUT: AboutContent = {
  hero: {
    title: 'Kami merakit, menguji, dan merawat PC Anda',
    body: 'Bengkel rakit dan servis PC di Mangga Dua, Jakarta.',
  },
  story: { title: '', body: '' },
  standards: [
    {
      title: 'Standar perakitan',
      body: 'Routing kabel rapi dan pengecekan ulang setiap konektor sebelum unit dinyalakan.',
      slot: 'jasa.rakit-pc-cable-management-premium',
    },
    {
      title: 'Stress test & QC',
      body: 'Pengujian beban CPU/GPU, pemantauan suhu, dan verifikasi stabilitas sebelum unit diserahkan.',
      slot: 'jasa.service-troubleshoot-hardware',
    },
    {
      title: 'Garansi distributor',
      body: 'Garansi komponen mengikuti ketentuan distributor masing-masing produk.',
      slot: 'jasa.upgrade-tambah-ram',
    },
  ],
  areas: [
    { title: 'Meja perakitan', text: 'Area kerja untuk merakit dan menata kabel.', icon: 'wrench' },
    { title: 'Bench diagnosis', text: 'Pengecekan komponen, memori, dan storage.', icon: 'cpu' },
    { title: 'Stress test station', text: 'Uji beban dan pemantauan suhu sebelum QC.', icon: 'gauge' },
    { title: 'Packing & serah terima', text: 'Packing aman untuk pickup maupun ekspedisi.', icon: 'package' },
  ],
  team: [
    { role: 'Lead System Integrator', focus: 'Perakitan, BIOS tuning, dan validasi kompatibilitas komponen.' },
    { role: 'Hardware & Servicing Specialist', focus: 'Diagnosis kerusakan, repaste thermal, dan upgrade hardware.' },
    {
      role: 'QC & Cable Management',
      focus: 'Stress test, kerapian kabel, dan pemeriksaan akhir sebelum serah terima.',
    },
  ],
};

/** Hanya judul; isi kosong = halaman menampilkan "belum terbit". Teks hukum ditulis pemilik. */
export const POLICY_TITLES: Record<PolicySlug, string> = {
  syarat: 'Syarat dan ketentuan',
  privasi: 'Kebijakan privasi',
  garansi: 'Kebijakan garansi',
  retur: 'Kebijakan retur',
};

export const defaultPolicy = (slug: PolicySlug): PolicyPage => ({ title: POLICY_TITLES[slug], description: '', body: '' });

/** Blok beranda Info toko dan Alur pengerjaan, sama dengan teks yang dulu tertulis di komponennya. */
export const DEFAULT_HOME_BLOCKS: HomeBlocks = {
  trust: [
    { icon: 'map-pin', kind: 'address', title: '', detail: '' },
    { icon: 'clock', kind: 'hours', title: '', detail: '' },
    { icon: 'activity', kind: 'text', title: 'Stress test 24 jam', detail: 'Untuk PC rakitan' },
    { icon: 'shield-check', kind: 'text', title: 'Garansi distributor', detail: 'Sesuai ketentuan produk' },
  ],
  process: [
    { title: 'Konsultasi', detail: 'Cek kebutuhan, socket, RAM, dan daya.', slot: 'home.konsultasi' },
    { title: 'Rakit', detail: 'Perakitan dan penataan kabel yang rapi.', slot: 'jasa.rakit-pc-custom' },
    { title: 'Uji', detail: 'Stress test 24 jam, suhu dipantau.', slot: 'jasa.service-troubleshoot-hardware' },
    { title: 'Ambil / kirim', detail: 'Cek akhir, lalu diserahkan ke Anda.', slot: 'jasa.rakit-pc-cable-management-premium' },
  ],
};