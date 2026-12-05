import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdminPage } from '@/components/admin/AdminPage';
import { getPackagesAdmin } from '@/lib/dal/catalog';
import { getMediaLibrary } from '@/lib/dal/content';
import { getPackageImage } from '@/lib/package-images';
import { PackageForm } from '../PackageForm';

export const metadata: Metadata = { title: 'Ubah paket — Admin KSS', robots: { index: false, follow: false } };

async function Editor({ params }: { params: Promise<{ slug: string }> }) {
  const [{ rows, canEdit, reason }, library] = await Promise.all([getPackagesAdmin(), getMediaLibrary()]);
  const { slug } = await params;
  const entry = rows.find((row) => row.base.slug === slug);
  if (!entry) notFound();
  return (
    <PackageForm key={slug} entry={entry} defaultImage={getPackageImage(slug)} library={library} canEdit={canEdit} reason={reason} />
  );
}

export default function PackageEditPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <AdminPage title="Ubah paket">
      <Editor params={params} />
    </AdminPage>
  );
}
