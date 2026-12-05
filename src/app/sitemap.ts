import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/constants';
import { getPackageImage } from '@/lib/package-images';
import { listPackages, listServices } from '@/lib/catalog/live';
import { getMarketplaceEtalase, getMarketplaceProducts, getMarketplaceMeta } from '@/lib/marketplace/server';

/** Sitemap butuh alamat gambar lengkap. */
const imageUrl = (path: string) => (path.startsWith('/') ? `${SITE_URL}${path}` : path);

const STATIC_ROUTES = [
  '/',
  '/paket-rakitan',
  '/jasa',
  '/toko',
  '/konsultasi',
  '/tentang-kami',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [paket, jasa] = await Promise.all([listPackages(), listServices()]);
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: route === '/' || route === '/paket-rakitan' ? 'weekly' : 'monthly',
    priority: route === '/' ? 1 : route === '/paket-rakitan' ? 0.9 : 0.7,
  }));

  const packages: MetadataRoute.Sitemap = paket.map((pkg) => {
    const image = pkg.gallery?.[0] ?? getPackageImage(pkg.slug);
    return {
      url: `${SITE_URL}/paket-rakitan/${pkg.slug}`,
      changeFrequency: 'weekly',
      priority: 0.8,
      ...(image ? { images: [imageUrl(image)] } : {}),
    };
  });

  const services: MetadataRoute.Sitemap = jasa.map((service) => ({
    url: `${SITE_URL}/jasa/${service.slug}`,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const synced = getMarketplaceMeta().lastSuccessAt;
  const store: MetadataRoute.Sitemap = [
    ...getMarketplaceEtalase().map((shelf) => ({
      url: `${SITE_URL}/toko/etalase/${shelf.slug}`,
      lastModified: synced,
      changeFrequency: 'daily' as const,
      priority: 0.5,
    })),
    ...getMarketplaceProducts().map((product) => ({
      url: `${SITE_URL}/toko/${product.slug}`,
      lastModified: synced,
      changeFrequency: 'daily' as const,
      priority: 0.6,
      ...(product.image ? { images: [imageUrl(product.image)] } : {}),
    })),
  ];

  return [...staticEntries, ...packages, ...services, ...store];
}
