/** Pesanan, pembayaran, invoice, penawaran. Aturan status ada di tabel transisi di bawah. */
import { and, asc, count, desc, eq, sql } from 'drizzle-orm';
import { hashToken, newToken } from '@/lib/auth/session';
import type { Db } from '../../db';
import { ConflictError, NotFoundError } from '../../errors';
import { counters, invoices, orderEvents, orderItems, orders, paymentEvents, payments, quotes, users } from '../../schema';
import type {
  Actor,
  CheckoutInput,
  Invoice,
  InvoiceRepository,
  InvoiceSnapshot,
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
} from '../types';
import { contentRepository } from './content';
import { encryptField, newCode, newId, paging, toPage, writeAudit } from './shared';

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_shipping_quote: ['awaiting_payment', 'cancelled'],
  awaiting_payment: ['payment_review', 'paid', 'cancelled', 'expired'],
  payment_review: ['paid', 'awaiting_payment', 'cancelled'],
  paid: ['processing', 'refunded'],
  processing: ['ready_for_pickup', 'shipped', 'refunded'],
  ready_for_pickup: ['completed', 'refunded'],
  shipped: ['completed', 'refunded'],
  completed: ['refunded'],
  cancelled: [],
  expired: [],
  refunded: [],
};

const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ['review', 'paid', 'failed', 'expired'],
  review: ['paid', 'failed', 'expired'],
  paid: ['refunded'],
  failed: [],
  expired: [],
  refunded: [],
};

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
  };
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
  const [year, month] = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  })
    .format(issuedAt)
    .split('-');
  const [counter] = await db
    .insert(counters)
    .values({ name: `invoice:${year}-${month}`, value: 1 })
    .onConflictDoUpdate({ target: counters.name, set: { value: sql`${counters.value} + 1` } })
    .returning();
  const number = `INV/KSS/${year}/${month}/${String(counter.value).padStart(4, '0')}`;

  const snapshot: InvoiceSnapshot = {
    seller,
    bank,
    buyer: { name: buyer?.name ?? order.address?.recipient ?? 'Pelanggan', address: order.address },
    lines: order.items.map(({ name, qty, unitPriceIdr, lineTotalIdr }) => ({ name, qty, unitPriceIdr, lineTotalIdr })),
    subtotalIdr: order.subtotalIdr,
    shippingIdr: order.shippingIdr,
    totalIdr: order.totalIdr,
    orderCode: order.code,
  };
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
      const where = q.status ? eq(orders.status, q.status) : undefined;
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

    transition: (code, to, actor, note) =>
      db.transaction(async (tx) => {
        const order = await requireOrder(tx, code);
        if (!ORDER_TRANSITIONS[order.status].includes(to)) {
          throw new ConflictError(`Status ${order.status} tidak bisa menjadi ${to}.`);
        }
        await moveOrder(tx, order, to, actor, note);
        if (to === 'paid') {
          await issueInvoice(tx, code, actor);
          await tx.update(invoices).set({ status: 'paid' }).where(and(eq(invoices.orderId, order.id), eq(invoices.status, 'issued')));
        }
        return requireOrder(tx, code);
      }),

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
  };
}

type PaymentRow = typeof payments.$inferSelect;

const toPayment = (row: PaymentRow): Payment => row;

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

    markStatus: (id, status, actor) =>
      db.transaction(async (tx) => {
        const [before] = await tx.select().from(payments).where(eq(payments.id, id)).for('update');
        if (!before) throw new NotFoundError('Pembayaran tidak ditemukan.');
        if (!PAYMENT_TRANSITIONS[before.status].includes(status)) {
          throw new ConflictError(`Status pembayaran ${before.status} tidak bisa menjadi ${status}.`);
        }
        const [row] = await tx
          .update(payments)
          .set({ status, ...(status === 'paid' ? { paidAt: new Date() } : {}) })
          .where(eq(payments.id, id))
          .returning();
        await writeAudit(tx, {
          actorId: actor.id,
          action: 'payment.status',
          entity: 'payment',
          entityId: id,
          before: { status: before.status },
          after: { status },
        });
        return toPayment(row);
      }),

    async listPendingReview() {
      return (await db.select().from(payments).where(eq(payments.status, 'review'))).map(toPayment);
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
        rows.map((row) => {
          const { number, status, issuedAt, dueAt, totalIdr } = toInvoice(row);
          return { number, status, issuedAt, dueAt, totalIdr };
        }),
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
          .where(eq(invoices.number, no))
          .returning();
        if (!row) throw new NotFoundError('Invoice tidak ditemukan.');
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
  status: row.status,
  validUntil: row.validUntil,
  viewedAt: row.viewedAt,
  items: row.items as QuoteItem[],
});

export function quoteRepository(db: Db): QuoteRepository {
  return {
    async create(input, actor) {
      if (input.items.length === 0) throw new ConflictError('Penawaran kosong.');
      // Field dipilih satu per satu supaya harga part tidak ikut tersimpan.
      const items: QuoteItem[] = input.items.map((item) => ({
        kind: item.kind,
        refId: item.refId ?? null,
        name: item.name,
        qty: quantity(item.qty),
        priceIdr: money(item.priceIdr, 'Harga'),
        components: item.components?.map(String),
      }));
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
            items,
            totalIdr: total,
            validUntil: input.validUntil,
            status: 'open',
          })
          .returning();
        await writeAudit(tx, { actorId: actor.id, action: 'quote.create', entity: 'quote', entityId: row.code });
        return toQuote(row);
      });
    },

    async getPublic(code) {
      const [row] = await db.select().from(quotes).where(eq(quotes.code, code));
      if (!row) return null;
      const { code: id, customerName, totalIdr, status, validUntil, items } = toQuote(row);
      return { code: id, customerName, totalIdr, status, validUntil, items };
    },

    async markViewed(code) {
      await db
        .update(quotes)
        .set({ viewedAt: new Date() })
        .where(and(eq(quotes.code, code), sql`${quotes.viewedAt} is null`));
    },

    accept: (code, actor) =>
      db.transaction(async (tx) => {
        const [row] = await tx.select().from(quotes).where(eq(quotes.code, code)).for('update');
        if (!row) throw new NotFoundError('Penawaran tidak ditemukan.');
        if (row.status !== 'open' || row.validUntil.getTime() <= Date.now()) {
          throw new ConflictError('Penawaran sudah tidak berlaku.');
        }
        await tx.update(quotes).set({ status: 'accepted' }).where(eq(quotes.id, row.id));
        return insertOrder(
          tx,
          {
            customerId: row.customerId,
            fulfillment: 'pickup',
            source: 'quote',
            lines: (row.items as QuoteItem[]).map((item) => ({
              kind: item.kind,
              refId: item.refId,
              name: item.name,
              unitPriceIdr: item.priceIdr,
              qty: item.qty,
            })),
          },
          actor
        );
      }),

    async listAdmin(q) {
      const p = paging(q);
      const where = q.status ? eq(quotes.status, q.status) : undefined;
      const rows = await db
        .select()
        .from(quotes)
        .where(where)
        .orderBy(desc(quotes.createdAt))
        .limit(p.pageSize)
        .offset(p.offset);
      const [{ total }] = await db.select({ total: count() }).from(quotes).where(where);
      return toPage(
        rows.map((row) => {
          const { code, customerName, totalIdr, status, validUntil, viewedAt } = toQuote(row);
          return { code, customerName, totalIdr, status, validUntil, viewedAt };
        }),
        total,
        p
      );
    },
  };
}
