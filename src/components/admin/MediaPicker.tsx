'use client';

import React, { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { MediaImage } from '@/components/ui/MediaImage';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';
import { UploadForm } from './UploadForm';

type Tab = 'uploads' | 'builtin' | 'new';

export function MediaGrid({ items, onPick }: { items: LibraryItem[]; onPick: (item: LibraryItem) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => (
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
            <span className="block truncate px-2 py-1.5 text-meta text-ink-soft">{item.alt || 'Belum ada teks alternatif'}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Tombol "Ganti gambar" + dialog pustaka (unggahan, bawaan situs, unggah baru). */
export function MediaPicker({
  label,
  library,
  onPick,
  disabled,
}: {
  label: string;
  library: MediaLibrary;
  onPick: (item: LibraryItem) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [uploads, setUploads] = useState(library.uploads);
  const [tab, setTab] = useState<Tab>(library.uploads.length ? 'uploads' : 'builtin');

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
    <>
      <button type="button" onClick={() => setOpen(true)} disabled={disabled} className="kss-btn-outline h-11 px-4 disabled:opacity-50">
        <ImageIcon aria-hidden className="h-4 w-4" />
        {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={label} wide>
        {open && (
          <>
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
            {tab === 'uploads' &&
              (uploads.length ? (
                <MediaGrid items={uploads} onPick={pick} />
              ) : (
                <p className="py-6 text-center text-body-sm text-ink-soft">Belum ada unggahan. Buka tab Unggah baru.</p>
              ))}
            {tab === 'builtin' && <MediaGrid items={library.builtin} onPick={pick} />}
            {tab === 'new' &&
              (library.canUpload ? (
                <UploadForm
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
    </>
  );
}
