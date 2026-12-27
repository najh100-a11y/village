// 진숲 어린이 마을 — 진숲 정유와 진숲 주유소의 자리, 기름 셈 (2026-12-25)
// 건의함: "정유 회사 만들었으면 좋겠어요. 이름은 '진숲 정유'로 … 자동차 계열의 탈것에 기름을 넣을 수 있게 … 주유소를 추가해 주세요."
// 정유소는 북쪽 먼바다의 따로 떨어진 섬(isles.js OUT_ISLES 'oil')에 있고, 주유소는 시내 둘레 길 바로 바깥(언덕 큰길과 레이싱 경기장 큰길 사이)에 있다.
// 일하는 자리 이름(spot) oi1~oi3은 서버(sql/2026-12-25-oil.sql kids__works_spots)와 같아야 한다.
import { outById, RING_ROAD } from './isles.js';
import { vehByN } from './vehicles-data.js';

// ---------- 정유소 섬 (섬 가운데에서 잰 좌표: x 동쪽, z 남쪽) ----------
export const OIL = outById('oil');
export const oilW = (x, z) => ({ x: OIL.x + x, z: OIL.z + z });
// 증류탑 셋: 뒤(북쪽)에 나란히. door는 탑 앞 계기판
export const TOWERS = [
  { id: 'oi1', x: -5.2, z: -5.6, h: 6.4, r: 0.78, door: { x: -5.2, z: -2.5 } },
  { id: 'oi2', x: 0, z: -6.2, h: 7.8, r: 0.9, door: { x: 0, z: -2.9 } },
  { id: 'oi3', x: 5.2, z: -5.6, h: 6.4, r: 0.78, door: { x: 5.2, z: -2.5 } },
];
// 원유 탱크 둘(서쪽)과 나눈 기름 탱크 셋(동쪽)
export const CRUDE_TANKS = [{ x: -12.2, z: -6.6, r: 2.0, h: 2.7 }, { x: -13.6, z: -1.4, r: 2.0, h: 2.7 }];
export const FUEL_TANKS = [
  { x: 11.0, z: -8.0, r: 1.35, h: 2.4, name: '휘발유', col: '#F2C94C' },
  { x: 13.4, z: -4.6, r: 1.35, h: 2.4, name: '등유', col: '#5FA8D8' },
  { x: 14.0, z: -0.9, r: 1.35, h: 2.4, name: '경유', col: '#6DBE5A' },
];
export const OIL_OFFICE = { x: -8.0, z: 5.6, hw: 2.5, hd: 1.6, door: 2.7 }; // 사무실 정면이 남쪽
export const RACK = { x: 8.6, z: 5.0, hw: 2.7, hd: 1.35 }; // 기름차 싣는 곳 (탱크차 한 대)
export const PLANT = { x0: -16.0, x1: 16.0, z0: -10.4, z1: 9.4 }; // 콘크리트 마당 (섬 모양으로 잘린다)
export const TANKER = { x: 1.0, z: -28.5, len: 15 }; // 북쪽 바다에 댄 원유 실은 배 (꾸밈)

// ---------- 진숲 주유소 (주유소 좌표: lx 정면을 보고 오른쪽, lz 정면(둘레 길) 쪽) ----------
const GA = (314 * Math.PI) / 180, GU = { x: Math.cos(GA), z: Math.sin(GA) }, GR = RING_ROAD.r + RING_ROAD.hw + 6.4;
export const GAS = { x: GU.x * GR, z: GU.z * GR, rot: Math.atan2(-GU.x, -GU.z), hw: 5.6, z0: -6.0, z1: 6.7 };
export function gasW(lx, lz) { const c = Math.cos(GAS.rot), s = Math.sin(GAS.rot); return { x: GAS.x + lx * c + lz * s, z: GAS.z - lx * s + lz * c }; }
export function gasLocal(x, z) { const c = Math.cos(GAS.rot), s = Math.sin(GAS.rot), dx = x - GAS.x, dz = z - GAS.z; return { lx: dx * c - dz * s, lz: dx * s + dz * c }; }
export const KIOSK = { lx: 0, lz: -4.3, hw: 2.7, hd: 1.2 };
export const PUMPS = [{ lx: -1.65, lz: 0.6 }, { lx: 1.65, lz: 0.6 }];
export const GAS_DOOR = { lx: 0, lz: 0.7 };

// 열기구 들판 (정유 기술자만 하는 일 '열기구', 2026-12-27): 주유소 서쪽, 둘레 길과 숨바꼭질 숲 사이 풀밭. 둘레 길을 따라 다섯 자리 (js/balloonfield.js)
const BF = (deg, r) => ({ x: Math.cos((deg * Math.PI) / 180) * r, z: Math.sin((deg * Math.PI) / 180) * r });
export const BALLOON_FIELD = { n: 5, a0: 267, step: 4.15, r: 37.0, sign: BF(286.6, 35.4) };
export const balloonSpot = (i) => BF(BALLOON_FIELD.a0 + i * BALLOON_FIELD.step, BALLOON_FIELD.r);
export const balloonDoor = () => BF(BALLOON_FIELD.a0 + 2 * BALLOON_FIELD.step, 35.1);
export function onBalloon(x, z, pad = 0) { const r = Math.hypot(x, z), a = ((Math.atan2(z, x) * 180) / Math.PI + 360) % 360, k = (pad * 57.3) / 37; return r > 34 - pad && r < 39.4 + pad && a > 262.6 - k && a < 287.2 + k; }

// 나무와 꽃을 심지 않는 곳 (world.js): 주유소 마당, 열기구 들판
export function onOil(x, z, pad = 0) {
  if (onBalloon(x, z, pad)) return true;
  const p = gasLocal(x, z);
  return Math.abs(p.lx) <= GAS.hw + 0.5 + pad && p.lz >= GAS.z0 - 0.5 - pad && p.lz <= GAS.z1 + pad;
}
export function oilSpot(spot) {
  const t = TOWERS.find((q) => q.id === spot);
  if (!t) return null;
  const w = oilW(t.x, t.z), d = oilW(t.door.x, t.door.z);
  return { name: `증류탑 ${spot.slice(2)}호`, x: w.x, z: w.z, door: d, tower: true, h: t.h };
}

// ---------- 기름 ----------
// 기름으로 가는 탈것: 오토바이와 자동차. 자전거와 등에 타는 동물, 빌린 자전거는 기름이 들지 않는다
export const isEngine = (n) => { const v = vehByN(n); return !!v && (v.kind === 'moto' || v.kind === 'car'); };
export const FUEL = { cap: 6000, per: 3000, price: 1, low: 0.2 }; // 가득 6km, 열매 하나에 3km (서버 kids__fuel_conf와 같다)
// 원유를 데워 나눌 때 위에서부터 (끓는 온도가 낮은 것이 위). 확인: 미국 에너지정보청(EIA) 「Refining crude oil: the refining process」
export const FRACTIONS = [['가스', '🔥', '부엌 가스불'], ['휘발유', '🚗', '자동차'], ['등유', '✈️', '비행기와 난로'], ['경유', '🚚', '트럭과 버스'], ['무거운 기름', '🛣️', '큰 배와 아스팔트']];
