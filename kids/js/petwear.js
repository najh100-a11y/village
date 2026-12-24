// 진숲 어린이 마을 — 동물 옷 모양과 산책 목줄 (2026-12-24). 물건 목록은 js/petwear-data.js
// 옷은 하나씩만 만들고, 동물마다 목·머리·등 자리(fitOf)를 재어 맞춘다. 자리 값은 크기를 곱하기 전, js/critters.js 모형의 치수를 따른다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic, mergeColored } from './merge.js';
import { PETWEAR } from './petwear-data.js';

const TAU = Math.PI * 2, DS = { side: THREE.DoubleSide };
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
const VC2 = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), side: THREE.DoubleSide });
const put = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
const oval = (g, c, sx, sy, sz, x, y, z, seg = 12) => { const m = put(g, new THREE.SphereGeometry(1, seg, Math.max(6, (seg * 0.66) | 0)), typeof c === 'string' ? toon(c) : c, x, y, z); m.scale.set(sx, sy, sz); return m; };
const box = (g, c, w, h, d, x, y, z) => put(g, new THREE.BoxGeometry(w, h, d), toon(c), x, y, z);

// neck: 목 가운데 (y, z), 굵기 r, 앞으로 기운 각 t, on: 붙는 곳(body 몸, head 긴 목이 머리와 함께 도는 기린·거북)
// head: 머리 꼭대기 (y, z), 모자 너비 r, t: 뒤로 젖힌 각 (머리 무리 안의 자리)
// back: 등 꼭대기 (y, z), 몸통 반너비 w, 반높이 h, 반길이 l, up: 서 있는 동물(병아리, 앵무새)은 등이 뒤쪽을 본다
export function fitOf(d) {
  const L = d.look || {}, W = L.wide || 1, len = L.len || 1, k = d.kind;
  if (k === 'rabbit') return { neck: { y: 0.375, z: 0.13, r: 0.112, t: 0.75, lean: 0.85 }, head: { y: 0.118, z: 0.055, r: 0.072, t: -0.3 }, back: { y: 0.47, z: -0.02, w: 0.17, h: 0.17, l: 0.24 } };
  if (k === 'chick') return { neck: { y: 0.335, z: 0.035, r: 0.105, t: 0.15, lean: 1.15 }, head: { y: 0.1, z: 0, r: 0.07 }, back: { y: 0.23, z: -0.165, w: 0.16, h: 0.15, l: 0.15, up: true, k: 1.1 } };
  if (k === 'parrot') { const c = L.chubby ? 1.12 : 1; return { neck: { y: 0.385, z: 0.04, r: 0.095, t: 0.25, lean: 0.9 }, head: { y: 0.09, z: L.crest ? 0.05 : 0.015, r: 0.062, t: L.crest ? -0.35 : 0 }, back: { y: 0.3, z: -0.125, w: 0.12 * c, h: 0.13, l: 0.16, up: true } }; }
  if (k === 'lion') return { neck: { y: 0.56, z: 0.27, r: 0.225, t: 0.5 }, head: { y: 0.185, z: 0.02, r: 0.13 }, back: { y: 0.63, z: -0.03, w: 0.2, h: 0.19, l: 0.34 } };
  if (k === 'tiger') return { neck: { y: 0.56, z: 0.29, r: 0.142, t: 0.5 }, head: { y: 0.17, z: 0, r: 0.1 }, back: { y: 0.63, z: 0, w: 0.2, h: 0.19, l: 0.38 } };
  if (k === 'bear') return { neck: { y: 0.51, z: 0.29, r: 0.165, t: 0.55 }, head: { y: 0.175, z: 0, r: 0.12 }, back: { y: 0.62, z: 0, w: 0.25, h: 0.23, l: 0.36 } };
  if (k === 'trex') return { neck: { y: 0.6, z: 0.28, r: 0.13, t: 0.75 }, head: { y: 0.09, z: -0.02, r: 0.085 }, back: { y: 0.675, z: 0, w: 0.175, h: 0.185, l: 0.3 } };
  if (k === 'giraffe') return { neck: { on: 'head', y: 0.17, z: 0.045, r: 0.082, t: 0.3 }, head: { y: 0.648, z: 0.14, r: 0.058 }, back: { y: 0.88, z: -0.02, w: 0.15, h: 0.16, l: 0.28 } };
  if (k === 'turtle') return { neck: { on: 'head', y: 0.005, z: -0.035, r: 0.078, t: -1.45, flat: true }, head: { y: 0.1, z: 0.07, r: 0.072 }, back: { y: 0.32, z: 0, w: 0.34, h: 0.17, l: 0.42, k: 1.07 } };
  if (k === 'cat') {
    const H = 0.25 * (L.leg || 1), bl = 0.33 * len, puff = L.fluff === 'puff';
    return { neck: { y: H + 0.17, z: bl * 0.86, r: puff ? 0.15 * W : 0.12 * W, t: 0.65 }, head: { y: 0.118, z: -0.005, r: 0.082 }, back: { y: H + 0.215, z: 0, w: 0.135 * W, h: 0.14 * W, l: bl } };
  }
  const H = 0.38 * (L.leg || 1), bl = 0.36 * len; // 강아지
  return { neck: { y: H + 0.165, z: bl - 0.09, r: L.fluff === 'mane' ? 0.225 : (L.fluff === 'curly' ? 0.185 : 0.17) * W, t: 0.7 },
    head: { y: L.round ? 0.265 : L.fluff === 'curly' ? 0.225 : 0.178, z: L.fluff === 'mane' ? 0 : -0.01, r: L.round ? 0.16 : 0.115 },
    back: { y: H + 0.08 + 0.19 * W + (L.fluff === 'curly' ? 0.04 : 0), z: 0, w: 0.2 * W + (L.fluff === 'curly' ? 0.05 : 0), h: 0.19 * W, l: bl } };
}

// ---------- 목 ----------
// 목 틀: 원점이 목 가운데, +y가 머리 쪽, +z가 앞(가슴 쪽)
function band(g, r, tube, c) { const m = put(g, new THREE.TorusGeometry(r, tube, 8, 22), toon(c)); m.rotation.x = Math.PI / 2; return m; }
function kerchief(g, r, c, dot, { flat, lean = 0.62 }) {
  band(g, r, r * 0.17, c);
  // 앞으로 늘어진 세모 천 (끝으로 갈수록 좁아지고 가슴을 따라 앞으로 조금 나온다)
  const nu = 10, nv = 7, P = [], I = [], at = (u, v, lift = 0) => {
    const a = u * 1.05 * (1 - v), R = r * (1.12 + v * lean) + lift;
    return [Math.sin(a) * R, -v * r * 1.45 * (flat ? 0.6 : 1) + r * 0.05, Math.cos(a) * R];
  };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...at((i / nu) * 2 - 1, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; I.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setIndex(I);
  geo.computeVertexNormals();
  put(g, geo, toon(c, DS));
  if (dot) for (const [u, v] of [[-0.62, 0.16], [0, 0.2], [0.62, 0.16], [-0.42, 0.45], [0.42, 0.45], [0, 0.62]]) { const p = at(u, v, r * 0.03); oval(g, dot, r * 0.1, r * 0.1, r * 0.04, ...p, 8); }
}
const NECK = {
  pw_bandana: (g, r, f) => kerchief(g, r, '#E5484D', '#FFFDF7', f),
  pw_bandsky: (g, r, f) => kerchief(g, r, '#5FB6E8', null, f),
  pw_bow(g, r) {
    band(g, r, r * 0.13, '#F2709A');
    const b = new THREE.Group(); b.position.set(0, -r * 0.08, r * 1.18); g.add(b);
    for (const s of [-1, 1]) { oval(b, '#F2709A', r * 0.46, r * 0.32, r * 0.17, s * r * 0.45, 0, 0).rotation.z = s * 0.35; const t = oval(b, '#D9527E', r * 0.14, r * 0.42, r * 0.07, s * r * 0.24, -r * 0.42, -r * 0.02); t.rotation.z = s * 0.45; }
    oval(b, '#D9527E', r * 0.18, r * 0.2, r * 0.2, 0, 0, r * 0.04);
  },
  pw_bell(g, r) {
    band(g, r, r * 0.15, '#D8403F');
    const y = -r * 0.34, z = r * 1.16;
    oval(g, '#F2C14E', r * 0.34, r * 0.34, r * 0.34, 0, y, z, 16);
    const s = put(g, new THREE.TorusGeometry(r * 0.345, r * 0.035, 6, 20), toon('#D99A2B'), 0, y, z); s.rotation.x = Math.PI / 2;
    oval(g, '#5A4326', r * 0.06, r * 0.14, r * 0.05, 0, y - r * 0.2, z + r * 0.25, 8);
  },
  pw_scarf(g, r) {
    band(g, r * 1.08, r * 0.3, '#3F9E6E');
    for (const [a, w] of [[0.55, 1], [1.7, 1], [2.9, 1], [4.1, 1], [5.3, 1]]) { const m = put(g, new THREE.TorusGeometry(r * 0.31, r * 0.045, 6, 14), toon('#FFF6E0'), Math.sin(a) * r * 1.08, 0, Math.cos(a) * r * 1.08); m.rotation.y = a + Math.PI / 2; m.scale.setScalar(w); }
    for (const [x, len, rz] of [[0.3, 1.5, 0.16], [0.62, 1.15, 0.42]]) {
      const t = new THREE.Group(); t.position.set(x * r, -r * 0.15, r * 1.25); t.rotation.set(-0.35, 0, rz); g.add(t);
      box(t, '#3F9E6E', r * 0.46, r * len, r * 0.16, 0, -r * len / 2, 0);
      for (const q of [0.62, 0.82]) box(t, '#FFF6E0', r * 0.47, r * 0.12, r * 0.17, 0, -r * len * q, 0);
    }
  },
};
// ---------- 머리 ---------- 원점이 머리 꼭대기, +y가 위
const HEAD = {
  pw_flower(g, r) {
    const f = new THREE.Group(); f.position.set(r * 0.95, -r * 0.05, r * 0.45); f.rotation.set(0.1, 0.35, -0.45); f.scale.setScalar(1.35); g.add(f);
    oval(f, '#5FAE4C', r * 0.5, r * 0.08, r * 0.2, -r * 0.45, -r * 0.05, -r * 0.05).rotation.z = 0.3;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; oval(f, '#FF9DB8', r * 0.3, r * 0.3, r * 0.12, Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, 0, 10); }
    oval(f, '#F9D34A', r * 0.21, r * 0.21, r * 0.17, 0, 0, r * 0.06, 10);
  },
  pw_party(g, r) {
    const n = 5, h = r * 2.2, R = r * 0.86, C = ['#4D7DDB', '#F6D55C'];
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; put(g, new THREE.CylinderGeometry(R * (1 - b), R * (1 - a), h / n, 18), toon(C[i % 2]), 0, h * (a + b) / 2 - r * 0.12, 0); }
    oval(g, '#EF6461', r * 0.26, r * 0.26, r * 0.26, 0, h - r * 0.08, 0);
  },
  pw_straw(g, r) {
    put(g, new THREE.CylinderGeometry(r * 1.62, r * 1.75, r * 0.12, 26), toon('#EBCB82'), 0, 0, 0);
    put(g, new THREE.CylinderGeometry(r * 0.8, r * 0.96, r * 0.62, 20), toon('#F1D592'), 0, r * 0.34, 0);
    oval(g, '#F1D592', r * 0.8, r * 0.18, r * 0.8, 0, r * 0.65, 0, 18);
    put(g, new THREE.CylinderGeometry(r * 0.955, r * 0.99, r * 0.2, 20), toon('#D8524B'), 0, r * 0.16, 0);
  },
  pw_santa(g, r) {
    const t = put(g, new THREE.TorusGeometry(r * 0.86, r * 0.24, 8, 20), toon('#FFFFFF'), 0, r * 0.05, 0); t.rotation.x = Math.PI / 2;
    const rows = [[0, 0, 0.88], [0.04, 0.5, 0.74], [0.2, 0.95, 0.52], [0.52, 1.2, 0.33], [0.9, 1.14, 0.2]];
    for (const [x, y, q] of rows) oval(g, '#D8403F', r * q, r * q * 0.9, r * q, r * x, r * (y + 0.05), 0, 14);
    oval(g, '#FFFFFF', r * 0.28, r * 0.28, r * 0.28, r * 1.15, r * 0.95, 0);
  },
  pw_crown(g, r) {
    const R = r * 0.84, m = put(g, new THREE.CylinderGeometry(R * 1.06, R, r * 0.44, 20, 1, true), toon('#F4C431', DS), 0, r * 0.18, 0);
    m.userData.ds = true;
    for (const y of [-0.02, 0.38]) { const t = put(g, new THREE.TorusGeometry(R * (y > 0 ? 1.06 : 1), r * 0.055, 6, 22), toon('#E0A41F'), 0, r * y, 0); t.rotation.x = Math.PI / 2; }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, x = Math.sin(a) * R * 1.05, z = Math.cos(a) * R * 1.05;
      put(g, new THREE.ConeGeometry(r * 0.2, r * 0.46, 8), toon('#F4C431'), x, r * 0.58, z); oval(g, '#FFF6D8', r * 0.09, r * 0.09, r * 0.09, x, r * 0.84, z, 8); }
    for (const [i, c] of ['#E5484D', '#4D9BE0', '#4FB36A'].entries()) { const a = (i / 3) * TAU; oval(g, c, r * 0.13, r * 0.13, r * 0.08, Math.sin(a) * R * 1.05, r * 0.18, Math.cos(a) * R * 1.05, 10); }
  },
};
// ---------- 등 ---------- 원점이 등 꼭대기, +y가 등 바깥, +z가 머리 쪽
// 몸통(반너비 w, 반높이 h, 반길이 l) 겉에 k배로 띄운 자리. a 옆으로 도는 각, q 앞뒤(-1~1)
const skin = (F, a, q, k, minF = 0.55) => { const f = Math.max(minF, Math.sqrt(Math.max(0, 1 - q * q))); return [Math.sin(a) * F.w * k * f, Math.cos(a) * F.h * k * f - F.h, q * F.l]; };
function sheet(g, c, fn, nu, nv) {
  const P = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...fn(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; I.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setIndex(I);
  geo.computeVertexNormals();
  return put(g, geo, toon(c, DS));
}
const BACK = {
  pw_cape(g, F) {
    const A = F.up ? 0.95 : 1.2, q0 = F.up ? 0.75 : 0.62, q1 = F.up ? -1.25 : -1.12;
    // 뒤로 갈수록 살짝 들리며 넓어진다
    const at = (u, v, k) => { const p = skin(F, (u * 2 - 1) * A * (0.82 + 0.18 * v), q0 + (q1 - q0) * v, (k + v * v * 0.1) * (F.k || 1), 0.78); p[1] += v * v * F.h * 0.1; return p; };
    sheet(g, '#D8403F', (u, v) => at(u, v, 1.13), 14, 12);
    sheet(g, '#F6D55C', (u, v) => at(u, 0.9 + v * 0.1, 1.145), 14, 2);
    for (const s of [0, 1]) { sheet(g, '#F6D55C', (u, v) => at(s ? 1 - u * 0.05 : u * 0.05, v, 1.145), 2, 12); const p = at(s ? 0.97 : 0.03, 0.03, 1.17); oval(g, '#F2C14E', F.h * 0.11, F.h * 0.11, F.h * 0.11, ...p, 10); }
  },
  pw_bag(g, F) {
    const strap = (q) => sheet(g, '#8A5A33', (u, v) => skin(F, (u * 2 - 1) * 1.45, q + (v - 0.5) * 0.16, 1.07), 14, 1);
    const pack = (x, y, z, ry, s) => {
      const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = ry; b.scale.setScalar(s); g.add(b);
      box(b, '#4D7DDB', 1.0, 0.86, 0.46, 0, 0, 0); oval(b, '#4D7DDB', 0.5, 0.2, 0.23, 0, 0.42, 0); oval(b, '#4D7DDB', 0.5, 0.16, 0.23, 0, -0.42, 0);
      box(b, '#3A63B8', 1.04, 0.36, 0.5, 0, 0.26, 0.01); box(b, '#6F98EA', 0.62, 0.36, 0.12, 0, -0.2, 0.25); oval(b, '#F2C14E', 0.09, 0.09, 0.06, 0, 0.08, 0.27, 8);
    };
    if (F.up) { const b = new THREE.Group(); b.rotation.x = -Math.PI / 2; g.add(b); const s = F.w * 0.95, keep = g; g = b; pack(0, 0, F.h * 0.32, 0, s); g = keep; strap(0.3); return; } // 서 있는 동물은 등에 멘다
    strap(0.02);
    for (const s of [-1, 1]) pack(s * F.w * 1.17, -F.h * 0.95, 0.02 * F.l, s * Math.PI / 2, F.h * 0.78);
  },
  pw_angel(g, F) { return wings(g, F, (w, s, u) => {
    for (let i = 0; i < 5; i++) { // 바깥쪽 긴 깃부터 안쪽 짧은 깃까지
      const a = 0.35 + i * 0.36, L = u * (2.0 - i * 0.24), c = i % 2 ? '#F2F4FA' : '#FFFFFF';
      const m = oval(w, c, u * 0.1, L / 2, u * 0.27, 0, Math.cos(a) * L * 0.46, -Math.sin(a) * L * 0.46); m.rotation.x = -a;
    }
    oval(w, '#FFFFFF', u * 0.15, u * 0.42, u * 0.36, 0, u * 0.3, -u * 0.15).rotation.x = -0.6;
  }, 0.5); },
  pw_bee(g, F) { return wings(g, F, (w, s, u) => {
    const mat = toon('#DDF3FF', { transparent: true, opacity: 0.66, side: THREE.DoubleSide }), vein = toon('#8FB9D6');
    for (const [a, L, W] of [[0.35, 1.9, 0.5], [1.15, 1.35, 0.4]]) {
      const m = oval(w, mat, u * 0.035, u * L / 2, u * W, 0, Math.cos(a) * u * L * 0.5, -Math.sin(a) * u * L * 0.5, 14); m.rotation.x = -a; m.castShadow = false;
      const v = oval(w, vein, u * 0.045, u * L * 0.42, u * 0.03, 0, Math.cos(a) * u * L * 0.45, -Math.sin(a) * u * L * 0.45, 8); v.rotation.x = -a;
    }
  }, 0.75); },
};
// 날개 한 쌍: 어깨에서 바깥으로 벌어진 틀(펄럭일 때 돌린다)에 draw가 깃을 그린다 (틀 안에서 +y가 위, -z가 뒤)
function wings(g, F, draw, open) {
  const u = Math.min(F.h, F.w * 1.05) * 1.25, list = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(s * F.w * 0.28, -F.h * 0.06, F.l * 0.22);
    if (F.up) { hinge.position.set(s * F.w * 0.3, -F.h * 0.05, F.l * 0.35); hinge.rotation.x = 1.3; } // 서 있는 동물은 날개가 머리 위로 선다
    hinge.userData = { s, open: F.up ? open + 0.45 : open, bee: open > 0.6 };
    hinge.rotation.order = 'ZXY';
    hinge.rotation.z = -s * hinge.userData.open;
    draw(hinge, s, u);
    fuse(hinge);
    g.add(hinge);
    list.push(hinge);
  }
  return list;
}
function fuse(g) { mergeColored(g, VC); mergeStatic(g); }

// 한 벌을 입힌다. parts: makeAnyPet의 결과, d: PET_ITEMS 값, wear: { n, h, b }, opt.mount: 등에 사람이 타면 등에는 망토만
// 돌려주는 값: 벗길 때 쓸 { list, wings }
export function dressPet(parts, d, wear, opt = {}) {
  const F = fitOf(d), list = [], out = { list, wings: null };
  const add = (host, g) => { fuse(g); g.traverse((o) => { if (o.isMesh) o.userData.pick = null; }); host.add(g); list.push(g); };
  if (wear.n && NECK[wear.n]) {
    const n = F.neck, g = new THREE.Group();
    NECK[wear.n](g, n.r, n);
    g.position.set(0, n.y, n.z);
    g.rotation.x = n.t;
    add(n.on === 'head' ? parts.head : parts.body, g);
  }
  if (wear.h && HEAD[wear.h]) {
    const n = F.head, g = new THREE.Group();
    HEAD[wear.h](g, n.r);
    g.position.set(0, n.y, n.z);
    g.rotation.x = n.t || 0;
    add(parts.head, g);
  }
  if (wear.b && BACK[wear.b] && !(opt.mount && wear.b !== 'pw_cape')) {
    const n = F.back, g = new THREE.Group();
    const w = BACK[wear.b](g, n);
    if (w) { out.wings = w; for (const x of w) x.removeFromParent(); }
    fuse(g);
    if (w) for (const x of w) g.add(x);
    g.position.set(0, n.y, n.z);
    if (n.up) g.rotation.x = -Math.PI / 2;
    g.traverse((o) => { if (o.isMesh) o.userData.pick = null; });
    parts.body.add(g);
    list.push(g);
  }
  return out;
}
export function undress(dr) {
  if (!dr) return;
  for (const g of dr.list) { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); g.removeFromParent(); }
  dr.list.length = 0;
  dr.wings = null;
}
// 날개 펄럭임. fast: 달리는 중
export function flapWear(dr, t, fast) {
  if (!dr || !dr.wings) return;
  for (const w of dr.wings) { const o = w.userData, bee = o.bee; w.rotation.z = -o.s * (o.open + Math.sin(t * (bee ? 38 : fast ? 9 : 2.6)) * (bee ? 0.16 : fast ? 0.3 : 0.12)); }
}

// ---------- 산책 목줄 ---------- 주인 손에서 동물 목까지 늘어진 줄. 점만 바꿔 다시 그린다
const SEG = 12, SIDE = 5;
export class Leash {
  constructor(scene, color = '#E5484D') {
    const n = (SEG + 1) * SIDE, I = [];
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SIDE; i++) { const a = j * SIDE + i, b = j * SIDE + ((i + 1) % SIDE); I.push(a, b, a + SIDE, b, b + SIDE, a + SIDE); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(I);
    this.mesh = new THREE.Mesh(geo, toon(color, DS));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.userData.pick = null;
    this.mesh.raycast = () => {};
    this.scene = scene;
    scene.add(this.mesh);
    this.a = new THREE.Vector3(); this.b = new THREE.Vector3();
  }
  // a 손, b 목 (세상 자리), L 줄 길이 (짧게 당겨지면 곧아진다), floor 땅 높이
  set(a, b, L, floor = 0) {
    const P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal;
    const d = a.distanceTo(b), sag = Math.min(0.55, Math.sqrt(Math.max(0, L * L - d * d)) * 0.42);
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l, r = 0.022;
    for (let j = 0; j <= SEG; j++) {
      const f = j / SEG, x = a.x + dx * f, z = a.z + dz * f, y = Math.max(floor + 0.03, a.y + (b.y - a.y) * f - 4 * sag * f * (1 - f));
      for (let i = 0; i < SIDE; i++) {
        const g = (i / SIDE) * TAU, c = Math.cos(g), s = Math.sin(g), k = j * SIDE + i;
        P.setXYZ(k, x + sx * c * r, y + s * r, z + sz * c * r);
        N.setXYZ(k, sx * c, s, sz * c);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  show(on) { this.mesh.visible = on; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.removeFromParent(); }
}
// 동물 목 앞 고리 자리 (세상 자리). 목줄을 거는 곳
export function collarPoint(parts, d, out) {
  const n = fitOf(d).neck, host = n.on === 'head' ? parts.head : parts.body;
  return host.localToWorld(out.set(0, n.y + Math.cos(n.t) * n.r * 0.25, n.z - Math.abs(Math.cos(n.t)) * n.r * 0.9));
}
export function isPetwear(id) { return !!PETWEAR[id]; }
