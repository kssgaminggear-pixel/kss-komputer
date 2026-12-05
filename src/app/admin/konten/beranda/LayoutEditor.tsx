'use client';

import React from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { move } from '@/components/admin/SortableList';
import type { EditorData } from '@/lib/content/editor';
import { HOME_SECTION_IDS, type HomeLayout, type HomeSectionId } from '@/lib/content/types';

const LABELS: Record<HomeSectionId, string> = {
  hero: 'Hero (selalu paling atas)',
  trust: 'Info toko',
  services: 'Layanan jasa',
  packages: 'Paket PC',
  bedah3d: 'Bedah PC 3D',
  process: 'Alur pengerjaan',
  shop: 'Toko',
  faq: 'Tanya jawab',
  closing: 'Ajakan konsultasi',
};

const clean = (value: HomeLayout): HomeLayout => ({
  sections: [
    ...value.sections,
    ...HOME_SECTION_IDS.filter((id) => !value.sections.some((section) => section.id === id)).map((id) => ({ id, visible: true })),
  ],
});

const summarize = (value: HomeLayout) =>
  value.sections
    .filter((section) => section.visible && section.id !== 'hero')
    .map((section) => LABELS[section.id])
    .join(' → ');

export function LayoutEditor({ data }: { data: EditorData<'home.layout'> }) {
  return (
    <ContentEditor
      contentKey="home.layout"
      data={data}
      clean={clean}
      summarize={summarize}
      previewTo={() => '/'}
      form={({ value, onChange, disabled }) => {
        const { sections } = clean(value);
        return (
          <ol aria-label="Urutan seksi beranda" className="space-y-2">
            {sections.map((section, index) => {
              const fixed = section.id === 'hero';
              return (
                <li key={section.id} className="flex items-center gap-2 rounded-md border border-line bg-white py-1 pl-3 pr-1">
                  <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-body-sm font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={section.visible}
                      disabled={disabled || fixed}
                      onChange={(event) =>
                        onChange({ sections: sections.map((row, i) => (i === index ? { ...row, visible: event.target.checked } : row)) })
                      }
                      className="h-5 w-5 shrink-0 accent-ink"
                    />
                    {LABELS[section.id]}
                  </label>
                  <button type="button" aria-label={`Naikkan ${LABELS[section.id]}`} disabled={disabled || index <= 1} onClick={() => onChange({ sections: move(sections, index, index - 1) })} className="kss-icon-btn h-11 w-11 disabled:opacity-30">
                    <ArrowUp aria-hidden className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label={`Turunkan ${LABELS[section.id]}`} disabled={disabled || fixed || index === sections.length - 1} onClick={() => onChange({ sections: move(sections, index, index + 1) })} className="kss-icon-btn h-11 w-11 disabled:opacity-30">
                    <ArrowDown aria-hidden className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ol>
        );
      }}
      preview={(value) => (
        <ol aria-label="Pratinjau susunan" className="mx-auto max-w-xs space-y-1.5 rounded-lg border border-line bg-paper p-3">
          {clean(value)
            .sections.filter((section) => section.visible)
            .map((section) => (
              <li key={section.id} className={`flex items-center justify-center rounded-md bg-paper-deep px-3 text-meta font-semibold text-ink ${section.id === 'hero' ? 'h-24' : 'h-12'}`}>
                {LABELS[section.id]}
              </li>
            ))}
        </ol>
      )}
    />
  );
}
