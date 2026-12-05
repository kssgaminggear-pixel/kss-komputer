/** Dipakai repo Drizzle dan statis agar bentuk admin jasa dari berkas hanya satu. */
import type { ServicePackage } from '@/lib/types';
import type { AdminService } from './types';

export const serviceFromStatic = (service: ServicePackage, index: number): AdminService => ({
  id: service.id,
  slug: service.slug,
  title: service.title,
  summary: service.description,
  body: {
    category: service.category,
    includes: service.includes,
    excludes: service.excludes,
    popular: service.popular,
    imageUrl: service.imageUrl,
  },
  duration: service.duration,
  priceFromIdr: service.price ?? null,
  badge: service.badge ?? null,
  features: service.features,
  mediaId: null,
  sort: index,
  active: service.isActive,
  isSample: false,
});
