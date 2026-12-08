'use client';

import React, { useState } from 'react';
import { Field } from '@/components/admin/Field';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { MEDIA_SPECS } from '@/lib/media/specs';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { ServiceMedia } from '@/components/service/ServiceMedia';
import { SlotImage } from '@/components/ui/SlotImage';
import { ServicePrice } from '@/components/ui/ServicePrice';
import { parsePrice, serviceInputSchema } from '@/lib/catalog/admin-input';
import type { AdminService } from '@/lib/data/repos/types';
import type { MediaLibrary } from '@/lib/media/library';
import { saveServiceAction } from '../actions';
import { SaveBar, useSave } from '../SaveBar';

const joinLines = (items?: string[]) => (items ?? []).join('\n');
const splitLines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean);

export function ServiceForm({
  service,
  library,
  canEdit,
  reason,
}: {
  service: AdminService;
  library: MediaLibrary;
  canEdit: boolean;
  reason?: string;
}) {
  const { pending, result, save, reset } = useSave();
  const [title, setTitle] = useState(service.title);
  const [summary, setSummary] = useState(service.summary);
  const [duration, setDuration] = useState(service.duration);
  const [price, setPrice] = useState(service.priceFromIdr?.toString() ?? '');
  const [badge, setBadge] = useState(service.badge ?? '');
  const [features, setFeatures] = useState(service.features.join('\n'));
  const [includes, setIncludes] = useState(joinLines(service.body.includes));
  const [excludes, setExcludes] = useState(joinLines(service.body.excludes));
  const [steps, setSteps] = useState(joinLines(service.body.steps));
  const [active, setActive] = useState(service.active);
  const [image, setImage] = useState(service.body.image);

  const value = {
    title,
    summary,
    duration,
    priceFromIdr: parsePrice(price),
    badge: badge.trim() || null,
    features: splitLines(features),
    includes: splitLines(includes),
    excludes: splitLines(excludes),
    steps: splitLines(steps),
    active,
    image,
  };
  const parsed = serviceInputSchema.safeParse(value);
  const errors = Object.fromEntries(
    (parsed.success ? [] : parsed.error.issues).map((issue) => [String(issue.path[0]), issue.message])
  );
  const first = parsed.success ? undefined : parsed.error.issues[0];
  const edit = (set: (next: string) => void) => (next: string) => {
    reset();
    set(next);
  };

  return (
    <div>
      {reason && <StorageOffNotice reason={reason} />}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <fieldset disabled={!canEdit || pending} className="min-w-0 space-y-3 rounded-lg border border-line bg-white p-4">
          <legend className="sr-only">Isi jasa</legend>
          <Field label="Nama jasa" value={title} onChange={edit(setTitle)} error={errors.title} max={80} />
          <Field label="Deskripsi" value={summary} onChange={edit(setSummary)} error={errors.summary} max={600} multiline />
          <Field label="Lama pengerjaan" value={duration} onChange={edit(setDuration)} error={errors.duration} max={60} />
          <Field label="Biaya jasa mulai (rupiah)" value={price} onChange={edit(setPrice)} error={errors.priceFromIdr} hint="Kosongkan bila belum ada daftar harga: situs menulis tanya harga." />
          <Field label="Label (opsional)" value={badge} onChange={edit(setBadge)} error={errors.badge} max={30} />
          <Field label="Cakupan pekerjaan, satu per baris" value={features} onChange={edit(setFeatures)} error={errors.features} multiline />
          <Field label="Yang termasuk, satu per baris" value={includes} onChange={edit(setIncludes)} error={errors.includes} multiline hint="Kosongkan untuk memakai cakupan pekerjaan di atas." />
          <Field label="Yang tidak termasuk, satu per baris" value={excludes} onChange={edit(setExcludes)} error={errors.excludes} multiline hint="Kosongkan untuk teks bawaan: biaya komponen pengganti dihitung terpisah." />
          <Field label="Langkah kerja, satu per baris" value={steps} onChange={edit(setSteps)} error={errors.steps} multiline hint="Maksimal 8 langkah. Kosongkan untuk 4 langkah umum." />
          <label className="flex min-h-11 items-center gap-3 text-body font-semibold text-ink">
            <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} className="h-5 w-5 accent-ink" />
            Tampilkan di situs
          </label>
          <div className="flex flex-wrap gap-2">
            <MediaPicker
              label="Ganti gambar"
              spec={MEDIA_SPECS.service}
              library={library}
              disabled={!canEdit || pending}
              onPick={(item) => {
                reset();
                setImage({ desktop: item.url, alt: item.alt || title, kind: item.kind, width: item.width, height: item.height, mediaId: item.id });
              }}
            />
            {image && (
              <button type="button" onClick={() => setImage(undefined)} className="kss-btn-outline h-11 px-4">
                Pakai gambar bawaan
              </button>
            )}
          </div>
        </fieldset>

        <div className="kss-card min-w-0 overflow-hidden lg:sticky lg:top-4" aria-label="Pratinjau jasa">
          {image ? (
            <span className="relative block aspect-[4/3]">
              <SlotImage media={image} sizes="520px" />
            </span>
          ) : (
            <ServiceMedia slug={service.slug} sizes="520px" />
          )}
          <div className="p-4">
            <p className="kss-label text-zinc-500">{duration}</p>
            <p className="mt-1 font-display text-xl font-bold text-ink">{title || 'Nama jasa'}</p>
            <div className="mt-2">
              <ServicePrice price={value.priceFromIdr || undefined} className="text-xl text-ink" />
            </div>
            <p className="mt-2 text-body-sm text-ink-soft">{summary}</p>
            {(value.excludes.length > 0 || value.steps.length > 0) && (
              <div className="mt-3 space-y-3 border-t border-line pt-3 text-body-sm">
                {value.excludes.length > 0 && (
                  <div>
                    <p className="kss-label text-zinc-500">Tidak termasuk</p>
                    <ul className="mt-1 space-y-1 text-ink">
                      {value.excludes.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {value.steps.length > 0 && (
                  <div>
                    <p className="kss-label text-zinc-500">Langkah kerja</p>
                    <ol className="mt-1 list-inside list-decimal space-y-1 text-ink">
                      {value.steps.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <SaveBar
        back="/admin/katalog/jasa"
        issue={canEdit ? first?.message : undefined}
        result={result}
        disabled={!canEdit || pending}
        onSave={() => save(() => saveServiceAction(service.slug, value))}
      />
    </div>
  );
}
