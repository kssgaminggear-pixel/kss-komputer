/** Menyajikan unggahan lokal. Di produksi (Blob atau mode off) rute ini selalu 404. */
import { getStorageStatus } from '@/lib/data/storage-status';
import { readLocalMedia } from '@/lib/media/storage/local';

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const { mode } = getStorageStatus();
  const file = mode === 'local' || mode === 'demo' ? await readLocalMedia(key.join('/')) : null;
  if (!file) return new Response('Tidak ditemukan', { status: 404 });
  return new Response(new Uint8Array(file), {
    headers: {
      'Content-Type': 'image/webp',
      // Nama berkas acak dan tidak pernah ditimpa.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
