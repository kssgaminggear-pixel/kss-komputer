/**
 * Skema Drizzle (satu dialek Postgres untuk PGlite lokal dan Postgres terkelola).
 * Uang = integer rupiah, waktu = timestamptz, ID = text.
 * Perubahan: edit berkas ini lalu `npx drizzle-kit generate` (hanya migrasi aditif).
 */
import { boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

const time = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const createdAt = () => time('created_at').notNull().defaultNow();
const updatedAt = () => time('updated_at').notNull().defaultNow();

export const contentEntries = pgTable('content_entries', {
  key: text('key').primaryKey(),
  draft: jsonb('draft'),
  published: jsonb('published'),
  draftVersion: integer('draft_version').notNull().default(0),
  publishedVersion: integer('published_version').notNull().default(0),
  updatedBy: text('updated_by'),
  publishedBy: text('published_by'),
  publishedAt: time('published_at'),
});

export const contentRevisions = pgTable(
  'content_revisions',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull(),
    version: integer('version').notNull(),
    value: jsonb('value').notNull(),
    actorId: text('actor_id').notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('content_revisions_key_version').on(t.key, t.version)]
);

export const mediaAssets = pgTable('media_assets', {
  id: text('id').primaryKey(),
  storage: text('storage', { enum: ['local', 'blob'] }).notNull(),
  key: text('key').notNull(),
  url: text('url').notNull(),
  mime: text('mime').notNull(),
  bytes: integer('bytes').notNull(),
  width: integer('width'),
  height: integer('height'),
  alt: text('alt').notNull(),
  kind: text('kind', { enum: ['photo', 'illustration'] }).notNull(),
  source: text('source', { enum: ['owner', 'ai', 'tokopedia'] }).notNull(),
  variants: jsonb('variants'),
  createdBy: text('created_by').notNull(),
  createdAt: createdAt(),
});

export const services = pgTable('services', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  body: jsonb('body'),
  duration: text('duration').notNull(),
  /** null = "tanya harga". */
  priceFromIdr: integer('price_from_idr'),
  badge: text('badge'),
  features: text('features').array().notNull(),
  mediaId: text('media_id'),
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
  isSample: boolean('is_sample').notNull().default(false),
});

export const packageOverlays = pgTable('package_overlays', {
  slug: text('slug').primaryKey(),
  title: text('title'),
  description: text('description'),
  highlights: text('highlights').array(),
  coverMediaId: text('cover_media_id'),
  gallery: jsonb('gallery'),
  /** Baris spesifikasi pengganti: kategori, label, nama. Tanpa harga. */
  specs: jsonb('specs'),
  featured: boolean('featured'),
  hidden: boolean('hidden').notNull().default(false),
  sort: integer('sort'),
  priceOverrideIdr: integer('price_override_idr'),
  /** Jenis PC timpaan admin (office, gaming, desain, ai); null = otomatis dari spesifikasi. */
  useCases: text('use_cases').array(),
  updatedBy: text('updated_by'),
});

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  kind: text('kind', { enum: ['customer', 'admin'] }).notNull(),
  name: text('name').notNull(),
  email: text('email').unique(),
  phoneWa: text('phone_wa').unique(),
  passwordHash: text('password_hash'),
  role: text('role', { enum: ['owner', 'staff', 'technician', 'viewer'] }),
  totpSecretEnc: text('totp_secret_enc'),
  /** Terisi saat 2FA aktif; kode cadangan disimpan sebagai SHA-256 dan hilang saat dipakai. */
  totpEnabledAt: time('totp_enabled_at'),
  totpLastStep: integer('totp_last_step'),
  backupCodes: jsonb('backup_codes').$type<string[]>(),
  status: text('status', { enum: ['active', 'disabled'] }).notNull().default('active'),
  emailVerifiedAt: time('email_verified_at'),
  createdAt: createdAt(),
  deletedAt: time('deleted_at'),
});

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['admin', 'customer'] }).notNull(),
    expiresAt: time('expires_at').notNull(),
    lastSeenAt: time('last_seen_at').notNull(),
    ipHash: text('ip_hash'),
    ua: text('ua'),
    /** Sandi benar tetapi kode 2FA belum diverifikasi; belum berlaku sebagai sesi. */
    mfaPending: boolean('mfa_pending').notNull().default(false),
  },
  (t) => [index('sessions_user').on(t.userId)]
);

export const passwordResets = pgTable('password_resets', {
  tokenHash: text('token_hash').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: time('expires_at').notNull(),
  usedAt: time('used_at'),
  createdBy: text('created_by'),
});

export const addresses = pgTable('addresses', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  recipient: text('recipient').notNull(),
  phoneWa: text('phone_wa').notNull(),
  line: text('line').notNull(),
  city: text('city').notNull(),
  postalCode: text('postal_code').notNull(),
});

export const orders = pgTable(
  'orders',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull().unique(),
    customerId: text('customer_id'),
    status: text('status', {
      enum: [
        'awaiting_shipping_quote',
        'awaiting_payment',
        'payment_review',
        'paid',
        'processing',
        'ready_for_pickup',
        'shipped',
        'completed',
        'cancelled',
        'expired',
        'refunded',
      ],
    }).notNull(),
    fulfillment: text('fulfillment', { enum: ['pickup', 'delivery'] }).notNull(),
    address: jsonb('address'),
    subtotalIdr: integer('subtotal_idr').notNull(),
    shippingIdr: integer('shipping_idr'),
    totalIdr: integer('total_idr').notNull(),
    notes: text('notes'),
    source: text('source', { enum: ['web', 'whatsapp', 'tokopedia', 'quote'] }).notNull(),
    isSample: boolean('is_sample').notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('orders_customer').on(t.customerId), index('orders_status').on(t.status)]
);

export const orderItems = pgTable(
  'order_items',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['produk', 'paket', 'jasa', 'lain'] }).notNull(),
    refId: text('ref_id'),
    name: text('name').notNull(),
    image: text('image'),
    unitPriceIdr: integer('unit_price_idr').notNull(),
    qty: integer('qty').notNull(),
    lineTotalIdr: integer('line_total_idr').notNull(),
  },
  (t) => [index('order_items_order').on(t.orderId)]
);

export const orderEvents = pgTable(
  'order_events',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    from: text('from'),
    to: text('to').notNull(),
    actorId: text('actor_id').notNull(),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [index('order_events_order').on(t.orderId)]
);

export const payments = pgTable(
  'payments',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id),
    provider: text('provider', { enum: ['simulator', 'manual', 'midtrans', 'xendit'] }).notNull(),
    providerRef: text('provider_ref'),
    amountIdr: integer('amount_idr').notNull(),
    status: text('status', { enum: ['pending', 'review', 'paid', 'failed', 'expired', 'refunded'] }).notNull(),
    redirectUrl: text('redirect_url'),
    proofMediaId: text('proof_media_id'),
    expiresAt: time('expires_at'),
    paidAt: time('paid_at'),
    /** Alasan penolakan atau kegagalan yang boleh dibaca pelanggan. */
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [index('payments_order').on(t.orderId)]
);

/** Bukti transfer disimpan di database, bukan di pustaka media: hanya pemilik pesanan dan admin yang boleh membacanya. */
export const paymentProofs = pgTable('payment_proofs', {
  id: text('id').primaryKey(),
  paymentId: text('payment_id')
    .notNull()
    .references(() => payments.id, { onDelete: 'cascade' }),
  mime: text('mime').notNull(),
  /** Isi berkas dalam base64. */
  data: text('data').notNull(),
  createdAt: createdAt(),
});

export const paymentEvents = pgTable(
  'payment_events',
  {
    id: text('id').primaryKey(),
    provider: text('provider').notNull(),
    providerEventId: text('provider_event_id').notNull(),
    paymentId: text('payment_id'),
    payload: jsonb('payload'),
    receivedAt: time('received_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('payment_events_provider_event').on(t.provider, t.providerEventId)]
);

export const invoices = pgTable('invoices', {
  id: text('id').primaryKey(),
  number: text('number').notNull().unique(),
  orderId: text('order_id')
    .notNull()
    .unique()
    .references(() => orders.id),
  /** Diisi saat tautan publik dibuat; null = belum ada atau sudah dicabut. */
  publicTokenHash: text('public_token_hash').unique(),
  issuedAt: time('issued_at').notNull(),
  dueAt: time('due_at').notNull(),
  status: text('status', { enum: ['issued', 'paid', 'void'] }).notNull(),
  snapshot: jsonb('snapshot').notNull(),
  voidReason: text('void_reason'),
});

export const counters = pgTable('counters', {
  name: text('name').primaryKey(),
  value: integer('value').notNull(),
});

export const serviceTickets = pgTable('service_tickets', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  customerId: text('customer_id'),
  customerName: text('customer_name').notNull(),
  phoneWaLast4: text('phone_wa_last4').notNull(),
  phoneWaEnc: text('phone_wa_enc').notNull(),
  device: text('device').notNull(),
  complaint: text('complaint').notNull(),
  stage: text('stage').notNull(),
  estimateIdr: integer('estimate_idr'),
  orderId: text('order_id'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const ticketEvents = pgTable(
  'ticket_events',
  {
    id: text('id').primaryKey(),
    ticketId: text('ticket_id')
      .notNull()
      .references(() => serviceTickets.id, { onDelete: 'cascade' }),
    stage: text('stage').notNull(),
    notePublic: text('note_public'),
    noteInternal: text('note_internal'),
    actorId: text('actor_id').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('ticket_events_ticket').on(t.ticketId)]
);

export const quotes = pgTable('quotes', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  customerId: text('customer_id'),
  customerName: text('customer_name').notNull(),
  phoneWaEnc: text('phone_wa_enc'),
  items: jsonb('items').notNull(),
  totalIdr: integer('total_idr').notNull(),
  validUntil: time('valid_until').notNull(),
  /** `expired` dihitung dari `valid_until` saat dibaca; nilainya jarang tersimpan. `cancelled` = tautan dicabut admin. */
  status: text('status', {
    enum: ['draft', 'sent', 'viewed', 'accepted', 'expired', 'rejected', 'cancelled'],
  }).notNull(),
  phoneWaLast4: text('phone_wa_last4'),
  notes: text('notes'),
  /** Pesanan hasil persetujuan; dipakai supaya persetujuan ulang idempoten. */
  orderCode: text('order_code'),
  sentAt: time('sent_at'),
  viewedAt: time('viewed_at'),
  decidedAt: time('decided_at'),
  createdAt: createdAt(),
});

export const auditLog = pgTable(
  'audit_log',
  {
    id: text('id').primaryKey(),
    actorId: text('actor_id').notNull(),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id').notNull(),
    before: jsonb('before'),
    after: jsonb('after'),
    createdAt: createdAt(),
  },
  (t) => [index('audit_log_entity').on(t.entity, t.entityId)]
);

export const rateLimits = pgTable(
  'rate_limits',
  {
    bucket: text('bucket').notNull(),
    keyHash: text('key_hash').notNull(),
    windowStart: time('window_start').notNull(),
    count: integer('count').notNull(),
  },
  (t) => [primaryKey({ columns: [t.bucket, t.keyHash, t.windowStart] })]
);
