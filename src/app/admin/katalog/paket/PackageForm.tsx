'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Field } from '@/components/admin/Field';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { MediaImage } from '@/components/ui/MediaImage';
import { Price } from '@/components/ui/Price';
import { packageInputSchema, parsePrice } from '@/lib/catalog/admin-input';
import type { AdminPackage } from '@/lib/data/repos/types';
import type { MediaLibrary } from '@/lib/media/library';
import { savePackageAction } from '../actions';
import { SaveBar, useSave } from '../SaveBar';

export function PackageForm({
  entry,
  defaultImage,
  library,
  canEdit,
  reason,
}: {
  entry: AdminPackage;
  defaultImage?: string;
  library: MediaLibrary;
  canEdit: boolean;
  reason?: string;
}) {
  const { base, overlay } = entry;
  const { pending, result, save, reset } = useSave();
  const [title, setTitle] = useState(overlay?.title ?? base.name);
  const [description, setDescription] = useState(overlay?.description ?? base.description);
  const [highlights, setHighlights] = useState((overlay?.highlights ?? base.highlights).join('\n'));
  const [gallery, setGallery] = useState(overlay?.gallery ?? []);
  const [featured, setFeatured] = useState(overlay?.featured ?? Boolean(base.featured));
  const [hidden, setHidden] = useState(overlay?.hidden ?? false);
  const [price, setPrice] = useState(overlay?.priceOverrideIdr?.toString() ?? '');

  const value = {
    title,
    description,
    highlights: highlights.split('\n').map((line) => line.trim()).filter(Boolean),
    gallery,
    featured,
    hidden,
    priceOverrideIdr: parsePrice(price),
  };
  const parsed = packageInputSchema.safeParse(value);
  const errors = Object.fromEntries(
    (parsed.success ? [] : parsed.error.issues).map((issue) => [String(issue.path[0]), issue.message])
  );
  const edit = (set: (next: string) => void) => (next: string) => {
    reset();
    set(next);
  };
  const photos: MediaLibrary = {
    ...library,
    uploads: library.uploads.filter((item) => item.kind === 'photo' && item.source !== 'ai'),
    builtin: library.builtin.filter((item) => item.kind === 'photo'),
  };

  return (
    <div>
      {reason && <StorageOffNotice reason={reason} />}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <fieldset disabled={!canEdit || pending} className="min-w-0 space-y-3 rounded-lg border border-line bg-white p-4">
          <legend className="sr-only">Isi paket</legend>
          <Field label="Nama paket" value={title} onChange={edit(setTitle)} error={errors.title} max={80} />
          <Field label="Deskripsi" value={description} onChange={edit(setDescription)} error={errors.description} max={400} multiline />
          <Field label="Label ringkas, satu per baris" value={highlights} onChange={edit(setHighlights)} error={errors.highlights} multiline />
          <Field
            label="Harga total manual (opsional)"
            value={price}
            onChange={edit(setPrice)}
            error={errors.priceOverrideIdr}
            hint="Kosong = ikuti Tokopedia. Harga manual tercatat di log audit."
          />
          <p className="text-body-sm text-ink-soft">
            Harga di Tokopedia: <Price value={base.totalBundlePrice} className="text-ink" />
          </p>
          <label className="flex min-h-11 items-center gap-3 text-body font-semibold text-ink">
            <input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} className="h-5 w-5 accent-ink" />
            Unggulan
          </label>
          <label className="flex min-h-11 items-center gap-3 text-body font-semibold text-ink">
            <input type="checkbox" checked={hidden} onChange={(event) => setHidden(event.target.checked)} className="h-5 w-5 accent-ink" />
            Sembunyikan dari situs
          </label>
          <div>
            <p className="kss-field-label">Foto (yang pertama jadi sampul)</p>
            <ul className="mt-1 grid grid-cols-3 gap-2">
              {gallery.map((url, index) => (
                <li key={url} className="overflow-hidden rounded-md border border-line">
                  <span className="relative block aspect-square bg-paper-deep">
                    <MediaImage src={url} alt={`Foto ${index + 1}`} sizes="160px" />
                  </span>
                  <button type="button" onClick={() => setGallery(gallery.filter((item) => item !== url))} className="flex h-11 w-full items-center justify-center gap-1.5 text-meta font-semibold text-ink">
                    <Trash2 aria-hidden className="h-4 w-4" />
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2">
              <MediaPicker
                label="Tambah foto"
                library={photos}
                disabled={!canEdit || pending || gallery.length >= 6}
                onPick={(item) => {
                  reset();
                  if (item.kind === 'photo' && item.source !== 'ai' && !gallery.includes(item.url)) setGallery([...gallery, item.url]);
                }}
              />
            </div>
            <p className="mt-1 text-meta text-zinc-500">Hanya foto asli. Tanpa pilihan, foto bawaan yang tampil.</p>
          </div>
        </fieldset>

        <div className="kss-card min-w-0 overflow-hidden lg:sticky lg:top-4" aria-label="Pratinjau paket">
          <span className="relative block aspect-[4/3] bg-block-ink">
            <MediaImage src={gallery[0] ?? defaultImage} alt="" sizes="520px" className="object-contain" fallbackLabel="Foto menyusul" />
          </span>
          <div className="p-4">
            <p className="font-display text-xl font-bold text-ink">{title || 'Nama paket'}</p>
            <p className="mt-1 text-body-sm text-ink-soft">{description}</p>
            <p className="kss-label mt-3 text-zinc-500">Total paket</p>
            <Price value={value.priceOverrideIdr || base.totalBundlePrice} className="text-2xl text-ink" />
            {hidden && <p className="kss-tag kss-tag-warn mt-2">Disembunyikan</p>}
          </div>
        </div>
      </div>
      <SaveBar
        back="/admin/katalog/paket"
        issue={canEdit && !parsed.success ? parsed.error.issues[0].message : undefined}
        result={result}
        disabled={!canEdit || pending}
        onSave={() => save(() => savePackageAction(base.slug, value))}
      />
    </div>
  );
}
