// 진숲 어린이 마을 — 체험판 (서버 없이 이 브라우저 안에서만 돌아가는 가짜 서버)
// 실제 서버의 RPC 함수와 같은 이름, 같은 규칙으로 흉내 낸다.
import PLAN from './plan-data.js';
import TD from './tongdok-data.js';
import { TD_ON, TD_FROM } from './tddate.js';
import { FISH, FRIDGE as FRIDGE_IDS, RECIPES } from './play-data.js';
import { toJpeg } from './images.js';
import { cleanChat } from './chatfilter.js';
import { HOME_ITEMS, HOME_IDS, isSeed, CROPS, HARVEST, VEG_IDS, FLOWER_IDS, CROP_IDS, SPACES, BUILD_IDS, WALLS, FLOORS, INDOOR, cleanRooms, migrateLayout, XMAS_SET, BED_MAX } from './homeitems.js';
import { WARDROBE, WARDROBE_IDS, wearItem, STORY_SETS } from './wardrobe.js';
import { PETWEAR, PETWEAR_IDS, PW_SLOTS, BOND_POINTS } from './petwear-data.js';
import { SELL_BUNDLE, SELL_DAY_DEFAULT, GIFT, GIFT_MSGS, SALES, salePrice } from './economy.js';
import { TREASURES } from './beach-data.js';
import { GB_KINDS, inSeason } from './getbol-data.js';
import { PET_ITEMS, PET_IDS } from './pets-data.js';
import { HOUSE_ITEMS, HOUSE_STYLES, ROOF_COLORS, isFreeHouse, houseItem, HOUSE_IDS } from './houses-data.js';
import { randomAvatar } from './face.js';
import { CAREER_IDS, levelOf, CRAFT_PRICE } from './career-data.js';
import { sandOk } from './sand-data.js';
import { BREADS } from './baker-data.js';
import { JOBWORK } from './jobwork-data.js';
import { ROPES, SHOP_ROPES, isRope } from './ropes.js';
import { VEHICLES, VEH_IDS, PARTS, PART_IDS, VEH_COLORS, SLOTS } from './vehicles-data.js';
import { CONF as STORE_CONF, GUEST_FACE as STORE_FACE, GOODS as STORE_GOODS, FIXTURES as STORE_FIX, canPlace as storeCanPlace } from './store-data.js';
// 보물 무게 (서버 kids_treasure_kinds와 같다)
const TREASURE_WEIGHT = { shell: 24, conch: 18, seaglass: 14, starfish: 10, crab: 8, coin: 6, pearl: 3, bottle: 3, fossil: 2, chest: 1, can: 7, sandal: 5 };
const BUG_KINDS = ['cabbage_white', 'swallowtail', 'honeybee', 'ladybug', 'grasshopper', 'red_dragonfly', 'mantis', 'cicada', 'stag_beetle', 'rhino_beetle', 'firefly',
  'yellow_butterfly', 'comma_butterfly', 'hoverfly', 'hawkmoth', 'acrida', 'cricket', 'stinkbug', 'tiger_beetle', 'chafer', 'longhorn', 'flower_chafer', 'skimmer', 'damselfly', 'water_strider'];
const BUG_RARITY = [0, 1, 0, 0, 0, 0, 1, 1, 2, 2, 2, 0, 1, 0, 2, 0, 1, 1, 2, 0, 1, 1, 0, 1, 0]; // js/bugs.js와 같은 차례
const ITEM_PRICE = { fw_spark: 1, fw_flower: 3, fw_heart: 5, fw_volley: 7, ...Object.fromEntries(PET_IDS.map((id) => [id, PET_ITEMS[id].price])), ...Object.fromEntries(HOME_IDS.filter((id) => !HOME_ITEMS[id].market).map((id) => [id, HOME_ITEMS[id].price])),
  ...Object.fromEntries(WARDROBE_IDS.map((id) => [id, WARDROBE[id].price])), ...Object.fromEntries(PETWEAR_IDS.map((id) => [id, PETWEAR[id].price])), ...Object.fromEntries(Object.entries(HOUSE_ITEMS).map(([id, it]) => [id, it.price])),
  ...Object.fromEntries(SHOP_ROPES.map((id) => [id, ROPES[id].price])), ...Object.fromEntries(VEH_IDS.map((id) => [id, VEHICLES[id].price])),
  ...Object.fromEntries(PART_IDS.map((id) => [id, PARTS[id].price])), [XMAS_SET.id]: XMAS_SET.price };
// 집 잠그기: 마지막으로 '마을에 있다'고 알린 뒤 이만큼(밀리초)까지는 마을에 있다고 본다 (서버 kids__home_open과 같다)
const HERE_MS = 150000;
const RACE_TRACK = 2; // 레이싱 섬 지금 경주로 (서버 kids__race_track과 같다)
const RACE_SAMPLE_MS = 44800; // 예시 친구 바다의 자동차 기록 (새 경주로 세 바퀴)
// 열매 1개가 되는 묶음 마릿수 (서버 kids__sell_bundle과 같다)
function sellBundle(kind, id) {
  if (kind === 'fish') { const f = FISH.find((x) => x.id === id); return f && f.rarity >= 0 ? SELL_BUNDLE.fish[f.rarity] : null; }
  if (kind === 'bug') { const i = BUG_KINDS.indexOf(id); return i >= 0 ? SELL_BUNDLE.bug[BUG_RARITY[i]] : null; }
  if (kind === 'treasure') { const t = TREASURES.find((x) => x.id === id); return t && t.rarity >= 0 ? SELL_BUNDLE.treasure[t.rarity] : null; }
  if (kind === 'crop') return HARVEST[id] ? HARVEST[id].sell : null;
  return null;
}
// 무역 항구: 배가 오는 마을 (서버 kids__trade_make와 같다)
const TOWNS = ['바람골 마을', '등대섬 마을', '솔숲 마을', '은빛강 마을', '해오름 마을', '구름언덕 마을', '별빛 마을'];
function strHash(t) { let x = 0; for (const ch of String(t)) x = (x * 31 + ch.charCodeAt(0)) | 0; return Math.abs(x); }
// 밭 식물이 자란 시간 (서버 kids__grown_h, kids__need_h와 같다)
const grownH = (e) => Math.max(0, (Date.now() - (e.t || Date.now())) / 3600000) + (e.g || 0);
const needH = (e) => { const c = CROPS[e.k] || {}; return (e.n || 0) > 0 ? c.again : c.need; };
const growOf = (e) => { const o = {}; for (const k of ['t', 'g', 'w', 'n']) if (e[k] != null) o[k] = e[k]; return o; };
const PET_NAME_OK = /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 ]{1,8}$/;
// 낚시터(pond 연못, sea 바다)에서 무게대로 물고기 하나 뽑기 (서버 kids_fish_hook, kids_sea_hook과 같다)
// 체험판 예시 친구 '바다'의 꾸민 집 (친구 집 놀러 가기를 시험해 볼 수 있게)
// 체험판 이웃 마을의 예시 이웃 (체험판에만 있다. 실제 마을에서는 서버에 있는 아이들 집이 선다): id, 마을 이름, 집 모양, 지붕 색
const DEMO_NBR = [['n1', '별이', 'hanok', 'auto'], ['n2', '솔이', 'brick', 'blue'], ['n3', '도담', 'mushroom', 'auto'], ['n4', '하람', 'log', 'green'],
  ['n5', '나래', 'castle', 'auto'], ['n6', '보리', 'cabin', 'orange'], ['n7', '라온', 'brick', 'auto'], ['n8', '다온', 'hanok', 'purple'],
  ['n9', '이든', 'cabin', 'auto'], ['n10', '가온', 'mushroom', 'pink'], ['n11', '아라', 'log', 'auto'], ['n12', '시온', 'castle', 'red']].map(([id, name, s, c], i) => {
  let k = 97 + i * 131;
  const rand = () => (k = (k * 16807) % 2147483647) / 2147483647;
  return { id, village_name: name, avatar: randomAvatar(rand), look: { s, c }, up: i % 3 === 0 }; // 세 집에 한 집은 2층이 있다
});
// 체험판 이웃 집 2층에 놓인 물건 (f: 1)
const SAMPLE_UP = [
  { id: 'u1', k: 'h_bunk', x: -10, z: -10, r: 0, f: 1 }, { id: 'u2', k: 'h_bigrug', x: -8, z: -8, r: 0, f: 1 }, { id: 'u3', k: 'h_beanbag', x: -5, z: -6, r: 0, f: 1 },
  { id: 'u4', k: 'h_shelf', x: -6, z: -10, r: 0, f: 1 }, { id: 'u5', k: 'h_lamp', x: -10, z: -6, r: 0, f: 1 },
];
const NOTE_IDS = ['hi', 'pretty', 'fun', 'miss', 'play', 'thanks', 'bless', 'star'];
// 서버 kids_homes.rooms처럼: 지은 방 차례 끝에 2층 방 'up' (체험판은 pl.up으로 따로 적는다)
const roomsOut = (pl) => [...pl.rooms, ...(pl.up ? ['up'] : [])];
function sampleHome() {
  const h = 3600000, now = Date.now();
  const layout = [
    { id: 'd1', k: 'h_bed', x: -9, z: -10, r: 0 }, { id: 'd2', k: 'h_rug', x: -6, z: -8, r: 0 }, { id: 'd3', k: 'h_sofa', x: -6, z: -6, r: 0 },
    { id: 'd4', k: 'h_lamp', x: -4, z: -10, r: 0 }, { id: 'd5', k: 'h_piano', x: -6, z: -10, r: 0 },
    { id: 'd6', k: 'y_fountain', x: 3, z: 2, r: 0 }, { id: 'd7', k: 'y_bench', x: 3, z: 5, r: 0 }, { id: 'd8', k: 'y_tree', x: -6, z: 3, r: 0 },
    { id: 'd9', k: 'y_swing', x: 6, z: -5, r: 0 }, { id: 'd10', k: 's_sunflower', x: 2, z: -10, r: 0, t: now - 80 * h },
    { id: 'd11', k: 's_carrot', x: 3, z: -10, r: 0, t: now - 30 * h }, { id: 'd12', k: 's_tulip', x: 4, z: -10, r: 0, t: now - 50 * h },
    { id: 'd13', k: 's_tomato', x: 5, z: -10, r: 0, t: now - 40 * h, n: 1 },
    { id: 'd14', k: 's_rose', x: 6, z: -10, r: 0, t: now - 100 * h }, { id: 'd15', k: 's_lavender', x: 7, z: -10, r: 0, t: now - 75 * h },
    { id: 'd16', k: 's_potato', x: 2, z: -9, r: 0, t: now - 20 * h }, { id: 'd17', k: 's_pumpkin', x: 3, z: -9, r: 0, t: now - 125 * h },
  ];
  const items = {};
  for (const e of layout) items[e.k] = (items[e.k] || 0) + 1;
  return { layout, items };
}
function pickFish(place) {
  const list = FISH.filter((f) => f.place === place);
  let r = Math.floor(Math.random() * list.reduce((a, f) => a + f.weight, 0));
  for (const f of list) { if (r < f.weight) return f; r -= f.weight; }
  return list[0];
}

const FIRST = PLAN.weeks[0].week_start;
const LAST = PLAN.weeks[PLAN.weeks.length - 1].days.slice(-1)[0].date;

function iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// 체험판의 '오늘': 실제 날짜가 계획 기간 밖이면 기간 안으로 옮긴다
// 통독(2027-01-01부터)을 미리 볼 수 있게, 그날이 되기 전에는 2027년 1월 1일인 것처럼 보여 준다 (주소에 td=off를 붙이면 진짜 오늘)
function today() {
  const t = iso(new Date());
  if (TD_ON && t < TD_FROM) return TD_FROM;
  return t < FIRST ? FIRST : t > LAST ? LAST : t;
}
// 할인 이벤트와 크리스마스 선물 (서버 sql/2026-12-10-xmas-gift-sale.sql의 kids_config 값, kids__xmas_gift_2026과 같다)
const SALE_EVENT = { pct: 50, name: '크리스마스', from: '2026-12-20T10:00:00+09:00', to: '2026-12-27T10:00:00+09:00' };
const XMAS_GIFT = { key: 'xmas_gift_2026', n: 300, at: '2026-12-20T10:00:00+09:00', until: '2026-12-27T10:00:00+09:00',
  notice: '🎄 메리 크리스마스! 예수님 오신 날을 기뻐하며 마을의 모든 친구에게 열매 300개를 선물로 보냈어요. 그리고 오늘부터 12월 27일(주일) 오전 10시까지 일주일 동안 열매 상점 물건과 집 모양, 집 넓히기를 모두 50% 할인해요. "오늘날 다윗의 동네에 너희를 위하여 구주가 나셨으니 곧 그리스도 주시니라" (누가복음 2:11)' };
// 번 열매로 세지 않는 거래 (서버 sql/2026-12-08-tithe.sql과 같다)
const NOT_INCOME = ['kids_stock_sell', 'kids_bank_out', 'kids_gift_send', 'kids_sv_break', 'kids_sv_claim', 'kids_pet_sell', 'kids_vehicle_sell', 'kids_t_set_my_fruits',
  'kids_field_land', 'kids_t_field_free', 'kids_field_demo_fruits']; // 땅을 되판 값, 선생님이 돌려준 땅값, 체험판 들판 열매 (2026-12-08)
// 주식 창구 회사와 다른 마을 (서버 kids__stock_cos, kids__stock_towns와 같다)
const STOCK_COS = ['wood', 'power', 'air', 'car', 'build', 'ship', 'bake'];
const STOCK_TOWNS = ['바람골 마을', '등대섬 마을', '솔숲 마을', '은빛강 마을', '해오름 마을', '구름언덕 마을', '별빛 마을'];
// 마을 들판 작물과 도구 (서버 kids__field_crop, kids__field_tool과 같다)
const FIELD_CROP = {
  carrot: { kind: 'dry', need: 72, base: 38, seed: 3, water: 2 }, potato: { kind: 'dry', need: 96, base: 48, seed: 3, water: 2 },
  wheat: { kind: 'dry', need: 120, base: 64, seed: 2, water: 2 }, rice: { kind: 'paddy', need: 144, base: 62, seed: 3, water: 2 },
};
const FIELD_TOOL = {
  hoe: { hand: true, buy: 10, rent: 1 }, can: { hand: true, buy: 8, rent: 1 }, sickle: { hand: true, buy: 10, rent: 1 },
  tiller: { hand: false, rent: 4 }, sprinkler: { hand: false, rent: 3 }, combine: { hand: false, rent: 4 },
};
function weekOf(day) {
  const d = new Date(day + 'T00:00:00');
  d.setDate(d.getDate() - d.getDay());
  return iso(d);
}
function fail(code) {
  const e = new Error(code);
  e.code = code;
  throw e;
}
const ID_RE = /^[가-힣A-Za-z0-9_]{2,12}$/;
const ARK_PAIRS = { easy: 6, normal: 8, hard: 10 }; // 노아의 방주 난이도마다 짝 수
const nowIso = (minAgo = 0) => new Date(Date.now() - minAgo * 60000).toISOString();
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); }; // 놀이 기록은 실제 오늘 기준

// 체험판 그림·사진은 따로 저장한다 (브라우저 저장 공간이 차면 오래된 것부터 지운다)
const IMG = 'kv.demo.img.';
function imgPut(db, id, b64) {
  for (let i = 0; i < 12; i++) {
    try {
      localStorage.setItem(IMG + id, b64);
      db.imgs = (db.imgs || []).filter((x) => x !== id).concat(id);
      return true;
    } catch (e) {
      const old = (db.imgs || []).find((x) => !x.startsWith('seed'));
      if (!old) return false;
      try { localStorage.removeItem(IMG + old); } catch (er) { /* 무시 */ }
      db.imgs = db.imgs.filter((x) => x !== old);
    }
  }
  return false;
}
function imgGet(id) { try { return id ? localStorage.getItem(IMG + id) : null; } catch (e) { return null; } }
function imgDel(db, id) { try { localStorage.removeItem(IMG + id); } catch (e) { /* 무시 */ } db.imgs = (db.imgs || []).filter((x) => x !== id); }
const isJpeg = (b64) => typeof b64 === 'string' && b64.startsWith('/9j/');

// 예시 친구들이 그린 그림 (체험판 전시관이 비어 있지 않게)
function seedDrawings() {
  const make = (paint) => {
    const c = document.createElement('canvas');
    c.width = 800; c.height = 600;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 600);
    x.lineCap = 'round'; x.lineJoin = 'round';
    paint(x);
    return { img: toJpeg(c, { maxSide: 800, quality: 0.8, maxBytes: 300000 }).b64, thumb: toJpeg(c, { maxSide: 240, quality: 0.75, maxBytes: 28000 }).b64 };
  };
  const church = make((x) => {
    x.fillStyle = '#BFE6F7'; x.fillRect(0, 0, 800, 380);
    x.fillStyle = '#F6D55C'; x.beginPath(); x.arc(660, 100, 60, 0, 7); x.fill();
    x.fillStyle = '#8DCC5F'; x.beginPath(); x.ellipse(400, 560, 520, 230, 0, 0, 7); x.fill();
    x.fillStyle = '#FFF3DA'; x.fillRect(280, 260, 240, 200);
    x.fillStyle = '#EF6461'; x.beginPath(); x.moveTo(250, 270); x.lineTo(400, 160); x.lineTo(550, 270); x.fill();
    x.fillStyle = '#8B5E3C'; x.fillRect(370, 360, 60, 100);
    x.strokeStyle = '#6B4429'; x.lineWidth = 12; x.beginPath(); x.moveTo(400, 60); x.lineTo(400, 160); x.moveTo(365, 95); x.lineTo(435, 95); x.stroke();
    x.fillStyle = '#7EC8F2'; x.fillRect(300, 290, 50, 50); x.fillRect(450, 290, 50, 50);
  });
  const rainbow = make((x) => {
    x.fillStyle = '#E6F5FC'; x.fillRect(0, 0, 800, 600);
    ['#EF6461', '#F49A4C', '#F6D55C', '#5DB760', '#7EC8F2', '#3F6FD8', '#A07FE3'].forEach((c, i) => {
      x.strokeStyle = c; x.lineWidth = 26; x.beginPath(); x.arc(400, 520, 330 - i * 26, Math.PI, 0); x.stroke();
    });
    x.fillStyle = '#fff';
    for (const [cx, cy] of [[120, 480], [680, 480]]) { x.beginPath(); x.arc(cx, cy, 60, 0, 7); x.arc(cx + 60, cy + 10, 50, 0, 7); x.arc(cx - 60, cy + 10, 50, 0, 7); x.fill(); }
  });
  return [church, rainbow];
}

// 데리고 다니는 애완동물 (제한 없음, 2026-12-05 전에는 세 마리까지). 예전 체험판 자료는 pet 한 마리만 있다
function petsOf(c) {
  if (!c) return [];
  if (Array.isArray(c.pets)) return c.pets.filter((x) => ITEM_PRICE[x] && String(x).startsWith('pet_')).slice(0, 100);
  return c.pet ? [c.pet] : [];
}
function petsJson(c) { return petsOf(c).map((item) => ({ item, name: ((c && c.pet_names) || {})[item] || null, ...wearJson(c, item) })); }
function wearJson(c, item) { const w = ((c && c.pet_wear) || {})[item]; return w ? { wear: { ...w } } : {}; } // 입은 옷 (서버 kids__pets_json과 같다)
// 집에서 쉬는 동물: 가진 동물 가운데 데리고 다니지 않는 동물 (서버 kids__rest_pets와 같다)
function restPets(db, id) {
  const c = db.children.find((x) => x.id === id);
  if (!c) return [];
  const out = petsOf(c), bag = (db.items || {})[id] || {};
  return Object.keys(bag).filter((k) => k.startsWith('pet_') && bag[k] > 0 && !out.includes(k)).sort().map((item) => ({ item, name: (c.pet_names || {})[item] || null, ...wearJson(c, item) }));
}
function dropPet(c, item) {
  c.pets = petsOf(c).filter((x) => x !== item);
  c.pet = c.pets[0] || null;
  if (c.pet_names) { c.pet_names = { ...c.pet_names }; delete c.pet_names[item]; }
}

// 이 기기에 남은 체험판 자료에 새 계획(이야기, 묵상 해설)을 덮어쓴다. 아이들이 쓴 글은 그대로 둔다.
// 체험판 예시 친구 바다는 토끼를 데리고 다닌다 (친구 애완동물이 어떻게 보이는지)
function seedPets(db) {
  // 바다의 토끼 이름 (이름 짓기가 생긴 뒤 한 번)
  if (db && !db.petNamesSeeded) {
    db.petNamesSeeded = true;
    const c = (db.children || []).find((x) => x.id === 'c3');
    if (c && c.pet === 'pet_rabbit' && !(c.pet_names || {}).pet_rabbit) c.pet_names = { ...(c.pet_names || {}), pet_rabbit: '솜이' };
  }
  if (!db || db.petsSeeded) return db;
  db.petsSeeded = true;
  const c3 = (db.children || []).find((c) => c.id === 'c3');
  if (c3 && !c3.pet) {
    c3.pet = 'pet_rabbit';
    c3.pet_names = { pet_rabbit: '솜이' };
    db.items = db.items || {};
    db.items.c3 = { ...(db.items.c3 || {}), pet_rabbit: 1 };
  }
  return db;
}
// 체험판 예시 친구 바다의 꾸민 집 (한 번만. 바다로 들어가서 바꾼 집은 그대로 둔다)
function seedHome(db) {
  if (!db || db.homeSeeded) return db;
  db.homeSeeded = true;
  db.homes = db.homes || {};
  if (!(db.homes.c3 || []).length) {
    const s = sampleHome();
    db.homes.c3 = s.layout;
    db.items = db.items || {};
    db.items.c3 = { ...(db.items.c3 || {}) };
    for (const [k, n] of Object.entries(s.items)) db.items.c3[k] = Math.max(db.items.c3[k] || 0, n);
  }
  return db;
}
function syncPlan(db) {
  seedPets(db);
  seedHome(db);
  if (!db || db.planVersion === PLAN.version) return db; // 한 번만 (선생님이 고친 내용은 남긴다)
  db.planVersion = PLAN.version;
  try {
    PLAN.verses.forEach((v, i) => { if (!db.verses.some((y) => y.ref === v.ref)) db.verses.push({ id: `v${i + 1}`, ref: v.ref, body: v.body, version: PLAN.verse_version, sort_order: i + 1, is_current: false, is_published: true }); }); // 새로 넣은 구절
    for (const w of PLAN.weeks) {
      const x = (db.weeks || []).find((y) => y.week_start === w.week_start);
      if (x) Object.assign(x, { theme: w.theme, copy_ref: w.copy.ref, copy_intro: w.copy.intro, copy_passage: w.copy.verses });
      else db.weeks.push({ week_start: w.week_start, theme: w.theme, verse_id: (db.verses.find((y) => y.ref === w.verse_ref) || {}).id || null, copy_ref: w.copy.ref, copy_intro: w.copy.intro, copy_passage: w.copy.verses, is_published: true }); // 새로 넣은 달
      for (const d of w.days) {
        const q = (db.qt || []).find((y) => y.day === d.date);
        if (q) Object.assign(q, { title: d.title, ref: d.ref, passage: d.verses, questions: d.questions, prayer: d.prayer, action: d.action, note: d.note || '' });
        else db.qt.push({ day: d.date, week_start: w.week_start, title: d.title, ref: d.ref, passage: d.verses, questions: d.questions, prayer: d.prayer, action: d.action, note: d.note || '' });
      }
    }
    for (const v of PLAN.verses) { const x = (db.verses || []).find((y) => y.ref === v.ref && y.version === '개역한글'); if (x) Object.assign(x, { body: v.body, version: PLAN.verse_version }); }
    db.qt = db.qt.filter((q) => q.day < TD_FROM || TD.some((x) => x.day === q.day)); // 통독이 없는 날(주일)의 옛 묵상은 뺀다
  } catch (e) { /* 그대로 쓴다 */ }
  return db;
}

export class DemoBackend {
  constructor() {
    this.key = 'kv.demo.db.v4';
    this.db = this.load();
  }
  load() {
    try {
      const s = localStorage.getItem(this.key);
      if (s) return syncPlan(JSON.parse(s));
    } catch (e) { /* 무시 */ }
    const db = seedHome(seedPets(this.seed()));
    try {
      seedDrawings().forEach((d, i) => {
        const id = `seed${i + 1}`;
        imgPut(db, id, d.img);
        imgPut(db, id + 't', d.thumb);
        db.art.push({ id, child: i ? 'c3' : 'c2', title: i ? '구름 위 무지개' : '우리 교회', img: id, thumb: id + 't', shared: true, hidden: false, at: nowIso(120 - i * 60) });
      });
    } catch (e) { /* 그림을 못 만들어도 계속 */ }
    return db;
  }
  save() {
    try { localStorage.setItem(this.key, JSON.stringify(this.db)); } catch (e) { /* 무시 */ }
  }
  seed() {
    const t = today();
    const verses = PLAN.verses.map((v, i) => ({ id: `v${i + 1}`, ref: v.ref, body: v.body, version: PLAN.verse_version, sort_order: i + 1, is_current: false, is_published: true }));
    const vid = (ref) => (verses.find((v) => v.ref === ref) || {}).id || null;
    const weeks = PLAN.weeks.map((w) => ({
      week_start: w.week_start, theme: w.theme, verse_id: vid(w.verse_ref), copy_ref: w.copy.ref, copy_intro: w.copy.intro,
      copy_passage: w.copy.verses, is_published: true,
    }));
    const qt = PLAN.weeks.flatMap((w) => w.days.map((d) => ({
      day: d.date, week_start: w.week_start, title: d.title, ref: d.ref, passage: d.verses, questions: d.questions, prayer: d.prayer, action: d.action, note: d.note || '',
    })));
    const wk = weekOf(t);
    const curVerse = weeks.find((w) => w.week_start === wk).verse_id;
    return {
      planVersion: PLAN.version,
      verses, weeks, qt,
      children: [
        { id: 'c1', login_id: '체험', pin: '1234', name: '체험 어린이', birthdate: '2017-05-05', consent_date: t, village_name: null, avatar: null, fruits: 0, last_seen_at: null, memory: {} },
        { id: 'c2', login_id: '하늘', pin: '1111', name: '예시 하늘', birthdate: '2016-09-12', consent_date: t, village_name: '하늘이',
          avatar: { v: 1, skin: 0, eyes: 'sparkle', eyeColor: 1, brows: 'soft', nose: 'dot', mouth: 'grin', cheek: 'pink', hair: 'pigtails', hairColor: 0, outfit: 'dress', outfitColor: 10, bottomColor: 0, shoeColor: 3, hat: 'flower', hatColor: 2 },
          fruits: 12, last_seen_at: nowIso(30), memory: { [curVerse]: { practice_count: 3, best_score: 95, passed: true, last: t, first: nowIso(300) } } },
        { id: 'c3', login_id: '바다', pin: '2222', name: '예시 바다', birthdate: '2018-02-20', consent_date: t, village_name: '바다',
          avatar: { v: 1, skin: 3, eyes: 'round', eyeColor: 0, brows: 'thick', nose: 'round', mouth: 'smile', cheek: 'none', hair: 'spiky', hairColor: 1, outfit: 'hoodie', outfitColor: 7, bottom: 'cargo', bottomColor: 10, shoeColor: 4, hat: 'cap', hatColor: 0 },
          fruits: 4, last_seen_at: null, memory: { [curVerse]: { practice_count: 1, best_score: 80, passed: false, last: t, first: nowIso(120) } } },
      ],
      qtEntries: [
        { child: 'c2', day: t, answer: '하나님이 하신 일을 생각하니 마음이 따뜻해졌어요. 오늘 동생한테 먼저 양보해 볼래요.', prayer: '', shared: true, hidden: false, at: nowIso(200) },
        { child: 'c3', day: t, answer: '조금 어려웠지만 끝까지 읽었어요.', prayer: '', shared: false, hidden: false, at: nowIso(90) },
      ],
      copyEntries: [{ child: 'c2', week: wk, note: '천천히 따라 쓰니까 말씀이 더 잘 기억났어요.', shared: true, hidden: false, at: nowIso(400) }],
      reactions: [{ kind: 'qt', target: 'c2', key: t, from: 'c3', r: 'heart' }],
      art: [],
      fish: [
        { child: 'c2', fish: 'carp', size: 52.4, at: nowIso(50) },
        { child: 'c3', fish: 'crucian', size: 21.0, at: nowIso(20) },
        { child: 'c2', fish: 'medaka', size: 3.1, at: nowIso(45) },
      ],
      cook: { c2: { manna: { stars: 3, times: 1, with_friend: 0 } } },

      imgs: [],
      teachers: [{ id: 't1', login_id: '선생님', pw: 'demo1234', name: '체험 선생님' }],
      sessions: {},
    };
  }
  session(token, kind) {
    const s = this.db.sessions[token];
    if (!s || s.kind !== kind) fail('SESSION');
    return s.id;
  }
  newSession(kind, id) {
    const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
    this.db.sessions[token] = { kind, id };
    return token;
  }
  child(id) { return this.db.children.find((c) => c.id === id) || fail('NOT_FOUND'); }
  call(fn, a) {
    this.db = this.load(); // 다른 탭이 바꾼 내용을 먼저 읽는다
    this.xmasTick(); // 정한 때가 지났으면 크리스마스 선물 (서버 cron과 같다. 선물이라 번 열매로 세지 않는다)
    const before = new Map(this.db.children.map((c) => [c.id, c.fruits || 0]));
    const out = this[fn] ? this[fn](a) : fail('NOT_FOUND');
    // 번 열매 (서버의 kids_children 트리거와 같다): 열매가 늘면 그 주에 더한다. 번 것이 아닌 거래는 뺀다
    if (!NOT_INCOME.includes(fn)) {
      const wk = this.bankWeek();
      for (const c of this.db.children) {
        const d = (c.fruits || 0) - (before.get(c.id) || 0);
        if (d > 0) { const I = this.db.income || (this.db.income = {}); const m = I[c.id] || (I[c.id] = {}); m[wk] = (m[wk] || 0) + d; }
      }
    }
    this.save();
    return out;
  }
  currentVerse() {
    const w = this.db.weeks.find((x) => x.week_start === weekOf(today()) && x.is_published);
    if (w && w.verse_id && this.db.verses.some((v) => v.id === w.verse_id && v.is_published)) return w.verse_id;
    const v = this.db.verses.find((x) => x.is_current && x.is_published);
    return v ? v.id : null;
  }
  reactions(kind, key, target, viewer) {
    const rs = this.db.reactions.filter((r) => r.kind === kind && r.key === key && r.target === target);
    const counts = {};
    rs.forEach((r) => { counts[r.r] = (counts[r.r] || 0) + 1; });
    return { counts, mine: rs.filter((r) => r.from === viewer).map((r) => r.r) };
  }
  // 놀이 마당 열기 (서버 kids__cleared_today와 같다): 오늘 묵상, 또는 이번 주 암송·필사를 오늘 처음 함.
  // 오늘 묵상할 것이 없는 날에는 예전처럼 암송 연습이나 필사를 오늘 하면 열린다
  qtToday() { return this.publishedDays().includes(today()); }
  cleared(me) {
    if (this.playFree()) return true;
    const c = this.child(me);
    if (c.teacher) return true; // 선생님 주민은 늘 열려 있다
    const s = startOfToday(), t = today(), wk = weekOf(t), vId = this.currentVerse();
    const m = vId && c.memory[vId];
    if (this.db.qtEntries.some((e) => e.child === me && e.day === t)) return true;
    if (this.tdOpen(t)) return false; // 통독이 있는 날은 이야기를 읽고 묵상까지 마쳐야 열린다
    if (m && m.first && m.first >= s) return true;
    if (this.db.copyEntries.some((e) => e.child === me && e.week === wk && e.at >= s)) return true;
    if (this.qtToday()) return false;
    return Object.values(c.memory).some((x) => x.last === t) || this.db.copyEntries.some((e) => e.child === me && (e.updatedAt || e.at) >= s);
  }
  // 묵상을 며칠째 이어서 했는지 (오늘 아직 안 했으면 어제까지, 묵상할 것이 없던 날은 건너뛴다)
  qtStreak(me) {
    const days = new Set(this.publishedDays());
    const mine = new Set(this.db.qtEntries.filter((e) => e.child === me).map((e) => e.day));
    const d = new Date(today() + 'T12:00:00');
    const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    if (!mine.has(iso(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    for (let i = 0; i < 120; i++) {
      const k = iso(d);
      if (mine.has(k)) n++;
      else if (days.has(k)) break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  gate(me) { if (!this.cleared(me)) fail('PLAY_LOCKED'); }

  // ---------- 통독 등대 (서버 sql/2026-12-26-tongdok.sql과 같은 규칙) ----------
  tdStarted() { return TD_ON && today() >= TD_FROM; }
  tdDays() { return TD.map((x) => x.day).filter((d) => d <= today()); }
  tdOpen(day) { return this.tdStarted() && this.tdDays().includes(day); }
  tdText(day) { return { ...TD.find((x) => x.day === day), ...((this.db.tdEdit || {})[day] || {}) }; }
  tdReads() {
    if (!this.db.tdReads) this.db.tdReads = [{ child: 'c2', day: today(), at: nowIso(190), full: true, who: 'family' }, { child: 'c3', day: today(), at: nowIso(80), full: false, who: null }];
    return this.db.tdReads;
  }
  tdRead(me, day) { return this.tdReads().find((r) => r.child === me && r.day === day) || null; }
  kids_tongdok_day({ p_token, p_day }) {
    const me = this.session(p_token, 'child'), t = today(), days = this.tdStarted() ? this.tdDays() : [];
    const day = days.filter((d) => d <= (p_day && p_day < t ? p_day : t)).pop();
    if (!day) return { td: null, next_start: TD[0].day };
    const x = this.tdText(day), r = this.tdRead(me, day), i = days.indexOf(day);
    return {
      td: { day, ref: x.ref, title: x.title, flow: x.flow, story: x.story, lens: x.lens, quiz: { q: x.quiz.q, o: x.quiz.o }, is_today: day === t, qt: this.publishedDays().includes(day) },
      prev: i > 0 ? days[i - 1] : null, next: i < days.length - 1 ? days[i + 1] : null,
      mine: r ? { full: !!r.full, who: r.who, qt: this.db.qtEntries.some((e) => e.child === me && e.day === day) } : null,
      total: this.tdReads().filter((q) => q.child === me).length,
      friends: this.tdReads().filter((q) => q.day === day).sort((a, b) => a.at.localeCompare(b.at)).map((q) => { const c = this.child(q.child); return { id: c.id, name: c.village_name, avatar: c.avatar, me: c.id === me, full: !!q.full }; }).filter((f) => f.name),
    };
  }
  kids_tongdok_read({ p_token, p_day, p_answer }) {
    const me = this.session(p_token, 'child');
    if (!this.tdOpen(p_day)) fail('NOT_FOUND');
    if (p_answer !== this.tdText(p_day).quiz.a) return { ok: false };
    const c = this.child(me), first = !this.tdRead(me, p_day), gained = first ? this.rewards().tongdok : 0;
    if (first) this.tdReads().push({ child: me, day: p_day, at: nowIso(), full: false, who: null });
    c.fruits += gained;
    return { ok: true, first, gained, fruits: c.fruits, lit: this.tdReads().filter((r) => r.day === p_day).length };
  }
  kids_tongdok_full({ p_token, p_day, p_who }) {
    const me = this.session(p_token, 'child'), c = this.child(me), r = this.tdRead(me, p_day);
    if (!['alone', 'family', 'friend'].includes(p_who)) fail('NOT_FOUND');
    if (!r) fail('NEED_TONGDOK');
    const gained = r.full ? 0 : this.rewards().tongdok_full;
    if (!r.full) { r.full = true; r.who = p_who; c.fruits += gained; }
    return { gained, fruits: c.fruits };
  }
  kids_t_tongdok({ p_token }) {
    this.session(p_token, 'teacher');
    return { from: TD_FROM, today: today(), days: TD.map((x) => { const R = this.tdReads().filter((r) => r.day === x.day); const y = this.tdText(x.day);
      return { day: x.day, ref: y.ref, title: y.title, flow: y.flow, story: y.story, lens: y.lens, quiz: y.quiz, reads: R.length, fulls: R.filter((r) => r.full).length }; }) };
  }
  kids_t_tongdok_save({ p_token, p_day, p_title, p_flow, p_story, p_lens }) {
    this.session(p_token, 'teacher');
    if (!Array.isArray(p_story) || p_story.length < 1 || p_story.length > 12 || p_story.some((x) => typeof x !== 'string' || !x || x.length > 900)) fail('BAD_PASSAGE');
    const title = String(p_title || '').trim();
    if (!title || title.length > 40 || String(p_flow || '').length > 300 || String(p_lens || '').length > 600) fail('TOO_LONG');
    if (!TD.some((x) => x.day === p_day)) fail('NOT_FOUND');
    (this.db.tdEdit = this.db.tdEdit || {})[p_day] = { title, flow: String(p_flow || '').trim(), story: p_story, lens: String(p_lens || '').trim() };
    return this.kids_t_tongdok({ p_token });
  }
  kids_t_set_tongdok_rewards({ p_token, p_tongdok = null, p_full = null }) {
    this.session(p_token, 'teacher');
    for (const x of [p_tongdok, p_full]) if (x != null && (!Number.isInteger(x) || x < 0 || x > 10)) fail('BAD_REWARD');
    const v = this.villageConf();
    if (p_tongdok != null) v.rewards.tongdok = p_tongdok;
    if (p_full != null) v.rewards.tongdok_full = p_full;
    return this.kids_t_village({ p_token });
  }
  publishedDays() {
    return this.db.qt.filter((q) => this.db.weeks.some((w) => w.week_start === q.week_start && w.is_published)).map((q) => q.day).sort();
  }

  // 할인 이벤트: 끝나지 않았으면 { pct, name, from, to, active } (서버 kids__sale_event와 같다)
  saleEvent() {
    const t = Date.now();
    return t < Date.parse(SALE_EVENT.to) ? { ...SALE_EVENT, active: t >= Date.parse(SALE_EVENT.from) } : null;
  }
  // 지금 걸린 할인: 선생님 할인과 진행 중인 이벤트 할인 가운데 큰 값 (서버 kids__sale와 같다)
  saleNow() { const ev = this.saleEvent(); return Math.max(this.villageConf().sale, ev && ev.active ? ev.pct : 0); }
  // 크리스마스 선물: 정한 때가 지나면 한 번만, 선생님 주민을 뺀 모든 아이에게 (서버 kids__gift_all과 같다)
  xmasTick() {
    const t = Date.now();
    if (t < Date.parse(XMAS_GIFT.at) || t >= Date.parse(XMAS_GIFT.until) || (this.db.giftAll || {})[XMAS_GIFT.key]) return;
    const from = this.db.children.find((c) => c.teacher);
    this.db.gifts = this.db.gifts || [];
    let n = 0;
    for (const c of this.db.children) {
      if (c.teacher) continue;
      c.fruits = (c.fruits || 0) + XMAS_GIFT.n;
      this.db.gifts.push({ id: t + n, from: from ? from.id : null, to: c.id, n: XMAS_GIFT.n, msg: 'xmas', at: nowIso(), seen: false });
      n += 1;
    }
    (this.db.notices || (this.db.notices = [])).push({ id: t, body: XMAS_GIFT.notice, at: nowIso(), hidden: false });
    (this.db.giftAll || (this.db.giftAll = {}))[XMAS_GIFT.key] = { at: nowIso(), n };
  }
  // 누구나 놀이 날 (이 날짜까지는 말씀 활동을 안 해도 놀이 마당이 열린다)
  villageConf() {
    const v = this.db.village || (this.db.village = { chat_open: true, free_until: '' });
    if (!SALES.includes(v.sale)) v.sale = 0;
    if (!Number.isInteger(v.sell_day)) v.sell_day = SELL_DAY_DEFAULT;
    if (!v.rewards || typeof v.rewards !== 'object') v.rewards = {};
    return v;
  }
  // 말씀 활동 열매 (서버 kids__rewards와 같다: 정해 둔 값이 없으면 처음 값, 사진 열매는 필사 열매보다 작지 않게)
  rewards() {
    const r = this.villageConf().rewards;
    const n = (x, d, lo, hi) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);
    const copy = n(r.copy, 5, 1, 30);
    return { qt: n(r.qt, 5, 1, 20), memory: n(r.memory, 2, 1, 10), memory_verses: n(r.memory_verses, 3, 1, 20), memory_perfect: n(r.memory_perfect, 2, 0, 10),
      copy, photo: Math.max(copy, n(r.photo, 20, 1, 50)), stamp: n(r.stamp, 10, 1, 50),
      tongdok: n(r.tongdok, 2, 0, 10), tongdok_full: n(r.tongdok_full, 2, 0, 10) };
  }
  playFree() { const f = this.villageConf().free_until; return /^\d{4}-\d{2}-\d{2}$/.test(f) && f >= today(); }

  // ---------- 마을 글 대화 ----------
  kids_features() { return { tongdok: true, career: true, baker: true, jobwork: Object.keys(JOBWORK), dish: true, comments: true, dm: true, eat: true, bugs: true, shop: true, lectio: true, photo10: true, pets: true, home: true, feedback: true, gift: true, sell: true, wardrobe: true, sea: true, visit: true, mail: true, qtgate: true, teachervillage: true, beach: true, skip: true, ark: true, petname: true, farm: true, arkboard: true, pets3: true, hair: true, breeds: true, skip2: true, volley: true, expand: true, houses: true, hide: true, nbr: true, rewards: this.rewards(), jrope: true, jr2: true, bath: true, hlock: true, ropes: true, dungeon: true, arcade: true, pethouse: true, arcoop: true, arclevel: true, race: true, xmashome: true, petsall: true, bank: true, nanum: this.nanumDone(), trade: true, notice: true, tithe: true, field: true, works: true, air: true, turtle: true, surf: true, snow: true, firms: true, bakery: true, export: true, stocks: true, getbol: true, up2: true, petcare2: true, story: true, oil: true, store: true, booth: true, steps: 2 }; }

  // ---------- 열매 은행 (서버 sql/2026-12-06-bank.sql과 같은 규칙) ----------
  bankConf() {
    const b = this.villageConf().bank || {};
    const n = (x, d, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : d);
    const r10 = Number.isInteger(b.rate10) && b.rate10 >= 0 && b.rate10 <= 200 ? b.rate10 : 35; // 이율 (0.1% 단위. 2026-12-09부터 매주 3.5%, 상한 없음)
    return { rate: r10 / 10, sv_bonus: n(b.sv_bonus, 20, 0, 50), sv_weeks: n(b.sv_weeks, 4, 2, 8), nanum_target: n(b.nanum_target, 300, 50, 5000) };
  }
  bankWeek() { return weekOf(iso(new Date())); } // 은행은 실제 오늘의 주 (일요일에 시작)
  nanumDone() { return (this.db.nanumDone || []).map((d) => d.goal); }
  nanumGoal() { return ['fountain', 'belltower'].find((g) => !this.nanumDone().includes(g)) || null; }
  bankLog(me, kind, n) {
    const L = this.db.bankLog || (this.db.bankLog = []);
    L.push({ child: me, kind, n, at: nowIso() });
    if (L.length > 600) L.splice(0, L.length - 600);
  }
  // 지난 주(들)의 이자: 첫 주는 그 주에 가장 적었던 잔액, 다음 주부터는 잔액에 (52주까지)
  bankAccrue(me) {
    const b = (this.db.bank || {})[me], cur = this.bankWeek();
    if (!b || b.week >= cur) return;
    const { rate } = this.bankConf();
    const weeks = Math.min(52, Math.floor((new Date(cur) - new Date(b.week)) / 604800000));
    let bal = b.balance, total = 0, car = b.carry || 0;
    for (let i = 1; i <= weeks; i++) {
      const base = i === 1 ? b.low : bal;
      let it = 0;
      if (rate > 0) { const ex = (base * rate) / 100 + car; it = Math.floor(ex + 1e-9); car = Math.round((ex - it) * 10000) / 10000; }
      bal += it;
      total += it;
    }
    Object.assign(b, { balance: bal, low: bal, week: cur, earned: b.earned + total, carry: car, last_interest: total > 0 ? total : b.last_interest });
    if (total > 0) this.bankLog(me, 'interest', total);
  }
  bankJson(me) {
    const b = (this.db.bank || {})[me], c = this.bankConf(), cur = this.bankWeek(), g = this.nanumGoal();
    const s = (this.db.savings || []).find((x) => x.child === me && x.status === 'open');
    const exact = b && c.rate > 0 ? (b.low * c.rate) / 100 + (b.carry || 0) : 0;
    const est = Math.floor(exact + 1e-9);
    const nl = (this.db.nanum || []).filter((x) => x.goal === g);
    return {
      fruits: this.child(me).fruits, balance: b ? b.balance : 0, low: b ? b.low : 0, earned: b ? b.earned : 0, last_interest: b ? b.last_interest : 0, next_interest: est, next_exact: Math.round(exact * 100) / 100, carry: Math.round(((b && b.carry) || 0) * 100) / 100, week: cur, conf: c,
      savings: s ? { weekly: s.weekly, weeks: s.weeks, paid: s.paid, bonus_pct: s.bonus_pct, total: s.paid * s.weekly, bonus: Math.round((s.weekly * s.weeks * s.bonus_pct) / 100),
        can_pay: s.paid < s.weeks && (!s.last_week || s.last_week < cur), can_claim: s.paid >= s.weeks && s.last_week < cur } : null,
      nanum: { goal: g, target: c.nanum_target, total: nl.reduce((a, x) => a + x.n, 0), mine: nl.filter((x) => x.child === me).reduce((a, x) => a + x.n, 0),
        friends: new Set(nl.map((x) => x.child)).size, done: this.nanumDone() },
      log: (this.db.bankLog || []).filter((l) => l.child === me).slice(-8).reverse().map(({ kind, n, at }) => ({ kind, n, at })),
    };
  }
  takeFruits(me, n) { const c = this.child(me); if (c.fruits < n) fail('NO_FRUIT'); c.fruits -= n; }
  openSavings(me) { return (this.db.savings || []).find((x) => x.child === me && x.status === 'open'); }
  kids_bank({ p_token }) { const me = this.session(p_token, 'child'); this.bankAccrue(me); return this.bankJson(me); }
  kids_bank_in({ p_token, p_n }) {
    const me = this.session(p_token, 'child');
    if (!Number.isInteger(p_n) || p_n < 1 || p_n > 9999) fail('BAD_N');
    this.bankAccrue(me);
    this.takeFruits(me, p_n);
    const B = this.db.bank || (this.db.bank = {});
    if (B[me]) B[me].balance += p_n;
    else B[me] = { balance: p_n, low: 0, week: this.bankWeek(), earned: 0, last_interest: 0 };
    this.bankLog(me, 'in', p_n);
    return this.bankJson(me);
  }
  kids_bank_out({ p_token, p_n }) {
    const me = this.session(p_token, 'child');
    if (!Number.isInteger(p_n) || p_n < 1 || p_n > 9999) fail('BAD_N');
    this.bankAccrue(me);
    const b = (this.db.bank || {})[me];
    if (!b || b.balance < p_n) fail('NO_BANK');
    b.balance -= p_n;
    b.low = Math.min(b.low, b.balance);
    this.child(me).fruits += p_n;
    this.bankLog(me, 'out', p_n);
    return this.bankJson(me);
  }
  kids_sv_open({ p_token, p_weekly }) {
    const me = this.session(p_token, 'child'), c = this.bankConf();
    if (![5, 10, 20, 30].includes(p_weekly)) fail('BAD_N');
    if (this.openSavings(me)) fail('HAVE_SAVINGS');
    this.takeFruits(me, p_weekly);
    (this.db.savings || (this.db.savings = [])).push({ child: me, weekly: p_weekly, weeks: c.sv_weeks, bonus_pct: c.sv_bonus, paid: 1, last_week: this.bankWeek(), status: 'open', at: nowIso() });
    this.bankLog(me, 'sv_pay', p_weekly);
    this.bankAccrue(me);
    return this.bankJson(me);
  }
  kids_sv_pay({ p_token }) {
    const me = this.session(p_token, 'child'), cur = this.bankWeek();
    const s = this.openSavings(me) || fail('NO_SAVINGS');
    if (s.paid >= s.weeks) fail('SV_FULL');
    if (s.last_week >= cur) fail('SV_WEEK');
    this.takeFruits(me, s.weekly);
    s.paid++;
    s.last_week = cur;
    this.bankLog(me, 'sv_pay', s.weekly);
    this.bankAccrue(me);
    return this.bankJson(me);
  }
  kids_sv_claim({ p_token }) {
    const me = this.session(p_token, 'child'), cur = this.bankWeek();
    const s = this.openSavings(me) || fail('NO_SAVINGS');
    if (s.paid < s.weeks || s.last_week >= cur) fail('SV_NOT_YET');
    const got = s.paid * s.weekly + Math.round((s.weekly * s.weeks * s.bonus_pct) / 100);
    Object.assign(s, { status: 'done', got });
    this.child(me).fruits += got;
    this.bankLog(me, 'sv_done', got);
    this.bankAccrue(me);
    return { ...this.bankJson(me), got };
  }
  kids_sv_break({ p_token }) {
    const me = this.session(p_token, 'child');
    const s = this.openSavings(me) || fail('NO_SAVINGS');
    const got = s.paid * s.weekly;
    Object.assign(s, { status: 'broken', got });
    this.child(me).fruits += got;
    this.bankLog(me, 'sv_break', got);
    this.bankAccrue(me);
    return { ...this.bankJson(me), got };
  }
  kids_nanum_give({ p_token, p_n }) {
    const me = this.session(p_token, 'child');
    if (!Number.isInteger(p_n) || p_n < 1 || p_n > 50) fail('BAD_N');
    const g = this.nanumGoal() || fail('NANUM_DONE');
    this.takeFruits(me, p_n);
    (this.db.nanum || (this.db.nanum = [])).push({ goal: g, child: me, n: p_n, at: nowIso() });
    this.bankLog(me, 'nanum', p_n);
    let reached = null;
    const total = this.db.nanum.filter((x) => x.goal === g).reduce((a, x) => a + x.n, 0);
    if (total >= this.bankConf().nanum_target) { (this.db.nanumDone || (this.db.nanumDone = [])).push({ goal: g, total, at: nowIso() }); reached = g; }
    return { ...this.bankJson(me), reached };
  }
  kids_t_bank({ p_token }) {
    this.session(p_token, 'teacher');
    const B = this.db.bank || {}, g = this.nanumGoal(), nl = (this.db.nanum || []).filter((x) => x.goal === g);
    const kids = this.db.children.filter((c) => c.village_name && (B[c.id] || this.openSavings(c.id))).map((c) => {
      const s = this.openSavings(c.id);
      return { name: c.village_name, fruits: c.fruits, balance: B[c.id] ? B[c.id].balance : 0, earned: B[c.id] ? B[c.id].earned : 0, savings: s ? { weekly: s.weekly, paid: s.paid, weeks: s.weeks } : null };
    }).sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
    return { conf: this.bankConf(), kids, total_balance: Object.values(B).reduce((a, b) => a + b.balance, 0), total_interest: Object.values(B).reduce((a, b) => a + b.earned, 0),
      nanum: { goal: g, total: nl.reduce((a, x) => a + x.n, 0), friends: new Set(nl.map((x) => x.child)).size, done: this.nanumDone() } };
  }
  kids_t_set_bank({ p_token, p_rate = null, p_sv_bonus = null, p_sv_weeks = null, p_nanum_target = null }) {
    this.session(p_token, 'teacher');
    const bad = (x, lo, hi) => x != null && (!Number.isInteger(x) || x < lo || x > hi);
    const badRate = p_rate != null && (typeof p_rate !== 'number' || p_rate < 0 || p_rate > 20 || Math.abs(p_rate * 10 - Math.round(p_rate * 10)) > 1e-9);
    if (badRate || bad(p_sv_bonus, 0, 50) || bad(p_sv_weeks, 2, 8) || bad(p_nanum_target, 50, 5000)) fail('BAD_BANK');
    const v = this.villageConf(), b = v.bank || (v.bank = {});
    if (p_rate != null) b.rate10 = Math.round(p_rate * 10);
    for (const [k, x] of [['sv_bonus', p_sv_bonus], ['sv_weeks', p_sv_weeks], ['nanum_target', p_nanum_target]]) if (x != null) b[k] = x;
    return this.kids_t_bank({ p_token });
  }
  // ---------- 주식 창구 (서버 sql/2026-12-09-stocks.sql과 같은 셈. 체험판은 여는 시간을 따지지 않는다) ----------
  stockConf() {
    const s = this.villageConf().stocks || {}, n = (x, d, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : d);
    return { open: n(s.open, 1, 0, 1), div: n(s.div, 30, 0, 50), cap: n(s.cap, 5, 1, 10), shares: 20, step: 2, band: 20, lock_h: 72, from: 7, to: 22, max_n: 5 };
  }
  stockCash(co, L) { return L.filter((x) => x.account === co).reduce((a, x) => a + x.amount, 0); }
  stockProfit(co, from, to, L) { return L.filter((x) => x.account === co && x.day >= from && x.day <= to && !['seed', 'give', 'div'].includes(x.kind)).reduce((a, x) => a + x.amount, 0); }
  stockFair(s, L) {
    const td = iso(new Date()), from = iso(new Date(Date.now() - 6 * 86400000));
    return Math.max(1, Math.round(((s.base + this.stockCash(s.id, L) + 2 * this.stockProfit(s.id, from, td, L)) / s.shares) * 100) / 100);
  }
  stockPx(open, net) { return Math.max(1, Math.round(open * (1 + (this.stockConf().step / 100) * Math.max(-10, Math.min(10, net))) * 100) / 100); }
  stockDb() {
    const S = this.db.stocks;
    if (S) { this.stockTowns(S); return S; }
    const L = this.worksLedger(), now = Date.now(), D = 86400000, H = 3600000;
    const cos = {};
    STOCK_COS.forEach((id, i) => {
      const s = { id, shares: 20, base: Math.round(4 * Math.max(0, this.stockCash(id, L)) * 100) / 100, net: 0, hist: [] };
      const f = this.stockFair(s, L);
      // 체험판 지난 14일 값: 실적 값 둘레를 오르내리는 예시 (진짜 마을은 밤마다 마감한 값이 쌓인다)
      for (let k = 14; k >= 1; k--) {
        const close = Math.max(1, Math.round(f * (1 + 0.07 * Math.sin(k * 0.8 + i * 1.7) + 0.005 * k * ((i % 3) - 1)) * 100) / 100);
        s.hist.push({ day: iso(new Date(now - k * D)), open: close, close, fair: f, profit: 0, div_ps: 0, k_buy: 0, k_sell: 0, o_buy: 0, o_sell: 0 });
      }
      s.prev = s.hist[s.hist.length - 1].close;
      s.open = Math.round((s.prev + 0.5 * (f - s.prev)) * 100) / 100;
      s.price = s.open;
      s.fair = f;
      cos[id] = s;
    });
    // 예시 친구 하늘이: 자동차 3주(나흘 전), 빵집 2주(어제)
    const lots = [
      { id: 1, child: 'c2', co: 'car', bought: 3, n: 3, price: Math.max(1, Math.round(cos.car.hist[10].close)), at: now - 4 * D },
      { id: 2, child: 'c2', co: 'bake', bought: 2, n: 2, price: Math.max(1, Math.round(cos.bake.prev)), at: now - D + 2 * H },
    ];
    const trades = lots.map((l, i) => ({ id: i + 1, co: l.co, who: 'kid', child: 'c2', side: 'buy', n: l.bought, price: l.price, at: l.at }));
    // 다른 마을 거래는 어제 이맘때부터 셈해 둔다 (체험판에서 처음 열어도 거래 기록이 보이게)
    this.db.stocks = { cos, lots, trades, carry: {}, divs: [], nextLot: 3, nextTrade: trades.length + 1, simHour: Math.floor(now / H) * H - 26 * H, vday: iso(new Date()) };
    this.stockTowns(this.db.stocks);
    return this.db.stocks;
  }
  // 다른 마을: 지난 시간마다 (아침 8시~밤 10시 전) 서버와 같은 셈으로 사고판다
  stockTowns(S) {
    const H = 3600000, last = Math.floor(Date.now() / H) * H - H, c = this.stockConf();
    if (!c.open) { S.simHour = Math.max(S.simHour, last); return; }
    const L = this.worksLedger();
    const hs = (t) => { let x = 0; for (const ch of t) x = (x * 31 + ch.charCodeAt(0)) | 0; return Math.abs(x); };
    let n = 0;
    for (let t = S.simHour + H; t <= last && n < 30; t += H, n++) {
      const d = new Date(t);
      S.simHour = t;
      if (d.getHours() < 8 || d.getHours() > 21) continue;
      for (const id of STOCK_COS) {
        const s = S.cos[id], sd = hs(`stk:${id}:${t}`), f = this.stockFair(s, L);
        const mv = Math.max(-3, Math.min(3, Math.round(((f - s.price) / (s.open * c.step / 100)) * 0.3)));
        const nz = (sd % 3) - 1, e = Math.floor(sd / 3) % 3, nb = Math.max(mv + nz, 0) + e, ns = Math.max(-(mv + nz), 0) + e;
        const ib = Math.floor(sd / 9) % 7, isl = (ib + 1 + (Math.floor(sd / 63) % 6)) % 7, px = Math.max(1, Math.round(s.price));
        if (nb > 0) S.trades.push({ id: S.nextTrade++, co: id, who: 'town', town: STOCK_TOWNS[ib], side: 'buy', n: nb, price: px, at: t + 1800000 });
        if (ns > 0) S.trades.push({ id: S.nextTrade++, co: id, who: 'town', town: STOCK_TOWNS[isl], side: 'sell', n: ns, price: px, at: t + 1800000 });
        if (iso(d) !== iso(new Date())) continue; // 지난날 거래는 기록만 (그날 값은 지난 값 목록에 있다)
        s.net = Math.max(-10, Math.min(10, s.net + nb - ns));
        s.fair = f;
        s.price = this.stockPx(s.open, s.net);
      }
    }
    if (S.trades.length > 600) S.trades = S.trades.slice(-400);
  }
  stockJson(me) {
    const S = this.stockDb(), c = this.stockConf(), L = this.worksLedger(), now = Date.now(), lk = c.lock_h * 3600000;
    const td = iso(new Date()), from = iso(new Date(now - 6 * 86400000)), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const r1 = (x) => Math.round(x * 10) / 10, ip = (x) => Math.max(1, Math.round(x));
    const cos = STOCK_COS.map((id) => {
      const s = S.cos[id], all = S.lots.filter((l) => l.co === id && l.n > 0), mine = all.filter((l) => l.child === me);
      const tr = S.trades.filter((t) => t.co === id), today = tr.filter((t) => t.at >= t0.getTime());
      const sum = (w, sd) => today.filter((t) => t.who === w && t.side === sd).reduce((a, t) => a + t.n, 0);
      const last = s.hist[s.hist.length - 1];
      const locked = mine.filter((l) => l.at > now - lk);
      return {
        id, price: ip(s.price), prev: ip(s.prev), open: ip(s.open), shares: s.shares, left: s.shares - all.reduce((a, l) => a + l.n, 0),
        cash: r1(this.stockCash(id, L)), today: r1(this.stockProfit(id, td, td, L)), week: r1(this.stockProfit(id, from, td, L)),
        last: last ? { day: last.day, profit: r1(last.profit), div_ps: Math.round(last.div_ps * 1000) / 1000 } : null,
        hist: s.hist.slice(-14).map((x) => ip(x.close)),
        vol: { k_buy: sum('kid', 'buy'), k_sell: sum('kid', 'sell'), o_buy: sum('town', 'buy'), o_sell: sum('town', 'sell') },
        feed: tr.slice(-6).reverse().map((t) => ({ who: t.who, town: t.town || null, side: t.side, n: t.n, price: t.price, at: new Date(t.at).toISOString(), me: t.child === me })),
        mine: { n: mine.reduce((a, l) => a + l.n, 0), ok: mine.filter((l) => l.at <= now - lk).reduce((a, l) => a + l.n, 0), cost: mine.reduce((a, l) => a + l.n * l.price, 0),
          next: locked.length ? new Date(Math.min(...locked.map((l) => l.at)) + lk).toISOString() : null,
          lots: mine.slice().sort((p, q) => p.at - q.at).map((l) => ({ n: l.n, price: l.price, at: new Date(l.at).toISOString(), free: new Date(l.at + lk).toISOString() })) },
      };
    });
    const cy = S.carry[me] || { carry: 0, paid: 0, last_day: null, last_paid: 0 };
    const myDivs = S.divs.filter((x) => x.child === me), ld = myDivs.length ? myDivs[myDivs.length - 1].day : null;
    return {
      fruits: this.child(me).fruits, open: !!c.open, why: c.open ? null : 'off', conf: c, cos,
      div: { carry: Math.round(cy.carry * 100) / 100, paid: cy.paid, last_day: cy.last_day, last_paid: cy.last_paid, day: ld,
        got: ld ? Math.round(myDivs.filter((x) => x.day === ld).reduce((a, x) => a + x.amount, 0) * 100) / 100 : null },
      log: S.trades.filter((t) => t.child === me).slice(-10).reverse().map((t) => ({ co: t.co, side: t.side, n: t.n, price: t.price, at: new Date(t.at).toISOString() })),
      now: new Date().toISOString(),
    };
  }
  kids_stocks({ p_token }) { return this.stockJson(this.session(p_token, 'child')); }
  stockTrade(p_token, p_co, p_n, side) {
    const me = this.session(p_token, 'child'), c = this.stockConf(), S = this.stockDb();
    if (!c.open) fail('STOCK_OFF');
    if (!Number.isInteger(p_n) || p_n < 1 || p_n > c.max_n) fail('BAD_N');
    const s = S.cos[p_co] || fail('NO_STOCK'), px = Math.max(1, Math.round(s.price)), now = Date.now(), lk = c.lock_h * 3600000;
    const mine = S.lots.filter((l) => l.child === me && l.co === p_co && l.n > 0);
    if (side === 'buy') {
      if (mine.reduce((a, l) => a + l.n, 0) + p_n > c.cap) fail('STOCK_CAP');
      if (S.lots.filter((l) => l.co === p_co).reduce((a, l) => a + l.n, 0) + p_n > s.shares) fail('STOCK_LEFT');
      this.takeFruits(me, px * p_n);
      S.lots.push({ id: S.nextLot++, child: me, co: p_co, bought: p_n, n: p_n, price: px, at: now });
    } else {
      if (mine.reduce((a, l) => a + l.n, 0) < p_n) fail('NO_SHARES');
      const ok = mine.filter((l) => l.at <= now - lk).sort((p, q) => p.at - q.at || p.id - q.id);
      if (ok.reduce((a, l) => a + l.n, 0) < p_n) fail('STOCK_LOCKED');
      let left = p_n;
      for (const l of ok) { const k = Math.min(l.n, left); l.n -= k; left -= k; if (!left) break; }
      this.child(me).fruits += px * p_n;
    }
    S.trades.push({ id: S.nextTrade++, co: p_co, who: 'kid', child: me, side, n: p_n, price: px, at: now });
    s.net = Math.max(-10, Math.min(10, s.net + (side === 'buy' ? p_n : -p_n)));
    s.price = this.stockPx(s.open, s.net);
    return { ...this.stockJson(me), [side === 'buy' ? 'spent' : 'got']: px * p_n, price: px };
  }
  kids_stock_buy({ p_token, p_co, p_n }) { return this.stockTrade(p_token, p_co, p_n, 'buy'); }
  kids_stock_sell({ p_token, p_co, p_n }) { return this.stockTrade(p_token, p_co, p_n, 'sell'); }
  // 체험판에서만: 내 주식을 사흘 전에 산 것처럼 하고, 지난 사흘 이익으로 밤 마감(배당, 다음 날 처음 값)을 한 번 한다
  kids_stock_demo_days({ p_token }) {
    const me = this.session(p_token, 'child'), S = this.stockDb(), c = this.stockConf(), W = this.worksDb(), L = this.worksLedger();
    const D = 86400000, td = iso(new Date()), from = iso(new Date(Date.now() - 2 * D)), band = c.band / 100;
    for (const l of S.lots) if (l.child === me) l.at -= 3 * D;
    const day = S.vday;
    for (const id of STOCK_COS) {
      const s = S.cos[id], pr = this.stockProfit(id, from, td, L), k = S.lots.filter((l) => l.co === id && l.n > 0).reduce((a, l) => a + l.n, 0);
      let ps = 0, paid = 0;
      if (pr > 0 && c.div > 0 && k > 0) {
        ps = Math.round(((pr * c.div) / 100 / s.shares) * 10000) / 10000;
        const by = {};
        for (const l of S.lots) if (l.co === id && l.n > 0) by[l.child] = (by[l.child] || 0) + l.n;
        for (const [ch, n] of Object.entries(by)) {
          const amt = Math.round(ps * n * 10000) / 10000;
          S.divs.push({ child: ch, day, co: id, n, amount: amt });
          const cy = S.carry[ch] || (S.carry[ch] = { carry: 0, paid: 0, last_day: null, last_paid: 0 });
          cy.carry += amt;
          paid += amt;
        }
        if (paid > 0) W.ledger.push({ account: id, day: td, kind: 'div', amount: -Math.round(paid * 100) / 100, qty: k, item: 'div' });
      }
      const cl = s.price, f = this.stockFair(s, this.worksLedger());
      s.hist.push({ day, open: s.open, close: cl, fair: f, profit: pr, div_ps: ps, k_buy: 0, k_sell: 0, o_buy: 0, o_sell: 0 });
      const op = Math.max(1, Math.round(Math.max(cl * (1 - band), Math.min(cl * (1 + band), cl + 0.5 * (f - cl))) * 100) / 100);
      Object.assign(s, { prev: cl, open: op, price: op, fair: f, net: 0 });
    }
    for (const [ch, cy] of Object.entries(S.carry)) {
      if (cy.carry < 1) continue;
      const pay = Math.floor(cy.carry);
      const kid = this.db.children.find((x) => x.id === ch);
      if (kid) kid.fruits += pay;
      Object.assign(cy, { carry: cy.carry - pay, paid: cy.paid + pay, last_day: day, last_paid: pay });
    }
    const nd = new Date(day + 'T12:00:00'); nd.setDate(nd.getDate() + 1); S.vday = iso(nd);
    return this.stockJson(me);
  }
  kids_t_stocks({ p_token }) {
    this.session(p_token, 'teacher');
    const S = this.stockDb(), c = this.stockConf(), L = this.worksLedger(), td = iso(new Date()), from = iso(new Date(Date.now() - 6 * 86400000));
    const wk = this.bankWeek(), w0 = new Date(wk + 'T00:00:00').getTime();
    const kidsMap = {};
    for (const l of S.lots) if (l.n > 0) { const k = kidsMap[l.child] || (kidsMap[l.child] = { rows: {}, n: 0, cost: 0, value: 0 }); k.rows[l.co] = (k.rows[l.co] || 0) + l.n; k.n += l.n; k.cost += l.n * l.price; k.value += l.n * Math.max(1, Math.round(S.cos[l.co].price)); }
    const tw = S.trades.filter((t) => t.who === 'kid' && t.at >= w0);
    return {
      conf: c, why: c.open ? null : 'off',
      cos: STOCK_COS.map((id) => { const s = S.cos[id], held = S.lots.filter((l) => l.co === id && l.n > 0);
        return { id, price: s.price, fair: s.fair, open: s.open, prev: s.prev, base: s.base, shares: s.shares, net: s.net, cash: Math.round(this.stockCash(id, L) * 10) / 10, week: Math.round(this.stockProfit(id, from, td, L) * 10) / 10,
          held: held.reduce((a, l) => a + l.n, 0), holders: new Set(held.map((l) => l.child)).size, days: s.hist.slice(-14).reverse() }; }),
      kids: Object.entries(kidsMap).map(([id, k]) => ({ name: (this.db.children.find((x) => x.id === id) || {}).village_name || '?', ...k, div: (S.carry[id] || {}).paid || 0, carry: Math.round(((S.carry[id] || {}).carry || 0) * 100) / 100 })).sort((p, q) => q.value - p.value),
      week: { from: wk, k_buy: tw.filter((t) => t.side === 'buy').reduce((a, t) => a + t.n, 0), k_sell: tw.filter((t) => t.side === 'sell').reduce((a, t) => a + t.n, 0), traders: new Set(tw.map((t) => t.child)).size,
        div: Math.round(S.divs.filter((x) => x.day >= wk).reduce((a, x) => a + x.amount, 0) * 100) / 100 },
    };
  }
  kids_t_stocks_set({ p_token, p_open = null, p_div = null, p_cap = null }) {
    this.session(p_token, 'teacher');
    const bad = (x, lo, hi) => x != null && (!Number.isInteger(x) || x < lo || x > hi);
    if (bad(p_open, 0, 1) || bad(p_div, 0, 50) || bad(p_cap, 1, 10)) fail('BAD_STOCKS');
    const v = this.villageConf(), s = v.stocks || (v.stocks = {});
    for (const [k, x] of [['open', p_open], ['div', p_div], ['cap', p_cap]]) if (x != null) s[k] = x;
    return this.kids_t_stocks({ p_token });
  }
  // 쪽지함: 친구별 마지막 쪽지와 안 읽은 수 (최근 30일)
  kids_dm_box({ p_token }) {
    const me = this.session(p_token, 'child');
    const since = Date.now() - 30 * 86400000;
    const dms = (this.db.chat || []).filter((m) => m.to && (m.child === me || m.to === me) && new Date(m.at).getTime() > since);
    const by = new Map();
    for (const m of dms) {
      const other = m.child === me ? m.to : m.child;
      const cur = by.get(other) || { last: null, unread: 0 };
      if (!cur.last || m.at > cur.last.at) cur.last = m;
      if (m.to === me && !m.read) cur.unread++;
      by.set(other, cur);
    }
    return [...by.entries()].map(([id, v]) => {
      const c = this.db.children.find((x) => x.id === id);
      return c && c.village_name ? { id, name: c.village_name, avatar: c.avatar, text: v.last.body, at: v.last.at, mine: v.last.child === me, unread: v.unread } : null;
    }).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at));
  }
  kids_dm_thread({ p_token, p_with }) {
    const me = this.session(p_token, 'child');
    const list = (this.db.chat || []).filter((m) => m.to && ((m.child === me && m.to === p_with) || (m.child === p_with && m.to === me)));
    for (const m of list) if (m.to === me) m.read = true;
    return list.slice(-60).map((m) => ({ text: m.body, at: m.at, mine: m.child === me }));
  }
  kids_dm_send({ p_token, p_to, p_text }) {
    const me = this.session(p_token, 'child');
    if (!this.villageConf().chat_open) fail('CHAT_OFF');
    if (this.child(me).chat_muted) fail('CHAT_MUTED');
    if (!p_to || p_to === me) fail('NOT_FOUND');
    this.child(p_to);
    const t = cleanChat(p_text);
    if (!t) fail('EMPTY_CHAT');
    this.db.chat = this.db.chat || [];
    const last = this.db.chat.filter((m) => m.child === me).map((m) => m.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 1500) fail('TOO_FAST');
    const raw = [...String(p_text || '').replace(/\s+/g, ' ').trim()].slice(0, 60).join('');
    this.db.chat.push({ id: Date.now() + Math.random(), child: me, to: p_to, body: t, masked: t !== raw, at: nowIso() });
    this.db.chat = this.db.chat.slice(-300);
    return { text: t };
  }
  kids_chat_open() { return this.villageConf().chat_open; }
  kids_chat_send({ p_token, p_text }) {
    const me = this.session(p_token, 'child');
    if (!this.villageConf().chat_open) fail('CHAT_OFF');
    if (this.child(me).chat_muted) fail('CHAT_MUTED');
    const t = cleanChat(p_text);
    if (!t) fail('EMPTY_CHAT');
    this.db.chat = this.db.chat || [];
    const mine = this.db.chat.filter((m) => m.child === me);
    const last = mine.map((m) => m.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 2000) fail('TOO_FAST');
    if (mine.filter((m) => m.at >= startOfToday()).length >= 300) fail('CHAT_TIRED');
    const raw = [...String(p_text || '').replace(/\s+/g, ' ').trim()].slice(0, 60).join('');
    this.db.chat.push({ id: Date.now() + Math.random(), child: me, body: t, masked: t !== raw, at: nowIso() });
    this.db.chat = this.db.chat.slice(-300);
    return { text: t };
  }

  // ---------- 마음대로 요리 ----------
  kids_dish_save({ p_token, p_name, p_kind, p_items }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    if (!['soup', 'fry', 'grill', 'salad'].includes(p_kind)) fail('BAD_DISH');
    if (!Array.isArray(p_items) || p_items.length < 1 || p_items.length > 4) fail('BAD_DISH');
    const caught = new Set(this.db.fish.filter((f) => f.child === me).map((f) => `fish_${f.fish}`));
    for (const it of p_items) {
      if (FRIDGE_IDS.includes(it)) continue;
      const k = FISH.find((f) => `fish_${f.id}` === it);
      if (k && k.rarity >= 0 && caught.has(it)) continue;
      fail('BAD_DISH');
    }
    this.db.dishes = this.db.dishes || [];
    const mine = this.db.dishes.filter((d) => d.child === me);
    const last = mine.map((d) => d.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 3000) fail('TOO_FAST');
    if (mine.filter((d) => d.at >= startOfToday()).length >= 30) fail('DISH_DAY');
    const name = [...cleanChat(p_name)].slice(0, 16).join('') || '나의 요리';
    const id = Date.now();
    this.db.dishes.push({ id, child: me, name, kind: p_kind, items: p_items, hidden: false, at: nowIso() });
    this.db.dishes = this.db.dishes.slice(-200);
    return { id, name };
  }
  // ---------- 우리 집 식탁에 차린 요리 (2026-12-09, sql/2026-12-09-home-dishes.sql과 같은 규칙) ----------
  kids_home_dish_put({ p_token, p_table, p_slot, p_name, p_kind, p_items }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    const SLOTS = { h_dtable: 4, y_picnic: 2, h_table: 1 };
    const e = (this.db.homes[me] || []).find((x) => x.id === p_table);
    const n = e ? SLOTS[e.k] || 0 : 0;
    if (!n) fail('NO_TABLE');
    if (!(Number.isInteger(p_slot) && p_slot >= 0 && p_slot < n)) fail('BAD_DISH');
    let name;
    if (p_kind === 'recipe') {
      const rc = Array.isArray(p_items) && p_items.length === 1 ? RECIPES.find((r) => r.id === p_items[0]) : null;
      const book = (this.db.cook && this.db.cook[me]) || {};
      if (!rc || !(book[rc.id] && book[rc.id].times > 0)) fail('BAD_DISH');
      name = rc.name;
    } else if (['soup', 'fry', 'grill', 'salad'].includes(p_kind)) {
      if (!Array.isArray(p_items) || p_items.length < 1 || p_items.length > 4) fail('BAD_DISH');
      const caught = new Set(this.db.fish.filter((f) => f.child === me).map((f) => `fish_${f.fish}`));
      for (const it of p_items) {
        if (FRIDGE_IDS.includes(it)) continue;
        const k = FISH.find((f) => `fish_${f.id}` === it);
        if (k && k.rarity >= 0 && caught.has(it)) continue;
        fail('BAD_DISH');
      }
      name = [...cleanChat(p_name || '')].slice(0, 16).join('') || '나의 요리';
    } else fail('BAD_DISH');
    this.db.homeDishes = this.db.homeDishes || {};
    const mine = Object.values(this.db.homeDishes).filter((d) => d.child === me);
    if (mine.some((d) => Date.now() - d.at < 3000)) fail('TOO_FAST');
    this.db.homeDishes[`${me}|${p_table}|${p_slot}`] = { child: me, table: p_table, slot: p_slot, name, kind: p_kind, items: p_items.slice(), on: true, at: Date.now() };
    return { table: p_table, slot: p_slot, name, kind: p_kind, items: p_items.slice() };
  }
  kids_home_dish_clear({ p_token, p_table, p_slot }) {
    const me = this.session(p_token, 'child');
    const d = (this.db.homeDishes || {})[`${me}|${p_table}|${p_slot}`];
    if (d) d.on = false;
    return { ok: true };
  }
  kids_home_dishes({ p_token, p_child = null }) {
    const me = this.session(p_token, 'child');
    const host = p_child || me;
    const SLOTS = { h_dtable: 4, y_picnic: 2, h_table: 1 };
    const lay = this.db.homes[host] || [];
    return Object.values(this.db.homeDishes || {}).filter((d) => d.child === host && d.on && lay.some((e) => e.id === d.table && d.slot < (SLOTS[e.k] || 0)))
      .map((d) => ({ table: d.table, slot: d.slot, name: d.name, kind: d.kind, items: d.items, at: d.at }));
  }
  dishEaters(id) {
    return (this.db.dishEats || []).filter((e) => e.dish === id).map((e) => (this.db.children.find((x) => x.id === e.child) || {}).village_name).filter(Boolean);
  }
  kids_dish_table({ p_token }) {
    const me = this.session(p_token, 'child');
    return (this.db.dishes || []).filter((d) => !d.hidden).slice(-4).reverse().map((d) => {
      const c = this.db.children.find((x) => x.id === d.child) || {};
      const eaters = this.dishEaters(d.id);
      return { id: d.id, name: d.name, kind: d.kind, items: d.items, cook: c.village_name, me: d.child === me,
        eaters: eaters.slice(0, 10), eaten: eaters.length, ate: (this.db.dishEats || []).some((e) => e.dish === d.id && e.child === me) };
    });
  }
  kids_dish_eat({ p_token, p_dish }) {
    const me = this.session(p_token, 'child');
    const d = (this.db.dishes || []).find((x) => x.id === p_dish && !x.hidden) || fail('NOT_FOUND');
    if (d.child === me) fail('OWN_DISH');
    this.db.dishEats = this.db.dishEats || [];
    const fresh = !this.db.dishEats.some((e) => e.dish === d.id && e.child === me);
    if (fresh) { this.db.dishEats.push({ dish: d.id, child: me, at: nowIso() }); this.hungerAdd(me, this.foodConf().dish); this.foodLog(me, 'dish', 1); }
    const eaters = this.dishEaters(d.id);
    return { id: d.id, name: d.name, eaters: eaters.slice(0, 10), eaten: eaters.length, full: this.hungerOf(me).belly, filled: fresh };
  }

  // ---------- 곤충 채집 ----------
  kids_bug_book({ p_token }) {
    const me = this.session(p_token, 'child');
    const mine = {};
    for (const b of (this.db.bugs || []).filter((x) => x.child === me)) {
      const m = mine[b.bug] || (mine[b.bug] = { count: 0, first: b.at });
      m.count++;
    }
    return { mine, my_today: (this.db.bugs || []).filter((x) => x.child === me && x.at >= startOfToday()).length };
  }
  kids_bug_catch({ p_token, p_bug }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    if (!BUG_KINDS.includes(p_bug)) fail('BAD_BUG');
    this.db.bugs = this.db.bugs || [];
    const mine = this.db.bugs.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 2000) fail('TOO_FAST');
    if (mine.filter((x) => x.at >= startOfToday()).length >= 60) fail('BUG_DAY');
    this.db.bugs.push({ child: me, bug: p_bug, at: nowIso() });
    const all = this.db.bugs.filter((x) => x.child === me);
    return { bug: p_bug, count: all.filter((x) => x.bug === p_bug).length, kinds: new Set(all.map((x) => x.bug)).size };
  }

  // ---------- 진숲 갯벌 (서버 kids_getbol_find, kids_getbol_book과 같다) ----------
  kids_getbol_find({ p_token }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    const u = ((Date.now() / 1000) % 600) / 600;
    if (!(u >= 0.10 && u < 0.755)) fail('TIDE_HIGH');
    this.db.getbol = this.db.getbol || [];
    const mine = this.db.getbol.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 2000) fail('TOO_FAST');
    const today = mine.filter((x) => x.at >= startOfToday()).length;
    if (today >= 60) fail('GB_DAY');
    const W = { chilge: 26, worm: 22, clam: 22, snail: 16, nongge: 10, razor: 9, mudskip: 6, gaebul: 5, nakji: 2 };
    const list = GB_KINDS.filter((k) => inSeason(k));
    const total = list.reduce((a, k) => a + W[k.id], 0);
    let r = Math.floor(Math.random() * total), k = list[0];
    for (const t of list) { if (r < W[t.id]) { k = t; break; } r -= W[t.id]; }
    const first = !mine.some((x) => x.item === k.id);
    this.db.getbol.push({ child: me, item: k.id, at: nowIso() });
    const all = this.db.getbol.filter((x) => x.child === me);
    return { item: k.id, name: k.name, rarity: k.rarity, first, count: all.filter((x) => x.item === k.id).length, kinds: new Set(all.map((x) => x.item)).size, today: today + 1 };
  }
  kids_getbol_book({ p_token }) {
    const me = this.session(p_token, 'child');
    const mine = {};
    for (const t of (this.db.getbol || []).filter((x) => x.child === me)) mine[t.item] = (mine[t.item] || 0) + 1;
    return { mine, today: (this.db.getbol || []).filter((x) => x.child === me && x.at >= startOfToday()).length };
  }

  // ---------- 모래사장 보물 캐기 (서버 kids_dig와 같다) ----------
  kids_dig({ p_token }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    this.db.treasures = this.db.treasures || [];
    const mine = this.db.treasures.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 2000) fail('TOO_FAST');
    const today = mine.filter((x) => x.at >= startOfToday()).length;
    if (today >= 60) fail('DIG_DAY');
    const total = TREASURES.reduce((a, t) => a + TREASURE_WEIGHT[t.id], 0);
    let r = Math.floor(Math.random() * total), k = TREASURES[0];
    for (const t of TREASURES) { if (r < TREASURE_WEIGHT[t.id]) { k = t; break; } r -= TREASURE_WEIGHT[t.id]; }
    const first = !mine.some((x) => x.item === k.id);
    this.db.treasures.push({ child: me, item: k.id, at: nowIso() });
    const all = this.db.treasures.filter((x) => x.child === me);
    return { item: k.id, name: k.name, rarity: k.rarity, first, count: all.filter((x) => x.item === k.id).length,
      kinds: new Set(all.filter((x) => (TREASURES.find((t) => t.id === x.item) || {}).rarity >= 0).map((x) => x.item)).size, today: today + 1 };
  }
  kids_treasure_book({ p_token }) {
    const me = this.session(p_token, 'child');
    const mine = {};
    for (const t of (this.db.treasures || []).filter((x) => x.child === me)) mine[t.item] = (mine[t.item] || 0) + 1;
    return { mine, today: (this.db.treasures || []).filter((x) => x.child === me && x.at >= startOfToday()).length };
  }
  // ---------- 숨바꼭질: 이기면 열매 1개, 하루 3개까지 (서버 kids_hs_win과 같다) ----------
  kids_hs_win({ p_token, p_role }) {
    const me = this.session(p_token, 'child');
    if (!['seek', 'hide'].includes(p_role)) fail('BAD_KIND');
    this.gate(me);
    this.db.hsWins = this.db.hsWins || [];
    const mine = this.db.hsWins.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 25000) fail('TOO_FAST');
    const t0 = startOfToday(), todays = mine.filter((x) => x.at >= t0);
    if (todays.length >= 100) fail('HS_DAY');
    const n = todays.filter((x) => x.got).length;
    const got = n < 3;
    const c = this.child(me);
    if (got) c.fruits += 1;
    this.db.hsWins.push({ child: me, role: p_role, got, at: nowIso() });
    return { got, today: n + (got ? 1 : 0), max: 3, fruits: c.fruits };
  }
  // ---------- 새벽 동굴 (서버 kids_dungeon_book, kids_dungeon_clear와 같다) ----------
  // 동굴마다 받는 열매와 가장 짧은 시간 (방 하나에 10초): 서버 kids__dg_info와 같다
  dgInfo(dg) { return { d1: [1, 3], d8: [1, 3], d2: [1, 3], d3: [1, 3], d4: [2, 4], d5: [2, 4], d6: [2, 4], d9: [2, 4], d7: [3, 7] }[dg] || null; }
  // 오늘 동굴에서 받은 열매 (동굴 탐험과 도전 모드를 함께 센다)
  dgToday(me) {
    const t0 = startOfToday();
    const sum = (list) => (list || []).filter((x) => x.child === me && x.at >= t0).reduce((s, x) => s + x.got, 0);
    return sum(this.db.dungeon) + sum(this.arcRuns());
  }
  kids_dungeon_book({ p_token }) {
    const me = this.session(p_token, 'child');
    const mine = (this.db.dungeon || []).filter((x) => x.child === me);
    const by = new Map();
    for (const x of mine) { const r = by.get(x.dg) || { dg: x.dg, clears: 0, best_ms: null }; r.clears++; if (r.best_ms == null || x.ms < r.best_ms) r.best_ms = x.ms; by.set(x.dg, r); }
    return { rows: [...by.values()], today: this.dgToday(me), cap: 5 };
  }
  kids_dungeon_clear({ p_token, p_dg, p_ms, p_party = 1 }) {
    const me = this.session(p_token, 'child');
    const info = this.dgInfo(p_dg);
    if (!info || !Number.isInteger(p_ms) || p_ms < info[1] * 10000 || p_ms > 3 * 3600000 || !Number.isInteger(p_party) || p_party < 1 || p_party > 4) fail('BAD_DG');
    this.gate(me);
    this.db.dungeon = this.db.dungeon || [];
    const mine = this.db.dungeon.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - Date.parse(last) < 20000) fail('TOO_FAST');
    const t0 = startOfToday(), todays = mine.filter((x) => x.at >= t0);
    if (todays.length >= 60) fail('DG_DAY');
    const today = this.dgToday(me);
    const got = Math.max(0, Math.min(info[0], 5 - today));
    const c = this.child(me);
    c.fruits += got;
    this.db.dungeon.push({ child: me, dg: p_dg, ms: p_ms, party: p_party, got, at: nowIso() });
    const rows = this.db.dungeon.filter((x) => x.child === me && x.dg === p_dg);
    return { got, fruits: c.fruits, today: today + got, cap: 5, clears: rows.length, best_ms: Math.min(...rows.map((x) => x.ms)), first: rows.length === 1 };
  }
  // ---------- 새벽 동굴 도전 모드 (서버 kids_arcade_end, kids_arcade_book과 같다) ----------
  // 체험판이 처음이면 예시 친구 바다의 이번 주 기록을 넣어 둔다 (기록판이 비어 보이지 않게)
  arcRuns() {
    if (!this.db.arcade) {
      this.db.arcade = this.db.children.some((c) => c.id === 'c3')
        ? [{ child: 'c3', score: 5400, wave: 6, ms: 150000, got: 0, week: weekOf(iso(new Date())), at: nowIso(40) }] : [];
    }
    return this.db.arcade;
  }
  // 아이마다 가장 높은 점수 (같으면 먼저 세운 기록) 열 명까지
  arcRows(me, week) {
    const best = new Map();
    for (const x of this.arcRuns()) {
      if (x.score <= 0 || (week && x.week !== week)) continue;
      const b = best.get(x.child);
      if (!b || x.score > b.score || (x.score === b.score && x.at < b.at)) best.set(x.child, x);
    }
    return [...best.values()].map((x) => ({ x, c: this.db.children.find((k) => k.id === x.child) }))
      .filter(({ c }) => c && c.village_name)
      .sort((a, b) => b.x.score - a.x.score || a.x.at.localeCompare(b.x.at))
      .map(({ x, c }) => ({ name: c.village_name, avatar: c.avatar, score: x.score, wave: x.wave, party: x.party || 1, lvl: x.lvl ?? 1, me: c.id === me, teacher: !!c.teacher }));
  }
  // 오늘 한 도전 수 (시작한 수와 끝난 기록 수 가운데 큰 쪽, 서버 kids__arc_plays와 같다)
  arcPlays(me) {
    const t0 = startOfToday();
    const starts = (this.db.arcStarts || []).filter((x) => x.child === me && x.at >= t0).length;
    return Math.max(starts, this.arcRuns().filter((x) => x.child === me && x.at >= t0).length);
  }
  // 도전을 시작한다 (하루 10번까지)
  kids_arcade_start({ p_token }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    const n = this.arcPlays(me);
    if (n >= 10) fail('ARC_DAY');
    (this.db.arcStarts = this.db.arcStarts || []).push({ child: me, at: nowIso() });
    return { plays: n + 1, play_cap: 10 };
  }
  arcBest(me, week) { return Math.max(0, ...this.arcRuns().filter((x) => x.child === me && (!week || x.week === week)).map((x) => x.score)); }
  kids_arcade_book({ p_token }) {
    const me = this.session(p_token, 'child');
    const wk = weekOf(iso(new Date()));
    const mine = this.arcRuns().filter((x) => x.child === me);
    return { best: this.arcBest(me), week_best: this.arcBest(me, wk), best_wave: Math.max(0, ...mine.map((x) => x.wave)),
      week: this.arcRows(me, wk).slice(0, 10), all: this.arcRows(me, null).slice(0, 10), today: this.dgToday(me), cap: 5, plays: this.arcPlays(me), play_cap: 10 };
  }
  // p_wave: 이긴 물결 수. 5개 넘으면 열매 1, 10개 넘으면 2 (동굴 열매와 함께 하루 5개까지)
  // p_party: 함께 한 사람 수 (없으면 1). 팀 점수라 점수 상한도 사람 수만큼
  // p_level: 난이도 (0 쉬움, 1 보통, 2 어려움. 어려움은 점수 1.5배라 상한도 1.5배)
  kids_arcade_end({ p_token, p_score, p_wave, p_ms, p_party = 1, p_level = 1 }) {
    const me = this.session(p_token, 'child');
    if (!Number.isInteger(p_score) || !Number.isInteger(p_wave) || !Number.isInteger(p_ms) || !Number.isInteger(p_party) || p_party < 1 || p_party > 4 || !Number.isInteger(p_level) || p_level < 0 || p_level > 2
      || p_wave < 0 || p_wave > 500 || p_ms < 0 || p_ms > 4 * 3600000
      || p_ms < p_wave * 4000 || p_score < 0 || p_score > (p_wave + 1) * 40000 * p_party * (p_level === 2 ? 1.5 : 1) + p_ms) fail('BAD_ARC');
    this.gate(me);
    const list = this.arcRuns();
    const mine = list.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - Date.parse(last) < 5000) fail('TOO_FAST');
    const t0 = startOfToday();
    if (mine.filter((x) => x.at >= t0).length >= 10) fail('ARC_DAY');
    const today = this.dgToday(me);
    const want = p_wave >= 10 ? 2 : p_wave >= 5 ? 1 : 0;
    const got = Math.max(0, Math.min(want, 5 - today));
    const c = this.child(me);
    c.fruits += got;
    const wk = weekOf(iso(new Date()));
    list.push({ child: me, score: p_score, wave: p_wave, ms: p_ms, got, week: wk, party: p_party, lvl: p_level, at: nowIso() });
    const rows = this.arcRows(me, wk);
    const ri = rows.findIndex((r) => r.me);
    return { got, fruits: c.fruits, today: today + got, cap: 5, best: this.arcBest(me), week_best: this.arcBest(me, wk),
      best_wave: Math.max(0, ...list.filter((x) => x.child === me).map((x) => x.wave)), rank: p_score > 0 && ri >= 0 ? ri + 1 : null, plays: this.arcPlays(me), play_cap: 10 };
  }
  // ---------- 레이싱 섬 경주 기록 (서버 kids_race_end, kids_race_book과 같다. 열매는 주지 않는다) ----------
  // 기록마다 경주로 번호(track)가 있고 기록판과 내 기록은 지금 경주로(RACE_TRACK) 것만 센다 (번호가 없는 기록은 먼저 경주로 1)
  // 체험판이 처음이면 예시 친구 바다의 이번 주 자동차 기록을 넣어 둔다 (기록판이 비어 보이지 않게)
  raceRuns() {
    if (!this.db.races) {
      this.db.races = this.db.children.some((c) => c.id === 'c3')
        ? [{ child: 'c3', veh: 3, cls: 2, ms: RACE_SAMPLE_MS, party: 1, place: 1, week: weekOf(iso(new Date())), at: nowIso(30), track: RACE_TRACK }] : [];
    }
    return this.db.races;
  }
  raceNow() { return this.raceRuns().filter((x) => (x.track || 1) === RACE_TRACK); }
  // 칸 하나에서 아이마다 가장 빠른 기록 (같으면 먼저 세운 기록) 열 명까지
  raceRows(me, week, cls) {
    const best = new Map();
    for (const x of this.raceNow()) {
      if (x.cls !== cls || (week && x.week !== week)) continue;
      const b = best.get(x.child);
      if (!b || x.ms < b.ms || (x.ms === b.ms && x.at < b.at)) best.set(x.child, x);
    }
    return [...best.values()].map((x) => ({ x, c: this.db.children.find((k) => k.id === x.child) }))
      .filter(({ c }) => c && c.village_name)
      .sort((a, b) => a.x.ms - b.x.ms || a.x.at.localeCompare(b.x.at)).slice(0, 10)
      .map(({ x, c }) => ({ name: c.village_name, avatar: c.avatar, ms: x.ms, veh: x.veh, party: x.party, me: c.id === me, teacher: !!c.teacher }));
  }
  raceMine(me, wk) {
    return [0, 1, 2].map((k) => {
      const mine = this.raceNow().filter((x) => x.child === me && x.cls === k);
      const w = mine.filter((x) => x.week === wk);
      return { best: mine.length ? Math.min(...mine.map((x) => x.ms)) : null, week_best: w.length ? Math.min(...w.map((x) => x.ms)) : null, runs: mine.length };
    });
  }
  kids_race_book({ p_token }) {
    const me = this.session(p_token, 'child');
    const wk = weekOf(iso(new Date()));
    return { week: [0, 1, 2].map((k) => this.raceRows(me, wk, k)), all: [0, 1, 2].map((k) => this.raceRows(me, null, k)), mine: this.raceMine(me, wk) };
  }
  // p_veh: 1 자전거, 2 오토바이, 3 자동차, 4 빌린 자전거. 칸마다 가장 빠를 수 있는 시간보다 빠르면 받지 않는다
  kids_race_end({ p_token, p_veh, p_ms, p_party = 1, p_place = 1 }) {
    const me = this.session(p_token, 'child');
    const cls = p_veh === 2 ? 1 : p_veh === 3 ? 2 : 0;
    const MIN = [45000, 34000, 25000];
    if (![1, 2, 3, 4].includes(p_veh) || !Number.isInteger(p_ms) || p_ms < MIN[cls] || p_ms > 600000 || !Number.isInteger(p_party) || p_party < 1 || p_party > 4
      || !Number.isInteger(p_place) || p_place < 1 || p_place > p_party) fail('BAD_RACE');
    if (p_veh <= 3 && !VEH_IDS.some((id) => VEHICLES[id].n === p_veh && ((this.db.items || {})[me] || {})[id] > 0)) fail('NO_VEH'); // 그 칸 탈것을 하나라도 샀는지
    this.gate(me);
    const list = this.raceRuns();
    const mine = list.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - Date.parse(last) < 10000) fail('TOO_FAST');
    if (mine.filter((x) => x.at >= startOfToday()).length >= 200) fail('RACE_DAY');
    const wk = weekOf(iso(new Date()));
    const prev = mine.filter((x) => x.cls === cls && (x.track || 1) === RACE_TRACK), prevW = prev.filter((x) => x.week === wk);
    const best = prev.length ? Math.min(...prev.map((x) => x.ms)) : null, wbest = prevW.length ? Math.min(...prevW.map((x) => x.ms)) : null;
    list.push({ child: me, veh: p_veh, cls, ms: p_ms, party: p_party, place: p_place, week: wk, at: nowIso(), track: RACE_TRACK });
    const ri = this.raceRows(me, wk, cls).findIndex((r) => r.me);
    return { cls, ms: p_ms, best: Math.min(best ?? p_ms, p_ms), week_best: Math.min(wbest ?? p_ms, p_ms), new_best: best == null || p_ms < best, new_week: wbest == null || p_ms < wbest, rank: ri >= 0 ? ri + 1 : null };
  }
  // ---------- 물수제비 (서버 kids_skip_throw와 같다) ----------
  skipTop(me) {
    const t0 = startOfToday(), best = new Map();
    for (const s of (this.db.skips || []).filter((x) => x.at >= t0 && x.n > 0)) {
      const b = best.get(s.child);
      if (!b || s.n > b.n || (s.n === b.n && s.at < b.at)) best.set(s.child, s);
    }
    return [...best.values()].map((s) => ({ s, c: this.db.children.find((c) => c.id === s.child) })).filter((x) => x.c && x.c.village_name)
      .sort((a, b) => b.s.n - a.s.n || a.s.at.localeCompare(b.s.at)).slice(0, 5)
      .map(({ s, c }) => ({ name: c.village_name, avatar: c.avatar, skips: s.n, me: c.id === me, teacher: !!c.teacher }));
  }
  kids_skip_throw({ p_token, p_aim }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    this.db.skips = this.db.skips || [];
    const mine = this.db.skips.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 2000) fail('TOO_FAST');
    const t0 = startOfToday(), todays = mine.filter((x) => x.at >= t0);
    if (todays.length >= 300) fail('SKIP_DAY');
    const bestToday = Math.max(0, ...todays.map((x) => x.n)), best = Math.max(0, ...mine.map((x) => x.n));
    const a = Math.max(0, Math.min(1, Number(p_aim) || 0));
    const n = a < 0.08 ? 0 : Math.min(20, Math.max(1, Math.round((1 + 14 * a ** 1.5) * (0.8 + Math.random() * 0.4))));
    this.db.skips.push({ child: me, n, at: nowIso() });
    return { skips: n, best_today: Math.max(bestToday, n), best: Math.max(best, n), new_best: n > best && n > 0, today_best_new: n > bestToday && n > 0, top: this.skipTop(me) };
  }
  // 힘과 스핀 (서버 kids_skip_throw2와 같은 계산. 운은 섞지 않는다)
  kids_skip_throw2({ p_token, p_power, p_spin }) {
    const P = Math.max(0, Math.min(1, Number(p_power) || 0)), S = Math.max(0, Math.min(1, Number(p_spin) || 0));
    let n = 0;
    if (P >= 0.2) {
      n = Math.round(24 * (P - 0.2) / 0.8 * (0.15 + 0.85 * S ** 1.2));
      if (S === 0) n = Math.min(n, 1);
      n = Math.max(1, Math.min(24, n));
    }
    return this.skipRecord(p_token, n);
  }
  skipRecord(p_token, n) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    this.db.skips = this.db.skips || [];
    const mine = this.db.skips.filter((x) => x.child === me);
    const last = mine.map((x) => x.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 2000) fail('TOO_FAST');
    const t0 = startOfToday(), todays = mine.filter((x) => x.at >= t0);
    if (todays.length >= 300) fail('SKIP_DAY');
    const bestToday = Math.max(0, ...todays.map((x) => x.n)), best = Math.max(0, ...mine.map((x) => x.n));
    this.db.skips.push({ child: me, n, at: nowIso() });
    return { skips: n, best_today: Math.max(bestToday, n), best: Math.max(best, n), new_best: n > best && n > 0, today_best_new: n > bestToday && n > 0, top: this.skipTop(me) };
  }
  // ---------- 말씀 계단 열매 (서버 sql/2026-12-22-word-steps.sql과 같다): 하루에 한 번 2개 ----------
  kids_steps_done({ p_token, p_stair = null }) {
    const me = this.session(p_token, 'child'), d = today(), N = 2;
    this.db.steps = this.db.steps || {};
    if (p_stair == null) return { today: this.db.steps[me] === d, reward: N };
    if (!['step_gen', 'step_beat', 'step_psalm', 'step_prov'].includes(p_stair)) fail('NOT_FOUND');
    const gained = this.db.steps[me] === d ? 0 : N, c = this.child(me);
    this.db.steps[me] = d;
    c.fruits += gained;
    return { gained, fruits: c.fruits, today: true, reward: N };
  }
  // ---------- 줄넘기 기록 (서버 kids_jr_save, kids_jr_board와 같다. 열매는 주지 않는다) ----------
  // 체험판이 처음이면 예시 친구 바다의 기록을 넣어 둔다 (기록판이 비어 보이지 않게)
  jrDb() {
    if (!this.db.jrope) {
      const at = nowIso(60);
      this.db.jrope = this.db.children.some((c) => c.id === 'c3') ? { c3: { best: 23, best_at: at, day: today(), day_best: 12, day_at: at, runs: 3, jumps: 41, last_at: at } } : {};
    }
    return this.db.jrope;
  }
  jrRows(me, isToday) {
    const d = today();
    return Object.entries(this.jrDb())
      .map(([id, j]) => ({ j, c: this.db.children.find((x) => x.id === id) }))
      .filter(({ j, c }) => c && c.village_name && (isToday ? j.day === d && j.day_best > 0 : j.best > 0))
      .sort((a, b) => (isToday ? b.j.day_best - a.j.day_best || a.j.day_at.localeCompare(b.j.day_at) : b.j.best - a.j.best || a.j.best_at.localeCompare(b.j.best_at)))
      .slice(0, 10)
      .map(({ j, c }) => ({ name: c.village_name, avatar: c.avatar, n: isToday ? j.day_best : j.best, me: c.id === me, teacher: !!c.teacher }));
  }
  // p_double: 2단 뛰기 수 (2단 뛰기 한 번은 2번으로 센다. 2번에 0.85초보다 빠르면 받지 않는다)
  kids_jr_save({ p_token, p_count, p_ms, p_double = 0 }) {
    const me = this.session(p_token, 'child');
    const dbl = p_double == null ? 0 : p_double;
    if (!Number.isInteger(p_count) || p_count < 1 || p_count > 3000 || !Number.isInteger(p_ms) || p_ms < 0 || p_ms > 3600000
      || !Number.isInteger(dbl) || dbl < 0 || dbl * 2 > p_count || (p_count - 2 * dbl) * 500 + dbl * 850 > p_ms + 1500) fail('BAD_JUMP');
    this.jrDb();
    const d = today(), at = nowIso();
    const j = this.db.jrope[me] || { best: 0, best_at: at, day: d, day_best: 0, day_at: at, runs: 0, jumps: 0, last_at: null };
    if (j.last_at && Date.now() - Date.parse(j.last_at) < 1000) fail('TOO_FAST');
    const oldBest = j.best, oldDay = j.day === d ? j.day_best : 0;
    if (p_count > j.best) { j.best = p_count; j.best_at = at; }
    if (j.day !== d) { j.day = d; j.day_best = p_count; j.day_at = at; } else if (p_count > j.day_best) { j.day_best = p_count; j.day_at = at; }
    j.runs += 1; j.jumps += p_count; j.last_at = at;
    this.db.jrope[me] = j;
    const top = this.jrRows(me, true)[0];
    return { count: p_count, best: Math.max(oldBest, p_count), best_today: Math.max(oldDay, p_count), new_best: p_count > oldBest, today_best_new: p_count > oldDay,
      king: p_count > oldDay && !!top && top.me };
  }
  kids_jr_board({ p_token }) {
    const me = this.session(p_token, 'child');
    const j = this.jrDb()[me];
    const mine = this.jrTeams().filter((t) => t.members.includes(me));
    return { today: this.jrRows(me, true), all: this.jrRows(me, false), best: j ? j.best : 0, best_today: j && j.day === today() ? j.day_best : 0,
      team_today: this.jrTeamRows(me, true), team_all: this.jrTeamRows(me, false), team_best: mine.length ? Math.max(...mine.map((t) => t.n)) : 0 };
  }
  // ---------- 긴 줄 함께 넘기 모둠 기록 (서버 kids_jr_team_save와 같다) ----------
  jrTeams() { if (!this.db.jrteams) this.db.jrteams = []; return this.db.jrteams; }
  jrTeamRows(me, isToday) {
    const d = today();
    return this.jrTeams().filter((t) => !isToday || t.day === d).slice().sort((a, b) => b.n - a.n || a.made_at.localeCompare(b.made_at)).slice(0, 5)
      .map((t) => ({ n: t.n, me: t.members.includes(me), names: t.members.map((id) => this.db.children.find((c) => c.id === id)).filter((c) => c && c.village_name).map((c) => c.village_name) }));
  }
  kids_jr_team_save({ p_token, p_count, p_ms, p_members }) {
    const me = this.session(p_token, 'child');
    if (!Number.isInteger(p_count) || p_count < 1 || p_count > 3000 || !Number.isInteger(p_ms) || p_ms < 0 || p_ms > 3600000 || p_count * 750 > p_ms + 3000) fail('BAD_JUMP');
    const ms = Array.isArray(p_members) ? p_members : [];
    if (ms.length < 2 || ms.length > 6 || !ms.includes(me) || new Set(ms).size !== ms.length || !ms.every((id) => this.db.children.some((c) => c.id === id))) fail('BAD_TEAM');
    const list = this.jrTeams(), d = today();
    if (list.some((t) => t.host === me && Date.now() - Date.parse(t.made_at) < 2000)) fail('TOO_FAST');
    const topToday = Math.max(0, ...list.filter((t) => t.day === d).map((t) => t.n)), topAll = Math.max(0, ...list.map((t) => t.n));
    list.push({ day: d, n: p_count, members: ms.slice(), host: me, made_at: nowIso() });
    return { count: p_count, today_top: p_count > topToday, all_top: p_count > topAll, best: Math.max(...list.filter((t) => t.members.includes(me)).map((t) => t.n)) };
  }
  kids_skip_board({ p_token }) {
    const me = this.session(p_token, 'child');
    const mine = (this.db.skips || []).filter((x) => x.child === me), t0 = startOfToday();
    return { top: this.skipTop(me), best: Math.max(0, ...mine.map((x) => x.n)), best_today: Math.max(0, ...mine.filter((x) => x.at >= t0).map((x) => x.n)) };
  }

  // ---------- 노아의 방주 기록판 (서버 kids_ark_start, kids_ark_finish, kids_ark_board, kids_ark_week와 같다) ----------
  arkRuns() {
    if (!this.db.arkRuns) {
      // 체험판이 처음이면 예시 친구 바다의 이번 주 기록을 넣어 둔다 (기록판이 비어 보이지 않게)
      const wk = weekOf(iso(new Date())), at = nowIso(30);
      this.db.arkRuns = this.db.children.some((c) => c.id === 'c3')
        ? [{ id: 1, child: 'c3', level: 'easy', week: wk, start: at, done: at, ms: 31600, flips: 20 }, { id: 2, child: 'c3', level: 'normal', week: wk, start: at, done: at, ms: 58200, flips: 30 }]
        : [];
    }
    return this.db.arkRuns;
  }
  arkBest(week, level) {
    const best = new Map();
    for (const r of this.arkRuns().filter((x) => x.week === week && x.level === level && x.ms)) {
      const c = this.db.children.find((x) => x.id === r.child);
      if (!c || !c.village_name) continue;
      const b = best.get(r.child);
      if (!b || r.ms < b.ms || (r.ms === b.ms && (r.flips < b.flips || (r.flips === b.flips && r.done < b.done)))) best.set(r.child, r);
    }
    return [...best.values()].sort((a, b) => a.ms - b.ms || a.flips - b.flips || a.done.localeCompare(b.done)).map((r, i) => ({ ...r, rank: i + 1 }));
  }
  arkTop(week, level, me) {
    return this.arkBest(week, level).slice(0, 10).map((r) => { const c = this.db.children.find((x) => x.id === r.child);
      return { rank: r.rank, name: c.village_name, avatar: c.avatar, ms: r.ms, flips: r.flips, me: c.id === me, teacher: !!c.teacher }; });
  }
  arkMine(week, level, me) { const r = this.arkBest(week, level).find((x) => x.child === me); return r ? { rank: r.rank, ms: r.ms, flips: r.flips } : null; }
  kids_ark_start({ p_token, p_level }) {
    const me = this.session(p_token, 'child');
    if (!ARK_PAIRS[p_level]) fail('BAD_LEVEL');
    this.gate(me);
    const runs = this.arkRuns(), mine = runs.filter((r) => r.child === me);
    if (mine.some((r) => Date.now() - new Date(r.start).getTime() < 2000)) fail('TOO_FAST');
    if (mine.filter((r) => r.start >= startOfToday()).length >= 200) fail('ARK_DAY');
    const id = runs.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    runs.push({ id, child: me, level: p_level, week: weekOf(iso(new Date())), start: nowIso(), done: null, ms: null, flips: null });
    return { run: id };
  }
  kids_ark_finish({ p_token, p_run, p_ms, p_flips }) {
    const me = this.session(p_token, 'child');
    const r = this.arkRuns().find((x) => x.id === p_run && x.child === me);
    if (!r || r.done) fail('NO_RUN');
    const srv = Date.now() - new Date(r.start).getTime();
    if (srv > 1800000) fail('NO_RUN');
    const pairs = ARK_PAIRS[r.level];
    if (!Number.isInteger(p_flips) || p_flips < pairs * 2 || p_flips > 999) fail('BAD_RUN');
    const ms = Math.max(Number.isFinite(p_ms) ? Math.round(p_ms) : srv, srv - 3000, 1000);
    if (ms < pairs * 800) fail('BAD_RUN');
    const prev = this.arkRuns().filter((x) => x.child === me && x.week === r.week && x.level === r.level && x.ms).map((x) => x.ms);
    Object.assign(r, { done: nowIso(), ms, flips: p_flips });
    return { ms, flips: p_flips, level: r.level, week_start: r.week, new_best: !prev.length || ms < Math.min(...prev),
      mine: this.arkMine(r.week, r.level, me), top: this.arkTop(r.week, r.level, me) };
  }
  kids_ark_board({ p_token, p_level, p_weeks_ago = 0 }) {
    const me = this.session(p_token, 'child');
    if (!ARK_PAIRS[p_level]) fail('BAD_LEVEL');
    const d = new Date(weekOf(iso(new Date())) + 'T00:00:00');
    d.setDate(d.getDate() - 7 * Math.max(0, Math.min(52, p_weeks_ago | 0)));
    const wk = iso(d), end = new Date(d); end.setDate(end.getDate() + 6);
    return { level: p_level, week_start: wk, week_end: iso(end), top: this.arkTop(wk, p_level, me), mine: this.arkMine(wk, p_level, me), count: this.arkBest(wk, p_level).length };
  }
  kids_ark_week({ p_token }) {
    const me = this.session(p_token, 'child');
    const wk = weekOf(iso(new Date())), end = new Date(wk + 'T00:00:00'); end.setDate(end.getDate() + 6);
    const levels = {};
    for (const lv of Object.keys(ARK_PAIRS)) levels[lv] = { first: this.arkTop(wk, lv, me)[0] || null, mine: this.arkMine(wk, lv, me) };
    return { week_start: wk, week_end: iso(end), levels };
  }

  // ---------- 열매 상점: 불꽃놀이 ----------
  kids_shop({ p_token }) {
    const me = this.session(p_token, 'child');
    const items = {};
    for (const [k, n] of Object.entries((this.db.items || {})[me] || {})) if (n > 0) items[k] = n;
    const sale = this.saleNow(), ev = this.saleEvent();
    const prices = Object.fromEntries(Object.entries(ITEM_PRICE).map(([k, p]) => [k, salePrice(p, sale)]));
    return { fruits: this.child(me).fruits, items, sale, sale_event: ev && ev.active ? ev : null, prices, base: { ...ITEM_PRICE }, pet: this.child(me).pet || null,
      pets: petsJson(this.child(me)), pet_names: { ...(this.child(me).pet_names || {}) }, gift_left: this.giftLeft(me),
      pet_gift_left: this.petGiftLeft(me), sell: this.sellInfo(me), looks: { ...((this.db.vlooks || {})[me] || {}) }, resale: this.vehResale(me), locks: this.verseLocks(me) };
  }
  // 성경 이야기 옷: 구절의 도장을 아직 못 받아 잠긴 물건 (서버 kids__verse_locks와 같다)
  verseLocks(me) {
    const out = {}, mem = this.child(me).memory || {};
    for (const S of STORY_SETS) {
      const v = this.db.verses.find((x) => x.ref === S.ref && x.is_published);
      if (v && !(mem[v.id] && mem[v.id].passed)) for (const id of S.items) out[id] = S.ref;
    }
    return out;
  }
  // ---------- 탈것 되팔기: 살 때 실제로 낸 값의 절반 (서버 kids__veh_resale, kids_vehicle_sell과 같다) ----------
  vehResale(me) {
    const out = {};
    for (const [k, n] of Object.entries((this.db.items || {})[me] || {})) {
      if (!(n > 0) || !VEHICLES[k]) continue;
      const last = (this.db.shopLog || []).filter((l) => l.child === me && l.item === k).pop();
      out[k] = Math.max(1, Math.floor((last ? last.price : ITEM_PRICE[k]) / 2));
    }
    return out;
  }
  kids_vehicle_sell({ p_token, p_item }) {
    const me = this.session(p_token, 'child');
    if (!VEHICLES[p_item]) fail('BAD_ITEM');
    const got = this.vehResale(me)[p_item];
    if (!got) fail('NO_VEH');
    this.db.items[me][p_item] = 0;
    this.child(me).fruits += got;
    this.db.sellLog = this.db.sellLog || [];
    this.db.sellLog.push({ id: Date.now(), child: me, kind: 'veh', item: p_item, n: 1, fruits: got, at: nowIso() });
    this.worksDb().ledger.push({ account: 'car', day: iso(new Date()), kind: 'stuff', amount: -got, qty: 1, item: p_item, child: me });
    return { ...this.kids_shop({ p_token }), got };
  }
  // ---------- 탈것 꾸미기: 산 탈것의 색과 부품 (서버 kids_vehicle_look_set과 같다) ----------
  // p_look: { c: 색 번호 0~11, w·s·d·f·h: 그 칸 부품 id(vp_w_… 처럼) 또는 '' }. 산 탈것과 산 부품만
  kids_vehicle_look_set({ p_token, p_item, p_look }) {
    const me = this.session(p_token, 'child');
    const bag = (this.db.items || {})[me] || {};
    if (!String(p_item || '').startsWith('vh_') || !VEHICLES[p_item]) fail('BAD_ITEM');
    if (!(bag[p_item] > 0)) fail('NO_VEH');
    const L = p_look && typeof p_look === 'object' ? p_look : null;
    if (!L || !Number.isInteger(L.c) || L.c < 0 || L.c >= VEH_COLORS.length) fail('BAD_LOOK');
    const out = { c: L.c };
    for (const k of SLOTS) {
      const v = L[k] || '';
      if (v && (!PARTS[v] || PARTS[v].slot !== k)) fail('BAD_LOOK');
      if (v && !(bag[v] > 0)) fail('NO_PART');
      out[k] = v;
    }
    this.db.vlooks = this.db.vlooks || {};
    this.db.vlooks[me] = { ...(this.db.vlooks[me] || {}), [p_item]: out };
    return { looks: { ...this.db.vlooks[me] } };
  }
  kids_shop_buy({ p_token, p_item, p_n }) {
    const me = this.session(p_token, 'child');
    const price = ITEM_PRICE[p_item] ? salePrice(ITEM_PRICE[p_item], this.saleNow()) : 0;
    const pet = String(p_item || '').startsWith('pet_');
    const wear = String(p_item || '').startsWith('av_');
    const house = String(p_item || '').startsWith('hs_');
    const rope = String(p_item || '').startsWith('jr_');
    const pw = String(p_item || '').startsWith('pw_'); // 동물 옷과 목줄
    const veh = String(p_item || '').startsWith('vh_') || String(p_item || '').startsWith('vp_'); // 탈것과 부품은 한 번만
    const n = pet || wear || house || rope || veh || pw || p_item === XMAS_SET.id ? 1 : p_n || 1;
    if (!price || n < 1 || n > 5) fail('BAD_ITEM');
    if (this.verseLocks(me)[p_item]) fail('NEED_VERSE');
    this.db.items = this.db.items || {};
    const bag = this.db.items[me] || (this.db.items[me] = {});
    // 성탄 꾸미기 세트: 여덟 가지를 하나씩 (세트 자체는 가방에 남지 않는다)
    if (p_item === XMAS_SET.id) {
      if (XMAS_SET.items.some((id) => (bag[id] || 0) >= 99)) fail('BAG_FULL');
      const c = this.child(me);
      if (c.fruits < price) fail('NO_FRUIT');
      c.fruits -= price;
      for (const id of XMAS_SET.items) bag[id] = (bag[id] || 0) + 1;
      this.db.shopLog = this.db.shopLog || [];
      this.db.shopLog.push({ id: Date.now(), child: me, item: p_item, n: 1, price, at: nowIso() });
      return this.kids_shop({ p_token });
    }
    if (pet && (bag[p_item] || 0) >= 1) fail('HAVE_PET');
    if ((wear || veh || pw) && (bag[p_item] || 0) >= 1) fail('HAVE_ITEM');
    if (house && (bag[p_item] || 0) >= 1) fail('HAVE_HOUSE');
    if (rope && (bag[p_item] || 0) >= 1) fail('HAVE_ROPE');
    if (HOME_ITEMS[p_item] && HOME_ITEMS[p_item].bed && (bag[p_item] || 0) + n > BED_MAX) fail('BED_MAX'); // 상자 텃밭은 여섯 개까지
    if ((bag[p_item] || 0) + n > 99) fail('BAG_FULL');
    const c = this.child(me);
    if (c.fruits < price * n) fail('NO_FRUIT');
    c.fruits -= price * n;
    bag[p_item] = (bag[p_item] || 0) + n;
    if (pet) { // 새로 데려온 동물은 처음부터 친해지고, 예전 옷차림도 비운다
      if ((this.db.petBond || {})[me]) delete this.db.petBond[me][p_item];
      if (c.pet_wear) { c.pet_wear = { ...c.pet_wear }; delete c.pet_wear[p_item]; }
    }
    this.db.shopLog = this.db.shopLog || [];
    this.db.shopLog.push({ id: Date.now(), child: me, item: p_item, n, price: price * n, at: nowIso() });
    // 탈것이 팔리면 진숲 자동차 공장에 조립 주문 (서버 kids__works_shop_trg와 같다)
    if (String(p_item).startsWith('vh_')) {
      const W = this.worksDb(), bay = ['cf1', 'cf2', 'cf3'].find((sp) => !W.breaks.some((b) => b.spot === sp && !b.done));
      if (bay) W.breaks.push({ id: W.nextId++, spot: bay, account: 'car', kind: 'assemble', cause: 'order', at: Date.now() });
    }
    return this.kids_shop({ p_token });
  }
  // ---------- 팔기: 잡은 물고기와 곤충 (팔아도 도감 기록은 남는다) ----------
  sellInfo(me) {
    const fish = {}, bugs = {}, treasures = {};
    for (const f of this.db.fish) if (f.child === me && !f.sold && sellBundle('fish', f.fish)) fish[f.fish] = (fish[f.fish] || 0) + 1;
    for (const b of this.db.bugs || []) if (b.child === me && !b.sold) bugs[b.bug] = (bugs[b.bug] || 0) + 1;
    for (const t of this.db.treasures || []) if (t.child === me && !t.sold && sellBundle('treasure', t.item)) treasures[t.item] = (treasures[t.item] || 0) + 1;
    const today0 = startOfToday();
    return {
      fish, bugs, treasures, crops: this.cropsOf(me),
      bundle: { fish: Object.fromEntries(FISH.filter((f) => f.rarity >= 0).map((f) => [f.id, sellBundle('fish', f.id)])),
        bug: Object.fromEntries(BUG_KINDS.map((b) => [b, sellBundle('bug', b)])),
        treasure: Object.fromEntries(TREASURES.filter((t) => t.rarity >= 0).map((t) => [t.id, sellBundle('treasure', t.id)])),
        crop: Object.fromEntries(CROP_IDS.map((c) => [c, this.marketBundle(c)])) },
      market: this.market(),
      today: (this.db.sellLog || []).filter((l) => l.child === me && l.kind !== 'pet' && l.kind !== 'veh' && l.at >= today0).reduce((a, l) => a + l.fruits, 0),
      cap: this.villageConf().sell_day,
      pet: 15,
    };
  }
  kids_sell() { fail('APP_OLD'); }
  // p_bundles: 받을 열매 수 (묶음 수). 묶음 하나 = 그 물고기·곤충 bundle마리
  kids_sell_bundle({ p_token, p_kind, p_item, p_bundles }) {
    const me = this.session(p_token, 'child');
    const size = p_kind === 'crop' ? this.marketBundle(p_item) : sellBundle(p_kind, p_item);
    const k = p_bundles || 1;
    if (!size || !Number.isInteger(k) || k < 1 || k > 30) fail('BAD_ITEM');
    const info = this.sellInfo(me);
    if (info.cap <= 0) fail('SELL_CLOSED');
    if (info.today + k > info.cap) fail('SELL_DAY');
    if (p_kind === 'crop') {
      const c = this.cropsOf(me);
      if ((c[p_item] || 0) < k * size) fail('NO_ITEM');
      this.addCrop(me, p_item, -k * size);
    } else {
      const list = (p_kind === 'fish' ? this.db.fish.filter((f) => f.fish === p_item) : p_kind === 'bug' ? (this.db.bugs || []).filter((b) => b.bug === p_item)
        : (this.db.treasures || []).filter((t) => t.item === p_item))
        .filter((x) => x.child === me && !x.sold).sort((a, b) => a.at.localeCompare(b.at));
      if (list.length < k * size) fail('NO_ITEM');
      list.slice(0, k * size).forEach((x) => { x.sold = nowIso(); });
    }
    this.child(me).fruits += k;
    this.db.sellLog = this.db.sellLog || [];
    this.db.sellLog.push({ id: Date.now(), child: me, kind: p_kind, item: p_item, n: k * size, fruits: k, at: nowIso() });
    return this.kids_shop({ p_token });
  }
  // ---------- 오늘 시세 (서버 kids__market, kids__bundle_at과 같다) ----------
  marketSold(c) { const t0 = startOfToday(); return (this.db.sellLog || []).filter((l) => l.kind === 'crop' && l.item === c && l.at >= t0).reduce((a, l) => a + l.n, 0); }
  marketBundle(c) {
    const b = HARVEST[c] ? HARVEST[c].sell : null, st = Number.isInteger(this.villageConf().market_step) ? this.villageConf().market_step : 20;
    if (!b) return null;
    return st === 0 ? b : b + Math.min(b, Math.floor(this.marketSold(c) / (b * st)));
  }
  market() { return Object.fromEntries(CROP_IDS.map((c) => [c, { base: HARVEST[c].sell, now: this.marketBundle(c), sold: this.marketSold(c) }])); }
  kids_market_sell({ p_token, p_item, p_bundles, p_size }) {
    this.session(p_token, 'child');
    if (!HARVEST[p_item]) fail('BAD_ITEM');
    if (p_size != null && p_size !== this.marketBundle(p_item)) fail('PRICE_CHANGED');
    return this.kids_sell_bundle({ p_token, p_kind: 'crop', p_item, p_bundles });
  }
  // ---------- 무역 항구 (서버 kids_trade, kids_trade_give와 같다) ----------
  tradeConf() { const v = this.villageConf(); return { trade_need: Number.isInteger(v.trade_need) ? v.trade_need : 10, trade_bonus: Number.isInteger(v.trade_bonus) ? v.trade_bonus : 2, market_step: Number.isInteger(v.market_step) ? v.market_step : 20 }; }
  tradeMake() {
    const d = today();
    this.db.trade = this.db.trade || [];
    if (this.db.trade.some((o) => o.day === d && o.slot === 4)) return;
    const h = strHash(`kids_trade:${d}`), c = this.tradeConf();
    const t0 = Math.floor(h / 1440) % 7;
    if (this.db.trade.some((o) => o.day === d)) { // 예전 체험판 기록: 빵 주문(넷째 배)만 더한다
      this.db.trade.push({ id: Date.now() * 10 + 4, day: d, slot: 4, town: TOWNS[(t0 + 6) % 7], item: 'bread', size: 1, need: Math.max(2, Math.ceil(c.trade_need / (this.foodConf().price + 1))), price: this.foodConf().price + 1, got: 0, bonus: c.trade_bonus, done: false, gives: [], paid: [] });
      return;
    }
    const i1 = VEG_IDS[h % VEG_IDS.length], i2 = FLOWER_IDS[Math.floor(h / 8) % FLOWER_IDS.length];
    let k = Math.floor(h / 80) % CROP_IDS.length, i3 = CROP_IDS[k];
    while (i3 === i1 || i3 === i2) { k = (k + 1) % CROP_IDS.length; i3 = CROP_IDS[k]; }
    const t = Math.floor(h / 1440) % 7;
    [[1, TOWNS[t], i1], [2, TOWNS[(t + 2) % 7], i2], [3, TOWNS[(t + 4) % 7], i3]].forEach(([slot, town, item]) => {
      const size = HARVEST[item].sell;
      this.db.trade.push({ id: Date.now() * 10 + slot, day: d, slot, town, item, size, need: size * c.trade_need, got: 0, bonus: c.trade_bonus, done: false, gives: [], paid: [] });
    });
    this.db.trade.push({ id: Date.now() * 10 + 4, day: d, slot: 4, town: TOWNS[(t + 6) % 7], item: 'bread', size: 1, need: Math.max(2, Math.ceil(c.trade_need / (this.foodConf().price + 1))), price: this.foodConf().price + 1, got: 0, bonus: c.trade_bonus, done: false, gives: [], paid: [] }); // 2026-12-09: 빵 배는 빵집 값보다 1개 더
    // 체험판: 예시 친구가 첫 주문에 조금 보내 둔다
    const o = this.db.trade.find((x) => x.day === d && x.slot === 1), ex = this.db.children.find((x) => x.id === 'c3');
    if (o && ex) { o.got = o.size * 3; o.gives.push({ child: ex.id, n: o.size * 3 }); }
  }
  tradeJson(me) {
    const d = today(), info = this.sellInfo(me);
    const orders = (this.db.trade || []).filter((o) => o.day === d).sort((a, b) => a.slot - b.slot).map((o) => ({
      id: o.id, slot: o.slot, town: o.town, item: o.item, size: o.size, price: o.price || 1, need: o.need, got: o.got, bonus: o.bonus, done: o.done,
      mine: o.gives.filter((g) => g.child === me).reduce((a, g) => a + g.n, 0),
      helpers: [...new Set(o.gives.map((g) => g.child))].map((id) => (this.db.children.find((c) => c.id === id) || {}).village_name).filter(Boolean),
      paid: o.paid.includes(me) }));
    return { day: d, orders, filled: (this.db.trade || []).filter((o) => o.done).length, crops: this.cropsOf(me), foods: this.foodsOf(me), market: this.market(), today: info.today, cap: info.cap, fruits: this.child(me).fruits };
  }
  kids_trade({ p_token }) { const me = this.session(p_token, 'child'); this.tradeMake(); return this.tradeJson(me); }
  kids_trade_give({ p_token, p_order, p_bundles }) {
    const me = this.session(p_token, 'child');
    let k = p_bundles || 1;
    if (!Number.isInteger(k) || k < 1 || k > 30) fail('BAD_ITEM');
    const info = this.sellInfo(me);
    if (info.cap <= 0) fail('SELL_CLOSED');
    const o = (this.db.trade || []).find((x) => x.id === p_order && x.day === today()) || fail('NO_ORDER');
    if (o.done) fail('ORDER_DONE');
    k = Math.min(k, Math.ceil((o.need - o.got) / o.size));
    const pay = k * Math.max(1, o.price || 1);
    if (info.today + pay > info.cap) fail('SELL_DAY');
    const n = o.size * k;
    if (o.item === 'bread') {
      if ((this.foodsOf(me).bread || 0) < n) fail('NO_ITEM');
      this.foodAdd(me, 'bread', -n); this.foodLog(me, 'trade', n);
    } else {
      if ((this.cropsOf(me)[o.item] || 0) < n) fail('NO_ITEM');
      this.addCrop(me, o.item, -n);
    }
    this.child(me).fruits += pay;
    this.db.sellLog = this.db.sellLog || [];
    this.db.sellLog.push({ id: Date.now(), child: me, kind: 'trade', item: o.item, n, fruits: pay, at: nowIso() });
    o.gives.push({ child: me, n });
    o.got += n;
    let done = false;
    if (o.got >= o.need) {
      o.done = true; done = true;
      this.worksDb().ledger.push({ account: 'ship', day: iso(new Date()), kind: 'fee', amount: 2, item: 'trade_' + o.town }); // 진숲 조선소 운임 (서버 kids__ship_trade_trg)
      for (const id of new Set(o.gives.map((g) => g.child))) { if (!o.paid.includes(id)) { o.paid.push(id); const c = this.db.children.find((x) => x.id === id); if (c) c.fruits += o.bonus; } }
    }
    return { ...this.tradeJson(me), got: pay, gave: n, item: o.item, done, bonus: done ? o.bonus : 0 };
  }
  kids_t_trade({ p_token }) {
    this.session(p_token, 'teacher');
    this.tradeMake();
    const since = new Date(Date.parse(today() + 'T12:00:00') - 7 * 86400000).toISOString().slice(0, 10);
    return { conf: this.tradeConf(), market: this.market(),
      orders: (this.db.trade || []).filter((o) => o.day > since).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : a.slot - b.slot)).map((o) => ({
        day: o.day, slot: o.slot, town: o.town, item: o.item, need: o.need, got: o.got, bonus: o.bonus, done: o.done,
        kids: [...new Set(o.gives.map((g) => g.child))].map((id) => ({ name: (this.db.children.find((c) => c.id === id) || {}).village_name, n: o.gives.filter((g) => g.child === id).reduce((a, g) => a + g.n, 0) })).sort((a, b) => b.n - a.n) })) };
  }
  kids_t_set_trade({ p_token, p_need = null, p_bonus = null, p_step = null }) {
    this.session(p_token, 'teacher');
    const bad = (x, lo, hi) => x != null && (!Number.isInteger(x) || x < lo || x > hi);
    if (bad(p_need, 2, 50) || bad(p_bonus, 0, 10) || bad(p_step, 0, 100)) fail('BAD_TRADE');
    const v = this.villageConf();
    if (p_need != null) v.trade_need = p_need;
    if (p_bonus != null) v.trade_bonus = p_bonus;
    if (p_step != null) v.market_step = p_step;
    return this.kids_t_trade({ p_token });
  }
  // ---------- 청지기 헌금: 십일조 (서버 kids_tithe, kids_tithe_give, kids_t_tithe와 같다) ----------
  titheJson(me) {
    const cur = this.bankWeek(), prevD = new Date(cur + 'T12:00:00'); prevD.setDate(prevD.getDate() - 7);
    const prev = iso(prevD), inc = ((this.db.income || {})[me]) || {}, offs = this.db.offerings || [];
    const wk = (d) => { const earned = inc[d] || 0, given = offs.filter((o) => o.child === me && o.week === d).reduce((a, o) => a + o.n, 0);
      return { earned, tithe: Math.floor(earned / 10), given, left: Math.max(0, Math.floor(earned / 10) - given) }; };
    const c = wk(cur), p = wk(prev), t0 = new Date(cur + 'T00:00:00').toISOString();
    return { week: cur, cur: c, prev: p, can: c.left + p.left, mine: offs.filter((o) => o.child === me).reduce((a, o) => a + o.n, 0),
      village: offs.filter((o) => o.at >= t0).reduce((a, o) => a + o.n, 0), fruits: this.child(me).fruits };
  }
  kids_tithe({ p_token }) { return this.titheJson(this.session(p_token, 'child')); }
  kids_tithe_give({ p_token }) {
    const me = this.session(p_token, 'child');
    const t = this.titheJson(me);
    if (t.can <= 0) fail('NO_TITHE');
    const have = this.child(me).fruits;
    if (have <= 0) fail('NO_FRUIT');
    const pv = Math.min(t.prev.left, have), cu = Math.min(t.cur.left, have - pv);
    const prevD = new Date(t.week + 'T12:00:00'); prevD.setDate(prevD.getDate() - 7);
    this.db.offerings = this.db.offerings || [];
    if (pv > 0) this.db.offerings.push({ child: me, week: iso(prevD), n: pv, at: nowIso() });
    if (cu > 0) this.db.offerings.push({ child: me, week: t.week, n: cu, at: nowIso() });
    this.child(me).fruits -= pv + cu;
    return { ...this.titheJson(me), gave: pv + cu };
  }
  kids_t_tithe({ p_token }) {
    this.session(p_token, 'teacher');
    const cur = this.bankWeek(), weeks = [];
    for (let i = 0; i < 8; i++) {
      const d = new Date(cur + 'T12:00:00'); d.setDate(d.getDate() - 7 * i); const w = iso(d);
      const offs = (this.db.offerings || []).filter((o) => o.week === w);
      weeks.push({ week: w, earned: Object.values(this.db.income || {}).reduce((a, m) => a + (m[w] || 0), 0), given: offs.reduce((a, o) => a + o.n, 0), givers: new Set(offs.map((o) => o.child)).size });
    }
    return { weeks, total: (this.db.offerings || []).reduce((a, o) => a + o.n, 0) };
  }
  // ---------- 우리 교회가 함께하는 사역 카드 (서버 kids_kingdom, kids_t_kingdom_*와 같다) ----------
  kingdomList(all) { return (this.db.kingdom || []).filter((c) => all || !c.hidden).slice(0, 30).map((c) => ({ ...c })); }
  kids_kingdom({ p_token }) { this.session(p_token, 'child'); return this.kingdomList(false); }
  kids_t_kingdom({ p_token }) { this.session(p_token, 'teacher'); return this.kingdomList(true); }
  kids_t_kingdom_add({ p_token, p_title, p_body, p_link }) {
    this.session(p_token, 'teacher');
    const t = String(p_title || '').trim(), b = String(p_body || '').trim(), l = String(p_link || '').trim() || null;
    if (t.length < 1 || t.length > 40 || b.length < 1 || b.length > 400) fail('BAD_CARD');
    if (l && (l.length > 300 || !/^https:\/\/[^\s<>"]+$/.test(l))) fail('BAD_LINK');
    (this.db.kingdom || (this.db.kingdom = [])).push({ id: Date.now(), title: t, body: b, link: l, at: nowIso(), hidden: false });
    return this.kingdomList(true);
  }
  kids_t_kingdom_hide({ p_token, p_id, p_hide }) {
    this.session(p_token, 'teacher');
    const c = (this.db.kingdom || []).find((x) => x.id === p_id);
    if (c) c.hidden = p_hide !== false;
    return this.kingdomList(true);
  }
  // ---------- 마을 들판 (서버 sql/2026-12-08-field.sql과 같다) ----------
  fieldConf() {
    const v = this.villageConf(), n = (x, d, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : d);
    return { buy: n(v.field_buy, 40, 5, 200), rent: n(v.field_rent, 5, 1, 50), max: n(v.field_max, 2, 1, 4), fert: 2, grace: 3, ahead: 28 };
  }
  fieldDb() {
    if (this.db.field) return this.db.field;
    const now = Date.now(), H = 3600000, D = 86400000;
    const plots = [];
    for (let id = 1; id <= 24; id++) plots.push({ id, kind: id <= 16 ? 'dry' : 'paddy', owner: null, how: null, until: null, paid: 0, st: {} });
    // 체험판 예시: 예시 친구들이 들판에서 농사를 짓고 있다
    Object.assign(plots[1], { owner: 'c3', how: 'own', paid: 40, st: { pr: 4, fl: false, c: 'carrot', s: now - 80 * H, wn: 2, wr: 0, wt: now - 40 * H, wd: 1, ft: true, hv: 0 } });
    Object.assign(plots[12], { owner: 'c3', how: 'rent', until: now + 5 * D, st: { pr: 2 } });
    Object.assign(plots[6], { owner: 'c2', how: 'rent', until: now + 4 * D, st: { pr: 4, fl: false, c: 'wheat', s: now - 50 * H, wn: 1, wr: 0, wt: now - 30 * H, wd: 0, ft: false, hv: 0 } });
    Object.assign(plots[17], { owner: 'c2', how: 'own', paid: 40, st: { pr: 4, fl: true, c: 'rice', s: now - 100 * H, wn: 0, wr: 0, wd: 2, ft: true, hv: 0 } });
    this.db.field = { plots, tools: {}, rentals: [], log: [] };
    return this.db.field;
  }
  fieldHeld(p) { return !!p.owner && (p.how === 'own' || p.until > Date.now() - 3 * 86400000); }
  fieldHas(me, tool) { const F = this.fieldDb(); return (F.tools[me] || []).includes(tool) || F.rentals.some((r) => r.child === me && r.tool === tool && r.day === iso(new Date())); }
  fieldGrown(st, now) { return st.c && st.s ? Math.max(0, (now - st.s) / 3600000) : 0; }
  fieldRipe(st, now) { return !!st.c && this.fieldGrown(st, now) >= FIELD_CROP[st.c].need; }
  fieldWeeds(st, now) { return st.c ? Math.max(0, Math.min(3, Math.floor(Math.min(this.fieldGrown(st, now), FIELD_CROP[st.c].need) / 24)) - (st.wd || 0)) : 0; }
  // 논물 관리 다음 할 일 (서버 kids__paddy_next와 같다, 2026-12-14)
  paddyNext(st, now) {
    const c = FIELD_CROP[st.c], H = 3600000;
    if (!c || c.kind !== 'paddy' || st.s == null) return null;
    const wn = st.wn || 0, fl = !!st.fl, g = this.fieldGrown(st, now);
    if (wn === 0 && fl && g < 108) return { act: 'mid', at: st.s + 36 * H, till: st.s + 108 * H };
    if (wn === 1 && !fl && g < c.need) return { act: 'refill', at: (st.dt != null ? st.dt : st.s) + 12 * H, till: st.s + c.need * H };
    if (fl) return { act: 'final', at: st.s + 120 * H };
    return null;
  }
  fieldYield(st, now) {
    const c = FIELD_CROP[st.c];
    if (!c) return 0;
    const water = c.water === 0 ? 1 : 0.6 + 0.4 * Math.min(1, (st.wn || 0) / c.water);
    return Math.max(1, Math.round(c.base * water * (st.ft ? 1.25 : 1) * (1 - 0.1 * this.fieldWeeds(st, now))));
  }
  fieldView(p, me, now) {
    const held = this.fieldHeld(p), st = held ? p.st : {}, c = FIELD_CROP[st.c], mine = held && p.owner === me;
    const o = { id: p.id, kind: p.kind, held, mine, pr: st.pr || 0, fl: !!st.fl };
    if (held) {
      o.owner = (this.db.children.find((x) => x.id === p.owner) || {}).village_name || null;
      o.how = p.how; o.active = p.how === 'own' || p.until > now;
      if (p.how === 'rent') o.until = p.until;
      if (mine && p.how === 'own') o.paid = p.paid;
    } else o.active = false;
    for (const k of ['look', 'c', 's', 'wn', 'wr', 'wt', 'wd', 'ft', 'hv', 'yt', 'dt']) if (st[k] != null) o[k] = st[k];
    if (c) { o.need = c.need; o.weeds = this.fieldWeeds(st, now); o.ripe = this.fieldRipe(st, now); if (mine) o.est = st.yt != null ? st.yt : this.fieldYield(st, now); }
    if (c && c.kind === 'paddy') { const pn = this.paddyNext(st, now); if (pn) o.pn = pn; }
    return o;
  }
  fieldJson(me) {
    const F = this.fieldDb(), now = Date.now(), d = iso(new Date());
    return { now, today: d, conf: this.fieldConf(), plots: F.plots.map((p) => this.fieldView(p, me, now)),
      tools: { own: [...(F.tools[me] || [])].sort(), rent: F.rentals.filter((r) => r.child === me && r.day === d).map((r) => r.tool).sort() },
      prices: { tools: { ...FIELD_TOOL }, crops: { ...FIELD_CROP } }, fruits: this.child(me).fruits };
  }
  fieldPay(me, n, kind, item) {
    if (n <= 0) return;
    const c = this.child(me);
    if (c.fruits < n) fail('NO_FRUIT');
    c.fruits -= n;
    this.fieldDb().log.push({ child: me, kind, item, n: 0, fruits: n, at: Date.now() });
  }
  kids_field({ p_token }) { return this.fieldJson(this.session(p_token, 'child')); }
  kids_field_land({ p_token, p_plot, p_act }) {
    const me = this.session(p_token, 'child'), F = this.fieldDb(), c = this.fieldConf(), now = Date.now(), D = 86400000;
    if (!['buy', 'rent', 'extend', 'sell', 'leave'].includes(p_act)) fail('BAD_ACT');
    const p = F.plots[p_plot - 1] || fail('NO_PLOT');
    const held = this.fieldHeld(p), mine = held && p.owner === me;
    const n = F.plots.filter((q) => q.id !== p.id && q.owner === me && this.fieldHeld(q)).length;
    let back = null;
    if (p_act === 'buy') {
      if (held && !mine) fail('TAKEN');
      if (mine && p.how === 'own') fail('OWNED');
      if (n >= c.max) fail('FIELD_MAX');
      this.fieldPay(me, c.buy, 'land_buy', String(p.id));
      Object.assign(p, { owner: me, how: 'own', until: null, paid: c.buy, st: mine ? p.st : { look: 'wild' } });
    } else if (p_act === 'rent') {
      if (held) fail(mine ? 'RENTED' : 'TAKEN');
      if (n >= c.max) fail('FIELD_MAX');
      this.fieldPay(me, c.rent, 'land_rent', String(p.id));
      Object.assign(p, { owner: me, how: 'rent', until: now + 7 * D, paid: 0, st: { look: 'wild' } });
    } else if (p_act === 'extend') {
      if (!mine || p.how !== 'rent') fail('NOT_MINE');
      if (Math.max(p.until, now) + 7 * D > now + 28 * D) fail('RENT_MAX');
      this.fieldPay(me, c.rent, 'land_rent', String(p.id));
      p.until = Math.max(p.until, now) + 7 * D;
    } else if (p_act === 'sell') {
      if (!mine || p.how !== 'own') fail('NOT_MINE');
      if (p.st.c) fail('HAS_CROP');
      back = Math.floor((p.paid * 3) / 4);
      this.child(me).fruits += back;
      F.log.push({ child: me, kind: 'land_sell', item: String(p.id), n: 0, fruits: -back, at: now });
      Object.assign(p, { owner: null, how: null, until: null, paid: 0, st: {} });
    } else {
      if (!mine || p.how !== 'rent') fail('NOT_MINE');
      if (p.st.c) fail('HAS_CROP');
      Object.assign(p, { owner: null, how: null, until: null, paid: 0, st: {} });
    }
    return { ...this.fieldJson(me), act: p_act, plot: p.id, back };
  }
  kids_field_tool({ p_token, p_tool, p_act }) {
    const me = this.session(p_token, 'child'), F = this.fieldDb(), t = FIELD_TOOL[p_tool], d = iso(new Date());
    if (!t || !['buy', 'rent'].includes(p_act)) fail('BAD_TOOL');
    if ((F.tools[me] || []).includes(p_tool)) fail('HAVE_TOOL');
    if (p_act === 'buy') {
      if (!t.hand) fail('BAD_TOOL');
      this.fieldPay(me, t.buy, 'tool_buy', p_tool);
      (F.tools[me] || (F.tools[me] = [])).push(p_tool);
    } else {
      if (F.rentals.some((r) => r.child === me && r.tool === p_tool && r.day === d)) fail('RENTED');
      this.fieldPay(me, t.rent, 'tool_rent', p_tool);
      F.rentals.push({ child: me, tool: p_tool, day: d });
    }
    return { ...this.fieldJson(me), act: p_act, tool: p_tool };
  }
  kids_field_work({ p_token, p_plot, p_act, p_crop = null, p_machine = false }) {
    const me = this.session(p_token, 'child'), F = this.fieldDb(), now = Date.now();
    if (!['plough', 'flood', 'drain', 'sow', 'water', 'weed', 'fert', 'harvest'].includes(p_act)) fail('BAD_ACT');
    const p = F.plots[p_plot - 1] || fail('NO_PLOT');
    if (p.owner !== me || !this.fieldHeld(p)) fail('NOT_MINE');
    if (p.how === 'rent' && p.until <= now && p_act !== 'harvest' && p_act !== 'drain') fail('RENT_OVER');
    let st = { ...p.st }, rows = 0, got = 0, done = false, crop = st.c || null, pn = null;
    const c = FIELD_CROP[st.c], mach = !!p_machine, need = (t) => { if (!this.fieldHas(me, t)) fail('NEED_TOOL'); };
    if (p_act === 'plough') {
      if (c) fail('HAS_CROP');
      if ((st.pr || 0) >= 4) fail('PLOUGHED');
      if (mach) { need('tiller'); rows = 4 - (st.pr || 0); } else { need('hoe'); rows = 1; }
      st = { pr: (st.pr || 0) + rows };
    } else if (p_act === 'flood') {
      if (p.kind !== 'paddy') fail('BAD_ACT');
      if (c) { // 다시 물 대기 (중간 물떼기 뒤)
        pn = this.paddyNext(st, now);
        if (!pn || pn.act !== 'refill') fail('NO_REFILL');
        if (now < pn.at) fail('TOO_EARLY');
        st.fl = true; st.wn = 2; done = true;
      } else {
        if ((st.pr || 0) < 4) fail('NOT_PLOUGHED');
        if (st.fl) fail('FLOODED');
        st.fl = true;
      }
    } else if (p_act === 'drain') { // 논물 빼기: 중간 물떼기 또는 거두기 전 물 빼기
      if (p.kind !== 'paddy' || !c) fail('BAD_ACT');
      pn = this.paddyNext(st, now);
      if (!pn || (pn.act !== 'mid' && pn.act !== 'final')) fail('NO_DRAIN');
      if (now < pn.at) fail('TOO_EARLY');
      if (pn.act === 'mid') { st.fl = false; st.wn = 1; st.dt = now; } else { st.fl = false; st.fd = true; }
      done = true;
    } else if (p_act === 'sow') {
      if (c) fail('HAS_CROP');
      const cp = FIELD_CROP[p_crop];
      if (!cp || cp.kind !== p.kind) fail('BAD_CROP');
      if ((st.pr || 0) < 4) fail('NOT_PLOUGHED');
      if (p.kind === 'paddy' && !st.fl) fail('NOT_FLOODED');
      this.fieldPay(me, cp.seed, 'seed', p_crop);
      st = { pr: 4, fl: p.kind === 'paddy', c: p_crop, s: now, wn: 0, wr: 0, wd: 0, ft: false, hv: 0 };
      crop = p_crop;
    } else if (p_act === 'water') {
      if (!c) fail('NO_CROP_HERE');
      if (p.kind === 'paddy') fail('BAD_ACT');
      if (this.fieldRipe(st, now)) fail('RIPE');
      if ((st.wn || 0) >= c.water) fail('WATER_ENOUGH');
      if (!(st.wr || 0) && st.wt != null && now - st.wt < 12 * 3600000) fail('WATERED');
      if (mach) { need('sprinkler'); rows = 4 - (st.wr || 0); } else { need('can'); rows = 1; }
      if ((st.wr || 0) + rows >= 4) { st.wr = 0; st.wn = (st.wn || 0) + 1; st.wt = now; done = true; } else st.wr = (st.wr || 0) + rows;
    } else if (p_act === 'weed') {
      if (!c) fail('NO_CROP_HERE');
      if (st.yt != null) fail('HARVESTING');
      if (this.fieldWeeds(st, now) <= 0) fail('NO_WEED');
      need('hoe');
      st.wd = (st.wd || 0) + 1;
      rows = 1;
    } else if (p_act === 'fert') {
      if (!c) fail('NO_CROP_HERE');
      if (this.fieldRipe(st, now)) fail('RIPE');
      if (st.ft) fail('FERT_DONE');
      this.fieldPay(me, 2, 'fert', crop);
      st.ft = true;
    } else {
      if (!c) fail('NO_CROP_HERE');
      if (!this.fieldRipe(st, now)) fail('NOT_RIPE');
      if (p.kind === 'paddy' && st.fl) fail('DRAIN_FIRST');
      const hv = st.hv || 0;
      if (mach) { need('combine'); rows = 4 - hv; } else { need('sickle'); rows = 1; }
      const yt = st.yt != null ? st.yt : this.fieldYield(st, now);
      got = Math.floor((yt * (hv + rows)) / 4) - Math.floor((yt * hv) / 4);
      this.addCrop(me, crop, got);
      if (hv + rows >= 4) { st = { pr: 0, look: 'stub' }; done = true; F.log.push({ child: me, kind: 'harvest', item: crop, n: yt, fruits: 0, at: now }); }
      else { st.hv = hv + rows; st.yt = yt; }
    }
    p.st = st;
    return { ...this.fieldJson(me), act: p_act, plot: p.id, rows, got, crop, done, crops: this.cropsOf(me), wact: pn ? pn.act : null };
  }
  kids_field_rain({ p_token }) {
    const me = this.session(p_token, 'child'), F = this.fieldDb(), now = Date.now();
    let n = 0;
    for (const p of F.plots) {
      const st = p.st, c = FIELD_CROP[st.c];
      if (p.owner !== me || p.kind !== 'dry' || !(p.how === 'own' || p.until > now) || !c || this.fieldRipe(st, now) || (st.wn || 0) >= c.water || (st.wt != null && now - st.wt < 12 * 3600000)) continue;
      st.wr = 0; st.wn = (st.wn || 0) + 1; st.wt = now; n++;
    }
    return { ...this.fieldJson(me), rained: n };
  }
  // 체험판에서만: 내 땅의 작물을 하루 더 자라게 한다 (서버에는 없다)
  kids_field_demo_day({ p_token, p_plot }) {
    const me = this.session(p_token, 'child'), p = this.fieldDb().plots[p_plot - 1] || fail('NO_PLOT');
    if (p.owner !== me) fail('NOT_MINE');
    if (p.st.s) p.st.s -= 86400000;
    if (p.st.wt) p.st.wt -= 86400000;
    if (p.st.dt) p.st.dt -= 86400000;
    return this.fieldJson(me);
  }
  // 체험판에서만: 들판을 해 볼 열매 50개 (서버에는 없다)
  kids_field_demo_fruits({ p_token }) {
    const me = this.session(p_token, 'child');
    this.child(me).fruits += 50;
    return this.fieldJson(me);
  }
  kids_t_field({ p_token }) {
    this.session(p_token, 'teacher');
    const F = this.fieldDb(), now = Date.now(), w0 = Date.parse(this.bankWeek() + 'T00:00:00');
    const L = F.log.filter((l) => l.at >= w0), harvest = {};
    for (const l of L) if (l.kind === 'harvest') harvest[l.item] = (harvest[l.item] || 0) + l.n;
    return { conf: this.fieldConf(), plots: F.plots.map((p) => ({ ...this.fieldView(p, null, now), paid: p.paid })),
      week: { spent: L.filter((l) => l.fruits > 0).reduce((a, l) => a + l.fruits, 0), back: -L.filter((l) => l.fruits < 0).reduce((a, l) => a + l.fruits, 0), harvest, farmers: new Set(L.map((l) => l.child)).size } };
  }
  kids_t_field_set({ p_token, p_buy = null, p_rent = null, p_max = null }) {
    this.session(p_token, 'teacher');
    const bad = (x, lo, hi) => x != null && (!Number.isInteger(x) || x < lo || x > hi);
    if (bad(p_buy, 5, 200) || bad(p_rent, 1, 50) || bad(p_max, 1, 4)) fail('BAD_FIELD');
    const v = this.villageConf();
    if (p_buy != null) v.field_buy = p_buy;
    if (p_rent != null) v.field_rent = p_rent;
    if (p_max != null) v.field_max = p_max;
    return this.kids_t_field({ p_token });
  }
  kids_t_field_free({ p_token, p_plot }) {
    this.session(p_token, 'teacher');
    const F = this.fieldDb(), p = F.plots[p_plot - 1] || fail('NO_PLOT');
    if (p.owner && p.how === 'own' && p.paid > 0) {
      const c = this.db.children.find((x) => x.id === p.owner);
      if (c) c.fruits += p.paid;
      F.log.push({ child: p.owner, kind: 'land_refund', item: String(p.id), n: 0, fruits: -p.paid, at: Date.now() });
    }
    Object.assign(p, { owner: null, how: null, until: null, paid: 0, st: {} });
    return this.kids_t_field({ p_token });
  }
  // ---------- 마을 일터 (서버 sql/2026-12-08-works.sql과 같다) ----------
  // 체험판에는 대구 날씨를 받는 서버가 없어서 고장 몇 개와 지난 며칠 전기를 예시로 넣어 둔다 (날씨는 비워 둔다)
  worksConf() {
    const v = this.villageConf(), n = (x, d, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : d);
    return { wage: n(v.works_wage, 2, 1, 5), cap: n(v.works_cap, 3, 0, 5), tax: n(v.works_tax, 10, 0, 20), fee: 3, demand: 100, per: 20, battery: 200, wood_use: 10, give: 10, outside: 4 };
  }
  worksDb() {
    if (this.db.works) return this.stepsDemo(this.oilDemo(this.exportDemo(this.bakeDemo(this.firmsDemo(this.db.works)))));
    const now = Date.now(), H = 3600000, D = 86400000, day = (k) => iso(new Date(now - k * D));
    const breaks = [
      { id: 1, spot: 'bn_field', account: 'wood', kind: 'repair', cause: 'wind', at: now - 3 * H },
      { id: 2, spot: 'dock', account: 'wood', kind: 'repair', cause: 'old', at: now - 9 * H },
      { id: 3, spot: 'bn_pond', account: 'wood', kind: 'repair', cause: 'old', at: now - 9 * H },
      { id: 4, spot: 'pv2', account: 'power', kind: 'clean', cause: 'dust', at: now - 9 * H },
      { id: 5, spot: 'pv5', account: 'power', kind: 'snow', cause: 'snow', at: now - 20 * H },
      { id: 6, spot: 'wt2', account: 'power', kind: 'inspect', cause: 'check', at: now - 30 * H },
      { id: 7, spot: 'bn_park', account: 'wood', kind: 'repair', cause: 'old', at: now - 26 * H, done: now - 22 * H, by: 'c2', wage: 2 },
    ];
    const ledger = [{ account: 'village', day: day(6), kind: 'seed', amount: 60 }, { account: 'wood', day: day(6), kind: 'seed', amount: 30 }, { account: 'power', day: day(6), kind: 'seed', amount: 30 }, { account: 'air', day: day(0), kind: 'seed', amount: 30 }];
    const days = [];
    const made = [148, 62, 171, 39, 120, 155];
    let bat = 100;
    made.forEach((m, i) => {
      const k = 6 - i, used = Math.min(100, m + bat);
      bat = Math.min(200, m + bat - used);
      days.push({ day: day(k), solar: m - 4, wind: 4, made: m, demand: 100, used, battery: bat, short: used < 100 });
      ledger.push({ account: 'village', day: day(k), kind: 'power', amount: -used / 20, qty: used }, { account: 'power', day: day(k), kind: 'power', amount: used / 20, qty: used });
    });
    ledger.push({ account: 'wood', day: day(1), kind: 'wage', amount: -2, item: 'bn_park', child: 'c2' }, { account: 'village', day: day(1), kind: 'fee', amount: -3, item: 'bn_park' }, { account: 'wood', day: day(1), kind: 'fee', amount: 3, item: 'bn_park' });
    this.db.works = { breaks, ledger, days, battery: bat, nextId: 8, start: now - 6 * D };
    this.firmsDemo(this.db.works);
    this.bakeDemo(this.db.works);
    this.exportDemo(this.db.works);
    this.oilDemo(this.db.works);
    this.stepsDemo(this.db.works);
    return this.db.works;
  }
  // 새 회사 셋 (서버 sql/2026-12-08-firms.sql과 같다): 처음 밑천 30개씩과 예시 일감. 예전 체험판 기록에도 한 번 더한다
  firmsDemo(W) {
    if (W.firms) return W;
    const now = Date.now(), H = 3600000, td = iso(new Date());
    for (const a of ['car', 'build', 'ship']) W.ledger.push({ account: a, day: td, kind: 'seed', amount: 30 });
    W.breaks.push(
      { id: W.nextId++, spot: 'rd4', account: 'build', kind: 'pave', cause: 'rain', at: now - 5 * H },
      { id: W.nextId++, spot: 'cf1', account: 'car', kind: 'assemble', cause: 'order', at: now - 2 * H },
      { id: W.nextId++, spot: 'sb_ship', account: 'ship', kind: 'scrape', cause: 'barnacle', at: now - 12 * H },
      { id: W.nextId++, spot: 'sb_boat', account: 'ship', kind: 'boatfix', cause: 'wind', at: now - 7 * H });
    W.firms = true;
    return W;
  }
  // 일 세 단계 (서버 sql/2026-12-08-job-steps.sql과 같다): 예전 기록은 마지막 단계를 한 것으로 남긴다. 체험판 예시 친구가 몇 단계를 해 둔다
  stepsDemo(W) {
    if (W.stepsV) return W;
    W.steps = W.breaks.filter((b) => b.by).map((b) => ({ break: b.id, step: 2, child: b.by, wage: b.wage || 0, at: b.done }));
    for (const b of W.breaks) { b.steps = 3; b.step = b.done ? 3 : 0; }
    const ex = (sp, who, n) => { const b = W.breaks.find((x) => x.spot === sp && !x.done); if (!b) return; for (let i = 0; i < n; i++) W.steps.push({ break: b.id, step: i, child: who[i], wage: 2, at: Date.now() - (n - i) * 600000 }); b.step = n; };
    ex('rd4', ['c2'], 1); ex('wf1', ['c3', 'c2'], 2); ex('bn_field', ['c3'], 1);
    W.stepsV = true;
    return W;
  }
  stepCrew(W, id) {
    const nameOf = (c) => (this.db.children.find((x) => x.id === c) || {}).village_name || '친구';
    return (W.steps || []).filter((x) => x.break === id).sort((p, q) => p.step - q.step).map((x) => nameOf(x.child));
  }
  // 다른 나라 수출 주문 (서버 sql/2026-12-08-exports.sql과 같다): 체험판에는 네 가지 주문을 하나씩 넣어 둔다
  exportItem(product) {
    const w = this.worksConf().wage * 3; // 수출 대금 = 재료 값 + 세 단계 품삯 + 회사 몫
    return { car: { account: 'car', kind: 'assemble', price: 3 + w + 4, stuff: 3, spots: ['cf1', 'cf2'] }, ship: { account: 'ship', kind: 'shipbuild', price: 5 + w + 8, stuff: 5, spots: ['sb_new'] },
      furniture: { account: 'wood', kind: 'furniture', price: 2 + w + 2, stuff: 2, spots: ['wf1', 'wf2', 'wf3'] }, bread: { account: 'bake', kind: 'bakeorder', price: 1 + w + 2, stuff: 1, spots: ['bk1', 'bk2', 'bk3'] },
      fuel: { account: 'oil', kind: 'refine', price: 2 + w + 3, stuff: 2, spots: ['oi2', 'oi3'] } }[product];
  }
  exportPlace(W, e) {
    if (e.closed) return;
    const it = this.exportItem(e.product);
    let have = W.breaks.filter((b) => b.export === e.id).length;
    for (const sp of it.spots) {
      if (have >= e.need) break;
      if (W.breaks.some((b) => b.spot === sp && !b.done)) continue;
      W.breaks.push({ id: W.nextId++, spot: sp, account: e.account, kind: it.kind, cause: 'export', at: Date.now(), export: e.id, step: 0, steps: 3 });
      have++;
    }
  }
  exportFill(W) {
    const now = Date.now();
    for (const e of W.exports || []) if (!e.closed && e.due <= now) { // 기한이 지나면 남은 것은 취소
      for (const b of W.breaks) if (b.export === e.id && !b.done) Object.assign(b, { done: now, auto: 'late' });
      Object.assign(e, { closed: now, result: 'late' });
    }
    for (const e of W.exports || []) this.exportPlace(W, e);
  }
  exportDemo(W) {
    if (W.exports) return W;
    const due = new Date(); for (let k = 0; k < 2; k++) { due.setDate(due.getDate() + 1); if (due.getDay() === 0) due.setDate(due.getDate() + 1); } due.setHours(23, 0, 0, 0); // 이틀 뒤 (주일은 세지 않는다)
    W.exports = [['눈꽃 나라', 'car', 3], ['해바라기 나라', 'furniture', 2], ['파도 나라', 'bread', 2], ['무지개섬 나라', 'ship', 1]].map(([country, product, need], i) => {
      const it = this.exportItem(product);
      return { id: i + 1, country, product, account: it.account, need, price: it.price, stuff: it.stuff, at: Date.now() - (i + 1) * 1800000, due: due.getTime(), closed: null, result: null };
    });
    for (const e of W.exports) this.exportPlace(W, e);
    return W;
  }
  exportsJson(W) {
    const nameOf = (id) => (this.db.children.find((x) => x.id === id) || {}).village_name || null;
    return (W.exports || []).filter((e) => !e.closed || Date.now() - e.closed < 86400000).slice().reverse().map((e) => {
      const B = W.breaks.filter((b) => b.export === e.id);
      const ids = new Set(B.map((b) => b.id));
      return { ...e, done: B.filter((b) => b.by).length, placed: B.length, makers: [...new Set((W.steps || []).filter((x) => ids.has(x.break)).map((x) => nameOf(x.child)).filter(Boolean))] };
    });
  }
  // 진숲 빵집 (서버 sql/2026-12-08-bakery.sql과 같다): 처음 밑천 30개. 예전 체험판 기록에도 한 번 더한다
  bakeDemo(W) {
    if (W.bake) return W;
    W.ledger.push({ account: 'bake', day: iso(new Date()), kind: 'seed', amount: 30 });
    W.bake = true;
    return W;
  }
  // 진숲 정유 (서버 sql/2026-12-25-oil.sql과 같다): 밑천 30개, 원유 한 통, 연료 수출 주문 하나. 예전 체험판 기록에도 한 번 더한다
  oilDemo(W) {
    if (W.oil) return W;
    W.ledger.push({ account: 'oil', day: iso(new Date()), kind: 'seed', amount: 30 });
    W.breaks.push({ id: W.nextId++, spot: 'oi1', account: 'oil', kind: 'refine', cause: 'crude', at: Date.now() - 4 * 3600000, step: 0, steps: 3 });
    const it = this.exportItem('fuel'), due = Math.max(...(W.exports || []).map((e) => e.due), Date.now() + 2 * 86400000);
    W.exports.push({ id: Math.max(0, ...W.exports.map((e) => e.id)) + 1, country: '구름다리 나라', product: 'fuel', account: 'oil', need: 2, price: it.price, stuff: it.stuff, at: Date.now() - 900000, due, closed: null, result: null });
    this.exportPlace(W, W.exports[W.exports.length - 1]);
    W.fuel = 12;
    W.oil = true;
    return W;
  }
  fuelConf() {
    const v = this.villageConf();
    return { on: v.fuel_on !== 0, price: [1, 2, 3].includes(v.fuel_price) ? v.fuel_price : 1, cap: 6000, per: 3000, batch: 12, low: 5, max: 99, crude: 1, buyin: 0.5, stock: this.worksDb().fuel || 0 };
  }
  fuelOf(me) { // 체험판에서는 주유소를 바로 써 볼 수 있게 처음 기름을 3분의 1만 담아 둔다 (서버는 가득)
    this.db.fuel = this.db.fuel || {};
    return this.db.fuel[me] || (this.db.fuel[me] = { m: 2000, at: Date.now(), bought: 0 });
  }
  fuelJson(me) { return { ...this.fuelConf(), m: Math.round(this.fuelOf(me).m * 10) / 10, fruits: this.child(me).fruits }; }
  kids_fuel({ p_token, p_m = 0 }) {
    const me = this.session(p_token, 'child'), F = this.fuelOf(me), m = Math.max(0, p_m || 0);
    if (m > 0 && this.fuelConf().on) { F.m = Math.max(0, F.m - Math.min(m, ((Date.now() - F.at) / 1000) * 16 + 200)); F.at = Date.now(); }
    return this.fuelJson(me);
  }
  kids_fuel_buy({ p_token, p_n }) {
    const me = this.session(p_token, 'child'), F = this.fuelOf(me), c = this.fuelConf(), W = this.worksDb(), td = iso(new Date());
    if (!c.on) fail('FUEL_OFF');
    if (!Number.isInteger(p_n) || p_n < 1 || p_n > 4) fail('BAD_ITEM');
    if (F.m >= c.cap * 0.97) fail('TANK_FULL');
    const n = Math.min(p_n, Math.ceil((c.cap - F.m) / c.per)), price = n * c.price, ch = this.child(me);
    if (ch.fruits < price) fail('NO_FRUIT');
    ch.fruits -= price;
    F.m = Math.min(c.cap, F.m + n * c.per); F.at = Date.now(); F.bought += n;
    const tax = (price * this.worksConf().tax) / 100;
    if (tax > 0) W.ledger.push({ account: 'village', day: td, kind: 'tax', amount: tax, item: 'fuel', child: me });
    W.ledger.push({ account: 'oil', day: td, kind: 'sale', amount: Math.round((price - tax) * 100) / 100, qty: n, item: 'fuel', child: me });
    const short = Math.max(0, n - (W.fuel || 0));
    W.fuel = Math.max(0, (W.fuel || 0) - n);
    if (short > 0) W.ledger.push({ account: 'oil', day: td, kind: 'stuff', amount: -c.buyin * short, qty: short, item: 'fuel' });
    if (W.fuel < c.low && !W.breaks.some((b) => b.account === 'oil' && !b.done && !b.export)) {
      const sp = ['oi1', 'oi2', 'oi3'].find((q) => !W.breaks.some((b) => b.spot === q && !b.done));
      if (sp) W.breaks.push({ id: W.nextId++, spot: sp, account: 'oil', kind: 'refine', cause: 'low', at: Date.now(), step: 0, steps: 3 });
    }
    return { ...this.fuelJson(me), bought: n, paid: price };
  }
  kids_t_fuel_set({ p_token, p_on = null, p_price = null }) {
    this.session(p_token, 'teacher');
    if ((p_on != null && ![0, 1].includes(p_on)) || (p_price != null && ![1, 2, 3].includes(p_price))) fail('BAD_WORKS');
    const v = this.villageConf();
    if (p_on != null) v.fuel_on = p_on;
    if (p_price != null) v.fuel_price = p_price;
    return this.kids_t_works({ p_token });
  }
  // ---------- 진숲 장터와 내 가게 (서버 sql/2026-12-25-store.sql과 같다) ----------
  storeConf() { const v = this.villageConf(); return { ...STORE_CONF, on: v.store_on !== 0, cap: Number.isInteger(v.store_cap) ? v.store_cap : 10 }; }
  storeDb() { // 체험판에는 예시 친구 가게 둘이 있다
    if (this.db.stores) return this.db.stores;
    const h0 = Math.floor(Date.now() / 3600000) * 3600000;
    const mk = (child, lot, kind, level, look, items, own, stock) => ({ child, lot, kind, level, look, items, own, stock, till: 3, day: iso(new Date()), day_sum: 3, tick: h0, total: 41, spent: [0, 60, 120, 230][level], wk0: 27, log: [{ n: 1, good: Object.keys(stock)[0], price: STORE_GOODS[Object.keys(stock)[0]].price, who: ['여행 온 가족', '봄이'][lot % 2], at: Date.now() - 1500000 }] });
    this.db.stores = [
      mk('c2', 3, 'juice', 2, { w: 2, f: 2, c: 4 }, [{ k: 'sf_fridge', x: 0, y: 0, r: 0 }, { k: 'sf_shelf', x: 2, y: 0, r: 0 }, { k: 'sd_tree', x: 5, y: 0, r: 0 }, { k: 'sd_rug', x: 1, y: 2, r: 0 }, { k: 'sd_table', x: 1, y: 2, r: 0 }, { k: 'sf_counter', x: 4, y: 3, r: 0 }, { k: 'sd_menu', x: 0, y: 4, r: 0 }], {}, { j_strawb: 7, j_tomato: 5, j_carrot: 4 }),
      mk('c3', 10, 'flower', 3, { w: 3, f: 3, c: 7 }, [{ k: 'sf_shelf', x: 0, y: 0, r: 0 }, { k: 'sf_cart', x: 3, y: 0, r: 0 }, { k: 'sf_shelf', x: 6, y: 0, r: 0 }, { k: 'sd_fount', x: 0, y: 3, r: 0 }, { k: 'sd_mat', x: 3, y: 3, r: 0 }, { k: 'sf_table', x: 3, y: 3, r: 0 }, { k: 'sd_balloon', x: 7, y: 5, r: 0 }, { k: 'sf_counter', x: 5, y: 5, r: 0 }, { k: 'sd_lamp', x: 7, y: 2, r: 0 }], {}, { f_rose: 6, f_sun: 5, f_tulip: 8, f_cosmos: 5 }),
    ].filter((s) => this.db.children.some((c) => c.id === s.child));
    return this.db.stores;
  }
  storePts(s) { return s.items.reduce((a, e) => a + STORE_FIX[e.k].pts, 0) + (s.look.w >= 2 ? 3 : 0) + (s.look.f >= 2 ? 3 : 0); }
  storeVisits(s) { return 3 + s.level + Math.min(4, Math.floor(this.storePts(s) / 12)) + Math.min(3, Object.values(s.stock).filter((n) => n > 0).length); }
  // 10분 칸마다 저절로 온 손님 (서버 sql/2026-12-25-store-npc.sql과 같은 규칙. 아이와 때로 정해진다)
  storeRoll(s, h) { let n = 2166136261; for (const ch of `store10:${s.child}:${h}`) n = Math.imul(n ^ ch.codePointAt(0), 16777619) >>> 0; n ^= n >>> 15; return Math.imul(n, 2246822519) >>> 1; }
  storeWhen(s, h) { return h + (Math.floor(this.storeRoll(s, h) / 13) % 590) * 1000; }
  storeWho(r) { const w = Object.keys(STORE_FACE); return w[Math.floor(r / 6000) % w.length]; }
  storeOpenAt(h) { const c = this.storeConf(), d = new Date(h); return c.on && d.getHours() >= c.open && d.getHours() < c.close; }
  storeTick(s) {
    const H = 600000, slot = Math.floor(Date.now() / H) * H, to = Date.now() >= this.storeWhen(s, slot) ? slot + H : slot;
    for (let h = Math.max(s.tick, to - 1440 * H); h < to; h += H) {
      const day = iso(new Date(h)), r = this.storeRoll(s, h);
      if (s.day !== day) { s.day = day; s.day_sum = 0; }
      if (this.storeOpenAt(h) && r % 6000 < this.storeVisits(s) * 100) this.storeSell(s, this.storeWho(r), this.storeWhen(s, h));
    }
    s.tick = Math.max(s.tick, to);
  }
  storeNext(s) {
    const H = 600000, slot = Math.floor(Date.now() / H) * H, P = Object.keys(s.stock).filter((g) => s.stock[g] > 0).map((g) => STORE_GOODS[g].price);
    if (!P.length) return null;
    for (const h of [slot, slot + H]) {
      if (h < s.tick || !this.storeOpenAt(h) || this.storeConf().cap - (s.day === iso(new Date(h)) ? s.day_sum : 0) < Math.min(...P)) continue;
      const r = this.storeRoll(s, h);
      if (r % 6000 < this.storeVisits(s) * 100) return { w: this.storeWho(r), t: this.storeWhen(s, h) };
    }
    return null;
  }
  storeN() { this.db.storeNo = (this.db.storeNo || 1) + 1; return this.db.storeNo; }
  // 주인을 기다리는 손님 (서버 kids__store_guest와 같은 규칙. 날과 차례로 정해져 새로 고쳐도 같다)
  storeGuest(s) {
    const c = this.storeConf(), td = iso(new Date()), i = s.serve_day === td ? s.serve_n || 0 : 0, left0 = c.cap - (s.day === td ? s.day_sum : 0);
    if (!c.on || i >= c.serve[s.level - 1]) return null;
    const hash = (t) => { let n = 2166136261; for (const ch of t) n = Math.imul(n ^ ch.codePointAt(0), 16777619) >>> 0; return n; }, r = hash(`guest:${s.child}:${td}:${i}`), P = (g) => STORE_GOODS[g].price;
    const can = (left, not) => Object.keys(s.stock).filter((g) => s.stock[g] > 0 && g !== not && P(g) <= left).sort((x, y) => hash(`${x}:g${r}`) - hash(`${y}:g${r}`));
    const a = can(left0)[0];
    if (!a) return null;
    const n = Math.min(1 + (r % 2), s.stock[a], Math.floor(left0 / P(a))), want = [{ good: a, n }];
    let sum = n * P(a);
    if (Math.floor(r / 2) % 5 < 2) { const b = can(left0 - sum, a)[0]; if (b) { want.push({ good: b, n: 1 }); sum += P(b); } }
    const who = Object.keys(STORE_FACE);
    return { i, who: who[(hash(`who:${s.child}:${td}`) + i * 5) % who.length], // 같은 날에는 손님이 겹치지 않는다
      want, sum, pay: Math.floor(r / 11) % 4 === 0 ? sum : sum <= 5 ? 5 : 10 };
  }
  storeSell(s, who, at, buyer = null) {
    const c = this.storeConf(), L = Object.keys(s.stock).filter((g) => s.stock[g] > 0 && s.day_sum + STORE_GOODS[g].price <= c.cap);
    if (!L.length) return null;
    const g = L[Math.floor(Math.random() * L.length)], p = STORE_GOODS[g].price;
    s.stock[g]--; s.till += p; s.day_sum += p; s.total += p; s.log.unshift({ n: this.storeN(), good: g, price: p, who, kid: !!buyer, at }); s.log = s.log.slice(0, 12);
    this.worksDb().ledger.push({ account: 'village', day: iso(new Date(at)), kind: 'tax', amount: (p * this.worksConf().tax) / 100, item: 'store' });
    return g;
  }
  storeJson(me) {
    const c = this.storeConf(), td = iso(new Date()), S = this.storeDb(), nameOf = (id) => (this.db.children.find((x) => x.id === id) || {}).village_name || '친구', m = S.find((s) => s.child === me);
    return { conf: c, now: Date.now(), sunday: false, fruits: this.child(me).fruits, crops: this.cropsOf(me),
      stores: S.map((s) => ({ lot: s.lot, id: s.child, name: nameOf(s.child), kind: s.kind, level: s.level, look: { ...s.look }, items: s.items.map((e) => ({ ...e })), stock: Object.fromEntries(Object.entries(s.stock).filter(([, n]) => n > 0)), full: s.day === td && s.day_sum >= c.cap, next: this.storeNext(s), sold: s.log.filter((l) => !l.kid && iso(new Date(l.at)) === td).slice(0, 4).map((l) => ({ n: l.n || 1, w: l.who, g: l.good, p: l.price, t: l.at })) })).sort((a, b) => a.lot - b.lot),
      dex: [...new Set((this.db.storeBuys || []).filter((b) => b.me === me && b.good).map((b) => b.good))],
      mine: m ? { lot: m.lot, own: { ...m.own }, till: m.till, today: m.day === td ? m.day_sum : 0, total: m.total, spent: m.spent, back: Math.floor((m.spent * c.back) / 100), served: m.serve_day === td ? m.serve_n || 0 : 0, guest: this.storeGuest(m), pts: this.storePts(m), visits: this.storeVisits(m), log: m.log.map((l) => ({ ...l })) } : null };
  }
  storeOf(p_token) { const me = this.session(p_token, 'child'), s = this.storeDb().find((x) => x.child === me); if (!s) fail('NO_STORE'); this.storeTick(s); return { me, s, ch: this.child(me), c: this.storeConf() }; }
  pay(ch, n) { if (ch.fruits < n) fail('NO_FRUIT'); ch.fruits -= n; }
  kids_stores({ p_token }) { const me = this.session(p_token, 'child'); this.storeDb().forEach((s) => this.storeTick(s)); return this.storeJson(me); }
  kids_store_open({ p_token, p_lot, p_kind }) {
    const me = this.session(p_token, 'child'), S = this.storeDb(), c = this.storeConf();
    if (!c.on) fail('STORE_OFF');
    if (!(p_lot >= 1 && p_lot <= 24) || !['veg', 'juice', 'snack', 'flower', 'craft'].includes(p_kind)) fail('BAD_ITEM');
    if (S.some((s) => s.child === me)) fail('STORE_HAVE');
    if (S.some((s) => s.lot === p_lot)) fail('LOT_TAKEN');
    this.pay(this.child(me), c.cost[0]);
    S.push({ child: me, lot: p_lot, kind: p_kind, level: 1, look: { w: 0, f: 0, c: 0 }, own: { sf_counter: 1, sf_crate: 1 }, items: [{ k: 'sf_crate', x: 0, y: 0, r: 0 }, { k: 'sf_counter', x: 2, y: 1, r: 0 }], stock: {}, till: 0, day: iso(new Date()), day_sum: 0, tick: Math.floor(Date.now() / 600000) * 600000, total: 0, spent: c.cost[0], log: [], ...((this.db.storeDay || {})[me] || {}) });
    return this.storeJson(me);
  }
  // 손님맞이와 되팔기 (서버 sql/2026-12-25-store-guests.sql과 같다)
  kids_store_serve({ p_token, p_i, p_want }) {
    const { me, s } = this.storeOf(p_token), g = this.storeGuest(s), td = iso(new Date());
    if (!g) fail('NO_GUEST');
    if (g.i !== p_i || JSON.stringify(g.want) !== JSON.stringify((p_want || []).map((x) => ({ good: x.good, n: x.n })))) fail('GUEST_CHANGED');
    if (s.day !== td) { s.day = td; s.day_sum = 0; }
    const td0 = Date.now();
    for (const x of g.want) { s.stock[x.good] -= x.n; for (let k = 0; k < x.n; k++) s.log.unshift({ n: this.storeN(), good: x.good, price: STORE_GOODS[x.good].price, who: g.who, kid: false, at: td0 }); }
    s.log = s.log.slice(0, 12); s.till += g.sum; s.day_sum += g.sum; s.total += g.sum; s.serve_day = td; s.serve_n = p_i + 1;
    this.worksDb().ledger.push({ account: 'village', day: td, kind: 'tax', amount: (g.sum * this.worksConf().tax) / 100, item: 'store' });
    return { ...this.storeJson(me), sold: g.sum, who: g.who };
  }
  kids_store_close({ p_token }) {
    const { me, s, ch, c } = this.storeOf(p_token), back = Math.floor((s.spent * c.back) / 100), till = s.till;
    ch.fruits += back + till;
    (this.db.storeDay || (this.db.storeDay = {}))[me] = { day: s.day, day_sum: s.day_sum, serve_day: s.serve_day, serve_n: s.serve_n || 0 }; // 다시 차려도 오늘 한도는 이어진다
    this.db.stores = this.storeDb().filter((x) => x !== s);
    return { ...this.storeJson(me), back, till };
  }
  kids_store_up({ p_token }) { const { me, s, ch, c } = this.storeOf(p_token); if (s.level >= 3) fail('STORE_MAX'); this.pay(ch, c.cost[s.level]); s.spent += c.cost[s.level]; s.level++; return this.storeJson(me); }
  kids_store_kind({ p_token, p_kind }) { const { me, s, ch, c } = this.storeOf(p_token); if (s.kind !== p_kind) { if (Object.values(s.stock).some((n) => n > 0)) fail('STOCK_LEFT'); this.pay(ch, c.rekind); s.spent += c.rekind; s.kind = p_kind; s.stock = {}; } return this.storeJson(me); }
  kids_store_mat({ p_token, p_good, p_n }) { const { me, s, ch } = this.storeOf(p_token), g = STORE_GOODS[p_good]; if (!g || g.kind !== s.kind || !(p_n >= 1 && p_n <= 10)) fail('BAD_ITEM'); this.pay(ch, p_n); const got = p_n * HARVEST[g.crop].sell; this.addCrop(me, g.crop, got); return { ...this.storeJson(me), got, crop: g.crop }; }
  kids_store_make({ p_token, p_good }) {
    const { me, s, c } = this.storeOf(p_token), g = STORE_GOODS[p_good], crops = this.cropsOf(me);
    if (!c.on) fail('STORE_OFF');
    if (!g || g.kind !== s.kind) fail('BAD_ITEM');
    if (g.n > c.kinds[s.level - 1]) fail('NEED_LEVEL');
    if (Object.values(s.stock).reduce((a, n) => a + n, 0) + c.batch > c.room[s.level - 1]) fail('SHELF_FULL');
    if ((crops[g.crop] || 0) < g.need) fail('NO_CROP');
    this.addCrop(me, g.crop, -g.need);
    s.stock[p_good] = (s.stock[p_good] || 0) + c.batch;
    return { ...this.storeJson(me), made: c.batch, good: p_good };
  }
  kids_store_take({ p_token }) { const { me, s, ch } = this.storeOf(p_token), n = s.till; ch.fruits += n; s.till = 0; return { ...this.storeJson(me), took: n }; }
  kids_store_fix({ p_token, p_fix }) {
    const { me, s, ch, c } = this.storeOf(p_token), f = STORE_FIX[p_fix], have = s.own[p_fix] || 0;
    if (/^[wf][2-7]$/.test(p_fix || '')) { if (have) fail('HAVE_ITEM'); this.pay(ch, c.paper); s.spent += c.paper; } else { if (!f) fail('BAD_ITEM'); if (f.lv > s.level) fail('NEED_LEVEL'); if (have >= 6) fail('HAVE_MAX'); this.pay(ch, f.price); s.spent += f.price; }
    s.own[p_fix] = have + 1;
    return { ...this.storeJson(me), bought: p_fix };
  }
  kids_store_save({ p_token, p_look, p_items }) {
    const { me, s } = this.storeOf(p_token), out = [], used = {}, ok = (x) => Number.isInteger(x) && x >= 0 && x <= 7;
    if (!Array.isArray(p_items) || p_items.length > 40 || !p_look || !ok(p_look.w) || !ok(p_look.f) || !ok(p_look.c) || (p_look.w >= 2 && !s.own['w' + p_look.w]) || (p_look.f >= 2 && !s.own['f' + p_look.f])) fail('BAD_LAYOUT');
    for (const e of p_items) { used[e.k] = (used[e.k] || 0) + 1; if (!STORE_FIX[e.k] || used[e.k] > (s.own[e.k] || 0) || !storeCanPlace(out, s.level, e)) fail('BAD_LAYOUT'); out.push({ k: e.k, x: e.x, y: e.y, r: e.r || 0 }); }
    s.look = { w: p_look.w, f: p_look.f, c: p_look.c }; s.items = out;
    return this.storeJson(me);
  }
  kids_store_buy({ p_token, p_owner, p_good }) {
    const me = this.session(p_token, 'child'), s = this.storeDb().find((x) => x.child === p_owner), c = this.storeConf(), g = STORE_GOODS[p_good], td = iso(new Date());
    if (!c.on) fail('STORE_OFF');
    if (!s) fail('NO_STORE');
    if (p_owner === me || !g) fail('BAD_ITEM');
    this.storeTick(s);
    if (s.day !== td) { s.day = td; s.day_sum = 0; }
    if (!(s.stock[p_good] > 0)) fail('SOLD_OUT');
    if (s.day_sum + g.price > c.cap) fail('STORE_FULL');
    const B = this.db.storeBuys || (this.db.storeBuys = []);
    if (B.filter((b) => b.me === me && b.owner === p_owner && b.day === td).length >= c.friend_day) fail('STORE_DAY');
    this.pay(this.child(me), g.price);
    B.push({ me, owner: p_owner, day: td, good: p_good });
    s.stock[p_good]--; s.till += g.price; s.day_sum += g.price; s.total += g.price;
    s.log.unshift({ n: this.storeN(), good: p_good, price: g.price, who: this.child(me).village_name, kid: true, at: Date.now() }); s.log = s.log.slice(0, 12);
    if (!g.eat) { const I = this.db.items || (this.db.items = {}), bag = I[me] || (I[me] = {}); bag['h_' + p_good] = (bag['h_' + p_good] || 0) + 1; } // 꽃과 소품은 집 꾸미기 물건으로 남는다
    return { ...this.storeJson(me), bought: p_good, price: g.price, full: g.eat ? this.hungerAdd(me, g.eat) : null, owner: p_owner, item: g.eat ? null : 'h_' + p_good };
  }
  kids_t_store({ p_token }) {
    this.session(p_token, 'teacher');
    const td = iso(new Date());
    return { conf: this.storeConf(), stores: this.storeDb().map((s) => { this.storeTick(s); return { name: (this.db.children.find((x) => x.id === s.child) || {}).village_name, lot: s.lot, kind: s.kind, level: s.level, spent: s.spent, total: s.total, till: s.till, today: s.day === td ? s.day_sum : 0, week: Math.min(s.total, (s.wk0 || 0) + s.log.reduce((a, l) => a + l.price, 0)), stock: Object.values(s.stock).reduce((a, n) => a + n, 0), pts: this.storePts(s) }; }) };
  }
  kids_t_store_set({ p_token, p_on = null, p_cap = null }) {
    this.session(p_token, 'teacher');
    if ((p_on != null && ![0, 1].includes(p_on)) || (p_cap != null && !(p_cap >= 0 && p_cap <= 50))) fail('BAD_WORKS');
    const v = this.villageConf();
    if (p_on != null) v.store_on = p_on;
    if (p_cap != null) v.store_cap = p_cap;
    return this.kids_t_store({ p_token });
  }
  // 상점에서 산 것의 세금과 목공소 매출 (서버의 kids_shop_log 트리거와 같다)
  worksLedger() {
    const W = this.worksDb(), c = this.worksConf(), out = W.ledger.slice();
    const WOOD = ['h_bed', 'h_desk', 'h_chair', 'h_shelf', 'h_table', 'h_toys', 'h_bunk', 'h_drawer', 'h_dresser', 'h_coffee', 'h_rocking', 'h_dtable', 'h_cupboard', 'y_bench', 'y_swing', 'y_birdhouse', 'y_picnic', 'y_doghouse', 'y_hutch', 'h_xcrib'];
    for (const l of this.db.shopLog || []) {
      const t = Date.parse(l.at);
      if (!(t >= W.start) || !(l.price > 0)) continue;
      const d = iso(new Date(t)), tax = Math.round(l.price * c.tax) / 100;
      if (tax > 0) out.push({ account: 'village', day: d, kind: 'tax', amount: tax, item: l.item });
      const firm = WOOD.includes(l.item) ? 'wood' : /^(vh|vp)_/.test(l.item) ? 'car' : /^(hs|home)_/.test(l.item) ? 'build' : null; // 목공소, 진숲 자동차, 진숲 건설 매출
      if (firm) out.push({ account: firm, day: d, kind: 'sale', amount: Math.round((l.price - tax) * 100) / 100, item: l.item });
    }
    return out;
  }
  worksJson(me) {
    const W = this.worksDb(), c = this.worksConf(), now = Date.now(), td = iso(new Date());
    this.exportFill(W);
    const L = this.worksLedger();
    const r2 = (x) => Math.round(x * 100) / 100, wk = iso(new Date(now - 7 * 86400000));
    const nameOf = (id) => (this.db.children.find((x) => x.id === id) || {}).village_name || null;
    const accounts = ['village', 'wood', 'power', 'air', 'car', 'build', 'ship', 'bake', 'oil'].map((a) => {
      const rows = L.filter((x) => x.account === a), by = {};
      for (const x of rows) if (x.day > wk) { const o = by[x.day] || (by[x.day] = { day: x.day, in: 0, out: 0, give: 0 }); if (x.amount > 0 && x.kind !== 'seed') o.in += x.amount; else if (x.amount < 0 && x.kind !== 'give') o.out -= x.amount; if (x.kind === 'give') o.give -= x.amount; }
      const today = {};
      for (const x of rows) if (x.day === td) today[x.kind] = r2((today[x.kind] || 0) + x.amount);
      return { id: a, cash: r2(rows.reduce((s, x) => s + x.amount, 0)), days: Object.values(by).sort((p, q) => (p.day < q.day ? -1 : 1)).map((o) => ({ ...o, in: r2(o.in), out: r2(o.out), give: r2(o.give) })), today };
    });
    const doneToday = W.breaks.filter((b) => b.done && iso(new Date(b.done)) === td);
    return {
      now, today: td, sunday: false, conf: c, accounts,
      jobs: W.breaks.filter((b) => !b.done).sort((p, q) => p.at - q.at).map((b) => ({ id: b.id, spot: b.spot, kind: b.kind, cause: b.cause, account: b.account, export: b.export || null, at: b.at,
        step: b.step || 0, steps: b.steps || 3, crew: this.stepCrew(W, b.id), me: !!me && (W.steps || []).some((x) => x.break === b.id && x.child === me) })),
      done: doneToday.sort((p, q) => q.done - p.done).map((b) => ({ spot: b.spot, kind: b.kind, by: b.by ? nameOf(b.by) : null, auto: b.auto || null, export: b.export || null, at: b.done, crew: this.stepCrew(W, b.id) })),
      exports: this.exportsJson(W),
      fuel: this.fuelConf(),
      mine: me ? (W.steps || []).filter((x) => x.child === me && iso(new Date(x.at)) === td).length : 0,
      power: { battery: W.battery, today: { solar: 0, wind: 0, hours: 0 }, days: W.days.slice(-7) },
      weather: null,
      fruits: me ? this.child(me).fruits : null,
    };
  }
  kids_works({ p_token }) { const me = this.session(p_token, 'child'); this.careerSupply(me); return { ...this.worksJson(me), career: this.careerMini(me) }; }
  // ---------- 진숲 직업학교 (서버 sql/2026-12-25-career.sql과 같은 규칙) ----------
  careerConf() { const v = this.villageConf(), n = (x, d, hi) => (Number.isInteger(x) && x >= 0 && x <= hi ? x : d); return { on: v.career_on !== 0, fee: n(v.career_fee, 10, 50), bonus: n(v.career_bonus, 1, 3), levels: [8, 25] }; }
  careerDb() {
    if (!this.db.careers) { // 예시: 마을에 벌써 직업을 가진 친구 둘
      this.db.careers = {};
      for (const [id, job, n] of [['c2', 'bake', 9], ['c3', 'wood', 3]]) { const c = this.db.children.find((x) => x.id === id); if (c && c.avatar) { this.db.careers[id] = { job, certs: { [job]: { at: iso(new Date(Date.now() - 6 * 86400000)), n } }, course: null, step: 0, step_on: null, set_on: null }; c.avatar = { ...c.avatar, job }; } }
    }
    return this.db.careers;
  }
  careerOf(me) { const D = this.careerDb(); return D[me] || (D[me] = { job: null, certs: {}, course: null, step: 0, step_on: null, set_on: null }); }
  careerMini(me) { const k = this.careerOf(me), c = this.careerConf(); return k.job ? { job: k.job, bonus: c.on && c.bonus ? c.bonus + this.careerLv(me, k.job) : 0 } : {}; }
  careerLv(me, job) { return levelOf(((this.careerOf(me).certs || {})[job] || {}).n || 0); }
  careerAvatar(me, job, work) { const c = this.child(me); if (!c.avatar) return; const { job: _j, work: _w, jl: _l, ...rest } = c.avatar; c.avatar = job ? { ...rest, job, ...(work ? { work: 1 } : {}), ...(this.careerLv(me, job) === 2 ? { jl: 2 } : {}) } : rest; }
  careerJson(me) {
    const k = this.careerOf(me), td = iso(new Date()), c = this.child(me);
    return { conf: this.careerConf(), now: Date.now(), sunday: false, fruits: c.fruits, work: !!(c.avatar && c.avatar.work), craft: this.craftJson(me), bonus: this.careerMini(me).bonus || 0, job: k.job, certs: JSON.parse(JSON.stringify(k.certs)), course: k.course, step: k.step,
      today: !!k.course && k.step_on === td, set_today: k.set_on === td, folks: Object.entries(this.careerDb()).filter(([id, x]) => id !== me && x.job).map(([id, x]) => ({ name: (this.db.children.find((q) => q.id === id) || {}).village_name, job: x.job })).filter((f) => f.name) };
  }
  // 직업을 가진 아이가 할 일이 없으면 하나 만든다 (서버는 아침 6시에 한 번)
  careerSupply(me) {
    const k = this.careerOf(me), W = this.worksDb();
    if (!k.job) return;
    if (W.breaks.some((b) => b.account === k.job && !b.done && !(W.steps || []).some((x) => x.break === b.id && x.child === me))) return;
    const S = { wood: ['repair', 'old', ['bn_pool', 'bn_park', 'bn_nbr', 'bn_board', 'bn_race', 'bn_cave', 'bn_home']], power: ['clean', 'dust', ['pv1', 'pv2', 'pv3', 'pv4', 'pv5', 'pv6']], build: ['pave', 'old', ['rd1', 'rd2', 'rd3', 'rd4', 'rd5', 'rd6']], ship: ['scrape', 'barnacle', ['sb_boat', 'sb_ship']], oil: ['refine', 'crude', ['oi1', 'oi2', 'oi3']] }[k.job];
    if (S) { const sp = S[2].find((x) => !W.breaks.some((b) => b.spot === x && !b.done)); if (sp) W.breaks.push({ id: W.nextId++, spot: sp, account: k.job, kind: S[0], cause: S[1], at: Date.now() }); return; }
    const p = k.job === 'car' ? 'car' : 'bread', it = this.exportItem(p); if ((W.exports || []).filter((e) => !e.closed && e.product === p).length >= 2) return;
    W.exports.push({ id: 1 + Math.max(0, ...W.exports.map((e) => e.id)), country: '구름다리 나라', product: p, account: it.account, need: 2, price: it.price, stuff: it.stuff, at: Date.now(), due: Date.now() + 2 * 86400000, closed: null, result: null });
    this.exportFill(W);
  }
  kids_career({ p_token }) { return this.careerJson(this.session(p_token, 'child')); }
  kids_career_join({ p_token, p_job }) {
    const me = this.session(p_token, 'child'), k = this.careerOf(me), c = this.careerConf();
    if (!c.on) fail('CAREER_OFF');
    if (!CAREER_IDS.includes(p_job)) fail('BAD_ITEM');
    if (k.course) fail('COURSE_ON');
    if (k.certs[p_job]) fail('HAVE_CERT');
    this.pay(this.child(me), c.fee);
    if (c.fee) this.worksDb().ledger.push({ account: 'village', day: iso(new Date()), kind: 'school', amount: c.fee, qty: 1, item: p_job, child: me });
    Object.assign(k, { course: p_job, step: 0, step_on: null });
    return this.careerJson(me);
  }
  kids_career_lesson({ p_token, p_step }) {
    const me = this.session(p_token, 'child'), k = this.careerOf(me), td = iso(new Date());
    if (!this.careerConf().on) fail('CAREER_OFF');
    if (!k.course) fail('NO_COURSE');
    if (k.step_on === td) fail('LESSON_DAY');
    if (p_step !== k.step + 1) fail('COURSE_STEP');
    if (p_step < 3) { Object.assign(k, { step: p_step, step_on: td }); return { ...this.careerJson(me), learned: p_step }; }
    const id = k.course, hired = !k.job;
    k.certs[id] = { at: td, n: 0 };
    Object.assign(k, { course: null, step: 0, step_on: null, job: k.job || id });
    if (hired) this.careerAvatar(me, id, true);
    return { ...this.careerJson(me), learned: 3, cert: id, hired, avatar: this.child(me).avatar };
  }
  kids_career_set({ p_token, p_job }) {
    const me = this.session(p_token, 'child'), k = this.careerOf(me), td = iso(new Date());
    if (!this.careerConf().on) fail('CAREER_OFF');
    if (!k.certs[p_job]) fail('NEED_CERT');
    if (k.job !== p_job) { if (k.set_on === td) fail('CAREER_DAY'); Object.assign(k, { job: p_job, set_on: td }); const a = this.child(me).avatar; this.careerAvatar(me, p_job, !!(a && a.work)); }
    return { ...this.careerJson(me), avatar: this.child(me).avatar };
  }
  kids_career_wear({ p_token, p_on }) {
    const me = this.session(p_token, 'child'), k = this.careerOf(me);
    if (!k.job) fail('NEED_CERT');
    this.careerAvatar(me, k.job, !!p_on);
    return { ...this.careerJson(me), avatar: this.child(me).avatar };
  }
  // 체험판에서만: 하루가 지난 셈 친다 (다음 수업을 바로 볼 수 있게)
  kids_career_demo_next({ p_token }) { const me = this.session(p_token, 'child'), k = this.careerOf(me); k.step_on = null; k.set_on = null; for (const w of this.db.crafts || []) if (w.maker === me) w.week = ''; return this.careerJson(me); }
  // 체험판에서만: 다음 등급이 될 만큼 일한 셈 친다
  kids_career_demo_rank({ p_token }) { const me = this.session(p_token, 'child'), k = this.careerOf(me), c = k.job && k.certs[k.job]; if (!c) fail('NEED_CERT'); c.n = this.careerConf().levels[Math.min(1, levelOf(c.n || 0))]; const a = this.child(me).avatar; this.careerAvatar(me, k.job, !!(a && a.work)); return { ...this.careerJson(me), avatar: this.child(me).avatar }; }
  // ---------- 직업 작품 (서버 sql/2026-12-25-craft.sql과 같은 규칙) ----------
  craftWeek() { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); }
  nameOf(id) { return (this.db.children.find((c) => c.id === id) || {}).village_name || '친구'; }
  craftNames(id) { const o = {}; for (const w of this.db.crafts || []) if (w.owner === id && !w.sold) (o[w.item] || (o[w.item] = [])).push(this.nameOf(w.maker)); return o; }
  craftJson(me) {
    const L = (this.db.crafts || []).slice().sort((a, b) => b.id - a.id);
    return { used: L.some((w) => w.maker === me && w.week === this.craftWeek()), mine: L.filter((w) => w.maker === me).map((w) => ({ id: w.id, item: w.item, at: w.at, sold: w.sold || null, to: w.owner === me ? null : this.nameOf(w.owner) })),
      got: L.filter((w) => w.owner === me && w.maker !== me).map((w) => ({ id: w.id, item: w.item, from: this.nameOf(w.maker) })) };
  }
  kids_craft_make({ p_token, p_item }) {
    const me = this.session(p_token, 'child'), k = this.careerOf(me), it = HOME_ITEMS[p_item];
    if (!this.careerConf().on) fail('CAREER_OFF');
    if (!k.job) fail('NEED_CERT');
    if (!it || it.craft !== k.job) fail('CRAFT_JOB');
    if (this.careerLv(me, k.job) < it.lv) fail('CRAFT_LEVEL');
    const L = this.db.crafts || (this.db.crafts = []), wk = this.craftWeek();
    if (L.some((w) => w.maker === me && w.week === wk)) fail('CRAFT_WEEK');
    const id = 1 + L.reduce((m, w) => Math.max(m, w.id), 0), I = this.db.items || (this.db.items = {}), bag = I[me] || (I[me] = {});
    L.push({ id, maker: me, owner: me, item: p_item, week: wk, at: iso(new Date()), seen: true });
    bag[p_item] = (bag[p_item] || 0) + 1;
    return { ...this.careerJson(me), made: id };
  }
  kids_craft_give({ p_token, p_id, p_to, p_msg }) {
    const me = this.session(p_token, 'child'), w = (this.db.crafts || []).find((x) => x.id === p_id && x.maker === me && x.owner === me && !x.sold), to = this.db.children.find((c) => c.id === p_to && c.village_name);
    if (!to || p_to === me) fail('NOT_FOUND');
    if (!GIFT_MSGS[p_msg]) fail('BAD_GIFT');
    if (!w) fail('CRAFT_GONE');
    const I = this.db.items, bag = I[me] || {}, put = ((this.db.homes || {})[me] || []).filter((e) => e.k === w.item).length;
    if (!(bag[w.item] > 0)) fail('CRAFT_GONE');
    if (bag[w.item] <= put) fail('CRAFT_PLACED');
    bag[w.item]--; const tb = I[p_to] || (I[p_to] = {}); tb[w.item] = (tb[w.item] || 0) + 1;
    Object.assign(w, { owner: p_to, msg: p_msg, seen: false });
    return { ...this.careerJson(me), gave: w.item };
  }
  // 해수욕장 모래놀이 (서버 sql/2026-12-29-sand.sql과 같은 규칙): 마당 넷, 한 아이 한 마당, 24시간이 지나면 빈 마당. 체험판에는 친구 모래상 하나를 미리 둔다
  sandDb() {
    if (!this.db.sand) {
      const c2 = this.db.children.find((c) => c.id === 'c2') || this.db.children.find((c) => c.village_name);
      const h = '2'.repeat(64).split(''); for (const i of [27, 28, 35, 36]) h[i] = '4'; for (const i of [0, 1, 8]) h[i] = '0';
      this.db.sand = [null, null, c2 ? { child: c2.id, data: { h: h.join(''), it: [[0, 27, 0], [1, 36, 0], [2, 19, 0], [2, 20, 0], [6, 45, 0], [8, 50, 0], [9, 28, 1]] }, at: Date.now() - 3 * 3600e3 } : null, null];
    }
    return this.db.sand;
  }
  sandJson(me) {
    const S = this.sandDb(), now = Date.now(), live = (q) => q && now - q.at < 24 * 3600e3;
    return { plots: S.map((q, slot) => (live(q) ? { slot, by: this.nameOf(q.child), me: q.child === me, data: q.data, left: Math.max(1, Math.ceil((q.at + 24 * 3600e3 - now) / 3600e3)) } : null)).filter(Boolean),
      mine: (() => { const i = S.findIndex((q) => live(q) && q.child === me); return i < 0 ? null : i; })(), cleared: this.cleared(me) };
  }
  kids_sand({ p_token }) { return this.sandJson(this.session(p_token, 'child')); }
  kids_sand_save({ p_token, p_slot, p_h, p_items }) {
    const me = this.session(p_token, 'child'), S = this.sandDb(), now = Date.now(), live = (q) => q && now - q.at < 24 * 3600e3;
    if (!this.cleared(me)) fail('PLAY_LOCKED');
    if (!sandOk({ h: p_h, it: p_items }) || !(p_slot >= 0 && p_slot <= 3)) fail('BAD_SAND');
    if (live(S[p_slot]) && S[p_slot].child !== me) fail('SAND_TAKEN');
    if (S.some((q, i) => i !== p_slot && live(q) && q.child === me)) fail('SAND_HAS');
    S[p_slot] = { child: me, data: { h: p_h, it: p_items }, at: now };
    return { ...this.sandJson(me), saved: p_slot };
  }
  // 작품을 마을에 팔기 (서버 sql/2026-12-29-craft-sell.sql과 같은 규칙): 견습생 5, 숙련공 10, 장인 20개. 마을 살림이 30 아래로 내려가면 살림에서 빼지 않는다
  kids_craft_sell({ p_token, p_id }) {
    const me = this.session(p_token, 'child'), w = (this.db.crafts || []).find((x) => x.id === p_id && x.maker === me && x.owner === me && !x.sold);
    if (!w) fail('CRAFT_GONE');
    const I = this.db.items || {}, bag = I[me] || {}, put = ((this.db.homes || {})[me] || []).filter((e) => e.k === w.item).length;
    if (!(bag[w.item] > 0)) fail('CRAFT_GONE');
    if (bag[w.item] <= put) fail('CRAFT_PLACED');
    const price = CRAFT_PRICE[HOME_ITEMS[w.item].lv], G = this.worksDb().ledger, td = iso(new Date());
    bag[w.item]--; w.sold = price;
    this.child(me).fruits += price;
    if (this.worksLedger().filter((x) => x.account === 'village').reduce((a, x) => a + x.amount, 0) - price >= 30) G.push({ account: 'village', day: td, kind: 'stuff', amount: -price, qty: 1, item: 'craft', child: me });
    return { ...this.careerJson(me), sold: w.item, price };
  }
  kids_t_career({ p_token }) {
    this.session(p_token, 'teacher');
    return { conf: this.careerConf(), kids: Object.entries(this.careerDb()).filter(([, k]) => k.course || Object.keys(k.certs).length).map(([id, k]) => ({ name: (this.db.children.find((q) => q.id === id) || {}).village_name, job: k.job, certs: k.certs, course: k.course, step: k.step, crafts: (this.db.crafts || []).filter((w) => w.maker === id).length, ...this.breadCount(id), works: this.jwCount(id) })) };
  }
  kids_t_career_set({ p_token, p_on = null, p_fee = null, p_bonus = null }) {
    this.session(p_token, 'teacher');
    const bad = (x, hi) => x != null && (!Number.isInteger(x) || x < 0 || x > hi), v = this.villageConf();
    if (bad(p_on, 1) || bad(p_fee, 50) || bad(p_bonus, 3)) fail('BAD_WORKS');
    if (p_on != null) v.career_on = p_on;
    if (p_fee != null) v.career_fee = p_fee;
    if (p_bonus != null) v.career_bonus = p_bonus;
    return this.kids_t_career({ p_token });
  }
  kids_job_done({ p_token, p_job, p_step }) {
    const me = this.session(p_token, 'child'), W = this.worksDb(), c = this.worksConf(), td = iso(new Date());
    const b = W.breaks.find((x) => x.id === p_job) || fail('NO_JOB');
    if (b.done) fail('JOB_DONE');
    b.step = b.step || 0; b.steps = b.steps || 3;
    if (p_step != null && p_step !== b.step) fail('STEP_TAKEN');
    W.steps = W.steps || [];
    if (W.steps.some((x) => x.break === b.id && x.child === me)) fail('STEP_MINE');
    if (c.cap <= 0) fail('JOB_PAUSED'); // 2026-12-09: 하루 몇 번 제한은 없다 (한 일에서 한 단계만)
    const cr = this.careerMini(me), bonus = cr.job === b.account ? cr.bonus : 0, kc = this.careerOf(me).certs[b.account]; // 자기 직업의 일이면 자격 수당
    W.steps.push({ break: b.id, step: b.step, child: me, wage: c.wage + bonus, at: Date.now() });
    if (kc) { kc.n = (kc.n || 0) + 1; Object.assign(cr, { acc: b.account, n: kc.n, up: this.careerConf().levels.includes(kc.n) }); if (cr.up && cr.job === b.account) { const a = this.child(me).avatar; this.careerAvatar(me, b.account, !!(a && a.work)); Object.assign(cr, { bonus: this.careerMini(me).bonus, avatar: this.child(me).avatar }); } }
    b.step++;
    const fin = b.step >= b.steps;
    this.child(me).fruits += c.wage + bonus;
    W.ledger.push({ account: b.account, day: td, kind: 'wage', amount: -c.wage, item: b.spot, child: me });
    if (bonus) W.ledger.push({ account: 'village', day: td, kind: 'wage', amount: -bonus, item: 'career', child: me });
    let ex = null;
    if (fin) {
      Object.assign(b, { done: Date.now(), by: me, wage: c.wage });
      const fee = c.wage * b.steps + 1; // 세 단계 품삯과 회사 몫 1
      if (b.kind === 'refine' && !b.export) { // 마을에서 쓸 기름: 주유소에 기름이 차고, 정유는 원유 값을 쓴다
        W.fuel = Math.min(99, (W.fuel || 0) + this.fuelConf().batch);
        W.ledger.push({ account: 'oil', day: td, kind: 'stuff', amount: -1, qty: 1, item: 'crude' });
      }
      if (['repair', 'pave', 'boatfix', 'scrape'].includes(b.kind) || (b.kind === 'refine' && !b.export)) W.ledger.push({ account: 'village', day: td, kind: 'fee', amount: -fee, item: b.spot }, { account: b.account, day: td, kind: 'fee', amount: fee, item: b.spot });
      if (b.export) { // 수출 일감: 수출 대금과 재료 값, 다 만들면 주문을 닫는다
        const e = (W.exports || []).find((x) => x.id === b.export);
        if (e) {
          W.ledger.push({ account: b.account, day: td, kind: 'export', amount: e.price, qty: 1, item: e.product, child: me }, { account: b.account, day: td, kind: 'stuff', amount: -e.stuff, qty: 1, item: e.product });
          if (!e.closed && W.breaks.filter((x) => x.export === e.id && x.by).length >= e.need) Object.assign(e, { closed: Date.now(), result: 'done' });
        }
      }
      this.exportFill(W);
    }
    if (b.export) { const e = (W.exports || []).find((x) => x.id === b.export); if (e) ex = { id: e.id, country: e.country, product: e.product, price: e.price, done: W.breaks.filter((x) => x.export === e.id && x.by).length, need: e.need }; }
    return { ...this.worksJson(me), job: b.id, spot: b.spot, kind: b.kind, wage: c.wage + bonus, bonus, career: cr, step: b.step, steps: b.steps, finished: fin, export: ex };
  }
  // 체험판에서만: 센 바람이 불어 벤치 하나가 부서진다 (서버는 대구의 진짜 바람으로 정한다)
  kids_works_demo_storm({ p_token }) {
    const me = this.session(p_token, 'child'), W = this.worksDb();
    const spots = ['bn_pool', 'bn_park', 'bn_nbr', 'bn_board', 'bn_hide', 'bn_race', 'bn_field', 'bn_cave', 'bn_pond', 'bn_home', 'dock', 'yard'].filter((sp) => !W.breaks.some((b) => b.spot === sp && !b.done));
    if (spots.length) W.breaks.push({ id: W.nextId++, spot: spots[Math.floor(Math.random() * spots.length)], account: 'wood', kind: 'repair', cause: 'wind', at: Date.now() });
    // 센 바람은 배도 흔들고, 비바람에 길도 팬다 (서버: 순간 바람 15m 넘으면 배, 시간당 비 5mm 넘으면 길)
    const free = (L) => L.filter((sp) => !W.breaks.some((b) => b.spot === sp && !b.done));
    const boat = free(['sb_boat', 'sb_ship']), road = free(['rd1', 'rd2', 'rd3', 'rd4', 'rd5', 'rd6', 'rd7', 'rd8']);
    if (boat.length) W.breaks.push({ id: W.nextId++, spot: boat[0], account: 'ship', kind: 'boatfix', cause: 'wind', at: Date.now() });
    if (road.length) W.breaks.push({ id: W.nextId++, spot: road[Math.floor(Math.random() * road.length)], account: 'build', kind: 'pave', cause: 'rain', at: Date.now() });
    return this.worksJson(me);
  }
  kids_t_works({ p_token }) {
    this.session(p_token, 'teacher');
    const W = this.worksDb(), L = this.worksLedger(), from = iso(new Date(Date.now() - 14 * 86400000)), g = {};
    for (const x of L) if (x.day > from) { const k = `${x.account}|${x.day}|${x.kind}`; const o = g[k] || (g[k] = { account: x.account, day: x.day, kind: x.kind, amount: 0, qty: null }); o.amount = Math.round((o.amount + x.amount) * 100) / 100; if (x.qty != null) o.qty = (o.qty || 0) + x.qty; }
    const w0 = this.bankWeek(), ws = {};
    for (const x of W.steps || []) if (x.child && iso(new Date(x.at)) >= w0) { const o = ws[x.child] || (ws[x.child] = { name: (this.db.children.find((q) => q.id === x.child) || {}).village_name || '?', jobs: 0, wage: 0 }); o.jobs++; o.wage += x.wage || 0; }
    return { ...this.worksJson(null), ledger: Object.values(g).sort((p, q) => (p.day < q.day ? 1 : p.day > q.day ? -1 : p.account.localeCompare(q.account) || p.kind.localeCompare(q.kind))),
      workers: Object.values(ws).sort((p, q) => q.jobs - p.jobs), nanum: 0, weather_hours: 0 };
  }
  kids_t_works_set({ p_token, p_wage = null, p_cap = null, p_tax = null }) {
    this.session(p_token, 'teacher');
    const bad = (x, lo, hi) => x != null && (!Number.isInteger(x) || x < lo || x > hi);
    if (bad(p_wage, 1, 5) || bad(p_cap, 0, 5) || bad(p_tax, 0, 20)) fail('BAD_WORKS');
    const v = this.villageConf();
    if (p_wage != null) v.works_wage = p_wage;
    if (p_cap != null) v.works_cap = p_cap;
    if (p_tax != null) v.works_tax = p_tax;
    return this.kids_t_works({ p_token });
  }
  // ---------- 진숲 비행장 (서버 sql/2026-12-08-air.sql와 같다) ----------
  airConf() {
    const v = this.villageConf(), n = (x, d, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : d);
    return { rent: n(v.air_rent, 3, 1, 10), minutes: n(v.air_minutes, 5, 3, 15), open: v.air_open !== false, prices: { trainer: 120, glider: 150, biplane: 200, seaplane: 250 } };
  }
  airDb() {
    if (this.db.air) return this.db.air;
    const now = Date.now(), M = 60000;
    // 체험판에서 기록판이 비어 보이지 않게 친구 기록 둘
    this.db.air = { planes: [{ child: 'c2', plane: 'biplane', color: 2, paid: 200, at: now - 50 * M }], flights: [], badges: [{ child: 'c2', badge: 'first_flight', at: now - 60 * M }, { child: 'c2', badge: 'loop', at: now - 55 * M }],
      rings: [{ child: 'c2', plane: 'biplane', ms: 74300, at: now - 40 * M }, { child: 'c3', plane: 'trainer', ms: 96800, at: now - 30 * M }], nextId: 1 };
    return this.db.air;
  }
  airBook(kind, price, item, child) {
    const W = this.worksDb(), td = iso(new Date()), tax = Math.round(price * this.worksConf().tax) / 100;
    if (tax > 0) W.ledger.push({ account: 'village', day: td, kind: 'tax', amount: tax, item, child });
    W.ledger.push({ account: 'air', day: td, kind, amount: Math.round((price - tax) * 100) / 100, qty: 1, item, child });
  }
  airBoard(from) {
    const A = this.airDb(), best = new Map();
    for (const r of A.rings) if (!from || r.at >= from) { const b = best.get(r.child); if (!b || r.ms < b.ms) best.set(r.child, r); }
    return [...best.values()].sort((p, q) => p.ms - q.ms || p.at - q.at).slice(0, 10).map((r) => ({ name: (this.db.children.find((x) => x.id === r.child) || {}).village_name || '?', ms: r.ms, plane: r.plane }));
  }
  airWeek() { const t = new Date(this.bankWeek() + 'T00:00:00'); return t.getTime(); }
  airJson(me) {
    const A = this.airDb(), now = Date.now();
    const f = A.flights.filter((x) => x.child === me && !x.ended && (!x.ends || x.ends > now - 60000)).sort((p, q) => q.id - p.id)[0];
    const mine = A.rings.filter((r) => r.child === me);
    return { now, conf: this.airConf(),
      owned: A.planes.filter((p) => p.child === me).sort((p, q) => p.at - q.at).map((p) => ({ plane: p.plane, color: p.color })),
      badges: A.badges.filter((b) => b.child === me).sort((p, q) => p.at - q.at).map((b) => b.badge),
      flight: f ? { id: f.id, plane: f.plane, how: f.how, ends: f.ends || null } : null,
      flights: A.flights.filter((x) => x.child === me).length,
      best: mine.length ? Math.min(...mine.map((r) => r.ms)) : null,
      week: this.airBoard(this.airWeek()), all: this.airBoard(null),
      cleared: this.cleared(me), fruits: this.child(me).fruits };
  }
  kids_air({ p_token }) { return this.airJson(this.session(p_token, 'child')); }
  kids_air_buy({ p_token, p_plane, p_color }) {
    const me = this.session(p_token, 'child'), A = this.airDb(), price = this.airConf().prices[p_plane];
    if (!price) fail('BAD_PLANE');
    if (!Number.isInteger(p_color) || p_color < 0 || p_color > 7) fail('BAD_COLOR');
    if (A.planes.some((p) => p.child === me && p.plane === p_plane)) fail('OWNED_PLANE');
    const c = this.child(me);
    if (c.fruits < price) fail('NO_FRUIT');
    c.fruits -= price;
    A.planes.push({ child: me, plane: p_plane, color: p_color, paid: price, at: Date.now() });
    this.airBook('sale', price, 'plane_' + p_plane, me);
    return { ...this.airJson(me), bought: p_plane };
  }
  kids_air_color({ p_token, p_plane, p_color }) {
    const me = this.session(p_token, 'child'), A = this.airDb();
    if (!Number.isInteger(p_color) || p_color < 0 || p_color > 7) fail('BAD_COLOR');
    const p = A.planes.find((x) => x.child === me && x.plane === p_plane) || fail('NOT_MY_PLANE');
    p.color = p_color;
    return this.airJson(me);
  }
  kids_air_fly({ p_token, p_plane }) {
    const me = this.session(p_token, 'child'), A = this.airDb(), c = this.airConf();
    if (!c.prices[p_plane]) fail('BAD_PLANE');
    if (!c.open) fail('AIR_CLOSED');
    if (!this.cleared(me)) fail('PLAY_LOCKED');
    for (const x of A.flights) if (x.child === me && !x.ended) x.ended = Date.now();
    const own = A.planes.some((p) => p.child === me && p.plane === p_plane);
    let ends = null;
    if (!own) {
      const k = this.child(me);
      if (k.fruits < c.rent) fail('NO_FRUIT');
      k.fruits -= c.rent;
      this.airBook('rent', c.rent, 'rent_' + p_plane, me);
      ends = Date.now() + c.minutes * 60000;
    }
    A.flights.push({ id: A.nextId++, child: me, plane: p_plane, how: own ? 'own' : 'rent', paid: own ? 0 : c.rent, started: Date.now(), ends, ended: null });
    return this.airJson(me);
  }
  kids_air_land({ p_token, p_flight, p_badges = [], p_air = 0, p_alt = 0, p_loops = 0, p_rolls = 0, p_crashes = 0 }) {
    const me = this.session(p_token, 'child'), A = this.airDb(), ok = ['first_flight', 'landing', 'loop', 'roll', 'inverted', 'rings', 'thermal', 'sea'];
    const f = A.flights.find((x) => x.id === p_flight && x.child === me) || fail('NO_FLIGHT');
    const fresh = [];
    if (!f.ended || f.ended > Date.now() - 600000) {
      // 빌린 시간이 20초 넘게 남았으면 닫지 않는다 (격납고에서 이어서 난다). 내릴 때마다 기록을 더한다
      const cl = (x, hi) => Math.min(hi, Math.max(0, Number(x) || 0));
      Object.assign(f, { ended: f.ended || (f.ends && f.ends > Date.now() + 20000 ? null : Date.now()), air: Math.min(7200, (f.air || 0) + cl(p_air, 7200)), alt: Math.max(f.alt || 0, cl(p_alt, 200)),
        loops: Math.min(500, (f.loops || 0) + cl(p_loops, 500)), rolls: Math.min(500, (f.rolls || 0) + cl(p_rolls, 500)), crashes: Math.min(500, (f.crashes || 0) + cl(p_crashes, 500)) });
      for (const b of p_badges || []) if (ok.includes(b) && !A.badges.some((x) => x.child === me && x.badge === b)) { A.badges.push({ child: me, badge: b, at: Date.now() }); fresh.push(b); }
    }
    return { ...this.airJson(me), new: fresh };
  }
  kids_air_ring({ p_token, p_flight, p_ms }) {
    const me = this.session(p_token, 'child'), A = this.airDb();
    const f = A.flights.find((x) => x.id === p_flight && x.child === me);
    if (!f || f.started < Date.now() - 3 * 3600000) fail('NO_FLIGHT');
    if (!Number.isInteger(p_ms) || p_ms < 9000 || p_ms > 1800000 || Date.now() - f.started < p_ms - 2000) fail('BAD_RING');
    const mine = A.rings.filter((r) => r.child === me), best = mine.length ? Math.min(...mine.map((r) => r.ms)) : null;
    A.rings.push({ child: me, plane: f.plane, ms: p_ms, at: Date.now() });
    return { ...this.airJson(me), record: best == null || p_ms < best, ms: p_ms };
  }
  kids_t_air({ p_token }) {
    this.session(p_token, 'teacher');
    const A = this.airDb(), w0 = this.airWeek(), nm = (id) => (this.db.children.find((x) => x.id === id) || {}).village_name || '?';
    const owners = {}, pil = {}, badges = {};
    for (const p of A.planes.slice().sort((a, b) => a.at - b.at)) (owners[p.child] = owners[p.child] || []).push(p.plane);
    const wf = A.flights.filter((f) => f.started >= w0);
    for (const f of wf) { const o = pil[f.child] || (pil[f.child] = { name: nm(f.child), flights: 0, paid: 0 }); o.flights++; o.paid += f.paid; }
    for (const b of A.badges) badges[b.badge] = (badges[b.badge] || 0) + 1;
    const cash = this.worksLedger().filter((l) => l.account === 'air').reduce((s, l) => s + l.amount, 0);
    return { conf: this.airConf(),
      owners: Object.entries(owners).map(([id, planes]) => ({ name: nm(id), planes })).sort((a, b) => a.name.localeCompare(b.name)),
      week: { flights: wf.length, rents: wf.filter((f) => f.how === 'rent').length, paid: wf.reduce((s, f) => s + f.paid, 0), pilots: new Set(wf.map((f) => f.child)).size, minutes: Math.round(wf.reduce((s, f) => s + (f.air || 0), 0) / 60) },
      pilots: Object.values(pil).sort((a, b) => b.flights - a.flights || a.name.localeCompare(b.name)),
      cash: Math.round(cash * 100) / 100, week_rings: this.airBoard(w0), all_rings: this.airBoard(null), badges };
  }
  kids_t_air_set({ p_token, p_rent = null, p_minutes = null, p_open = null }) {
    this.session(p_token, 'teacher');
    if ((p_rent != null && (!Number.isInteger(p_rent) || p_rent < 1 || p_rent > 10)) || (p_minutes != null && (!Number.isInteger(p_minutes) || p_minutes < 3 || p_minutes > 15))) fail('BAD_AIR');
    const v = this.villageConf();
    if (p_rent != null) v.air_rent = p_rent;
    if (p_minutes != null) v.air_minutes = p_minutes;
    if (p_open != null) v.air_open = !!p_open;
    return this.kids_t_air({ p_token });
  }
  // ---------- 진숲 서핑 해변 (서버 sql/2026-12-27-surf.sql와 같다) ----------
  surfPrices() { return { fun: 60, long: 90, fish: 110, short: 140 }; }
  surfDb() {
    const now = Date.now();
    // 체험판에서 기록판이 비어 보이지 않게 친구 기록 둘
    return this.db.surf || (this.db.surf = { boards: [{ child: 'c2', board: 'fish', color: 2, deck: 2, paid: 110, at: now - 9e6 }], badges: [{ child: 'c2', badge: 'first', at: now - 9e6 }],
      rides: [{ child: 'c2', board: 'fish', size: 'm', secs: 13.2, score: 68, easy: false, at: now - 8e6 }, { child: 'c3', board: 'sponge', size: 's', secs: 9.4, score: 41, easy: true, at: now - 7e6 }] });
  }
  surfBoard(from) {
    const best = new Map();
    for (const r of this.surfDb().rides) if (!from || r.at >= from) { const b = best.get(r.child); if (!b || r.score > b.score) best.set(r.child, r); }
    return [...best.values()].sort((p, q) => q.score - p.score || p.at - q.at).slice(0, 10).map((r) => ({ name: (this.db.children.find((x) => x.id === r.child) || {}).village_name || '?', score: r.score, size: r.size, board: r.board, easy: r.easy }));
  }
  surfJson(me) {
    const S = this.surfDb(), w0 = this.airWeek(), my = S.rides.filter((r) => r.child === me), max = (a, k) => (a.length ? Math.max(...a.map((r) => r[k])) : null);
    return { prices: this.surfPrices(), owned: S.boards.filter((b) => b.child === me).sort((p, q) => p.at - q.at).map((b) => ({ board: b.board, color: b.color, deck: b.deck })),
      badges: S.badges.filter((b) => b.child === me).map((b) => b.badge), mine: { rides: my.length, best: max(my, 'score'), week: max(my.filter((r) => r.at >= w0), 'score'), secs: max(my, 'secs') },
      week: this.surfBoard(w0), all: this.surfBoard(null), cleared: this.cleared(me), fruits: this.child(me).fruits };
  }
  surfLook(c, d) { if (!Number.isInteger(c) || c < 0 || c > 7 || !Number.isInteger(d) || d < 0 || d > 5) fail('BAD_COLOR'); }
  kids_surf({ p_token }) { return this.surfJson(this.session(p_token, 'child')); }
  kids_surf_buy({ p_token, p_board, p_color, p_deck }) {
    const me = this.session(p_token, 'child'), S = this.surfDb(), price = this.surfPrices()[p_board], c = this.child(me);
    if (!price) fail('BAD_BOARD');
    this.surfLook(p_color, p_deck);
    if (S.boards.some((b) => b.child === me && b.board === p_board)) fail('OWNED_BOARD');
    if (c.fruits < price) fail('NO_FRUIT');
    c.fruits -= price;
    S.boards.push({ child: me, board: p_board, color: p_color, deck: p_deck, paid: price, at: Date.now() });
    const W = this.worksDb(), td = iso(new Date()), tax = Math.round(price * this.worksConf().tax) / 100, item = 'surf_' + p_board;
    if (tax > 0) W.ledger.push({ account: 'village', day: td, kind: 'tax', amount: tax, item, child: me });
    W.ledger.push({ account: 'ship', day: td, kind: 'sale', amount: Math.round((price - tax) * 100) / 100, qty: 1, item, child: me });
    return { ...this.surfJson(me), bought: p_board };
  }
  kids_surf_look({ p_token, p_board, p_color, p_deck }) {
    const me = this.session(p_token, 'child');
    this.surfLook(p_color, p_deck);
    const b = this.surfDb().boards.find((x) => x.child === me && x.board === p_board) || fail('NOT_MY_BOARD');
    b.color = p_color; b.deck = p_deck;
    return this.surfJson(me);
  }
  kids_surf_ride({ p_token, p_board, p_size, p_secs, p_score, p_tube = 0, p_tricks = [], p_easy = true }) {
    const me = this.session(p_token, 'child'), S = this.surfDb(), now = Date.now();
    if (!['s', 'm', 'l', 'xl'].includes(p_size) || !(p_secs >= 0 && p_secs <= 60) || p_score == null || p_tricks.length > 40) fail('BAD_RIDE');
    if (p_board !== 'sponge' && !S.boards.some((b) => b.child === me && b.board === p_board)) fail('NOT_MY_BOARD');
    this.gate(me);
    const my = S.rides.filter((r) => r.child === me);
    if (my.some((r) => r.at > now - 6000) || my.filter((r) => r.at > now - 864e5).length >= 300) return { ...this.surfJson(me), new: [], record: false, skipped: true };
    const secs = Math.round(Math.min(p_secs, 40) * 10) / 10, tr = p_tricks.filter((x) => ['bottom', 'top', 'cutback', 'tube', 'kick'].includes(x)).slice(0, 20), was = my.length ? Math.max(...my.map((r) => r.score)) : 0;
    const score = Math.min(Math.max(p_score, 1), secs < 3 ? 40 : secs < 6 ? 80 : 100), fresh = [];
    S.rides.push({ child: me, board: p_board, size: p_size, secs, score, tube: Math.min(Math.max(p_tube, 0), secs), tricks: tr, easy: !!p_easy, at: now });
    const ok = { first: secs >= 5, long: secs >= 12, top: tr.includes('top'), cutback: tr.includes('cutback'), tube: tr.includes('tube'), big: ['l', 'xl'].includes(p_size) && secs >= 5, eight: score >= 80, ten: my.length + 1 >= 10 };
    for (const [b, y] of Object.entries(ok)) if (y && !S.badges.some((q) => q.child === me && q.badge === b)) { S.badges.push({ child: me, badge: b, at: now }); fresh.push(b); }
    return { ...this.surfJson(me), new: fresh, record: score > was, score };
  }
  kids_t_surf({ p_token }) {
    this.session(p_token, 'teacher');
    const S = this.surfDb(), w0 = this.airWeek(), wk = S.rides.filter((r) => r.at >= w0), own = {}, badges = {}, nm = (id) => (this.db.children.find((x) => x.id === id) || {}).village_name || '?';
    for (const b of S.boards) (own[b.child] = own[b.child] || []).push(b.board);
    for (const b of S.badges) badges[b.badge] = (badges[b.badge] || 0) + 1;
    return { prices: this.surfPrices(), owners: Object.entries(own).map(([id, boards]) => ({ name: nm(id), boards })).sort((a, b) => a.name.localeCompare(b.name)),
      week: { rides: wk.length, kids: new Set(wk.map((r) => r.child)).size, minutes: Math.round(wk.reduce((a, r) => a + r.secs, 0) / 60) }, week_board: this.surfBoard(w0), all_board: this.surfBoard(null), badges };
  }
  // ---------- 진숲 스키장 (서버 sql/2026-12-28-snow.sql와 같다) ----------
  snowPrices() { return { sled: 40, tube: 40, ski: 90, board: 110, bob: 130 }; }
  snowDb() {
    const now = Date.now(), run = (child, event, gear, val, easy, m) => ({ child, event, gear, val, easy, secs: 20, vmax: 50, at: now - m * 6e4 });
    // 체험판에서 기록판이 비어 보이지 않게 친구 기록 몇 줄
    return this.db.snow || (this.db.snow = { gear: [{ child: 'c2', gear: 'board', color: 6, pat: 4, paid: 110, at: now - 9e6 }], badges: [{ child: 'c2', badge: 'sled', at: now - 9e6 }],
      runs: [run('c2', 'sled', 'sled', 17420, true, 90), run('c3', 'sled', 'sled', 18960, true, 80), run('c3', 'tube', 'tube', 768, true, 70), run('c2', 'park', 'board', 582, false, 60), run('c2', 'jump', 'ski', 713, true, 50), run('c3', 'slalom', 'ski', 46250, true, 40), run('c2', 'bob', 'bob', 18730, true, 30)] });
  }
  snowOrd(e, v) { return ['sled', 'bob', 'slalom', 'down'].includes(e) ? v : -v; }
  snowBoard(from) {
    const best = {};
    for (const r of this.snowDb().runs) if (r.val != null && (!from || r.at >= from)) { const L = best[r.event] = best[r.event] || new Map(), b = L.get(r.child); if (!b || this.snowOrd(r.event, r.val) < this.snowOrd(r.event, b.val)) L.set(r.child, r); }
    return Object.fromEntries(Object.entries(best).map(([e, L]) => [e, [...L.values()].sort((p, q) => this.snowOrd(e, p.val) - this.snowOrd(e, q.val) || p.at - q.at).slice(0, 10).map((r) => ({ name: (this.db.children.find((x) => x.id === r.child) || {}).village_name || '?', val: r.val, gear: r.gear, easy: r.easy }))]));
  }
  snowBest(me, from) { const o = {}; for (const r of this.snowDb().runs) if (r.child === me && r.val != null && (!from || r.at >= from) && (o[r.event] == null || this.snowOrd(r.event, r.val) < this.snowOrd(r.event, o[r.event]))) o[r.event] = r.val; return o; }
  snowJson(me) {
    const S = this.snowDb(), w0 = this.airWeek();
    return { prices: this.snowPrices(), owned: S.gear.filter((b) => b.child === me).sort((p, q) => p.at - q.at).map((b) => ({ gear: b.gear, color: b.color, pat: b.pat })), badges: S.badges.filter((b) => b.child === me).map((b) => b.badge),
      mine: { runs: S.runs.filter((r) => r.child === me).length, best: this.snowBest(me, null), week: this.snowBest(me, w0) }, week: this.snowBoard(w0), all: this.snowBoard(null), cleared: this.cleared(me), fruits: this.child(me).fruits };
  }
  kids_snow({ p_token }) { return this.snowJson(this.session(p_token, 'child')); }
  kids_snow_buy({ p_token, p_gear, p_color, p_pat }) {
    const me = this.session(p_token, 'child'), S = this.snowDb(), price = this.snowPrices()[p_gear], c = this.child(me);
    if (!price) fail('BAD_GEAR');
    this.surfLook(p_color, p_pat);
    if (S.gear.some((b) => b.child === me && b.gear === p_gear)) fail('OWNED_GEAR');
    if (c.fruits < price) fail('NO_FRUIT');
    c.fruits -= price;
    S.gear.push({ child: me, gear: p_gear, color: p_color, pat: p_pat, paid: price, at: Date.now() });
    const W = this.worksDb(), td = iso(new Date()), tax = Math.round(price * this.worksConf().tax) / 100, item = 'snow_' + p_gear;
    if (tax > 0) W.ledger.push({ account: 'village', day: td, kind: 'tax', amount: tax, item, child: me });
    W.ledger.push({ account: 'wood', day: td, kind: 'sale', amount: Math.round((price - tax) * 100) / 100, qty: 1, item, child: me });
    return { ...this.snowJson(me), bought: p_gear };
  }
  kids_snow_look({ p_token, p_gear, p_color, p_pat }) {
    const me = this.session(p_token, 'child');
    this.surfLook(p_color, p_pat);
    const b = this.snowDb().gear.find((x) => x.child === me && x.gear === p_gear) || fail('NOT_MY_GEAR');
    b.color = p_color; b.pat = p_pat;
    return this.snowJson(me);
  }
  kids_snow_run({ p_token, p_event, p_gear, p_val = null, p_easy = true, p_info = {} }) {
    const me = this.session(p_token, 'child'), S = this.snowDb(), now = Date.now(), two = ['ski', 'board'], G = { sled: ['sled'], tube: ['tube'], bob: ['bob', 'luge', 'skel'], free: ['ski', 'board', 'sled'], jump: ['ski'], slalom: two, down: two, park: two, pipe: two }[p_event];
    if (!G || !G.includes(p_gear)) fail('BAD_RUN');
    const min = { sled: 14000, slalom: 20000, down: 13000, bob: 12000 }[p_event];
    if (p_event !== 'free' && (p_val == null || (min && p_val < min))) fail('BAD_RUN');
    const val = p_event === 'free' ? null : min ? Math.min(p_val, 300000) : Math.min(Math.max(p_val, 1), 1000);
    this.gate(me);
    const my = S.runs.filter((r) => r.child === me);
    if (my.some((r) => r.at > now - 6000) || my.filter((r) => r.at > now - 864e5).length >= 300) return { ...this.snowJson(me), new: [], record: false, skipped: true };
    const n = (k, d = 0) => (typeof (p_info || {})[k] === 'number' ? p_info[k] : d), was = this.snowBest(me, null)[p_event], fresh = [], trick = ['park', 'pipe', 'free'].includes(p_event);
    S.runs.push({ child: me, event: p_event, gear: p_gear, val, easy: !!p_easy, secs: n('secs'), vmax: n('vmax'), at: now });
    const mine = S.runs.filter((r) => r.child === me), ok = { sled: p_event === 'sled' && n('rank') === 1, flake: p_event === 'tube' && val >= 900, gates: p_event === 'slalom' && n('miss', 9) === 0, fast: ['down', 'free'].includes(p_event) && n('vmax') >= 80, spin: trick && n('spin') >= 540, flip: trick && n('flip') >= 1,
      bird: p_event === 'jump' && n('dist') > 50, ice: p_event === 'bob' && new Set(mine.filter((r) => r.event === 'bob').map((r) => r.gear)).size === 3, all: new Set(mine.map((r) => r.event)).size === 9 };
    for (const [b, y] of Object.entries(ok)) if (y && !S.badges.some((q) => q.child === me && q.badge === b)) { S.badges.push({ child: me, badge: b, at: now }); fresh.push(b); }
    return { ...this.snowJson(me), new: fresh, val, record: val != null && (was == null || this.snowOrd(p_event, val) < this.snowOrd(p_event, was)) };
  }
  kids_t_snow({ p_token }) {
    this.session(p_token, 'teacher');
    const S = this.snowDb(), w0 = this.airWeek(), wk = S.runs.filter((r) => r.at >= w0), own = {}, badges = {}, events = {}, nm = (id) => (this.db.children.find((x) => x.id === id) || {}).village_name || '?';
    for (const b of S.gear) (own[b.child] = own[b.child] || []).push(b.gear);
    for (const b of S.badges) badges[b.badge] = (badges[b.badge] || 0) + 1;
    for (const r of wk) events[r.event] = (events[r.event] || 0) + 1;
    return { prices: this.snowPrices(), owners: Object.entries(own).map(([id, gears]) => ({ name: nm(id), gears })).sort((a, b) => a.name.localeCompare(b.name)),
      week: { runs: wk.length, kids: new Set(wk.map((r) => r.child)).size, minutes: Math.round(wk.reduce((a, r) => a + r.secs, 0) / 60) }, events, week_board: this.snowBoard(w0), all_board: this.snowBoard(null), badges };
  }
  // ---------- 바다거북 나루 (서버 sql/2026-12-08-turtle.sql와 같다) ----------
  seaDb() { return this.db.sea || (this.db.sea = { seen: [], days: [{ child: 'c2', day: today(), trash: 6, swims: 1, secs: 240 }] }); }
  seaJson(me) {
    const S = this.seaDb(), t = today(), wk = this.bankWeek(), mine = S.days.filter((d) => d.child === me);
    const sum = (a, k) => a.reduce((x, d) => x + (d[k] || 0), 0);
    return { seen: S.seen.filter((x) => x.child === me).sort((a, b) => a.at - b.at).map((x) => x.kind), mine: sum(mine, 'trash'), today: sum(mine.filter((d) => d.day === t), 'trash'),
      swims: sum(mine, 'swims'), week: sum(S.days.filter((d) => d.day >= wk), 'trash'), all: sum(S.days, 'trash'), turtle: this.ownsItem(me, 'pet_turtle') };
  }
  ownsItem(me, item) { return (((this.db.items || {})[me] || {})[item] || 0) > 0; }
  kids_sea({ p_token }) { return this.seaJson(this.session(p_token, 'child')); }
  kids_sea_log({ p_token, p_seen = [], p_trash = 0, p_secs = 0 }) {
    const me = this.session(p_token, 'child'), S = this.seaDb(), t = today(), ok = ['coral', 'seagrass', 'jelly', 'school', 'star', 'octopus', 'seahorse', 'dolphin'];
    if (!this.seaJson(me).turtle) fail('NO_TURTLE');
    if (p_trash < 0 || p_secs < 0 || (p_seen || []).length > 8) fail('BAD_SEA');
    const fresh = [];
    for (const k of p_seen || []) if (ok.includes(k) && !S.seen.some((x) => x.child === me && x.kind === k)) { S.seen.push({ child: me, kind: k, at: Date.now() }); fresh.push(k); }
    let d = S.days.find((x) => x.child === me && x.day === t);
    if (!d) { d = { child: me, day: t, trash: 0, swims: 0, secs: 0 }; S.days.push(d); }
    const counted = Math.max(0, Math.min(p_trash || 0, 40 - d.trash));
    d.trash += counted; d.swims += 1; d.secs += Math.min(p_secs || 0, 7200);
    return { ...this.seaJson(me), new: fresh, counted };
  }
  kids_t_sea({ p_token }) {
    this.session(p_token, 'teacher');
    const S = this.seaDb(), wk = this.bankWeek(), nm = (id) => (this.db.children.find((x) => x.id === id) || {}).village_name || '?';
    const w = S.days.filter((d) => d.day >= wk), by = {};
    for (const d of w) by[d.child] = (by[d.child] || 0) + d.trash;
    const seen = {};
    for (const x of S.seen) seen[x.kind] = (seen[x.kind] || 0) + 1;
    return { owners: this.db.children.filter((c) => this.ownsItem(c.id, 'pet_turtle')).map((c) => c.village_name).sort(),
      week: { trash: w.reduce((a, d) => a + d.trash, 0), swims: w.reduce((a, d) => a + d.swims, 0), kids: new Set(w.map((d) => d.child)).size, minutes: Math.round(w.reduce((a, d) => a + d.secs, 0) / 60) },
      top: Object.entries(by).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, n]) => ({ name: nm(id), trash: n })),
      all: S.days.reduce((a, d) => a + d.trash, 0), seen };
  }
  // ---------- 직업마다 그 직업만 하는 일 (서버 sql/2026-12-27-jobwork.sql과 같은 규칙) ----------
  jwConf() {
    const days = { wood: 7 }, show = { wood: 8, car: 6, power: 8, build: 8, ship: 6, oil: 5 }, look = { wood: '^[0-5]-[0-5]$', car: '^([0-9]|1[01])-[0-6]$', power: '^[0-5]-[0-2]$', build: '^[0-5]{16}$', ship: '^[0-5]-[0-5]$', oil: '^[0-5]-[0-5]$' };
    return { on: this.careerConf().on, pay: 1, paymax: 3, stuff: 2, jobs: Object.fromEntries(Object.keys(JOBWORK).map((j) => [j, { days: days[j] || 7, show: show[j] || 8, look: look[j] || '^[0-9a-z.-]{1,60}$', menu: Object.fromEntries(Object.entries(JOBWORK[j].items).map(([id, x]) => [id, x.lv])) }])) };
  }
  jwAll() {
    if (!this.db.jobworks) { // 예시: 친구들이 며칠에 걸쳐 만든 것
      const day = (n) => iso(new Date(Date.now() - 86400000 * n)), kids = this.db.children.filter((c) => c.id !== 'c1' && c.village_name).map((c) => c.id), S = { wood: [['gable', '0-0', 5], ['mush', '1-0', 4], ['log', '0-2', 3], ['two', '2-1', 1], ['round', '3-4', 0]], car: [['open', '0-3', 5], ['fire', '0-1', 3], ['truck', '5-2', 2], ['jeep', '4-6', 0]], power: [['star', '0-0', 6], ['heart', '3-1', 4], ['tree', '1-2', 3], ['fish', '4-2', 1], ['moon', '5-0', 0]], build: [['square', '2020020220200204', 6], ['round', '5555500050425024', 5], ['brick', '1111100110411014', 3], ['fan', '2222233323442341', 1], ['dia', '0001001201241243', 0]], ship: [['sail', '0-0', 5], ['fisher', '1-1', 4], ['raft', '3-1', 2], ['ferry', '4-2', 1], ['tug', '0-3', 0]], oil: [['stripe', '0-0', 5], ['star', '5-1', 3], ['dot', '3-0', 1], ['heart', '0-3', 0]] };
      this.db.jobworks = Object.keys(JOBWORK).flatMap((job) => (S[job] || []).map(([item, look, n], i) => ({ job, item, look, spot: i, day: day(n), child: kids[(i * 2 + 1) % kids.length], seen: 0, cheers: [] }))).map((w, i) => ({ id: i + 1, ...w }));
    }
    return this.db.jobworks;
  }
  jwOn() { // 자리마다 가장 새로 만든 것 하나
    const c = this.jwConf(), top = new Map();
    for (const w of this.jwAll()) { const J = c.jobs[w.job]; if (!J || w.day <= iso(new Date(Date.now() - 86400000 * J.days))) continue; const k = `${w.job}.${w.spot}`, o = top.get(k); if (!o || o.id < w.id) top.set(k, w); }
    return [...top.values()];
  }
  jwCount(id) { const o = {}; for (const w of this.jwAll()) if (w.child === id) o[w.job] = (o[w.job] || 0) + 1; return o; }
  jwJson(me) {
    const c = this.jwConf(), k = this.careerOf(me), job = c.on && c.jobs[k.job] ? k.job : null, td = iso(new Date()), my = this.jwAll().filter((w) => w.child === me), t0 = new Date(td).getTime();
    return { conf: c, job, lv: job ? this.careerLv(me, job) : 0, bonus: job ? this.careerMini(me).bonus || 0 : 0, done: my.some((w) => w.job === job && w.day === td), fruits: this.child(me).fruits,
      works: this.jwOn().sort((a, b) => b.id - a.id).map((w) => ({ id: w.id, job: w.job, item: w.item, look: w.look, spot: w.spot, by: this.nameOf(w.child), me: w.child === me, age: Math.round((t0 - new Date(w.day).getTime()) / 86400000), cheers: w.cheers.length, cheered: w.cheers.some((q) => q.child === me && q.day === td) })),
      mine: { n: my.filter((w) => w.job === job).length, cheers: my.filter((w) => w.job === job).reduce((a, w) => a + w.cheers.filter((q) => q.child !== me).length, 0), fresh: my.reduce((a, w) => a + Math.max(0, w.cheers.filter((q) => q.paid).length - w.seen), 0) } };
  }
  kids_jobwork({ p_token, p_seen = false }) { const me = this.session(p_token, 'child'); if (p_seen) for (const w of this.jwAll()) if (w.child === me) w.seen = w.cheers.filter((q) => q.paid).length; return this.jwJson(me); }
  kids_jobwork_make({ p_token, p_job, p_item, p_look }) {
    const me = this.session(p_token, 'child'), c = this.jwConf(), J = c.jobs[p_job], k = this.careerOf(me), L = this.jwAll(), td = iso(new Date());
    if (!c.on) fail('CAREER_OFF');
    if (!J || J.menu[p_item] === undefined || !new RegExp(J.look).test(p_look || '')) fail('BAD_ITEM');
    if (k.job !== p_job) fail('JOBWORK_ONLY');
    if (this.careerLv(me, p_job) < J.menu[p_item]) fail('CRAFT_LEVEL');
    if (L.some((w) => w.child === me && w.job === p_job && w.day === td)) fail('JOBWORK_DAY');
    const now = this.jwOn().filter((w) => w.job === p_job), id = 1 + L.reduce((a, w) => Math.max(a, w.id), 0), G = this.worksDb().ledger, paid = this.careerMini(me).bonus || 0, sum = (a) => this.worksLedger().filter((l) => l.account === a).reduce((s, l) => s + l.amount, 0);
    let spot = Array.from({ length: J.show }, (_, i) => i).find((i) => !now.some((w) => w.spot === i));
    if (spot === undefined) spot = now.reduce((a, w) => (w.id < a.id ? w : a)).spot;
    L.push({ id, job: p_job, item: p_item, look: p_look, spot, day: td, child: me, seen: 0, cheers: [] });
    if (sum(p_job) - c.stuff >= 30) G.push({ account: p_job, day: td, kind: 'stuff', amount: -c.stuff, qty: 1, item: p_item });
    if (paid) { this.child(me).fruits += paid; if (sum('village') - paid >= 30) G.push({ account: 'village', day: td, kind: 'wage', amount: -paid, item: 'career', child: me }); }
    const q = k.certs[p_job], lv = this.careerConf().levels; q.n = (q.n || 0) + 1;
    const a = this.child(me).avatar; this.careerAvatar(me, p_job, !!(a && a.work));
    return { ...this.jwJson(me), made: id, paid, career: { ...this.careerMini(me), acc: p_job, n: q.n, up: lv.includes(q.n) }, avatar: this.child(me).avatar };
  }
  kids_jobwork_cheer({ p_token, p_work }) {
    const me = this.session(p_token, 'child'), c = this.jwConf(), td = iso(new Date()), w = this.jwOn().find((x) => x.id === p_work);
    if (!w) fail('JOBWORK_GONE');
    if (w.cheers.some((q) => q.child === me && q.day === td)) fail('JOBWORK_CHEERED');
    const paid = w.child !== me && w.cheers.filter((q) => q.paid).length < c.paymax, by = this.db.children.find((x) => x.id === w.child);
    w.cheers.push({ child: me, day: td, paid });
    if (paid && by) { by.fruits = (by.fruits || 0) + c.pay; this.worksDb().ledger.push({ account: w.job, day: td, kind: 'wage', amount: -c.pay, item: w.item, child: w.child }); }
    return this.jwJson(me);
  }
  // ---------- 제빵사의 오늘의 빵 (서버 sql/2026-12-27-baker.sql과 같은 규칙) ----------
  breadMenu(price) { const m = { price: Math.max(1, Math.ceil((3 * price) / 2)), eat: 60 }; return Object.fromEntries(Object.entries(BREADS).map(([id, b]) => [id, { lv: b.lv, deco: !!b.deco, ...m }])); }
  breadCount(id) { const T = this.breadTrays().filter((t) => t.child === id); return { trays: T.length, sold: T.reduce((a, t) => a + t.n - t.left, 0) }; }
  breadTrays() {
    if (!this.db.trays) { // 예시: 제빵사 친구가 어제와 오늘 구운 빵
      const td = iso(new Date()), yd = iso(new Date(Date.now() - 86400000)); this.careerDb();
      this.db.trays = this.db.careers.c2 ? [{ id: 1, child: 'c2', bread: 'croissant', deco: null, day: yd, n: 6, left: 2, seen: 4, buys: [] }, { id: 2, child: 'c2', bread: 'cake', deco: 'pink-berry', day: td, n: 6, left: 5, seen: 1, buys: [] }] : [];
    }
    return this.db.trays;
  }
  bakerJson(me) {
    const L = this.breadTrays(), k = this.careerOf(me), cc = this.careerConf(), td = iso(new Date()), from = iso(new Date(Date.now() - 86400000)), my = L.filter((t) => t.child === me);
    return { conf: { on: cc.on, tray: 6, per: 2, pay: 1, days: 2, menu: this.foodConf().special }, can: cc.on && k.job === 'bake', lv: this.careerLv(me, 'bake'), bonus: k.job === 'bake' ? this.careerMini(me).bonus || 0 : 0,
      baked: my.some((t) => t.day === td), fruits: this.child(me).fruits,
      trays: L.filter((t) => t.day >= from).sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id).map((t) => ({ id: t.id, bread: t.bread, deco: t.deco, by: this.nameOf(t.child), me: t.child === me, today: t.day === td, n: t.n, left: t.left, got: t.buys.filter((b) => b.child === me).length, yum: t.buys.filter((b) => b.yum).length, yummed: t.buys.some((b) => b.child === me && b.yum) })),
      mine: { trays: my.length, sold: my.reduce((a, t) => a + t.n - t.left, 0), shared: my.filter((t) => t.day < from).reduce((a, t) => a + t.left, 0), fresh: my.reduce((a, t) => a + Math.max(0, t.n - t.left - t.seen), 0), yum: my.reduce((a, t) => a + t.buys.filter((b) => b.yum).length, 0) } };
  }
  kids_baker({ p_token, p_seen = false }) { const me = this.session(p_token, 'child'); if (p_seen) for (const t of this.breadTrays()) if (t.child === me) t.seen = t.n - t.left; return this.bakerJson(me); }
  kids_baker_bake({ p_token, p_bread, p_deco = null }) {
    const me = this.session(p_token, 'child'), k = this.careerOf(me), m = this.foodConf().special[p_bread], L = this.breadTrays(), td = iso(new Date());
    if (!this.careerConf().on) fail('CAREER_OFF');
    if (!m || m.deco !== (p_deco != null) || (p_deco != null && !/^(white|pink|choco|mint)-(berry|cherry|cookie|star)$/.test(p_deco))) fail('BAD_ITEM');
    if (k.job !== 'bake') fail('BAKER_ONLY');
    if (this.careerLv(me, 'bake') < m.lv) fail('CRAFT_LEVEL');
    if (L.some((t) => t.child === me && t.day === td)) fail('BAKER_DAY');
    const id = 1 + L.reduce((a, t) => Math.max(a, t.id), 0), G = this.worksDb().ledger, paid = this.careerMini(me).bonus || 0, sum = (a) => this.worksLedger().filter((l) => l.account === a).reduce((s, l) => s + l.amount, 0);
    L.push({ id, child: me, bread: p_bread, deco: p_deco, day: td, n: 6, left: 6, seen: 0, buys: [] });
    if (sum('bake') - 6 >= 30) G.push({ account: 'bake', day: td, kind: 'stuff', amount: -6, qty: 6, item: p_bread });
    if (paid) { this.child(me).fruits += paid; if (sum('village') - paid >= 30) G.push({ account: 'village', day: td, kind: 'wage', amount: -paid, item: 'career', child: me }); }
    const c = k.certs.bake, lv = this.careerConf().levels; c.n = (c.n || 0) + 1;
    const a = this.child(me).avatar; this.careerAvatar(me, 'bake', !!(a && a.work));
    return { ...this.bakerJson(me), made: id, paid, career: { ...this.careerMini(me), acc: 'bake', n: c.n, up: lv.includes(c.n) }, avatar: this.child(me).avatar };
  }
  kids_baker_buy({ p_token, p_tray }) {
    const me = this.session(p_token, 'child'), t = this.breadTrays().find((x) => x.id === p_tray), from = iso(new Date(Date.now() - 86400000)), c = this.foodConf(), kid = this.child(me);
    if (!t || t.day < from) fail('BAKER_GONE');
    if (t.child === me) fail('BAKER_SELF');
    if (t.left < 1) fail('BAKER_SOLD');
    if (t.buys.filter((b) => b.child === me).length >= 2) fail('BAKER_PER');
    const price = c.special[t.bread].price, tax = (price * c.tax) / 100, td = iso(new Date()), G = this.worksDb().ledger, by = this.db.children.find((x) => x.id === t.child);
    if (kid.fruits < price) fail('NO_FRUIT');
    this.foodAdd(me, t.bread, 1); kid.fruits -= price; t.left--; t.buys.push({ child: me, yum: false });
    if (tax > 0) G.push({ account: 'village', day: td, kind: 'tax', amount: tax, item: t.bread });
    G.push({ account: 'bake', day: td, kind: 'sale', amount: price - tax, qty: 1, item: t.bread }, { account: 'bake', day: td, kind: 'wage', amount: -1, item: t.bread, child: t.child });
    if (by) by.fruits = (by.fruits || 0) + 1;
    this.foodLog(me, 'buy', 1);
    return { ...this.bakerJson(me), bought: t.bread, food: this.foodJson(me) };
  }
  kids_baker_yum({ p_token, p_tray }) {
    const me = this.session(p_token, 'child'), t = this.breadTrays().find((x) => x.id === p_tray), b = t && t.buys.find((x) => x.child === me);
    if (!b) fail('NOT_FOUND');
    if (!t.buys.some((x) => x.child === me && x.yum)) b.yum = true;
    return this.bakerJson(me);
  }
  // ---------- 배고픔과 진숲 방앗간·빵집 (서버 sql/2026-12-08-bakery.sql과 같다) ----------
  foodConf() {
    const v = this.db.foodConf || {}, n = (x, d, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : d);
    return { price: n(v.price, 2, 1, 5), hunger: n(v.on, 1, 0, 1) === 1, minutes: n(v.minutes, 40, 20, 120), mill: 3, bake: 2, eat: 40, dish: 20, hungry: 30, peckish: 60, full: 95,
      stuff: 1, give_day: 5, tax: this.worksConf().tax, snack: 3, snack_day: 10,
      menu: Object.fromEntries([['riceball', 1], ['porridge', 2], ['sandwich', 3]].map(([id, k]) => [id, { price: Math.max(1, Math.ceil((k * n(v.price, 2, 1, 5)) / 2)), eat: k * 20 }])),
      special: this.breadMenu(n(v.price, 2, 1, 5)) };
  }
  foodsOf(me) {
    const out = {};
    for (const [k, n] of Object.entries(((this.db.food || {})[me]) || {})) if (n > 0) out[k] = n;
    return out;
  }
  foodAdd(me, food, n) {
    this.db.food = this.db.food || {};
    const f = this.db.food[me] || (this.db.food[me] = {});
    const v = (f[food] || 0) + n;
    if (v < 0) fail('NO_FOOD');
    if (v > 99) fail('BAG_FULL');
    f[food] = v;
  }
  // 길가 나무 열매 (2026-12-09, sql/2026-12-09-tree-snack.sql과 같은 규칙)
  kids_food_snack({ p_token }) { return this.snackFill(this.session(p_token, 'child')); }
  // 우리 집 식탁 요리 먹기 (2026-12-09, sql/2026-12-09-home-dish-eat.sql): 나무 열매와 같은 간식 몫
  kids_home_dish_eat({ p_token, p_table, p_slot }) {
    const me = this.session(p_token, 'child');
    const d = (this.db.homeDishes || {})[`${me}|${p_table}|${p_slot}`];
    if (!d || !d.on) fail('NOT_FOUND');
    const r = this.snackFill(me);
    if (r.fast) fail('TOO_FAST');
    d.on = false;
    return { ...r, name: d.name, table: p_table, slot: p_slot };
  }
  snackFill(me) {
    const c = this.foodConf();
    if (!c.hunger) return { filled: false, off: true };
    const H = this.hungerOf(me), mine = (this.db.foodLog || []).filter((l) => l.child === me && l.kind === 'snack');
    if (mine.some((l) => Date.now() - new Date(l.at).getTime() < 20000)) return { filled: false, fast: true, full: H.belly };
    const n = mine.filter((l) => l.at >= startOfToday()).length;
    if (n >= c.snack_day) return { filled: false, left: 0, full: H.belly };
    const full = this.hungerAdd(me, c.snack);
    this.foodLog(me, 'snack', 1);
    return { filled: true, add: c.snack, left: c.snack_day - n - 1, full };
  }
  foodLog(me, kind, n) { (this.db.foodLog || (this.db.foodLog = [])).push({ child: me, kind, n, at: nowIso() }); }
  hungerOf(me) {
    this.db.hunger = this.db.hunger || {};
    return this.db.hunger[me] || (this.db.hunger[me] = { belly: 100, tick: Date.now() });
  }
  hungerAdd(me, n) { const H = this.hungerOf(me); H.belly = Math.min(100, H.belly + n); H.ate = Date.now(); return H.belly; }
  breadGiftLeft(me) {
    const t0 = startOfToday();
    return Math.max(0, 5 - (this.db.gifts || []).filter((g) => g.from === me && g.item === 'bread' && g.at >= t0).reduce((a, g) => a + g.n, 0));
  }
  foodJson(me) {
    // 체험판: 처음 한 번 밀 6단과 빵 1개를 넣어 두어 방앗간과 빵집을 바로 해 볼 수 있게 한다
    this.db.foodSeed = this.db.foodSeed || {};
    if (!this.db.foodSeed[me]) { this.db.foodSeed[me] = true; this.addCrop(me, 'wheat', 6); this.foodAdd(me, 'bread', 1); }
    return { full: Math.round(this.hungerOf(me).belly * 100) / 100, foods: this.foodsOf(me), wheat: this.cropsOf(me).wheat || 0, conf: this.foodConf(),
      give_left: this.breadGiftLeft(me), fruits: this.child(me).fruits };
  }
  kids_food({ p_token }) { return this.foodJson(this.session(p_token, 'child')); }
  kids_hunger_tick({ p_token }) {
    const me = this.session(p_token, 'child'), H = this.hungerOf(me), c = this.foodConf(), dt = (Date.now() - H.tick) / 1000;
    if (dt < 20) return this.foodJson(me);
    if (dt <= 180 && c.hunger) H.belly = Math.max(0, Math.round((H.belly - (Math.min(dt, 90) / 60) * ((100 - c.hungry) / c.minutes)) * 100) / 100);
    H.tick = Date.now();
    return this.foodJson(me);
  }
  kids_food_eat({ p_token, p_food }) {
    const me = this.session(p_token, 'child'), c = this.foodConf();
    const sp = { ...c.menu, ...c.special };
    if (p_food !== 'bread' && !sp[p_food]) fail('BAD_ITEM');
    if (this.hungerOf(me).belly > c.full) fail('FULL');
    if (!((this.foodsOf(me)[p_food] || 0) > 0)) fail('NO_FOOD');
    this.foodAdd(me, p_food, -1);
    this.hungerAdd(me, p_food === 'bread' ? c.eat : sp[p_food].eat); this.foodLog(me, 'eat', 1);
    return { ...this.foodJson(me), ate: p_food };
  }
  kids_mill({ p_token, p_n }) {
    const me = this.session(p_token, 'child'), c = this.foodConf(), n = p_n || 0;
    if (!Number.isInteger(n) || n < 1 || n > 10) fail('BAD_ITEM');
    const w = n * c.mill;
    if ((this.cropsOf(me).wheat || 0) < w) fail('NO_WHEAT');
    this.addCrop(me, 'wheat', -w);
    this.foodAdd(me, 'flour', n); this.foodLog(me, 'mill', n);
    return { ...this.foodJson(me), crops: this.cropsOf(me), made: n };
  }
  kids_bake({ p_token, p_n }) {
    const me = this.session(p_token, 'child'), c = this.foodConf(), n = p_n || 0;
    if (!Number.isInteger(n) || n < 1 || n > 5) fail('BAD_ITEM');
    if ((this.foodsOf(me).flour || 0) < n) fail('NO_FOOD');
    this.foodAdd(me, 'flour', -n); this.foodAdd(me, 'bread', n * c.bake); this.foodLog(me, 'bake', n * c.bake);
    return { ...this.foodJson(me), made: n * c.bake };
  }
  kids_bread_buy({ p_token, p_n }) {
    const me = this.session(p_token, 'child'), c = this.foodConf(), n = p_n || 0;
    if (!Number.isInteger(n) || n < 1 || n > 5) fail('BAD_ITEM');
    const price = n * c.price, kid = this.child(me);
    if (kid.fruits < price) fail('NO_FRUIT');
    this.foodAdd(me, 'bread', n);
    kid.fruits -= price;
    const tax = (price * c.tax) / 100, td = iso(new Date()), L = this.worksDb().ledger;
    if (tax > 0) L.push({ account: 'village', day: td, kind: 'tax', amount: tax, item: 'bread' });
    L.push({ account: 'bake', day: td, kind: 'sale', amount: price - tax, qty: n, item: 'bread' }, { account: 'bake', day: td, kind: 'stuff', amount: -c.stuff * n, qty: n, item: 'bread' });
    this.foodLog(me, 'buy', n);
    return { ...this.foodJson(me), bought: n };
  }
  // 빵 말고 다른 먹을거리 (서버 sql/2026-12-22-food-menu.sql과 같다)
  kids_food_buy({ p_token, p_food, p_n }) {
    const me = this.session(p_token, 'child'), c = this.foodConf(), n = p_n || 0, m = c.menu[p_food];
    if (!m || !Number.isInteger(n) || n < 1 || n > 5) fail('BAD_ITEM');
    const price = n * m.price, kid = this.child(me);
    if (kid.fruits < price) fail('NO_FRUIT');
    this.foodAdd(me, p_food, n);
    kid.fruits -= price;
    const tax = (price * c.tax) / 100, td = iso(new Date()), L = this.worksDb().ledger;
    if (tax > 0) L.push({ account: 'village', day: td, kind: 'tax', amount: tax, item: p_food });
    L.push({ account: 'bake', day: td, kind: 'sale', amount: price - tax, qty: n, item: p_food }, { account: 'bake', day: td, kind: 'stuff', amount: (-c.stuff * n * m.eat) / 40, qty: n, item: p_food });
    this.foodLog(me, 'buy', n);
    return { ...this.foodJson(me), bought: n };
  }
  kids_food_give({ p_token, p_to, p_n, p_msg }) {
    const me = this.session(p_token, 'child'), n = p_n || 0;
    const to = this.db.children.find((x) => x.id === p_to && x.village_name);
    if (!to || p_to === me) fail('NOT_FOUND');
    if (!Number.isInteger(n) || n < 1 || n > 5 || !['thanks', 'bday', 'cheer', 'play', 'bless', 'best'].includes(p_msg)) fail('BAD_GIFT');
    this.db.gifts = this.db.gifts || [];
    if (this.db.gifts.some((g) => g.from === me && Date.now() - Date.parse(g.at) < 3000)) fail('TOO_FAST');
    if (this.breadGiftLeft(me) < n) fail('BREAD_GIFT_DAY');
    if ((this.foodsOf(me).bread || 0) < n) fail('NO_FOOD');
    if ((this.foodsOf(p_to).bread || 0) + n > 99) fail('BAG_FULL_TO');
    this.foodAdd(me, 'bread', -n); this.foodAdd(p_to, 'bread', n);
    this.db.gifts.push({ id: Date.now(), from: me, to: p_to, n, item: 'bread', msg: p_msg, at: nowIso(), seen: false });
    this.foodLog(me, 'give', n); this.foodLog(p_to, 'got', n);
    return { ...this.foodJson(me), gave: n };
  }
  kids_t_food({ p_token }) {
    this.session(p_token, 'teacher');
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - start.getDay()); // 이번 주 일요일
    const w = (this.db.foodLog || []).filter((l) => Date.parse(l.at) >= start.getTime()), week = {}, by = (k) => {
      const m = {};
      for (const l of w.filter((x) => x.kind === k)) m[l.child] = (m[l.child] || 0) + l.n;
      return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, n]) => ({ name: (this.db.children.find((x) => x.id === id) || {}).village_name || '?', n }));
    };
    for (const l of w) week[l.kind] = (week[l.kind] || 0) + l.n;
    const live = Object.values(this.db.hunger || {}).filter((H) => Date.now() - H.tick < 600000), c = this.foodConf();
    return { conf: c, week, now: { playing: live.length, hungry: live.filter((H) => H.belly < c.hungry).length, peckish: live.filter((H) => H.belly >= c.hungry && H.belly < c.peckish).length },
      bakers: by('bake'), sharers: by('give'), cash: this.worksLedger().filter((l) => l.account === 'bake').reduce((a, l) => a + l.amount, 0) };
  }
  kids_t_food_set({ p_token, p_price, p_on, p_minutes }) {
    this.session(p_token, 'teacher');
    const bad = (x, lo, hi) => x != null && (!Number.isInteger(x) || x < lo || x > hi);
    if (bad(p_price, 1, 5) || bad(p_on, 0, 1) || bad(p_minutes, 20, 120)) fail('BAD_FOOD');
    const v = this.db.foodConf || (this.db.foodConf = {});
    if (p_price != null) v.price = p_price;
    if (p_on != null) v.on = p_on;
    if (p_minutes != null) v.minutes = p_minutes;
    return this.kids_t_food({ p_token });
  }
  // ---------- 선생님 공지 (서버 kids_notices, kids_t_notice_*와 같다) ----------
  noticeList(all) {
    const since = Date.now() - 60 * 86400000;
    return (this.db.notices || []).filter((n) => all || (!n.hidden && Date.parse(n.at) > since)).sort((a, b) => b.id - a.id).slice(0, all ? 50 : 20)
      .map((n) => ({ id: n.id, body: n.body, at: n.at, hidden: !!n.hidden }));
  }
  kids_notices({ p_token }) { this.session(p_token, 'child'); return this.noticeList(false); }
  kids_t_notices({ p_token }) { this.session(p_token, 'teacher'); return this.noticeList(true); }
  kids_t_notice_add({ p_token, p_body }) {
    this.session(p_token, 'teacher');
    const b = String(p_body || '').trim();
    if (b.length < 1 || b.length > 300) fail('BAD_NOTICE');
    (this.db.notices || (this.db.notices = [])).push({ id: Date.now(), body: b, at: nowIso(), hidden: false });
    return this.noticeList(true);
  }
  kids_t_notice_hide({ p_token, p_id, p_hide }) {
    this.session(p_token, 'teacher');
    const n = (this.db.notices || []).find((x) => x.id === p_id);
    if (n) n.hidden = p_hide !== false;
    return this.noticeList(true);
  }
  // ---------- 선물: 친구에게 열매 주기 ----------
  giftLeft(me) {
    const t0 = startOfToday();
    return Math.max(0, GIFT.day - (this.db.gifts || []).filter((g) => g.from === me && !g.item && g.msg !== 'xmas' && g.at >= t0).reduce((a, g) => a + g.n, 0));
  }
  kids_gift_send({ p_token, p_to, p_n, p_msg }) {
    const me = this.session(p_token, 'child');
    const to = this.db.children.find((c) => c.id === p_to);
    if (!to || p_to === me || !to.village_name) fail('NOT_FOUND');
    if (!Number.isInteger(p_n) || p_n < 1 || p_n > GIFT.max || !GIFT_MSGS[p_msg]) fail('BAD_GIFT');
    this.db.gifts = this.db.gifts || [];
    if (this.db.gifts.some((g) => g.from === me && Date.now() - Date.parse(g.at) < 3000)) fail('TOO_FAST');
    const left = this.giftLeft(me);
    if (p_n > left) fail('GIFT_DAY');
    const c = this.child(me);
    if (c.fruits < p_n) fail('NO_FRUIT');
    c.fruits -= p_n;
    to.fruits = (to.fruits || 0) + p_n;
    this.db.gifts.push({ id: Date.now(), from: me, to: p_to, n: p_n, msg: p_msg, at: nowIso(), seen: false });
    return { fruits: c.fruits, gift_left: left - p_n };
  }
  kids_gift_inbox({ p_token }) {
    const me = this.session(p_token, 'child');
    const list = (this.db.gifts || []).filter((g) => g.to === me && !g.seen);
    list.forEach((g) => { g.seen = true; });
    const cf = (this.db.crafts || []).filter((w) => w.owner === me && !w.seen); cf.forEach((w) => { w.seen = true; });
    return { crafts: cf.map((w) => ({ name: this.nameOf(w.maker), item: w.item, msg: w.msg })), gifts: list.map((g) => ({ from: g.from, name: (this.db.children.find((c) => c.id === g.from) || {}).village_name || (g.msg === 'xmas' ? '선생님' : '친구'), n: g.n, msg: g.msg, item: g.item || null, at: g.at })),
      fruits: this.child(me).fruits };
  }
  kids_item_use({ p_token, p_item }) {
    const me = this.session(p_token, 'child');
    const bag = ((this.db.items || {})[me]) || {};
    if (!String(p_item || '').startsWith('fw_')) fail('BAD_ITEM');
    this.usedAt = this.usedAt || {};
    if (this.usedAt[me] && Date.now() - this.usedAt[me] < 2000) fail('TOO_FAST');
    if (!(bag[p_item] > 0)) fail('NO_ITEM');
    bag[p_item] -= 1;
    this.usedAt[me] = Date.now();
    return { item: p_item, left: bag[p_item] };
  }
  // 데리고 다닐 애완동물 한 마리 (예전 화면용, null이면 모두 집에서 쉰다)
  kids_pet_set({ p_token, p_pet }) {
    const me = this.session(p_token, 'child');
    if (p_pet && !(((this.db.items || {})[me] || {})[p_pet] > 0 && String(p_pet).startsWith('pet_'))) fail('NO_PET');
    const c = this.child(me);
    c.pet = p_pet || null;
    c.pets = p_pet ? [p_pet] : [];
    return { pet: p_pet || null };
  }
  // 데리고 다닐 애완동물 (가진 동물 모두, 순서대로. 서버처럼 100마리를 울타리로 둔다)
  kids_pets_set({ p_token, p_pets }) {
    const me = this.session(p_token, 'child');
    const list = p_pets || [];
    if (!Array.isArray(list) || list.length > 100 || list.some((x) => !x) || new Set(list).size !== list.length) fail('BAD_PETS');
    const bag = (this.db.items || {})[me] || {};
    if (list.some((x) => !String(x).startsWith('pet_') || !(bag[x] > 0))) fail('NO_PET');
    const c = this.child(me);
    c.pets = [...list];
    c.pet = c.pets[0] || null;
    return { pet: c.pet, pets: petsJson(c) };
  }
  // 다른 마을로 입양 보내기 (예전 되팔기): 새 식구가 정가의 반(열매 15개)을 보내 준다
  kids_pet_sell({ p_token, p_pet }) {
    const me = this.session(p_token, 'child');
    const got = Math.floor((ITEM_PRICE[p_pet] || 0) / 2);
    const bag = (this.db.items || {})[me] || {};
    if (!String(p_pet || '').startsWith('pet_') || got < 1 || !(bag[p_pet] > 0)) fail('NO_PET');
    delete bag[p_pet];
    const c = this.child(me);
    dropPet(c, p_pet);
    c.fruits += got;
    this.db.sellLog = this.db.sellLog || [];
    this.db.sellLog.push({ id: Date.now(), child: me, kind: 'pet', item: p_pet, n: 1, fruits: got, at: nowIso() });
    return { ...this.kids_shop({ p_token }), got };
  }
  petGiftLeft(me) {
    const t0 = startOfToday();
    return Math.max(0, 3 - (this.db.gifts || []).filter((g) => g.from === me && g.item && g.item !== 'bread' && g.at >= t0).length);
  }
  // 친구에게 애완동물 선물하기 (이름도 함께 간다. 친구가 세 마리보다 적게 데리고 다니면 바로 따라다닌다)
  kids_pet_gift({ p_token, p_to, p_pet, p_msg }) {
    const me = this.session(p_token, 'child');
    const to = this.db.children.find((c) => c.id === p_to);
    if (!to || p_to === me || !to.village_name) fail('NOT_FOUND');
    if (!GIFT_MSGS[p_msg] || !PET_IDS.includes(p_pet)) fail('BAD_GIFT');
    this.db.gifts = this.db.gifts || [];
    if (this.db.gifts.some((g) => g.from === me && Date.now() - Date.parse(g.at) < 3000)) fail('TOO_FAST');
    if (this.petGiftLeft(me) < 1) fail('PET_GIFT_DAY');
    this.db.items = this.db.items || {};
    const bag = this.db.items[me] || {};
    if (!(bag[p_pet] > 0)) fail('NO_PET');
    const tb = this.db.items[p_to] || (this.db.items[p_to] = {});
    if (tb[p_pet] > 0) fail('HAVE_PET_TO');
    const c = this.child(me);
    const name = (c.pet_names || {})[p_pet] || null;
    delete bag[p_pet];
    dropPet(c, p_pet);
    tb[p_pet] = 1;
    to.pet_names = { ...(to.pet_names || {}) };
    if (name) to.pet_names[p_pet] = name; else delete to.pet_names[p_pet];
    const tl = petsOf(to);
    if (!tl.includes(p_pet)) tl.push(p_pet); // 받은 동물은 늘 따라다닌다 (2026-12-05 전에는 세 마리보다 적을 때만)
    to.pets = tl;
    to.pet = tl[0] || null;
    this.db.gifts.push({ id: Date.now(), from: me, to: p_to, n: 0, item: p_pet, msg: p_msg, at: nowIso(), seen: false });
    return { ...this.kids_shop({ p_token }), pet_gift_left: this.petGiftLeft(me) };
  }
  // ---------- 동물 돌보기: 옷, 친해지기 (서버 sql/2026-12-24-pet-care.sql과 같다) ----------
  petBonds(me) {
    const today = iso(new Date()), out = {};
    for (const [k, b] of Object.entries((this.db.petBond || {})[me] || {})) out[k] = { pts: b.pts, hug: b.hug === today, feed: b.feed === today, walk: b.walk === today };
    return out;
  }
  kids_pet_care({ p_token }) {
    const me = this.session(p_token, 'child'), bag = (this.db.items || {})[me] || {};
    return { wear: JSON.parse(JSON.stringify(this.child(me).pet_wear || {})), bond: this.petBonds(me), have: PETWEAR_IDS.filter((id) => bag[id] > 0) };
  }
  kids_pet_wear({ p_token, p_pet, p_wear }) {
    const me = this.session(p_token, 'child'), bag = (this.db.items || {})[me] || {}, c = this.child(me);
    if (!String(p_pet || '').startsWith('pet_') || !(bag[p_pet] > 0)) fail('NO_PET');
    if (!p_wear || typeof p_wear !== 'object') fail('BAD_WEAR');
    const w = {};
    for (const s of Object.keys(PW_SLOTS)) {
      const id = p_wear[s] || '';
      if (!id) continue;
      if (!PETWEAR[id] || PETWEAR[id].slot !== s) fail('BAD_WEAR');
      if (!(bag[id] > 0)) fail('NEED_PETWEAR');
      w[s] = id;
    }
    c.pet_wear = { ...(c.pet_wear || {}) };
    if (Object.keys(w).length) c.pet_wear[p_pet] = w; else delete c.pet_wear[p_pet];
    return { wear: JSON.parse(JSON.stringify(c.pet_wear)) };
  }
  kids_pet_bond({ p_token, p_pet, p_kind }) {
    const me = this.session(p_token, 'child'), bag = (this.db.items || {})[me] || {}, today = iso(new Date());
    if (!BOND_POINTS[p_kind]) fail('BAD_KIND');
    if (!String(p_pet || '').startsWith('pet_') || !(bag[p_pet] > 0)) fail('NO_PET');
    if (p_kind === 'walk' && !(bag.pw_leash > 0)) fail('NEED_PETWEAR');
    this.db.petBond = this.db.petBond || {};
    const all = this.db.petBond[me] || (this.db.petBond[me] = {}), b = all[p_pet] || (all[p_pet] = { pts: 0 });
    let got = 0;
    if (b[p_kind] !== today) { b[p_kind] = today; got = BOND_POINTS[p_kind]; b.pts += got; }
    return { item: p_pet, got, bond: this.petBonds(me) };
  }
  kids_pet_name({ p_token, p_pet, p_name }) {
    const me = this.session(p_token, 'child');
    if (!p_pet || !String(p_pet).startsWith('pet_') || !(((this.db.items || {})[me] || {})[p_pet] > 0)) fail('NO_PET');
    const c = this.child(me);
    c.pet_names = c.pet_names || {};
    const v = String(p_name || '').replace(/\s+/g, ' ').trim();
    if (!v) delete c.pet_names[p_pet];
    else {
      if (!PET_NAME_OK.test(v) || cleanChat(v) !== v) fail('BAD_PET_NAME');
      c.pet_names[p_pet] = v;
    }
    return { pet_names: { ...c.pet_names } };
  }
  // ---------- 내 집 ----------
  homeItems(me) {
    const out = {};
    for (const [k, n] of Object.entries(((this.db.items || {})[me]) || {})) if (n > 0 && HOME_ITEMS[k]) out[k] = n;
    return out;
  }
  // 집 모양: 지은 방(지은 차례)과 방마다 벽지·바닥 (서버 kids_homes.rooms, style)
  homePlan(id) {
    this.db.homePlans = this.db.homePlans || {};
    const p = this.db.homePlans[id] || (this.db.homePlans[id] = { rooms: [], style: {}, plan2: true });
    // 복도 있는 집으로 바뀌기 전에 지은 방의 가구를 새 방 자리로 (한 번만. 서버의 2026-11-16 이전과 같다)
    if (!p.plan2) {
      p.plan2 = true;
      if (p.rooms.length && this.db.homes && this.db.homes[id]) this.db.homes[id] = migrateLayout(this.db.homes[id], p.rooms);
      this.save && this.save();
    }
    return p;
  }
  // 산 집 모양 (서버 kids__houses와 같다)
  housesOf(me) { const bag = (this.db.items || {})[me] || {}; return HOUSE_IDS.filter((s) => (bag[houseItem(s)] || 0) > 0).sort(); }
  // 집 모양 보기와 바꾸기 (서버 kids_home_look과 같다)
  kids_home_look({ p_token, p_style = null, p_roof = null }) {
    const me = this.session(p_token, 'child');
    const pl = this.homePlan(me);
    const look = pl.look || {};
    if (p_style != null || p_roof != null) {
      const s = p_style ?? look.s ?? 'cabin', c = p_roof ?? look.c ?? 'auto';
      if (!HOUSE_STYLES[s] || !ROOF_COLORS[c]) fail('BAD_LOOK');
      if (!isFreeHouse(s) && !this.housesOf(me).includes(s)) fail('NEED_HOUSE');
      pl.look = { s, c };
    }
    return { look: { ...(pl.look || {}) }, houses: this.housesOf(me) };
  }
  kids_home({ p_token }) {
    const me = this.session(p_token, 'child');
    this.db.homes = this.db.homes || {};
    const pl = this.homePlan(me), sale = this.saleNow();
    return { layout: JSON.parse(JSON.stringify(this.db.homes[me] || [])), items: this.homeItems(me), fruits: this.child(me).fruits, crops: this.cropsOf(me), now: Date.now(),
      rooms: roomsOut(pl), style: JSON.parse(JSON.stringify(pl.style)), look: { ...(pl.look || {}) }, houses: this.housesOf(me), sale, locked: !!(this.db.homeLock || {})[me],
      build: Object.fromEntries([...BUILD_IDS, 'up'].map((k) => [k, salePrice(SPACES[k].price, sale)])), build_base: Object.fromEntries([...BUILD_IDS, 'up'].map((k) => [k, SPACES[k].price])),
      rest_pets: restPets(this.db, me), crafts: this.craftNames(me) };
  }
  // 집 넓히기 공사 (서버 kids_home_build와 같다)
  kids_home_build({ p_token, p_space }) {
    const me = this.session(p_token, 'child');
    if (!BUILD_IDS.includes(p_space) && p_space !== 'up') fail('BAD_SPACE');
    const pl = this.homePlan(me);
    if ((p_space === 'up' ? pl.up : pl.rooms.includes(p_space)) || roomsOut(pl).length >= 6) fail('BUILT');
    const price = salePrice(SPACES[p_space].price, this.saleNow());
    const c = this.child(me);
    if (c.fruits < price) fail('NO_FRUIT');
    c.fruits -= price;
    if (p_space === 'up') pl.up = true; // 2층 방 (서버는 rooms 끝에 'up'을 더한다)
    else pl.rooms = cleanRooms([...pl.rooms, p_space]);
    this.db.shopLog = this.db.shopLog || [];
    this.db.shopLog.push({ id: Date.now(), child: me, item: `home_${p_space}`, n: 1, price, at: nowIso() });
    return { rooms: roomsOut(pl), fruits: c.fruits, price };
  }
  // 벽지와 바닥 (서버 kids_home_style과 같다)
  kids_home_style({ p_token, p_space, p_wall, p_floor }) {
    const me = this.session(p_token, 'child');
    const pl = this.homePlan(me);
    if (!(p_space === 'room' || (p_space === 'up' ? pl.up : INDOOR.includes(p_space) && pl.rooms.includes(p_space)))) fail('BAD_SPACE');
    if (!WALLS[p_wall] || !FLOORS[p_floor]) fail('BAD_STYLE');
    pl.style = { ...pl.style, [p_space]: { w: p_wall, f: p_floor } };
    return { style: JSON.parse(JSON.stringify(pl.style)) };
  }
  // ---------- 밭: 수확 바구니, 물 주기, 거두기, 나눔 수레 (서버 kids_garden_*, kids_crop_share, kids_share_*와 같다) ----------
  cropsOf(me) {
    const out = {};
    for (const [k, n] of Object.entries(((this.db.crops || {})[me]) || {})) if (n > 0) out[k] = n;
    return out;
  }
  addCrop(me, crop, n) {
    this.db.crops = this.db.crops || {};
    const c = this.db.crops[me] || (this.db.crops[me] = {});
    c[crop] = Math.max(0, Math.min(999, (c[crop] || 0) + n));
  }
  plantOf(me, id) {
    const layout = ((this.db.homes || {})[me]) || [];
    const i = layout.findIndex((e) => e.id === id);
    if (i < 0 || !isSeed(layout[i].k)) fail('NO_PLANT');
    return { layout, i, e: layout[i] };
  }
  kids_garden_water({ p_token, p_id }) {
    const me = this.session(p_token, 'child');
    const { e } = this.plantOf(me, p_id);
    if (grownH(e) >= needH(e)) fail('RIPE');
    if (e.w && Date.now() - e.w < 12 * 3600000) fail('WATERED');
    e.g = (e.g || 0) + 6;
    e.w = Date.now();
    return { id: p_id, plant: growOf(e), now: Date.now() };
  }
  // 비가 밭에 물을 준다 (서버 kids_garden_rain과 같다)
  kids_garden_rain({ p_token }) {
    const me = this.session(p_token, 'child');
    const layout = ((this.db.homes || {})[me]) || [];
    let n = 0;
    for (const e of layout) {
      if (!isSeed(e.k) || !CROPS[e.k] || grownH(e) >= needH(e) || (e.w && Date.now() - e.w < 12 * 3600000)) continue;
      e.g = (e.g || 0) + 6; e.w = Date.now(); n++;
    }
    return { n, now: Date.now(), plants: layout.filter((e) => isSeed(e.k)).map((e) => ({ id: e.id, ...growOf(e) })) };
  }
  kids_garden_harvest({ p_token, p_id }) {
    const me = this.session(p_token, 'child');
    const { layout, i, e } = this.plantOf(me, p_id);
    const c = CROPS[e.k] || {};
    if (!c.crop) fail('NOT_CROP');
    if (grownH(e) < needH(e)) fail('NOT_RIPE');
    this.addCrop(me, c.crop, c.yield);
    const n = (e.n || 0) + 1;
    const done = c.picks > 0 && n >= c.picks; // 꽃(picks 0)은 끝없이 다시 핀다
    if (done) {
      layout.splice(i, 1);
      const bag = this.db.items[me] || {};
      if (bag[e.k] > 0) bag[e.k] -= 1;
    } else {
      delete e.g; delete e.w;
      e.t = Date.now();
      e.n = n;
    }
    return { id: p_id, crop: c.crop, got: c.yield, done, picks: n, plant: done ? null : growOf(e), crops: this.cropsOf(me), items: this.homeItems(me), now: Date.now() };
  }
  kids_crop_share({ p_token, p_crop, p_n }) {
    const me = this.session(p_token, 'child');
    if (!VEG_IDS.includes(p_crop) || !Number.isInteger(p_n) || p_n < 1 || p_n > 10) fail('BAD_ITEM');
    this.db.shares = this.db.shares || [];
    const mine = this.db.shares.filter((x) => x.child === me);
    if (mine.some((x) => Date.now() - Date.parse(x.at) < 3000)) fail('TOO_FAST');
    if (mine.filter((x) => x.at >= startOfToday()).length >= 10) fail('SHARE_DAY');
    if ((this.cropsOf(me)[p_crop] || 0) < p_n) fail('NO_CROP');
    this.addCrop(me, p_crop, -p_n);
    const id = Date.now();
    this.db.shares.push({ id, child: me, crop: p_crop, n: p_n, at: nowIso(), eats: [] });
    return { id, crops: this.cropsOf(me) };
  }
  shareEaters(x) { return x.eats.map((e) => (this.db.children.find((c) => c.id === e.child) || {}).village_name).filter(Boolean); }
  kids_share_table({ p_token }) {
    const me = this.session(p_token, 'child');
    const week = Date.now() - 7 * 86400000;
    return (this.db.shares || []).filter((x) => Date.parse(x.at) > week && x.eats.length < x.n).slice(-4).reverse().map((x) => ({
      id: x.id, crop: x.crop, n: x.n, by: (this.db.children.find((c) => c.id === x.child) || {}).village_name, me: x.child === me,
      eaten: x.eats.length, eaters: this.shareEaters(x).slice(0, 10), ate: x.eats.some((e) => e.child === me) }));
  }
  kids_share_eat({ p_token, p_share }) {
    const me = this.session(p_token, 'child');
    const x = (this.db.shares || []).find((y) => y.id === p_share) || fail('NOT_FOUND');
    if (x.child === me) fail('OWN_SHARE');
    if (x.eats.some((e) => e.child === me)) fail('ATE_SHARE');
    if (x.eats.length >= x.n) fail('ALL_EATEN');
    x.eats.push({ child: me, at: nowIso() });
    return { id: x.id, crop: x.crop, n: x.n, eaten: x.eats.length, eaters: this.shareEaters(x).slice(0, 10) };
  }
  // 이웃 마을 집 목록 (서버 kids_neighbors와 같다. 체험판에는 예시 이웃 열둘이 더 있다)
  kids_neighbors({ p_token }) {
    const me = this.session(p_token, 'child');
    this.seedNotes();
    const kids = this.db.children.filter((c) => c.village_name && c.avatar)
      .map((c) => ({ id: c.id, name: c.village_name, avatar: c.avatar, look: { ...(this.homePlan(c.id).look || {}) }, t: !!c.teacher, locked: !this.homeOpen(c.id) }));
    const extra = DEMO_NBR.map((n) => ({ id: n.id, name: n.village_name, avatar: n.avatar, look: { ...n.look }, t: false, locked: !this.homeOpen(n.id) }));
    return { houses: [...kids, ...extra], unseen: (this.db.notes || []).filter((x) => x.host === me && !x.seen).length };
  }
  // 체험판에 처음 들어오면 예시 이웃이 하늘이와 바다 집에 남긴 인사 (한 번만)
  seedNotes() {
    if (this.db.notesSeeded) return;
    this.db.notesSeeded = true;
    this.db.notes = this.db.notes || [];
    const now = Date.now(), m = 60000;
    for (const [host, from, s, ago] of [['c2', 'n1', 'hi', 130 * m], ['c2', 'n3', 'pretty', 26 * 60 * m], ['c2', 'n8', 'bless', 5 * m], ['c3', 'n5', 'play', 40 * m]]) {
      this.db.notes.push({ id: (this.db.noteSeq = (this.db.noteSeq || 0) + 1), host, from, s, at: now - ago, seen: false });
    }
  }
  nbrPerson(id) {
    const c = this.db.children.find((x) => x.id === id && x.village_name && x.avatar);
    if (c) return { name: c.village_name, avatar: c.avatar };
    const n = DEMO_NBR.find((x) => x.id === id);
    return n ? { name: n.village_name, avatar: n.avatar } : null;
  }
  // 다녀간 인사 남기기 (서버 kids_home_note와 같다: 같은 집에 10분에 한 번, 하루 30번, 집마다 새 인사 60개)
  kids_home_note({ p_token, p_host, p_sticker }) {
    const me = this.session(p_token, 'child');
    if (!NOTE_IDS.includes(p_sticker)) fail('BAD_KIND');
    if (p_host === me) fail('NOTE_SELF');
    if (!this.nbrPerson(p_host)) fail('NOT_FOUND');
    this.db.notes = this.db.notes || [];
    const now = Date.now();
    if (this.db.notes.some((x) => x.from === me && x.host === p_host && now - x.at < 600000)) fail('NOTE_AGAIN');
    const t0 = new Date(startOfToday()).getTime();
    if (this.db.notes.filter((x) => x.from === me && x.at >= t0).length >= 30) fail('NOTE_DAY');
    this.db.notes.push({ id: (this.db.noteSeq = (this.db.noteSeq || 0) + 1), host: p_host, from: me, s: p_sticker, at: now, seen: false });
    const mine = this.db.notes.filter((x) => x.host === p_host).sort((a, b) => b.at - a.at || b.id - a.id);
    if (mine.length > 60) { const drop = new Set(mine.slice(60).map((x) => x.id)); this.db.notes = this.db.notes.filter((x) => !drop.has(x.id)); }
    return { ok: true };
  }
  // 우리 집에 다녀간 인사 (서버 kids_home_notes와 같다)
  kids_home_notes({ p_token, p_mark = false }) {
    const me = this.session(p_token, 'child');
    this.seedNotes();
    const mine = (this.db.notes || []).filter((x) => x.host === me).sort((a, b) => b.at - a.at || b.id - a.id);
    const notes = mine.slice(0, 40).map((x) => { const p = this.nbrPerson(x.from) || { name: '친구', avatar: null }; return { id: x.id, from: x.from, name: p.name, avatar: p.avatar, s: x.s, at: x.at, seen: x.seen }; });
    const unseen = mine.filter((x) => !x.seen).length;
    if (p_mark) for (const x of mine) x.seen = true;
    return { notes, unseen };
  }
  // 친구 집 구경 (구경만 한다). 잠가 둔 집은 주인이 마을에 있을 때만 (서버 kids_home_visit과 같다)
  kids_home_visit({ p_token, p_child }) {
    const me = this.session(p_token, 'child');
    const n = DEMO_NBR.find((x) => x.id === p_child);
    const c = n ? null : this.db.children.find((x) => x.id === p_child && x.village_name && x.avatar);
    if (!n && !c) fail('NOT_FOUND');
    if (p_child !== me && !this.homeOpen(p_child)) fail('HOME_LOCKED');
    const locked = !!(this.db.homeLock || {})[p_child];
    if (n) return { name: n.village_name, avatar: n.avatar, layout: [...sampleHome().layout, ...(n.up ? SAMPLE_UP : [])], now: Date.now(), rooms: n.up ? ['up'] : [], style: {}, look: { ...n.look }, locked };
    const pl = this.homePlan(p_child);
    return { name: c.village_name, avatar: c.avatar, crafts: this.craftNames(p_child), layout: JSON.parse(JSON.stringify((this.db.homes || {})[p_child] || [])), now: Date.now(), rooms: roomsOut(pl), style: JSON.parse(JSON.stringify(pl.style)), look: { ...(pl.look || {}) }, locked, rest_pets: restPets(this.db, p_child) };
  }
  // ---------- 집 잠그기 (서버 kids_home_lock, kids_here, kids__home_open과 같다) ----------
  // 체험판의 예시 이웃 '솔이'(n2)는 집을 잠가 두고 마을에 없다
  homeOpen(id) {
    const lock = this.db.homeLock || (this.db.homeLock = { n2: true });
    return !lock[id] || Date.now() - ((this.db.here || {})[id] || 0) < HERE_MS;
  }
  kids_home_lock({ p_token, p_locked }) {
    const me = this.session(p_token, 'child');
    if (typeof p_locked !== 'boolean') fail('BAD_LOCK');
    this.homeOpen(me);
    this.db.homeLock[me] = p_locked;
    return { locked: p_locked };
  }
  kids_here({ p_token }) {
    const me = this.session(p_token, 'child');
    this.db.here = this.db.here || {};
    this.db.here[me] = Date.now();
    this.homeOpen(me);
    return { locked: !!this.db.homeLock[me] };
  }
  // ---------- 줄넘기 줄 고르기 (서버 kids_jr_rope와 같다) ----------
  kids_jr_rope({ p_token, p_rope }) {
    const c = this.child(this.session(p_token, 'child'));
    if (!isRope(p_rope)) fail('BAD_ITEM');
    if (p_rope !== 'basic' && !(((this.db.items || {})[c.id] || {})[p_rope] > 0)) fail('NO_ROPE');
    c.rope = p_rope === 'basic' ? null : p_rope;
    return { rope: c.rope || 'basic' };
  }
  kids_home_save({ p_token, p_layout, p_harvest, p_plan = 1 }) {
    const me = this.session(p_token, 'child');
    if (!(p_plan >= 2)) fail('OLD_APP');
    if (!Array.isArray(p_layout) || p_layout.length > 150 || JSON.stringify(p_layout).length > 40000) fail('BAD_HOME');
    const ids = new Set();
    for (const e of p_layout) {
      if (!e || typeof e !== 'object' || typeof e.id !== 'string' || e.id.length > 24 || !HOME_ITEMS[e.k]
        || typeof e.x !== 'number' || typeof e.z !== 'number' || e.x < -44 || e.x > 12 || e.z < -17 || e.z > 12
        || (e.r != null && ![0, 1, 2, 3].includes(e.r)) || (e.f != null && ![0, 1].includes(e.f)) || ids.has(e.id)) fail('BAD_HOME');
      ids.add(e.id);
    }
    this.db.homes = this.db.homes || {};
    const old = this.db.homes[me] || [];
    this.db.items = this.db.items || {};
    const bag = this.db.items[me] || (this.db.items[me] = {});
    const need = {};
    for (const e of p_layout) need[e.k] = (need[e.k] || 0) + 1;
    if (Object.entries(need).some(([k, n]) => n > (bag[k] || 0))) fail('NOT_ENOUGH');
    // 식물 자람 기록은 서버(여기)가 정한다: 있던 식물은 그대로, 새로 심은 것은 지금 시각
    const now = Date.now();
    const next = p_layout.map((e0) => {
      const { t, g, w, n, ...e } = e0; // eslint-disable-line no-unused-vars
      if (!isSeed(e.k)) return e;
      const o = old.find((x) => x.id === e.id && x.k === e.k);
      return o ? { ...e, ...growOf(o) } : { ...e, t: now };
    });
    this.db.homes[me] = next;
    const plants = {};
    for (const e of next) if (isSeed(e.k)) plants[e.id] = growOf(e);
    return { ok: true, items: this.homeItems(me), plants, now };
  }

  // ---------- 마을 건의함 ----------
  kids_feedback_send({ p_token, p_kind, p_body }) {
    const me = this.session(p_token, 'child');
    const body = String(p_body || '').trim();
    if (!['idea', 'bug', 'like', 'etc'].includes(p_kind)) fail('BAD_KIND');
    if ([...body].length < 2) fail('EMPTY_FEEDBACK');
    if ([...body].length > 300) fail('TOO_LONG');
    this.db.feedback = this.db.feedback || [];
    const mine = this.db.feedback.filter((f) => f.child === me);
    if (mine.some((f) => Date.now() - Date.parse(f.at) < 20000)) fail('TOO_FAST');
    if (mine.filter((f) => Date.now() - Date.parse(f.at) < 86400000).length >= 10) fail('FEEDBACK_DAY');
    this.db.feedback.push({ id: Date.now(), child: me, kind: p_kind, body, status: 'new', reply: null, reply_seen: true, at: nowIso() });
    return { ok: true };
  }
  kids_feedback_mine({ p_token, p_peek }) {
    const me = this.session(p_token, 'child');
    const list = (this.db.feedback || []).filter((f) => f.child === me).slice().reverse().slice(0, 20);
    const out = list.map((f) => ({ id: f.id, kind: f.kind, body: f.body, status: f.status, reply: f.reply, new_reply: !!f.reply && !f.reply_seen, at: f.at }));
    if (!p_peek) list.forEach((f) => { if (f.reply) f.reply_seen = true; });
    return out;
  }
  kids_t_feedback({ p_token }) {
    this.session(p_token, 'teacher');
    return (this.db.feedback || []).slice().reverse().slice(0, 200).map((f) => {
      const c = this.db.children.find((x) => x.id === f.child) || {};
      return { id: f.id, kind: f.kind, body: f.body, status: f.status, reply: f.reply, at: f.at, child: f.child, name: c.name, village_name: c.village_name };
    });
  }
  kids_t_feedback_set({ p_token, p_id, p_status, p_reply }) {
    this.session(p_token, 'teacher');
    if (!['new', 'seen', 'done'].includes(p_status)) fail('BAD_KIND');
    const f = (this.db.feedback || []).find((x) => x.id === p_id) || fail('NOT_FOUND');
    const reply = p_reply == null ? undefined : String(p_reply).trim() || null;
    if (reply && [...reply].length > 300) fail('TOO_LONG');
    f.status = p_status;
    if (reply !== undefined) {
      if (reply && reply !== f.reply) f.reply_seen = false;
      f.reply = reply;
    }
    return { ok: true };
  }

  kids_t_dish_hide({ p_token, p_id, p_hidden }) {
    this.session(p_token, 'teacher');
    const d = (this.db.dishes || []).find((x) => x.id === p_id) || fail('NOT_FOUND');
    d.hidden = !!p_hidden;
    return this.kids_t_village({ p_token });
  }

  // ---------- 아이 ----------
  signupConf() { return this.db.signup || (this.db.signup = { open: true, code: '0000' }); }
  kids_signup_open() { return this.signupConf().open; }
  kids_signup({ p_code, p_login_id, p_pin, p_name, p_birthdate, p_agree }) {
    const conf = this.signupConf();
    if (!conf.open) fail('SIGNUP_CLOSED');
    if (String(p_code || '').trim().toLowerCase() !== conf.code.toLowerCase()) return { ok: false, error: 'BAD_JOIN_CODE' };
    if (!p_agree) fail('NO_AGREE');
    const l = String(p_login_id || '').trim();
    if (!ID_RE.test(l)) fail('BAD_LOGIN_ID');
    if (!/^[0-9]{4,6}$/.test(p_pin || '')) fail('BAD_PIN');
    const n = String(p_name || '').trim();
    if (n.length < 1 || n.length > 20) fail('BAD_NAME');
    if (!p_birthdate || p_birthdate < '2005-01-01' || p_birthdate > iso(new Date())) fail('BAD_BIRTHDATE');
    if (this.db.children.some((c) => c.login_id.toLowerCase() === l.toLowerCase())) fail('DUPLICATE_ID');
    if (this.db.children.some((c) => c.name === n && c.birthdate === p_birthdate)) fail('ALREADY_JOINED');
    const id = 'c' + Date.now();
    this.db.children.push({ id, login_id: l, pin: p_pin, name: n, birthdate: p_birthdate, consent_date: iso(new Date()), village_name: null, avatar: null,
      fruits: 0, last_seen_at: nowIso(), memory: {}, joined_self: true, consent_checked: false });
    return { ok: true, token: this.newSession('child', id) };
  }
  kids_login({ p_login_id, p_pin }) {
    const c = this.db.children.find((x) => x.login_id.toLowerCase() === String(p_login_id || '').trim().toLowerCase());
    if (!c || c.pin !== p_pin) return { ok: false, error: 'LOGIN_FAILED' };
    c.last_seen_at = nowIso();
    return { ok: true, token: this.newSession('child', c.id) };
  }
  kids_logout({ p_token }) {
    const ss = this.db.sessions[p_token];
    if (ss && ss.kind === 'child' && this.db.here) delete this.db.here[ss.id]; // 나가면 바로 '마을에 없음' (잠근 집은 바로 잠긴다)
    delete this.db.sessions[p_token];
    return null;
  }
  kids_me({ p_token }) {
    const c = this.child(this.session(p_token, 'child'));
    c.last_seen_at = nowIso();
    return { id: c.id, login_id: c.login_id, name: c.name, village_name: c.village_name, avatar: c.avatar, fruits: c.fruits, pet: petsOf(c)[0] || null,
      pets: petsJson(c), teacher: !!c.teacher, is_birthday: !c.teacher && c.birthdate.slice(5) === iso(new Date()).slice(5), rope: c.rope || 'basic' };
  }
  kids_save_avatar({ p_token, p_avatar, p_village_name }) {
    const c = this.child(this.session(p_token, 'child'));
    const name = String(p_village_name || '').trim();
    if (name.length < 1 || name.length > 10) fail('BAD_NAME');
    const bag = ((this.db.items || {})[c.id]) || {};
    for (const slot of ['hat', 'face', 'back', 'outfit', 'hair']) {
      const it = p_avatar && wearItem(slot, p_avatar[slot]);
      if (it && !(bag[it] > 0)) fail('NEED_ITEM'); // 상점 꾸미기 물건은 산 아이만 입는다
    }
    c.avatar = p_avatar;
    c.village_name = name;
    this.careerAvatar(c.id, this.careerOf(c.id).job, !!(p_avatar && p_avatar.work)); // 직업은 서버가 정한다
    return this.kids_me({ p_token });
  }
  kids_verses({ p_token }) {
    const c = this.child(this.session(p_token, 'child'));
    const cur = this.currentVerse();
    return this.db.verses.filter((v) => v.is_published).sort((x, y) => x.sort_order - y.sort_order).map((v) => {
      const m = c.memory[v.id] || {};
      return { id: v.id, ref: v.ref, body: v.body, version: v.version, is_current: v.id === cur, practice_count: m.practice_count || 0,
        best_score: m.best_score || 0, practiced_today: m.last === today(), passed: !!m.passed, auto: !!(m.passed && m.auto), stamp_fruits: m.passed ? (m.pass_fruits || 10) : null };
    });
  }
  kids_practice({ p_token, p_verse_id, p_score }) {
    const c = this.child(this.session(p_token, 'child'));
    if (!this.db.verses.some((v) => v.id === p_verse_id && v.is_published)) fail('NOT_FOUND');
    const m = c.memory[p_verse_id] || (c.memory[p_verse_id] = { practice_count: 0, best_score: 0, passed: false, last: null, first: null });
    const R = this.rewards();
    // 구절마다 하루 한 번, 하루에 R.memory_verses구절까지
    const others = Object.entries(c.memory).filter(([id, x]) => id !== p_verse_id && x.last === today()).length;
    const capped = m.last !== today() && others >= R.memory_verses;
    const base = m.last === today() || capped ? 0 : R.memory;
    // 100점 보너스: 구절마다 하루 한 번, 하루에 R.memory_verses구절까지 (연습 열매와 따로 센다)
    const score = Math.max(0, Math.min(100, p_score | 0));
    const perfOthers = Object.entries(c.memory).filter(([id, x]) => id !== p_verse_id && x.perfect === today()).length;
    const bonus = score === 100 && R.memory_perfect > 0 && m.perfect !== today() && perfOthers < R.memory_verses ? R.memory_perfect : 0;
    m.practice_count += 1;
    m.best_score = Math.max(m.best_score, score);
    m.last = today();
    if (bonus) m.perfect = today();
    m.first = m.first || nowIso();
    // 도장 저절로 찍기 (2026-12-21, 서버와 같다): 세 번 연습했거나 90점 이상, 선생님이 지운 도장이 아니면
    let stamp = 0, stamped = false;
    if (!m.passed && !m.hold && (m.practice_count >= 3 || m.best_score >= 90)) { stamp = R.stamp; stamped = true; m.passed = true; m.auto = true; m.pass_fruits = stamp; }
    c.fruits += base + bonus + stamp;
    return { gained: base + bonus, base, bonus, perfect: score === 100, fruits: c.fruits, capped, verses: R.memory_verses, stamped, stamp, count: m.practice_count, best: m.best_score };
  }
  kids_village({ p_token }) {
    this.session(p_token, 'child');
    return { room: 'demo', people: this.db.children.filter((c) => c.village_name && c.avatar).map((c) => ({ id: c.id, name: c.village_name, avatar: c.avatar, pet: petsOf(c)[0] || null,
      pet_name: petsOf(c)[0] ? ((c.pet_names || {})[petsOf(c)[0]] || null) : null, pets: petsJson(c), teacher: !!c.teacher })) };
  }
  kids_today({ p_token }) {
    const me = this.session(p_token, 'child');
    const t = today();
    const w = this.db.weeks.find((x) => x.week_start === weekOf(t) && x.is_published);
    const q = w && this.db.qt.find((x) => x.day === t);
    const vId = this.currentVerse();
    const v = this.db.verses.find((x) => x.id === vId);
    const c = this.child(me);
    const opens = [];
    const td = this.tdOpen(t) ? this.tdText(t) : null, rd = td && this.tdRead(me, t), copyOn = !!(w && w.copy_ref) && !this.tdStarted();
    if (td) {
      if (!rd) opens.push('tongdok');
      if (!this.db.qtEntries.some((e) => e.child === me && e.day === t)) opens.push('qt');
    } else if (this.qtToday()) {
      if (!this.db.qtEntries.some((e) => e.child === me && e.day === t)) opens.push('qt');
      if (v && !(c.memory[v.id] && c.memory[v.id].first)) opens.push('memory');
      if (copyOn && !this.db.copyEntries.some((e) => e.child === me && e.week === w.week_start)) opens.push('copy');
    } else {
      if (v) opens.push('memory');
      if (copyOn) opens.push('copy');
    }
    return {
      today: t, theme: w ? w.theme : null, cleared: this.cleared(me), opens, qt_streak: this.qtStreak(me), td_from: TD_FROM,
      tongdok: td ? { day: t, ref: td.ref, title: td.title, done: !!rd, full: !!(rd && rd.full), lit: this.tdReads().filter((r) => r.day === t).length } : null,
      verse: v ? { id: v.id, ref: v.ref, practiced: !!(c.memory[v.id] && c.memory[v.id].practice_count) } : null,
      qt: q ? { day: q.day, title: q.title, ref: q.ref, done: this.db.qtEntries.some((e) => e.child === me && e.day === q.day) } : null,
      copy: copyOn ? { week: w.week_start, ref: w.copy_ref, done: this.db.copyEntries.some((e) => e.child === me && e.week === w.week_start) } : null,
    };
  }
  kids_house_memory({ p_token }) {
    const me = this.session(p_token, 'child');
    const vId = this.currentVerse();
    if (!vId) return { verse: null, friends: [] };
    const v = this.db.verses.find((x) => x.id === vId);
    const friends = this.db.children.filter((c) => c.village_name && c.memory[vId] && (c.memory[vId].practice_count || c.memory[vId].passed))
      .map((c) => ({ id: c.id, name: c.village_name, avatar: c.avatar, me: c.id === me, at: c.memory[vId].first, passed: !!c.memory[vId].passed,
        count: c.memory[vId].practice_count, reactions: this.reactions('memory', vId, c.id, me) }))
      .sort((a, b) => String(a.at).localeCompare(String(b.at)));
    return { verse: { id: v.id, ref: v.ref }, friends };
  }
  entriesFor(list, key, field, kind, me, textField) {
    return list.filter((e) => e[field] === key).map((e) => {
      const c = this.child(e.child);
      if (!c.village_name) return null;
      return { id: c.id, name: c.village_name, avatar: c.avatar, me: c.id === me, at: e.at,
        text: c.id === me || (e.shared && !e.hidden) ? (e[textField] || null) : null, private: !e.shared, hidden: e.hidden,
        reactions: this.reactions(kind, key, c.id, me) };
    }).filter(Boolean).sort((a, b) => a.at.localeCompare(b.at));
  }
  kids_qt_day({ p_token, p_day }) {
    const me = this.session(p_token, 'child');
    const t = today();
    const days = this.publishedDays().filter((d) => d <= t);
    if (!days.length) return { qt: null, next_start: this.publishedDays()[0] || null };
    const want = p_day || t;
    const day = days.includes(want) ? want : days.filter((d) => d <= want).pop() || days[days.length - 1];
    const q = this.db.qt.find((x) => x.day === day);
    const w = this.db.weeks.find((x) => x.week_start === q.week_start);
    const mine = this.db.qtEntries.find((e) => e.child === me && e.day === day);
    const i = days.indexOf(day);
    return {
      qt: { day, title: q.title, ref: q.ref, passage: q.passage, questions: q.questions, prayer: q.prayer, action: q.action, note: q.note || '', is_today: day === t,
        theme: this.tdOpen(day) ? `통독 ${this.tdText(day).ref}` : w.theme, tongdok: this.tdOpen(day) ? { title: this.tdText(day).title, ref: this.tdText(day).ref, read: !!this.tdRead(me, day) } : null },
      prev: i > 0 ? days[i - 1] : null,
      next: i < days.length - 1 ? days[i + 1] : null,
      mine: mine ? { answer: mine.answer, prayer: mine.prayer, word: mine.word || null, shared: mine.shared, hidden: mine.hidden } : null,
      friends: this.entriesFor(this.db.qtEntries, day, 'day', 'qt', me, 'answer').map((f) => {
        const e = this.db.qtEntries.find((x) => x.child === f.id && x.day === day);
        return { ...f, word: f.me || (e.shared && !e.hidden) ? (e.word || null) : null };
      }),
    };
  }
  kids_qt_save({ p_token, p_day, p_answer, p_prayer, p_shared, p_word }) {
    const me = this.session(p_token, 'child');
    if (!this.publishedDays().includes(p_day) || p_day > today()) fail('NOT_FOUND');
    if (this.tdOpen(p_day) && !this.tdRead(me, p_day)) fail('NEED_TONGDOK');
    const answer = String(p_answer || '').trim(), prayer = String(p_prayer || '').trim();
    if (!answer) fail('EMPTY_ANSWER');
    const word = String(p_word || '').trim() || null;
    if (answer.length > 400 || prayer.length > 400 || (word && word.length > 60)) fail('TOO_LONG');
    const c = this.child(me);
    let e = this.db.qtEntries.find((x) => x.child === me && x.day === p_day);
    let gained = 0;
    if (!e) { e = { child: me, day: p_day, hidden: false, at: nowIso() }; this.db.qtEntries.push(e); gained = this.rewards().qt; c.fruits += gained; }
    Object.assign(e, { answer, prayer, shared: p_shared !== false, updatedAt: nowIso() });
    if (word) e.word = word;
    return { gained, fruits: c.fruits, streak: this.qtStreak(me) };
  }
  kids_copy_week({ p_token, p_week }) {
    const me = this.session(p_token, 'child');
    const t = today();
    const weeks = this.db.weeks.filter((w) => w.is_published && w.copy_ref && w.week_start < TD_FROM && w.week_start <= t).map((w) => w.week_start).sort();
    if (!weeks.length) return { week: null, next_start: (this.db.weeks.filter((w) => w.is_published).map((w) => w.week_start).sort()[0]) || null };
    const want = weekOf(p_week && p_week < t ? p_week : t);
    const ws = weeks.filter((x) => x <= want).pop() || weeks[0];
    const w = this.db.weeks.find((x) => x.week_start === ws);
    const mine = this.db.copyEntries.find((e) => e.child === me && e.week === ws);
    const i = weeks.indexOf(ws);
    return {
      week: { week_start: ws, theme: w.theme, ref: w.copy_ref, intro: w.copy_intro, passage: w.copy_passage, is_current: ws === weekOf(t) },
      prev: i > 0 ? weeks[i - 1] : null,
      next: i < weeks.length - 1 ? weeks[i + 1] : null,
      mine: mine ? { note: mine.note, shared: mine.shared, hidden: mine.hidden, has_photo: !!mine.photo, photo_ok: !!mine.photo_ok, photo_paid: !!mine.photo_paid, paid: mine.paid || 2, thumb: imgGet(mine.thumb) } : null,
      friends: this.entriesFor(this.db.copyEntries, ws, 'week', 'copy', me, 'note').map((f) => {
        const e = this.db.copyEntries.find((x) => x.child === f.id && x.week === ws);
        const visible = e.photo && (f.me || (e.photo_ok && e.shared && !e.hidden));
        return { ...f, has_photo: !!e.photo, photo_wait: f.me && !!e.photo && !e.photo_ok, thumb: visible ? imgGet(e.thumb) : null };
      }),
    };
  }
  kids_copy_photo({ p_token, p_week, p_photo, p_thumb }) {
    const me = this.session(p_token, 'child');
    if (this.tdStarted()) fail('COPY_CLOSED');
    if (!this.db.weeks.some((w) => w.week_start === p_week && w.is_published && w.copy_ref) || p_week > today()) fail('NOT_FOUND');
    if (!isJpeg(p_photo) || !isJpeg(p_thumb)) fail('BAD_IMAGE');
    if (p_photo.length * 0.75 > 450000 || p_thumb.length * 0.75 > 40000) fail('IMAGE_TOO_BIG');
    const c = this.child(me);
    let e = this.db.copyEntries.find((x) => x.child === me && x.week === p_week);
    let gained = 0;
    // 공책 사진: 그 주 필사 열매가 모두 사진 열매가 되게 (이미 받은 필사 열매는 빼고. 한 주에 한 번)
    const total = this.rewards().photo;
    if (!e) { e = { child: me, week: p_week, note: '', shared: true, hidden: false, at: nowIso() }; this.db.copyEntries.push(e); gained = total; }
    else if (!e.photo_paid) gained = Math.max(0, total - (e.paid || 2));
    c.fruits += gained;
    if (!e.photo_paid) e.paid = Math.max(e.paid || 2, total);
    e.photo_paid = true;
    const id = `p${me}${p_week}`;
    imgPut(this.db, id, p_photo);
    imgPut(this.db, id + 't', p_thumb);
    Object.assign(e, { photo: id, thumb: id + 't', photo_ok: false, updatedAt: nowIso() });
    return { gained, fruits: c.fruits };
  }
  kids_copy_photo_delete({ p_token, p_week }) {
    const me = this.session(p_token, 'child');
    const e = this.db.copyEntries.find((x) => x.child === me && x.week === p_week);
    if (e && e.photo) { imgDel(this.db, e.photo); imgDel(this.db, e.thumb); e.photo = null; e.thumb = null; e.photo_ok = false; }
    return { ok: true };
  }
  kids_copy_photo_get({ p_token, p_week, p_child }) {
    const me = this.session(p_token, 'child');
    const e = this.db.copyEntries.find((x) => x.child === p_child && x.week === p_week);
    if (!e || !e.photo || !(p_child === me || (e.photo_ok && e.shared && !e.hidden))) fail('NOT_FOUND');
    return { photo: imgGet(e.photo) || fail('NOT_FOUND') };
  }

  // ---------- 그림 공방 ----------
  artItem(a, me) {
    const c = this.db.children.find((x) => x.id === a.child);
    if (!c || !c.village_name) return null;
    return { id: a.id, child: c.id, name: c.village_name, avatar: c.avatar, me: c.id === me, title: a.title, at: a.at, thumb: imgGet(a.thumb),
      shared: a.shared, hidden: c.id === me ? a.hidden : false, reactions: this.reactions('art', a.id, c.id, me) };
  }
  kids_art_save({ p_token, p_title, p_image, p_thumb, p_shared }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    const title = String(p_title || '').trim();
    if (title.length > 20) fail('TOO_LONG');
    if (this.db.art.filter((a) => a.child === me).length >= 40) fail('ART_FULL');
    if (this.db.art.filter((a) => a.child === me && a.at >= startOfToday()).length >= 10) fail('ART_DAY');
    if (!isJpeg(p_image) || !isJpeg(p_thumb)) fail('BAD_IMAGE');
    const id = 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
    imgPut(this.db, id, p_image);
    imgPut(this.db, id + 't', p_thumb);
    this.db.art.push({ id, child: me, title, img: id, thumb: id + 't', shared: p_shared !== false, hidden: false, at: nowIso() });
    return { id };
  }
  kids_art_list({ p_token, p_mine }) {
    const me = this.session(p_token, 'child');
    return this.db.art.filter((a) => (p_mine ? a.child === me : a.shared && !a.hidden))
      .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40).map((a) => this.artItem(a, me)).filter(Boolean);
  }
  // 그림 댓글
  artComments(me, artId) {
    return (this.db.artComments || []).filter((c) => c.art === artId && !c.hidden).slice(-60).map((c) => {
      const ch = this.db.children.find((x) => x.id === c.child) || {};
      return { id: c.id, name: ch.village_name, body: c.body, me: c.child === me, at: c.at };
    });
  }
  kids_art_comments({ p_token, p_art }) {
    const me = this.session(p_token, 'child');
    this.db.art.find((x) => x.id === p_art && (x.child === me || (x.shared && !x.hidden))) || fail('NOT_FOUND');
    return this.artComments(me, p_art);
  }
  kids_art_comment_add({ p_token, p_art, p_text }) {
    const me = this.session(p_token, 'child');
    if (!this.villageConf().chat_open) fail('CHAT_OFF');
    if (this.child(me).chat_muted) fail('CHAT_MUTED');
    this.db.art.find((x) => x.id === p_art && (x.child === me || (x.shared && !x.hidden))) || fail('NOT_FOUND');
    const t = cleanChat(p_text);
    if (!t) fail('EMPTY_CHAT');
    this.db.artComments = this.db.artComments || [];
    const last = this.db.artComments.filter((c) => c.child === me).map((c) => c.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 3000) fail('TOO_FAST');
    const raw = [...String(p_text || '').replace(/\s+/g, ' ').trim()].slice(0, 60).join('');
    this.db.artComments.push({ id: Date.now() + Math.random(), art: p_art, child: me, body: t, masked: t !== raw, hidden: false, at: nowIso() });
    return this.artComments(me, p_art);
  }
  kids_t_comment_hide({ p_token, p_id, p_hidden }) {
    this.session(p_token, 'teacher');
    const c = (this.db.artComments || []).find((x) => x.id === p_id) || fail('NOT_FOUND');
    c.hidden = !!p_hidden;
    return this.kids_t_village({ p_token });
  }
  kids_art_get({ p_token, p_id }) {
    const me = this.session(p_token, 'child');
    const a = this.db.art.find((x) => x.id === p_id && (x.child === me || (x.shared && !x.hidden))) || fail('NOT_FOUND');
    return { image: imgGet(a.img) || fail('NOT_FOUND') };
  }
  kids_art_update({ p_token, p_id, p_shared }) {
    const me = this.session(p_token, 'child');
    const a = this.db.art.find((x) => x.id === p_id && x.child === me) || fail('NOT_FOUND');
    a.shared = !!p_shared;
    return { ok: true };
  }
  kids_art_delete({ p_token, p_id }) {
    const me = this.session(p_token, 'child');
    const a = this.db.art.find((x) => x.id === p_id && x.child === me);
    if (a) { imgDel(this.db, a.img); imgDel(this.db, a.thumb); this.db.art = this.db.art.filter((x) => x !== a); }
    this.db.reactions = this.db.reactions.filter((r) => !(r.kind === 'art' && r.key === p_id));
    return { ok: true };
  }
  kids_art_wall({ p_token }) {
    this.session(p_token, 'child');
    return this.db.art.filter((a) => a.shared && !a.hidden).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map((a) => {
      const c = this.db.children.find((x) => x.id === a.child) || {};
      return { id: a.id, name: c.village_name, title: a.title, thumb: imgGet(a.thumb) };
    });
  }

  // ---------- 진숲 네컷 사진관 (2026-12-16, 서버 sql/2026-12-16-photo.sql과 같다) ----------
  // 체험판의 예시 친구(c2, c3)는 이 기기 안의 가짜 친구라 사진관에 들어온 기록 없이도 함께 찍힌다. 다른 탭에서 들어온 친구는 기록을 본다
  kids_photo_join({ p_token, p_gid }) {
    const me = this.session(p_token, 'child');
    if (!/^[a-z0-9]{6,24}$/.test(String(p_gid || ''))) fail('BAD_ROOM');
    this.db.photoJoin = { ...(this.db.photoJoin || {}), [me]: { g: p_gid, at: Date.now() } };
    return { ok: true };
  }
  kids_photo_take({ p_token, p_gid, p_people, p_data, p_image, p_thumb }) {
    const me = this.session(p_token, 'child');
    const ppl = Array.isArray(p_people) ? p_people.map(String) : [];
    if (!ppl.length || ppl.length > 4 || ppl[0] !== me || new Set(ppl).size !== ppl.length) fail('BAD_PEOPLE');
    for (const id of ppl.slice(1)) {
      const c = this.db.children.find((x) => x.id === id);
      if (!c || !c.village_name) fail('BAD_PEOPLE');
      const j = (this.db.photoJoin || {})[id];
      if (!['c2', 'c3'].includes(id) && !(j && j.g === p_gid && Date.now() - j.at < 30 * 60000)) fail('BAD_PEOPLE');
    }
    if (!p_data || typeof p_data !== 'object' || JSON.stringify(p_data).length > 2000) fail('BAD_PHOTO');
    this.db.photos = this.db.photos || [];
    if (this.db.photos.filter((x) => x.child === me && x.at >= startOfToday()).length >= 20) fail('PHOTO_DAY');
    if (!isJpeg(p_image) || !isJpeg(p_thumb)) fail('BAD_IMAGE');
    if (p_image.length * 0.75 > 160000 || p_thumb.length * 0.75 > 30000) fail('IMAGE_TOO_BIG');
    this.takeFruits(me, 2);
    const id = 'ph' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
    imgPut(this.db, id, p_image);
    imgPut(this.db, id + 't', p_thumb);
    this.db.photos.push({ id, child: me, people: ppl, data: p_data, img: id, thumb: id + 't', hidden: false, at: nowIso() });
    // 체험판 저장 공간을 아끼려고 최근 12장만 둔다
    while (this.db.photos.length > 12) { const old = this.db.photos.shift(); imgDel(this.db, old.img); imgDel(this.db, old.thumb); }
    return { id, fruits: this.child(me).fruits };
  }
  photoNames(ppl) { return ppl.map((id) => (this.db.children.find((x) => x.id === id) || {}).village_name || '친구'); }
  kids_photo_wall({ p_token }) {
    const me = this.session(p_token, 'child');
    return (this.db.photos || []).filter((x) => !x.hidden).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 24)
      .map((x) => ({ id: x.id, at: x.at, names: this.photoNames(x.people), mine: x.people.includes(me), thumb: imgGet(x.thumb) }));
  }
  kids_photo_album({ p_token }) {
    const me = this.session(p_token, 'child');
    const fr = (this.db.photoFrames || {})[me] || null;
    return { frame: (this.db.photos || []).some((x) => x.id === fr) ? fr : null, list: (this.db.photos || []).filter((x) => x.people.includes(me)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60)
      .map((x) => ({ id: x.id, at: x.at, names: this.photoNames(x.people), printed: x.child === me, hidden: x.hidden, thumb: imgGet(x.thumb) })) };
  }
  kids_photo_get({ p_token, p_id }) {
    const me = this.session(p_token, 'child');
    const x = (this.db.photos || []).find((p) => p.id === p_id && (!p.hidden || p.people.includes(me))) || fail('NOT_FOUND');
    return { image: imgGet(x.img) || fail('NOT_FOUND') };
  }
  kids_photo_frame_set({ p_token, p_id }) {
    const me = this.session(p_token, 'child');
    if (p_id != null && !(this.db.photos || []).some((x) => x.id === p_id && x.people.includes(me) && !x.hidden)) fail('NOT_FOUND');
    this.db.photoFrames = { ...(this.db.photoFrames || {}), [me]: p_id || null };
    return { frame: p_id || null };
  }
  kids_photo_frame({ p_token, p_owner }) {
    this.session(p_token, 'child');
    const pid = (this.db.photoFrames || {})[p_owner];
    const x = pid && (this.db.photos || []).find((p) => p.id === pid && !p.hidden);
    return x ? { photo: x.id, image: imgGet(x.img) } : { photo: null };
  }

  // ---------- 낚시 ----------
  kids_fish_catch({ p_token }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    const mine = this.db.fish.filter((f) => f.child === me);
    const last = mine.map((f) => f.at).sort().pop();
    if (last && Date.now() - new Date(last).getTime() < 3000) fail('TOO_FAST');
    if (mine.filter((f) => f.at >= startOfToday()).length >= 80) fail('FISH_TIRED');
    const k = pickFish('pond');
    const size = k.rarity < 0 ? 0 : Math.round((k.min + Math.random() * (k.max - k.min)) * 10) / 10;
    const same = mine.filter((f) => f.fish === k.id);
    const first = !same.length;
    const best = k.rarity >= 0 && !first && size > Math.max(...same.map((f) => f.size));
    this.db.fish.push({ child: me, fish: k.id, size, at: nowIso() });
    return { fish: k.id, name: k.name, rarity: k.rarity, size, first, best, today: mine.filter((f) => f.at >= startOfToday()).length + 1 };
  }
  // 3D 낚시: 다가오는 물고기를 먼저 정하고(hook), 제때 당기면 잡는다(land). 연못과 바다는 나오는 물고기만 다르다
  kids_fish_hook({ p_token }) { return this.fishHook(p_token, 'pond'); }
  kids_sea_hook({ p_token }) { return this.fishHook(p_token, 'sea'); }
  fishHook(p_token, place) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    this.fishPending = this.fishPending || {};
    const pnd = this.fishPending[me];
    if (pnd && Date.now() - pnd.t < 2000) fail('TOO_FAST');
    if (this.db.fish.filter((f) => f.child === me && f.at >= startOfToday()).length >= 80) fail('FISH_TIRED');
    const k = pickFish(place);
    const size = k.rarity < 0 ? 0 : Math.round((k.min + Math.random() * (k.max - k.min)) * 10) / 10;
    this.fishPending[me] = { fish: k.id, size, t: Date.now() };
    return { fish: k.id, size, rarity: k.rarity };
  }
  kids_fish_land({ p_token }) {
    const me = this.session(p_token, 'child');
    const pnd = this.fishPending && this.fishPending[me];
    if (!pnd || Date.now() - pnd.t > 60000) { if (this.fishPending) delete this.fishPending[me]; fail('NO_FISH'); }
    delete this.fishPending[me];
    const k = FISH.find((f) => f.id === pnd.fish);
    const mine = this.db.fish.filter((f) => f.child === me);
    const same = mine.filter((f) => f.fish === k.id);
    const first = !same.length;
    const best = k.rarity >= 0 && !first && pnd.size > Math.max(...same.map((f) => f.size));
    this.db.fish.push({ child: me, fish: k.id, size: pnd.size, at: nowIso() });
    return { fish: k.id, name: k.name, rarity: k.rarity, size: pnd.size, first, best, today: mine.filter((f) => f.at >= startOfToday()).length + 1 };
  }
  kids_fish_book({ p_token }) {
    const me = this.session(p_token, 'child');
    const mine = {};
    for (const f of this.db.fish.filter((x) => x.child === me)) {
      const m = mine[f.fish] || (mine[f.fish] = { count: 0, best: 0 });
      m.count++; m.best = Math.max(m.best, f.size);
    }
    const kinds = Object.fromEntries(FISH.map((f) => [f.id, f]));
    const top = (place) => this.db.fish.filter((f) => f.at >= startOfToday() && kinds[f.fish] && kinds[f.fish].rarity >= 0 && kinds[f.fish].place === place)
      .sort((a, b) => b.size - a.size || a.at.localeCompare(b.at)).map((f) => {
        const c = this.db.children.find((x) => x.id === f.child) || {};
        return { name: c.village_name, avatar: c.avatar, me: f.child === me, fish: f.fish, size: f.size, at: f.at };
      }).filter((t) => t.name).slice(0, 5);
    return { mine, today_top: top('pond'), today_sea: top('sea'), my_today: this.db.fish.filter((f) => f.child === me && f.at >= startOfToday()).length };
  }

  // ---------- 요리 ----------
  kids_cook_book({ p_token }) {
    const me = this.session(p_token, 'child');
    return (this.db.cook && this.db.cook[me]) || {};
  }
  kids_cook_done({ p_token, p_recipe, p_stars, p_together }) {
    const me = this.session(p_token, 'child');
    this.gate(me);
    if (!['manna', 'lentil', 'fishbread', 'barley', 'matzah'].includes(p_recipe)) fail('NOT_FOUND');
    if (!(p_stars >= 1 && p_stars <= 3)) fail('BAD_STARS');
    this.db.cook = this.db.cook || {};
    const b = this.db.cook[me] || (this.db.cook[me] = {});
    const r = b[p_recipe] || (b[p_recipe] = { stars: 0, times: 0, with_friend: 0 });
    r.stars = Math.max(r.stars, p_stars); r.times++; if (p_together) r.with_friend++;
    return b;
  }
  kids_copy_save({ p_token, p_week, p_note, p_shared }) {
    const me = this.session(p_token, 'child');
    if (this.tdStarted()) fail('COPY_CLOSED');
    if (!this.db.weeks.some((w) => w.week_start === p_week && w.is_published && w.copy_ref) || p_week > today()) fail('NOT_FOUND');
    const note = String(p_note || '').trim();
    if (note.length > 300) fail('TOO_LONG');
    const c = this.child(me);
    let e = this.db.copyEntries.find((x) => x.child === me && x.week === p_week);
    let gained = 0;
    if (!e) { const n = this.rewards().copy; e = { child: me, week: p_week, hidden: false, at: nowIso(), paid: n }; this.db.copyEntries.push(e); gained = n; c.fruits += n; }
    Object.assign(e, { note, shared: p_shared !== false, updatedAt: nowIso() });
    return { gained, fruits: c.fruits };
  }
  kids_react({ p_token, p_kind, p_target, p_key, p_reaction, p_on }) {
    const me = this.session(p_token, 'child');
    if (!['memory', 'qt', 'copy', 'art'].includes(p_kind) || !['clap', 'heart', 'pray', 'metoo'].includes(p_reaction)) fail('BAD_REACTION');
    if (p_target === me) fail('SELF_REACTION');
    if (p_kind === 'art' && !this.db.art.some((a) => a.id === p_key && a.child === p_target && a.shared && !a.hidden)) fail('NOT_FOUND');
    const i = this.db.reactions.findIndex((r) => r.kind === p_kind && r.target === p_target && r.key === p_key && r.from === me && r.r === p_reaction);
    if (p_on && i < 0) this.db.reactions.push({ kind: p_kind, target: p_target, key: p_key, from: me, r: p_reaction });
    if (!p_on && i >= 0) this.db.reactions.splice(i, 1);
    return this.reactions(p_kind, p_key, p_target, me);
  }

  // ---------- 선생님 ----------
  kids_teacher_setup_needed() { return false; }
  kids_teacher_setup() { return { ok: false, error: 'ALREADY' }; }
  kids_teacher_login({ p_login_id, p_password }) {
    const t = this.db.teachers.find((x) => x.login_id.toLowerCase() === String(p_login_id || '').trim().toLowerCase());
    if (!t || t.pw !== p_password) return { ok: false, error: 'LOGIN_FAILED' };
    return { ok: true, token: this.newSession('teacher', t.id) };
  }
  // 선생님 주민으로 마을에 들어가기 (서버 kids_t_village_enter와 같다): 처음이면 주민을 만들고 열매 100개
  kids_t_village_enter({ p_token }) {
    const tid = this.session(p_token, 'teacher');
    const t = this.db.teachers.find((x) => x.id === tid);
    let c = this.db.children.find((x) => x.teacher === tid);
    const isNew = !c;
    if (!c) {
      c = { id: 'tv' + tid, login_id: '#teacher-' + t.login_id, pin: null, name: t.name, birthdate: today(), consent_date: today(),
        village_name: null, avatar: null, fruits: 100, last_seen_at: nowIso(), memory: {}, teacher: tid };
      this.db.children.push(c);
    }
    c.last_seen_at = nowIso();
    return { ok: true, new: isNew, token: this.newSession('child', c.id) };
  }
  kids_t_overview({ p_token }) {
    const tid = this.session(p_token, 'teacher');
    const me = this.db.teachers.find((t) => t.id === tid);
    const cur = this.currentVerse();
    return {
      me: { id: me.id, login_id: me.login_id, name: me.name },
      my_resident: (() => { const r = this.db.children.find((c) => c.teacher === tid); return r ? { village_name: r.village_name, fruits: r.fruits, last_seen_at: r.last_seen_at } : null; })(),
      children: [...this.db.children].filter((c) => !c.teacher).sort((a, b) => a.name.localeCompare(b.name, 'ko')).map((c) => ({
        id: c.id, login_id: c.login_id, name: c.name, birthdate: c.birthdate, consent_date: c.consent_date, village_name: c.village_name,
        avatar: c.avatar, fruits: c.fruits, last_seen_at: c.last_seen_at, locked: false,
        joined_self: !!c.joined_self, consent_checked: c.consent_checked !== false,
        qt_count: this.db.qtEntries.filter((e) => e.child === c.id).length,
        copy_count: this.db.copyEntries.filter((e) => e.child === c.id).length,
        td_count: this.tdReads().filter((e) => e.child === c.id).length, td_full: this.tdReads().filter((e) => e.child === c.id && e.full).length,
        memory: Object.entries(c.memory).map(([verse_id, m]) => ({ verse_id, practice_count: m.practice_count, best_score: m.best_score, passed: !!m.passed, auto: !!(m.passed && m.auto), last_practiced_on: m.last })),
      })),
      verses: [...this.db.verses].sort((a, b) => a.sort_order - b.sort_order).map((v) => ({ ...v, is_current: v.id === cur })),
      teachers: this.db.teachers.map((t) => ({ id: t.id, login_id: t.login_id, name: t.name })),
    };
  }
  checkChild(login, pin, name, birth, selfId) {
    const l = String(login || '').trim();
    if (!ID_RE.test(l)) fail('BAD_LOGIN_ID');
    if (pin !== undefined && !/^[0-9]{4,6}$/.test(pin || '')) fail('BAD_PIN');
    const n = String(name || '').trim();
    if (n.length < 1 || n.length > 20) fail('BAD_NAME');
    if (!birth || birth < '1990-01-01' || birth > iso(new Date())) fail('BAD_BIRTHDATE');
    if (this.db.children.some((c) => c.login_id.toLowerCase() === l.toLowerCase() && c.id !== selfId)) fail('DUPLICATE_ID');
    return { l, n };
  }
  kids_t_create_child({ p_token, p_login_id, p_pin, p_name, p_birthdate, p_consent_date }) {
    this.session(p_token, 'teacher');
    const { l, n } = this.checkChild(p_login_id, p_pin, p_name, p_birthdate);
    if (!p_consent_date || p_consent_date > iso(new Date())) fail('NO_CONSENT');
    const id = 'c' + Date.now();
    this.db.children.push({ id, login_id: l, pin: p_pin, name: n, birthdate: p_birthdate, consent_date: p_consent_date, village_name: null, avatar: null, fruits: 0, last_seen_at: null, memory: {} });
    return { id };
  }
  kids_t_update_child({ p_token, p_id, p_login_id, p_name, p_birthdate }) {
    this.session(p_token, 'teacher');
    const c = this.child(p_id);
    const { l, n } = this.checkChild(p_login_id, undefined, p_name, p_birthdate, p_id);
    Object.assign(c, { login_id: l, name: n, birthdate: p_birthdate });
    return { ok: true };
  }
  kids_t_reset_pin({ p_token, p_id, p_pin }) {
    this.session(p_token, 'teacher');
    if (!/^[0-9]{4,6}$/.test(p_pin || '')) fail('BAD_PIN');
    this.child(p_id).pin = p_pin;
    for (const [k, s] of Object.entries(this.db.sessions)) if (s.kind === 'child' && s.id === p_id) delete this.db.sessions[k];
    return { ok: true };
  }
  kids_t_delete_child({ p_token, p_id }) {
    this.session(p_token, 'teacher');
    this.db.children = this.db.children.filter((c) => c.id !== p_id);
    this.db.qtEntries = this.db.qtEntries.filter((e) => e.child !== p_id);
    if (this.db.tdReads) this.db.tdReads = this.db.tdReads.filter((e) => e.child !== p_id);
    this.db.copyEntries = this.db.copyEntries.filter((e) => e.child !== p_id);
    this.db.reactions = this.db.reactions.filter((r) => r.target !== p_id && r.from !== p_id);
    for (const a of this.db.art.filter((x) => x.child === p_id)) { imgDel(this.db, a.img); imgDel(this.db, a.thumb); }
    this.db.art = this.db.art.filter((x) => x.child !== p_id);
    this.db.fish = this.db.fish.filter((x) => x.child !== p_id);
    if (this.db.cook) delete this.db.cook[p_id];
    return { ok: true };
  }
  kids_t_save_verse({ p_token, p_id, p_ref, p_body, p_sort, p_published }) {
    this.session(p_token, 'teacher');
    const ref = String(p_ref || '').trim(), body = String(p_body || '').trim();
    if (ref.length < 1 || ref.length > 60) fail('BAD_REF');
    if (body.length < 1 || body.length > 1000) fail('BAD_BODY');
    if (!p_id) {
      const id = 'v' + Date.now() + Math.floor(Math.random() * 1000);
      this.db.verses.push({ id, ref, body, version: PLAN.verse_version, sort_order: p_sort ?? 0, is_current: false, is_published: !!p_published });
      return { id };
    }
    const v = this.db.verses.find((x) => x.id === p_id) || fail('NOT_FOUND');
    Object.assign(v, { ref, body, sort_order: p_sort ?? v.sort_order, is_published: p_published ?? v.is_published });
    if (!v.is_published) v.is_current = false;
    return { id: v.id };
  }
  kids_t_delete_verse({ p_token, p_id }) {
    this.session(p_token, 'teacher');
    this.db.verses = this.db.verses.filter((v) => v.id !== p_id);
    return { ok: true };
  }
  kids_t_set_current({ p_token, p_id }) {
    this.session(p_token, 'teacher');
    const v = this.db.verses.find((x) => x.id === p_id && x.is_published) || fail('NOT_PUBLISHED');
    for (const x of this.db.verses) x.is_current = false;
    v.is_current = true;
    return { ok: true };
  }
  kids_t_set_pass({ p_token, p_child_id, p_verse_id, p_passed }) {
    this.session(p_token, 'teacher');
    const c = this.child(p_child_id);
    const m = c.memory[p_verse_id] || (c.memory[p_verse_id] = { practice_count: 0, best_score: 0, passed: false, last: null, first: null });
    let n = 0;
    if (p_passed && !m.passed) { n = this.rewards().stamp; m.passed = true; m.auto = false; m.hold = false; m.pass_fruits = n; m.first = m.first || nowIso(); c.fruits += n; }
    else if (!p_passed && m.passed) { n = m.pass_fruits || 10; m.passed = false; m.auto = false; m.hold = true; m.pass_fruits = null; c.fruits = Math.max(0, c.fruits - n); }
    return { ok: true, fruits: c.fruits, stamp: n };
  }
  kids_t_create_teacher({ p_token, p_login_id, p_password, p_name }) {
    this.session(p_token, 'teacher');
    const l = String(p_login_id || '').trim();
    if (!ID_RE.test(l)) fail('BAD_LOGIN_ID');
    if ((p_password || '').length < 8) fail('WEAK_PASSWORD');
    if (this.db.teachers.some((t) => t.login_id.toLowerCase() === l.toLowerCase())) fail('DUPLICATE_ID');
    const id = 't' + Date.now();
    this.db.teachers.push({ id, login_id: l, pw: p_password, name: String(p_name || '').trim() || l });
    return { id };
  }
  kids_t_change_password({ p_token, p_old, p_new }) {
    const t = this.db.teachers.find((x) => x.id === this.session(p_token, 'teacher'));
    if (t.pw !== p_old) fail('WRONG_PASSWORD');
    if ((p_new || '').length < 8) fail('WEAK_PASSWORD');
    t.pw = p_new;
    return { ok: true };
  }
  kids_t_delete_teacher({ p_token, p_id }) {
    if (this.session(p_token, 'teacher') === p_id) fail('CANNOT_DELETE_SELF');
    this.db.teachers = this.db.teachers.filter((t) => t.id !== p_id);
    return { ok: true };
  }
  kids_t_weeks({ p_token }) {
    this.session(p_token, 'teacher');
    return [...this.db.weeks].sort((a, b) => a.week_start.localeCompare(b.week_start)).map((w) => ({
      ...w,
      days: this.db.qt.filter((q) => q.week_start === w.week_start).sort((a, b) => a.day.localeCompare(b.day))
        .map((q) => ({ ...q, done_count: this.db.qtEntries.filter((e) => e.day === q.day).length })),
      copy_count: this.db.copyEntries.filter((e) => e.week === w.week_start).length,
    }));
  }
  kids_t_save_week({ p_token, p_week, p_theme, p_verse_id, p_copy_ref, p_copy_intro, p_copy_passage }) {
    this.session(p_token, 'teacher');
    if (!p_week || new Date(p_week + 'T00:00:00').getDay() !== 0) fail('BAD_WEEK');
    if (!Array.isArray(p_copy_passage)) fail('BAD_PASSAGE');
    let w = this.db.weeks.find((x) => x.week_start === p_week);
    if (!w) { w = { week_start: p_week, is_published: false }; this.db.weeks.push(w); }
    Object.assign(w, { theme: String(p_theme || '').trim(), verse_id: p_verse_id || null, copy_ref: String(p_copy_ref || '').trim(),
      copy_intro: String(p_copy_intro || '').trim(), copy_passage: p_copy_passage });
    return { ok: true };
  }
  kids_t_save_qt({ p_token, p_day, p_title, p_ref, p_passage, p_questions, p_prayer, p_action, p_note }) {
    this.session(p_token, 'teacher');
    const ws = weekOf(p_day);
    if (!this.db.weeks.some((w) => w.week_start === ws)) fail('NO_WEEK');
    if (!Array.isArray(p_passage)) fail('BAD_PASSAGE');
    if (!Array.isArray(p_questions) || p_questions.length > 5) fail('BAD_QUESTIONS');
    let q = this.db.qt.find((x) => x.day === p_day);
    if (!q) { q = { day: p_day, week_start: ws }; this.db.qt.push(q); }
    Object.assign(q, { title: p_title, ref: p_ref, passage: p_passage, questions: p_questions, prayer: p_prayer, action: p_action });
    if (p_note != null) q.note = String(p_note).trim();
    return { ok: true };
  }
  kids_t_publish_week({ p_token, p_week, p_published }) {
    this.session(p_token, 'teacher');
    const w = this.db.weeks.find((x) => x.week_start === p_week) || fail('NOT_FOUND');
    w.is_published = !!p_published;
    if (w.is_published && w.verse_id) { const v = this.db.verses.find((x) => x.id === w.verse_id); if (v) v.is_published = true; }
    return { ok: true };
  }
  kids_t_posts({ p_token }) {
    this.session(p_token, 'teacher');
    const name = (id) => this.db.children.find((c) => c.id === id) || {};
    const qt = this.db.qtEntries.map((e) => ({ kind: 'qt', key: e.day, child_id: e.child, name: name(e.child).name, village_name: name(e.child).village_name,
      label: (this.db.qt.find((q) => q.day === e.day) || {}).ref, text: e.answer, shared: e.shared, hidden: e.hidden, at: e.at }));
    const cp = this.db.copyEntries.filter((e) => e.note || e.photo).map((e) => ({ kind: 'copy', key: e.week, child_id: e.child, name: name(e.child).name, village_name: name(e.child).village_name,
      label: (this.db.weeks.find((w) => w.week_start === e.week) || {}).copy_ref, text: e.note, shared: e.shared, hidden: e.hidden, at: e.at,
      has_photo: !!e.photo, photo_ok: !!e.photo_ok, thumb: imgGet(e.thumb) }));
    const art = this.db.art.map((a) => ({ kind: 'art', key: a.id, child_id: a.child, name: name(a.child).name, village_name: name(a.child).village_name,
      label: a.title || '제목 없는 그림', text: null, shared: a.shared, hidden: a.hidden, at: a.at, thumb: imgGet(a.thumb) }));
    const ph = (this.db.photos || []).map((x) => ({ kind: 'photo', key: x.id, child_id: x.child, name: name(x.child).name, village_name: name(x.child).village_name,
      label: `네컷 사진 (${x.people.length}명: ${this.photoNames(x.people).join(', ')})`, text: null, shared: true, hidden: x.hidden, at: x.at, thumb: imgGet(x.thumb) }));
    return [...qt, ...cp, ...art, ...ph].sort((a, b) => b.at.localeCompare(a.at));
  }
  kids_t_village({ p_token }) {
    this.session(p_token, 'teacher');
    const v = this.villageConf();
    return {
      today: today(), chat_open: v.chat_open, free_until: v.free_until, play_free: this.playFree(), sale: v.sale, sale_now: this.saleNow(), sale_event: this.saleEvent(), sell_day: v.sell_day, rewards: this.rewards(),
      sells: (this.db.sellLog || []).slice().reverse().slice(0, 100).map((l) => {
        const c = this.db.children.find((x) => x.id === l.child) || {};
        return { id: l.id, name: c.name, village_name: c.village_name, kind: l.kind, item: l.item, n: l.n, fruits: l.fruits, fruits_left: c.fruits, at: l.at };
      }),
      gifts: (this.db.gifts || []).slice().reverse().slice(0, 100).map((g) => {
        const a = this.db.children.find((x) => x.id === g.from) || {}, b = this.db.children.find((x) => x.id === g.to) || {};
        return { id: g.id, name: a.name, village_name: a.village_name, to_name: b.name, to_village_name: b.village_name, n: g.n, msg: g.msg, item: g.item || null, at: g.at };
      }),
      chat: (this.db.chat || []).slice().reverse().slice(0, 200).map((m) => {
        const c = this.db.children.find((x) => x.id === m.child) || {};
        const t = m.to ? this.db.children.find((x) => x.id === m.to) || {} : null;
        return { id: m.id, child: m.child, name: c.name, village_name: c.village_name, to_name: t && t.name, to_village_name: t && t.village_name, body: m.body, masked: m.masked, muted: !!c.chat_muted, at: m.at };
      }),
      muted: this.db.children.filter((c) => c.chat_muted).map((c) => ({ id: c.id, name: c.name, village_name: c.village_name })),
      comments: (this.db.artComments || []).slice().reverse().slice(0, 100).map((m) => {
        const c = this.db.children.find((x) => x.id === m.child) || {};
        const a = this.db.art.find((x) => x.id === m.art) || {};
        const o = this.db.children.find((x) => x.id === a.child) || {};
        return { id: m.id, child: m.child, name: c.name, village_name: c.village_name, art_title: a.title, art_owner: o.village_name, body: m.body, masked: m.masked, hidden: m.hidden, muted: !!c.chat_muted, at: m.at };
      }),
      dishes: (this.db.dishes || []).slice().reverse().slice(0, 60).map((d) => {
        const c = this.db.children.find((x) => x.id === d.child) || {};
        return { id: d.id, name: d.name, kind: d.kind, child_name: c.name, village_name: c.village_name, hidden: d.hidden, at: d.at, eaten: this.dishEaters(d.id).length };
      }),
      shop: (this.db.shopLog || []).slice().reverse().slice(0, 100).map((l) => {
        const c = this.db.children.find((x) => x.id === l.child) || {};
        return { id: l.id, name: c.name, village_name: c.village_name, item: l.item, n: l.n, price: l.price, fruits_left: c.fruits, at: l.at };
      }),
    };
  }
  // 선생님 자신의 주민 열매 개수 정하기 (서버 kids_t_set_my_fruits와 같다)
  kids_t_set_my_fruits({ p_token, p_fruits }) {
    const tid = this.session(p_token, 'teacher');
    if (!Number.isInteger(p_fruits) || p_fruits < 0 || p_fruits > 9999) fail('BAD_FRUITS');
    const r = this.db.children.find((c) => c.teacher === tid);
    if (!r) fail('NO_RESIDENT');
    r.fruits = p_fruits;
    return { ok: true, fruits: r.fruits };
  }
  kids_t_set_village({ p_token, p_chat_open, p_free_today }) {
    this.session(p_token, 'teacher');
    const v = this.villageConf();
    if (p_chat_open != null) v.chat_open = !!p_chat_open;
    if (p_free_today != null) v.free_until = p_free_today ? today() : '';
    return this.kids_t_village({ p_token });
  }
  kids_t_set_shop({ p_token, p_sale, p_sell_day }) {
    this.session(p_token, 'teacher');
    const v = this.villageConf();
    if (p_sale != null) { if (!SALES.includes(p_sale)) fail('BAD_SALE'); v.sale = p_sale; }
    if (p_sell_day != null) { if (!Number.isInteger(p_sell_day) || p_sell_day < 0 || p_sell_day > 30) fail('BAD_SALE'); v.sell_day = p_sell_day; }
    return this.kids_t_village({ p_token });
  }
  // 말씀 활동 열매 바꾸기 (서버 kids_t_set_rewards와 같다)
  kids_t_set_rewards({ p_token, p_qt = null, p_memory = null, p_memory_verses = null, p_copy = null, p_photo = null, p_stamp = null, p_memory_perfect = null }) {
    this.session(p_token, 'teacher');
    const R = this.rewards();
    const bad = (x, lo, hi) => x != null && (!Number.isInteger(x) || x < lo || x > hi);
    if (bad(p_qt, 1, 20) || bad(p_memory, 1, 10) || bad(p_memory_verses, 1, 20) || bad(p_copy, 1, 30) || bad(p_photo, 1, 50) || bad(p_stamp, 1, 50) || bad(p_memory_perfect, 0, 10)
      || (p_photo ?? R.photo) < (p_copy ?? R.copy)) fail('BAD_REWARD');
    const v = this.villageConf();
    for (const [k, x] of [['qt', p_qt], ['memory', p_memory], ['memory_verses', p_memory_verses], ['copy', p_copy], ['photo', p_photo], ['stamp', p_stamp], ['memory_perfect', p_memory_perfect]]) if (x != null) v.rewards[k] = x;
    return this.kids_t_village({ p_token });
  }
  kids_t_chat_mute({ p_token, p_child, p_mute }) {
    this.session(p_token, 'teacher');
    this.child(p_child).chat_muted = !!p_mute;
    return this.kids_t_village({ p_token });
  }
  kids_t_signup({ p_token }) { this.session(p_token, 'teacher'); return { ...this.signupConf() }; }
  kids_t_set_signup({ p_token, p_open, p_code }) {
    this.session(p_token, 'teacher');
    const conf = this.signupConf();
    if (p_code != null) {
      const c = String(p_code).trim();
      if (!/^[가-힣A-Za-z0-9]{4,12}$/.test(c)) fail('BAD_JOIN_CODE_FORMAT');
      conf.code = c;
    }
    if (p_open != null) conf.open = !!p_open;
    return { ...conf };
  }
  kids_t_check_consent({ p_token, p_child, p_date }) {
    this.session(p_token, 'teacher');
    if (!p_date || p_date > iso(new Date())) fail('NO_CONSENT');
    const c = this.child(p_child);
    c.consent_checked = true;
    c.consent_date = p_date;
    return { ok: true };
  }
  kids_t_photo_ok({ p_token, p_child, p_week, p_ok }) {
    this.session(p_token, 'teacher');
    const e = this.db.copyEntries.find((x) => x.child === p_child && x.week === p_week && x.photo) || fail('NOT_FOUND');
    e.photo_ok = !!p_ok;
    return { ok: true };
  }
  kids_t_image({ p_token, p_kind, p_child, p_key }) {
    this.session(p_token, 'teacher');
    let id = null;
    if (p_kind === 'copy') id = (this.db.copyEntries.find((x) => x.child === p_child && x.week === p_key) || {}).photo;
    if (p_kind === 'art') id = (this.db.art.find((x) => x.child === p_child && x.id === p_key) || {}).img;
    if (p_kind === 'photo') id = ((this.db.photos || []).find((x) => x.child === p_child && x.id === p_key) || {}).img;
    return { image: imgGet(id) || fail('NOT_FOUND') };
  }
  kids_t_storage({ p_token }) {
    this.session(p_token, 'teacher');
    let bytes = 0;
    for (const id of this.db.imgs || []) bytes += Math.floor(((imgGet(id) || '').length * 3) / 4);
    return { photos: this.db.copyEntries.filter((e) => e.photo).length, drawings: this.db.art.length, bytes, db_bytes: 12 * 1024 * 1024 + bytes };
  }
  kids_t_hide_post({ p_token, p_kind, p_child, p_key, p_hidden }) {
    this.session(p_token, 'teacher');
    if (p_kind === 'art') {
      const a = this.db.art.find((x) => x.child === p_child && x.id === p_key);
      if (a) a.hidden = !!p_hidden;
      return { ok: true };
    }
    if (p_kind === 'photo') {
      const x = (this.db.photos || []).find((q) => q.child === p_child && q.id === p_key);
      if (x) x.hidden = !!p_hidden;
      return { ok: true };
    }
    const list = p_kind === 'qt' ? this.db.qtEntries : this.db.copyEntries;
    const e = list.find((x) => x.child === p_child && (p_kind === 'qt' ? x.day : x.week) === p_key);
    if (e) e.hidden = !!p_hidden;
    return { ok: true };
  }
}
