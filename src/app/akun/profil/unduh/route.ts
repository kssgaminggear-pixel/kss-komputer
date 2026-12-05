import { NextResponse } from 'next/server';
import { accountsEnabled } from '@/lib/auth/accounts-enabled';
import { exportMyData } from '@/lib/dal/customer';

/** Unduhan data pribadi milik sesi yang sedang masuk; tidak menerima id dari klien. */
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  if (!accountsEnabled()) return NextResponse.json({ error: 'NOT_ACTIVE' }, { status: 404, headers });
  const result = await exportMyData();
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 401, headers });
  return new NextResponse(JSON.stringify(result.data, null, 2), {
    headers: {
      ...headers,
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="data-akun-kss.json"',
    },
  });
}
