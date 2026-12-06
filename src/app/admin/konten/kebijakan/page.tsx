import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowRight } from 'lucide-react';
import { AdminPage } from '@/components/admin/AdminPage';
import { POLICY_SLUGS } from '@/lib/content/types';
import { requireContentReader } from '@/lib/dal/content';
import { getRepos } from '@/lib/data';

export const metadata: Metadata = { title: 'Kebijakan — Admin KSS', robots: { index: false, follow: false } };

async function List() {
  await requireContentReader();
  await connection();
  const { content } = await getRepos();
  const rows = await Promise.all(
    POLICY_SLUGS.map(async (slug) => {
      const key = `page.policy.${slug}` as const;
      const [page, state] = await Promise.all([content.get(key), content.state(key)]);
      return { slug, title: page.title, published: page.body.trim().length > 0, draft: state.hasDraft };
    })
  );
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {rows.map((row) => (
        <li key={row.slug}>
          <Link href={`/admin/konten/kebijakan/${row.slug}`} className="kss-card kss-card-hover group flex items-center justify-between gap-3 p-4">
            <span>
              <span className="block text-body font-semibold text-ink">{row.title}</span>
              <span className="mt-1 flex flex-wrap gap-1.5">
                <span className={`kss-tag ${row.published ? 'kss-tag-ok' : 'kss-tag-neutral'}`}>{row.published ? 'Terbit' : 'Belum terbit'}</span>
                {row.draft && <span className="kss-tag kss-tag-warn">Ada draf</span>}
              </span>
            </span>
            <ArrowRight aria-hidden className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function PolicyHubPage() {
  return (
    <AdminPage title="Kebijakan" description="Syarat, privasi, garansi, dan retur. Tidak ada teks bawaan: halaman tampil setelah Anda menulis dan menerbitkannya.">
      <List />
    </AdminPage>
  );
}
