import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData } from '@/lib/dal/content';
import { FaqEditor } from './FaqEditor';

export const metadata: Metadata = { title: 'FAQ — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  return <FaqEditor data={await getEditorData('site.faq')} />;
}

export default function Page() {
  return (
    <AdminPage title="FAQ" description="Pertanyaan yang sering diajukan.">
      <Editor />
    </AdminPage>
  );
}
