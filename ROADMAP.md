# ROADMAP.md — KSS Komputer v4 (Web visual-first + Aplikasi HP)

> Model bisnis: **Custom PC System Integrator & Pusat Layanan Jasa Komputer**
> (Mangga Dua Mall, Jakarta).
>
> Harga publik hanya: **total harga paket**, **harga jasa**, dan **harga produk eceran
> `/toko`** (harga normal toko, tanpa harga coret). Harga satuan part paket dan
> selisih/delta upgrade **tidak** ditampilkan. Pemesanan: WhatsApp admin atau
> Tokopedia. Sejak 2026-12-04 pemilik meminta semua dibangun sekarang (admin CMS, akun,
> checkout, pembayaran, invoice); data krusial menyusul. Rencana: `docs/PLATFORM_PLAN.md`.
> Total paket mengikuti data sinkron Tokopedia.
>
> Dokumen terkait: `CLAUDE.md` (aturan kerja), `AGENTS.md` (aturan bisnis),
> `DESIGN.md` + `src/app/globals.css` (visual V3 "Bengkel hangat"; aturan v2 di bagian C
> sudah digantikan C0), `docs/ASSET_PLAN.md` (aset gambar), `CHANGELOG.md` (riwayat perubahan).

**Status per 2026-11-28:** fondasi web, katalog paket, jasa, Toko (1.169 produk, 671
tampil) dan sinkron harian sudah live. Fokus berikutnya: **Pilar V — redesign web
visual-first** (MVP Go-Live), lalu fondasi backend dan aplikasi HP.

## Prioritas aktif — Platform lengkap (rencana 2026-12-04)

Permintaan pemilik 2026-12-04 menggantikan penundaan di bagian D, H1, P3–P6, K-8, K-14:
bangun semua sekarang dengan penyimpanan lokal tanpa akun (PGlite) dan adaptor yang aktif
hanya bila kunci ada; produksi tanpa env tetap seperti sekarang. Rincian kontrak, layar, dan
file per paket: `docs/PLATFORM_PLAN.md` §9. Satu WP = satu PR. **∥** = boleh paralel.

**Gelombang:** A1 ∥ B1 → B2 ∥ A2 → B3 ∥ A3 ∥ C1 → C2 ∥ D3 → C3 ∥ D1 ∥ D2 → C4 → E.

- [x] WP A1 `[A]` Visual V4 "Bengkel hangat, berani": token tampilan, komponen dasar (bento,
  kartu media, judul bab, laci HP), beranda baru; DESIGN.md diperbarui. ∥ B1 (tayang PR #89)
- [x] WP B1 `[A]` Lapisan data: mode penyimpanan (postgres/local/demo/off), skema Drizzle,
  repositori + adaptor statis, akun admin per orang dengan sandi scrypt dan sesi server. ∥ A1
- [x] WP B2 `[A]` Admin shell baru + CMS slide hero, banner promo, pengumuman, pustaka media
  (unggah), pratinjau draf dan terbitkan. ∥ A2 (tayang PR #91; teruji di mode lokal.
  Belum: preview mode demo, unggah Blob sungguhan, unggah video, varian ukuran gambar, pencarian di bilah atas admin)
  - [x] Panduan ukuran ideal di setiap tombol ganti gambar + ukuran/kecocokan rasio di pustaka dan unggah (2026-12-08).
  - [ ] Unggah video hero dari admin (kini hanya panduan ukuran video).
- [ ] Selidiki: di `next start` lokal, kunjungan kedua kadang menahan prefetch ~30 dtk (`/toko`, juga
  `/` dan `/paket-rakitan`; terjadi pula di `main` sebelum B2). Periksa di produksi sebelum penyimpanan aktif.
- [x] WP A2 `[A]` Redesign Paket, detail paket (galeri, tab 3D, bilah beli HP), Toko, produk Toko. ∥ B2
- [x] WP B3 `[A]` CMS lengkap: teks, kontak, FAQ, susunan beranda, jasa + harga jasa, paket. ∥ A3, C1
- [x] WP A3 `[A]` Redesign Jasa, detail jasa, Tentang kami, Konsultasi, Cek pesanan (UI). ∥ B3, C1 (selesai di cabang `feat/visual-v4-a3`, belum tayang)
- [x] WP C1 `[A]` Akun pelanggan: daftar, masuk, lupa sandi (email opsional / tautan dari admin),
  riwayat, hapus dan ekspor data. ∥ B3, A3 (teruji di mode lokal. Belum: `/akun/servis` (WP D1),
  `/akun/alamat` (belum dijadwalkan), kirim email Resend sungguhan, mode demo dan postgres, teks legal L1–L3)
- [x] WP C2 `[A]` Keranjang terpadu (produk, paket, jasa), checkout dengan harga dihitung server,
  pesanan, pembayaran simulator (non-produksi) dan transfer manual terverifikasi admin. (teruji di
  mode lokal. Belum: `/akun/alamat`, kartu angka pesanan di dasbor admin, mode demo dan postgres)
- [x] WP C3 `[A]` Invoice otomatis bernomor, halaman cetak/PDF, tautan publik ber-token. ∥ D1, D2
- [x] WP B4 `[A]` Rapikan CMS: halaman akun memakai kontak CMS, footer (deskripsi, tautan, distributor, garansi, sosial) bisa diedit, alat lokal Harga paket/Penawaran dihapus dari admin. ∥ D1
- [x] WP B5 `[A]` Halaman teks: Tentang kami (hero, cerita, standar, area, tim) ke CMS, halaman kebijakan Syarat/Privasi/Garansi/Retur kosong sampai pemilik menulis, SEO per halaman + gambar OG, jam toko JSON-LD dari kontak.
- [x] WP B6 `[A]` Pesan dan jasa: template pesan WhatsApp terpusat (placeholder {kode}, {produk}), "tidak termasuk" dan langkah kerja jasa, blok beranda Trust/Process, pemetaan slot gambar di Media, label status pesanan dan tahap tracking.
- [x] WP B7 `[A]` Paket lanjutan: spesifikasi/komponen paket bisa diedit tanpa harga part (AGENTS.md 1.1).
- [ ] WP B8 `[A]` Staf dan audit: digabung ke WP D3 (akun staf, peran owner/admin/kasir, log perubahan).
- [x] WP D1 `[A]` Tiket servis (admin, bukan kanban seret-lepas), booking tersimpan, pelanggan, `/cek-pesanan`
  sungguhan, `/akun/servis`. ∥ C3, D2 (teruji di mode lokal. Belum: tampilan kanban, mode demo dan
  postgres, 2FA/peran lanjutan (WP D3), kirim WhatsApp otomatis)
- [x] WP D2 `[A]` Penawaran tersimpan di server, alat lokal Harga paket/Penawaran dipensiunkan. ∥ C3, D1
  (teruji di mode lokal. Belum: penawaran bisa diedit setelah dibuat, kirim WhatsApp otomatis, mode postgres)
- [x] WP D3 `[A]` Tim admin, peran, 2FA TOTP, log audit. ∥ C2
- [x] WP C4 `[A]` Midtrans (Xendit opsional): webhook terverifikasi, idempoten, rekonsiliasi harian.
  (arsitektur selesai dan teruji dengan kunci palsu; mati sampai env diisi. Belum: uji ke sandbox
  penyedia asli, menunggu akun pemilik; langkah di docs/PAYMENT_GATEWAY.md)
- [ ] WP E `[C]` Aktivasi produksi: pemilik menyiapkan database, penyimpanan file, kunci gateway,
  legal L1–L3; migrasi, klaim akun pemilik, uji E2E preview, lalu aktif.
  Keputusan 2026-12-08: tanpa layanan berbayar, hosting di PC toko (Postgres lokal, folder foto,
  Cloudflare Tunnel). Kode dan skrip siap (docs/SELF_HOSTING.md).
  - [x] Server, Postgres, tunnel, HTTPS, dan klaim akun pemilik aktif di kssgo.com (2026-12-08).
  - [ ] Pemilik memasang 2FA (sementara ditunda dengan `ADMIN_2FA=optional`).

### Redesign marketplace (tinjauan Opus 2026-12-08, D1–D11 disetujui pemilik)
Rencana: `Claude outputs/ui-review-2026-12-08.md` (lokal). Satu WP = satu PR.
- [x] UI-WP1 Tipografi, angka, token (Plus Jakarta Sans, harga non-mono, skala baru)
- [x] UI-WP2 Kartu produk dan grid marketplace + skeleton
- [x] UI-WP3 Header (cari lebar, baris kategori) dan nav HP
- [x] UI-WP4 Halaman detail (PDP Toko, detail paket)
- [x] UI-WP5 Halaman daftar: header ringkas, filter, sort
- [x] UI-WP6 Admin: shell, nav, dasbor "Perlu tindakan"
- [x] UI-WP7 Admin: tabel data, form, pemilih media
- [x] UI-WP8 Kepercayaan dan halaman pendukung (foto asli menunggu pemilik, D9)
- [x] CS web memakai Antigravity (gerbang agy + cadangan 9router); sisa: pasang gerbang di PC toko dan uji 20 pertanyaan (langkah pemilik)
- [x] Sinkron Toko memakai Antigravity untuk deskripsi (cadangan 9router); sisa: jadwal andal (worktree khusus, setelan task), pemeriksa sinkron 2 hari, ketahanan scraper
- [x] Diagnostik scraper Toko (`collect-store.mjs --diagnose`); diagnostik sudah dijalankan (2026-12-14, 2 halaman sukses); scraper membaca state halaman (penyebab gagal sejak 6 Des: halaman dilayani cache tanpa XHR), mode harian ringan + mingguan penuh, jadwal 10:17/14:17/18:17 dan penjaga harian sudah jalan (sinkron 2026-12-19 tayang)

**Quality Gate tiap WP:** QG-W · Playwright desktop dan HP untuk layar baru · produksi tanpa env
baru tetap berjalan (mode `off`) · `check:price` lulus.

## Ringkasan status untuk pemilik (audit kode 2026-12-04)

Dicocokkan dengan isi `src/`, `scripts/`, `tests/`, dan workflow, bukan klaim dokumen lama.

| Area | Keadaan sekarang | Yang belum |
|---|---|---|
| Situs publik (Beranda, Paket, Toko, Jasa, Konsultasi, Tentang kami) | Live dengan gaya V3, hero video, 3D "Bedah PC", transisi 3D, PWA | Foto asli 6 unit dan gerai, galeri/zoom foto, sampul etalase, harga jasa (ditunda pemilik) |
| Login admin | Ada: `/admin/login`, satu kata sandi bersama, sesi 12 jam | Akun per orang, 2FA, peran, log audit (butuh database, P2) |
| Dashboard admin | Ada: `/admin` ringkasan (sinkron Toko, kesehatan CS, jumlah isi) + 2 alat | Alat Harga paket dan Penawaran hanya tersimpan di browser dan memakai harga part contoh; belum ada modul pesanan, servis, pelanggan, konten, sinkron (H1, P5) |
| Login pelanggan / akun | Tidak ada (sengaja; pesan lewat WhatsApp/Tokopedia) | Opsional setelah backend (P6) |
| Database | Lapisan data siap (Drizzle, WP B1); produksi masih mode `off` tanpa database | Vendor belum dipilih (K-8) |
| Pesanan, penawaran, servis | Lewat WhatsApp; `/cek-pesanan` masih contoh; `/penawaran` dialihkan ke `/konsultasi` | P3, P5 setelah database |
| Pembayaran | Lewat admin WhatsApp atau Tokopedia | Rekening dan payment gateway ditunda pemilik (P3.2, P4) |
| Legal | Belum ada halaman Privasi/Syarat/Garansi/Cara pesan; draf menunggu pemilik | L1–L3 |
| SEO | JSON-LD, sitemap bergambar, canonical `www.kssgo.com`, redirect domain lama | Search Console (pemilik), Google Business Profile, lookbook |
| Analitik | Belum ada sama sekali | H3 (izin pemilik; cek biaya) |
| Aplikasi HP | PWA bisa dipasang; aplikasi native belum dimulai | Uji di HP asli; M1–M3 setelah backend |

**Label prioritas di bagian H:** `[A]` bisa dikerjakan sekarang tanpa pemilik ·
`[B]` menunggu keputusan/data pemilik · `[C]` butuh biaya atau akun baru.

**Urutan kerja yang disarankan:** H0 (kebersihan, CI) → H1 (admin tanpa database) →
L1–L3 (legal, setelah pemilik membaca draf) → 3D-1 dan H2 (uji lintas browser) →
keputusan K-8 → P2 → P5 (servis + `/cek-pesanan` sungguhan lebih dulu) → P3 → M1–M3.

---

## 0. Cara memakai dokumen ini

- Centang `[x]` hanya setelah Quality Gate milestone lulus, dan catat di `CHANGELOG.md`
  `[Unreleased]` pada commit yang sama.
- Setiap milestone punya: **Tujuan**, **Deliverables**, **Quality Gate**, **Delegasi**.
- Delegasi model: **Opus** = arsitektur, kontrak, rancangan UI, review akhir;
  **Sonnet** = implementasi web/mobile, perbaikan tsc/lint/build; **Haiku** = pencarian,
  boilerplate, data contoh, dokumentasi berulang.

### 0.1 Quality Gate standar

| Kode | Isi | Kapan |
|---|---|---|
| **QG-W** | `npx tsc --noEmit` 0 error · `npm run lint` 0 error · `npm test` hijau · `npm run build` sukses · `npm run check:price` lulus | Semua milestone yang menyentuh kode |
| **QG-V** | Visual Audit Playwright (§0.2) lulus di 390×844 dan 1440×900 | Semua milestone UI publik |
| **QG-A** | Lighthouse a11y ≥ 0,95 di halaman yang diubah; nol horizontal overflow 390–1440 px; target sentuh ≥ 44 px | Milestone UI |
| **QG-M** | Mobile MCP di emulator Android + simulator iOS: layar utama terbuka, semua gambar termuat, tidak ada dinding teks, alur utama selesai | Milestone aplikasi HP |
| **QG-B** | Tidak ada harga satuan part/delta di HTML, payload RSC, JSON API, maupun bundle aplikasi | Semua milestone yang menyentuh data paket |

### 0.2 Visual Audit (cara mengukur "dominan gambar")

Skrip Playwright `tests/visual/visual-audit.spec.ts` (dibuat di V0.3), dijalankan
`npm run audit:visual`, keluaran JSON di `test-results/visual/` (tidak di-commit).

1. **Rasio cakupan visual (VCR).** Pada tiap fold (desktop 3 fold, mobile 4 fold), ambil
   titik sampel tiap 8 px CSS. Titik dihitung *visual* bila tumpukan
   `document.elementsFromPoint()` memuat `img` (sudah termuat, `naturalWidth > 0`),
   `picture`, `video`, `canvas`, `svg` ≥ 64×64 px, atau elemen ber-`data-visual`.
   Area navbar/bottom-nav sticky dikeluarkan dari penyebut. Teks yang menumpang di atas
   foto tetap dihitung visual. VCR = titik visual ÷ seluruh titik.
2. **Target VCR per jenis halaman.**

   | Jenis | Route | Target |
   |---|---|---|
   | Etalase | `/`, `/paket-rakitan`, `/toko`, `/toko/etalase/[slug]`, `/galeri` | rata-rata ≥ 65 % (sasaran 75 %); fold pertama ≥ 70 % |
   | Detail | `/paket-rakitan/[slug]`, `/toko/[slug]`, `/jasa/[slug]` | fold pertama ≥ 55 % desktop, ≥ 50 % mobile |
   | Informasi | `/jasa`, `/tentang-kami` | rata-rata ≥ 45 % |
   | Transaksi | `/konsultasi`, `/cek-pesanan`, `/penawaran/[code]`, `/admin/*` | dikecualikan dari VCR; tetap wajib cek gambar |

3. **Anti dinding teks.** Gagal bila ada blok teks terlihat > 300 karakter di luar
   `details`, tab panel, dialog, atau drawer; peringatan bila paragraf > 3 baris di mobile.
4. **Kesehatan gambar.** Setelah gulir penuh: semua `img` `complete` dan `naturalWidth > 0`;
   nol respons 4xx/5xx untuk `/_next/image` dan `/images/`; `naturalWidth ≥ 0,75 ×
   lebar render × DPR` (gagal) dan ≥ 0,9 (peringatan) untuk mendeteksi foto pecah; setiap
   gambar konten punya `alt`; CLS < 0,1.
5. **Bukti.** Screenshot per fold disimpan sebagai artefak CI, bukan di repo.

---

## A. Rekam jejak (selesai)

Ringkasan dicocokkan dengan kode dan `git log` per 2026-11-28, bukan klaim dokumen lama.
Detail per commit: `CHANGELOG.md`.

### FASE 1 — Kontrak tipe, kalkulator harga, data KSS ✅

- [x] 1.1 `src/lib/types.ts`: `HardwarePart`, `PrebuiltPackage`, `ComputerService`,
  DTO publik tanpa field harga part.
- [x] 1.2 `src/lib/format.ts`: format Rupiah, generator pesan WhatsApp (paket, jasa,
  rakit custom). `formatDeltaIDR` dihapus di PR #13.
- [x] 1.3 `src/lib/mock-data.ts`: katalog internal, 6 paket, 4 layanan (data contoh).

### FASE 2 — Compatibility engine & store ✅

- [x] 2.1 `src/lib/compatibility.ts`: validasi socket/RAM/form factor/clearance/PSU,
  total paket. Total publik dihitung di `sanitizer.ts` (server); `server-pricing.ts`
  belum dipakai (utang teknis, lihat P1).
- [x] 2.2 `useAdminStore` (kalkulator admin lokal di browser), `useRetailCartStore`,
  `useQuoteStore`. Simulator dan `useBuilderStore` dihapus.

### FASE 3 — Layout & beranda ✅

- [x] 3.1 Navbar, Footer, BottomNav, Command Search.
- [x] 3.2 Beranda: hero foto, paket terlaris, jasa, konsultasi, terlaris Toko, proses QC.

### FASE 4 — Katalog paket ✅

- [x] 4.1 `/paket-rakitan` dengan filter budget/kegunaan/platform.
- [x] 4.2 `/paket-rakitan/[slug]`: rincian komponen tanpa harga, estimasi daya & FPS,
  opsi upgrade yang hanya mengubah **total** (selisih per komponen tidak ditampilkan
  sejak PR #13), CTA WhatsApp & Tokopedia.

### FASE 5 — ~~Custom PC configurator~~ (dibatalkan)

- Rakit custom ditangani teknisi via WhatsApp; `/simulasi` redirect permanen ke
  `/paket-rakitan`.

### FASE 6 — Jasa & admin ✅

- [x] 6.1 `/jasa`, `/jasa/[slug]`, form booking WhatsApp.
- [x] 6.2 `/admin/pricing` dan `/admin/quotes` (perubahan tersimpan lokal di browser
  admin; penyimpanan server menyusul di P2). Catatan audit 2026-12-04: keduanya masih
  memakai harga part contoh, bukan data Tokopedia; lihat H1.3–H1.4.

### FASE 7 — SEO, test, price guard, auth admin, CS ✅

- [x] 7.1 JSON-LD (Organization/ComputerStore, WebSite, Product total paket, Service,
  Breadcrumb, FAQPage), sitemap, robots, canonical, Open Graph.
- [x] 7.2 Vitest + CI: kini 77 test di 11 berkas (pricing, kompatibilitas, sanitizer,
  CS guard, SSE, auth admin, marketplace, sinkron, proxy CS). Per 2026-12-04: ±106 test
  di 16 berkas. Uji Playwright `tests/visual` (29 spec) belum dijalankan di CI (H0.3).
- [x] 7.3 `scripts/check-price-leak.mjs` (diperketat di PR #6).
- [x] 7.4 Area admin terkunci sesi bertanda tangan (`src/proxy.ts`).
- [x] 7.5 CS agent 24 jam dengan streaming SSE dan sanitasi harga.

### FASE 8 — Responsif & aksesibilitas ✅

- [x] 8.1 Audit 390/768/1024/1440 tanpa horizontal overflow.
- [x] 8.2 Kontras dan label form diperbaiki (a11y 1,0 di beranda & detail paket saat itu).

### FASE 9 — Observability & delivery ✅

- [x] 9.1 `GET /api/health`.
- [x] 9.2 Workflow uptime 15 menit (issue otomatis).
- [x] 9.3 Auto-deploy produksi setelah job verify lulus.

### FASE 10 — Visual v2 "Lembar spesifikasi bengkel" ✅ (PR #1, #2)

- [x] 10.1 Token baru di `globals.css`, skala tipografi, kelas `kss-*`, radius maks 6 px,
  komponen `Price`.
- [x] 10.2 Navbar, Footer, BottomNav, beranda, kartu paket, `/paket-rakitan`, tentang kami.
- [x] 10.3 Sapuan halaman sisa (ukuran teks min 11 px, tombol WA ink, tanpa `Sparkles`).
  Catatan: sisa kelas `dark:` gaya lama masih ada di `/jasa`, `/jasa/[slug]`,
  `/konsultasi`, `/cek-pesanan`, `/paket-rakitan/[slug]` (dibersihkan di Pilar V).

### FASE 11 — Toko (marketplace sendiri) & sinkron harian ✅ (PR #4–#9)

- [x] Paket Gold dan Platinum (listing Toko 102553562141 dan 100839587531) di halaman Paket PC dengan foto unit dari katalog sinkron; menunggu update server lokal
- [x] Pemeriksaan spesifikasi paket terhadap deskripsi listing di sinkron harian (laporan dan notifikasi saja); berjalan, 6 dari 9 paket terbaca; prioritas deskripsi paket menunggu run ringan berikutnya
- [ ] Ketahanan sinkron tahap berikut (rancangan Opus 2026-12-28): percobaan ulang jaringan dalam run, pulih dari run terputus, penjaga takedown dan pembacaan rusak, alarm GitHub bila data lebih dari 36 jam
- [x] 11.1 Scraper katalog toko sendiri (`tools/tokopedia-scraper`), dijalankan pemilik.
- [x] 11.2 Harga satuan komponen dihapus dari seluruh data publik; `/komponen` &
  `/aksesoris` diganti `/toko` (redirect permanen).
- [x] 11.3 `/toko`, `/toko/[slug]`, `/toko/etalase/[slug]`, keranjang eceran ke WhatsApp,
  banner promo, 33 etalase.
- [x] 11.4 Sinkron harian dengan ambang pengaman + validator; foto utama 600 px WebP.

### FASE 12 — Harga & pembayaran disederhanakan ✅ (PR #10–#13)

- [x] 12.1 Toko memakai harga normal (tanpa harga coret Tokopedia).
- [x] 12.2 Pembayaran diarahkan ke WhatsApp + transfer manual (`PaymentInfo`).
  Digantikan 12.4: petunjuk transfer sudah dihapus.
- [x] 12.4 Pemesanan hanya lewat WhatsApp admin atau Tokopedia; petunjuk transfer dihapus.
- [x] 12.3 Pengerasan proxy CS dan pembersihan detail infrastruktur dari dokumentasi.
- [x] 12.5 Detail paket hanya menampilkan total harga PC (sebelumnya bernomor ganda 12.4).

---

## B. Audit visual 2026-11-28 (dasar Pilar V)

Bukti diambil dari kode (`grep`) dan inventaris aset (`docs/ASSET_PLAN.md` §1).
VCR belum diukur (alat dibuat di V0.3); penilaian di bawah kualitatif.

| Route | Temuan | Bukti |
|---|---|---|
| `/` | Hero memakai foto 700×600 yang dirender hingga ±720 px CSS; di layar DPR 2 butuh ±1.440 px sehingga pecah. Seksi jasa = 4 tile teks tanpa gambar. Konsultasi = form penuh. "Terlaris di toko" berupa daftar teks dengan thumbnail 48 px. Seksi "Kenapa KSS" memakai potongan 240×300 yang dibesarkan ke kolom 4:3 (lebar penuh di mobile). | `HomeClient.tsx` baris 145–155, 257–275, 373, 505–521, 568 |
| `/paket-rakitan` | Kartu paket didominasi tag, spec, FPS, harga; foto hanya 96×120 px (±10 % area kartu). | `PrebuiltCard.tsx` baris 82–90 |
| `/paket-rakitan/[slug]` | Satu foto 80–112 px, tanpa galeri/zoom; daftar spesifikasi, FPS, dan upgrader panjang; 58 kelas `dark:` gaya lama; judul Title Case dan `text-xs`. | `PaketDetailClient.tsx` baris 163–186, 235–241, 311–346 |
| `/toko` | Paling visual: grid 2/3/4 kolom, foto 1:1. Namun dua tombol penuh per kartu memakan ±30 % tinggi kartu; banner promo tinggal satu (satu sudah kedaluwarsa). | `ProductCard.tsx`, `TokoCatalog.tsx` baris 199, `data/marketplace/banners.json` |
| `/toko/[slug]` | Satu foto maks 600 px, tanpa galeri/zoom; deskripsi hanya ada di 60 dari 1.169 produk. | `toko/[slug]/page.tsx` baris 98–112 |
| `/toko/etalase/[slug]` | Tidak ada sampul visual etalase. | `toko/etalase/[slug]/page.tsx` |
| `/jasa`, `/jasa/[slug]` | Nol gambar; ikon + teks; 32 dan 43 kelas `dark:`. | `jasa/page.tsx`, `jasa/[slug]/page.tsx` |
| `/tentang-kami` | Nol gambar; slot foto bengkel/teknisi (DESIGN.md §6) masih kosong. | `tentang-kami/page.tsx` |
| `/konsultasi` | Wizard 5 langkah tanpa gambar; 72 kelas `dark:`. | `KonsultasiClient.tsx` |
| Global | `next.config.ts` belum punya blok `images` (qualities/formats/localPatterns); tidak ada `placeholder`/`blurDataURL`; fallback = ikon `Package` di kotak abu; tidak ada komponen galeri/lightbox; belum ada Playwright. | `next.config.ts`, `ProductCard.tsx` baris 40 |
| Aset | 671 foto Toko (1 per produk, ≤ 600 px, 20 MB di git); foto paket asli hanya 700×700; nol foto bengkel, proses, hasil rakitan. | `docs/ASSET_PLAN.md` §1 |

---

## C0. PRIORITAS AKTIF — Pilar V3 "Bengkel hangat" (disetujui pemilik 2026-11-28)

Menggantikan aturan gaya v2 dan wireframe Beranda di bagian C; item bagian C yang
belum selesai mengikuti rancangan ini. Aturan harga dan kejujuran gambar tetap berlaku.

- [x] V3-0 Token warna, radius, huruf judul, header dan footer; uji kontras otomatis.
- [x] V3-1 Beranda: hero jasa 3 slide (bisa dijeda). Slide servis di depan dengan gambar baru;
  gambar slide rakit dan perawatan masih sementara (V3-7).
- [x] V3-2 Pengantar jasa, rak 10 kartu jasa, pita angka dan proses. Gambar cutout kartu menyusul (V3-7).
- [x] V3-3 Banner konsultasi dan kisi tanya jawab.
- [x] V3-4 DTO katalog gabungan dan bagian Toko di Beranda. Foto paket masih potongan kecil foto etalase (V3-8).
- [x] V3-5 `/toko` jadi katalog gabungan; menu dan menu bawah HP disesuaikan.
- [x] V3-6 "Bedah PC" 3D (three.js, dimuat belakangan, ada gambar cadangan). Belum diuji di HP asli.
- [x] Perbaikan pasca-tinjauan: domain resmi untuk mesin pencari, pencarian jasa, keranjang, warna tombol.
- [x] Rapikan klaim sesuai konfirmasi pemilik, seragamkan alamat, tandai Cek pesanan sebagai contoh.
- [x] Aksesibilitas dasar, judul dan pratinjau tautan, sentence case di halaman dalam.
- [ ] Halaman Privasi, Syarat, Garansi, dan Cara bayar (draf perlu dibaca pemilik). Dirinci di L1–L3.
- [x] Jasa dan detail jasa bergaya V3, 3D dipakai ulang, bar aksi di HP.
- [x] Detail paket dan Tentang kami bergaya V3.
- [x] Jawaban pemilik diterapkan: Same-Day hanya servis ringan; label pembayaran footer diganti keterangan WhatsApp.
- [x] Klaim garansi toko, tukar baru, dan faktur pajak dihapus; hanya garansi distributor yang dikonfirmasi.
- [x] Sinkron Toko mengikuti harga Tokopedia tanpa menunggu tinjauan lonjakan harga per produk.
- [x] Pencarian (kode dan indeks produk) dimuat saat dibuka, tidak lagi tertanam di tiap halaman.
- [x] Halaman Toko: daftar lengkap produk diunduh saat dipakai.
- [x] Ringankan skrip awal: widget CS dimuat saat dipakai.
- [x] V4-1 Tombol CS di kepala halaman, tidak menutupi tombol lain.
- [x] V4-2 Rapikan nama produk, angka, dan progres konsultasi.
- [x] V4-3 Gambar 6 jasa (ilustrasi Google Flow; render 3D tidak dipakai).
- [x] V4-4 Halaman paket gaya V3.
- [x] V4-5 Halaman konsultasi bergambar.
- [x] V4-6 Beranda dan Toko lebih pendek di HP.
- [x] V4-7 Bahasa Indonesia dan judul utama Beranda.
- [x] V4-8 Detail paket: bingkai foto, "Isi paket" 3D, deskripsi faktual.
- [x] V4-10 Pemolesan 3D (uji HP asli belum).
- [x] V4-11 Transisi halaman kartu ke detail.
- [x] V4-PWA Bisa dipasang di HP dengan halaman offline (uji pasang di HP asli belum).
- [x] V5-1 Transisi halaman berkedalaman (uji di HP asli belum).
- [x] V5-2 Menu engsel 3D.
- [x] V5-3 Kartu berkedalaman saat digulir (Safari, Firefox, dan HP asli belum diuji).
- [x] V5-4 Video ilustrasi di slide servis, tampilan HP (Safari, Firefox, dan HP asli belum diuji).
- [x] V5-5 Hero tablet tegak: teks tidak lagi menimpa gambar.
- [x] V5-6 Model PC 3D baru bergaya studio dan gambar cadangan kualitas tinggi (uji HP asli belum).
- [x] V5-5 Klip ilustrasi desktop di slide servis (gerak kamera mengelilingi PC).
- [x] V5-7 Video beranda dari model 3D, desktop dan HP (Safari, Firefox, dan HP asli belum diuji).
- [x] V5-8 Tombol "Putar video" untuk pengunjung yang mengurangi gerak.
- [x] V5-9 Health check CS mencoba menjawab nyata, bukan hanya melihat daftar model.
- [x] V5-10 Uptime memberi peringatan saat CS AI tidak menjawab.
- [x] V5-11 Halaman ringkasan `/admin` (status sinkron dan CS, jumlah isi situs, pintu ke alat). Belum termasuk P2 (login per pengguna, 2FA, audit log) yang menunggu keputusan database.
- [x] V5-12 Hero otomatis tanpa tombol jeda dengan video di ketiga slide (rakit dan rawat dari Google Flow, 2026-12-04).
- [x] Paket rakitan mengikuti listing Tokopedia (harga ikut sinkron; spek disalin manual).
- [x] Enam PC siap pakai berfoto (Gold dan Platinum diganti karena belum ada fotonya).
- [ ] Harga jasa asli dari pemilik (angka contoh dihapus lebih dulu). `[B]` Ditunda pemilik
  2026-12-04 ("harga nanti"); sementara "Tanya harga lewat WhatsApp".
- [ ] Tampilkan email resmi setelah aktif (email contoh sudah disembunyikan). `[B]`
- [ ] Daftarkan www.kssgo.com di Google Search Console dan kirim sitemap (oleh pemilik). `[B]`
- [ ] V3-7 Gambar ilustrasi V3 dari Google Flow. Sebagian: 6 gambar jasa (V4-3) dan video
  hero rakit/rawat (V5-12) sudah; sisa: gambar cutout kartu jasa (V3-2). `[B]` (kredit Flow perlu izin)
- [ ] V3-8 Foto asli (6 unit paket diutamakan). `[B]` Foto unit sekarang potongan foto listing Tokopedia.

## C. PRIORITAS MVP VISUAL / GO-LIVE — Pilar V "Visual-first & image-dominant"

Semua milestone tetap dalam Visual v2: hero & footer `bg-zinc-950`, satu aksi
orange-700 per layar, WhatsApp tombol ink, hijau `#00803F` hanya Tokopedia, radius maks
6 px, tanpa gradient/blur/shadow besar/emoji/`Sparkles`, angka lewat `Price`, kelas `kss-*`.
Overlay teks di atas foto = panel solid `bg-zinc-950` (opasitas penuh atau `/90`) tanpa
blur, bukan gradient.

Prinsip komposisi (selaras skill ui-ux-pro-max yang cocok dengan v2: pola *Feature-Rich
Showcase*, *Bento Box Grid*, *Portfolio Grid* untuk lookbook; aturan `image-dimension`,
`lazy-load-below-fold`, `progressive-loading`, `primary-action`, `content-priority`,
`touch-target-size`). Gaya yang disarankan skill untuk e-commerce/gaming (glassmorphism,
aurora, neon, 3D) **ditolak** karena melanggar v2.

| Pola | Spesifikasi |
|---|---|
| Hero | Full-bleed foto (desktop 16:9, mobile 4:5 via `<picture>`), panel copy solid di kiri bawah, satu CTA orange + satu tombol ink WhatsApp |
| Bento grid | `kss-grid-hairline` dengan sel bergambar 1:1 dan 2:1; label mono + judul pendek di atas foto; tanpa shadow |
| Kartu paket | Foto 4:3 ≥ 60 % tinggi kartu; maks 3 spec pill; `Price` total; satu tombol |
| Kartu produk Toko | Foto 1:1 ≥ 65 % tinggi kartu; judul 2 baris; `Price`; aksi sekunder jadi ikon (`aria-label`) |
| Galeri detail | Foto utama 1:1 + strip thumbnail; lightbox dengan zoom (pinch di mobile, klik/tombol di desktop, `Esc` menutup, fokus terjebak) |
| Spesifikasi panjang | Tab/accordion (`details`/`summary` atau komponen ber-ARIA); ringkasan 3–5 spec pill di atas |
| Micro-copy | Paragraf ≤ 2 kalimat; manfaat jadi baris ikon garis monokrom 14–16 px inline tanpa latar (K-1 disetujui) |

### V0 — Fondasi media & pengukuran

**Tujuan:** setiap gambar punya ukuran nyata, placeholder, fallback, dan bisa diukur.
**Delegasi:** Opus (kontrak manifest & komponen) · Sonnet (implementasi) · Haiku (isi alt text awal).

- [x] V0.1 Blok `images` di `next.config.ts`: `qualities`, `localPatterns: /images/**`,
  `minimumCacheTTL` 1 hari (foto Toko ditimpa dengan nama sama); AVIF menunggu K-2.
- [x] V0.2 Komponen `MediaImage` (Client, mengisi induk berasio tetap): `sizes` wajib,
  `placeholder` dari manifest, fallback berjenjang (`docs/ASSET_PLAN.md` §4.5).
  Fallback ikon `Package` untuk gambar dihapus.
- [x] V0.3 Visual Audit Playwright (§0.2) + skrip `audit:visual` (Chrome terpasang; belum
  jalan di CI). VCR, dinding teks, dan foto pecah dilaporkan; wajib lulus dengan
  `VISUAL_STRICT=1` mulai V1. Pengukuran CLS belum ada.
- [x] V0.4 `npm run media:build` → `src/lib/media/manifest.json`; `products.json`
  menyimpan `imageWidth`/`imageHeight` dan sinkron mempertahankannya.
- [x] V0.5 Gambar LCP memakai `loading="eager"` + `fetchPriority="high"`; `priority`
  dan `preload` dihapus.

**Quality Gate:** QG-W · tidak ada gambar rusak · tidak ada kotak kosong saat foto
diblokir (uji fallback). Ambang ketajaman §0.2.4 dipindah ke Quality Gate V1+.

**Baseline VCR 2026-11-28 (fold pertama / rata-rata, %):**

| Route | Mobile | Desktop |
|---|---|---|
| `/` | 34 / 10 | 26 / 11 |
| `/paket-rakitan` | 4 / 4 | 3 / 2 |
| `/toko` | 22 / 29 | 41 / 32 |
| `/toko/etalase/…` | 15 / 27 | 16 / 23 |
| detail paket | 3 / 1 | 1 / 0 |
| detail produk Toko | 45 / 18 | 28 / 15 |
| `/jasa`, `/tentang-kami`, `/konsultasi` | 0 / 0 | 0 / 0 |

### V1 — Beranda visual-first

**Tujuan:** beranda terasa etalase foto, bukan brosur teks.
**Delegasi:** Opus (wireframe & urutan seksi) · Sonnet (implementasi).

- [ ] V1.1 Hero full-bleed A-01/A-02 (foto sendiri; ilustrasi H-1 hanya sebagai cadangan).
  Tahap awal: hero bento memakai ilustrasi berlabel lewat slot `home.hero`; foto asli menyusul.
- [x] V1.2 Bento kategori: Paket PC, Toko, Jasa, Konsultasi (A-03).
- [ ] V1.3 Paket unggulan: 3 kartu besar 4:3 (B-01). Kartu sudah ada, tetapi foto unit baru
  240×300 sehingga ditampilkan kecil; butuh foto unit asli.
- [x] V1.4 "Terlaris di toko" jadi grid kartu foto 1:1 (8 item, A-04), bukan daftar teks.
- [ ] V1.5 Proses QC: 4 foto asli bernomor (A-05), teks ≤ 1 kalimat per langkah.
- [x] V1.6 Form konsultasi di beranda diganti satu kartu visual menuju `/konsultasi`.
- [ ] V1.7 Strip lookbook (A-06), tampil otomatis hanya bila manifest berisi ≥ 6 foto asli.

**Quality Gate:** QG-W · QG-V (etalase ≥ 65 %, fold pertama ≥ 70 %) · QG-A · LCP lab mobile
< 2,5 s · satu tombol orange per fold (cek manual + screenshot).

### V2 — Katalog & kartu paket

**Delegasi:** Sonnet · review Opus.

- [x] V2.1 `PrebuiltCard` versi foto-dominan (B-01); spec ringkas pill; `Price` total.
- [x] V2.2 Filter budget jadi chip horizontal di mobile (tanpa overflow body); diuji di `tests/visual/filter-budget.spec.ts`.
- [ ] V2.3 Sementara foto baru belum ada: pakai `package-*.webp` 700×700 asli, bukan
  potongan 240×300.

**Quality Gate:** QG-W · QG-V (≥ 65 %) · QG-B.

### V3 — Detail paket

**Delegasi:** Opus (struktur informasi) · Sonnet (galeri, tab, sticky bar).

- [ ] V3.1 Galeri 5–8 foto + lightbox zoom (B-02).
- [ ] V3.2 Ringkasan 3–5 spec pill + FPS bar di dekat foto; rincian komponen, benchmark,
  dan opsi upgrade pindah ke tab/accordion.
- [x] V3.3 Bar total + CTA sticky di mobile (aman safe-area, tidak menutupi konten).
- [x] V3.4 Kelas `dark:` dibersihkan (232 pemakaian mati karena kelas `.dark` tak pernah dipasang) dan judul admin jadi sentence case.
- [x] V3.5 Audit kontrak data paket "hanya total" (2026-12-03): `costPrice`/`retailPrice` hanya ada di tipe, store admin, dan hitungan server; tidak ada komponen klien publik yang mengimpornya; `check:price` memindai 5129 file prerender.

**Quality Gate:** QG-W · QG-V (detail ≥ 55 %/50 %) · QG-B (cek payload RSC) · QG-A.

### V4 — Toko visual

**Delegasi:** Sonnet · Haiku (pemetaan sampul etalase).

- [x] V4.1 Kartu produk: foto ≥ 65 % tinggi kartu; tombol Tokopedia tetap hijau, keranjang
  jadi ikon ber-`aria-label`. (Dikoreksi audit 2026-12-04: sudah ada di `CatalogCard`
  sejak V4-6; rasio 65 % belum diukur ulang.)
- [ ] V4.2 Sampul visual 33 etalase dari foto produk terlaris (C-03) di `/toko` dan
  header `/toko/etalase/[slug]`.
- [ ] V4.3 `/toko/[slug]`: frame foto besar + zoom pada foto yang ada; galeri menunggu S3.
- [ ] V4.4 Banner promo: sembunyikan otomatis yang kedaluwarsa (sudah) dan minta banner baru
  ke pemilik (C-04).
- [x] V4.5 Skeleton grid di `toko/loading.tsx` sesuai rasio kartu (tanpa shimmer gradient).

**Quality Gate:** QG-W · QG-V (≥ 65 %) · harga tampil = `priceIdr` harga normal.

### V5 — Jasa, Tentang kami, Konsultasi

**Delegasi:** Sonnet · Opus (review copy ringkas).

- [ ] V5.1 `/jasa`: kartu layanan bergambar 4:3 (D-01) + harga jasa via `Price`. Kartu
  bergambar sudah (V4-3); tinggal harga jasa yang ditunda pemilik.
- [ ] V5.2 `/jasa/[slug]`: galeri proses sebelum/sesudah (D-02); fitur jadi baris ikon.
- [ ] V5.3 `/tentang-kami`: foto bengkel (E-01) dan peta; FAQ di accordion. Peta sudah
  tertanam; tinggal foto bengkel asli (V3-8).
- [x] V5.4 `/konsultasi`: langkah kebutuhan memakai kartu foto pilihan (F-01).
- [x] V5.5 Kelas `dark:` gaya lama dibersihkan (lihat V3.4).

**Quality Gate:** QG-W · QG-V (informasi ≥ 45 %) · QG-A.

### V6 — Lookbook hasil rakitan

**Delegasi:** Opus (kebijakan izin & struktur) · Sonnet.

- [ ] V6.1 Route `/galeri` (nama final: keputusan K-6) dengan grid 4:5/4:3 + lightbox.
- [ ] V6.2 Hanya foto asli dengan izin; metadata: paket/tier, bulan, tanpa data pribadi.
- [ ] V6.3 Masuk sitemap; kartu menautkan ke paket terkait.

**Quality Gate:** QG-W · QG-V (≥ 65 %) · semua item manifest `kind: "photo"`.

### V7 — Go-live visual

**Delegasi:** Opus (review akhir) · Haiku (laporan).

- [ ] V7.1 Baseline vs akhir VCR semua route dilampirkan di PR.
- [x] V7.2 Lighthouse mobile (2026-12-03, build lokal, 5 halaman): performa 0,93–1,00, a11y 1,00, CLS ≤ 0,009. Diukur dengan `npm run perf:lighthouse`.
- [ ] V7.3 `DESIGN.md` & `UI_FIGCRAFT_SKILL.md` diperbarui dengan pola visual-first
  (bento, galeri, lightbox, MediaFrame).
- [x] V7.4 `SITE_URL` ke domain utama agar canonical/OG memakai domain publik.
  (Dikoreksi audit 2026-12-04: `SITE_URL` = `https://www.kssgo.com` dan alamat Vercel lama
  dialihkan permanen.)

**Quality Gate:** QG-W · QG-V semua route · QG-A · QG-B.

---

## D. FONDASI PLATFORM (paralel setelah V0, wajib sebelum transaksi terstruktur)

Keamanan ditulis sebagai tujuan umum; rincian teknis disimpan di luar repo publik.

### P1 — Kebersihan & pengerasan

**Delegasi:** Opus (rencana) · Sonnet.

- [ ] P1.1 `[A]` (header, area admin, dan izin CI selesai; tinggal pembaruan dependensi otomatis, lihat H0.1) Pengerasan keamanan umum (header HTTP, defense-in-depth area admin, izin CI
  minimal, pembaruan dependensi otomatis).
- [x] P1.2 Pisahkan kesehatan situs dari kesehatan CS agar uptime tidak alarm palsu.
- [x] P1.3 `import 'server-only'` di modul server; hapus/aktifkan `server-pricing.ts`.
- [x] P1.4 Rumus total paket menghormati `quantity` dan override + test.
- [ ] P1.5 Halaman `/cara-bayar` (setelah rekening ditetapkan) dan kebijakan privasi awal.
  Dipecah ke L1–L3 (2026-12-04): halaman "Cara pesan" tidak perlu menunggu rekening.

**Quality Gate:** QG-W · QG-B · test baru untuk P1.4.

### P2 — Backend, database & admin

**Delegasi:** Opus (skema, kontrak API) · Sonnet.

- [ ] P2.1 Database terkelola + staging (vendor: keputusan K-8); migrasi ter-versi.
- [ ] P2.2 Auth admin per pengguna + 2FA + audit log.
- [ ] P2.3 Katalog paket & harga internal pindah dari repo ke database; admin menyimpan ke
  server.
- [ ] P2.4 API berversi `/api/v1` dengan skema validasi bersama (lihat M1).
- [ ] P2.5 Media storage (object storage) untuk galeri & foto besar (lihat S2).
- [ ] P2.6 Peran admin (RBAC): Pemilik, Admin toko, Teknisi (tanpa harga modal), Pemantau
  (baca saja); daftar orang dan perannya dari pemilik (K-13). `[B]`
- [ ] P2.7 Sesi admin di server yang bisa dicabut, batas waktu diam, konfirmasi ulang untuk
  aksi sensitif, serta penguatan proses masuk. `[C]`
- [ ] P2.8 Backup harian otomatis + ekspor berkala + uji pulihkan tiap 3 bulan, terdokumentasi. `[C]`
- [ ] P2.9 Lingkungan staging dan preview terlindungi yang memakai database staging. `[C]`
- [ ] P2.10 (skema sudah diganti Drizzle di WP B1; data part contoh belum dipindah) Skema dari `prisma/schema.prisma` ditinjau ulang (rancangan lama, belum terpasang)
  atau diganti sesuai vendor terpilih; data part contoh dihapus dari repo setelah pindah. `[B]`

**WP B1 (docs/PLATFORM_PLAN.md §9), fondasi kode tanpa akun luar:**

- [x] Skema Drizzle, migrasi, repositori, dan mode `postgres`/`demo`/`local`/`off`.
- [x] Akun admin per orang + sesi server di luar mode `off` (2FA dan halaman tim menyusul di WP D3).
- [x] Skema `prisma/` lama dihapus.
- [ ] Aktivasi di produksi: database dari pemilik, `db:migrate`, klaim akun pemilik (WP E).

**Quality Gate:** QG-W · QG-B · data internal tidak lagi ada di repo · uji pulihkan backup
lulus · login admin tanpa 2FA ditolak.

### P3 — Pesanan & pembayaran manual terstruktur

> Ditunda (2026-12-01): bagian pembayaran menunggu rekening perusahaan.

- [ ] P3.1 Checkout Toko/paket membuat pesanan bernomor dengan harga dihitung server.
- [ ] P3.2 Instruksi bayar transfer + verifikasi oleh admin; WhatsApp memuat kode pesanan.
- [ ] P3.3 Penawaran & cek pesanan berbasis kode acak, tanpa data pribadi terbuka.
- [ ] P3.4 Booking jasa & status servis tersimpan.

**Quality Gate:** QG-W · QG-V untuk layar baru · E2E Playwright alur pesanan.

### P4 — Midtrans (setelah pemilik mendaftar)

> Ditunda (2026-12-01) atas keputusan pemilik.

- [ ] P4.1 Integrasi sandbox dari pesanan server.
- [ ] P4.2 Webhook terverifikasi, idempoten, rekonsiliasi harian.
- [ ] P4.3 Go-live produksi + pemantauan.

### P5 — Modul admin operasional (setelah P2)

**Tujuan:** pemilik dan tim mengelola servis, pesanan, penawaran, dan konten dari satu
dashboard tanpa GitHub atau spreadsheet. `[B]` vendor database (K-8) · `[C]` paket database.
**Delegasi:** Opus (alur status, skema, layar) · Sonnet (implementasi) · Haiku (data uji).

- [ ] P5.1 Tiket servis + tahapan (diterima, dicek, dikerjakan, uji, siap diambil) dan
  `/cek-pesanan` sungguhan: cari satu tiket dengan kode + 4 digit akhir nomor WA, tanpa data
  pribadi terbuka. Modul pertama karena fokus bisnis jasa.
- [ ] P5.2 Pesanan (dari WhatsApp/Tokopedia dicatat admin): daftar, detail, perubahan status,
  catatan internal, cetak nota.
- [ ] P5.3 Penawaran tersimpan di server: kode acak, kedaluwarsa, status
  dikirim/dilihat/disetujui; menggantikan `/admin/quotes` lokal.
- [ ] P5.4 Katalog paket di database: komponen, total jual, riwayat perubahan harga;
  menggantikan `/admin/pricing` lokal (lanjutan P2.3).
- [ ] P5.5 Pelanggan: data minimal (nama, WA), riwayat, ekspor dan hapus atas permintaan
  (UU PDP).
- [ ] P5.6 Konten: banner promo, FAQ, jam buka, harga jasa (saat pemilik siap), tanpa deploy.
- [ ] P5.7 Toko-sinkron di admin: hasil run, produk ditandai, sembunyikan produk.
- [ ] P5.8 CS: ringkasan topik anonim dan tombol matikan bot.
- [x] P5.8a CS web memakai Claude Haiku lewat Anthropic API (SDK resmi), 9Router jadi cadangan
  (`docs/CS_AI.md`). Aktif setelah pemilik mengisi `ANTHROPIC_API_KEY` di Vercel.
- [ ] P5.9 Garansi digital per pesanan + cek garansi publik dengan kode.
- [ ] P5.10 Log audit dapat dilihat pemilik (siapa, apa, kapan, sebelum/sesudah).

**Quality Gate:** QG-W · QG-B · E2E Playwright login admin + 2FA + satu alur tiket ·
tidak ada enumerasi kode di `/cek-pesanan` · QG-A pada layar admin.

### P6 — Akun pelanggan (opsional, setelah P5)

> Saat ini tidak ada login pelanggan, dan itu disengaja: pesanan lewat WhatsApp/Tokopedia.
> Dibuat hanya bila pemilik melihat kebutuhan nyata (K-14).

- [ ] P6.1 Login tanpa kata sandi (kode OTP lewat WA atau email). `[B]` `[C]` (biaya OTP)
- [ ] P6.2 Riwayat pesanan, status servis, dan kartu garansi milik pelanggan.
- [ ] P6.3 Hapus akun dan unduh data sendiri (wajib juga untuk aplikasi di store).

**Quality Gate:** QG-W · QG-A · E2E login OTP · kebijakan privasi diperbarui.

---

## E. WEB + APLIKASI HP (React Native / Expo)

Tujuan: satu backend, satu kontrak data, satu sumber media; tidak ada kerja dua kali.

```text
repo (web tetap di root agar sinkron harian & Vercel tidak berubah)
├── src/                      # Next.js web (sekarang)
├── packages/contracts/       # skema validasi + tipe DTO publik + format galat
├── packages/media/           # mediaUrl(), daftar rasio slot, tipe ImageAsset
└── apps/mobile/              # Expo (expo-router, expo-image)
```

| Lapisan | Dibagi | Catatan |
|---|---|---|
| API | `/api/v1/*` dari Next.js | Paginasi kursor, ETag, format galat seragam, versi minimum app |
| Tipe & validasi | `packages/contracts` | DTO publik tanpa harga part/delta; dipakai server, web, app |
| Media | `ImageAsset { src, width, height, alt, blurDataURL, kind }` | Web: `next/image`; app: `expo-image` dengan placeholder yang sama; base URL dari env |
| Auth | Admin: cookie sesi (web saja). Pelanggan (bila perlu): token akses pendek + refresh, disimpan aman di perangkat | Tanpa kunci statis di bundle app |
| Desain | Token warna/tipografi/radius dari `globals.css` diekspor ke `packages/contracts/tokens` | Sama-sama v2 |

> Audit 2026-12-04: belum ada `packages/` maupun `apps/mobile`. Jembatan sementara = PWA
> (V4-PWA, sudah tayang). M1–M3 dimulai setelah P2; akun Play Store dan Apple berbayar `[C]`.

- [ ] M0.1 `[B]` Uji pasang PWA di Android dan iPhone asli (Tambahkan ke layar utama, halaman
  offline, video dan 3D).
- [ ] M0.2 `[A]` Ikon dan layar pembuka PWA dicek di Lighthouse/Playwright; tombol pasang
  tidak mengganggu satu aksi oranye per layar.
- [ ] M0.3 Web Push status servis (setelah P5.1, opt-in, bisa berhenti).

### M1 — Kontrak bersama
**Delegasi:** Opus (kontrak) · Sonnet.
- [ ] M1.1 npm workspaces tanpa memindahkan web dari root.
- [ ] M1.2 `packages/contracts`: DTO paket/produk/jasa + `ImageAsset`; web memakainya lebih dulu.
- [ ] M1.3 Endpoint katalog `/api/v1` (paket, produk Toko, jasa) dari data yang sama dengan web.
**Quality Gate:** QG-W · QG-B pada JSON API · test kontrak.

### M2 — Aplikasi Expo MVP (visual-first)
**Delegasi:** Opus (navigasi & layar) · Sonnet (implementasi) · Haiku (aset ikon/splash).
- [ ] M2.1 Beranda bento, katalog paket, Toko grid 1:1, detail dengan galeri swipe + zoom.
- [ ] M2.2 Keranjang → WhatsApp / pesanan (mengikuti P3 bila sudah ada).
- [ ] M2.3 Status servis & garansi (setelah P3.4).
**Quality Gate:** QG-M · QG-B pada bundle app · gambar dari `packages/media`.

### M3 — Rilis store
- [ ] M3.1 Uji tertutup Play Store dan TestFlight; kebijakan privasi mencakup app.
- [ ] M3.2 Notifikasi status pesanan (opsional), scan QR garansi (opsional).
**Quality Gate:** QG-M · lolos review store.

---

## F. SCALE-UP & OPTIMASI (setelah Go-Live visual)

- [ ] S1 AVIF + lebar `srcset` disetel per slot setelah kuota terukur (K-2).
- [ ] S2 Foto Toko & galeri keluar dari git ke object storage dengan nama ber-hash;
  `products.json` menyimpan URL media.
- [ ] S3 Sinkron galeri hingga 5 foto per produk dari katalog toko sendiri
  (`docs/ASSET_PLAN.md` §4.4), resolusi master 1.000–1.200 px.
- [x] S4 Open Graph per paket/produk memakai foto asli langsung (paket sudah, produk Toko dilengkapi 2026-12-03); tanpa gambar buatan.
- [x] S5 (pergeseran beranda sudah diperbaiki 2026-12-03, lihat CHANGELOG) Anggaran performa di CI: langkah Lighthouse terpasang di `ci.yml` dan belum memblokir (`continue-on-error`). Lari pertama di mesin GitHub: beranda CLS 0,069 dan transfer 1307 KB (di PC 0,004 dan 691 KB), konsultasi LCP 3848 ms; selisih ini perlu ditelusuri sebelum langkahnya dijadikan pemblokir.
- [x] S6 SEO gambar: `image` di JSON-LD Product memakai foto asli; sitemap memuat gambar paket dan produk Toko.
- [ ] S7 Header tier paket (B-03), teknisi (E-02), tekstur chapter gelap (G-02).

---

## H. Backlog hasil audit 2026-12-04 (belum ada atau belum tuntas)

Diurutkan menurut prioritas. `[A]` sekarang tanpa pemilik · `[B]` menunggu keputusan/data
pemilik · `[C]` butuh biaya atau akun baru. Item yang sudah punya ID di bagian lain hanya dirujuk.

### H0 — Kebersihan & mutu (prioritas 1)

**Tujuan:** setiap PR diuji otomatis seperti di PC; tidak ada utang yang membuat regresi lolos.
**Delegasi:** Sonnet · review Opus.

- [ ] H0.1 `[A]` Pembaruan dependensi otomatis untuk npm dan GitHub Actions (menuntaskan
  P1.1).
- [ ] H0.2 `[A]` Selidiki selisih Lighthouse PC vs CI (CLS, transfer, kontras a11y; S5), lalu
  jadikan langkah Lighthouse pemblokir.
- [ ] H0.3 `[A]` Jalankan uji Playwright `tests/visual` (cuplikan inti, 390 dan 1440) di CI
  sebagai pemblokir; screenshot hanya artefak CI.
- [ ] H0.4 `[A]` Ukur ulang VCR semua route dan lampirkan baseline vs sekarang (V7.1).
- [ ] H0.5 `[A]` Perbarui `DESIGN.md` dan `UI_FIGCRAFT_SKILL.md` ke pola V3 (galeri, video
  hero, 3D, transisi; V7.3) agar agen berikutnya tidak memakai aturan v2.
- [ ] H0.6 `[B]` Rapikan data part contoh yang dipakai alat admin; pindahkan ke database di
  P2.10.

**Quality Gate:** QG-W · CI merah bila Playwright atau Lighthouse gagal.

### H1 — Dashboard admin tanpa database (prioritas 2)

**Tujuan:** `/admin` benar-benar berguna sekarang, memakai data yang sudah ada di repo
(sinkron Toko, media, katalog), tanpa menyimpan data pelanggan.
**Delegasi:** Opus (layar & navigasi) · Sonnet (implementasi).

- [ ] H1.1 `[A]` Kerangka admin bersama: navigasi (Ringkasan, Sinkron Toko, Kesehatan konten,
  Penawaran, Harga paket), pemeriksaan sesi di layout, gaya V3, nyaman di HP.
- [ ] H1.2 `[A]` Halaman Sinkron Toko (baca saja): waktu run terakhir, jumlah produk
  tampil/tersembunyi, banner kedaluwarsa, produk yang ditandai.
- [ ] H1.3 `[A]` Halaman Kesehatan konten: paket tanpa foto asli, produk tanpa deskripsi,
  slot media kosong, jasa tanpa harga; tautan ke halaman publiknya.
- [ ] H1.4 `[A]` Penawaran memakai harga nyata: total paket dari sinkron Tokopedia, produk Toko
  harga eceran, jasa "tanya harga"; tanpa harga part contoh; cetak/PDF lewat gaya cetak.
  Tetap tersimpan di browser sampai P5.3.
- [ ] H1.5 `[B]` Nasib `/admin/pricing` (kalkulator margin dengan harga part contoh):
  pensiunkan sekarang atau biarkan sampai P5.4 (K-17).

**Quality Gate:** QG-W · QG-B · Playwright: tanpa sesi semua halaman admin dialihkan ke login;
`check:price` tidak menemukan harga part di halaman publik.

### L — Legal & kepercayaan (prioritas 3)

**Delegasi:** Opus (copy dari draf) · Sonnet (halaman, footer, sitemap).

- [ ] L1 `[B]` Halaman "Cara pesan & anti-penipuan": pesan hanya lewat nomor WA resmi dan
  toko Tokopedia resmi; tanpa nomor rekening sampai K-10. Butuh pemilik membaca teks.
- [ ] L2 `[B]` Kebijakan privasi versi awal (data yang dikumpulkan lewat WA, chat CS, dan
  formulir; pihak ketiga; kontak), sesuai UU PDP. Butuh jawaban bagian kosong di draf.
- [ ] L3 `[B]` Syarat layanan serta Garansi & retur (hanya garansi yang dikonfirmasi pemilik);
  bagian yang belum dijawab tidak tayang.
- [ ] L4 `[A]` Setelah L1–L3 disetujui: tautan di footer, keranjang, form booking; masuk
  sitemap; uji klaim Playwright.
- [ ] L5 `[B]` Identitas usaha (nama usaha, NIB bila ada) untuk PMSE; cek kewajiban PSE.

**Quality Gate:** QG-W · QG-V · teks sama dengan versi yang disetujui pemilik.

### H2 — 3D, video, dan uji lintas perangkat (prioritas 4)

**Delegasi:** Sonnet · review Opus (rancangan di luar repo: 3D kelas atas dan V5).

- [ ] 3D-1 `[A]` Uji Playwright WebKit dan Firefox untuk hero video, Bedah PC, Isi paket,
  transisi 3D, menu engsel, kedalaman gulir (catatan "Safari/Firefox belum diuji" di C0).
- [ ] 3D-2 `[B]` Uji di HP asli Android dan iPhone (M0.1 sekaligus).
- [ ] 3D-3 `[A]` Versi pra-render untuk HP lemah dan gulir "rakit" bertahap tanpa membajak
  gulir (tahap 3 rancangan 3D kelas atas).
- [ ] 3D-4 `[B]` Putar 360 derajat dari foto asli 6 unit (setelah sesi foto K-3).
- [ ] 3D-5 `[B]` Slider sebelum/sesudah Deep Cleaning dan rapi kabel, hanya foto asli.
- [ ] 3D-6 Tahap servis disorot di model 3D pada `/cek-pesanan` (setelah P5.1).
- [ ] 3D-7 `[B]` `[C]` Render Blender untuk still/video hero (tahap 4, butuh izin dan waktu render).

**Quality Gate:** anggaran 3D (chunk ≤ 180 KB gzip, < 100 mesh, 1 kanvas aktif, INP < 200 ms)
· poster tampil saat WebGL tidak ada atau gerak dikurangi.

### H3 — Analitik & pemantauan (prioritas 5)

- [ ] H3.1 `[B]` `[C]` Statistik kunjungan dan kecepatan lapangan tanpa cookie (mis. analitik
  bawaan hosting); cek biaya paket hosting dulu (K-15). Kalimat privasi disesuaikan (L2).
- [ ] H3.2 `[A]` (setelah H3.1) Hitung klik tombol WhatsApp dan Tokopedia per halaman sebagai
  ukuran konversi, tanpa data pribadi.
- [ ] H3.3 `[C]` Pelacakan galat produksi (server dan browser) dengan data pribadi disaring.
- [ ] H3.4 `[C]` Pemantau uptime eksternal dengan notifikasi ke pemilik (wajib bila repo
  dijadikan privat, K-12).

### H4 — SEO lanjutan (prioritas 6)

- [ ] H4.1 `[B]` Search Console (item C0) lalu perbaiki galat cakupan yang muncul.
- [ ] H4.2 `[B]` Google Business Profile dengan foto gerai asli, jam buka, tautan situs.
- [ ] H4.3 `[A]` Uji Rich Results untuk Product, Service, FAQPage, ComputerStore; perbaiki
  peringatan.
- [ ] H4.4 `[B]` Lookbook `/galeri` (V6) setelah ada foto hasil rakitan berizin (K-4).

### H5 — CS dan operasional (prioritas 7)

- [ ] H5.1 `[B]` `[C]` CS AI tidak bergantung PC toko (layanan cloud dengan batas belanja,
  9router cadangan) (K-16).
- [ ] H5.2 `[B]` Pengerasan perantara CS sesuai rencana keamanan di luar repo (izin pemilik).
- [ ] H5.3 `[B]` SOP verifikasi pembayaran dan penanganan penipuan (dokumen internal, bukan repo).

---

## G. Keputusan pemilik

| # | Keputusan | Rekomendasi |
|---|---|---|
| K-1 | DESIGN.md §1.5 membatasi ikon hanya untuk tombol/navigasi/status; visual-first butuh baris ikon fitur | **Disetujui 2026-11-28:** ikon garis monokrom 14–16 px, tanpa kotak/lingkaran latar |
| K-2 | Paket Vercel & kuota optimasi gambar; aktifkan AVIF? | Cek dashboard Usage dulu; thumbnail Toko `unoptimized`, optimizer untuk foto besar |
| K-3 | Jadwal sesi foto: 6 paket, bengkel, proses QC, (opsional) teknisi | Satu sesi setengah hari sebelum V1/V2 |
| K-4 | Izin pelanggan untuk lookbook | Formulir izin sederhana via WhatsApp; tanpa wajah/nama bila tidak diizinkan |
| K-5 | Sinkron menyimpan foto lebih besar/galeri (menambah ukuran repo) | Tunda sampai media storage (S2) siap |
| K-6 | Nama route lookbook (`/galeri` atau `/hasil-rakitan`) | `/galeri` |
| K-7 | Banner promo pengganti yang kedaluwarsa | Kirim banner 2:1 terbaru dari toko |
| K-8 | Vendor database/auth/storage untuk P2 | Satu vendor Postgres + auth + storage di region Singapura |
| K-9 | Aplikasi HP: langsung Expo atau PWA sebagai jembatan | Expo setelah M1 (API v1) siap; PWA opsional bila butuh cepat |
| K-10 | Nomor rekening transfer resmi | Rekening atas nama usaha, hanya dicantumkan di `/cara-bayar` |
| K-11 | Ilustrasi AI untuk latar/kategori | Boleh sebagai cadangan, diberi label `ilu-`; prioritas foto sendiri |
| K-12 | Repo GitHub tetap publik atau privat | Pertimbangkan privat sebelum data operasional masuk; pindahkan uptime ke layanan eksternal lebih dulu |
| K-13 | Siapa saja admin dan perannya | Daftar nama + peran sebelum P2.6; tidak ada akun bersama |
| K-14 | Perlu akun pelanggan? | Belum; tunggu P5 berjalan dan ada pelanggan berulang |
| K-15 | Analitik tanpa cookie | Pasang bila paket hosting tidak menambah biaya |
| K-16 | CS AI pindah ke cloud | Ya sebelum promosi, dengan batas belanja bulanan |
| K-17 | Alat Harga paket admin (harga part contoh) | Sembunyikan sampai katalog pindah ke database (P5.4) |
| K-18 | Bentuk usaha dan NIB | Menentukan legal (L5), payment gateway (P4), dan akun Apple organisasi |
| K-19 | Harga jasa | Ditunda pemilik 2026-12-04; isi lewat formulir saat siap |

---

## Ringkasan progres

Per 2026-12-04 (setelah audit kode).

| Bagian | Item | Selesai |
|---|---|---|
| A. Rekam jejak (Fase 1–12) | 33 | 33 |
| C0. Pilar V3 "Bengkel hangat" | 51 | 45 |
| C. Pilar V (MVP visual) | 37 | 19 |
| D. Fondasi platform (P1–P6) | 35 | 3 |
| E. Web + aplikasi HP (M0–M3) | 11 | 0 |
| F. Scale-up | 7 | 3 |
| H. Backlog audit 2026-12-04 | 34 | 0 |

## Pemandu jenis PC di /paket-rakitan (2026-12-12)

Rancangan: `Claude outputs/rancangan-paket-pc-4-jenis.md`.

- [x] PR-A `[A]` Jenis PC otomatis + timpaan admin (data, migrasi 0005, form dan daftar admin).
- [x] PR-B `[A]` Halaman publik: pilih jenis, isi budget, rekomendasi (gabungan paket dan PC Toko).
- [ ] PR-C `[A]` Admin: timpa jenis listing Toko, matriks jenis x budget.
- [ ] Pemilik: lengkapi paket (Gold, Platinum, 1 paket office) dan cek beda spek i7-12700F dan i7-14700KF.
