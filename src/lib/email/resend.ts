import 'server-only';
import type { EmailMessage } from './index';

/** Kirim lewat REST Resend tanpa dependensi. */
export async function sendWithResend(message: EmailMessage): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [message.to], subject: message.subject, text: message.text }),
    signal: AbortSignal.timeout(10_000),
  });
  // Isi pesan memuat tautan rahasia, jadi hanya status yang dicatat.
  if (!response.ok) throw new Error(`Resend menolak (${response.status}).`);
}
