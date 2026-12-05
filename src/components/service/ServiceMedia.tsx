'use client';

import React from 'react';
import { Wrench } from 'lucide-react';
import { SlotImage } from '@/components/ui/SlotImage';
import { getSlot } from '@/lib/media/slots';
import { Morph } from '@/components/ui/Morph';
import { useServiceImage } from '@/components/layout/SiteData';

/** Urutan gambar: cutout khusus, lalu ilustrasi layanan, lalu ikon bila belum ada gambar. */
export function ServiceMedia({
  slug,
  sizes,
  lcp = false,
  morph = false,
}: {
  slug: string;
  sizes: string;
  lcp?: boolean;
  /** Hubungkan gambar kartu dengan gambar di halaman detail layanan. */
  morph?: boolean;
}) {
  const custom = useServiceImage(slug);
  const slot = [`jasa.${slug}.cutout`, `jasa.${slug}`].find((id) => getSlot(id));
  return (
    <Morph name={morph ? `jasa-${slug}` : undefined}>
      <span className="relative flex aspect-[4/3] items-center justify-center bg-shape-clay">
        {custom ? (
          <SlotImage media={custom} sizes={sizes} lcp={lcp} />
        ) : slot ? (
          <SlotImage slot={slot} sizes={sizes} lcp={lcp} />
        ) : (
          <Wrench aria-hidden className="h-10 w-10 text-ink/55" strokeWidth={1.5} />
        )}
      </span>
    </Morph>
  );
}
