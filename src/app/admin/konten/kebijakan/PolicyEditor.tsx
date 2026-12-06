'use client';

import React from 'react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field } from '@/components/admin/Field';
import { PolicyBody } from '@/components/content/PolicyBody';
import type { EditorData } from '@/lib/content/editor';
import type { PolicyKey, PolicyPage, PolicySlug } from '@/lib/content/types';

const summarize = (value: PolicyPage) => (value.body.trim() ? `${value.title} · ${value.body.trim().length} karakter` : `${value.title} · belum terbit`);

export function PolicyEditor({ slug, data }: { slug: PolicySlug; data: EditorData<PolicyKey> }) {
  return (
    <ContentEditor
      contentKey={`page.policy.${slug}` as PolicyKey}
      data={data}
      clean={(value) => value}
      summarize={summarize}
      previewTo={() => `/kebijakan/${slug}`}
      form={({ value, onChange, errors, disabled }) => (
        <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
          <legend className="sr-only">Isi halaman</legend>
          <p className="rounded-md bg-paper-deep px-3 py-2 text-body-sm text-ink">
            Halaman ini <strong>belum terbit</strong> selama isinya kosong. Situs tidak menyediakan teks hukum bawaan: tulis isi sesuai ketentuan toko Anda sendiri, lalu terbitkan.
          </p>
          <Field label="Judul halaman" value={value.title} onChange={(title) => onChange({ ...value, title })} error={errors.title} max={80} />
          <Field label="Deskripsi untuk mesin pencari (opsional)" value={value.description} onChange={(description) => onChange({ ...value, description })} error={errors.description} max={200} multiline />
          <Field
            label="Isi"
            value={value.body}
            onChange={(body) => onChange({ ...value, body })}
            error={errors.body}
            max={30000}
            multiline
            hint='Teks biasa. Baris kosong memisahkan paragraf; awali baris dengan "## " untuk subjudul.'
          />
        </fieldset>
      )}
      preview={(value) => (
        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-display text-h3 font-bold text-ink">{value.title}</h2>
          <div className="mt-3">
            {value.body.trim() ? <PolicyBody body={value.body} /> : <p className="text-body-sm text-ink-soft">Belum terbit. Halaman publik menampilkan pemberitahuan kosong.</p>}
          </div>
        </div>
      )}
    />
  );
}
