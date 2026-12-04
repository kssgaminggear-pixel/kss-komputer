import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { authorizeContentWrite, toLibraryItem } from '@/lib/dal/content';
import { getRepos } from '@/lib/data';
import { MAX_IMAGE_BYTES, MAX_IMAGE_EDGE, sniffImage } from '@/lib/media/sniff';
import { getMediaStorage } from '@/lib/media/storage';

const fail = (status: number, message: string) =>
  NextResponse.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });

/** Route Handler tidak punya pelindung CSRF bawaan seperti Server Action. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  return URL.canParse(origin) && new URL(origin).host === host;
}

export async function POST(request: Request) {
  const auth = await authorizeContentWrite();
  if (!auth.ok) return fail(auth.status, auth.error);
  if (!sameOrigin(request)) return fail(403, 'Asal permintaan ditolak.');
  const storage = getMediaStorage();
  if (!storage) return fail(503, 'Unggah belum aktif di server ini.');
  if (Number(request.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES + 64 * 1024) {
    return fail(413, 'Gambar terlalu besar (maksimal 4 MB).');
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  const alt = String(form?.get('alt') ?? '').trim().slice(0, 200);
  const origin = String(form?.get('origin') ?? '');
  if (!(file instanceof File)) return fail(400, 'Pilih berkas gambar.');
  if (!alt) return fail(400, 'Teks alternatif wajib diisi.');
  if (!['photo', 'ai', 'drawing'].includes(origin)) return fail(400, 'Pilih jenis gambar.');
  if (file.size > MAX_IMAGE_BYTES) return fail(413, 'Gambar terlalu besar (maksimal 4 MB).');

  const input = new Uint8Array(await file.arrayBuffer());
  if (!sniffImage(input)) return fail(415, 'Berkas bukan gambar JPEG, PNG, WebP, atau AVIF.');

  let output: { data: Buffer; info: { width: number; height: number } };
  try {
    const { default: sharp } = await import('sharp');
    // Dikodekan ulang: arah foto diluruskan dan metadata (termasuk lokasi) terbuang.
    output = await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(MAX_IMAGE_EDGE, MAX_IMAGE_EDGE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return fail(415, 'Gambar rusak atau terlalu besar untuk diolah.');
  }

  try {
    const saved = await storage.put({ bytes: output.data, mime: 'image/webp', name: randomUUID() });
    const asset = await (await getRepos()).media.create(
      {
        storage: storage.id,
        key: saved.key,
        url: saved.url,
        mime: 'image/webp',
        bytes: output.data.length,
        width: output.info.width,
        height: output.info.height,
        alt,
        kind: origin === 'photo' ? 'photo' : 'illustration',
        source: origin === 'ai' ? 'ai' : 'owner',
      },
      auth.actor
    );
    return NextResponse.json({ item: toLibraryItem(asset) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Unggah media gagal', error);
    return fail(500, 'Gambar gagal disimpan. Coba lagi.');
  }
}
