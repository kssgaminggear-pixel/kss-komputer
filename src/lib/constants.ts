/**
 * Konstanta Global KSS Komputer
 * Single source of truth untuk identitas toko, kontak, dan konfigurasi statis.
 */
import { DEFAULT_LABELS } from './content/labels';

export const STORE_NAME = 'KSS Komputer';
export const STORE_TAGLINE = 'Jasa Rakit PC Custom & Service Komputer Profesional';
export const STORE_STREET = 'Mangga Dua Orion Dusit Lt 1 No 8';
export const STORE_AREA = 'Mangga Dua Orion Dusit, Jakarta';
export const STORE_ADDRESS = `${STORE_STREET}, Jakarta`;
export const STORE_OPERATIONAL_HOURS = 'Senin - Sabtu, 09:00 - 18:00 WIB';
export const STORE_WARRANTY_TEXT =
  'Garansi distributor, mengikuti ketentuan masing-masing produk.';

export const ADMIN_WHATSAPP = '6289675437066';
export const TECHNICIAN_WHATSAPP = '6289675437066';
export const TOKOPEDIA_STORE_URL = 'https://www.tokopedia.com/ksskomputer';
export const TOKOPEDIA_URL = TOKOPEDIA_STORE_URL;
export const SITE_URL = 'https://www.kssgo.com';

export const DEFAULT_ASSEMBLY_FEE = 150000;
export const DEFAULT_MARKUP_PERCENT = 12;

/** Tahap tiket servis, berurutan. Tahap hanya boleh maju; `cancelled` bisa dari tahap mana pun yang belum selesai. */
export const SERVICE_STAGES = ['received', 'diagnosis', 'awaiting_approval', 'repairing', 'testing', 'ready', 'completed'] as const;
export const SERVICE_CANCELLED_STAGE = 'cancelled';

/** Nama bawaan. Yang tampil di situs dibaca dari CMS (`site.labels`), lihat `content/labels.ts`. */
export const SERVICE_STAGE_LABELS: Record<string, string> = DEFAULT_LABELS.serviceStage;

export const SERVICE_DEVICE_TYPES = ['PC Desktop', 'Laptop', 'PC Warnet/Lab'] as const;

export const SERVICE_BOOKING_STATUS_LABELS: Record<string, string> = {
  pending: 'Menunggu Konfirmasi',
  confirmed: 'Terkonfirmasi',
  in_progress: 'Sedang Dikerjakan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};
