import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/content/seo-meta';
import { ArrowRight, ArrowUpRight, Cpu, Gauge, MapPin, MessageCircle, Package, Plus, Wrench } from 'lucide-react';
import { mapsSearchUrl, waUrl as contactWaUrl } from '@/lib/contact';
import { getContent } from '@/lib/content/get';
import type { AboutAreaIcon } from '@/lib/content/types';
import { generateCustomBuildWAMessage } from '@/lib/format';
import { JsonLd } from '@/components/seo/JsonLd';
import { FaqList } from '@/components/service/FaqList';
import { ChapterHeader } from '@/components/ui/ChapterHeader';
import { SlotImage } from '@/components/ui/SlotImage';
import { MediaImage } from '@/components/ui/MediaImage';
import { toPaketItem } from '@/lib/catalog/server';
import { StatStrip } from '@/components/ui/StatStrip';
import { faqSchema } from '@/lib/seo';
import { listPackages, listServices } from '@/lib/catalog/live';
import { PageShell } from '@/components/ui/PageShell';
import { NAV_FORWARD } from '@/lib/motion';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('tentang-kami', { alternates: { canonical: '/tentang-kami' } });
}

const AREA_ICONS: Record<AboutAreaIcon, typeof Wrench> = { wrench: Wrench, cpu: Cpu, gauge: Gauge, package: Package };

export default async function TentangKamiPage() {
  const [contact, about, footer, { store: faqs }, services, packages] = await Promise.all([
    getContent('site.contact'),
    getContent('page.about'),
    getContent('site.footer'),
    getContent('site.faq'),
    listServices(),
    listPackages(),
  ]);
  const units = packages.map(toPaketItem).filter((item) => item.image).slice(0, 4);
  const mapsUrl = mapsSearchUrl(contact);
  const waUrl = contactWaUrl(contact);
  const stats = [
    { value: '24 jam', label: 'Stress test rakitan' },
    { value: '24 jam', label: 'CS online' },
    { value: String(services.length), label: 'Layanan jasa' },
    { value: String(packages.length), label: 'Paket PC' },
  ];

  return (
    <PageShell>
      <>
        {faqs.length > 0 && <JsonLd data={faqSchema(faqs)} />}

        <section className="kss-block kss-block-butter mt-2 md:mt-3">
          <div className="kss-container grid gap-5 py-5 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-12">
            {about.hero.image ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg sm:aspect-[16/10] lg:order-2 lg:col-span-7">
                <SlotImage slot="home.hero.rakit" media={about.hero.image} sizes="(min-width: 1024px) 720px, 100vw" lcp />
              </div>
            ) : (
              // Belum ada foto toko dari pemilik (D9): tampilkan foto unit paket asli, bukan ilustrasi yang sama dengan halaman lain.
              <ul aria-label="Contoh PC rakitan KSS" className="grid grid-cols-4 gap-2 lg:order-2 lg:col-span-7 lg:gap-3" data-about-units>
                {units.map((unit, index) => (
                  <li key={unit.key} className="relative flex aspect-[3/4] items-end justify-center overflow-hidden rounded-lg bg-white">
                    <span className="relative block aspect-[4/5] h-[88%] max-h-[300px]">
                      <MediaImage src={unit.image} alt={unit.name} sizes="(min-width: 1024px) 180px, 25vw" className="object-contain object-bottom" lcp={index === 0} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="lg:col-span-5">
              <h1 className="text-h1 text-balance text-ink">{about.hero.title}</h1>
              {about.hero.body && <p className="mt-3 max-w-[48ch] text-body text-ink">{about.hero.body}</p>}
              <div className="mt-5 flex flex-wrap gap-2">
                <Link transitionTypes={NAV_FORWARD} href="/konsultasi" className="kss-btn-outline h-12 px-6 text-sm">
                  Mulai konsultasi
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </Link>
                <a
                  href={generateCustomBuildWAMessage(contact.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kss-btn-dark h-12 px-6 text-sm"
                >
                  <MessageCircle aria-hidden className="h-4 w-4" />
                  Konsultasi via WhatsApp
                </a>
              </div>
            </div>
          </div>
          <div className="kss-container pb-5 lg:pb-8">
            <StatStrip stats={stats} />
          </div>
        </section>

        {about.story.body.trim() && (
          <section aria-labelledby={about.story.title ? 'cerita' : undefined} className="kss-container max-w-3xl pt-10 lg:pt-16">
            {about.story.title && (
              <h2 id="cerita" className="text-h2 text-ink">
                {about.story.title}
              </h2>
            )}
            <div className="mt-3 space-y-3 text-body text-ink">
              {about.story.body.split(/\n{2,}/).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        )}
        <section aria-labelledby="standar-kerja" className="kss-container py-10 lg:py-16">
          <ChapterHeader number="01" label="Standar" id="standar-kerja" title="Standar kerja" />
          <ol className="mt-6 grid gap-3 sm:grid-cols-3 lg:mt-10 lg:gap-4">
            {about.standards.map((item) => (
              <li key={item.title} className="kss-reveal overflow-hidden rounded-md border border-line bg-white">
                <div className="relative aspect-[4/3]">
                  <SlotImage slot={item.slot} media={item.image} sizes="(min-width: 640px) 400px, 100vw" />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-xl font-bold text-ink">{item.title}</h3>
                  <p className="mt-1 text-body-sm text-zinc-600">{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="bengkel" className="kss-block kss-block-steel kss-wave-top py-10 lg:py-16">
          <div className="kss-container">
            <ChapterHeader number="02" label="Bengkel" id="bengkel" title="Siapa mengerjakan apa" />
            <ul className="mt-6 grid grid-cols-2 gap-3 lg:mt-10 lg:grid-cols-4" aria-label="Area kerja bengkel">
              {about.areas.map(({ title, text, icon }) => {
                const Icon = AREA_ICONS[icon];
                return (
                <li key={title} className="rounded-md bg-white p-4">
                  <Icon aria-hidden className="h-4 w-4 text-ink" />
                  <h3 className="mt-3 text-title text-ink">{title}</h3>
                  <p className="mt-1 text-body-sm text-zinc-600">{text}</p>
                </li>
                );
              })}
            </ul>
            <h3 className="mt-8 text-h3 text-ink">Tim teknisi</h3>
            <div className="mt-3 grid items-start gap-2 lg:grid-cols-3">
              {about.team.map((member) => (
                <details key={member.role} className="group rounded-md bg-white px-4">
                  <summary className="kss-focusable flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-body font-semibold text-ink [&::-webkit-details-marker]:hidden">
                    {member.role}
                    <Plus aria-hidden className="h-4 w-4 shrink-0 transition-transform duration-150 group-open:rotate-45" />
                  </summary>
                  <p className="pb-4 text-body-sm text-zinc-600">{member.focus}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="lokasi" className="kss-container py-10 lg:py-16">
          <ChapterHeader number="03" label="Lokasi" id="lokasi" title="Datang ke toko" />
          <div className="mt-6 grid grid-cols-1 gap-4 lg:mt-10 lg:grid-cols-12">
            <div className="overflow-hidden rounded-lg border border-line lg:col-span-8">
              <iframe
                title={`Lokasi KSS Komputer di ${contact.area}`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(contact.address)}&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-80 w-full border-0 lg:h-full lg:min-h-96"
              />
            </div>
            <div className="rounded-lg border border-line bg-white p-5 lg:col-span-4">
              <dl className="divide-y divide-line border-b border-line text-body-sm">
                {[
                  ['Alamat', contact.address],
                  ['Jam', contact.hours],
                  ['Garansi', footer.warranty],
                ].map(([key, value]) => (
                  <div key={key} className="grid grid-cols-[72px_1fr] gap-3 py-3">
                    <dt className="kss-label pt-0.5 text-zinc-500">{key}</dt>
                    <dd className="text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="kss-btn-outline mt-5 h-11 w-full">
                <MapPin aria-hidden className="h-4 w-4" />
                Buka di Google Maps
                <ArrowUpRight aria-hidden className="h-4 w-4" />
              </a>
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="kss-link mt-4 inline-flex items-center gap-2 text-body-sm">
                <MessageCircle aria-hidden className="h-4 w-4" />
                Chat teknisi di WhatsApp
              </a>
            </div>
          </div>
        </section>

        <section aria-labelledby="tanya-umum" className="kss-container max-w-3xl pb-10 lg:pb-16">
          <ChapterHeader number="04" label="FAQ" id="tanya-umum" title="Pertanyaan umum" />
          <div className="mt-6">
            <FaqList items={faqs} />
          </div>
        </section>
      </>
    </PageShell>
  );
}
