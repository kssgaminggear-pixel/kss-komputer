import { and, desc, eq } from 'drizzle-orm';
import { CONTENT_SCHEMAS } from '@/lib/content/schemas';
import type { ContentKey, ContentMap } from '@/lib/content/types';
import { DEFAULT_WA } from '@/lib/content/wa';
import type { Db } from '../../db';
import { ConflictError, NotFoundError } from '../../errors';
import { contentEntries, contentRevisions } from '../../schema';
import { getStaticContent } from '../static/content';
import type { Actor, ContentRepository } from '../types';
import { newId, writeAudit } from './shared';

function validate<K extends ContentKey>(key: K, value: unknown): ContentMap[K] {
  const result = CONTENT_SCHEMAS[key].safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ConflictError(`Isi "${key}" tidak sah: ${issue.path.join('.')} ${issue.message}`);
  }
  return result.data;
}

async function findEntry(db: Db, key: ContentKey) {
  const [row] = await db.select().from(contentEntries).where(eq(contentEntries.key, key)).for('update');
  return row;
}

/** `published` disimpan terbungkus `{ v }` supaya nilai `null` yang sah berbeda dari "belum ada". */
type Wrapped = { v: unknown } | null | undefined;

async function setPublished(db: Db, key: ContentKey, value: unknown, actor: Actor, action: string, clearDraft: boolean) {
  const row = await findEntry(db, key);
  const version = (row?.publishedVersion ?? 0) + 1;
  const published = {
    published: { v: value },
    publishedVersion: version,
    publishedBy: actor.id,
    publishedAt: new Date(),
    ...(clearDraft ? { draft: null } : {}),
  };
  await db
    .insert(contentEntries)
    .values({ key, ...published })
    .onConflictDoUpdate({ target: contentEntries.key, set: published });
  await db.insert(contentRevisions).values({ id: newId(), key, version, value: { v: value }, actorId: actor.id });
  await writeAudit(db, {
    actorId: actor.id,
    action,
    entity: 'content',
    entityId: key,
    before: (row?.published as Wrapped)?.v,
    after: value,
  });
  return { version };
}

export function contentRepository(db: Db): ContentRepository {
  return {
    async get<K extends ContentKey>(key: K, opts?: { draft?: boolean }): Promise<ContentMap[K]> {
      const [row] = await db.select().from(contentEntries).where(eq(contentEntries.key, key));
      const stored = ((opts?.draft ? row?.draft : null) ?? row?.published) as Wrapped;
      if (!stored) return getStaticContent(key);
      // Pesan WhatsApp yang disimpan sebelum ada kunci baru tetap lengkap.
      if (key === 'site.wa') return { ...DEFAULT_WA, ...(stored.v as object) } as ContentMap[K];
      return stored.v as ContentMap[K];
    },

    async state(key) {
      const [row] = await db.select().from(contentEntries).where(eq(contentEntries.key, key));
      return {
        hasDraft: Boolean(row?.draft),
        draftVersion: row?.draftVersion ?? 0,
        publishedVersion: row?.publishedVersion ?? 0,
        publishedAt: row?.publishedAt ?? null,
      };
    },

    async saveDraft(key, value, actor) {
      const draft = { v: validate(key, value) };
      return db.transaction(async (tx) => {
        const row = await findEntry(tx, key);
        const version = (row?.draftVersion ?? 0) + 1;
        const set = { draft, draftVersion: version, updatedBy: actor.id };
        await tx
          .insert(contentEntries)
          .values({ key, ...set })
          .onConflictDoUpdate({ target: contentEntries.key, set });
        return { version };
      });
    },

    async publish(key, actor) {
      return db.transaction(async (tx) => {
        const draft = (await findEntry(tx, key))?.draft as Wrapped;
        if (!draft) throw new ConflictError('Belum ada draf untuk diterbitkan.');
        return setPublished(tx, key, validate(key, draft.v), actor, 'content.publish', true);
      });
    },

    async discardDraft(key, actor) {
      await db.transaction(async (tx) => {
        await tx.update(contentEntries).set({ draft: null, updatedBy: actor.id }).where(eq(contentEntries.key, key));
        await writeAudit(tx, { actorId: actor.id, action: 'content.discard', entity: 'content', entityId: key });
      });
    },

    async revisions(key, limit = 20) {
      const rows = await db
        .select()
        .from(contentRevisions)
        .where(eq(contentRevisions.key, key))
        .orderBy(desc(contentRevisions.version))
        .limit(limit);
      return rows.map((row) => ({ ...row, key, value: (row.value as { v: unknown }).v }));
    },

    async rollback(key, revisionId, actor) {
      await db.transaction(async (tx) => {
        const [revision] = await tx
          .select()
          .from(contentRevisions)
          .where(and(eq(contentRevisions.id, revisionId), eq(contentRevisions.key, key)));
        if (!revision) throw new NotFoundError('Riwayat tidak ditemukan.');
        const value = validate(key, (revision.value as { v: unknown }).v);
        await setPublished(tx, key, value, actor, 'content.rollback', false);
      });
    },
  };
}
