import 'server-only';
import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/constants';

export async function requestMeta(): Promise<{ ip: string; ua?: string }> {
  const list = await headers();
  const ip = list.get('x-forwarded-for')?.split(',')[0]?.trim() || list.get('x-real-ip') || 'unknown';
  return { ip, ua: list.get('user-agent') ?? undefined };
}

/** Alamat dasar tautan atur sandi. Di produksi tidak pernah diambil dari header permintaan. */
export async function linkOrigin(): Promise<string> {
  if (process.env.NODE_ENV !== 'production') return `http://${(await headers()).get('host') ?? 'localhost:3000'}`;
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return SITE_URL;
}
