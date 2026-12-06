'use client';

import React from 'react';
import { Clock, MapPin, MessageCircle } from 'lucide-react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field } from '@/components/admin/Field';
import { ListRows } from '@/components/admin/ListRows';
import { whatsappDisplay } from '@/lib/contact';
import type { EditorData } from '@/lib/content/editor';
import type { SiteContact } from '@/lib/content/types';

const optional = (value?: string) => (value?.trim() ? value.trim() : undefined);

/** Nomor "08…" atau "+62 …" dirapikan menjadi "62…". */
const phone = (value: string) => value.replace(/\D/g, '').replace(/^0/, '62');

const clean = (value: SiteContact): SiteContact => ({
  ...value,
  whatsapp: phone(value.whatsapp),
  mapsUrl: optional(value.mapsUrl),
  email: optional(value.email),
  socials: value.socials && value.socials.length > 0 ? value.socials : undefined,
});

const summarize = (value: SiteContact) => `WA ${value.whatsapp} · ${value.address} · ${value.hours}`;

export function ContactEditor({ data }: { data: EditorData<'site.contact'> }) {
  return (
    <ContentEditor
      contentKey="site.contact"
      data={data}
      clean={clean}
      summarize={summarize}
      previewTo={() => '/tentang-kami'}
      form={({ value, onChange, errors, disabled }) => {
        const set = (patch: Partial<SiteContact>) => onChange({ ...value, ...patch });
        return (
          <div className="space-y-3">
          <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
            <legend className="sr-only">Kontak toko</legend>
            <Field label="Nomor WhatsApp" value={value.whatsapp} onChange={(whatsapp) => set({ whatsapp })} error={errors.whatsapp} hint="Dipakai semua tombol WhatsApp. Contoh: 0812 3456 7890" />
            <Field label="Alamat" value={value.address} onChange={(address) => set({ address })} error={errors.address} max={200} />
            <Field label="Area singkat" value={value.area} onChange={(area) => set({ area })} error={errors.area} max={120} />
            <Field label="Jam buka" value={value.hours} onChange={(hours) => set({ hours })} error={errors.hours} hint="Pola: Senin - Sabtu, 09:00 - 18:00 WIB" max={120} />
            <Field label="Tautan Google Maps (opsional)" value={value.mapsUrl ?? ''} onChange={(mapsUrl) => set({ mapsUrl })} error={errors.mapsUrl} />
            <Field label="Tautan toko Tokopedia" value={value.tokopediaUrl} onChange={(tokopediaUrl) => set({ tokopediaUrl })} error={errors.tokopediaUrl} />
            <Field label="Email (opsional)" value={value.email ?? ''} onChange={(email) => set({ email })} error={errors.email} />
          </fieldset>
          <ListRows
            legend="Akun sosial (opsional)"
            noun="akun"
            items={value.socials ?? []}
            onChange={(socials) => set({ socials })}
            blank={() => ({ label: '', href: 'https://' })}
            disabled={disabled}
            max={6}
            render={(item, index, patch) => (
              <>
                <Field label="Nama (mis. Instagram)" value={item.label} onChange={(label) => patch({ label })} error={errors[`socials.${index}.label`]} max={40} />
                <Field label="Tautan profil" value={item.href} onChange={(href) => patch({ href })} error={errors[`socials.${index}.href`]} hint="Diawali https://. Tampil di footer dan data terstruktur pencarian." />
              </>
            )}
          />
          </div>
        );
      }}
      preview={(value) => (
        <div className="kss-block-ink space-y-3 rounded-lg p-5 text-body-sm text-zinc-200">
          <p className="flex gap-2">
            <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            {value.address}
          </p>
          <p className="flex gap-2">
            <Clock aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            {value.hours}
          </p>
          <p className="flex gap-2">
            <MessageCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="kss-num">{whatsappDisplay(phone(value.whatsapp))}</span>
          </p>
          {value.email && <p className="break-all">{value.email}</p>}
          {(value.socials ?? []).map((social, index) => (
            <p key={index}>{social.label}</p>
          ))}
        </div>
      )}
    />
  );
}
