/**
 * Jenis PC siap pakai: office, gaming, desain, AI.
 * Modul murni tanpa harga, aman dipakai klien. Jenis dihitung dari teks spesifikasi/judul;
 * admin dapat menimpa lewat `package_overlays.use_cases`.
 */
export const USE_CASES = ['office', 'gaming', 'desain', 'ai'] as const;
export type UseCase = (typeof USE_CASES)[number];

export function isUseCase(value: unknown): value is UseCase {
  return typeof value === 'string' && (USE_CASES as readonly string[]).includes(value);
}

export interface UseCaseMeta {
  label: string;
  /** Satu baris untuk kartu pilihan. */
  blurb: string;
  /** Dua pil ringkas untuk kartu pilihan. */
  pills: [string, string];
  /** Chip budget cepat (rupiah). */
  presets: number[];
  /** Rentang penggeser budget (rupiah); angka di luar rentang tetap bisa diketik. */
  slider: { min: number; max: number };
  /** Gambar kartu pilihan; foto unit asli kecuali ditandai ilustrasi. */
  image: string;
  illustration?: boolean;
  /** Etalase Toko yang paling mewakili jenis ini. */
  etalaseSlug: string;
}

export const USE_CASE_META: Record<UseCase, UseCaseMeta> = {
  office: {
    label: 'PC office',
    blurb: 'Dokumen, Excel, Zoom, kasir, dan kerja harian.',
    pills: ['Excel · Zoom', 'Hemat listrik'],
    presets: [4_000_000, 6_000_000, 8_000_000, 12_000_000],
    slider: { min: 2_000_000, max: 30_000_000 },
    image: '/images/ilustrasi/ilu-jasa-instalasi-warnet-kantor-lab-v1.webp',
    illustration: true,
    etalaseSlug: 'pc-kantor',
  },
  gaming: {
    label: 'PC gaming',
    blurb: 'Main game lancar, dari e-sports sampai AAA.',
    pills: ['Frame rate tinggi', 'VGA terpisah'],
    presets: [8_000_000, 12_000_000, 18_000_000, 30_000_000],
    slider: { min: 3_000_000, max: 60_000_000 },
    image: '/images/tokopedia/pc-i5-12400f-unit.webp',
    etalaseSlug: 'pc-game-dan-desain',
  },
  desain: {
    label: 'PC desain',
    blurb: 'Photoshop, video editing, 3D, dan render.',
    pills: ['Editing · Render', 'RAM besar'],
    presets: [12_000_000, 18_000_000, 30_000_000, 50_000_000],
    slider: { min: 8_000_000, max: 80_000_000 },
    image: '/images/tokopedia/pc-i7-12700f-unit.webp',
    etalaseSlug: 'pc-game-dan-desain-expert',
  },
  ai: {
    label: 'PC AI',
    blurb: 'Menjalankan model AI lokal, Stable Diffusion, dan LLM.',
    pills: ['VGA NVIDIA RTX', 'VRAM besar'],
    presets: [20_000_000, 30_000_000, 50_000_000, 80_000_000],
    slider: { min: 15_000_000, max: 150_000_000 },
    image: '/images/tokopedia/pc-i9-14900k-unit.webp',
    etalaseSlug: 'pc-game-dan-desain-profesional',
  },
};

export const USE_CASE_LABEL = (value: UseCase) => USE_CASE_META[value].label;

/** ID etalase PC di Tokopedia KSS; hanya listing di etalase ini yang jadi calon rekomendasi. */
export const PC_ETALASE_IDS = ['20199722', '20199989', '20199931', '21038886', '20199805', '26130646', '38615420'] as const;
/** Etalase yang berarti perkantoran. */
const OFFICE_ETALASE = new Set(['20199722', '20199805', '38615420']);

/** Server, mining, dan perangkat khusus tidak masuk pemandu (tetap ada di /toko). */
export function isExcludedPc(text: string): boolean {
  return /xeon|server|rackmount|mining|\brig\b|jetson|karaoke|laptop|notebook/i.test(text);
}

// ───────────── VGA ─────────────

export interface GpuInfo {
  vendor: 'nvidia' | 'amd' | 'intel' | null;
  /** 0 = tanpa VGA terpisah; 1 = dasar; 2 = menengah; 3 = atas-menengah; 4 = tinggi. */
  tier: 0 | 1 | 2 | 3 | 4;
  vramGb: number | null;
  workstation: boolean;
  /** RTX generasi modern (cocok untuk CUDA). */
  rtx: boolean;
}

const NO_GPU: GpuInfo = { vendor: null, tier: 0, vramGb: null, workstation: false, rtx: false };

function nvidiaTier(n: number): 0 | 1 | 2 | 3 | 4 {
  if ([5090, 5080, 5070, 4090, 4080, 4070, 3090, 3080].includes(n)) return 4;
  if ([5060, 4060, 3070, 3060].includes(n)) return 3;
  if ([5050, 3050, 2060, 2070, 2080, 1660, 1070, 1080].includes(n)) return 2;
  return 1;
}

const NVIDIA_VRAM: Record<number, number> = {
  5090: 32, 5080: 16, 5070: 12, 5060: 8, 5050: 8,
  4090: 24, 4080: 16, 4070: 12, 4060: 8,
  3090: 24, 3080: 10, 3070: 8, 3060: 12, 3050: 8,
  2080: 8, 2070: 8, 2060: 6,
};

/** Membaca VGA dari teks bebas (spesifikasi paket atau judul listing). */
export function parseGpu(text: string): GpuInfo {
  const t = text.replace(/\s+/g, ' ');
  if (/quadro|rtx\s*a\d{3,4}|rtx\s*pro|radeon pro|firepro/i.test(t)) {
    return { vendor: 'nvidia', tier: 2, vramGb: null, workstation: true, rtx: /rtx/i.test(t) };
  }
  const rtx = /\b(?:rtx|gtx)\s*-?\s*(\d{3,4})\s*(ti\s*super|ti|super)?(?:\s*(\d{1,2})\s*gb)?/i.exec(t);
  if (rtx) {
    const n = Number(rtx[1]);
    const explicit = rtx[3] ? Number(rtx[3]) : null;
    const isRtx = /rtx/i.test(rtx[0]);
    return {
      vendor: 'nvidia',
      tier: nvidiaTier(n),
      vramGb: explicit ?? NVIDIA_VRAM[n] ?? (n === 1660 ? 6 : n >= 1000 && n < 1700 ? 4 : null),
      workstation: false,
      rtx: isRtx && n >= 2000,
    };
  }
  const bare = /(?<![\w-])(50(?:90|80|70|60|50)|40(?:90|80|70|60)|30(?:90|80|70|60|50))\s*(?:ti|super)?(?:\s*(\d{1,2})\s*gb)?(?![\w])/i.exec(t);
  if (bare) {
    const n = Number(bare[1]);
    return { vendor: 'nvidia', tier: nvidiaTier(n), vramGb: bare[2] ? Number(bare[2]) : (NVIDIA_VRAM[n] ?? null), workstation: false, rtx: true };
  }
  const gt = /\bgt\s*-?\s*(\d{3,4})\b/i.exec(t);
  if (gt) return { vendor: 'nvidia', tier: 1, vramGb: 2, workstation: false, rtx: false };
  const rx = /\brx\s*-?\s*(\d{3,4})\s*(xt|gre)?(?:\s*(\d{1,2})\s*gb)?/i.exec(t);
  if (rx) {
    const n = Number(rx[1]);
    const xt = Boolean(rx[2]);
    let tier: 0 | 1 | 2 | 3 | 4 = 2;
    if (n >= 9070 || n >= 7800 || n === 6800 || n === 6900) tier = 4;
    else if (n === 9060 || n === 7700 || n === 6700 || (n === 7600 && xt)) tier = 3;
    else if (n === 7600 || n === 6600 || n === 5700 || n === 5600 || n === 580 || n === 590 || n === 570) tier = 2;
    else if (n < 600 || n === 6400 || n === 6500) tier = 1;
    return { vendor: 'amd', tier, vramGb: rx[3] ? Number(rx[3]) : n === 580 ? 8 : null, workstation: false, rtx: false };
  }
  if (/\barc\s*[ab]\d{3}/i.test(t)) return { vendor: 'intel', tier: 2, vramGb: null, workstation: false, rtx: false };
  // "VGA 4GB" tanpa model: dasar sampai menengah menurut ukuran memori.
  const generic = /\b(?:vga|gpu|graphic(?:s)? card|kartu grafis)\b[^\d]{0,12}(\d{1,2})\s*gb/i.exec(t);
  if (generic) {
    const gb = Number(generic[1]);
    return { vendor: null, tier: gb >= 6 ? 2 : 1, vramGb: gb, workstation: false, rtx: false };
  }
  if (/\b(?:vga|gpu)\b/i.test(t) && !/tanpa vga|no vga|onboard|integrated|iGPU/i.test(t)) {
    return { vendor: null, tier: 1, vramGb: null, workstation: false, rtx: false };
  }
  return NO_GPU;
}

// ───────────── CPU dan RAM ─────────────

/** Kelas CPU 3/5/7/9; 0 bila tidak terbaca. Bila banyak pilihan ("i3 / i5 / i7"), kelas tertinggi. */
export function parseCpuClass(text: string): 0 | 3 | 5 | 7 | 9 {
  let best = 0;
  const re = /\b(?:core\s*(?:ultra\s*)?|ryzen\s*|i)([3579])(?:[-\s]?\d{3,5}[a-z]*)?\b/gi;
  for (const m of text.matchAll(re)) best = Math.max(best, Number(m[1]));
  return best as 0 | 3 | 5 | 7 | 9;
}

/** RAM sistem (bukan VRAM). Mengambil yang tertinggi bila ada beberapa. */
export function parseRamGb(text: string): number | null {
  let best: number | null = null;
  const patterns = [/\bram\s*:?\s*(\d{1,3})\s*gb/gi, /(\d{1,3})\s*gb\s*(?:ram|ddr\d?)/gi, /ddr\d\s*(\d{1,3})\s*gb/gi];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) best = Math.max(best ?? 0, Number(m[1]));
  }
  return best;
}

/** CPU APU Ryzen "G" (grafis bawaan). */
const hasApu = (text: string) => /ryzen\s*\d\s*\d{4}g\b/i.test(text);

// ───────────── Penentu jenis ─────────────

export interface UseCaseInput {
  /** Nama paket atau judul listing. */
  name: string;
  /** Teks spesifikasi tambahan (CPU, VGA, RAM) bila ada. */
  specText?: string;
  etalaseIds?: string[];
}

export interface UseCaseResult {
  useCases: UseCase[];
  /** AI dengan VRAM 8GB: tampil sebagai "AI pemula". */
  aiStarter: boolean;
}

export function analyzeUseCases({ name, specText = '', etalaseIds = [] }: UseCaseInput): UseCaseResult {
  const text = `${name} ${specText}`;
  if (isExcludedPc(text)) return { useCases: [], aiStarter: false };

  // Teks VGA dipisah dari judul agar "PC Gaming" tidak dianggap VGA.
  const gpu = parseGpu(text);
  const ram = parseRamGb(text);
  const cpu = parseCpuClass(text);
  const kwOffice = /kantor|office|trading|\baio\b|all[\s-]?in[\s-]?one|kasir|\bslim\b|\bthin\b|mini pc|sekolah|admin/i.test(text);
  const kwGame = /gaming|\bgame\b|game\b|e-?sport/i.test(text);
  const kwDesain = /desain|design|editing|render|workstation|multimedia/i.test(text);
  const kwAi = /\bai\b|llm|stable diffusion|deep learning/i.test(text);
  const officeShelf = etalaseIds.some((id) => OFFICE_ETALASE.has(id));
  const tier = gpu.tier;
  const set = new Set<UseCase>();

  if (tier === 0 || (tier === 1 && ram !== null && ram <= 16 && !kwGame && !kwDesain) || ((kwOffice || officeShelf) && tier <= 1 && !kwGame)) {
    set.add('office');
  }
  if (tier >= 2 || (tier >= 1 && gpu.vendor !== null) || (kwGame && tier >= 1) || (kwGame && hasApu(text))) set.add('gaming');
  if (gpu.workstation || (tier >= 2 && (cpu >= 7 || (ram ?? 0) >= 32)) || (kwDesain && tier >= 1)) set.add('desain');

  let aiStarter = false;
  if (gpu.vendor === 'nvidia' && gpu.rtx && tier >= 3) {
    const vram = gpu.vramGb ?? 0;
    const enoughRam = (ram ?? 0) >= 32 || (ram === null && kwAi);
    if (enoughRam && vram >= 12) set.add('ai');
    else if (enoughRam && vram >= 8) {
      set.add('ai');
      aiStarter = true;
    }
  }

  if (!set.has('ai') && kwAi && gpu.rtx && tier >= 2 && (ram ?? 0) >= 32) {
    set.add('ai');
    aiStarter = true;
  }

  return { useCases: USE_CASES.filter((id) => set.has(id)), aiStarter };
}

export function inferUseCases(input: UseCaseInput): UseCase[] {
  return analyzeUseCases(input).useCases;
}

/** Teks spesifikasi paket (CPU, VGA, RAM) untuk `analyzeUseCases`. */
export function specsToText(specs: Array<{ category: string; name: string }>): string {
  return specs
    .filter((row) => ['cpu', 'gpu', 'ram'].includes(row.category))
    .map((row) => (row.category === 'ram' ? `RAM ${row.name}` : row.name))
    .join(' ');
}

/** Paket tanpa jenis tidak muncul di pemandu; dipakai peringatan admin. */
export const hasUseCase = (list: readonly UseCase[]) => list.length > 0;

/** "Rp 8 jt" untuk ringkasan; angka bulat saja. */
export function formatBudgetShort(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `Rp ${Number.isInteger(jt) ? jt : jt.toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  }
  return `Rp ${value.toLocaleString('id-ID')}`;
}

export const BUDGET_MIN = 2_000_000;
export const BUDGET_MAX = 250_000_000;

/** "8jt", "8,5 juta", "8.000.000", "8000000" → rupiah; null bila tidak terbaca atau di luar rentang. */
export function parseBudget(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase().replace(/^rp\.?\s*/, '');
  if (!s) return null;
  let value: number;
  const juta = /^(\d+(?:[.,]\d+)?)\s*(?:jt|juta)$/.exec(s);
  if (juta) {
    value = Math.round(Number(juta[1].replace(',', '.')) * 1_000_000);
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(s) || /^\d+$/.test(s)) {
    value = Number(s.replace(/\./g, ''));
  } else {
    return null;
  }
  if (!Number.isFinite(value) || value < BUDGET_MIN || value > BUDGET_MAX) return null;
  return value;
}
