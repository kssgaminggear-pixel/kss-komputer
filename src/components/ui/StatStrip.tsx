import React from 'react';

export interface Stat {
  value: string;
  label: string;
}

/** Pita angka: hanya angka nyata dari data toko, tanpa klaim pelanggan atau penghargaan. */
export function StatStrip({ stats, className = '' }: { stats: Stat[]; className?: string }) {
  return (
    <dl className={`kss-stat-strip ${className}`}>
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col-reverse justify-end px-3 py-3 sm:py-6 lg:px-6">
          <dt className="mt-1.5 text-body-sm text-ink-soft">{stat.label}</dt>
          <dd className="kss-num whitespace-nowrap text-[clamp(2rem,4.5vw,3.75rem)] font-bold leading-none tracking-tight text-ink">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
