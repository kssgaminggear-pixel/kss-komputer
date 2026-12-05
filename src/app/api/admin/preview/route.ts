import { draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { can, getAdmin } from '@/lib/dal/admin';

/** Tujuan tertutup supaya rute ini tidak bisa dipakai mengalihkan ke situs lain. */
const TARGETS = ['/', '/toko', '/jasa', '/paket-rakitan', '/tentang-kami'];

export async function GET(request: Request) {
  const user = await getAdmin();
  if (!user || !can(user, 'content.read')) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const requested = new URL(request.url).searchParams.get('to') ?? '/';
  const target = TARGETS.includes(requested) ? requested : '/';
  (await draftMode()).enable();
  // Location relatif: host mengikuti alamat yang dipakai admin.
  return new Response(null, { status: 307, headers: { Location: target, 'Cache-Control': 'no-store' } });
}
