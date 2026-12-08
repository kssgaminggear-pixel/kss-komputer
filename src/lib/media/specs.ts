/**
 * Ukuran ideal tiap tempat gambar di situs, ditampilkan di admin saat mengganti gambar.
 * Rasio mengikuti bingkai tampil di halaman publik; lebar/tinggi cukup tajam untuk layar retina
 * dan tetap di bawah batas unggah (sisi terpanjang 2560 px, otomatis diperkecil bila lebih).
 */
export interface MediaSpec {
  /** Rasio lebar:tinggi, mis. [16, 9]. */
  ratio: [number, number];
  width: number;
  height: number;
  /** Keterangan singkat tambahan (bagian yang terpotong, objek di tengah, dst.). */
  note?: string;
}

export const MEDIA_SPECS = {
  heroDesktop: { ratio: [16, 9], width: 2560, height: 1440, note: 'Objek utama di sisi kanan; sisi kiri tertutup teks.' },
  heroMobile: { ratio: [9, 16], width: 1080, height: 1920, note: 'Objek utama di tengah atas.' },
  banner: { ratio: [2, 1], width: 2400, height: 1200, note: 'Sisi yang tidak pas akan terpotong.' },
  service: { ratio: [4, 3], width: 1600, height: 1200 },
  package: { ratio: [1, 1], width: 1200, height: 1200, note: 'Produk utuh di tengah, latar polos.' },
  wide: { ratio: [16, 9], width: 1920, height: 1080 },
  aboutHero: { ratio: [16, 10], width: 1920, height: 1200, note: 'Di HP terpotong jadi 4:3; objek di tengah.' },
  card: { ratio: [4, 3], width: 1600, height: 1200 },
  social: { ratio: [1.91, 1], width: 1200, height: 630, note: 'Gambar pratinjau saat tautan dibagikan di WhatsApp/medsos.' },
} as const satisfies Record<string, MediaSpec>;

/** Spesifikasi video hero (belum bisa diunggah lewat admin). */
export const HERO_VIDEO_SPEC = {
  desktop: '1920 × 1080 px (16:9)',
  mobile: '1080 × 1920 px (9:16)',
  rules: 'MP4 (H.264), 6–10 detik, berulang mulus, tanpa suara, maks. 2 MB per file',
} as const;

const ratioLabel = ([w, h]: readonly [number, number]) => `${w}:${h}`;

export function specLabel(spec: MediaSpec): string {
  return `${spec.width} × ${spec.height} px (${ratioLabel(spec.ratio)})`;
}

/** Rasio gambar dianggap pas bila selisihnya ≤ 5% dari rasio ideal. */
export function fitsSpec(spec: MediaSpec, width?: number, height?: number): boolean | null {
  if (!width || !height) return null;
  const ideal = spec.ratio[0] / spec.ratio[1];
  return Math.abs(width / height - ideal) / ideal <= 0.05;
}

/** Spesifikasi slot gambar berdasarkan id-nya (lihat src/lib/media/slots.json). */
export function slotSpec(id: string): MediaSpec {
  if (id.startsWith('home.hero.')) return MEDIA_SPECS.heroDesktop;
  if (id === 'home.konsultasi') return MEDIA_SPECS.wide;
  return MEDIA_SPECS.service;
}
