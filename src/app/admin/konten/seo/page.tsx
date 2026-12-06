import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData, getMediaLibrary } from '@/lib/dal/content';
import { SeoEditor } from './SeoEditor';

export const metadata: Metadata = { title: 'SEO — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  const [data, library] = await Promise.all([getEditorData('site.seo'), getMediaLibrary()]);
  return <SeoEditor data={data} library={library} />;
}

export default function Page() {
  return (
    <AdminPage title="SEO" description="Judul, deskripsi, dan gambar pratinjau tautan tiap halaman utama.">
      <Editor />
    </AdminPage>
  );
}
