import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData, getMediaLibrary } from '@/lib/dal/content';
import { AboutEditor } from './AboutEditor';

export const metadata: Metadata = { title: 'Tentang kami — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  const [data, library] = await Promise.all([getEditorData('page.about'), getMediaLibrary()]);
  return <AboutEditor data={data} library={library} />;
}

export default function Page() {
  return (
    <AdminPage title="Tentang kami" description="Bagian atas, cerita, standar kerja, area bengkel, dan tim teknisi.">
      <Editor />
    </AdminPage>
  );
}
