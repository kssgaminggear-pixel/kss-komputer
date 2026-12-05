import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData } from '@/lib/dal/content';
import { ContactEditor } from './ContactEditor';

export const metadata: Metadata = { title: 'Kontak — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  return <ContactEditor data={await getEditorData('site.contact')} />;
}

export default function Page() {
  return (
    <AdminPage title="Kontak" description="Nomor WhatsApp, alamat, jam, dan tautan yang dipakai seluruh situs.">
      <Editor />
    </AdminPage>
  );
}
