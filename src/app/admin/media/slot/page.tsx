import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData, getMediaLibrary } from '@/lib/dal/content';
import { SlotEditor } from './SlotEditor';

export const metadata: Metadata = { title: 'Slot gambar — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  const [data, library] = await Promise.all([getEditorData('site.slots'), getMediaLibrary()]);
  return <SlotEditor data={data} library={library} />;
}

export default function Page() {
  return (
    <AdminPage title="Slot gambar" description="Gambar bawaan di hero, halaman Jasa, dan alur pengerjaan. Pilih dari pustaka untuk menggantinya.">
      <Editor />
    </AdminPage>
  );
}
