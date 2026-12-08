// 진숲 어린이 마을 — 마을 일터: 진숲 목공소와 진숲 전력 회사의 자리와 이름 (2026-12-08)
// 진숲 자동차, 진숲 건설, 진숲 조선소의 자리는 js/firms-data.js에 있고, 이름과 일 종류는 여기에 함께 둔다
// 일터는 시내에서 마을 들판으로 가는 큰길(205도) 양쪽에 있다. 길 남쪽(시내에서 보아 왼쪽)에 목공소와 나무 마당,
// 길 북쪽에 전력 회사 관리소와 태양광 판 여섯 장, 그 북쪽 바닷가 모래밭(새벽 언덕과 들판 사이 작은 만)에 풍력 발전기 세 대가 있다.
// 자리는 일터 좌표(s: 시내 가운데에서 큰길을 따라 간 거리, t: 큰길에서 북쪽으로 떨어진 거리)로 적고 wkW로 마을 좌표로 바꾼다.
// 고장 자리 이름(spot)은 서버(sql/2026-12-08-works.sql kids__works_spots)와 같아야 한다.
import { AVENUES } from './isles.js';
import { firmSpot } from './firms-data.js';

const A = (205 * Math.PI) / 180, CA = Math.cos(A), SA = Math.sin(A);
export const WK_ROT = -A; // 일터 묶음의 rotation.y (묶음의 x축이 s, z축이 t)
export function wkW(s, t) { return { x: s * CA - t * SA, z: s * SA + t * CA }; }
export function wkLocal(x, z) { return { s: x * CA + z * SA, t: -x * SA + z * CA }; }

// 건물과 마당 (일터 좌표, hw는 s 방향 반 길이, hd는 t 방향 반 길이)
export const WOOD_SHOP = { s: 41.5, t: -5.3, hw: 3.0, hd: 1.7, door: 2.35 }; // 문은 큰길(+t) 쪽
export const LUMBER = { s0: 46.6, s1: 53.4, t0: -6.6, t1: -3.4 }; // 나무 마당: 통나무 더미, 널빤지, 톱질 받침
export const POWER_HOUSE = { s: 48.6, t: 4.9, hw: 1.6, hd: 1.3, door: 2.0 }; // 문은 큰길(-t) 쪽
export const PANEL = { w: 2.2, d: 1.3 };
// 태양광 판 여섯 장: 앞줄(큰길 쪽) 셋, 뒷줄 셋. 판은 큰길 쪽(남남서)을 보고 기울어 있다. door는 판 앞에 서는 곳 (t)
export const PANELS = [
  { id: 'pv1', s: 52.6, t: 4.6, door: 3.1 }, { id: 'pv2', s: 55.2, t: 4.6, door: 3.1 }, { id: 'pv3', s: 57.8, t: 4.6, door: 3.1 },
  { id: 'pv4', s: 52.6, t: 7.9, door: 6.35 }, { id: 'pv5', s: 55.2, t: 7.9, door: 6.35 }, { id: 'pv6', s: 57.8, t: 7.9, door: 6.35 },
];
// 풍력 발전기 세 대 (바닷가 모래밭, 걸어 들어갈 수 없는 곳). 점검은 전력 회사 관리소에서 한다
export const TURBINES = [{ id: 'wt1', s: 53.6, t: 16.2 }, { id: 'wt2', s: 57.6, t: 18.6 }, { id: 'wt3', s: 61.4, t: 16.4 }];
export const TOWER_H = 9.2, ROTOR_R = 3.0;

// 나무를 심지 않는 곳 (world.js buildCountry): 일터 건물, 마당, 태양광 판 둘레
const CLEAR = [
  { s0: 37.0, s1: 54.6, t0: -8.0, t1: -2.0 },
  { s0: 45.6, s1: 60.2, t0: 2.0, t1: 10.4 },
];
export function onWorks(x, z, pad = 0) {
  const { s, t } = wkLocal(x, z);
  return CLEAR.some((r) => s >= r.s0 - pad && s <= r.s1 + pad && t >= r.t0 - pad && t <= r.t1 + pad);
}

// ---------- 고칠 곳 (목공소) ----------
// 큰길마다 벤치 하나 (시내에서 보아 큰길 왼쪽, 큰길을 본다). 들판 큰길은 길이 길어서 이정표 건너편(북쪽)에 둔다
const AV_NAME = { pool: '바닷가 마을', park: '놀이동산', nbr: '이웃 마을', board: '보드게임 공원', hide: '숨바꼭질 숲', race: '레이싱 경기장', field: '마을 들판', cave: '새벽 언덕' };
function avenueBench(a) {
  const dx = a.x1 - a.x0, dz = a.z1 - a.z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  if (a.id === 'field') { const p = wkW(44.6, 3.3); return { x: p.x, z: p.z, ry: Math.atan2(SA, -CA) }; } // +t 쪽, -t를 본다
  // 왼쪽(시내에서 바깥을 보며): (uz, -ux)
  const nx = uz, nz = -ux, d = a.hw + 1.3, f = a.id === 'cave' ? 0.62 : 0.5;
  const x = a.x0 + dx * f + nx * d, z = a.z0 + dz * f + nz * d;
  return { x, z, ry: Math.atan2(-nx, -nz) };
}
export const AV_BENCHES = AVENUES.filter((a) => AV_NAME[a.id]).map((a) => ({ spot: 'bn_' + a.id, name: `${AV_NAME[a.id]} 길 벤치`, ...avenueBench(a) }));
// 예전부터 있던 벤치 (world.js 벤치 번호): 연못을 보는 벤치 2, 내 집 가는 길 벤치 7
export const OLD_BENCHES = [{ spot: 'bn_pond', name: '연못 벤치', i: 2 }, { spot: 'bn_home', name: '내 집 가는 길 벤치', i: 7 }];
// 나무 다리와 데크: 무역 항구 잔교 난간, 반짝 연못 낚시터 데크
export const WOOD_SPOTS = [
  { spot: 'dock', name: '무역 항구 잔교 난간', x: 50.5, z: 6.55, door: { x: 50.5, z: 5.75 } },
  { spot: 'yard', name: '낚시터 나무 데크', x: -5.7, z: 13.85, door: { x: -4.85, z: 14.45 } },
];

// ---------- 이름과 말 ----------
export const COMPANY = {
  wood: { name: '진숲 목공소', icon: '🪚', short: '목공소' },
  power: { name: '진숲 전력', icon: '⚡', short: '전력 회사' },
  air: { name: '진숲 비행장', icon: '🛩️', short: '비행장' },
  car: { name: '진숲 자동차', icon: '🚗', short: '자동차' },
  build: { name: '진숲 건설', icon: '🏗️', short: '건설' },
  ship: { name: '진숲 조선소', icon: '⚓', short: '조선소' },
  bake: { name: '진숲 빵집', icon: '🥖', short: '빵집' },
  village: { name: '마을 살림', icon: '🏛️', short: '마을 살림' },
};
export const KIND = {
  repair: { verb: '고치기', icon: '🔨', tag: '고장', done: '고쳤어요', when: '고치면' },
  clean: { verb: '닦기', icon: '🧽', tag: '먼지', done: '닦았어요', when: '닦으면' },
  snow: { verb: '눈 치우기', icon: '❄️', tag: '눈', done: '눈을 치웠어요', when: '치우면' },
  inspect: { verb: '점검하기', icon: '🔧', tag: '점검', done: '점검했어요', when: '점검하면' },
  pave: { verb: '길 메우기', icon: '🚧', tag: '패인 곳', done: '메웠어요', when: '메우면' },
  assemble: { verb: '조립하기', icon: '🔩', tag: '조립', done: '조립했어요', when: '조립하면' },
  boatfix: { verb: '배 고치기', icon: '🔨', tag: '배 고장', done: '고쳤어요', when: '고치면' },
  scrape: { verb: '따개비 떼기', icon: '🧽', tag: '따개비', done: '깨끗이 했어요', when: '떼어 내면' },
};
export const CAUSE = {
  wind: '센 바람에 부서졌어요', old: '오래 써서 낡았어요', dust: '먼지가 앉았어요', snow: '눈이 덮였어요', check: '월요일 정기 점검이에요',
  rain: '큰비에 길이 패었어요', thaw: '얼었던 땅이 녹으면서 길이 패었어요', order: '자동차 주문이 들어왔어요', barnacle: '배 밑바닥에 따개비가 붙었어요',
};
export const AUTO = { rain: '비가 먼지를 씻었어요', melt: '눈이 녹았어요', outside: '바깥 기술자가 점검했어요 (전력 회사가 열매 4개를 냈어요)' };
// 서버 kids__wood_items와 같다: 목공소가 만든 나무 가구 (열매 상점에서 팔리면 값의 90%가 목공소 매출)
export const WOOD_ITEMS = ['h_bed', 'h_desk', 'h_chair', 'h_shelf', 'h_table', 'h_toys', 'h_bunk', 'h_drawer', 'h_dresser', 'h_coffee', 'h_rocking',
  'h_dtable', 'h_cupboard', 'y_bench', 'y_swing', 'y_birdhouse', 'y_picnic', 'y_doghouse', 'y_hutch', 'h_xcrib'];

// 자리 이름 → { name, x, z (고장 표시), door: {x, z} (서서 일하는 곳), bench (벤치 번호, 마을이 정한다) }
export function spotInfo(spot) {
  const f = firmSpot(spot);
  if (f) return f;
  const b = AV_BENCHES.find((q) => q.spot === spot);
  if (b) return { name: b.name, x: b.x, z: b.z, ry: b.ry, bench: true };
  const o = OLD_BENCHES.find((q) => q.spot === spot);
  if (o) return { name: o.name, benchIndex: o.i, bench: true };
  const w = WOOD_SPOTS.find((q) => q.spot === spot);
  if (w) return { name: w.name, x: w.x, z: w.z, door: w.door };
  const p = PANELS.find((q) => q.id === spot);
  if (p) { const c = wkW(p.s, p.t), d = wkW(p.s, p.door); return { name: `태양광 판 ${spot.slice(2)}`, x: c.x, z: c.z, door: d, panel: true }; }
  const t = TURBINES.find((q) => q.id === spot);
  if (t) { const c = wkW(t.s, t.t), d = wkW(POWER_HOUSE.s, POWER_HOUSE.t - POWER_HOUSE.door); return { name: `풍력 발전기 ${spot.slice(2)}`, x: c.x, z: c.z, door: d, turbine: true }; }
  return { name: spot };
}
