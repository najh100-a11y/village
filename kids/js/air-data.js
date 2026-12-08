// 진숲 어린이 마을 — 진숲 비행장: 자리, 비행기 네 종류, 고리 코스, 상승 기류 (2026-12-08)
// 비행장은 시내 가운데에서 235도(북서) 쪽으로 104 떨어진 둥근 구역(반지름 24)이다 (js/isles.js AIR_ISLE).
// 자리는 비행장 좌표로 적는다: 비행장 가운데에서 입구(시내) 쪽이 a(+), 그 오른쪽 90도가 b(+). airW로 마을 좌표로 바꾼다.
// 비행기 값과 빌리는 값은 서버(sql/2026-12-08-air.sql)가 정한다. 여기 값은 화면과 체험판이 쓰는 처음 값이다.
// 마을 좌표 한 칸을 1m로 보고 빠르기를 km/h로 보여 준다.
import { AIR_ISLE } from './isles.js';

const I = AIR_ISLE, D2R = Math.PI / 180;
const UA = { x: -Math.cos(I.deg * D2R), z: -Math.sin(I.deg * D2R) }; // 입구(시내) 쪽
const VB = { x: -UA.z, z: UA.x };
export const AIR_ROT = Math.atan2(-UA.z, UA.x); // 비행장 묶음의 rotation.y (묶음의 x축이 a, z축이 b)
export function airW(a, b) { return { x: I.x + a * UA.x + b * VB.x, z: I.z + a * UA.z + b * VB.z }; }
export function airLocal(x, z) { const dx = x - I.x, dz = z - I.z; return { a: dx * UA.x + dz * UA.z, b: dx * VB.x + dz * VB.z }; }
export const AIR_VB = VB; // 활주로 방향 (+b)

// 활주로: a -10.5 ~ -5.5, b -20 ~ 20 (길이 40, 너비 5). 이륙은 b +17에서 -b 쪽으로
export const RUNWAY = { a0: -10.5, a1: -5.5, b0: -20, b1: 20, a: -8 };
export const APRON = { a0: -5.5, a1: 10.5, b0: -17.5, b1: 17.5 };
export const HANGAR = { a: 4.8, b: -12.1, ha: 3.6, hb: 4.6 }; // ha: a 방향 반 길이, hb: b 방향 반 길이. 큰 문은 -a(활주로) 쪽
export const TOWER = { a: 12.6, b: 13.4, r: 1.7, h: 9.2 };
export const WINDSOCK = { a: -13.0, b: -19.0 };
export const AIR_GATE_A = 22.6;
// 빌려주는 비행기가 서 있는 자리 (앞이 -a, 활주로 쪽)
export const RAMP = { glider: { a: 1.8, b: -3.6 }, trainer: { a: 1.8, b: 3.4 }, biplane: { a: 1.8, b: 9.2 }, seaplane: { a: 1.8, b: 14.9 } };

// ---------- 비행기 ----------
// max 가장 빠른 빠르기, stall 이보다 느리면 떨어진다(실속), lift 바퀴가 뜨는 빠르기, thrust 엔진 힘(가속), drag 공기 저항,
// pitch·roll 기수와 날개를 돌리는 빠르기(라디안/초), wing 날개 길이, water 물에 내릴 수 있는지, engine 엔진이 있는지, smoke 연기를 낼 수 있는지
export const PLANES = {
  trainer: { name: '연습용 경비행기', short: '경비행기', icon: '🛩️', price: 120, max: 30, stall: 10, lift: 13, thrust: 7.5, drag: 0.0083, pitch: 1.3, roll: 1.9, wing: 5.2,
    desc: '날개가 몸통 위에 달린 작은 비행기예요. 천천히 날아도 잘 뜨고 다루기 쉬워서 처음 배우기에 좋아요.' },
  glider: { name: '글라이더', short: '글라이더', icon: '🪁', price: 150, max: 34, stall: 8, lift: 10, thrust: 0, drag: 0.0035, pitch: 1.0, roll: 1.6, wing: 7.6, engine: false,
    desc: '엔진이 없는 비행기예요. 다른 비행기가 끌어 올려 준 뒤 날개로 미끄러지듯 날아요. 따뜻한 공기가 올라가는 상승 기류를 만나면 더 높이 올라가요.' },
  biplane: { name: '곡예 복엽기', short: '복엽기', icon: '✈️', price: 200, max: 33, stall: 9, lift: 12, thrust: 9.5, drag: 0.0085, pitch: 1.8, roll: 3.3, wing: 4.6, smoke: true,
    desc: '날개가 위아래 두 장인 비행기예요. 빙글빙글 돌기를 잘해서 곡예비행에 써요. 연기를 뿜으며 하늘에 그림을 그려요.' },
  seaplane: { name: '수상비행기', short: '수상비행기', icon: '🛥️', price: 250, max: 28, stall: 11, lift: 14, thrust: 7.0, drag: 0.0088, pitch: 1.0, roll: 1.5, wing: 5.6, water: true,
    desc: '바퀴 대신 물에 뜨는 플로트가 달려 있어서 바다 위에 내리고 바다에서 떠올라요.' },
};
export const PLANE_IDS = Object.keys(PLANES);
// 비행기 색 (서버와 같은 차례. 0번은 빌려주는 비행기 색)
export const PLANE_COLORS = [
  { name: '비행장 주황', body: '#F08A3C', trim: '#FFFDF7' },
  { name: '하늘 파랑', body: '#3D8BDB', trim: '#FFFDF7' },
  { name: '사과 빨강', body: '#E5484D', trim: '#FFFDF7' },
  { name: '숲 초록', body: '#3E9A5A', trim: '#F6D55C' },
  { name: '해바라기 노랑', body: '#F2C94C', trim: '#3B3B42' },
  { name: '라벤더 보라', body: '#8E6BD8', trim: '#FFFDF7' },
  { name: '구름 하양', body: '#F4F6F8', trim: '#3D8BDB' },
  { name: '밤하늘 남색', body: '#2E3F73', trim: '#F2C94C' },
];
export const RENT = { price: 3, minutes: 5 }; // 처음 값 (서버가 정한 값을 쓴다)

// ---------- 하늘 ----------
export const SKY = { ceiling: 150, bound: 210, center: { x: 0, z: -8 } }; // 가장 높이, 둘레 끝(가운데에서), 둘레 가운데
// 고리 코스: 열 개를 차례로 지난다. 첫 고리를 지나면 시간이 가고 열째 고리에서 멈춘다 (마을 좌표 x, 높이 y, z, 고리 방향 yaw는 다음 고리 쪽으로 정한다)
export const RINGS = [
  [-32, 16, -98], [8, 22, -90], [58, 20, -66], [88, 15, -18], [66, 13, 30], [18, 24, 72], [-36, 17, 58], [-62, 14, 6], [-86, 13, -34], [-64, 11, -66],
].map(([x, y, z]) => ({ x, y, z }));
export const RING_R = 5.5;
// 코스 길이 (고리 1에서 10까지 곧게 이은 거리). 서버가 너무 빠른 기록을 막는 데 쓴다 (kids_air_ring)
export const RING_LEN = RINGS.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - RINGS[i].x, p.y - RINGS[i].y, p.z - RINGS[i].z), 0);
// 상승 기류: 햇볕 받은 땅 위로 따뜻한 공기가 올라가는 곳 (글라이더가 올라탈 수 있다). 마을 좌표 x, z, 반지름 r
export const THERMALS = [{ x: 56, z: -46, r: 7 }, { x: -84, z: -30, r: 7 }, { x: 30, z: 44, r: 7 }, { x: -18, z: 30, r: 6 }];
export const THERMAL_LIFT = 4.2, THERMAL_TOP = 80;

// ---------- 배지 ----------
export const BADGES = {
  first_flight: { icon: '🛫', name: '첫 비행', how: '하늘로 날아올라요' },
  landing: { icon: '🛬', name: '사뿐히 착륙', how: '활주로에 살며시 내려요' },
  loop: { icon: '🔄', name: '공중제비', how: '기수를 계속 들어 하늘에서 한 바퀴 돌아요 (루프)' },
  roll: { icon: '🌀', name: '옆으로 한 바퀴', how: '날개를 한쪽으로 계속 기울여 옆으로 한 바퀴 돌아요 (롤)' },
  inverted: { icon: '🙃', name: '거꾸로 날기', how: '비행기를 뒤집어서 모두 3초 동안 날아요' },
  rings: { icon: '⭕', name: '고리 코스', how: '고리 열 개를 차례로 모두 지나요' },
  thermal: { icon: '🌤️', name: '상승 기류 타기', how: '글라이더로 상승 기류를 타고 올라가요' },
  sea: { icon: '🌊', name: '바다에 내리기', how: '수상비행기로 바다 위에 내려앉아요' },
};
export const BADGE_IDS = Object.keys(BADGES);

// 길 그물에 쓸 점들 (마을 좌표): 입구 길, 계류장 둘레, 격납고와 관제탑 앞, 활주로 옆
export function airRoadPoints() {
  const out = [], P = (a, b) => { const w = airW(a, b); out.push([w.x, w.z]); };
  for (let a = 21; a >= 11; a -= 3.3) P(a, 0);
  for (const b of [-16.5, -8, 0, 6.2, 12, 17]) P(-4.5, b);
  for (const b of [-16.5, -8, -2, 6.2, 12, 17]) P(8.5, b);
  for (const [a, b] of [[-0.6, -12.1], [12.6, 10.2], [10.5, 13.4], [5.2, -3.6], [5.2, 3.4], [5.2, 9.2], [5.2, 14.9], [-12.5, 0], [-12.5, -15], [-12.5, 15], [-3, 19.5], [-3, -19.5]]) P(a, b);
  return out;
}

