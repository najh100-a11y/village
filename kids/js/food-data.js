// 진숲 어린이 마을 — 진숲 방앗간·빵집과 배고픔: 이름, 자리, 숫자 (2026-12-08)
// 숫자와 규칙은 모두 서버(sql/2026-12-08-bakery.sql)가 정한다. 여기 값은 서버가 아직 답하지 않았을 때 보여 줄 기본값이다.
// 방앗간(풍차)은 마을 들판 북동쪽 빈터, 빵집은 광장 남동쪽(마을 식탁 북쪽)에 있다.

import { BREADS } from './baker-data.js';

export const FOOD = {
  flour: { name: '밀가루', unit: '봉지' },
  bread: { name: '빵', unit: '개', icon: '🍞' },
  // 빵 말고 다른 먹을거리 (2026-12-22 건의함). 값과 배부름은 서버 kids__food_menu가 정한다
  riceball: { name: '주먹밥', unit: '개', icon: '🍙', about: '한입에 쏙! 작고 동글동글해요' },
  porridge: { name: '호박죽', unit: '그릇', icon: '🥣', about: '따끈하고 달콤해요' },
  sandwich: { name: '과일 샌드위치', unit: '개', icon: '🥪', about: '과일이 듬뿍 들어서 든든해요' },
  ...BREADS, // 제빵사가 구운 오늘의 빵 (2026-12-27)
};
export const SPECIAL = Object.keys(BREADS);
export const MENU = ['riceball', 'porridge', 'sandwich'];
export const FOOD_CONF = { price: 2, hunger: true, minutes: 40, mill: 3, bake: 2, eat: 40, dish: 20, hungry: 30, peckish: 60, full: 95, stuff: 1, give_day: 5, tax: 10, snack: 3, snack_day: 10 };

// 배부름 단계: 든든해요(60 이상), 출출해요(30~59), 배고파요(30 미만: 천천히 걷고 달리기를 못 한다)
export function bellyLevel(full, c = FOOD_CONF) {
  const f = Number(full);
  if (!Number.isFinite(f)) return 'full';
  return f < c.hungry ? 'hungry' : f < c.peckish ? 'peckish' : 'full';
}
export const BELLY = {
  full: { name: '든든해요', icon: '😋', color: '#6BCB77' },
  peckish: { name: '출출해요', icon: '🙂', color: '#F2C94C' },
  hungry: { name: '배고파요', icon: '😣', color: '#EF8A6F' },
};
export const HUNGRY_SPEED = 0.6; // 배고프면 걷는 빠르기 (보통의 60%)

// 진숲 방앗간 (풍차): 마을 들판 북동쪽 빈터. 정면(문)이 남쪽(+z)
export const MILL = { x: -63.0, z: -51.5, r: 2.0, door: 3.0 };
// 진숲 빵집: 광장 남동쪽, 마을 식탁 북쪽 잔디밭. 문이 북쪽(광장에서 오는 길 쪽), 뒤쪽(남쪽)에도 간판과 창이 있다
export const BAKERY = { x: 8.5, z: 8.0, hw: 2.6, hd: 2.0, rot: Math.PI, door: 3.2 };
// 제빵사가 구운 '오늘의 빵' 진열대 (2026-12-27): 빵집 동쪽 잔디밭. 카메라가 남쪽에서 보므로 앞이 남쪽을 본다
export const BREAD_STAND = { x: 12.85, z: 6.5, rot: 0.12, s: 1.3 };
// 시내 나무를 심지 않는 곳 (world.js 시내 나무: 빵집 자리)
export function onBakery(x, z, pad = 0) {
  return Math.abs(x - BAKERY.x) < BAKERY.hw + 0.8 + pad && Math.abs(z - BAKERY.z) < BAKERY.hd + 0.8 + pad;
}

// 밀가루 봉지 그림 (작은 SVG)
export function flourSvg(size = 22) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', String(size)); s.setAttribute('height', String(size)); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<path d="M6 7.5 7.5 4h9L18 7.5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="#F4EBDD" stroke="#B8946A" stroke-width="1.4" stroke-linejoin="round"/>'
    + '<path d="M6.5 7.5h11" stroke="#B8946A" stroke-width="1.4"/><path d="M12 10.5c-1.6 1.2-1.6 4.2 0 6 1.6-1.8 1.6-4.8 0-6z" fill="#E2B95A"/><path d="M12 11v8" stroke="#B8946A" stroke-width="1"/>';
  return s;
}
