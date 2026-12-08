'use client';

import React, { useState } from 'react';
import { ImageIcon, Ruler, Search } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { MediaImage } from '@/components/ui/MediaImage';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';
import { fitsSpec, specLabel, type MediaSpec } from '@/lib/media/specs';
import { UploadForm } from './UploadForm';

type Tab = 'uploads' | 'builtin' | 'new';

/** Ukuran ideal untuk tempat gambar ini; tampil di bawah tombol dan di atas pustaka. */
export function SpecHint({ spec, className = '' }: { spec: MediaSpec; className?: string }) {
  return (
    <span className={`flex items-start gap-1.5 text-meta text-ink-soft ${className}`} data-media-spec>
      <Ruler aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>
        Ukuran ideal <span className="kss-num font-semibold text-ink">{specLabel(spec)}</span>
        {spec.note ? `. ${spec.note}` : ''}
      </span>
    </span>
  );
}

export function MediaGrid({ items, onPick, spec }: { items: LibraryItem[]; onPick: (item: LibraryItem) => void; spec?: MediaSpec }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => {
        const fit = spec ? fitsSpec(spec, item.width, item.height) : null;
        return (
        <li key={item.url}>
          <button
            type="button"
            onClick={() => onPick(item)}
            title={item.alt}
            className="kss-focusable group block w-full overflow-hidden rounded-md border border-line bg-white text-left hover:border-ink"
          >
            <span className="relative block aspect-[4/3] bg-paper-deep">
              <MediaImage src={item.url} alt={item.alt} sizes="(min-width: 640px) 200px, 45vw" />
              {item.kind === 'illustration' && <span className="kss-tag kss-tag-on-dark absolute left-1.5 top-1.5">Ilustrasi</span>}
            </span>
            <span className="block truncate px-2 pt-1.5 text-meta text-ink-soft">{item.alt || 'Belum ada teks alternatif'}</span>
            <span className="flex items-center justify-between gap-1 px-2 pb-1.5 text-meta">
              <span className="kss-num text-zinc-500">{item.width && item.height ? `${item.width} × ${item.height}` : 'Ukuran ?'}</span>
              {fit === true && <span className="font-semibold text-ink">Pas</span>}
              {fit === false && <span className="font-semibold text-orange-700">Rasio beda</span>}
            </span>
          </button>
        </li>
        );
      })}
    </ul>
  );
}

/** Tombol "Ganti gambar" + dialog pustaka (unggahan, bawaan situs, unggah baru). */
export function MediaPicker({
  label,
  library,
  onPick,
  disabled,
  spec,
}: {
  label: string;
  library: MediaLibrary;
  onPick: (item: LibraryItem) => void;
  disabled: boolean;
  /** Ukuran ideal tempat gambar ini; tampil di bawah tombol dan di dialog. */
  spec?: MediaSpec;
}) {
  const [open, setOpen] = useState(false);
  const [uploads, setUploads] = useState(library.uploads);
  const [tab, setTab] = useState<Tab>(library.uploads.length ? 'uploads' : 'builtin');

  const [query, setQuery] = useState('');
  const [onlyFit, setOnlyFit] = useState(false);
  const filter = (items: LibraryItem[]) => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter(
      (item) =>
        words.every((word) => `${item.alt} ${item.url}`.toLowerCase().includes(word)) &&
        (!onlyFit || !spec || fitsSpec(spec, item.width, item.height) === true)
    );
  };
  const empty = <p className="py-6 text-center text-body-sm text-ink-soft">Tidak ada gambar yang cocok dengan saringan.</p>;

  const pick = (item: LibraryItem) => {
    onPick(item);
    setOpen(false);
  };

  const tabs: [Tab, string][] = [
    ['uploads', 'Unggahan'],
    ['builtin', 'Bawaan situs'],
    ['new', 'Unggah baru'],
  ];

  return (
    <div className="inline-flex max-w-xs flex-col gap-1">
      <button type="button" onClick={() => setOpen(true)} disabled={disabled} className="kss-btn-outline h-11 self-start px-4 disabled:opacity-50">
        <ImageIcon aria-hidden className="h-4 w-4" />
        {label}
      </button>
      {spec && <SpecHint spec={spec} />}
      <Dialog open={open} onClose={() => setOpen(false)} title={label} wide>
        {open && (
          <>
            {spec && <SpecHint spec={spec} className="mb-3 rounded-md bg-paper-deep px-3 py-2" />}
            <div role="tablist" aria-label="Sumber gambar" className="mb-3 flex flex-wrap gap-2">
              {tabs.map(([key, text]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`kss-chip h-10 ${tab === key ? 'kss-chip-active' : ''}`}
                >
                  {text}
                </button>
              ))}
            </div>
            {tab !== 'new' && (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <label className="relative min-w-0 flex-1 basis-48">
                  <span className="sr-only">Cari gambar</span>
                  <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari teks alternatif atau nama file"
                    className="kss-input h-10 w-full pl-9"
                  />
                </label>
                {spec && (
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 text-body-sm font-medium text-ink">
                    <input type="checkbox" checked={onlyFit} onChange={(event) => setOnlyFit(event.target.checked)} className="h-4 w-4 accent-ink" />
                    Hanya yang pas
                  </label>
                )}
              </div>
            )}
            {tab === 'uploads' &&
              (uploads.length ? (
                filter(uploads).length ? <MediaGrid items={filter(uploads)} onPick={pick} spec={spec} /> : empty
              ) : (
                <p className="py-6 text-center text-body-sm text-ink-soft">Belum ada unggahan. Buka tab Unggah baru.</p>
              ))}
            {tab === 'builtin' && (filter(library.builtin).length ? <MediaGrid items={filter(library.builtin)} onPick={pick} spec={spec} /> : empty)}
            {tab === 'new' &&
              (library.canUpload ? (
                <UploadForm
                  spec={spec}
                  onUploaded={(item) => {
                    setUploads((rows) => [item, ...rows]);
                    setTab('uploads');
                    pick(item);
                  }}
                />
              ) : (
                <p className="py-6 text-center text-body-sm text-ink-soft">{library.uploadReason}</p>
              ))}
          </>
        )}
      </Dialog>
    </div>
  );
}
