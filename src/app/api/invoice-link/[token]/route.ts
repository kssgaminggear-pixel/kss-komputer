/** Dipakai Proxy untuk memberi status 404 pada tautan invoice yang tidak berlaku. Tanpa isi. */
import { invoiceLinkExists } from '@/lib/dal/invoices';

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const exists = await invoiceLinkExists((await params).token);
  return new Response(null, { status: exists ? 204 : 404, headers: { 'cache-control': 'private, no-store' } });
}
