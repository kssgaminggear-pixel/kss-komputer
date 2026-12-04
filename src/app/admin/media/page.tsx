import type { Metadata } from 'next';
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
      <Library />
    </AdminPage>
  );
}
