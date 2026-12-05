'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field } from '@/components/admin/Field';
import { move } from '@/components/admin/SortableList';
import type { EditorData } from '@/lib/content/editor';
import type { FaqGroups, FaqItem } from '@/lib/content/types';

const GROUPS: Record<keyof FaqGroups, { label: string; note: string }> = {
  service: { label: 'Jasa', note: 'Halaman Jasa; empat pertama juga tampil di Beranda.' },
  store: { label: 'Toko', note: 'Halaman Tentang kami; urutan ke-2 dan ke-5 juga tampil di detail paket.' },
  checkout: { label: 'Checkout', note: 'Belum tampil: dipakai setelah pemesanan di situs aktif.' },
};

const summarize = (value: FaqGroups) =>
  `Jasa ${value.service.length}, Toko ${value.store.length}, Checkout ${value.checkout.length} pertanyaan`;

const errorLabel = (path: string) => {
  const [group, index] = path.split('.');
  return index ? `${GROUPS[group as keyof FaqGroups].label} ${Number(index) + 1}:` : '';
};

export function FaqEditor({ data }: { data: EditorData<'site.faq'> }) {
  const [group, setGroup] = useState<keyof FaqGroups>('service');
  return (
    <ContentEditor
      contentKey="site.faq"
      data={data}
      clean={(value) => value}
      summarize={summarize}
      errorLabel={errorLabel}
      previewTo={() => (group === 'store' ? '/tentang-kami' : '/jasa')}
      form={({ value, onChange, errors, disabled }) => {
        const items = value[group];
        const set = (next: FaqItem[]) => onChange({ ...value, [group]: next });
        return (
          <div className="space-y-3">
            <div role="tablist" aria-label="Kelompok pertanyaan" className="flex flex-wrap gap-2">
              {(Object.keys(GROUPS) as (keyof FaqGroups)[]).map((key) => (
                <button key={key} type="button" role="tab" aria-selected={key === group} onClick={() => setGroup(key)} className={`kss-chip h-11 ${key === group ? 'kss-chip-active' : ''}`}>
                  {GROUPS[key].label} · {value[key].length}
                </button>
              ))}
            </div>
            <p className="text-body-sm text-ink-soft">{GROUPS[group].note}</p>
            {items.map((item, index) => (
              <fieldset key={index} disabled={disabled} className="space-y-2 rounded-lg border border-line bg-white p-4">
                <legend className="sr-only">Pertanyaan {index + 1}</legend>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-body font-semibold text-ink">Pertanyaan {index + 1}</h2>
                  <div className="flex">
                    <button type="button" aria-label={`Naikkan pertanyaan ${index + 1}`} disabled={disabled || index === 0} onClick={() => set(move(items, index, index - 1))} className="kss-icon-btn h-11 w-11 disabled:opacity-30">
                      <ArrowUp aria-hidden className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label={`Turunkan pertanyaan ${index + 1}`} disabled={disabled || index === items.length - 1} onClick={() => set(move(items, index, index + 1))} className="kss-icon-btn h-11 w-11 disabled:opacity-30">
                      <ArrowDown aria-hidden className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label={`Hapus pertanyaan ${index + 1}`} disabled={disabled} onClick={() => set(items.filter((_, i) => i !== index))} className="kss-icon-btn h-11 w-11 disabled:opacity-30">
                      <Trash2 aria-hidden className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <Field label="Pertanyaan" value={item.q} onChange={(q) => set(items.map((row, i) => (i === index ? { ...row, q } : row)))} error={errors[`${group}.${index}.q`]} max={160} />
                <Field label="Jawaban" value={item.a} onChange={(a) => set(items.map((row, i) => (i === index ? { ...row, a } : row)))} error={errors[`${group}.${index}.a`]} max={800} multiline />
              </fieldset>
            ))}
            <button type="button" disabled={disabled || items.length >= 30} onClick={() => set([...items, { q: '', a: '' }])} className="kss-btn-outline h-11 px-4 disabled:opacity-50">
              <Plus aria-hidden className="h-4 w-4" />
              Tambah pertanyaan
            </button>
          </div>
        );
      }}
      preview={(value) => (
        <div className="space-y-2">
          {value[group].length === 0 && <p className="rounded-lg border border-line bg-white p-4 text-body-sm text-ink-soft">Kelompok ini kosong.</p>}
          {value[group].map((item, index) => (
            <details key={index} className="rounded-md border border-line bg-white px-4">
              <summary className="min-h-12 cursor-pointer py-3 text-body-sm font-semibold text-ink">{item.q || 'Pertanyaan'}</summary>
              <p className="pb-3 text-body-sm text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      )}
    />
  );
}
