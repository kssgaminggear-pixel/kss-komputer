'use server';

import { requestMeta } from '@/app/akun/request';
import { createBookingTicket } from '@/lib/dal/tickets';

export interface BookingResult {
  /** `false` = tidak tersimpan (penyimpanan mati, isian kurang, atau terlalu sering); WhatsApp tetap jalur utama. */
  saved: boolean;
  code?: string;
  last4?: string;
  error?: string;
}

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');

/** Server Action bisa dipanggil langsung lewat POST: semua pemeriksaan ada di DAL. */
export async function saveBookingAction(input: {
  name: string;
  phoneWa: string;
  device: string;
  complaint: string;
  service: string;
}): Promise<BookingResult> {
  const result = await createBookingTicket(
    {
      name: text(input.name, 120),
      phoneWa: text(input.phoneWa, 30),
      device: text(input.device, 80),
      complaint: text(input.complaint, 1100),
      service: text(input.service, 100),
    },
    (await requestMeta()).ip
  );
  return result.ok ? { saved: true, code: result.code, last4: result.last4 } : { saved: false, error: result.error };
}
