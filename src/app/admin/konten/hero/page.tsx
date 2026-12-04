import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData, getMediaLibrary } from '@/lib/dal/content';
import { HeroEditor } from './HeroEditor';

export const metadata: Metadata = { title: 'Hero beranda — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  const [data, library] = await Promise.all([getEditorData('home.hero'), getMediaLibrary()]);
  return <HeroEditor data={data} library={library} />;
}

export default function HeroPage() {
  return (
    <AdminPage title="Hero beranda" description="Slide besar di bagian atas Beranda. Maksimal 5.">
      <Editor />
    </AdminPage>
  );
}
