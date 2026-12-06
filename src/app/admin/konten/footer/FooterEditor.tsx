'use client';

import React from 'react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field } from '@/components/admin/Field';
import { ListRows } from '@/components/admin/ListRows';
import type { EditorData } from '@/lib/content/editor';
import type { FooterContent } from '@/lib/content/types';

const summarize = (value: FooterContent) =>
  `${value.links.length} tautan, ${value.distributors.length} distributor · ${value.description.slice(0, 40)}`;

const errorLabel = (path: string) => {
  const [group, index] = path.split('.');
  const names: Record<string, string> = { links: 'Tautan', distributors: 'Distributor' };
  return names[group] && index ? `${names[group]} ${Number(index) + 1}:` : '';
};

export function FooterEditor({ data }: { data: EditorData<'site.footer'> }) {
  return (
    <ContentEditor
      contentKey="site.footer"
      data={data}
      clean={(value) => value}
      summarize={summarize}
      errorLabel={errorLabel}
      previewTo={() => '/'}
      form={({ value, onChange, errors, disabled }) => {
        const set = (patch: Partial<FooterContent>) => onChange({ ...value, ...patch });
        return (
          <div className="space-y-3">
            <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
              <legend className="sr-only">Teks footer</legend>
              <Field label="Deskripsi toko" value={value.description} onChange={(description) => set({ description })} error={errors.description} max={200} multiline />
              <Field label="Teks garansi (kolom Garansi)" value={value.warranty} onChange={(warranty) => set({ warranty })} error={errors.warranty} max={300} multiline hint="Tulis sesuai ketentuan yang berlaku untuk toko Anda." />
              <Field label="Garansi singkat (bilah bawah)" value={value.warrantyShort} onChange={(warrantyShort) => set({ warrantyShort })} error={errors.warrantyShort} max={80} />
              <Field label="Teks pembayaran" value={value.payment} onChange={(payment) => set({ payment })} error={errors.payment} max={200} />
            </fieldset>
            <ListRows
              legend="Tautan navigasi"
              noun="tautan"
              items={value.links}
              onChange={(links) => set({ links })}
              blank={() => ({ label: '', href: '/' })}
              disabled={disabled}
              max={12}
              render={(item, index, patch) => (
                <>
                  <Field label="Teks" value={item.label} onChange={(label) => patch({ label })} error={errors[`links.${index}.label`]} max={40} />
                  <Field label="Tujuan" value={item.href} onChange={(href) => patch({ href })} error={errors[`links.${index}.href`]} hint='Diawali "/" untuk halaman situs, atau "https://".' />
                </>
              )}
            />
            <ListRows
              legend="Distributor"
              noun="distributor"
              items={value.distributors}
              onChange={(distributors) => set({ distributors })}
              blank={() => ({ name: '', brands: '' })}
              disabled={disabled}
              max={12}
              render={(item, index, patch) => (
                <>
                  <Field label="Nama" value={item.name} onChange={(name) => patch({ name })} error={errors[`distributors.${index}.name`]} max={80} />
                  <Field label="Merek" value={item.brands} onChange={(brands) => patch({ brands })} error={errors[`distributors.${index}.brands`]} max={120} />
                </>
              )}
            />
            <p className="text-body-sm text-ink-soft">Tautan sosial diisi di halaman Kontak. Tautan kebijakan muncul otomatis setelah halamannya terbit.</p>
          </div>
        );
      }}
      preview={(value) => (
        <div className="kss-block-ink space-y-4 rounded-lg p-5 text-body-sm text-zinc-200">
          <p className="max-w-[40ch] text-zinc-400">{value.description}</p>
          <ul className="grid grid-cols-2 gap-1">
            {value.links.map((link, index) => (
              <li key={index}>{link.label || '—'}</li>
            ))}
          </ul>
          <ul className="space-y-1.5">
            {value.distributors.map((row, index) => (
              <li key={index}>
                <span className="block text-zinc-200">{row.name || '—'}</span>
                <span className="block text-meta text-zinc-400">{row.brands}</span>
              </li>
            ))}
          </ul>
          <p>
            <span className="kss-label block text-zinc-400">Garansi</span>
            {value.warranty}
          </p>
          <p>
            <span className="kss-label block text-zinc-400">Pembayaran</span>
            {value.payment}
          </p>
          <p className="border-t border-zinc-800 pt-3 text-meta text-zinc-400">{value.warrantyShort}</p>
        </div>
      )}
    />
  );
}
