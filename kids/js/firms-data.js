// 진숲 어린이 마을 — 새 회사 셋의 자리: 진숲 자동차, 진숲 건설, 진숲 조선소 (2026-12-08)
// 자동차 공장은 비행장 가는 큰길 길가(숨바꼭질 숲 바닷가 남쪽), 건설 회사는 이웃 마을과 놀이동산 사이 숲속 빈터,
// 조선소는 무역 항구 잔교 끝 마당 동쪽에 이어 붙인 나무 수리 부두(isles.js HARBOR.yard)에 있다.
// 고장 자리 이름(spot)은 서버(sql/2026-12-08-firms.sql kids__works_spots)와 같아야 한다.
//   rd1~rd8: 둘레 길과 큰길의 패인 곳 (진숲 건설이 메운다)
//   cf1~cf3: 자동차 공장 조립 칸 셋 (열매 상점에서 탈것이 팔리면 주문이 들어온다)
//   sb_ship: 무역 항구에 댄 다른 마을 배, sb_boat: 바다 낚시 나루터에 묶어 둔 배 (진숲 조선소가 고친다)
import { AVENUES, RING_ROAD, HARBOR, PIER, pierPoint } from './isles.js';

// ---------- 진숲 자동차 공장 ----------
// 비행장 가는 큰길(235도) 북동쪽 길가, 시내 가운데에서 큰길을 따라 42.5m 간 곳. 정면(조립 칸, 사무실 문)이 큰길을 본다.
// 공장 좌표 lx(정면을 보고 오른쪽이 +, 시내 쪽), lz(정면 쪽이 +)를 carW로 마을 좌표로 바꾼다
const AV_AIR = (235 * Math.PI) / 180, AU = { x: Math.cos(AV_AIR), z: Math.sin(AV_AIR) }, AN = { x: -AU.z, z: AU.x }; // AN: 큰길 북동쪽
export const CAR = (() => { const s = 42.5, off = 2.0 + 1.8 + 2.3; return { x: AU.x * s + AN.x * off, z: AU.z * s + AN.z * off, hw: 4.4, hd: 2.3, rot: Math.atan2(-AN.x, -AN.z) }; })();
export function carW(lx, lz) { const c = Math.cos(CAR.rot), s = Math.sin(CAR.rot); return { x: CAR.x + lx * c + lz * s, z: CAR.z - lx * s + lz * c }; }
export const CAR_BAYS = [{ id: 'cf1', lx: -2.7 }, { id: 'cf2', lx: 0.9 }, { id: 'cf3', lx: 3.1 }];
export const CAR_OFFICE = { lx: -0.9 }; // 사무실 문 (조립 칸 1과 2 사이)
export const carDoor = (lx) => carW(lx, CAR.hd + 1.25);

// 고친 차 마당 (정비사만 하는 일 '고장 찾기', 2026-12-27): 공장 앞 큰길 건너편 풀밭. 여섯 칸이고 차가 큰길을 등지고 남서쪽을 본다 (js/carlot.js)
export const CAR_LOT = { lx: -11, lz: 11.6, hw: 6.9, hd: 2.3, n: 6 };
export const lotSpot = (i) => carW(CAR_LOT.lx + (i - (CAR_LOT.n - 1) / 2) * 2.2, CAR_LOT.lz);
export const lotDoor = () => carW(CAR_LOT.lx, CAR_LOT.lz + CAR_LOT.hd + 0.7);

// ---------- 진숲 건설 (사무실 정면이 남쪽 +z, 동쪽에 공사 마당) ----------
export const BUILD = { x: -18.6, z: 34.6, hw: 2.6, hd: 1.8 };
export const BUILD_YARD = { x0: -15.4, x1: -8.8, z0: 32.6, z1: 40.4 };
export const buildDoor = () => ({ x: BUILD.x, z: BUILD.z + BUILD.hd + 1.1 });

// 무늬 길 (길 닦는 사람만 하는 일, 2026-12-27): 사무실 문 앞 풀밭. 네 칸씩 두 줄이고 앞줄(남쪽)이 0~3이다 (js/pathyard.js)
export const ROAD9 = { x: -18.3, z: 40.35, n: 8, s: 1.34, gx: 1.5, gz: 2.05 };
export const roadSpot = (i) => ({ x: ROAD9.x + ((i % 4) - 1.5) * ROAD9.gx, z: ROAD9.z + (i < 4 ? 0.5 : -0.5) * ROAD9.gz - 0.2 });
export const onRoad9 = (x, z, pad = 0) => Math.abs(x - ROAD9.x) < 3.3 + pad && Math.abs(z - ROAD9.z - 0.1) < 2.4 + pad;
export const roadDoor = () => ({ x: ROAD9.x, z: ROAD9.z + 2.35 });

// ---------- 진숲 조선소 (수리 부두: 잔교 끝 마당 동쪽) ----------
// 부두 서쪽은 걸어 다니는 마당, 동쪽은 배를 끌어 올리는 비탈길(슬립웨이)과 지붕. 사무실은 마당 북쪽에 있다
export const YARD = HARBOR.yard;
export const SHIP_OFFICE = { x: 64.45, z: 3.95, hw: 1.25, hd: 0.8 }; // 정면이 남쪽 +z
export const SLIP = { x0: 66.6, x1: 74.2, z0: 4.0, z1: 7.2 }; // 비탈길 (동쪽 끝이 물에 잠긴다)
export const shipDoor = () => ({ x: SHIP_OFFICE.x, z: SHIP_OFFICE.z + SHIP_OFFICE.hd + 1.0 });
// 새 배 나루 (배 만드는 사람만 하는 일 '새 배', 2026-12-27): 널길(isles.js HARBOR.dock) 남쪽 물에 두 줄로 세 척씩, 뱃머리가 동쪽 (js/boatpier.js)
export const BOAT_DOCK = { n: 6 };
export const dockSpot = (i) => ({ x: 70.2 + (i % 3) * 2.8 + (i > 2 ? 1.3 : 0), z: i > 2 ? 12.95 : 10.3 });
export const dockDoor = () => ({ x: 69.6, z: 8.85 });
// 수출할 새 배를 짓는 자리 (2026-12-08): 비탈길 위 받침. 일하는 곳은 비탈길 서쪽 끝 마당
export const NEW_SHIP = { x: SLIP.x0 + 2.6, z: (SLIP.z0 + SLIP.z1) / 2, door: { x: SLIP.x0 - 0.75, z: (YARD.z0 + YARD.z1) / 2 } };

// ---------- 마을 물가판: 열매 은행 북쪽, 레이싱 경기장 큰길로 가는 길가 (정면이 남쪽) ----------
export const ECON_BOARD = { x: 21.0, z: -7.7, rot: 0 };

// ---------- 길에 생기는 패인 곳 여덟 군데 ----------
// 둘레 길은 큰길과 만나는 곳(건널목)을 피한 각도, 큰길은 길이의 몇 분의 몇 되는 곳. 차로 가운데에서 조금 비켜 난다
// 각도는 시내 가운데에서 잰다 (0도 동쪽, 90도 남쪽 놀이동산 큰길). 이름은 양옆 큰길로 짓는다
const RING_AT = [['rd1', 64, '둘레 길 (놀이동산과 바닷가 마을 사이)'], ['rd2', 114, '둘레 길 (놀이동산과 이웃 마을 사이)'], ['rd3', 159, '둘레 길 (이웃 마을과 보드게임 공원 사이)'],
  ['rd4', 300, '둘레 길 (숨바꼭질 숲과 레이싱 경기장 사이)'], ['rd5', 8, '둘레 길 (무역 항구 앞)']];
const AV_AT = [['rd6', 'field', 0.35, '마을 들판 가는 큰길'], ['rd7', 'air', 0.55, '비행장 가는 큰길'], ['rd8', 'race', 0.5, '레이싱 경기장 가는 큰길']];
export const ROAD_SPOTS = [
  ...RING_AT.map(([spot, deg, name]) => {
    const a = (deg * Math.PI) / 180, r = RING_ROAD.r + 0.9, ux = -Math.sin(a), uz = Math.cos(a); // 길 방향 (반시계)
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    return { spot, name, x, z, ux, uz, door: { x: x + ux * 1.3, z: z + uz * 1.3 } };
  }),
  ...AV_AT.map(([spot, id, f, name]) => {
    const A = AVENUES.find((q) => q.id === id), dx = A.x1 - A.x0, dz = A.z1 - A.z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const x = A.x0 + dx * f - uz * 0.8, z = A.z0 + dz * f + ux * 0.8;
    return { spot, name, x, z, ux, uz, door: { x: x + ux * 1.3, z: z + uz * 1.3 } };
  }),
];

// ---------- 배 ----------
export const SHIP_SPOT = { x: HARBOR.ship.x, z: HARBOR.ship.z, door: { x: 60.3, z: HARBOR.head.z1 - 0.7 } };
const bp = pierPoint(PIER.len - 3.6, 0);
const mp = pierPoint(PIER.len - 1.5, PIER.hw2 + 0.85); // sea.js MOOR와 같다
export const BOAT_SPOT = { x: mp.x, z: mp.z, door: { x: bp.x, z: bp.z } };

// ---------- 나무를 심지 않는 곳 (world.js buildCountry) ----------
const CAR_BOX = (() => { const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => carW(a * (CAR.hw + 1.2), b < 0 ? -CAR.hd - 1.2 : CAR.hd + 2.4)); return { x0: Math.min(...P.map((p) => p.x)), x1: Math.max(...P.map((p) => p.x)), z0: Math.min(...P.map((p) => p.z)), z1: Math.max(...P.map((p) => p.z)) }; })();
const CLEAR = [
  CAR_BOX,
  { x0: ROAD9.x - 3.4, x1: ROAD9.x + 3.4, z0: 37.6, z1: 43.4 }, // 무늬 길
  { x0: BUILD.x - BUILD.hw - 1.4, x1: BUILD_YARD.x1 + 1.0, z0: 31.0, z1: BUILD_YARD.z1 + 1.2 },
];
export function onFirms(x, z, pad = 0) {
  { const c = Math.cos(CAR.rot), s = Math.sin(CAR.rot), dx = x - CAR.x, dz = z - CAR.z; if (Math.abs(dx * c - dz * s - CAR_LOT.lx) < CAR_LOT.hw + 0.8 + pad && Math.abs(dx * s + dz * c - CAR_LOT.lz) < CAR_LOT.hd + 1.4 + pad) return true; } // 고친 차 마당
  return CLEAR.some((r) => x >= r.x0 - pad && x <= r.x1 + pad && z >= r.z0 - pad && z <= r.z1 + pad);
}

// ---------- 이름 ----------
export function firmSpot(spot) {
  const r = ROAD_SPOTS.find((q) => q.spot === spot);
  if (r) return { name: `${r.name} 패인 곳`, x: r.x, z: r.z, door: r.door, road: true };
  const b = CAR_BAYS.find((q) => q.id === spot);
  if (b) { const d = carDoor(b.lx), c = carW(b.lx, CAR.hd - 0.6); return { name: `자동차 공장 조립 칸 ${spot.slice(2)}`, x: c.x, z: c.z, lx: b.lx, door: d, bay: true }; }
  if (spot === 'sb_ship') return { name: '무역 항구에 댄 배', x: SHIP_SPOT.x, z: SHIP_SPOT.z, door: SHIP_SPOT.door, ship: true };
  if (spot === 'sb_boat') return { name: '바다 낚시 배', x: BOAT_SPOT.x, z: BOAT_SPOT.z, door: BOAT_SPOT.door, boat: true };
  if (spot === 'sb_new') return { name: '조선소 비탈길의 새 배', x: NEW_SHIP.x, z: NEW_SHIP.z, door: NEW_SHIP.door, slip: true };
  return null;
}
export const isFirmSpot = (spot) => /^(rd|cf)\d|^sb_/.test(String(spot));
export const isOilSpot = (spot) => /^oi\d/.test(String(spot)); // 진숲 정유 (js/oilisle.js가 그린다, 2026-12-25)
export const firmOf = (spot) => (/^rd/.test(spot) ? 'build' : /^cf/.test(spot) ? 'car' : /^sb_/.test(spot) ? 'ship' : isOilSpot(spot) ? 'oil' : null);
