// Aturan slot gambar; dipakai `npm run media:check` dan unit test.
import path from 'node:path';

/** Slot yang hanya boleh berisi foto asli. */
const PHOTO_ONLY = /^(toko|paket|lookbook|qc|bengkel|tim)\./;
/** Gambar 1K lulus ambang ketajaman bila lebarnya minimal 1,5x lebar tampil. */
const MIN_DENSITY = 1.5;

/** Daftar berkas video yang dirujuk sebuah slot, beserta layar dan formatnya. */
export function videoFiles(slot) {
  return ['mobile', 'desktop'].flatMap((screen) =>
    ['webm', 'mp4'].flatMap((format) => {
      const url = slot.video?.[screen]?.[format];
      return url ? [{ url, screen, format }] : [];
    })
  );
}

function validateVideo(id, slot) {
  const errors = [];
  const { source, mobile, desktop } = slot.video;
  if (source !== 'ai' && source !== 'owner') errors.push(`${id}: sumber video tidak dikenal`);
  if (source === 'ai' && slot.kind !== 'illustration') errors.push(`${id}: video AI hanya untuk slot ilustrasi`);
  if (!mobile && !desktop) errors.push(`${id}: video tanpa klip`);
  if ([mobile, desktop].some((clip) => clip && !clip.mp4)) errors.push(`${id}: klip video wajib punya mp4`);
  for (const { url } of videoFiles(slot)) {
    if (!url.startsWith('/videos/')) errors.push(`${id}: video harus di /videos/: ${url}`);
    if (path.posix.basename(url).startsWith('ilu-') !== (source === 'ai')) {
      errors.push(`${id}: awalan "ilu-" tidak cocok dengan sumber video: ${url}`);
    }
  }
  return errors;
}

export function validateSlots(slots, manifest) {
  const errors = [];
  for (const [id, slot] of Object.entries(slots)) {
    if (!slot.alt) errors.push(`${id}: alt kosong`);
    if (slot.kind !== 'photo' && slot.kind !== 'illustration') errors.push(`${id}: kind tidak dikenal`);
    if (slot.kind === 'illustration' && PHOTO_ONLY.test(id)) errors.push(`${id}: slot ini wajib foto asli`);
    if (slot.kind === 'illustration' && !slot.alt?.startsWith('Ilustrasi')) {
      errors.push(`${id}: alt ilustrasi harus diawali "Ilustrasi"`);
    }
    if (!slot.desktop) errors.push(`${id}: desktop kosong`);

    for (const url of [slot.desktop, slot.mobile, slot.fallback].filter(Boolean)) {
      const entry = manifest[url];
      if (!entry) {
        errors.push(`${id}: file tidak ada di manifest: ${url}`);
        continue;
      }
      const illustrated = path.posix.basename(url).startsWith('ilu-');
      const expected = url === slot.fallback ? false : slot.kind === 'illustration';
      if (illustrated !== expected) errors.push(`${id}: awalan "ilu-" tidak cocok dengan jenis slot: ${url}`);
    }

    if (slot.video) errors.push(...validateVideo(id, slot));

    // Versi mobile hanya tampil di layar sempit, jadi batas lebar berlaku untuk desktop.
    const width = manifest[slot.desktop]?.width;
    if (width && slot.maxCssWidth && width < slot.maxCssWidth * MIN_DENSITY) {
      errors.push(`${id}: lebar ${width}px kurang untuk tampil ${slot.maxCssWidth}px`);
    }
  }
  return errors;
}
