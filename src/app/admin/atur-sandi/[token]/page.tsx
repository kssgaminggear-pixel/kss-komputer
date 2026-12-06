import React from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { AdminResetForm } from './ResetForm';

export const metadata: Metadata = { title: 'Atur sandi admin — KSS Komputer', robots: { index: false, follow: false } };

async function Reset({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <AdminResetForm token={token} />;
}

export default function AdminResetPage(props: { params: Promise<{ token: string }> }) {
  return (
    <div className="kss-container flex min-h-[70vh] items-center justify-center py-12">
      <div className="w-full max-w-sm rounded-lg border border-line bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Image src="/images/brand/kss-logo-dark.png" alt="" width={32} height={32} className="h-8 w-8 object-contain" />
          <span className="text-body font-semibold text-ink">KSS Admin</span>
        </div>
        <h1 className="font-display text-h3 font-extrabold text-ink">Atur sandi baru</h1>
        <p className="mb-4 mt-1 text-body-sm text-ink-soft">Tautan dari pemilik berlaku sekali. Setelah tersimpan, masuk dengan email dan sandi ini.</p>
        <React.Suspense fallback={null}>
          <Reset {...props} />
        </React.Suspense>
      </div>
    </div>
  );
}