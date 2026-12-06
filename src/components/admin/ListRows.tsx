'use client';

import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { move } from './SortableList';

/** Daftar baris yang bisa diurutkan, dihapus, dan ditambah. `render` mengisi isian tiap baris. */
export function ListRows<T>({
  legend,
  noun,
  items,
  onChange,
  blank,
  render,
  disabled,
  max,
  min = 0,
}: {
  legend: string;
  /** Kata benda untuk tombol, mis. "tautan". */
  noun: string;
  items: T[];
  onChange: (items: T[]) => void;
  blank: () => T;
  render: (item: T, index: number, patch: (next: Partial<T>) => void) => React.ReactNode;
  disabled?: boolean;
  max?: number;
  min?: number;
}) {
  const set = (index: number, next: Partial<T>) => onChange(items.map((row, i) => (i === index ? { ...row, ...next } : row)));
  return (
    <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
      <legend className="px-1 text-body font-semibold text-ink">{legend}</legend>
      {items.map((item, index) => (
        <div key={index} className="space-y-2 rounded-md border border-line p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-body-sm font-semibold text-ink">
              {noun} {index + 1}
            </h3>
            <div className="flex">
              <button type="button" aria-label={`Naikkan ${noun} ${index + 1}`} disabled={disabled || index === 0} onClick={() => onChange(move(items, index, index - 1))} className="kss-icon-btn h-11 w-11 disabled:opacity-30">
                <ArrowUp aria-hidden className="h-4 w-4" />
              </button>
              <button type="button" aria-label={`Turunkan ${noun} ${index + 1}`} disabled={disabled || index === items.length - 1} onClick={() => onChange(move(items, index, index + 1))} className="kss-icon-btn h-11 w-11 disabled:opacity-30">
                <ArrowDown aria-hidden className="h-4 w-4" />
              </button>
              <button type="button" aria-label={`Hapus ${noun} ${index + 1}`} disabled={disabled || items.length <= min} onClick={() => onChange(items.filter((_, i) => i !== index))} className="kss-icon-btn h-11 w-11 disabled:opacity-30">
                <Trash2 aria-hidden className="h-4 w-4" />
              </button>
            </div>
          </div>
          {render(item, index, (next) => set(index, next))}
        </div>
      ))}
      <button type="button" disabled={disabled || (max !== undefined && items.length >= max)} onClick={() => onChange([...items, blank()])} className="kss-btn-outline h-11 px-4 disabled:opacity-50">
        <Plus aria-hidden className="h-4 w-4" />
        Tambah {noun}
      </button>
    </fieldset>
  );
}
