'use client';

import React, { useState } from 'react';
import Form from 'next/form';
import { Check } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';
import { BUDGET_MAX, BUDGET_MIN, parseBudget, USE_CASES, USE_CASE_META, formatBudgetShort, type UseCase } from '@/lib/catalog/use-case';

/**
 * Langkah 1 (jenis) dan 2 (budget) dalam satu form GET. Hasil dirender server dari parameter URL,
 * jadi tautan hasil bisa dibagikan dan tetap jalan tanpa JavaScript.
 */
export function PaketFinderForm({
  counts,
  initialJenis = null,
  initialBudget = '',
  serverError,
}: {
  counts: Record<UseCase, number>;
  initialJenis?: UseCase | null;
  initialBudget?: string;
  serverError?: string;
}) {
  const [jenis, setJenis] = useState<UseCase | null>(initialJenis);
  const [budget, setBudget] = useState(initialBudget);
  const [error, setError] = useState<string | undefined>(serverError);

  const pickBudget = (value: number) => {
    setBudget(value.toLocaleString('id-ID'));
    setError(undefined);
  };

  const range = USE_CASE_META[jenis ?? 'gaming'].slider;
  const parsed = parseBudget(budget);
  const sliderValue = Math.min(range.max, Math.max(range.min, parsed ?? range.min));
  const SLIDER_STEP = 500_000;

  return (
    <Form
      action="/paket-rakitan"
      scroll={false}
      onSubmit={(event) => {
        if (parseBudget(budget) === null) {
          event.preventDefault();
          setError(`Isi budget antara ${formatBudgetShort(BUDGET_MIN)} dan ${formatBudgetShort(BUDGET_MAX)}.`);
        }
      }}
      className="space-y-8"
    >
      <fieldset>
        <legend className="text-h2 text-ink">
          <span className="kss-num mr-2 text-zinc-500">1</span>Mau dipakai untuk apa?
        </legend>
        <div role="radiogroup" className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {USE_CASES.map((id) => {
            const meta = USE_CASE_META[id];
            const checked = jenis === id;
            return (
              <label key={id} className="group relative block cursor-pointer">
                <input
                  type="radio"
                  name="jenis"
                  value={id}
                  checked={checked}
                  required
                  onChange={() => setJenis(id)}
                  className="peer sr-only"
                />
                <span className="kss-card relative flex h-full flex-col overflow-hidden border-2 border-transparent transition-colors group-hover:border-zinc-300 peer-checked:border-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ink peer-focus-visible:ring-offset-2">
                  <span className="relative block aspect-[4/3] bg-paper-deep">
                    {meta.illustration ? (
                      <MediaImage src={meta.image} alt="" sizes="(min-width: 1024px) 280px, 45vw" className="object-cover" />
                    ) : (
                      <span className="absolute inset-0 flex items-end justify-center pt-4">
                        <span className="relative block aspect-[4/5] h-[92%]">
                          <MediaImage src={meta.image} alt="" sizes="(min-width: 1024px) 220px, 40vw" className="object-contain object-bottom" />
                        </span>
                      </span>
                    )}
                    {meta.illustration && <span className="kss-tag kss-tag-soft absolute left-2 top-2">Ilustrasi</span>}
                    {checked && (
                      <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-white" aria-hidden>
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </span>
                  <span className="flex flex-1 flex-col p-3">
                    <span className="font-display text-lg font-bold text-ink">{meta.label}</span>
                    <span className="mt-1 text-body-sm text-ink-soft">{meta.blurb}</span>
                    <span className="mt-2 flex flex-wrap gap-1">
                      {meta.pills.map((pill) => (
                        <span key={pill} className="kss-spec-pill">{pill}</span>
                      ))}
                    </span>
                    <span className="mt-auto pt-2 text-meta text-zinc-500">
                      {counts[id] > 0 ? `${counts[id]} pilihan` : 'Rakit custom'}
                    </span>
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div id="budget">
        <h2 className="text-h2 text-ink">
          <span className="kss-num mr-2 text-zinc-500">2</span>Berapa budget Anda?
        </h2>
        <div className="mt-4 flex max-w-xl flex-col gap-3">
          <label htmlFor="f-budget" className="sr-only">Budget dalam rupiah</label>
          <div className="relative">
            <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-body font-semibold text-zinc-500">Rp</span>
            <input
              id="f-budget"
              name="budget"
              inputMode="numeric"
              autoComplete="off"
              placeholder="8.000.000"
              value={budget}
              onChange={(event) => {
                setBudget(event.target.value);
                setError(undefined);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'f-budget-error' : 'f-budget-hint'}
              className="kss-input h-14 w-full rounded-full pl-12 text-lg font-semibold"
            />
          </div>
          <div>
            <input
              type="range"
              aria-label="Geser untuk mengubah budget"
              aria-valuetext={formatBudgetShort(sliderValue)}
              min={range.min}
              max={range.max}
              step={SLIDER_STEP}
              value={sliderValue}
              onChange={(event) => pickBudget(Number(event.target.value))}
              className="h-11 w-full cursor-pointer accent-ink"
            />
            <div className="flex justify-between text-meta text-zinc-500" aria-hidden>
              <span>{formatBudgetShort(range.min)}</span>
              <span className="font-semibold text-ink">{parsed ? formatBudgetShort(parsed) : ''}</span>
              <span>{formatBudgetShort(range.max)}</span>
            </div>
          </div>
          {error ? (
            <p id="f-budget-error" role="alert" className="text-body-sm font-semibold text-red-700">{error}</p>
          ) : (
            <p id="f-budget-hint" className="text-meta text-zinc-500">
              Bisa ditulis 8jt atau 8.000.000. Harga total sudah termasuk perakitan dan instalasi.
            </p>
          )}
          {jenis && (
            <ul aria-label="Budget cepat" className="flex flex-wrap gap-2">
              {USE_CASE_META[jenis].presets.map((value) => (
                <li key={value}>
                  <button
                    type="button"
                    onClick={() => pickBudget(value)}
                    className="inline-flex h-11 items-center rounded-full border border-line bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink"
                  >
                    {formatBudgetShort(value)}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="submit" className="kss-btn-primary mt-2 h-12 w-full sm:w-auto sm:self-start sm:px-8">
            Lihat rekomendasi
          </button>
        </div>
      </div>
    </Form>
  );
}
