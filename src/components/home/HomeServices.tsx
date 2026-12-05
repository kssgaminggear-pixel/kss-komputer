import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BentoGrid } from '@/components/ui/BentoGrid';
import { ChapterHeader } from '@/components/ui/ChapterHeader';
import { MediaCard } from '@/components/ui/MediaCard';
import { PcbLines } from '@/components/ui/PcbLines';
import { ServicePrice } from '@/components/ui/ServicePrice';
import { ServiceMedia } from '@/components/service/ServiceMedia';
import type { ServicePackage } from '@/lib/types';
import { NAV_FORWARD } from '@/lib/motion';

export type HomeService = Pick<ServicePackage, 'slug' | 'title' | 'duration' | 'price' | 'badge'>;

/** Bento: satu jasa unggulan besar dan empat kartu kecil. */
export function HomeServices({
  services,
  total,
  number,
  title,
  sub,
}: {
  services: HomeService[];
  total: number;
  number: string;
  title: string;
  sub: string;
}) {
  const [lead, ...rest] = services.slice(0, 5);
  if (!lead) return null;

  const card = (service: HomeService, big: boolean) => (
    <MediaCard
      href={`/jasa/${service.slug}`}
      title={service.title}
      meta={service.duration}
      variant={big ? 'cover' : 'stack'}
      tag={service.badge && <span className="kss-tag kss-tag-accent">{service.badge}</span>}
      media={<ServiceMedia slug={service.slug} sizes={big ? '(min-width: 1024px) 800px, 100vw' : '(min-width: 640px) 360px, 80vw'} morph />}
      price={
        <>
          {service.price ? <span className="block text-meta">Biaya jasa mulai</span> : null}
          <ServicePrice
            price={service.price}
            className={big ? 'text-2xl text-white' : 'text-lg text-ink'}
            askClassName={`text-body-sm font-semibold ${big ? 'text-white' : 'text-ink'}`}
          />
        </>
      }
    />
  );

  return (
    <section aria-labelledby="judul-jasa" className="kss-block-clay kss-wave-top relative mt-3.5 overflow-hidden py-6 md:mt-6 lg:py-20">
      <PcbLines className="-right-10 top-0 w-[34rem] text-ink opacity-[0.08]" />
      <div className="kss-container relative">
        <ChapterHeader
          number={number}
          label="Jasa"
          id="judul-jasa"
          title={title}
          sub={sub || undefined}
          action={
            <Link transitionTypes={NAV_FORWARD} href="/jasa" className="kss-btn-dark h-11 px-5">
              Semua layanan · {total}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          }
        />
        <BentoGrid className="mt-6 lg:mt-10">
          <li className="kss-reveal sm:col-span-2 lg:col-span-6 lg:row-span-2">{card(lead, true)}</li>
          <li className="min-w-0 sm:col-span-2 lg:contents">
            <ul className="kss-rail sm:grid-cols-2 lg:contents">
              {rest.map((service) => (
                <li key={service.slug} className="kss-reveal lg:col-span-3">
                  {card(service, false)}
                </li>
              ))}
            </ul>
          </li>
        </BentoGrid>
      </div>
    </section>
  );
}
