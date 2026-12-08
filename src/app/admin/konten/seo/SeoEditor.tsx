'use client';

import React from 'react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field } from '@/components/admin/Field';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { MEDIA_SPECS } from '@/lib/media/specs';
import { MediaImage } from '@/components/ui/MediaImage';
import type { EditorData } from '@/lib/content/editor';
import { SEO_PAGE_IDS, type SeoOverrides, type SeoPageId } from '@/lib/content/types';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';
import { SEO_DEFAULTS } from '@/lib/seo-defaults';

type Entry = NonNullable<SeoOverrides[SeoPageId]>;

/** Isian kosong dibuang supaya halaman memakai bawaannya. */
function clean(value: SeoOverrides): SeoOverrides {
  const next: SeoOverrides = {};
  for (const id of SEO_PAGE_IDS) {
    const entry = value[id];
    const row: Entry = {
      ...(entry?.title?.trim() ? { title: entry.title.trim() } : {}),
      ...(entry?.description?.trim() ? { description: entry.description.trim() } : {}),
      ...(entry?.ogImage ? { ogImage: entry.ogImage } : {}),
    };
    if (Object.keys(row).length > 0) next[id] = row;
  }
  return next;
}

const summarize = (value: SeoOverrides) => {
  const count = Object.keys(clean(value)).length;
  return count === 0 ? 'Semua halaman memakai judul bawaan' : `${count} halaman diubah`;
};

const errorLabel = (path: string) => {
  const id = path.split('.')[0] as SeoPageId;
  return SEO_DEFAULTS[id] ? `${SEO_DEFAULTS[id].label}:` : '';
};

export function SeoEditor({ data, library }: { data: EditorData<'site.seo'>; library: MediaLibrary }) {
  return (
    <ContentEditor
      contentKey="site.seo"
      data={data}
      clean={clean}
      summarize={summarize}
      errorLabel={errorLabel}
      previewTo={() => '/'}
      form={({ value, onChange, errors, disabled }) => {
        const patch = (id: SeoPageId, next: Partial<Entry>) => onChange({ ...value, [id]: { ...value[id], ...next } });
        return (
          <div className="space-y-3">
            <p className="text-body-sm text-ink-soft">
              Kosongkan isian untuk memakai judul dan deskripsi bawaan (tampil sebagai petunjuk abu-abu). Judul ideal sampai 60 karakter, deskripsi sampai 160.
            </p>
            {SEO_PAGE_IDS.map((id) => {
              const entry = value[id] ?? {};
              const base = SEO_DEFAULTS[id];
              return (
                <fieldset key={id} className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
                  <legend className="px-1 text-body font-semibold text-ink">
                    {base.label} <span className="text-meta font-normal text-zinc-500">{base.path}</span>
                  </legend>
                  <Field label="Judul" value={entry.title ?? ''} onChange={(title) => patch(id, { title })} error={errors[`${id}.title`]} placeholder={base.title} max={70} />
                  <Field label="Deskripsi" value={entry.description ?? ''} onChange={(description) => patch(id, { description })} error={errors[`${id}.description`]} placeholder={base.description} max={200} multiline />
                  <div>
                    <p className="kss-field-label">Gambar pratinjau tautan (OG)</p>
                    {entry.ogImage ? (
                      <span className="relative block aspect-[1200/630] max-w-60 overflow-hidden rounded-md bg-paper-deep">
                        <MediaImage src={entry.ogImage} alt="" sizes="240px" />
                      </span>
                    ) : (
                      <p className="text-body-sm text-ink-soft">{id === 'home' ? 'Memakai gambar bawaan situs.' : 'Mengikuti gambar bawaan situs (isian Beranda).'}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <MediaPicker label="Pilih gambar" spec={MEDIA_SPECS.social} library={library} onPick={(item: LibraryItem) => patch(id, { ogImage: item.url })} disabled={disabled} />
                      {entry.ogImage && (
                        <button type="button" onClick={() => patch(id, { ogImage: undefined })} disabled={disabled} className="min-h-11 px-2 text-body-sm font-semibold underline underline-offset-4">
                          Pakai gambar bawaan
                        </button>
                      )}
                    </div>
                  </div>
                </fieldset>
              );
            })}
          </div>
        );
      }}
      preview={(value) => (
        <ul className="space-y-2">
          {SEO_PAGE_IDS.map((id) => {
            const entry = value[id];
            const base = SEO_DEFAULTS[id];
            return (
              <li key={id} className="rounded-lg border border-line bg-white p-4">
                <p className="text-meta text-zinc-500">kssgo.com{base.path === '/' ? '' : base.path}</p>
                <p className="text-body font-semibold text-blue-800">{entry?.title?.trim() || base.title}</p>
                <p className="line-clamp-2 text-body-sm text-ink-soft">{entry?.description?.trim() || base.description}</p>
              </li>
            );
          })}
        </ul>
      )}
    />
  );
}
