// Satu sumber kebijakan gerak: dipakai transisi halaman dan panggung 3D.

/** Arah transisi mengikuti hierarki navigasi. Back/forward browser tidak membawa tipe. */
export const NAV_FORWARD = ['nav-forward'];
export const NAV_BACK = ['nav-back'];
export const NAV_TAB = ['nav-tab'];

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

type DeviceHints = { connection?: { saveData?: boolean }; deviceMemory?: number };

/** Perangkat lemah atau mode hemat data: gerak disederhanakan. */
export function isLiteDevice(): boolean {
  const hints = navigator as Navigator & DeviceHints;
  if (hints.connection?.saveData) return true;
  return (hints.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency || 8) < 4;
}

export function canRun3d(): boolean {
  if (window.matchMedia(REDUCED_MOTION).matches || isLiteDevice()) return false;
  return Boolean(document.createElement('canvas').getContext('webgl2'));
}
