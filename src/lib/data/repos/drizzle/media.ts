import { and, count, desc, eq } from 'drizzle-orm';
import type { Db } from '../../db';
import { ConflictError, NotFoundError } from '../../errors';
import { mediaAssets } from '../../schema';
import type { MediaAsset, MediaRepository } from '../types';
import { newId, paging, toPage, writeAudit } from './shared';

type Row = typeof mediaAssets.$inferSelect;

const toAsset = (row: Row): MediaAsset => ({
  ...row,
  width: row.width ?? undefined,
  height: row.height ?? undefined,
  variants: (row.variants as Record<string, string> | null) ?? undefined,
});

function requireAlt(alt: string): string {
  const value = alt.trim();
  if (!value) throw new ConflictError('Teks alternatif wajib diisi.');
  return value;
}

export function mediaRepository(db: Db): MediaRepository {
  const find = async (handle: Db, id: string) => {
    const [row] = await handle.select().from(mediaAssets).where(eq(mediaAssets.id, id));
    if (!row) throw new NotFoundError('Media tidak ditemukan.');
    return row;
  };

  return {
    async create(input, actor) {
      return db.transaction(async (tx) => {
        const [row] = await tx
          .insert(mediaAssets)
          .values({
            ...input,
            id: newId(),
            alt: requireAlt(input.alt),
            // Gambar buatan AI selalu ilustrasi.
            kind: input.source === 'ai' ? 'illustration' : input.kind,
            createdBy: actor.id,
          })
          .returning();
        await writeAudit(tx, { actorId: actor.id, action: 'media.create', entity: 'media', entityId: row.id, after: row });
        return toAsset(row);
      });
    },

    async list(q) {
      const p = paging(q);
      const where = and(
        q.kind ? eq(mediaAssets.kind, q.kind) : undefined,
        q.source ? eq(mediaAssets.source, q.source) : undefined
      );
      const rows = await db
        .select()
        .from(mediaAssets)
        .where(where)
        .orderBy(desc(mediaAssets.createdAt))
        .limit(p.pageSize)
        .offset(p.offset);
      const [{ total }] = await db.select({ total: count() }).from(mediaAssets).where(where);
      return toPage(rows.map(toAsset), total, p);
    },

    async update(id, patch, actor) {
      return db.transaction(async (tx) => {
        const before = await find(tx, id);
        const source = patch.source ?? before.source;
        const [row] = await tx
          .update(mediaAssets)
          .set({
            alt: patch.alt === undefined ? before.alt : requireAlt(patch.alt),
            source,
            kind: source === 'ai' ? 'illustration' : (patch.kind ?? before.kind),
          })
          .where(eq(mediaAssets.id, id))
          .returning();
        await writeAudit(tx, { actorId: actor.id, action: 'media.update', entity: 'media', entityId: id, before, after: row });
        return toAsset(row);
      });
    },

    async remove(id, actor) {
      await db.transaction(async (tx) => {
        const before = await find(tx, id);
        await tx.delete(mediaAssets).where(eq(mediaAssets.id, id));
        await writeAudit(tx, { actorId: actor.id, action: 'media.remove', entity: 'media', entityId: id, before });
      });
    },
  };
}
