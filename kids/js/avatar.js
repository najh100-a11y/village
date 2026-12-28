// 진숲 어린이 마을 — 3D 아바타 만들기
import * as THREE from './three.module.min.js';
import { PALETTE, normalizeAvatar, dressed, drawFace, colorOf, shade, isLight, FACE_TEX, ONE_PIECE } from './face.js';
import { mergeStatic } from './merge.js';
import { makeUmbrella } from './umbrella.js';
// 우산 든 자세: 오른팔(화면에서 볼 때 오른쪽, arms[1])을 옆으로 들어 어깨 높이에서 대를 잡는다
const UMB_ARM = new THREE.Euler(-0.5, 0, 1.25);
const UMB_TILT = 0.08; // 대가 머리 쪽으로 살짝 기운다 (지붕이 머리 위에 오게)

const R = 0.64;
const HS = new THREE.Vector3(1.03, 0.92, 0.97);
const FRONT = Math.PI / 2;
const BACK = Math.PI * 1.5;
export const HEAD_Y = 1.42;

let gradTex = null;
// 툰 그늘: 해를 등진 쪽 0.64, 옆 0.84, 해를 받는 쪽 1.0의 세 톤을 부드럽게 잇는다 (2026-12-09. 예전에는 0.47·0.69·0.86·1.0 네 계단을 딱 끊었다)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function toonGradient() {
  if (!gradTex) {
    const N = 32, d = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const c = (i + 0.5) / N; d[i] = Math.round(255 * (0.64 + 0.2 * smooth(0.36, 0.48, c) + 0.16 * smooth(0.58, 0.7, c))); }
    gradTex = new THREE.DataTexture(d, N, 1, THREE.RedFormat);
    gradTex.minFilter = THREE.LinearFilter;
    gradTex.magFilter = THREE.LinearFilter;
    gradTex.generateMipmaps = false;
    gradTex.needsUpdate = true;
  }
  return gradTex;
}

const matCache = new Map();
export function toon(color, opts = {}) {
  const key = color + '|' + (opts.side || 0) + '|' + (opts.emissive || '') + '|' + (opts.transparent ? opts.opacity : '');
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...opts });
  matCache.set(key, m);
  return m;
}

// ---------- 점토 인형 느낌 (2026-12-09) ----------
// 아이들 몸에만 쓴다. 마을 건물·동물·탈것은 위의 toon()을 그대로 쓴다.
// 그늘은 계단 없이 부드럽게 이어지고(0.62~1.0), 손으로 빚은 듯한 옅은 울퉁불퉁함(범프 맵)과
// 가장자리가 살짝 밝아지는 빛, 해 쪽의 넓고 옅은 윤기를 더한다. 무늬 그림은 모든 아이가 한 장씩 같이 쓴다.
let clayGrad = null;
function clayGradient() {
  if (!clayGrad) {
    const N = 32, d = new Uint8Array(N);
    for (let i = 0; i < N; i++) d[i] = Math.round(255 * (0.62 + 0.38 * smooth(0.18, 0.82, (i + 0.5) / N)));
    clayGrad = new THREE.DataTexture(d, N, 1, THREE.RedFormat);
    clayGrad.minFilter = THREE.LinearFilter;
    clayGrad.magFilter = THREE.LinearFilter;
    clayGrad.generateMipmaps = false;
    clayGrad.needsUpdate = true;
  }
  return clayGrad;
}
function bumpCanvas(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d'), img = x.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const k = (y * w + xx) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * fn(xx / w, y / h));
    img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
let clayTex = null;
function clayBump() {
  if (clayTex) return clayTex;
  // 크기가 다른 부드러운 잡음 세 겹 (이음매 없이 반복된다). 늘 같은 무늬가 나오도록 씨앗을 고정한다.
  let seed = 20261209;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const layers = [[8, 0.45], [16, 0.3], [48, 0.25]].map(([n, w]) => {
    const g = [];
    for (let i = 0; i < n; i++) { g.push([]); for (let j = 0; j < n; j++) g[i].push(rnd()); }
    return [n, w, g];
  });
  clayTex = bumpCanvas(256, 256, (u0, v0) => {
    let v = 0;
    for (const [n, w, g] of layers) {
      const fx = u0 * n, fy = v0 * n, i = Math.floor(fx), j = Math.floor(fy);
      const a = smooth(0, 1, fx - i), b = smooth(0, 1, fy - j);
      const p = g[i % n][j % n], q = g[(i + 1) % n][j % n], r = g[i % n][(j + 1) % n], t = g[(i + 1) % n][(j + 1) % n];
      v += w * ((p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + t * a) * b);
    }
    return v;
  });
  clayTex.repeat.set(3, 3);
  return clayTex;
}
let hairTex = null;
function hairBump() {
  // 머리카락: 주걱으로 그은 듯한 결 (정수리에서 내려오는 홈이 살짝 구불거린다)
  if (!hairTex) hairTex = bumpCanvas(256, 64, (u, v) => Math.pow(Math.abs(Math.sin(u * Math.PI * 22 + Math.sin(v * Math.PI * 3) * 0.35)), 0.45));
  return hairTex;
}
function clayShader(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{
    vec3 vd = normalize( vViewPosition );
    float rim = 1.0 - clamp( dot( normal, vd ), 0.0, 1.0 );
    outgoingLight += diffuseColor.rgb * rim * rim * 0.25;
    #if NUM_DIR_LIGHTS > 0
      vec3 hv = normalize( directionalLights[ 0 ].direction + vd );
      outgoingLight += min( directionalLights[ 0 ].color, vec3( 1.0 ) ) * pow( max( dot( normal, hv ), 0.0 ), 20.0 ) * 0.1;
    #endif
  }
  #include <opaque_fragment>`);
}
const clayKey = () => 'kv-clay-1';
function clayMat(params, bumpScale = 1.3, hair = false) {
  const m = new THREE.MeshToonMaterial({ gradientMap: clayGradient(), ...params });
  if (bumpScale) { m.bumpMap = hair ? hairBump() : clayBump(); m.bumpScale = bumpScale; }
  m.onBeforeCompile = clayShader;
  m.customProgramCacheKey = clayKey;
  return m;
}
const clayCache = new Map();
function ctoon(color, opts = {}) {
  const { hair = false, bumpScale = hair ? 1.2 : 1.3, ...rest } = opts;
  const key = color + '|' + (rest.side || 0) + '|' + (rest.emissive || '') + '|' + (rest.transparent ? rest.opacity : '') + '|' + bumpScale + '|' + (hair ? 'h' : '');
  if (clayCache.has(key)) return clayCache.get(key);
  const m = clayMat({ color, ...rest }, bumpScale, hair);
  clayCache.set(key, m);
  return m;
}

function sph(r, ws = 24, hs = 16, ps = 0, pl = Math.PI * 2, ts = 0, tl = Math.PI) {
  return new THREE.SphereGeometry(r, ws, hs, ps, pl, ts, tl);
}
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
function onHead(a, theta, k) {
  return new THREE.Vector3(
    R * k * Math.sin(a) * Math.sin(theta) * HS.x,
    R * k * Math.cos(theta) * HS.y,
    R * k * Math.cos(a) * Math.sin(theta) * HS.z,
  );
}

// ---------- 머리카락 ----------
function buildHair(style, color) {
  const g = new THREE.Group();
  const top = [];
  const m = ctoon(color, { side: THREE.DoubleSide, hair: true });
  const tieMat = ctoon('#EF6461');
  const add = (o, isTop = false) => { g.add(o); if (isTop) top.push(o); return o; };
  const piece = (k, ts, tl, ps = 0, pl = Math.PI * 2) => {
    const o = mesh(sph(R * k, 40, 24, ps, pl, ts, tl), m);
    o.scale.copy(HS);
    return add(o);
  };
  const capAll = (k, tl) => piece(k, 0, tl);
  const sides = (k, tl, gap) => piece(k, 0, tl, FRONT + gap, Math.PI * 2 - 2 * gap);
  const back = (k, tl, half) => piece(k, 0, tl, BACK - half, half * 2);
  const fringe = (k, t0, t1, half, offset = 0) => piece(k, t0, t1 - t0, FRONT - half + offset, half * 2);
  const blob = (rx, ry, rz, pos, rot = [0, 0, 0], isTop = false, mat = m) => {
    const o = mesh(sph(1, 20, 14), mat);
    o.position.copy(pos);
    o.scale.set(rx, ry, rz);
    o.rotation.set(rot[0], rot[1], rot[2]);
    return add(o, isTop);
  };
  const tuft = (a, th, rx, ry, rz, tilt = 0) => {
    const p = onHead(a, th, 1.05);
    return blob(rx, ry, rz, p, [-(Math.PI / 2 - th) * 0.9, a, tilt]);
  };
  const base = (gap = 0.95) => { capAll(1.07, 1.16); sides(1.07, 1.55, gap); back(1.07, 2.0, 1.2); };
  const blunt = () => fringe(1.085, 0.5, 1.32, 0.98);
  const short = () => { capAll(1.04, 1.2); sides(1.04, 1.5, 0.95); back(1.04, 1.95, 1.2); };
  const center = (t1 = 1.22) => { fringe(1.085, 0.5, t1, 0.46, -0.5); fringe(1.085, 0.5, t1, 0.46, 0.5); }; // 가운데 가르마
  // 머리 표면 바깥쪽을 향하게 세운다 (뿔, 고리)
  const outward = (o, dir, up = new THREE.Vector3(0, 1, 0)) => { o.quaternion.setFromUnitVectors(up, dir.clone().normalize()); return o; };
  let lift = 0; // 머리숱이 높이 솟은 모양이면 덮지 않는 모자(왕관, 머리띠 등)를 그만큼 올린다

  switch (style) {
    case 'buzz':
      capAll(1.025, 1.2); sides(1.025, 1.5, 0.95); back(1.025, 1.95, 1.2);
      break;
    case 'side':
      base(0.9);
      tuft(-0.28, 1.04, 0.38, 0.15, 0.2, 0.38);
      tuft(0.42, 1.1, 0.17, 0.1, 0.13, -0.3);
      break;
    case 'spiky': {
      base();
      const pts = [[-0.55, 0.98], [0, 0.9], [0.55, 0.98], [-1.25, 0.85], [1.25, 0.85], [-0.3, 0.45], [0.35, 0.48],
        [2.3, 0.62], [-2.3, 0.62], [3.14, 0.72], [0, 0.06], [1.9, 1.1], [-1.9, 1.1]];
      const cone = new THREE.ConeGeometry(0.13, 0.36, 10);
      for (const [a, th] of pts) {
        const p = onHead(a, th, 1.0);
        const o = mesh(cone, m);
        o.position.copy(p);
        o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize());
        o.position.addScaledVector(p.clone().normalize(), 0.12);
        add(o, th < 0.95);
      }
      break;
    }
    case 'curly': {
      capAll(1.06, 1.22); sides(1.06, 1.55, 0.95); back(1.06, 1.95, 1.2);
      const rings = [[0.12, 1], [0.45, 7], [0.78, 11], [1.08, 13], [1.45, 12], [1.8, 9]];
      const bump = sph(1, 14, 10);
      for (const [th, n] of rings) {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + th;
          const wrapped = Math.atan2(Math.sin(a), Math.cos(a));
          if (th > 1.0 && Math.abs(wrapped) < 0.95) continue;
          const o = mesh(bump, m);
          o.position.copy(onHead(wrapped, th, 1.07));
          o.scale.setScalar(th > 1.4 ? 0.13 : 0.15);
          add(o, th < 0.9);
        }
      }
      for (const a of [-0.62, -0.21, 0.21, 0.62]) {
        const o = mesh(bump, m);
        o.position.copy(onHead(a, 1.14, 1.06));
        o.scale.setScalar(0.11);
        add(o);
      }
      break;
    }
    case 'bob':
      capAll(1.1, 1.05); sides(1.12, 2.15, 0.78); blunt();
      break;
    case 'long':
      capAll(1.1, 1.05); sides(1.12, 2.15, 0.78); blunt();
      blob(0.6, 0.56, 0.26, new THREE.Vector3(0, -0.52, -0.34));
      blob(0.14, 0.34, 0.13, new THREE.Vector3(-0.5, -0.44, 0.12), [0, 0, -0.1]);
      blob(0.14, 0.34, 0.13, new THREE.Vector3(0.5, -0.44, 0.12), [0, 0, 0.1]);
      break;
    case 'pigtails':
      base(); blunt();
      for (const s of [-1, 1]) {
        blob(0.24, 0.3, 0.24, new THREE.Vector3(s * 0.74, -0.1, -0.12));
        blob(0.075, 0.075, 0.075, new THREE.Vector3(s * 0.6, 0.0, -0.1), [0, 0, 0], false, tieMat);
      }
      break;
    case 'ponytail':
      base(0.9);
      tuft(-0.3, 1.05, 0.36, 0.15, 0.2, 0.38);
      tuft(0.4, 1.1, 0.17, 0.1, 0.13, -0.3);
      blob(0.2, 0.42, 0.22, new THREE.Vector3(0, -0.14, -0.74), [0.45, 0, 0]);
      blob(0.09, 0.09, 0.09, new THREE.Vector3(0, 0.17, -0.62), [0, 0, 0], false, tieMat);
      break;
    case 'bun': {
      base(); blunt();
      blob(0.27, 0.25, 0.27, new THREE.Vector3(0, 0.7, -0.14), [0, 0, 0], true);
      const ring = mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 20), tieMat, 0, 0.52, -0.12);
      ring.rotation.x = Math.PI / 2 - 0.2;
      add(ring, true);
      break;
    }
    case 'braids':
      capAll(1.07, 1.16); sides(1.07, 1.6, 0.95); back(1.07, 2.0, 1.2);
      fringe(1.085, 0.5, 1.3, 0.46, -0.52);
      fringe(1.085, 0.5, 1.3, 0.46, 0.52);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const r = 0.12 - i * 0.005;
          blob(r, r * 1.1, r, new THREE.Vector3(s * (0.54 - i * 0.02), -0.22 - i * 0.14, 0.06 + i * 0.03));
        }
        blob(0.06, 0.06, 0.06, new THREE.Vector3(s * 0.45, -0.9, 0.19), [0, 0, 0], false, tieMat);
      }
      break;
    // ----- 열매 상점에서 사는 머리 모양 (js/wardrobe.js) -----
    case 'cloud': { // 뭉게구름 머리: 머리 둘레에 큰 공을 겹겹이 (얼굴 앞은 비운다)
      base();
      const bump = sph(1, 16, 12);
      for (const [th, n, r] of [[0, 1, 0.3], [0.42, 6, 0.28], [0.8, 9, 0.27], [1.15, 10, 0.25], [1.5, 9, 0.21]]) {
        for (let i = 0; i < n; i++) {
          const a = Math.atan2(Math.sin((i / n) * Math.PI * 2 + th * 0.7), Math.cos((i / n) * Math.PI * 2 + th * 0.7));
          if (th > 0.6 && Math.abs(a) < 0.88) continue;
          const o = mesh(bump, m);
          o.position.copy(onHead(a, th, th > 1.3 ? 1.12 : 1.2));
          o.scale.setScalar(r);
          add(o, th < 1.3);
        }
      }
      for (const a of [-0.58, -0.2, 0.2, 0.58]) {
        const o = mesh(bump, m);
        o.position.copy(onHead(a, 0.8, 1.1));
        o.scale.setScalar(0.16);
        add(o, true);
      }
      lift = 0.22;
      break;
    }
    case 'spacebuns': // 양쪽 똥머리: 머리 위 양쪽에 동그란 똥머리
      base(); blunt();
      for (const s of [-1, 1]) {
        const c = new THREE.Vector3(s * 0.4, 0.6, -0.08);
        blob(0.23, 0.23, 0.23, c, [0, 0, 0], true);
        const dir = c.clone().normalize();
        add(outward(mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 18), tieMat, ...c.clone().addScaledVector(dir, -0.13).toArray()), dir, new THREE.Vector3(0, 0, 1)), true);
      }
      lift = 0.1;
      break;
    case 'twintails': // 높은 양갈래: 머리 위쪽에서 묶어 어깨 아래까지
      base(); blunt();
      for (const s of [-1, 1]) {
        for (const [x, y, z, r] of [[0.64, 0.26, -0.24, 0.19], [0.8, 0.0, -0.27, 0.18], [0.88, -0.28, -0.25, 0.165], [0.88, -0.55, -0.21, 0.145], [0.82, -0.78, -0.17, 0.115]]) {
          blob(r, r * 1.3, r, new THREE.Vector3(s * x, y, z));
        }
        blob(0.08, 0.08, 0.08, new THREE.Vector3(s * 0.6, 0.34, -0.22), [0, 0, 0], false, tieMat);
      }
      break;
    case 'sidetail': // 옆으로 묶은 머리: 앞머리는 왼쪽으로 넘기고 오른쪽 옆에 모아 묶는다
      base(0.9);
      tuft(0.3, 1.05, 0.36, 0.15, 0.2, -0.38);
      tuft(-0.42, 1.1, 0.17, 0.1, 0.13, 0.3);
      for (const [x, y, z, r] of [[0.68, 0.02, -0.3, 0.19], [0.78, -0.24, -0.24, 0.18], [0.8, -0.5, -0.16, 0.16], [0.74, -0.74, -0.09, 0.125]]) {
        blob(r, r * 1.3, r, new THREE.Vector3(x, y, z));
      }
      blob(0.085, 0.085, 0.085, new THREE.Vector3(0.6, 0.17, -0.35), [0, 0, 0], false, tieMat);
      break;
    case 'wavy': // 긴 물결 머리: 가운데 가르마, 등까지 물결치며 내려온다
      capAll(1.1, 1.05); sides(1.12, 2.15, 0.78); center(1.25);
      blob(0.56, 0.58, 0.25, new THREE.Vector3(0, -0.52, -0.34));
      // 등 쪽 머리 끝과 양옆이 물결 모양으로 굽이친다
      for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k++) blob(0.15, 0.17, 0.15, new THREE.Vector3(s * (0.5 + (k % 2 ? 0.08 : 0)), -0.3 - k * 0.2, 0.06 - k * 0.07));
        for (let k = 0; k < 3; k++) blob(0.16, 0.16, 0.16, new THREE.Vector3(s * (0.52 - (k % 2 ? 0.08 : 0)), -0.4 - k * 0.22, -0.36));
      }
      for (const x of [-0.36, -0.12, 0.12, 0.36]) blob(0.15, 0.15, 0.15, new THREE.Vector3(x, -1.02 + (Math.abs(x) > 0.2 ? 0.07 : 0), -0.36));
      break;
    case 'quiff': // 멋쟁이 앞머리: 옆은 짧고 앞머리를 위로 세워 넘긴다
      short();
      blob(0.4, 0.14, 0.34, onHead(0, 0.42, 1.06), [-0.25, 0, 0], true);
      for (const a of [-0.48, -0.16, 0.16, 0.48]) {
        blob(0.14, 0.27, 0.12, onHead(a, 0.66, 1.06).add(new THREE.Vector3(0, 0.1, 0.03)), [-0.55, 0, -a * 0.7], true);
      }
      lift = 0.1;
      break;
    case 'messy': { // 까치집 머리: 여기저기 뻗친 머리
      base();
      for (const [a, th, tilt, rx] of [[-0.62, 1.04, 0.7, 0.2], [-0.2, 1.02, -0.5, 0.2], [0.25, 1.04, 0.6, 0.19], [0.66, 1.06, -0.7, 0.18],
        [-0.15, 0.5, 0.9, 0.22], [0.6, 0.4, -0.8, 0.2], [-0.9, 0.62, 0.5, 0.2], [2.5, 0.7, 0.7, 0.2], [-2.5, 0.72, -0.6, 0.2], [3.14, 0.45, 0.4, 0.22]]) {
        add(tuft(a, th, rx, 0.09, 0.14, tilt), th < 0.95);
      }
      const cone = new THREE.ConeGeometry(0.07, 0.26, 8);
      for (const [a, th, lean] of [[0.2, 0.12, 0.5], [-0.5, 0.25, -0.6], [2.8, 0.3, 0.5]]) {
        const p = onHead(a, th, 1.04), dir = p.clone().normalize().add(new THREE.Vector3(lean * 0.6, 0, lean * 0.3)).normalize();
        add(outward(mesh(cone, m, ...p.clone().addScaledVector(dir, 0.1).toArray()), dir), true);
      }
      lift = 0.06;
      break;
    }
    case 'dino': { // 공룡 머리: 이마에서 뒤통수까지 공룡 등판처럼 뾰족한 판
      short();
      [[-0.66, 0.24], [-0.38, 0.33], [-0.1, 0.4], [0.18, 0.42], [0.48, 0.38], [0.8, 0.31], [1.12, 0.23]].forEach(([u, sz], i) => {
        const p = onHead(u < 0 ? 0 : Math.PI, Math.abs(u), 1.02).add(new THREE.Vector3(i % 2 ? 0.035 : -0.035, 0, 0)), dir = p.clone().normalize();
        const o = outward(mesh(new THREE.ConeGeometry(sz * 0.5, sz, 4), m, ...p.clone().addScaledVector(dir, sz * 0.38).toArray()), dir);
        o.scale.set(0.5, 1, 1);
        add(o, Math.abs(u) < 0.95);
      });
      lift = 0.12;
      break;
    }
    case 'daenggi': { // 댕기 머리: 길게 땋아 내린 머리 끝에 빨간 댕기
      capAll(1.08, 1.12); sides(1.08, 1.6, 0.95); back(1.08, 2.0, 1.2); center();
      for (let i = 0; i < 6; i++) {
        const r = 0.125 - i * 0.008;
        blob(r, r * 1.15, r * 0.95, new THREE.Vector3((i % 2 ? 1 : -1) * 0.022, -0.3 - i * 0.12, -0.55 + i * 0.022));
      }
      const red = ctoon('#C7302C');
      blob(0.06, 0.05, 0.05, new THREE.Vector3(0, -0.98, -0.44), [0, 0, 0], false, red);
      for (const s of [-1, 1]) {
        const rb = mesh(new THREE.BoxGeometry(0.1, 0.3, 0.02), red, s * 0.05, -1.13, -0.43);
        rb.rotation.set(0.12, 0, s * 0.18);
        add(rb);
      }
      break;
    }
    case 'sangtu': { // 상투 머리: 머리를 위로 올려 묶고 금빛 동곳을 꽂는다
      capAll(1.05, 1.25); sides(1.05, 1.55, 0.95); back(1.05, 2.0, 1.2);
      blob(0.16, 0.2, 0.16, new THREE.Vector3(0, 0.72, -0.05), [0, 0, 0], true);
      const ring = mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 18), ctoon('#3B3B42'), 0, 0.58, -0.05);
      ring.rotation.x = Math.PI / 2;
      add(ring, true);
      const pin = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 8), ctoon('#E0B84A'), 0, 0.74, -0.05);
      pin.rotation.z = Math.PI / 2;
      add(pin, true);
      lift = 0.14;
      break;
    }
    case 'princess': { // 리본 긴 머리: 긴 생머리 뒤통수에 분홍 리본
      capAll(1.1, 1.05); sides(1.12, 2.15, 0.78); blunt();
      blob(0.5, 0.56, 0.24, new THREE.Vector3(0, -0.54, -0.35));
      blob(0.14, 0.4, 0.13, new THREE.Vector3(-0.5, -0.5, 0.12), [0, 0, -0.1]);
      blob(0.14, 0.4, 0.13, new THREE.Vector3(0.5, -0.5, 0.12), [0, 0, 0.1]);
      const bow = ctoon('#F6A2C4');
      for (const s of [-1, 1]) {
        blob(0.2, 0.13, 0.08, new THREE.Vector3(s * 0.2, 0.22, -0.64), [0, 0, s * 0.35], false, bow);
        blob(0.05, 0.19, 0.03, new THREE.Vector3(s * 0.09, 0.03, -0.66), [0, 0, s * 0.3], false, bow);
      }
      blob(0.075, 0.075, 0.06, new THREE.Vector3(0, 0.22, -0.68), [0, 0, 0], false, bow);
      break;
    }
    default: // short
      base();
      tuft(-0.45, 1.1, 0.2, 0.13, 0.13, 0.3);
      tuft(-0.08, 1.08, 0.22, 0.14, 0.13, 0.05);
      tuft(0.3, 1.1, 0.18, 0.12, 0.12, -0.3);
  }
  return { group: g, top, lift };
}

// ---------- 모자 ----------
// 머리 윗부분을 덮는 모자 (머리 모양의 솟은 부분을 감춘다). 상점 안내에도 쓴다
export const COVER_HATS = new Set(['cap', 'beanie', 'straw', 'bucket', 'chef', 'headwrap', 'helmet']);
function buildHat(style, color) {
  const g = new THREE.Group();
  let covers = false;
  const m = ctoon(color);
  const dark = ctoon(shade(color, 0.18));
  const white = ctoon('#FFFDF7');
  switch (style) {
    case 'cap': {
      covers = true;
      const dome = mesh(sph(R * 1.12, 36, 18, 0, Math.PI * 2, 0, 1.3), m, 0, 0.02, -0.02);
      dome.scale.set(1, 0.92, 0.98);
      dome.rotation.x = -0.12;
      g.add(dome);
      const brim = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32), dark, 0, 0.24, 0.55);
      brim.scale.set(1, 1, 0.78);
      brim.rotation.x = 0.18;
      g.add(brim);
      g.add(mesh(sph(0.06), dark, 0, 0.6, -0.08));
      break;
    }
    case 'beanie': {
      covers = true;
      const dome = mesh(sph(R * 1.12, 36, 18, 0, Math.PI * 2, 0, 1.38), m, 0, 0.02, 0);
      dome.scale.copy(HS);
      g.add(dome);
      const band = mesh(new THREE.TorusGeometry(0.64, 0.075, 10, 36), dark, 0, 0.14, 0);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1, 0.97, 1);
      g.add(band);
      g.add(mesh(sph(0.15, 16, 12), white, 0, 0.72, -0.02));
      break;
    }
    case 'straw': {
      covers = true;
      const straw = ctoon('#F1D27A');
      g.add(mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.34, 32), straw, 0, 0.58, 0));
      g.add(mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.045, 44), straw, 0, 0.42, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.585, 0.59, 0.1, 32), m, 0, 0.47, 0));
      g.rotation.x = -0.1;
      break;
    }
    case 'bucket': {
      covers = true;
      g.add(mesh(new THREE.CylinderGeometry(0.56, 0.66, 0.36, 32), m, 0, 0.52, 0));
      const top = mesh(sph(0.56, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.7, 0);
      top.scale.y = 0.25;
      g.add(top);
      const brim = mesh(new THREE.CylinderGeometry(0.66, 0.9, 0.16, 36, 1, true), ctoon(color, { side: THREE.DoubleSide }), 0, 0.3, 0);
      g.add(brim);
      g.rotation.x = -0.06;
      break;
    }
    case 'ribbon': {
      // 통통한 고리 두 개와 짧은 꼬리 두 가닥 (2026-12-09. 예전에는 원뿔 두 개)
      const bow = new THREE.Group();
      const loop = sph(1, 16, 12);
      for (const s of [-1, 1]) {
        const l = mesh(loop, m, s * 0.15, 0.015, 0);
        l.scale.set(0.16, 0.115, 0.075); l.rotation.z = s * 0.38;
        const t = mesh(loop, m, s * 0.06, -0.1, -0.01);
        t.scale.set(0.045, 0.11, 0.03); t.rotation.z = s * 0.45;
        bow.add(l, t);
      }
      bow.add(mesh(sph(0.065, 12, 10), dark));
      bow.position.copy(onHead(0.55, 0.62, 1.12));
      bow.rotation.set(-0.3, 0.5, -0.35);
      g.add(bow);
      break;
    }
    case 'flower': {
      const f = new THREE.Group();
      const petal = sph(0.085, 12, 10);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = mesh(petal, m, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
        p.scale.z = 0.5;
        f.add(p);
      }
      f.add(mesh(sph(0.06), ctoon('#F6D55C'), 0, 0, 0.03));
      const pos = onHead(0.72, 1.05, 1.1);
      f.position.copy(pos);
      f.lookAt(pos.clone().multiplyScalar(2));
      g.add(f);
      break;
    }
    case 'bear': {
      const band = mesh(new THREE.TorusGeometry(0.64, 0.035, 8, 40, Math.PI), m, 0, 0.02, 0.02);
      band.rotation.x = -0.25;
      g.add(band);
      for (const s of [-1, 1]) {
        const ear = mesh(sph(0.15, 16, 12), m, s * 0.4, 0.55, -0.05);
        ear.scale.z = 0.6;
        const inner = mesh(sph(0.09, 12, 10), ctoon('#FBD3D8'), s * 0.4, 0.55, 0.02);
        inner.scale.z = 0.4;
        g.add(ear, inner);
      }
      break;
    }
    case 'sprout': {
      const leaf = ctoon(color);
      g.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 8), ctoon('#5E8F3E'), 0, 0.65, 0));
      for (const s of [-1, 1]) {
        const l = mesh(sph(0.13, 14, 10), leaf, s * 0.12, 0.77, 0);
        l.scale.set(1, 0.35, 0.6);
        l.rotation.z = s * 0.45;
        g.add(l);
      }
      break;
    }
    case 'party': {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = color; ctx.fillRect(0, 0, 64, 128);
      ctx.fillStyle = isLight(color) ? '#EF6461' : '#FFFDF7';
      for (let i = 0; i < 6; i++) ctx.fillRect(0, i * 22 + 4, 64, 8);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = clayMat({ map: tex });
      const cone = mesh(new THREE.ConeGeometry(0.28, 0.64, 24), mat, 0.08, 0.86, 0);
      cone.rotation.z = -0.18;
      cone.userData.ownMaterial = true;
      g.add(cone);
      g.add(mesh(sph(0.08), ctoon('#F6D55C'), 0.14, 1.18, 0));
      break;
    }
    case 'halo': {
      // 천사 고리: 머리 위에 떠서 살짝 오르내린다 (update에서 bob)
      const gold = ctoon('#FFE68A', { emissive: '#F2B93B' });
      const ring = mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 36), gold, 0, 0.98, -0.03);
      ring.rotation.x = Math.PI / 2 - 0.18;
      ring.userData.bob = 0.98;
      g.add(ring);
      break;
    }
    case 'bunny': {
      const band = mesh(new THREE.TorusGeometry(0.64, 0.035, 8, 40, Math.PI), m, 0, 0.02, 0.02);
      band.rotation.x = -0.25;
      g.add(band);
      const pink = ctoon('#FBD3D8');
      for (const s of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(s * 0.2, 0.56, -0.06);
        ear.rotation.z = -s * 0.18;
        const outer = mesh(sph(1, 16, 12), m, 0, 0.3, 0);
        outer.scale.set(0.11, 0.33, 0.07);
        const inner = mesh(sph(1, 12, 10), pink, 0, 0.3, 0.04);
        inner.scale.set(0.06, 0.25, 0.04);
        ear.add(outer, inner);
        if (s > 0) ear.rotation.x = -0.35; // 한쪽 귀는 살짝 접힌다
        g.add(ear);
      }
      break;
    }
    case 'catband': {
      const band = mesh(new THREE.TorusGeometry(0.64, 0.035, 8, 40, Math.PI), dark, 0, 0.02, 0.02);
      band.rotation.x = -0.25;
      g.add(band);
      const pink = ctoon('#FBD3D8');
      for (const s of [-1, 1]) {
        const ear = mesh(new THREE.ConeGeometry(0.16, 0.3, 4), m, s * 0.33, 0.66, -0.02);
        ear.rotation.set(0, Math.PI / 4, -s * 0.38);
        ear.scale.set(1, 1, 0.45);
        const inner = mesh(new THREE.ConeGeometry(0.09, 0.18, 4), pink, s * 0.325, 0.645, 0.03);
        inner.rotation.set(0, Math.PI / 4, -s * 0.38);
        inner.scale.set(1, 1, 0.3);
        g.add(ear, inner);
      }
      break;
    }
    case 'helmet': { // 안전모 (진숲 직업학교 작업복, 2026-12-25): 둥근 껍데기, 가운데 줄, 앞으로 나온 챙
      const shell = mesh(sph(R * 1.2, 36, 18, 0, Math.PI * 2, 0, 1.4), m, 0, 0.07, 0);
      shell.scale.set(1, 0.96, 1.03);
      shell.rotation.x = 0.05;
      g.add(shell);
      for (const [x, w] of [[0, 0.1], [-0.2, 0.05], [0.2, 0.05]]) {
        const rib = mesh(new THREE.TorusGeometry(R * 1.21, 0.032, 8, 28, Math.PI * 0.9), m, x, 0.09, 0);
        rib.scale.set(1, x ? 0.92 : 0.98, w / 0.05);
        rib.rotation.set(0, Math.PI / 2, 0);
        rib.rotation.order = 'YXZ';
        g.add(rib);
      }
      const rim = mesh(new THREE.CylinderGeometry(R * 1.22, R * 1.25, 0.05, 36), dark, 0, 0.2, 0.01);
      rim.scale.set(1, 1, 1.03);
      rim.rotation.x = 0.06;
      g.add(rim);
      const brim = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32), dark, 0, 0.19, 0.5);
      brim.scale.set(1, 1, 0.62);
      brim.rotation.x = 0.16;
      g.add(brim);
      break;
    }
    case 'ski': { // 스키장 안전모 (2026-12-28): 귀까지 덮는 둥근 껍데기, 가운데 줄, 이마에 올린 고글
      covers = true;
      const shell = mesh(sph(R * 1.16, 36, 20, 0, Math.PI * 2, 0, 1.5), m, 0, 0.05, -0.05);
      shell.scale.set(1.04, 0.96, 1.02); shell.rotation.x = -0.3;
      g.add(shell);
      const bandG = new THREE.TorusGeometry(R * 1.18, 0.05, 8, 30, Math.PI * 0.86); bandG.rotateZ(Math.PI * 0.12);
      const band = mesh(bandG, white, 0, 0.05, -0.05);
      band.rotation.set(-0.3, Math.PI / 2, 0, 'YXZ'); band.scale.set(1.0, 0.96, 1.6);
      g.add(band);
      const strap = mesh(new THREE.TorusGeometry(R * 1.19, 0.045, 8, 40), ctoon('#3B3B42'), 0, 0.2, -0.03);
      strap.rotation.x = Math.PI / 2 - 0.3; strap.scale.set(1, 1, 1.8);
      g.add(strap);
      const lens = mesh(sph(R * 1.23, 28, 8, FRONT - 0.62, 1.24, 0.98, 0.34), ctoon('#5EC4F2'), 0, 0.05, 0.01);
      const rim = mesh(sph(R * 1.215, 28, 8, FRONT - 0.72, 1.44, 0.92, 0.46), ctoon('#3B3B42'), 0, 0.05, 0.005);
      g.add(rim, lens);
      break;
    }
    case 'chef': {
      covers = true;
      g.add(mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.3, 32), white, 0, 0.5, 0));
      const puff = sph(0.26, 18, 14);
      for (const [x, y, z] of [[0, 0.9, 0], [-0.24, 0.8, 0.05], [0.24, 0.8, 0.05], [0, 0.8, -0.24], [0, 0.82, 0.22]]) g.add(mesh(puff, white, x, y, z));
      break;
    }
    case 'headwrap': { // 목동 두건: 머리를 덮고 목 뒤로 늘어진 줄무늬 천, 이마에 두른 끈 (성경 이야기 옷, 2026-12-24)
      covers = true;
      const cloth = clayMat({ map: storyCloth('wrap'), side: THREE.DoubleSide });
      const dome = mesh(sph(R * 1.17, 36, 18, 0, Math.PI * 2, 0, 1.3), cloth, 0, 0.0, 0.03);
      dome.scale.set(HS.x, HS.y * 1.03, HS.z * 1.09);
      dome.userData.ownMaterial = true;
      g.add(dome);
      // 옆과 뒤로 늘어진 천 (얼굴 쪽은 열려 있다)
      const drape = mesh(new THREE.CylinderGeometry(R * 1.14, R * 1.25, 0.56, 38, 3, true, Math.PI * 0.31, Math.PI * 1.38), cloth, 0, -0.09, 0);
      const pos = drape.geometry.attributes.position; // 아랫단이 물결지게
      for (let i = 0; i < pos.count; i++) { const f = 0.5 - pos.getY(i) / 0.56, a = Math.atan2(pos.getX(i), pos.getZ(i)), w = 1 + Math.sin(a * 9) * 0.035 * f; pos.setX(i, pos.getX(i) * w); pos.setZ(i, pos.getZ(i) * w); }
      drape.geometry.computeVertexNormals();
      drape.scale.set(1.02, 1, 0.98);
      g.add(drape);
      const rope = ctoon('#8A5A33'), rope2 = ctoon('#B98A4E');
      for (const [y, mt, tube] of [[0.205, rope, 0.04], [0.28, rope2, 0.03]]) {
        const band = mesh(new THREE.TorusGeometry(R * (y > 0.25 ? 1.115 : 1.155), tube, 8, 40), mt, 0, y, 0.03);
        band.rotation.x = Math.PI / 2 - 0.12;
        band.scale.set(1.02, 1.06, 1);
        g.add(band);
      }
      break;
    }
    case 'royal': { // 에스더의 면류관: 높낮이가 다른 금빛 꽃잎과 보석, 안쪽에 자주색 천
      const gold = ctoon('#F2BE3A', { emissive: '#6B4A08' }), gold2 = ctoon('#D9972A');
      const cap = mesh(sph(0.36, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), ctoon('#7A3E9E'), 0, 0.58, 0);
      cap.scale.y = 0.62;
      g.add(cap);
      g.add(mesh(new THREE.CylinderGeometry(0.43, 0.385, 0.2, 32, 1, true), ctoon('#F2BE3A', { side: THREE.DoubleSide, emissive: '#6B4A08' }), 0, 0.63, 0));
      for (const [y, r] of [[0.535, 0.385], [0.73, 0.43]]) { const t = mesh(new THREE.TorusGeometry(r, 0.022, 8, 36), gold2, 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t); }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, tall = i % 2 === 0, x = Math.sin(a) * 0.43, z = Math.cos(a) * 0.43;
        const petal = mesh(sph(1, 14, 10), gold, x, 0.77 + (tall ? 0.06 : 0.01), z);
        petal.scale.set(0.085, tall ? 0.17 : 0.11, 0.035);
        petal.rotation.y = a;
        g.add(petal);
        g.add(mesh(sph(tall ? 0.04 : 0.028, 10, 8), ctoon(tall ? '#FFF3D0' : '#F2BE3A'), x * 1.02, tall ? 1.0 : 0.89, z * 1.02));
        const gem = mesh(sph(1, 12, 8), ctoon(i === 0 ? '#D8345F' : tall ? '#8E4FC4' : '#3FA7C9'), Math.sin(a) * 0.415, 0.635, Math.cos(a) * 0.415);
        gem.scale.set(i === 0 ? 0.062 : 0.042, i === 0 ? 0.075 : 0.05, 0.03);
        gem.rotation.y = a;
        g.add(gem);
      }
      g.scale.setScalar(0.9);
      break;
    }
    case 'crown': {
      const gold = ctoon('#F4C542');
      const ring = mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.2, 24, 1, true), ctoon('#F4C542', { side: THREE.DoubleSide }), 0, 0.62, 0);
      g.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(mesh(new THREE.ConeGeometry(0.07, 0.16, 8), gold, Math.sin(a) * 0.38, 0.79, Math.cos(a) * 0.38));
        g.add(mesh(sph(0.04, 8, 6), gold, Math.sin(a) * 0.38, 0.88, Math.cos(a) * 0.38));
      }
      g.add(mesh(sph(0.06, 12, 8), m, 0, 0.62, 0.4));
      break;
    }
    default:
  }
  return { group: g, covers: covers || COVER_HATS.has(style) };
}

// ---------- 등에 메는 것 (날개, 망토, 가방) ----------
// 몸통 뒤에 붙인다. anim: { wings: [왼쪽, 오른쪽] 날개(파닥), cape: 망토(펄럭) }
function buildBack(style, color) {
  const g = new THREE.Group();
  const anim = {};
  const m = ctoon(color, { side: THREE.DoubleSide });
  const dark = ctoon(shade(color, 0.22));
  const wingPair = (parts, mat2) => {
    const pair = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.1, 0.8, -0.3);
      for (const [rx, ry, x, y, rot, mat] of parts) {
        const f = mesh(sph(1, 18, 12), mat || mat2, s * x, y, -0.04);
        f.scale.set(rx, ry, 0.035);
        f.rotation.z = -s * rot;
        pivot.add(f);
      }
      pivot.userData.side = s;
      g.add(pivot);
      pair.push(pivot);
    }
    anim.wings = pair;
  };
  switch (style) {
    case 'angel': {
      const w = ctoon('#FFFFFF', { emissive: '#5A5A66' });
      const w2 = ctoon('#EAF2FF', { emissive: '#3A3F4A' });
      wingPair([[0.46, 0.2, 0.36, 0.2, -0.55, w], [0.39, 0.16, 0.44, 0.0, -0.25, w2], [0.3, 0.13, 0.42, -0.17, 0.05, w]]);
      break;
    }
    case 'butterfly': {
      const light = ctoon(shade(color, -0.45), { side: THREE.DoubleSide });
      wingPair([[0.44, 0.33, 0.36, 0.18, -0.45, m], [0.28, 0.24, 0.26, -0.22, 0.35, light]]);
      const dot = ctoon('#FFFDF7');
      for (const p of anim.wings) {
        const s = p.userData.side;
        for (const [x, y] of [[0.46, 0.24], [0.3, 0.08], [0.28, -0.24]]) {
          const d = mesh(sph(0.055, 10, 8), dot, s * x, y, -0.07);
          d.scale.z = 0.4;
          p.add(d);
        }
      }
      break;
    }
    case 'cape': {
      // 어깨에서 늘어지는 망토 (윗부분을 축으로 펄럭인다)
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.9, 0);
      const cloth = mesh(new THREE.CylinderGeometry(0.33, 0.56, 0.78, 28, 1, true, Math.PI / 2 + 0.25, Math.PI - 0.5), m, 0, -0.38, -0.02);
      pivot.add(cloth);
      const collar = mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24), dark, 0, 0.01, 0);
      collar.rotation.x = Math.PI / 2;
      pivot.add(collar);
      g.add(pivot);
      anim.cape = pivot;
      break;
    }
    case 'mantle': { // 왕후의 긴 겉옷: 발목까지 늘어지는 자주색 천에 금실 테두리 (성경 이야기 옷, 2026-12-24)
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.9, 0);
      const cloth = ctoon('#8E2F5B', { side: THREE.DoubleSide }), gold = ctoon('#E9B63A'), a0 = Math.PI / 2 + 0.12, aL = Math.PI - 0.24, H = 0.84, r0 = 0.34, r1 = 0.64;
      pivot.add(mesh(new THREE.CylinderGeometry(r0, r1, H, 32, 1, true, a0, aL), cloth, 0, -H / 2 + 0.01, -0.02));
      pivot.add(mesh(new THREE.CylinderGeometry(r1 - 0.035, r1 + 0.008, 0.1, 32, 1, true, a0, aL), ctoon('#E9B63A', { side: THREE.DoubleSide }), 0, -H + 0.055, -0.024)); // 아랫단 금실
      for (const a of [a0, a0 + aL]) { // 양옆 금실
        const p0 = new THREE.Vector3(Math.sin(a) * r0, 0.01, Math.cos(a) * r0 - 0.02), p1 = new THREE.Vector3(Math.sin(a) * r1, -H + 0.01, Math.cos(a) * r1 - 0.02), d = p1.clone().sub(p0);
        const edge = mesh(new THREE.CylinderGeometry(0.018, 0.018, d.length(), 6), gold);
        edge.position.copy(p0).addScaledVector(d, 0.5);
        edge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        pivot.add(edge);
      }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { // 금실로 놓은 작은 꽃무늬
        const a = a0 + aL * ((i + (j % 2 ? 0.5 : 0.95)) / 5.6), f = 0.3 + j * 0.24, r = r0 + (r1 - r0) * f + 0.006, st = mesh(sph(1, 8, 6), gold, Math.sin(a) * r, 0.01 - H * f, Math.cos(a) * r - 0.02);
        st.scale.set(0.03, 0.03, 0.01);
        st.rotation.y = a;
        pivot.add(st);
      }
      const collar = mesh(new THREE.TorusGeometry(0.21, 0.045, 8, 28), gold, 0, 0.01, 0);
      collar.rotation.x = Math.PI / 2;
      pivot.add(collar);
      g.add(pivot);
      anim.cape = pivot;
      break;
    }
    case 'harp': { // 다윗의 수금: 굽은 나무 두 팔과 가로대 사이에 줄을 맨 작은 현악기를 비스듬히 멘다
      const h = new THREE.Group(), wood = ctoon('#B5793E'), dark2 = ctoon('#7A4B26'), string = ctoon('#FFF3D0');
      h.position.set(0, 0.63, -0.45);
      h.rotation.set(0.06, Math.PI, 0.34);
      h.scale.setScalar(1.28);
      const box = mesh(sph(1, 20, 14), wood, 0, -0.2, 0);
      box.scale.set(0.2, 0.13, 0.075);
      h.add(box);
      const hole = mesh(sph(1, 14, 10), dark2, 0, -0.2, 0.062);
      hole.scale.set(0.055, 0.045, 0.02);
      h.add(hole);
      for (const s of [-1, 1]) {
        const arm = new THREE.CatmullRomCurve3([[0.12, -0.18], [0.235, -0.04], [0.25, 0.12], [0.18, 0.25], [0.2, 0.36]].map(([x, y]) => new THREE.Vector3(s * x, y, 0)));
        h.add(mesh(new THREE.TubeGeometry(arm, 18, 0.028, 8), wood));
        h.add(mesh(sph(0.042, 10, 8), dark2, s * 0.2, 0.375, 0));
      }
      const bar = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.5, 10), dark2, 0, 0.3, 0);
      bar.rotation.z = Math.PI / 2;
      h.add(bar);
      for (let i = 0; i < 6; i++) h.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 5), string, -0.1 + i * 0.04, 0.08, 0.03));
      g.add(h);
      for (const s of [-1, 1]) {
        const strap = mesh(new THREE.TorusGeometry(0.2, 0.022, 6, 16, Math.PI), dark2, s * 0.17, 0.66, -0.13);
        strap.rotation.set(0, Math.PI / 2, Math.PI / 2 + 0.15);
        g.add(strap);
      }
      break;
    }
    case 'backpack': {
      const bag = new THREE.Group();
      bag.position.set(0, 0.6, -0.47);
      const body = mesh(new THREE.BoxGeometry(0.46, 0.5, 0.22), ctoon(color), 0, 0, 0);
      const lid = mesh(sph(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), ctoon(color), 0, 0.25, 0);
      lid.scale.set(0.23, 0.08, 0.11);
      const pocket = mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), dark, 0, -0.1, -0.13);
      const clasp = mesh(sph(0.03, 8, 6), ctoon('#F6D55C'), 0, 0.02, -0.165);
      bag.add(body, lid, pocket, clasp);
      g.add(bag);
      for (const s of [-1, 1]) {
        const strap = mesh(new THREE.TorusGeometry(0.2, 0.028, 6, 16, Math.PI), dark, s * 0.17, 0.66, -0.13);
        strap.rotation.set(0, Math.PI / 2, Math.PI / 2 + 0.15);
        g.add(strap);
      }
      break;
    }
    default:
  }
  return { group: g, anim };
}

// ---------- 옷 ----------
// 상의와 하의는 따로 그린다 (상의는 허리 위, 하의는 엉덩이와 다리). 한 벌 옷(ONE_PIECE)은 몸통 하나로 그린다.
const SHORT_SLEEVE = new Set(['tee', 'plain', 'stripe', 'star', 'heart', 'cross', 'rainbow', 'dots', 'polo', 'soccer', 'overall', 'dress', 'sailor', 'blouse', 'shepherd']);
const NO_SLEEVE = new Set(['tank']);
// 상의 아랫단 높이: 긴 옷은 엉덩이까지, 저고리는 짧게, 셔츠는 바지 속에 넣어 입는다
const TOP_HEM = { hoodie: 0.37, sweater: 0.38, turtle: 0.38, cardigan: 0.36, puffer: 0.35, jumper: 0.39, raincoat: 0.36, jeogori: 0.6, shirt: 0.47, tie: 0.47, blouse: 0.46, polo: 0.45 };
const SKIRTS = new Set(['skirt', 'pleated', 'long', 'tutu', 'chima']);
const BARE_LEGS = new Set(['shorts', 'skirt', 'pleated', 'tutu']);
// 몸통 옆모습 (아래에서 위로 [반지름, 높이])
const TORSO_PTS = [[0.001, 0.3], [0.3, 0.3], [0.35, 0.36], [0.37, 0.47], [0.355, 0.6], [0.315, 0.71], [0.25, 0.82], [0.16, 0.9], [0.07, 0.945], [0.001, 0.955]];
function torsoR(y) {
  for (let i = 1; i < TORSO_PTS.length - 1; i++) {
    const [r0, y0] = TORSO_PTS[i], [r1, y1] = TORSO_PTS[i + 1];
    if (y <= y1) return r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0));
  }
  return 0.001;
}
// 돌림 모양의 무늬 좌표를 높이에 고르게 (위 끝 v=1, 아래 끝 v=0)
function lathe(pts, y0, y1) {
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36, Math.PI, Math.PI * 2);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0))));
  uv.needsUpdate = true;
  return g;
}
function topGeometry(hem, puff = 1) {
  const pts = [[torsoR(hem) + 0.016, hem - 0.006], [torsoR(hem) + 0.014, hem + 0.01]];
  for (const [x, y] of TORSO_PTS) if (y > hem + 0.02) pts.push([x < 0.01 ? x : x + 0.007, y]);
  const g = lathe(pts, hem - 0.006, 0.955);
  if (puff !== 1) g.scale(puff, 1, puff);
  return g;
}
function hipsGeometry(wide = 1) {
  const g = lathe([[0.001, 0.3], [0.3, 0.3], [0.35, 0.36], [0.369, 0.45], [torsoR(0.54), 0.54]], 0.3, 0.54);
  if (wide !== 1) g.scale(wide, 1, wide);
  return g;
}
// 치마 모양: 허리에서 아래로 퍼진다
const SKIRT_PTS = {
  skirt: [[0.35, 0.55], [0.37, 0.47], [0.43, 0.33], [0.47, 0.24]],
  pleated: [[0.35, 0.55], [0.38, 0.46], [0.46, 0.31], [0.5, 0.22]],
  long: [[0.35, 0.55], [0.38, 0.42], [0.42, 0.23], [0.45, 0.06]],
  tutu: [[0.35, 0.5], [0.5, 0.43], [0.58, 0.39], [0.6, 0.37]],
  chima: [[0.29, 0.74], [0.34, 0.63], [0.4, 0.46], [0.46, 0.26], [0.49, 0.06]],
};

// 하의 무늬 (엉덩이 둘레와 치마). 위가 허리
function bottomTexture(av) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const base = colorOf(av, 'bottomColor');
  const light = isLight(base);
  const dark = shade(base, 0.22);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 128);
  const F = 128; // 앞 가운데
  const band = (h, col = dark) => { ctx.fillStyle = col; ctx.fillRect(0, 0, 256, h); };
  switch (av.bottom) {
    case 'jeans': {
      band(16);
      ctx.strokeStyle = '#F2B05E';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(0, 17); ctx.lineTo(256, 17); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(F + 4, 18); ctx.lineTo(F + 4, 72); ctx.quadraticCurveTo(F + 4, 82, F - 6, 84); ctx.stroke(); // 앞 지퍼
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(F + s * 26, 18); ctx.quadraticCurveTo(F + s * 34, 40, F + s * 56, 44); ctx.stroke(); } // 앞 주머니
      for (const x of [26, 256 - 26]) { ctx.strokeRect(x - 16, 30, 32, 34); } // 뒷주머니
      ctx.setLineDash([]);
      ctx.fillStyle = '#E8C46A';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(F + s * 30, 22, 3, 0, 7); ctx.fill(); }
      break;
    }
    case 'jogger':
      band(18, light ? shade(base, 0.12) : shade(base, -0.15));
      ctx.fillStyle = '#FFFDF7';
      for (const x of [64, 192]) { ctx.fillRect(x - 7, 0, 5, 128); ctx.fillRect(x + 2, 0, 5, 128); }
      ctx.strokeStyle = '#FFFDF7'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(F + s * 5, 12); ctx.lineTo(F + s * 9, 40); ctx.stroke(); } // 허리끈
      break;
    case 'cargo':
      band(16, shade(base, 0.35));
      ctx.fillStyle = '#C9A44C';
      ctx.fillRect(F - 10, 2, 20, 12); // 허리띠 버클
      ctx.fillStyle = dark;
      for (const x of [64, 192]) ctx.fillRect(x - 18, 40, 36, 30);
      break;
    case 'baji':
      band(20, light ? shade(base, 0.18) : '#FFFDF7');
      ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 6;
      for (let x = 8; x < 256; x += 28) { ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x + 6, 128); ctx.stroke(); }
      break;
    case 'pleated':
      ctx.fillStyle = dark;
      for (let x = 0; x < 256; x += 16) ctx.fillRect(x, 10, 7, 118);
      band(10, shade(base, 0.3));
      if (!light) { ctx.fillStyle = 'rgba(255,253,247,.55)'; ctx.fillRect(0, 112, 256, 4); }
      break;
    case 'skirt':
      band(10);
      ctx.fillStyle = light ? shade(base, 0.18) : 'rgba(255,253,247,.7)';
      ctx.fillRect(0, 112, 256, 6);
      break;
    case 'long':
      band(10);
      ctx.fillStyle = light ? shade(base, 0.2) : 'rgba(255,253,247,.75)';
      for (let x = 6; x < 256; x += 16) { ctx.beginPath(); ctx.arc(x, 118, 4, 0, 7); ctx.fill(); }
      break;
    case 'tutu':
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc((i * 71) % 256, (i * 29) % 128, 3, 0, 7); ctx.fill(); }
      break;
    case 'chima':
      ctx.strokeStyle = light ? shade(base, 0.12) : 'rgba(255,253,247,.18)'; ctx.lineWidth = 3;
      for (let x = 10; x < 256; x += 22) { ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x - 6, 128); ctx.stroke(); }
      band(14, '#FFFDF7'); // 허리말기
      break;
    default: // 긴바지, 반바지
      band(14);
      ctx.fillStyle = dark;
      ctx.fillRect(F - 1, 14, 2, 56);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function clothTexture(av) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const base = colorOf(av, 'outfitColor');
  const light = isLight(base);
  const accent = light ? shade(base, 0.35) : '#FFFDF7';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  const frontX = 128;
  switch (av.outfit) {
    case 'tee': // 가슴에 새싹
      ctx.fillStyle = light ? '#4FA36C' : '#FFFDF7';
      ctx.save();
      ctx.translate(frontX + 18, 92);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(s * 7, -4, 8, 4, s * -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillRect(-1.5, -2, 3, 12);
      ctx.restore();
      break;
    case 'stripe':
      ctx.fillStyle = accent;
      for (let y = 8; y < 256; y += 32) ctx.fillRect(0, y, 256, 13);
      break;
    case 'star':
      for (let i = 0; i < 26; i++) {
        const x = (i * 97) % 256, y = (i * 61 + 13) % 230 + 10;
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = accent;
        ctx.beginPath();
        for (let j = 0; j < 10; j++) {
          const a = -Math.PI / 2 + (j * Math.PI) / 5;
          const r = j % 2 === 0 ? 7 : 3;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.fill();
        ctx.restore();
      }
      break;
    case 'check':
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = shade(base, 0.45);
      for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 14, 256);
      for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 14);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#FFFDF7';
      for (let x = 22; x < 256; x += 32) ctx.fillRect(x, 0, 2, 256);
      for (let y = 22; y < 256; y += 32) ctx.fillRect(0, y, 256, 2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = shade(base, 0.25);
      ctx.fillRect(frontX - 2, 30, 4, 226);
      for (let y = 60; y < 240; y += 40) { ctx.beginPath(); ctx.arc(frontX + 8, y, 4, 0, 7); ctx.fillStyle = '#FFFDF7'; ctx.fill(); }
      break;
    case 'hoodie':
      ctx.fillStyle = shade(base, 0.12);
      ctx.beginPath();
      ctx.roundRect(frontX - 38, 150, 76, 52, 14);
      ctx.fill();
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(frontX + s * 9, 10); ctx.lineTo(frontX + s * 11, 70); ctx.stroke();
      }
      ctx.fillStyle = shade(base, 0.15);
      ctx.fillRect(0, 236, 256, 20);
      break;
    case 'sweater':
      ctx.strokeStyle = shade(base, 0.16);
      ctx.lineWidth = 3;
      for (let x = 8; x < 256; x += 22) {
        for (let y = 0; y < 256; y += 14) {
          ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x, y + 7); ctx.lineTo(x + 5, y); ctx.stroke();
        }
      }
      ctx.fillStyle = shade(base, 0.12);
      ctx.fillRect(0, 232, 256, 24);
      break;
    case 'sporty':
      ctx.fillStyle = '#FFFDF7';
      for (const x of [64, 192]) { ctx.fillRect(x - 9, 0, 6, 256); ctx.fillRect(x + 3, 0, 6, 256); }
      ctx.fillStyle = shade(base, 0.3);
      ctx.fillRect(frontX - 2, 0, 4, 256);
      break;
    case 'overall': {
      const shirt = '#FFF6E6';
      ctx.fillStyle = shirt;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = shade(shirt, 0.08);
      for (let y = 0; y < 150; y += 18) ctx.fillRect(0, y, 256, 6);
      ctx.fillStyle = base;
      ctx.fillRect(0, 150, 256, 106);
      ctx.beginPath(); ctx.roundRect(frontX - 34, 74, 68, 90, 8); ctx.fill();
      for (const x of [frontX - 26, frontX + 18, 18, 230]) ctx.fillRect(x, 0, 9, 160);
      ctx.fillStyle = '#F6D55C';
      for (const x of [frontX - 22, frontX + 22]) { ctx.beginPath(); ctx.arc(x, 82, 6, 0, 7); ctx.fill(); }
      ctx.fillStyle = shade(base, 0.15);
      ctx.beginPath(); ctx.roundRect(frontX - 18, 108, 36, 28, 5); ctx.fill();
      break;
    }
    case 'dress':
      ctx.fillStyle = 'rgba(255,253,247,.85)';
      ctx.beginPath(); ctx.arc(frontX, -6, 34, 0, Math.PI); ctx.fill();
      for (let i = 0; i < 18; i++) {
        ctx.beginPath(); ctx.arc((i * 53) % 256, (i * 37) % 220 + 20, 4, 0, 7); ctx.fill();
      }
      break;
    case 'robe':
      ctx.fillStyle = light ? shade(base, 0.25) : shade(base, -0.35);
      for (const x of [frontX - 30, frontX + 22]) ctx.fillRect(x, 0, 8, 256);
      ctx.fillRect(frontX - 70, 0, 4, 256);
      ctx.fillRect(frontX + 66, 0, 4, 256);
      break;
    case 'pajama': { // 잠옷: 달과 별 무늬, 흰 테두리 깃과 단추
      const dot = light ? shade(base, 0.3) : '#FFF6D8';
      for (let i = 0; i < 22; i++) {
        const x = (i * 83 + 17) % 256, y = (i * 47 + 21) % 236 + 8;
        ctx.fillStyle = dot;
        if (i % 2) {
          ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = base;
          ctx.beginPath(); ctx.arc(x + 3.5, y - 2.5, 6, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath();
          for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? 2.4 : 5.5; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(frontX - 34, 0); ctx.lineTo(frontX, 52); ctx.lineTo(frontX + 34, 0); ctx.stroke();
      ctx.fillStyle = '#FFFDF7';
      for (const y of [82, 130, 178, 222]) { ctx.beginPath(); ctx.arc(frontX + 4, y, 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,253,247,.9)';
      ctx.fillRect(0, 244, 256, 6);
      break;
    }
    case 'sailor': { // 세일러복: 흰 옷에 옷 색 깃과 빨간 리본
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = base;
      ctx.beginPath(); ctx.moveTo(frontX - 56, 0); ctx.lineTo(frontX, 116); ctx.lineTo(frontX + 56, 0); ctx.fill();
      ctx.fillRect(0, 0, 60, 92); ctx.fillRect(196, 0, 60, 92); // 등에 넓은 깃
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(frontX - 45, 0); ctx.lineTo(frontX, 100); ctx.lineTo(frontX + 45, 0); ctx.stroke();
      ctx.strokeRect(-4, -4, 56, 88); ctx.strokeRect(204, -4, 56, 88);
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath(); ctx.moveTo(frontX - 26, 2); ctx.lineTo(frontX, 64); ctx.lineTo(frontX + 26, 2); ctx.fill();
      ctx.fillStyle = '#E5484D';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(frontX, 112); ctx.lineTo(frontX + s * 26, 98); ctx.lineTo(frontX + s * 26, 128); ctx.fill(); }
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(frontX + s * 4, 116); ctx.lineTo(frontX + s * 16, 160); ctx.lineTo(frontX + s * 4, 154); ctx.fill(); }
      ctx.beginPath(); ctx.arc(frontX, 112, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = base;
      ctx.fillRect(0, 238, 256, 18);
      break;
    }
    case 'raincoat': { // 비옷: 반짝이는 줄, 큰 단추, 주머니 덮개
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      for (const x of [frontX - 58, frontX + 40, 30, 214]) ctx.fillRect(x, 10, 7, 236);
      ctx.fillStyle = shade(base, 0.2);
      ctx.fillRect(frontX - 3, 0, 6, 256);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(frontX + s * 30 - 22, 168, 44, 16, 6); ctx.fill(); }
      ctx.fillStyle = light ? '#5A4A3A' : '#FFFDF7';
      for (const y of [56, 104, 152, 200]) { ctx.beginPath(); ctx.ellipse(frontX + 12, y, 6, 9, 0, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'hero': { // 영웅 옷: 가슴에 노란 별, 허리띠
      ctx.fillStyle = shade(base, 0.18);
      ctx.fillRect(frontX - 2, 150, 4, 70);
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath(); ctx.arc(frontX, 92, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F6C445';
      ctx.beginPath();
      for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? 12 : 28; ctx.lineTo(frontX + Math.cos(a) * r, 94 + Math.sin(a) * r); }
      ctx.fill();
      ctx.fillStyle = '#F6C445';
      ctx.fillRect(0, 222, 256, 18);
      ctx.fillStyle = '#E39B2D';
      ctx.fillRect(frontX - 14, 218, 28, 26);
      break;
    }
    case 'plain':
      ctx.fillStyle = shade(base, 0.1);
      ctx.fillRect(0, 240, 256, 16);
      break;
    case 'heart': // 가슴에 큰 하트
      ctx.fillStyle = light ? '#EF6461' : '#FFFDF7';
      ctx.beginPath();
      ctx.moveTo(frontX, 150);
      ctx.bezierCurveTo(frontX - 46, 118, frontX - 30, 72, frontX, 96);
      ctx.bezierCurveTo(frontX + 30, 72, frontX + 46, 118, frontX, 150);
      ctx.fill();
      break;
    case 'cross': // 가슴에 작은 십자가
      ctx.fillStyle = light ? '#8E603E' : '#FFF2B8';
      ctx.fillRect(frontX - 5, 66, 10, 56);
      ctx.fillRect(frontX - 20, 80, 40, 10);
      break;
    case 'rainbow': { // 무지개 (노아의 방주 약속)
      const cols = ['#EF6461', '#F49A4C', '#F6D55C', '#6CC24A', '#4D7DDB', '#A07FE3'];
      ctx.lineWidth = 7;
      cols.forEach((cl, i) => { ctx.strokeStyle = cl; ctx.beginPath(); ctx.arc(frontX, 140, 54 - i * 7, Math.PI, 0); ctx.stroke(); });
      ctx.fillStyle = '#FFFDF7';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(frontX + s * 40, 142, 11, 0, 7); ctx.arc(frontX + s * 28, 146, 9, 0, 7); ctx.fill(); }
      break;
    }
    case 'dots':
      ctx.fillStyle = accent;
      for (let y = 10, row = 0; y < 256; y += 26, row++) for (let x = (row % 2) * 13; x < 256; x += 26) { ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.fill(); }
      break;
    case 'tank':
      ctx.fillStyle = accent;
      ctx.fillRect(0, 244, 256, 12);
      ctx.strokeStyle = accent; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(frontX, 0, 30, 0, Math.PI); ctx.stroke();
      break;
    case 'polo':
      ctx.fillStyle = light ? shade(base, 0.22) : '#FFFDF7';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(frontX, 30); ctx.lineTo(frontX + s * 34, 0); ctx.lineTo(frontX + s * 8, 0); ctx.fill(); }
      ctx.fillStyle = shade(base, 0.2);
      ctx.fillRect(frontX - 7, 28, 14, 56);
      ctx.fillStyle = '#FFFDF7';
      for (const y of [44, 68]) { ctx.beginPath(); ctx.arc(frontX, y, 4, 0, 7); ctx.fill(); }
      break;
    case 'shirt':
    case 'tie': {
      ctx.fillStyle = shade(base, 0.12);
      ctx.fillRect(frontX - 2, 30, 4, 226);
      ctx.fillStyle = '#FFFDF7';
      if (av.outfit === 'shirt') for (let y = 50; y < 250; y += 36) { ctx.beginPath(); ctx.arc(frontX + 7, y, 4, 0, 7); ctx.fill(); }
      ctx.fillStyle = light ? '#FFFDF7' : shade(base, -0.4);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(frontX, 34); ctx.lineTo(frontX + s * 40, 0); ctx.lineTo(frontX + s * 6, 0); ctx.fill(); }
      if (av.outfit === 'tie') {
        const tc = ['#EF6461', '#F6D55C'].includes(base) ? '#30477F' : base === '#30477F' || base === '#4D7DDB' ? '#EF6461' : '#30477F';
        ctx.fillStyle = tc;
        ctx.beginPath(); ctx.moveTo(frontX - 9, 26); ctx.lineTo(frontX + 9, 26); ctx.lineTo(frontX + 6, 40); ctx.lineTo(frontX - 6, 40); ctx.fill();
        ctx.beginPath(); ctx.moveTo(frontX - 6, 40); ctx.lineTo(frontX + 6, 40); ctx.lineTo(frontX + 13, 176); ctx.lineTo(frontX, 196); ctx.lineTo(frontX - 13, 176); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.25)';
        for (let y = 60; y < 176; y += 26) ctx.fillRect(frontX - 10, y, 20, 6);
      }
      break;
    }
    case 'blouse':
      ctx.fillStyle = 'rgba(255,253,247,.5)';
      for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc((i * 61 + 20) % 256, (i * 43) % 200 + 40, 5, 0, 7); ctx.fill(); }
      ctx.fillStyle = shade(base, 0.12);
      ctx.fillRect(0, 238, 256, 18);
      break;
    case 'turtle':
      ctx.strokeStyle = shade(base, 0.14); ctx.lineWidth = 6;
      for (let x = 6; x < 256; x += 18) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
      ctx.fillStyle = shade(base, 0.12);
      ctx.fillRect(0, 232, 256, 24);
      break;
    case 'cardigan':
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath(); ctx.moveTo(frontX - 30, 0); ctx.lineTo(frontX - 14, 256); ctx.lineTo(frontX + 14, 256); ctx.lineTo(frontX + 30, 0); ctx.fill(); // 안에 입은 흰 티
      ctx.fillStyle = shade(base, 0.18);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(frontX + s * 30, 0); ctx.lineTo(frontX + s * 14, 256); ctx.lineTo(frontX + s * 22, 256); ctx.lineTo(frontX + s * 38, 0); ctx.fill(); }
      ctx.fillStyle = light ? '#8E603E' : '#FFF2B8';
      for (let y = 90; y < 250; y += 40) { ctx.beginPath(); ctx.arc(frontX - 20, y, 5, 0, 7); ctx.fill(); }
      ctx.fillStyle = shade(base, 0.18);
      ctx.fillRect(0, 238, frontX - 18, 18); ctx.fillRect(frontX + 18, 238, 256, 18);
      break;
    case 'safety': { // 형광 조끼 (진숲 직업학교 작업복, 2026-12-25): 남색 셔츠 위에 빛을 되비추는 은빛 띠
      ctx.fillStyle = '#30477F';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = base;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(frontX - 30, 0); ctx.lineTo(frontX, 86); ctx.lineTo(frontX + 30, 0); ctx.lineTo(256, 0); ctx.lineTo(256, 256); ctx.lineTo(0, 256); ctx.fill();
      ctx.fillStyle = '#EEF2F5';
      for (const y of [128, 180]) ctx.fillRect(0, y, 256, 20);
      for (const x of [frontX - 46, frontX + 32, 6, 236]) ctx.fillRect(x, 0, 14, 130);
      ctx.fillStyle = shade(base, 0.25);
      ctx.fillRect(frontX - 2, 84, 4, 172);
      break;
    }
    case 'vest': {
      // 흰 셔츠 위에 조끼
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = base;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(frontX - 34, 0); ctx.lineTo(frontX, 120); ctx.lineTo(frontX + 34, 0); ctx.lineTo(256, 0); ctx.lineTo(256, 256); ctx.lineTo(0, 256); ctx.fill();
      ctx.fillStyle = light ? shade(base, 0.35) : '#FFF2B8';
      for (let y = 140; y < 240; y += 30) { ctx.beginPath(); ctx.arc(frontX, y, 5, 0, 7); ctx.fill(); }
      ctx.fillStyle = shade(base, 0.2);
      for (const s of [-1, 1]) ctx.fillRect(frontX + s * 44 - 16, 168, 32, 6); // 주머니
      break;
    }
    case 'soccer': {
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath(); ctx.moveTo(frontX - 26, 0); ctx.lineTo(frontX, 40); ctx.lineTo(frontX + 26, 0); ctx.lineTo(frontX + 18, 0); ctx.lineTo(frontX, 28); ctx.lineTo(frontX - 18, 0); ctx.fill();
      for (const x of [40, 216]) ctx.fillRect(x - 4, 0, 8, 256); // 옆 줄
      ctx.fillStyle = light ? shade(base, 0.45) : '#FFFDF7';
      ctx.font = '700 64px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const x of [0, 256]) ctx.fillText('10', x, 116); // 등 번호 (등 가운데는 그림의 양 끝)
      ctx.font = '700 26px sans-serif';
      ctx.fillText('10', frontX + 40, 90);
      break;
    }
    case 'jumper': {
      // 야구 점퍼: 가슴에 '진' 글자, 줄무늬 시보리
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath(); ctx.arc(frontX - 44, 92, 24, 0, 7); ctx.fill();
      ctx.fillStyle = base;
      ctx.font = '700 30px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('진', frontX - 44, 94);
      ctx.fillStyle = shade(base, 0.25);
      ctx.fillRect(frontX - 3, 20, 6, 236);
      for (const y of [232, 246]) { ctx.fillStyle = y === 232 ? '#FFFDF7' : shade(base, 0.25); ctx.fillRect(0, y, 256, 8); }
      ctx.fillStyle = '#FFF2B8';
      for (let y = 50; y < 230; y += 36) { ctx.beginPath(); ctx.arc(frontX + 8, y, 4, 0, 7); ctx.fill(); }
      break;
    }
    case 'puffer':
      ctx.fillStyle = shade(base, 0.16);
      for (let y = 20; y < 256; y += 34) ctx.fillRect(0, y, 256, 5); // 누빈 줄
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      for (let y = 30; y < 256; y += 34) ctx.fillRect(0, y, 256, 8);
      ctx.fillStyle = shade(base, 0.3);
      ctx.fillRect(frontX - 2, 0, 4, 256); // 지퍼
      break;
    case 'jeogori': {
      // 한복 저고리: 흰 동정이 달린 깃
      ctx.fillStyle = shade(base, light ? 0.18 : -0.3);
      ctx.beginPath(); ctx.moveTo(frontX - 40, 0); ctx.lineTo(frontX + 18, 200); ctx.lineTo(frontX + 36, 200); ctx.lineTo(frontX - 22, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(frontX + 40, 0); ctx.lineTo(frontX + 4, 110); ctx.lineTo(frontX + 18, 116); ctx.lineTo(frontX + 56, 0); ctx.fill();
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath(); ctx.moveTo(frontX - 40, 0); ctx.lineTo(frontX - 30, 34); ctx.lineTo(frontX - 22, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(frontX + 40, 0); ctx.lineTo(frontX + 34, 22); ctx.lineTo(frontX + 56, 0); ctx.fill();
      ctx.fillStyle = shade(base, 0.14);
      ctx.fillRect(0, 236, 256, 20);
      break;
    }
    default:
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- 성경 이야기 옷 (2026-12-24): 다윗의 목동 옷, 에스더의 예복 ----------
// 색은 옷마다 정해져 있다 (옷 색 팔레트를 따르지 않는다). 성경에 모양이 자세히 나오지 않아 상상해서 그렸다
const STORY = { shepherd: { cloth: '#EADDC2', shoe: '#9A6A43' }, queen: { cloth: '#6E3FA3', shoe: '#E2B23C' } };
const STORY_SKIRT = {
  shepherd: [[0.468, 0.19], [0.462, 0.21], [0.42, 0.33], [0.37, 0.48], [0.33, 0.62]],
  queen: [[0.52, 0.055], [0.516, 0.075], [0.455, 0.25], [0.385, 0.46], [0.33, 0.62]],
};
// 천 무늬. 위가 높은 쪽. kind: shepherd, queen 몸통, *_skirt 치마, wrap 두건
function storyCloth(kind) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const x = c.getContext('2d'), F = 256;
  const line = (px, w, col) => { x.fillStyle = col; x.fillRect(px - w / 2, 0, w, 256); };
  if (kind.startsWith('shepherd')) {
    x.fillStyle = STORY.shepherd.cloth; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 16; i++) { line(16 + i * 32, i % 2 ? 9 : 4, i % 2 ? '#B9803F' : '#D7B97F'); if (i % 4 === 1) line(16 + i * 32 + 9, 3, '#6F8FA8'); }
    if (kind === 'shepherd') { x.fillStyle = '#B08A5A'; x.beginPath(); x.moveTo(F - 18, 0); x.lineTo(F + 18, 0); x.lineTo(F, 74); x.fill(); x.strokeStyle = '#8A5A33'; x.lineWidth = 5; x.stroke(); }
    else { x.fillStyle = '#B9803F'; x.fillRect(0, 226, 512, 9); x.fillStyle = '#D7B97F'; for (let i = 0; i < 64; i++) x.fillRect(i * 8 + 1, 238, 5, 18); } // 아랫단과 술
  } else if (kind.startsWith('queen')) {
    x.fillStyle = STORY.queen.cloth; x.fillRect(0, 0, 512, 256);
    const gold = '#EFC04A', dia = (px, py, r, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(px, py - r); x.lineTo(px + r * 0.7, py); x.lineTo(px, py + r); x.lineTo(px - r * 0.7, py); x.fill(); };
    const dots = (y0, y1) => { for (let j = 0, y = y0; y < y1; y += 34, j++) for (let i = 0; i < 16; i++) dia(16 + i * 32 + (j % 2 ? 16 : 0), y, 5, 'rgba(239,192,74,.62)'); };
    if (kind === 'queen') {
      dots(20, 250);
      x.fillStyle = '#5A2F8A'; x.fillRect(F - 34, 0, 68, 256);
      line(F - 34, 6, gold); line(F + 34, 6, gold);
      for (let y = 26; y < 250; y += 38) { dia(F, y, 14, gold); dia(F, y, 7, '#D8345F'); }
    } else {
      dots(16, 170);
      x.fillStyle = '#5A2F8A'; x.beginPath(); x.moveTo(F - 34, 0); x.lineTo(F + 34, 0); x.lineTo(F + 58, 256); x.lineTo(F - 58, 256); x.fill();
      x.strokeStyle = gold; x.lineWidth = 6; x.beginPath(); x.moveTo(F - 34, 0); x.lineTo(F - 58, 256); x.moveTo(F + 34, 0); x.lineTo(F + 58, 256); x.stroke();
      for (let y = 20; y < 180; y += 40) { dia(F, y, 16, gold); dia(F, y, 8, '#D8345F'); }
      x.fillStyle = gold; x.fillRect(0, 186, 512, 7); x.fillRect(0, 236, 512, 20);
      for (let i = 0; i < 32; i++) dia(8 + i * 16, 214, 11, i % 2 ? gold : '#F6E2A6');
    }
  } else { // 두건
    x.fillStyle = '#F4EBD6'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 24; i++) { x.fillStyle = i % 3 ? '#D9C49A' : '#5E86A6'; x.fillRect(i * 21.33, 0, i % 3 ? 3 : 6, 256); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// 몸에 붙는 것: 목동 옷의 허리끈·돌멩이 주머니·물매·양털 깃, 예복의 금띠·목걸이·금빛 아랫단
function storyTrim(body, kind) {
  const add = (geo, col, x = 0, y = 0, z = 0) => { const m = mesh(geo, typeof col === 'string' ? ctoon(col) : col, x, y, z); body.add(m); return m; };
  const ring = (r, t, col, y) => { const m = add(new THREE.TorusGeometry(r, t, 8, 40), col, 0, y, 0); m.rotation.x = Math.PI / 2; return m; };
  if (kind === 'shepherd') {
    ring(0.352, 0.03, '#A8763C', 0.575); ring(0.36, 0.022, '#C89A5C', 0.53);
    add(sph(0.05, 10, 8), '#A8763C', 0.06, 0.55, 0.36);
    for (const [dx, l, rz] of [[0.03, 0.2, 0.15], [0.09, 0.15, -0.12]]) { const m = add(new THREE.CylinderGeometry(0.014, 0.018, l, 6), '#C89A5C', 0.05 + dx, 0.55 - l / 2, 0.4); m.rotation.set(-0.18, 0, rz); }
    const bag = add(sph(1, 16, 12), '#8A5A33', -0.31, 0.43, 0.22); bag.scale.set(0.105, 0.12, 0.085); // 목자의 주머니
    const flap = add(sph(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#6E4526', -0.315, 0.45, 0.225); flap.scale.set(0.11, 0.075, 0.092);
    for (const [x, y, z] of [[-0.37, 0.535, 0.24], [-0.31, 0.55, 0.28], [-0.26, 0.535, 0.25]]) add(sph(0.034, 10, 8), '#C9CDD2', x, y, z); // 매끄러운 돌
    const cord = add(new THREE.TorusGeometry(0.08, 0.015, 6, 22), '#7A4B26', 0.3, 0.4, 0.3); cord.scale.set(0.72, 1.7, 1); cord.rotation.y = 0.75; // 물매
    const cup = add(sph(1, 10, 8), '#8A5A33', 0.315, 0.268, 0.315); cup.scale.set(0.055, 0.032, 0.04); cup.rotation.y = 0.75;
    for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; add(sph(0.075, 10, 8), i % 2 ? '#FFFDF7' : '#F3ECDD', Math.sin(a) * 0.215, 0.865 + (i % 2) * 0.012, Math.cos(a) * 0.205); } // 양털 깃
  } else {
    ring(0.35, 0.036, '#E9B63A', 0.585);
    const gem = add(sph(1, 14, 10), '#D8345F', 0, 0.585, 0.385); gem.scale.set(0.055, 0.05, 0.03);
    ring(0.175, 0.036, '#E9B63A', 0.905); // 금 목깃
    for (let i = -3; i <= 3; i++) { const a = i * 0.27, d = 1 - Math.abs(i) / 5; add(sph(i === 0 ? 0.036 : 0.024, 10, 8), i % 2 ? '#F2BE3A' : i === 0 ? '#3FA7C9' : '#FFF3D0', Math.sin(a) * 0.29, 0.84 - d * 0.1, Math.cos(a) * (0.255 + d * 0.055)); } // 목걸이
    ring(0.521, 0.02, '#E9B63A', 0.062);
  }
}
function torsoGeometry() {
  const pts = TORSO_PTS.map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 36, Math.PI, Math.PI * 2);
}
// 반소매: 위가 둥근 소매 (어깨에 붙은 상자처럼 보이지 않게. 2026-12-09)
const SLEEVE_PTS = [[0.108, -0.085], [0.114, -0.075], [0.117, -0.03], [0.11, 0.015], [0.088, 0.05], [0.05, 0.07], [0.001, 0.075]];
function sleeveGeo() {
  return new THREE.LatheGeometry(SLEEVE_PTS.map(([x, y]) => new THREE.Vector2(x, y)), 16);
}
function skirtGeometry(long) {
  const pts = long
    ? [[0.33, 0.64], [0.37, 0.46], [0.41, 0.22], [0.43, 0.06]]
    : [[0.31, 0.66], [0.36, 0.52], [0.46, 0.32], [0.5, 0.24]];
  return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36, Math.PI, Math.PI * 2);
}

// ---------- 아바타 ----------
export class Avatar {
  constructor(data) {
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.walk = 0;
    this.time = Math.random() * 10;
    this.nextBlink = 1 + Math.random() * 3;
    this.blinkLeft = 0;
    this.hop = 0;
    this.pose = null; // (avatar, dt, t) => 매 프레임 기본 동작 뒤에 자세를 덮어쓴다 (낚시, 앉기 등)
    this.held = null;
    this.ownTextures = [];
    this.ownMaterials = [];
    this.setData(data);
  }

  // 스키장에서는 옷차림은 그대로 두고 안전모만 바꿔 쓴다 (null이면 벗는다. 2026-12-28)
  setHelmet(color) {
    if ((this.helm || null) === (color || null)) return;
    this.helm = color || null;
    this.setData(this.raw || this.data);
  }

  setData(data) {
    this.raw = data;
    const held = this.held;
    this.drop(); // 들고 있던 물건은 지우지 않고 새 팔에 다시 쥐여 준다
    this.data = dressed(normalizeAvatar(data)); // 작업복(진숲 직업학교)을 입었으면 그 옷으로
    this.clear();
    this.umbrella = null; // clear()가 지웠다. 쓰고 있었으면 새 무늬로 다시 만든다
    this.build();
    if (held) this.hold(held.obj, held.arm);
    if (this.umbOn) this.buildUmbrella();
  }

  // 우산 쓰기 (on). 손에 다른 물건을 들었거나 앉기·낚시·헤엄 같은 자세일 때는 저절로 잠깐 접힌다
  setUmbrella(on) {
    on = !!on;
    if (this.umbOn === on) return;
    this.umbOn = on;
    if (on && !this.umbrella) this.buildUmbrella();
    if (this.umbrella) this.umbrella.visible = on && !this.held && this.umbPoseOk();
  }
  // 자세가 있어도 우산을 쓸 수 있는지 (자전거·오토바이 타기는 pose.umb가 정한다. 2026-12-17 건의함)
  umbPoseOk() { return !this.pose || (!!this.pose.umb && this.pose.umb(this)); }
  buildUmbrella() {
    const d = this.data;
    // 지붕 가장자리가 머리(모자, 높이 솟은 머리 모양 포함) 꼭대기보다 조금 위에 오게
    const by = this.body.position.y;
    this.root.updateMatrixWorld(true);
    const rootY = this.root.getWorldPosition(new THREE.Vector3()).y;
    const bb = new THREE.Box3().setFromObject(this.head);
    const topY = (bb.isEmpty() ? HEAD_Y + 0.6 : (bb.max.y - rootY) / Math.max(0.01, this.root.scale.y)) - by;
    const rim = Math.max(2.32, topY + 0.14);
    const arm = this.arms[1];
    const hand = new THREE.Vector3(0, -0.42, 0).applyEuler(UMB_ARM).add(arm.position);
    const len = (rim - hand.y) / Math.cos(UMB_TILT);
    const u = makeUmbrella(d.umbrella || 'solid', colorOf(d, 'umbrellaColor'), len);
    u.position.copy(hand);
    u.rotation.z = UMB_TILT;
    u.visible = false;
    this.body.add(u);
    this.umbrella = u;
  }

  clear() {
    this.body.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    while (this.body.children.length) this.body.remove(this.body.children[0]);
    for (const t of this.ownTextures) t.dispose();
    for (const m of this.ownMaterials) m.dispose();
    this.ownTextures = [];
    this.ownMaterials = [];
  }

  build() {
    const av = this.data;
    const skinC = colorOf(av, 'skin');
    const skin = ctoon(skinC, { bumpScale: 0.4 });
    const story = STORY[av.outfit] ? av.outfit : null; // 성경 이야기 옷은 정해진 색과 무늬
    const clothC = story ? STORY[story].cloth : colorOf(av, 'outfitColor');
    const clothTex = story ? storyCloth(story) : clothTexture(av);
    const clothMat = clayMat({ map: clothTex });
    this.ownTextures.push(clothTex);
    this.ownMaterials.push(clothMat);
    const plain = ctoon(clothC);
    const one = ONE_PIECE.has(av.outfit);
    const bot = one ? null : av.bottom;
    const bottomC = colorOf(av, 'bottomColor');
    // 소매: 멜빵바지는 흰 소매, 세일러복은 흰 반소매, 잠옷은 위아래 같은 무늬, 야구 점퍼는 크림색 소매, 조끼는 안에 입은 흰 셔츠 소매
    const sleeveMat = av.outfit === 'overall' || av.outfit === 'jumper' ? ctoon('#FFF6E6') : av.outfit === 'sailor' || av.outfit === 'vest' ? ctoon('#FFFDF7') : av.outfit === 'pajama' ? clothMat : av.outfit === 'safety' ? ctoon('#30477F') : plain;
    // 다리: 한 벌 옷은 예전 그대로, 따로 입으면 하의에 따라 (반바지·치마는 맨다리)
    let legMat;
    if (one) legMat = ['dress', 'robe', 'shepherd', 'queen'].includes(av.outfit) ? skin : av.outfit === 'pajama' ? clothMat : ctoon(['overall', 'hero'].includes(av.outfit) ? clothC : bottomC);
    else legMat = BARE_LEGS.has(bot) || bot === 'long' || bot === 'chima' ? skin : ctoon(bottomC);
    const shoeC = story ? STORY[story].shoe : av.outfit === 'robe' ? '#9A6A43' : colorOf(av, 'shoeColor');
    const shoeMat = ctoon(shoeC);
    const soleMat = ctoon(av.outfit === 'robe' || story === 'shepherd' ? '#6E4A2E' : shoeC === '#FAF6EC' ? '#D9D3C8' : '#FFF8EE');
    const botTex = one ? null : bottomTexture(av);
    const botMat = botTex ? clayMat({ map: botTex, side: THREE.DoubleSide }) : null;
    if (botTex) { this.ownTextures.push(botTex); this.ownMaterials.push(botMat); }
    const botPlain = ctoon(bottomC);

    // 다리
    this.legs = [];
    const wideLeg = bot === 'baji';
    const legGeo = wideLeg ? new THREE.CapsuleGeometry(0.13, 0.1, 6, 12) : new THREE.CapsuleGeometry(0.115, 0.1, 6, 12);
    const shoeGeo = sph(1, 16, 12);
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.13, 0.36, 0);
      pivot.add(mesh(legGeo, legMat, 0, -0.12, 0));
      const shoe = mesh(shoeGeo, shoeMat, 0, -0.282, 0.035);
      shoe.scale.set(0.122, 0.078, 0.16);
      pivot.add(shoe);
      // 밑창: 신발이 운동화처럼 보이게 (흰 신발은 연한 회색 밑창. 2026-12-09)
      const sole = mesh(new THREE.CylinderGeometry(1, 1, 1, 18), soleMat, 0, -0.342, 0.04);
      sole.scale.set(0.13, 0.036, 0.172);
      pivot.add(sole);
      if (bot === 'shorts') pivot.add(mesh(new THREE.CylinderGeometry(0.128, 0.122, 0.15, 14), botPlain, 0, -0.03, 0)); // 반바지 자락
      if (bot === 'jeans') pivot.add(mesh(new THREE.CylinderGeometry(0.107, 0.107, 0.05, 14), ctoon(shade(bottomC, -0.25)), 0, -0.215, 0)); // 걷어 올린 단
      if (bot === 'jogger') {
        pivot.add(mesh(new THREE.CylinderGeometry(0.104, 0.1, 0.06, 14), ctoon(shade(bottomC, 0.2)), 0, -0.22, 0)); // 발목 고무단
        pivot.add(mesh(new THREE.BoxGeometry(0.016, 0.24, 0.04), ctoon('#FFFDF7'), s * 0.098, -0.09, 0)); // 옆줄
      }
      if (bot === 'cargo') pivot.add(mesh(new THREE.BoxGeometry(0.03, 0.09, 0.1), ctoon(shade(bottomC, 0.2)), s * 0.1, -0.1, 0)); // 옆 주머니
      if (bot === 'baji') pivot.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), ctoon(shade(bottomC, isLight(bottomC) ? 0.35 : -0.4)), 0, -0.22, 0)); // 대님
      this.body.add(pivot);
      this.legs.push(pivot);
    }

    // 몸통
    if (one) {
      const torso = mesh(torsoGeometry(), clothMat);
      this.body.add(torso);
    } else {
      // 상의 (허리 위)와 하의 (엉덩이). 상의가 하의 위에 조금 겹친다
      const hem = TOP_HEM[av.outfit] || 0.42;
      this.body.add(mesh(topGeometry(hem, av.outfit === 'puffer' ? 1.08 : 1), clothMat));
      this.body.add(mesh(hipsGeometry(wideLeg ? 1.06 : 1), botMat));
      if (SKIRTS.has(bot)) {
        const k = SKIRT_PTS[bot];
        const g = lathe(k, k[k.length - 1][1], k[0][1]);
        this.body.add(mesh(g, botMat));
        if (bot === 'tutu') {
          // 발레 치마는 두 겹
          const g2 = lathe([[0.36, 0.47], [0.55, 0.4], [0.66, 0.35], [0.68, 0.33]], 0.33, 0.47);
          this.body.add(mesh(g2, ctoon(shade(bottomC, -0.3), { side: THREE.DoubleSide })));
        }
      }
    }
    if (av.outfit === 'dress' || av.outfit === 'robe') {
      const skirt = mesh(skirtGeometry(av.outfit === 'robe'), clayMat({ map: clothTex, side: THREE.DoubleSide }));
      this.ownMaterials.push(skirt.material);
      this.body.add(skirt);
      if (av.outfit === 'dress') {
        const hemR = mesh(new THREE.TorusGeometry(0.5, 0.028, 6, 40), ctoon('#FFFDF7'), 0, 0.245, 0);
        hemR.rotation.x = Math.PI / 2;
        this.body.add(hemR);
      } else {
        const sashC = isLight(clothC) ? '#9A6A43' : '#E9B949';
        const sash = mesh(new THREE.TorusGeometry(0.35, 0.05, 8, 36), ctoon(sashC), 0, 0.58, 0);
        sash.rotation.x = Math.PI / 2;
        this.body.add(sash);
        const tail = mesh(sph(1, 10, 8), ctoon(sashC), 0.18, 0.46, 0.3);
        tail.scale.set(0.05, 0.13, 0.03);
        tail.rotation.z = 0.2;
        this.body.add(tail);
      }
    }
    if (story) {
      const k = STORY_SKIRT[story], tex = storyCloth(`${story}_skirt`), mat = clayMat({ map: tex, side: THREE.DoubleSide });
      this.ownTextures.push(tex);
      this.ownMaterials.push(mat);
      this.body.add(mesh(lathe(k, k[0][1], k[k.length - 1][1]), mat));
      storyTrim(this.body, story);
    }
    if (av.outfit === 'raincoat') {
      // 비옷 자락 (엉덩이까지 내려온다)
      const pts = [[0.345, 0.62], [0.375, 0.46], [0.41, 0.3], [0.42, 0.2]].map(([x, y]) => new THREE.Vector2(x, y));
      const coat = mesh(new THREE.LatheGeometry(pts, 36, Math.PI, Math.PI * 2), clayMat({ map: clothTex, side: THREE.DoubleSide }));
      this.ownMaterials.push(coat.material);
      this.body.add(coat);
    }
    // 비옷 모자: 다른 모자를 쓰지 않았으면 머리에 쓴다 (2026-12-16 아이 건의 "우비인데 모자도 있어야죠"). 그때는 등 뒤 모자를 두지 않는다
    const rainHood = av.outfit === 'raincoat' && (!av.hat || av.hat === 'none');
    if (av.outfit === 'hoodie' || (av.outfit === 'raincoat' && !rainHood)) {
      const hood = mesh(new THREE.TorusGeometry(0.2, 0.09, 10, 24), plain, 0, 0.9, -0.2);
      hood.rotation.x = 1.15;
      this.body.add(hood);
    }
    if (av.outfit === 'sweater') {
      const collar = mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 20), ctoon(shade(clothC, -0.25)), 0, 0.93, 0);
      collar.rotation.x = Math.PI / 2;
      this.body.add(collar);
    }
    if (av.outfit === 'turtle') this.body.add(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 20), ctoon(shade(clothC, 0.08)), 0, 0.95, 0)); // 목까지 올라오는 깃
    if (av.outfit === 'puffer') this.body.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.1, 20), ctoon(shade(clothC, 0.1)), 0, 0.94, 0));
    if (av.outfit === 'blouse') {
      const frill = mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 24), ctoon('#FFFDF7'), 0, 0.925, 0.01);
      frill.rotation.x = Math.PI / 2;
      frill.scale.set(1, 1, 0.55);
      this.body.add(frill);
    }
    if (av.outfit === 'jeogori') {
      // 고름: 오른쪽 가슴에서 길게 늘어진 두 가닥과 매듭
      const gc = ['#EF6461', '#9E3B4D', '#F6A2C4'].includes(clothC) ? '#30477F' : '#D6455A';
      const gm = ctoon(gc);
      const knot = mesh(sph(1, 10, 8), gm, 0.07, 0.72, 0.325);
      knot.scale.set(0.045, 0.035, 0.03);
      this.body.add(knot);
      for (const [dx, len, rz] of [[0.04, 0.26, 0.12], [0.1, 0.2, -0.1]]) {
        const r = mesh(new THREE.BoxGeometry(0.045, len, 0.012), gm, 0.07 + dx * 0.4, 0.72 - len / 2, 0.345);
        r.rotation.set(-0.12, 0, rz);
        this.body.add(r);
      }
    }

    // 팔
    this.arms = [];
    const puffy = av.outfit === 'puffer';
    const armGeo = puffy ? new THREE.CapsuleGeometry(0.11, 0.22, 6, 12) : new THREE.CapsuleGeometry(0.095, 0.23, 6, 12);
    const handGeo = sph(0.105, 14, 10);
    const short = SHORT_SLEEVE.has(av.outfit), bare = NO_SLEEVE.has(av.outfit);
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.29, 0.8, 0);
      pivot.rotation.z = s * 0.2;
      pivot.add(mesh(armGeo, short || bare ? skin : sleeveMat, 0, -0.2, 0));
      if (av.outfit === 'blouse') { const puff = mesh(sph(1, 14, 10), sleeveMat, 0, -0.04, 0); puff.scale.set(0.135, 0.11, 0.135); pivot.add(puff); } // 퍼프 소매
      else if (short) pivot.add(mesh(sleeveGeo(), sleeveMat, 0, -0.05, 0));
      if (av.outfit === 'jeogori') pivot.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 14), ctoon(['#EF6461', '#9E3B4D', '#F6A2C4'].includes(clothC) ? '#30477F' : '#D6455A'), 0, -0.33, 0)); // 끝동
      if (story === 'queen') { // 넓은 소매와 금빛 소매 끝
        pivot.add(mesh(new THREE.CylinderGeometry(0.1, 0.165, 0.2, 18, 1, true), ctoon(clothC, { side: THREE.DoubleSide }), 0, -0.27, 0));
        const cuff = mesh(new THREE.TorusGeometry(0.163, 0.018, 6, 24), ctoon('#E9B63A'), 0, -0.365, 0);
        cuff.rotation.x = Math.PI / 2;
        pivot.add(cuff);
      }
      if (av.outfit === 'jumper') pivot.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14), ctoon(shade(clothC, 0.1)), 0, -0.33, 0)); // 소매 시보리
      pivot.add(mesh(handGeo, skin, 0, -0.42, 0));
      this.body.add(pivot);
      this.arms.push(pivot);
    }

    // 머리
    const head = new THREE.Group();
    head.position.y = HEAD_Y;
    this.head = head;
    const skull = mesh(sph(R, 40, 28), skin);
    skull.scale.copy(HS);
    head.add(skull);
    for (const s of [-1, 1]) {
      const ear = mesh(sph(0.09, 12, 10), skin, s * 0.63, -0.06, 0);
      ear.scale.set(0.55, 0.95, 0.8);
      head.add(ear);
    }
    // 얼굴 텍스처 (뜬 눈 / 감은 눈)
    this.faceTex = [false, true].map((blink) => {
      const c = document.createElement('canvas');
      c.width = FACE_TEX.w; c.height = FACE_TEX.h;
      drawFace(c.getContext('2d'), av, { blink });
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      this.ownTextures.push(t);
      return t;
    });
    const faceMat = clayMat({ map: this.faceTex[0], transparent: true, depthWrite: false }, 0);
    this.ownMaterials.push(faceMat);
    const face = new THREE.Mesh(
      sph(R * 1.004, 48, 32, FRONT - FACE_TEX.phiWidth / 2, FACE_TEX.phiWidth, FACE_TEX.thetaStart, FACE_TEX.thetaLength),
      faceMat,
    );
    face.scale.copy(HS);
    face.renderOrder = 2;
    face.userData.noMerge = true;
    head.add(face);
    this.faceMat = faceMat;

    const hair = buildHair(av.hair, colorOf(av, 'hairColor'));
    head.add(hair.group);
    const hat = this.helm ? buildHat('ski', this.helm) : buildHat(av.hat, colorOf(av, 'hatColor'));
    head.add(hat.group);
    hat.group.traverse((o) => { if (o.userData.ownMaterial) { this.ownMaterials.push(o.material); this.ownTextures.push(o.material.map); } });
    if (hat.covers) for (const o of hair.top) o.visible = false;
    else if (hair.lift) hat.group.position.y += hair.lift; // 높이 솟은 머리 위에 머리띠·왕관을 얹는다
    if (rainHood) {
      // 얼굴 쪽만 열린 둥근 모자 (비옷 천 그대로)와 얼굴 둘레 테두리
      const hoodMat = clayMat({ map: clothTex, side: THREE.DoubleSide });
      this.ownMaterials.push(hoodMat);
      const open = 1.0;
      const cover = mesh(sph(R * 1.13, 36, 20, FRONT + open, Math.PI * 2 - open * 2, 0, 2.0), hoodMat, 0, 0.03, -0.04);
      cover.scale.copy(HS);
      head.add(cover);
      const rim = mesh(new THREE.TorusGeometry(R * 1.1, 0.05, 8, 30, Math.PI * 1.25), ctoon(shade(clothC, 0.15)), 0, 0.02, 0.36);
      rim.rotation.z = -Math.PI * 0.125;
      rim.scale.set(0.88, 0.86, 1);
      head.add(rim);
      for (const o of hair.top) o.visible = false;
    }
    this.halo = null;
    hat.group.traverse((o) => { if (o.userData.bob) { o.userData.noMerge = true; this.halo = o; } });
    this.body.add(head);
    // 등에 메는 것 (날개, 망토, 가방): 움직이는 부분마다 따로 합친다
    const back = buildBack(av.back, colorOf(av, 'backColor'));
    this.backAnim = back.anim;
    if (back.group.children.length) {
      this.body.add(back.group);
      const movers = [...(back.anim.wings || []), ...(back.anim.cape ? [back.anim.cape] : [])];
      for (const g of movers) mergeStatic(g);
      if (!movers.length) mergeStatic(back.group);
    }
    // 움직이지 않는 부분끼리 합쳐 그리기 횟수를 줄인다 (팔·다리·머리는 따로 움직이므로 묶음별로)
    for (const g of [...this.legs, ...this.arms, head]) mergeStatic(g);
    mergeStatic(this.body, { shallow: true });
    // 얼굴에는 그림자를 받지 않는다: 머리카락·모자 그림자가 얼굴에 얼룩처럼 지지 않게 (2026-12-09)
    head.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
  }

  celebrate() { this.hop = 1; }
  // 폴짝 뛰기: 몸이 높이 올라가고 팔을 번쩍 든다
  jump() { this.jumpT = 1; }

  // 손에 물건 들기 (낚싯대, 물고기, 접시). arm 1은 화면에서 볼 때 오른쪽 팔
  hold(obj, arm = 1) {
    this.drop();
    if (!obj) return;
    obj.position.set(0, -0.44, 0.02);
    this.arms[arm].add(obj);
    this.held = { obj, arm };
  }
  drop() {
    if (this.held) { this.held.obj.removeFromParent(); this.held = null; }
  }

  update(dt, moving = false, speed = 1) {
    this.time += dt;
    const t = this.time;
    if (moving) this.walk += dt * 9 * speed;
    const sw = moving ? Math.sin(this.walk) : 0;
    const k = moving ? 1 : 0;
    const runK = moving && speed > 1.6 ? 1.35 : 1; // 달리면 팔다리를 크게 흔든다
    this.legs[0].rotation.x = sw * 0.7 * k * runK;
    this.legs[1].rotation.x = -sw * 0.7 * k * runK;
    this.arms[0].rotation.x = -sw * 0.6 * k * runK;
    this.arms[1].rotation.x = sw * 0.6 * k * runK;
    const idle = Math.sin(t * 2.2) * 0.012;
    let y = moving ? Math.abs(Math.sin(this.walk)) * 0.07 : idle;
    if (this.hop > 0) {
      this.hop = Math.max(0, this.hop - dt * 2.2);
      y += Math.sin((1 - this.hop) * Math.PI) * 0.45;
    }
    let jmp = 0;
    if (this.jumpT > 0) {
      this.jumpT = Math.max(0, this.jumpT - dt / 0.62);
      jmp = Math.sin((1 - this.jumpT) * Math.PI);
      y += jmp * 1.05;
      this.legs[0].rotation.x = -0.6 * jmp;
      this.legs[1].rotation.x = 0.35 * jmp;
    }
    this.body.position.y = y;
    this.body.rotation.x = moving ? (runK > 1 ? 0.17 : 0.06) : 0;
    this.head.rotation.z = moving ? 0 : Math.sin(t * 0.9) * 0.03;
    // 눈 깜빡임
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blinkLeft = 0.13;
      this.nextBlink = 2.5 + Math.random() * 3.5;
    }
    const blink = this.blinkLeft > 0;
    if (blink) this.blinkLeft -= dt;
    const want = this.faceTex[blink ? 1 : 0];
    if (this.faceMat.map !== want) this.faceMat.map = want;
    this.arms[0].rotation.z = -0.2;
    this.arms[1].rotation.z = 0.2;
    if (jmp > 0) {
      this.arms[0].rotation.x = this.arms[1].rotation.x = -2.7 * jmp;
      this.arms[0].rotation.z = -0.2 - 0.25 * jmp;
      this.arms[1].rotation.z = 0.2 + 0.25 * jmp;
    }
    if (this.umbrella) { // 우산을 쓰고 있으면 오른팔은 대를 잡고 있다 (뛰어도 그대로)
      const show = this.umbOn && !this.held && this.umbPoseOk();
      this.umbrella.visible = show;
      if (show) this.arms[1].rotation.copy(UMB_ARM);
      this.umbShow = show;
    }
    if (this.leading && !this.held) { // 산책: 목줄 잡은 손을 앞으로 든다 (우산을 쓰면 다른 손으로)
      const w = this.umbShow ? 0 : 1, a = this.arms[w];
      a.rotation.set(-0.62 + sw * 0.14 * k * (w ? 1 : -1), 0, w ? 0.34 : -0.34);
    }
    // 천사 고리는 둥실, 날개는 파닥, 망토는 달리면 펄럭
    if (this.halo) this.halo.position.y = this.halo.userData.bob + Math.sin(t * 2.2) * 0.035;
    const ba = this.backAnim;
    if (ba && ba.wings) {
      const flap = 0.28 + Math.sin(t * (moving ? 9 : 3.2)) * (moving ? 0.28 : 0.12);
      for (const w of ba.wings) w.rotation.y = w.userData.side * flap;
    }
    if (ba && ba.cape) {
      const want = moving ? Math.min(1.1, 0.35 + 0.3 * speed) + Math.sin(t * 11) * 0.06 : 0.1 + Math.sin(t * 1.5) * 0.03;
      ba.cape.rotation.x += (want - ba.cape.rotation.x) * Math.min(1, dt * 6);
    }
    if (this.pose) {
      this.pose(this, dt, t);
      if (this.umbShow && this.umbrella) this.arms[1].rotation.copy(UMB_ARM); // 탄 채로 우산을 쓰면 오른손은 우산 대를 잡는다
    }
  }

  dispose() {
    this.drop();
    this.clear();
  }
}

export { PALETTE };
