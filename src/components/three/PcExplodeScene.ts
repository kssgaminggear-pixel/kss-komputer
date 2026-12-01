/**
 * Scene "Bedah PC". Modul ini (beserta three) hanya dimuat lewat import() dinamis.
 * Menggambar hanya saat diperlukan dan berhenti total di luar layar atau saat tab tersembunyi.
 */
import * as THREE from 'three';
import type { PartName } from './pcModel';
import { BASE_PITCH, BASE_YAW, createRig, specFor, type SceneMode } from './pcRig';

export type { SceneMode };

export interface SceneHandle {
  setMode: (mode: SceneMode) => void;
  setPaused: (paused: boolean) => void;
  /** Hanya berlaku pada mode "isi": satu bagian disorot dan sedikit dilepas. */
  setFocus: (part: PartName | null) => void;
  dispose: () => void;
}

const WHOLE = { x: 0, y: 0, zoom: 1 };
const MAX_YAW = 0.6;
const MAX_PITCH = 0.18;
/** Satu siklus: terurai 4 detik, terpasang 2 detik. */
const CYCLE_SECONDS = 6;
/** Ayunan pelan: sekitar 4 derajat ke tiap sisi, satu putaran 20 detik. */
const SWAY = 0.07;
const SWAY_SPEED = (Math.PI * 2) / 20;
const SETTLE = 0.002;

export function createPcScene(canvas: HTMLCanvasElement, initial: SceneMode, onReady: () => void): SceneHandle {
  const started = performance.now();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const rig = createRig(renderer);
  // Bayangan hanya dihitung ulang saat ada bagian yang berpindah.
  renderer.shadowMap.autoUpdate = false;
  const { scene, camera, parts, spinners } = rig;
  const view = { ...(specFor(initial, null).view ?? WHOLE) };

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
  const tones = new Map<PartName, { accent: number; shade: number }>(parts.map((p) => [p.name, { accent: 0, shade: 0 }]));
  let glassShown = false;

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
    let shifted = false;

    for (const part of parts) {
      let target = spec.explode[part.name] ?? 0;
      if (spec.cycle.includes(part.name) && !open) target = 0;
      // Saat dijeda, posisi bagian yang bersiklus dibekukan; pergantian tab tetap dianimasikan.
      const current = progress.get(part.name)!;
      const next = current + (target - current) * ease;
      if (Math.abs(target - next) > SETTLE) {
        moving = true;
        shifted = true;
      }
      progress.set(part.name, next);

      const tone = tones.get(part.name)!;
      const accent = spec.highlight.includes(part.name) ? 1 : 0;
      const shade = spec.dim && !accent ? 1 : 0;
      tone.accent += (accent - tone.accent) * ease;
      tone.shade += (shade - tone.shade) * ease;
      if (Math.abs(accent - tone.accent) > SETTLE || Math.abs(shade - tone.shade) > SETTLE) moving = true;
    }
    if (spec.glass !== glassShown) shifted = true;
    glassShown = spec.glass;

    const goal = spec.view ?? WHOLE;
    for (const key of ['x', 'y', 'zoom'] as const) {
      view[key] += (goal[key] - view[key]) * ease;
      if (Math.abs(goal[key] - view[key]) > SETTLE) moving = true;
    }

    if (!paused) for (const rotor of spinners) rotor.rotation.z -= delta * 3.2;
    rig.pose(progress, tones, glassShown);
    const sway = Math.sin(clock * SWAY_SPEED) * SWAY;
    rig.aim(BASE_YAW + sway - user.yaw, BASE_PITCH + user.pitch, view);
    if (shifted || !ready) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);

    if (!ready) {
      ready = true;
      // Dipakai uji anggaran performa.
      let meshes = 0;
      let triangles = 0;
      rig.root.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        meshes += 1;
        const { index, attributes } = object.geometry as THREE.BufferGeometry;
        const faces = (index ? index.count : attributes.position.count) / 3;
        triangles += faces * (object instanceof THREE.InstancedMesh ? object.count : 1);
      });
      canvas.dataset.meshes = String(meshes);
      canvas.dataset.triangles = String(Math.round(triangles));
      canvas.dataset.buildMs = String(Math.round(performance.now() - started));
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
      rig.dispose();
      renderer.dispose();
    },
  };
}
