/**
 * Bukti transfer. Tidak publik: unggah hanya oleh pemilik pesanan, baca hanya oleh
 * pemilik atau admin yang boleh memverifikasi. Selain itu 404, sama seperti tidak ada.
 */
import { NextResponse } from 'next/server';
import { getCustomer } from '@/lib/dal/customer';
import { paymentOf, uploadProof } from '@/lib/dal/orders';
import { readProofForAdmin } from '@/lib/dal/sales';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { getRepos } from '@/lib/data';
import { MAX_IMAGE_BYTES } from '@/lib/media/sniff';

type Context = { params: Promise<{ paymentId: string }> };

const NO_STORE = { 'Cache-Control': 'private, no-store' };
const fail = (status: number, message: string) => NextResponse.json({ message }, { status, headers: NO_STORE });

/** Route Handler tidak punya pelindung CSRF bawaan seperti Server Action. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  return URL.canParse(origin) && new URL(origin).host === host;
}

export async function POST(request: Request, { params }: Context) {
  const customer = await getCustomer();
  if (!customer) return fail(401, 'Sesi habis. Masuk lagi.');
  if (!sameOrigin(request)) return fail(403, 'Asal permintaan ditolak.');
  if (Number(request.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES + 64 * 1024) {
    return fail(413, 'Gambar terlalu besar (maksimal 4 MB).');
  }
  const file = (await request.formData().catch(() => null))?.get('file');
  if (!(file instanceof File)) return fail(400, 'Pilih foto bukti transfer.');
  const result = await uploadProof(customer.id, (await params).paymentId, new Uint8Array(await file.arrayBuffer()));
  return result.ok ? NextResponse.json({ ok: true }, { headers: NO_STORE }) : fail(400, result.error);
}

export async function GET(_request: Request, { params }: Context) {
  const { paymentId } = await params;
  const customer = await getCustomer();
  let proof = await readProofForAdmin(paymentId);
  if (!proof && customer && accountsEnabled() && (await paymentOf(customer.id, paymentId))) {
    proof = await (await getRepos()).payments.getProof(paymentId);
  }
  if (!proof) return new Response('Tidak ditemukan', { status: 404, headers: NO_STORE });
  return new Response(new Uint8Array(proof.data), {
    headers: { ...NO_STORE, 'Content-Type': proof.mime, 'Content-Disposition': 'inline' },
  });
}
