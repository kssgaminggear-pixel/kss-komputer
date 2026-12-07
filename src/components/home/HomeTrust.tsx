import React from 'react';
import { Activity, Clock, MapPin, Package, ShieldCheck, Wrench, type LucideIcon } from 'lucide-react';
import { DEFAULT_CONTACT, hoursParts, streetOf } from '@/lib/contact';
import { DEFAULT_HOME_BLOCKS } from '@/lib/content/defaults';
import type { SiteContact, TrustIcon, TrustItem } from '@/lib/content/types';

const ICONS: Record<TrustIcon, LucideIcon> = {
  'map-pin': MapPin,
  clock: Clock,
  activity: Activity,
  'shield-check': ShieldCheck,
  wrench: Wrench,
  package: Package,
};

/** Alamat dan jam mengikuti Kontak; butir lain memakai teks dari admin. */
export function trustFacts(contact: SiteContact, items: TrustItem[]) {
  const { days, time } = hoursParts(contact);
  return items.map((item) => {
    if (item.kind === 'address') {
      return {
        icon: ICONS[item.icon],
        title: contact.address === DEFAULT_CONTACT.address ? 'Mangga Dua, Jakarta' : contact.area,
        detail: streetOf(contact),
      };
    }
    if (item.kind === 'hours') return { icon: ICONS[item.icon], title: days ? `Buka ${days}` : 'Jam buka', detail: time };
    return { icon: ICONS[item.icon], title: item.title, detail: item.detail };
  });
}

export function HomeTrust({ contact, items = DEFAULT_HOME_BLOCKS.trust }: { contact: SiteContact; items?: TrustItem[] }) {
  /** Hanya fakta yang sudah tampil di situs; tanpa klaim baru. */
  const facts = trustFacts(contact, items);

  return (
    <section aria-label="Info toko" className="py-3 lg:py-7">
      <div className="kss-container">
        {/* Di HP berupa rak geser; bisa difokus agar dapat digeser lewat keyboard. */}
        <ul
          tabIndex={0}
          className="kss-focusable -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-line lg:overflow-visible lg:px-0"
        >
          {facts.map(({ icon: Icon, title, detail }, index) => (
            <li key={`${index}-${title}`} className="flex w-[66%] shrink-0 snap-start items-start gap-3 border-l border-line pl-3 sm:w-auto lg:border-l-0 lg:px-6 lg:first:pl-0">
              <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink" strokeWidth={1.75} />
              <span className="min-w-0">
                <span className="block text-body font-semibold text-ink">{title}</span>
                <span className="block text-meta text-zinc-500">{detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
