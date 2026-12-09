import React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Chip saring status: bergeser horizontal di HP, membungkus di desktop. */
export function FilterChips({ label, items }: { label: string; items: { href: string; label: string; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="-mx-4 mb-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              className={`kss-chip whitespace-nowrap ${item.active ? 'kss-chip-active' : ''}`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Tabel data admin: kepala kolom di desktop, baris bertumpuk di HP.
 * `columns` adalah nilai `grid-template-columns` yang sama untuk kepala dan baris.
 */
export function DataTable({
  columns,
  head,
  children,
  label,
}: {
  columns: string;
  head: string[];
  children: React.ReactNode;
  label: string;
}) {
  return (
    <div
      role="table"
      aria-label={label}
      className="overflow-hidden rounded-lg border border-line bg-white"
      style={{ '--cols': columns } as React.CSSProperties}
      data-admin-table
    >
      <div role="row" className="hidden border-b border-line bg-paper px-4 py-2.5 md:grid md:grid-cols-[var(--cols)] md:gap-4">
        {head.map((title, index) => (
          <span key={title || index} role="columnheader" className="text-micro font-semibold uppercase tracking-[0.06em] text-zinc-500">
            {title}
          </span>
        ))}
      </div>
      <div role="rowgroup" className="divide-y divide-line">
        {children}
      </div>
    </div>
  );
}

/** Kelas baris: bertumpuk di HP, kolom grid di desktop. */
export const ROW = 'flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-paper-deep md:grid md:grid-cols-[var(--cols)] md:gap-4';

export function Pager({
  page,
  pageSize,
  total,
  href,
  noun,
}: {
  page: number;
  pageSize: number;
  total: number;
  href: (page: number) => string;
  noun: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const button = 'inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink hover:border-ink';
  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-body-sm text-ink-soft" data-admin-pager>
      <p className="kss-num">
        {from}–{to} dari {total} {noun}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Link href={href(page - 1)} className={button} aria-label="Halaman sebelumnya">
              <ChevronLeft aria-hidden className="h-4 w-4" />
            </Link>
          ) : (
            <span aria-hidden className={`${button} opacity-40`}>
              <ChevronLeft className="h-4 w-4" />
            </span>
          )}
          <span className="kss-num min-w-12 text-center font-semibold text-ink">
            {page}/{pages}
          </span>
          {page < pages ? (
            <Link href={href(page + 1)} className={button} aria-label="Halaman berikutnya">
              <ChevronRight aria-hidden className="h-4 w-4" />
            </Link>
          ) : (
            <span aria-hidden className={`${button} opacity-40`}>
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
