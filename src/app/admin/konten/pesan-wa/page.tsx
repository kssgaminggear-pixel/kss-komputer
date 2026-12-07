import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData } from '@/lib/dal/content';
import { WaEditor } from './WaEditor';

export const metadata: Metadata = { title: 'Pesan WhatsApp — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  return <WaEditor data={await getEditorData('site.wa')} />;
}

export default function Page() {
  return (
    <AdminPage title="Pesan WhatsApp" description="Teks awal chat di semua tombol WhatsApp publik. Ubah sekali, dipakai di mana-mana.">
      <Editor />
    </AdminPage>
  );
}
