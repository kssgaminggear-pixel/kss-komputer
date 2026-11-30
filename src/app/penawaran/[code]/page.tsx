import React from 'react';
import { notFound } from 'next/navigation';
import PenawaranClient from './PenawaranClient';
import { getPublicQuoteByCode, getPublicQuoteCodes } from '@/lib/server-catalog';
import { PageShell } from '@/components/ui/PageShell';

interface PenawaranPageProps {
  params: Promise<{ code: string }>;
}

export function generateStaticParams() {
  return getPublicQuoteCodes().map((code) => ({ code }));
}

// Surat penawaran hanya berisi data statis; tidak perlu validasi instant navigation.
export const instant = false;

export default async function PenawaranPage({ params }: PenawaranPageProps) {
  const { code } = await params;
  const quote = getPublicQuoteByCode(code);

  if (!quote) {
    notFound();
  }

  return (
    <PageShell>
      <PenawaranClient quote={quote} />
    </PageShell>
  );
}
