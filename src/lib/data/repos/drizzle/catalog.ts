/** Jasa dan paket: berkas repo tetap dasarnya, baris database menimpa per slug. */
import { eq } from 'drizzle-orm';
import { mentionsPrice } from '@/lib/catalog/spec-fields';
import { analyzeUseCases, isUseCase, specsToText, type UseCase } from '@/lib/catalog/use-case';
import { sanitizeSpecRows } from '@/lib/sanitizer';
import { getPublicPrebuilts, getPublicServices } from '@/lib/server-catalog';
import type { ServicePackage } from '@/lib/types';
import type { Db } from '../../db';
import { ConflictError } from '../../errors';
import { packageOverlays, services } from '../../schema';
import { hidesSampleData } from '../../storage-status';
import { serviceFromStatic as fromStatic } from '../shared-catalog';
import type {
  AdminPackage,
  AdminService,
  PackageOverlayInput,
  PackageRepository,
  PublicPackage,
  PublicService,
  ServiceBody,
  ServiceRepository,
} from '../types';
import { newId, writeAudit } from './shared';

type ServiceRow = typeof services.$inferSelect;

const fromRow = (row: ServiceRow): AdminService => ({ ...row, body: (row.body ?? {}) as ServiceBody });

function toPublicService(row: AdminService, base?: ServicePackage): PublicService {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.summary,
    category: row.body.category ?? base?.category ?? 'troubleshoot',
    price: row.priceFromIdr ?? undefined,
    // Rentang harga bawaan hanya berlaku selama harga awalnya tidak diubah.
    priceMax: base && base.price === (row.priceFromIdr ?? undefined) ? base.priceMax : undefined,
    duration: row.duration,
    features: row.features,
    includes: row.body.includes,
    excludes: row.body.excludes,
    steps: row.body.steps,
    popular: row.body.popular,
    imageUrl: row.body.imageUrl,
    ...(row.body.image ? { image: row.body.image } : {}),
    badge: row.badge ?? undefined,
    isActive: row.active,
    ...(row.isSample ? { isSample: true } : {}),
  };
}

export function serviceRepository(db: Db): ServiceRepository {
  const merged = async (): Promise<AdminService[]> => {
    const bySlug = new Map(getPublicServices().map((item, index) => [item.slug, fromStatic(item, index)]));
    for (const row of await db.select().from(services)) bySlug.set(row.slug, fromRow(row));
    return [...bySlug.values()].sort((a, b) => a.sort - b.sort);
  };

  const listPublic = async () => {
    const base = new Map(getPublicServices().map((item) => [item.slug, item]));
    const hideSamples = hidesSampleData();
    return (await merged())
      .filter((row) => row.active && !(hideSamples && row.isSample))
      .map((row) => toPublicService(row, base.get(row.slug)));
  };

  return {
    listPublic,
    getPublic: async (slug) => (await listPublic()).find((item) => item.slug === slug) ?? null,
    listAdmin: merged,

    async upsert(input, actor) {
      if (input.priceFromIdr !== null && !(Number.isInteger(input.priceFromIdr) && input.priceFromIdr > 0)) {
        throw new ConflictError('Harga harus bilangan bulat rupiah, atau kosong.');
      }
      const before = (await merged()).find((row) => row.slug === input.slug);
      const row: AdminService = { ...input, id: before?.id ?? newId(), isSample: false };
      await db.transaction(async (tx) => {
        await tx.insert(services).values(row).onConflictDoUpdate({ target: services.slug, set: { ...input, isSample: false } });
        await writeAudit(tx, {
          actorId: actor.id,
          action: 'service.upsert',
          entity: 'service',
          entityId: row.slug,
          before,
          after: row,
        });
      });
      return row;
    },

    async reorder(ids, actor) {
      const all = await merged();
      await db.transaction(async (tx) => {
        for (const [sort, id] of ids.entries()) {
          const row = all.find((item) => item.id === id);
          if (!row) throw new ConflictError('Daftar urutan berisi jasa yang tidak dikenal.');
          await tx
            .insert(services)
            .values({ ...row, sort })
            .onConflictDoUpdate({ target: services.slug, set: { sort } });
        }
        await writeAudit(tx, { actorId: actor.id, action: 'service.reorder', entity: 'service', entityId: '*', after: ids });
      });
    },
  };
}

export function packageRepository(db: Db): PackageRepository {
  const merged = async () => {
    const overlays = new Map((await db.select().from(packageOverlays)).map((row) => [row.slug, row]));
    return getPublicPrebuilts()
      .map((pkg, index) => {
        const overlay = overlays.get(pkg.slug);
        const gallery = (overlay?.gallery ?? null) as string[] | null;
        const specs = sanitizeSpecRows(overlay?.specs);
        const item: PublicPackage = !overlay
          ? pkg
          : {
              ...pkg,
              name: overlay.title ?? pkg.name,
              description: overlay.description ?? pkg.description,
              highlights: overlay.highlights ?? pkg.highlights,
              specs: specs ?? pkg.specs,
              featured: overlay.featured ?? pkg.featured,
              totalBundlePrice: overlay.priceOverrideIdr ?? pkg.totalBundlePrice,
              ...(gallery?.length ? { gallery } : {}),
            };
        const manual = (overlay?.useCases ?? []).filter(isUseCase);
        const kind = manual.length ? { useCases: manual as UseCase[], aiStarter: false } : analyzeUseCases({ name: item.name, specText: specsToText(item.specs) });
        const finalItem: PublicPackage = { ...item, useCases: kind.useCases, aiStarter: kind.aiStarter || undefined };
        const input: PackageOverlayInput | null = overlay ? { ...overlay, gallery, specs, useCases: manual.length ? manual : null } : null;
        return {
          base: pkg,
          overlay: input,
          item: finalItem,
          hidden: overlay?.hidden ?? false,
          sort: overlay?.sort ?? index,
          useCases: kind.useCases,
          useCaseSource: manual.length ? ('admin' as const) : ('auto' as const),
        };
      })
      .sort((a, b) => a.sort - b.sort);
  };

  const listPublic = async (): Promise<PublicPackage[]> =>
    (await merged()).filter((entry) => !entry.hidden).map((entry) => entry.item);

  const listAdmin = async (): Promise<AdminPackage[]> =>
    (await merged()).map(({ base, overlay, useCases, useCaseSource }) => ({ base, overlay, useCases, useCaseSource }));

  return {
    listAdmin,
    listPublic,
    getPublic: async (slug) => (await listPublic()).find((item) => item.slug === slug) ?? null,

    async reorder(slugs, actor) {
      const known = new Set(getPublicPrebuilts().map((pkg) => pkg.slug));
      if (!slugs.every((slug) => known.has(slug))) throw new ConflictError('Daftar urutan berisi paket yang tidak dikenal.');
      await db.transaction(async (tx) => {
        for (const [sort, slug] of slugs.entries()) {
          const set = { sort, updatedBy: actor.id };
          await tx
            .insert(packageOverlays)
            .values({ slug, ...set })
            .onConflictDoUpdate({ target: packageOverlays.slug, set });
        }
        await writeAudit(tx, { actorId: actor.id, action: 'package.reorder', entity: 'package', entityId: '*', after: slugs });
      });
    },

    async upsertOverlay(input, actor) {
      if (!getPublicPrebuilts().some((pkg) => pkg.slug === input.slug)) throw new ConflictError('Paket tidak dikenal.');
      const price = input.priceOverrideIdr;
      if (price != null && !(Number.isInteger(price) && price > 0)) {
        throw new ConflictError('Harga harus bilangan bulat rupiah, atau kosong.');
      }
      if (input.specs?.some((row) => mentionsPrice(row.name) || mentionsPrice(row.label))) {
        throw new ConflictError('Spesifikasi paket tidak boleh memuat harga komponen.');
      }
      if (input.useCases && (input.useCases.length === 0 || !input.useCases.every(isUseCase))) {
        throw new ConflictError('Jenis PC tidak valid.');
      }
      const specs = input.specs ? input.specs.map(({ category, label, name }) => ({ category, label, name })) : input.specs;
      await db.transaction(async (tx) => {
        const [before] = await tx.select().from(packageOverlays).where(eq(packageOverlays.slug, input.slug));
        const set = { ...input, specs, updatedBy: actor.id };
        await tx.insert(packageOverlays).values(set).onConflictDoUpdate({ target: packageOverlays.slug, set });
        await writeAudit(tx, {
          actorId: actor.id,
          action: 'package.overlay',
          entity: 'package',
          entityId: input.slug,
          before,
          after: input,
        });
      });
    },
  };
}
