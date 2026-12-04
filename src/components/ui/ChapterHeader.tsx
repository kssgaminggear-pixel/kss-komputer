import React from 'react';

export interface ChapterHeaderProps {
  /** Nomor bab, mis. "01". */
  number: string;
  label: string;
  title: string;
  /** Id judul untuk `aria-labelledby`. */
  id: string;
  sub?: string;
  action?: React.ReactNode;
  tone?: 'light' | 'dark';
}

/** Kepala bab V4: nomor mono kecil, judul besar, satu aksi di kanan. */
export function ChapterHeader({ number, label, title, id, sub, action, tone = 'light' }: ChapterHeaderProps) {
  const dark = tone === 'dark';
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-8">
      <div className="min-w-0">
        <p className={`flex items-center gap-3 text-meta font-semibold ${dark ? 'text-orange-400' : 'text-orange-800'}`}>
          <span>
            <span className="kss-num">{number}</span> / {label}
          </span>
          <span aria-hidden className={`h-px w-12 ${dark ? 'bg-white/30' : 'bg-ink/25'}`} />
        </p>
        <h2 id={id} className={`mt-2 max-w-[16ch] text-chapter text-balance ${dark ? 'text-white' : 'text-ink'}`}>
          {title}
        </h2>
        {sub && <p className={`mt-3 max-w-[48ch] text-body ${dark ? 'text-zinc-300' : 'text-ink-soft'}`}>{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
