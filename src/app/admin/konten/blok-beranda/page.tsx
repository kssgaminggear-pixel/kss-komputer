import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getContent } from '@/lib/content/get';
import { getEditorData } from '@/lib/dal/content';
import { BlocksEditor } from './BlocksEditor';

export const metadata: Metadata = { title: 'Blok beranda — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  const [data, contact] = await Promise.all([getEditorData('home.blocks'), getContent('site.contact')]);
  return <BlocksEditor data={data} contact={contact} />;
}

export default function Page() {
  return (
    <AdminPage title="Blok beranda" description="Info toko di bawah hero dan langkah alur pengerjaan. Urutan bagian ada di Susunan beranda.">
      <Editor />
    </AdminPage>
  );
}
