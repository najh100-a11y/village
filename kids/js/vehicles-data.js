// 진숲 어린이 마을 — 탈것 목록 (이름, 값, 빠르기). 모형과 타는 자세는 js/vehicles.js
// 값은 서버(sql/2026-11-29-vehicles-race.sql의 kids__item_price)와 같다. 빠르기(speed)는 마을에서 걷기 5.2, 달리기 8.6과 견준다.
// 경주 빠르기(rs)는 레이싱 섬 경주로에서 가속을 끝까지 눌렀을 때 가장 빠른 빠르기다. 부스터를 쓰면 RACE_BOOST배가 되는데,
// 부스터를 쓴 자전거도 오토바이보다, 부스터를 쓴 오토바이도 자동차보다 느리다 (9 × 1.3 = 11.7 < 12, 12 × 1.3 = 15.6 < 16).
export const VEHICLES = {
  vh_bike: { n: 1, kind: 'bike', name: '자전거', price: 50, speed: 9.0, rs: 9.0, icon: '🚲', color: '#4FA9DE',
    desc: '따르릉! 걷기보다 두 배 가까이 빨라요. 레이싱 섬 경주에서도 탈 수 있어요.' },
  vh_moto: { n: 2, kind: 'moto', name: '오토바이', price: 100, speed: 12.0, rs: 12.0, icon: '🛵', color: '#EF5B5B',
    desc: '부릉부릉! 자전거보다 빨라요. 섬과 섬 사이 다리도 금방 건너요.' },
  vh_car: { n: 3, kind: 'car', name: '자동차', price: 150, speed: 14.5, rs: 16.0, icon: '🚗', color: '#F7C948',
    desc: '빵빵! 지붕 없는 노란 자동차예요. 탈것 가운데 가장 빨라요.' },
};
export const VEH_IDS = Object.keys(VEHICLES);
// 레이싱 섬에서 빌려 타는 자전거 (탈것이 없는 아이도 경주할 수 있다. 빠르기는 자전거와 같다). RACE_BOOST는 부스터를 쓸 때 가장 빠른 빠르기에 곱하는 수
export const RENT_BIKE = { n: 4, kind: 'rent', name: '빌린 자전거', speed: 9.0, rs: 9.0, icon: '🚲', color: '#6CC24A' };
export const RACE_BOOST = 1.3;
const BY_N = [null, VEHICLES.vh_bike, VEHICLES.vh_moto, VEHICLES.vh_car, RENT_BIKE];
export const vehByN = (n) => BY_N[n] || null;
export const vehIdOf = (n) => (n >= 1 && n <= 3 ? VEH_IDS[n - 1] : null);
export const vehSpeed = (n) => (BY_N[n] ? BY_N[n].speed : 0);
// 경주 기록을 나누는 칸: 0 자전거(빌린 자전거 포함), 1 오토바이, 2 자동차
export const vehClass = (n) => (n === 2 ? 1 : n === 3 ? 2 : 0);
