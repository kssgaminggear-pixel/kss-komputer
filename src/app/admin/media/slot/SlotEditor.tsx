'use client';

import React from 'react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { slotSpec } from '@/lib/media/specs';
import { SlotImage } from '@/components/ui/SlotImage';
import type { EditorData } from '@/lib/content/editor';
import type { MediaRef, SlotOverrides } from '@/lib/content/types';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';
import { getSlot, SLOT_IDS } from '@/lib/media/slots';

/** Nama yang mudah dibaca untuk id slot; id tetap tampil kecil di bawahnya. */
const SLOT_NAMES: Record<string, string> = {
  'home.hero.rakit': 'Hero beranda: rakit',
  'home.hero.servis': 'Hero beranda dan halaman Jasa: servis',
  'home.hero.rawat': 'Hero beranda: perawatan',
  'home.konsultasi': 'Konsultasi dan alur pengerjaan',
};

const nameOf = (id: string) => SLOT_NAMES[id] ?? `Jasa: ${id.replace(/^jasa\./, '').replace(/-/g, ' ')}`;

/** Alt wajib: gambar tanpa teks alternatif memakai nama slotnya. */
const toRef = (item: LibraryItem, fallbackAlt: string): MediaRef => ({
  desktop: item.url,
  alt: item.alt.trim() || fallbackAlt,
  kind: item.kind,
  width: item.width,
  height: item.height,
  mediaId: item.id,
});

const summarize = (value: SlotOverrides) => {
  const count = Object.keys(value).length;
  return count ? `${count} slot diganti` : 'Semua slot memakai gambar bawaan';
};

export function SlotEditor({ data, library }: { data: EditorData<'site.slots'>; library: MediaLibrary }) {
  return (
    <ContentEditor
      contentKey="site.slots"
      data={data}
      clean={(value) => value}
      summarize={summarize}
      previewTo={() => '/'}
      form={({ value, onChange, errors, disabled }) => (
        <ul aria-label="Slot gambar" className="space-y-3">
          {SLOT_IDS.map((id) => {
            const custom = value[id];
            const base = getSlot(id);
            const shown = custom ?? base;
            return (
              <li key={id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white p-3">
                <span className="relative block aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-md bg-paper-deep">
                  {shown && <SlotImage media={shown} sizes="112px" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold capitalize text-ink">{nameOf(id)}</span>
                  <span className="kss-code block break-all text-meta text-zinc-500">{id}</span>
                  <span className="kss-tag kss-tag-neutral mt-1">{custom ? 'Diganti' : 'Bawaan'}</span>
                  {errors[id] && <span className="mt-1 block text-meta font-semibold text-red-700">{errors[id]}</span>}
                </span>
                <span className="flex flex-wrap gap-2">
                  <MediaPicker
                    label="Ganti gambar"
                    spec={slotSpec(id)}
                    library={library}
                    disabled={disabled}
                    onPick={(item) => onChange({ ...value, [id]: toRef(item, nameOf(id)) })}
                  />
                  {custom && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onChange(Object.fromEntries(Object.entries(value).filter(([key]) => key !== id)))}
                      className="kss-btn-outline h-11 px-4"
                    >
                      Pakai bawaan
                    </button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      preview={(value) => (
        <ul aria-label="Pratinjau slot" className="grid grid-cols-2 gap-3">
          {SLOT_IDS.map((id) => {
            const shown = value[id] ?? getSlot(id);
            return (
              <li key={id} className="overflow-hidden rounded-md border border-line bg-white">
                <span className="relative block aspect-[4/3]">{shown && <SlotImage media={shown} sizes="240px" />}</span>
                <span className="block truncate px-2 py-1.5 text-meta text-ink-soft">{nameOf(id)}</span>
              </li>
            );
          })}
        </ul>
      )}
    />
  );
}
