/** Tiket servis, log audit, dan batas percobaan. */
import { and, asc, count, desc, eq, like, lt, sql } from 'drizzle-orm';
import { hashToken } from '@/lib/auth/session';
import { SERVICE_CANCELLED_STAGE, SERVICE_STAGES } from '@/lib/constants';
import type { Db } from '../../db';
import { ConflictError, NotFoundError } from '../../errors';
import { auditLog, rateLimits, serviceTickets, ticketEvents } from '../../schema';
import type {
  AuditRepository,
  CustomerTicket,
  RateLimitRepository,
  ServiceTicket,
  TicketNote,
  TicketRepository,
  TicketSummary,
} from '../types';
import { normalizePhone } from './accounts';
import { decryptField, encryptField, newCode, newId, paging, toPage, writeAudit } from './shared';

type TicketRow = typeof serviceTickets.$inferSelect;
type EventRow = typeof ticketEvents.$inferSelect;

const toSummary = ({ code, customerName, phoneWaLast4, device, stage, createdAt }: TicketRow): TicketSummary => ({
  code,
  customerName,
  phoneWaLast4,
  device,
  stage,
  createdAt,
});

const toTicket = (row: TicketRow, events: EventRow[]): ServiceTicket => ({
  ...toSummary(row),
  complaint: row.complaint,
  estimateIdr: row.estimateIdr,
  events: events.map(({ stage, notePublic, noteInternal, createdAt }) => ({ stage, notePublic, noteInternal, createdAt })),
});

async function findTicket(db: Db, code: string) {
  const [row] = await db.select().from(serviceTickets).where(eq(serviceTickets.code, code));
  if (!row) return null;
  const events = await db.select().from(ticketEvents).where(eq(ticketEvents.ticketId, row.id)).orderBy(asc(ticketEvents.createdAt));
  return { row, ticket: toTicket(row, events) };
}

/** "Budi Santoso" menjadi "Bu**". */
const maskName = (name: string) => {
  const first = name.trim().split(/\s+/)[0] ?? '';
  return `${first.slice(0, 2)}**`;
};

const clean = (value?: string) => value?.trim().slice(0, 500) || null;

const isKnownStage = (stage: string) => stage === SERVICE_CANCELLED_STAGE || (SERVICE_STAGES as readonly string[]).includes(stage);
const isClosed = (stage: string) => stage === SERVICE_CANCELLED_STAGE || stage === SERVICE_STAGES[SERVICE_STAGES.length - 1];

const publicEvents = (events: ServiceTicket['events']) =>
  // Catatan internal tidak pernah ikut; peristiwa tanpa catatan publik tetap tampil sebagai perubahan tahap.
  events
    .filter((event, index) => index === 0 || event.stage !== events[index - 1].stage || event.notePublic)
    .map((event) => ({ stage: event.stage, note: event.notePublic, createdAt: event.createdAt }));

export function ticketRepository(db: Db): TicketRepository {
  return {
    async create(input, actor) {
      const phone = normalizePhone(input.phoneWa);
      if (!phone) throw new ConflictError('Nomor WhatsApp tidak sah.');
      const stage = SERVICE_STAGES[0];
      const code = newCode('SRV');
      const id = newId();
      await db.transaction(async (tx) => {
        await tx.insert(serviceTickets).values({
          id,
          code,
          customerId: input.customerId ?? null,
          customerName: input.customerName.trim(),
          phoneWaLast4: phone.slice(-4),
          phoneWaEnc: encryptField(phone),
          device: input.device,
          complaint: input.complaint,
          stage,
          estimateIdr: input.estimateIdr ?? null,
        });
        await tx.insert(ticketEvents).values({ id: newId(), ticketId: id, stage, actorId: actor.id });
        await writeAudit(tx, { actorId: actor.id, action: 'ticket.create', entity: 'ticket', entityId: code });
      });
      return (await findTicket(db, code))!.ticket;
    },

    async lookupPublic(code, waLast4) {
      const found = await findTicket(db, code.trim().toUpperCase());
      if (!found || found.row.phoneWaLast4 !== waLast4) return null;
      const { ticket } = found;
      return {
        code: ticket.code,
        maskedName: maskName(ticket.customerName),
        device: ticket.device,
        stage: ticket.stage,
        estimateIdr: ticket.estimateIdr,
        events: publicEvents(ticket.events),
      };
    },

    async listAdmin(q) {
      const p = paging(q);
      const where = q.stage ? eq(serviceTickets.stage, q.stage) : undefined;
      const rows = await db
        .select()
        .from(serviceTickets)
        .where(where)
        .orderBy(desc(serviceTickets.createdAt))
        .limit(p.pageSize)
        .offset(p.offset);
      const [{ total }] = await db.select({ total: count() }).from(serviceTickets).where(where);
      return toPage(rows.map(toSummary), total, p);
    },

    async get(code) {
      const found = await findTicket(db, code);
      return found && { ...found.ticket, customerId: found.row.customerId };
    },

    async phoneOf(code) {
      const [row] = await db.select({ enc: serviceTickets.phoneWaEnc }).from(serviceTickets).where(eq(serviceTickets.code, code));
      if (!row?.enc) return null;
      try {
        return decryptField(row.enc);
      } catch {
        return null; // kunci berganti atau data rusak
      }
    },

    async listForCustomer(customerId) {
      const rows = await db
        .select()
        .from(serviceTickets)
        .where(eq(serviceTickets.customerId, customerId))
        .orderBy(desc(serviceTickets.createdAt));
      const result: CustomerTicket[] = [];
      for (const row of rows) {
        const events = await db.select().from(ticketEvents).where(eq(ticketEvents.ticketId, row.id)).orderBy(asc(ticketEvents.createdAt));
        const ticket = toTicket(row, events);
        result.push({
          code: ticket.code,
          maskedName: maskName(ticket.customerName),
          device: ticket.device,
          complaint: ticket.complaint,
          stage: ticket.stage,
          estimateIdr: ticket.estimateIdr,
          createdAt: ticket.createdAt,
          events: publicEvents(ticket.events),
        });
      }
      return result;
    },

    async advance(code, stage, actor, note: TicketNote = {}) {
      if (!isKnownStage(stage)) throw new ConflictError('Tahap tidak dikenal.');
      await db.transaction(async (tx) => {
        const [row] = await tx.select().from(serviceTickets).where(eq(serviceTickets.code, code)).for('update');
        if (!row) throw new NotFoundError('Tiket tidak ditemukan.');
        if (isClosed(row.stage)) throw new ConflictError('Tiket sudah ditutup.');
        const forward = (SERVICE_STAGES as readonly string[]).indexOf(stage) > (SERVICE_STAGES as readonly string[]).indexOf(row.stage);
        if (stage !== SERVICE_CANCELLED_STAGE && !forward) throw new ConflictError('Tahap tiket hanya bisa maju.');
        await tx.update(serviceTickets).set({ stage, updatedAt: new Date() }).where(eq(serviceTickets.id, row.id));
        await tx.insert(ticketEvents).values({
          id: newId(),
          ticketId: row.id,
          stage,
          notePublic: clean(note.public),
          noteInternal: clean(note.internal),
          actorId: actor.id,
        });
        await writeAudit(tx, {
          actorId: actor.id,
          action: 'ticket.advance',
          entity: 'ticket',
          entityId: code,
          before: { stage: row.stage },
          after: { stage },
        });
      });
      return (await findTicket(db, code))!.ticket;
    },

    async addNote(code, note, actor) {
      const notePublic = clean(note.public);
      const noteInternal = clean(note.internal);
      if (!notePublic && !noteInternal) throw new ConflictError('Catatan masih kosong.');
      await db.transaction(async (tx) => {
        const [row] = await tx.select().from(serviceTickets).where(eq(serviceTickets.code, code)).for('update');
        if (!row) throw new NotFoundError('Tiket tidak ditemukan.');
        await tx.update(serviceTickets).set({ updatedAt: new Date() }).where(eq(serviceTickets.id, row.id));
        await tx.insert(ticketEvents).values({ id: newId(), ticketId: row.id, stage: row.stage, notePublic, noteInternal, actorId: actor.id });
        await writeAudit(tx, { actorId: actor.id, action: 'ticket.note', entity: 'ticket', entityId: code });
      });
      return (await findTicket(db, code))!.ticket;
    },
  };
}

export function auditRepository(db: Db): AuditRepository {
  return {
    log: (entry) => writeAudit(db, entry),

    async list(q) {
      const p = paging(q);
      const where = and(
        q.entity ? eq(auditLog.entity, q.entity) : undefined,
        q.actorId ? eq(auditLog.actorId, q.actorId) : undefined,
        q.action ? like(auditLog.action, `${q.action.replace(/[%_\\]/g, '\\$&')}%`) : undefined
      );
      const rows = await db
        .select()
        .from(auditLog)
        .where(where)
        .orderBy(desc(auditLog.createdAt))
        .limit(p.pageSize)
        .offset(p.offset);
      const [{ total }] = await db.select({ total: count() }).from(auditLog).where(where);
      return toPage(rows, total, p);
    },
  };
}

export function rateLimitRepository(db: Db): RateLimitRepository {
  return {
    async hit(bucket, key, windowSec, max) {
      const now = Date.now();
      const windowMs = windowSec * 1000;
      const start = Math.floor(now / windowMs) * windowMs;
      const keyHash = hashToken(key);
      const [row] = await db
        .insert(rateLimits)
        .values({ bucket, keyHash, windowStart: new Date(start), count: 1 })
        .onConflictDoUpdate({
          target: [rateLimits.bucket, rateLimits.keyHash, rateLimits.windowStart],
          set: { count: sql`${rateLimits.count} + 1` },
        })
        .returning();
      // Jendela lama dibuang saat jendela baru dibuka agar tabel tidak tumbuh terus.
      if (row.count === 1) {
        await db.delete(rateLimits).where(and(eq(rateLimits.bucket, bucket), lt(rateLimits.windowStart, new Date(start))));
      }
      const allowed = row.count <= max;
      return { allowed, retryAfterSec: allowed ? 0 : Math.ceil((start + windowMs - now) / 1000) };
    },
  };
}
