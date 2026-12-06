import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData } from '@/lib/dal/content';
import { FooterEditor } from './FooterEditor';

export const metadata: Metadata = { title: 'Footer — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  return <FooterEditor data={await getEditorData('site.footer')} />;
}

export default function Page() {
  return (
    <AdminPage title="Footer" description="Deskripsi, tautan, distributor, dan teks garansi di bagian bawah setiap halaman.">
      <Editor />
    </AdminPage>
  );
}
