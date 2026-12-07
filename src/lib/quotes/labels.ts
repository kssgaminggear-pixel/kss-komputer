import type { QuoteStatus } from '@/lib/data/repos/types';
import type { StatusTone } from '@/components/ui/StatusPill';

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  draft: 'Draf',
  sent: 'Terkirim',
  viewed: 'Dilihat',
  accepted: 'Disetujui',
  expired: 'Kedaluwarsa',
  rejected: 'Ditolak',
  cancelled: 'Dicabut',
};

export const QUOTE_STATUS_TONE: Record<QuoteStatus, StatusTone> = {
  draft: 'neutral',
  sent: 'accent',
  viewed: 'accent',
  accepted: 'ok',
  expired: 'warn',
  rejected: 'danger',
  cancelled: 'danger',
};

export const QUOTE_STATUSES = Object.keys(QUOTE_STATUS_LABEL) as QuoteStatus[];

export const KIND_LABEL = { paket: 'Paket', produk: 'Produk Toko', jasa: 'Jasa', lain: 'Biaya lain' } as const;
