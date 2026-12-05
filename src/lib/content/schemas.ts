/** Validasi zod yang sama untuk klien (pesan inline) dan server. */
import { z } from 'zod';
import { COPY_KEYS, HOME_SECTION_IDS, type ContentKey, type ContentMap } from './types';

const text = (max: number) => z.string().trim().min(1, 'Wajib diisi').max(max, `Maksimal ${max} karakter`);
const id = text(60);
/** Hanya tautan internal, https, wa, mail, atau tel; `javascript:` dan `//host` ditolak. */
const href = z
  .string()
  .max(500)
  .regex(/^(\/(?![/\\])|https:\/\/|mailto:|tel:)/, 'Tautan harus diawali "/" atau "https://"');
const asset = z
  .string()
  .max(500)
  .regex(/^(\/(?![/\\])|https:\/\/)/, 'Alamat berkas tidak sah');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}(T[\d:.+Z-]+)?$/, 'Format tanggal tidak sah');

const clip = z.object({ mp4: asset, webm: asset.optional() });

export const mediaRefSchema = z.object({
  desktop: asset,
  mobile: asset.optional(),
  alt: text(200),
  kind: z.enum(['photo', 'illustration']),
  focus: z.object({ desktop: z.string().max(30).optional(), mobile: z.string().max(30).optional() }).optional(),
  video: z.object({ mobile: clip.optional(), desktop: clip.optional(), source: z.enum(['ai', 'owner']) }).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  mediaId: z.string().max(60).optional(),
});

const cta = z.object({ label: text(40), href });

const heroSlide = z.object({
  id,
  tab: text(40),
  eyebrow: z.string().max(60).optional(),
  title: text(60),
  body: z.string().max(140, 'Maksimal 140 karakter').optional(),
  primary: cta,
  secondary: cta.optional(),
  media: mediaRefSchema,
  startsAt: date.optional(),
  endsAt: date.optional(),
});

const banner = z.object({
  id,
  title: text(60),
  href,
  media: mediaRefSchema,
  placement: z.enum(['home', 'toko', 'both']),
  startsAt: date.optional(),
  endsAt: date.optional(),
});

const uniqueIds = (rows: { id: string }[]) => new Set(rows.map((row) => row.id)).size === rows.length;

const faq = z.array(z.object({ q: text(160), a: text(800) })).max(30);

const copyShape = Object.fromEntries(
  COPY_KEYS.map((key) => [
    key,
    // Subjudul boleh kosong (tidak ditampilkan).
    key.endsWith('.sub') ? z.string().trim().max(160, 'Maksimal 160 karakter') : text(60),
  ])
) as Record<(typeof COPY_KEYS)[number], z.ZodString>;

export const CONTENT_SCHEMAS: { [K in ContentKey]: z.ZodType<ContentMap[K]> } = {
  'home.hero': z
    .array(heroSlide)
    .min(1, 'Minimal 1 slide')
    .max(5, 'Maksimal 5 slide')
    .refine(uniqueIds, 'Slide ganda'),
  'promo.banners': z.array(banner).max(8, 'Maksimal 8 banner').refine(uniqueIds, 'Banner ganda'),
  'site.announcement': z
    .object({ enabled: z.boolean(), text: z.string().max(140), href: href.optional() })
    .refine((value) => !value.enabled || value.text.trim().length > 0, 'Isi teks pengumuman'),
  'site.contact': z.object({
    whatsapp: z.string().regex(/^62\d{8,13}$/, 'Nomor WhatsApp diawali 62'),
    address: text(200),
    area: text(120),
    hours: text(120),
    mapsUrl: href.optional(),
    tokopediaUrl: href,
    email: z.string().email('Email tidak sah').optional(),
  }),
  'site.faq': z.object({ service: faq, store: faq, checkout: faq }),
  'home.layout': z.object({
    sections: z
      .array(z.object({ id: z.enum(HOME_SECTION_IDS), visible: z.boolean() }))
      .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length, 'Seksi ganda')
      // Hero memuat judul halaman (H1), jadi selalu paling atas dan tampil.
      .refine((rows) => rows[0]?.id === 'hero' && rows[0].visible, 'Hero harus tetap paling atas dan tampil'),
  }),
  'site.copy': z.object(copyShape),
  'payment.bank': z
    .object({
      bank: text(60),
      number: z.string().regex(/^[\d\- ]{5,30}$/, 'Nomor rekening tidak sah'),
      holder: text(80),
      note: z.string().max(200).optional(),
    })
    .nullable(),
  'invoice.settings': z.object({
    sellerName: z.string().trim().max(80, 'Nama penjual maksimal 80 karakter'),
    sellerAddress: z.string().trim().max(200, 'Alamat maksimal 200 karakter'),
    npwp: z.string().trim().max(30, 'NPWP maksimal 30 karakter').optional(),
    isPkp: z.boolean(),
    footerNote: z
      .string()
      .trim()
      .max(300, 'Catatan maksimal 300 karakter')
      .refine((value) => !/faktur\s*pajak/i.test(value), 'Invoice ini tidak boleh menyebut faktur pajak.'),
    dueDays: z.number().int('Jatuh tempo 0 sampai 60 hari').min(0, 'Jatuh tempo 0 sampai 60 hari').max(60, 'Jatuh tempo 0 sampai 60 hari'),
  }),
};
