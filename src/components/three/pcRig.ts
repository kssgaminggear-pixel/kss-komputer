/**
 * Panggung studio untuk model PC: cahaya, mode tampilan, pose bagian, dan bingkai kamera.
 * Dipakai oleh 3D di browser dan oleh pembuat gambar cadangan agar keduanya tampak sama.
 */
import * as THREE from 'three';
import { buildPcModel, type PartName } from './pcModel';

export type SceneMode = 'rakit' | 'cleaning' | 'upgrade' | 'isi';

interface ModeSpec {
  /** Seberapa jauh tiap bagian diurai (0 = terpasang, 1 = penuh). */
  explode: Partial<Record<PartName, number>>;
  highlight: PartName[];
  /** Redupkan bagian yang tidak disorot. */
  dim: boolean;
  /** Bagian yang bolak-balik terpasang dan terlepas selama diputar. */
  cycle: PartName[];
  /** Panel kaca hanya ikut tampil saat seluruh PC diurai. */
  glass: boolean;
  /** Geseran titik pandang dari tengah model dan pembesaran (1 = seluruh PC). */
  view?: { x: number; y: number; zoom: number };
}

const ALL: PartName[] = ['case', 'glass', 'board', 'cooler', 'ram', 'gpu', 'ssd', 'psu', 'fans', 'cables'];

const MODES: Record<SceneMode, ModeSpec> = {
  rakit: { explode: Object.fromEntries(ALL.map((name) => [name, 1])), highlight: [], dim: false, cycle: ALL, glass: true },
  cleaning: {
    explode: { cooler: 0.6 },
    highlight: ['cooler', 'fans'],
    dim: true,
    cycle: [],
    glass: false,
    view: { x: 0, y: 0, zoom: 0.97 },
  },
  upgrade: {
    explode: { ram: 0.7, ssd: 0.7 },
    highlight: ['ram', 'ssd'],
    dim: true,
    cycle: ['ram', 'ssd'],
    glass: false,
    view: { x: 0, y: 0, zoom: 0.97 },
  },
  isi: { explode: {}, highlight: [], dim: false, cycle: [], glass: false },
};

/** Mode "isi" (detail paket): kaca samping dibuka, sorotan mengikuti bagian yang dipilih. */
export function specFor(mode: SceneMode, focus: PartName | null): ModeSpec {
  if (mode !== 'isi' || !focus) return MODES[mode];
  const explode: ModeSpec['explode'] = {};
  if (focus !== 'case') explode[focus] = 0.6;
  return { explode, highlight: [focus], dim: true, cycle: [], glass: false };
}

export const BASE_YAW = THREE.MathUtils.degToRad(34);
export const BASE_PITCH = THREE.MathUtils.degToRad(13);
const FOV = 24;
const FIT_MARGIN = 0.9;
const ACCENT = new THREE.Color('#ea580c');
const SHADE = new THREE.Color('#15171a');

/** Softbox buatan sendiri yang dibakar menjadi peta lingkungan. */
function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0.045, 0.045, 0.05);
  const card = (w: number, h: number, color: string, power: number, position: [number, number, number]) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })
    );
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  card(9, 6, '#ffffff', 2.6, [0, 11, 3]);
  card(1.2, 9, '#ffffff', 4.2, [-9, 1, 4]);
  card(0.9, 9, '#fff3e4', 3.4, [10, 2, 2]);
  card(7, 3.5, '#ffd9b0', 1.1, [3, 3, -10]);
  card(8, 5, '#dfe8f2', 0.55, [-2, 2, 12]);
  card(14, 14, '#3a352f', 0.5, [0, -9, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(studio, 0.02);
  pmrem.dispose();
  studio.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    (object.material as THREE.Material).dispose();
  });
  return target;
}

export function shadowLight(color: string, power: number, position: [number, number, number], size: number) {
  const light = new THREE.DirectionalLight(color, power);
  light.position.set(...position);
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  Object.assign(light.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  light.shadow.bias = -0.0002;
  light.shadow.normalBias = 0.015;
  light.shadow.radius = 4;
  return light;
}

export function createRig(renderer: THREE.WebGLRenderer, shadowSize = 1024) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.3;

  const scene = new THREE.Scene();
  const environment = studioEnvironment(renderer);
  scene.environment = environment.texture;

  const key = shadowLight('#fff4e8', 2.6, [3.5, 7, 7], shadowSize);
  scene.add(key);
  const plain = (color: string, power: number, position: [number, number, number]) => {
    const light = new THREE.DirectionalLight(color, power);
    light.position.set(...position);
    scene.add(light);
  };
  plain('#f3efe8', 0.7, [-2, 1.5, 9]);
  plain('#bcd4ff', 1.7, [7, 3, -5]);
  plain('#ffd2a8', 0.8, [-7, 4, -3]);
  // Cahaya hangat dari LED ke bagian dalam casing.
  for (const position of [[1.55, 0.7, 0.2], [-0.55, 1.1, 0.45], [-0.6, -0.1, 0.8]]) {
    const light = new THREE.PointLight('#ffbe86', 0.45, 3.2, 2);
    light.position.fromArray(position);
    scene.add(light);
  }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.475;
  floor.receiveShadow = true;
  scene.add(floor);

  const { root, parts, spinners } = buildPcModel();
  scene.add(root);
  root.updateMatrixWorld(true);
  const bounds = new Map(parts.map((p) => [p.name, new THREE.Box3().setFromObject(p.group)]));
  const camera = new THREE.PerspectiveCamera(FOV, 4 / 3, 0.5, 80);

  const box = new THREE.Box3();
  const piece = new THREE.Box3();
  const centre = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const toCamera = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const target = new THREE.Vector3();
  const direction = (vector: THREE.Vector3, yaw: number, pitch: number) =>
    vector.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

  /** Geser bagian, atur sorotan, dan tampilkan kaca sesuai mode. */
  function pose(
    progress: Map<PartName, number>,
    tones: Map<PartName, { accent: number; shade: number }>,
    glass: boolean
  ) {
    for (const part of parts) {
      part.group.position.copy(part.offset).multiplyScalar(progress.get(part.name) ?? 0);
      if (part.name === 'glass') part.group.visible = glass;
      const { accent, shade } = tones.get(part.name)!;
      for (const { material, base, emissive, emissiveIntensity } of part.materials) {
        const lit = emissive.getHex() !== 0;
        material.color.copy(base).lerp(ACCENT, accent * (lit ? 0 : 0.42)).lerp(SHADE, shade * 0.72);
        if (lit) material.emissiveIntensity = emissiveIntensity * (1 - shade * 0.8);
        else material.emissive.copy(ACCENT).multiplyScalar(accent * 0.14);
      }
    }
  }

  /**
   * Jarak kamera terkecil yang memuat semua bagian yang tampil.
   * Dihitung pada sudut dasar agar kamera tidak maju-mundur saat model diayun atau digeser.
   */
  function aim(yaw: number, pitch: number, view: { x: number; y: number; zoom: number }) {
    box.makeEmpty();
    for (const part of parts) {
      if (!part.group.visible) continue;
      box.union(piece.copy(bounds.get(part.name)!).translate(part.group.position));
    }
    box.getCenter(centre);
    direction(toCamera, BASE_YAW, BASE_PITCH);
    right.set(0, 1, 0).cross(toCamera).normalize();
    up.copy(toCamera).cross(right);
    const tanY = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * FIT_MARGIN;
    const tanX = tanY * camera.aspect;
    let distance = 0;
    for (let i = 0; i < 8; i += 1) {
      corner
        .set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
        .sub(centre);
      const need = Math.max(Math.abs(corner.dot(right)) / tanX, Math.abs(corner.dot(up)) / tanY);
      distance = Math.max(distance, need + corner.dot(toCamera));
    }
    target.set(centre.x + view.x, centre.y + view.y, centre.z);
    camera.position.copy(direction(toCamera, yaw, pitch)).multiplyScalar(distance * view.zoom).add(target);
    camera.lookAt(target);
  }

  function dispose() {
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as THREE.MeshStandardMaterial[]) {
        material.map?.dispose();
        material.alphaMap?.dispose();
        material.dispose();
      }
      if (object instanceof THREE.InstancedMesh) object.dispose();
    });
    key.shadow.dispose();
    environment.dispose();
  }

  return { scene, camera, key, floor, root, parts, spinners, pose, aim, dispose };
}
