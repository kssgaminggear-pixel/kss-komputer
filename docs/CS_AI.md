# CS AI: penyedia model

Widget CS memanggil `/api/cs`. Route itu memilih satu dari dua penyedia:

| Penyedia | Dipakai bila | Catatan |
|---|---|---|
| Claude (Anthropic) | `ANTHROPIC_API_KEY` terisi dan `CS_AI_PROVIDER` bukan `9router` | SDK resmi `@anthropic-ai/sdk`, default model `claude-haiku-5-5` |
| 9Router | selain itu | jalur lama, env `NINEROUTER_*` (lihat README) |

Format SSE ke browser (`delta`, `done`, `error`), batas panjang pesan, rate limit,
dan sanitasi harga sama untuk kedua penyedia.

## Env

| Nama | Wajib | Isi |
|---|---|---|
| `ANTHROPIC_API_KEY` | ya, untuk Claude | kunci API dari Claude Console |
| `CS_AI_MODEL` | tidak | ID model Claude; kosong = `claude-haiku-5-5` |
| `CS_AI_PROVIDER` | tidak | isi `9router` untuk memaksa jalur lama walau kunci Anthropic ada |

Nilai kunci tidak pernah ditulis ke repo, log, atau respons API.

## Mengaktifkan Claude

1. Buat kunci di Claude Console (platform.claude.com), menu API keys. Pasang batas
   belanja bulanan di Console bila perlu.
2. Vercel: Project, Settings, Environment Variables. Tambah `ANTHROPIC_API_KEY`
   untuk Production (opsional `CS_AI_MODEL`).
3. Redeploy production agar env terbaca.
4. Buka `/api/health`: `checks.cs` harus `ok`. Bila `unreachable`, periksa kunci
   (ditolak atau dicabut) dan ID model.

Kembali ke 9Router: isi `CS_AI_PROVIDER=9router` atau hapus `ANTHROPIC_API_KEY`, lalu redeploy.

## Kesehatan

Untuk Claude, `/api/health` dan `/admin` tidak memanggil model (berbayar). Cek
memakai `models.retrieve` (metadata model) dengan batas waktu 4 detik, di-cache
30 detik. Bentuk `checks.cs` tetap `ok`, `not_configured`, `not_answering`, atau
`unreachable` (kunci ditolak juga tampil sebagai `unreachable`).

## Perilaku

- Parameter: `max_tokens` 4096, `output_config.effort` `low`; tanpa `temperature`,
  `top_p`, `top_k`, atau pengaturan thinking.
- Hanya potongan teks yang diteruskan; blok thinking diabaikan.
- Bila model menolak (`stop_reason` `refusal`), widget menerima pesan sopan yang
  mengarahkan ke WhatsApp admin.
- Galat autentikasi, limit, dan API dijawab "CS AI sedang sibuk" (502); galat
  koneksi "tidak dapat dihubungi" (503). Detail galat tidak diteruskan.
- Stream dibatalkan saat klien memutus koneksi atau setelah 52 detik.
