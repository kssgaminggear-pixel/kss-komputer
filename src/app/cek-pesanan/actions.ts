'use server';

/** Server Action bisa dipanggil langsung lewat POST: semua pemeriksaan ada di DAL. */
import { requestMeta } from '@/app/akun/request';
import { lookupTicket } from '@/lib/dal/tickets';

export interface TrackingResult {
  code: string;
  maskedName: string;
  device: string;
  stage: string;
  estimateIdr: number | null;
  events: { stage: string; note: string | null; at: string }[];
}

export interface TrackingState {
  error?: string;
  result?: TrackingResult;
  /** Kode yang diketik, agar isian tidak hilang. 4 digit sengaja tidak dikembalikan. */
  code?: string;
}

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};

export async function trackTicketAction(_state: TrackingState, form: FormData): Promise<TrackingState> {
  const code = text(form, 'code').trim().toUpperCase().slice(0, 20);
  const result = await lookupTicket(code, text(form, 'last4'), (await requestMeta()).ip);
  if (!result.ok) return { error: result.error, code };
  const { status } = result;
  return {
    code,
    result: {
      code: status.code,
      maskedName: status.maskedName,
      device: status.device,
      stage: status.stage,
      estimateIdr: status.estimateIdr,
      events: status.events.map((event) => ({ stage: event.stage, note: event.note, at: event.createdAt.toISOString() })),
    },
  };
}
