'use client';

import React from 'react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field, SelectField } from '@/components/admin/Field';
import { ListRows } from '@/components/admin/ListRows';
import { HomeTrust } from '@/components/home/HomeTrust';
import { SlotImage } from '@/components/ui/SlotImage';
import type { EditorData } from '@/lib/content/editor';
import { TRUST_ICONS, type HomeBlocks, type SiteContact, type TrustIcon, type TrustItem } from '@/lib/content/types';
import { SLOT_IDS } from '@/lib/media/slots';

const ICON_LABELS: Record<TrustIcon, string> = {
  'map-pin': 'Pin lokasi',
  clock: 'Jam',
  activity: 'Aktivitas',
  'shield-check': 'Perisai',
  wrench: 'Kunci pas',
  package: 'Paket',
};

const KIND_LABELS: Record<TrustItem['kind'], string> = {
  address: 'Alamat (ikuti Kontak)',
  hours: 'Jam buka (ikuti Kontak)',
  text: 'Teks sendiri',
};

const summarize = (value: HomeBlocks) => `${value.trust.length} info toko · ${value.process.map((step) => step.title).join(' → ')}`;

const errorLabel = (path: string) => {
  const [group, index] = path.split('.');
  const names: Record<string, string> = { trust: 'Info toko', process: 'Langkah' };
  return names[group] && index ? `${names[group]} ${Number(index) + 1}:` : '';
};

export function BlocksEditor({ data, contact }: { data: EditorData<'home.blocks'>; contact: SiteContact }) {
  return (
    <ContentEditor
      contentKey="home.blocks"
      data={data}
      clean={(value) => value}
      summarize={summarize}
      errorLabel={errorLabel}
      previewTo={() => '/'}
      form={({ value, onChange, errors, disabled }) => (
        <div className="space-y-3">
          <ListRows
            legend="Info toko (di bawah hero)"
            noun="butir"
            items={value.trust}
            onChange={(trust) => onChange({ ...value, trust })}
            blank={(): TrustItem => ({ icon: 'activity', kind: 'text', title: '', detail: '' })}
            disabled={disabled}
            max={4}
            min={1}
            render={(item, index, patch) => (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectField label="Isi" value={item.kind} onChange={(kind) => patch({ kind: kind as TrustItem['kind'] })} options={Object.entries(KIND_LABELS)} disabled={disabled} />
                  <SelectField label="Ikon" value={item.icon} onChange={(icon) => patch({ icon: icon as TrustIcon })} options={TRUST_ICONS.map((icon) => [icon, ICON_LABELS[icon]])} disabled={disabled} />
                </div>
                {item.kind === 'text' && (
                  <>
                    <Field label="Judul" value={item.title} onChange={(title) => patch({ title })} error={errors[`trust.${index}.title`]} max={40} />
                    <Field label="Keterangan" value={item.detail} onChange={(detail) => patch({ detail })} error={errors[`trust.${index}.detail`]} max={80} />
                  </>
                )}
              </>
            )}
          />
          <ListRows
            legend="Alur pengerjaan"
            noun="langkah"
            items={value.process}
            onChange={(process) => onChange({ ...value, process })}
            blank={() => ({ title: '', detail: '', slot: SLOT_IDS[0] })}
            disabled={disabled}
            max={4}
            min={2}
            render={(item, index, patch) => (
              <>
                <Field label="Judul" value={item.title} onChange={(title) => patch({ title })} error={errors[`process.${index}.title`]} max={30} />
                <Field label="Keterangan" value={item.detail} onChange={(detail) => patch({ detail })} error={errors[`process.${index}.detail`]} max={100} multiline />
                <SelectField label="Gambar (slot)" value={item.slot} onChange={(slot) => patch({ slot })} options={SLOT_IDS.map((id) => [id, id])} disabled={disabled} />
                <p className="text-meta text-ink-soft">Gambar tiap slot diganti di Pustaka media &gt; Slot gambar.</p>
              </>
            )}
          />
          <p className="text-body-sm text-ink-soft">Urutan dan tampil-sembunyi kedua blok ini diatur di Susunan beranda.</p>
        </div>
      )}
      preview={(value) => (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-line bg-paper">
            <HomeTrust contact={contact} items={value.trust} />
          </div>
          <ol aria-label="Pratinjau alur" className="grid grid-cols-2 gap-3">
            {value.process.map((step, index) => (
              <li key={index} className="overflow-hidden rounded-md bg-block-butter">
                <span className="relative block aspect-[4/3]">
                  <SlotImage slot={step.slot} sizes="240px" />
                </span>
                <span className="block p-3">
                  <span className="kss-num block text-[2rem] font-semibold leading-none text-orange-800">{index + 1}</span>
                  <span className="mt-1 block font-display text-lg font-bold text-ink">{step.title || '—'}</span>
                  <span className="mt-0.5 block text-body-sm text-ink-soft">{step.detail}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    />
  );
}
