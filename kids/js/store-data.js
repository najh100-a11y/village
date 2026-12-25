// 진숲 어린이 마을 — 진숲 장터와 내 가게: 자리, 가게 종류, 물건, 가구, 벽지와 바닥 (2026-12-25)
// 목사님: "내 가게는 내가 직접 차릴 수 있게 해야지. 무조건 있는 게 아니라 투자해야 가게 차리도록. 인테리어도 하고", "하루 10개로 하자"
// 장터에는 처음에 빈터만 있다. 아이가 열매를 투자해 터를 얻어 가게를 차리고, 거둔 채소와 꽃으로 물건을 만들어 진열하고, 꾸미고, 넓힌다.
// 값과 규칙은 서버(sql/2026-12-25-store.sql)와 같아야 한다: kids__store_conf, kids__store_goods, kids__store_fix.
import { outById } from './isles.js';

export const MK = outById('market');
export const mkW = (x, z) => ({ x: MK.x + x, z: MK.z + z });
export const CELL = 0.8;
// 가게 터 스물네 곳: 남쪽(문 쪽)부터 네 줄, 줄마다 여섯. 가게는 모두 남쪽 길을 본다. (x, z)는 앞줄 가운데
export const ROW_Z = [11, 1.4, -8.2, -17.8];
export const LOT_X = [-20.6, -13.3, -6.0, 6.0, 13.3, 20.6];
export const LOTS = ROW_Z.flatMap((z, r) => LOT_X.map((x, c) => ({ lot: r * 6 + c + 1, row: r, x, z })));
export const lotAt = (n) => LOTS[n - 1] || null;
export const LOT_HW = 3.5, LOT_D = 5.3, STREET = 4.3;
export const OFFICE = { x: -12.4, z: 19.6, hw: 2.8, hd: 1.5 }; // 장터 사무소 (문은 남쪽)
export const WARE = { x: 12.4, z: 19.6, hw: 2.8, hd: 1.5 }; // 도매상
export const GRID = [[4, 3], [6, 5], [8, 6]]; // 단계마다 바닥 칸 (가로, 앞뒤)
export const LEVEL_NAME = ['작은 좌판', '아담한 가게', '커다란 가게'];
export const CONF = { on: true, cap: 10, cost: [30, 50, 80], room: [12, 20, 32], kinds: [2, 3, 4], grid: GRID, open: 9, close: 19, batch: 4, rekind: 10, paper: 6, friend_day: 3, serve: [3, 4, 5], back: 50 }; // serve: 단계마다 하루에 직접 맞는 손님, back: 되팔 때 돌려받는 몫(%)

export const KINDS = {
  veg: { name: '채소 가게', icon: '🥕', col: '#6DBE5A', desc: '거둔 채소와 과일을 보기 좋게 담아 팔아요.' },
  juice: { name: '주스 가게', icon: '🧃', col: '#F2904C', desc: '과일과 채소를 갈아 시원한 주스를 만들어요.' },
  snack: { name: '간식 가게', icon: '🍟', col: '#F2C94C', desc: '감자를 튀기고 떡을 빚어 간식을 만들어요.' },
  flower: { name: '꽃집', icon: '💐', col: '#F28BA8', desc: '거둔 꽃을 묶어 꽃다발과 화분을 만들어요.' },
  craft: { name: '소품 가게', icon: '🎀', col: '#A48BE0', desc: '말린 꽃과 밀짚으로 예쁜 소품을 만들어요.' },
};
export const KIND_IDS = Object.keys(KINDS);
// 물건: 가게 종류, 몇 번째로 배우는지, 재료와 드는 수(네 개를 만든다), 값, 배부름
const G = (kind, n, name, icon, crop, need, price, eat, game) => ({ kind, n, name, icon, crop, need, price, eat, game });
export const GOODS = {
  g_tomato: G('veg', 1, '토마토 상자', '🍅', 'tomato', 6, 1, 5, 'wash'), g_potato: G('veg', 2, '감자 봉지', '🥔', 'potato', 4, 1, 5, 'wash'), g_strawb: G('veg', 3, '딸기 바구니', '🍓', 'strawberry', 16, 2, 8, 'pack'), g_melon: G('veg', 4, '수박 한 통', '🍉', 'watermelon', 4, 2, 10, 'pack'),
  j_tomato: G('juice', 1, '토마토 주스', '🥤', 'tomato', 6, 1, 6, 'blend'), j_carrot: G('juice', 2, '당근 주스', '🥕', 'carrot', 4, 1, 6, 'blend'), j_strawb: G('juice', 3, '딸기 주스', '🍓', 'strawberry', 12, 2, 10, 'blend'), j_melon: G('juice', 4, '수박 주스', '🍉', 'watermelon', 3, 2, 10, 'blend'),
  s_potato: G('snack', 1, '감자튀김', '🍟', 'potato', 4, 1, 8, 'fry'), s_corn: G('snack', 2, '군옥수수', '🌽', 'corn', 2, 1, 8, 'fry'), s_rice: G('snack', 3, '꿀떡', '🍡', 'rice', 6, 2, 14, 'knead'), s_pumpkin: G('snack', 4, '호박전', '🥞', 'pumpkin', 3, 2, 14, 'fry'),
  f_rose: G('flower', 1, '장미 한 다발', '🌹', 'rose', 4, 1, 0, 'tie'), f_sun: G('flower', 2, '해바라기 화분', '🌻', 'sunflower', 4, 1, 0, 'tie'), f_tulip: G('flower', 3, '튤립 꽃다발', '🌷', 'tulip', 9, 2, 0, 'tie'), f_cosmos: G('flower', 4, '코스모스 바구니', '🌸', 'cosmos', 15, 2, 0, 'tie'),
  c_lav: G('craft', 1, '라벤더 향주머니', '👜', 'lavender', 12, 1, 0, 'sew'), c_card: G('craft', 2, '말린 꽃 카드', '💌', 'daisy', 10, 1, 0, 'press'), c_basket: G('craft', 3, '밀짚 바구니', '🧺', 'wheat', 9, 2, 0, 'sew'), c_wreath: G('craft', 4, '수국 리스', '💠', 'hydrangea', 3, 2, 0, 'sew'),
};
export const goodsOf = (kind) => Object.entries(GOODS).filter(([, g]) => g.kind === kind).map(([id, g]) => ({ id, ...g }));
// 만드는 놀이 (js/jobstages.js의 엔진을 빌려 쓴다)
export const GAMES = {
  wash: { engine: 'wipe', cell: 'water', cols: 5, rows: 3, need: 1, time: 14, name: '깨끗이 씻기', lead: '흙과 물기를 문질러 깨끗이 닦아요. 시간 안에!' },
  pack: { engine: 'taps', theme: 'box', n: 7, life: 1450, miss: 2, name: '예쁘게 담기', lead: '잘 익은 것이 보이면 재빨리 눌러 바구니에 담아요.' },
  blend: { engine: 'hold', rounds: 3, zone: [0.68, 0.9], shrink: 0.03, speed: 0.45, miss: 2, fill: '#F2705C', btn: '🌀 꾹 눌러 갈기', name: '갈아서 따르기', lead: '꾹 눌러 갈다가 초록 칸에서 손을 떼요. 넘치면 다시!' },
  fry: { engine: 'timing', art: 'pan', n: 3, zone: 0.22, shrink: 0.01, speed: 0.5, miss: 2, btn: '🥢 뒤집기!', name: '노릇하게 굽기', lead: '바늘이 초록 칸에 올 때 뒤집어요. 세 번!' },
  knead: { engine: 'timing', art: 'knead', n: 6, zone: 0.25, shrink: 0.01, speed: 0.7, miss: 2, btn: '👐 조물조물!', name: '동그랗게 빚기', lead: '반죽이 초록 칸에 올 때마다 조물조물 빚어요. 여섯 번!' },
  tie: { engine: 'taps', theme: 'garden', n: 6, life: 1500, miss: 2, name: '꽃 묶기', lead: '활짝 핀 꽃이 보이면 재빨리 눌러 다발에 모아요.' },
  sew: { engine: 'timing', art: 'stitch', n: 5, zone: 0.24, shrink: 0.01, speed: 0.75, miss: 2, btn: '🪡 한 땀!', name: '한 땀 한 땀', lead: '바늘이 초록 칸에 올 때 한 땀씩 떠요. 다섯 번!' },
  press: { engine: 'hold', rounds: 2, zone: [0.7, 0.9], shrink: 0.02, speed: 0.4, miss: 2, fill: '#F6A2C4', btn: '📖 꾹 누르기', name: '꽃 누르기', lead: '책 사이에 꽃을 넣고 꾹 눌러요. 초록 칸에서 손을 떼요.' },
};

// 가구: 칸(너비, 앞뒤), 값, 꾸밈 점수, 놓을 수 있는 단계, 층(0 깔개, 1 바닥), 진열 자리(slots: 물건을 올리는 자리 [x, y, z])
const F = (name, icon, w, d, price, pts, lv, layer, desc, slots = null) => ({ name, icon, w, d, price, pts, lv, layer, desc, slots });
const rowS = (y, z, n, w = 1.3) => Array.from({ length: n }, (_, i) => [-w / 2 + (w * (i + 0.5)) / n, y, z]);
export const FIXTURES = {
  sf_counter: F('계산대', '🧾', 2, 1, 5, 1, 1, 1, '금고가 놓인 계산대예요.', rowS(0.86, 0.12, 2, 0.7).map(([x, y, z]) => [x - 0.3, y, z])),
  sf_crate: F('나무 상자 매대', '📦', 2, 1, 4, 2, 1, 1, '비스듬한 나무 상자에 물건을 담아요.', [...rowS(0.5, 0.14, 3), ...rowS(0.68, -0.16, 3)]),
  sf_table: F('천 덮은 탁자', '🍽️', 2, 1, 6, 3, 1, 1, '하얀 천을 덮은 진열 탁자예요.', [...rowS(0.74, 0.14, 3), ...rowS(0.74, -0.16, 3)]),
  sf_shelf: F('나무 진열장', '🪵', 2, 1, 8, 4, 1, 1, '세 층짜리 나무 진열장이에요. 벽에 붙이면 좋아요.', [...rowS(0.3, 0, 4), ...rowS(0.8, 0, 4), ...rowS(1.3, 0, 4)]),
  sf_glass: F('유리 진열장', '🪟', 2, 1, 12, 6, 2, 1, '불이 들어오는 유리 진열장이에요.', [...rowS(0.34, 0.02, 3), ...rowS(0.72, 0.02, 3)]),
  sf_fridge: F('냉장 진열장', '🧊', 2, 1, 15, 7, 2, 1, '시원한 냉장고예요. 주스 가게에 잘 어울려요.', [...rowS(0.32, 0, 4), ...rowS(0.78, 0, 4), ...rowS(1.24, 0, 4)]),
  sf_cart: F('꽃수레', '🛒', 2, 2, 14, 7, 2, 1, '바퀴가 달린 예쁜 수레예요.', [...rowS(0.78, 0.3, 3), ...rowS(0.78, 0, 3), ...rowS(0.78, -0.3, 3)]),
  sd_menu: F('칠판 메뉴판', '📋', 1, 1, 4, 2, 1, 1, '오늘 파는 물건을 적은 칠판이에요.'),
  sd_pot: F('꽃 화분', '🪴', 1, 1, 3, 2, 1, 1, '알록달록 꽃이 핀 화분이에요.'),
  sd_tree: F('초록 나무 화분', '🌳', 1, 1, 5, 3, 1, 1, '동글동글 다듬은 나무예요.'),
  sd_stool: F('동그란 의자', '🪑', 1, 1, 3, 1, 1, 1, '손님이 잠깐 앉아 쉬어요.'),
  sd_balloon: F('풍선 다발', '🎈', 1, 1, 4, 2, 1, 1, '문 앞에 두면 멀리서도 보여요.'),
  sd_lamp: F('세움 등', '💡', 1, 1, 6, 3, 1, 1, '저녁에 따뜻하게 빛나요.'),
  sd_radio: F('노래 상자', '📻', 1, 1, 6, 3, 1, 1, '작은 탁자에 놓인 라디오예요.'),
  sd_bear: F('커다란 곰 인형', '🧸', 1, 1, 8, 4, 1, 1, '가게를 지키는 곰 인형이에요.'),
  sd_table: F('손님 탁자', '☕', 2, 2, 10, 5, 2, 1, '의자 둘이 딸린 둥근 탁자예요.'),
  sd_bench: F('긴 의자', '🛋️', 2, 1, 7, 3, 2, 1, '폭신한 방석을 깐 긴 의자예요.'),
  sd_rug: F('둥근 깔개', '🟠', 2, 2, 5, 2, 1, 0, '가구 밑에 깔 수 있어요.'),
  sd_mat: F('넓은 깔개', '🟦', 3, 2, 8, 3, 2, 0, '줄무늬 깔개예요. 가구 밑에 깔 수 있어요.'),
  sd_fount: F('작은 분수', '⛲', 2, 2, 16, 8, 3, 1, '물이 졸졸 흐르는 분수예요.'),
};
export const FIX_IDS = Object.keys(FIXTURES);
// 벽지와 바닥: 0, 1은 처음부터, 2부터는 산다. 천 색(차양)은 언제든 공짜로 바꾼다
export const WALLS = [['크림 회벽', '#FFF3DC'], ['나무 판자', '#D9A873'], ['하늘 줄무늬', '#BFE3F2'], ['분홍 물방울', '#FBD0DE'], ['연두 나뭇잎', '#CDE8B8'], ['빨간 벽돌', '#C9745A'], ['별밤', '#3E4F86'], ['노랑 꽃무늬', '#FBE3A0']];
export const FLOORS = [['나무 마루', '#C99862'], ['회색 돌', '#C9C4B8'], ['바둑판 타일', '#F4F1EA'], ['분홍 타일', '#F6BFD0'], ['초록 잔디', '#8DCC5F'], ['파란 물결', '#8FC7E8'], ['밤나무 마루', '#8A5A3B'], ['무지개 자갈', '#E9DDC6']];
export const CLOTHS = ['#EF6B6B', '#F49A4C', '#F2C94C', '#6DBE5A', '#4FA9DE', '#4D6FD8', '#A48BE0', '#F28BA8'];
// 놓인 가구가 차지하는 칸
export const fixSize = (k, r = 0) => { const f = FIXTURES[k]; return !f ? [0, 0] : r % 2 ? [f.d, f.w] : [f.w, f.d]; };
export function canPlace(items, level, e, skip = -1) {
  const [gx, gy] = GRID[level - 1], [w, d] = fixSize(e.k, e.r), L = (FIXTURES[e.k] || {}).layer;
  if (!w || e.x < 0 || e.y < 0 || e.x + w > gx || e.y + d > gy) return false;
  return !items.some((o, i) => { if (i === skip || FIXTURES[o.k].layer !== L) return false; const [ow, od] = fixSize(o.k, o.r); return e.x < o.x + ow && o.x < e.x + w && e.y < o.y + od && o.y < e.y + d; });
}
// 손님 열일곱: 이름과 차례는 서버 kids__store_who와 같아야 한다. 어느 화면에서나 같은 이름은 같은 모습으로 온다.
// face: 화면 글에 쓰는 얼굴, sc: 키, av: 모습(여럿이 함께 오면 여럿). npc: 섬에 사는 마을 친구라 모습을 js/villagers.js에서 가져온다
const A = (skin, hair, hairColor, outfit, outfitColor, bottom, bottomColor, shoeColor, hat = 'none', hatColor = 0, more = {}) => ({ skin, eyes: 'smile', eyeColor: 1, brows: 'soft', nose: 'dot', mouth: 'smile', cheek: 'peach', hair, hairColor, outfit, outfitColor, bottom, bottomColor, shoeColor, hat, hatColor, ...more });
export const GUESTS = {
  '이웃 마을 할머니': { face: '👵', sc: 1.02, av: [A(1, 'bun', 11, 'cardigan', 9, 'long', 4, 5, 'none', 0, { face: 'glasses' })] },
  '여행 온 가족': { face: '👨‍👩‍👧', sc: 1.1, av: [A(2, 'buzz', 0, 'polo', 7, 'pants', 4, 5, 'bucket', 13), A(1, 'bob', 1, 'blouse', 10, 'jeans', 0, 3, 'straw', 2), A(1, 'pigtails', 1, 'dress', 2, 'pants', 0, 6, 'ribbon', 0, { small: 0.74 })] },
  '무역 배 선원': { face: '⚓', sc: 1.14, av: [A(3, 'buzz', 1, 'sailor', 11, 'pants', 1, 4, 'cap', 8, { eyes: 'dot', brows: 'thick', mouth: 'grin' })] },
  '산 너머 화가': { face: '🧑‍🎨', sc: 1.1, av: [A(1, 'long', 2, 'dots', 5, 'overall', 3, 5, 'beanie', 18, { eyes: 'round', mouth: 'grin' })] },
  '바닷가 마을 삼촌': { face: '🧔', sc: 1.16, av: [A(3, 'curly', 0, 'tank', 6, 'shorts', 4, 2, 'straw', 2, { eyes: 'dot', brows: 'thick', mouth: 'open' })] },
  '소풍 온 형제': { face: '👦', sc: 0.98, av: [A(1, 'buzz', 1, 'stripe', 0, 'shorts', 1, 1, 'cap', 0, { back: 'backpack', backColor: 7, eyes: 'big', mouth: 'grin' }), A(1, 'buzz', 1, 'stripe', 6, 'shorts', 1, 0, 'cap', 7, { back: 'backpack', backColor: 0, eyes: 'big', mouth: 'open', small: 0.78 })] },
  '옆 마을 빵 굽는 분': { face: '🧑‍🍳', sc: 1.12, av: [A(2, 'bun', 2, 'shirt', 11, 'pants', 2, 4, 'chef', 11, { mouth: 'grin', cheek: 'pink' })] },
  '자전거 탄 누나': { face: '🚴‍♀️', sc: 1.08, av: [A(2, 'ponytail', 1, 'sporty', 5, 'jogger', 2, 0, 'none', 0, { eyes: 'lash', mouth: 'grin' })] },
  '사진 찍는 아저씨': { face: '📷', sc: 1.14, av: [A(2, 'buzz', 0, 'vest', 19, 'cargo', 14, 5, 'bucket', 19, { face: 'sunglasses', eyes: 'dot' })] },
  '꽃을 좋아하는 이모': { face: '👩', sc: 1.08, av: [A(0, 'long', 3, 'dress', 20, 'pants', 0, 6, 'flower', 10, { eyes: 'lash', cheek: 'pink' })] },
  '우체부 아저씨': { face: '📮', sc: 1.12, av: [A(2, 'buzz', 0, 'shirt', 6, 'pants', 1, 4, 'cap', 0, { back: 'backpack', backColor: 13, eyes: 'dot', brows: 'thick' })] },
  '쌍둥이 자매': { face: '👭', sc: 0.96, av: [A(1, 'braids', 1, 'dress', 17, 'pants', 0, 6, 'ribbon', 9, { eyes: 'sparkle' }), A(1, 'braids', 1, 'dress', 15, 'pants', 0, 0, 'ribbon', 1, { eyes: 'sparkle' })] },
  봄이: { face: '🌱', npc: true }, 튼튼이: { face: '🌱', npc: true }, 노을이: { face: '🌱', npc: true },
  하랑: { face: '🌱', av: [{ skin: 1, eyes: 'smile', eyeColor: 0, brows: 'soft', nose: 'button', mouth: 'grin', cheek: 'pink', hair: 'short', hairColor: 1, outfit: 'sporty', outfitColor: 2, bottom: 'jogger', bottomColor: 1, shoeColor: 3 }] }, // 긴 줄넘기 친구 (js/longrope.js와 같은 모습)
  다온: { face: '🌱', av: [{ skin: 0, eyes: 'big', eyeColor: 1, brows: 'arch', nose: 'dot', mouth: 'cat', cheek: 'peach', hair: 'ponytail', hairColor: 3, outfit: 'stripe', outfitColor: 5, bottom: 'shorts', bottomColor: 4, shoeColor: 1 }] },
};
export const GUEST_FACE = Object.fromEntries(Object.entries(GUESTS).map(([k, g]) => [k, g.face]));
export const storeName = (s) => `${s.name || '친구'}네 ${KINDS[s.kind].name}`;
