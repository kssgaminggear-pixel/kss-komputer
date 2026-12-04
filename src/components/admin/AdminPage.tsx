import React, { Suspense } from 'react';

export function AdminHeading({ title, description }: { title: string; description?: string }) {
  return (
    <header>
      <h1 className="font-display text-h2 font-extrabold tracking-tight text-ink">{title}</h1>
      {description && <p className="mt-1 max-w-[60ch] text-body-sm text-ink-soft">{description}</p>}
    </header>
  );
}

/** Halaman admin dibaca per permintaan (cookie sesi), jadi isinya selalu di dalam Suspense. */
export function AdminPage({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
      <AdminHeading title={title} description={description} />
      <div className="mt-5">
        <Suspense fallback={<div role="status" className="h-64 animate-pulse rounded-lg bg-paper-deep text-transparent">Memuat</div>}>
          {children}
        </Suspense>
      </div>
    </div>
  );
}
