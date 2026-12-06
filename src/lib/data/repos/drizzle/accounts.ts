/** Pengguna dan sesi. Token hanya disimpan sebagai hash. */
import { and, count, desc, eq, gt, ilike, inArray, isNull } from 'drizzle-orm';
import { SESSION_POLICY, hashToken, newToken } from '@/lib/auth/session';
import type { Db } from '../../db';
import { ConflictError } from '../../errors';
import { addresses, counters, invoices, orderItems, orders, passwordResets, quotes, serviceTickets, sessions, users } from '../../schema';
import type { AdminRole, NewUser, SessionRepository, User, UserKind, UserRepository } from '../types';
import { newId, paging, toPage, writeAudit } from './shared';

type Row = typeof users.$inferSelect;

const toUser = ({ id, kind, name, email, phoneWa, role, status, createdAt }: Row): User => ({
  id,
  kind,
  name,
  email,
  phoneWa,
  role,
  status,
  createdAt,
});

const normalizeEmail = (value?: string | null) => value?.trim().toLowerCase() || null;

/** Format 62…; kosong bila bukan nomor yang masuk akal. */
export function normalizePhone(value?: string | null): string | null {
  const digits = (value ?? '').replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
  return /^62\d{8,13}$/.test(digits) ? digits : null;
}

async function insertUser(db: Db, kind: UserKind, input: NewUser, role: AdminRole | null): Promise<User> {
  const email = normalizeEmail(input.email);
  const phoneWa = normalizePhone(input.phoneWa);
  if (!input.name.trim()) throw new ConflictError('Nama wajib diisi.');
  if (!email && !phoneWa) throw new ConflictError('Isi email atau nomor WhatsApp.');
  const [row] = await db
    .insert(users)
    .values({ id: newId(), kind, name: input.name.trim(), email, phoneWa, passwordHash: input.passwordHash, role })
    .onConflictDoNothing()
    .returning();
  if (!row) throw new ConflictError('Email atau nomor sudah terdaftar.');
  return toUser(row);
}

async function countAdmins(db: Db): Promise<number> {
  const [{ total }] = await db
    .select({ total: count() })
    .from(users)
    .where(and(eq(users.kind, 'admin'), isNull(users.deletedAt)));
  return total;
}

export function userRepository(db: Db): UserRepository {
  return {
    createCustomer: (input) => insertUser(db, 'customer', input, null),

    createAdmin(input, actor) {
      return db.transaction(async (tx) => {
        const user = await insertUser(tx, 'admin', input, input.role);
        await writeAudit(tx, { actorId: actor.id, action: 'admin.create', entity: 'user', entityId: user.id, after: user });
        return user;
      });
    },

    claimOwner(input) {
      return db.transaction(async (tx) => {
        // Baris penanda membuat dua klaim bersamaan berurutan: yang kedua tidak mendapat baris.
        const [claim] = await tx.insert(counters).values({ name: 'admin-claim', value: 1 }).onConflictDoNothing().returning();
        if (!claim || (await countAdmins(tx)) > 0) return null;
        const user = await insertUser(tx, 'admin', input, 'owner');
        await writeAudit(tx, { actorId: user.id, action: 'admin.claim', entity: 'user', entityId: user.id, after: user });
        return user;
      });
    },

    countAdmins: () => countAdmins(db),

    async getById(id) {
      const [row] = await db.select().from(users).where(and(eq(users.id, id), isNull(users.deletedAt)));
      return row ? toUser(row) : null;
    },

    async findForLogin(kind, identifier) {
      const phone = identifier.includes('@') ? null : normalizePhone(identifier);
      const email = normalizeEmail(identifier);
      if (!phone && !email) return null;
      const [row] = await db
        .select()
        .from(users)
        .where(
          and(eq(users.kind, kind), isNull(users.deletedAt), phone ? eq(users.phoneWa, phone) : eq(users.email, email!))
        );
      return row ? { ...toUser(row), passwordHash: row.passwordHash } : null;
    },

    async setPasswordHash(id, passwordHash) {
      await db.update(users).set({ passwordHash }).where(eq(users.id, id));
    },

    async setStatus(id, status, actor) {
      await db.transaction(async (tx) => {
        await tx.update(users).set({ status }).where(eq(users.id, id));
        if (status === 'disabled') await tx.delete(sessions).where(eq(sessions.userId, id));
        await writeAudit(tx, { actorId: actor.id, action: 'user.status', entity: 'user', entityId: id, after: { status } });
      });
    },

    async softDelete(id, actor) {
      await db.transaction(async (tx) => {
        // Data pribadi dikosongkan; baris dipertahankan agar riwayat pesanan tetap utuh.
        await tx
          .update(users)
          .set({ name: 'Akun dihapus', email: null, phoneWa: null, passwordHash: null, totpSecretEnc: null, deletedAt: new Date() })
          .where(eq(users.id, id));
        await tx.delete(sessions).where(eq(sessions.userId, id));
        await tx.delete(addresses).where(eq(addresses.userId, id));
        // Tautan publik invoice ikut dicabut; invoicenya tetap sebagai catatan transaksi.
        await tx
          .update(invoices)
          .set({ publicTokenHash: null })
          .where(inArray(invoices.orderId, tx.select({ id: orders.id }).from(orders).where(eq(orders.customerId, id))));
        await tx.delete(passwordResets).where(eq(passwordResets.userId, id));
        // Tiket servis tetap tercatat, tetapi nama dan nomor pelanggan dikosongkan sehingga tidak bisa dilacak lagi.
        await tx
          .update(serviceTickets)
          .set({ customerId: null, customerName: 'Akun dihapus', phoneWaLast4: '----', phoneWaEnc: '' })
          .where(eq(serviceTickets.customerId, id));
        await writeAudit(tx, { actorId: actor.id, action: 'user.delete', entity: 'user', entityId: id });
      });
    },

    async listCustomers({ q, page, pageSize }) {
      const p = paging({ page, pageSize });
      const term = q?.trim().replace(/[%_\\]/g, '\\$&');
      const where = and(
        eq(users.kind, 'customer'),
        isNull(users.deletedAt),
        term ? ilike(users.name, `%${term}%`) : undefined
      );
      const rows = await db.select().from(users).where(where).orderBy(desc(users.createdAt)).limit(p.pageSize).offset(p.offset);
      const [{ total }] = await db.select({ total: count() }).from(users).where(where);
      return toPage(rows.map(toUser), total, p);
    },

    async exportCustomer(id) {
      const [user] = await db
        .select()
        .from(users)
        .where(and(eq(users.id, id), eq(users.kind, 'customer'), isNull(users.deletedAt)));
      if (!user) return null;
      const [addressRows, sessionRows, orderRows, ticketRows, quoteRows] = await Promise.all([
        db.select().from(addresses).where(eq(addresses.userId, id)),
        db.select().from(sessions).where(eq(sessions.userId, id)),
        db.select().from(orders).where(eq(orders.customerId, id)).orderBy(desc(orders.createdAt)),
        db.select().from(serviceTickets).where(eq(serviceTickets.customerId, id)).orderBy(desc(serviceTickets.createdAt)),
        db.select().from(quotes).where(eq(quotes.customerId, id)).orderBy(desc(quotes.createdAt)),
      ]);
      const items = orderRows.length
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderRows.map((row) => row.id)))
        : [];
      return {
        profile: { name: user.name, email: user.email, phoneWa: user.phoneWa, createdAt: user.createdAt },
        addresses: addressRows.map(({ label, recipient, phoneWa, line, city, postalCode }) => ({
          label,
          recipient,
          phoneWa,
          line,
          city,
          postalCode,
        })),
        sessions: sessionRows.map((row) => ({ lastSeenAt: row.lastSeenAt, expiresAt: row.expiresAt, userAgent: row.ua })),
        orders: orderRows.map((row) => ({
          code: row.code,
          status: row.status,
          fulfillment: row.fulfillment,
          address: row.address,
          notes: row.notes,
          totalIdr: row.totalIdr,
          createdAt: row.createdAt,
          items: items.filter((item) => item.orderId === row.id).map(({ name, qty }) => ({ name, qty })),
        })),
        serviceTickets: ticketRows.map(({ code, device, complaint, stage, createdAt }) => ({
          code,
          device,
          complaint,
          stage,
          createdAt,
        })),
        quotes: quoteRows.map((row) => ({
          code: row.code,
          totalIdr: row.totalIdr,
          status: row.status,
          createdAt: row.createdAt,
          items: (row.items as { name: string; qty: number }[]).map(({ name, qty }) => ({ name, qty })),
        })),
      };
    },

    async createPasswordReset(userId, ttlSeconds, createdBy) {
      const token = newToken();
      const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
      await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId, expiresAt, createdBy });
      return { token, expiresAt };
    },

    consumePasswordReset(token, passwordHash) {
      return db.transaction(async (tx) => {
        const [used] = await tx
          .update(passwordResets)
          .set({ usedAt: new Date() })
          .where(
            and(
              eq(passwordResets.tokenHash, hashToken(token)),
              isNull(passwordResets.usedAt),
              gt(passwordResets.expiresAt, new Date())
            )
          )
          .returning();
        if (!used) return false;
        await tx.update(users).set({ passwordHash }).where(eq(users.id, used.userId));
        await tx.delete(sessions).where(eq(sessions.userId, used.userId));
        // Tautan lain yang masih beredar ikut mati.
        await tx.delete(passwordResets).where(eq(passwordResets.userId, used.userId));
        return true;
      });
    },
  };
}

const TOUCH_MS = 60_000;

export function sessionRepository(db: Db): SessionRepository {
  return {
    async create(userId, kind, meta) {
      const token = newToken();
      const now = Date.now();
      const expiresAt = new Date(now + SESSION_POLICY[kind].ttlSeconds * 1000);
      await db.insert(sessions).values({
        id: newId(),
        tokenHash: hashToken(token),
        userId,
        kind,
        expiresAt,
        lastSeenAt: new Date(now),
        ipHash: meta.ipHash,
        ua: meta.ua?.slice(0, 200),
      });
      return { token, expiresAt };
    },

    async resolve(token, kind) {
      const [found] = await db
        .select({ session: sessions, user: users })
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .where(and(eq(sessions.tokenHash, hashToken(token)), eq(sessions.kind, kind)));
      if (!found) return null;

      const { session, user } = found;
      const policy = SESSION_POLICY[kind];
      const now = Date.now();
      const idle = policy.idleSeconds !== null && now - session.lastSeenAt.getTime() > policy.idleSeconds * 1000;
      if (idle || session.expiresAt.getTime() <= now || user.status !== 'active' || user.deletedAt || user.kind !== kind) {
        await db.delete(sessions).where(eq(sessions.id, session.id));
        return null;
      }
      if (now - session.lastSeenAt.getTime() > TOUCH_MS) {
        await db
          .update(sessions)
          .set({
            lastSeenAt: new Date(now),
            ...(policy.rolling ? { expiresAt: new Date(now + policy.ttlSeconds * 1000) } : {}),
          })
          .where(eq(sessions.id, session.id));
      }
      return { id: user.id, kind: user.kind, name: user.name, email: user.email, role: user.role };
    },

    async revoke(token) {
      await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
    },

    async revokeAllForUser(userId) {
      await db.delete(sessions).where(eq(sessions.userId, userId));
    },
  };
}
