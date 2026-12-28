// 진숲 어린이 마을 — 진숲 스키장의 눈 덮인 산 (2026-12-28)
// 땅은 js/snow-data.js의 hgt 하나로 그린다. 슬로프마다 촘촘한 땅 조각을 깔고 사이 숲은 성글게 이어 눈에 보이는 땅과 타는 땅이 어긋나지 않는다.
// 하프파이프, 스키점프대, 얼음 썰매길, 리프트, 소나무, 깃발, 그물도 여기서 세운다. 처음 가까이 갈 때 한 번만 만든다 (world.js, js/snowpark.js).
// 자리: 뿌리(root) 안에서 x는 그대로, z는 -u (산 위쪽이 -z)
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { SNOW_O, FOOT, END_U, LANES, laneOf, KICKERS, RAILS, PIPE, pipeAt, pipeDeck, hgt, grad, smooth, JUMP, jumpIn, jumpDist, BOB, bobAt, GATES, DOWN_GATES, GATE_W, ICE, PILES, FLAKES } from './snow-data.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const C = (c) => new THREE.Color(c);
export const pipeE = (u) => smooth(PIPE.u0 - 15, PIPE.u0, u) * smooth(PIPE.u1 + 7, PIPE.u1, u); // 홈이 땅에서 시작해 땅으로 끝난다
export const LIFTS = [{ x: -43, u0: 7, u1: 282, n: 8 }, { x: -85, u0: 7, u1: 306, n: 8 }];
export const CARPET = { x: 47, u0: 8, u1: 186 }; // 썰매장 무빙워크
const LIFT_H = 6.2;

const mk = (geo, c, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof c === 'string' ? toon(c) : c); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), c, x, y, z);
const cyl = (a, b, h, c, x, y, z, n = 8) => mk(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z);
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// 눈을 다진 자국: 위아래로 곧은 골
function groomTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'), r = seeded(77);
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(128,160,205,.26)'; x.fillRect(i * 8, 0, 3, 128); x.fillStyle = 'rgba(128,160,205,.12)'; x.fillRect(i * 8 + 3, 0, 1.4, 128); }
  for (let i = 0; i < 150; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(150,180,220,.16)'; x.fillRect(r() * 128, r() * 128, 2 + r() * 3, 1 + r() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function puffTex() { // 다지지 않은 눈: 보일 듯 말 듯한 얼룩
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = seeded(31);
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) { const px = r() * 128, py = r() * 128, q = 5 + r() * 15; for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, q); g.addColorStop(0, 'rgba(140,172,216,.17)'); g.addColorStop(1, 'rgba(140,172,216,0)'); x.fillStyle = g; x.fillRect(px + ox - q, py + oy - q, q * 2, q * 2); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// 격자 땅 조각. xs(u): 그 줄의 x 자리, us: 줄, col(x,u): 색, k: 무늬 크기, skirt: 양 끝을 아래로 접어 틈을 막는다
function sheet(us, xs, col, k, { skirt = 0, y = hgt, n = null } = {}) {
  const W = xs(us[0]).length, H = us.length, P = [], N = [], U = [], K = [], I = [], c = new THREE.Color();
  for (const u of us) {
    const X = xs(u);
    X.forEach((x, i) => {
      const [gx, gu] = n ? n(x, u) : grad(x, u, 0.35), L = Math.hypot(gx, 1, gu), s = skirt && (i === 0 || i === W - 1) ? skirt : 0;
      P.push(x, y(x, u) - s, -u); N.push(-gx / L, 1 / L, gu / L); U.push(x / k, u / k); c.copy(col(x, u)); K.push(c.r, c.g, c.b);
    });
  }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1; I.push(a, b, d, b, e, d); } // u가 커지면 -z로 가므로 이 차례가 위를 본다
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeBoundingSphere();
  return g;
}
const rows = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
const chunks = (a, b, size) => { const n = Math.max(1, Math.round((b - a) / size)); return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]); };

export function buildSnowHill(scene, { signMesh = null, small = false } = {}) {
  const root = new THREE.Group(); root.position.set(SNOW_O.x, 0.02, SNOW_O.z - FOOT); scene.add(root); // 광장 땅과 겹쳐 어른거리지 않게 조금 띄운다
  const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }), VC2 = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), side: THREE.DoubleSide });
  const groom = new THREE.MeshLambertMaterial({ vertexColors: true, map: groomTex() }), wild = new THREE.MeshLambertMaterial({ vertexColors: true, map: puffTex() });
  const add = (g, m, cast = false) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = cast; root.add(o); return o; };
  const Q = small ? 1.5 : 1;

  // ---------- 땅 ----------
  const base = C('#DDE8F4'), deep = C('#CBDCEF'), shade = C('#B9CFE8'), white = C('#E8F0F8'), out = new THREE.Color();
  const wildCol = (x, u) => { const v = 0.5 + 0.5 * Math.sin(x * 0.12 + u * 0.05) * Math.sin(u * 0.09 - x * 0.04), y = hgt(x, u); out.copy(base).lerp(deep, v * 0.75); if (y < 0.4) out.lerp(shade, clamp(0.4 - y, 0, 1)); return out; };
  const laneCol = (L) => (x, u) => { const q = Math.abs(x - L.cx(u)) / L.hw, h = hgt(x, u) - hgt(x, u, true); out.copy(white).lerp(base, q * q * 0.9); if (h > 0.05) out.lerp(C('#F4F9FF'), Math.min(0.7, h * 0.6)); return out; };
  const U1 = END_U + 8;
  for (const L of LANES) {
    if (L.id === 'pipe') continue;
    const wildL = L.id === 'bob', top = L.id === 'jump' ? U1 : U1, step = (wildL ? 3.2 : L.id === 'park' ? 0.8 : L.id === 'sled' || L.id === 'tube' ? 1.1 : 1.6) * Q, cw = (wildL ? 3.2 : 1.25) * Q, n = Math.ceil((L.hw * 2) / cw);
    const xs = (u) => { const c = L.cx(u), a = [c - L.hw]; for (let i = 0; i <= n; i++) a.push(c - L.hw + (2 * L.hw * i) / n); a.push(c + L.hw); return a; };
    const end = L.start ? Math.min(L.start + 18, top) : top;
    for (const [a, b] of chunks(-9, end, 62)) add(sheet(rows(a, b, step), xs, wildL ? wildCol : laneCol(L), wildL ? 9 : 2.6, { skirt: 0.7 }), wildL ? wild : groom);
    if (end < top) add(sheet(rows(end, top, 3), xs, wildCol, 9, { skirt: 0.7 }), wild);
  }
  // 슬로프 사이 숲, 양옆 바닷가
  for (let i = 1; i < LANES.length; i++) {
    const A = LANES[i - 1], B = LANES[i]; let w = 0; for (let u = 0; u < END_U; u += 10) w = Math.max(w, B.cx(u) - B.hw - A.cx(u) - A.hw);
    const n = Math.max(3, Math.ceil(w / (3 * Q))), xs = (u) => { const a = A.cx(u) + A.hw, b = B.cx(u) - B.hw; return Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n); };
    for (const [a, b] of chunks(-9, U1, 92)) add(sheet(rows(a, b, 2.4 * Q), xs, wildCol, 9), wild);
  }
  for (const [L, s] of [[LANES[0], -1], [LANES[LANES.length - 1], 1]]) {
    const xs = (u) => { const c = L.cx(u) + s * L.hw, a = Array.from({ length: 13 }, (_, k) => c + s * 47 * (k / 12)); return s < 0 ? a.reverse() : a; };
    for (const [a, b] of chunks(-9, U1, 120)) add(sheet(rows(a, b, 4), xs, wildCol, 9), wild);
  }
  { // 산을 두른 바다 (마을 바다가 닿지 않는 먼 곳)와 물가 거품
    const sea = new THREE.Mesh(new THREE.CircleGeometry(900, 64), toon('#5FC3E6')); sea.rotation.x = -Math.PI / 2; sea.position.set(-10, -1.2, -190); root.add(sea);
  }

  // ---------- 하프파이프 ----------
  {
    const L = laneOf.pipe, NA = small ? 14 : 22, us = rows(PIPE.u0 - 15, PIPE.u1 + 7, 2);
    const prof = []; prof.push({ x: -L.hw, d: 0, k: 0 }, { x: -PIPE.half - 0.9, d: 0, k: 0 }); for (let i = 0; i <= NA; i++) { const a = -PIPE.L + (2 * PIPE.L * i) / NA, p = pipeAt(a); prof.push({ x: p.x, d: p.y - PIPE.deep, t: p.t, a, k: 1 }); } prof.push({ x: PIPE.half + 0.9, d: 0, k: 0 }, { x: L.hw, d: 0, k: 0 });
    const P = [], N = [], U = [], K = [], I = [], W = prof.length, ice = C('#C3DBF2'), lip = C('#5E9BE0'), c = new THREE.Color();
    for (const u of us) { const e = pipeE(u), y0 = hgt(PIPE.cx, u) + 0.1 * e, m = grad(PIPE.cx, u)[1]; for (const p of prof) {
      P.push(PIPE.cx + p.x, y0 + p.d * e, -u); const nx = -Math.sin(p.t || 0) * e, ny = Math.cos((p.t || 0) * e), L3 = Math.hypot(nx, ny, m * ny); N.push(nx / L3, ny / L3, (m * ny) / L3); U.push((p.a ?? p.x * 1.1) / 2.6, u / 2.6);
      if (!p.k) c.copy(white); else c.copy(ice).lerp(white, 0.35 + 0.5 * Math.pow(Math.abs(p.a) / PIPE.L, 2)); if (p.k && Math.abs(Math.abs(p.a) - PIPE.L) < 0.01) c.lerp(lip, 0.75 * e); K.push(c.r, c.g, c.b);
    } }
    for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, d = a + W, f = d + 1; I.push(a, b, d, b, f, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeBoundingSphere(); add(g, groom);
    const n = Math.ceil(L.hw * 2 / 2), xs = () => { const a = [PIPE.cx - L.hw]; for (let i = 0; i <= n; i++) a.push(PIPE.cx - L.hw + (2 * L.hw * i) / n); a.push(PIPE.cx + L.hw); return a; };
    add(sheet(rows(-9, PIPE.u0 - 15, 3), xs, laneCol(L), 2.6, { skirt: 0.7 }), groom); add(sheet(rows(PIPE.u1 + 7, 214, 3), xs, laneCol(L), 2.6, { skirt: 0.7 }), groom); add(sheet(rows(214, U1, 3.5), xs, wildCol, 9, { skirt: 0.7 }), wild);
    // 벽 끝을 따라 선 깃발 막대
    const d = new THREE.Group(); for (let u = PIPE.u0 + 4; u < PIPE.u1; u += 14) for (const s of [-1, 1]) { const y = pipeDeck(u); d.add(cyl(0.04, 0.04, 1.3, '#FFFFFF', PIPE.cx + s * (PIPE.half + 1.4), y + 0.65, -u, 5), box(0.5, 0.3, 0.03, s < 0 ? '#EF6461' : '#5DA9E9', PIPE.cx + s * (PIPE.half + 1.65), y + 1.12, -u)); }
    mergeColored(d, VC); root.add(d);
  }

  // ---------- 스키점프대 ----------
  {
    const J = JUMP, g = new THREE.Group(), hw = 1.7, us = rows(J.lip, J.topU, 1), P = [], K = [], I = [], sn = C('#E3EEFA'), side = C('#D9574F'), dark = C('#B84741');
    for (const u of us) { const y = jumpIn(u); for (const [x, dy, c] of [[-hw, 0.36, side], [-hw, 0, sn], [-0.62, 0, sn], [0.62, 0, sn], [hw, 0, sn], [hw, 0.36, side], [hw + 0.12, 0.36, side], [hw + 0.12, -0.55, dark], [-hw - 0.12, -0.55, dark], [-hw - 0.12, 0.36, side], [-hw, 0.36, side]]) { P.push(J.cx + x, y + dy, -u); K.push(c.r, c.g, c.b); } }
    const W = 11; for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, d = a + W, f = d + 1; I.push(a, b, d, b, f, d); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); q.setIndex(I); const flat = q.toNonIndexed(); flat.computeVertexNormals(); const ramp = new THREE.Mesh(flat, VC2); ramp.castShadow = ramp.receiveShadow = true; root.add(ramp);
    for (let u = J.lip + 1; u <= J.topU; u += 7) { const y = jumpIn(u) - 0.5, y0 = hgt(J.cx, u) - 1; for (const s of [-1, 1]) g.add(cyl(0.16, 0.2, y - y0, '#8A97A8', J.cx + s * 1.5, (y + y0) / 2, -u, 6)); if (y - y0 > 4) g.add(box(3, 0.16, 0.16, '#8A97A8', J.cx, (y + y0) / 2 + 1, -u)); } // 받침 기둥
    for (const s of [-0.42, 0.42]) for (let u = J.lip; u < J.topU - 1; u += 2) { const a = jumpIn(u), b = jumpIn(u + 2), m = box(0.16, 0.03, Math.hypot(2, b - a), '#A9C6E4', J.cx + s, (a + b) / 2 + 0.02, -u - 1); m.rotation.x = Math.atan2(b - a, 2); g.add(m); } // 얼음 홈 두 줄
    const ty = jumpIn(J.topU); g.add(box(6, 0.4, 10, '#8A97A8', J.cx, ty - 0.22, -J.topU - 4.9), box(5.2, 2.6, 2.4, '#F6E7C8', J.cx, ty + 1.3, -J.topU - 8.6), box(5.8, 0.3, 3.2, '#D9574F', J.cx, ty + 2.75, -J.topU - 8.4), box(1.1, 1.9, 0.1, '#7A5638', J.cx - 1.4, ty + 0.95, -J.topU - 7.36), box(1.8, 0.8, 0.1, '#9BD4EE', J.cx + 1.1, ty + 1.55, -J.topU - 7.36), box(0.7, 0.14, 0.24, '#F6C945', J.cx - 1.2, ty + 0.44, -J.topU + 0.6), box(0.7, 0.14, 0.24, '#F6C945', J.cx + 1.2, ty + 0.44, -J.topU + 0.6));
    { const y0 = hgt(J.cx, J.topU + 7) - 1; g.add(box(3.4, ty - y0, 2.8, '#AEB9C8', J.cx, (ty + y0) / 2 - 0.3, -J.topU - 7.4)); } // 승강기 탑
    // 심판 탑
    { const x = J.cx - 12.5, u = 82, y = hgt(x, u) - 0.5; g.add(box(3, 9, 3, '#AEB9C8', x, y + 4.5, -u)); for (let i = 0; i < 3; i++) g.add(box(3.6, 0.2, 3.6, '#D9574F', x, y + 5.4 + i * 1.8, -u), box(0.1, 1, 2.6, '#9BD4EE', x + 1.52, y + 6.4 + i * 1.8 - 0.1, -u)); g.add(box(4.2, 0.3, 4.2, '#F7FBFF', x, y + 9.3, -u)); }
    mergeColored(g, VC); root.add(g);
    // 거리 줄: 5m마다, K 기준점은 빨간 줄
    const lines = new THREE.Group(); const uAt = (d) => { let a = 0, b = J.lip; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (jumpDist(m) > d) a = m; else b = m; } return (a + b) / 2; };
    for (let d = 20; d <= 70; d += 5) { const u = uAt(d), k = d === J.K, big = d % 10 === 0; ribbon(lines, J.cx - 7.6, J.cx + 7.6, u, k ? 0.5 : big ? 0.3 : 0.16, k ? '#E5484D' : '#4F8FD6'); if ((big || k) && signMesh) for (const s of [-1, 1]) { const m = signMesh(k ? `K ${d}` : `${d}`, k ? 1.7 : 1.3, { bg: k ? '#E5484D' : '#FFFFFF', fg: k ? '#FFFFFF' : '#2E5F9C', border: '#FFFFFF' }); m.position.set(J.cx + s * 8.4, hgt(J.cx + s * 8.4, u) + 0.8, -u); root.add(m); } }
    mergeColored(lines, VC); root.add(lines);
  }
  function ribbon(g, x0, x1, u, w, col) { const n = 8, P = [], I = []; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; for (const s of [1, -1]) P.push(x, hgt(x, u + s * w / 2) + 0.045, -(u + s * w / 2)); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const m = new THREE.Mesh(q, toon(col)); m.receiveShadow = true; g.add(m); return m; }

  // ---------- 얼음 썰매길 ----------
  {
    const NS = Math.round(BOB.len / (1 * Q)), NA = 14, R = BOB.R, ice = C('#CFE6FA'), hi = C('#F3FAFF'), line = C('#9CC7EE'), wall = C('#F4F6FA'), red = C('#E5484D'), blue = C('#4F8FD6'), c = new THREE.Color(), inP = [], inK = [], inI = [], ouP = [], ouK = [], ouI = [];
    for (let j = 0; j <= NS; j++) {
      const s = (BOB.len * j) / NS, b = bobAt(s), px = Math.cos(b.th), pu = Math.sin(b.th), k = Math.abs(b.k), t = smooth(0.006, 0.05, k), aL = b.k < 0 ? 1.28 + t * 0.6 : 1.28 - t * 0.35, aR = b.k > 0 ? 1.28 + t * 0.6 : 1.28 - t * 0.35, open = smooth(0, 6, s) * smooth(BOB.len, BOB.len - 8, s); // a>0은 옆 방향 px쪽 벽
      // 굽이 방향: k>0이면 th가 커져 동쪽(+x)으로 휜다. 바깥 벽은 서쪽(-)이다
      const A0 = -(b.k > 0 ? aR : aL) * open - 0.25, A1 = (b.k < 0 ? aR + (aL - aR) : 1.28 - t * 0.35) * open + 0.25;
      for (let i = 0; i <= NA; i++) { const a = A0 + ((A1 - A0) * i) / NA, x = b.x + px * R * Math.sin(a), u = b.u + pu * R * Math.sin(a), y = b.y + R * (1 - Math.cos(a)); inP.push(x, y, -u); c.copy(ice).lerp(hi, Math.min(1, Math.abs(a) * 0.6)); if (Math.abs(Math.sin(a) * R) < 0.09) c.lerp(line, 0.6); if (i === 0 || i === NA) c.copy(Math.floor(s / 4) % 2 ? red : hi); inK.push(c.r, c.g, c.b); }
      const e = [[A0, 0], [A0, 0.16], [A0, 0.16, 1], [A1, 0.16, 1], [A1, 0.16], [A1, 0]].map(([a, w, d]) => { const x = R * Math.sin(a) + Math.sign(a) * w * (d ? 1.5 : 1), y = d ? -0.35 : R * (1 - Math.cos(a)); return [b.x + px * x, b.y + y, -(b.u + pu * x), d]; });
      for (const [x, y, z, d] of e) { ouP.push(x, y, z); c.copy(d ? blue : wall); ouK.push(c.r, c.g, c.b); }
    }
    for (let j = 0; j < NS; j++) { for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, d = a + NA + 1, f = d + 1; inI.push(a, d, b, b, d, f); } for (let i = 0; i < 5; i++) { const a = j * 6 + i, b = a + 1, d = a + 6, f = d + 1; ouI.push(a, d, b, b, d, f); } }
    const mkG = (P, K, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const iceM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#6FA6D8', side: THREE.DoubleSide }), a = add(mkG(inP, inK, inI), iceM, true); a.receiveShadow = true;
    const o = mkG(ouP, ouK, ouI).toNonIndexed(); o.computeVertexNormals(); add(o, VC2, true);
    // 받침 기둥
    const g = new THREE.Group(); for (let s = 4; s < BOB.len; s += 7) { const b = bobAt(s), y0 = hgt(b.x, b.u); if (b.y - 0.3 - y0 > 0.2) g.add(box(1.5, b.y - 0.3 - y0 + 0.4, 0.3, '#8A97A8', b.x, (b.y - 0.3 + y0 - 0.4) / 2, -b.u)); }
    { const b = bobAt(0), y = b.y; g.add(box(7, 0.3, 6.5, '#8A97A8', b.x, y - 0.25, -b.u - 3), box(7.4, 0.3, 6.9, '#4F8FD6', b.x, y + 3.6, -b.u - 3)); for (const x of [-3.3, 3.3]) for (const z of [-5.8, 0]) g.add(cyl(0.12, 0.12, 3.7, '#FFFFFF', b.x + x, y + 1.7, -b.u + z)); g.add(box(7, 2.2, 0.2, '#EAF3FB', b.x, y + 1, -b.u - 6.1)); }
    mergeColored(g, VC); root.add(g);
  }

  // ---------- 놀이터 점프대 테두리와 레일 ----------
  {
    const g = new THREE.Group();
    for (const k of KICKERS) { ribbon(g, -26 - k.w + 0.3, -26 + k.w - 0.3, k.u + 0.35, 0.32, '#4F8FD6'); ribbon(g, -26 - k.w + 0.3, -26 + k.w - 0.3, k.u - k.table - 0.3, 0.22, '#E5484D'); for (const s of [-1, 1]) { const x = -26 + s * (k.w + 0.9), y = hgt(x, k.u + 1); g.add(cyl(0.035, 0.035, 1.9, '#FFFFFF', x, y + 0.9, -k.u - 1, 5), box(0.05, 0.9, 0.5, '#F6C945', x, y + 1.4, -k.u - 1.28)); } }
    for (const r of RAILS) { const a = hgt(r.x, r.u) + r.h, b = hgt(r.x, r.u - r.len) + r.h, L = Math.hypot(r.len, a - b), m = r.kind === 'box' ? box(r.w, 0.12, L, r.col, r.x, (a + b) / 2 - 0.06, -(r.u - r.len / 2)) : (() => { const c = cyl(0.07, 0.07, L, r.col, r.x, (a + b) / 2 - 0.07, -(r.u - r.len / 2), 8); c.geometry.rotateX(Math.PI / 2); return c; })(); m.rotation.x = Math.atan2(a - b, r.len); g.add(m); for (const t of [0.12, 0.88]) { const u = r.u - r.len * t, y = hgt(r.x, u); g.add(box(0.1, r.h, 0.1, '#6E7B8C', r.x, y + r.h / 2 - 0.05, -u)); } if (r.kind === 'box') { const s = box(r.w + 0.08, r.h * 0.8, L * 0.98, '#F4F6FA', r.x, (a + b) / 2 - 0.12 - r.h * 0.4, -(r.u - r.len / 2)); s.rotation.x = Math.atan2(a - b, r.len); g.add(s); } }
    mergeColored(g, VC); root.add(g);
  }

  // ---------- 썰매장 얼음판과 눈더미 ----------
  {
    const L = laneOf.sled, iceMat = new THREE.MeshPhongMaterial({ color: '#8CC7EE', transparent: true, opacity: 0.8, shininess: 90, specular: '#FFFFFF', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const [q, u, len] of ICE) { const n = 6, m = 8, P = [], I = []; for (let j = 0; j <= m; j++) { const v = u - len / 2 + (len * j) / m, w = 1.5 * Math.sqrt(Math.max(0.05, 1 - Math.pow((j / m) * 2 - 1, 4))); for (let i = 0; i <= n; i++) { const x = L.cx(v) + q - w + (2 * w * i) / n; P.push(x, hgt(x, v) + 0.03, -v); } } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, f = d + 1; I.push(a, b, d, b, f, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, iceMat); }
    const g = new THREE.Group(), r = seeded(9); for (const [q, u] of PILES) { const x = L.cx(u) + q, y = hgt(x, u); for (let i = 0; i < 4; i++) { const a = i * 1.7, s = i ? 0.42 + r() * 0.2 : 0.78, m = mk(new THREE.IcosahedronGeometry(s, 1), '#F7FBFF', x + (i ? Math.cos(a) * 0.55 : 0), y + s * 0.3, -u + (i ? Math.sin(a) * 0.5 : 0)); m.scale.y = 0.75; g.add(m); } }
    mergeColored(g, VC); root.add(g);
  }

  // ---------- 소나무와 바위 ----------
  {
    const t = new THREE.Group(); t.add(cyl(0.14, 0.2, 0.9, '#7A5638', 0, 0.35, 0, 6));
    for (const [y, r, h] of [[1.15, 1.25, 1.5], [2.05, 1.0, 1.35], [2.9, 0.7, 1.2]]) { t.add(mk(new THREE.ConeGeometry(r, h, 8), '#2F6B4F', 0, y, 0)); const s = mk(new THREE.ConeGeometry(r * 0.8, h * 0.72, 8), '#F3F8FD', 0, y + h * 0.17, 0); t.add(s); }
    const pine = mergeColored(t, VC).geometry, r = seeded(4242), M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), all = [];
    const free = (x, u) => { let p = 99; for (const L of LANES) p = Math.min(p, Math.abs(x - L.cx(u)) - L.hw); return p; };
    const N = small ? 380 : 620;
    for (let i = 0, guard = 0; i < N && guard < 9000; guard++) {
      const u = 6 + r() * 330, x = -214 + r() * 408; let f = free(x, u);
      if (Math.abs(x - 146) < 26) { let d = 99; for (let s = 0; s < BOB.len; s += 4) { const b = bobAt(s); d = Math.min(d, Math.hypot(b.x - x, b.u - u)); } f = u > 238 ? 9 : d - 1.2; } else { const over = LANES.find((L) => Math.abs(x - L.cx(u)) < L.hw + 0.1); if (over && u > (over.start || 214) + 22) f = 3; }
      if (f < 2.3) continue;
      if (LIFTS.some((l) => Math.abs(x - l.x) < 3.4 && u < l.u1 + 8) || (Math.abs(x - CARPET.x - 1.2) < 4.6 && u < CARPET.u1 + 6) || (x < -170 && u > 60 && u < 170 && Math.abs(x + 186) < 14) || Math.sin(x * 0.09 + 2) * Math.sin(u * 0.045 + x * 0.02) < -0.55) continue;
      const y = hgt(x, u); if (y < 0.3) continue;
      const one = [x, y - 0.12, u, 1.15 + r() * 0.95, r() * 6.28]; i++; if (u > 30 || f > 6.5) all.push(one); // 도착하는 곳 둘레는 비워 끝 장면을 가리지 않는다
    }
    const buckets = {}; for (const a of all) (buckets[`${Math.floor((a[0] + 214) / 105)}/${Math.floor(a[2] / 90)}`] ||= []).push(a);
    for (const L of Object.values(buckets)) { const im = new THREE.InstancedMesh(pine, VC, L.length); L.forEach(([x, y, u, s, a], i) => im.setMatrixAt(i, M.compose(P.set(x, y, -u), q.setFromAxisAngle(Y, a), S.set(s, s * (0.9 + (i % 4) * 0.09), s)))); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); root.add(im); }
    const g = new THREE.Group(); for (let i = 0, k = 0; i < 26 && k < 400; k++) { const u = 30 + r() * 290, x = -205 + r() * 370; if (free(x, u) < 2.6 || LIFTS.some((l) => Math.abs(x - l.x) < 4) || Math.abs(x - 47) < 3) continue; const y = hgt(x, u), s = 0.6 + r() * 1.1, m = mk(new THREE.DodecahedronGeometry(s, 0), '#8C95A3', x, y + s * 0.2, -u), w = mk(new THREE.DodecahedronGeometry(s * 0.86, 0), '#F3F8FD', x, y + s * 0.52, -u); m.rotation.y = w.rotation.y = r() * 6; g.add(m, w); i++; } mergeColored(g, VC); root.add(g);
  }

  // ---------- 슬로프 가장자리 막대, 출발집과 도착 아치 ----------
  {
    const list = []; for (const L of LANES) { if (!L.start) continue; for (let u = L.fin + 6; u < L.start - 4; u += 13) for (const s of [-1, 1]) list.push([L.cx(u) + s * (L.hw + 0.5), u, L.col || (L.id === 'park' ? '#8E63C7' : L.id === 'sled' ? '#F28C38' : '#EF6F9A')]); }
    const g = new THREE.CylinderGeometry(0.06, 0.06, 1.5, 5); g.translate(0, 0.7, 0); const im = new THREE.InstancedMesh(g, new THREE.MeshToonMaterial({ gradientMap: toonGradient() }), list.length), M = new THREE.Matrix4(), c = new THREE.Color(); list.forEach(([x, u, col], i) => { M.makeTranslation(x, hgt(x, u), -u); im.setMatrixAt(i, M); im.setColorAt(i, c.set(col)); }); im.computeBoundingSphere(); root.add(im);
    const d = new THREE.Group();
    for (const L of LANES) {
      if (!L.start) continue;
      const col = L.col || (L.id === 'park' ? '#8E63C7' : L.id === 'sled' ? '#F28C38' : '#EF6F9A'), W = L.hw, cx = L.cx(L.start), y = hgt(cx, L.start + 3);
      // 출발: 두 기둥과 가로대
      for (const s of [-1, 1]) d.add(cyl(0.14, 0.18, 6.4, '#FFFFFF', cx + s * (W - 0.6), hgt(cx + s * (W - 0.6), L.start + 3) + 3.1, -L.start - 3));
      d.add(box(W * 2 - 0.6, 0.7, 0.18, col, cx, y + 6.1, -L.start - 3));
      if (signMesh) { const m = signMesh(L.name, Math.min(6, W * 1.2), { bg: '#FFFFFF', fg: '#2B3A52', border: col }); m.position.set(cx, y + 6.1, -L.start - 2.86); root.add(m); const b = signMesh(L.name, Math.min(6, W * 1.2), { bg: '#FFFFFF', fg: '#2B3A52', border: col }); b.rotation.y = Math.PI; b.position.set(cx, y + 6.1, -L.start - 3.14); root.add(b); }
      // 도착
      const fx = L.cx(L.fin), fy = hgt(fx, L.fin); for (const s of [-1, 1]) d.add(cyl(0.16, 0.18, 4.2, col, fx + s * (W - 0.4), fy + 2, -L.fin));
      const n = 14; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) d.add(box((W * 2 - 0.8) / n, 0.42, 0.12, (i + j) % 2 ? '#2B3A52' : '#FFFFFF', fx - W + 0.4 + ((i + 0.5) * (W * 2 - 0.8)) / n, fy + 3.72 + j * 0.42, -L.fin));
      ribbon(d, fx - W + 0.4, fx + W - 0.4, L.fin, 0.5, '#E5484D');
      if (signMesh) { const m = signMesh('도착', 2.6, { bg: '#FFFFFF', fg: '#2B3A52', border: col }); m.position.set(fx, fy + 4.85, -L.fin - 0.05); m.rotation.y = Math.PI; root.add(m); const k = signMesh(L.name, Math.min(5.4, W * 1.1), { bg: '#FFFFFF', fg: '#2B3A52', border: col }); k.position.set(fx, fy + 4.95, -L.fin + 0.09); root.add(k); }
    }
    mergeColored(d, VC); root.add(d);
  }

  // ---------- 경기 깃발 (그 종목을 할 때만 보인다) ----------
  const gates = {};
  for (const [id, list] of [['slalom', GATES], ['down', DOWN_GATES]]) {
    const g = new THREE.Group(), polePart = [], cloth = [];
    for (const k of list) for (const s of [-1, 1]) { const w = k.wide || GATE_W, x = k.x + s * w, y = hgt(x, k.u), col = k.red ? '#E5484D' : '#3D7FD0', p = cyl(0.045, 0.045, 1.9, col, x, y + 0.92, -k.u, 6), f = box(0.62, 0.42, 0.03, col, x + s * 0.33, y + 1.55, -k.u); if (id === 'down') { p.scale.y = 1.15; } polePart.push(p); cloth.push(f); }
    g.add(...polePart, ...cloth); mergeColored(g, VC); g.visible = false; root.add(g); gates[id] = g;
  }

  // ---------- 눈꽃 (튜브 길, 토끼 슬로프) ----------
  const flakes = {};
  {
    const sh = new THREE.Shape(), arm = (a) => { const c = Math.cos(a), s = Math.sin(a), f = (x, y) => [x * c - y * s, x * s + y * c]; const P = [[0.045, 0], [0.06, 0.24], [0.2, 0.36], [0.2, 0.46], [0.06, 0.36], [0.05, 0.52], [0, 0.6], [-0.05, 0.52], [-0.06, 0.36], [-0.2, 0.46], [-0.2, 0.36], [-0.06, 0.24], [-0.045, 0]]; return P.map(([x, y]) => f(x, y)); };
    for (let i = 0; i < 6; i++) arm((-i * Math.PI) / 3).reverse().forEach(([x, y], j) => (i || j ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: false }); geo.translate(0, 0, -0.045); const mat = new THREE.MeshToonMaterial({ color: '#5EC4F2', emissive: '#2F8FD0', emissiveIntensity: 0.55, gradientMap: toonGradient() });
    for (const id of ['tube', 'easy']) { const L = laneOf[id], im = new THREE.InstancedMesh(geo, mat, FLAKES[id].length); im.frustumCulled = false; im.visible = false; root.add(im); flakes[id] = { im, at: FLAKES[id].map((f) => { const x = L.cx(f.u) + f.q; return new THREE.Vector3(x, hgt(x, f.u) + 0.85, -f.u); }), off: new Set() }; }
  }

  // ---------- 리프트와 무빙워크 ----------
  const lifts = LIFTS.map((l) => ({ ...l, tw: rows(l.u0, l.u1, 38).map((u) => ({ u, y: hgt(l.x, u) + LIFT_H })) }));
  const cableY = (l, u) => { const T = l.tw; let i = 0; while (i < T.length - 2 && u > T[i + 1].u) i++; const a = T[i], b = T[i + 1], t = clamp((u - a.u) / (b.u - a.u), 0, 1); return a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 0.55; };
  // t: 0~1 한 바퀴. 올라갈 때는 서쪽 줄, 내려올 때는 동쪽 줄
  const liftAt = (l, t, v) => { t = ((t % 1) + 1) % 1; const L = l.u1 - l.u0, up = t < 0.48, dn = t >= 0.5 && t < 0.98; let x, u; if (up) { u = l.u0 + (t / 0.48) * L; x = -1.5; } else if (dn) { u = l.u1 - ((t - 0.5) / 0.48) * L; x = 1.5; } else { const a = up ? 0 : t < 0.5 ? (t - 0.48) / 0.02 : (t - 0.98) / 0.02, top = t < 0.5; u = (top ? l.u1 : l.u0) + Math.sin(a * Math.PI) * 1.5 * (top ? 1 : -1); x = (top ? -1 : 1) * 1.5 * Math.cos(a * Math.PI); } return v.set(l.x + x, cableY(l, clamp(u, l.u0, l.u1)), -u); };
  {
    const g = new THREE.Group(), pts = [];
    for (const l of lifts) {
      for (const T of l.tw) { const y0 = T.y - LIFT_H - 0.3; g.add(cyl(0.2, 0.28, LIFT_H + 0.6, '#5B6F8A', l.x, y0 + LIFT_H / 2 + 0.3, -T.u), box(3.5, 0.22, 0.3, '#5B6F8A', l.x, T.y + 0.32, -T.u)); for (const s of [-1.5, 1.5]) g.add(box(0.16, 0.2, 1.4, '#F6C945', l.x + s, T.y + 0.14, -T.u)); }
      for (const u of [l.u0, l.u1]) { const y = hgt(l.x, u); g.add(box(4.6, 0.3, 4, '#D9574F', l.x, y + LIFT_H + 1.1, -u), cyl(1.5, 1.5, 0.2, '#8A97A8', l.x, y + LIFT_H, -u, 20)); }
      for (const s of [-1.5, 1.5]) for (let i = 0; i < l.tw.length - 1; i++) for (let k = 0; k < 6; k++) { const a = l.tw[i].u, d = (l.tw[i + 1].u - a) / 6; for (const u of [a + d * k, a + d * (k + 1)]) pts.push(l.x + s, cableY(l, u), -u); }
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); root.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#4A5568' })));
    // 무빙워크: 검은 띠와 난간
    const P = [], K = [], I = [], cA = C('#3E4A5C'), us = rows(CARPET.u0, CARPET.u1, 3); us.forEach((u, j) => { const y = hgt(CARPET.x, u) + 0.14; for (const x of [-0.8, 0.8]) { P.push(CARPET.x + x, y, -u); K.push(cA.r, cA.g, cA.b); } if (j) { const a = j * 2 - 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); cg.setIndex(I); cg.computeVertexNormals(); add(cg, VC);
    for (let i = 0; i < us.length - 1; i++) { const a = hgt(CARPET.x, us[i]), b = hgt(CARPET.x, us[i + 1]), L = Math.hypot(b - a, us[i + 1] - us[i]); for (const x of [-0.95, 0.95]) { const m = box(0.14, 0.34, L + 0.05, i % 2 ? '#F6C945' : '#F28C38', CARPET.x + x, (a + b) / 2 + 0.12, -(us[i] + us[i + 1]) / 2); m.rotation.x = Math.atan2(b - a, us[i + 1] - us[i]); g.add(m); } }
    mergeColored(g, VC); root.add(g);
  }
  const chair = (() => { const g = new THREE.Group(); g.add(box(0.07, 1.9, 0.07, '#4A5568', 0, -0.95, 0.1), box(1.5, 0.1, 0.55, '#3D7FD0', 0, -2.0, -0.2), box(1.5, 0.62, 0.09, '#3D7FD0', 0, -1.68, 0.12), box(1.5, 0.05, 0.05, '#F6C945', 0, -1.6, -0.5), box(0.05, 0.05, 0.6, '#F6C945', -0.74, -1.6, -0.2), box(0.05, 0.05, 0.6, '#F6C945', 0.74, -1.6, -0.2)); return mergeColored(g, VC).geometry; })();
  const chairs = lifts.map((l) => { const im = new THREE.InstancedMesh(chair, VC, l.n * 2); im.frustumCulled = false; im.castShadow = true; root.add(im); return im; });
  const belt = (() => { const g = new THREE.BoxGeometry(1.5, 0.03, 0.22), im = new THREE.InstancedMesh(g, toon('#8A97A8'), 60); im.frustumCulled = false; root.add(im); return im; })();

  let T = 0; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
  const SPEED = 1 / 150; // 리프트 한 바퀴 (초)
  return {
    root, gates, flakes, lifts, chair: () => { const m = new THREE.Mesh(chair, VC); m.castShadow = true; m.visible = false; root.add(m); return m; }, liftAt, liftT: () => T * SPEED,
    show(ev) { gates.slalom.visible = ev === 'slalom'; gates.down.visible = ev === 'down'; flakes.tube.im.visible = ev === 'tube'; flakes.easy.im.visible = ev === 'easy'; flakes.tube.off.clear(); flakes.easy.off.clear(); },
    update(dt) {
      T += dt;
      lifts.forEach((l, j) => { const im = chairs[j]; for (let i = 0; i < im.count; i++) { liftAt(l, T * SPEED + i / im.count, p); const up = p.x < l.x; q.setFromAxisAngle(Y, up ? 0 : Math.PI); im.setMatrixAt(i, M.compose(p, q, one)); } im.instanceMatrix.needsUpdate = true; });
      const L = CARPET.u1 - CARPET.u0; for (let i = 0; i < belt.count; i++) { const u = CARPET.u0 + ((i / belt.count) * L + T * 1.5) % L; p.set(CARPET.x, hgt(CARPET.x, u) + 0.16, -u); q.setFromAxisAngle(X, Math.atan(grad(CARPET.x, u)[1])); belt.setMatrixAt(i, M.compose(p, q, one)); } belt.instanceMatrix.needsUpdate = true;
      for (const f of Object.values(flakes)) if (f.im.visible) { f.at.forEach((v, i) => { if (f.off.has(i)) M.makeScale(0, 0, 0); else { q.setFromAxisAngle(Y, T * 1.8 + i); p.copy(v); p.y += Math.sin(T * 2.4 + i) * 0.1; M.compose(p, q, one); } f.im.setMatrixAt(i, M); }); f.im.instanceMatrix.needsUpdate = true; }
    },
  };
}
