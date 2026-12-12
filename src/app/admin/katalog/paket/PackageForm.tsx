'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Field, SelectField } from '@/components/admin/Field';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { MEDIA_SPECS } from '@/lib/media/specs';
import { StorageOffNotice } from '@/components/admin/StorageOffNotice';
import { MediaImage } from '@/components/ui/MediaImage';
import { Price } from '@/components/ui/Price';
import { packageInputSchema, parsePrice } from '@/lib/catalog/admin-input';
import { SPEC_CATEGORIES, SPEC_LABELS, type SpecCategoryId } from '@/lib/catalog/spec-fields';
import { analyzeUseCases, specsToText, USE_CASES, USE_CASE_LABEL, type UseCase } from '@/lib/catalog/use-case';
import type { AdminPackage } from '@/lib/data/repos/types';
import type { MediaLibrary } from '@/lib/media/library';
import type { PackageSpec } from '@/lib/store-packages';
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
  const [specs, setSpecs] = useState<PackageSpec[]>(overlay?.specs ?? base.specs);
  const [gallery, setGallery] = useState(overlay?.gallery ?? []);
  const [featured, setFeatured] = useState(overlay?.featured ?? Boolean(base.featured));
  const [hidden, setHidden] = useState(overlay?.hidden ?? false);
  const [price, setPrice] = useState(overlay?.priceOverrideIdr?.toString() ?? '');
  const [manualKinds, setManualKinds] = useState<UseCase[] | null>(overlay?.useCases ?? null);

  const value = {
    title,
    description,
    specs,
    highlights: highlights.split('\n').map((line) => line.trim()).filter(Boolean),
    gallery,
    featured,
    hidden,
    priceOverrideIdr: parsePrice(price),
    useCases: manualKinds,
  };
  const autoKinds = analyzeUseCases({ name: title, specText: specsToText(specs) });
  const finalKinds = manualKinds ?? autoKinds.useCases;
  const parsed = packageInputSchema.safeParse(value);
  const errors = Object.fromEntries(
    (parsed.success ? [] : parsed.error.issues).map((issue) => [String(issue.path[0]), issue.message])
  );
  const specIssues = parsed.success ? [] : parsed.error.issues.filter((issue) => issue.path[0] === 'specs');
  const specError = (index: number, key: string) => specIssues.find((issue) => issue.path[1] === index && issue.path[2] === key)?.message;
  const specListError = specIssues.find((issue) => issue.path.length === 1)?.message;
  const changeSpecs = (next: PackageSpec[]) => {
    reset();
    setSpecs(next);
  };
  const patchSpec = (index: number, patch: Partial<PackageSpec>) => changeSpecs(specs.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const moveSpec = (index: number, step: -1 | 1) => {
    const next = [...specs];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    changeSpecs(next);
  };
  const freeCategories = SPEC_CATEGORIES.filter((id) => !specs.some((row) => row.category === id));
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
          <div>
            <p className="kss-field-label">Komponen paket (tanpa harga)</p>
            <ul className="space-y-3">
              {specs.map((row, index) => (
                <li key={row.category} className="space-y-2 rounded-md border border-line p-3">
                  <SelectField
                    label="Jenis"
                    value={row.category}
                    onChange={(next) => {
                      const category = next as SpecCategoryId;
                      const wasDefault = row.label === SPEC_LABELS[row.category as SpecCategoryId];
                      patchSpec(index, { category, label: wasDefault ? SPEC_LABELS[category] : row.label });
                    }}
                    options={SPEC_CATEGORIES.filter((id) => id === row.category || freeCategories.includes(id)).map((id) => [id, SPEC_LABELS[id]])}
                  />
                  <Field label="Label" value={row.label} onChange={(next) => patchSpec(index, { label: next })} error={specError(index, 'label')} max={40} />
                  <Field label="Nama komponen" value={row.name} onChange={(next) => patchSpec(index, { name: next })} error={specError(index, 'name')} max={120} />
                  <div className="flex gap-2">
                    <button type="button" aria-label={`Naikkan ${row.label}`} disabled={index === 0} onClick={() => moveSpec(index, -1)} className="flex h-11 w-11 items-center justify-center rounded-md border border-line text-ink disabled:opacity-40">
                      <ArrowUp aria-hidden className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label={`Turunkan ${row.label}`} disabled={index === specs.length - 1} onClick={() => moveSpec(index, 1)} className="flex h-11 w-11 items-center justify-center rounded-md border border-line text-ink disabled:opacity-40">
                      <ArrowDown aria-hidden className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => changeSpecs(specs.filter((_, i) => i !== index))} className="flex h-11 items-center gap-1.5 rounded-md border border-line px-3 text-meta font-semibold text-ink">
                      <Trash2 aria-hidden className="h-4 w-4" />
                      Hapus baris
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={freeCategories.length === 0}
              onClick={() => changeSpecs([...specs, { category: freeCategories[0], label: SPEC_LABELS[freeCategories[0]], name: '' }])}
              className="mt-2 flex h-11 items-center gap-1.5 rounded-md border border-line px-3 text-body-sm font-semibold text-ink disabled:opacity-40"
            >
              <Plus aria-hidden className="h-4 w-4" />
              Tambah komponen
            </button>
            <p className={`mt-1 text-meta ${specListError ? 'font-semibold text-red-700' : 'text-zinc-500'}`}>
              {specListError ?? 'Tulis nama dan spesifikasi saja. Harga satuan komponen tidak ditampilkan di situs.'}
            </p>
          </div>
          <fieldset className="space-y-2 rounded-md border border-line p-3">
            <legend className="kss-field-label px-1">Jenis PC (untuk pemandu di halaman Paket)</legend>
            <p className="text-body-sm text-ink-soft">
              Otomatis dari spesifikasi:{' '}
              <strong className="text-ink">{autoKinds.useCases.length ? autoKinds.useCases.map(USE_CASE_LABEL).join(', ') : 'tidak ada yang cocok'}</strong>
            </p>
            <label className="flex min-h-11 items-center gap-3 text-body font-semibold text-ink">
              <input
                type="checkbox"
                checked={manualKinds !== null}
                onChange={(event) => {
                  reset();
                  setManualKinds(event.target.checked ? (autoKinds.useCases.length ? autoKinds.useCases : ['gaming']) : null);
                }}
                className="h-5 w-5 accent-ink"
              />
              Atur manual
            </label>
            {manualKinds && (
              <ul className="grid grid-cols-2 gap-1" aria-label="Jenis PC manual">
                {USE_CASES.map((id) => (
                  <li key={id}>
                    <label className="flex min-h-11 items-center gap-2 text-body-sm text-ink">
                      <input
                        type="checkbox"
                        checked={manualKinds.includes(id)}
                        onChange={(event) => {
                          reset();
                          setManualKinds(USE_CASES.filter((kind) => (kind === id ? event.target.checked : manualKinds.includes(kind))));
                        }}
                        className="h-5 w-5 accent-ink"
                      />
                      {USE_CASE_LABEL(id)}
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {errors.useCases && <p className="text-meta font-semibold text-red-700">{errors.useCases}</p>}
            {finalKinds.length === 0 && !errors.useCases && (
              <p className="kss-tag kss-tag-warn">Paket ini tidak akan muncul di pemandu jenis PC</p>
            )}
          </fieldset>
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
                spec={MEDIA_SPECS.package}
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
            {finalKinds.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Jenis PC">
                {finalKinds.map((id) => (
                  <li key={id} className="kss-tag">
                    {USE_CASE_LABEL(id)}
                  </li>
                ))}
              </ul>
            )}
            <dl className="mt-3 divide-y divide-line rounded-md border border-line" aria-label="Komponen paket">
              {specs.map((row) => (
                <div key={row.category} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 px-3 py-2">
                  <dt className="text-meta text-zinc-600">{row.label}</dt>
                  <dd className="text-body-sm font-semibold text-ink">{row.name || 'Belum diisi'}</dd>
                </div>
              ))}
            </dl>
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
