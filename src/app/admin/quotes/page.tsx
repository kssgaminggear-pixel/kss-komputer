import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/require-admin';
import { MOCK_CONSULTATION_QUOTES, MOCK_HARDWARE_PARTS } from '@/lib/mock-data';
import AdminQuotesClient from './AdminQuotesClient';

export const metadata: Metadata = {
  title: 'Admin Quotation — KSS Komputer',
  robots: { index: false, follow: false },
  alternates: { canonical: '/admin/quotes' },
};

async function GuardedQuotes() {
  await requireAdmin(['owner', 'staff']);
  return <AdminQuotesClient parts={MOCK_HARDWARE_PARTS} seedQuoteData={MOCK_CONSULTATION_QUOTES} />;
}

export default function AdminQuotesPage() {
  return (
    <Suspense fallback={null}>
      <GuardedQuotes />
    </Suspense>
  );
}
