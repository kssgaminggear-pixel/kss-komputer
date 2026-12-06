import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdminPage } from '@/components/admin/AdminPage';
import { POLICY_SLUGS, type PolicyKey, type PolicySlug } from '@/lib/content/types';
import { getEditorData } from '@/lib/dal/content';
import { PolicyEditor } from '../PolicyEditor';

export const metadata: Metadata = { title: 'Kebijakan — Admin KSS', robots: { index: false, follow: false } };

async function Editor({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(POLICY_SLUGS as readonly string[]).includes(slug)) notFound();
  const data = await getEditorData(`page.policy.${slug as PolicySlug}` as PolicyKey);
  return <PolicyEditor key={slug} slug={slug as PolicySlug} data={data} />;
}

export default function PolicyEditPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <AdminPage title="Halaman kebijakan" description="Tulis isi sendiri, pratinjau, lalu terbitkan. Kosong berarti belum terbit.">
      <Editor params={params} />
    </AdminPage>
  );
}
