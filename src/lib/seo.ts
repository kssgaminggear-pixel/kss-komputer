import { SITE_URL, STORE_NAME } from './constants';
import { DEFAULT_CONTACT, streetOf } from './contact';
import type { SiteContact } from './content/types';
import { getPackageImage } from './package-images';
import type { PublicPrebuiltPCDTO } from './sanitizer';
import type { ServicePackage } from './types';

/** URL absolut untuk metadata, JSON-LD, dan sitemap. */
export function absoluteUrl(path = '/'): string {
  return new URL(path, SITE_URL).toString();
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

const SCHEMA_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ID_DAYS = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', "jum'at", 'sabtu', 'minggu'];

const dayIndex = (name: string) => {
  const at = ID_DAYS.indexOf(name.toLowerCase());
  if (at < 0) return -1;
  // "jumat" dan "jum'at" sama-sama Jumat.
  return at > 4 ? at - 1 : at;
};

/** "Senin - Sabtu, 09:00 - 18:00 WIB" menjadi OpeningHoursSpecification; selain pola itu `undefined`. */
export function openingHours(hours: string) {
  const match = /^([\p{L}']+)(?:\s*-\s*([\p{L}']+))?,\s*(\d{1,2})[:.](\d{2})\s*-\s*(\d{1,2})[:.](\d{2})/u.exec(hours.trim());
  if (!match) return undefined;
  const from = dayIndex(match[1]);
  const to = match[2] ? dayIndex(match[2]) : from;
  if (from < 0 || to < from) return undefined;
  const clock = (h: string, m: string) => `${h.padStart(2, '0')}:${m}`;
  return {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: SCHEMA_DAYS.slice(from, to + 1),
    opens: clock(match[3], match[4]),
    closes: clock(match[5], match[6]),
  };
}

export function organizationSchema(contact: SiteContact = DEFAULT_CONTACT) {
  const specification = openingHours(contact.hours);
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'ComputerStore'],
    '@id': `${SITE_URL}/#organization`,
    name: STORE_NAME,
    url: SITE_URL,
    logo: absoluteUrl('/images/brand/kss-logo-light.png'),
    image: absoluteUrl('/images/tokopedia/banner-pc-store.webp'),
    description:
      'Custom PC system integrator dan pusat layanan jasa komputer di Mangga Dua, Jakarta. Paket PC rakitan siap pakai, upgrade terukur, dan jasa servis.',
    telephone: `+${contact.whatsapp}`,
    ...(contact.email ? { email: contact.email } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: streetOf(contact),
      addressLocality: 'Jakarta',
      addressRegion: 'DKI Jakarta',
      addressCountry: 'ID',
    },
    // Jam terstruktur dibaca dari teks jam buka; pola yang tidak dikenali tidak dibuatkan.
    ...(specification ? { openingHoursSpecification: specification } : {}),
    sameAs: [contact.tokopediaUrl, ...(contact.socials ?? []).map((social) => social.href)],
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: STORE_NAME,
    url: SITE_URL,
    inLanguage: 'id-ID',
    publisher: { '@id': `${SITE_URL}/#organization` },
  };
}

export function productSchema(pkg: PublicPrebuiltPCDTO) {
  const image = pkg.gallery?.[0] ?? getPackageImage(pkg.slug);

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: pkg.name,
    description: pkg.description,
    sku: pkg.slug,
    brand: { '@type': 'Brand', name: STORE_NAME },
    category: 'PC rakitan',
    ...(image ? { image: absoluteUrl(image) } : {}),
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/paket-rakitan/${pkg.slug}`),
      priceCurrency: 'IDR',
      price: pkg.totalBundlePrice,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITE_URL}/#organization` },
    },
  };
}

export function serviceSchema(service: ServicePackage) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.description,
    serviceType: service.category,
    url: absoluteUrl(`/jasa/${service.slug}`),
    provider: { '@id': `${SITE_URL}/#organization` },
    areaServed: { '@type': 'City', name: 'Jakarta' },
    ...(service.price
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'IDR',
            price: service.price,
            availability: 'https://schema.org/InStock',
            url: absoluteUrl(`/jasa/${service.slug}`),
            ...(service.priceMax
              ? {
                  priceSpecification: {
                    '@type': 'PriceSpecification',
                    minPrice: service.price,
                    maxPrice: service.priceMax,
                    priceCurrency: 'IDR',
                  },
                }
              : {}),
          },
        }
      : {}),
  };
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  };
}
