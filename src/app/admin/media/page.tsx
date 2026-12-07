import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminPage } from '@/components/admin/AdminPage';
import { getMediaLibrary } from '@/lib/dal/content';
import { MediaLibraryView } from './MediaLibraryView';

export const metadata: Metadata = { title: 'Media — Admin KSS', robots: { index: false, follow: false } };

async function Library() {
  return <MediaLibraryView library={await getMediaLibrary()} />;
}

export default function MediaPage() {
  return (
    <AdminPage title="Pustaka media" description="Unggah foto sekali, pakai di slide dan banner.">
      <nav aria-label="Bagian media" className="mb-4 flex flex-wrap gap-2">
        <span aria-current="page" className="kss-chip kss-chip-active h-10">
          Pustaka
        </span>
        <Link href="/admin/media/slot" className="kss-chip h-10">
          Slot gambar
        </Link>
      </nav>
      <Library />
    </AdminPage>
  );
}
