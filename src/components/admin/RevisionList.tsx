'use client';

import React from 'react';
import { History, RotateCcw } from 'lucide-react';

export interface RevisionRow {
  id: string;
  version: number;
  createdAt: string;
  summary: string;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

export function RevisionList({
  rows,
  current,
  disabled,
  onRestore,
}: {
  rows: RevisionRow[];
  current: number;
  disabled: boolean;
  onRestore: (row: RevisionRow) => void;
}) {
  return (
    <details className="mt-5 rounded-lg border border-line bg-white">
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-4 text-body-sm font-semibold text-ink">
        <History aria-hidden className="h-4 w-4" />
        Riwayat terbit ({rows.length})
      </summary>
      {rows.length === 0 ? (
        <p className="border-t border-line px-4 py-3 text-body-sm text-ink-soft">Belum pernah diterbitkan dari admin.</p>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-body-sm font-semibold text-ink">
                  Versi <span className="kss-num">{row.version}</span> · {when(row.createdAt)}
                </p>
                <p className="truncate text-meta text-zinc-500">{row.summary}</p>
              </div>
              {row.version === current ? (
                <span className="kss-tag kss-tag-ok">Tayang</span>
              ) : (
                <button type="button" disabled={disabled} onClick={() => onRestore(row)} className="kss-btn-outline h-10 px-3 disabled:opacity-50">
                  <RotateCcw aria-hidden className="h-4 w-4" />
                  Kembalikan
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
