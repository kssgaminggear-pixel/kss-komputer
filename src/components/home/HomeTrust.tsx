import React from 'react';
import { Activity, Clock, MapPin, ShieldCheck } from 'lucide-react';
import { STORE_OPERATIONAL_HOURS, STORE_STREET } from '@/lib/constants';

/** Hanya fakta yang sudah tampil di situs; tanpa klaim baru. */
const FACTS = [
  { icon: MapPin, title: 'Mangga Dua, Jakarta', detail: STORE_STREET },
  { icon: Clock, title: 'Buka Senin - Sabtu', detail: STORE_OPERATIONAL_HOURS.replace('Senin - Sabtu, ', '') },
  { icon: Activity, title: 'Stress test 24 jam', detail: 'Untuk PC rakitan' },
  { icon: ShieldCheck, title: 'Garansi distributor', detail: 'Sesuai ketentuan produk' },
];

export function HomeTrust() {
  return (
    <section aria-label="Info toko" className="py-3 lg:py-7">
      <div className="kss-container">
        {/* Di HP berupa rak geser; bisa difokus agar dapat digeser lewat keyboard. */}
        <ul
          tabIndex={0}
          className="kss-focusable -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-line lg:overflow-visible lg:px-0"
        >
          {FACTS.map(({ icon: Icon, title, detail }) => (
            <li key={title} className="flex w-[66%] shrink-0 snap-start items-start gap-3 border-l border-line pl-3 sm:w-auto lg:border-l-0 lg:px-6 lg:first:pl-0">
              <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" strokeWidth={1.75} />
              <span className="min-w-0">
                <span className="block text-body font-semibold text-ink">{title}</span>
                <span className="block text-meta text-zinc-500">{detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
