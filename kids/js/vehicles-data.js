// 진숲 어린이 마을 — 탈것 목록 (종류, 값, 빠르기, 색, 부품). 모형과 타는 자세는 js/vehicles.js
// 종류마다 칸 번호(n)가 있다: 1 자전거 칸, 2 오토바이 칸, 3 자동차 칸. 마을 빠르기와 경주 빠르기, 경주 기록 칸은 칸 번호로 정하고,
// 같은 칸 안의 종류는 모양만 다르다. 값은 서버(sql/2026-11-29-vehicles-race.sql, sql/2026-11-29-vehicle-parts.sql의 kids__item_price)와 같다.
// 빠르기(speed)는 마을에서 걷기 5.2, 달리기 8.6과 견준다. 경주 빠르기(rs)는 레이싱 섬 경주로에서 가속을 끝까지 눌렀을 때 가장 빠른 빠르기다.
// 바퀴와 날개 부품은 경주 빠르기를 조금 올린다 (바퀴 2~5%, 날개 3%, 합쳐 8%까지). 부스터를 쓰면 RACE_BOOST배가 된다.
// 부품을 다 달고 부스터를 써도 한 단계 빠른 칸의 아무것도 안 단 탈것보다 느리다:
// 자전거 9 × 1.08 × 1.2 = 11.66 < 오토바이 12, 오토바이 12 × 1.08 × 1.2 = 15.55 < 자동차 16.
import { RIDE_PETS, MOUNT_SPEED } from './pets-data.js';
const BASE = {
  1: { kind: 'bike', speed: 9.0, rs: 9.0 },
  2: { kind: 'moto', speed: 12.0, rs: 12.0 },
  3: { kind: 'car', speed: 14.5, rs: 16.0 },
};
// 색 (산 탈것은 언제든 공짜로 바꾼다). 종류마다 처음 색이 있다
export const VEH_COLORS = [
  ['#EF5B5B', '빨강'], ['#F49A4C', '주황'], ['#F7C948', '노랑'], ['#9BD55A', '연두'], ['#4CAF6A', '초록'], ['#4FA9DE', '하늘'],
  ['#4D6FD8', '파랑'], ['#9A72D8', '보라'], ['#F48FB8', '분홍'], ['#F4F1EA', '하양'], ['#3A3640', '검정'], ['#A8714A', '갈색'],
];
// 종류: model은 js/vehicles.js의 모형 이름, color는 처음 색 번호 (VEH_COLORS)
const T = (n, model, name, price, icon, color, desc) => ({ n, ...BASE[n], model, name, price, icon, color, desc });
export const VEHICLES = {
  vh_bike: T(1, 'bike', '자전거', 50, '🚲', 5, '따르릉! 걷기보다 두 배 가까이 빨라요. 레이싱 경주에서도 탈 수 있어요.'),
  vh_bike_mtb: T(1, 'mtb', '산악자전거', 70, '🚵', 1, '굵은 바퀴와 튼튼한 앞 받침이 달린 자전거예요. 빠르기는 자전거와 같아요.'),
  vh_bike_tri: T(1, 'tri', '세발자전거', 60, '🚲', 8, '바퀴가 셋이라 넘어지지 않아요. 앞바퀴 페달을 굴려요. 빠르기는 자전거와 같아요.'),
  vh_moto: T(2, 'scooter', '오토바이', 100, '🛵', 0, '부릉부릉! 자전거보다 빨라요. 둘레 길과 큰길을 금방 달려요.'),
  vh_moto_race: T(2, 'sportbike', '경주용 오토바이', 140, '🏍️', 6, '몸을 숙이고 타는 날렵한 오토바이예요. 빠르기는 오토바이와 같아요.'),
  vh_moto_dirt: T(2, 'dirt', '산악 오토바이', 130, '🏍️', 3, '높이 솟은 흙받이와 울퉁불퉁 바퀴가 달렸어요. 빠르기는 오토바이와 같아요.'),
  vh_car: T(3, 'roadster', '자동차', 150, '🚗', 2, '빵빵! 지붕 없는 꼬마 자동차예요. 탈것 가운데 가장 빨라요.'),
  vh_car_sport: T(3, 'sport', '스포츠카', 220, '🏎️', 0, '납작하고 날렵한 스포츠카예요. 빠르기는 자동차와 같아요.'),
  vh_car_jeep: T(3, 'jeep', '지프', 200, '🚙', 4, '큰 바퀴와 튼튼한 막대가 달린 산길 자동차예요. 빠르기는 자동차와 같아요.'),
  vh_car_police: T(3, 'police', '경찰차', 200, '🚓', 9, '빨강·파랑 경광등이 반짝이는 경찰차예요. 빠르기는 자동차와 같아요.'),
  vh_car_fire: T(3, 'fire', '소방차', 220, '🚒', 0, '사다리를 싣고 다니는 소방차예요. 빠르기는 자동차와 같아요.'),
  vh_car_truck: T(3, 'truck', '꼬마 트럭', 180, '🛻', 5, '뒤에 짐칸이 있는 꼬마 트럭이에요. 빠르기는 자동차와 같아요.'),
  vh_car_racer: T(3, 'racer', '경주용 자동차', 260, '🏎️', 1, '바퀴가 밖으로 나온 경주용 자동차예요. 빠르기는 자동차와 같아요.'),
  // 2026-12-14에 더한 여섯 가지. 모양 글자의 종류 번호가 VEH_IDS 차례라서 언제나 끝에 붙인다
  vh_moto_side: T(2, 'sidecar', '사이드카', 170, '🏍️', 11, '오토바이 옆에 바퀴 하나 달린 작은 자리(사이드카)가 붙었어요. 애완동물이 옆자리에 앉아 함께 달려요. 빠르기는 오토바이와 같아요.'),
  vh_car_super: T(3, 'super', '슈퍼카', 300, '🏎️', 2, '낮고 날렵한 몸에 커다란 뒷날개를 단 두 자리 슈퍼카예요. 옆자리에 애완동물을 태워요. 빠르기는 자동차와 같아요.'),
  vh_car_suv: T(3, 'suv', 'SUV', 240, '🚙', 6, '높고 튼튼한 몸에 앞뒤 두 줄 의자와 뒤 짐칸이 있는 SUV예요. 애완동물을 여러 마리 태워요. 빠르기는 자동차와 같아요.'),
  vh_car_cargo: T(3, 'cargo', '큰 트럭', 250, '🚚', 1, '길고 넓은 나무 짐칸이 달린 큰 트럭이에요. 사자, 기린처럼 커다란 특별한 친구도 짐칸에 태울 수 있어요. 빠르기는 자동차와 같아요.'),
  vh_car_monster: T(3, 'monster', '몬스터 트럭', 280, '🛻', 3, '아주 커다란 바퀴를 달고 높이 솟은 몬스터 트럭이에요. 옆자리와 뒤 짐칸에 애완동물을 태워요. 빠르기는 자동차와 같아요.'),
  vh_car_bus: T(3, 'bus', '관광버스', 260, '🚌', 4, '지붕이 없어 하늘을 보며 달리는 관광버스예요. 의자가 많아서 애완동물을 일곱 마리까지 태워요. 마을 친구도 넷까지 함께 탈 수 있어요. 빠르기는 자동차와 같아요.'),
};
// 함께 탈 수 있는 애완동물 수 (js/vehicles.js 모형의 petSeats와 같다. 큰 트럭 짐칸은 커다란 특별한 친구 한 마리나 작은 동물 네 마리).
// 동물이 자리보다 크면 조금 작아져서 앉고, 너무 크면 곁에서 달린다. 꾸미개를 단 자리에는 앉지 않는다 (상점 설명에 쓴다)
export const PET_SEATS = { bike: 2, mtb: 2, tri: 1, scooter: 1, sportbike: 1, dirt: 1, roadster: 2, sport: 2, jeep: 2, police: 2, fire: 2, truck: 2, racer: 0,
  sidecar: 2, super: 1, suv: 4, cargo: 5, monster: 3, bus: 7 };
export const VEH_IDS = Object.keys(VEHICLES);
// 레이싱 섬에서 빌려 타는 자전거 (탈것이 없는 아이도 경주할 수 있다. 빠르기는 자전거와 같다. 색과 부품은 못 바꾼다)
export const RENT_BIKE = { n: 4, kind: 'rent', model: 'bike', name: '빌린 자전거', speed: 9.0, rs: 9.0, icon: '🚲', color: '#6CC24A' };
// 부스터: 가장 빠른 빠르기에 곱하는 수와 가는 시간(초)
export const RACE_BOOST = 1.2;
export const RACE_BOOST_SEC = 3;

// ---------- 부품 (열매로 한 번 사면 산 탈것 어디에나 단다) ----------
// slot: w 바퀴, s 무늬, d 꾸미개, f 부스터 불꽃, h 경적. bonus: 경주 빠르기를 올리는 비율
export const PARTS = {
  vp_w_star: { slot: 'w', name: '별 바퀴', price: 20, bonus: 0.02, icon: '⭐', desc: '바퀴 가운데에 노란 별이 달려요.' },
  vp_w_flower: { slot: 'w', name: '꽃 바퀴', price: 20, bonus: 0.02, icon: '🌸', desc: '분홍 바퀴에 꽃이 피어요.' },
  vp_w_rainbow: { slot: 'w', name: '무지개 바퀴', price: 30, bonus: 0.03, icon: '🌈', desc: '굴러가면 무지개가 돌아요.' },
  vp_w_fire: { slot: 'w', name: '불꽃 바퀴', price: 40, bonus: 0.04, icon: '🔥', desc: '빨갛게 타오르는 바퀴예요.' },
  vp_w_gold: { slot: 'w', name: '황금 바퀴', price: 60, bonus: 0.05, icon: '✨', desc: '번쩍이는 황금 바퀴예요. 바퀴 가운데 가장 빨라요.' },
  vp_s_stripe: { slot: 's', name: '줄무늬', price: 8, icon: '〰️', desc: '옆에 경주용 줄무늬를 붙여요.' },
  vp_s_heart: { slot: 's', name: '하트 무늬', price: 10, icon: '💖', desc: '옆에 하트를 붙여요.' },
  vp_s_star: { slot: 's', name: '별 무늬', price: 10, icon: '🌟', desc: '옆에 별을 붙여요.' },
  vp_s_num: { slot: 's', name: '번호 7', price: 10, icon: '7️⃣', desc: '옆에 경주 번호 7을 붙여요.' },
  vp_s_fire: { slot: 's', name: '불꽃 무늬', price: 12, icon: '🔥', desc: '옆에 불꽃을 붙여요.' },
  vp_s_bolt: { slot: 's', name: '번개 무늬', price: 12, icon: '⚡', desc: '옆에 번개를 붙여요.' },
  vp_d_wing: { slot: 'd', name: '날개', price: 50, bonus: 0.03, icon: '✈️', desc: '뒤에 경주용 날개를 달아요.' },
  vp_d_flag: { slot: 'd', name: '깃발', price: 15, icon: '🚩', desc: '뒤에 높은 깃발을 꽂아요.' },
  vp_d_ball: { slot: 'd', name: '안테나 공', price: 10, icon: '🎈', desc: '통통 흔들리는 안테나 공을 달아요.' },
  vp_d_box: { slot: 'd', name: '짐상자', price: 15, icon: '📦', desc: '뒤에 짐상자를 실어요.' },
  vp_d_flower: { slot: 'd', name: '꽃바구니', price: 15, icon: '💐', desc: '앞에 꽃바구니를 달아요.' },
  vp_f_blue: { slot: 'f', name: '파란 불꽃', price: 15, icon: '💙', desc: '부스터를 쓰면 파란 불꽃이 나와요.' },
  vp_f_green: { slot: 'f', name: '초록 불꽃', price: 15, icon: '💚', desc: '부스터를 쓰면 초록 불꽃이 나와요.' },
  vp_f_purple: { slot: 'f', name: '보라 불꽃', price: 15, icon: '💜', desc: '부스터를 쓰면 보라 불꽃이 나와요.' },
  vp_f_pink: { slot: 'f', name: '분홍 불꽃', price: 15, icon: '💗', desc: '부스터를 쓰면 분홍 불꽃이 나와요.' },
  vp_f_rainbow: { slot: 'f', name: '무지개 불꽃', price: 30, icon: '🌈', desc: '부스터를 쓰면 무지개 불꽃이 나와요.' },
  vp_h_truck: { slot: 'h', name: '뿌우 경적', price: 12, icon: '📯', desc: '경적이 큰 트럭처럼 뿌우~ 울려요.' },
  vp_h_siren: { slot: 'h', name: '삐뽀 경적', price: 15, icon: '🚨', desc: '경적이 삐뽀삐뽀 울려요.' },
  vp_h_duck: { slot: 'h', name: '꽥꽥 경적', price: 12, icon: '🦆', desc: '경적이 오리처럼 꽥꽥 울려요.' },
  vp_h_music: { slot: 'h', name: '노래 경적', price: 20, icon: '🎵', desc: '경적이 도미솔도~ 노래해요.' },
};
export const PART_IDS = Object.keys(PARTS);
export const SLOTS = ['w', 's', 'd', 'f', 'h'];
export const SLOT_NAME = { w: '바퀴', s: '무늬', d: '꾸미개', f: '부스터 불꽃', h: '경적' };
// 칸마다 고를 수 있는 것 (0번은 처음 것: 기본 바퀴, 무늬 없음, 꾸미개 없음, 주황 불꽃, 기본 경적)
export const SLOT_ITEMS = Object.fromEntries(SLOTS.map((k) => [k, [null, ...PART_IDS.filter((id) => PARTS[id].slot === k)]]));
// 경적 (0번 기본은 자전거 따르릉, 나머지 빵빵). shout: 친구 화면에 뜨는 말 (js/net.js SHOUTS), sound: js/sound.js의 소리
export const HORNS = [{ shout: 'beep', sound: 'honk' }, { shout: 'toot', sound: 'toot' }, { shout: 'siren', sound: 'siren' }, { shout: 'quack', sound: 'quack' }, { shout: 'tune', sound: 'tune' }];
export function hornOf(n, L) { const k = L ? L.h : 0; if (!k && (n === 1 || n === 4)) return { shout: 'ring', sound: 'bell' }; return HORNS[k] || HORNS[0]; }
// 불꽃 색 [바깥, 안] (5번 무지개는 색이 돈다)
export const FLAMES = [['#FF7A1A', '#FFE45C'], ['#2F7DFF', '#BFE8FF'], ['#2FBF55', '#D8FF9A'], ['#8A4DFF', '#E8C8FF'], ['#FF4FA0', '#FFD0E8'], null];

// ---------- 모양 (종류, 색, 부품) ----------
// look: { t: 종류 id, c: 색 번호, w, s, d, f, h: 칸마다 SLOT_ITEMS 번호 }
// 모양 글자(code): '종류 번호.색.바퀴.무늬.꾸미개.불꽃.경적' (예: '8.0.5.2.1.0.0'). 친구에게 보내고 서버에 남긴다
export function defaultLook(id) { const d = VEHICLES[id]; return d ? { t: id, c: d.color, w: 0, s: 0, d: 0, f: 0, h: 0 } : null; }
export function lookCode(L) { return L ? [VEH_IDS.indexOf(L.t), L.c, L.w, L.s, L.d, L.f, L.h].join('.') : ''; }
const LOOK_RE = /^\d{1,2}(\.\d{1,2}){6}$/;
export function parseLook(code) {
  if (typeof code !== 'string' || !LOOK_RE.test(code)) return null;
  const [t, c, w, s, d, f, h] = code.split('.').map(Number);
  const id = VEH_IDS[t];
  if (!id || c >= VEH_COLORS.length || w >= SLOT_ITEMS.w.length || s >= SLOT_ITEMS.s.length || d >= SLOT_ITEMS.d.length || f >= SLOT_ITEMS.f.length || h >= SLOT_ITEMS.h.length) return null;
  return { t: id, c, w, s, d, f, h };
}
// 서버에 남기는 모양: { c: 색 번호, w, s, d, f, h: 부품 id(없으면 '') } (부품 id로 남겨서 부품이 늘어도 그대로 맞는다)
export function lookToSaved(L) { return L ? { c: L.c, ...Object.fromEntries(SLOTS.map((k) => [k, SLOT_ITEMS[k][L[k]] || ''])) } : null; }
export function lookFromSaved(id, v) {
  const d = VEHICLES[id];
  if (!d) return null;
  const L = defaultLook(id);
  if (v && typeof v === 'object') {
    if (Number.isInteger(v.c) && v.c >= 0 && v.c < VEH_COLORS.length) L.c = v.c;
    for (const k of SLOTS) { const i = SLOT_ITEMS[k].indexOf(v[k] || null); if (i > 0) L[k] = i; }
  }
  return L;
}
// 모양이 쓰는 부품 id들
export function lookParts(L) { return L ? SLOTS.map((k) => SLOT_ITEMS[k][L[k]]).filter(Boolean) : []; }
// 경주 빠르기를 올리는 비율 (바퀴 + 날개)
export function lookBonus(L) { return lookParts(L).reduce((t, id) => t + (PARTS[id].bonus || 0), 0); }
// 가진 물건(items)으로 쓸 수 있는 모양인지 (종류를 가졌고 부품도 다 가졌는지)
export function lookOwned(L, items) { return !!L && items[L.t] > 0 && lookParts(L).every((id) => items[id] > 0); }

// 등에 타는 동물 (애완동물 '특별한 친구'. 모양 글자 자리에 동물 id를 쓴다. 경주에는 나가지 않는다)
export const MOUNT = { n: 5, kind: 'mount', name: '동물 타기', speed: MOUNT_SPEED, rs: 0, icon: '🐾' };
export const isMountId = (id) => RIDE_PETS.includes(id);
// 칸 번호로 보는 탈것 (마을 빠르기, 경주 빠르기, 이름과 그림은 칸의 첫 종류). 4는 빌린 자전거, 5는 등에 타는 동물
const BY_N = [null, VEHICLES.vh_bike, VEHICLES.vh_moto, VEHICLES.vh_car, RENT_BIKE, MOUNT];
export const vehByN = (n) => BY_N[n] || null;
export const vehSpeed = (n) => (BY_N[n] ? BY_N[n].speed : 0);
// 경주 기록을 나누는 칸: 0 자전거(빌린 자전거 포함), 1 오토바이, 2 자동차
export const vehClass = (n) => (n === 2 ? 1 : n === 3 ? 2 : 0);
