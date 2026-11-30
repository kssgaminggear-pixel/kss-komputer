/**
 * Scene "Bedah PC". Modul ini (beserta three) hanya dimuat lewat import() dinamis.
 * Menggambar hanya saat diperlukan dan berhenti total di luar layar atau saat tab tersembunyi.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildPcModel, type PartName } from './pcModel';

export type SceneMode = 'rakit' | 'cleaning' | 'upgrade' | 'isi';

export interface SceneHandle {
  setMode: (mode: SceneMode) => void;
  setPaused: (paused: boolean) => void;
  /** Hanya berlaku pada mode "isi": satu bagian disorot dan sedikit dilepas. */
  setFocus: (part: PartName | null) => void;
  dispose: () => void;
}

interface ModeSpec {
  /** Seberapa jauh tiap bagian diurai (0 = terpasang, 1 = penuh). */
  explode: Partial<Record<PartName, number>>;
  highlight: PartName[];
  /** Redupkan bagian yang tidak disorot. */
  dim: boolean;
  /** Bagian yang bolak-balik terpasang dan terlepas selama diputar. */
  cycle: PartName[];
  /** Titik yang dilihat kamera dan jaraknya (1 = seluruh PC). */
  view?: { x: number; y: number; zoom: number };
}

const WHOLE = { x: 0, y: -0.05, zoom: 1 };

const ALL: PartName[] = ['case', 'glass', 'board', 'cooler', 'ram', 'gpu', 'ssd', 'psu', 'fans', 'cables'];

const MODES: Record<SceneMode, ModeSpec> = {
  rakit: { explode: Object.fromEntries(ALL.map((name) => [name, 1])), highlight: ['cables'], dim: false, cycle: ALL },
  cleaning: {
    explode: { glass: 1, cooler: 0.75 },
    highlight: ['cooler', 'fans'],
    dim: true,
    cycle: [],
    view: { x: -0.25, y: 0.3, zoom: 0.9 },
  },
  upgrade: {
    explode: { glass: 1, ram: 0.7, ssd: 0.7 },
    highlight: ['ram', 'ssd'],
    dim: true,
    cycle: ['ram', 'ssd'],
    view: { x: 0, y: 0.35, zoom: 0.9 },
  },
  isi: { explode: { glass: 1 }, highlight: [], dim: false, cycle: [] },
};

/** Mode "isi" (detail paket): kaca samping dibuka, sorotan mengikuti bagian yang dipilih. */
function specFor(mode: SceneMode, focus: PartName | null): ModeSpec {
  if (mode !== 'isi' || !focus) return MODES[mode];
  const explode: ModeSpec['explode'] = { glass: 1 };
  if (focus !== 'case') explode[focus] = 0.6;
  return { explode, highlight: [focus], dim: true, cycle: [] };
}

const ACCENT = new THREE.Color('#ea580c');
const SHADE = new THREE.Color('#202328');
const BASE_YAW = -0.42;
const BASE_PITCH = 0.14;
const MAX_YAW = 0.6;
const MAX_PITCH = 0.18;
/** Satu siklus: terurai 4 detik, terpasang 2 detik. */
const CYCLE_SECONDS = 6;
const SETTLE = 0.002;

/** Bayangan kontak tiruan: tekstur dibuat dari kode, tanpa peta bayangan yang berat. */
function buildContactShadow() {
  const size = 128;
  const paper = document.createElement('canvas');
  paper.width = paper.height = size;
  const context = paper.getContext('2d');
  if (context) {
    const fade = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    fade.addColorStop(0, 'rgba(0,0,0,0.55)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = fade;
    context.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(paper);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 3.4),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, -2.54, 0);
  return { mesh, texture };
}

export function createPcScene(canvas: HTMLCanvasElement, initial: SceneMode, onReady: () => void): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  const sun = new THREE.DirectionalLight('#ffffff', 1.4);
  sun.position.set(3, 5, 6);
  scene.add(sun);

  const { root, parts, spinners } = buildPcModel();
  scene.add(root);
  const shadow = buildContactShadow();
  root.add(shadow.mesh);
  const view = { ...(MODES[initial].view ?? WHOLE) };
  const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.1, 100);

  let mode = initial;
  let paused = false;
  let focus: PartName | null = null;
  let visible = false;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let ready = false;
  let drag: { x: number; y: number; yaw: number; pitch: number } | null = null;
  const user = { yaw: 0, pitch: 0 };
  const progress = new Map<PartName, number>(parts.map((p) => [p.name, 0]));
  const light = new Map<PartName, { accent: number; shade: number }>(parts.map((p) => [p.name, { accent: 0, shade: 0 }]));

  const request = () => {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render);
  };

  function render(now: number) {
    frame = 0;
    const delta = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    if (!paused) clock += delta;

    const spec = specFor(mode, focus);
    const open = clock % CYCLE_SECONDS < 4;
    const ease = 1 - Math.exp(-delta * 5);
    let moving = false;

    for (const item of parts) {
      let target = spec.explode[item.name] ?? 0;
      if (spec.cycle.includes(item.name) && !open) target = 0;
      // Saat dijeda, posisi bagian yang bersiklus dibekukan; pergantian tab tetap dianimasikan.
      const current = progress.get(item.name)!;
      const next = current + (target - current) * ease;
      if (Math.abs(target - next) > SETTLE) moving = true;
      progress.set(item.name, next);
      item.group.position.copy(item.offset).multiplyScalar(next);

      const tone = light.get(item.name)!;
      const accent = spec.highlight.includes(item.name) ? 1 : 0;
      const shade = spec.dim && !accent ? 1 : 0;
      tone.accent += (accent - tone.accent) * ease;
      tone.shade += (shade - tone.shade) * ease;
      if (Math.abs(accent - tone.accent) > SETTLE || Math.abs(shade - tone.shade) > SETTLE) moving = true;
      for (const { material, base } of item.materials) {
        material.color.copy(base).lerp(ACCENT, tone.accent * 0.9).lerp(SHADE, tone.shade * 0.6);
      }
      const pane = item.group.userData.pane as THREE.MeshStandardMaterial | undefined;
      if (pane) pane.opacity = 0.1 * (1 - next);
    }

    if (!paused) for (const rotor of spinners) rotor.rotation.z -= delta * 3.2;
    const sway = Math.sin(clock * 0.35) * 0.16;
    root.rotation.set(BASE_PITCH + user.pitch, BASE_YAW + user.yaw + sway, 0);

    // Kamera mundur saat bagian terurai agar semuanya tetap muat.
    const spread = Math.max(...parts.filter((p) => p.name !== 'glass').map((p) => progress.get(p.name)!));
    const fit = Math.max(1, 1.34 / camera.aspect);
    const goal = spec.view ?? WHOLE;
    for (const key of ['x', 'y', 'zoom'] as const) {
      view[key] += (goal[key] - view[key]) * ease;
      if (Math.abs(goal[key] - view[key]) > SETTLE) moving = true;
    }
    camera.position.set(view.x, view.y + 0.55, (11.4 + spread * 4.2) * fit * view.zoom);
    camera.lookAt(view.x, view.y, 0);

    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      // Dipakai uji anggaran performa.
      let meshes = 0;
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) meshes += 1;
      });
      canvas.dataset.meshes = String(meshes);
      canvas.dataset.triangles = String(renderer.info.render.triangles);
      onReady();
    }
    if (!paused || moving || drag) request();
    else last = 0;
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    request();
  });
  resize.observe(canvas);

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    request();
  });
  intersection.observe(canvas);

  const onVisibility = () => {
    last = 0;
    request();
  };
  const onDown = (event: PointerEvent) => {
    drag = { x: event.clientX, y: event.clientY, yaw: user.yaw, pitch: user.pitch };
    canvas.setPointerCapture(event.pointerId);
    request();
  };
  const onMove = (event: PointerEvent) => {
    if (!drag) return;
    user.yaw = THREE.MathUtils.clamp(drag.yaw + (event.clientX - drag.x) / 220, -MAX_YAW, MAX_YAW);
    user.pitch = THREE.MathUtils.clamp(drag.pitch + (event.clientY - drag.y) / 400, -MAX_PITCH, MAX_PITCH);
    request();
  };
  const onUp = () => {
    drag = null;
  };
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  return {
    setMode(next) {
      mode = next;
      clock = 0;
      request();
    },
    setPaused(next) {
      paused = next;
      last = 0;
      request();
    },
    setFocus(next) {
      focus = next;
      request();
    },
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) material.dispose();
      });
      shadow.texture.dispose();
      environment.dispose();
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
