'use client';

import React from 'react';
import { ContentEditor } from '@/components/admin/ContentEditor';
import { Field, SelectField } from '@/components/admin/Field';
import { ListRows } from '@/components/admin/ListRows';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { MEDIA_SPECS, type MediaSpec } from '@/lib/media/specs';
import { MediaImage } from '@/components/ui/MediaImage';
import type { EditorData } from '@/lib/content/editor';
import { ABOUT_AREA_ICONS, type AboutContent, type MediaRef } from '@/lib/content/types';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';
import { getSlot } from '@/lib/media/slots';

const ICON_LABELS: Record<(typeof ABOUT_AREA_ICONS)[number], string> = {
  wrench: 'Kunci pas',
  cpu: 'Prosesor',
  gauge: 'Pengukur',
  package: 'Paket',
};

const toRef = (item: LibraryItem): MediaRef => ({
  desktop: item.url,
  alt: item.alt,
  kind: item.kind,
  width: item.width,
  height: item.height,
  mediaId: item.id,
});

const clean = (value: AboutContent): AboutContent => ({
  ...value,
  hero: { ...value.hero, body: value.hero.body.trim() },
});

const summarize = (value: AboutContent) =>
  `${value.hero.title} · ${value.standards.length} standar, ${value.areas.length} area, ${value.team.length} tim${value.story.body.trim() ? ', ada cerita' : ''}`;

const errorLabel = (path: string) => {
  const [group, index] = path.split('.');
  const names: Record<string, string> = { standards: 'Standar', areas: 'Area', team: 'Tim' };
  return names[group] && index ? `${names[group]} ${Number(index) + 1}:` : '';
};

function ImagePicker({
  label,
  src,
  alt,
  custom,
  library,
  disabled,
  onPick,
  onReset,
  spec,
}: {
  label: string;
  spec: MediaSpec;
  src?: string;
  alt: string;
  custom: boolean;
  library: MediaLibrary;
  disabled: boolean;
  onPick: (item: LibraryItem) => void;
  onReset: () => void;
}) {
  return (
    <div>
      <p className="kss-field-label">{label}</p>
      <span className="relative block aspect-[4/3] max-w-60 overflow-hidden rounded-md bg-paper-deep">
        <MediaImage src={src} alt={alt} sizes="240px" />
      </span>
      <div className="mt-2 flex flex-wrap gap-2">
        <MediaPicker label="Ganti gambar" spec={spec} library={library} onPick={onPick} disabled={disabled} />
        {custom && (
          <button type="button" onClick={onReset} disabled={disabled} className="min-h-11 px-2 text-body-sm font-semibold underline underline-offset-4">
            Pakai gambar bawaan
          </button>
        )}
      </div>
    </div>
  );
}

export function AboutEditor({ data, library }: { data: EditorData<'page.about'>; library: MediaLibrary }) {
  return (
    <ContentEditor
      contentKey="page.about"
      data={data}
      clean={clean}
      summarize={summarize}
      errorLabel={errorLabel}
      previewTo={() => '/tentang-kami'}
      form={({ value, onChange, errors, disabled }) => {
        const set = (patch: Partial<AboutContent>) => onChange({ ...value, ...patch });
        return (
          <div className="space-y-3">
            <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
              <legend className="px-1 text-body font-semibold text-ink">Bagian atas</legend>
              <Field label="Judul" value={value.hero.title} onChange={(title) => set({ hero: { ...value.hero, title } })} error={errors['hero.title']} max={90} />
              <Field label="Kalimat pembuka" value={value.hero.body} onChange={(body) => set({ hero: { ...value.hero, body } })} error={errors['hero.body']} max={200} multiline />
              <ImagePicker
                label="Gambar utama"
                spec={MEDIA_SPECS.aboutHero}
                src={value.hero.image?.desktop ?? getSlot('home.hero.rakit')?.desktop}
                alt={value.hero.image?.alt ?? getSlot('home.hero.rakit')?.alt ?? ''}
                custom={Boolean(value.hero.image)}
                library={library}
                disabled={disabled}
                onPick={(item) => set({ hero: { ...value.hero, image: toRef(item) } })}
                onReset={() => set({ hero: { ...value.hero, image: undefined } })}
              />
            </fieldset>

            <fieldset className="space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
              <legend className="px-1 text-body font-semibold text-ink">Cerita toko (opsional)</legend>
              <p className="text-body-sm text-ink-soft">Kosongkan isi cerita bila tidak ingin menampilkan bagian ini.</p>
              <Field label="Judul bagian" value={value.story.title} onChange={(title) => set({ story: { ...value.story, title } })} error={errors['story.title']} max={80} />
              <Field label="Cerita" value={value.story.body} onChange={(body) => set({ story: { ...value.story, body } })} error={errors['story.body']} max={2000} multiline hint="Baris kosong memisahkan paragraf." />
            </fieldset>

            <ListRows<AboutContent['standards'][number]>
              legend="Standar kerja"
              noun="standar"
              items={value.standards}
              onChange={(standards) => set({ standards })}
              blank={() => ({ title: '', body: '', slot: 'jasa.rakit-pc-cable-management-premium' })}
              disabled={disabled}
              max={6}
              min={1}
              render={(item, index, patch) => (
                <>
                  <Field label="Judul" value={item.title} onChange={(title) => patch({ title })} error={errors[`standards.${index}.title`]} max={60} />
                  <Field label="Isi" value={item.body} onChange={(body) => patch({ body })} error={errors[`standards.${index}.body`]} max={200} multiline />
                  <ImagePicker
                    label="Gambar"
                    spec={MEDIA_SPECS.card}
                    src={item.image?.desktop ?? getSlot(item.slot)?.desktop}
                    alt={item.image?.alt ?? getSlot(item.slot)?.alt ?? ''}
                    custom={Boolean(item.image)}
                    library={library}
                    disabled={disabled}
                    onPick={(picked) => patch({ image: toRef(picked) })}
                    onReset={() => patch({ image: undefined })}
                  />
                </>
              )}
            />

            <ListRows
              legend="Area layanan bengkel"
              noun="area"
              items={value.areas}
              onChange={(areas) => set({ areas })}
              blank={() => ({ title: '', text: '', icon: 'wrench' as const })}
              disabled={disabled}
              max={8}
              min={1}
              render={(item, index, patch) => (
                <>
                  <Field label="Nama area" value={item.title} onChange={(title) => patch({ title })} error={errors[`areas.${index}.title`]} max={60} />
                  <Field label="Keterangan" value={item.text} onChange={(text) => patch({ text })} error={errors[`areas.${index}.text`]} max={120} />
                  <SelectField
                    label="Ikon"
                    value={item.icon}
                    onChange={(icon) => patch({ icon: icon as AboutContent['areas'][number]['icon'] })}
                    options={ABOUT_AREA_ICONS.map((icon) => [icon, ICON_LABELS[icon]])}
                    disabled={disabled}
                  />
                </>
              )}
            />

            <ListRows
              legend="Tim teknisi"
              noun="peran"
              items={value.team}
              onChange={(team) => set({ team })}
              blank={() => ({ role: '', focus: '' })}
              disabled={disabled}
              max={8}
              min={1}
              render={(item, index, patch) => (
                <>
                  <Field label="Peran" value={item.role} onChange={(role) => patch({ role })} error={errors[`team.${index}.role`]} max={60} />
                  <Field label="Tugas" value={item.focus} onChange={(focus) => patch({ focus })} error={errors[`team.${index}.focus`]} max={160} multiline />
                </>
              )}
            />
          </div>
        );
      }}
      preview={(value) => (
        <div className="space-y-4 rounded-lg border border-line bg-white p-5">
          <span className="relative block aspect-[16/10] overflow-hidden rounded-md bg-paper-deep">
            <MediaImage src={value.hero.image?.desktop ?? getSlot('home.hero.rakit')?.desktop} alt="" sizes="480px" />
          </span>
          <h2 className="font-display text-h3 font-bold text-ink">{value.hero.title}</h2>
          {value.hero.body && <p className="text-body-sm text-ink-soft">{value.hero.body}</p>}
          {value.story.body.trim() && (
            <div>
              {value.story.title && <h3 className="text-title text-ink">{value.story.title}</h3>}
              <p className="mt-1 whitespace-pre-line text-body-sm text-ink">{value.story.body}</p>
            </div>
          )}
          <ul className="grid grid-cols-3 gap-2">
            {value.standards.map((item, index) => (
              <li key={index} className="text-meta text-ink">
                <span className="relative mb-1 block aspect-[4/3] overflow-hidden rounded-sm bg-paper-deep">
                  <MediaImage src={item.image?.desktop ?? getSlot(item.slot)?.desktop} alt="" sizes="160px" />
                </span>
                {item.title}
              </li>
            ))}
          </ul>
          <p className="text-body-sm text-ink-soft">
            {value.areas.length} area · {value.team.length} peran tim
          </p>
        </div>
      )}
    />
  );
}
