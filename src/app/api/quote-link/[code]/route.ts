/** Dipakai Proxy untuk memberi status 404 pada tautan penawaran yang tidak berlaku. Tanpa isi. */
import { quoteLinkExists } from '@/lib/dal/quotes';

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const exists = await quoteLinkExists((await params).code);
  return new Response(null, { status: exists ? 204 : 404, headers: { 'cache-control': 'private, no-store' } });
}
