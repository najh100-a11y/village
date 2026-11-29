// 진숲 어린이 마을 — 섬과 다리
// 큰 마을 섬 남쪽에 놀이동산 섬, 동쪽에 수영장 섬, 서쪽에 보드게임 섬, 북쪽에 숨바꼭질 섬, 남서쪽에 이웃 마을 섬, 북동쪽에 레이싱 섬이 있고 나무 다리로 이어진다.
// 걸을 수 있는 곳은 섬 일곱과 다리 여섯을 합친 곳이다. 이웃 마을 다리와 레이싱 섬 다리는 비스듬하다
// (이웃 마을 다리는 마을 섬 가운데에서 138도 쪽으로, 레이싱 섬 다리는 마을 섬 동쪽 길이 꺾이는 곳에서 레이싱 섬 가운데 쪽으로 곧게 뻗는다).
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic } from './merge.js';

export const MAIN_WALK = 30.2; // 마을 섬에서 걸을 수 있는 반지름
export const PARK_ISLE = { x: 0, z: 62.5, r: 20.5, walk: 18.9, seed: 3 }; // 범퍼카 장이 넓어서 섬도 넉넉하게
export const POOL_ISLE = { x: 56, z: -4, r: 13.5, walk: 12.0, seed: 7 };
export const BOARD_ISLE = { x: -56, z: -4, r: 14, walk: 12.5, seed: 11 }; // 보드게임 섬 (수영장 섬과 마주 보는 서쪽)
export const HIDE_ISLE = { x: 0, z: -72.5, r: 30, walk: 28.5, seed: 13 }; // 숨바꼭질 섬 (마을 섬 북쪽, 내 집 뒤로 다리를 건넌다. 마을 섬만큼 넓다)
// 이웃 마을 섬: 마을 섬 가운데에서 138도(동쪽 0도, 남쪽 90도) 쪽으로 69 떨어진 곳 (보드게임 섬과 놀이동산 섬 사이)
const NB_A = (138 * Math.PI) / 180;
export const NBR_ISLE = { x: Math.cos(NB_A) * 69, z: Math.sin(NB_A) * 69, r: 25, walk: 23.5, seed: 17, deg: 138 };
// 레이싱 섬: 마을 섬 북동쪽, 수영장 섬과 숨바꼭질 섬 너머 바다. 경주로가 넓어서 섬 일곱 가운데 가장 크다
// (수영장 섬, 숨바꼭질 섬과 모래밭끼리도 닿지 않는다. 땅끼리는 둘 다 10.7쯤 떨어진다)
export const RACE_ISLE = { x: 84.5, z: -66, r: 44, walk: 42.5, seed: 19 };
// 레이싱 섬 다리: 마을 섬 동쪽 길이 꺾이는 곳(RB0)에서 레이싱 섬 가운데 쪽(RB_U)으로 곧게 간다.
// 마을 섬 걷는 곳 끝(반지름 29)에서 시작해 레이싱 섬 걷는 곳 안쪽 0.6까지. 나무 판은 마을 섬 땅 끝(반지름 31.9)부터 레이싱 섬 땅 안쪽 0.8까지
export const RB0 = { x: 22, z: -5.5 };
export const RB_U = (() => { const dx = RACE_ISLE.x - RB0.x, dz = RACE_ISLE.z - RB0.z, d = Math.hypot(dx, dz); return { x: dx / d, z: dz / d }; })();
const rayOut = (R) => { const b = RB0.x * RB_U.x + RB0.z * RB_U.z, c = RB0.x * RB0.x + RB0.z * RB0.z - R * R; return -b + Math.sqrt(b * b - c); }; // RB0에서 RB_U 쪽으로 가서 반지름 R 원을 나가는 거리
const RB_T0 = rayOut(29.0), RB_TC = Math.hypot(RACE_ISLE.x - RB0.x, RACE_ISLE.z - RB0.z);
const RB_LEN = RB_TC - RACE_ISLE.walk + 0.6 - RB_T0;
// 다리 (걷는 곳은 x0~x1, z0~z1 네모)
export const BRIDGES = [
  { id: 'park', x0: -1.1, x1: 1.1, z0: 29.0, z1: 44.2, deck: [32.2, 42.8], along: 'z' },
  { id: 'pool', x0: 29.0, x1: 44.6, z0: -5.1, z1: -2.9, deck: [33.4, 43.3], along: 'x' },
  { id: 'board', x0: -44.6, x1: -29.0, z0: -5.1, z1: -2.9, deck: [-43.3, -33.4], along: 'x' },
  { id: 'hide', x0: -1.1, x1: 1.1, z0: -44.6, z1: -29.0, deck: [-43.3, -32.2], along: 'z' },
  // 비스듬한 다리: (sx, sz)에서 (ux, uz) 쪽으로 len만큼, 반너비 hw. deck은 (sx, sz)에서 잰 거리
  { id: 'nbr', along: 'u', sx: Math.cos(NB_A) * 29.0, sz: Math.sin(NB_A) * 29.0, ux: Math.cos(NB_A), uz: Math.sin(NB_A), len: 17.1, hw: 1.1, deck: [2.9, 15.8] },
  { id: 'race', along: 'u', sx: RB0.x + RB_U.x * RB_T0, sz: RB0.z + RB_U.z * RB_T0, ux: RB_U.x, uz: RB_U.z, len: RB_LEN, hw: 1.1,
    deck: [rayOut(31.9) - RB_T0, RB_TC - RACE_ISLE.r + 0.8 - RB_T0] },
];
// 레이싱 섬 다리 위 자리 (마을 섬 쪽 끝에서 d만큼)
export function raceBridgePoint(d) { const b = BRIDGES[BRIDGES.length - 1]; return { x: b.sx + b.ux * d, z: b.sz + b.uz * d }; }
// 다리 위 자리 (a: 다리를 따라 간 거리, c: 옆으로 벗어난 거리). 곧은 다리도 같은 꼴로 바꿔 쓴다
function bridgeFrame(b) {
  if (b.along === 'u') return b;
  if (!b.frame) {
    b.frame = b.along === 'z'
      ? { sx: (b.x0 + b.x1) / 2, sz: b.z0, ux: 0, uz: 1, len: b.z1 - b.z0, hw: (b.x1 - b.x0) / 2 }
      : { sx: b.x0, sz: (b.z0 + b.z1) / 2, ux: 1, uz: 0, len: b.x1 - b.x0, hw: (b.z1 - b.z0) / 2 };
  }
  return b.frame;
}
export function onBridge(b, x, z, m = 0) {
  const f = bridgeFrame(b), dx = x - f.sx, dz = z - f.sz;
  const a = dx * f.ux + dz * f.uz, c = -dx * f.uz + dz * f.ux;
  return a >= -m && a <= f.len + m && Math.abs(c) <= f.hw + m;
}
// 다리 위에서 (x, z)에 가장 가까운 자리
export function bridgeClamp(b, x, z) {
  const f = bridgeFrame(b), dx = x - f.sx, dz = z - f.sz;
  const a = Math.max(0, Math.min(f.len, dx * f.ux + dz * f.uz)), c = Math.max(-f.hw, Math.min(f.hw, -dx * f.uz + dz * f.ux));
  return { x: f.sx + f.ux * a - f.uz * c, z: f.sz + f.uz * a + f.ux * c };
}
// 지도 전체를 볼 때 바라보는 가운데와 반 너비 (섬 일곱과 둘레 얕은 물까지. 서쪽 끝은 이웃 마을 섬 x -86쯤, 동쪽 끝은 레이싱 섬 x 138.5쯤,
// 북쪽 끝은 레이싱 섬 z -120쯤, 남쪽 끝은 놀이동산 섬 z 93쯤)
export const WORLD_CENTER = { x: 26, z: -13.5 };
export const WORLD_HALF = { w: 113, h: 107 };

// 바다 낚시 나루터: 마을 섬 남동쪽(45도) 바닷가에서 바다로 곧게 뻗은 나무 다리.
// (x, z)는 섬 안쪽 시작점, (ux, uz)는 바다 쪽 방향. 길이 len, 걷는 반너비 hw. 끝 end만큼은 hw2로 넓은 마당(배 타는 곳)이다.
const PA = Math.PI / 4;
export const PIER = { x: Math.cos(PA) * 28.4, z: Math.sin(PA) * 28.4, ux: Math.cos(PA), uz: Math.sin(PA), len: 14.6, hw: 0.95, end: 3.2, hw2: 1.75 };
// 나루터 자리(u: 바다 쪽으로 간 거리, w: 오른쪽 옆, 배가 묶인 쪽)를 마을 좌표로
export function pierPoint(u, w = 0) { return { x: PIER.x + PIER.ux * u - PIER.uz * w, z: PIER.z + PIER.uz * u + PIER.ux * w }; }
export function pierLocal(x, z) { const dx = x - PIER.x, dz = z - PIER.z; return { u: dx * PIER.ux + dz * PIER.uz, w: -dx * PIER.uz + dz * PIER.ux }; }
const PIER_RECTS = [[0, PIER.len, PIER.hw], [PIER.len - PIER.end, PIER.len, PIER.hw2]];
export function onPier(x, z, m = 0) {
  const { u, w } = pierLocal(x, z);
  return PIER_RECTS.some(([u0, u1, hw]) => u >= u0 - m && u <= u1 + m && Math.abs(w) <= hw + m);
}

// 물수제비 터: 수영장 섬 동쪽 모래밭에서 바다로 곧게 뻗은 작은 나무 다리 (동쪽 +x로, 가운데 줄 z, 반너비 hw)
export const JETTY = { x0: 65.4, x1: 75.6, z: -4.8, hw: 0.8 };
export function onJetty(x, z, m = 0) { return x >= JETTY.x0 - m && x <= JETTY.x1 + m && Math.abs(z - JETTY.z) <= JETTY.hw + m; }

// 작은 섬은 모두 마을 섬과 다리 하나로 이어진다 (놀이동산 섬은 남쪽, 수영장 섬은 동쪽, 보드게임 섬은 서쪽, 숨바꼭질 섬은 북쪽, 이웃 마을 섬은 남서쪽, 레이싱 섬은 북동쪽)
// 서로 다른 곳으로 갈 때는 다리 끝을 거쳐 간다. isle: 작은 섬 쪽 다리 끝, main: 마을 섬 쪽 다리 끝
const LEGS = {
  park: { isle: { x: 0, z: 43.8 }, main: { x: 0, z: 29.6 } },
  pool: { isle: { x: 44.4, z: -4 }, main: { x: 29.6, z: -4 } },
  board: { isle: { x: -44.4, z: -4 }, main: { x: -29.6, z: -4 } },
  hide: { isle: { x: 0, z: -44.4 }, main: { x: 0, z: -29.6 } },
  nbr: { isle: { x: Math.cos(NB_A) * 45.8, z: Math.sin(NB_A) * 45.8 }, main: { x: Math.cos(NB_A) * 29.6, z: Math.sin(NB_A) * 29.6 } },
  race: { isle: raceBridgePoint(RB_LEN - 0.3), main: raceBridgePoint(0.6) },
};
export function regionOf(x, z) {
  if (Math.hypot(x - PARK_ISLE.x, z - PARK_ISLE.z) <= PARK_ISLE.walk + 0.3) return 'park';
  if (Math.hypot(x - POOL_ISLE.x, z - POOL_ISLE.z) <= POOL_ISLE.walk + 0.3 || onJetty(x, z, 0.3)) return 'pool';
  if (Math.hypot(x - BOARD_ISLE.x, z - BOARD_ISLE.z) <= BOARD_ISLE.walk + 0.3) return 'board';
  if (Math.hypot(x - HIDE_ISLE.x, z - HIDE_ISLE.z) <= HIDE_ISLE.walk + 0.3) return 'hide';
  if (Math.hypot(x - NBR_ISLE.x, z - NBR_ISLE.z) <= NBR_ISLE.walk + 0.3) return 'nbr';
  if (Math.hypot(x - RACE_ISLE.x, z - RACE_ISLE.z) <= RACE_ISLE.walk + 0.3) return 'race';
  if (Math.hypot(x, z) <= MAIN_WALK + 0.3) return 'main';
  for (const b of BRIDGES) if (onBridge(b, x, z, 0.3)) return 'b-' + b.id;
  return 'main';
}
// (fx, fz)에서 (tx, tz)로 갈 때 거쳐 갈 다리 끝들 (같은 곳이면 빈 목록)
export function route(fx, fz, tx, tz) {
  const a = regionOf(fx, fz), b = regionOf(tx, tz);
  if (a === b) return [];
  const isle = (r) => (r.startsWith('b-') ? r.slice(2) : r);
  // 같은 작은 섬과 그 다리 사이
  if (a !== 'main' && b !== 'main' && isle(a) === isle(b)) return [LEGS[isle(a)].isle];
  const out = [];
  if (a !== 'main') { if (!a.startsWith('b-')) out.push(LEGS[a].isle); out.push(LEGS[isle(a)].main); }
  if (b !== 'main') { out.push(LEGS[isle(b)].main); if (!b.startsWith('b-')) out.push(LEGS[b].isle); }
  return out;
}

// p(x, z)를 걸을 수 있는 가장 가까운 곳으로 옮긴다
export function clampWalk(p) {
  const circles = [{ x: 0, z: 0, r: MAIN_WALK }, { x: PARK_ISLE.x, z: PARK_ISLE.z, r: PARK_ISLE.walk }, { x: POOL_ISLE.x, z: POOL_ISLE.z, r: POOL_ISLE.walk },
    { x: BOARD_ISLE.x, z: BOARD_ISLE.z, r: BOARD_ISLE.walk }, { x: HIDE_ISLE.x, z: HIDE_ISLE.z, r: HIDE_ISLE.walk }, { x: NBR_ISLE.x, z: NBR_ISLE.z, r: NBR_ISLE.walk },
    { x: RACE_ISLE.x, z: RACE_ISLE.z, r: RACE_ISLE.walk }];
  for (const c of circles) if (Math.hypot(p.x - c.x, p.z - c.z) <= c.r) return p;
  for (const b of BRIDGES) if (onBridge(b, p.x, p.z)) return p;
  if (onPier(p.x, p.z) || onJetty(p.x, p.z)) return p;
  let bx = p.x, bz = p.z, bd = Infinity;
  for (const c of circles) {
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1;
    const qx = c.x + (dx / d) * c.r, qz = c.z + (dz / d) * c.r;
    const e = Math.hypot(p.x - qx, p.z - qz);
    if (e < bd) { bd = e; bx = qx; bz = qz; }
  }
  for (const b of BRIDGES) {
    const q = bridgeClamp(b, p.x, p.z);
    const e = Math.hypot(p.x - q.x, p.z - q.z);
    if (e < bd) { bd = e; bx = q.x; bz = q.z; }
  }
  const { u, w } = pierLocal(p.x, p.z);
  for (const [u0, u1, hw] of PIER_RECTS) {
    const q = pierPoint(Math.max(u0, Math.min(u1, u)), Math.max(-hw, Math.min(hw, w)));
    const e = Math.hypot(p.x - q.x, p.z - q.z);
    if (e < bd) { bd = e; bx = q.x; bz = q.z; }
  }
  {
    const qx = Math.max(JETTY.x0, Math.min(JETTY.x1, p.x)), qz = Math.max(JETTY.z - JETTY.hw, Math.min(JETTY.z + JETTY.hw, p.z));
    const e = Math.hypot(p.x - qx, p.z - qz);
    if (e < bd) { bd = e; bx = qx; bz = qz; }
  }
  p.x = bx;
  p.z = bz;
  return p;
}

function canvasTex(S, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// 작은 섬 하나: 땅(그림), 모래, 얕은 물, 물거품. draw(ctx, px, u)로 땅 그림을 그린다 (px: 섬 기준 좌표 → 그림 좌표, u: 1만큼의 그림 크기)
export function makeIsle(scene, isle, { ground = '#8DCC5F', draw, layer = 1, size = 1024 } = {}) {
  const S = size, SPAN = isle.r * 2 + 6;
  const px = (v) => ((v + SPAN / 2) / SPAN) * S;
  const u = S / SPAN;
  const r = rng(isle.seed * 31 + 5);
  const tex = canvasTex(S, (ctx) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, S, S);
    const tones = ground === '#8DCC5F' ? ['#97D468', '#83C457', '#9BD971', '#7CBD52'] : ['#F2D9A2', '#E6C584', '#F5E1B4', '#DFBE7B'];
    const k = S / 1024; // 그림이 크면 무늬도 같은 크기로 보이게
    for (let i = 0, n = Math.round(500 * k * k); i < n; i++) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = tones[i % 4];
      ctx.beginPath();
      ctx.ellipse(r() * S, r() * S, (6 + r() * 22) * k, (5 + r() * 14) * k, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (draw) draw(ctx, px, u);
  });
  tex.repeat.set(1 / SPAN, 1 / SPAN);
  tex.offset.set(0.5, 0.5);
  const shape = new THREE.Shape();
  const ph = isle.seed;
  const rad = (a) => isle.r + 0.6 * Math.sin(3 * a + ph) + 0.35 * Math.sin(7 * a + ph * 2);
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const rr = rad(a);
    i ? shape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : shape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.35, bevelSegments: 3, curveSegments: 4 });
  const top = new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() });
  const land = new THREE.Mesh(geo, [top, toon('#B88A5C')]);
  land.rotation.x = -Math.PI / 2;
  land.position.set(isle.x, -0.9 - 0.25, isle.z);
  land.receiveShadow = true;
  scene.add(land);
  // 모래, 얕은 물, 물거품 (섬마다 높이를 조금씩 달리해 겹쳐도 깜빡이지 않게)
  const dy = layer * 0.004;
  const sand = new THREE.Mesh(new THREE.CircleGeometry(isle.r + 4.5, 64), toon('#F3E2B4'));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(isle.x, -0.95 - dy, isle.z);
  sand.receiveShadow = true;
  scene.add(sand);
  const shallow = new THREE.Mesh(new THREE.RingGeometry(isle.r + 4.2, isle.r + 10, 64), toon('#8FDDF0', { transparent: true, opacity: 0.85 }));
  shallow.rotation.x = -Math.PI / 2;
  shallow.position.set(isle.x, -1.1 - dy, isle.z);
  scene.add(shallow);
  const foam = new THREE.Mesh(new THREE.RingGeometry(isle.r + 4.6, isle.r + 5.2, 64), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7 }));
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(isle.x, -1.0 - dy, isle.z);
  scene.add(foam);
  return { land, foam, tex };
}

// 나무 다리 (난간과 기둥). 비스듬한 다리는 곧은 다리(z 방향)로 지어서 돌려 놓는다
export function makeBridge(scene, b) {
  if (b.along === 'u') {
    const g = makeBridge(new THREE.Group(), { along: 'z', x0: -b.hw, x1: b.hw, deck: b.deck });
    g.removeFromParent();
    const root = new THREE.Group();
    root.add(g);
    root.position.set(b.sx, 0, b.sz);
    root.rotation.y = Math.atan2(b.ux, b.uz);
    scene.add(root);
    return root;
  }
  const g = new THREE.Group();
  const wood = toon('#B07F4E'), dark = toon('#7A5233'), light = toon('#C99862');
  const [d0, d1] = b.deck;
  const len = d1 - d0, mid = (d0 + d1) / 2;
  const W = 2.6;
  const along = (a, c, y, w, h, dep, mat) => {
    const o = b.along === 'z'
      ? new THREE.Mesh(new THREE.BoxGeometry(w, h, dep), mat)
      : new THREE.Mesh(new THREE.BoxGeometry(dep, h, w), mat);
    if (b.along === 'z') o.position.set(c, y, a); else o.position.set(a, y, c);
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
  };
  const cx = b.along === 'z' ? (b.x0 + b.x1) / 2 : (b.z0 + b.z1) / 2;
  along(mid, cx, -0.12, W, 0.22, len, dark);
  const n = Math.round(len / 0.55);
  for (let i = 0; i < n; i++) along(d0 + (i + 0.5) * (len / n), cx, 0.0, W - 0.1, 0.06, len / n - 0.07, i % 2 ? wood : light);
  for (const s of [-1, 1]) {
    along(mid, cx + s * (W / 2 - 0.05), 0.85, 0.09, 0.09, len, wood);
    along(mid, cx + s * (W / 2 - 0.05), 0.45, 0.06, 0.06, len, wood);
    for (let i = 0; i <= Math.round(len / 1.6); i++) {
      const a = d0 + (i / Math.round(len / 1.6)) * len;
      along(a, cx + s * (W / 2 - 0.05), 0.42, 0.12, 0.9, 0.12, dark);
      along(a, cx + s * (W / 2 - 0.05), -0.75, 0.16, 1.1, 0.16, dark);
    }
  }
  mergeStatic(g);
  scene.add(g);
  return g;
}

// 섬 위 나무 한 그루 (놀이동산 섬, 수영장 섬 꾸미기)
export function makeTree(kind = 'round', s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.5, 8), toon('#8A5A3B'));
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  if (kind === 'palm') {
    // 야자나무: 휘어진 줄기와 잎
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.19 - i * 0.012, 0.75, 8), toon(i % 2 ? '#A0764E' : '#8A6440'));
      seg.position.set(i * i * 0.025, 0.37 + i * 0.7, 0);
      seg.rotation.z = -i * 0.05;
      seg.castShadow = true;
      g.add(seg);
    }
    const top = new THREE.Vector3(0.42, 3.6, 0);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), toon(k % 2 ? '#4FA64A' : '#5DB760'));
      leaf.scale.set(1.15, 0.08, 0.32);
      leaf.position.set(top.x + Math.cos(a) * 0.9, top.y - 0.25, top.z + Math.sin(a) * 0.9);
      leaf.rotation.y = -a;
      leaf.rotation.z = -0.35;
      leaf.castShadow = true;
      g.add(leaf);
    }
    for (let k = 0; k < 3; k++) {
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), toon('#7A5233'));
      nut.position.set(top.x + Math.cos(k * 2.1) * 0.2, top.y - 0.3, Math.sin(k * 2.1) * 0.2);
      g.add(nut);
    }
  } else {
    g.add(trunk);
    const lm = toon(['#5FAE4E', '#6DBE5A', '#7ACB66'][Math.floor(s * 10) % 3]);
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12), lm);
    c1.position.y = 2.35;
    c1.scale.set(1, 0.9, 1);
    c1.castShadow = true;
    g.add(c1);
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), lm);
    c2.position.set(0.55, 2.9, 0.2);
    c2.castShadow = true;
    g.add(c2);
  }
  g.scale.setScalar(s);
  mergeStatic(g);
  g.userData.tree = { kind }; // 크리스마스 꾸미기가 나무를 찾는다 (xmas.js)
  return g;
}
