'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, MessageCircle, RotateCcw } from 'lucide-react';
import type { PublicPrebuiltPCDTO } from '@/lib/sanitizer';
import type { CatalogPaketItem } from '@/lib/catalog/types';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { ServiceMedia } from '@/components/service/ServiceMedia';
import { SlotImage } from '@/components/ui/SlotImage';
import { Price } from '@/components/ui/Price';
import type { ServicePackage } from '@/lib/types';
import {
  formatIDR,
  generateConsultationWAMessage,
  generateServiceBookingWAMessage,
  DEFAULT_WHATSAPP_PHONE,
} from '@/lib/format';
import { SERVICE_DEVICE_TYPES } from '@/lib/constants';
import { NAV_BACK, NAV_FORWARD } from '@/lib/motion';

type Goal = 'rakit' | 'upgrade' | 'servis';

export interface KonsultasiPrebuilt {
  card: Omit<CatalogPaketItem, 'priceIdr'>;
  totalBundlePrice: number;
  categoryTag: PublicPrebuiltPCDTO['categoryTag'];
}

interface KonsultasiClientProps {
  prebuilts: KonsultasiPrebuilt[];
  services: ServicePackage[];
}

const GOAL_OPTIONS: { id: Goal; label: string; description: string; image: string }[] = [
  {
    id: 'rakit',
    label: 'Rakit PC baru',
    description: 'Mulai dari nol sesuai budget dan kebutuhan.',
    image: 'jasa.rakit-pc-custom',
  },
  {
    id: 'upgrade',
    label: 'Upgrade PC lama',
    description: 'Tambah performa tanpa membeli unit baru.',
    image: 'jasa.upgrade-tambah-ram',
  },
  {
    id: 'servis',
    label: 'Konsultasi servis',
    description: 'PC atau laptop bermasalah dan butuh diagnosis.',
    image: 'jasa.service-troubleshoot-hardware',
  },
];
const USAGE_OPTIONS = [
  { id: 'gaming-1080p', label: 'Gaming 1080p', tags: ['gaming-1080p'] },
  { id: 'gaming-1440p', label: 'Gaming 1440p', tags: ['gaming-1440p'] },
  { id: 'gaming-4k', label: 'Gaming 4K', tags: ['sultan-4k'] },
  { id: 'creator', label: 'Editing / Desain', tags: ['creator'] },
  { id: 'workstation', label: '3D / AI / Workstation', tags: ['workstation'] },
  { id: 'office', label: 'Office / Administrasi', tags: ['office'] },
];

const SERVICE_NEEDS = [
  'Tidak menyala / mati total',
  'Cepat panas / restart sendiri',
  'Sangat lambat / lemot',
  'Upgrade SSD atau RAM',
  'Instalasi ulang OS',
  'Deep cleaning & repaste',
];

const BUDGET_MIN = 4_000_000;
const BUDGET_MAX = 50_000_000;
const BUDGET_STEP = 500_000;
const BUDGET_PRESETS = [7, 10, 15, 20, 30, 50];

const chip = (active: boolean) => `kss-chip h-11 px-4 ${active ? 'kss-chip-active' : ''}`;
const FIELD_LABEL = 'kss-field-label';

export default function KonsultasiClient({ prebuilts, services }: KonsultasiClientProps) {
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState<Goal>('rakit');
  const [budget, setBudget] = useState(10_000_000);
  const [problem, setProblem] = useState('');
  const [needs, setNeeds] = useState<string[]>([]);
  const [platform, setPlatform] = useState('Bebas');
  const [color, setColor] = useState('Bebas');
  const [formFactor, setFormFactor] = useState('PC only');
  const [deviceType, setDeviceType] = useState<string>(SERVICE_DEVICE_TYPES[0]);
  const [customerName, setCustomerName] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Di HP, pertanyaan baru harus terlihat setelah pindah langkah.
  const progressRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(1);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    const top = progressRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 80) progressRef.current?.scrollIntoView({ block: 'start' });
  }, [step]);

  const toggleNeed = (id: string) => {
    setNeeds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const selectedUsageTags = useMemo(
    () =>
      USAGE_OPTIONS.filter((option) => needs.includes(option.id)).flatMap((option) => option.tags),
    [needs]
  );

  const recommendations = useMemo(() => {
    if (goal === 'servis') {
      return [...services]
        .sort((a, b) => Number(b.popular || false) - Number(a.popular || false))
        .slice(0, 2);
    }

    const ranked = [...prebuilts].sort((a, b) => {
      const aMatch = selectedUsageTags.includes(a.categoryTag) ? 0 : 1;
      const bMatch = selectedUsageTags.includes(b.categoryTag) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return Math.abs(a.totalBundlePrice - budget) - Math.abs(b.totalBundlePrice - budget);
    });

    return ranked.slice(0, 2);
  }, [goal, services, prebuilts, selectedUsageTags, budget]);

  const activeNeeds = needs;
  const needsLabel = goal === 'servis'
    ? activeNeeds.length > 0
      ? activeNeeds.join(', ')
      : 'Konsultasi servis umum'
    : USAGE_OPTIONS.filter((option) => needs.includes(option.id))
        .map((option) => option.label)
        .join(', ') || 'Kebutuhan umum';

  const buildWaUrl = () => {
    if (goal === 'servis') {
      return generateServiceBookingWAMessage(DEFAULT_WHATSAPP_PHONE, {
        serviceTitle: 'Konsultasi Servis',
        customerName: customerName.trim() || 'Calon Konsumen',
        deviceType,
        problemDescription: `${problem.trim() || 'Butuh konsultasi servis.'}\nKebutuhan: ${needsLabel}`,
      });
    }

    return generateConsultationWAMessage(DEFAULT_WHATSAPP_PHONE, {
      customerName: customerName.trim() || undefined,
      budget,
      usageNeed: needsLabel,
      brandPreference: platform === 'Bebas' ? undefined : platform,
      targetResolution: color === 'Bebas' ? undefined : `Warna ${color} / ${formFactor}`,
      notes: problem.trim() || undefined,
    });
  };

  const handleNext = () => {
    if (step === 2 && goal === 'servis' && !problem.trim() && needs.length === 0) {
      setError('Ceritakan keluhan atau pilih minimal satu jenis penanganan.');
      return;
    }
    setError(null);
    setStep((prev) => Math.min(5, prev + 1));
  };

  const handleBack = () => {
    setError(null);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleReset = () => {
    setStep(1);
    setGoal('rakit');
    setBudget(10_000_000);
    setProblem('');
    setNeeds([]);
    setPlatform('Bebas');
    setColor('Bebas');
    setFormFactor('PC only');
    setDeviceType(SERVICE_DEVICE_TYPES[0]);
    setCustomerName('');
    setError(null);
  };

  const stepTitle = 'font-display text-xl font-bold text-ink sm:text-2xl';
  const stepHint = 'mt-1 text-body-sm text-ink-soft';

  return (
    <div>
      <header className="kss-block kss-block-clay">
        <div className="kss-container max-w-4xl py-5 sm:py-8">
          <nav aria-label="Breadcrumb" className="text-body-sm text-ink-soft">
            <Link transitionTypes={NAV_BACK} href="/" className="kss-link">
              Beranda
            </Link>
            <span aria-hidden className="px-2">›</span>
            <span aria-current="page">Konsultasi budget</span>
          </nav>
          <h1 className="mt-3 text-h1-page text-balance text-ink">Konsultasi rakit &amp; servis sesuai budget</h1>
          <p className="mt-2 max-w-[56ch] text-body text-pretty text-ink-soft">
            Jawab 4 pertanyaan singkat. Kami tampilkan rekomendasi terdekat dan siapkan pesan WhatsApp berisi
            kebutuhan Anda.
          </p>
        </div>
      </header>

      <div className="kss-container max-w-4xl py-5 sm:py-8">
        {/* Progress */}
        <div ref={progressRef} className="mb-4 scroll-mt-24">
          <p className="mb-2 text-meta font-semibold text-ink-soft" aria-live="polite">
            {step < 5 ? `Pertanyaan ${step} dari 4` : 'Rekomendasi'}
          </p>
          <div aria-hidden className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((index) => (
              <div key={index} className={`h-1.5 rounded-full ${index <= step ? 'bg-ink' : 'bg-line'}`} />
            ))}
          </div>
        </div>

        {step === 1 && (
          <section>
            <h2 className={`mb-4 ${stepTitle}`}>Apa yang ingin Anda lakukan?</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {GOAL_OPTIONS.map((option) => {
                const isActive = goal === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isActive}
                    aria-labelledby={`goal-${option.id}`}
                    aria-describedby={`goal-${option.id}-desc`}
                    onClick={() => {
                      setGoal(option.id);
                      setNeeds([]);
                      setError(null);
                    }}
                    className={`kss-focusable flex flex-col overflow-hidden rounded-md border bg-white text-left transition-shadow hover:shadow-float ${
                      isActive ? 'border-ink ring-2 ring-ink' : 'border-line'
                    }`}
                  >
                    <span className="relative block aspect-[2/1] w-full bg-block-ink sm:aspect-[4/3]">
                      <SlotImage slot={option.image} sizes="(min-width: 640px) 290px, 100vw" />
                      {isActive && (
                        <span className="kss-tag absolute right-2 top-2 border-white bg-white text-ink">
                          <Check aria-hidden className="h-3 w-3" />
                          Dipilih
                        </span>
                      )}
                    </span>
                    <span className="block p-3">
                      <span id={`goal-${option.id}`} className="block text-title text-ink">
                        {option.label}
                      </span>
                      <span id={`goal-${option.id}-desc`} className="mt-1 block text-body-sm text-ink-soft">
                        {option.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="rounded-lg border border-line bg-white p-5 sm:p-6">
            <h2 className={stepTitle}>{goal === 'servis' ? 'Ceritakan masalahnya' : 'Berapa budget Anda?'}</h2>
            <p className={`mb-4 ${stepHint}`}>
              {goal === 'servis'
                ? 'Jelaskan gejala yang muncul agar teknisi bisa menyiapkan estimasi.'
                : 'Pilih angka terdekat, lalu geser bila perlu. Rekomendasi mengikuti angka ini.'}
            </p>

            {goal !== 'servis' ? (
              <>
                <div role="group" aria-label="Pilihan budget" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {BUDGET_PRESETS.map((juta) => (
                    <button
                      key={juta}
                      type="button"
                      aria-pressed={budget === juta * 1_000_000}
                      onClick={() => setBudget(juta * 1_000_000)}
                      className={`${chip(budget === juta * 1_000_000)} justify-center`}
                    >
                      <span className="kss-num">{juta}</span> juta
                    </button>
                  ))}
                </div>
                <Price value={budget} className="mt-5 text-3xl text-ink" />
                <input
                  type="range"
                  min={BUDGET_MIN}
                  max={BUDGET_MAX}
                  step={BUDGET_STEP}
                  value={budget}
                  onChange={(event) => setBudget(Number(event.target.value))}
                  className="mt-2 h-11 w-full accent-zinc-900"
                  aria-label="Budget konsultasi"
                />
                <div className="kss-num flex justify-between text-micro text-ink-soft">
                  <span>{formatIDR(BUDGET_MIN)}</span>
                  <span>{formatIDR(BUDGET_MAX)}+</span>
                </div>
              </>
            ) : (
              <textarea
                rows={5}
                value={problem}
                onChange={(event) => setProblem(event.target.value)}
                aria-label="Keluhan perangkat"
                placeholder="Contoh: PC menyala tapi tidak ada tampilan, kipas berputar kencang..."
                className="kss-input h-auto py-3 text-base sm:text-sm"
              />
            )}
          </section>
        )}

        {step === 3 && (
          <section className="rounded-lg border border-line bg-white p-5 sm:p-6">
            <h2 className={stepTitle}>{goal === 'servis' ? 'Jenis penanganan' : 'Kebutuhan utama'}</h2>
            <p className={`mb-4 ${stepHint}`}>Boleh pilih lebih dari satu.</p>
            <div className="flex flex-wrap gap-2">
              {(goal === 'servis' ? SERVICE_NEEDS : USAGE_OPTIONS.map((option) => option.label)).map((label) => {
                const id =
                  goal === 'servis' ? label : USAGE_OPTIONS.find((option) => option.label === label)?.id || label;
                const isActive = needs.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => toggleNeed(id)}
                    className={chip(isActive)}
                  >
                    {isActive && <Check aria-hidden className="h-3.5 w-3.5" />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="rounded-lg border border-line bg-white p-5 sm:p-6">
            <h2 className={`mb-4 ${stepTitle}`}>Preferensi terakhir</h2>

            {goal === 'servis' ? (
              <div>
                <label htmlFor="device-type" className={FIELD_LABEL}>
                  Tipe perangkat
                </label>
                <select
                  id="device-type"
                  value={deviceType}
                  onChange={(event) => setDeviceType(event.target.value)}
                  className="kss-input h-11"
                >
                  {SERVICE_DEVICE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-4">
                {[
                  { label: 'Platform', values: ['Bebas', 'AMD', 'Intel'], value: platform, set: setPlatform },
                  { label: 'Warna casing', values: ['Bebas', 'Hitam', 'Putih'], value: color, set: setColor },
                  { label: 'Kelengkapan', values: ['PC only', 'Fullset'], value: formFactor, set: setFormFactor },
                ].map((field) => (
                  <div key={field.label} role="group" aria-label={field.label}>
                    <span className={FIELD_LABEL}>{field.label}</span>
                    <div className="flex flex-wrap gap-2">
                      {field.values.map((value) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={field.value === value}
                          onClick={() => field.set(value)}
                          className={chip(field.value === value)}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="consult-name" className={FIELD_LABEL}>
                Nama (opsional)
              </label>
              <input
                id="consult-name"
                type="text"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Nama Anda"
                className="kss-input h-11 text-base sm:text-sm"
              />
            </div>
          </section>
        )}

        {step === 5 && (
          <section>
            <h2 className={stepTitle}>Rekomendasi untuk Anda</h2>
            <p className={`mb-4 ${stepHint}`}>
              {goal === 'servis'
                ? 'Layanan ini bisa jadi titik awal. Teknisi memastikan setelah mengetahui keluhan Anda.'
                : `Paket terdekat dari budget ${formatIDR(budget)} dan kebutuhan Anda.`}
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {goal === 'servis'
                ? (recommendations as ServicePackage[]).map((srv) => (
                    <Link transitionTypes={NAV_FORWARD}
                      key={srv.id}
                      href={`/jasa/${srv.slug}`}
                      className="kss-focusable group flex flex-col overflow-hidden rounded-md border border-line bg-white transition-shadow hover:shadow-float"
                    >
                      <ServiceMedia slug={srv.slug} sizes="(min-width: 640px) 430px, 100vw" />
                      <span className="flex flex-1 flex-col p-4">
                        <span className="text-title text-ink group-hover:underline">{srv.title}</span>
                        <span className="mt-1 line-clamp-2 text-body-sm text-ink-soft">{srv.description}</span>
                        <span className="mt-auto flex items-baseline justify-between gap-3 pt-3">
                          {srv.price === 0 ? (
                            <span className="text-xl font-bold text-ink">Gratis</span>
                          ) : (
                            <Price value={srv.price} className="text-xl text-ink" />
                          )}
                          <span className="text-meta text-ink-soft">{srv.duration}</span>
                        </span>
                      </span>
                    </Link>
                  ))
                : (recommendations as KonsultasiPrebuilt[]).map(({ card, totalBundlePrice }) => (
                    <CatalogCard key={card.key} item={{ ...card, priceIdr: totalBundlePrice }} heading="h3" wide />
                  ))}
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <a href={buildWaUrl()} target="_blank" rel="noopener noreferrer" className="kss-btn-wa h-12 flex-1 text-sm">
                <MessageCircle aria-hidden className="h-4 w-4" />
                {goal === 'servis' ? 'Booking servis via WA' : 'Minta rakitan custom via WA'}
              </a>
              <Link transitionTypes={NAV_FORWARD} href={goal === 'servis' ? '/jasa' : '/paket-rakitan'} className="kss-btn-outline h-12 flex-1 text-sm">
                {goal === 'servis' ? 'Lihat semua layanan' : 'Lihat paket siap pakai'}
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </div>
          </section>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-md border border-red-700/25 bg-red-50 px-3 py-2 text-body-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
          {step > 1 ? (
            <button type="button" onClick={handleBack} className="kss-btn-outline h-11">
              <ArrowLeft aria-hidden className="h-4 w-4" />
              Kembali
            </button>
          ) : (
            <button type="button" onClick={handleReset} className="kss-btn-outline h-11">
              <RotateCcw aria-hidden className="h-4 w-4" />
              Reset
            </button>
          )}

          {step < 5 ? (
            <button type="button" onClick={handleNext} className="kss-btn-primary h-11 px-6">
              Lanjut
              <ArrowRight aria-hidden className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" onClick={handleReset} className="kss-btn-outline h-11">
              <RotateCcw aria-hidden className="h-4 w-4" />
              Mulai ulang
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
