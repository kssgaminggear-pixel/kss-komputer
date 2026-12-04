import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { NAV_FORWARD } from '@/lib/motion';

export interface MediaCardProps {
  href: string;
  title: string;
  /** Isi bidang gambar; mengisi induk `relative`. */
  media: React.ReactNode;
  tag?: React.ReactNode;
  /** Baris kecil di atas judul, mis. durasi. */
  meta?: string;
  /** Harga atau ajakan bertanya; opsional. */
  price?: React.ReactNode;
  /** `cover`: gambar memenuhi kartu dan teks berada di atas scrim. */
  variant?: 'stack' | 'cover';
  heading?: 'h3' | 'h4';
  className?: string;
}

/** Kartu bergambar V4: gambar memimpin, teks ringkas. */
export function MediaCard({
  href,
  title,
  media,
  tag,
  meta,
  price,
  variant = 'stack',
  heading: Heading = 'h3',
  className = '',
}: MediaCardProps) {
  const cover = variant === 'cover';
  return (
    <article className={`kss-zoom h-full overflow-hidden rounded-md shadow-float ${cover ? 'bg-block-ink' : 'bg-white'} ${className}`}>
      <Link
        transitionTypes={NAV_FORWARD}
        href={href}
        className={`kss-focusable group relative flex h-full flex-col ${cover ? 'min-h-[18rem] justify-end sm:min-h-[22rem]' : ''}`}
      >
        <span className={`block overflow-hidden ${cover ? 'absolute inset-0' : 'relative aspect-[4/3] shrink-0'}`}>
          <span data-zoom className="absolute inset-0 flex flex-col [&>*]:h-full">
            {media}
          </span>
        </span>
        {tag && <span className="absolute right-3 top-3 z-10">{tag}</span>}
        {cover && (
          // Scrim fungsional agar teks di atas gambar terbaca.
          <span
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(0deg,rgb(20_20_20/0.95)_0%,rgb(20_20_20/0.8)_32%,rgb(20_20_20/0)_65%)]"
          />
        )}
        <span className={`relative flex flex-col ${cover ? 'p-5 text-white lg:p-8' : 'flex-1 p-4 text-ink'}`}>
          {meta && <span className={`text-meta font-semibold ${cover ? 'text-zinc-200' : 'text-zinc-500'}`}>{meta}</span>}
          <Heading
            className={`mt-1 font-display font-bold tracking-[-0.02em] text-balance ${
              cover ? 'text-[clamp(1.75rem,3.4vw,3rem)] leading-[1.02]' : 'text-lg leading-snug'
            }`}
          >
            {title}
          </Heading>
          <span className="mt-auto flex items-end justify-between gap-3 pt-3">
            <span className="min-w-0">{price}</span>
            <span
              aria-hidden
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${cover ? 'bg-white text-ink' : 'bg-ink text-white'}`}
            >
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </span>
        </span>
      </Link>
    </article>
  );
}
