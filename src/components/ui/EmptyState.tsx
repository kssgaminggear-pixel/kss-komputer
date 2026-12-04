import React from 'react';

/** Keadaan kosong dengan ilustrasi garis (casing PC) dan satu aksi opsional. */
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-line bg-white px-6 py-10 text-center">
      <svg aria-hidden viewBox="0 0 96 96" className="h-24 w-24 text-ink/40" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="26" y="12" width="44" height="72" rx="6" />
        <circle cx="48" cy="34" r="12" />
        <circle cx="48" cy="34" r="3" />
        <path d="M36 58h24M36 66h24M34 84v4M62 84v4" />
      </svg>
      <p className="mt-4 text-title text-ink">{title}</p>
      {description && <p className="mt-1 max-w-[40ch] text-body-sm text-ink-soft">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
