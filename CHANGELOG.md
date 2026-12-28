# Changelog

Semua perubahan penting KSS Komputer dicatat di sini. Format mengikuti
[Keep a Changelog 1.1.0](https://keepachangelog.com/id-ID/1.1.0/) dan
[Semantic Versioning 2.0.0](https://semver.org/lang/id/).

<!--
ATURAN UNTUK SEMUA AGENT (baca sebelum menulis entri)
1. Tulis di bagian [Unreleased] pada commit/PR yang sama dengan perubahannya.
2. Kategori, urutan tetap: Added, Changed, Fixed, Removed, Security, Docs/Infra.
   Hapus kategori kosong. Jangan membuat kategori baru.
3. Satu baris per perubahan, bahasa Indonesia, kalimat aktif, sentence case,
   akhiri dengan nomor PR bila ada, mis. "(#14)". Jangan menyalin pesan commit mentah.
4. Fokus dampak bagi pengguna/pemilik, bukan nama file. Nama file hanya bila perlu.
5. Security: tulis hanya celah yang SUDAH diperbaiki, secara umum. Jangan tulis celah
   yang belum diperbaiki, hostname/port/nama secret, token, harga modal, atau data pribadi.
6. Jangan menulis harga satuan part atau selisih upgrade sebagai contoh.
7. Rilis: pindahkan isi [Unreleased] ke "## [x.y.z] - YYYY-MM-DD" hanya saat pemilik
   menyetujui rilis dan tag git dibuat. Pra-1.0: fitur = minor, perbaikan = patch.
-->

> **Catatan rekonstruksi.** Repo belum punya tag git maupun rilis resmi;
> `package.json` tetap `0.1.0`. Nomor 0.1.0â€“0.7.0 di bawah adalah **rekonstruksi**
> dari `git log` per 2026-11-28, dikelompokkan per tonggak kerja, dan tidak
> mewakili tag yang pernah dibuat. Tanggal = tanggal commit terakhir dalam kelompok.

## [Unreleased]

### Added
- Sinkron Toko membandingkan bagian "Spesifikasi" di deskripsi listing dengan spesifikasi tetap tiap paket (CPU, RAM, SSD, VGA); perbedaan masuk laporan PR dan notifikasi tanpa memblokir terbit dan tanpa menimpa spesifikasi. Deskripsi listing paket ikut diambil di run ringan.
- Paket Gold (Core Ultra 7 265K, RTX 3050 6GB, 16GB DDR5) dan Paket Platinum (Core i9-14900K, RX 9060 XT 16GB, 32GB DDR4) di halaman Paket PC, harga mengikuti listing Toko; grid daftar paket mendukung 5 kolom.

### Changed
- 'Alternatif dekat' di HP tampil 2 kolom: bingkai foto persegi dan teks kartu lebar mengecil di bawah layar sm, sehingga kartu lebih rapat.

### Fixed
- Spesifikasi PC Kantor Core i5-14400 mengikuti listing Tokopedia terbaru (SSD Team MP44L 500GB PCIe 4.0, casing PowerUP Coral Z1, keyboard dan mouse Fantech Go KM101), terdeteksi oleh pemeriksaan spesifikasi paket.
- Sinkron Toko, tambalan ketahanan: run paksa yang gagal tidak lagi membuat slot berikutnya melewatinya; unduhan gambar yang ditolak (403/429) tidak lagi membatalkan sinkron harga; satu halaman deskripsi yang galat hanya melewatkan produk itu; baris dengan URL tidak lazim ditolak sebagai baris, bukan membatalkan seluruh run di validator; pemeriksaan spesifikasi memakai teks listing asli, bukan teks yang ditulis ulang model.
- Sinkron Toko: listing paket (Silver, Gold, Platinum) didahulukan saat mengambil deskripsi (maks 5 dari 10 halaman per run), sehingga pemeriksaan spesifikasi paket tidak menunggu antrean ratusan produk; halaman tanpa deskripsi dicatat sudah diperiksa; laporan menyebut paket yang belum bisa dibaca beserta alasannya.
- Pengambil deskripsi tidak lagi menyimpan deskripsi halaman sebelumnya untuk produk yang salah bila navigasi gagal, menyimpan hasil per produk, dan memakai kode keluar 5 bila struktur halaman berubah. Blokir saat mengambil deskripsi tidak lagi membatalkan sinkron harga: run tetap terbit dan permintaan lain hari itu dihentikan.
- Sinkron Tokopedia lebih tahan: menunggu daftar produk muncul (tidak lagi menggulir cepat ke footer), memuat ulang halaman kosong hingga 2 kali, jeda antar-muat 4-8 detik, jeda dingin setelah 3 gagal beruntun lalu berhenti (exit 3) bila tetap gagal, dan putaran ulang etalase gagal di akhir run.
- Scraper mengulang 'Semua produk' sekali dari awal (jeda 60 detik) bila belum lengkap, sebelum run dibatalkan.
- Sinkron kini mengunduh foto listing yang dipakai paket toko walau belum tampil (rating 0), agar paket baru seperti Gold dan Platinum punya foto dari katalog.
- Batas waktu scraper dalam sinkron naik dari 20 ke 60 menit, karena jeda yang lebih sabar membuat run penuh lebih lama (run penuh terpotong di etalase ke-46).
- Sinkron boleh 'lanjut sebagian': hingga 3 etalase gagal dibaca memakai keanggotaan lama tanpa menaikkan hitungan produk hilang; lebih dari itu run dibatalkan. Opsi uji baru: `--limit-etalase N`.

### Changed
- Hasil rekomendasi di /paket-rakitan memakai potongan foto unit PC (bukan spanduk templat Tokopedia) untuk 177 listing Toko; 26 spanduk yang tak cocok dipotong (all-in-one, mini PC bertabel) tetap utuh. Skrip: scripts/media/unit-photos.mjs; hasil di public/images/unit.

### Changed
- Kartu PC di /paket-rakitan dipercantik: border hangat yang berubah saat hover/fokus, zoom foto 1,055x (juga saat fokus keyboard dan pada kartu jenis), alas foto berlapis, tombol 'Lihat detail' dengan panah dan umpan balik hover, judul berubah warna saat hover; mati pada gerak dikurangi.

### Changed
- Halaman /paket-rakitan dirapikan: tombol dan teks 'Rakit custom' dihapus; kartu produk Toko di hasil memakai bingkai 4:3 dengan foto maks 300px (tidak lagi dibentangkan 1:1); 'Semua paket KSS' memakai kartu pertama 2 kolom + kartu persegi agar baris penuh; foto PC Kantor diganti potongan unit tanpa teks; pesan WA hasil jadi konsultasi.

### Changed (redesign marketplace WP8: halaman pendukung)
- Tentang kami: bila foto toko belum diunggah (D9), hero menampilkan foto unit paket asli, bukan ilustrasi 3D yang sama dengan halaman Paket.
- Cek pesanan: ilustrasi berulang dan garis PCB diganti pratinjau tahapan servis (diterima, dicek, dikerjakan, diuji, siap diambil) dan letak kode servis; isian 4 digit memakai angka tabular, bukan mono.
- Footer: baris "Pesan lewat" dengan tombol WhatsApp admin dan Tokopedia (hijau).

### Changed (tab hasil rekomendasi)

- Hasil rekomendasi kini punya tab di atas: Paling pas (1 kartu besar + 2 alternatif), Di bawah budget (hingga 6), dan Di atas budget (hingga 3); tab menempel saat digulir dan bisa dipakai dengan keyboard. Jumlah kartu diatur 1/2/3/4/6 agar setiap baris penuh.
- Tombol budget cepat di bawah penggeser dihapus.

### Added (penggeser budget)

- Budget di halaman Paket PC kini bisa digeser dengan penggeser, selain diketik atau memakai tombol cepat. Rentang penggeser menyesuaikan jenis PC dan tersinkron dengan kolom ketik.

### Added (paket PC kantor)

- Paket baru "PC Kantor Core i5-14400" (grafis bawaan, SSD 512GB) agar jenis PC office punya paket KSS sendiri. Spesifikasi disalin dari bagian Spesifikasi listing Tokopedia.

### Changed (pemandu jenis PC, tahap 2: halaman Paket PC)

- Halaman /paket-rakitan kini dimulai dari pilihan 4 jenis (PC office, gaming, desain, AI), lalu budget, lalu rekomendasi: paling pas, pilihan lain di bawah budget, dan sedikit di atas budget (maks 115%, tanpa menulis selisih).
- Rekomendasi menggabungkan paket KSS (diutamakan) dan PC siap pakai dari etalase PC Toko; budget terlalu kecil menampilkan pilihan terdekat dan tombol WhatsApp.
- Hasil tersimpan di URL (`?jenis=gaming&budget=8jt`) sehingga bisa dibagikan; daftar semua paket tetap ada di bagian bawah.
- Filter chip budget dan urutan lama dihapus.

### Added (pemandu jenis PC, tahap 1: data dan admin)

- Setiap paket PC kini punya jenis (office, gaming, desain, AI) yang dihitung otomatis dari CPU, VGA, dan RAM; satu paket boleh punya beberapa jenis.
- Admin â€º Paket: bagian "Jenis PC" menampilkan hasil otomatis dan bisa diatur manual; daftar paket menampilkan jenis dan tag "Tanpa jenis".
- Kolom baru `use_cases` pada timpaan paket (migrasi `0005`, tanpa mengubah data lama).

### Added (diagnostik scraper Toko)
- `collect-store.mjs` berhenti membuang galat baca respons, mencatat nama operasi, status, dan galat tiap respons GraphQL, lalu menyimpan bukti (visibilityState, frame render, judul, tangkapan layar) ke `scripts/sync/.out/empty/` saat daftar produk kosong. Mode `--diagnose`: 2 muat halaman saja, bukti di `.out/diagnose/`, tanpa snapshot. Halaman dibawa ke depan sebelum scroll.

### Changed (jadwal sinkron Toko)
- `run-daily.ps1` melewati run bila sinkron hari ini (WIB) sudah sukses dan menulis baris mulai/selesai ke log. Baru `scripts/sync/setup-task.ps1`: tugas harian 10:17 dengan susulan 14:17 dan saat login (+15 menit), jalan walau terlewat atau di baterai, batas 3 jam, satu instans.

### Changed (sinkron Toko memakai Antigravity)
- Perapi deskripsi sinkron memakai agy (utama) dengan cadangan 9router (`scripts/sync/lib/ai-penyedia.mjs`), maksimal 20 panggilan per run, hooks tanpa alat, percakapan dihapus per id, dilewati bila kuota < 3%; laporan PR menampilkan "AI deskripsi". Cek pasca-merge kini ke kssgo.com.

### Added (CS web lewat Antigravity)
- Penyedia CS `agy`: `/api/cs` memanggil gerbang lokal `scripts/cs-agy-gateway.mjs` (127.0.0.1:20131, tanpa paket tambahan) yang menjalankan Antigravity CLI. Bila agy gagal, lambat (20 dtk), kuota Gemini < 3%, penuh (2 bersamaan), atau melewati 400 panggilan/hari, gerbang meneruskan ke 9router; bila gerbang mati, route memanggil 9router langsung. 3 gagal beruntun mengistirahatkan agy 10 menit.
- Keamanan gerbang: agy berjalan di folder di luar repo dengan hooks yang menolak semua alat (digandakan dari templat `scripts/agy/hooks.json`, agy tidak dipakai bila isinya berubah); teks pelanggan dibersihkan dari pembatas palsu; percakapan agy dihapus per id begitu selesai; log tanpa isi chat.
- Pemasangan sekali di PC toko: `scripts/agy/pasang-gerbang.ps1` (tugas "KSS CS Agy Gateway" saat login akun, hidup lagi bila berhenti, plus `CS_AGY_GATEWAY_URL` dan `CS_AI_PROVIDER` di env server).
- Saklar tanpa restart: `scripts/agy/KEMBALI-KE-9ROUTER.bat` dan `PAKAI-ANTIGRAVITY.bat`. `/api/health` menambah `checks.csAi` (`agy`, `cadangan`, `lain`, `mati`). Env baru: `CS_AGY_GATEWAY_URL`, `CS_AI_PROVIDER=agy` (tidak pernah aktif di Vercel).

### Added (admin Pesanan)
- Kolom cari kode pesanan (potongan kode, tanpa membedakan huruf besar/kecil); bisa digabung dengan saringan status dan paginasi.

### Changed (redesign marketplace WP7: tabel admin dan pemilih media)
- Daftar Pesanan dan Servis memakai tabel data: kepala kolom di desktop (kode, pelanggan, tanggal, status, total/tahap), baris bertumpuk di HP, chip status bergeser horizontal, paginasi dengan jumlah "1â€“30 dari N".
- Pemilih media: kolom cari (teks alternatif/nama file) dan saklar "Hanya yang pas" untuk gambar dengan rasio sesuai tempatnya.

### Changed (redesign marketplace WP6: admin shell dan dasbor)
- Dasbor admin dibuka dengan kotak "Perlu tindakan": pesanan menunggu ongkir, bukti bayar perlu dicek, pesanan siap diproses, servis baru, menunggu persetujuan, dan siap diambil; tiap baris menuju daftar terfilter.
- Menu admin ditata ulang (Penjualan, Katalog, Konten, Pengaturan); Tim memakai ikon `UserCog` agar tidak sama dengan Pelanggan.
- Tab bawah admin HP (D8): Dasbor, Pesanan, Servis, Media, Lainnya.
- Judul halaman admin memakai font isi (Plus Jakarta Sans).

### Changed (redesign marketplace WP5: halaman daftar)
- Toko desktop: sidebar filter kiri (jenis dan semua etalase, etalase aktif ditandai ink); grid kanan 4â€“5 kolom.
- Urutan memakai menu pil `SortMenu` (popover, panah dan Esc) menggantikan dropdown bawaan browser.
- Chip filter aktif (kata cari, jenis, etalase) dengan tombol hapus di atas hasil.
- Header Jasa dan Paket PC lebih pendek agar produk lebih cepat terlihat; hero 3D tetap hanya di Beranda (D11).

### Changed (redesign marketplace WP4: halaman detail)
- Detail produk Toko 3 kolom di desktop: foto, info (nama `text-h1-product`, harga besar, stok, baris info pembelian berikon), kotak beli lengket (keranjang, Tokopedia, WhatsApp). Di HP urutannya foto, harga, nama.
- Deskripsi produk memakai accordion bergaya (chevron), terbuka secara bawaan.
- Detail paket: foto unit di panggung terang tanpa bingkai PCB (tetap tidak diperbesar melebihi ukuran asli), nama dan harga memakai skala baru.

### Changed (redesign marketplace WP3: header dan navigasi)
- Header gaya marketplace (D4): logo kiri, kolom cari lebar (membuka pencarian cepat, Ctrl+K), aksi di kanan; baris kategori desktop (Jasa & servis, Toko, Paket PC, Konsultasi, Tentang kami) dengan garis bawah ink saat aktif.
- Tombol CS selalu tampil (WhatsApp bila CS mati) agar lebar header stabil; hamburger HP dihapus karena menu lain ada di tab bawah.
- Tab bawah HP: indikator aktif ink; disembunyikan saat halaman punya bar beli dan bar turun ke dasar layar (D5).

### Changed (redesign marketplace WP2: kartu dan grid)
- Kartu produk Toko gaya marketplace: seluruh kartu jadi tautan ke detail, foto 1:1 selebar kartu, radius 12px, border lembut, bayangan halus saat hover (D3, D6, D7).
- Tombol Tokopedia penuh di kartu grid diganti tautan ringkas berwarna Tokopedia (tidak terpotong di HP); tombol penuh tetap di halaman detail.
- Kartu paket tanpa bingkai gelap bermotif PCB: foto unit di latar terang sebesar mungkin, badge "PC siap pakai" dan "Unggulan" (pengganti bingkai orange).
- Grid Toko 2/3/4/5 kolom (6 saat lebar), kerangka kartu `CardSkeleton` saat memuat.

### Changed (redesign marketplace WP1: tipografi)
- Huruf isi dan harga diganti Plus Jakarta Sans (angka tabular terverifikasi); Geist Mono kini hanya untuk kode pesanan/servis/invoice (`kss-code`).
- Skala tipe baru (HP 390 â†’ desktop 1440): judul display/bab 700 dengan tracking dilonggarkan, token baru `text-h1-product`, `text-card-name`, `text-price-xl`, `text-price`, `text-price-sm`.
- Komponen `Price`: "Rp" tidak lagi redup; token warna `price`, `rating`, `line-soft`, `surface`, bayangan `shadow-hover`.
- DESIGN.md Â§3 diperbarui sesuai keputusan pemilik D1â€“D2.

### Added (admin: ukuran gambar)
- Setiap tombol ganti gambar di admin menampilkan ukuran ideal tempatnya (piksel + rasio + catatan potongan), dari `src/lib/media/specs.ts`: hero desktop/HP, banner, jasa, paket, slot, Tentang kami, dan gambar bagikan (SEO).
- Pustaka media menampilkan ukuran tiap gambar dengan tanda "Pas"/"Rasio beda"; unggah baru memberi tahu ukuran berkas, rasio yang tidak cocok, atau gambar yang terlalu kecil.
- Editor hero menampilkan ukuran dan format video slide (video belum bisa diunggah dari admin).

### Added (hosting sendiri di PC toko)
- `MEDIA_DIR`: foto unggahan disimpan di folder disk saat memakai Postgres sendiri (tanpa Vercel Blob); `/api/media/[...key]` menyajikannya bila penyimpanan disk aktif.
- `TRUSTED_PROXY=cloudflare`: IP pengunjung untuk batas percobaan diambil dari `cf-connecting-ip`; semua rute memakai `src/lib/client-ip.ts`.
- `update.ps1` meminta hak administrator, menghentikan server sebelum `npm ci`, dan melewati `npm ci` bila `package-lock.json` tidak berubah (modul native terkunci oleh server yang berjalan).
- `ADMIN_2FA=optional`: kewajiban 2FA pemilik/staf bisa ditunda atas keputusan pemilik; 2FA tetap bisa dipasang kapan saja di `/admin/keamanan`.
- Skrip Windows `scripts/selfhost/` (jalan otomatis dan nyala ulang, update, cadangan harian `pg_dump` + foto, cron pembayaran, pendaftaran Task Scheduler) dan panduan `docs/SELF_HOSTING.md`.
- Perbaikan cadangan: alamat database kini terbaca oleh `pg_dump`, dan `--no-password` mencegah tugas latar menunggu sandi.

### Added (CS memakai Claude)
- Penyedia CS `anthropic` lewat SDK resmi `@anthropic-ai/sdk` (`src/lib/cs-anthropic.ts`): aktif bila `ANTHROPIC_API_KEY` ada dan `CS_AI_PROVIDER` bukan `9router`; model `CS_AI_MODEL`, default `claude-haiku-5-5`. Stream `messages.stream` (`max_tokens` 4096, effort `low`), hanya `text_delta` diteruskan dalam format SSE yang sama, refusal dijawab dengan arahan WhatsApp, galat SDK bertipe dipetakan ke jawaban lama tanpa detail, stream dibatalkan saat klien memutus. Jalur 9Router tetap utuh.
- Kesehatan CS untuk Claude memakai `models.retrieve` (tanpa memanggil model berbayar, timeout 4 detik); bentuk `/api/health` tidak berubah.
- Dokumentasi `docs/CS_AI.md`; tes `cs-anthropic.test.ts` dengan SDK di-mock.

### Added (payment gateway, WP C4)
- Adaptor Midtrans (Snap, tanda tangan SHA512, peta `transaction_status`/`fraud_status`) dan Xendit (Invoice berisi VA/QRIS/e-wallet, token `x-callback-token`) sebagai modul murni di `src/lib/payments/{midtrans,xendit}.ts` di belakang antarmuka `GatewayAdapter` (buat transaksi, verifikasi webhook, status langsung). HTTP lewat `fetch` suntikan. Hanya aktif bila env lengkap (`MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_ENV`; `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN`); tanpa env tidak tampil di checkout dan webhook-nya 404.
- Webhook `POST /api/payments/webhook/[provider]`: perbandingan timing-safe, idempoten lewat `payment_events`, nominal dan penyedia dicocokkan, status mundur diabaikan, batas 240/menit/IP dan 64 KB, isi tidak dicatat, audit untuk kejadian janggal. Lunas memakai jalur yang sama dengan verifikasi manual (pesanan `paid`, invoice lunas).
- Rekonsiliasi: cron `GET /api/cron/payments` (Bearer `CRON_SECRET`, timing-safe; `vercel.json` harian) menanyakan status ke penyedia, menutup pembayaran lewat batas, lalu mengakhiri pesanan kedaluwarsa. Halaman `/admin/pembayaran/rekonsiliasi` menampilkan status gateway, pembayaran menunggu, dan kejadian tidak cocok (nominal beda, lunas terlambat, refund luar), plus tombol jalankan sekarang.
- Checkout menampilkan metode gateway hanya bila aktif; halaman kembali `/bayar/status/[id]` read-only dari database. Admin Pengaturan menampilkan status gateway (nama env yang kurang, tanpa nilai).
- Repositori pembayaran: `attachCharge`, `listOpenGateway`, `listFlaggedEvents`. Tanpa migrasi baru (memakai `payment_events` dan kolom `redirect_url` yang sudah ada).
- Dokumentasi `docs/PAYMENT_GATEWAY.md` (env, go-live, uji sandbox). Tes dengan kunci palsu: `payments-gateway.test.ts`, `payments-cron.test.ts`.
### Added (penawaran server, WP D2)
- Admin > Penawaran (/admin/penawaran): daftar dengan saringan status, buat penawaran, dan detail. Baris bisa berupa paket (nama dan total saja), produk Toko (harga eceran dari data sinkron), jasa (harga jasa), rakitan custom (total dan daftar komponen tanpa harga satuan), atau Biaya lain dengan harga yang diketik admin. Harga katalog dihitung ulang di server; harga dari browser diabaikan.
- Siklus penawaran: draf, terkirim, dilihat, disetujui, kedaluwarsa, ditolak, dicabut. Masa berlaku 1 sampai 60 hari; terkirim atau dilihat yang lewat masa berlaku otomatis kedaluwarsa. Tombol Kirim lewat WhatsApp memakai templat baru di Pesan WhatsApp (`quoteSend`), tanpa pengiriman otomatis.
- Tautan publik `/penawaran/[kode]` (kode acak `PNW-XXXX-XXXX`, tidak diindeks, tanpa referrer): memuat nama depan, 4 digit akhir WA, baris dan total. Tombol Setujui mengubahnya jadi pesanan bersumber `quote` (perlu masuk akun pelanggan bila akun aktif, idempoten: persetujuan ulang memberi pesanan yang sama) dan tombol Tolak. Draf, dicabut, kode salah, dan mode penyimpanan off memberi 404.
- Migrasi `0004_penawaran_server`: kolom `phone_wa_last4`, `notes`, `order_code`, `sent_at`, `decided_at`; status lama `open` menjadi `sent`.

### Security (penawaran server, WP D2)
- Daftar komponen rakitan custom ditolak bila memuat teks berbentuk harga (Rp, 1.500.000, 500rb, 1,5jt, 700k, kata harga) di Server Action dan repo. `npm run check:price` kini juga memastikan kode penawaran publik tidak mengimpor data harga part atau katalog internal.
- Nomor WA penawaran tersimpan terenkripsi; hanya pemilik dan staf yang bisa membukanya. Aksi publik dibatasi 10 per kode dan 30 per IP per jam.

### Changed (penawaran server, WP D2)
- `/penawaran` tanpa kode tetap dialihkan ke Konsultasi; pengalihan lama `/penawaran/:kode*` dihapus. `/admin/quotes` kini dialihkan ke `/admin/penawaran`.

### Docs/Infra (contoh pesanan)
- Menambah `npm run db:seed:order`: pelanggan contoh, satu pesanan produk Toko nyata, lunas lewat simulator dan invoice otomatis, khusus database lokal.

### Added (pesan dan jasa, WP B6)
- Pesan WhatsApp terpusat di `/admin/konten/pesan-wa`: sembilan templat dengan placeholder `{layanan}`, `{produk}`, `{tautan}`, `{kode}` (wajib dan boleh dicek per pesan), pratinjau berisi contoh rekaan. Dipakai semua tombol WhatsApp publik: panel CS, halaman Jasa dan detail jasa, detail produk Toko, detail pesanan akun, Cek pesanan, Lupa sandi, dan pesan awal slide hero. Pesan terstruktur keranjang dan konsultasi tetap dari kode.
- Editor jasa (`/admin/katalog/jasa/[slug]`) kini mengisi "yang termasuk", "yang tidak termasuk", dan langkah kerja (maksimal 8); tampil di tab Rincian dan Proses halaman jasa. Kosong berarti teks umum seperti sebelumnya.
- Blok beranda Info toko dan Alur pengerjaan bisa diedit (`/admin/konten/blok-beranda`): ikon, judul, keterangan, gambar slot; alamat dan jam tetap mengikuti Kontak. Urutan dan tampil-sembunyi lewat Susunan beranda.
- Pemetaan slot gambar di `/admin/media/slot`: ganti gambar bawaan situs (hero, jasa, alur) dari pustaka tanpa deploy; slot tanpa isian tetap memakai gambar bawaan.
- Nama status pesanan dan tahap tracking servis bisa diubah di `/admin/konten/status` (warna dan urutan tetap). Dipakai di akun, Cek pesanan, admin pesanan dan servis, serta pesan WhatsApp status servis ke pelanggan.
- Semua isian baru memakai pola draf, pratinjau, terbit, dan riwayat; nilai awal sama dengan teks yang tampil sebelumnya, dan mode penyimpanan off tetap read-only.
### Added (spesifikasi paket, WP B7)
- Admin bisa mengubah daftar komponen paket rakitan (jenis, label, nama; tambah, hapus, urutkan) di /admin/katalog/paket/[slug] dengan pratinjau langsung. Tersimpan sebagai timpaan (kolom specs, migrasi 0003); tanpa timpaan isi tetap dari berkas. Baris yang memuat harga ditolak di klien, Server Action, dan repo; data tersimpan dibersihkan ke tiga field saat tayang, jadi DTO publik tetap hanya membawa total paket.

### Added (CMS rapi dan halaman teks, WP B4 dan B5)
- Admin bisa mengubah footer (deskripsi, tautan, distributor, teks garansi, pembayaran), akun sosial di Kontak, halaman Tentang kami (judul, kalimat pembuka, gambar, cerita opsional, standar, area, tim), dan judul/deskripsi/gambar pratinjau tautan (OG) enam halaman utama. Semua memakai draf, pratinjau, terbit, dan riwayat; nilai awalnya sama dengan tampilan sebelumnya dan produksi mode off tampil seperti biasa.
- Halaman kebijakan Syarat, Privasi, Garansi, dan Retur di `/kebijakan/...` yang ditulis dan diterbitkan sendiri oleh pemilik. Tidak ada teks hukum bawaan: selama isinya kosong halaman menyatakan belum terbit (tidak diindeks), dan tautan footer serta peta situs baru muncul setelah terbit.
- Jam toko pada data terstruktur pencarian kini dibaca dari jam buka di Kontak (pola "Senin - Sabtu, 09:00 - 18:00 WIB"), dan akun sosial masuk ke `sameAs`.

### Changed (CMS rapi, WP B4)
- Halaman akun saat belum aktif dan halaman lupa sandi memakai nomor WhatsApp dan tautan Tokopedia dari Kontak, bukan nilai tetap di kode.
- `/akun/syarat` mengarah ke halaman kebijakan begitu Syarat atau Privasi terbit.

### Removed (CMS rapi, WP B4)
- Alat Harga paket dan Penawaran di admin dihapus dari menu dan dasbor; keduanya hanya menyimpan di browser dengan data part contoh. Alamat lamanya dialihkan ke dasbor. Penggantinya adalah Penawaran tersimpan di server (WP D2).

### Added (tiket servis, WP D1)
- Tiket servis nyata: admin atau teknisi membuat tiket di meja (Admin > Servis), memajukan tahap (Diterima, Diagnosis, Menunggu persetujuan, Dikerjakan, Pengujian, Siap diambil, Selesai, atau Dibatalkan), menulis catatan untuk pelanggan dan catatan internal, lalu membuka pesan WhatsApp siap kirim berisi kode dan tahap terbaru (tidak ada pengiriman otomatis).
- Cek pesanan kini mencari tiket asli dengan kode servis `SRV-XXXX-XXXX` dan 4 digit akhir nomor WhatsApp; hasilnya hanya nama tersamar, perangkat, estimasi biaya, tahap, dan catatan untuk pelanggan.
- Booking di halaman detail jasa ikut tersimpan sebagai tiket (bila penyimpanan aktif) dan menampilkan kodenya; pesan WhatsApp tetap terbuka seperti sebelumnya. Booking saat masuk akun otomatis tertaut ke akun.
- Halaman akun `/akun/servis` menampilkan tiket yang tertaut ke akun beserta linimasanya.
- Admin > Pelanggan kini memuat daftar akun dengan pencarian nama; teknisi dan peran baca hanya melihat nama dan 4 digit akhir nomor, kontak lengkap hanya untuk pemilik dan staf.

### Security (tiket servis, WP D1)
- Kode atau 4 digit yang salah memberi galat yang sama; percobaan dibatasi 5 per kode per 15 menit dan 20 per alamat IP per 10 menit. Respons publik tidak memuat nomor, nama utuh, catatan internal, atau id akun.
- Nomor pelanggan di tiket tersimpan terenkripsi; hanya pemilik dan staf yang bisa membukanya. Tiket tidak otomatis tertaut ke akun berdasarkan nomor (nomor akun belum diverifikasi); admin harus mencentangnya sendiri. Hapus akun mengosongkan nama dan nomor di tiketnya.

### Removed (tiket servis, WP D1)
- Data pelacakan contoh (TRK-KSS-001 sampai 003, termasuk teks "Pembayaran via BCA confirmed") dihapus dari kode dan halaman publik. Saat penyimpanan belum aktif, Cek pesanan menjelaskan bahwa pelacakan online belum aktif dan mengarahkan ke WhatsApp.

### Added (tim admin, peran, dan 2FA, WP D3)
- Halaman Tim (pemilik): undang anggota dengan peran Pemilik, Staf, Teknisi, atau Pembaca lewat tautan sandi sekali pakai (72 jam), ubah peran, nonaktifkan atau aktifkan, cabut sesi, buat tautan atur ulang sandi, dan reset 2FA anggota.
- Verifikasi dua langkah TOTP (RFC 6238, toleransi satu langkah) dengan 8 kode cadangan sekali pakai. Wajib bagi pemilik dan staf di mode Postgres; opsional di mode lokal. Halaman Keamanan akun untuk mendaftar, membuat kode cadangan baru, mematikan 2FA, dan mencabut sesi sendiri.
- Log audit untuk pemilik dengan filter pelaku, objek, dan awalan aksi, serta nama pelaku.
- Migrasi 0002: kolom 2FA di pengguna dan penanda sesi menunggu kode.

### Security (tim admin, WP D3)
- Rahasia TOTP disimpan terenkripsi AES-256-GCM (DATA_ENCRYPTION_KEY; mode lokal memakai kunci dev yang ditolak di produksi), kode cadangan hanya sebagai hash, dan satu kode TOTP tidak bisa dipakai dua kali.
- Sandi benar pada akun ber-2FA hanya menghasilkan sesi sementara 5 menit yang tidak membuka halaman admin sampai kode benar; percobaan kode dibatasi di database.
- Batas percobaan masuk ditambah per email dan semuanya tersimpan di database, bukan memori satu instance (mode off tetap seperti sebelumnya).
- Pemilik aktif terakhir tidak bisa dinonaktifkan atau diturunkan. Peran wajib 2FA yang belum mendaftar diarahkan ke Keamanan akun.


### Added (invoice, WP C3)
- Invoice bernomor `INV/KSS/tahun/bulan/urut` terbit otomatis saat pesanan lunas, bisa dilihat pelanggan dari halaman pesanan, lalu dicetak atau disimpan sebagai PDF ukuran A4; nominalnya total pesanan tanpa kode unik dan isinya tidak berubah setelah terbit.
- Admin mendapat daftar invoice, tombol terbit manual, pembatalan dengan alasan, serta tautan publik yang bisa dikirim lewat WhatsApp dan dicabut kapan saja.
- Pemilik mengisi nama dan alamat penjual, NPWP, catatan kaki, dan jatuh tempo di Pengaturan; semua kosong sampai diisi.

### Security (invoice, WP C3)
- Tautan invoice publik memakai token acak (hanya hash disimpan), tidak diindeks, tidak menampilkan nomor telepon pembeli, dan ikut dicabut saat akun pelanggan dihapus.
### Changed (Jasa, detail jasa, Tentang kami, Konsultasi, dan Cek pesanan V4)
- Halaman Jasa memakai hero bergambar, bento layanan dengan dua jasa unggulan besar, tiga langkah booking bergambar, dan FAQ.
- Detail jasa menampilkan gambar besar dan panel harga, durasi, serta garansi komponen, dengan tab Rincian, Proses, dan FAQ; di HP formulir booking kini muncul sebagai laci bawah.
- Tentang kami dipimpin gambar, pita angka, dan kartu standar kerja berilustrasi.
- Konsultasi mendapat kepala halaman bergambar; pertanyaan, rekomendasi, dan pesan WhatsApp tidak berubah.
- Cek pesanan (masih data contoh) memakai formulir besar dan linimasa tahap; kolom 4 digit nomor WhatsApp ditampilkan tetapi belum aktif.

### Added (WP C2: keranjang, checkout, pesanan)
- Satu keranjang untuk produk Toko, paket (satu baris total paket), dan jasa yang harganya sudah diisi; isi keranjang lama dipindahkan otomatis. Jasa tanpa harga tetap lewat booking atau WhatsApp.
- Checkout di situs (ambil di toko atau dikirim) dengan harga dihitung ulang di server; pesanan kirim menunggu ongkir dari admin; batas bayar 24 jam.
- Pembayaran transfer bank dengan nominal berkode unik dan unggah bukti; simulator untuk uji coba, tidak pernah aktif di produksi.
- Admin: daftar dan detail pesanan, ongkir, ubah status, catatan internal, antrean bukti transfer, serta pengisian rekening oleh pemilik. Transfer bank baru ditawarkan setelah rekening diisi.
- Tanpa penyimpanan (produksi saat ini) pemesanan tetap lewat WhatsApp dan Tokopedia seperti sebelumnya.

### Security (WP C2)
- Pesanan dan bukti bayar hanya terbaca pemiliknya dan admin yang berhak; bukti disimpan di luar pustaka media publik dan dikodekan ulang tanpa metadata.

### Added (WP C1: akun pelanggan)
- Pelanggan bisa daftar (nomor WhatsApp, email opsional), masuk, keluar, melihat riwayat pesanan, mengunduh datanya, dan menghapus akun. Aktif di mode `local` dan `demo`; tanpa penyimpanan halaman `/akun` menampilkan "Akun segera hadir" dan tombol akun disembunyikan.
- Lupa sandi: tautan sekali pakai lewat email bila `RESEND_API_KEY` dan `EMAIL_FROM` diisi; tanpa itu pelanggan diarahkan ke admin, yang membuat tautan atur sandi di `/admin/pelanggan`.
- Di mode `postgres` akun baru terbuka bila `CUSTOMER_ACCOUNTS=on`, setelah Syarat dan Kebijakan Privasi terbit. Halaman Syarat masih penampung tanpa isi hukum.

### Security (WP C1)
- Akses akun diputuskan di server pada setiap halaman dan aksi, pesanan hanya terbaca pemiliknya, percobaan dibatasi, dan mengganti sandi mencabut semua sesi serta tautan lain.

### Added (WP B3: CMS lengkap)
- Pemilik bisa mengubah kontak, FAQ, judul bagian, dan susunan Beranda (urut dan sembunyikan; hero tetap di atas) dari admin dengan draf, pratinjau, terbitkan, dan riwayat.
- Admin Katalog: teks, gambar, biaya jasa (kosong berarti "tanya harga"), aktif, dan urutan jasa; teks, foto asli, unggulan, sembunyi, urutan, dan harga total manual (tercatat di audit) untuk paket. Tersimpan langsung tayang.

### Changed (WP B3)
- Situs dan chat CS membaca kontak, FAQ, jasa, dan paket dari isi admin; tanpa perubahan atau tanpa penyimpanan tampilannya sama seperti sebelumnya.

### Added (WP B2: admin konten)
- Admin baru yang nyaman di HP: menu samping di desktop, tab bawah di HP, dan dasbor dengan kartu bergambar.
- Pemilik bisa mengubah slide hero (gambar, gambar HP, judul, teks, tombol, urutan, jadwal), banner promo Beranda dan Toko, serta pita pengumuman: simpan draf, pratinjau di situs, terbitkan, dan kembalikan versi lama.
- Pustaka media dengan unggah seret-lepas; metadata foto dibuang, teks alternatif wajib, dan gambar buatan AI otomatis berlabel "Ilustrasi". Di mode `postgres` unggah aktif bila `BLOB_READ_WRITE_TOKEN` diisi.
- Tanpa penyimpanan (mode `off`) editor hanya bisa dibaca dan menjelaskan alasannya.

### Changed (WP B2)
- Beranda dan Toko membaca konten yang diterbitkan; tanpa perubahan dari admin tampilannya sama seperti sebelumnya. Jadwal slide dan banner diperiksa tiap jam.
- Nilai awal hero dan banner kini satu sumber.

### Changed (Paket, detail paket, Toko, dan produk Toko V4)
- Halaman paket dibuka gambar lebar berlabel ilustrasi, dan kartu paket memakai panggung gelap berfoto unit asli.
- Detail paket menjadi dua kolom: galeri (foto bisa diperbesar, tab "Isi paket 3D") dan panel total harga lengket, dengan tab Spesifikasi, Termasuk, dan FAQ.
- Toko menampilkan banner di atas (desktop), rak etalase berfoto produk, kisi empat kolom, dan filter berupa laci bawah di HP.
- Halaman produk memakai foto besar yang bisa diperbesar, panel harga dan stok dengan tombol "Tambah ke keranjang", serta bilah beli di HP.

### Changed (Beranda V4 "Bengkel hangat, berani")
- Beranda dirombak: hero dengan judul besar dan tab pil (di HP gambar di atas, teks di bawah), baris info toko, bento jasa bergambar, tiga paket PC, bab 3D gelap, empat langkah bergambar dengan pita angka, rak etalase bergambar dengan banner toko, dan penutup gelap. Hero video otomatis dan Bedah PC dipertahankan.
- Judul bab bernomor, motif jalur PCB, dan gerak masuk halus yang mati saat pengunjung mengurangi gerak.
- Paket PC pindah dari bagian Toko ke bab sendiri; rak jasa geser diganti bento dengan tautan ke semua layanan.

### Added (komponen dasar V4)
- Komponen bersama untuk bento, kartu bergambar, kepala bab, pita angka, bar beli HP, dialog, laci bawah, pemberitahuan, label status, dan keadaan kosong.

### Docs/Infra (rencana platform lengkap)
- Rencana membangun admin CMS (banner, hero, teks, media), akun pelanggan, checkout dengan pembayaran, invoice otomatis, admin operasional, dan perombakan visual V4 disusun di `docs/PLATFORM_PLAN.md` sebagai 14 work package berurutan; ROADMAP mendapat bagian "Prioritas aktif".

### Added (WP B1: lapisan data, mode penyimpanan, akun admin)
- Lapisan data baru (Drizzle + Postgres/PGlite) dengan empat mode: `postgres` (ada `DATABASE_URL`), `demo` (preview dengan `STORAGE_MODE=demo`), `local` (dev dan tes, data di `.data/`), dan `off` (produksi tanpa env baru). Mode `off` berperilaku seperti sebelumnya, termasuk login admin lama.
- Di luar mode `off`, admin masuk dengan akun per orang (email + sandi, sesi yang bisa dicabut); pemilik pertama diklaim dengan `ADMIN_PASSWORD` atau dibuat lewat `npm run admin:create`. Halaman harga dan penawaran hanya untuk peran owner/staff.
- Skrip `db:generate`, `db:migrate`, `db:seed` (ditolak di produksi), `db:reset`, `admin:create`; `prebuild` menjalankan migrasi hanya bila `DATABASE_URL` ada. Env baru (semua opsional): `DATABASE_URL`, `STORAGE_MODE`, `DATA_ENCRYPTION_KEY`.
- `/api/health` melaporkan mode penyimpanan. Skema lama `prisma/` (tidak pernah terpasang) dihapus.
### Docs/Infra (audit roadmap)
- ROADMAP dicocokkan ulang dengan kode: ringkasan status untuk pemilik, centang yang keliru dikoreksi, dan semua rancangan yang belum tuntas (admin, database, akun pelanggan, legal, analitik, 3D, aplikasi HP) masuk sebagai item berlabel prioritas.

### Fixed (halaman Toko lebih cepat tampil)
- Foto pertama di halaman Toko kini dimuat dengan prioritas, tidak ditunda, sehingga konten utama muncul lebih cepat di HP.

### Added (video hero rakit dan rawat)
- Ketiga slide hero beranda kini bervideo: slide rakit PC dan perawatan mendapat video ilustrasi 8 detik (HP dan desktop) beserta gambar barunya; slide yang tampil lagi memutar videonya dari awal. Gambar rakit baru juga tampil di halaman Tentang Kami.

### Changed (hero otomatis tanpa tombol)
- Hero beranda kini memutar video langsung dan berganti slide sesuai waktu, tanpa tombol jeda/putar untuk pengunjung biasa. Memilih slide sendiri hanya memindahkan slide (sebelumnya menghentikan putar otomatis dan video). Pengunjung dengan gerak dikurangi tetap mendapat gambar diam dan tombol "Putar video". Keputusan pemilik; DESIGN.md dicatat.

### Changed (diagnosa Lighthouse)
- Skrip Lighthouse kini mencetak elemen dan penjelasan untuk audit aksesibilitas yang gagal (di CI kontras warna gagal, di PC tidak), supaya sumbernya bisa ditelusuri.

### Fixed (pergeseran tata letak beranda)
- Beranda kadang bergeser (CLS 0,069) bila navbar tiba lebih lambat dari konten, terutama pada akses pertama setelah server menyala. Fallback Suspense navbar kini setinggi navbar asli (57/89/97 px), dengan tes yang menjaga angkanya. Skrip Lighthouse kini mencetak penyebab pergeseran dan audit aksesibilitas yang gagal, dan anggaran transfer disesuaikan dengan video hero.

### Added (anggaran performa)
- Langkah Lighthouse di CI (job `verify`) menjalankan anggaran yang sama di setiap PR; sementara belum memblokir.
- `npm run perf:lighthouse` mengukur 5 halaman dengan profil HP (performa, aksesibilitas, LCP, CLS, TBT, ukuran transfer) dan gagal bila melewati anggaran. Hasil lokal: skor 0,93â€“1,00, a11y 1,00. Menambah devDependency `lighthouse` dan `chrome-launcher`.

### Removed (kelas dark:)
- 232 pemakaian kelas `dark:` dihapus dari 11 berkas karena kelas `.dark` tidak pernah dipasang, sehingga tidak ada perubahan tampilan. Judul di alat admin dibuat sentence case.

### Changed (SEO gambar)
- Halaman produk Toko kini punya judul, deskripsi, alt gambar, dan kartu Twitter besar sendiri saat dibagikan; sitemap memuat gambar paket dan produk Toko.

### Changed (alat admin)
- Halaman Harga paket dan Penawaran kini memuat catatan menonjol bahwa harga part adalah data contoh, bukan harga Tokopedia, supaya tidak terkirim ke pelanggan sebelum dicocokkan.

### Changed (filter dan skeleton)
- Filter budget di `/paket-rakitan` kini berupa chip yang bisa digeser mendatar di HP (tinggi sentuh 44px, tanpa overflow halaman); urutan tetap berupa pilihan.
- Skeleton `/toko` mengikuti kisi dan susunan kartu produk asli (foto persegi, judul, harga, tombol), tanpa gradient.

### Added (ringkasan admin)
- Halaman `/admin` berisi ringkasan: umur sinkron Toko, kesehatan CS AI (diperiksa dengan pesan uji), jumlah paket, jasa, produk, dan etalase, serta pintu ke alat Harga dan Penawaran. Setelah login, admin kini masuk ke halaman ini.

### Security (izin CI)
- Workflow CI kini dibatasi hanya membaca isi repo (`contents: read`); deploy tetap memakai token Vercel sendiri.

### Docs/Infra (peringatan CS di Uptime)
- Workflow Uptime kini juga gagal, dan membuka isu `[uptime]`, bila `/api/health` melaporkan CS AI `not_answering` atau `unreachable`, sehingga kerusakan CS tidak lagi luput dari pemantauan.

### Fixed (health check CS)
- `/api/health` kini mencoba satu permintaan chat nyata ke CS AI, tidak hanya melihat daftar model. Status `cs` menjadi `not_answering` bila 9Router hidup tetapi model CS gagal menjawab; sebelumnya tetap `ok`.

### Added (tombol putar video di beranda)
- Pengunjung yang mengaktifkan pengaturan kurangi gerak kini melihat tombol "Putar video" di slide servis. Video tidak berputar atau diunduh sebelum tombol ditekan; tombol tidak tampil saat hemat data, jaringan lambat, atau perangkat lemah.

### Changed (video beranda dari model 3D)
- Video dan gambar pembuka slide servis di beranda diganti dengan ilustrasi 3D: PC berputar pelan, komponennya lepas bergantian, lalu terpasang kembali (12 detik, berulang), dari model yang sama dengan bagian "Bedah PC".
- Video desktop kini 1600x894 (sebelumnya 1280x714). Video tampilan HP lebih besar, sekitar 630 KB (sebelumnya 190 KB), masih dalam anggaran; tetap tidak diunduh saat hemat data, jaringan lambat, atau gerak dikurangi.

### Changed (model PC 3D baru)
- Model ilustrasi dibangun ulang dari kode dengan casing krem, tepi membulat, kipas berbilah lengkung,
  pendingin menara bersirip, kartu grafis dua kipas, dan kabel per helai. Tanpa berkas model, merek, atau teks.
- Pencahayaan studio baru, sorotan oranye per komponen, dan kamera yang selalu memuat seluruh bagian.
- Empat gambar cadangan dirender berkualitas tinggi dari model yang sama
  (`node scripts/capture-3d-poster.mjs`, tidak perlu menjalankan situs).
- Batas uji performa 3D disesuaikan: di bawah 100 mesh dan 150.000 segitiga.

### Fixed (hero di tablet tegak)
- Pada layar 768â€“1023 px posisi tegak, gambar/video hero mengisi bagian atas dan teks berada di bawahnya,
  sehingga judul dan tombol tidak lagi menimpa PC dan alat ukur.

### Changed (pemesanan hanya lewat WhatsApp admin atau Tokopedia)
- Petunjuk transfer ke rekening dihapus dari halaman paket, keranjang, dan pesan WhatsApp otomatis; admin memberi tahu cara pembayaran.
- Setiap barang di keranjang punya tautan ke halaman produknya di Tokopedia.
- Payment gateway ditunda.

### Added (video ilustrasi di tampilan layar lebar)
- Slide servis di beranda memakai klip ilustrasi 12 detik pada layar lebar: kamera bergerak mengelilingi PC lalu kembali. Tetap berlabel "Ilustrasi"; gambar diam dipakai saat gerak dikurangi, hemat data, atau jaringan lambat.

### Changed (enam PC siap pakai, semuanya berfoto)
- Paket Gold dan Platinum (belum punya foto) diganti empat PC dari listing toko: i5-12400F + GTX 1660 Super, i7-12700F + RX 7600, i7-14700KF + RTX 5060 Ti, dan i9-14900K + RTX 5070. Bronze dan Silver tetap.
- Foto dipotong ke unit PC saja dari foto listing.

### Removed (angka dan janji tanpa sumber)
- Semua harga layanan jasa contoh, termasuk biaya tambahan di rincian layanan dan tulisan "gratis". Situs menampilkan "Tanya harga lewat WhatsApp" sampai daftar harga toko diisi; chat CS tidak menyebut harga jasa.
- Halaman surat penawaran contoh (/penawaran); alamat lama diarahkan ke /konsultasi.

### Changed (paket rakitan sesuai Tokopedia)
- Enam paket contoh diganti empat paket yang dijual di toko: Bronze, Silver, Gold, dan Platinum. Spesifikasi disalin dari listing; harga total dibaca dari data sinkron harian. Sinkron tidak memperbarui spesifikasi.
- Detail paket kini berisi tabel spesifikasi. Pilihan upgrade, perkiraan FPS, estimasi daya, dan garansi per komponen dihapus karena tidak punya sumber.
- Daftar paket hanya memakai filter budget dan urutan. Rekomendasi konsultasi diurutkan menurut kedekatan budget.
- Foto Bronze dan Silver dipotong dari foto listing; Gold dan Platinum memakai gambar cadangan berlabel "Foto belum tersedia".
- Alamat enam paket lama diarahkan ke /paket-rakitan. Rak Toko di Beranda menampilkan 4 paket dan 14 produk.

### Added (video ilustrasi di Beranda)

- Di HP, kipas pada gambar slide servis kini berputar: video pendek tanpa suara berlabel "Ilustrasi" (187 KB). Video baru dimuat setelah halaman selesai, ikut berhenti saat tombol jeda ditekan atau slide berganti, dan tidak diunduh saat gerak dikurangi, hemat data, perangkat lemah, atau jaringan 2G/3G.

### Added (kedalaman saat digulir)

- Kartu layanan, paket, dan produk masuk dari sedikit miring saat digulir (CSS saja; guliran tetap asli dan tinggi halaman tidak berubah). Kartu terangkat saat diarahkan kursor. Perangkat lemah dan gerak dikurangi tetap diam.

### Added (menu 3D)

- Menu "Lainnya", menu atas di HP, dan menu desktop membuka seperti engsel (CSS saja, paling lama 0,2 detik). Perangkat lemah hanya memudar; gerak dikurangi tanpa animasi. Menutup tetap instan.

### Fixed (transisi 3D)

- Halaman lama kembali mundur dan berputar saat berpindah; sebelumnya aturan pembersih bayangan kartu membuatnya hanya memudar.

### Added (transisi 3D)

- Perpindahan halaman terasa berkedalaman (maju, mundur, dan pindah tab berbeda), paling lama 0,38 detik, dengan CSS dan View Transitions tanpa pustaka baru.
- Perangkat lemah atau hemat data hanya memudar; gerak dikurangi berpindah instan.
- Kartu tanpa pasangan di halaman tujuan tidak lagi membayang di atas halaman baru.

### Added (PWA)

- Situs bisa dipasang di HP: manifest diperbarui, ikon maskable, dan pintasan Jasa, Toko, Konsultasi.
- Saat tidak ada internet tampil halaman pemberitahuan berisi nomor WhatsApp. Halaman, harga, dan katalog sengaja tidak disimpan agar tidak tampil data lama.

### Changed (pengerasan tahap 1)

- Header keamanan dasar untuk semua halaman dan lapis pemeriksaan tambahan pada area admin.
- Status situs di pemeriksaan kesehatan tidak lagi bergantung pada chat CS; keadaan chat tetap dilaporkan di `checks.cs`.
- Modul sisi server ditandai khusus server; data contoh pelacakan dikirim tanpa nomor WhatsApp.
- Total paket dan selisih upgrade ikut menghitung jumlah komponen. Harga yang tampil tidak berubah.

### Fixed (sisa tinjauan)

- "Layanan terkait" di detail jasa selalu berisi tiga layanan.
- Berkas gambar bawaan kerangka yang tidak dipakai dihapus; checklist roadmap disesuaikan.

### Added (transisi halaman)

- Gambar kartu layanan dan paket bergerak ke halaman detail saat dibuka. Kepala halaman dan menu bawah diam. Animasi mati bila gerak dikurangi; browser tanpa dukungan berpindah seperti biasa.

### Changed (model 3D)

- Model PC diperhalus: sudut tumpul, penutup ruang power supply, baja satin, dan bayangan kontak. Kamera mendekat ke bagian yang dikerjakan pada tab Cleaning dan Upgrade; bagian hanya terurai penuh pada tab Rakit.
- Di HP, model berada di antara tab dan teks tab. Geometri digabung agar model tetap di bawah 60 mesh dan 40.000 segitiga (diuji otomatis).

### Changed (detail paket)

- Bagian "Isi paket" dengan model ilustrasi 3D: bagian yang dipilih disorot, juga saat baris "Ubah spesifikasi" dihover atau difokus. Tanpa harga per bagian.
- Foto unit diberi bingkai lebih besar tanpa diperbesar melebihi ukuran aslinya.
- Deskripsi dan sorotan enam paket dibuat faktual; klaim berlebihan dihapus. Komponen dan harga tidak berubah.
- Nama distributor hanya tampil bila datanya ada (isian bawaan dihapus).

### Fixed (jawaban CS)

- Instruksi CS tidak lagi memakai atau mengizinkan kata "resmi"/"official" untuk garansi, distributor, produk, dan toko.
- CS tidak menjanjikan dan tidak menyangkal garansi toko, garansi pengerjaan, tukar baru, atau faktur pajak; pertanyaannya diarahkan ke WhatsApp.

### Changed (bahasa dan judul Beranda)

- Beranda punya satu judul halaman yang tetap: "Servis, rakit & upgrade PC di Mangga Dua"; judul slide menjadi subjudul. Judul tab dan metadata berbagi tidak berubah.
- Label berbahasa Inggris diganti: "PC Builder" menjadi "Bengkel PC", deskripsi footer tidak lagi memakai "System integrator", lencana "Best Value" menjadi "Hemat", dan "GRATIS" menjadi "Gratis". Nama layanan tetap.
### Changed (tampilan HP lebih ringkas)

- Beranda di HP: tiga angka dalam satu baris, alur kerja menjadi rak geser, Toko menampilkan 2 paket dan 6 produk, serta jarak antar bagian dan bagian konsultasi diperkecil (tinggi sekitar 9.100 px menjadi di bawah 7.000 px pada lebar 390 px).
- Toko di HP: kepala halaman diringkas sehingga barang terlihat di layar pertama; banner promo pindah ke bawah deretan pertama.
- Kartu produk di semua halaman memakai satu tombol Tokopedia dan satu ikon keranjang setinggi 44 px. Footer di HP disusun dua kolom.
- Teks "Penawaran resmi" di ajakan konsultasi Beranda menjadi "Penawaran".
### Changed (halaman konsultasi)

- `/konsultasi` memakai gaya V3: langkah pertama berupa tiga kartu bergambar, pilihan berupa tombol besar, tombol budget cepat di atas penggeser, dan rekomendasi berupa kartu bergambar. Cara menghitung rekomendasi dan isi pesan WhatsApp tidak berubah.
- Teks rekomendasi servis tidak lagi menyatakan layanan dipilih berdasarkan keluhan serupa. Di HP, pertanyaan baru langsung terlihat setelah pindah langkah.

### Added (ilustrasi jasa)

- Enam layanan yang sebelumnya hanya berikon (tambah RAM, instal ulang OS, perbaikan hardware, instalasi warnet/kantor/lab, perawatan bulanan, konsultasi spesifikasi) kini memakai gambar ilustrasi buatan AI berlabel "Ilustrasi".

### Changed (halaman paket)

- `/paket-rakitan` memakai gaya V3: kepala halaman blok biru-abu, kartu foto 4:3 dengan nama, dua label, total paket, dan satu tombol. Tabel spesifikasi, perkiraan FPS, serta tombol pesan tetap ada di halaman detail; tautan "Ubah spesifikasi via WhatsApp" per kartu digantikan tombol "Rakit custom via WA" di kepala halaman.
- Di HP, baris filter tidak lagi menempel di atas layar. Data komponen paket tidak lagi dikirim ke halaman daftar.

### Removed (rating rata-rata dan email contoh)

- Angka rata-rata rating di kepala Toko dihapus agar tidak terbaca sebagai rating toko; rating per produk tetap tampil.
- Email contoh di footer disembunyikan sampai ada email resmi yang aktif.

### Fixed (rapikan tampilan data)

- Nama produk dan etalase dirapikan hanya di tampilan: awalan [Baru]/[New] dibuang dan tulisan serba kapital ditenangkan tanpa mengubah kode model, data, atau slug.
- Listing wadah penawaran rakitan tidak lagi tampil sebagai produk terlaris di Beranda.
- Detail produk menampilkan tanggal terakhir dicek di Tokopedia, bukan tanggal isi terakhir berubah.
- Jumlah di Toko menyebut produk dan paket terpisah; progres konsultasi menjadi empat langkah tanpa persen.
- Kata "resmi" dihapus dari keterangan garansi dan distributor; huruf mono tidak lagi dipakai untuk teks.

### Fixed (tombol CS)

- Tombol CS pindah dari posisi melayang ke kepala halaman, sehingga tidak lagi menutupi tombol beli, lanjut, atau tab di HP maupun desktop.
- Panel chat baru diunduh saat dibuka; gayanya disamakan dengan V3 dan statusnya ditulis "Asisten otomatis Â· 24 jam".

### Performance (halaman Toko)

- Halaman Toko hanya membawa 24 produk pertama; daftar lengkap (`/api/toko-index`, dirender saat build) baru diunduh saat mencari, mengubah urutan, atau memuat lebih banyak.
- Katalog menampilkan status memuat, pesan gagal, dan tombol coba lagi.
- Pengecek harga mengizinkan harga produk Toko di berkas data tersebut; larangan harga modal dan harga komponen tetap berlaku di sana.

### Performance (pencarian)

- Indeks pencarian dan kode jendela pencarian baru diunduh saat pencarian dibuka (`/api/search-index`, dirender saat build, tanpa harga). Data tertanam di Tentang kami turun dari sekitar 210 KB menjadi 47 KB sebelum kompresi.
- Pencarian menampilkan status memuat dan pesan bila daftar gagal dimuat.

### Changed (sinkron Toko)

- Lonjakan harga satu produk tidak lagi menahan sinkron; situs mengikuti harga Tokopedia. Pengaman untuk pengambilan data rusak (banyak produk hilang atau berubah sekaligus) tetap berlaku.

### Fixed (klaim garansi dan faktur)

- Janji garansi toko, garansi pengerjaan, tukar baru 7 hari, faktur pajak, dan alur klaim yang ditangani toko dihapus karena belum pasti.
- Garansi kini ditulis satu rumusan: mengikuti ketentuan distributor. Agen CS dilarang menjanjikan yang lain.
- Uji klaim diperluas untuk menjaga teks tersebut tidak muncul lagi.

### Fixed (jadwal dan pembayaran)

- Detail paket tidak lagi menjanjikan rakit Same-Day; jadwal selesai dikonfirmasi lewat WhatsApp. Same-Day hanya untuk servis ringan.
- Label BCA, Mandiri, QRIS, dan Shopee di footer diganti keterangan pembayaran dikonfirmasi lewat WhatsApp.

### Changed (detail paket dan Tentang kami)

- Detail paket bergaya V3: foto unit di awal, kartu total harga menempel, pilihan upgrade dan rincian bagian dilipat, bar pesan di HP.
- Kode SKU tidak lagi tampil di pilihan upgrade; label "100% Kompatibel" diganti "Dicek sebelum dirakit"; perkiraan FPS diberi keterangan.
- Tentang kami bergaya V3 dan dipimpin ilustrasi berlabel; tim dan area kerja dilipat.

### Changed (halaman jasa)

- Halaman Jasa dan detail jasa memakai tampilan V3 yang dipimpin gambar; cakupan pekerjaan dilipat.
- Model 3D dipakai ulang di detail jasa rakit, kabel, cleaning, dan upgrade.
- Di HP, detail jasa punya bar harga dan booking yang menempel di bawah.

### Fixed (aksesibilitas, judul, gaya)

- Tautan "Lewati ke konten", fokus yang tetap di dalam panel keranjang, dan halaman Cek pesanan yang tidak lagi bergeser saat dimuat.
- Judul dan deskripsi berfokus pada jasa; tiap halaman jasa punya gambar pratinjau tautan.
- Label di halaman dalam memakai sentence case dan huruf biasa; remah roti detail paket dan hitungan langkah konsultasi diseragamkan.

### Changed (klaim dan kontak)

- Klaim yang belum dipastikan pemilik dihapus atau dibuat netral: antistatik, pengalaman 8+ tahun, 2.500+ unit, rating 4.9, label toko resmi Tokopedia, gratis packing kayu, garansi 99 tahun, bebas biaya rakitan, dan merek thermal paste tertentu.
- Alamat diseragamkan menjadi Mangga Dua Orion Dusit Lt 1 No 8; email ditampilkan sebagai contoh tanpa tautan.
- Cek pesanan diberi tanda contoh, tidak diindeks, dan keluar dari sitemap.

### Fixed

- Alamat kanonis, sitemap, robots, dan data terstruktur memakai https://www.kssgo.com; alamat lama Vercel diarahkan ke sana.
- Pencarian menemukan layanan jasa serta nama bertanda hubung (misalnya "esports").
- Angka jumlah barang di ikon keranjang tidak lagi hilang setelah halaman dimuat ulang.
- Keranjang tidak lagi terbuka sendiri setelah muat ulang; panelnya diberi peran dialog dan fokus pindah ke tombol tutup.
- Tombol orange ganda dan tombol WhatsApp orange diganti warna ink; hijau non-Tokopedia di detail paket dan keranjang dibuat netral.

### Changed

- Tahap 7: bagian "Bedah PC" 3D di Beranda (Rakit, Cleaning, Upgrade) dengan model buatan kode berlabel ilustrasi. Pustaka three dimuat hanya saat bagian didekati; perangkat lemah, hemat data, gerak dikurangi, atau tanpa WebGL melihat gambar dari scene yang sama.
- Tahap 6: halaman Toko menjadi katalog gabungan paket dan produk dengan tab jenis, pencarian, urutan, dan kategori berbentuk tombol. Paket hanya menampilkan harga total.
- Menu komputer memakai dropdown Layanan dan Toko dengan logo di tengah; menu bawah HP menjadi Beranda, Jasa, Toko, Konsultasi, Lainnya. Pencarian global menemukan paket PC (tanpa harga).
- Beranda tahap 5: paket siap pakai dan produk terlaris digabung menjadi satu bagian Toko bergaya marketplace dengan pencarian dan tombol kategori. Bagian kategori, paket, dan terlaris lama dihapus. Paket hanya menampilkan harga total.
- Beranda tahap 4: banner konsultasi baru dan kisi tanya jawab bergambar; tautan menuju bagian tanya jawab di halaman Jasa.
- Beranda tahap 3: tambah pengantar jasa, rak geser 10 kartu layanan, serta ringkasan angka dan empat langkah kerja. Bagian "Kenapa KSS" dan empat kartu jasa lama diganti.
- Slide Servis tampil pertama dengan ilustrasi baru untuk komputer dan HP.
- Audit visual menggeser ke gambar yang belum dimuat di rak sebelum menilai gambar rusak.
- Terapkan gaya V3 "Bengkel hangat" tahap 1: kanvas krem, huruf judul Bricolage Grotesque, tombol dan menu pil, sudut lembut, footer bergelombang.
- Gelapkan teks abu di latar terang dan uji kontras warna secara otomatis.
- Ganti tampilan awal Beranda dengan carousel jasa tiga slide yang bisa dijeda, digeser, dan dipakai dengan keyboard; harga yang tampil hanya biaya jasa.

### Added

- Gambar kini punya placeholder buram dan cadangan berjenjang, sehingga foto yang gagal
  dimuat tidak lagi meninggalkan kotak kosong atau ikon rusak.
- Audit visual otomatis (`npm run audit:visual`) untuk porsi gambar, gambar rusak, foto
  pecah, dan dinding teks di layar HP dan desktop.
- Manifest media (`npm run media:build`) dan ukuran asli foto di data Toko.
- Beranda baru dominan gambar: hero dengan gambar besar, empat kartu kategori, kartu jasa
  bergambar, dan kartu konsultasi. Gambar buatan AI selalu berlabel "Ilustrasi".
- Daftar slot gambar (`slots.json`) dengan pemeriksaan `npm run media:check`, agar gambar
  bisa diganti dari satu tempat.

### Changed

- Beranda menampilkan tiga paket dan delapan produk terlaris sebagai kartu foto. Filter paket,
  form konsultasi, deretan pintasan, dan tombol keranjang di Beranda diganti tautan ke halaman
  masing-masing.
- Tabel perbandingan di Beranda dilipat dan bisa dibuka saat diperlukan.
- Tombol "CS 24 Jam" berwarna gelap agar tidak bersaing dengan aksi utama.
- Pengaturan optimasi gambar Next 16 dibatasi ke aset situs dan disimpan di cache 1 hari.
- Gambar utama tiap halaman dimuat lebih dulu.

### Docs/Infra

- Izinkan ikon garis monokrom 14â€“16 px tanpa latar untuk menjelaskan fitur/spesifikasi.
- Tambah aturan multi-agent (Opus/Sonnet/Haiku), arah desain visual-first dominan
  gambar, dan struktur kerja wajib (changelog, checklist roadmap, uji visual
  Playwright/Mobile MCP) ke `CLAUDE.md`.
- Susun ulang `ROADMAP.md` menjadi v4: rekam jejak Fase 1â€“12 dicocokkan dengan kode,
  audit visual per route, Pilar V redesign web visual-first (MVP Go-Live) dengan
  metode ukur rasio visual, fondasi platform, integrasi web + aplikasi HP (Expo),
  scale-up, dan keputusan pemilik.
- Tambah `docs/ASSET_PLAN.md`: inventaris gambar, aturan sumber, pipeline `next/image`,
  fallback, daftar kebutuhan gambar per slot, dan prompt ilustrasi Google Flow.
- Buat `CHANGELOG.md` dengan riwayat versi rekonstruksi dari `git log`.

## [0.7.0] - 2026-11-28

### Changed

- Toko memakai harga normal toko, bukan harga diskon Tokopedia (#10).
- Pembayaran diarahkan ke WhatsApp dan transfer bank manual, dengan info pembayaran
  di keranjang, detail paket, dan penawaran (#11).
- Detail paket hanya menampilkan total harga PC; selisih per komponen tidak lagi
  ditampilkan (#13).

### Removed

- Format selisih harga upgrade dari utilitas publik (#13).

### Security

- Perkuat proxy CS (batas ukuran permintaan, jumlah token, dan laju) dan hapus detail
  infrastruktur dari README (#12).

## [0.6.0] - 2026-11-27

### Added

- Redesign visual v2 "Lembar spesifikasi bengkel": token baru, skala tipografi,
  sistem tombol/tag, radius maks 6 px, komponen `Price` (#1).
- Toko (marketplace sendiri) dari katalog Tokopedia KSS: `/toko`, detail produk,
  etalase, keranjang eceran, banner promo, validator data (#7).
- Sinkron harian katalog Toko dengan ambang pengaman dan laporan perubahan (#8).
- Scraper katalog toko sendiri untuk riset data, dijalankan pemilik (#4, #5).

### Changed

- Halaman sisa disapu ke gaya v2: ukuran teks minimum 11 px, tombol WhatsApp ink,
  ikon `Sparkles` diganti (#2).
- `/komponen`, `/aksesoris`, `/katalog`, dan `/produk/*` dialihkan permanen ke `/toko` (#7).
- Data Toko disinkronkan 2026-11-27 (#9).

### Removed

- Katalog komponen ber-harga satuan, filter sidebar, perbandingan, dan keranjang
  komponen lama (#6).

### Security

- Hapus harga satuan komponen dari seluruh data publik dan perketat price guard (#6).

## [0.5.0] - 2026-11-27

### Added

- Endpoint `GET /api/health`, monitor uptime terjadwal, dan auto-deploy produksi
  yang menunggu verifikasi CI.

### Changed

- Rakit PC custom diarahkan ke WhatsApp; simulator PC dihapus dan `/simulasi`
  dialihkan ke `/paket-rakitan`.

### Fixed

- Kontras teks dinaikkan dan kontrol form diberi label (aksesibilitas).
- Proxy CS tetap hidup melewati batas waktu tugas terjadwal; komentar uptime ganda
  dihilangkan.

### Docs/Infra

- Roadmap menandai monitoring dan auto-deploy selesai.

## [0.4.0] - 2026-11-22

### Added

- CS agent 24 jam di widget situs, dengan cek ketersediaan endpoint sebelum tampil.
- Balasan CS di-stream (SSE) dengan sanitasi harga per kalimat.
- Structured data (JSON-LD), sitemap, dan guard kebocoran harga di bundle.

### Fixed

- Nomor WhatsApp asli KSS dipakai di seluruh situs.

### Security

- Portal admin dikunci dengan sesi bertanda tangan.
- CS dilayani lewat proxy sempit yang hanya meneruskan endpoint yang diperlukan.

## [0.3.0] - 2026-11-16

### Added

- Domain v2 paket/jasa, mesin harga server, dan store pendukung.
- Halaman detail jasa, wizard konsultasi, detail komponen, tentang kami, dan
  `/cek-pesanan`.
- Lapisan data lengkap: tipe, data contoh, generator pesan WhatsApp, konstanta.
- Foto produk dan banner resmi dari toko Tokopedia KSS; hero foto; logo resmi KSS.
- Integrasi FigCraft (sumber desain native) dan `DESIGN.md`.

### Changed

- Redesign industrial oranye dengan hero taktis dan telemetri FPS; penyegaran
  responsif seluruh halaman publik; pola "AI slop" dihapus.
- Navbar/bottom nav ditata ulang mengikuti urutan menu baru.

### Fixed

- Status 404 dipertahankan pada halaman detail dinamis.
- Hasil pencarian menunjuk ke route komponen yang benar.
- Lint bersih, tautan footer diperbaiki.

### Security

- Kebocoran harga per part dari bundle publik ditutup, termasuk fallback `sellPrice`
  di helper kompatibilitas bersama.

### Docs/Infra

- README dan roadmap diselaraskan dengan kondisi deploy saat itu.

## [0.2.0] - 2026-11-15

### Changed

- Arah bisnis berpindah ke service-first: jasa rakit & servis jadi identitas utama,
  katalog eceran jadi pendukung.

### Docs/Infra

- Roadmap dirombak beberapa kali (v1 blueprint produksi, v2 checklist berbasis audit,
  v3 service-first).
- Aturan CI/CD dan deploy diperketat; workspace disinkronkan.

## [0.1.0] - 2026-11-03

### Added

- Inisialisasi Next.js 16 (App Router, TypeScript strict, Tailwind 4) dan dokumen
  arsitektur serta aturan proyek.
- Tipe inti, utilitas format, data contoh, dan dependensi dasar.
- Mesin validasi rakitan PC, store Zustand (builder, compare, cart) dengan persistensi.
- Spec badge, command search, navbar/footer/cart drawer, beranda padat informasi.
- Katalog dengan filter sidebar dan daftar harga produk (kemudian diganti di 0.6.0).

### Changed

- Beralih ke mode single-agent dan memperbarui arsitektur bisnis.

[Unreleased]: https://github.com/kssgaminggear-pixel/kss-komputer/compare/9acb5f9...HEAD
