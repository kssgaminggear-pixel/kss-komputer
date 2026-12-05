import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData } from '@/lib/dal/content';
import { CopyEditor } from './CopyEditor';

export const metadata: Metadata = { title: 'Teks — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  return <CopyEditor data={await getEditorData('site.copy')} />;
}

export default function Page() {
  return (
    <AdminPage title="Teks" description="Judul bagian dan halaman.">
      <Editor />
    </AdminPage>
  );
}
