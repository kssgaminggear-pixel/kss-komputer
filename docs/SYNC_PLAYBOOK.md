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

Pilih jam saat PC menyala dan sudah login: jendela Chrome terbuka selama beberapa menit.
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
- Deskripsi diambil bertahap (30 halaman produk per run, `--details N`, maksimal 100).

## Menangani `needs-review`

Baca laporan di PR, cek listing di Tokopedia. Benar: merge setelah check hijau.
Salah: tutup PR; run berikutnya mengulang dari data `main`.

## Larangan

Tidak menembus captcha/blokir, tidak memakai alat penyamar bot, tidak menaikkan ambang agar lolos,
tidak force-push, tidak melewati hook atau CI, dan tidak menyimpan token atau kunci di repo.

## AI deskripsi

- Utama: Antigravity CLI (`agy`, model `SYNC_AGY_MODEL`, bawaan `gemini-4-hydrogen-medium`), dijalankan di `%USERPROFILE%\.kss-sync\ruang-agy` dengan hooks yang menolak semua alat; percakapan dihapus per id. Cadangan: 9router. Keduanya gagal: deskripsi mentah yang dibersihkan aturan dipakai dan dicoba lagi run berikutnya.
- Batas 20 panggilan agy per run; dilewati bila kuota Gemini < 3% atau 2 gagal beruntun. `SYNC_AI=agy|9router|mati` di `%USERPROFILE%\.kss-sync\.env` memaksa jalur.
