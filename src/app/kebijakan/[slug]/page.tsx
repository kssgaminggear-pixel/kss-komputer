import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PolicyBody } from '@/components/content/PolicyBody';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageShell } from '@/components/ui/PageShell';
import { getContent } from '@/lib/content/get';
import { POLICY_SLUGS, type PolicySlug } from '@/lib/content/types';

interface PolicyPageProps {
  params: Promise<{ slug: string }>;
}

const isPolicySlug = (value: string): value is PolicySlug => (POLICY_SLUGS as readonly string[]).includes(value);

export function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PolicyPageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isPolicySlug(slug)) return {};
  const page = await getContent(`page.policy.${slug}`);
  const published = page.body.trim().length > 0;
  return {
    title: `${page.title} — KSS Komputer`,
    ...(page.description ? { description: page.description } : {}),
    alternates: { canonical: `/kebijakan/${slug}` },
    // Halaman kosong tidak boleh diindeks.
    ...(published ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function PolicyPage({ params }: PolicyPageProps) {
  const { slug } = await params;
  if (!isPolicySlug(slug)) notFound();
  const page = await getContent(`page.policy.${slug}`);
  const published = page.body.trim().length > 0;

  return (
    <PageShell>
      <div className="kss-container max-w-3xl py-8 lg:py-14">
        {published ? (
          <article>
            <h1 className="text-h1 text-balance text-ink">{page.title}</h1>
            <div className="mt-6">
              <PolicyBody body={page.body} />
            </div>
          </article>
        ) : (
          <EmptyState
            title={`${page.title} belum terbit`}
            description="Halaman ini belum diisi. Untuk pertanyaan, hubungi kami lewat WhatsApp."
            action={
              <Link href="/tentang-kami" className="kss-btn-outline">
                Tentang KSS Komputer
              </Link>
            }
          />
        )}
      </div>
    </PageShell>
  );
}
