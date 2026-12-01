/**
 * Model PC bergaya, dibuat seluruhnya dari kode: tanpa berkas model, foto, logo, atau teks.
 * Satuan 1 = 100 mm. x = kedalaman (depan +x), y = tinggi, z = lebar (sisi kaca +z).
 * Setiap bagian berupa grup terpisah sehingga bisa diurai dan disorot per layanan.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type PartName = 'case' | 'glass' | 'board' | 'cooler' | 'ram' | 'gpu' | 'ssd' | 'psu' | 'fans' | 'cables';

export interface PartMaterial {
  material: THREE.MeshStandardMaterial;
  base: THREE.Color;
  emissive: THREE.Color;
  emissiveIntensity: number;
}

export interface Part {
  name: PartName;
  group: THREE.Group;
  /** Pergeseran saat terurai penuh. */
  offset: THREE.Vector3;
  /** Material milik bagian ini saja, agar bisa diredupkan atau disorot sendiri. */
  materials: PartMaterial[];
}

type Vec = [number, number, number];

/** Warna casing krem "Bengkel hangat". */
const T = {
  shell: '#e4dccd',
  shellRough: 0.46,
  trim: '#b9b1a3',
  inner: '#cfc6b5',
  plastic: '#1d2024',
  spread: '#e4dccd',
  sleeveA: '#efe8da',
  sleeveB: '#c8794f',
};

let seed = 7;
/** Acak tetap, sehingga model di browser sama dengan gambar cadangannya. */
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function canvasTexture(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  { srgb = true, repeat }: { srgb?: boolean; repeat?: [number, number] } = {}
) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const context = c.getContext('2d');
  if (context) draw(context, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

/** Jalur PCB: garis ortogonal dan 45 derajat, titik solder, tanpa teks. */
function pcbTexture() {
  return canvasTexture(1024, 1280, (g, w, h) => {
    g.fillStyle = '#16191d';
    g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let i = 0; i < 260; i += 1) {
      let x = rand() * w;
      let y = rand() * h;
      const n = 2 + Math.floor(rand() * 3);
      const bus = 1 + Math.floor(rand() * 5);
      const pts = [[x, y]];
      for (let k = 0; k < n; k += 1) {
        const len = 30 + rand() * 150;
        const dir = Math.floor(rand() * 8) * (Math.PI / 4);
        x += Math.cos(dir) * len;
        y += Math.sin(dir) * len;
        pts.push([x, y]);
      }
      g.strokeStyle = rand() > 0.85 ? '#46525c' : '#272e35';
      g.lineWidth = 1.6;
      for (let b = 0; b < bus; b += 1) {
        g.beginPath();
        pts.forEach(([px, py], j) => g[j ? 'lineTo' : 'moveTo'](px + b * 5, py + b * 5));
        g.stroke();
      }
      g.fillStyle = '#8a8268';
      g.beginPath();
      g.arc(pts[0][0], pts[0][1], 2.6, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 900; i += 1) {
      g.fillStyle = rand() > 0.5 ? '#6d747c' : '#0b0d0f';
      g.fillRect(rand() * w, rand() * h, 3 + rand() * 9, 3 + rand() * 4);
    }
  });
}

/** Lubang heksagon untuk panel mesh (putih = bahan, hitam = lubang). */
function hexAlpha(repeat: [number, number]) {
  return canvasTexture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#000';
      const cols = 8;
      const dx = w / cols;
      const rows = 9;
      const dy = h / rows;
      for (let r = -1; r <= rows; r += 1) {
        for (let c = -1; c <= cols; c += 1) {
          const cx = c * dx + (r % 2 ? dx / 2 : 0);
          const cy = r * dy;
          g.beginPath();
          for (let k = 0; k < 6; k += 1) {
            const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
            g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * dx * 0.5, cy + Math.sin(a) * dx * 0.5);
          }
          g.fill();
        }
      }
    },
    { srgb: false, repeat }
  );
}

function roundedRect(shape: THREE.Shape, w: number, h: number, r: number) {
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function extrude(shape: THREE.Shape, depth: number, bevel = 0.01, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

/** Satu bilah kipas melengkung (menghadap +z), diberi tebal agar tepinya menangkap cahaya. */
function bladeGeometry(r0: number, r1: number, depth: number) {
  const NU = 8;
  const NV = 8;
  const pos: number[] = [];
  const idx: number[] = [];
  const T = 0.008;
  for (let side = 0; side < 2; side += 1) {
    for (let i = 0; i <= NU; i += 1) {
      const u = i / NU;
      const r = r0 + (r1 - r0) * u;
      for (let j = 0; j <= NV; j += 1) {
        const v = j / NV;
        const chord = 0.52 + 0.3 * Math.sin(u * Math.PI * 0.62);
        const a = (v - 0.5) * chord + 0.55 * u * u;
        const z = (v - 0.5) * depth * (1 - 0.35 * u) + Math.sin(v * Math.PI) * depth * 0.18 + (side ? -T : 0);
        pos.push(Math.cos(a) * r, Math.sin(a) * r, z);
      }
    }
  }
  const row = NV + 1;
  const base = (NU + 1) * row;
  for (let i = 0; i < NU; i += 1) {
    for (let j = 0; j < NV; j += 1) {
      const a = i * row + j;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
      const b = base + a;
      idx.push(b, b + 1, b + row, b + 1, b + row + 1, b + row);
    }
  }
  const edge = (a: number, b: number) => idx.push(a, b, a + base, b, b + base, a + base);
  for (let j = 0; j < NV; j += 1) {
    edge(j + 1, j);
    edge(NU * row + j, NU * row + j + 1);
  }
  for (let i = 0; i < NU; i += 1) {
    edge(i * row, (i + 1) * row);
    edge((i + 1) * row + NV, i * row + NV);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildPcModel() {
  seed = 7;
  const root = new THREE.Group();
  const parts: Part[] = [];
  const spinners: THREE.Group[] = [];

  const pcb = pcbTexture();
  const geoCache = new Map<string, THREE.BufferGeometry>();

  const pending: [Part, Map<string, THREE.MeshStandardMaterial>][] = [];

  function part(name: PartName, explode: Vec) {
    const group = new THREE.Group();
    group.name = name;
    const mats = new Map<string, THREE.MeshStandardMaterial>();
    const mat = (key: string, make: () => THREE.MeshStandardMaterial) => {
      let found = mats.get(key);
      if (!found) {
        found = make();
        mats.set(key, found);
      }
      return found;
    };
    const std = (color: string, metalness: number, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
      mat(`s${color}${metalness}${roughness}${JSON.stringify(Object.keys(extra))}`, () =>
        new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra })
      );
    const M = {
      shell: () => mat('shell', () => new THREE.MeshPhysicalMaterial({ color: T.shell, metalness: 0.12, roughness: T.shellRough, clearcoat: 0.3, clearcoatRoughness: 0.35 })),
      inner: () => std(T.inner, 0.35, 0.6),
      trim: () => std(T.trim, 0.85, 0.3),
      plastic: () => std(T.plastic, 0.05, 0.42),
      blade: () => std('#2c3036', 0.15, 0.34, { side: THREE.DoubleSide }),
      alu: () => std('#cdd2d6', 1, 0.3),
      nickel: () => std('#ddd6ca', 1, 0.18),
      gun: () => std('#585e66', 0.9, 0.34),
      black: () => std('#0d0e10', 0.2, 0.55),
      gold: () => std('#c9a55c', 1, 0.3),
      spread: () => std(T.spread, 0.55, 0.38),
      rubber: () => std('#101113', 0, 0.75),
      sleeveA: () => std(T.sleeveA, 0, 0.62),
      sleeveB: () => std(T.sleeveB, 0, 0.62),
      led: () => std('#2a1c10', 0, 0.4, { emissive: new THREE.Color('#ffc98f'), emissiveIntensity: 1.5 }),
      ledSoft: () => std('#241a12', 0, 0.4, { emissive: new THREE.Color('#ffb877'), emissiveIntensity: 0.9 }),
      accent: () => std('#c2530f', 0.3, 0.4),
    };

    const add = (geometry: THREE.BufferGeometry, material: THREE.Material, position: Vec = [0, 0, 0], parent: THREE.Object3D = group) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    /** Semua kotak bertepi bulat; jari-jari mengikuti sisi tertipis. */
    const box = (
      size: Vec,
      position: Vec,
      material: THREE.Material,
      { r, parent }: { r?: number; parent?: THREE.Object3D } = {}
    ) => {
      const min = Math.min(...size);
      const radius = Math.min(r ?? 0.018, min * 0.42);
      const key = `b${size.join()}|${radius}`;
      if (!geoCache.has(key)) {
        geoCache.set(key, min < 0.03 ? new THREE.BoxGeometry(...size) : new RoundedBoxGeometry(...size, min < 0.09 ? 1 : 2, radius));
      }
      return add(geoCache.get(key)!, material, position, parent);
    };
    const cyl = (
      r: number,
      h: number,
      position: Vec,
      material: THREE.Material,
      axis: 'x' | 'y' | 'z' = 'y',
      { parent, seg = 24 }: { parent?: THREE.Object3D; seg?: number } = {}
    ) => {
      const g = new THREE.CylinderGeometry(r, r, h, seg);
      if (axis === 'x') g.rotateZ(Math.PI / 2);
      if (axis === 'z') g.rotateX(Math.PI / 2);
      return add(g, material, position, parent);
    };
    /** Tiap penempatan: [posisi, rotasi?, skala?]. */
    const instanced = (geometry: THREE.BufferGeometry, material: THREE.Material, placements: number[][][], parent: THREE.Object3D = group) => {
      const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
      const o = new THREE.Object3D();
      placements.forEach(([p, rot, scale], i) => {
        o.position.fromArray(p);
        o.rotation.set(...((rot ?? [0, 0, 0]) as Vec));
        o.scale.fromArray(scale ?? [1, 1, 1]);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const tube = (points: number[][], radius: number, material: THREE.Material, seg = 48) => {
      const curve = new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3().fromArray(v)), false, 'centripetal');
      return add(new THREE.TubeGeometry(curve, seg, radius, 10), material);
    };

    /** Kipas bingkai persegi; dibuat menghadap +z lalu diputar. size = sisi bingkai. */
    const fan = (
      size: number,
      position: Vec,
      rotationY = 0,
      { frame = true, blades = 9, depth = 0.25 }: { frame?: boolean; blades?: number; depth?: number } = {}
    ) => {
      const holder = new THREE.Group();
      holder.position.set(...position);
      holder.rotation.y = rotationY;
      group.add(holder);
      const R = size * 0.455;
      if (frame) {
        const shape = roundedRect(new THREE.Shape(), size, size, size * 0.09);
        const hole = new THREE.Path();
        hole.absarc(0, 0, R, 0, Math.PI * 2, true);
        shape.holes.push(hole);
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            const screw = new THREE.Path();
            screw.absarc(sx * size * 0.42, sy * size * 0.42, size * 0.028, 0, Math.PI * 2, true);
            shape.holes.push(screw);
          }
        }
        add(extrude(shape, depth, 0.016, 32), M.plastic(), [0, 0, 0], holder);
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            add(new THREE.TorusGeometry(size * 0.04, size * 0.011, 8, 20), M.rubber(), [sx * size * 0.42, sy * size * 0.42, depth / 2], holder);
          }
        }
        for (let k = 0; k < 4; k += 1) {
          const strut = box([R, size * 0.025, 0.025], [0, 0, 0], M.plastic(), { parent: holder });
          const a = (k / 4) * Math.PI * 2 + 0.4;
          strut.position.set(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, -depth * 0.36);
          strut.rotation.z = a;
        }
        add(new THREE.TorusGeometry(R * 1.015, size * 0.012, 10, 72), M.led(), [0, 0, depth / 2 - 0.004], holder);
      }
      const geo = bladeGeometry(R * 0.3, R * 0.95, depth * 0.6);
      const rotor = new THREE.Group();
      holder.add(rotor);
      spinners.push(rotor);
      instanced(geo, M.blade(), Array.from({ length: blades }, (_, i) => [[0, 0, 0], [0, 0, (i / blades) * Math.PI * 2]]), rotor);
      cyl(R * 0.34, depth * 0.62, [0, 0, 0], M.plastic(), 'z', { parent: holder, seg: 40 });
      cyl(R * 0.27, 0.012, [0, 0, depth * 0.32], M.gun(), 'z', { parent: holder, seg: 40 });
      add(new THREE.TorusGeometry(R * 0.3, size * 0.006, 8, 48), M.trim(), [0, 0, depth * 0.32], holder);
      return holder;
    };

    const entry: Part = { name, group, offset: new THREE.Vector3(...explode), materials: [] };
    pending.push([entry, mats]);
    parts.push(entry);
    root.add(group);
    return { group, M, std, mat, add, box, cyl, instanced, tube, fan };
  }

  // ───────── Casing ─────────
  {
    const p = part('case', [0, 0, -0.55]);
    const shell = p.M.shell();
    // Sisi belakang (di balik motherboard) dan tray.
    p.box([4.5, 4.6, 0.05], [0, 0, -1.125], shell);
    p.box([4.3, 4.38, 0.02], [0, 0, -1.085], p.M.inner());
    // Atap dan lantai.
    p.box([4.5, 0.1, 2.3], [0, 2.25, 0], shell, { r: 0.035 });
    p.box([4.5, 0.1, 2.3], [0, -2.25, 0], shell, { r: 0.035 });
    // Celah ventilasi atap.
    p.instanced(new RoundedBoxGeometry(0.07, 0.014, 1.5, 1, 0.006), p.M.black(), Array.from({ length: 22 }, (_, i) => [[-1.35 + i * 0.12, 2.303, -0.1]]));
    // Tombol dan port di atap.
    p.cyl(0.09, 0.035, [1.75, 2.315, 0.6], p.M.trim(), 'y');
    p.add(new THREE.TorusGeometry(0.115, 0.008, 8, 40), p.M.led(), [1.75, 2.304, 0.6]).rotation.x = Math.PI / 2;
    for (const x of [1.2, 1.45]) p.box([0.15, 0.012, 0.07], [x, 2.303, 0.6], p.M.black());
    // Rangka sisi kaca.
    for (const y of [2.17, -2.17]) p.box([4.5, 0.09, 0.07], [0, y, 1.115], shell, { r: 0.02 });
    for (const x of [-2.21, 2.21]) p.box([0.08, 4.34, 0.07], [x, 0, 1.115], shell, { r: 0.02 });
    // Dinding belakang: pelat dengan lubang kipas, braket PCIe, dan kisi.
    const back = new THREE.Shape();
    roundedRect(back, 2.22, 4.4, 0.02);
    const fanHole = new THREE.Path();
    fanHole.absarc(0.12, 1.18, 0.55, 0, Math.PI * 2, true);
    back.holes.push(fanHole);
    const backMesh = p.add(extrude(back, 0.05, 0.012), shell, [-2.225, 0, 0]);
    backMesh.rotation.y = Math.PI / 2;
    for (let i = 0; i < 7; i += 1) p.box([0.03, 0.09, 1.15], [-2.262, -0.15 - i * 0.13, -0.1], p.M.trim());
    // Dinding depan: bingkai dan kisi heksagon.
    for (const z of [-1.1, 1.1]) p.box([0.09, 4.5, 0.1], [2.3, 0, z], shell, { r: 0.04 });
    for (const y of [2.2, -2.2]) p.box([0.09, 0.1, 2.3], [2.3, y, 0], shell, { r: 0.04 });
    const mesh = p.mat('mesh', () => new THREE.MeshStandardMaterial({ color: '#cfc7b8', metalness: 0.6, roughness: 0.42, alphaMap: hexAlpha([5, 11]), alphaTest: 0.5, side: THREE.DoubleSide }));
    const front = p.add(new THREE.PlaneGeometry(2.12, 4.32), mesh, [2.325, 0, 0]);
    front.rotation.y = Math.PI / 2;
    // Penutup ruang power supply dengan jendela samping.
    p.box([3.86, 0.05, 2.12], [-0.27, -1.27, -0.02], shell, { r: 0.018 });
    const cover = roundedRect(new THREE.Shape(), 3.86, 0.93, 0.03);
    const win = new THREE.Path();
    win.moveTo(-1.66, -0.27);
    win.lineTo(-0.42, -0.27);
    win.lineTo(-0.2, 0.25);
    win.lineTo(-1.66, 0.25);
    win.closePath();
    cover.holes.push(win);
    p.add(extrude(cover, 0.05, 0.012), shell, [-0.27, -1.745, 1.015]);
    p.box([1.5, 0.014, 0.012], [0.62, -1.62, 1.048], p.M.ledSoft());
    // Grommet kabel.
    for (const [x, y, h] of [[0.6, -0.2, 0.75], [0.52, -0.78, 0.4]]) {
      p.box([0.16, h, 0.04], [x, y, -1.06], p.M.rubber(), { r: 0.05 });
    }
    // Kaki.
    for (const x of [-1.75, 1.75]) {
      for (const z of [-0.78, 0.78]) {
        p.box([0.5, 0.14, 0.34], [x, -2.37, z], p.M.plastic(), { r: 0.05 });
        p.box([0.42, 0.035, 0.28], [x, -2.452, z], p.M.rubber(), { r: 0.015 });
      }
    }
  }

  // ───────── Kaca samping (hanya menambah pantulan) ─────────
  {
    const p = part('glass', [0.1, 0, 2.75]);
    const pane = new THREE.MeshStandardMaterial({ color: '#000000', metalness: 0, roughness: 0.04, envMapIntensity: 0.35, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false });
    pane.userData.glass = true;
    const g = p.add(new THREE.PlaneGeometry(4.36, 4.28), pane, [0, 0, 1.165]);
    g.castShadow = false;
    g.receiveShadow = false;
    const edge = p.std('#9fb6b8', 0.6, 0.2);
    for (const y of [-2.14, 2.14]) p.box([4.36, 0.012, 0.014], [0, y, 1.168], edge);
    for (const x of [-2.175, 2.175]) p.box([0.012, 4.28, 0.014], [x, 0, 1.168], edge);
    for (const x of [-2.07, 2.07]) {
      for (const y of [-2.03, 2.03]) {
        p.cyl(0.06, 0.05, [x, y, 1.19], p.M.trim(), 'z');
        p.cyl(0.025, 0.056, [x, y, 1.19], p.M.black(), 'z', { seg: 6 });
      }
    }
  }

  // ───────── Motherboard ─────────
  {
    const p = part('board', [-0.15, 0.05, 0.15]);
    const board = p.mat('pcb', () => new THREE.MeshStandardMaterial({ map: pcb, metalness: 0.25, roughness: 0.55 }));
    p.box([2.44, 3.05, 0.035], [-0.9, 0.5, -0.99], board);
    const Z = -0.972;
    // Pelindung port I/O bersudut miring.
    const io = new THREE.Shape();
    io.moveTo(-0.22, -0.72);
    io.lineTo(0.12, -0.72);
    io.lineTo(0.22, -0.55);
    io.lineTo(0.22, 0.72);
    io.lineTo(-0.22, 0.72);
    io.closePath();
    p.add(extrude(io, 0.42, 0.025), p.M.gun(), [-1.89, 1.23, Z + 0.21]);
    p.box([0.025, 0.9, 0.014], [-1.82, 1.34, Z + 0.43], p.M.ledSoft());
    for (let i = 0; i < 3; i += 1) p.box([0.26, 0.012, 0.01], [-1.9, 0.72 + i * 0.07, Z + 0.427], p.M.black());
    // Heatsink VRM bersirip.
    p.box([0.3, 1.18, 0.08], [-1.5, 1.14, Z + 0.04], p.M.gun());
    p.instanced(new RoundedBoxGeometry(0.28, 0.045, 0.22, 1, 0.012), p.M.alu(), Array.from({ length: 15 }, (_, i) => [[-1.5, 0.62 + i * 0.075, Z + 0.17]]));
    p.box([0.92, 0.27, 0.08], [-0.88, 1.84, Z + 0.04], p.M.gun());
    p.instanced(new RoundedBoxGeometry(0.045, 0.25, 0.17, 1, 0.012), p.M.alu(), Array.from({ length: 12 }, (_, i) => [[-1.29 + i * 0.075, 1.84, Z + 0.14]]));
    // Kapasitor dan choke.
    p.instanced(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 14).rotateX(Math.PI / 2), p.M.alu(), [
      ...Array.from({ length: 9 }, (_, i) => [[-1.3, 0.62 + i * 0.12, Z + 0.045]]),
      ...Array.from({ length: 8 }, (_, i) => [[-1.22 + i * 0.12, 1.65, Z + 0.045]]),
    ]);
    p.instanced(new RoundedBoxGeometry(0.1, 0.09, 0.08, 1, 0.012), p.M.black(), [
      ...Array.from({ length: 7 }, (_, i) => [[-1.18, 0.66 + i * 0.135, Z + 0.04]]),
    ]);
    // Komponen kecil tersebar.
    p.instanced(new THREE.BoxGeometry(0.05, 0.028, 0.022), p.M.black(), Array.from({ length: 220 }, () => [[-2.05 + rand() * 2.3, -0.95 + rand() * 1.5, Z + 0.01], [0, 0, rand() > 0.5 ? 0 : Math.PI / 2]]));
    p.instanced(new THREE.BoxGeometry(0.03, 0.018, 0.016), p.M.gold(), Array.from({ length: 90 }, () => [[-2.05 + rand() * 2.3, -0.95 + rand() * 2.9, Z + 0.008]]));
    // Slot DIMM dan pengunci.
    for (const x of [-0.31, -0.19, -0.07, 0.05]) {
      p.box([0.065, 1.4, 0.075], [x, 1.02, Z + 0.038], p.M.black());
      for (const y of [0.29, 1.75]) p.box([0.075, 0.09, 0.14], [x, y, Z + 0.07], p.M.plastic());
    }
    // Slot PCIe berselubung logam.
    for (const y of [-0.1, -0.55]) {
      p.box([1.45, 0.11, 0.1], [-1.05, y, Z + 0.05], p.M.alu());
      p.box([1.36, 0.045, 0.012], [-1.05, y, Z + 0.103], p.M.black());
    }
    // Chipset.
    p.box([0.62, 0.55, 0.1], [-0.12, -0.52, Z + 0.05], p.M.gun(), { r: 0.04 });
    p.box([0.44, 0.012, 0.012], [-0.12, -0.38, Z + 0.105], p.M.ledSoft());
    p.instanced(new THREE.BoxGeometry(0.5, 0.012, 0.012), p.M.black(), Array.from({ length: 5 }, (_, i) => [[-0.12, -0.72 + i * 0.055, Z + 0.104]]));
    // Pelat pelindung papan bergaris.
    p.box([0.6, 0.2, 0.06], [-1.62, 0.2, Z + 0.03], p.M.gun(), { r: 0.025 });
    p.box([0.95, 0.19, 0.05], [-1.0, -0.32, Z + 0.025], p.M.gun(), { r: 0.025 });
    p.box([0.5, 0.012, 0.01], [-1.15, -0.32, Z + 0.054], p.M.trim());
    // Baterai dan konektor.
    p.cyl(0.1, 0.035, [-1.72, -0.34, Z + 0.02], p.M.alu(), 'z', { seg: 32 });
    p.box([0.11, 0.62, 0.15], [0.23, 0.62, Z + 0.075], p.M.black());
    p.box([0.34, 0.1, 0.12], [-1.62, 1.98, Z + 0.06], p.M.black());
    for (let i = 0; i < 5; i += 1) p.box([0.2, 0.07, 0.09], [-1.72 + i * 0.33, -0.93, Z + 0.045], p.M.black());
    // Sekrup.
    for (const [x, y] of [[-2.05, -0.95], [-2.05, 0.4], [-0.9, -0.95], [0.22, -0.95], [0.22, 1.95], [-0.38, 0.25], [-0.38, 1.97]]) {
      p.cyl(0.036, 0.02, [x, y, Z + 0.01], p.M.gun(), 'z', { seg: 16 });
    }
  }

  // ───────── Pendingin CPU tipe menara ─────────
  {
    const p = part('cooler', [-0.95, 0.7, 1.5]);
    const CX = -0.9;
    const CY = 1.08;
    const FINS = 48;
    const Z0 = -0.68;
    const STEP = 0.029;
    const fin = new THREE.Shape();
    fin.moveTo(-0.27, -0.62);
    fin.lineTo(0.27, -0.62);
    fin.lineTo(0.27, -0.2);
    fin.lineTo(0.235, -0.12);
    fin.lineTo(0.235, 0.12);
    fin.lineTo(0.27, 0.2);
    fin.lineTo(0.27, 0.62);
    fin.lineTo(-0.27, 0.62);
    fin.closePath();
    p.instanced(new THREE.ExtrudeGeometry(fin, { depth: 0.008, bevelEnabled: false }), p.M.alu(), Array.from({ length: FINS }, (_, i) => [[CX, CY, Z0 + i * STEP]]));
    // Penutup atas.
    const topZ = Z0 + FINS * STEP + 0.035;
    p.box([0.46, 1.16, 0.06], [CX, CY, topZ], p.M.gun(), { r: 0.03 });
    p.box([0.3, 0.98, 0.016], [CX, CY, topZ + 0.036], p.M.plastic());
    p.box([0.018, 0.7, 0.012], [CX + 0.09, CY, topZ + 0.048], p.M.led());
    for (const y of [-0.38, -0.13, 0.13, 0.38]) {
      p.cyl(0.042, 0.03, [CX - 0.05, CY + y, topZ + 0.048], p.M.nickel(), 'z');
    }
    // Pipa panas melengkung dari alas ke tumpukan sirip.
    for (const k of [-1.5, -0.5, 0.5, 1.5]) {
      p.tube([[CX - 0.12, CY + k * 0.25, topZ - 0.08], [CX - 0.12, CY + k * 0.22, -0.55], [CX - 0.08, CY + k * 0.1, -0.84], [CX + 0.1, CY + k * 0.085, -0.85]], 0.036, p.M.nickel(), 32);
    }
    p.box([0.46, 0.42, 0.1], [CX, CY, -0.87], p.M.nickel());
    p.box([0.7, 0.12, 0.05], [CX, CY, -0.79], p.M.gun());
    p.fan(1.2, [CX + 0.42, CY, -0.02], Math.PI / 2, { depth: 0.25 });
  }

  // ───────── RAM ─────────
  {
    const p = part('ram', [0.75, 0.75, 1.6]);
    const side = new THREE.Shape();
    // Profil heatspreader: sisi atas bergerigi halus. u = panjang (y), v = tinggi (z).
    side.moveTo(-0.665, 0);
    side.lineTo(0.665, 0);
    side.lineTo(0.665, 0.34);
    side.lineTo(0.6, 0.41);
    side.lineTo(0.28, 0.41);
    side.lineTo(0.23, 0.37);
    side.lineTo(-0.23, 0.37);
    side.lineTo(-0.28, 0.41);
    side.lineTo(-0.6, 0.41);
    side.lineTo(-0.665, 0.34);
    side.closePath();
    const spreadGeo = extrude(side, 0.07, 0.014);
    for (const x of [-0.19, 0.05]) {
      const m = p.add(spreadGeo, p.M.spread(), [x, 1.02, -0.9]);
      // Basis (u, v, tebal) -> (y, z, x).
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
      p.box([0.05, 1.12, 0.05], [x, 1.02, -0.47], p.M.led(), { r: 0.018 });
      for (const dz of [-0.74, -0.7, -0.66]) p.box([0.078, 0.5, 0.014], [x, 1.02, dz], p.M.black());
      p.box([0.03, 1.31, 0.04], [x, 1.02, -0.915], p.M.gold());
    }
  }

  // ───────── Kartu grafis (dudukan tegak) ─────────
  {
    const p = part('gpu', [0.35, -0.2, 2.05]);
    const CX = -0.62;
    const CY = -0.66;
    const Z = 0.22;
    p.box([2.7, 1.04, 0.035], [CX, CY, Z - 0.2], p.M.gun()); // backplate
    p.box([2.6, 0.98, 0.03], [CX, CY, Z - 0.16], p.std('#12201b', 0.2, 0.6)); // PCB
    p.instanced(new THREE.BoxGeometry(0.018, 0.96, 0.17), p.M.gun(), Array.from({ length: 62 }, (_, i) => [[CX - 1.24 + i * 0.04, CY, Z - 0.055]]));
    for (const y of [-0.28, 0, 0.28]) p.cyl(0.032, 2.5, [CX, CY + y, Z - 0.08], p.M.nickel(), 'x', { seg: 14 });
    // Selubung depan dengan dua lubang kipas.
    const shroud = new THREE.Shape();
    shroud.moveTo(-1.36, -0.45);
    shroud.lineTo(-1.28, -0.55);
    shroud.lineTo(1.2, -0.55);
    shroud.lineTo(1.36, -0.4);
    shroud.lineTo(1.36, 0.45);
    shroud.lineTo(1.28, 0.55);
    shroud.lineTo(-1.2, 0.55);
    shroud.lineTo(-1.36, 0.4);
    shroud.closePath();
    for (const x of [-0.66, 0.66]) {
      const hole = new THREE.Path();
      hole.absarc(x, 0, 0.475, 0, Math.PI * 2, true);
      shroud.holes.push(hole);
    }
    p.add(extrude(shroud, 0.17, 0.022, 40), p.M.plastic(), [CX, CY, Z + 0.115]);
    for (const x of [-0.66, 0.66]) {
      p.fan(1.02, [CX + x, CY, Z + 0.1], 0, { frame: false, blades: 11, depth: 0.19 });
      p.add(new THREE.TorusGeometry(0.492, 0.014, 10, 96), p.M.gun(), [CX + x, CY, Z + 0.215]);
    }
    // Panel aksen di tengah dan ujung selubung.
    for (const [x, rz] of [[-0.05, -0.5], [0.05, -0.5], [-1.24, 0], [1.24, 0]]) {
      const bar = p.box([0.032, rz ? 0.44 : 0.34, 0.016], [CX + x, CY, Z + 0.208], p.M.gun());
      bar.rotation.z = rz;
    }
    p.box([1.9, 0.035, 0.03], [CX - 0.1, CY + 0.556, Z + 0.1], p.M.led(), { r: 0.012 });
    // Braket belakang, konektor daya, dan dudukan.
    p.box([0.04, 1.1, 0.36], [CX - 1.4, CY, Z - 0.03], p.M.gun());
    p.box([0.34, 0.09, 0.15], [CX + 0.72, CY + 0.57, Z - 0.02], p.M.black());
    for (const x of [-0.8, 0.8]) p.box([0.16, 0.07, 0.62], [CX + x, CY - 0.575, Z - 0.32], p.M.plastic());
  }

  // ───────── SSD M.2 ─────────
  {
    const p = part('ssd', [-0.35, 0.06, 2.35]);
    const Z = -0.93;
    p.box([0.86, 0.22, 0.02], [-1.0, 0.2, Z], p.std('#10211b', 0.25, 0.5));
    p.box([0.2, 0.17, 0.03], [-1.24, 0.2, Z + 0.025], p.M.black());
    p.box([0.24, 0.17, 0.03], [-0.97, 0.2, Z + 0.025], p.M.black());
    p.box([0.24, 0.17, 0.03], [-0.7, 0.2, Z + 0.025], p.M.black());
    p.box([0.5, 0.13, 0.004], [-0.84, 0.2, Z + 0.042], p.std('#d8cfbd', 0.1, 0.6));
    p.box([0.07, 0.19, 0.024], [-1.455, 0.2, Z], p.M.gold());
    p.cyl(0.035, 0.03, [-0.545, 0.2, Z + 0.02], p.M.alu(), 'z', { seg: 16 });
    p.box([0.06, 0.25, 0.06], [-1.49, 0.2, Z - 0.005], p.M.black());
  }

  // ───────── Power supply ─────────
  {
    const p = part('psu', [-0.55, -0.55, 2.35]);
    const body = p.std('#23262b', 0.65, 0.42);
    p.box([1.55, 0.84, 1.5], [-1.4, -1.76, 0.12], body, { r: 0.05 });
    p.box([1.1, 0.5, 0.014], [-1.4, -1.76, 0.877], p.M.black());
    p.box([0.96, 0.36, 0.006], [-1.4, -1.76, 0.887], p.std('#2e3238', 0.5, 0.4));
    p.box([0.96, 0.03, 0.008], [-1.4, -1.89, 0.89], p.M.accent());
    for (let i = 0; i < 9; i += 1) p.box([0.022, 0.2, 0.01], [-1.78 + i * 0.055, -1.73, 0.889], p.M.black());
    for (const [x, y] of [[-2.09, -1.43], [-2.09, -2.09], [-0.71, -1.43], [-0.71, -2.09]]) {
      p.cyl(0.032, 0.02, [x, y, 0.875], p.M.alu(), 'z', { seg: 14 });
    }
    for (let i = 0; i < 6; i += 1) {
      p.add(new THREE.TorusGeometry(0.1 + i * 0.09, 0.011, 8, 56), p.M.black(), [-1.4, -1.332, 0.12]).rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 6; i += 1) p.box([0.05, 0.13, 0.19], [-0.6, -1.52 - i * 0.1, 0.12], p.M.black());
  }

  // ───────── Kipas casing: 3 depan + 1 belakang ─────────
  {
    const p = part('fans', [0.95, 0, 0.35]);
    for (const y of [1.36, 0.05, -1.26]) p.fan(1.26, [2.03, y, 0], Math.PI / 2);
    p.fan(1.18, [-2.06, 1.18, 0.12], Math.PI / 2);
  }

  // ───────── Kabel bersarung per helai ─────────
  {
    const p = part('cables', [0.25, -0.1, 0.85]);
    // 24-pin: dua lapis, enam helai per lapis.
    for (let layer = 0; layer < 2; layer += 1) {
      for (let i = 0; i < 6; i += 1) {
        const o = (i - 2.5) * 0.085;
        const dz = layer * 0.05;
        p.tube(
          [[0.26, 0.64 + o, -0.84 + dz], [0.5, 0.64 + o, -0.5 + dz], [0.74 - o * 0.45, 0.33 + o, -0.48 + dz], [0.74 - o * 0.5, -0.08 + o * 0.9, -0.68 + dz], [0.6 - o * 0.3, -0.3 + o * 0.9, -1.1]],
          0.026,
          (i + layer) % 3 === 0 ? p.M.sleeveB() : p.M.sleeveA(),
          44
        );
      }
      p.box([0.04, 0.54, 0.05], [0.43, 0.64, -0.585 + layer * 0.05], p.M.black(), { r: 0.012 });
    }
    // Daya kartu grafis: naik dari penutup bawah.
    for (let i = 0; i < 4; i += 1) {
      const x = -0.02 + i * 0.062;
      p.tube([[x, -0.08, 0.2], [x + 0.03, 0.07, 0.22], [x + 0.3, 0.02, 0.0], [x + 0.46, -0.45, -0.45], [x * 0.2 + 0.52, -0.72, -1.1]], 0.027, i % 2 ? p.M.sleeveA() : p.M.sleeveB(), 56);
    }
    // Daya CPU dari atas.
    for (let i = 0; i < 4; i += 1) {
      const x = -1.73 + i * 0.062;
      p.tube([[x, 2.0, -0.86], [x - 0.02, 2.14, -0.84], [x - 0.06, 2.17, -0.98], [x - 0.08, 2.1, -1.07]], 0.025, p.M.rubber(), 24);
    }
  }

  mergeStatic(parts);
  for (const [entry, mats] of pending) {
    entry.materials = [...mats.values()].map((material) => ({
      material,
      base: material.color.clone(),
      emissive: material.emissive.clone(),
      emissiveIntensity: material.emissiveIntensity,
    }));
  }
  return { root, parts, spinners };
}

/** Gabungkan mesh biasa sematerial dalam satu bagian agar draw call kecil. */
function mergeStatic(parts: Part[]) {
  for (const part of parts) {
    part.group.updateMatrixWorld(true);
    const batches = new Map<string, { material: THREE.Material; cast: boolean; geos: THREE.BufferGeometry[] }>();
    const doomed: THREE.Mesh[] = [];
    part.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return;
      const material = o.material as THREE.Material;
      const key = `${material.uuid}|${o.castShadow}`;
      if (!batches.has(key)) batches.set(key, { material, cast: o.castShadow, geos: [] });
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      g.clearGroups();
      batches.get(key)!.geos.push(g);
      doomed.push(o);
    });
    for (const o of doomed) o.removeFromParent();
    for (const { material, cast, geos } of batches.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(geos), material);
      mesh.castShadow = cast;
      mesh.receiveShadow = cast;
      part.group.add(mesh);
    }
  }
}
