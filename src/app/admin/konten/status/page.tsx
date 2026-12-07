import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData } from '@/lib/dal/content';
import { LabelsEditor } from './LabelsEditor';

export const metadata: Metadata = { title: 'Nama status — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  return <LabelsEditor data={await getEditorData('site.labels')} />;
}

export default function Page() {
  return (
    <AdminPage title="Nama status" description="Nama status pesanan dan tahap tracking servis yang dilihat pelanggan dan admin.">
      <Editor />
    </AdminPage>
  );
}
