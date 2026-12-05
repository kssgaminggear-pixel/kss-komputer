/** Adaptor email: aktif hanya bila kuncinya ada; di mode lokal ditulis ke berkas. */
import 'server-only';
import { getStorageStatus } from '@/lib/data/storage-status';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export type EmailChannel = 'resend' | 'outbox' | null;

export function emailChannel(env: Record<string, string | undefined> = process.env): EmailChannel {
  if (env.RESEND_API_KEY && env.EMAIL_FROM) return 'resend';
  return getStorageStatus(env).mode === 'local' ? 'outbox' : null;
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  const channel = emailChannel();
  if (channel === 'resend') await (await import('./resend')).sendWithResend(message);
  else if (channel === 'outbox') await (await import('./outbox')).writeToOutbox(message);
}
