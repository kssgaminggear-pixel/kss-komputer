import { ServicePrice } from '@/components/ui/ServicePrice';
import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CalendarClock, Check, ChevronRight, Clock, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { getPublicServiceSlugs } from '@/lib/server-catalog';
import { findService, listServices } from '@/lib/catalog/live';
import { getContent } from '@/lib/content/get';
import { fillWa } from '@/lib/content/wa';
import { BookingForm } from '@/components/service/BookingForm';
import { ServiceCartButton } from '@/components/cart/ServiceCartButton';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema, serviceSchema } from '@/lib/seo';
import { getSlot } from '@/lib/media/slots';
import { ServiceMedia } from '@/components/service/ServiceMedia';
import { PcStage } from '@/components/three/PcStage';
import type { SceneMode } from '@/components/three/PcExplodeScene';
import { StickyBuyBar } from '@/components/ui/StickyBuyBar';
import { MediaCard } from '@/components/ui/MediaCard';
import { PcbLines } from '@/components/ui/PcbLines';
import { BookingSheetButton } from '@/components/service/BookingSheetButton';
import { FaqList } from '@/components/service/FaqList';
import { ServiceTabs } from '@/components/service/ServiceTabs';
import { STORE_WARRANTY_TEXT } from '@/lib/constants';
import { PageShell } from '@/components/ui/PageShell';
import { NAV_BACK } from '@/lib/motion';

interface JasaDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getPublicServiceSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: JasaDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = await findService(slug);

  if (!service) {
    return { title: 'Layanan Tidak Ditemukan — KSS Komputer' };
  }

  // Pratinjau tautan: ilustrasi jasa bila ada, kalau tidak gambar servis umum.
  const preview = getSlot(`jasa.${service.slug}`) ?? getSlot('home.hero.servis');
  const images = preview ? [{ url: preview.desktop, alt: preview.alt }] : undefined;

  return {
    title: `${service.title} — Layanan KSS Komputer`,
    description: service.description,
    alternates: {
      canonical: `/jasa/${service.slug}`,
    },
    openGraph: {
      type: 'website',
      title: service.title,
      description: service.description,
      url: `/jasa/${service.slug}`,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      images,
      title: service.title,
      description: service.description,
    },
  };
}

/** Jasa yang bagian kerjanya ada pada model 3D. Jasa lain tidak menampilkan model. */
const MODEL_BY_SLUG: Record<string, { mode: SceneMode; note: string }> = {
  'rakit-pc-custom': { mode: 'rakit', note: 'Semua bagian dipasang dan kabel ditata.' },
  'rakit-pc-cable-management-premium': { mode: 'rakit', note: 'Jalur kabel disorot warna oranye.' },
  'deep-cleaning-repaste': { mode: 'cleaning', note: 'Pendingin prosesor dan kipas disorot warna oranye.' },
  'upgrade-ssd-nvme': { mode: 'upgrade', note: 'Slot RAM dan SSD disorot warna oranye.' },
  'upgrade-tambah-ram': { mode: 'upgrade', note: 'Slot RAM dan SSD disorot warna oranye.' },
};

const DEFAULT_EXCLUDES = ['Biaya komponen pengganti (dihitung terpisah)'];

/** Dipakai bila jasa belum punya langkah kerja sendiri (admin > Katalog > Jasa). */
const WORK_STEPS = [
  'Konfirmasi jadwal & keluhan via WhatsApp',
  'Pemeriksaan awal dan estimasi biaya',
  'Pengerjaan oleh teknisi + quality check',
  'Serah terima dan laporan hasil',
];

// Detail layanan hanya berisi data statis; tidak perlu validasi instant navigation.
export const instant = false;

export default async function JasaDetailPage({ params }: JasaDetailPageProps) {
  const { slug } = await params;
  const service = await findService(slug);

  if (!service) {
    notFound();
  }

  const allServices = await listServices();
  const [{ whatsapp }, { service: faqs }, wa] = await Promise.all([
    getContent('site.contact'),
    getContent('site.faq'),
    getContent('site.wa'),
  ]);
  const relatedServices = [
    ...allServices.filter((item) => item.category === service.category && item.slug !== service.slug),
    ...allServices.filter((item) => item.category !== service.category && item.popular),
    // Pengisi agar barisan selalu berisi tiga layanan.
    ...allServices.filter((item) => item.slug !== service.slug),
  ]
    .filter((item, index, list) => list.findIndex((entry) => entry.slug === item.slug) === index)
    .slice(0, 3);

  const model = MODEL_BY_SLUG[service.slug];
  // Unik per jasa: Next menyimpan halaman sebelumnya secara tersembunyi di DOM.
  const formId = `booking-${service.slug}`;
  const askUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(fillWa(wa.serviceAsk, { layanan: service.title }))}`;
  const excludes = service.excludes?.length ? service.excludes : DEFAULT_EXCLUDES;
  const steps = service.steps?.length ? service.steps : WORK_STEPS;

  return (
    <PageShell>
      <>
        <JsonLd
          data={[
            serviceSchema(service),
            breadcrumbSchema([
              { name: 'Beranda', path: '/' },
              { name: 'Jasa & Servis', path: '/jasa' },
              { name: service.title, path: `/jasa/${service.slug}` },
            ]),
          ]}
        />

        <section className="kss-block kss-block-clay mt-2 md:mt-3">
          <div className="kss-container py-5 lg:py-10">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-body-sm text-zinc-600">
              <Link transitionTypes={NAV_BACK} href="/" className="hover:text-ink">
                Beranda
              </Link>
              <ChevronRight aria-hidden className="h-3.5 w-3.5" />
              <Link transitionTypes={NAV_BACK} href="/jasa" className="hover:text-ink">
                Jasa &amp; servis
              </Link>
              <ChevronRight aria-hidden className="h-3.5 w-3.5" />
              <span aria-current="page" className="font-semibold text-ink">
                {service.title}
              </span>
            </nav>

            <div className="mt-4 grid gap-4 lg:grid-cols-12 lg:items-center lg:gap-6">
              <div className="overflow-hidden rounded-lg lg:col-span-7">
                <ServiceMedia slug={service.slug} sizes="(min-width: 1024px) 720px, 100vw" lcp morph />
              </div>
              <div className="rounded-lg bg-paper p-5 lg:col-span-5 lg:p-7">
                {service.badge && <span className="kss-tag kss-tag-neutral">{service.badge}</span>}
                <h1 className="mt-2 text-h1-page text-balance text-ink">{service.title}</h1>
                <p className="mt-3 max-w-[56ch] text-body text-ink-soft">{service.description}</p>
                <dl className="mt-4 divide-y divide-line border-y border-line">
                  <div className="py-3">
                    <dt className="kss-label text-zinc-500">{service.price ? 'Biaya jasa mulai' : 'Biaya jasa'}</dt>
                    <dd className="mt-1">
                      <ServicePrice price={service.price} priceMax={service.priceMax} className="text-3xl text-ink" />
                      <ServiceCartButton service={service} className="mt-3 h-11 px-5" />
                    </dd>
                  </div>
                  <div className="flex items-start gap-2.5 py-3 text-body-sm">
                    <Clock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                    <dt className="w-24 shrink-0 text-zinc-500">Durasi</dt>
                    <dd className="font-semibold text-ink">{service.duration}</dd>
                  </div>
                  <div className="flex items-start gap-2.5 py-3 text-body-sm">
                    <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                    <dt className="w-24 shrink-0 text-zinc-500">Komponen</dt>
                    <dd className="font-semibold text-ink">{STORE_WARRANTY_TEXT}</dd>
                  </div>
                </dl>
                <div className="mt-5 hidden flex-wrap gap-2 md:flex">
                  <BookingSheetButton serviceTitle={service.title} className="kss-btn-primary h-12 px-6 text-sm lg:hidden" />
                  <a href={`#${formId}`} className="kss-btn-primary hidden h-12 px-6 text-sm lg:inline-flex">
                    <CalendarClock aria-hidden className="h-4 w-4" />
                    Booking
                  </a>
                  <a href={askUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-dark h-12 px-6 text-sm">
                    <MessageCircle aria-hidden className="h-4 w-4" />
                    Tanya teknisi
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="kss-container grid grid-cols-1 gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:py-12">
          <div className="min-w-0 space-y-8">
            <ServiceTabs
              key={service.slug}
              tabs={[
                {
                  label: 'Rincian',
                  content: (
                    <>
                      <h2 className="sr-only">Rincian pekerjaan</h2>
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {service.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-2.5 rounded-md border border-line bg-white p-3 text-body-sm text-ink">
                            <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-3 space-y-2">
                        {[
                          { title: 'Yang termasuk', items: service.includes || service.features, Icon: Check },
                          { title: 'Yang tidak termasuk', items: excludes, Icon: X },
                        ].map(({ title, items, Icon }) => (
                          <details key={title} className="group rounded-md border border-line bg-white px-4">
                            <summary className="kss-focusable flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-body font-semibold text-ink [&::-webkit-details-marker]:hidden">
                              {title}
                              <ChevronRight aria-hidden className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
                            </summary>
                            <ul className="space-y-1.5 pb-4">
                              {items.map((item) => (
                                <li key={item} className="flex items-start gap-2 text-body-sm text-zinc-600">
                                  <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </details>
                        ))}
                      </div>
                    </>
                  ),
                },
                {
                  label: 'Proses',
                  content: (
                    <>
                      <h2 className="sr-only">Alur pengerjaan</h2>
                      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {steps.map((step, index) => (
                          <li key={step} className="rounded-md bg-block-butter p-4">
                            <span aria-hidden className="kss-num block text-[2.5rem] font-semibold leading-none text-orange-800">
                              {index + 1}
                            </span>
                            <span className="mt-2 block text-body-sm text-ink">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </>
                  ),
                },
                ...(faqs.length > 0
                  ? [
                      {
                        label: 'FAQ',
                        content: (
                          <>
                            <h2 className="sr-only">Pertanyaan yang sering diajukan</h2>
                            <FaqList items={faqs} />
                          </>
                        ),
                      },
                    ]
                  : []),
              ]}
            />

            {model && (
              <section aria-labelledby="bagian-dikerjakan" className="relative overflow-hidden rounded-lg bg-block-ink p-4 text-zinc-100 sm:p-6">
                <PcbLines className="-right-16 top-0 w-[28rem] text-white opacity-10" />
                <h2 id="bagian-dikerjakan" className="relative font-display text-2xl font-bold text-white">
                  Bagian yang dikerjakan
                </h2>
                <p className="relative mt-1 text-body-sm text-zinc-300">{model.note}</p>
                <div className="relative mx-auto mt-3 max-w-2xl">
                  <PcStage mode={model.mode} label={service.title} sizes="(min-width: 1024px) 672px, 100vw" />
                </div>
              </section>
            )}
          </div>

          <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
            <div id={formId} data-booking-form className="scroll-mt-24 rounded-lg border border-line bg-white p-5">
              <h2 className="font-display text-xl font-bold text-ink">Booking jadwal</h2>
              <p className="mb-4 mt-1 text-body-sm text-zinc-600">Isi form singkat, lalu pesan WhatsApp terbuka otomatis.</p>
              <BookingForm serviceTitle={service.title} />
            </div>
          </aside>
        </div>

        {relatedServices.length > 0 && (
          <section aria-labelledby="terkait" className="kss-block kss-block-steel py-8 lg:py-12">
            <div className="kss-container">
              <h2 id="terkait" className="text-h2 text-ink">
                Layanan terkait
              </h2>
              <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {relatedServices.map((related) => (
                  <li key={related.slug}>
                    <MediaCard
                      href={`/jasa/${related.slug}`}
                      title={related.title}
                      meta={related.duration}
                      media={<ServiceMedia slug={related.slug} sizes="(min-width: 640px) 33vw, 100vw" />}
                      price={<ServicePrice price={related.price} className="text-lg text-ink" />}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <StickyBuyBar
          summary={
            <>
              <span className="block text-meta text-zinc-600">{service.price ? 'Biaya jasa mulai' : service.duration}</span>
              <ServicePrice price={service.price} className="text-lg text-ink" askClassName="text-meta font-semibold text-ink" />
            </>
          }
          action={
            <>
              <a
                href={askUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Tanya teknisi lewat WhatsApp"
                className="kss-btn-dark h-11 w-11 px-0"
              >
                <MessageCircle aria-hidden className="h-4 w-4" />
              </a>
              <BookingSheetButton serviceTitle={service.title} className="kss-btn-primary h-11 px-5 text-sm" />
            </>
          }
        />
      </>
    </PageShell>
  );
}
