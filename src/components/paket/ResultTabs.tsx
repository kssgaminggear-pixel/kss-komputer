'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface ResultPanel {
  id: 'pas' | 'bawah' | 'atas' | 'terdekat';
  label: string;
  /** Jumlah kartu di panel; ditampilkan di tab bila ada. */
  count?: number;
  title: string;
  content: React.ReactNode;
}

/**
 * Tab hasil rekomendasi. Semua panel ada di HTML dari server: tanpa JavaScript semuanya tampil
 * bertumpuk dengan judulnya. Setelah halaman siap, tab muncul dan panel lain disembunyikan.
 */
export function ResultTabs({ panels }: { panels: ResultPanel[] }) {
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(panels[0].id);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = window.location.hash.replace('#hasil-', '');
    const match = panels.find((panel) => panel.id === fromHash);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tab hanya muncul setelah halaman hidup
    if (match) setActive(match.id);
    setReady(true);
  }, [panels]);

  const select = (id: ResultPanel['id'], focus = false) => {
    setActive(id);
    window.history.replaceState(null, '', `#hasil-${id}`);
    if (focus) refs.current[id]?.focus();
    // Bila tab sudah menempel di atas, bawa awal panel ke layar.
    const bar = top.current;
    if (bar && bar.getBoundingClientRect().top <= 120) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      bar.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  const onKey = (event: React.KeyboardEvent, index: number) => {
    const last = panels.length - 1;
    const next =
      event.key === 'ArrowRight' ? (index + 1) % panels.length
      : event.key === 'ArrowLeft' ? (index + last) % panels.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : -1;
    if (next < 0) return;
    event.preventDefault();
    select(panels[next].id, true);
  };

  const tabs = ready && panels.length > 1;

  return (
    <div ref={top} className="scroll-mt-28">
      {tabs && (
        <div className="sticky top-14 z-30 -mx-4 border-b border-line bg-paper px-4 py-2 sm:mx-0 sm:px-0 md:top-[57px] lg:top-[106px]">
          <div role="tablist" aria-label="Kelompok rekomendasi" className="flex snap-x gap-2 overflow-x-auto [scrollbar-width:none]">
            {panels.map((panel, index) => {
              const selected = panel.id === active;
              return (
                <button
                  key={panel.id}
                  ref={(node) => {
                    refs.current[panel.id] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${panel.id}`}
                  aria-selected={selected}
                  aria-controls={`panel-${panel.id}`}
                  aria-label={panel.count ? `${panel.label}, ${panel.count} pilihan` : panel.label}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(panel.id)}
                  onKeyDown={(event) => onKey(event, index)}
                  className={`kss-chip h-11 shrink-0 snap-start whitespace-nowrap ${selected ? 'kss-chip-active' : ''}`}
                >
                  {panel.label}
                  {panel.count ? <span className="kss-num ml-1.5 text-meta opacity-80">{panel.count}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {panels.map((panel) => (
        <section
          key={panel.id}
          id={`panel-${panel.id}`}
          role={tabs ? 'tabpanel' : undefined}
          aria-labelledby={tabs ? `tab-${panel.id}` : undefined}
          tabIndex={tabs ? 0 : undefined}
          hidden={tabs && panel.id !== active}
          className="pt-5 outline-none first:pt-0 [&:not(:first-child)]:mt-6"
        >
          <h3 className="mb-3 text-title text-ink">{panel.title}</h3>
          {panel.content}
        </section>
      ))}
    </div>
  );
}
