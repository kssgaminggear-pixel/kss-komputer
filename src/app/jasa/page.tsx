import { ServicePrice } from '@/components/ui/ServicePrice';
import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Check, ChevronDown, MessageCircle } from 'lucide-react';
import { listServices } from '@/lib/catalog/live';
import { getContent } from '@/lib/content/get';
import { waUrl } from '@/lib/contact';
import { ServiceMedia } from '@/components/service/ServiceMedia';
import { FaqList } from '@/components/service/FaqList';
import { BentoGrid } from '@/components/ui/BentoGrid';
import { ChapterHeader } from '@/components/ui/ChapterHeader';
import { PcbLines } from '@/components/ui/PcbLines';
import { SlotImage } from '@/components/ui/SlotImage';
import { JsonLd } from '@/components/seo/JsonLd';
import { faqSchema } from '@/lib/seo';
import { PageShell } from '@/components/ui/PageShell';
import { NAV_FORWARD } from '@/lib/motion';

export const metadata: Metadata = {
  title: 'Jasa Rakit, Servis & Maintenance PC — KSS Komputer',
  description:
    'Layanan rakit PC, servis, upgrade, instalasi ulang, dan maintenance oleh teknisi KSS Komputer di Mangga Dua, Jakarta. Booking via WhatsApp.',
  alternates: {
    canonical: '/jasa',
  },
};

const SELECTED_BADGE = 'Paling Dicari';

const BOOKING_STEPS = [
  { title: 'Pilih layanan', detail: 'Buka detail dan cek cakupannya.', slot: 'jasa.konsultasi-cek-spesifikasi' },
  { title: 'Kirim lewat WhatsApp', detail: 'Isi keluhan dan jadwal yang diinginkan.', slot: 'home.konsultasi' },
  { title: 'Jadwal dikonfirmasi', detail: 'Teknisi memastikan sebelum pengerjaan.', slot: 'jasa.service-troubleshoot-hardware' },
];

const STANDARDS = [
  {
    title: 'Thermal paste premium',
    body: 'Pemasangan ulang pendingin prosesor memakai thermal paste premium.',
  },
  {
    title: 'Laporan uji suhu & beban',
    body: 'Setelah pengerjaan, unit diuji dengan Cinebench & Furmark. Suhu idle dan beban penuh dicatat sebelum diserahkan.',
  },
];

export default async function JasaLayananPage() {
  const [services, faq, contact, copy] = await Promise.all([
    listServices(),
    getContent('site.faq'),
    getContent('site.contact'),
    getContent('site.copy'),
  ]);
  const waLink = (message: string) => waUrl(contact, message);
  // Dua jasa unggulan memimpin bento dengan kartu besar.
  const ordered = [...services].sort((a, b) => Number(b.popular ?? false) - Number(a.popular ?? false));

  return (
    <PageShell>
      <>
        {faq.service.length > 0 && <JsonLd data={faqSchema(faq.service)} />}

        <section className="kss-block kss-block-clay relative mt-2 overflow-hidden md:mt-3">
          <PcbLines className="-left-20 bottom-0 w-[34rem] text-ink opacity-[0.08]" />
          <div className="kss-container relative grid gap-5 py-5 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-12">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg sm:aspect-[16/10] lg:order-2 lg:col-span-7">
              <SlotImage slot="home.hero.servis" sizes="(min-width: 1024px) 720px, 100vw" lcp />
            </div>
            <div className="lg:col-span-5">
              <h1 className="text-h1 text-balance text-ink">{copy['jasa.title']}</h1>
              <p className="mt-3 max-w-[44ch] text-body text-ink">
                Dikerjakan teknisi KSS, diuji stabilitasnya sebelum diserahkan.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-primary h-12 px-6 text-sm">
                  Mulai konsultasi
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </Link>
                <a
                  href={waLink('Halo Teknisi KSS Komputer, saya ingin konsultasi jadwal service/rakit PC')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kss-btn-dark h-12 px-6 text-sm"
                >
                  <MessageCircle aria-hidden className="h-4 w-4" />
                  Chat teknisi
                </a>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="daftar-jasa" className="kss-container py-10 lg:py-16">
          <ChapterHeader number="01" label="Layanan" id="daftar-jasa" title="Pilih layanan" sub={`${services.length} layanan di meja teknisi.`} />

          <BentoGrid className="mt-6 lg:mt-10">
            {ordered.map((service, index) => {
              const big = index < 2;
              return (
                <li
                  key={service.slug}
                  data-service-card
                  className={`kss-depth-in kss-lift flex flex-col overflow-hidden rounded-md border border-line bg-white ${
                    big ? 'lg:col-span-6' : 'lg:col-span-3'
                  } ${service.badge === SELECTED_BADGE ? 'kss-ring-selected' : ''}`}
                >
                  <Link transitionTypes={NAV_FORWARD} href={`/jasa/${service.slug}`} tabIndex={-1} aria-hidden className="block">
                    <ServiceMedia
                      slug={service.slug}
                      sizes={
                        big
                          ? '(min-width: 1024px) 620px, (min-width: 640px) 50vw, 100vw'
                          : '(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw'
                      }
                      morph
                    />
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex min-h-5 flex-wrap items-center gap-2">
                      {service.badge && (
                        <span className={`kss-tag ${service.badge === SELECTED_BADGE ? 'kss-tag-accent' : 'kss-tag-neutral'}`}>
                          {service.badge}
                        </span>
                      )}
                      <span className="kss-label text-zinc-500">{service.duration}</span>
                    </div>
                    <h3 className={`mt-2 font-display font-bold leading-snug text-ink ${big ? 'text-xl lg:text-3xl' : 'text-xl'}`}>
                      {service.title}
                    </h3>
                    <div className="mt-2">
                      {service.price ? <span className="kss-label block text-zinc-500">Biaya jasa mulai</span> : null}
                      <ServicePrice price={service.price} className="text-xl text-ink" />
                    </div>

                    <details className="group mt-3 border-t border-line">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-body-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                        Cakupan pekerjaan
                        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                      </summary>
                      <ul className="space-y-1.5 pb-3">
                        {service.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-2 text-body-sm text-zinc-600">
                            <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </details>

                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      <Link
                        transitionTypes={NAV_FORWARD}
                        href={`/jasa/${service.slug}`}
                        className="kss-btn-dark h-11 flex-1"
                        aria-label={`Lihat detail ${service.title}`}
                      >
                        Lihat detail
                      </Link>
                      <a
                        href={waLink(`Halo KSS Komputer, saya ingin booking layanan: *${service.title}*`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="kss-btn-outline h-11 flex-1"
                        aria-label={`Booking ${service.title} lewat WhatsApp`}
                      >
                        <MessageCircle aria-hidden className="h-4 w-4" />
                        Booking
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </BentoGrid>
        </section>

        <section aria-labelledby="cara-booking" className="kss-block kss-block-butter kss-wave-top py-10 lg:py-16">
          <div className="kss-container">
            <ChapterHeader number="02" label="Booking" id="cara-booking" title="Cara booking" />
            <ol className="mt-6 grid gap-3 sm:grid-cols-3 lg:mt-10 lg:gap-4">
              {BOOKING_STEPS.map((step, index) => (
                <li key={step.title} className="kss-reveal overflow-hidden rounded-md bg-paper">
                  <div className="relative aspect-[2/1] sm:aspect-[4/3]">
                    <SlotImage slot={step.slot} sizes="(min-width: 640px) 400px, 100vw" labelClassName="right-2 top-2" />
                  </div>
                  <div className="p-4">
                    <span aria-hidden className="kss-num block text-[2.5rem] font-semibold leading-none text-orange-800">
                      {index + 1}
                    </span>
                    <h3 className="mt-2 font-display text-xl font-bold text-ink">{step.title}</h3>
                    <p className="mt-1 text-body-sm text-ink-soft">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              {STANDARDS.map((item) => (
                <div key={item.title} className="rounded-md bg-white p-4">
                  <dt className="flex items-center gap-2 text-title text-ink">
                    <Check aria-hidden className="h-4 w-4 shrink-0" />
                    {item.title}
                  </dt>
                  <dd className="mt-1 text-body-sm text-ink-soft">{item.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="faq" aria-labelledby="tanya-jasa" className="kss-container max-w-3xl scroll-mt-24 py-10 lg:py-16">
          <ChapterHeader number="03" label="FAQ" id="tanya-jasa" title="Sering ditanyakan" />
          <div className="mt-6">
            <FaqList items={faq.service} />
          </div>
          <p className="mt-4 text-body-sm text-zinc-600">
            Butuh layanan lain?{' '}
            <a href={waUrl(contact)} target="_blank" rel="noopener noreferrer" className="kss-link">
              Hubungi teknisi lewat WhatsApp
            </a>
            .
          </p>
        </section>
      </>
    </PageShell>
  );
}
