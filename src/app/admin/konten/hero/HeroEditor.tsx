'use client';

import React, { useState } from 'react';
import { ArrowRight, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { ContentEditor, type FormProps } from '@/components/admin/ContentEditor';
import { DevicePreview, PreviewMedia, type Device } from '@/components/admin/DevicePreview';
import { Field, SelectField } from '@/components/admin/Field';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { HERO_VIDEO_SPEC, MEDIA_SPECS } from '@/lib/media/specs';
import { ScheduleFields, scheduleTag } from '@/components/admin/ScheduleFields';
import { SortableList, move } from '@/components/admin/SortableList';
import { MediaImage } from '@/components/ui/MediaImage';
import type { EditorData } from '@/lib/content/editor';
import type { Cta, HeroSlide, MediaRef } from '@/lib/content/types';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';

const optional = (value?: string) => (value?.trim() ? value : undefined);
const optionalCta = (cta?: Cta) => (cta && (cta.label.trim() || cta.href.trim()) ? cta : undefined);

const clean = (slides: HeroSlide[]): HeroSlide[] =>
  slides.map((slide) => ({
    ...slide,
    eyebrow: optional(slide.eyebrow),
    body: optional(slide.body),
    secondary: optionalCta(slide.secondary),
    startsAt: optional(slide.startsAt),
    endsAt: optional(slide.endsAt),
  }));

const summarize = (slides: HeroSlide[]) => `${slides.length} slide: ${slides.map((slide) => slide.title || 'tanpa judul').join(' / ')}`;

const errorLabel = (path: string) => {
  const index = Number(path.split('.')[0]);
  return Number.isInteger(index) && path ? `Slide ${index + 1}:` : '';
};

const FOCUS: [string, string][] = [
  ['25% 50%', 'Kiri'],
  ['50% 50%', 'Tengah'],
  ['75% 50%', 'Kanan'],
];
const focusOptions = (current?: string): [string, string][] =>
  !current || FOCUS.some(([key]) => key === current) ? FOCUS : [[current, 'Bawaan'], ...FOCUS];

const newId = () => `slide-${Date.now().toString(36)}`;

function SlideForm({
  slide,
  index,
  errors,
  disabled,
  library,
  onChange,
}: {
  slide: HeroSlide;
  index: number;
  errors: FormProps<HeroSlide[]>['errors'];
  disabled: boolean;
  library: MediaLibrary;
  onChange: (patch: Partial<HeroSlide>) => void;
}) {
  const error = (field: string) => errors[`${index}.${field}`];
  const media = slide.media;
  const setMedia = (patch: Partial<MediaRef>) => onChange({ media: { ...media, ...patch } });

  // Gambar baru berarti gambar HP, fokus, dan video lama tidak cocok lagi.
  const pickMain = (item: LibraryItem) =>
    onChange({
      media: { desktop: item.url, alt: item.alt, kind: item.kind, width: item.width, height: item.height, mediaId: item.id },
    });
  const pickMobile = (item: LibraryItem) =>
    setMedia({
      mobile: item.url,
      kind: item.kind === 'illustration' ? 'illustration' : media.kind,
      video: media.video?.desktop ? { ...media.video, mobile: undefined } : undefined,
    });

  const cta = (key: 'primary' | 'secondary', patch: Partial<Cta>) =>
    onChange({ [key]: { label: '', href: '', ...slide[key], ...patch } });

  return (
    <fieldset className="min-w-0 space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
      <legend className="sr-only">Isi slide {index + 1}</legend>
      <h2 className="text-title text-ink">Slide {index + 1}</h2>

      <div>
        <p className="kss-field-label">Gambar</p>
        <div className="grid grid-cols-[2fr_1fr] gap-2">
          <span className="relative block aspect-video overflow-hidden rounded-md bg-paper-deep">
            <MediaImage src={media.desktop} alt={media.alt} sizes="360px" />
          </span>
          <span className="relative block overflow-hidden rounded-md bg-paper-deep">
            <MediaImage src={media.mobile ?? media.desktop} alt="" sizes="180px" />
            <span className="kss-tag kss-tag-on-dark absolute bottom-1.5 left-1.5">HP</span>
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <MediaPicker label="Ganti gambar" spec={MEDIA_SPECS.heroDesktop} library={library} onPick={pickMain} disabled={disabled} />
          <MediaPicker label="Gambar khusus HP" spec={MEDIA_SPECS.heroMobile} library={library} onPick={pickMobile} disabled={disabled} />
          {media.mobile && (
            <button type="button" onClick={() => setMedia({ mobile: undefined })} className="min-h-11 px-2 text-body-sm font-semibold underline underline-offset-4">
              Hapus gambar HP
            </button>
          )}
        </div>
        {media.video ? (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 text-meta text-ink-soft">
            Slide ini memutar video di atas gambar. Mengganti gambar akan melepas videonya.
            <button type="button" onClick={() => setMedia({ video: undefined })} className="min-h-9 font-semibold text-ink underline underline-offset-4">
              Lepas video
            </button>
          </p>
        ) : (
          <p className="mt-2 text-meta text-ink-soft">Slide ini memakai gambar diam.</p>
        )}
        <details className="mt-2 text-meta text-ink-soft" data-video-spec>
          <summary className="cursor-pointer font-semibold text-ink">Ukuran video slide</summary>
          <ul className="mt-1 space-y-0.5 pl-4">
            <li>
              Desktop <span className="kss-num text-ink">{HERO_VIDEO_SPEC.desktop}</span>, HP{' '}
              <span className="kss-num text-ink">{HERO_VIDEO_SPEC.mobile}</span>
            </li>
            <li>{HERO_VIDEO_SPEC.rules}</li>
            <li>Video belum bisa diunggah dari admin; kirim berkasnya ke tim teknis.</li>
          </ul>
        </details>
      </div>

      <Field label="Teks alternatif gambar" value={media.alt} onChange={(alt) => setMedia({ alt })} error={error('media.alt')} max={200} />
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label="Fokus potongan (desktop)"
          value={media.focus?.desktop ?? '50% 50%'}
          options={focusOptions(media.focus?.desktop)}
          onChange={(desktop) => setMedia({ focus: { ...media.focus, desktop } })}
        />
        <SelectField
          label="Fokus potongan (HP)"
          value={media.focus?.mobile ?? '50% 50%'}
          options={focusOptions(media.focus?.mobile)}
          onChange={(mobile) => setMedia({ focus: { ...media.focus, mobile } })}
        />
      </div>

      <Field label="Judul" value={slide.title} onChange={(title) => onChange({ title })} error={error('title')} max={60} />
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field label="Teks kecil di atas judul" value={slide.eyebrow ?? ''} onChange={(eyebrow) => onChange({ eyebrow })} error={error('eyebrow')} max={60} />
        <Field label="Nama tab" value={slide.tab} onChange={(tab) => onChange({ tab })} error={error('tab')} max={40} />
      </div>
      <Field label="Kalimat penjelas" multiline value={slide.body ?? ''} onChange={(body) => onChange({ body })} error={error('body')} max={140} />

      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field label="Tombol utama" value={slide.primary.label} onChange={(label) => cta('primary', { label })} error={error('primary.label')} max={40} />
        <Field label="Tautan tombol utama" value={slide.primary.href} onChange={(href) => cta('primary', { href })} error={error('primary.href')} />
        <Field label="Tombol kedua (opsional)" value={slide.secondary?.label ?? ''} onChange={(label) => cta('secondary', { label })} error={error('secondary.label')} max={40} />
        <Field label="Tautan tombol kedua" value={slide.secondary?.href ?? ''} onChange={(href) => cta('secondary', { href })} error={error('secondary.href')} />
      </div>

      <ScheduleFields value={slide} onChange={onChange} disabled={disabled} />
    </fieldset>
  );
}

function SlidePreview({ slide, device }: { slide: HeroSlide; device: Device }) {
  const wide = device === 'desktop';
  const text = (
    <div className={wide ? 'absolute bottom-[8%] left-[5%] w-[55%] text-white' : 'p-3 text-ink'}>
      {slide.eyebrow && <p className={`font-semibold ${wide ? 'text-[2cqw] text-orange-300' : 'text-meta text-orange-800'}`}>{slide.eyebrow}</p>}
      <p className={`mt-1 text-balance font-display font-extrabold leading-none tracking-tight ${wide ? 'text-[6cqw]' : 'text-[28px]'}`}>
        {slide.title || 'Judul slide'}
      </p>
      {wide && slide.body && <p className="mt-[1.5cqw] text-[2cqw] text-zinc-200">{slide.body}</p>}
      <div className={`flex gap-1.5 ${wide ? 'mt-[2.5cqw] text-[1.9cqw]' : 'mt-3 text-meta'} font-semibold`}>
        <span className="inline-flex items-center gap-1 rounded-full bg-accent px-[1.2em] py-[0.7em] text-white">
          {slide.primary.label || 'Tombol'}
          <ArrowRight aria-hidden className="h-[1em] w-[1em]" />
        </span>
        {slide.secondary?.label && (
          <span className={`inline-flex items-center gap-1 rounded-full px-[1.2em] py-[0.7em] ${wide ? 'bg-white text-ink' : 'bg-ink text-white'}`}>
            <MessageCircle aria-hidden className="h-[1em] w-[1em]" />
            {slide.secondary.label}
          </span>
        )}
      </div>
    </div>
  );
  return wide ? (
    <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-block-ink [container-type:inline-size]">
      <PreviewMedia media={slide.media} device={device} />
      <span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgb(20_20_20/0.94)_0%,rgb(20_20_20/0.76)_40%,rgb(20_20_20/0)_70%)]" />
      {text}
    </div>
  ) : (
    <div className="overflow-hidden rounded-md border border-line bg-paper">
      <div className="relative aspect-square">
        <PreviewMedia media={slide.media} device={device} sizes="300px" />
      </div>
      {text}
    </div>
  );
}

export function HeroEditor({ data, library }: { data: EditorData<'home.hero'>; library: MediaLibrary }) {
  const [selected, setSelected] = useState(0);
  const at = (slides: HeroSlide[]) => Math.min(selected, slides.length - 1);

  return (
    <ContentEditor
      contentKey="home.hero"
      data={data}
      clean={clean}
      summarize={summarize}
      errorLabel={errorLabel}
      previewTo={() => '/'}
      form={({ value, onChange, errors, disabled }) => {
        const index = at(value);
        const slide = value[index];
        const reorder = (from: number, to: number) => {
          if (to < 0 || to >= value.length) return;
          onChange(move(value, from, to));
          setSelected(to);
        };
        return (
          <div className="space-y-3">
            <SortableList
              label="Urutan slide"
              disabled={disabled}
              selected={index}
              onSelect={setSelected}
              onMove={reorder}
              rows={value.map((item) => ({
                id: item.id,
                title: item.title,
                note: item.tab,
                image: item.media.desktop,
                tag: scheduleTag(item, data.today),
              }))}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={disabled || value.length >= 5}
                onClick={() => {
                  onChange([...value, { ...slide, id: newId(), title: '', tab: `Slide ${value.length + 1}`, startsAt: undefined, endsAt: undefined }]);
                  setSelected(value.length);
                }}
                className="kss-btn-outline h-11 px-4 disabled:opacity-50"
              >
                <Plus aria-hidden className="h-4 w-4" />
                Tambah slide
              </button>
              <button
                type="button"
                disabled={disabled || value.length <= 1}
                onClick={() => {
                  onChange(value.filter((_, i) => i !== index));
                  setSelected(Math.max(0, index - 1));
                }}
                className="kss-btn-outline h-11 px-4 disabled:opacity-50"
              >
                <Trash2 aria-hidden className="h-4 w-4" />
                Hapus slide {index + 1}
              </button>
            </div>
            <SlideForm
              key={slide.id}
              slide={slide}
              index={index}
              errors={errors}
              disabled={disabled}
              library={library}
              onChange={(patch) => onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)))}
            />
          </div>
        );
      }}
      preview={(value) => <DevicePreview>{(device) => <SlidePreview slide={value[at(value)]} device={device} />}</DevicePreview>}
    />
  );
}
