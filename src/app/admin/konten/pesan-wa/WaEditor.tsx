'use client';

import React from 'react';
import { MessageCircle } from 'lucide-react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field } from '@/components/admin/Field';
import type { EditorData } from '@/lib/content/editor';
import { WA_KEYS, type WaTemplates } from '@/lib/content/types';
import { fillWa, WA_META } from '@/lib/content/wa';

/** Contoh isian untuk pratinjau; bukan data nyata. */
const SAMPLE = { layanan: 'Deep cleaning & repaste', produk: 'Nama produk', tautan: 'https://www.kssgo.com/toko/contoh', kode: 'KSS-XXXX', nama: 'Budi', berlaku: '14 Des 2026' };

const hintOf = (key: (typeof WA_KEYS)[number]) => {
  const { where, allowed } = WA_META[key];
  return allowed.length ? `${where}. Placeholder: ${allowed.map((name) => `{${name}}`).join(', ')}.` : `${where}.`;
};

const summarize = (value: WaTemplates) => `${WA_KEYS.length} pesan · ${value.general.slice(0, 40)}`;

export function WaEditor({ data }: { data: EditorData<'site.wa'> }) {
  return (
    <ContentEditor
      contentKey="site.wa"
      data={data}
      clean={(value) => value}
      summarize={summarize}
      previewTo={() => '/jasa'}
      form={({ value, onChange, errors, disabled }) => (
        <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
          <legend className="sr-only">Pesan WhatsApp</legend>
          <p className="text-body-sm text-ink-soft">
            Teks awal chat saat pengunjung menekan tombol WhatsApp. Tulis <span className="kss-num">{'{nama}'}</span> di tempat isian otomatis.
          </p>
          {WA_KEYS.map((key) => (
            <Field
              key={key}
              label={WA_META[key].label}
              value={value[key]}
              onChange={(text) => onChange({ ...value, [key]: text })}
              error={errors[key]}
              hint={hintOf(key)}
              max={500}
              multiline
            />
          ))}
        </fieldset>
      )}
      preview={(value) => (
        <ul aria-label="Pratinjau pesan" className="space-y-3">
          {WA_KEYS.map((key) => (
            <li key={key} className="rounded-lg border border-line bg-white p-3">
              <p className="kss-label flex items-center gap-1.5 text-zinc-500">
                <MessageCircle aria-hidden className="h-3.5 w-3.5" />
                {WA_META[key].label}
              </p>
              <p className="mt-1.5 whitespace-pre-line rounded-md bg-paper-deep px-3 py-2 text-body-sm text-ink">{fillWa(value[key], SAMPLE) || '—'}</p>
            </li>
          ))}
        </ul>
      )}
    />
  );
}
