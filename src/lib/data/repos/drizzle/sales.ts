/** Pesanan, pembayaran, invoice, penawaran. Aturan status ada di tabel transisi di bawah. */
import { and, asc, count, desc, eq, gt, ilike, inArray, lt, lte, ne, or, sql } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import { hashToken, newToken } from '@/lib/auth/session';
import { nextInvoiceNumber } from '@/lib/invoices/numbering';
import { buildSnapshot } from '@/lib/invoices/snapshot';
import { ORDER_TRANSITIONS } from '@/lib/orders/transitions';
import {
  MAX_QUOTE_ITEMS,
  OPEN_STATUSES,
  PART_PRICE_MESSAGE,
  cleanComponents,
  effectiveQuoteStatus,
  looksLikePrice,
} from '@/lib/quotes/rules';
import type { Db } from '../../db';
import { ConflictError, NotFoundError } from '../../errors';
import {
  invoices,
  orderEvents,
  orderItems,
  orders,
  paymentEvents,
  paymentProofs,
  payments,
  quotes,
  users,
} from '../../schema';
import type {
  Actor,
  CheckoutInput,
  FlaggedOutcome,
  Invoice,
  InvoiceRepository,
  InvoiceSnapshot,
  InvoiceSummary,
  Order,
  OrderRepository,
  OrderStatus,
  OrderSummary,
  Payment,
  PaymentRepository,
  PaymentStatus,
  Quote,
  QuoteItem,
  QuoteRepository,
  QuoteStatus,
} from '../types';
import { contentRepository } from './content';
import { decryptField, encryptField, newCode, newId, paging, toPage, writeAudit } from './shared';

export { ORDER_TRANSITIONS };

const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ['review', 'paid', 'failed', 'expired'],
  review: ['paid', 'failed', 'expired'],
  paid: ['refunded'],
  failed: [],
  expired: [],
  refunded: [],
};

const OPEN_PAYMENT: PaymentStatus[] = ['pending', 'review'];

function money(value: number, label: string): number {
  if (!Number.isInteger(value) || value < 0 || value > 2_000_000_000) {
    throw new ConflictError(`${label} tidak sah.`);
  }
  return value;
}

function quantity(value: number): number {
  if (!Number.isInteger(value) || value < 1 || value > 99) throw new ConflictError('Jumlah tidak sah.');
  return value;
}

type OrderRow = typeof orders.$inferSelect;

const toSummary = ({ code, customerId, status, fulfillment, totalIdr, isSample, createdAt }: OrderRow): OrderSummary => ({
  code,
  customerId,
  status,
  fulfillment,
  totalIdr,
  isSample,
  createdAt,
});

async function findOrder(db: Db, code: string): Promise<Order | null> {
  const [row] = await db.select().from(orders).where(eq(orders.code, code));
  if (!row) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, row.id)).orderBy(asc(orderItems.id));
  const events = await db
    .select()
    .from(orderEvents)
    .where(eq(orderEvents.orderId, row.id))
    .orderBy(asc(orderEvents.createdAt));
  return {
    ...toSummary(row),
    id: row.id,
    address: row.address as Record<string, string> | null,
    subtotalIdr: row.subtotalIdr,
    shippingIdr: row.shippingIdr,
    notes: row.notes,
    source: row.source,
    items: items.map((item) => ({
      kind: item.kind,
      refId: item.refId,
      name: item.name,
      image: item.image,
      unitPriceIdr: item.unitPriceIdr,
      qty: item.qty,
      lineTotalIdr: item.lineTotalIdr,
    })),
    events: events.map((event) => ({
      from: event.from as OrderStatus | null,
      to: event.to as OrderStatus,
      actorId: event.actorId,
      note: event.note,
      createdAt: event.createdAt,
    })),
  };
}

async function requireOrder(db: Db, code: string): Promise<Order> {
  const order = await findOrder(db, code);
  if (!order) throw new NotFoundError('Pesanan tidak ditemukan.');
  return order;
}

async function insertOrder(db: Db, input: CheckoutInput, actor: Actor): Promise<Order> {
  if (input.lines.length === 0) throw new ConflictError('Pesanan kosong.');
  const id = newId();
  const code = newCode('KSS');
  const items = input.lines.map((line) => ({
    ...line,
    id: newId(),
    orderId: id,
    lineTotalIdr: money(line.unitPriceIdr, 'Harga') * quantity(line.qty),
  }));
  const subtotal = money(
    items.reduce((sum, item) => sum + item.lineTotalIdr, 0),
    'Total'
  );
  const status: OrderStatus = input.fulfillment === 'delivery' ? 'awaiting_shipping_quote' : 'awaiting_payment';
  await db.insert(orders).values({
    id,
    code,
    customerId: input.customerId,
    status,
    fulfillment: input.fulfillment,
    address: input.address ?? null,
    subtotalIdr: subtotal,
    shippingIdr: null,
    totalIdr: subtotal,
    notes: input.notes ?? null,
    source: input.source ?? 'web',
  });
  await db.insert(orderItems).values(items);
  await db.insert(orderEvents).values({ id: newId(), orderId: id, from: null, to: status, actorId: actor.id });
  return requireOrder(db, code);
}

/** Hanya berhasil bila status belum diubah proses lain sejak dibaca. */
async function moveOrder(db: Db, order: Order, to: OrderStatus, actor: Actor, note?: string) {
  const [moved] = await db
    .update(orders)
    .set({ status: to, updatedAt: new Date() })
    .where(and(eq(orders.id, order.id), eq(orders.status, order.status)))
    .returning();
  if (!moved) throw new ConflictError('Pesanan sudah berubah. Muat ulang.');
  await db
    .insert(orderEvents)
    .values({ id: newId(), orderId: order.id, from: order.status, to, actorId: actor.id, note });
  await writeAudit(db, {
    actorId: actor.id,
    action: 'order.transition',
    entity: 'order',
    entityId: order.code,
    before: { status: order.status },
    after: { status: to },
  });
}

type InvoiceRow = typeof invoices.$inferSelect;

function toInvoice(row: InvoiceRow): Invoice {
  const snapshot = row.snapshot as InvoiceSnapshot;
  return {
    number: row.number,
    status: row.status,
    issuedAt: row.issuedAt,
    dueAt: row.dueAt,
    totalIdr: snapshot.totalIdr,
    snapshot,
    voidReason: row.voidReason,
    hasPublicLink: row.publicTokenHash !== null,
  };
}

function toInvoiceSummary(row: InvoiceRow): InvoiceSummary {
  const { number, status, issuedAt, dueAt, totalIdr, snapshot } = toInvoice(row);
  return { number, status, issuedAt, dueAt, totalIdr, orderCode: snapshot.orderCode, buyerName: snapshot.buyer.name };
}

/** Idempoten: satu pesanan satu invoice. Nomor berurutan per bulan (WIB), tidak dipakai ulang. */
async function issueInvoice(db: Db, orderCode: string, actor: Actor): Promise<Invoice> {
  const [locked] = await db.select().from(orders).where(eq(orders.code, orderCode)).for('update');
  if (!locked) throw new NotFoundError('Pesanan tidak ditemukan.');
  const order = await requireOrder(db, orderCode);
  const [existing] = await db.select().from(invoices).where(eq(invoices.orderId, order.id));
  if (existing) return toInvoice(existing);
  if (['cancelled', 'expired', 'refunded', 'awaiting_shipping_quote'].includes(order.status)) {
    throw new ConflictError('Pesanan ini belum bisa dibuatkan invoice.');
  }

  const content = contentRepository(db);
  const seller = await content.get('invoice.settings');
  const bank = await content.get('payment.bank');
  const [buyer] = order.customerId ? await db.select().from(users).where(eq(users.id, order.customerId)) : [];

  const issuedAt = new Date();
  const number = await nextInvoiceNumber(db, issuedAt);
  const snapshot = buildSnapshot(order, seller, bank, buyer?.name ?? null);
  const [row] = await db
    .insert(invoices)
    .values({
      id: newId(),
      number,
      orderId: order.id,
      issuedAt,
      dueAt: new Date(issuedAt.getTime() + seller.dueDays * 86_400_000),
      status: order.status === 'awaiting_payment' || order.status === 'payment_review' ? 'issued' : 'paid',
      snapshot,
    })
    .returning();
  await writeAudit(db, { actorId: actor.id, action: 'invoice.issue', entity: 'invoice', entityId: number });
  return toInvoice(row);
}

/** Ubah status lewat tabel transisi. Lunas langsung menerbitkan invoice (titik sambung WP C3). */
async function advanceOrder(db: Db, code: string, to: OrderStatus, actor: Actor, note?: string): Promise<Order> {
  const order = await requireOrder(db, code);
  if (!ORDER_TRANSITIONS[order.status].includes(to)) {
    throw new ConflictError(`Status ${order.status} tidak bisa menjadi ${to}.`);
  }
  await moveOrder(db, order, to, actor, note);
  // Pesanan yang batal tidak boleh menyisakan pembayaran terbuka.
  if (to === 'cancelled' || to === 'expired') {
    await db
      .update(payments)
      .set({ status: to === 'expired' ? 'expired' : 'failed' })
      .where(and(eq(payments.orderId, order.id), inArray(payments.status, OPEN_PAYMENT)));
  }
  // Invoice yang belum lunas ikut batal; nomornya tetap tercatat.
  if (to === 'cancelled' || to === 'expired') {
    await db
      .update(invoices)
      .set({ status: 'void', voidReason: 'Pesanan dibatalkan.' })
      .where(and(eq(invoices.orderId, order.id), eq(invoices.status, 'issued')));
  }
  if (to === 'paid') {
    await issueInvoice(db, code, actor);
    await db.update(invoices).set({ status: 'paid' }).where(and(eq(invoices.orderId, order.id), eq(invoices.status, 'issued')));
  }
  return requireOrder(db, code);
}

export function orderRepository(db: Db): OrderRepository {
  const summaries = (rows: OrderRow[]) => rows.map(toSummary);
  return {
    createFromCheckout: (input, actor) => db.transaction((tx) => insertOrder(tx, input, actor)),
    getByCode: (code) => findOrder(db, code),

    async listForCustomer(customerId) {
      return summaries(
        await db.select().from(orders).where(eq(orders.customerId, customerId)).orderBy(desc(orders.createdAt))
      );
    },

    async listAdmin(q) {
      const p = paging(q);
      const term = q.code?.trim().replace(/[%_\\]/g, '\\$&');
      const where = and(q.status ? eq(orders.status, q.status) : undefined, term ? ilike(orders.code, `%${term}%`) : undefined);
      const rows = await db
        .select()
        .from(orders)
        .where(where)
        .orderBy(desc(orders.createdAt))
        .limit(p.pageSize)
        .offset(p.offset);
      const [{ total }] = await db.select({ total: count() }).from(orders).where(where);
      return toPage(summaries(rows), total, p);
    },

    transition: (code, to, actor, note) => db.transaction((tx) => advanceOrder(tx, code, to, actor, note)),

    setShippingFee: (code, feeIdr, actor) =>
      db.transaction(async (tx) => {
        const order = await requireOrder(tx, code);
        if (order.status !== 'awaiting_shipping_quote') {
          throw new ConflictError('Ongkir hanya bisa diisi saat menunggu ongkir.');
        }
        const total = money(order.subtotalIdr + money(feeIdr, 'Ongkir'), 'Total');
        await tx.update(orders).set({ shippingIdr: feeIdr, totalIdr: total }).where(eq(orders.id, order.id));
        await moveOrder(tx, order, 'awaiting_payment', actor, 'Ongkir ditetapkan');
        return requireOrder(tx, code);
      }),

    async addNote(code, note, actor) {
      const order = await requireOrder(db, code);
      await db
        .insert(orderEvents)
        .values({ id: newId(), orderId: order.id, from: order.status, to: order.status, actorId: actor.id, note });
    },

    async expireOverdue(before) {
      const rows = await db
        .select({ code: orders.code })
        .from(orders)
        .where(and(eq(orders.status, 'awaiting_payment'), lt(orders.updatedAt, before)));
      let expired = 0;
      for (const { code } of rows) {
        try {
          await db.transaction((tx) => advanceOrder(tx, code, 'expired', { kind: 'system', id: 'system' }));
          expired += 1;
        } catch (error) {
          // Sudah berubah oleh proses lain; biarkan.
          if (!(error instanceof ConflictError)) throw error;
        }
      }
      return expired;
    },
  };
}

type PaymentRow = typeof payments.$inferSelect;

const toPayment = (row: PaymentRow): Payment => row;

async function movePayment(db: Db, id: string, status: PaymentStatus, actor: Actor, note?: string): Promise<Payment> {
  const [before] = await db.select().from(payments).where(eq(payments.id, id)).for('update');
  if (!before) throw new NotFoundError('Pembayaran tidak ditemukan.');
  if (!PAYMENT_TRANSITIONS[before.status].includes(status)) {
    throw new ConflictError(`Status pembayaran ${before.status} tidak bisa menjadi ${status}.`);
  }
  const [row] = await db
    .update(payments)
    .set({ status, ...(note ? { note } : {}), ...(status === 'paid' ? { paidAt: new Date() } : {}) })
    .where(eq(payments.id, id))
    .returning();
  await writeAudit(db, {
    actorId: actor.id,
    action: 'payment.status',
    entity: 'payment',
    entityId: id,
    before: { status: before.status },
    after: { status },
  });
  return toPayment(row);
}

async function paymentWithOrder(db: Db, id: string) {
  const [found] = await db
    .select({ payment: payments, orderCode: orders.code })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .where(eq(payments.id, id));
  return found ? { ...toPayment(found.payment), orderCode: found.orderCode } : null;
}

export function paymentRepository(db: Db): PaymentRepository {
  return {
    async create(input) {
      money(input.amountIdr, 'Nominal');
      const [row] = await db
        .insert(payments)
        .values({ ...input, id: newId(), status: 'pending' })
        .returning();
      return toPayment(row);
    },

    async recordEvent(evt) {
      const [row] = await db
        .insert(paymentEvents)
        .values({ ...evt, id: newId() })
        .onConflictDoNothing()
        .returning();
      return { duplicate: !row };
    },

    markStatus: (id, status, actor) => db.transaction((tx) => movePayment(tx, id, status, actor)),

    async listPendingReview() {
      return (await db.select().from(payments).where(eq(payments.status, 'review')).orderBy(asc(payments.createdAt))).map(toPayment);
    },

    get: (id) => paymentWithOrder(db, id),

    async listForOrder(orderCode) {
      const rows = await db
        .select({ payment: payments, proofId: payments.proofMediaId })
        .from(payments)
        .innerJoin(orders, eq(orders.id, payments.orderId))
        .where(eq(orders.code, orderCode))
        .orderBy(desc(payments.createdAt));
      return rows.map(({ payment, proofId }) => ({ ...toPayment(payment), hasProof: Boolean(proofId) }));
    },

    start: (input, actor) =>
      db.transaction(async (tx) => {
        const [order] = await tx.select().from(orders).where(eq(orders.code, input.orderCode)).for('update');
        if (!order) throw new NotFoundError('Pesanan tidak ditemukan.');
        if (order.status !== 'awaiting_payment') throw new ConflictError('Pesanan ini tidak sedang menunggu pembayaran.');
        await tx
          .update(payments)
          .set({ status: 'failed' })
          .where(and(eq(payments.orderId, order.id), eq(payments.status, 'pending')));

        let amount = order.totalIdr;
        if (input.uniqueAmount) {
          // Dua pesanan bernominal sama tidak boleh mendapat kode yang sama pada saat bersamaan.
          await tx.execute(sql`select pg_advisory_xact_lock(727001)`);
          const open = await tx.select({ amount: payments.amountIdr }).from(payments).where(inArray(payments.status, OPEN_PAYMENT));
          const taken = new Set(open.map((row) => row.amount));
          const start = randomInt(999);
          const code = Array.from({ length: 999 }, (_, index) => ((start + index) % 999) + 1).find(
            (candidate) => !taken.has(order.totalIdr + candidate)
          );
          if (!code) throw new ConflictError('Kode unik sedang habis. Coba lagi nanti.');
          amount += code;
        }
        const [row] = await tx
          .insert(payments)
          .values({
            id: newId(),
            orderId: order.id,
            provider: input.provider,
            providerRef: input.providerRef ?? null,
            amountIdr: money(amount, 'Nominal'),
            status: 'pending',
            expiresAt: input.expiresAt,
          })
          .returning();
        await writeAudit(tx, { actorId: actor.id, action: 'payment.start', entity: 'payment', entityId: row.id });
        return toPayment(row);
      }),

    attachProof: (paymentId, proof, actor) =>
      db.transaction(async (tx) => {
        const found = await paymentWithOrder(tx, paymentId);
        if (!found) throw new NotFoundError('Pembayaran tidak ditemukan.');
        if (found.provider !== 'manual' || found.status !== 'pending') {
          throw new ConflictError('Bukti tidak bisa diunggah untuk pembayaran ini.');
        }
        await advanceOrder(tx, found.orderCode, 'payment_review', actor);
        const proofId = newId();
        await tx
          .insert(paymentProofs)
          .values({ id: proofId, paymentId, mime: proof.mime, data: Buffer.from(proof.data).toString('base64') });
        await tx.update(payments).set({ proofMediaId: proofId }).where(eq(payments.id, paymentId));
        return movePayment(tx, paymentId, 'review', actor);
      }),

    settle: (paymentId, outcome, actor, note) =>
      db.transaction(async (tx) => {
        const found = await paymentWithOrder(tx, paymentId);
        if (!found) throw new NotFoundError('Pembayaran tidak ditemukan.');
        const payment = await movePayment(tx, paymentId, outcome, actor, note);
        const order = await requireOrder(tx, found.orderCode);
        if (outcome === 'paid') await advanceOrder(tx, order.code, 'paid', actor);
        // Bukti ditolak: pesanan kembali menunggu pembayaran.
        else if (order.status === 'payment_review') await advanceOrder(tx, order.code, 'awaiting_payment', actor, note);
        return payment;
      }),

    async attachCharge(paymentId, { providerRef, redirectUrl }) {
      await db.update(payments).set({ providerRef, redirectUrl }).where(eq(payments.id, paymentId));
    },

    async listOpenGateway(limit = 200) {
      return (
        await db
          .select()
          .from(payments)
          .where(and(eq(payments.status, 'pending'), inArray(payments.provider, ['midtrans', 'xendit'])))
          .orderBy(asc(payments.createdAt))
          .limit(limit)
      ).map(toPayment);
    },

    async listFlaggedEvents(limit = 50) {
      const rows = await db
        .select()
        .from(paymentEvents)
        .where(sql`${paymentEvents.payload}->>'outcome' in ('amount_mismatch', 'late_paid', 'ignored_regression', 'review', 'refunded_external')`)
        .orderBy(desc(paymentEvents.receivedAt))
        .limit(limit);
      return rows.map((row) => {
        const payload = (row.payload ?? {}) as Record<string, unknown>;
        return {
          provider: row.provider,
          providerEventId: row.providerEventId,
          paymentId: row.paymentId,
          outcome: payload.outcome as FlaggedOutcome,
          payload,
          receivedAt: row.receivedAt,
        };
      });
    },

    async getProof(paymentId) {
      const [row] = await db
        .select()
        .from(paymentProofs)
        .innerJoin(payments, eq(payments.proofMediaId, paymentProofs.id))
        .where(eq(payments.id, paymentId));
      return row ? { mime: row.payment_proofs.mime, data: new Uint8Array(Buffer.from(row.payment_proofs.data, 'base64')) } : null;
    },
  };
}

export function invoiceRepository(db: Db): InvoiceRepository {
  const one = async (where: ReturnType<typeof eq>) => {
    const [row] = await db.select().from(invoices).where(where);
    return row ? toInvoice(row) : null;
  };

  const setLink = (no: string, hash: string | null, actor: Actor) =>
    db.transaction(async (tx) => {
      const [row] = await tx.update(invoices).set({ publicTokenHash: hash }).where(eq(invoices.number, no)).returning();
      if (!row) throw new NotFoundError('Invoice tidak ditemukan.');
      await writeAudit(tx, {
        actorId: actor.id,
        action: hash ? 'invoice.link' : 'invoice.unlink',
        entity: 'invoice',
        entityId: no,
      });
    });

  return {
    issueForOrder: (code, actor) => db.transaction((tx) => issueInvoice(tx, code, actor)),
    getByNumber: (no) => one(eq(invoices.number, no)),
    async getByOrderCode(code) {
      const [found] = await db
        .select({ invoice: invoices })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .where(eq(orders.code, code));
      return found ? toInvoice(found.invoice) : null;
    },
    getByPublicToken: (token) => one(eq(invoices.publicTokenHash, hashToken(token))),

    async listAdmin(q) {
      const p = paging(q);
      const where = q.status ? eq(invoices.status, q.status) : undefined;
      const rows = await db
        .select()
        .from(invoices)
        .where(where)
        .orderBy(desc(invoices.issuedAt))
        .limit(p.pageSize)
        .offset(p.offset);
      const [{ total }] = await db.select({ total: count() }).from(invoices).where(where);
      return toPage(
        rows.map(toInvoiceSummary),
        total,
        p
      );
    },

    async void(no, reason, actor) {
      if (!reason.trim()) throw new ConflictError('Alasan pembatalan wajib diisi.');
      await db.transaction(async (tx) => {
        const [row] = await tx
          .update(invoices)
          .set({ status: 'void', voidReason: reason.trim() })
          .where(and(eq(invoices.number, no), ne(invoices.status, 'void')))
          .returning();
        if (!row) throw new ConflictError('Invoice tidak ada atau sudah dibatalkan.');
        await writeAudit(tx, { actorId: actor.id, action: 'invoice.void', entity: 'invoice', entityId: no, after: { reason } });
      });
    },

    async createPublicLink(no, actor) {
      const token = newToken(16);
      await setLink(no, hashToken(token), actor);
      return { token };
    },

    revokePublicLink: (no, actor) => setLink(no, null, actor),
  };
}

type QuoteRow = typeof quotes.$inferSelect;

const toQuote = (row: QuoteRow): Quote => ({
  code: row.code,
  customerName: row.customerName,
  totalIdr: row.totalIdr,
  status: effectiveQuoteStatus(row.status, row.validUntil),
  validUntil: row.validUntil,
  viewedAt: row.viewedAt,
  createdAt: row.createdAt,
  items: row.items as QuoteItem[],
  notes: row.notes,
  phoneWaLast4: row.phoneWaLast4,
  orderCode: row.orderCode,
  sentAt: row.sentAt,
  decidedAt: row.decidedAt,
});

/** Field dipilih satu per satu supaya harga part tidak ikut tersimpan; daftar komponen diperiksa ulang di sini. */
function cleanQuoteItem(item: QuoteItem): QuoteItem {
  const custom = item.kind === 'paket' && !item.refId;
  if (item.components?.length && !custom) throw new ConflictError('Daftar komponen hanya untuk rakitan custom.');
  if (!item.refId && looksLikePrice(item.name)) throw new ConflictError(PART_PRICE_MESSAGE);
  let components: string[] | undefined;
  if (item.components?.length) {
    try {
      components = cleanComponents(item.components.map(String));
    } catch (error) {
      throw new ConflictError((error as Error).message);
    }
  }
  const name = item.name.trim();
  if (!name || name.length > 160) throw new ConflictError('Nama barang 1 sampai 160 karakter.');
  return {
    kind: item.kind,
    refId: item.refId ?? null,
    name,
    image: item.image ?? null,
    qty: custom ? 1 : quantity(item.qty),
    priceIdr: money(item.priceIdr, 'Harga'),
    ...(components ? { components } : {}),
  };
}

/** Kondisi SQL untuk satu status efektif (`expired` dihitung dari masa berlaku). */
function statusFilter(status: QuoteStatus) {
  const now = new Date();
  const open = inArray(quotes.status, OPEN_STATUSES);
  if (status === 'expired') return or(eq(quotes.status, 'expired'), and(open, lte(quotes.validUntil, now)));
  if (OPEN_STATUSES.includes(status)) return and(eq(quotes.status, status), gt(quotes.validUntil, now));
  return eq(quotes.status, status);
}

export function quoteRepository(db: Db): QuoteRepository {
  return {
    async create(input, actor) {
      if (input.items.length === 0) throw new ConflictError('Penawaran kosong.');
      if (input.items.length > MAX_QUOTE_ITEMS) throw new ConflictError(`Maksimal ${MAX_QUOTE_ITEMS} baris.`);
      const items = input.items.map(cleanQuoteItem);
      const total = money(
        items.reduce((sum, item) => sum + item.priceIdr * item.qty, 0),
        'Total'
      );
      return db.transaction(async (tx) => {
        const [row] = await tx
          .insert(quotes)
          .values({
            id: newId(),
            code: newCode('PNW'),
            customerId: input.customerId ?? null,
            customerName: input.customerName,
            phoneWaEnc: input.phoneWa ? encryptField(input.phoneWa) : null,
            phoneWaLast4: input.phoneWa ? input.phoneWa.slice(-4) : null,
            items,
            notes: input.notes?.trim() || null,
            totalIdr: total,
            validUntil: input.validUntil,
            status: 'draft',
          })
          .returning();
        await writeAudit(tx, {
          actorId: actor.id,
          action: 'quote.create',
          entity: 'quote',
          entityId: row.code,
          after: { totalIdr: total, items: items.length },
        });
        return toQuote(row);
      });
    },

    async getByCode(code) {
      const [row] = await db.select().from(quotes).where(eq(quotes.code, code));
      return row ? { ...toQuote(row), customerId: row.customerId } : null;
    },

    async getPublic(code) {
      const [row] = await db.select().from(quotes).where(eq(quotes.code, code));
      if (!row || row.status === 'draft' || row.status === 'cancelled') return null;
      const { customerName, phoneWaLast4, totalIdr, status, validUntil, items, notes } = toQuote(row);
      return { code: row.code, customerName, phoneWaLast4, totalIdr, status, validUntil, items, notes };
    },

    async phoneOf(code) {
      const [row] = await db.select({ enc: quotes.phoneWaEnc }).from(quotes).where(eq(quotes.code, code));
      return row?.enc ? decryptField(row.enc) : null;
    },

    async markViewed(code) {
      const now = new Date();
      await db
        .update(quotes)
        .set({ status: 'viewed', viewedAt: now })
        .where(and(eq(quotes.code, code), eq(quotes.status, 'sent'), gt(quotes.validUntil, now)));
    },

    markSent: (code, actor) =>
      db.transaction(async (tx) => {
        const [row] = await tx.select().from(quotes).where(eq(quotes.code, code)).for('update');
        if (!row) throw new NotFoundError('Penawaran tidak ditemukan.');
        if (row.status !== 'draft') return toQuote(row);
        if (row.validUntil.getTime() <= Date.now()) throw new ConflictError('Masa berlaku sudah lewat. Buat penawaran baru.');
        const [sent] = await tx.update(quotes).set({ status: 'sent', sentAt: new Date() }).where(eq(quotes.id, row.id)).returning();
        await writeAudit(tx, { actorId: actor.id, action: 'quote.send', entity: 'quote', entityId: code });
        return toQuote(sent);
      }),

    cancel: (code, actor) =>
      db.transaction(async (tx) => {
        const [row] = await tx.select().from(quotes).where(eq(quotes.code, code)).for('update');
        if (!row) throw new NotFoundError('Penawaran tidak ditemukan.');
        if (row.status === 'cancelled') return toQuote(row);
        if (row.status === 'accepted') throw new ConflictError('Penawaran sudah disetujui dan menjadi pesanan.');
        const [done] = await tx
          .update(quotes)
          .set({ status: 'cancelled', decidedAt: new Date() })
          .where(eq(quotes.id, row.id))
          .returning();
        await writeAudit(tx, { actorId: actor.id, action: 'quote.cancel', entity: 'quote', entityId: code, before: { status: row.status } });
        return toQuote(done);
      }),

    reject: (code, actor) =>
      db.transaction(async (tx) => {
        const [row] = await tx.select().from(quotes).where(eq(quotes.code, code)).for('update');
        if (!row || row.status === 'draft' || row.status === 'cancelled') throw new NotFoundError('Penawaran tidak ditemukan.');
        if (row.status === 'rejected') return;
        if (effectiveQuoteStatus(row.status, row.validUntil) === 'expired') throw new ConflictError('Penawaran sudah kedaluwarsa.');
        if (row.status === 'accepted') throw new ConflictError('Penawaran sudah disetujui.');
        await tx.update(quotes).set({ status: 'rejected', decidedAt: new Date() }).where(eq(quotes.id, row.id));
        await writeAudit(tx, { actorId: actor.id, action: 'quote.reject', entity: 'quote', entityId: code });
      }),

    accept: (code, actor, accepter) =>
      db.transaction(async (tx) => {
        const [row] = await tx.select().from(quotes).where(eq(quotes.code, code)).for('update');
        if (!row) throw new NotFoundError('Penawaran tidak ditemukan.');
        if (row.status === 'accepted' && row.orderCode) return requireOrder(tx, row.orderCode);
        if (!OPEN_STATUSES.includes(row.status) || row.validUntil.getTime() <= Date.now()) {
          throw new ConflictError('Penawaran sudah tidak berlaku.');
        }
        const order = await insertOrder(
          tx,
          {
            customerId: accepter ? accepter.customerId : row.customerId,
            fulfillment: 'pickup',
            source: 'quote',
            notes: `Dari penawaran ${row.code}`,
            lines: (row.items as QuoteItem[]).map((item) => ({
              kind: item.kind,
              refId: item.refId,
              name: item.name,
              image: item.image,
              unitPriceIdr: item.priceIdr,
              qty: item.qty,
            })),
          },
          actor
        );
        await tx.update(quotes).set({ status: 'accepted', orderCode: order.code, decidedAt: new Date() }).where(eq(quotes.id, row.id));
        await writeAudit(tx, { actorId: actor.id, action: 'quote.accept', entity: 'quote', entityId: code, after: { orderCode: order.code } });
        return order;
      }),

    async listAdmin(q) {
      const p = paging(q);
      const where = q.status ? statusFilter(q.status) : undefined;
      const rows = await db.select().from(quotes).where(where).orderBy(desc(quotes.createdAt)).limit(p.pageSize).offset(p.offset);
      const [{ total }] = await db.select({ total: count() }).from(quotes).where(where);
      return toPage(
        rows.map((row) => {
          const { code, customerName, totalIdr, status, validUntil, viewedAt, createdAt } = toQuote(row);
          return { code, customerName, totalIdr, status, validUntil, viewedAt, createdAt };
        }),
        total,
        p
      );
    },
  };
}