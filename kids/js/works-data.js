// 진숲 어린이 마을 — 마을 일터: 진숲 목공소와 진숲 전력 회사의 자리와 이름 (2026-12-08)
// 진숲 자동차, 진숲 건설, 진숲 조선소의 자리는 js/firms-data.js에 있고, 이름과 일 종류는 여기에 함께 둔다
// 일터는 시내에서 마을 들판으로 가는 큰길(205도) 양쪽에 있다. 길 남쪽(시내에서 보아 왼쪽)에 목공소와 나무 마당,
// 길 북쪽에 전력 회사 관리소와 태양광 판 여섯 장, 그 북쪽 바닷가 모래밭(새벽 언덕과 들판 사이 작은 만)에 풍력 발전기 세 대가 있다.
// 자리는 일터 좌표(s: 시내 가운데에서 큰길을 따라 간 거리, t: 큰길에서 북쪽으로 떨어진 거리)로 적고 wkW로 마을 좌표로 바꾼다.
// 고장 자리 이름(spot)은 서버(sql/2026-12-08-works.sql kids__works_spots)와 같아야 한다.
import { AVENUES } from './isles.js';
import { firmSpot } from './firms-data.js';
import { oilSpot } from './oil-data.js';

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
// 새들의 나무 (목수만 하는 일 '마을 새집', 2026-12-27): 목공소와 둘레 길 사이 풀밭. 카메라가 남쪽에서 보므로 새집을 남쪽으로 둘러 단다 (js/birdtree.js)
export const BIRD_TREE = { x: -36.2, z: -8.2, r: 0.45 };
// 별빛 마당 (전기 기술자만 하는 일 '별빛 장식', 2026-12-27): 태양광판 뒤, 풍력 발전기 앞 풀밭. 두 줄로 네 개씩, 모두 남쪽(카메라)을 본다. 뒷줄은 조금 높이 단다 (js/lightyard.js)
export const LIGHT_YARD = { n: 8, sign: wkW(47.4, 10.9) };
export const lightSpot = (i) => ({ ...wkW(49.4 + (i % 4) * 2.7 + (i > 3 ? 1.35 : 0), i > 3 ? 13.7 : 11.2), up: i > 3 ? 0.75 : 0 });
export const lightDoor = () => wkW(53.4, 9.7);
const CLEAR = [
  { s0: 46.6, s1: 60.2, t0: 9.4, t1: 15.0 }, // 별빛 마당
  { s0: 33.8, s1: 38.6, t0: -11.4, t1: -5.2 }, // 새들의 나무 둘레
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
  oil: { name: '진숲 정유', icon: '🛢️', short: '정유' }, // 2026-12-25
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
  // 다른 나라 수출 주문 (2026-12-08, sql/2026-12-08-exports.sql)
  shipbuild: { verb: '배 짓기', icon: '🚢', tag: '새 배', done: '지었어요', when: '지으면' },
  furniture: { verb: '가구 만들기', icon: '🪑', tag: '가구', done: '만들었어요', when: '만들면' },
  bakeorder: { verb: '빵 굽기', icon: '📦', tag: '빵 상자', done: '구워 담았어요', when: '구워 담으면' },
  // 진숲 정유 (2026-12-25, sql/2026-12-25-oil.sql)
  refine: { verb: '기름 나누기', icon: '🛢️', tag: '정유', done: '나눠 담았어요', when: '나눠 담으면' },
};
export const CAUSE = {
  wind: '센 바람에 부서졌어요', old: '오래 써서 낡았어요', dust: '먼지가 앉았어요', snow: '눈이 덮였어요', check: '월요일 정기 점검이에요',
  rain: '큰비에 길이 패었어요', thaw: '얼었던 땅이 녹으면서 길이 패었어요', order: '자동차 주문이 들어왔어요', barnacle: '배 밑바닥에 따개비가 붙었어요',
  export: '다른 나라에서 수출 주문이 들어왔어요', crude: '원유를 실은 배가 들어왔어요', low: '주유소 기름이 모자라요',
};
export const AUTO = { rain: '비가 먼지를 씻었어요', melt: '눈이 녹았어요', outside: '바깥 기술자가 점검했어요 (전력 회사가 열매 4개를 냈어요)', late: '기한이 지나 수출 주문이 끝났어요' };

// ---------- 다른 나라 수출 주문 (2026-12-08) ----------
// 나라는 모두 지어낸 나라다 (서버 kids__export_make의 나라 목록과 같다). 국기도 지어낸 무늬: 줄 셋의 색과 가운데 그림
export const COUNTRY = {
  '해바라기 나라': { flag: ['#F6C84C', '#7BB661', '#F6C84C'], mark: '🌻', hi: '해바라기 나라에서 인사해요!' },
  '눈꽃 나라': { flag: ['#FFFFFF', '#8CC4EA', '#FFFFFF'], mark: '❄️', hi: '눈꽃 나라는 겨울이 길대요.' },
  '모래언덕 나라': { flag: ['#E9C58A', '#C98A4B', '#E9C58A'], mark: '🐪', hi: '모래언덕 나라는 사막 나라예요.' },
  '무지개섬 나라': { flag: ['#EF6B6B', '#F6D55C', '#6BB7E8'], mark: '🌈', hi: '무지개섬 나라는 바다 건너 섬나라예요.' },
  '솔방울 나라': { flag: ['#3E8F4A', '#A8D08D', '#3E8F4A'], mark: '🌲', hi: '솔방울 나라는 숲이 많대요.' },
  '파도 나라': { flag: ['#2F6FA8', '#FFFFFF', '#2F6FA8'], mark: '🌊', hi: '파도 나라는 바닷가 나라예요.' },
  '구름다리 나라': { flag: ['#B9A3E3', '#FFFFFF', '#B9A3E3'], mark: '☁️', hi: '구름다리 나라는 높은 산 나라예요.' },
};
// 수출하는 물건: 이름, 셈하는 말, 회사, 일 종류, 이야기 (값은 서버가 정한다)
export const PRODUCT = {
  car: { name: '자동차', unit: '대', icon: '🚗', account: 'car', kind: 'assemble', story: '새 길이 생겨서 자동차가 필요하대요' },
  ship: { name: '배', unit: '척', icon: '🚢', account: 'ship', kind: 'shipbuild', story: '섬과 섬을 오갈 배가 필요하대요' },
  furniture: { name: '가구', unit: '점', icon: '🪑', account: 'wood', kind: 'furniture', story: '새 도서관에 놓을 의자와 책상이 필요하대요' },
  bread: { name: '빵 상자', unit: '상자', icon: '📦', account: 'bake', kind: 'bakeorder', story: '나라 잔치에 나눠 먹을 빵이 필요하대요' },
  fuel: { name: '연료', unit: '통', icon: '🛢️', account: 'oil', kind: 'refine', story: '겨울에 난로를 피울 기름이 필요하대요' },
};
// 수출 일감을 하는 곳: 목공소 작업대(wf), 빵집 오븐(bk)은 회사 건물 안에서, 새 배(sb_new)는 조선소 비탈길에서
export const EXPORT_HOUSE = { wf: { door: 'co_wood', name: '진숲 목공소' }, bk: { door: 'bakery', name: '진숲 빵집' } };
export const houseOf = (spot) => EXPORT_HOUSE[String(spot).slice(0, 2)] || null;
// 서버 kids__wood_items와 같다: 목공소가 만든 나무 가구 (열매 상점에서 팔리면 값의 90%가 목공소 매출)
export const WOOD_ITEMS = ['h_bed', 'h_desk', 'h_chair', 'h_shelf', 'h_table', 'h_toys', 'h_bunk', 'h_drawer', 'h_dresser', 'h_coffee', 'h_rocking',
  'h_dtable', 'h_cupboard', 'y_bench', 'y_swing', 'y_birdhouse', 'y_picnic', 'y_doghouse', 'y_hutch', 'h_xcrib'];

// 자리 이름 → { name, x, z (고장 표시), door: {x, z} (서서 일하는 곳), bench (벤치 번호, 마을이 정한다) }
export function spotInfo(spot) {
  const f = firmSpot(spot) || oilSpot(spot);
  if (f) return f;
  const b = AV_BENCHES.find((q) => q.spot === spot);
  if (b) return { name: b.name, x: b.x, z: b.z, ry: b.ry, bench: true };
  const o = OLD_BENCHES.find((q) => q.spot === spot);
  if (o) return { name: o.name, benchIndex: o.i, bench: true };
  const w = WOOD_SPOTS.find((q) => q.spot === spot);
  if (w) return { name: w.name, x: w.x, z: w.z, door: w.door };
  const p = PANELS.find((q) => q.id === spot);
  if (p) { const c = wkW(p.s, p.t), d = wkW(p.s, p.door); return { name: `태양광 판 ${spot.slice(2)}`, x: c.x, z: c.z, door: d, panel: true }; }
  const wf = /^wf(\d)$/.exec(spot), bk = /^bk(\d)$/.exec(spot);
  if (wf) { const d = wkW(WOOD_SHOP.s, WOOD_SHOP.t + WOOD_SHOP.door); return { name: `목공소 작업대 ${wf[1]}`, x: d.x, z: d.z, door: d, house: 'co_wood' }; }
  if (bk) return { name: `빵집 오븐 ${bk[1]}`, house: 'bakery' };
  const t = TURBINES.find((q) => q.id === spot);
  if (t) { const c = wkW(t.s, t.t), d = wkW(POWER_HOUSE.s, POWER_HOUSE.t - POWER_HOUSE.door); return { name: `풍력 발전기 ${spot.slice(2)}`, x: c.x, z: c.z, door: d, turbine: true }; }
  return { name: spot };
}
