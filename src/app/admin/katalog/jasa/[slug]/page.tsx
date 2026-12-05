import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdminPage } from '@/components/admin/AdminPage';
import { getServicesAdmin } from '@/lib/dal/catalog';
import { getMediaLibrary } from '@/lib/dal/content';
import { ServiceForm } from '../ServiceForm';

export const metadata: Metadata = { title: 'Ubah jasa — Admin KSS', robots: { index: false, follow: false } };

async function Editor({ params }: { params: Promise<{ slug: string }> }) {
  const [{ rows, canEdit, reason }, library] = await Promise.all([getServicesAdmin(), getMediaLibrary()]);
  const { slug } = await params;
  const service = rows.find((row) => row.slug === slug);
  if (!service) notFound();
  return <ServiceForm key={slug} service={service} library={library} canEdit={canEdit} reason={reason} />;
}

export default function ServiceEditPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <AdminPage title="Ubah jasa">
      <Editor params={params} />
    </AdminPage>
  );
}
