/** Kartu bergambar menuju tiap editor. Server Component; pemanggil sudah memeriksa izin. */
import React from 'react';
import Link from 'next/link';
import { ArrowRight, Megaphone } from 'lucide-react';
import { MediaImage } from '@/components/ui/MediaImage';
import type { EditableKey } from '@/lib/content/editor';
import { getRepos } from '@/lib/data';

function Card({
  href,
  title,
  note,
  draft,
  image,
}: {
  href: string;
  title: string;
  note: string;
  draft: boolean;
  image?: string;
}) {
  return (
    <Link href={href} className="kss-card kss-card-hover group block overflow-hidden">
      <span className="relative flex aspect-video items-center justify-center bg-paper-deep">
        {image ? (
          <MediaImage src={image} alt="" sizes="(min-width: 1024px) 300px, 50vw" />
        ) : (
          <Megaphone aria-hidden className="h-8 w-8 text-ink-soft" />
        )}
      </span>
      <span className="block p-3 sm:p-4">
        <span className="flex items-center justify-between gap-2 text-body font-semibold text-ink sm:text-title">
          {title}
          <ArrowRight aria-hidden className="h-4 w-4 shrink-0 transition-transform max-sm:hidden group-hover:translate-x-0.5" />
        </span>
        <span className="mt-1 line-clamp-2 block text-body-sm text-ink-soft">{note}</span>
        {draft && <span className="kss-tag kss-tag-warn mt-2">Ada draf belum terbit</span>}
      </span>
    </Link>
  );
}

export async function ContentCards() {
  const { content, media } = await getRepos();
  const [hero, banners, announcement] = await Promise.all([
    content.get('home.hero'),
    content.get('promo.banners'),
    content.get('site.announcement'),
  ]);
  const draft = async (key: EditableKey) => (await content.state(key)).hasDraft;
  const drafts = await Promise.all([draft('home.hero'), draft('promo.banners'), draft('site.announcement')]);
  // Mode `off` tidak punya unggahan.
  const latest = await media.list({ pageSize: 1 }).catch(() => null);

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Card href="/admin/konten/hero" title="Hero beranda" note={`${hero.length} slide · ${hero[0]?.title ?? ''}`} draft={drafts[0]} image={hero[0]?.media.desktop} />
      <Card
        href="/admin/konten/banner"
        title="Banner promo"
        note={`${banners.length} banner`}
        draft={drafts[1]}
        image={banners[banners.length - 1]?.media.desktop}
      />
      <Card href="/admin/konten/pengumuman" title="Pengumuman" note={announcement.enabled ? announcement.text : 'Sedang mati'} draft={drafts[2]} />
      <Card
        href="/admin/media"
        title="Pustaka media"
        note={latest ? `${latest.total} unggahan` : 'Gambar bawaan situs'}
        draft={false}
        image={latest?.items[0]?.url ?? '/images/ilustrasi/ilu-konsultasi-v1.webp'}
      />
    </div>
  );
}
