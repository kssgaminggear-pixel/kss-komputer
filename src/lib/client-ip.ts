/**
 * IP pengunjung untuk batas percobaan dan log.
 * Di Vercel `x-forwarded-for` ditulis ulang oleh platform. Saat hosting sendiri di
 * belakang Cloudflare Tunnel (`TRUSTED_PROXY=cloudflare`), header itu bisa diisi
 * pengunjung, jadi yang dipercaya hanya `cf-connecting-ip` dari Cloudflare.
 */
type HeaderSource = Pick<Headers, 'get'>;

export function clientIp(headers: HeaderSource, env: Record<string, string | undefined> = process.env): string {
  if (env.TRUSTED_PROXY === 'cloudflare') return headers.get('cf-connecting-ip')?.trim() || 'unknown';
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown';
}
