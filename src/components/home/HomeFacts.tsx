import React from 'react';
import { Price } from '@/components/ui/Price';
import type { ServicePackage } from '@/lib/types';

const PROCESS_STEPS: Array<[string, string]> = [
  ['Validasi', 'Cek socket, RAM, clearance, dan daya.'],
  ['Rakit', 'Perakitan rapi dengan cable management.'],
  ['Stress test', 'Uji beban CPU/GPU, pantau suhu.'],
  ['Serah terima', 'QC akhir dan packing aman.'],
];

const NUMBER = 'text-[1.375rem] leading-none text-ink sm:text-[clamp(2.5rem,5vw,4.5rem)]';
const LABEL = 'mt-1.5 block text-meta text-ink-soft sm:mt-2 sm:text-body';

/** Angka hanya berasal dari data layanan atau copy yang sudah tayang. */
export function HomeFacts({ services }: { services: ServicePackage[] }) {
  const prices = services.map((service) => service.price).filter((price) => price > 0);
  return (
    <section aria-labelledby="alur-kerja" className="kss-block-butter kss-wave-top py-8 sm:py-12 lg:py-20">
      <div className="kss-container">
        <h2 id="alur-kerja" className="text-h2 text-ink">
          Dari cek sampai serah terima
        </h2>

        <ul className="mt-5 grid grid-cols-3 gap-3 sm:mt-8 sm:gap-6">
          <li>
            <span className={`kss-num block font-semibold ${NUMBER}`}>{services.length}</span>
            <span className={LABEL}>layanan jasa</span>
          </li>
          {prices.length > 0 && (
            <li>
              <Price value={Math.min(...prices)} className={`block ${NUMBER}`} />
              <span className={LABEL}>biaya jasa paling rendah</span>
            </li>
          )}
          <li>
            <span className={`block font-semibold ${NUMBER}`}>Gratis</span>
            <span className={LABEL}>konsultasi kebutuhan PC</span>
          </li>
        </ul>

        {/* Di HP berupa rak geser; bisa difokus agar dapat digeser lewat keyboard. */}
        <ol
          tabIndex={0}
          aria-label="Langkah pengerjaan"
          className="kss-focusable -mx-4 mt-6 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4"
        >
          {PROCESS_STEPS.map(([title, detail], index) => (
            <li key={title} className="w-[68%] shrink-0 snap-start rounded-lg bg-paper p-4 sm:w-auto sm:p-5">
              <span className="kss-num text-micro font-semibold text-orange-800">0{index + 1}</span>
              <h3 className="mt-3 text-title text-ink">{title}</h3>
              <p className="mt-1 text-body-sm text-ink-soft">{detail}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
