'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';

export interface SortableRow {
  id: string;
  title: string;
  note?: string;
  image: string;
  tag?: { text: string; tone: 'warn' | 'neutral' | 'danger' };
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Daftar bergambar: pilih untuk diubah; urutkan dengan seret atau tombol naik/turun. */
export function SortableList({
  label,
  rows,
  selected,
  onSelect,
  onMove,
  disabled,
}: {
  label: string;
  rows: SortableRow[];
  selected: number;
  onSelect: (index: number) => void;
  onMove: (from: number, to: number) => void;
  disabled: boolean;
}) {
  const [dragging, setDragging] = useState<number | null>(null);
  return (
    <ol aria-label={label} className="space-y-2">
      {rows.map((row, index) => (
        <li
          key={row.id}
          draggable={!disabled}
          onDragStart={() => setDragging(index)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            if (dragging !== null) onMove(dragging, index);
            setDragging(null);
          }}
          className={`flex items-center gap-2 rounded-md border bg-white p-2 ${index === selected ? 'border-ink ring-1 ring-ink' : 'border-line'}`}
        >
          <GripVertical aria-hidden className="h-4 w-4 shrink-0 text-zinc-500 max-sm:hidden" />
          <button
            type="button"
            onClick={() => onSelect(index)}
            aria-current={index === selected ? 'true' : undefined}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <span className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-sm bg-paper-deep">
              <MediaImage src={row.image} alt="" sizes="64px" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-body-sm font-semibold text-ink">{row.title || 'Tanpa judul'}</span>
              <span className="flex items-center gap-1.5">
                {row.tag && <span className={`kss-tag kss-tag-${row.tag.tone}`}>{row.tag.text}</span>}
                <span className="truncate text-meta text-zinc-500">{row.note}</span>
              </span>
            </span>
          </button>
          <button
            type="button"
            aria-label={`Naikkan ${row.title}`}
            disabled={disabled || index === 0}
            onClick={() => onMove(index, index - 1)}
            className="kss-icon-btn h-11 w-9 disabled:opacity-30 sm:w-11"
          >
            <ArrowUp aria-hidden className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={`Turunkan ${row.title}`}
            disabled={disabled || index === rows.length - 1}
            onClick={() => onMove(index, index + 1)}
            className="kss-icon-btn h-11 w-9 disabled:opacity-30 sm:w-11"
          >
            <ArrowDown aria-hidden className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ol>
  );
}
