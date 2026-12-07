/** Validasi zod yang sama untuk klien (pesan inline) dan server. */
import { z } from 'zod';
import { SLOT_IDS } from '@/lib/media/slots';
import {
  ABOUT_AREA_ICONS,
  COPY_KEYS,
  HOME_SECTION_IDS,
  ORDER_STATUS_KEYS,
  SEO_PAGE_IDS,
  SERVICE_STAGE_KEYS,
  TRUST_ICONS,
  WA_KEYS,
  type ContentKey,
  type ContentMap,
  type OrderStatusKey,
  type ServiceStageKey,
  type WaKey,
} from './types';
import { waProblem } from './wa';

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

const seoEntry = z.object({
  title: z.string().trim().max(70, 'Maksimal 70 karakter').optional(),
  description: z.string().trim().max(200, 'Maksimal 200 karakter').optional(),
  ogImage: asset.optional(),
});

const policy = z.object({
  title: text(80),
  description: z.string().trim().max(200, 'Maksimal 200 karakter'),
  body: z.string().max(30000, 'Maksimal 30.000 karakter'),
});

const cap = <T extends z.ZodType>(item: T, max: number) => z.array(item).max(max, `Maksimal ${max} baris`);

const waShape = Object.fromEntries(
  WA_KEYS.map((key) => [
    key,
    z
      .string()
      .trim()
      .min(1, 'Wajib diisi')
      .max(500, 'Maksimal 500 karakter')
      .superRefine((value, ctx) => {
        const problem = waProblem(key, value);
        if (problem) ctx.addIssue({ code: 'custom', message: problem });
      }),
  ])
) as Record<WaKey, z.ZodString>;

const labelText = z.string().trim().min(1, 'Wajib diisi').max(40, 'Maksimal 40 karakter');
const slotId = z.string().refine((value) => SLOT_IDS.includes(value), 'Slot tidak dikenal');

export const CONTENT_SCHEMAS: { [K in ContentKey]: z.ZodType<ContentMap[K]> } = {
  'site.wa': z.object(waShape),
  'site.labels': z.object({
    orderStatus: z.object(Object.fromEntries(ORDER_STATUS_KEYS.map((key) => [key, labelText])) as Record<OrderStatusKey, z.ZodString>),
    serviceStage: z.object(Object.fromEntries(SERVICE_STAGE_KEYS.map((key) => [key, labelText])) as Record<ServiceStageKey, z.ZodString>),
  }),
  'home.blocks': z.object({
    trust: z
      .array(
        z
          .object({
            icon: z.enum(TRUST_ICONS),
            kind: z.enum(['address', 'hours', 'text']),
            title: z.string().trim().max(40, 'Maksimal 40 karakter'),
            detail: z.string().trim().max(80, 'Maksimal 80 karakter'),
          })
          .refine((item) => item.kind !== 'text' || item.title.length > 0, { message: 'Judul wajib diisi', path: ['title'] })
      )
      .min(1, 'Minimal 1 butir')
      .max(4, 'Maksimal 4 butir'),
    process: z
      .array(z.object({ title: text(30), detail: text(100), slot: slotId }))
      .min(2, 'Minimal 2 langkah')
      .max(4, 'Maksimal 4 langkah'),
  }),
  'site.slots': z.record(slotId, mediaRefSchema),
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
    socials: z.array(z.object({ label: text(40), href: z.string().max(500).regex(/^https:\/\//, 'Tautan sosial harus diawali https://') })).max(6, 'Maksimal 6 akun').optional(),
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
  'site.footer': z.object({
    description: z.string().trim().max(200, 'Maksimal 200 karakter'),
    links: cap(cta, 12),
    distributors: cap(z.object({ name: text(80), brands: z.string().trim().max(120, 'Maksimal 120 karakter') }), 12),
    warranty: z.string().trim().max(300, 'Maksimal 300 karakter'),
    warrantyShort: z.string().trim().max(80, 'Maksimal 80 karakter'),
    payment: z.string().trim().max(200, 'Maksimal 200 karakter'),
  }),
  'site.seo': z.object(Object.fromEntries(SEO_PAGE_IDS.map((key) => [key, seoEntry.optional()])) as Record<(typeof SEO_PAGE_IDS)[number], z.ZodOptional<typeof seoEntry>>),
  'page.about': z.object({
    hero: z.object({ title: text(90), body: z.string().trim().max(200, 'Maksimal 200 karakter'), image: mediaRefSchema.optional() }),
    story: z.object({ title: z.string().trim().max(80, 'Maksimal 80 karakter'), body: z.string().trim().max(2000, 'Maksimal 2000 karakter') }),
    standards: cap(z.object({ title: text(60), body: text(200), slot: z.string().max(80), image: mediaRefSchema.optional() }), 6).min(1, 'Minimal 1 standar'),
    areas: cap(z.object({ title: text(60), text: text(120), icon: z.enum(ABOUT_AREA_ICONS) }), 8).min(1, 'Minimal 1 area'),
    team: cap(z.object({ role: text(60), focus: text(160) }), 8).min(1, 'Minimal 1 anggota'),
  }),
  'page.policy.syarat': policy,
  'page.policy.privasi': policy,
  'page.policy.garansi': policy,
  'page.policy.retur': policy,  'payment.bank': z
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
