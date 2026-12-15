// 진숲 어린이 마을 — 진숲 쉼터 자료 (2026-12-15)
// 아이 건의 '카페 아니면 힐링 할 수 있는 곳 만들어 주세요'를 목사님이 적용하자고 했다.
// 갯벌 북쪽 끝 바닷가에 걸친 나무 데크(js/isles.js의 CAFE) 위의 작은 카페. 주문 창에서 마실 것을 받아(열매는 들지 않는다)
// 바다가 보이는 의자에 앉아 쉬고, '숨 고르기'와 '쉼 말씀'을 본다. 서버와 주고받는 것은 없다.
import { CAFE } from './isles.js';

// 주문 창 오두막 (데크 북동쪽, 남쪽을 본다). door: 주문 창 앞에 서는 곳
export const CAFE_HUT = { x: -72.8, z: -8.4, w: 3.2, d: 1.9 };
export const CAFE_DOOR = { x: -72.8, z: -6.7 };
// 탁자 둘 (탁자마다 북쪽·남쪽에 의자 둘)과 바다를 보는 긴 의자 하나 (서쪽 난간 앞, 바다 쪽을 본다)
export const CAFE_TABLES = [{ x: -79.0, z: -5.6 }, { x: -76.0, z: -5.6 }];
export const CAFE_SEA_BENCH = { x: -80.05, z: -8.0, ry: -Math.PI / 2 };
export { CAFE };

// 마실 것 (열매는 들지 않는다). col: 잔에 담긴 빛깔, hot: 김이 오른다
export const DRINKS = [
  { id: 'cocoa', name: '따뜻한 코코아', icon: '☕', col: '#7B4B32', hot: true },
  { id: 'barley', name: '보리차', icon: '🍵', col: '#C98F4E', hot: true },
  { id: 'yuja', name: '유자차', icon: '🍯', col: '#F2C14E', hot: true },
  { id: 'strawberry', name: '딸기 우유', icon: '🍓', col: '#F6A8BE', hot: false },
  { id: 'banana', name: '바나나 우유', icon: '🍌', col: '#F7E08A', hot: false },
  { id: 'lemon', name: '레몬에이드', icon: '🍋', col: '#F4F1A0', hot: false },
];
export const drinkById = (id) => DRINKS.find((d) => d.id === id) || null;
export const CUP_SEC = 150; // 잔을 들고 있는 시간 (초)

// 쉼 말씀: 마태복음 11장 28~29절 (개역한글. Blue Letter Bible의 Korean(KOR) 본문에서 옮기고, 29절이 YouVersion 개역한글(KRV)과 같은 것을 확인)
export const REST_VERSE = {
  text: ['수고하고 무거운 짐진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라', '나는 마음이 온유하고 겸손하니 나의 멍에를 메고 내게 배우라 그러면 너희 마음이 쉼을 얻으리니'],
  ref: '마태복음 11:28~29',
};

// 숨 고르기: 들이쉬기 4초, 내쉬기 6초를 세 번 (약 30초)
export const BREATH = { inSec: 4, outSec: 6, rounds: 3 };
