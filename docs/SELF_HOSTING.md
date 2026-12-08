# Hosting sendiri di PC toko (Windows, tanpa biaya)

Website dijalankan `next start` di PC toko, data di PostgreSQL lokal, foto unggahan di folder disk,
dan pengunjung masuk lewat Cloudflare Tunnel (tanpa membuka port router). Semua gratis.

## Susunan

| Bagian | Pakai | Catatan |
|---|---|---|
| Kode server | Folder terpisah, mis. `C:\kss-server` (klon repo) | Jangan pakai folder kerja dev: `next build` di folder dev tidak boleh membaca database produksi. |
| Database | PostgreSQL untuk Windows | `DATABASE_URL` ke `127.0.0.1`. |
| Foto unggahan | Folder, mis. `D:\kss-media` | `MEDIA_DIR`. |
| Akses publik | Cloudflare Tunnel (`cloudflared`) | Domain dikelola DNS Cloudflare. |
| Jalan otomatis | Task Scheduler Windows | `scripts/selfhost/install-tasks.ps1`. |
| Cadangan | `pg_dump` + salin folder foto, tiap hari 02.30 | Simpan 14 terakhir; salin berkala ke disk lain/cloud gratis. |

## Langkah pemilik (sekali)

1. **PostgreSQL**: pasang dari situs resmi PostgreSQL (installer Windows). Saat pemasangan, buat sandi
   untuk pengguna `postgres`. Lalu buat database `kss` (pgAdmin → Databases → Create).
2. **Folder server**: `git clone https://github.com/kssgaminggear-pixel/kss-komputer C:\kss-server`.
3. **Berkas rahasia** `C:\kss-server\.env.production.local` (tidak pernah di-commit), isi:

   ```
   DATABASE_URL=postgres://postgres:<sandi>@127.0.0.1:5432/kss
   DATA_ENCRYPTION_KEY=<base64 32 byte>
   ADMIN_SESSION_SECRET=<acak panjang>
   ADMIN_PASSWORD=<sandi klaim admin pertama>
   CRON_SECRET=<acak panjang>
   MEDIA_DIR=D:\kss-media
   TRUSTED_PROXY=cloudflare
   PORT=3100
   NINEROUTER_BASE_URL=...
   NINEROUTER_API_KEY=...
   NINEROUTER_MODEL=...
   ```

   Nilai acak dibuat di PowerShell sendiri:
   `[Convert]::ToBase64String((1..32 | % { [byte](Get-Random -Max 256) }))`.
4. **Build pertama**: di `C:\kss-server`, `powershell -ExecutionPolicy Bypass -File scripts\selfhost\update.ps1`
   (memasang paket, migrasi database, build).
5. **Tugas otomatis**: PowerShell *Run as administrator* →
   `powershell -ExecutionPolicy Bypass -File C:\kss-server\scripts\selfhost\install-tasks.ps1`.
   Cek `http://127.0.0.1:3100/api/health` → `storage.mode` harus `postgres`.
6. **Cloudflare Tunnel**: buat akun Cloudflare gratis, tambahkan domain, ganti nameserver di registrar
   domain ke milik Cloudflare. Zero Trust → Networks → Tunnels → Create → pasang `cloudflared` sebagai
   service Windows sesuai perintah yang diberikan → Public hostname `www.kssgo.com` dan `kssgo.com`
   ke `http://127.0.0.1:3100`.
7. **Admin**: buka `https://www.kssgo.com/admin`, klaim akun dengan `ADMIN_PASSWORD`, pasang 2FA.
   `ADMIN_2FA=optional` menunda kewajiban 2FA pemilik/staf; hapus baris itu (lalu nyalakan ulang
   task "KSS Website") untuk mewajibkannya lagi.

## Sehari-hari

- **Update ke versi terbaru**: jalankan `scripts\selfhost\update.ps1` di folder server setelah PR digabung.
  Skrip meminta izin administrator (UAC) untuk menghentikan server; `npm ci` hanya berjalan bila
  `package-lock.json` berubah. Keluaran lengkap: `logs\update-output.log`.
- **Log**: `C:\kss-server\.selfhost\logs\` (`server.log`, `server-output.log`, `backup.log`, `cron.log`, `update.log`).
- **Pulihkan cadangan**: `pg_restore --clean --no-owner --dbname=<DATABASE_URL> db-YYYYMMDD-HHMM.dump`,
  lalu salin isi `backups\media` ke `MEDIA_DIR`.

## Catatan

- `TRUSTED_PROXY=cloudflare` wajib saat di belakang tunnel: IP pengunjung diambil dari
  `cf-connecting-ip` untuk batas percobaan login. Jangan pasang bila server diakses langsung.
- Website hanya mendengar di `127.0.0.1`; jangan buka port 3100 di router/firewall.
- PC mati atau internet putus = website mati. Atur BIOS "restore on AC power loss" dan Windows Update
  di luar jam toko.
- Selama Vercel masih aktif, deploy dari CI tetap jalan untuk katalog (mode `off`); setelah DNS pindah
  ke tunnel, Vercel tidak lagi menerima pengunjung.
