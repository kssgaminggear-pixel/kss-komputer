# Payment gateway (WP C4): env, go-live, uji sandbox

Dokumen ini tidak berisi rahasia. Sampai pemilik punya akun Midtrans atau Xendit,
semua pembayaran tetap lewat WhatsApp atau transfer manual. Kodenya sudah siap: begitu
env di bawah terisi, metode bayar online muncul sendiri di checkout.

## Cara kerja singkat

1. Pembeli memilih cara bayar di `/akun/pesanan/[kode]`. Server membuat pembayaran `pending`
   (nominal = total pesanan, tanpa kode unik), meminta transaksi ke penyedia, menyimpan tautan
   bayar, lalu mengalihkan pembeli ke halaman penyedia.
2. Penyedia memanggil webhook `POST /api/payments/webhook/<midtrans|xendit>`. Server memeriksa
   tanda tangan atau token, mencocokkan pembayaran dan nominal, lalu menjalankan jalur yang sama
   dengan verifikasi manual: pembayaran `paid`, pesanan `paid`, invoice terbit dan lunas.
3. Pembeli kembali ke `/bayar/status/[id]`. Halaman ini hanya membaca database (login wajib,
   milik pemilik pesanan); parameter di alamat tidak dipercaya.
4. Cron harian `/api/cron/payments` menanyakan status ke penyedia untuk pembayaran yang masih
   `pending` (kabar webhook yang hilang), menutup yang lewat batas, dan menjalankan kedaluwarsa pesanan.
   Admin bisa menjalankannya sekarang di `/admin/pembayaran/rekonsiliasi`.

Tanpa env lengkap: metode tidak tampil di checkout, webhook menjawab 404, dan Pengaturan admin
menulis "Belum dikonfigurasi" (hanya nama env yang kurang, tidak pernah nilainya).

## Daftar env

| Variabel | Wajib untuk | Isi |
| --- | --- | --- |
| `MIDTRANS_SERVER_KEY` | Midtrans | Server Key dari dasbor Midtrans (sandbox dan production berbeda) |
| `MIDTRANS_CLIENT_KEY` | Midtrans | Client Key (disimpan untuk Snap.js; alur redirect saat ini tidak memakainya) |
| `MIDTRANS_ENV` | Midtrans | `sandbox` atau `production`; nilai lain membuat Midtrans nonaktif |
| `XENDIT_SECRET_KEY` | Xendit | Secret API key |
| `XENDIT_CALLBACK_TOKEN` | Xendit | Verification token callback dari dasbor Xendit |
| `CRON_SECRET` | Cron | String acak panjang. Vercel mengirimnya sebagai `Authorization: Bearer ...` |

Selain itu gateway hanya hidup bila penyimpanan aktif dan akun pelanggan terbuka
(`DATABASE_URL`, `CUSTOMER_ACCOUNTS=on`; lihat `docs/PLATFORM_PLAN.md`). Jangan commit nilai
kunci ke repo; isi di Vercel (Settings, Environment Variables) per lingkungan.

## Langkah go-live untuk pemilik

1. Daftar akun Midtrans (atau Xendit) atas nama usaha dan lengkapi verifikasi bisnis.
2. Isi env sandbox di Vercel (lingkungan Preview), deploy ulang, lalu jalankan uji sandbox di bawah.
3. Di dasbor Midtrans, Settings, Configuration:
   - Payment Notification URL: `https://<domain>/api/payments/webhook/midtrans`
   - Finish/Unfinish/Error redirect URL boleh dikosongkan; situs mengirim tautan kembali sendiri.
   Di Xendit, Settings, Callbacks: URL invoice paid dan expired
   `https://<domain>/api/payments/webhook/xendit`, lalu salin Verification Token ke `XENDIT_CALLBACK_TOKEN`.
4. Atur `CRON_SECRET` di Vercel. `vercel.json` menjadwalkan sekali sehari (paket Hobby hanya
   mengizinkan harian). Di paket Pro boleh dipercepat, mis. `*/15 * * * *`.
5. Setelah sandbox lulus, ganti ke kunci production dan `MIDTRANS_ENV=production`, deploy ulang
   lingkungan Production, lalu coba satu pembayaran kecil sungguhan dan cek invoice-nya.
6. Cek `/admin/pengaturan` (status Aktif) dan `/admin/pembayaran/rekonsiliasi` (kosong dan sehat).

## Uji sandbox

Butuh kunci sandbox dan penyimpanan lokal (`npm run dev`, PGlite) atau preview.

1. Isi env sandbox di `.env.local`, jalankan `npm run dev`, buat pesanan, lalu pilih cara bayar online.
2. Selesaikan di halaman sandbox penyedia (Midtrans: simulator pembayaran di
   `simulator.sandbox.midtrans.com`; Xendit: tombol simulasi di dasbor test mode).
3. Webhook butuh alamat publik: pakai tunnel (mis. Cloudflare Tunnel atau ngrok) ke port dev dan
   daftarkan URL-nya sebagai Notification URL sandbox.
4. Pastikan: pesanan `paid`, invoice lunas, kirim ulang notifikasi dari dasbor tidak mengubah apa pun,
   dan notifikasi dengan tanda tangan salah (`curl` tanpa header) dijawab 401.
5. Tanpa tunnel: jalankan rekonsiliasi dari admin; ia menanyakan status langsung ke API sandbox.

Tes otomatis memakai kunci palsu dan fetch tiruan (`src/lib/__tests__/payments-gateway.test.ts`),
tidak pernah menghubungi penyedia.

## Perilaku yang perlu diketahui

- Idempotensi: kunci kejadian `provider + (transaction_id|invoice id) + status` unik di tabel
  `payment_events`; kiriman ulang tidak mengubah apa pun. Status mundur (mis. lunas lalu expire) diabaikan.
- Nominal webhook harus sama dengan nominal pembayaran. Bila beda, tidak ada yang diubah dan kejadian
  muncul di rekonsiliasi ("nominal tidak cocok").
- Lunas yang datang setelah pembayaran ditutup (gagal/kedaluwarsa) tidak otomatis menghidupkan pesanan.
  Ditandai "late paid" di rekonsiliasi agar admin memprosesnya manual (cek dasbor penyedia).
- Refund dari sisi penyedia menandai pembayaran `refunded`; status pesanan tetap keputusan admin.
- Webhook dibatasi 240 permintaan per menit per IP dan 64 KB per isi. Isi permintaan tidak dicatat;
  hanya kolom aman (status, nominal, jenis bayar) yang tersimpan di `payment_events`. Tanda tangan dan
  data kartu tidak pernah disimpan.
- Tautan bayar disimpan hanya bila berasal dari domain penyedia (`midtrans.com`, `xendit.co`) via HTTPS.
- Simulator tetap khusus dev, tes, dan preview demo; tidak pernah di produksi.
