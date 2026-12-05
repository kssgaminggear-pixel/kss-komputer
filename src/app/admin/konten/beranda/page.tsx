import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData } from '@/lib/dal/content';
import { LayoutEditor } from './LayoutEditor';

export const metadata: Metadata = { title: 'Susunan beranda — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  return <LayoutEditor data={await getEditorData('home.layout')} />;
}

export default function Page() {
  return (
    <AdminPage title="Susunan beranda" description="Urutkan dan sembunyikan bagian halaman depan.">
      <Editor />
    </AdminPage>
  );
}
