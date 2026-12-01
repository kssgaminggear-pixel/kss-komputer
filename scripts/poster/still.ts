// Gambar cadangan berkualitas tinggi: banyak sampel dirata-rata sehingga bayangan celah dan cahaya
// lembut muncul. Dijalankan di Chrome oleh scripts/capture-3d-poster.mjs, tidak ikut ke situs.
import * as THREE from 'three';
import type { PartName } from '../../src/components/three/pcModel';
import { BASE_PITCH, BASE_YAW, createRig, shadowLight, specFor, type SceneMode } from '../../src/components/three/pcRig';

const WIDTH = 1600;
const HEIGHT = 1200;
const INK = [22 / 255, 24 / 255, 27 / 255];

const halton = (index: number, base: number) => {
  let i = index;
  let fraction = 1;
  let result = 0;
  while (i > 0) {
    fraction /= base;
    result += fraction * (i % base);
    i = Math.floor(i / base);
  }
  return result;
};

const VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Tone mapping Neutral, lalu ditindihkan pada warna blok ink. */
const COMPOSITE = `
uniform sampler2D map; uniform vec3 ink; uniform float exposure; varying vec2 vUv;
vec3 neutral(vec3 c){
  c *= exposure;
  const float start = 0.76; const float desat = 0.15;
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < start) return c;
  float d = 1.0 - start;
  float np = 1.0 - d * d / (peak + d - start);
  c *= np / peak;
  float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0);
  return mix(c, vec3(np), g);
}
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec4 t = texture2D(map, vUv);
  float a = clamp(t.a, 0.0, 1.0);
  vec3 color = a > 0.001 ? srgb(neutral(t.rgb / a)) : vec3(0.0);
  vec3 glow = a < 0.001 ? srgb(neutral(t.rgb)) : vec3(0.0);
  gl_FragColor = vec4(mix(ink, color, a) + glow, 1.0);
}`;

export function renderStill(mode: SceneMode, samples: number) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT, false);
  const rig = createRig(renderer, 2048);
  const { scene, camera, key, floor, root, parts } = rig;
  camera.aspect = WIDTH / HEIGHT;
  camera.updateProjectionMatrix();

  const spec = specFor(mode, null);
  const progress = new Map<PartName, number>(parts.map((p) => [p.name, spec.explode[p.name] ?? 0]));
  const tones = new Map(
    parts.map((p) => {
      const accent = spec.highlight.includes(p.name) ? 1 : 0;
      return [p.name, { accent, shade: spec.dim && !accent ? 1 : 0 }];
    })
  );
  rig.pose(progress, tones, spec.glass);
  rig.aim(BASE_YAW, BASE_PITCH, spec.view ?? { x: 0, y: 0, zoom: 1 });

  const sample = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.HalfFloatType });
  const total = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.FloatType, depthBuffer: false });
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: sample.texture }, weight: { value: 1 / samples } },
      vertexShader: VERTEX,
      fragmentShader: 'uniform sampler2D map; uniform float weight; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv) * weight; }',
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    })
  );

  // Cahaya langit: arah acak tiap sampel. Rata-ratanya menjadi bayangan celah dan cahaya lembut.
  const sky = shadowLight('#f4f3f0', 2.0, [0, 10, 0], 1024);
  sky.shadow.radius = 1.5;
  scene.add(sky);
  scene.environmentIntensity = 0.7;
  const keyHome = key.position.clone();
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(total);
  renderer.clear();
  for (let i = 0; i < samples; i += 1) {
    camera.setViewOffset(WIDTH, HEIGHT, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, WIDTH, HEIGHT);
    const angle = halton(i + 1, 5) * Math.PI * 2;
    const height = 0.08 + 0.92 * halton(i + 1, 7);
    const spread = Math.sqrt(1 - height * height);
    sky.position.set(Math.cos(angle) * spread * 12, height * 12, Math.abs(Math.sin(angle)) * spread * 12 * (i % 5 === 0 ? -1 : 1));
    // Sumber utama berupa bidang: posisinya digeser dalam cakram.
    const radius = Math.sqrt(halton(i + 1, 11)) * 1.9;
    const turn = halton(i + 1, 13) * Math.PI * 2;
    key.position.set(keyHome.x + Math.cos(turn) * radius, keyHome.y + Math.sin(turn) * radius, keyHome.z);
    renderer.setRenderTarget(sample);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(total);
    renderer.autoClear = false;
    renderer.render(quad, flat);
    renderer.autoClear = true;
  }
  camera.clearViewOffset();
  scene.remove(sky);
  scene.environmentIntensity = 1;

  quad.material = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: total.texture },
      ink: { value: new THREE.Vector3(...INK) },
      exposure: { value: renderer.toneMappingExposure },
    },
    vertexShader: VERTEX,
    fragmentShader: COMPOSITE,
    depthTest: false,
  });
  renderer.setRenderTarget(null);
  renderer.render(quad, flat);
  const image = canvas.toDataURL('image/png');

  // Lapisan terpisah berisi piksel LED saja, untuk pendar halus.
  const black = new THREE.MeshBasicMaterial({ color: '#000000' });
  scene.background = new THREE.Color('#000000');
  floor.visible = false;
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const material = object.material as THREE.MeshStandardMaterial;
    if (material.userData.glass) object.visible = false;
    else if (!material.emissive || material.emissive.getHex() === 0 || material.emissiveIntensity < 0.5) object.material = black;
  });
  renderer.render(scene, camera);
  const glow = canvas.toDataURL('image/png');
  renderer.dispose();
  renderer.forceContextLoss();
  return { image, glow };
}
