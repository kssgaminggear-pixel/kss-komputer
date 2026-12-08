# KSS Komputer — Next.js 16 + Tailwind 4 · balas berbahasa Indonesia

## Hemat token (wajib)
- Jangan list/rekursif/grep: node_modules, .next, .git, package-lock.json, tsconfig.tsbuildinfo. List hanya `src/<subfolder>` satu per satu.
- File besar jangan dibaca utuh; pakai `grep -n` lalu `sed -n 'a,bp'`: src/lib/mock-data.ts (74KB), FilterSidebar.tsx (28KB), KonsultasiClient.tsx (25KB), PaketDetailClient.tsx (22KB). WORK_ORDERS.md (46KB, riwayat) jangan dibaca kecuali diminta.
- Batch tool independen; jangan baca ulang file yang baru ditulis.
- Eksplorasi/audit besar → sub-agent, ringkasan ≤15 baris. Hasil panjang ke file.
- Laporan akhir: apa berubah + apa belum diverifikasi. Jangan ulangi isi dokumen.

## Lingkungan (container cloud ↔ PC pemilik via device bridge)
- Jika tak ada `device_bash`/node_modules/jaringan npm (cek dulu, jangan asumsi) → tsc/lint/build dijalankan pemilik.
- Alur: `device_stage_files` (seperlunya) → edit di /mnt/user-data/outputs/<path relatif> → `device_commit_files` → minta pemilik jalankan: `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm run check:price`.
- Cek ikon lucide: stage sekali `node_modules/lucide-react/dist/lucide-react.d.ts`, lalu `grep "declare const NamaIkon:"`. Jangan list folder icons.
- AGENTS.md §2 "jangan sub-agent" (agen OpenCode lama) ditimpa instruksi pemilik: sub-agent dipakai (Opus merancang, Sonnet mengerjakan).

- File ini menimpa urutan baca di README.md & AGENTS.md §2 ("baca semua dokumen dulu"): baca dokumen hanya sesuai peta di bawah.

## Riset harga/produk Tokopedia (wajib pakai skrip ini)
- Jangan pakai WebFetch/WebSearch untuk halaman Tokopedia (butuh JS, diblokir). Pakai `tools/tokopedia-scraper` yang dijalankan PEMILIK di PC-nya (Chrome asli, sesi login tersimpan).
- Setup sekali: `cd tools\tokopedia-scraper && npm install`.
- Katalog Toko: `node collect-store.mjs` (semua produk + etalase toko sendiri), atau seluruh sinkron dari root `npm run sync:marketplace` (lihat docs/SYNC_PLAYBOOK.md).
- Satu halaman/URL: `node scrape.mjs --url "<url toko/etalase/produk>"`; opsi `--max N`, `--debug`, `--cdp http://localhost:9222`. Jangan pakai `--query` (`/search?` dilarang robots.txt).
- Jangan baca keluaran mentah `out/` ke konteks; ringkas dengan skrip. Olah teks massal pakai Hydrogen via 9router (key di `%USERPROFILE%\.kss-sync\.env`).
- Captcha/blokir diselesaikan pemilik secara manual, jangan dilewati. Detail: `tools/tokopedia-scraper/README.md`.

## Aturan bisnis
- Dilarang harga satuan part paket di publik; hanya total paket (selisih upgrade juga tidak ditampilkan), harga jasa, dan harga produk eceran /toko (data sinkron Tokopedia di `data/marketplace`, domain terpisah). Data paket hanya lewat server-catalog/server-pricing + DTO tanpa harga (AGENTS.md §1.1).

## Visual V3 "Bengkel hangat" (detail: DESIGN.md; sumber kebenaran: src/app/globals.css)
- Kanvas krem `paper`; seksi berganti blok warna clay/steel/butter/ink; pembatas gelombang halus.
- Radius: kartu 14px, panel 20px, blok 28px; tombol/chip pil. Bayangan lembut hanya untuk kartu di atas blok warna.
- Judul Bricolage Grotesque 700; isi dan harga Plus Jakarta Sans (harga lewat komponen `Price`, angka tabular); mono hanya untuk kode (`kss-code`); pakai kelas `kss-*`. Arah redesign marketplace 2026-12-08: `Claude outputs/ui-review-2026-12-08.md` (D1–D11 disetujui).
- Satu aksi orange-700 per layar. WhatsApp = tombol ink; hijau `#00803F` hanya Tokopedia.
- Tanpa gradient dekoratif (kecuali scrim fungsional di bawah teks di atas foto), blur, emoji, ikon `Sparkles`. Sentence case.
- Ikon boleh untuk menjelaskan fitur/spesifikasi: garis (outline) monokrom 14–16px, TANPA kotak/lingkaran latar berwarna.
- UI_FIGCRAFT_SKILL.md masih bergaya v2; bila bertentangan, DESIGN.md berlaku. WORK_ORDERS.md §2 usang — abaikan.
- Profesional, modern, tidak "AI slop". Tanpa `// TODO`.
## Pola multi-agent
- **Opus (orchestrator & architect):** perencanaan, arsitektur, redesign UI/UX, kontrak API/tipe, pemecahan task, code review akhir, debugging buntu.
- **Sonnet (main builder):** implementasi web & mobile, UI/UX visual, edit banyak file, integrasi state/API, perbaikan error TypeScript/lint/build.
- **Haiku (scout & utility):** pencarian codebase, mock data, boilerplate ringan, dokumentasi, refactor berulang.
- Delegasikan hanya bila manfaatnya melebihi biaya token (aturan Hemat token tetap berlaku).

## Desain visual-first (dominan gambar) — fokus web dulu
- Tanpa dinding teks. Tiap section utama dipimpin visual: foto produk, banner, galeri/carousel, atau kartu bergambar berasio konsisten (1:1 atau 4:3). Target 65–75% area viewport berupa visual pada halaman etalase.
- Micro-copy ringkas, badge/pill spesifikasi, ikon; detail panjang di tab, accordion, atau drawer.
- Tetap tunduk pada Visual V3 dan Aturan bisnis di atas (tanpa gradient dekoratif/blur/emoji; tanpa harga part atau selisih upgrade).
- Gambar nyata (foto produk toko/scrape katalog sendiri) untuk produk. Gambar buatan AI hanya ilustrasi/dekorasi; jangan disajikan sebagai foto produk, stok, toko, hasil rakitan, atau pelanggan asli, dan tanpa logo merek tiruan.

## Struktur kerja (wajib)
- Sebelum commit: perbarui `CHANGELOG.md` bagian `[Unreleased]` dan checklist `ROADMAP.md`.
- Context7 untuk library versi baru; untuk Next.js, `node_modules/next/dist/docs/` tetap sumber utama.
- Sebelum push: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run check:price`.
- Uji visual & fungsional: Playwright (web; gambar termuat `naturalWidth > 0`, desktop & mobile) atau Mobile MCP (aplikasi HP).
- Repo publik: jangan commit rincian celah keamanan yang belum diperbaiki, detail infrastruktur, atau isi `Claude outputs/`.

## Baca hanya bila relevan
- AGENTS.md (±5KB): aturan kerja & bisnis — saat ragu soal harga/alur.
- DESIGN.md: token — hanya saat mengubah UI.
- UI_FIGCRAFT_SKILL.md: pola komponen — saat membuat/mengubah komponen.
- ARCHITECTURE.md: arsitektur data — hanya saat menyentuh data/route/harga.
- ROADMAP.md: progres — saat ditanya status/fase, dan saat memperbarui checklist.
- CHANGELOG.md: hanya bagian `[Unreleased]` dan blok aturan di atasnya.
- README.md: fitur & route — jarang perlu.
- design/figcraft: sumber desain — hanya bila diminta.
- public/images/tokopedia/README.md: daftar foto — saat memilih foto.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
