/** Nama status bawaan. Sama dengan teks yang tampil sebelum bisa diedit. */
import type { OrderStatusKey, ServiceStageKey, SiteLabels } from './types';

export const DEFAULT_LABELS: SiteLabels = {
  orderStatus: {
    awaiting_shipping_quote: 'Menunggu ongkir',
    awaiting_payment: 'Menunggu pembayaran',
    payment_review: 'Pembayaran diperiksa',
    paid: 'Lunas',
    processing: 'Diproses',
    ready_for_pickup: 'Siap diambil',
    shipped: 'Dikirim',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
    expired: 'Kedaluwarsa',
    refunded: 'Dana dikembalikan',
  },
  serviceStage: {
    received: 'Diterima',
    diagnosis: 'Diagnosis',
    awaiting_approval: 'Menunggu persetujuan',
    repairing: 'Dikerjakan',
    testing: 'Pengujian',
    ready: 'Siap diambil',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
  },
};

export const orderLabel = (labels: SiteLabels, status: string): string =>
  labels.orderStatus[status as OrderStatusKey] ?? status;

export const stageLabel = (labels: SiteLabels, stage: string): string =>
  labels.serviceStage[stage as ServiceStageKey] ?? stage;
