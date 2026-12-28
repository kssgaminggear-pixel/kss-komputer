# Playbook sinkron katalog Toko

Memperbarui `data/marketplace/*` dan `public/images/marketplace/*` dari toko Tokopedia KSS.
Seluruh langkah dikerjakan `scripts/sync/run.mjs`. AI (agy, cadangan 9router) hanya merapikan teks deskripsi;
harga, takedown, dan merge tidak pernah diputuskan model. Jangan menyunting JSON dengan tangan.

## Menjalankan

| Perintah | Isi |
|---|---|
| `npm run sync:marketplace` | kumpulkan, terapkan, tes lokal, PR, merge bila aman, cek situs |
| `npm run sync:marketplace -- --no-publish` | kumpulkan dan terapkan, tanpa git |
| `npm run sync:marketplace -- --dry-run` | laporan saja dari snapshot terakhir, tanpa jaringan |

Syarat: repo di branch `main` tanpa perubahan lokal, `gh auth status` aktif, Chrome terpasang,
dan `tools/tokopedia-scraper` sudah `npm install`. Hasil: `scripts/sync/.out/report.md` dan
`run-result.json`.

## Jadwal (dibuat pemilik, sekali)

```powershell
schtasks /Create /TN "KSS Toko Sync" /SC DAILY /ST 10:17 /TR "powershell -NoProfile -ExecutionPolicy Bypass -File \"<folder repo>\scripts\sync\run-daily.ps1\""
```

Pilih jam saat PC menyala dan sudah login: jendela Chrome terbuka (ringan ±8 menit, penuh ±17 menit) dan tab ditarik ke depan, karena daftar produk Tokopedia tidak termuat bila tab di belakang atau headless.
Selama run berjalan jangan bekerja di folder repo (branch berpindah dan `npm run build` dijalankan).
Log: `%USERPROFILE%\.kss-sync\logs`, disimpan 30 hari. Hapus jadwal: `schtasks /Delete /TN "KSS Toko Sync"`.

## Aturan

- Harga yang disimpan (`priceIdr`) adalah **harga normal** toko (harga coret Tokopedia bila ada),
  bukan harga setelah diskon. Perubahan diskon di Tokopedia tidak mengubah harga situs.
- Produk hilang dua run berturut-turut disembunyikan, tidak dihapus. Slug tidak pernah berubah.
- Keputusan pemilik: Tokopedia jadi patokan. Lonjakan harga satu produk, sebesar apa pun, ikut
  di-merge otomatis dan tetap tercatat di laporan PR.
- PR diberi label `needs-review` dan **tidak** di-merge bila ada tanda pengambilan data rusak:
  >20% produk hilang sekaligus (hitungan takedown tidak naik), >30% harga berubah,
  produk tampil turun >25%, atau >50 produk baru.
- Run dibatalkan tanpa menimpa data bila: 403/429/captcha, pengumpulan tidak lengkap,
  snapshot kosong, >10% baris rusak, tidak ada produk tampil, atau validator gagal.
- Merge hanya setelah tes lokal dan semua check CI hijau. Merge berarti deploy produksi.
- Batal, gagal, atau perlu tinjauan: issue GitHub berlabel `sync-failed`.
- PR `data-sync` yang masih terbuka menahan run berikutnya; setelah 3 hari ditutup dan diganti.
- Deskripsi diambil bertahap (mode ringan 10 halaman produk per run, penuh 0; `--details N` menimpa, maksimal 100).

## Mode ringan dan penuh (hemat muat ke Tokopedia)

- **Ringan (harian):** hanya 'Semua produk' (±15 muat, batas 30): harga, stok, rating, terjual, produk baru atau hilang. Etalase dan keanggotaannya memakai data lama; produk baru belum beretalase sampai run penuh.
- **Penuh (hari Minggu, atau bila run penuh terakhir >= 7 hari):** ditambah 31 etalase (batas 80 muat). Etalase gagal tetap terbit dengan keanggotaan lama (flag tinjauan bila > 3, batal bila > 50%). Run penuh lengkap mencatat `lastFullAt` di `meta.json`; flag bila > 10 hari.
- **Penjaga harian** (`%USERPROFILE%\.kss-sync\run-state.json`, hari WIB): maksimal 3 percobaan, anggaran 100 muat/hari, selesai sekali per hari (apa pun hasil PR), dan blokir atau pembatasan laju menghentikan sisa hari itu. `--mode auto|light|full` dan `--force` untuk uji manual (force tidak melewati berhenti dan anggaran).
- **Jeda:** antar-muat 8–14 dtk, muat ulang halaman kosong 20–40 dtk × percobaan (2x 'Semua produk', 1x etalase), jeda dingin 180–300 dtk. 'Semua produk' yang gagal dilanjutkan dari halaman gagal sekali; tetap gagal = exit 4, data tidak diterapkan.
- Jadwal: 10:17, 14:17, 18:17 (percobaan ulang hanya bila belum selesai), tanpa pemicu saat login.

## Pemeriksaan spesifikasi paket

Harga, foto, dan status paket ikut Tokopedia otomatis; teks spesifikasi tidak (tetap di `src/lib/store-packages.ts`). Tiap run membandingkan CPU, RAM, SSD, dan VGA paket dengan bagian "Spesifikasi" di deskripsi listing (`scripts/sync/lib/spec-check.mjs`). Perbedaan masuk laporan PR dan notifikasi, tidak memblokir terbit dan tidak menimpa. Jenis DDR hanya dibandingkan bila kedua sisi menyebutnya. Deskripsi listing paket didahulukan saat mengambil halaman produk (maks 5 dari 10 per run, ulang tiap 7 hari); bila belum terambil, laporan menulis "belum diambil". Bila beda: ubah spesifikasi di `store-packages.ts` atau perbaiki listingnya di Tokopedia.

## Menangani `needs-review`

Baca laporan di PR, cek listing di Tokopedia. Benar: merge setelah check hijau.
Salah: tutup PR; run berikutnya mengulang dari data `main`.

## Larangan

Tidak menembus captcha/blokir, tidak memakai alat penyamar bot, tidak menaikkan ambang agar lolos,
tidak force-push, tidak melewati hook atau CI, dan tidak menyimpan token atau kunci di repo.

## AI deskripsi

- Utama: Antigravity CLI (`agy`, model `SYNC_AGY_MODEL`, bawaan `gemini-4-hydrogen-medium`), dijalankan di `%USERPROFILE%\.kss-sync\ruang-agy` dengan hooks yang menolak semua alat; percakapan dihapus per id. Cadangan: 9router. Keduanya gagal: deskripsi mentah yang dibersihkan aturan dipakai dan dicoba lagi run berikutnya.
- Batas 20 panggilan agy per run; dilewati bila kuota Gemini < 3% atau 2 gagal beruntun. `SYNC_AI=agy|9router|mati` di `%USERPROFILE%\.kss-sync\.env` memaksa jalur.
