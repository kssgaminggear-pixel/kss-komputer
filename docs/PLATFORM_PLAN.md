# PLATFORM_PLAN.md — KSS Komputer: bangun semua sekarang

> Rancangan Opus, 2026-12-04. Menggantikan keputusan lama yang menunda database, akun,
> pembayaran, dan admin konten (ROADMAP bagian D, H1, P3–P6, K-8, K-14). Sumber kerja
> untuk Sonnet: setiap work package (WP) di §9 adalah satu PR yang aman di-deploy.
>
> Aturan yang tidak berubah: harga publik hanya total paket, harga jasa, dan harga eceran
> Toko (AGENTS.md §1.1); tanpa harga atau klaim karangan di produksi; gambar AI hanya
> ilustrasi berlabel; rahasia hanya lewat env; repo publik.

## 0. Prinsip: bangun dulu, data akurat menyusul

1. **Semua fitur bisa dijalankan tanpa akun luar.** Mode penyimpanan `local` (Postgres
   tertanam PGlite di folder `.data/`) dipakai di PC dan tes. Pemilik cukup `npm run dev`.
2. **Produksi tidak pernah rusak.** Tanpa `DATABASE_URL`, produksi memakai mode `off`:
   konten dibaca dari berkas repo seperti sekarang, dan fitur yang butuh penyimpanan
   (akun, checkout langsung, admin tulis) tampil sebagai "belum aktif" dan jalur
   WhatsApp/Tokopedia tetap jalan.
3. **Satu skema, satu dialek.** Lokal dan produksi sama-sama Postgres (PGlite vs Postgres
   terkelola) lewat Drizzle ORM, jadi tidak ada dua implementasi repositori yang bisa
   berbeda perilaku.
4. **Adaptor untuk semua yang butuh akun luar** (pembayaran, unggah file, email). Adaptor
   aktif hanya bila kuncinya ada; tanpa kunci, ada pengganti lokal atau jalur manual.
5. **Data contoh hanya di dev**, ditandai `isSample` dan label "Contoh" di UI; produksi
   menolak seed dan menyaring baris contoh.

## 1. Arsitektur lapisan data

```text
Halaman / Server Action / Route Handler
        │  (hanya lewat DAL: src/lib/dal/*  — cek sesi + peran + DTO)
        ▼
Repositori (antarmuka, src/lib/data/repos/*.ts)
        │
        ├── DrizzleRepos  ── driver Postgres (postgres-js)   ← DATABASE_URL ada
        │                └─ driver PGlite (.data/pglite)      ← dev/test, tanpa akun
        │                └─ driver PGlite memori + seed demo  ← STORAGE_MODE=demo, hanya preview
        └── StaticRepos   ── baca berkas repo (slots.json, faq.ts, constants.ts,
                             store-packages, mock jasa, data/marketplace), tulis = StorageDisabledError
```

### 1.1 Pemilihan mode (`src/lib/data/mode.ts`, server-only)

```ts
export type StorageMode = 'postgres' | 'local' | 'demo' | 'off';
export interface StorageStatus { mode: StorageMode; writable: boolean; reason?: string }

// Urutan:
// 1. DATABASE_URL ada                                   → 'postgres'
// 2. STORAGE_MODE=demo && VERCEL_ENV==='preview'        → 'demo' (PGlite memori, banner "Mode demo, perubahan bisa hilang")
// 3. NODE_ENV !== 'production' (dev, vitest, playwright) → 'local' (PGlite di .data/pglite, atau memori saat VITEST)
// 4. selain itu                                          → 'off'
export function getStorageStatus(): StorageStatus;
export async function getDb(): Promise<Db | null>; // null pada 'off'; lazy, satu instance per proses
```

- `local` menjalankan migrasi otomatis saat koneksi pertama; `postgres` hanya lewat
  `npm run db:migrate` (lihat §1.4).
- Driver PGlite di-`import()` dinamis supaya tidak dimuat di produksi; tambah
  `serverExternalPackages: ['@electric-sql/pglite']` di `next.config.ts`.
- `postgres-js` dengan `prepare: false` (aman untuk pooler) dan `max: 1` per instance serverless.
- `.data/` masuk `.gitignore` dan `.vercelignore`.

### 1.2 Antarmuka repositori (kontrak, `src/lib/data/repos/types.ts`)

```ts
export interface Actor { kind: 'admin' | 'customer' | 'system'; id: string }

export interface ContentRepository {
  get<K extends ContentKey>(key: K, opts?: { draft?: boolean }): Promise<ContentMap[K]>;
  saveDraft<K extends ContentKey>(key: K, value: ContentMap[K], actor: Actor): Promise<{ version: number }>;
  publish(key: ContentKey, actor: Actor): Promise<{ version: number }>;
  discardDraft(key: ContentKey, actor: Actor): Promise<void>;
  revisions(key: ContentKey, limit?: number): Promise<ContentRevision[]>;
  rollback(key: ContentKey, revisionId: string, actor: Actor): Promise<void>;
}
export interface MediaRepository { create(input: NewMedia, actor: Actor): Promise<MediaAsset>; list(q: MediaQuery): Promise<Page<MediaAsset>>; update(id: string, patch: MediaPatch, actor: Actor): Promise<MediaAsset>; remove(id: string, actor: Actor): Promise<void> }
export interface ServiceRepository { listPublic(): Promise<PublicService[]>; getPublic(slug: string): Promise<PublicService | null>; listAdmin(): Promise<AdminService[]>; upsert(input: ServiceInput, actor: Actor): Promise<AdminService>; reorder(ids: string[], actor: Actor): Promise<void> }
export interface PackageRepository { listPublic(): Promise<PublicPackage[]>; getPublic(slug: string): Promise<PublicPackage | null>; upsertOverlay(input: PackageOverlayInput, actor: Actor): Promise<void> }
export interface UserRepository { /* customers + admins, lihat §4 */ }
export interface SessionRepository { create(userId: string, kind: 'admin' | 'customer', meta: SessionMeta): Promise<{ token: string; expiresAt: Date }>; resolve(token: string, kind: 'admin' | 'customer'): Promise<SessionUser | null>; revoke(token: string): Promise<void>; revokeAllForUser(userId: string): Promise<void> }
export interface OrderRepository { createFromCheckout(input: CheckoutInput, actor: Actor): Promise<Order>; getByCode(code: string): Promise<Order | null>; listForCustomer(customerId: string): Promise<OrderSummary[]>; listAdmin(q: OrderQuery): Promise<Page<OrderSummary>>; transition(code: string, to: OrderStatus, actor: Actor, note?: string): Promise<Order>; setShippingFee(code: string, feeIdr: number, actor: Actor): Promise<Order> }
export interface PaymentRepository { create(input: NewPayment): Promise<Payment>; recordEvent(evt: PaymentEvent): Promise<{ duplicate: boolean }>; markStatus(id: string, status: PaymentStatus, actor: Actor): Promise<Payment>; listPendingReview(): Promise<Payment[]> }
export interface InvoiceRepository { issueForOrder(orderCode: string, actor: Actor): Promise<Invoice>; getByNumber(no: string): Promise<Invoice | null>; getByPublicToken(token: string): Promise<Invoice | null>; listAdmin(q: InvoiceQuery): Promise<Page<InvoiceSummary>>; void(no: string, reason: string, actor: Actor): Promise<void> }
export interface TicketRepository { create(input: TicketInput, actor: Actor): Promise<ServiceTicket>; lookupPublic(code: string, waLast4: string): Promise<PublicTicketStatus | null>; listAdmin(q: TicketQuery): Promise<Page<TicketSummary>>; advance(code: string, stage: TicketStage, actor: Actor, note?: string): Promise<ServiceTicket> }
export interface QuoteRepository { create(input: QuoteInput, actor: Actor): Promise<Quote>; getPublic(code: string): Promise<PublicQuote | null>; markViewed(code: string): Promise<void>; accept(code: string, actor: Actor): Promise<Order>; listAdmin(q: QuoteQuery): Promise<Page<QuoteSummary>> }
export interface AuditRepository { log(entry: AuditEntry): Promise<void>; list(q: AuditQuery): Promise<Page<AuditEntry>> }
export interface RateLimitRepository { hit(bucket: string, key: string, windowSec: number, max: number): Promise<{ allowed: boolean; retryAfterSec: number }> }

export interface Repos { content; media; services; packages; users; sessions; orders; payments; invoices; tickets; quotes; audit; rateLimit }
export async function getRepos(): Promise<Repos>; // src/lib/data/index.ts — pilih Drizzle atau Static sesuai mode
```

`StaticRepos` hanya mengimplementasikan baca untuk `content`, `services`, `packages`
(dari berkas yang ada sekarang). Semua tulis dan semua repo transaksi melempar
`StorageDisabledError`; DAL menerjemahkannya menjadi UI "belum aktif".

### 1.3 Skema Drizzle (`src/lib/data/schema.ts`; `prisma/` dihapus karena tidak pernah terpasang)

Uang = `integer` rupiah. Waktu = `timestamptz`. ID = `text` (cuid2/ulid dari `node:crypto`).

| Tabel | Kolom inti |
|---|---|
| `content_entries` | `key` PK, `draft` jsonb, `published` jsonb, `draft_version`, `published_version`, `updated_by`, `published_by`, `published_at` |
| `content_revisions` | `id`, `key`, `version`, `value` jsonb, `actor_id`, `created_at` |
| `media_assets` | `id`, `storage` ('local'\|'blob'), `key`, `url`, `mime`, `bytes`, `width`, `height`, `alt`, `kind` ('photo'\|'illustration'), `source` ('owner'\|'ai'\|'tokopedia'), `variants` jsonb, `created_by`, `created_at` |
| `services` | `id`, `slug` uniq, `title`, `summary`, `body` jsonb, `duration`, `price_from_idr` int null (null = "tanya harga"), `badge`, `features` text[], `media_id`, `sort`, `active`, `is_sample` |
| `package_overlays` | `slug` PK (dari `store-packages`), `title`, `description`, `highlights` text[], `cover_media_id`, `gallery` jsonb, `featured`, `hidden`, `sort`, `price_override_idr` int null, `updated_by` |
| `users` | `id`, `kind` ('customer'\|'admin'), `name`, `email` uniq null, `phone_wa` uniq null (format 62…), `password_hash`, `role` ('owner'\|'staff'\|'technician'\|'viewer' untuk admin), `totp_secret_enc` null, `status`, `email_verified_at`, `created_at`, `deleted_at` |
| `sessions` | `id`, `token_hash` uniq (SHA-256), `user_id`, `kind`, `expires_at`, `last_seen_at`, `ip_hash`, `ua` |
| `password_resets` | `token_hash` PK, `user_id`, `expires_at`, `used_at`, `created_by` (admin bila dibuat admin) |
| `addresses` | `id`, `user_id`, `label`, `recipient`, `phone_wa`, `line`, `city`, `postal_code` |
| `orders` | `id`, `code` uniq (acak), `customer_id`, `status`, `fulfillment` ('pickup'\|'delivery'), `address` jsonb, `subtotal_idr`, `shipping_idr` null, `total_idr`, `notes`, `source` ('web'\|'whatsapp'\|'tokopedia'\|'quote'), `is_sample`, timestamps |
| `order_items` | `id`, `order_id`, `kind` ('produk'\|'paket'\|'jasa'), `ref_id`, `name`, `image`, `unit_price_idr`, `qty`, `line_total_idr` |
| `order_events` | `id`, `order_id`, `from`, `to`, `actor_id`, `note`, `created_at` |
| `payments` | `id`, `order_id`, `provider` ('simulator'\|'manual'\|'midtrans'\|'xendit'), `provider_ref`, `amount_idr`, `status`, `redirect_url`, `proof_media_id`, `expires_at`, `paid_at` |
| `payment_events` | `id`, `provider`, `provider_event_id`, `payment_id`, `payload` jsonb (disaring), `received_at`; UNIQUE(`provider`,`provider_event_id`) |
| `invoices` | `id`, `number` uniq, `order_id` uniq, `public_token_hash`, `issued_at`, `due_at`, `status` ('issued'\|'paid'\|'void'), `snapshot` jsonb (penjual, pembeli, baris, total), `void_reason` |
| `counters` | `name` PK (mis. `invoice:2026-12`), `value` |
| `service_tickets` | `id`, `code` uniq, `customer_id` null, `customer_name`, `phone_wa_last4`, `phone_wa_enc`, `device`, `complaint`, `stage`, `estimate_idr` null, `order_id` null, timestamps |
| `ticket_events` | `id`, `ticket_id`, `stage`, `note_public`, `note_internal`, `actor_id`, `created_at` |
| `quotes` | `id`, `code` uniq, `customer_id` null, `customer_name`, `phone_wa_enc`, `items` jsonb (tanpa harga part; lihat §6.4), `total_idr`, `valid_until`, `status`, `viewed_at` |
| `audit_log` | `id`, `actor_id`, `action`, `entity`, `entity_id`, `before` jsonb, `after` jsonb, `created_at` |
| `rate_limits` | `bucket`, `key_hash`, `window_start`, `count`; PK(bucket,key_hash,window_start) |

Nomor WA disimpan terenkripsi (`*_enc`, AES-256-GCM dengan `DATA_ENCRYPTION_KEY`) bila
kunci ada; di mode `local` tanpa kunci dipakai kunci dev tetap yang hanya berlaku non-produksi.

### 1.4 Migrasi

- `drizzle-kit generate` → SQL di `drizzle/` (di-commit). Hanya migrasi aditif (expand lalu
  contract di PR terpisah).
- `npm run db:migrate` (`scripts/db/migrate.mjs`) bekerja untuk dua driver; no-op tanpa
  `DATABASE_URL` di produksi. Dijalankan pemilik/CI sekali sebelum mengaktifkan env, lalu
  menjadi langkah `prebuild` yang no-op bila env tidak ada.
- `npm run db:seed` menolak jalan bila `NODE_ENV=production` atau mode `postgres` tanpa
  `--allow-sample` (dan `--allow-sample` ditolak bila `VERCEL_ENV=production`).
- `npm run db:reset` hanya untuk `local`.

### 1.5 Konten publik dan cache (Cache Components)

```ts
// src/lib/content/get.ts (server-only)
export async function getContent<K extends ContentKey>(key: K): Promise<ContentMap[K]> {
  'use cache';
  cacheTag(`content:${key}`);
  cacheLife('max');
  const { isEnabled } = await draftMode(); // boleh di dalam 'use cache'; saat aktif cache dilewati
  return (await getRepos()).content.get(key, { draft: isEnabled });
}
```

- Terbitkan = Server Action `publish(key)` → `updateTag('content:'+key)`. Rute pratinjau
  `/api/admin/preview?to=/` memverifikasi admin lalu `(await draftMode()).enable()`.
- Komponen `PreviewBar` (di `layout.tsx`, dalam `Suspense`) tampil hanya saat draft mode:
  pita ink tipis "Pratinjau draf · Keluar".
- `HeroCarousel` dan `SlotImage` tidak lagi memanggil `getSlot()` di klien: server
  meneruskan `MediaRef` lewat props. `getSlot()` tetap ada untuk gambar yang belum masuk CMS
  dan sebagai sumber `StaticRepos`.

### 1.6 Kontrak konten (`src/lib/content/types.ts`, divalidasi zod di `schemas.ts`)

```ts
export interface MediaRef {
  desktop: string; mobile?: string; alt: string;
  kind: 'photo' | 'illustration';           // illustration → label "Ilustrasi" otomatis
  focus?: { desktop?: string; mobile?: string };
  video?: SlotVideo; width?: number; height?: number; mediaId?: string;
}
export interface Cta { label: string; href: string }
export interface HeroSlide { id: string; tab: string; eyebrow?: string; title: string; body?: string; primary: Cta; secondary?: Cta; media: MediaRef; startsAt?: string; endsAt?: string }
export interface PromoBanner { id: string; title: string; href: string; media: MediaRef; placement: 'home' | 'toko' | 'both'; startsAt?: string; endsAt?: string }
export interface Announcement { enabled: boolean; text: string; href?: string }
export interface SiteContact { whatsapp: string; address: string; area: string; hours: string; mapsUrl?: string; tokopediaUrl: string; email?: string }
export interface FaqItem { q: string; a: string }
export interface FaqGroups { service: FaqItem[]; store: FaqItem[]; checkout: FaqItem[] }
export type HomeSectionId = 'hero' | 'trust' | 'services' | 'packages' | 'bedah3d' | 'process' | 'shop' | 'faq' | 'closing';
export interface HomeLayout { sections: { id: HomeSectionId; visible: boolean }[] }
export type CopyKey = 'home.services.title' | 'home.services.sub' | 'home.packages.title' | 'home.process.title' | 'home.closing.title' | 'home.closing.sub' | 'toko.title' | 'jasa.title' | 'paket.title' /* daftar ditutup; tambah lewat PR */;
export interface BankAccount { bank: string; number: string; holder: string; note?: string }
export interface InvoiceSettings { sellerName: string; sellerAddress: string; npwp?: string; isPkp: boolean; footerNote: string; dueDays: number }
export interface ContentMap {
  'home.hero': HeroSlide[]; 'promo.banners': PromoBanner[]; 'site.announcement': Announcement;
  'site.contact': SiteContact; 'site.faq': FaqGroups; 'home.layout': HomeLayout;
  'site.copy': Record<CopyKey, string>; 'payment.bank': BankAccount | null; 'invoice.settings': InvoiceSettings;
}
```

Batas: slide hero 1–5, banner 0–8, judul ≤ 60 karakter, isi ≤ 140, alt wajib.
`StaticRepos` membangun nilai awal dari kode yang ada sekarang (`HomeHeroServices`
SLIDES + `slots.json`, `data/marketplace/banners.json`, `faq.ts`, `constants.ts`),
sehingga produksi mode `off` identik dengan hari ini. `payment.bank` awal `null`.

## 2. Unggah media

```ts
export interface MediaStorage { id: 'local' | 'blob'; put(file: { bytes: Uint8Array; mime: string; name: string }): Promise<{ key: string; url: string }>; remove(key: string): Promise<void> }
```

- `local`: tulis ke `.data/uploads/<yyyy>/<mm>/<id>.<ext>`, disajikan rute
  `GET /api/media/[...key]` (hanya aktif bila mode `local`/`demo`).
- `blob`: Vercel Blob, aktif bila `BLOB_READ_WRITE_TOKEN` ada; unggah langsung dari browser
  (`@vercel/blob/client`, token dibuat rute admin) supaya melewati batas body fungsi 4,5 MB.
  Tambah host Blob ke `images.remotePatterns`.
- Mode `postgres` tanpa token Blob: unggah dimatikan dengan pesan, admin tetap bisa memilih
  gambar dari `public/images` (pustaka bawaan, dibaca dari `src/lib/media/manifest.json`).
- Browser memperkecil gambar ke ≤ 2560 px WebP sebelum unggah; server memeriksa magic
  bytes (JPEG/PNG/WebP/AVIF/MP4), maks 4 MB gambar via fungsi, 50 MB video via Blob, lalu
  `sharp` membuat varian 640/1280/1920 dan mengisi width/height.
- Setiap aset wajib `alt`, `kind`, `source`. `source: 'ai'` memaksa `kind: 'illustration'`.

## 3. Admin

### 3.1 Akses (DAL, `src/lib/dal/admin.ts`)

```ts
export type AdminRole = 'owner' | 'staff' | 'technician' | 'viewer';
export async function requireAdmin(min?: AdminRole | AdminRole[]): Promise<AdminUser>; // redirect ke /admin/login
export function can(user: AdminUser, perm: Permission): boolean;
```

| Izin | owner | staff | technician | viewer |
|---|---|---|---|---|
| Konten, media, paket, jasa | ✓ | ✓ | – | baca |
| Pesanan, pembayaran, invoice | ✓ | ✓ | baca | baca |
| Verifikasi transfer, batalkan invoice | ✓ | ✓ | – | – |
| Tiket servis | ✓ | ✓ | ✓ | baca |
| Pelanggan (data kontak) | ✓ | ✓ | nama + 4 digit | – |
| Tim, pengaturan bayar, audit | ✓ | – | – | – |

- Mode `off`: login lama (`ADMIN_PASSWORD` + sesi HMAC) tetap, peran = owner, halaman
  tulis menampilkan `StorageOffNotice`.
- Mode `local`/`postgres`: akun per orang (email + sandi, §4.1). Bila belum ada admin
  sama sekali, `/admin/login` menawarkan "Klaim akun pemilik" yang mensyaratkan
  `ADMIN_PASSWORD`; setelah itu jalur sandi bersama mati. `npm run admin:create` untuk lokal.
- TOTP 2FA (RFC 6238, `node:crypto`, tanpa dependensi) wajib untuk owner/staff di
  `postgres` setelah WP D3.
- Proxy tetap memfilter `/admin` dan `/api/admin` secara optimistis (cookie ada); keputusan
  akhir selalu di DAL pada setiap halaman, Server Action, dan Route Handler.
- Setiap mutasi admin menulis `audit_log` (sebelum/sesudah, tanpa sandi/token).

### 3.2 Peta rute admin

| Rute | Isi |
|---|---|
| `/admin` | Dasbor: kartu angka (pesanan perlu tindakan, transfer menunggu, tiket aktif, invoice belum lunas), status penyimpanan/adaptor, sinkron Toko, kesehatan CS |
| `/admin/konten` | Hub kartu bergambar: Hero, Banner promo, Pengumuman, Susunan beranda, Teks, Kontak, FAQ |
| `/admin/konten/hero` · `/banner` · `/pengumuman` · `/beranda` · `/teks` · `/kontak` · `/faq` | Editor draf → pratinjau → terbitkan, riwayat + kembalikan |
| `/admin/media` | Pustaka media: grid, unggah seret-lepas, filter jenis/sumber, edit alt |
| `/admin/katalog/paket` · `/paket/[slug]` | Overlay paket: teks, sampul, galeri, unggulan, sembunyi, urutan, harga manual opsional |
| `/admin/katalog/jasa` · `/jasa/[id]` | Jasa: teks, gambar, harga mulai (kosong = "tanya harga"), aktif, urutan |
| `/admin/pesanan` · `/pesanan/[code]` | Daftar + detail pesanan, linimasa status, ongkir, catatan internal |
| `/admin/pembayaran` | Antrian bukti transfer: lihat bukti, cocokkan nominal, setujui/tolak |
| `/admin/invoice` · `/invoice/[no]` | Daftar invoice, cetak, kirim tautan WA, batalkan |
| `/admin/servis` · `/servis/baru` · `/servis/[code]` | Papan tahap (kanban) tiket, buat tiket di meja, linimasa |
| `/admin/pelanggan` · `/pelanggan/[id]` | Daftar, detail (pesanan, servis), buat tautan atur sandi, ekspor/hapus data |
| `/admin/penawaran` · `/penawaran/baru` · `/penawaran/[code]` | Penawaran server, ubah jadi pesanan |
| `/admin/tim` | Anggota admin, peran, cabut sesi (owner) |
| `/admin/audit` | Log audit dengan filter (owner) |
| `/admin/pengaturan` | Rekening transfer, pengaturan invoice, status adaptor (tanpa menampilkan kunci) |
| `/admin/sinkron` | Hasil sinkron Toko (H1.2) |
| `/admin/pricing`, `/admin/quotes` lama | Dipensiunkan di WP D2 (dialihkan) |

### 3.3 Pola editor konten (dipakai semua editor)

- Kiri (desktop ≥ 1024): formulir dalam panel 20px; kanan: pratinjau langsung komponen
  publik yang sama (mis. `HeroSlideView`) dalam bingkai perangkat dengan sakelar
  HP/desktop. HP: tab "Ubah | Pratinjau".
- Daftar item (slide/banner/FAQ) bisa diurutkan seret dan tombol naik/turun (aksesibel).
- Bilah aksi lengket bawah: status ("Draf belum terbit · v12"), `Simpan draf` (outline),
  `Pratinjau di situs` (ink), `Terbitkan` (orange, satu-satunya). Konfirmasi terbit
  menampilkan ringkasan perubahan.
- Pemilih media: dialog grid pustaka + tab Unggah; wajib alt; aset AI diberi pita "Ilustrasi".
- Jadwal opsional per slide/banner (`startsAt`/`endsAt`); yang lewat jadwal diberi tag
  "Kedaluwarsa" dan tidak tampil publik.
- Validasi zod yang sama di klien (pesan inline) dan server (Server Action).

## 4. Akun pelanggan

### 4.1 Sandi dan sesi

- Hash: `scrypt` bawaan `node:crypto`, garam acak 16 byte, N=2^15, r=8, p=1, panjang 64,
  disimpan `scrypt$32768$8$1$<salt-b64>$<hash-b64>`; bandingkan `timingSafeEqual`; parameter
  disimpan per hash agar bisa dinaikkan (rehash saat login).
- Aturan sandi: minimal 10 karakter, tolak 1.000 sandi paling umum (daftar kecil di repo),
  tanpa aturan komposisi aneh.
- Sesi: token acak 32 byte di cookie `kss_sid` (pelanggan) / `kss_admin_sid` (admin),
  `HttpOnly; Secure; SameSite=Lax; Path=/`; database hanya menyimpan SHA-256 token.
  Pelanggan 30 hari bergulir, admin 12 jam + batas diam 2 jam. Keluar = hapus baris.
- Batas percobaan masuk/daftar/lupa sandi/cek pesanan lewat `RateLimitRepository`.
- Pesan galat masuk generik ("Nomor/email atau sandi salah").

### 4.2 Alur

- Daftar: nama, nomor WA (wajib, dinormalkan 62…), email (opsional), sandi, centang
  Syarat & Privasi (tautan ke halaman L1–L3; sebelum terbit, tautan ke draf "segera").
- Masuk: nomor WA atau email + sandi.
- Lupa sandi: bila adaptor email aktif → tautan sekali pakai 30 menit; bila tidak →
  pesan "Hubungi admin lewat WhatsApp" dan admin membuat tautan atur sandi dari
  `/admin/pelanggan/[id]` (dikirim admin lewat WA). Mode `local`: tautan juga ditulis
  ke `.data/outbox/` agar bisa diuji.
- Session read mengikuti pola `use cache: private` + `Suspense` (dokumen Next
  "authentication-with-cache-components"); navbar menampilkan avatar/masuk di dalam Suspense
  sehingga shell statis tidak terganggu.
- Hapus akun dan unduh data (JSON) dari `/akun/profil` (UU PDP).

### 4.3 Rute

`/akun/masuk`, `/akun/daftar`, `/akun/lupa-sandi`, `/akun/atur-sandi/[token]`,
`/akun` (ringkasan), `/akun/pesanan`, `/akun/pesanan/[code]`, `/akun/servis`,
`/akun/alamat`, `/akun/profil`. Semua `noindex`, di luar sitemap.

## 5. Keranjang, checkout, pembayaran

### 5.1 Keranjang terpadu

- `useRetailCartStore` diperluas menjadi `useCartStore` dengan `kind: 'produk' | 'paket' | 'jasa'`
  (hanya `id`, `kind`, `qty` yang dipercaya; harga di klien hanya tampilan).
- Paket masuk keranjang sebagai satu baris "Paket X — total paket" (tanpa rincian harga part).
- Jasa masuk keranjang hanya bila `price_from_idr` ada; sebaliknya tombol "Booking" (tiket).
- Tombol WhatsApp/Tokopedia tetap di keranjang sebagai jalur alternatif.

### 5.2 Checkout (Server Action `placeOrder`)

1. `requireCustomer()`; validasi zod.
2. Harga dihitung ulang di server: produk dari `data/marketplace` (`priceIdr`, stok
   `ready`), paket dari total sinkron/override, jasa dari `services`. Barang habis/berubah
   harga → kembalikan diff, UI menampilkan "Harga diperbarui".
3. `fulfillment = 'pickup'` → status `awaiting_payment`. `delivery` → `awaiting_shipping_quote`
   (admin mengisi ongkir, pelanggan diberi tahu lewat halaman pesanan/WA, lalu `awaiting_payment`).
4. Buat `payments` lewat adaptor terpilih, redirect ke `/akun/pesanan/[code]`.

### 5.3 Status

```text
Order: awaiting_shipping_quote → awaiting_payment → payment_review (manual) → paid
       → processing → ready_for_pickup | shipped → completed
       cabang: cancelled · expired (24 jam tanpa bayar) · refunded
Payment: pending → review → paid | failed | expired | refunded
```

Transisi hanya lewat `orders.transition()` yang memeriksa tabel transisi yang diizinkan,
menulis `order_events`, dan memanggil `invoices.issueForOrder()` saat `paid`.

### 5.4 Adaptor pembayaran (`src/lib/payments/`)

```ts
export interface PaymentProvider {
  id: 'simulator' | 'manual' | 'midtrans' | 'xendit';
  label: string;
  isEnabled(): boolean;
  create(order: OrderForPayment): Promise<{ kind: 'redirect'; url: string; providerRef: string; expiresAt: Date }
                                       | { kind: 'instructions'; bank: BankAccount; amountIdr: number; expiresAt: Date }>;
  parseWebhook?(req: Request): Promise<VerifiedPaymentEvent | null>; // null = tanda tangan/token tidak sah → 401
  fetchStatus?(providerRef: string): Promise<PaymentStatus>;
}
export function getEnabledProviders(): PaymentProvider[];
```

| Adaptor | Aktif bila | Catatan |
|---|---|---|
| `simulator` | dev/test (`NODE_ENV !== 'production'`) atau preview mode demo; tidak pernah bila `VERCEL_ENV === 'production'` | Halaman `/bayar/simulator/[id]` dengan tombol Sukses/Gagal/Kedaluwarsa; berpita "Simulator — bukan pembayaran sungguhan"; tes memastikan tidak terdaftar di produksi |
| `manual` | penyimpanan aktif dan `payment.bank` terisi di CMS | Tampilkan rekening + nominal unik (total + kode 3 digit acak, dicatat); pelanggan unggah bukti; admin setujui di `/admin/pembayaran` |
| `midtrans` | `MIDTRANS_SERVER_KEY` + `MIDTRANS_CLIENT_KEY` | Snap redirect URL via `fetch` (tanpa SDK). Webhook `POST /api/payments/midtrans`: verifikasi `signature_key = SHA512(order_id + status_code + gross_amount + server_key)` dengan perbandingan waktu-konstan, lalu konfirmasi ulang lewat `GET /v2/{order_id}/status`; `MIDTRANS_IS_PRODUCTION` memilih host sandbox/produksi |
| `xendit` (opsional) | `XENDIT_SECRET_KEY` + `XENDIT_CALLBACK_TOKEN` | Invoice API; webhook memverifikasi header `x-callback-token` waktu-konstan lalu ambil ulang invoice |

Aturan webhook bersama: body dibaca `request.text()` sekali; idempoten lewat UNIQUE
`payment_events`; nominal harus sama dengan `payments.amount_idr`; status hanya maju;
selalu balas 200 untuk event duplikat; payload disimpan tanpa data kartu. Rekonsiliasi:
Vercel Cron harian `GET /api/cron/payments-reconcile` (dilindungi `CRON_SECRET`) memanggil
`fetchStatus` untuk pembayaran `pending` > 1 jam dan menandai `expired`.

## 6. Invoice, cek pesanan, servis, penawaran

### 6.1 Invoice otomatis

- Terbit otomatis saat pesanan `paid`; admin juga bisa "Terbitkan invoice" manual untuk
  pesanan WhatsApp/Tokopedia yang dicatat.
- Nomor: `INV/KSS/{YYYY}/{MM}/{0001}` dari `counters` (UPDATE … RETURNING dalam transaksi,
  reset per bulan); tidak pernah dipakai ulang; batal = status `void`, nomor tetap.
- `snapshot` membekukan penjual (dari `invoice.settings`), pembeli, baris, total; teks
  "Bukan faktur pajak" bila `isPkp=false`.
- Halaman cetak: `/akun/pesanan/[code]/invoice`, `/admin/invoice/[no]`, dan tautan publik
  `/invoice/[token]` (token acak 128 bit, hanya hash disimpan, `noindex`, bisa dicabut).
  PDF = cetak browser dengan CSS `@media print` A4 (tanpa dependensi); tombol "Unduh PDF"
  memanggil `window.print()`.
- Email invoice: adaptor email (`RESEND_API_KEY` + `EMAIL_FROM`, via `fetch`) bila ada;
  selalu ada tombol "Kirim lewat WhatsApp" berisi tautan publik.

### 6.2 `/cek-pesanan` sungguhan

- Satu formulir: kode (pesanan `KSS-XXXX-XXXX` atau servis `SRV-XXXX-XXXX`, Crockford base32
  acak 8 karakter) + 4 digit akhir WA. Rate-limit per IP-hash dan per kode; galat generik.
- Hasil tanpa data pribadi: nama depan disamarkan, linimasa tahap, perkiraan, tombol WA
  dengan kode. Pelanggan masuk diarahkan ke `/akun/pesanan/[code]`.
- Mode `off`: halaman tetap tampil dengan penjelasan "cek lewat WhatsApp" (seperti sekarang,
  tanpa data contoh).

### 6.3 Tiket servis

Tahap memakai `TRACKING_STAGES_ORDER` yang ada. Dibuat dari booking web (`BookingForm`
kini menyimpan tiket bila penyimpanan aktif, lalu tetap membuka WA berisi kode) atau dari meja
admin. Biaya servis bisa diubah jadi pesanan + invoice dari detail tiket.

### 6.4 Penawaran

Item: paket (nama + total), produk Toko (harga eceran), jasa (harga), baris bebas "Biaya
lain" dengan harga yang diketik admin. Untuk rakitan custom hanya total rakitan + daftar
komponen tanpa harga satuan (aturan §1.1 tetap). Publik `/penawaran/[code]` (menggantikan
redirect lama), tombol "Setujui" → pesanan.

## 7. Bahasa visual V4 "Bengkel hangat, berani"

Tetap V3 (kanvas krem, blok warna, radius 14/20/28, Bricolage untuk judul, satu aksi orange,
tanpa gradient dekoratif/blur/emoji/Sparkles). Yang ditingkatkan (masuk DESIGN.md di WP A1):

1. **Skala tampilan lebih besar:** token `text-display` 44→88px/800, tracking −0.035em,
   untuk hero dan judul bab. Judul bab memakai nomor bab mono kecil ("01 / Jasa").
2. **Bento bergambar:** grid 12 kolom dengan kartu gambar berukuran campuran (2×2, 1×2,
   1×1); rasio media tetap 4:3 atau 1:1; teks di atas foto hanya dengan scrim fungsional.
3. **Bab gelap `block-ink` untuk 3D** dan penutup; garis PCB tipis (SVG 1px, `shape-*`)
   sebagai motif, opasitas rendah.
4. **Gerak:** reveal masuk 300ms (translateY 12px + opacity) memakai
   `animation-timeline: view()` dengan fallback tanpa animasi; hover kartu mengangkat 2px +
   zoom media 1.03 (450ms); transisi rute View Transitions yang sudah ada (`NAV_FORWARD`)
   diperluas ke gambar kartu → hero detail (`view-transition-name` per slug). Semua mati
   pada `prefers-reduced-motion`.
5. **Pita angka** (`kss-stat-strip`): angka besar mono di blok butter, hanya angka nyata
   (jumlah produk Toko, jumlah jasa, jam buka); tanpa klaim pelanggan/penghargaan.
6. **Komponen baru (globals.css + `src/components/ui/`):** `BentoGrid`, `MediaCard`
   (gambar + tag + judul + harga opsional), `ChapterHeader` (nomor bab + judul + aksi),
   `StickyBuyBar` (HP), `Stepper` (checkout/linimasa), `StatusPill` (memetakan status ke
   `kss-tag-*`), `EmptyState` (ilustrasi garis), `DataTable` (admin), `Sheet` (laci bawah HP),
   `Dialog`, `Toast` (aria-live), `PreviewBar`, `StorageOffNotice`, `SampleBadge`.

### 7.1 Per halaman (desktop ≥ 1024 · HP 390)

**Beranda** (urutan default `home.layout`, bisa diatur admin):
1. *Hero* — desktop: media penuh lebar dalam blok 28px (tinggi 78vh, maks 760px), teks kiri
   bawah di atas scrim, `text-display`, 1 tombol orange + 1 ink, tab slide di bawah sebagai
   pil dengan bilah kemajuan; video otomatis seperti sekarang. HP: media 4:5 di atas, teks
   di bawah pada paper, tab menjadi titik + geser. Data: `home.hero`. Pengumuman
   (`site.announcement`) = pita ink 36px di atas navbar, bisa ditutup (localStorage).
2. *Trust strip* — 4 sel ikon garis + micro-copy (Garansi toko, Stress test, Mangga Dua, Bisa
   ambil di toko); HP geser horizontal snap.
3. *Jasa* (blok clay) — `ChapterHeader 01`; bento: 1 kartu besar (jasa unggulan, foto 4:3) +
   4 kartu kecil, harga lewat `ServicePrice`; HP: kartu besar lalu karusel snap 80% lebar.
4. *Paket PC* (paper) — `ChapterHeader 02`; 3 kartu lebar dengan foto unit asli 4:3, 3 spec
   pill, "Total paket" `Price`; HP: karusel snap. Tautan "Semua paket".
5. *Bedah PC 3D* (blok ink) — `HomeBedahPc`/`PcStage` yang ada; teks kiri, kanvas kanan;
   HP: poster + tombol "Putar 3D" (anggaran 3D tetap).
6. *Proses* (blok butter) — 4 langkah bernomor besar (Konsultasi → Rakit → Uji → Ambil/kirim)
   dengan foto/ilustrasi kecil; pita angka di bawahnya.
7. *Toko* (blok steel) — banner promo (`promo.banners` placement home) + rak etalase bergambar
   + 8 produk terlaris 1:1.
8. *FAQ* — mosaic yang ada, isi dari `site.faq`.
9. *Penutup* (blok ink) — judul besar, tombol WA ink-inverse + "Cek pesanan".

**Paket (`/paket-rakitan`)** — header pendek dengan foto lebar; bar filter lengket (pil:
kebutuhan, budget); grid 3 kolom `MediaCard` 4:3 dengan hover zoom; HP 1 kolom foto penuh
lebar. Kartu unggulan `kss-ring-selected`.

**Detail paket** — desktop 2 kolom: kiri galeri (gambar utama 4:3 + strip thumbnail, klik =
lightbox; tab "Isi paket 3D" memakai `PaketIsi3d`), kanan panel lengket: nama, spec pill,
`Price` total paket besar, `Tambah ke keranjang` (orange), WA (ink), Tokopedia (hijau).
Di bawah: tab Spesifikasi (daftar komponen tanpa harga) · Termasuk (rakit, uji, garansi) ·
FAQ. HP: galeri geser penuh lebar, `StickyBuyBar` bawah (total + tombol).

**Toko (`/toko`)** — banner promo besar (placement toko) di atas; rak etalase bergambar
(lingkaran tidak; kartu 1:1 radius 14); grid produk 4 kolom desktop/2 kolom HP; filter jadi
`Sheet` di HP. **Produk Toko** — galeri 1:1, panel harga eceran + stok + tambah keranjang +
Tokopedia; produk terkait.

**Jasa (`/jasa`)** — hero clay dengan foto bengkel; bento jasa; blok "Cara booking" 3 langkah;
FAQ servis. **Detail jasa** — media 4:3 kiri, panel kanan: harga mulai/tanya harga, durasi,
garansi, tombol "Booking" (orange) dan WA; tab Rincian · Proses · FAQ; `BookingForm` dalam
`Sheet` di HP.

**Keranjang (`/keranjang`) & checkout (`/checkout`)** — `Stepper` 3 langkah (Keranjang →
Pengiriman → Bayar). Desktop: kolom kiri isi langkah, kanan ringkasan lengket (gambar
mini, total `Price`). HP: ringkasan dilipat di atas, `StickyBuyBar` bawah. Pilihan bayar =
kartu radio dengan ikon garis (Transfer manual, Midtrans "QRIS / VA / e-wallet", Simulator
berpita). Belum masuk → panel masuk/daftar sebaris tanpa meninggalkan halaman.

**Halaman pesanan (`/akun/pesanan/[code]`)** — kepala: kode mono, `StatusPill`, linimasa
horizontal (desktop)/vertikal (HP); kartu pembayaran sesuai status (tombol bayar, instruksi
transfer + unggah bukti, atau "Lunas" + tombol invoice); daftar barang bergambar.

**Akun (`/akun`)** — sapaan, 3 kartu ringkas (pesanan aktif, servis aktif, invoice), daftar
pesanan terbaru bergambar. Navigasi akun: sidebar kiri desktop, tab pil horizontal HP.
Masuk/daftar: layar terbagi, kiri foto/ilustrasi berlabel bengkel (desktop saja), kanan
formulir di panel 20px.

**Cek pesanan** — blok butter, formulir besar 2 kolom (kode, 4 digit), hasil berupa linimasa
tahap + (setelah WP D1) model 3D menyorot tahap (3D-6) bila WebGL tersedia.

**Invoice (cetak)** — A4: kepala nama toko + nomor + tanggal + status, tabel baris, total
`Price`, catatan; di layar ada bilah aksi (Cetak/Unduh PDF, Kirim WA) yang disembunyikan saat cetak.

**Admin** — shell: sidebar ink 248px (ikon garis + label, grup Konten/Katalog/Operasional/
Pengaturan), konten di paper; topbar dengan pencarian global (kode pesanan/tiket/invoice) dan
status penyimpanan. HP: topbar + bottom tab (Dasbor, Pesanan, Servis, Konten, Lainnya→Sheet).
Dasbor: 4 kartu angka besar mono, daftar "Perlu tindakan", kartu adaptor. Daftar operasional:
`DataTable` dengan header lengket, filter pil status, kartu bertumpuk di HP. Servis: kanban
kolom per tahap (desktop, geser horizontal), daftar dikelompokkan per tahap (HP). Satu tombol
orange per layar (aksi utama halaman).

## 8. Keamanan, privasi, dan aturan harga (ringkas)

- Semua akses data lewat DAL server-only; DTO publik tanpa `costPrice/sellPrice`; ESLint
  `no-restricted-imports` diperluas ke `src/lib/data/**` dan `src/lib/payments/**` dari klien.
- `check:price` diperluas: memindai HTML/RSC halaman checkout, pesanan, invoice, penawaran
  publik untuk pola harga part.
- Server Action selalu memeriksa ulang sesi dan izin; input divalidasi zod; tidak ada ID
  mentah dari klien tanpa pemeriksaan kepemilikan.
- Header keamanan tetap; `Permissions-Policy payment=()` dilonggarkan hanya bila adaptor
  gateway membutuhkannya di halaman checkout.
- Rincian pengerasan disimpan di luar repo publik (sesuai CLAUDE.md).
- Data pribadi minimum; hapus/ekspor data pelanggan tersedia; kebijakan privasi (L2) wajib
  terbit sebelum akun/checkout diaktifkan di produksi.

## 9. Work package berurutan

Legenda: **∥** = boleh dikerjakan paralel dengan paket yang disebut (file tidak
bertabrakan). Setiap WP lulus QG-W (`tsc`, `lint`, `test`, `build`, `check:price`) + Playwright
desktop/HP untuk layar baru, memperbarui CHANGELOG `[Unreleased]` dan ROADMAP. Setiap WP aman
di produksi tanpa env baru (mode `off`).

### WP A1 — Visual V4: token, komponen dasar, beranda baru  ∥ B1
- **Tujuan:** pemilik langsung melihat beranda yang jauh lebih berani.
- **File:** `src/app/globals.css`, `DESIGN.md`, `src/components/ui/{BentoGrid,MediaCard,ChapterHeader,StatStrip,StickyBuyBar,Sheet,Dialog,Toast,StatusPill,EmptyState}.tsx`, `src/components/home/*` (Hero, Trust, Services bento, Packages, Process, Shop, Closing), `src/app/page.tsx`, `src/lib/__tests__/theme.test.ts`, `tests/visual/home-v4.spec.ts`.
- **Kontrak:** komponen beranda menerima props data murni (`HeroSlide[]`, `PromoBanner[]`, dst. dari §1.6, untuk sementara dibangun oleh fungsi `buildStaticHomeContent()` di `src/lib/content/static.ts`).
- **Dependensi baru:** tidak ada.
- **Tes:** kontras token baru; Playwright 390/1440: gambar `naturalWidth > 0`, tanpa overflow, satu tombol orange per layar, reduced-motion tanpa autoplay.
- **Selesai bila:** beranda V4 tayang, Lighthouse dalam anggaran, DESIGN.md §1–5 memuat V4.

### WP B1 — Lapisan data, mode penyimpanan, akun admin  ∥ A1
- **File:** `src/lib/data/{mode,index,schema,errors}.ts`, `src/lib/data/drivers/{pglite,postgres}.ts`, `src/lib/data/repos/{types,drizzle/*,static/*}.ts`, `src/lib/auth/{password,session,totp}.ts`, `src/lib/dal/admin.ts`, `src/lib/content/{types,schemas,get,static}.ts`, `drizzle/`, `drizzle.config.ts`, `scripts/db/{migrate,seed,reset}.mjs`, `scripts/admin-create.mjs`, `src/app/admin/login/*`, `src/app/api/admin/{login,logout}/route.ts`, `src/proxy.ts`, `src/lib/require-admin.ts` (jadi pembungkus DAL), `src/app/api/health/route.ts` (tambah mode), `next.config.ts`, `.gitignore`, `.vercelignore`, `package.json`, hapus `prisma/`.
- **Dependensi baru:** `drizzle-orm`, `postgres`, `@electric-sql/pglite`, `zod`; dev `drizzle-kit`.
- **Tes:** vitest semua repo Drizzle pada PGlite memori; mode selector (tabel kasus env); hash sandi (verifikasi, rehash, timing-safe); sesi (buat/resolve/cabut/kedaluwarsa); `StaticRepos` = keluaran sama dengan data sekarang; seed menolak produksi.
- **Selesai bila:** `npm run dev` tanpa env apa pun membuat `.data/pglite`, login admin per akun jalan lokal; produksi tetap login lama; `/api/health` melaporkan mode.

### WP B2 — Admin shell baru + CMS hero, banner, pengumuman, media  (setelah B1; ∥ A2)
- **Tujuan:** pemilik bisa mengganti banner dan slide hero, pratinjau, lalu terbitkan.
- **File:** `src/app/admin/layout.tsx` (shell), `src/components/admin/{AdminShell,AdminNav,ContentEditor,MediaPicker,PublishBar,StorageOffNotice,RevisionList,DevicePreview}.tsx`, `src/app/admin/konten/{page,hero,banner,pengumuman}/*`, `src/app/admin/media/*`, `src/app/admin/konten/actions.ts`, `src/app/api/admin/preview/route.ts`, `src/app/api/admin/media/{route,blob-token/route}.ts`, `src/app/api/media/[...key]/route.ts`, `src/lib/media/storage/{local,blob}.ts`, `src/components/layout/{PreviewBar,AnnouncementBar}.tsx`, `src/app/layout.tsx`, `src/components/home/HeroCarousel.tsx` (props `MediaRef`), `src/components/toko/{TokoView,PromoBanner}.tsx`, `src/app/admin/page.tsx` (dasbor baru).
- **Dependensi baru:** `sharp`, `@vercel/blob` (adaptor aktif hanya dengan token).
- **Tes:** vitest konten draft/publish/rollback, validasi zod, magic bytes; Playwright lokal: masuk admin → ganti judul slide + gambar unggahan → pratinjau menampilkan draf → terbitkan → beranda publik berubah; tanpa sesi semua `/admin/*` dialihkan; mode `off` menampilkan editor baca saja.
- **Selesai bila:** alur di atas lulus di lokal dan preview `STORAGE_MODE=demo`; produksi tidak berubah.

### WP A2 — Redesign Paket, detail paket, Toko, produk Toko  (setelah A1; ∥ B2)
- **File:** `src/app/paket-rakitan/**`, `src/app/toko/**`, `src/components/toko/{ProductCard,TokoCatalog}.tsx`, `src/components/catalog/CatalogCard.tsx`, `src/components/ui/{Gallery,Lightbox}.tsx`, `src/components/three/PaketIsi3d.tsx` (hanya pemasangan tab), `tests/visual/{paket,toko}-v4.spec.ts`.
- **Kontrak:** tidak mengubah DTO; galeri memakai gambar yang sudah ada.
- **Dependensi baru:** tidak ada.
- **Selesai bila:** layout §7.1 tayang, `check:price` lulus, galeri bisa dipakai keyboard.

### WP B3 — CMS lengkap: teks, kontak, FAQ, susunan beranda, jasa, paket  (setelah B2; ∥ A3 kecuali `src/lib/server-catalog.ts`)
- **File:** `src/app/admin/konten/{teks,kontak,faq,beranda}/*`, `src/app/admin/katalog/{paket,jasa}/**`, `src/lib/data/repos/{services,packages}*`, `src/lib/server-catalog.ts` + `src/lib/catalog/server.ts` (menjadi async lewat repo), `src/lib/constants.ts` (kontak jadi nilai awal), `src/lib/faq.ts` (nilai awal), pemanggil di `src/app/**` untuk `await`, `src/components/layout/Footer.tsx` (kontak dari CMS).
- **Tes:** harga jasa kosong → "tanya harga"; override harga paket tercatat di audit; urutan seksi beranda; `StaticRepos` tetap identik.
- **Selesai bila:** semua isi yang disebut pemilik (banner, teks, gambar, paket, jasa, harga jasa, FAQ, kontak) bisa diubah tanpa deploy di lokal/preview.

### WP A3 — Redesign Jasa, detail jasa, Tentang, Konsultasi, Cek pesanan (UI)  (setelah A1; ∥ B3)
- **File:** `src/app/jasa/**`, `src/app/tentang-kami/page.tsx`, `src/app/konsultasi/page.tsx` (bukan `KonsultasiClient` logika), `src/app/cek-pesanan/*` (UI saja), `src/components/service/*`.
- **Catatan konflik:** bila B3 belum digabung, pakai fungsi data yang ada; B3 yang menambahkan `await`.

### WP C1 — Akun pelanggan  (setelah B1; ∥ A2/A3)
- **File:** `src/app/akun/**`, `src/lib/dal/customer.ts`, `src/lib/email/{index,resend,outbox}.ts`, `src/components/account/*`, `src/components/layout/{Navbar,BottomNav}.tsx` (slot akun dalam Suspense), `src/proxy.ts` (matcher `/akun/:path*` optimistis).
- **Tes:** daftar/masuk/keluar/lupa sandi (outbox lokal), rate-limit, hapus akun, ekspor data; Playwright alur daftar → akun.
- **Selesai bila:** akun jalan lokal; produksi mode `off` menampilkan "Akun segera hadir" dan menyembunyikan tombol masuk.

### WP C2 — Keranjang terpadu, checkout, pesanan, simulator, transfer manual  (setelah C1)
- **File:** `src/store/useCartStore.ts` (migrasi dari `useRetailCartStore` dengan persist versi baru), `src/components/cart/*`, `src/app/{keranjang,checkout}/**`, `src/app/akun/pesanan/**`, `src/app/bayar/simulator/[id]/*`, `src/lib/payments/{index,types,simulator,manual}.ts`, `src/lib/orders/{pricing,transitions,codes}.ts`, `src/app/admin/{pesanan,pembayaran}/**`, `src/app/admin/pengaturan/*` (rekening), tombol tambah keranjang di paket/jasa.
- **Tes:** harga dihitung ulang server (klien mengirim harga palsu → diabaikan); tabel transisi; simulator tidak terdaftar bila `VERCEL_ENV=production`; nominal unik; E2E checkout simulator → `paid`.
- **Selesai bila:** pesanan → bayar simulator → status lunas lokal; transfer manual → unggah bukti → admin setujui.

### WP C3 — Invoice otomatis, cetak/PDF, tautan publik  (setelah C2)
- **File:** `src/lib/invoices/{numbering,snapshot}.ts`, `src/app/akun/pesanan/[code]/invoice/*`, `src/app/invoice/[token]/*`, `src/app/admin/invoice/**`, `src/components/invoice/InvoiceDocument.tsx`, CSS cetak di globals.css, `src/app/admin/pengaturan/*` (invoice).
- **Tes:** penomoran berurutan di bawah 20 transaksi paralel (PGlite), reset per bulan, void tidak memakai ulang nomor, token publik dicabut → 404, Playwright cetak (emulasi media print).
- **Selesai bila:** pesanan lunas langsung punya invoice bernomor yang bisa dicetak/PDF.

### WP C4 — Payment gateway Midtrans (+ Xendit opsional) dan rekonsiliasi  (setelah C2; ∥ D1)
- **File:** `src/lib/payments/{midtrans,xendit}.ts`, `src/app/api/payments/[provider]/route.ts`, `src/app/api/cron/payments-reconcile/route.ts`, `vercel.json` (cron), halaman checkout (opsi muncul bila aktif).
- **Tes:** vektor tanda tangan Midtrans (sah, salah, nominal beda), token Xendit salah → 401, event duplikat → 200 tanpa efek, status mundur ditolak; uji sandbox manual terdokumentasi bila pemilik memberi kunci sandbox.
- **Selesai bila:** tanpa kunci opsi tidak tampil; dengan kunci sandbox alur bayar → webhook → lunas → invoice.

### WP D1 — Operasional: tiket servis, booking tersimpan, pelanggan, `/cek-pesanan`  (setelah B1 & C1; ∥ C4)
- **File:** `src/app/admin/{servis,pelanggan}/**`, `src/lib/data/repos/*tickets*`, `src/components/service/BookingForm.tsx`, `src/app/cek-pesanan/*`, `src/app/api/cek-pesanan/route.ts` (atau Server Action), `src/app/akun/servis/*`, `src/lib/crypto/field.ts`.
- **Tes:** lookup salah kode/4 digit → galat sama; rate-limit; tidak ada data pribadi di respons; kanban memajukan tahap + audit.
- **Selesai bila:** tiket dibuat dari web/meja, dilacak pelanggan dengan kode, mode `off` tetap aman.

### WP D2 — Penawaran server + pensiun alat lokal  (setelah C2)
- **File:** `src/app/admin/penawaran/**`, `src/app/penawaran/[code]/*`, `next.config.ts` (hapus redirect `/penawaran`), hapus/alihkan `src/app/admin/{pricing,quotes}`, `src/store/{useAdminStore,useQuoteStore}.ts` bila tak terpakai.
- **Tes:** penawaran custom tanpa harga satuan part (`check:price`), kedaluwarsa, setujui → pesanan.

### WP D3 — Tim admin, peran, 2FA, log audit  (setelah B2)
- **File:** `src/app/admin/{tim,audit}/**`, `src/lib/auth/totp.ts`, `src/app/admin/login/*` (langkah TOTP), `src/lib/dal/admin.ts` (matriks izin §3.1).
- **Tes:** teknisi tidak melihat kontak lengkap/harga modal; viewer tidak bisa mutasi; TOTP ±1 langkah waktu; cabut sesi.

### WP E — Aktivasi produksi  (setelah pemilik memberi env; tanpa kode besar)
- Checklist: database Postgres dibuat pemilik → `DATABASE_URL` di Vercel (Production + Preview
  terpisah) → `npm run db:migrate` → klaim akun pemilik → isi konten nyata, rekening, invoice
  settings → kunci Blob → kunci Midtrans sandbox → uji E2E di preview → kunci produksi →
  L1–L3 terbit → aktifkan. Smoke test Playwright terhadap produksi (baca saja).

### Urutan dan paralel

```text
Gelombang 1:  A1 ∥ B1
Gelombang 2:  B2 ∥ A2           ← pemilik melihat admin banner di sini
Gelombang 3:  B3 ∥ A3 ∥ C1
Gelombang 4:  C2 ∥ D3
Gelombang 5:  C3 ∥ D1 ∥ D2
Gelombang 6:  C4
Gelombang 7:  E (butuh pemilik)
```

## 10. Yang dibutuhkan dari pemilik (hanya untuk go-live, bukan untuk membangun)

| Untuk | Yang diberikan | Masuk lewat |
|---|---|---|
| Penyimpanan produksi | Database Postgres terkelola (mis. Neon dari Vercel Marketplace, region Singapura) | `DATABASE_URL` env Vercel |
| Unggah gambar/video | Vercel Blob store | `BLOB_READ_WRITE_TOKEN` |
| Data pribadi terenkripsi | Kunci acak 32 byte (dibuat pemilik dengan `openssl rand -base64 32`) | `DATA_ENCRYPTION_KEY` |
| Payment gateway | Akun Midtrans (butuh data usaha, K-18) kunci sandbox lalu produksi; opsional Xendit | `MIDTRANS_*`, `XENDIT_*` |
| Transfer manual | Rekening atas nama usaha (K-10) | Admin → Pengaturan (bukan env) |
| Email invoice/lupa sandi (opsional) | Akun Resend + domain pengirim | `RESEND_API_KEY`, `EMAIL_FROM` |
| Cron rekonsiliasi | String acak | `CRON_SECRET` |
| Legal | Persetujuan teks Privasi, Syarat, Garansi (L1–L3), identitas usaha (L5) | PR konten |
| Konten nyata | Harga jasa, foto unit/gerai, banner terbaru | Admin CMS |
| Tim | Daftar admin + peran (K-13) | Admin → Tim |

## 11. Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| PGlite memperbesar fungsi/serverless | Impor dinamis + `serverExternalPackages`; ukur ukuran fungsi di WP B1; mode `local` tidak pernah aktif di produksi |
| Mode demo preview kehilangan data antar instance | Pita "Mode demo" jelas; hanya untuk mencoba, bukan menyimpan |
| `getPublicServices` dll. menjadi async menyentuh banyak halaman | Dikerjakan sekali di B3 dengan tipe yang sama; StaticRepos menjaga keluaran identik (tes snapshot) |
| Cache Components + sesi/draft | Pola resmi `use cache: private` + Suspense; konten publik `use cache` + `cacheTag`; draft mode melewati cache |
| Harga dobel sumber (Tokopedia vs web) | Paket/produk tetap dari sinkron; override paket tercatat audit dan diberi tanda di admin |
| Pembayaran: webhook palsu/ganda | Verifikasi tanda tangan + konfirmasi ulang ke API + idempoten + cek nominal |
| Stok Toko tidak real-time | Checkout memeriksa stok data sinkron terakhir; admin bisa membatalkan dengan alasan; teks "stok dikonfirmasi admin" |
| Kewajiban hukum (PMSE, UU PDP, PSE) | Akun/checkout produksi baru diaktifkan setelah L1–L3/L5; hapus/ekspor data tersedia |
| Repo publik berisi kode keamanan | Hanya kode umum; konfigurasi, kunci, dan catatan pengerasan di luar repo |
| Lingkup besar | WP kecil yang masing-masing aman di produksi (mode `off`), urutan visual dulu |
