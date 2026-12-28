// 진숲 어린이 마을 — 한 섬 도시의 땅, 길, 구역 자리
// 가운데 시내 남쪽에 놀이동산, 남동쪽 바닷가에 바닷가 마을, 남서쪽에 이웃 마을, 서쪽에 보드게임 공원, 북쪽에 숨바꼭질 숲, 북동쪽에 레이싱 경기장이 있고,
// 시내 둘레 길에서 큰길로 이어진다. 예전(2026년 12월 전)에는 섬 일곱이 나무 다리 여섯으로 이어져 있었다.
import * as THREE from './three.module.min.js';
import { leanTexture } from './lean.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic } from './merge.js';

// 2026-12 새 지도: 섬 일곱 사이 바다를 메워 한 섬 도시로 지었다.
// 가운데 시내(말씀 광장, 반지름 26.5까지 집과 놀이터) 둘레에 둘레 길(반지름 31, 반너비 2.5)이 있고,
// 둘레 길에서 큰길 여섯이 구역 여섯(예전 섬)의 입구 문으로 곧게 간다. 구역 안쪽 배치는 예전 섬 그대로다.
// 구역 이름은 예전 섬 이름을 따라 PARK_ISLE처럼 그대로 쓴다 (안쪽 배치가 이 가운데를 기준으로 지어진다).
// 걸을 수 있는 곳은 땅 모양(landF: 바닷가에서 잰 거리, 땅 안이 음수)이 -WALK_IN보다 작은 곳과 나루터 둘이다.

export const TOWN_R = 26.5; // 시내에 집과 나무를 두는 반지름
export const RING_ROAD = { r: 31, hw: 2.5 }; // 둘레 길 (가운데 반지름, 반너비)
export const WALK_IN = 2.2; // 바닷가 풀밭 끝에서 이만큼 안쪽까지 걷는다
export const PARK_ISLE = { x: 0, z: 62.5, r: 20.5, walk: 18.9, seed: 3 }; // 놀이동산 (예전 자리 그대로)
// 바닷가 마을: 수영장, 모래사장, 물수제비 터, 노아의 방주가 예전 수영장 섬(56, -4)에서 남동쪽 바닷가로 옮겨 왔다.
// 예전 좌표로 적힌 것은 POOL_OFF만큼 옮겨 쓴다 (pool.js, ark.js, beach.js, villagers.js)
const OLD_POOL = { x: 56, z: -4 };
export const POOL_ISLE = { x: 45, z: 26, r: 13.5, walk: 12.0, seed: 7 };
export const POOL_OFF = { x: POOL_ISLE.x - OLD_POOL.x, z: POOL_ISLE.z - OLD_POOL.z };
export const BOARD_ISLE = { x: -51, z: 0, r: 14, walk: 12.5, seed: 11 }; // 보드게임 공원 (서쪽)
export const HIDE_ISLE = { x: -6, z: -68.7, r: 30, walk: 28.5, seed: 13 }; // 숨바꼭질 숲 (북쪽, 내 집 뒤)
// 이웃 마을: 시내 가운데에서 138도(동쪽 0도, 남쪽 90도) 쪽으로 63 떨어진 곳
const NB_A = (138 * Math.PI) / 180;
export const NBR_ISLE = { x: Math.cos(NB_A) * 63, z: Math.sin(NB_A) * 63, r: 25, walk: 23.5, seed: 17, deg: 138 };
// 레이싱 경기장: 북동쪽. 경주로 방향(RB_U)은 예전 다리 방향 그대로 둔다 (경주로와 기록이 그대로 이어지게)
export const RACE_ISLE = { x: 71.3, z: -48.1, r: 44, walk: 42.5, seed: 19 };
export const RB_U = (() => { const dx = 84.5 - 22, dz = -66 + 5.5, d = Math.hypot(dx, dz); return { x: dx / d, z: dz / d }; })();
export const BRIDGES = []; // 다리는 없다 (예전 코드가 목록을 돌 때 빈 목록)
// 마을 들판 (2026-12-08): 시내 가운데에서 205도(서북서) 쪽으로 85 떨어진 곳. 밭 16칸, 논 8칸, 농기구 가게, 들판 관리소 (js/fieldisle.js)
const FD_A = (205 * Math.PI) / 180;
export const FIELD_ISLE = { x: Math.cos(FD_A) * 85, z: Math.sin(FD_A) * 85, r: 25, walk: 23.5, seed: 23, deg: 205 };
// 진숲 비행장 (2026-12-08): 시내 가운데에서 235도(북서) 쪽으로 104 떨어진 곳. 새벽 언덕과 숨바꼭질 숲 사이 바다를 메웠다.
// 활주로, 격납고, 관제탑이 있다 (js/airisle.js)
const AIR_A = (235 * Math.PI) / 180;
export const AIR_ISLE = { x: Math.cos(AIR_A) * 104, z: Math.sin(AIR_A) * 104, r: 24, walk: 22.5, seed: 29, deg: 235 };

// 진숲 언덕 (2026-12-22): 시내 가운데에서 293도(북북동) 쪽으로 112 떨어진 곳. 숨바꼭질 숲과 레이싱 경기장 사이 바다를 메웠다.
// 걸어서 오르는 언덕, 말씀 계단 네 곳, 야곱의 사닥다리가 있고 서쪽 옆에 진숲 체육관이 있다 (js/hillisle.js, js/gymisle.js)
const HL_A = (293 * Math.PI) / 180;
export const HILL_ISLE = { x: Math.cos(HL_A) * 112, z: Math.sin(HL_A) * 112, r: 17.5, walk: 16, seed: 31, deg: 293 };
export const GYM = { x: HILL_ISLE.x - 24.7, z: HILL_ISLE.z + 2, w: 15, d: 6 }; // 남쪽을 보는 건물 (가운데, 동서 너비, 남북 깊이)
export const onGym = (x, z, m = 0) => Math.abs(x - GYM.x) <= GYM.w / 2 + m && z >= GYM.z - GYM.d / 2 - m && z <= GYM.z + GYM.d / 2 + 3.2 + m; // 앞마당까지

// 구역 입구 문 (예전 다리가 섬에 닿던 곳). 큰길이 둘레 길에서 여기까지 간다
export const DISTRICTS = [
  { id: 'pool', name: '바닷가 마을', I: POOL_ISLE, gate: { x: POOL_ISLE.x - 11.6, z: POOL_ISLE.z } },
  { id: 'park', name: '놀이동산', I: PARK_ISLE, gate: { x: 0, z: 43.4 } },
  { id: 'nbr', name: '이웃 마을', I: NBR_ISLE, gate: { x: Math.cos(NB_A) * 39.8, z: Math.sin(NB_A) * 39.8 } },
  { id: 'board', name: '보드게임 공원', I: BOARD_ISLE, gate: { x: BOARD_ISLE.x + 11.6, z: BOARD_ISLE.z } },
  { id: 'hide', name: '숨바꼭질 숲', I: HIDE_ISLE, gate: { x: HIDE_ISLE.x, z: HIDE_ISLE.z + 28.1 } },
  { id: 'race', name: '레이싱 경기장', I: RACE_ISLE, gate: { x: RACE_ISLE.x - RB_U.x * 42.2, z: RACE_ISLE.z - RB_U.z * 42.2 } },
  { id: 'field', name: '마을 들판', I: FIELD_ISLE, gate: { x: Math.cos(FD_A) * 62.6, z: Math.sin(FD_A) * 62.6 } },
  { id: 'air', name: '진숲 비행장', I: AIR_ISLE, gate: { x: Math.cos(AIR_A) * 81.6, z: Math.sin(AIR_A) * 81.6 } },
  { id: 'hill', name: '진숲 언덕', I: HILL_ISLE, gate: { x: Math.cos(HL_A) * 95.6, z: Math.sin(HL_A) * 95.6 } },
];
export const districtById = (id) => DISTRICTS.find((d) => d.id === id);
// ---------- 문으로만 가는 섬 (2026-12-25) ----------
// 목사님: "새로운 지역에 건설해야겠네? … 마치 차원이 달라지듯 화면 전환이 이루어져야". 큰 섬에 땅을 더 붙이지 않고, 북쪽 먼바다에 작은 섬을 따로 둔다.
// 걸어서도 배로도 갈 수 없고, 둘레 길 바깥(town 각도)에 선 문을 지나면 화면이 바뀌며 섬 남쪽 문 안에 선다. 짓는 것은 js/outisles.js.
// town: 시내 쪽 문의 각도(동쪽 0도, 남쪽 90도), map: 마을 지도 '전체'에서 보여 줄 자리(바다 빈 곳)
// box: 동그라미 대신 모서리 둥근 네모 섬 [동서 반 길이, 남북 반 길이, 모서리 반지름]
const outIsle = (o) => ({ ...o, out: true, I: { x: o.x, z: o.z, r: o.r, walk: o.r - 2.2, seed: o.seed }, gate: { x: o.x, z: o.z + (o.box ? o.box[1] : o.r) - 4.2 } });
export const OUT_ISLES = [
  outIsle({ id: 'oil', name: '진숲 정유소', x: -70, z: -285, r: 20, seed: 37, town: 350, map: { x: 108, z: 22 } }),
  outIsle({ id: 'market', name: '진숲 장터', x: 70, z: -285, r: 33, box: [28, 27, 10], seed: 41, town: 52, map: { x: 103, z: 72, k: 0.62 } }), // 아이들이 투자해 가게를 차리는 곳
  outIsle({ id: 'surf', name: '진숲 서핑 해변', x: 190, z: -262, r: 48, box: [46, 13, 8], n: 260, seed: 43, town: 72, map: { x: -80, z: 78, k: 0.5 } }), // 파도타기 (2026-12-27, js/surf.js). 북쪽 바닷가로 파도가 온다
  outIsle({ id: 'snow', name: '진숲 스키장', x: -330, z: -285, r: 48, box: [46, 15, 8], n: 260, seed: 47, town: 159, map: { x: -104, z: 40, k: 0.5 } }), // 겨울 스포츠 (2026-12-28, js/snow.js). 광장 북쪽으로 눈 덮인 산이 있다 (js/snow-data.js SNOW_O와 같은 자리)
];
export const OUT_Z = -230; // 이보다 북쪽은 따로 떨어진 섬의 바다
export const outById = (id) => OUT_ISLES.find((d) => d.id === id);
export const zoneById = (id) => districtById(id) || outById(id);
// 섬 바닷가 모양: 동그라미에 물결을 조금 (바닷가에서 잰 거리, 땅 안이 음수)
export function outF(o, x, z) {
  const dx = x - o.x, dz = z - o.z, a = Math.atan2(dz, dx);
  const wave = 0.55 * Math.sin(3 * a + o.seed) + 0.35 * Math.sin(7 * a + o.seed * 2);
  if (o.box) { const [hx, hz, c] = o.box, qx = Math.abs(dx) - hx + c, qz = Math.abs(dz) - hz + c; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - c - wave; }
  return Math.hypot(dx, dz) - o.r - wave;
}
// 예전 섬 가운데 (예전 좌표로 적힌 꾸미기를 새 자리로 옮길 때: fromOld)
const OLD_ISLE = { pool: OLD_POOL, park: { x: 0, z: 62.5 }, board: { x: -56, z: -4 }, hide: { x: 0, z: -72.5 }, nbr: { x: Math.cos(NB_A) * 69, z: Math.sin(NB_A) * 69 }, race: { x: 84.5, z: -66 } };
export function fromOld(id, x, z) { const o = OLD_ISLE[id], d = districtById(id); return [x - o.x + d.I.x, z - o.z + d.I.z]; }
// 새벽 언덕 (새벽 동굴): 시내 북서쪽 222도, 둘레 길 바깥
const CA = (222 * Math.PI) / 180;
export const CAVE_HILL = { x: Math.cos(CA) * 44.5, z: Math.sin(CA) * 44.5 };
// 큰길: 둘레 길 바깥 가장자리에서 구역 문까지 (반너비 2.0). 새벽 언덕 길은 반너비 1.6
export const AVENUES = [
  ...DISTRICTS.map((d) => { const L = Math.hypot(d.gate.x, d.gate.z), ux = d.gate.x / L, uz = d.gate.z / L; const r0 = RING_ROAD.r + RING_ROAD.hw - 0.3;
    return { id: d.id, x0: ux * r0, z0: uz * r0, x1: d.gate.x, z1: d.gate.z, hw: 2.0, deg: (Math.atan2(uz, ux) * 180) / Math.PI }; }),
  { id: 'cave', x0: Math.cos(CA) * 33.2, z0: Math.sin(CA) * 33.2, x1: Math.cos(CA) * 39.5, z1: Math.sin(CA) * 39.5, hw: 1.6, deg: 222 },
];
// (x, z)에서 선분까지 거리
export function segDist(x, z, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / L2));
  return Math.hypot(x - x0 - dx * t, z - z0 - dz * t);
}
// 길 위인지 (pad만큼 넓혀서): 둘레 길과 큰길
export function onRoad(x, z, pad = 0) {
  if (Math.abs(Math.hypot(x, z) - RING_ROAD.r) < RING_ROAD.hw + pad) return true;
  return AVENUES.some((a) => segDist(x, z, a.x0, a.z0, a.x1, a.z1) < a.hw + pad);
}

// ---------- 땅 모양 ----------
// 시내 원(반지름 38), 구역 원, 시내에서 구역으로 가는 띠를 부드럽게 합친다. 바닷가 마을은 바다에 바짝 붙게 덜 합친다
function smin(a, b, k) { const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k)); return b * (1 - h) + a * h - k * h * (1 - h); }
// old: 마을 들판과 비행장(2026-12-08)을 짓기 전 땅 모양 (시내 밖 숲과 꽃 자리를 예전 그대로 두려고 world.js buildCountry가 쓴다)
export const NEW_DISTRICTS = ['field', 'air', 'hill'];
function rawLand(x, z, old = false) {
  let F = Math.hypot(x, z) - 38;
  for (const d of DISTRICTS) {
    if (old && NEW_DISTRICTS.includes(d.id)) continue;
    const I = d.I, R = d.id === 'pool' ? I.r : I.r + 2;
    const c = Math.hypot(x - I.x, z - I.z) - R;
    const cap = segDist(x, z, 0, 0, I.x, I.z) - 8;
    F = smin(F, smin(c, cap, 8), d.id === 'pool' ? 5 : 22);
  }
  F = smin(F, Math.hypot(x - CAVE_HILL.x, z - CAVE_HILL.z) - 8, 10); // 새벽 언덕
  if (!old) F = smin(F, Math.hypot(x - GYM.x, z - GYM.z - 1) - 11.5, 8); // 진숲 체육관 (2026-12-22)
  const a = Math.atan2(z, x);
  return F + 1.2 * Math.sin(5 * a + 0.7) + 0.8 * Math.sin(9 * a + 2.1);
}
// 1칸 그물에 미리 셈해 두고 사이는 고르게 잇는다
// LAND_BOX: 시내 밖 숲, 꽃, 풀을 흩어 심는 네모 (예전 그대로 두어야 숲 자리가 바뀌지 않는다)
// GRID_BOX: 땅 모양을 미리 셈해 두는 네모. 2026-12-08 마을 들판 때문에 서쪽으로, 2026-12-22 진숲 언덕 때문에 북쪽으로 넓혔다
export const LAND_BOX = { x0: -110, z0: -135, x1: 150, z1: 115 };
const GRID_BOX = { x0: -132, z0: -148, x1: 150, z1: 115 };
function makeGrid(B, old) {
  const W = B.x1 - B.x0 + 1, H = B.z1 - B.z0 + 1, g = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g[j * W + i] = rawLand(B.x0 + i, B.z0 + j, old);
  return { B, W, H, g };
}
function gridAt(G, x, z) {
  const fx = x - G.B.x0, fz = z - G.B.z0, GW = G.W, L = G.g;
  if (fx < 0 || fz < 0 || fx >= GW - 1 || fz >= G.H - 1) return 60;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * GW + i;
  return (L[k] * (1 - u) + L[k + 1] * u) * (1 - v) + (L[k + GW] * (1 - u) + L[k + GW + 1] * u) * v;
}
const LGRID = makeGrid(GRID_BOX, false);
export function landF(x, z) {
  if (z < OUT_Z) { let f = 60; for (const o of OUT_ISLES) f = Math.min(f, outF(o, x, z)); return f; }
  return gridAt(LGRID, x, z);
}
// 마을 들판을 짓기 전 땅 모양 (처음 부를 때 한 번 셈한다)
let OLD_GRID = null;
export function landOldF(x, z) { if (!OLD_GRID) OLD_GRID = makeGrid(LAND_BOX, true); return gridAt(OLD_GRID, x, z); }
// 땅 모양의 높이선 (level 0이 바닷가 풀밭 끝). 가장 긴 고리 하나를 점 목록 [x, z]로 (네모 칸 따라 그리기)
export function landLoop(level = 0, step = 1) {
  const segs = new Map(), key = (x, z) => `${x.toFixed(3)},${z.toFixed(3)}`;
  const B = GRID_BOX;
  const val = (i, j) => landF(B.x0 + i * step, B.z0 + j * step) - level;
  const NX = Math.floor((B.x1 - B.x0) / step), NZ = Math.floor((B.z1 - B.z0) / step);
  const P = (i, j, i2, j2) => { const a = val(i, j), b = val(i2, j2), t = a / (a - b); return [B.x0 + (i + (i2 - i) * t) * step, B.z0 + (j + (j2 - j) * t) * step]; };
  const edges = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const c = [val(i, j) < 0, val(i + 1, j) < 0, val(i + 1, j + 1) < 0, val(i, j + 1) < 0];
    const pts = [];
    if (c[0] !== c[1]) pts.push(P(i, j, i + 1, j));
    if (c[1] !== c[2]) pts.push(P(i + 1, j, i + 1, j + 1));
    if (c[2] !== c[3]) pts.push(P(i + 1, j + 1, i, j + 1));
    if (c[3] !== c[0]) pts.push(P(i, j + 1, i, j));
    if (pts.length === 2) edges.push(pts);
    else if (pts.length === 4) { edges.push([pts[0], pts[1]]); edges.push([pts[2], pts[3]]); }
  }
  for (const [a, b] of edges) {
    for (const [p, q] of [[a, b], [b, a]]) { const k = key(...p); if (!segs.has(k)) segs.set(k, []); segs.get(k).push(q); }
  }
  const used = new Set(), loops = [];
  for (const [a, b] of edges) {
    const k0 = key(...a) + '|' + key(...b);
    if (used.has(k0)) continue;
    const loop = [a];
    let prev = a, cur = b;
    used.add(k0);
    for (let n = 0; n < 100000; n++) {
      loop.push(cur);
      const nx = (segs.get(key(...cur)) || []).find((q) => !used.has(key(...cur) + '|' + key(...q)) && !used.has(key(...q) + '|' + key(...cur)) && key(...q) !== key(...prev));
      if (!nx) break;
      used.add(key(...cur) + '|' + key(...nx));
      prev = cur; cur = nx;
      if (key(...cur) === key(...a)) break;
    }
    loops.push(loop);
  }
  loops.sort((p, q) => q.length - p.length);
  return loops[0] || [];
}

// 지도 전체를 볼 때 바라보는 가운데와 반 너비 (땅과 둘레 얕은 물까지)
export const WORLD_CENTER = { x: 11, z: -10 }; // 2026-12-08 마을 들판까지 (예전 x 23.5, 반 너비 104)
// 마을 전체 보기의 가운데와 반 너비 (2026-12-22 진숲 언덕까지. 바닷길과 바닷속 마을은 WORLD_CENTER를 그대로 쓴다)
export const MAP_CENTER = { x: 11, z: -15 };
export const WORLD_HALF = { w: 117, h: 106 };

// 바다 낚시 나루터: 바닷가 마을 남동쪽(바닷가 마을 가운데에서 60도) 바닷가에서 바다로 곧게 뻗은 나무 다리.
// (x, z)는 땅 쪽 시작점, (ux, uz)는 바다 쪽 방향. 길이 len, 걷는 반너비 hw. 끝 end만큼은 hw2로 넓은 마당(배 타는 곳)이다.
const PA = Math.PI / 3;
export const PIER = { x: POOL_ISLE.x + Math.cos(PA) * 10.4, z: POOL_ISLE.z + Math.sin(PA) * 10.4, ux: Math.cos(PA), uz: Math.sin(PA), len: 14.6, hw: 0.95, end: 3.2, hw2: 1.75 };
// 나루터 자리(u: 바다 쪽으로 간 거리, w: 오른쪽 옆, 배가 묶인 쪽)를 마을 좌표로
export function pierPoint(u, w = 0) { return { x: PIER.x + PIER.ux * u - PIER.uz * w, z: PIER.z + PIER.uz * u + PIER.ux * w }; }
export function pierLocal(x, z) { const dx = x - PIER.x, dz = z - PIER.z; return { u: dx * PIER.ux + dz * PIER.uz, w: -dx * PIER.uz + dz * PIER.ux }; }
const PIER_RECTS = [[0, PIER.len, PIER.hw], [PIER.len - PIER.end, PIER.len, PIER.hw2]];
export function onPier(x, z, m = 0) {
  const { u, w } = pierLocal(x, z);
  return PIER_RECTS.some(([u0, u1, hw]) => u >= u0 - m && u <= u1 + m && Math.abs(w) <= hw + m);
}

// 물수제비 터: 바닷가 마을 동쪽 모래밭에서 바다로 곧게 뻗은 작은 나무 다리 (동쪽 +x로, 가운데 줄 z, 반너비 hw)
export const JETTY = { x0: 65.4 + POOL_OFF.x, x1: 75.6 + POOL_OFF.x, z: -4.8 + POOL_OFF.z, hw: 0.8 };
export function onJetty(x, z, m = 0) { return x >= JETTY.x0 - m && x <= JETTY.x1 + m && Math.abs(z - JETTY.z) <= JETTY.hw + m; }

// 무역 항구 (2026-12-08): 시내 동쪽, 레이싱 경기장과 바닷가 마을 사이 만으로 나간 나무 부두.
// 둘레 길 동쪽 바로 바깥에 부두 마당(quay: 시세판, 주문 게시판, 항구 가게)이 있고, 마당 동쪽 끝에서 잔교(pier)가 바다로 뻗는다.
// 잔교 끝은 넓은 마당(head)이고, 다른 마을 배가 잔교 끝 남쪽(ship)에 댄다.
export const HARBOR = {
  quay: { x0: 33.6, x1: 41.2, z0: 0.6, z1: 10.6 },
  pier: { x0: 41.0, x1: 58.4, z: 5.6, hw: 1.1 }, // 얕은 모래톱을 건너 물이 깊어지는 곳까지
  head: { x0: 58.2, x1: 62.8, z0: 3.4, z1: 7.8 },
  ship: { x: 64.0, z: 10.9, len: 8.6, beam: 2.7, plank: 61.3 },
  door: { x: 37.6, z: 5.6 }, // 항구 가게 앞 (누르면 무역 항구 창)
  dock: { x0: 64.9, x1: 78.2, z0: 7.95, z1: 9.4 }, // 2026-12-27 새 배 나루: 조선소 마당 남쪽에서 동쪽으로 뻗은 널길 (배 만드는 사람이 지은 배를 댄다, js/boatpier.js)
  craft: { x0: 68.7, x1: 78.4, z0: 9.4, z1: 14.1 }, // 지은 배가 떠 있는 물
  yard: { x0: 62.8, x1: 74.2, z0: 3.0, z1: 8.0 }, // 2026-12-08 진숲 조선소 수리 부두 (끝 마당 동쪽, 동쪽 절반은 배를 끌어 올리는 비탈길)
};
const inR = (r, x, z, m) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
export function onHarbor(x, z, m = 0) {
  const H = HARBOR;
  return inR(H.quay, x, z, m) || inR(H.head, x, z, m) || inR(H.yard, x, z, m) || inR(H.dock, x, z, m) || (x >= H.pier.x0 - m && x <= H.pier.x1 + m && Math.abs(z - H.pier.z) <= H.pier.hw + m);
}
// 배(바다 낚시 배)가 지나갈 수 없는 항구 자리: 잔교, 끝 마당, 대어 놓은 배
export function harborBlock(x, z, m = 0) {
  const S = HARBOR.ship;
  return onHarbor(x, z, m) || inR(HARBOR.craft, x, z, m) || (Math.abs(x - S.x) <= S.len / 2 + m && Math.abs(z - S.z) <= S.beam / 2 + m);
}
function clampRect(r, p) { return [Math.max(r.x0, Math.min(r.x1, p.x)), Math.max(r.z0, Math.min(r.z1, p.z))]; }

// ---------- 진숲 갯벌 (2026-12-15) ----------
// 보드게임 공원 서쪽 만(z -6~26)의 모래밭과 얕은 물에 펼쳐진 펄갯벌. 바닷가 풀밭 끝(landF 0)에서 바다 쪽으로 낮아진다.
// 바다 쪽 거리는 landF로, 옆 방향은 z로 잰다. 물이 빠졌을 때(TIDE.open)만 걸어 들어간다 (js/getbol-data.js의 tideAt).
export const FLAT = { z0: -6, z1: 26, out: 15, walkZ0: -2, walkZ1: 22, walkOut: 12.5, sea: -1.15 };
export const TIDE = { open: true }; // 갯벌에 들어갈 수 있는지 (js/getbol.js가 물때에 맞춰 바꾼다)
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// 옆쪽 가장자리에서 펄이 모래밭 높이로 이어지도록 (0: 가장자리 바깥, 1: 펄 한가운데)
export const flatSide = (z) => sstep(FLAT.z0, FLAT.z0 + 5, z) * (1 - sstep(FLAT.z1 - 5, FLAT.z1, z));
// 갯골 (물이 드나드는 펄 속 물길) 두 줄: 가운데 z와 깊이 (0~1)
function creek(F, z) {
  if (F < 1.5) return 0;
  const k = sstep(1.5, 4, F);
  const a = Math.abs(z - (4 + 2.2 * Math.sin(F * 0.33))), b = Math.abs(z - (15.5 + 2.6 * Math.sin(F * 0.27 + 1.3)));
  return k * Math.max(Math.max(0, 1 - a / 1.1), Math.max(0, 1 - b / 1.3));
}
// 펄 높이 (바다 쪽 거리 F, 옆 z). 풀밭 끝 -0.08에서 F 12.5까지 -0.9로 완만히 내려가고, 그 바깥은 바닷물 아래로 잠긴다
export function flatMudY(F, z) {
  const main = F <= 12.5 ? -0.08 - 0.82 * Math.max(0, F) / 12.5 : -0.9 - 0.5 * Math.min(1, (F - 12.5) / 2.5);
  const edge = F < 5 ? -0.95 : -0.95 - Math.min(0.55, (F - 5) * 0.08); // 옆쪽 가장자리: 모래밭(-0.95)과 얕은 물 높이
  return edge + (main - 0.12 * creek(F, z) - edge) * flatSide(z);
}
export const flatCreek = creek;
// 갯벌에서 걷는 곳인지 (물때와 상관없이)
export function onFlat(x, z, m = 0) {
  if (z < FLAT.walkZ0 - m || z > FLAT.walkZ1 + m) return false;
  const F = landF(x, z);
  return F > -WALK_IN && F <= FLAT.walkOut + m && x < -55;
}
// 진숲 쉼터 (2026-12-15): 갯벌 북쪽 끝 바닷가에 걸쳐 놓은 나무 데크 카페. 데크 위는 땅처럼 걷는다 (높이 0)
export const CAFE = { x0: -81, x1: -70.5, z0: -9.5, z1: -3.5 };
export const onCafe = (x, z, m = 0) => x >= CAFE.x0 - m && x <= CAFE.x1 + m && z >= CAFE.z0 - m && z <= CAFE.z1 + m;
// 진숲 노래방 (2026-12-15): 쉼터 북동쪽 풀밭, 남쪽(쉼터와 보드게임 공원 쪽)을 보는 작은 건물. x, z는 가운데, w는 동서 너비, d는 남북 깊이
export const SING = { x: -66, z: -14.2, w: 6.2, d: 4.4 };
export const onSing = (x, z, m = 0) => Math.abs(x - SING.x) <= SING.w / 2 + m && Math.abs(z - SING.z) <= SING.d / 2 + m;
// 진숲 네컷 사진관 (2026-12-16): 노래방 동쪽 풀밭, 보드게임 공원 북쪽. 남쪽(공원 쪽)을 본다
export const PHOTO = { x: -58, z: -17.7, w: 5.6, d: 4.2 };
export const onPhoto = (x, z, m = 0) => Math.abs(x - PHOTO.x) <= PHOTO.w / 2 + m && Math.abs(z - PHOTO.z) <= PHOTO.d / 2 + m;
// 진숲 직업학교 (2026-12-25): 진숲 주유소 북쪽, 언덕 가는 큰길 동쪽 풀밭. 남쪽(주유소와 시내 쪽)을 본다. 앞마당(yard)까지 나무와 꽃을 비운다
export const SCHOOL = { x: 28, z: -45.4, w: 7, d: 4.2, rot: 0, yard: 3.4 };
export const CRAFTSHOP = { x: 33.6, z: -44.2, w: 2.7, d: 2.1 }; // 작업실: 학교 동쪽에 붙은 지붕 있는 작업장
export const onSchool = (x, z, m = 0) => x >= SCHOOL.x - SCHOOL.w / 2 - 0.6 - m && x <= CRAFTSHOP.x + CRAFTSHOP.w / 2 + 0.3 + m && z >= SCHOOL.z - SCHOOL.d / 2 - 0.4 - m && z <= SCHOOL.z + SCHOOL.d / 2 + SCHOOL.yard + m;
// ---------- 진숲 언덕의 높이 (2026-12-22) ----------
// H 꼭대기 높이, r0 기슭 반지름, r1 꼭대기 평평한 마당 반지름. 기슭에서 마당까지 고르게 오르고 위아래 끝만 둥글다.
// 계단 네 줄(deg: 동쪽 0도, 남쪽 90도)은 기슭에서 마당까지 곧게 오르고, 한 줄은 스물네 단이다 (말씀 한 절에 세 단)
export const HILL = { x: HILL_ISLE.x, z: HILL_ISLE.z, H: 6.6, r0: 14, r1: 4.2, hw: 0.95, steps: 24, stairs: [195, 139, 87, 31] };
const hEase = (u, e = 0.07) => (u <= -e ? 0 : u < e ? ((u + e) * (u + e)) / (4 * e) : u);
export function hillSlopeY(d) { const u = (HILL.r0 - d) / (HILL.r0 - HILL.r1); return HILL.H * (u < 0.5 ? hEase(u) : 1 - hEase(1 - u)); }
// 계단 i의 (가운데에서 d만큼, 옆으로 w만큼) 자리
export function stairPoint(i, d, w = 0) { const a = (HILL.stairs[i] * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return { x: HILL.x + c * d - s * w, z: HILL.z + s * d + c * w }; }
// 계단 위인지: 계단 번호 (아니면 -1)
export function onStair(x, z, m = 0) {
  const dx = x - HILL.x, dz = z - HILL.z;
  for (let i = 0; i < HILL.stairs.length; i++) {
    const a = (HILL.stairs[i] * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), d = dx * c + dz * s;
    if (Math.abs(-dx * s + dz * c) <= HILL.hw + m && d >= HILL.r1 - m && d <= HILL.r0 + m) return i;
  }
  return -1;
}
// 언덕 높이 (언덕 밖은 0). 계단에서는 단마다 덜컹거리지 않게 단의 가운데 높이를 잇는다
export function hillY(x, z) {
  const d = Math.hypot(x - HILL.x, z - HILL.z);
  if (d > HILL.r0 + 1.2) return 0;
  const y = hillSlopeY(d);
  if (onStair(x, z) < 0) return y;
  return Math.max(y, Math.min(HILL.H, Math.max(0, ((HILL.r0 - d) / (HILL.r0 - HILL.r1)) * HILL.H + HILL.H / HILL.steps / 2)));
}
// ---------- 진숲 해수욕장 (2026-12-22) ----------
// 놀이동산과 바닷가 마을 사이 오목한 바닷가. 둥근 부표 줄(가운데 x·z, 반지름 r) 안에서만 모래밭을 걷고 바다에서 헤엄친다.
// 풀밭 끝(landF 0)에서 물가(5)까지 모래가 완만히 내려가고, 더 들어가면 점점 깊어져 swim부터 헤엄친다. edge는 옆쪽 모래를 원래 높이로 잇는 너비
// 2026-12-28 건의함 '해수욕장에 더 멀리 나갈 수 있게 해 주세요': 부표 줄을 둥근 모양에서 바다 쪽(ux, uz)으로 len만큼 늘인 길쭉한 모양으로 바꿨다.
// 물가 쪽 반은 그대로이고 바다 쪽으로만 늘어난다. len은 배가 도는 바닷길(sea.js SEA_RING)이 바깥으로 비켜 가도 먼 바다(SEA_FAR) 안에 머무는 만큼이다
export const SWIMBEACH = { x: 38, z: 48, r: 12.5, edge: 2.5, swim: 7.2, water: -1.1, ux: 0.342, uz: 0.94, len: 8 };
// 부표 줄의 가운데 줄(물가 쪽 가운데에서 바다 쪽 끝까지)에서 (x, z)에 가장 가까운 점
export function swimBeachAxis(x, z) { const B = SWIMBEACH, t = Math.max(0, Math.min(B.len, (x - B.x) * B.ux + (z - B.z) * B.uz)); return { x: B.x + B.ux * t, z: B.z + B.uz * t }; }
// 부표 줄 가운데 줄까지 거리 (r보다 작으면 부표 안)
export const swimBeachD = (x, z) => { const q = swimBeachAxis(x, z); return Math.hypot(x - q.x, z - q.z); };
const beachD = swimBeachD;
export const onSwimBeach = (x, z, m = 0) => { if (beachD(x, z) > SWIMBEACH.r + m) return false; return landF(x, z) > -WALK_IN; };
export function beachSlopeY(F) { return F <= 0 ? 0 : F <= 5 ? -0.19 * F : Math.max(-2.15, -0.95 - (F - 5) * 0.48); }
// 헤엄치는 바다인지 (m만큼 안쪽)
export const inSwimSea = (x, z, m = 0.25) => beachD(x, z) < SWIMBEACH.r + 0.3 && landF(x, z) > SWIMBEACH.swim + m - 0.25;
// ---------- 진숲 서핑 해변의 북쪽 모래밭 (2026-12-27) ----------
// 풀밭 끝에서 물가까지 모래가 내려간다. 파도가 발목을 적시는 곳(out)까지만 걸어 들어가고, 그 너머는 보드를 타고 나간다
export const SURF_SAND = { hw: 39, edge: 5, out: 5.2 };
const SF = outById('surf');
export const onSurfBeach = (x, z, m = 0) => { if (z > SF.z - 6 || Math.abs(x - SF.x) > SURF_SAND.hw + m) return false; const f = outF(SF, x, z); return f > -WALK_IN && f <= SURF_SAND.out + m; };
// 서 있는 땅 높이 (갯벌 펄 위면 펄 높이, 진숲 언덕에서는 언덕 높이, 그 밖은 0)
export function groundY(x, z) {
  if (z < HILL.z + 16 && z > HILL.z - 16 && x > HILL.x - 16 && x < HILL.x + 16) return hillY(x, z);
  if (x > 20 && beachD(x, z) <= SWIMBEACH.r + 0.3) return beachSlopeY(landF(x, z));
  if (z < OUT_Z) return onSurfBeach(x, z, 0.4) ? beachSlopeY(outF(SF, x, z)) : 0;
  if (z < FLAT.z0 || z > FLAT.z1 || x > -55 || onCafe(x, z)) return 0;
  const F = landF(x, z);
  if (F <= 0) return 0;
  return Math.min(0, flatMudY(F, z));
}
// 배가 지나가지 못하는 갯벌 넓이 (펄 전체와 둘레 m)
export function flatBlock(x, z, m = 0) {
  if (beachD(x, z) < SWIMBEACH.r + 0.8 + m) return true; // 해수욕장 부표 안으로는 배가 들어오지 않는다
  if (z < FLAT.z0 - m || z > FLAT.z1 + m || x > -55) return false;
  return landF(x, z) < FLAT.out + m;
}

// 어느 구역에 있는지 ('main'은 시내와 그 밖의 땅)
export function regionOf(x, z) {
  if (z < OUT_Z) { for (const o of OUT_ISLES) if (Math.hypot(x - o.x, z - o.z) <= o.r + 8) return o.id; return x < -90 && z < -285 ? 'snow' : x > SF.x - 130 && z < SF.z ? 'surf' : 'main'; } // 파도를 타러 나간 바다도 서핑 해변이다
  for (const d of DISTRICTS) if (Math.hypot(x - d.I.x, z - d.I.z) <= d.I.r + 0.3) return d.id;
  if (onJetty(x, z, 0.3)) return 'pool';
  if (beachD(x, z) <= SWIMBEACH.r + 1) return 'pool'; // 진숲 해수욕장은 바닷가 마을 옆
  if (onGym(x, z, 3)) return 'hill'; // 진숲 체육관은 언덕 옆
  return 'main';
}
// 예전에는 섬 사이를 다리 끝을 거쳐 갔다. 지금은 한 땅이라 거쳐 갈 곳이 없다
export function route() { return []; }
// 걸을 수 있는 곳인지 (땅 안쪽, 나루터 둘)
export const walkable = (x, z) => landF(x, z) <= -WALK_IN || onPier(x, z) || onJetty(x, z) || onHarbor(x, z) || onCafe(x, z, -0.25) || (TIDE.open && onFlat(x, z)) || onSwimBeach(x, z) || (z < OUT_Z && onSurfBeach(x, z));
// p(x, z)를 걸을 수 있는 가장 가까운 곳으로 옮긴다
export function clampWalk(p) {
  if (walkable(p.x, p.z)) return p;
  let bx = p.x, bz = p.z, bd = Infinity;
  // 땅: 바다 쪽으로 기울기를 따라 거슬러 안쪽으로
  {
    let x = p.x, z = p.z;
    for (let it = 0; it < 6; it++) {
      const f = landF(x, z) + WALK_IN;
      if (f <= 0) break;
      const gx = (landF(x + 0.25, z) - landF(x - 0.25, z)) / 0.5, gz = (landF(x, z + 0.25) - landF(x, z - 0.25)) / 0.5, gl = Math.hypot(gx, gz) || 1;
      x -= (gx / gl) * (f + 0.01); z -= (gz / gl) * (f + 0.01);
    }
    if (landF(x, z) <= -WALK_IN + 0.02) { bd = Math.hypot(p.x - x, p.z - z); bx = x; bz = z; }
  }
  // 물이 빠진 갯벌: 바다 쪽 끝(walkOut)까지 거슬러 들어온다
  if (TIDE.open && p.z >= FLAT.walkZ0 && p.z <= FLAT.walkZ1 && p.x < -55) {
    let x = p.x, z = p.z;
    for (let it = 0; it < 6; it++) {
      const f = landF(x, z) - (FLAT.walkOut - 0.05);
      if (f <= 0) break;
      const gx = (landF(x + 0.25, z) - landF(x - 0.25, z)) / 0.5, gz = (landF(x, z + 0.25) - landF(x, z - 0.25)) / 0.5, gl = Math.hypot(gx, gz) || 1;
      x -= (gx / gl) * (f + 0.01); z -= (gz / gl) * (f + 0.01);
    }
    if (onFlat(x, z)) { const e = Math.hypot(p.x - x, p.z - z); if (e < bd) { bd = e; bx = x; bz = z; } }
  }
  // 서핑 해변: 물가 쪽으로 너무 나가면 거슬러 들어온다
  if (p.z < SF.z - 6 && Math.abs(p.x - SF.x) < SF.r + 12) {
    let x = SF.x + Math.max(-SURF_SAND.hw + 0.02, Math.min(SURF_SAND.hw - 0.02, p.x - SF.x)), z = p.z;
    for (let it = 0; it < 6; it++) { const f = outF(SF, x, z) - (SURF_SAND.out - 0.03); if (f <= 0) break; z += f; }
    if (onSurfBeach(x, z)) { const e = Math.hypot(p.x - x, p.z - z); if (e < bd) { bd = e; bx = x; bz = z; } }
  }
  // 해수욕장: 부표 줄 안으로
  {
    const q = swimBeachAxis(p.x, p.z), d = Math.hypot(p.x - q.x, p.z - q.z), k = Math.min(1, (SWIMBEACH.r - 0.02) / (d || 1)), x = q.x + (p.x - q.x) * k, z = q.z + (p.z - q.z) * k;
    if (landF(x, z) > -WALK_IN) { const e = Math.hypot(p.x - x, p.z - z); if (e < bd) { bd = e; bx = x; bz = z; } }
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
  {
    const H = HARBOR, pr = { x0: H.pier.x0, x1: H.pier.x1, z0: H.pier.z - H.pier.hw, z1: H.pier.z + H.pier.hw };
    const cf = { x0: CAFE.x0 + 0.25, x1: CAFE.x1 - 0.25, z0: CAFE.z0 + 0.25, z1: CAFE.z1 - 0.25 };
    for (const r of [H.quay, H.head, H.yard, H.dock, pr, cf]) {
      const [qx, qz] = clampRect(r, p);
      const e = Math.hypot(p.x - qx, p.z - qz);
      if (e < bd) { bd = e; bx = qx; bz = qz; }
    }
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
  // 다시 그려도 같은 그림이 되게 무늬 순서(r)를 그릴 때마다 처음부터 센다. 올린 뒤 그림판 메모리를 돌려준다 (2026-12-29, js/lean.js)
  const paint = (ctx) => {
    const r = rng(isle.seed * 31 + 5);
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
  };
  const tex = leanTexture(canvasTex(S, paint), paint);
  tex.repeat.set(1 / SPAN, 1 / SPAN);
  tex.offset.set(0.5, 0.5);
  // 한 섬 도시에서는 구역 바닥만 깐다: 둥근 판(땅 위 아주 조금, 구역마다 높이를 달리해 겹쳐도 깜빡이지 않게).
  // 바닷가와 둘레 꽃길은 world.js가 땅 모양으로 짓는다
  const shape = new THREE.Shape();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    i ? shape.lineTo(Math.cos(a) * isle.r, Math.sin(a) * isle.r) : shape.moveTo(Math.cos(a) * isle.r, Math.sin(a) * isle.r);
  }
  const top = new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -1 - layer * 0.2, polygonOffsetUnits: -2 - layer });
  const land = new THREE.Mesh(new THREE.ShapeGeometry(shape, 1), top);
  land.rotation.x = -Math.PI / 2;
  land.position.set(isle.x, 0.004 + layer * 0.0015, isle.z);
  land.receiveShadow = true;
  scene.add(land);
  return { land, foam: null, tex };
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
