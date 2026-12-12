/** Kontrak repositori (docs/PLATFORM_PLAN.md §1.2). Izin diperiksa di DAL, bukan di sini. */
import type { BankAccount, ContentKey, ContentMap, InvoiceSettings, MediaRef } from '@/lib/content/types';
import type { UseCase } from '@/lib/catalog/use-case';
import type { PublicPrebuiltPCDTO } from '@/lib/sanitizer';
import type { PackageSpec } from '@/lib/store-packages';
import type { ServicePackage } from '@/lib/types';

export interface Actor {
  kind: 'admin' | 'customer' | 'system';
  id: string;
}

export interface PageQuery {
  page?: number;
  pageSize?: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// Konten

export interface ContentRevision {
  id: string;
  key: ContentKey;
  version: number;
  value: unknown;
  actorId: string;
  createdAt: Date;
}

export interface ContentState {
  hasDraft: boolean;
  draftVersion: number;
  publishedVersion: number;
  publishedAt: Date | null;
}

export interface ContentRepository {
  state(key: ContentKey): Promise<ContentState>;
  get<K extends ContentKey>(key: K, opts?: { draft?: boolean }): Promise<ContentMap[K]>;
  saveDraft<K extends ContentKey>(key: K, value: ContentMap[K], actor: Actor): Promise<{ version: number }>;
  publish(key: ContentKey, actor: Actor): Promise<{ version: number }>;
  discardDraft(key: ContentKey, actor: Actor): Promise<void>;
  revisions(key: ContentKey, limit?: number): Promise<ContentRevision[]>;
  rollback(key: ContentKey, revisionId: string, actor: Actor): Promise<void>;
}

// Media

export interface NewMedia {
  storage: 'local' | 'blob';
  key: string;
  url: string;
  mime: string;
  bytes: number;
  width?: number;
  height?: number;
  alt: string;
  kind: 'photo' | 'illustration';
  source: 'owner' | 'ai' | 'tokopedia';
  variants?: Record<string, string>;
}

export interface MediaAsset extends NewMedia {
  id: string;
  createdBy: string;
  createdAt: Date;
}

export type MediaPatch = Partial<Pick<NewMedia, 'alt' | 'kind' | 'source'>>;
export type MediaQuery = PageQuery & { kind?: NewMedia['kind']; source?: NewMedia['source'] };

export interface MediaRepository {
  create(input: NewMedia, actor: Actor): Promise<MediaAsset>;
  list(q: MediaQuery): Promise<Page<MediaAsset>>;
  update(id: string, patch: MediaPatch, actor: Actor): Promise<MediaAsset>;
  remove(id: string, actor: Actor): Promise<void>;
}

// Jasa dan paket

export type PublicService = ServicePackage & { isSample?: boolean };

export interface ServiceBody {
  category?: ServicePackage['category'];
  includes?: string[];
  excludes?: string[];
  /** Langkah kerja urut; kosong = langkah umum. */
  steps?: string[];
  popular?: boolean;
  imageUrl?: string;
  image?: MediaRef;
}

export interface AdminService {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: ServiceBody;
  duration: string;
  /** null = "tanya harga". */
  priceFromIdr: number | null;
  badge: string | null;
  features: string[];
  mediaId: string | null;
  sort: number;
  active: boolean;
  isSample: boolean;
}

export type ServiceInput = Omit<AdminService, 'id' | 'isSample'>;

export interface ServiceRepository {
  listPublic(): Promise<PublicService[]>;
  getPublic(slug: string): Promise<PublicService | null>;
  listAdmin(): Promise<AdminService[]>;
  upsert(input: ServiceInput, actor: Actor): Promise<AdminService>;
  reorder(ids: string[], actor: Actor): Promise<void>;
}

export type PublicPackage = PublicPrebuiltPCDTO;

export interface PackageOverlayInput {
  slug: string;
  title?: string | null;
  description?: string | null;
  highlights?: string[] | null;
  coverMediaId?: string | null;
  gallery?: string[] | null;
  /** Baris spesifikasi pengganti; null = ikut isi asli. */
  specs?: PackageSpec[] | null;
  featured?: boolean | null;
  hidden?: boolean;
  sort?: number | null;
  priceOverrideIdr?: number | null;
  /** Jenis PC; null = otomatis dari spesifikasi. */
  useCases?: UseCase[] | null;
}

export interface AdminPackage {
  /** Isi asli dari sinkron dan berkas, sebelum ditimpa. */
  base: PublicPackage;
  overlay: PackageOverlayInput | null;
  /** Jenis hasil akhir (timpaan atau otomatis) dan asalnya. */
  useCases: UseCase[];
  useCaseSource: 'auto' | 'admin';
}

export interface PackageRepository {
  /** Semua paket termasuk yang disembunyikan, urut seperti tampil. */
  listAdmin(): Promise<AdminPackage[]>;
  reorder(slugs: string[], actor: Actor): Promise<void>;
  listPublic(): Promise<PublicPackage[]>;
  getPublic(slug: string): Promise<PublicPackage | null>;
  upsertOverlay(input: PackageOverlayInput, actor: Actor): Promise<void>;
}

// Pengguna dan sesi

export type AdminRole = 'owner' | 'staff' | 'technician' | 'viewer';
export type UserKind = 'admin' | 'customer';

export interface User {
  id: string;
  kind: UserKind;
  name: string;
  email: string | null;
  phoneWa: string | null;
  role: AdminRole | null;
  status: 'active' | 'disabled';
  /** Hanya bermakna untuk admin: 2FA TOTP sudah aktif. */
  totpEnabled: boolean;
  createdAt: Date;
}

/** Baris daftar anggota tim untuk pemilik. Tanpa sandi atau rahasia TOTP. */
export interface AdminMember {
  id: string;
  name: string;
  email: string | null;
  role: AdminRole;
  status: 'active' | 'disabled';
  totpEnabled: boolean;
  createdAt: Date;
  sessionCount: number;
  lastSeenAt: Date | null;
}

export interface TotpState {
  secretEnc: string | null;
  enabled: boolean;
  lastStep: number | null;
  backupLeft: number;
}

/** Hanya untuk verifikasi masuk; jangan diteruskan keluar server. */
export type UserWithSecret = User & { passwordHash: string | null };

export interface NewUser {
  name: string;
  email?: string | null;
  phoneWa?: string | null;
  passwordHash: string;
}

/** Salinan data pribadi satu pelanggan (UU PDP). Tanpa catatan internal, id aktor, atau harga satuan. */
export interface CustomerExport {
  profile: { name: string; email: string | null; phoneWa: string | null; createdAt: Date };
  addresses: { label: string; recipient: string; phoneWa: string; line: string; city: string; postalCode: string }[];
  sessions: { lastSeenAt: Date; expiresAt: Date; userAgent: string | null }[];
  orders: {
    code: string;
    status: OrderStatus;
    fulfillment: 'pickup' | 'delivery';
    address: unknown;
    notes: string | null;
    totalIdr: number;
    createdAt: Date;
    items: { name: string; qty: number }[];
  }[];
  serviceTickets: { code: string; device: string; complaint: string; stage: string; createdAt: Date }[];
  quotes: { code: string; totalIdr: number; status: string; createdAt: Date; items: { name: string; qty: number }[] }[];
}

export interface UserRepository {
  createCustomer(input: NewUser): Promise<User>;
  createAdmin(input: NewUser & { email: string; role: AdminRole }, actor: Actor): Promise<User>;
  /** Membuat pemilik pertama; `null` bila sudah ada admin (aman dari klaim bersamaan). */
  claimOwner(input: NewUser & { email: string }): Promise<User | null>;
  countAdmins(): Promise<number>;
  listAdmins(): Promise<AdminMember[]>;
  /** Menolak (ConflictError) bila pemilik aktif terakhir akan hilang. */
  setRole(id: string, role: AdminRole, actor: Actor): Promise<void>;
  getTotp(id: string): Promise<TotpState | null>;
  /** Mengaktifkan atau mengganti 2FA; ackupHashes = SHA-256 kode cadangan. */
  enableTotp(id: string, input: { secretEnc: string; backupHashes: string[]; step: number }, actor: Actor): Promise<void>;
  /** Menghapus rahasia dan kode cadangan serta mencabut sesi. */
  clearTotp(id: string, actor: Actor): Promise<void>;
  replaceBackupCodes(id: string, hashes: string[], actor: Actor): Promise<void>;
  /** Mencatat langkah waktu yang dipakai; alse bila langkah itu (atau yang lebih lama) sudah pernah dipakai. */
  claimTotpStep(id: string, step: number): Promise<boolean>;
  /** Sekali pakai: alse bila kode tidak ada atau sudah terpakai. */
  useBackupCode(id: string, hash: string): Promise<boolean>;
  getById(id: string): Promise<User | null>;
  findForLogin(kind: UserKind, identifier: string): Promise<UserWithSecret | null>;
  setPasswordHash(id: string, passwordHash: string): Promise<void>;
  setStatus(id: string, status: User['status'], actor: Actor): Promise<void>;
  softDelete(id: string, actor: Actor): Promise<void>;
  /** Pelanggan aktif, terbaru dulu; `q` mencocokkan nama (potongan, tanpa membedakan huruf besar/kecil). */
  listCustomers(q: PageQuery & { q?: string }): Promise<Page<User>>;
  /** `null` bila akun pelanggan tidak ada atau sudah dihapus. */
  exportCustomer(id: string): Promise<CustomerExport | null>;
  createPasswordReset(userId: string, ttlSeconds: number, createdBy?: string): Promise<{ token: string; expiresAt: Date }>;
  /** Sekali pakai; mengganti sandi dan mencabut semua sesi. */
  consumePasswordReset(token: string, passwordHash: string, kind?: UserKind): Promise<boolean>;
}

export interface SessionMeta {
  ipHash?: string;
  ua?: string;
  /** Sandi sudah benar, 2FA belum: sesi singkat yang hanya bisa ditukar lewat kode. */
  pending?: boolean;
}

export interface SessionUser {
  id: string;
  kind: UserKind;
  name: string;
  email: string | null;
  role: AdminRole | null;
  totpEnabled: boolean;
}

export interface SessionRepository {
  create(userId: string, kind: UserKind, meta: SessionMeta): Promise<{ token: string; expiresAt: Date }>;
  /** Sesi sah saja; sesi yang menunggu 2FA mengembalikan 
ull. */
  resolve(token: string, kind: UserKind): Promise<SessionUser | null>;
  /** Sesi admin yang menunggu kode 2FA. */
  resolvePending(token: string): Promise<SessionUser | null>;
  revoke(token: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
}

// Pesanan, pembayaran, invoice

export type OrderStatus =
  | 'awaiting_shipping_quote'
  | 'awaiting_payment'
  | 'payment_review'
  | 'paid'
  | 'processing'
  | 'ready_for_pickup'
  | 'shipped'
  | 'completed'
  | 'cancelled'
  | 'expired'
  | 'refunded';

export type LineKind = 'produk' | 'paket' | 'jasa' | 'lain';

export interface OrderLine {
  kind: LineKind;
  refId?: string | null;
  name: string;
  image?: string | null;
  unitPriceIdr: number;
  qty: number;
}

/** Harga baris sudah dihitung ulang di server oleh pemanggil; jangan teruskan angka dari klien. */
export interface CheckoutInput {
  customerId: string | null;
  fulfillment: 'pickup' | 'delivery';
  address?: Record<string, string> | null;
  lines: OrderLine[];
  notes?: string | null;
  source?: 'web' | 'whatsapp' | 'tokopedia' | 'quote';
}

export interface OrderSummary {
  code: string;
  customerId: string | null;
  status: OrderStatus;
  fulfillment: 'pickup' | 'delivery';
  totalIdr: number;
  isSample: boolean;
  createdAt: Date;
}

export interface Order extends OrderSummary {
  id: string;
  address: Record<string, string> | null;
  subtotalIdr: number;
  shippingIdr: number | null;
  notes: string | null;
  source: 'web' | 'whatsapp' | 'tokopedia' | 'quote';
  items: (OrderLine & { lineTotalIdr: number })[];
  events: { from: OrderStatus | null; to: OrderStatus; actorId: string; note: string | null; createdAt: Date }[];
}

export type OrderQuery = PageQuery & { status?: OrderStatus; /** Potongan kode pesanan. */ code?: string };

export interface OrderRepository {
  createFromCheckout(input: CheckoutInput, actor: Actor): Promise<Order>;
  getByCode(code: string): Promise<Order | null>;
  listForCustomer(customerId: string): Promise<OrderSummary[]>;
  listAdmin(q: OrderQuery): Promise<Page<OrderSummary>>;
  transition(code: string, to: OrderStatus, actor: Actor, note?: string): Promise<Order>;
  setShippingFee(code: string, feeIdr: number, actor: Actor): Promise<Order>;
  /** Catatan internal admin di linimasa; status tidak berubah. */
  addNote(code: string, note: string, actor: Actor): Promise<void>;
  /** Pesanan `awaiting_payment` yang tidak berubah sejak `before` menjadi `expired`. */
  expireOverdue(before: Date): Promise<number>;
}

export type PaymentStatus = 'pending' | 'review' | 'paid' | 'failed' | 'expired' | 'refunded';

export interface NewPayment {
  orderId: string;
  provider: 'simulator' | 'manual' | 'midtrans' | 'xendit';
  providerRef?: string | null;
  amountIdr: number;
  redirectUrl?: string | null;
  proofMediaId?: string | null;
  expiresAt?: Date | null;
}

export interface Payment extends NewPayment {
  id: string;
  status: PaymentStatus;
  paidAt: Date | null;
  note: string | null;
  createdAt: Date;
}

export interface StartPayment {
  orderCode: string;
  provider: NewPayment['provider'];
  providerRef?: string | null;
  /** Nominal = total pesanan + 1..999 yang belum dipakai pembayaran terbuka lain. */
  uniqueAmount?: boolean;
  expiresAt: Date;
}

export interface PaymentProof {
  mime: string;
  data: Uint8Array;
}

export interface PaymentEvent {
  provider: NewPayment['provider'];
  providerEventId: string;
  paymentId?: string | null;
  /** Sudah disaring pemanggil: tanpa data kartu atau kunci. */
  payload: Record<string, unknown>;
}

export interface PaymentRepository {
  create(input: NewPayment): Promise<Payment>;
  recordEvent(evt: PaymentEvent): Promise<{ duplicate: boolean }>;
  markStatus(id: string, status: PaymentStatus, actor: Actor): Promise<Payment>;
  listPendingReview(): Promise<Payment[]>;
  get(id: string): Promise<(Payment & { orderCode: string }) | null>;
  /** Terbaru di depan. */
  listForOrder(orderCode: string): Promise<(Payment & { hasProof: boolean })[]>;
  /** Pembayaran baru untuk pesanan yang menunggu pembayaran; yang masih terbuka digugurkan. */
  start(input: StartPayment, actor: Actor): Promise<Payment>;
  /** Simpan bukti dan pindahkan pembayaran serta pesanan ke pemeriksaan, sekaligus. */
  attachProof(paymentId: string, proof: PaymentProof, actor: Actor): Promise<Payment>;
  /** Hasil akhir pembayaran dan dampaknya pada pesanan dalam satu transaksi. */
  settle(paymentId: string, outcome: 'paid' | 'failed' | 'expired', actor: Actor, note?: string): Promise<Payment>;
  getProof(paymentId: string): Promise<PaymentProof | null>;
  /** Simpan referensi dan tautan bayar dari gateway setelah transaksi dibuat (WP C4). */
  attachCharge(paymentId: string, charge: { providerRef: string; redirectUrl: string }): Promise<void>;
  /** Pembayaran gateway yang masih `pending`, terlama dulu. */
  listOpenGateway(limit?: number): Promise<Payment[]>;
  /** Kejadian webhook yang perlu dilihat manusia, terbaru dulu. */
  listFlaggedEvents(limit?: number): Promise<FlaggedPaymentEvent[]>;
}

export type FlaggedOutcome = 'amount_mismatch' | 'late_paid' | 'ignored_regression' | 'review' | 'refunded_external';

export interface FlaggedPaymentEvent {
  provider: string;
  providerEventId: string;
  paymentId: string | null;
  outcome: FlaggedOutcome;
  payload: Record<string, unknown>;
  receivedAt: Date;
}

export interface InvoiceSnapshot {
  seller: InvoiceSettings;
  bank: BankAccount | null;
  buyer: { name: string; address: Record<string, string> | null };
  lines: { name: string; qty: number; unitPriceIdr: number; lineTotalIdr: number }[];
  subtotalIdr: number;
  shippingIdr: number | null;
  totalIdr: number;
  orderCode: string;
}

export interface InvoiceSummary {
  number: string;
  status: 'issued' | 'paid' | 'void';
  issuedAt: Date;
  dueAt: Date;
  totalIdr: number;
  orderCode: string;
  buyerName: string;
}

export interface Invoice extends Omit<InvoiceSummary, 'orderCode' | 'buyerName'> {
  snapshot: InvoiceSnapshot;
  voidReason: string | null;
  hasPublicLink: boolean;
}

export type InvoiceQuery = PageQuery & { status?: Invoice['status'] };

export interface InvoiceRepository {
  issueForOrder(orderCode: string, actor: Actor): Promise<Invoice>;
  getByNumber(no: string): Promise<Invoice | null>;
  getByOrderCode(orderCode: string): Promise<Invoice | null>;
  getByPublicToken(token: string): Promise<Invoice | null>;
  listAdmin(q: InvoiceQuery): Promise<Page<InvoiceSummary>>;
  void(no: string, reason: string, actor: Actor): Promise<void>;
  /** Token baru menggantikan yang lama; hanya hash yang disimpan. */
  createPublicLink(no: string, actor: Actor): Promise<{ token: string }>;
  revokePublicLink(no: string, actor: Actor): Promise<void>;
}

// Servis dan penawaran

export type TicketStage = string;

export interface TicketInput {
  customerId?: string | null;
  customerName: string;
  phoneWa: string;
  device: string;
  complaint: string;
  estimateIdr?: number | null;
}

export interface TicketSummary {
  code: string;
  customerName: string;
  phoneWaLast4: string;
  device: string;
  stage: TicketStage;
  createdAt: Date;
}

export interface ServiceTicket extends TicketSummary {
  complaint: string;
  estimateIdr: number | null;
  events: { stage: TicketStage; notePublic: string | null; noteInternal: string | null; createdAt: Date }[];
}

/** Yang boleh dibaca pelanggan: tanpa nomor, tanpa catatan internal. */
export interface PublicTicketStatus {
  code: string;
  maskedName: string;
  device: string;
  stage: TicketStage;
  estimateIdr: number | null;
  events: { stage: TicketStage; note: string | null; createdAt: Date }[];
}

export interface CustomerTicket extends PublicTicketStatus {
  complaint: string;
  createdAt: Date;
}

export interface TicketNote {
  /** Terlihat pelanggan. */
  public?: string;
  /** Hanya tim. */
  internal?: string;
}

export type TicketQuery = PageQuery & { stage?: TicketStage };

export interface TicketRepository {
  create(input: TicketInput, actor: Actor): Promise<ServiceTicket>;
  /** Kode atau 4 digit salah memberi hasil yang sama: `null`. */
  lookupPublic(code: string, waLast4: string): Promise<PublicTicketStatus | null>;
  listAdmin(q: TicketQuery): Promise<Page<TicketSummary>>;
  /** Untuk halaman admin; `customerId` tidak pernah dikirim ke pelanggan. */
  get(code: string): Promise<(ServiceTicket & { customerId: string | null }) | null>;
  /** Nomor lengkap (didekripsi). Hanya dipanggil setelah DAL memeriksa izin `customers.contact`. */
  phoneOf(code: string): Promise<string | null>;
  listForCustomer(customerId: string): Promise<CustomerTicket[]>;
  advance(code: string, stage: TicketStage, actor: Actor, note?: TicketNote): Promise<ServiceTicket>;
  addNote(code: string, note: TicketNote, actor: Actor): Promise<ServiceTicket>;
}

export interface QuoteItem {
  kind: LineKind;
  refId?: string | null;
  name: string;
  image?: string | null;
  qty: number;
  /** Harga satuan baris ini (paket = total paket). Rakitan custom: total rakitan, tanpa harga part. */
  priceIdr: number;
  /** Daftar komponen rakitan custom, sengaja tanpa harga satuan. */
  components?: string[];
}

export interface QuoteInput {
  customerId?: string | null;
  customerName: string;
  phoneWa?: string | null;
  items: QuoteItem[];
  validUntil: Date;
  notes?: string | null;
}

/** `expired` selalu dihitung dari `validUntil`; `cancelled` = tautan dicabut admin. */
export type QuoteStatus = 'draft' | 'sent' | 'viewed' | 'accepted' | 'expired' | 'rejected' | 'cancelled';

export interface QuoteSummary {
  code: string;
  customerName: string;
  totalIdr: number;
  status: QuoteStatus;
  validUntil: Date;
  viewedAt: Date | null;
  createdAt: Date;
}

export type Quote = QuoteSummary & {
  items: QuoteItem[];
  notes: string | null;
  phoneWaLast4: string | null;
  orderCode: string | null;
  sentAt: Date | null;
  decidedAt: Date | null;
};
/** Tampilan tautan publik: tanpa nomor lengkap, tanpa kode pesanan. */
export type PublicQuote = Pick<Quote, 'code' | 'customerName' | 'phoneWaLast4' | 'totalIdr' | 'status' | 'validUntil' | 'items' | 'notes'>;
export type QuoteQuery = PageQuery & { status?: QuoteStatus };

export interface QuoteRepository {
  /** Selalu berstatus `draft`; belum terlihat publik sampai `markSent`. */
  create(input: QuoteInput, actor: Actor): Promise<Quote>;
  /** Untuk admin dan DAL; `customerId` tidak pernah sampai ke tampilan publik. */
  getByCode(code: string): Promise<(Quote & { customerId: string | null }) | null>;
  /** `null` bila tidak ada, masih draft, atau tautan dicabut. */
  getPublic(code: string): Promise<PublicQuote | null>;
  /** Nomor lengkap (didekripsi). Hanya dipanggil setelah DAL memeriksa izin `customers.contact`. */
  phoneOf(code: string): Promise<string | null>;
  /** `sent` menjadi `viewed` pada kunjungan pertama; status lain tidak berubah. */
  markViewed(code: string): Promise<void>;
  /** Draft menjadi terkirim. Idempoten untuk yang sudah terkirim. */
  markSent(code: string, actor: Actor): Promise<Quote>;
  /** Cabut tautan: tidak lagi terbuka publik. Tidak bisa untuk yang sudah disetujui. */
  cancel(code: string, actor: Actor): Promise<Quote>;
  /** Penolakan oleh pemegang tautan. Idempoten. */
  reject(code: string, actor: Actor): Promise<void>;
  /** Idempoten: persetujuan ulang mengembalikan pesanan yang sama. `customerId` menggantikan penautan awal. */
  accept(code: string, actor: Actor, accepter?: { customerId: string | null }): Promise<Order>;
  listAdmin(q: QuoteQuery): Promise<Page<QuoteSummary>>;
}

// Audit dan batas percobaan

export interface AuditEntry {
  actorId: string;
  action: string;
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}

export interface AuditRecord extends AuditEntry {
  id: string;
  createdAt: Date;
}

export type AuditQuery = PageQuery & { entity?: string; actorId?: string; action?: string };

export interface AuditRepository {
  log(entry: AuditEntry): Promise<void>;
  list(q: AuditQuery): Promise<Page<AuditRecord>>;
}

export interface RateLimitRepository {
  hit(bucket: string, key: string, windowSec: number, max: number): Promise<{ allowed: boolean; retryAfterSec: number }>;
}

export interface Repos {
  content: ContentRepository;
  media: MediaRepository;
  services: ServiceRepository;
  packages: PackageRepository;
  users: UserRepository;
  sessions: SessionRepository;
  orders: OrderRepository;
  payments: PaymentRepository;
  invoices: InvoiceRepository;
  tickets: TicketRepository;
  quotes: QuoteRepository;
  audit: AuditRepository;
  rateLimit: RateLimitRepository;
}
