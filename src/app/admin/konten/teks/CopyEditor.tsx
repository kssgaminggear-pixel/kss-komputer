'use client';

import React from 'react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field } from '@/components/admin/Field';
import type { EditorData } from '@/lib/content/editor';
import { COPY_KEYS, type CopyKey } from '@/lib/content/types';

const LABELS: Record<CopyKey, string> = {
  'home.services.title': 'Beranda: judul layanan jasa',
  'home.services.sub': 'Beranda: subjudul layanan jasa (boleh kosong)',
  'home.packages.title': 'Beranda: judul paket PC',
  'home.process.title': 'Beranda: judul alur pengerjaan',
  'home.closing.title': 'Beranda: judul ajakan konsultasi',
  'home.closing.sub': 'Beranda: subjudul ajakan konsultasi (boleh kosong)',
  'toko.title': 'Halaman Toko: judul',
  'jasa.title': 'Halaman Jasa: judul',
  'paket.title': 'Halaman Paket: judul',
};

const summarize = (value: Record<CopyKey, string>) => `${value['home.services.title']} / ${value['home.closing.title']}`;

export function CopyEditor({ data }: { data: EditorData<'site.copy'> }) {
  return (
    <ContentEditor
      contentKey="site.copy"
      data={data}
      clean={(value) => value}
      summarize={summarize}
      previewTo={() => '/'}
      form={({ value, onChange, errors, disabled }) => (
        <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
          <legend className="sr-only">Judul dan teks halaman</legend>
          {COPY_KEYS.map((key) => (
            <Field
              key={key}
              label={LABELS[key]}
              value={value[key] ?? ''}
              onChange={(text) => onChange({ ...value, [key]: text })}
              // Kunci berisi titik; jalur zod-nya tetap sama.
              error={errors[key]}
              max={key.endsWith('.sub') ? 160 : 60}
            />
          ))}
        </fieldset>
      )}
      preview={(value) => (
        <dl className="divide-y divide-line rounded-lg border border-line bg-white">
          {COPY_KEYS.map((key) => (
            <div key={key} className="px-4 py-3">
              <dt className="text-meta text-ink-soft">{LABELS[key]}</dt>
              <dd className="font-display text-lg font-bold text-ink">{value[key] || '—'}</dd>
            </div>
          ))}
        </dl>
      )}
    />
  );
}
