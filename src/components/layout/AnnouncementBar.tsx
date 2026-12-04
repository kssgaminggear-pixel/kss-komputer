import React from 'react';
import { getContent } from '@/lib/content/get';
import { AnnouncementStrip } from './AnnouncementStrip';

/** Tidak merender apa pun selama pengumuman mati. */
export async function AnnouncementBar() {
  const { enabled, text, href } = await getContent('site.announcement');
  return enabled ? <AnnouncementStrip text={text} href={href} /> : null;
}
