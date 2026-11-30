'use client';

import React from 'react';
import { PcStage } from '@/components/three/PcStage';
import type { PartName } from '@/components/three/pcModel';
import type { ProductCategory } from '@/lib/types';

/** Kategori yang punya bentuk di model 3D. */
const MODEL_PART: Partial<Record<ProductCategory, PartName>> = {
  motherboard: 'board',
  gpu: 'gpu',
  ram: 'ram',
  ssd: 'ssd',
  cooler: 'cooler',
  psu: 'psu',
  case: 'case',
};

export interface IsiPart {
  category: ProductCategory;
  label: string;
  name: string;
  quantity: number;
}

/** Model ilustrasi: menunjukkan letak bagian di dalam PC, bukan rupa produk aslinya. Tanpa harga. */
export function PaketIsi3d({
  parts,
  active,
  onSelect,
}: {
  parts: IsiPart[];
  active: ProductCategory | null;
  onSelect: (category: ProductCategory | null) => void;
}) {
  const shown = parts.filter((part) => MODEL_PART[part.category]);
  const current = shown.find((part) => part.category === active);

  return (
    <section aria-labelledby="letak-bagian" data-isi-paket className="rounded-lg bg-block-ink p-4 text-zinc-100 sm:p-6">
      <h2 id="letak-bagian" className="font-display text-2xl font-bold text-white">Isi paket</h2>
      <p className="mt-1 text-body-sm text-zinc-300">
        Pilih bagian untuk melihat letaknya. Model ini ilustrasi, bukan rupa produk yang dipasang.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-center">
        <div>
          <PcStage
            mode="isi"
            label="letak bagian di dalam PC"
            sizes="(min-width: 768px) 420px, 100vw"
            focus={current ? MODEL_PART[current.category] : null}
          />
        </div>
        <div>
          <div role="group" aria-label="Bagian PC" className="flex flex-wrap gap-2">
            {shown.map((part) => {
              const selected = part.category === active;
              return (
                <button
                  key={part.category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(selected ? null : part.category)}
                  className={`min-h-11 rounded-full border px-4 text-body-sm font-semibold transition-colors ${
                    selected ? 'border-white bg-white text-ink' : 'border-white/40 text-white hover:border-white'
                  }`}
                >
                  {part.label}
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className="mt-3 min-h-12 text-body-sm text-zinc-200">
            {current ? `${current.label}: ${current.name}${current.quantity > 1 ? ` (${current.quantity}x)` : ''}` : ''}
          </p>
        </div>
      </div>
    </section>
  );
}