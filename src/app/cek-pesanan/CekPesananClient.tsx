'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, CalendarClock, Check, Circle, MessageCircle, Package, Search, User, Wrench } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PcbLines } from '@/components/ui/PcbLines';
import { SlotImage } from '@/components/ui/SlotImage';
import { StatusPill } from '@/components/ui/StatusPill';
import { useHydrated } from '@/lib/useHydrated';
import type { PublicBuildTracking } from '@/lib/types';
import { TRACKING_STAGES_ORDER, TRACKING_STAGE_LABELS } from '@/lib/constants';
import { useContact } from '@/components/layout/SiteData';
import { formatDateID } from '@/lib/utils';

const ORDER_TYPE_LABELS: Record<string, string> = {
  rakit_custom: 'Rakit PC Custom',
  rakit_paket: 'Rakit Paket Siap Pakai',
  servis: 'Servis & Perbaikan',
  cleaning: 'Deep Cleaning',
  upgrade: 'Upgrade Hardware',
};

function TrackingStatusContent({ trackings }: { trackings: PublicBuildTracking[] }) {
  const contact = useContact();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isHydrated = useHydrated();

  const initialCode = (searchParams.get('code') ?? '').trim().toUpperCase();
  const [inputCode, setInputCode] = useState(searchParams.get('code') ?? '');
  const [searchedCode, setSearchedCode] = useState(initialCode);

  const tracking = useMemo(() => {
    if (!searchedCode) return undefined;
    return trackings.find((t) => t.trackingCode.toUpperCase() === searchedCode);
  }, [trackings, searchedCode]);

  const stages = useMemo(() => {
    if (!tracking) return TRACKING_STAGES_ORDER;
    const needsDiagnosis =
      ['servis', 'upgrade', 'cleaning'].includes(tracking.orderType) ||
      tracking.stageHistory.some((entry) => entry.stage === 'diagnosis');
    return TRACKING_STAGES_ORDER.filter((stage) => stage !== 'diagnosis' || needsDiagnosis);
  }, [tracking]);

  const currentStageIndex = tracking ? stages.indexOf(tracking.currentStage) : -1;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = inputCode.trim().toUpperCase();
    setSearchedCode(clean);
    router.replace(clean ? `/cek-pesanan?code=${encodeURIComponent(clean)}` : '/cek-pesanan');
  };

  return (
    <div>
      <section className="kss-block kss-block-butter relative mt-2 overflow-hidden md:mt-3">
        <PcbLines className="-right-16 top-0 w-[32rem] text-ink opacity-[0.08]" />
        <div className="kss-container relative grid gap-6 py-6 lg:grid-cols-12 lg:items-center lg:py-12">
          <div className="lg:col-span-7">
            <StatusPill tone="ink">Halaman contoh</StatusPill>
            <h1 className="mt-3 text-h1-page text-balance text-ink">Contoh cek status rakit &amp; servis PC</h1>
            <p className="mt-2 max-w-[56ch] text-body text-ink-soft">
              Datanya bukan pesanan asli. Untuk status pengerjaan Anda,{' '}
              <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="kss-link">
                tanyakan ke teknisi lewat WhatsApp
              </a>
              .
            </p>

            <form onSubmit={handleSubmit} className="mt-5 rounded-lg bg-white p-4 sm:p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="tracking-code" className="kss-field-label">
                    Kode resi
                  </label>
                  <input
                    id="tracking-code"
                    type="text"
                    value={inputCode}
                    onChange={(event) => setInputCode(event.target.value)}
                    placeholder="TRK-KSS-001"
                    className="kss-input h-12 w-full font-mono text-base uppercase tracking-wide"
                  />
                </div>
                <div>
                  <label htmlFor="tracking-phone" className="kss-field-label">
                    4 digit akhir nomor WhatsApp
                  </label>
                  <input
                    id="tracking-phone"
                    type="text"
                    disabled
                    aria-describedby="tracking-phone-note"
                    placeholder="Belum dipakai"
                    className="kss-input h-12 w-full cursor-not-allowed bg-paper-deep text-base"
                  />
                  <p id="tracking-phone-note" className="mt-1 text-meta text-ink-soft">
                    Aktif saat pelacakan pesanan asli tersedia.
                  </p>
                </div>
              </div>
              <button type="submit" className="kss-btn-primary mt-4 h-12 w-full px-6 text-sm sm:w-auto">
                <Search aria-hidden className="h-4 w-4" />
                Cek status
              </button>
              <p className="mt-3 text-meta text-ink-soft">
                Kode contoh: <span className="kss-num">TRK-KSS-001 · TRK-KSS-002 · TRK-KSS-003</span>
              </p>
            </form>
          </div>
          <div className="relative hidden aspect-[4/3] overflow-hidden rounded-lg lg:col-span-5 lg:block">
            <SlotImage slot="jasa.service-troubleshoot-hardware" sizes="(min-width: 1024px) 500px, 1px" />
          </div>
        </div>
      </section>

      <div className="kss-container py-6 lg:py-10" aria-live="polite">
        {!isHydrated || !searchedCode ? (
          <EmptyState title="Belum ada kode yang dicek" description="Masukkan kode resi untuk melihat linimasa pengerjaan." />
        ) : !tracking ? (
          <div className="flex items-start gap-3 rounded-lg border border-red-700/25 bg-red-50 p-5">
            <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <div>
              <h2 className="text-title text-red-700">Kode resi tidak ditemukan</h2>
              <p className="mt-1 text-body-sm text-red-700">
                Kode <span className="font-mono font-bold">{searchedCode}</span> tidak terdaftar. Periksa kembali kode resi atau
                hubungi teknisi kami via WhatsApp.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
            <div className="rounded-lg border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="kss-label text-zinc-500">Kode Resi (contoh)</span>
                <span className="kss-tag kss-tag-neutral font-mono">{tracking.trackingCode}</span>
              </div>
              <h2 className="mt-3 text-h3 text-ink">{tracking.itemTitle}</h2>
              <ul className="mt-3 space-y-2 text-body-sm text-ink-soft">
                {[
                  { Icon: Package, text: ORDER_TYPE_LABELS[tracking.orderType] ?? tracking.orderType },
                  { Icon: User, text: tracking.customerName },
                  { Icon: CalendarClock, text: `Estimasi selesai: ${formatDateID(tracking.estimatedCompletion)}` },
                  { Icon: Wrench, text: `Update terakhir: ${formatDateID(tracking.updatedAt)}` },
                ].map(({ Icon, text }) => (
                  <li key={text} className="flex items-start gap-2">
                    <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                    {text}
                  </li>
                ))}
              </ul>
              {tracking.adminNotes && (
                <div className="mt-4 rounded-md bg-paper-deep p-3">
                  <p className="kss-label text-zinc-500">Catatan teknisi</p>
                  <p className="mt-1 text-body-sm text-ink">{tracking.adminNotes}</p>
                </div>
              )}
              <a
                href={`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(
                  `Halo Teknisi KSS Komputer, saya ingin menanyakan progres pengerjaan dengan kode resi *${tracking.trackingCode}* (${tracking.itemTitle}). Terima kasih!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="kss-btn-wa mt-4 h-11 w-full"
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
                Hubungi teknisi via WA
              </a>
            </div>

            <div className="rounded-lg border border-line bg-white p-5 lg:col-span-2">
              <h3 className="text-h3 text-ink">Progres pengerjaan</h3>
              <ol data-timeline className="mt-4">
                {stages.map((stage, index) => {
                  const entry = tracking.stageHistory.find((item) => item.stage === stage);
                  const isDone = index < currentStageIndex;
                  const isActive = index === currentStageIndex;

                  return (
                    <li key={stage} aria-current={isActive ? 'step' : undefined} className="relative flex gap-3 pb-5 last:pb-0">
                      {index < stages.length - 1 && (
                        <span aria-hidden className={`absolute bottom-0 left-[13px] top-7 w-0.5 ${isDone ? 'bg-ink' : 'bg-line'}`} />
                      )}
                      <span
                        className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                          isDone ? 'border-ink bg-ink text-white' : isActive ? 'border-orange-700 text-orange-700' : 'border-line text-zinc-500'
                        }`}
                      >
                        {isDone ? <Check aria-label="Selesai" className="h-4 w-4" /> : <Circle aria-hidden className="h-2.5 w-2.5" />}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-body font-semibold ${isDone || isActive ? 'text-ink' : 'text-zinc-500'}`}>
                            {TRACKING_STAGE_LABELS[stage] ?? stage}
                          </span>
                          {isActive && <StatusPill tone="accent">Sedang dikerjakan</StatusPill>}
                          {entry?.timestamp && <span className="kss-num text-micro text-zinc-500">{formatDateID(entry.timestamp)}</span>}
                        </div>
                        {entry?.notes && <p className="mt-1 text-body-sm text-zinc-600">{entry.notes}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CekPesananClient({ trackings }: { trackings: PublicBuildTracking[] }) {
  return (
    <div className="min-h-screen">
      <Suspense
        fallback={<div className="min-h-screen px-4 py-16 text-center text-body-sm text-zinc-500">Memuat halaman pelacakan...</div>}
      >
        <TrackingStatusContent trackings={trackings} />
      </Suspense>
    </div>
  );
}
