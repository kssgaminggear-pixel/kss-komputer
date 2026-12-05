import React from 'react';
import { ChapterHeader } from '@/components/ui/ChapterHeader';
import { SlotImage } from '@/components/ui/SlotImage';
import { StatStrip, type Stat } from '@/components/ui/StatStrip';

const STEPS = [
  { title: 'Konsultasi', detail: 'Cek kebutuhan, socket, RAM, dan daya.', slot: 'home.konsultasi' },
  { title: 'Rakit', detail: 'Perakitan dan penataan kabel yang rapi.', slot: 'jasa.rakit-pc-custom' },
  { title: 'Uji', detail: 'Stress test 24 jam, suhu dipantau.', slot: 'jasa.service-troubleshoot-hardware' },
  { title: 'Ambil / kirim', detail: 'Cek akhir, lalu diserahkan ke Anda.', slot: 'jasa.rakit-pc-cable-management-premium' },
];

export function HomeProcess({ stats, number, title }: { stats: Stat[]; number: string; title: string }) {
  return (
    <section aria-labelledby="alur-kerja" className="kss-block-butter kss-wave-top mt-3.5 py-6 md:mt-6 lg:py-20">
      <div className="kss-container">
        <ChapterHeader number={number} label="Proses" id="alur-kerja" title={title} />
        {/* Di HP berupa rak geser; bisa difokus agar dapat digeser lewat keyboard. */}
        <ol tabIndex={0} aria-label="Langkah pengerjaan" className="kss-focusable kss-rail mt-6 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4 lg:gap-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="kss-reveal overflow-hidden rounded-md bg-paper">
              <div className="relative aspect-[2/1] sm:aspect-[4/3]">
                <SlotImage slot={step.slot} sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 80vw" labelClassName="right-2 top-2" />
              </div>
              <div className="p-3 sm:p-4 lg:p-5">
                <span aria-hidden className="kss-num block text-[2.5rem] lg:text-[3.5rem] font-semibold leading-none text-orange-800">
                  {index + 1}
                </span>
                <h3 className="mt-1 font-display text-xl sm:mt-3 font-bold text-ink">{step.title}</h3>
                <p className="mt-1 text-body-sm text-ink-soft">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <StatStrip stats={stats} className="mt-8 lg:mt-12" />
      </div>
    </section>
  );
}
