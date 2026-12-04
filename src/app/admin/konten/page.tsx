import type { Metadata } from 'next';
import { connection } from 'next/server';
import { AdminPage } from '@/components/admin/AdminPage';
import { ContentCards } from '../ContentCards';
import { requireContentReader } from '@/lib/dal/content';

export const metadata: Metadata = { title: 'Konten — Admin KSS', robots: { index: false, follow: false } };

async function Hub() {
  await requireContentReader();
  await connection();
  return <ContentCards />;
}

export default function ContentHubPage() {
  return (
    <AdminPage title="Konten" description="Ubah, pratinjau, lalu terbitkan. Situs publik berubah setelah diterbitkan.">
      <Hub />
    </AdminPage>
  );
}
