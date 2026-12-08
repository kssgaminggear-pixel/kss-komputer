'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ContentEditor, type FormProps } from '@/components/admin/ContentEditor';
import { DevicePreview, PreviewMedia } from '@/components/admin/DevicePreview';
import { Field, SelectField } from '@/components/admin/Field';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { MEDIA_SPECS } from '@/lib/media/specs';
import { ScheduleFields, scheduleTag } from '@/components/admin/ScheduleFields';
import { SortableList, move } from '@/components/admin/SortableList';
import { MediaImage } from '@/components/ui/MediaImage';
import type { EditorData } from '@/lib/content/editor';
import type { PromoBanner } from '@/lib/content/types';
import type { LibraryItem, MediaLibrary } from '@/lib/media/library';

const PLACEMENT: Record<PromoBanner['placement'], string> = {
  both: 'Beranda dan Toko',
  home: 'Beranda saja',
  toko: 'Toko saja',
};

const optional = (value?: string) => (value?.trim() ? value : undefined);
const clean = (banners: PromoBanner[]): PromoBanner[] =>
  banners.map((banner) => ({ ...banner, startsAt: optional(banner.startsAt), endsAt: optional(banner.endsAt) }));

const summarize = (banners: PromoBanner[]) =>
  banners.length ? `${banners.length} banner: ${banners.map((banner) => banner.title || 'tanpa judul').join(' / ')}` : 'Tanpa banner';

const errorLabel = (path: string) => (path ? `Banner ${Number(path.split('.')[0]) + 1}:` : '');

const media = (item: LibraryItem): PromoBanner['media'] => ({
  desktop: item.url,
  alt: item.alt,
  kind: item.kind,
  width: item.width,
  height: item.height,
  mediaId: item.id,
});

function BannerForm({
  banner,
  index,
  errors,
  disabled,
  library,
  onChange,
}: {
  banner: PromoBanner;
  index: number;
  errors: FormProps<PromoBanner[]>['errors'];
  disabled: boolean;
  library: MediaLibrary;
  onChange: (patch: Partial<PromoBanner>) => void;
}) {
  const error = (field: string) => errors[`${index}.${field}`];
  return (
    <fieldset className="min-w-0 space-y-3 rounded-lg border border-line bg-white p-4" disabled={disabled}>
      <legend className="sr-only">Isi banner {index + 1}</legend>
      <h2 className="text-title text-ink">Banner {index + 1}</h2>
      <div>
        <span className="relative block aspect-[2/1] overflow-hidden rounded-md bg-paper-deep">
          <MediaImage src={banner.media.desktop} alt={banner.media.alt} sizes="520px" />
        </span>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <MediaPicker label="Ganti gambar" spec={MEDIA_SPECS.banner} library={library} disabled={disabled} onPick={(item) => onChange({ media: media(item) })} />
        </div>
      </div>
      <Field
        label="Teks alternatif gambar"
        value={banner.media.alt}
        onChange={(alt) => onChange({ media: { ...banner.media, alt } })}
        error={error('media.alt')}
        max={200}
      />
      <Field label="Nama banner (hanya terlihat di admin)" value={banner.title} onChange={(title) => onChange({ title })} error={error('title')} max={60} />
      <Field label="Tautan saat diklik" value={banner.href} onChange={(href) => onChange({ href })} error={error('href')} hint="Contoh: /toko atau /paket-rakitan" />
      <SelectField
        label="Tampil di"
        value={banner.placement}
        options={Object.entries(PLACEMENT)}
        onChange={(placement) => onChange({ placement: placement as PromoBanner['placement'] })}
      />
      <ScheduleFields value={banner} onChange={onChange} disabled={disabled} />
    </fieldset>
  );
}

export function BannerEditor({ data, library }: { data: EditorData<'promo.banners'>; library: MediaLibrary }) {
  const [selected, setSelected] = useState(0);
  const at = (banners: PromoBanner[]) => Math.max(0, Math.min(selected, banners.length - 1));

  return (
    <ContentEditor
      contentKey="promo.banners"
      data={data}
      clean={clean}
      summarize={summarize}
      errorLabel={errorLabel}
      previewTo={(value) => (value[at(value)]?.placement === 'toko' ? '/toko' : '/')}
      form={({ value, onChange, errors, disabled }) => {
        const index = at(value);
        const banner = value[index];
        return (
          <div className="space-y-3">
            <SortableList
              label="Urutan banner"
              disabled={disabled}
              selected={index}
              onSelect={setSelected}
              onMove={(from, to) => {
                if (to < 0 || to >= value.length) return;
                onChange(move(value, from, to));
                setSelected(to);
              }}
              rows={value.map((item) => ({
                id: item.id,
                title: item.title,
                note: PLACEMENT[item.placement],
                image: item.media.desktop,
                tag: scheduleTag(item, data.today),
              }))}
            />
            <div className="flex flex-wrap gap-2">
              <MediaPicker
                label="Tambah banner"
                spec={MEDIA_SPECS.banner}
                library={library}
                disabled={disabled || value.length >= 8}
                onPick={(item) => {
                  onChange([
                    ...value,
                    { id: `banner-${Date.now().toString(36)}`, title: item.alt.slice(0, 60), href: '/toko', media: media(item), placement: 'both' },
                  ]);
                  setSelected(value.length);
                }}
              />
              {banner && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(value.filter((_, i) => i !== index));
                    setSelected(Math.max(0, index - 1));
                  }}
                  className="kss-btn-outline h-11 px-4 disabled:opacity-50"
                >
                  <Trash2 aria-hidden className="h-4 w-4" />
                  Hapus banner {index + 1}
                </button>
              )}
            </div>
            {banner ? (
              <BannerForm
                key={banner.id}
                banner={banner}
                index={index}
                errors={errors}
                disabled={disabled}
                library={library}
                onChange={(patch) => onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)))}
              />
            ) : (
              <p className="rounded-lg border border-line bg-white p-4 text-body-sm text-ink-soft">Belum ada banner. Tekan Tambah banner.</p>
            )}
          </div>
        );
      }}
      preview={(value) => {
        const banner = value[at(value)];
        return (
          <DevicePreview>
            {(device) => (
              <div className="relative aspect-[2/1] overflow-hidden rounded-md bg-white">
                {banner ? (
                  <PreviewMedia media={banner.media} device={device} />
                ) : (
                  <p className="flex h-full items-center justify-center text-body-sm text-ink-soft">Tidak ada banner</p>
                )}
              </div>
            )}
          </DevicePreview>
        );
      }}
    />
  );
}
