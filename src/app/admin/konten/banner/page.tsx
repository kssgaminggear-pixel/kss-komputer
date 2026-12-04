import type { Metadata } from 'next';
import { AdminPage } from '@/components/admin/AdminPage';
import { getEditorData, getMediaLibrary } from '@/lib/dal/content';
import { BannerEditor } from './BannerEditor';

export const metadata: Metadata = { title: 'Banner promo — Admin KSS', robots: { index: false, follow: false } };

async function Editor() {
  const [data, library] = await Promise.all([getEditorData('promo.banners'), getMediaLibrary()]);
  return <BannerEditor data={data} library={library} />;
}

export default function BannerPage() {
  return (
    <AdminPage title="Banner promo" description="Gambar promo di Beranda dan Toko. Maksimal 8; yang lewat jadwal tidak tampil.">
      <Editor />
    </AdminPage>
  );
}
