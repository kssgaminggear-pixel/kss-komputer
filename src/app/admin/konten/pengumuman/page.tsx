import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData } from '@/lib/dal/content';
import { AnnouncementEditor } from './AnnouncementEditor';

export const metadata: Metadata = { title: 'Pengumuman — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  return <AnnouncementEditor data={await getEditorData('site.announcement')} />;
}

export default function AnnouncementPage() {
  return (
    <AdminPage title="Pengumuman" description="Pita tipis di paling atas situs. Pengunjung bisa menutupnya.">
      <Editor />
    </AdminPage>
  );
}
