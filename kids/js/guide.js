// 진숲 어린이 마을 — 마을 지도
// 처음 온 친구도 어디에 무엇이 있고 무엇을 할 수 있는지 한눈에 본다.
// 땅, 길, 다리, 건물 자리는 마을을 짓는 값(world.js, isles.js, pool.js, park.js)을 그대로 써서 그린다.
// 장소를 누르면 하는 일과 열매, 지금 열렸는지가 나오고 '여기로 가기'로 그곳까지 걸어간다.
import { TD_ON } from './tddate.js';
import { h } from './ui.js';
import { ZONES } from './portals.js';
import { SCHOOL, CRAFTSHOP, PARK_ISLE, POOL_ISLE, BOARD_ISLE, HIDE_ISLE, NBR_ISLE, RACE_ISLE, FIELD_ISLE, AIR_ISLE, HILL_ISLE, HILL, GYM, SWIMBEACH, stairPoint, PIER, JETTY, HARBOR, pierPoint, regionOf, DISTRICTS, AVENUES, RING_ROAD, landLoop, CAVE_HILL, districtById, OUT_ISLES, outById } from './isles.js';
import { mkW, LOTS, LOT_HW, LOT_D, ROW_Z as MK_ROWS, STREET as MK_ST, OFFICE as MK_OFFICE, WARE as MK_WARE, KINDS as MK_KINDS, storeName } from './store-data.js';
import { balloonDoor, OIL, oilW, TOWERS, CRUDE_TANKS, FUEL_TANKS, OIL_OFFICE, RACK, PLANT, GAS, gasW } from './oil-data.js';
import { PLOTS as FD_PLOTS, fieldW, PLOT_W, PLOT_D, FIELD_MAP, FIELD_ROT } from './fieldisle.js';
import { airW, RUNWAY, APRON, HANGAR, TOWER, RAMP, PLANES } from './air-data.js';
import { TURTLE_SPOT } from './turtle-data.js';
import { surfDoor, SURF_SHOP, SURF_SCORE } from './surfbeach.js';
import { snowDoor, SNOW_SHOP, SNOW_SCORE, SNOW_LIFT, SNOW_SLED } from './snowpark.js';
import { BIRD_TREE, lightDoor, wkW, WK_ROT, WOOD_SHOP, POWER_HOUSE, PANELS, PANEL, TURBINES, KIND as WK_KIND, CAUSE as WK_CAUSE, spotInfo as wkSpot } from './works-data.js';
import { CAR, carDoor, lotDoor, roadDoor, dockDoor, CAR_OFFICE, BUILD, BUILD_YARD, buildDoor, YARD as SHIPYARD, SLIP, SHIP_OFFICE, ECON_BOARD } from './firms-data.js';
import { MILL, BAKERY } from './food-data.js';
import { TRACK, trackLocal, toWorld as raceWorld, BOOTH as RC_BOOTH, BOARD as RC_BOARD } from './raceisle.js';
import { PLAZA as RC_PLAZA } from './racetrack.js';
import { NB_LOTS, NB_BRIDGE_DEG, NB_PLAZA_R, NB_STREET_R, NB_STREET_W, NB_BOARD, NB_HW, NB_HD } from './nbrisle.js';
import { HS_SPOTS, HS_TREE, HS_KINDS, PATH_R } from './hideisle.js';
import { BG_TABLES, PAD_R } from './boardisle.js';
import { PATHS, PLAZA, YARD, CAVE } from './world.js';
import { POOL } from './pool.js';
import { ARK } from './ark.js';
import { DIG_SPOTS } from './beach.js';
import { PARK } from './park.js';
import { VILLAGERS } from './villagers.js';
import { REWARD } from './economy.js';
import { XMAS_ON } from './xmas.js';
import { STAIRS } from './hill-data.js';
import { trailPoint, LADDER } from './hillisle.js';
import { PRAY } from './pray.js';
import { SAND_PLOTS } from './sand-data.js';
import { SB_SIGN } from './swimbeach.js';

const NS = 'http://www.w3.org/2000/svg';
function sv(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) el.setAttribute(k, v);
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const n2 = (v) => Math.round(v * 100) / 100;
const WALK = 5.2; // 걷는 빠르기 (world.js WALK_SPEED)

// 보는 칸: 왼쪽 x, 위쪽 z, 너비, 높이 (북쪽(-z)이 위). r은 표시 크기
const VIEWS = [
  { id: 'main', name: '시내', tab: '시내', box: [-40, -40, 80, 80], r: 2.8 },
  { id: 'park', name: '놀이동산', tab: '놀이동산', box: [-27, 36, 54, 54], r: 2.2 },
  { id: 'pool', name: '바닷가 마을', tab: '바닷가', box: [23, 9, 46, 54], r: 1.9 },
  { id: 'board', name: '보드게임 공원', tab: '보드게임', box: [-71, -18, 42, 36], r: 1.6 },
  { id: 'hide', name: '숨바꼭질 숲', tab: '숨바꼭질', box: [-44, -104.2, 76, 72], r: 2.6 },
  { id: 'nbr', name: '이웃 마을', tab: '이웃 마을', box: [-79.5, 9, 66, 66], r: 2.2 },
  { id: 'race', name: '레이싱 경기장', tab: '레이싱', box: [20.8, -98.1, 101, 101], r: 3.4 },
  { id: 'field', name: '마을 들판과 일터', tab: '들판', box: [-102, -66, 74, 74], r: 2.2 }, // 2026-12-08 일터(목공소, 전력)까지
  { id: 'air', name: '진숲 비행장', tab: '비행장', box: [-88.5, -114, 58, 58], r: 1.9 },
  { id: 'hill', name: '진숲 언덕과 체육관', tab: '언덕', box: [6, -133, 58, 58], r: 1.9 },
  ...OUT_ISLES.map((o) => ({ id: o.id, name: o.name, tab: o.name.replace('진숲 ', ''), box: [o.x - o.r - 7 + (o.box ? 6 : 0), o.z - o.r - 8 + (o.box ? 7 : 0), (o.r + 7 - (o.box ? 6 : 0)) * 2, (o.r + 7 - (o.box ? 6 : 0)) * 2], r: o.box ? n2((o.r + 1) * 0.056) : 1.6, out: true })), // 문으로만 가는 섬 (2026-12-25)
  { id: 'all', name: '전체', tab: '전체', box: [-131, -128, 264, 232], r: 5.4 },
];
// '으로'와 '로' (받침이 없거나 ㄹ이면 '로'): 마을로, 공원으로
const toward = (w) => { const k = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return `${w}${k > 0 && k !== 8 ? '으로' : '로'}`; };
const ISLE_NAME = { main: '시내', park: '놀이동산', pool: '바닷가 마을', board: '보드게임 공원', hide: '숨바꼭질 숲', nbr: '이웃 마을', race: '레이싱 경기장', field: '마을 들판', air: '진숲 비행장', hill: '진숲 언덕', ...Object.fromEntries(OUT_ISLES.map((o) => [o.id, o.name])) };
// 보드게임 섬 탁자 (지도에 쓰는 소개)
const BG_SPOTS = {
  fruit: ['🔔', '같은 과일 다섯 개면 종 치기', ['펼쳐진 카드에 같은 과일이 꼭 다섯 개면 가운데 종을 먼저 쳐요. 다섯 개가 아닌데 치면 다른 사람에게 한 장씩 줘요.', '카드가 없으면 나가고, 마지막까지 남거나 3분 뒤 카드가 가장 많은 사람이 이겨요.']],
  yut: ['🎋', '윷 던지고 말 옮기기', ['도·개·걸·윷·모와 빽도로 말을 옮기고, 모서리에 멈추면 지름길로 가요.', '말 2개나 4개로 할 수 있고, 넷이면 2:2 편 놀이도 해요.']],
  n77: ['🃏', '11의 배수와 77 피하기', ['카드를 한 장씩 내며 합계를 더해요. 11, 22, 33… 이나 77 이상이 되면 생명을 잃어요.']],
  code: ['🔢', '숨은 숫자 타일 맞히기', ['0~11 숫자 타일을 작은 수부터 늘어놓고, 친구의 숨은 타일 숫자를 추리해서 맞혀요.']],
  mancala: ['🪨', '돌 놓아 창고에 모으기', ['구멍의 돌을 한 알씩 놓아 가며 내 창고에 더 많이 모아요. 창고에 쏙 들어가면 한 번 더!']],
  dots: ['✏️', '점 잇기로 땅 차지하기', ['점과 점 사이에 선을 그어 네모를 닫으면 내 땅이 되고 한 번 더 그어요.']],
};
const CAT = {
  word: { name: '말씀', color: '#E8714F' },
  town: { name: '마을', color: '#3E8F4A' },
  play: { name: '놀이', color: '#2F86C9' },
  ride: { name: '놀이기구', color: '#CF4F94' },
};
const UNLOCK = { qt: '묵상의 숲으로', memory: '암송의 집으로', library: TD_ON ? '통독 등대로' : '필사 도서관으로' };

// 땅 모양 (isles.js landLoop): 바닷가 풀밭 끝(0), 모래 끝(5), 얕은 물 끝(12). 처음 한 번 셈해 둔다
let LAND = null;
const landPts = () => LAND || (LAND = [0, 5, 12].map((lv) => landLoop(lv, 1.5).map(([x, z]) => `${n2(x)},${n2(z)}`).join(' ')));

export function createGuide(o) {
  const v = o.village;
  let view = 'main', sel = null, timer = 0, els = null, spots = [];
  let lastTree = null, lastDig = null; // 지도에서 누른 열매 나무, 보물 자리 번호

  // ---------- 장소 ----------
  // isle: 섬, cat: 갈래, lock: 놀이 마당이 열려야 하는 곳, need: 서버 기능 이름, lbl: 이름표 자리(s 아래, n 위, e 오른쪽, w 왼쪽)
  function makeSpots(c) {
    const F = c.features || {}, t = c.today || {}, cur = c.verse;
    const L = [];
    const add = (s) => { if (!s.hide) L.push(s); };
    add({ id: 'memory', isle: 'main', cat: 'word', icon: '📖', name: '암송의 집', short: '이번 주 말씀 외우기', x: -11, z: -13.4, lbl: 's',
      now: cur ? `이번 주 말씀: ${cur.ref}${cur.passed ? ' (도장 받았어요)' : cur.practiced_today ? ' (오늘 연습했어요)' : ''}` : '',
      lines: ['이번 주 말씀을 읽어 보기, 빈칸 채우기, 순서대로 놓기로 외워요.', '말씀 도장판에서 연습한 말씀과 빨간 도장을 봐요. 같은 말씀을 세 번 연습하거나 90점 이상 받으면 도장이 찍혀요.'],
      reward: `연습하면 구절마다 하루 ${REWARD.memory}개${REWARD.verses ? `(하루 ${REWARD.verses}구절까지)` : ''}${REWARD.perfect > 0 ? `, 한 번도 안 틀리면(100점) ${REWARD.perfect}개 더` : ''}, 세 번 연습하거나 90점 이상으로 도장을 받으면 ${REWARD.stamp}개`,
      go: { t: 'door', id: 'memory' } });
    add({ id: 'qt', isle: 'main', cat: 'word', icon: '🌿', name: '묵상의 숲', short: '날마다 하는 묵상', x: -17.8, z: 1.1, lbl: 's',
      now: t.qt ? `오늘 묵상: ${t.qt.title}${t.qt.done ? ' (마쳤어요)' : ''}` : '',
      lines: [TD_ON ? '그날 통독 이야기 가운데 한두 절을 골라 읽고, 읽어요·머물러요·생각해요·기도해요·쉬어요 다섯 단계로 묵상해요.' : '날마다 이번 주 이야기의 성경 말씀 한두 절을 읽고, 읽어요·머물러요·생각해요·기도해요·쉬어요 다섯 단계로 묵상해요.',
        c.opens && c.opens.includes('qt') && !c.open ? (c.opens.includes('tongdok') ? '통독 등대에서 오늘 이야기를 먼저 읽어요. 묵상까지 마치면 놀이 마당과 놀이기구가 열려요.' : '오늘 묵상을 마치면 놀이 마당과 놀이기구가 열려요.') : null].filter(Boolean),
      reward: `하루에 처음 마치면 ${REWARD.qt}개`,
      go: { t: 'door', id: 'qt' } });
    if (TD_ON) add({ id: 'library', isle: 'main', cat: 'word', icon: '💡', name: '통독 등대', short: '온 교회가 함께 읽는 오늘 이야기', x: 11.2, z: -13.4, lbl: 's',
      now: t.tongdok ? `오늘 통독: ${t.tongdok.ref} '${t.tongdok.title}'${t.tongdok.done ? ' (읽었어요)' : ''}` : '',
      lines: ['온 교회가 그날 읽는 성경 말씀을 이야기로 읽어요. 물음에 답하면 등대에 불이 하나 켜지고, 이어서 그 말씀으로 묵상해요.', '성경책으로 다 읽었다면 등대에 알려 주세요. 주일에는 쉬어요.'],
      reward: `하루에 처음 읽으면 ${REWARD.tongdok}개${REWARD.tongdok_full ? `, 성경책으로 다 읽으면 ${REWARD.tongdok_full}개 더` : ''}`,
      go: { t: 'door', id: 'library' } });
    else add({ id: 'library', isle: 'main', cat: 'word', icon: '✏️', name: '필사 도서관', short: '이번 주 이야기 따라 쓰기', x: 11.2, z: -13.4, lbl: 's',
      now: t.copy ? `이번 주 필사: ${t.theme || t.copy.ref}${t.copy.done ? ' (마쳤어요)' : ''}` : '',
      lines: ['이번 주 하나님 나라 이야기를 읽고 따라 써요.', F.photo10 ? '공책에 손으로 써서 사진을 올릴 수도 있어요.' : null].filter(Boolean),
      reward: F.photo10 ? `한 주에 처음 마치면 ${REWARD.copy}개, 공책 사진을 올리면 그 주 필사 열매가 모두 ${REWARD.photo}개` : `한 주에 처음 마치면 ${REWARD.copy}개`,
      go: { t: 'door', id: 'library' } });
    add({ id: 'plaza', isle: 'main', cat: 'town', icon: '🌲', name: '광장', label: '광장', short: '숲지기 솔, 마을 게시판, 건의함', x: 3.4, z: -4.9, lbl: 'e',
      lines: ['마을 한가운데예요. 벤치 두 개에 앉아 쉴 수도 있어요.'],
      subs: [
        { icon: '🌲', name: '숲지기 솔', text: TD_ON ? '오늘 할 일(통독, 묵상, 암송)을 알려 주고 그곳으로 데려다줘요.' : '오늘 할 일(묵상, 암송, 필사)을 알려 주고 그곳으로 데려다줘요.', go: { t: 'guide' } },
        { icon: '📋', name: '마을 게시판', text: TD_ON ? '이번 주 말씀과 오늘 통독·묵상, 이번 주 암송을 했는지 한눈에 봐요.' : '이번 주 이야기와 말씀, 오늘 묵상·이번 주 필사·암송을 했는지 한눈에 봐요.', go: { t: 'door', id: 'board' } },
        F.feedback ? { icon: '📮', name: '마을 건의함', text: '앱에 바라는 것이나 이상한 곳을 써서 선생님께 보내요. 친구들에게는 보이지 않아요.', go: { t: 'door', id: 'suggest' } } : null,
        XMAS_ON ? { icon: '🎄', name: '크리스마스 트리', text: '트리를 누르면 불빛이 무지개로 반짝이고 찬송 \'기쁘다 구주 오셨네 만백성 맞으라\'가 울려요. 12월 31일까지 있어요.', go: { t: 'point', x: 0, z: -1.9 } } : null,
      ].filter(Boolean) });
    // 크리스마스 기간(대림절 첫째 주일부터 12월 31일까지)에만: 광장 남쪽 길가의 성탄 구유
    if (XMAS_ON) add({ id: 'xmas_nativity', isle: 'main', cat: 'town', icon: '⭐', name: '성탄 구유', short: '아기 예수님 이야기 (12월 31일까지)', x: 4.6, z: 7.3, lbl: 'e',
      lines: ['구유에 누운 아기 예수님과 마리아, 요셉, 목자, 양이 있어요.', '누르면 누가복음 2장 이야기와 말씀을 읽어요.'],
      go: { t: 'door', id: 'xmas_nativity' } });
    add({ id: 'home', isle: 'main', cat: 'town', icon: '🏠', name: '내 집', short: F.home ? '방·마당·밭 꾸미기' : '주민 꾸미기', x: 0, z: -21, lbl: 's',
      lines: F.home ? ['내 방과 마당, 밭을 꾸며요. 꾸밀 물건은 열매 상점에서 사요.',
        F.expand ? `'집 넓히기 공사 터' 팻말을 누르면 거실, 주방, 방 2, 방 3${F.bath ? ', 화장실' : ''}을 지어요. 거실과 주방은 열매 20개, 방${F.bath ? '과 화장실' : ''}은 15개예요(선생님 할인이 있으면 더 싸요). 방마다 벽지와 바닥을 고르고, 주방 조리대에서 요리 놀이를 해요.${F.bath ? ' 화장실은 내 방 뒤에 생기고, 변기·세면대·욕조 같은 화장실 물건을 놓아요.' : ''}${F.up2 ? " 2층 방(열매 25개)은 '집 넓히기'에서 지어요. 내 방 위에 생기고 집 동쪽 바깥 나무 계단으로 올라가요." : ''}` : null,
        F.hlock ? "아래 '🔓 열림' 단추로 집 문을 잠가 둘 수 있어요. 잠가 두면 내가 마을에 없을 때 친구들이 들어오지 못해요." : null,
        F.houses ? "'집 꾸미기'의 '🏡 집 모양'에서 우리 집 모양과 지붕 색을 골라요. 나무 오두막과 빨간 벽돌집은 누구나, 한옥·통나무집·버섯집·작은 성은 열매 15개예요. 사기 전에 미리 볼 수 있어요." : null,
        '밭에 씨앗을 심으면 며칠에 걸쳐 자라고, 물은 12시간에 한 번 줄 수 있어요. 대구에 비가 오면 비가 물을 줘요.',
        F.trade ? '채소는 거두고, 꽃은 따요. 딴 꽃은 밭에 남아 며칠 뒤에 또 피어요. 거둔 것은 나눔 수레에 올리거나, 팔거나, 무역 항구 주문에 보내요.' : null,
        '"나는 심었고 아볼로는 물을 주었으되 오직 하나님은 자라나게 하셨나니" (고린도전서 3장 6절). 심고 물을 주는 것은 우리 몫이고, 자라게 하시는 분은 하나님이에요.',
        F.booth ? '내 방 뒤 벽 액자에는 네컷 사진관 사진첩에서 고른 사진이 걸려요.' : null,
        '방마다 벽등 아래에 전등 스위치가 있어요. 누르면 그 방 불을 켜고 끄고, 밤에 불을 끄면 방이 어두워져요. 스탠드는 누르면 따로 켜고 꺼요.',
        '옷장을 누르면 옷을 갈아입어요.'].filter(Boolean)
        : ['내 주민의 얼굴, 머리, 옷을 바꿔요.'],
      go: { t: 'door', id: 'home' } });
    if (F.shop) {
      const sells = ['잡은 물고기와 곤충', F.beach ? '캔 보물' : null, F.farm ? '밭에서 거둔 것' : null].filter(Boolean);
      add({ id: 'shop', isle: 'main', cat: 'town', icon: '🛒', name: '열매 상점', short: '열매로 사고팔기', x: 16.6, z: 1.6, lbl: 'n',
        lines: [`모은 열매로 불꽃${F.pets ? ', 애완동물' : ''}, 꾸미기 물건${F.home ? ', 집 꾸미기 물건과 씨앗' : ''}${F.race ? ', 탈것(자전거·오토바이·자동차 열아홉 가지)과 탈것 부품' : ''}을 사요.`,
          F.race ? "안 타는 탈것은 탈것 칸에서 되팔 수 있어요. 살 때 낸 열매의 절반을 돌려받아요." : null,
          F.race ? "탈것 색은 '탈것 꾸미기'에서 공짜로 바꾸고, 산 부품(바퀴, 무늬, 꾸미개, 부스터 불꽃, 경적)을 달아요." : null,
          F.race && F.pets ? "탈것을 타면 데리고 다니는 애완동물이 빈자리에 함께 타요. 사자, 기린 같은 커다란 친구는 큰 트럭 짐칸에 타요. 함께 탈 친구는 가방의 '우리 집 친구'에서 고르거나, 타고 있을 때 동물을 눌러 '내려서 걷기'와 '태우기'로 바꿔요." : null,
          F.sell ? `${sells.join(', ')}을 팔아 열매로 바꿔요.` : null, F.gift ? '친구에게 열매를 선물해요.' : null,
          F.pets3 ? `애완동물은 ${F.petsall ? '데려온 친구를 모두' : '세 마리까지'} 데리고 다녀요. 동물 친구는 팔지 않고, 친구에게 선물하거나 다른 마을 새 식구에게 입양 보낼 수 있어요.` : null,
          F.pets ? "애완동물 이름표는 동물을 누르거나 안아 줄 때만 잠깐 보여요. 가방의 '우리 집 친구'에서 '늘 보기'나 '안 보기'로 바꿀 수 있어요." : null].filter(Boolean),
        go: { t: 'door', id: 'shop' } });
    }
    if (F.bank) {
      const built = Array.isArray(F.nanum) && F.nanum.includes('fountain'), tower = built && F.nanum.includes('belltower');
      add({ id: 'bank', isle: 'main', cat: 'town', icon: '🏦', name: '열매 은행', short: '열매 맡기기, 적금, 나눔 통장', x: 23.4, z: -1.2, lbl: 'e',
        lines: ['보통 예금에 열매를 맡기면 한 주 내내 맡겨 둔 열매에 매주 일요일 이자가 붙어요. 넣고 빼기는 언제든 돼요.',
          '적금은 매주 같은 수의 열매를 넣고, 정해진 주만큼 다 넣으면 보너스를 더해 찾아요.',
          '나눔 통장에 마을 친구들과 함께 열매를 모아요. 목표를 채우면 마을에 모두를 위한 것이 생겨요.'],
        subs: [{ icon: '⛲', name: built ? '나눔 분수' : '나눔 분수 지을 곳', text: built ? '마을 친구들이 나눔 통장으로 함께 지은 분수예요.' : '나눔 통장을 다 채우면 여기에 분수가 생겨요.', go: { t: 'door', id: 'nanum' } },
          built ? { icon: '🔔', name: tower ? '나눔 종탑' : '나눔 종탑 지을 곳', text: tower ? '마을 친구들이 함께 지은 종탑이에요. 줄을 당기면 마을에 있는 친구 모두에게 종소리가 들려요. 광장 북쪽, 내 집 앞 잔디밭에 있어요.' : '나눔 통장의 새 목표예요. 다 채우면 광장 북쪽, 내 집 앞 잔디밭에 종탑이 생겨요.', go: { t: 'door', id: 'bell' } } : null].filter(Boolean),
        go: { t: 'door', id: 'bank' } });
    }
    if (F.tithe) add({ id: 'offering', isle: 'main', cat: 'town', icon: '💝', name: '감사 헌금함', short: '십일조, 하나님 나라의 일', x: -4.6, z: -6.2, lbl: 'w',
      lines: ['이번 주 번 열매의 십분의 일을 단추 하나로 하나님께 드려요. 누가 얼마를 드렸는지는 친구들에게 보이지 않아요.',
        "'하나님 나라의 일' 게시판에서 정의로운 일(억울한 사람의 편에 서기, 집을 떠난 이웃), 사랑을 나누는 일(물, 밥, 어린이, 병원선, 우리 동네), 헌신한 이들의 삶과 사역을 돕는 일(성경 번역, 선교사님과 사역자, 우리 교회가 함께하는 사역)을 알고 함께 기도해요.",
        '"모든 것이 주께로 말미암았사오니 우리가 주의 손에서 받은 것으로 주께 드렸을 뿐이니이다" (역대상 29장 14절 뒷부분)'],
      go: { t: 'door', id: 'offering' } });
    if (F.trade) add({ id: 'harbor', isle: 'main', cat: 'town', icon: '⚓', name: '무역 항구', short: '다른 마을 배 주문, 오늘 시세', x: HARBOR.door.x, z: HARBOR.door.z - 3.4, lbl: 'e',
      lines: ['날마다 다른 마을 배 네 척이 와서 밭에서 거둔 채소와 꽃, 진숲 빵집에서 구운 빵을 주문해요. 마을 친구들과 함께 채우고, 다 채우면 함께 보낸 친구 모두가 열매를 더 받아요.',
        '오늘 시세판에서 작물과 꽃의 오늘 값을 봐요. 그날 마을에서 많이 팔린 것은 값이 내려가고, 다음 날이면 처음 값으로 돌아가요.',
        '"네 하나님 여호와를 기억하라 그가 네게 재물 얻을 능을 주셨음이라" (신명기 8장 18절 앞부분)'],
      subs: [{ icon: '📈', name: '오늘 시세판', text: '작물과 꽃마다 오늘 값과 오늘 마을에서 팔린 수를 봐요.', go: { t: 'door', id: 'harbor_market' } },
        { icon: '🚢', name: '주문 게시판', text: '다른 마을 배의 오늘 주문과 함께 채운 친구들을 봐요.', go: { t: 'door', id: 'harbor_orders' } }],
      go: { t: 'door', id: 'harbor' } });
    add({ id: 'fruit', isle: 'main', cat: 'town', icon: '🍎', name: '열매 나무', short: '열매 따 먹기', tree: true,
      lines: ['사과, 감, 복숭아가 달린 나무를 누르면 하나 따서 냠냠 먹어요. 딴 열매는 75초쯤 뒤에 다시 열려요.', '먹는 놀이예요. 상점에서 쓰는 열매는 늘지 않아요.'],
      go: { t: 'fruit' }, goText: '가까운 열매 나무로' });
    add({ id: 'fish', isle: 'main', cat: 'play', icon: '🎣', name: '반짝 연못 낚시터', label: '연못 낚시터', short: '연못 물고기 낚기', x: -9.5, z: 13, lbl: 's', lock: true,
      lines: ['데크 끝에서 물고기 그림자 근처로 낚싯대를 던져요. 찌가 쑥 들어가면 얼른 당겨요.', '잡은 물고기는 물고기 도감에 모이고, 오늘의 큰 물고기 기록판도 있어요.'],
      go: { t: 'door', id: 'fish' } });
    add({ id: 'art', isle: 'main', cat: 'play', icon: '🎨', name: '그림 공방', short: '이젤에서 그림 그리기', x: 11.2, z: 11.2, lbl: 'e', lock: true,
      lines: ['이젤에서 연필, 붓, 크레파스, 도장 같은 도구로 그림을 그려요.', '가장 최근 그림 여섯 장이 공방 전시 벽에 걸려요.'],
      go: { t: 'door', id: 'art' } });
    add({ id: 'jrlong', isle: 'main', cat: 'play', icon: '🪢', name: '긴 줄넘기 잔디밭', label: '긴 줄넘기', short: '친구들과 긴 줄 함께 넘기', x: 12.6, z: -5.2, lbl: 'e', need: 'jr2',
      lines: [TD_ON ? '통독 등대 옆 잔디밭에서 마을 친구 하랑이와 다온이가 긴 줄을 돌려요. 여섯 명까지 줄 안에 나란히 서서 함께 뛰어요.' : '필사 도서관 옆 잔디밭에서 마을 친구 하랑이와 다온이가 긴 줄을 돌려요. 여섯 명까지 줄 안에 나란히 서서 함께 뛰어요.',
        '한 명이라도 걸리면 끝나고, 모두 함께 넘은 수가 모둠 기록이 돼요. 혼자 연습해도 되고, 그날 말씀 활동을 안 해도 할 수 있어요.'],
      go: { t: 'door', id: 'jrlong' } });
    add({ id: 'dungeon', isle: 'main', cat: 'play', icon: '🛡️', name: '새벽 동굴', short: '하나님의 전신갑주 입고 동굴 깨기', x: n2(CAVE.x), z: n2(CAVE.z), lbl: 'e', lock: true, need: 'dungeon',
      lines: ['갑주의 방에서 진리의 허리띠, 의의 흉배, 평안의 복음의 신, 믿음의 방패, 구원의 투구, 성령의 검을 입고(엡 6:14-17) 기도한 뒤 동굴에 들어가요.',
        '방마다 갑주 하나로 이기는 시험이 있어요. 거짓말 문 피하기, 쏟아지는 참소 속에서 빛 안에 서기, 불화살 막기, 의심 방울 터뜨리기, 말씀 카드로 그림자 물리치기, 빛의 징검다리 건너기.',
        '오락실 방에서는 화면을 누른 채 밀며 뛰어다니고, 말씀의 빛으로 그림자 떼와 큰 그림자를 물리쳐요. 물결을 이길 때마다 갑주 기술을 하나씩 골라요. 친구를 부르면 한 판에서 함께 싸워요(넷까지). 그림자 떼 굴을 깨면 도전 모드로 끝없는 물결에 도전해요.',
        '마지막 새벽의 방에서 끝까지 서면 새벽이 와요. 동굴을 깨면 다음 동굴이 열리고, 열매를 받아요(하루 5개까지). 친구와 넷까지 함께 갈 수 있어요.'],
      go: { t: 'door', id: 'dungeon' } });
    add({ id: 'omok', isle: 'main', cat: 'play', icon: '⚫', name: '오목 놀이터', label: '오목', short: '오목 두기', x: 7.2, z: 17.4, lbl: 'w', lock: true,
      lines: ['숲지기 솔(쉬움·보통·어려움)이나 지금 마을에 있는 친구와 오목을 둬요.'],
      go: { t: 'door', id: 'omok' } });
    add({ id: 'cook', isle: 'main', cat: 'play', icon: '🍳', name: '숲속 부엌', short: '요리하기', x: 15.6, z: 15.8, lbl: 'e', lock: true,
      lines: ['요리책에서 성경 이야기 속 음식(만나 과자, 붉은 콩죽 같은 것)을 골라 단계마다 요리해요. 친구와 번갈아 할 수도 있어요.',
        "'마음대로 요리하기'로 재료를 골라 만든 요리는 마을 식탁에 올라가요."],
      go: { t: 'door', id: 'cook' } });
    add({ id: 'table', isle: 'main', cat: 'town', icon: '🍽️', name: '마을 식탁', short: '친구 요리 보기', x: 10, z: 21.9, lbl: 's',
      lines: ['친구들이 숲속 부엌에서 만든 요리가 놓여요(가장 최근 네 접시).', F.eat ? '접시를 누르면 누가 만들었는지 보이고, 친구 요리는 한 번씩 먹을 수 있어요.' : '접시를 누르면 누가 만들었는지 보여요.'],
      go: { t: 'table' } });
    if (F.farm) {
      add({ id: 'share', isle: 'main', cat: 'town', icon: '🧺', name: '나눔 수레', short: '친구가 나눈 채소·과일', x: 15.2, z: 21.6, lbl: 'e',
        lines: ['친구들이 밭에서 거둔 것을 바구니에 담아 올려요(최근 바구니 넷, 일주일 동안).', '바구니마다 하나씩 먹을 수 있어요. 내 수확 바구니에서 올릴 수도 있어요.'],
        go: { t: 'share' } });
    }
    add({ id: 'sea', isle: 'pool', cat: 'play', icon: '⛵', name: '바다 낚시 나루터', label: '바다 낚시', short: '배 타고 바다 낚시', x: n2(pierPoint(PIER.len - 1.5).x), z: n2(pierPoint(PIER.len - 1.5).z), lbl: 'e', lock: true, need: 'sea',
      lines: ['나무 다리 끝에서 배를 타고 바다로 노를 저어 나가요.', '갈매기가 맴도는 곳에 물고기 떼가 있어요. 그 근처에서 낚시하면 물고기가 더 많이, 더 빨리 다가와요.',
        '물고기가 물면 줄다리기로 감아 올려요.'],
      go: { t: 'door', id: 'sea' } });
    add({ id: 'bugs', isle: 'main', cat: 'play', icon: '🦋', name: '곤충 채집', short: '그물로 곤충 잡기', lock: true, need: 'bugs', nomap: true,
      lines: ['꽃밭, 풀밭, 나무줄기, 물가에 곤충 25가지가 나타나요(90초마다 바뀌어요). 반딧불이와 귀뚜라미는 밤에만, 소금쟁이는 연못에만 나와요.', '곤충을 누르면 다가가서 그물을 휘둘러요. 잡은 곤충은 가방의 곤충 도감에 모여요.'] });
    // 놀이동산 섬
    const rides = [
      ['carousel', '🎠', '회전목마', 0, 52.5, 's', ['말 여섯 마리가 18초에 한 바퀴 돌며 오르락내리락해요.', "'손 흔들기'로 친구들에게 인사해요."]],
      ['ferris', '🎡', '대관람차', -10.5, 59.5, 's', ['곤돌라 여섯 개가 50초에 한 바퀴 돌아요.', '한 곤돌라에 둘이 나란히 앉을 수 있어요.']],
      ['viking', '🚢', '바이킹', 10.5, 60.5, 's', ['여덟 자리 배가 점점 크게 흔들렸다가(가장 크게 약 49도) 다시 잦아들어요.']],
      ['bumper', '🚗', '범퍼카', 0, 69.5, 's', ['내가 직접 몰아요. 벽이나 다른 차에 부딪히면 쿵! 하고 튕겨요.', '곰 친구들이 모는 차 다섯 대도 함께 달려요.']],
      ['coaster', '🎢', '롤러코스터', -18.3, 63.3, 'n', ['놀이동산 둘레 바다 위를 한 바퀴 달리고, 거꾸로 한 바퀴 도는 고리도 있어요.', '열차는 47초쯤마다 한 번 출발해요. 승강장에서 기다렸다가 타요.']],
    ];
    for (const [id, icon, name, x, z, lbl, lines] of rides) {
      add({ id, isle: 'park', cat: 'ride', icon, name, short: lines[0].replace(/\.$/, ''), x, z, lbl, lock: true,
        lines: [...lines, '타는 동안 1인칭 단추를 누르면 내 눈높이로 봐요.'], go: { t: 'door', id } });
    }
    // 수영장 섬
    add({ id: 'pool', isle: 'pool', cat: 'town', icon: '🏊', name: '진숲 수영장', label: '수영장', short: '헤엄치기', x: POOL.x, z: POOL.z, lbl: 's',
      lines: ['물로 걸어 들어가면 헤엄쳐요. 자유형, 배영, 접영 가운데 골라요.', '북쪽 선베드에 누워 쉴 수도 있어요.'],
      go: { t: 'point', x: POOL.x - POOL.hw + 1.6, z: POOL.z } });
    add({ id: 'swimbeach', isle: 'pool', cat: 'town', icon: '🏖️', name: '진숲 해수욕장', label: '해수욕장', short: '바다에서 헤엄치기', x: n2(SB_SIGN.x), z: n2(SB_SIGN.z), lbl: 's',
      lines: ['놀이동산과 바닷가 마을 사이 바닷가예요. 모래밭을 지나 바다로 걸어 들어가면 헤엄쳐요. 자유형, 배영, 접영과 튜브를 골라요.', '노란 부표 줄 안에서만 놀아요. 배는 들어오지 않아요.', '파라솔 옆 선베드를 누르면 누워서 쉬어요.'], go: { t: 'door', id: 'swimbeach' } });
    add({ id: 'sand', isle: 'pool', cat: 'play', icon: '🏰', name: '모래 마당', label: '모래놀이', short: '모래 파기, 쌓기, 모래상 꾸미기', x: n2(SAND_PLOTS[1].x), z: n2(SAND_PLOTS[1].z), lbl: 'n',
      lines: ['해수욕장 모래밭에 모래 마당이 넷 있어요. 빈 마당에서 모래를 파고 쌓고, 틀로 탑과 성벽을 찍고, 조개와 깃발로 꾸며요.', "'다 만들었어요'를 누르면 친구들도 내 모래상을 봐요. 하루가 지나면 밀물에 씻겨요. 한 사람이 한 마당만 써요."], lock: true, go: { t: 'door', id: 'sand_1' } });
    add({ id: 'dig', isle: 'pool', cat: 'play', icon: '✨', name: '모래사장 보물 캐기', short: '반짝이는 모래 파기', lock: true, need: 'beach', dig: true,
      lines: ['모래밭 열두 자리 가운데 넷이 40초마다 바뀌며 반짝여요(지도의 ✨). 반짝이는 곳을 누르면 삽으로 파요.', '조개껍데기, 불가사리, 진주가 나오고, 아주 가끔 보물 상자도 나와요. 캔 보물은 가방의 보물 도감에 모여요.'],
      go: { t: 'dig' }, goText: '반짝이는 곳으로' });
    add({ id: 'skip', isle: 'pool', cat: 'play', icon: '🌊', name: '물수제비 터', label: '물수제비', short: '돌 튀기기', x: JETTY.x1 - 0.6, z: JETTY.z, lbl: 's', lock: true, need: 'skip',
      lines: ['다리 끝에서 막대 위 바늘이 가운데 초록 칸에 올 때 던질수록 돌이 많이 튀어요.', "'오늘 기록'에서 오늘 가장 많이 튄 친구 다섯 명을 봐요."],
      go: { t: 'door', id: 'skip' } });
    if (F.turtle) add({ id: 'turtle_beach', isle: 'pool', cat: 'play', icon: '🐢', name: '바다거북 나루', label: '바다거북', short: '거북 타고 바다 헤엄치기', x: n2(TURTLE_SPOT.x), z: n2(TURTLE_SPOT.z), lbl: 'e', lock: true, need: 'turtle',
      lines: ["푸른바다거북 친구가 있으면 등에 타고 마을 둘레 바다를 헤엄쳐요. 바다거북은 열매 상점 '특별한 친구' 칸에 있어요.", '잠수하면 산호, 잘피, 해파리, 물고기 떼, 불가사리, 문어, 해마를 만나고, 물 위에서는 돌고래를 만나요. 바다 쓰레기도 주워요.'],
      go: { t: 'door', id: 'turtle_beach' } });
    // 진숲 서핑 해변 (2026-12-27): 문으로만 가는 섬. 북쪽 바다에서 파도를 탄다
    if (F.surf) {
      const at = (id) => { const q = surfDoor(id); return { x: n2(q.x), z: n2(q.z) }; };
      add({ id: 'surf_go', isle: 'surf', cat: 'play', icon: '🏄', name: '파도 타는 바다', label: '파도타기', short: '서핑보드로 파도 타기', ...at('surf_go'), lbl: 'n', lock: true, need: 'surf',
        lines: ['바다에 앉아 다가오는 파도를 고르고, 빠르게 저어 파도를 잡은 뒤 벌떡 일어서요. 큰 파도는 끝이 말려 통이 돼요.', '파도 하나마다 10점 만점으로 점수를 받아요. 스펀지 보드는 그냥 빌려 타요.'], go: { t: 'door', id: 'surf_go' } });
      add({ id: 'surf_shop', isle: 'surf', cat: 'town', icon: '🛒', name: '진숲 서핑 가게', label: '서핑 가게', short: '서핑보드 사고 꾸미기', ...at('surf_shop'), lbl: 's',
        lines: ['펀보드, 롱보드, 피시 보드, 숏보드를 팔아요. 색 여덟 가지와 무늬 여섯 가지에서 골라요.', '한 번 사면 언제든 값 없이 타고, 색과 무늬도 다시 바꿀 수 있어요.'], go: { t: 'door', id: 'surf_shop' } });
      add({ id: 'surf_board', isle: 'surf', cat: 'town', icon: '🏆', name: '파도 기록판', label: '기록판', short: '이번 주 최고의 파도와 배지', ...at('surf_board'), lbl: 's',
        lines: ['친구마다 가장 높은 점수를 받은 파도가 하나씩 올라가요. 내 서핑 배지도 여기서 봐요.'], go: { t: 'door', id: 'surf_board' } });
    }
    // 진숲 스키장 (2026-12-28): 문으로만 가는 섬. 북쪽 눈 덮인 산에서 겨울 운동을 한다
    if (F.snow) {
      const at = (id) => { const q = snowDoor(id); return { x: n2(q.x), z: n2(q.z) }; };
      add({ id: 'snow_go', isle: 'snow', cat: 'play', icon: '⛷️', name: '스키 산 리프트', label: '스키 산', short: '스키, 스노보드, 스키점프', ...at('snow_go'), lbl: 's', lock: true, need: 'snow',
        lines: ['리프트를 타고 올라가 슬로프 셋을 마음대로 내려오거나, 깃발 회전과 활강으로 빠르기를 겨뤄요.', '점프 놀이터와 하프파이프에서는 돌고 뒤집는 묘기로, 스키점프에서는 멀리 날아 점수를 받아요. 장비는 그냥 빌려 타요.'], go: { t: 'door', id: 'snow_go' } });
      add({ id: 'snow_sled', isle: 'snow', cat: 'play', icon: '🛷', name: '진숲 썰매장', label: '썰매장', short: '눈썰매, 튜브, 봅슬레이', ...at('snow_sled'), lbl: 's', lock: true, need: 'snow',
        lines: ['토끼, 곰, 고양이와 나란히 눈썰매 경주를 하고, 튜브를 타고 빙글빙글 돌며 눈꽃을 모아요.', '얼음 썰매길에서는 봅슬레이, 루지, 스켈레톤 가운데 골라 타요. 처음에 힘껏 밀수록 빨라요.'], go: { t: 'door', id: 'snow_sled' } });
      add({ id: 'snow_shop', isle: 'snow', cat: 'town', icon: '🛒', name: '진숲 스키 하우스', label: '장비 가게', short: '겨울 장비 사고 꾸미기', ...at('snow_shop'), lbl: 's',
        lines: ['눈썰매, 튜브, 스키, 스노보드, 봅슬레이를 팔아요. 색 여덟 가지와 무늬 여섯 가지에서 골라요.', '사지 않아도 모든 종목을 탈 수 있어요. 내 장비는 색과 무늬를 언제든 바꿀 수 있어요.'], go: { t: 'door', id: 'snow_shop' } });
      add({ id: 'snow_board', isle: 'snow', cat: 'town', icon: '🏆', name: '겨울 기록판', label: '기록판', short: '종목마다 이번 주 으뜸과 배지', ...at('snow_board'), lbl: 's',
        lines: ['종목마다 가장 좋은 기록을 낸 친구가 올라가요. 겨울 배지 아홉 개도 여기서 봐요.'], go: { t: 'door', id: 'snow_board' } });
    }
    add({ id: 'ark', isle: 'pool', cat: 'play', icon: '🌈', name: '노아의 방주 짝 맞추기', label: '노아의 방주', short: '동물 카드 짝 맞추기', x: ARK.x, z: ARK.z, lbl: 'n', lock: true, need: 'ark',
      lines: ['탁자 위 동물 카드를 두 장씩 뒤집어 같은 동물 짝을 찾아요. 동물들이 둘씩 방주에 들어간 이야기(창세기 7장)에서 따왔어요.',
        '혼자 하면 쉬움(12장), 보통(16장), 어려움(20장)을 고르고, 친구와 하면 20장으로 번갈아 뒤집어요.',
        F.arkboard ? '혼자 하기 기록은 이번 주 기록판에 올라가요. 난이도마다 가장 빠른 10명이 보이고, 일요일마다 새로 시작해요.' : null].filter(Boolean),
      go: { t: 'door', id: 'ark' } });
    // 보드게임 섬: 탁자 여섯
    for (const t of BG_TABLES) {
      const [icon, short, lines] = BG_SPOTS[t.id];
      add({ id: 'bg_' + t.id, isle: 'board', cat: 'play', icon, name: t.name, short, x: t.x + t.dx * 0.6, z: t.z + t.dz * 0.6, lbl: t.dz < -0.3 ? 'n' : t.dz > 0.3 ? 's' : t.dx > 0 ? 'e' : 'w', lock: true,
        lines: [...lines, t.id === 'mancala' ? '컴퓨터 친구(쉬움·보통·어려움)나 마을 친구와 둘이서 해요.' : '컴퓨터 친구(쉬움·보통·어려움)나 마을 친구들과 넷까지 함께해요. 방을 만들어 친구를 부르고, 빈자리에는 컴퓨터 친구를 앉혀요.'], go: { t: 'door', id: 'bg_' + t.id } });
    }
    // 진숲 갯벌 (2026-12-15): 보드게임 공원 서쪽 바닷가 물때판
    if (F.getbol) add({ id: 'getbol', isle: 'board', cat: 'play', icon: '🦀', name: '진숲 갯벌', label: '갯벌', short: '물 빠진 갯벌에서 갯벌 친구 만나기', x: -64.6, z: 9.3, lbl: 'w', lock: true, need: 'getbol',
      lines: ['보드게임 공원 서쪽 바닷가에 갯벌이 있어요. 10분마다 물이 빠지고 들어와요. 물때판 바늘이 지금 물때를 가리켜요.', '물이 빠지면 펄 위를 걸어 다니며 거품이 오르는 구멍을 호미로 파요. 칠게, 농게, 바지락, 개불, 낙지 같은 갯벌 친구를 만나 살펴보고 돌려보내요. 만난 친구는 가방의 갯벌 도감에 모여요.'],
      go: { t: 'door', id: 'getbol' } });
    // 진숲 노래방 (2026-12-15): 쉼터 북동쪽. 저작권이 끝난 찬송가 일곱 곡
    add({ id: 'sing', isle: 'board', cat: 'play', icon: '🎤', name: '진숲 노래방', label: '노래방', short: '찬송가 반주에 맞춰 노래하기', x: -66, z: -11.1, lbl: 'n',
      lines: ['진숲 쉼터 북동쪽의 보라색 노래방이에요. 피아노 반주에 맞춰 칠해지는 가사를 따라 찬송가를 불러요.', '예수 사랑하심을, 나 같은 죄인 살리신, 고요한 밤 거룩한 밤처럼 교회에서 부르는 찬송가 일곱 곡이 있어요. 영어 원래 가사로도 부를 수 있어요.'],
      go: { t: 'door', id: 'sing' } });
    // 진숲 네컷 사진관 (2026-12-16): 노래방 동쪽, 친구들과 네 컷 사진
    if (F.booth) add({ id: 'photo', isle: 'board', cat: 'play', icon: '📸', name: '진숲 네컷 사진관', label: '사진관', short: '친구들과 네컷 사진 찍기', x: -58, z: -14.6, lbl: 'n',
      lines: ['노래방 동쪽의 분홍색 사진관이에요. 마을 모습으로 친구들과(네 명까지) 네 컷 사진을 찍어요. 한 컷마다 5초 동안 방긋, 만세, 하트, 점프 같은 자세를 골라요.',
        "다 찍으면 테두리 색, 정해진 글, 스티커로 꾸며 인화해요. 인화는 방장만 열매 2개예요. 사진은 사진관 벽과 함께 찍은 친구들의 사진첩에 걸리고, 사진첩에서 '액자에 걸기'를 누르면 우리 집 내 방 액자에 걸려요."],
      go: { t: 'door', id: 'photo' } });
    // 진숲 쉼터 (2026-12-15): 갯벌 북쪽 바닷가 데크 카페
    add({ id: 'cafe', isle: 'board', cat: 'town', icon: '☕', name: '진숲 쉼터', label: '쉼터', short: '바다를 보며 쉬어 가기', x: -72.8, z: -6.7, lbl: 'n',
      lines: ['갯벌 북쪽 바닷가 나무 데크에 있는 작은 카페예요. 주문 창에서 코코아, 보리차, 유자차, 딸기 우유, 바나나 우유, 레몬에이드 가운데 골라 잔을 받아요(열매는 들지 않아요).', '탁자 의자나 바다를 보는 긴 의자에 앉아 쉬어요. 숨 고르기와 쉼 말씀(마태복음 11:28~29)도 있어요.'],
      go: { t: 'door', id: 'cafe' } });
    // 숨바꼭질 섬: 술래 나무
    add({ id: 'hs_tree', isle: 'hide', cat: 'play', icon: '🙈', name: '술래 나무', label: '숨바꼭질', short: '숨바꼭질 하기', x: HS_TREE.x, z: HS_TREE.z + 1.4, lbl: 's', lock: true, need: 'hide',
      lines: ['술래가 나무에 눈을 가리고 30초를 세는 동안 숨을 곳 47군데(헛간, 뒤집힌 배, 나무 구멍, 옥수수밭, 놀이 터널, 흙 동굴…) 가운데 한 곳에 숨어요.',
        '술래는 2분 동안 숨을 곳을 눌러 찾아봐요. 찾힌 친구는 같이 찾지 않고 술래 나무 옆에서 구경해요. 처음 찾힌 친구가 다음 술래예요.',
        '컴퓨터 친구(다람이, 콩이, 별이)나 마을 친구와 해요(모두 8명까지). 친구가 방을 열면 초대가 없어도 술래 나무에서 들어갈 수 있어요. 이기면 열매 1개, 하루 3개까지 받아요.'],
      go: { t: 'door', id: 'hs_tree' } });
    // 이웃 마을 섬: 안내판과 집마다 (집 이름표는 이웃 마을 보기에서만)
    add({ id: 'nb_board', isle: 'nbr', cat: 'town', icon: '🏘️', name: '이웃 마을', short: '친구 집에 놀러 가기', x: NB_BOARD.x, z: NB_BOARD.z, lbl: 'e', need: 'nbr',
      lines: ['마을 아이들 집이 모두 모여 있어요. 친구가 마을에 없어도 그 친구 집에 놀러 갈 수 있어요.',
        '집을 누르면 놀러 가고, 집 앞 우체통을 누르면 다녀간 인사 스티커를 남겨요. 집 주인은 다음에 내 집에 들어오면 누가 다녀갔는지 봐요.',
        "가운데 '이웃 마을 안내판'을 누르면 친구 이름으로 집을 찾을 수 있어요."],
      go: { t: 'door', id: 'nb_board' } });
    // 레이싱 섬: 출발선 부스와 기록판
    {
      const b = raceWorld(RC_BOOTH.a, RC_BOOTH.b), r = raceWorld(RC_BOARD.a, RC_BOARD.b);
      add({ id: 'race', isle: 'race', cat: 'play', icon: '🏁', name: '레이싱 경기장 출발선', label: '경주', short: '탈것 타고 세 바퀴 경주', x: b.x, z: b.z, lbl: 'w', lock: true, need: 'race',
        lines: ['출발선 부스를 누르면 경주 방이 열려요. 경기장에 있는 친구는 출발선을 눌러 들어오고, 다른 곳에 있는 친구는 ‘친구 부르기’로 불러요(넷까지, 혼자도 돼요).',
          '열매 상점에서 산 탈것으로 달려요. 자동차가 가장 빠르고 오토바이, 자전거 차례예요. 탈것이 없으면 자전거를 빌려 타요.',
          '초록불이 켜지면 오른쪽 ‘가속’을 누르고 있어요. 왼쪽 핸들의 오른쪽·왼쪽을 눌러 방향을 잡고, ‘브레이크’로 멈춰요(자판은 ↑ ← → ↓).',
          '부스터는 8초마다 다 차요. 누르면 3초 동안 더 빨라져요(자판은 스페이스). 바퀴와 날개 부품을 달면 조금 더 빨라요. 흙길은 느리고 벽에 부딪히면 느려져요. 한 바퀴 약 220인 경주로를 세 바퀴 먼저 돌면 1등!'],
        reward: '열매는 없어요. 세 바퀴 시간이 기록판에 남아요',
        go: { t: 'door', id: 'race' } });
      add({ id: 'race_board', isle: 'race', cat: 'play', icon: '🏆', name: '레이싱 기록판', label: '기록판', short: '이번 주 가장 빠른 기록', x: r.x, z: r.z, lbl: 'e', need: 'race',
        lines: ['자전거(빌린 자전거도 함께), 오토바이, 자동차마다 이번 주와 지금까지 가장 빠른 열 명을 보여 줘요.'],
        go: { t: 'door', id: 'race_board' } });
    }
    // 마을 들판: 들판 관리소, 농기구 가게, 밭과 논
    if (F.field) {
      const M = FIELD_MAP, oW = fieldW(M.office.a, M.office.b), tW = fieldW(M.tools.a, M.tools.b), cW = fieldW(-4.8, 0);
      add({ id: 'field_office', isle: 'field', cat: 'town', icon: '🏡', name: '들판 관리소', short: '땅 사기, 빌리기', x: oW.x, z: oW.z, lbl: 's',
        lines: ['들판의 밭 16칸과 논 8칸 가운데 빈 땅을 사거나 빌려요. 산 땅은 계속 내 땅이고, 빌린 땅은 7일마다 빌리는 값을 내요.', '모든 땅의 주인과 무엇이 자라는지 한눈에 봐요.'],
        go: { t: 'door', id: 'field_office' } });
      add({ id: 'field_tools', isle: 'field', cat: 'town', icon: '🧰', name: '농기구 가게', short: '도구 사기, 농기계 빌리기', x: tW.x, z: tW.z, lbl: 'n',
        lines: ['괭이, 물뿌리개, 낫은 사서 계속 쓰거나 하루 빌려요. 손 도구로는 한 줄씩 일해요.', '경운기, 스프링클러, 콤바인은 하루 빌려서 한 칸을 한 번에 갈고, 물 주고, 거둬요.'],
        go: { t: 'door', id: 'field_tools' } });
      add({ id: 'field_plots', isle: 'field', cat: 'town', icon: '🌾', name: '밭과 논', short: '땅 24칸에서 농사짓기', x: cW.x, z: cW.z, lbl: 'n',
        lines: ['밭은 갈기, 씨 뿌리기, 물 주기, 김매기, 거두기. 논은 갈기, 물 대기, 모내기, 논물 관리(중간 물떼기, 다시 물 대기), 김매기, 거두기 전 물 빼기, 거두기예요.',
          '당근은 3일, 감자는 4일, 밀은 5일, 벼는 6일이면 다 자라요. 물을 넉넉히 주고, 비료를 주고, 잡초를 뽑으면 더 많이 거둬요.',
          '"그런즉 심는 이나 물주는 이는 아무 것도 아니로되 오직 자라나게 하시는 하나님 뿐이니라" (고린도전서 3장 7절)'],
        go: { t: 'point', x: cW.x, z: cW.z } });
    }
    // 마을 일터: 진숲 목공소, 진숲 전력 관리소, 고칠 곳 (2026-12-08)
    if (F.works) {
      const wW = wkW(WOOD_SHOP.s, WOOD_SHOP.t), pW = wkW(POWER_HOUSE.s, POWER_HOUSE.t);
      add({ id: 'co_wood', isle: 'field', cat: 'town', icon: '🪚', name: '진숲 목공소', short: '고칠 곳 보기, 회사 통장', x: n2(wW.x), z: n2(wW.z), lbl: 's', need: 'works',
        lines: ['나무로 가구를 만들고 마을의 벤치와 나무 다리를 고치는 회사예요.', '대구에 센 바람이 불거나 아침이 되면 고칠 곳이 생겨요. 가서 망치로 고치면 품삯 열매를 받아요.', '목공소 통장, 마을 살림 통장도 여기서 봐요.'],
        go: { t: 'door', id: 'co_wood' } });
      add({ id: 'co_power', isle: 'field', cat: 'town', icon: '⚡', name: '진숲 전력 관리소', short: '태양광·풍력 전기, 점검', x: n2(pW.x), z: n2(pW.z), lbl: 'n', need: 'works',
        lines: ['대구의 진짜 햇빛과 바람으로 전기를 만들어 마을에 팔아요.', '태양광 판에 먼지나 눈이 앉으면 판 앞에서 닦고, 풍력 발전기 점검은 관리소 안에서 해요.'],
        go: { t: 'door', id: 'co_power' } });
      for (const j of (c.worksJobs || [])) {
        if (j.kind === 'inspect') continue;
        const info = wkSpot(j.spot);
        if (info.house) continue; // 수출 가구와 빵 상자는 목공소와 빵집 안에서 한다 (그 건물 핀으로 간다)
        let x = info.x, z = info.z;
        if (info.benchIndex != null) { const b = (v.benches || [])[info.benchIndex]; if (!b) continue; x = b.x; z = b.z; }
        if (!Number.isFinite(x)) continue;
        const K = WK_KIND[j.kind] || WK_KIND.repair;
        add({ id: 'job_' + j.spot, isle: regionOf(x, z), cat: 'town', icon: K.icon, name: info.name, label: K.tag, short: `${WK_CAUSE[j.cause] || K.tag} · ${K.verb}`, x: n2(x), z: n2(z), lbl: 'e', need: 'works', small: true,
          lines: [`${WK_CAUSE[j.cause] || ''} 가서 ${K.when || '일하면'} 품삯 열매를 받아요.`],
          go: { t: 'door', id: 'job_' + j.spot } });
      }
    }
    // 새 회사 셋: 진숲 자동차 공장, 진숲 건설, 진숲 조선소 (2026-12-08). 일감 표시는 위의 마을 일터 고칠 곳과 같이 그린다
    if (F.works && F.firms) {
      const cd = carDoor(CAR_OFFICE.lx), bd = buildDoor();
      add({ id: 'co_car', isle: regionOf(cd.x, cd.z), cat: 'town', icon: '🚗', name: '진숲 자동차 공장', short: '자동차 조립, 회사 통장', x: n2(CAR.x), z: n2(CAR.z), lbl: 'n', need: 'works',
        lines: ['탈것과 부품을 만들어 파는 회사예요. 열매 상점에서 탈것이 팔리면 공장에 조립 주문이 들어와요.', '조립 칸 앞에 가서 뼈대, 바퀴, 몸체, 운전대, 불빛 검사 차례대로 조립하면 품삯 열매를 받아요.'],
        go: { t: 'door', id: 'co_car' } });
      add({ id: 'co_build', isle: regionOf(bd.x, bd.z), cat: 'town', icon: '🏗️', name: '진숲 건설', short: '패인 길 메우기, 회사 통장', x: n2(BUILD.x), z: n2(BUILD.z), lbl: 'w', need: 'works',
        lines: ['집 모양과 집 넓히기 공사를 팔고, 마을 길의 패인 곳을 메우는 회사예요.', '대구에 큰비가 오거나 얼었던 땅이 녹으면, 그리고 화요일·금요일 아침에 길이 패요. 가서 메우면 품삯 열매를 받아요.'],
        go: { t: 'door', id: 'co_build' } });
      add({ id: 'co_ship', isle: 'main', cat: 'town', icon: '⚓', name: '진숲 조선소', short: '배 고치기, 따개비 떼기', x: n2(SHIP_OFFICE.x), z: n2(SHIP_OFFICE.z), lbl: 's', need: 'works',
        lines: ['무역 항구 잔교 끝에 있는 배 고치는 곳이에요. 센 바람에 배가 다치면 고치고, 수요일 아침에는 배 밑바닥 따개비를 떼어 내요.', '다른 마을 주문을 마을이 다 채우면 짐을 실어 가는 값(운임)을 조선소가 받아요.'],
        go: { t: 'door', id: 'co_ship' } });
    }
    // 배고픔과 진숲 방앗간·빵집 (2026-12-08, food-data.js와 같은 값)
    {
      const bd = { x: BAKERY.x + Math.sin(BAKERY.rot) * BAKERY.door, z: BAKERY.z + Math.cos(BAKERY.rot) * BAKERY.door };
      add({ id: 'bakery', isle: 'main', cat: 'town', icon: '🥖', name: '진숲 빵집', short: '빵과 주먹밥 사기, 내 밀가루로 굽기', x: n2(bd.x), z: n2(bd.z), lbl: 'w', need: 'bakery',
        lines: ['마을에서 놀면 배가 조금씩 고파져요. 배가 고프면 천천히 걷고 달리기를 못 해요.', '빵집에서 열매로 빵을 사거나, 방앗간에서 빻은 밀가루를 가져와 반죽하고 오븐에 구워요.', '빵은 먹고, 친구에게 나눠 주고, 무역 항구에 온 다른 마을 배에도 팔아요.', ...(F.baker ? ["빵집 옆 '오늘의 빵' 진열대에는 제빵사가 된 친구가 구운 특별한 빵과 케이크가 놓여요. 직업학교에서 제빵사 자격증을 따면 나도 하루에 한 판을 구워 내 이름으로 팔 수 있어요."] : [])],
        go: { t: 'door', id: 'bakery' } });
      add({ id: 'mill', isle: 'field', cat: 'town', icon: '🌾', name: '진숲 방앗간', short: '밀을 빻아 밀가루 만들기', x: MILL.x, z: MILL.z, lbl: 'n', need: 'bakery',
        lines: ['마을 들판 북동쪽의 풍차 방앗간이에요. 바람이 세게 불면 날개가 더 빨리 돌아요.', '들판에서 거둔 밀을 맷돌에 빻아 밀가루를 만들어요. 밀가루는 진숲 빵집에서 빵으로 구워요.'],
        go: { t: 'door', id: 'mill' } });
    }
    // 진숲 장터: 사무소, 도매상, 차린 가게들 (2026-12-25)
    if (F.store) {
      const a = mkW(MK_OFFICE.x, MK_OFFICE.z), b = mkW(MK_WARE.x, MK_WARE.z), D = v.storeIsle && v.storeIsle.data;
      add({ id: 'mk_office', isle: 'market', cat: 'town', icon: '🏪', name: '장터 사무소', short: '빈터를 골라 내 가게 차리기', x: a.x, z: a.z, lbl: 's', need: 'store',
        lines: ['빈터를 골라 열매 30개를 투자하면 내 가게를 차릴 수 있어요. 채소 가게, 주스 가게, 간식 가게, 꽃집, 소품 가게가 있어요.', '거둔 채소와 꽃으로 물건을 만들어 진열하면 봄이와 튼튼이 같은 마을 친구와 이웃 마을 사람들이 걸어와서 사 가요. 가게 앞에 기다리는 손님은 직접 맞아 물건을 드리고 거스름돈을 줘요. 하루에 열매 10개까지 벌어요.', '벽지와 진열장, 화분으로 꾸미고 더 투자해서 넓혀요. 가게를 접으면 투자한 열매의 절반을 돌려받아요.', '친구 가게에서 처음 산 물건은 장터 도감에 모여요. 모두 스무 가지예요. 꽃집과 소품 가게에서 산 것은 우리 집에 놓을 수 있어요.'],
        go: { t: 'door', id: 'mk_office' } });
      add({ id: 'mk_ware', isle: 'market', cat: 'town', icon: '📦', name: '도매상', short: '가게 물건 만들 재료 사기', x: b.x, z: b.z, lbl: 's', need: 'store',
        lines: ['가게 물건을 만들 재료를 열매로 사요. 직접 기른 채소와 꽃이 있으면 사지 않아도 돼요.'], go: { t: 'door', id: 'mk_ware' } });
      for (const s of (D && D.stores) || []) { const l = LOTS[s.lot - 1], w = mkW(l.x, l.z - 2.4); add({ id: `st_${s.lot}`, isle: 'market', cat: 'town', icon: MK_KINDS[s.kind].icon, name: storeName(s), label: s.name, short: `장터 ${s.lot}번 터`, x: n2(w.x), z: n2(w.z), lbl: 's', small: true,
        lines: [`${s.name}의 ${MK_KINDS[s.kind].name}예요.`.replace('집예요', '집이에요')], go: { t: 'door', id: `st_${s.lot}` }, goText: '구경하러 가기' }); }
    }
    // 진숲 직업학교 (2026-12-25)
    if (F.career) add({ id: 'school', isle: 'main', cat: 'town', icon: '🏫', name: '진숲 직업학교', label: '직업학교', short: '직업을 배우고 자격증 받기', x: SCHOOL.x, z: SCHOOL.z + SCHOOL.d / 2 + 0.7, lbl: 'n',
      lines: ['진숲 주유소 북쪽에 있는 시계탑 학교예요. 목수, 전기 기술자, 자동차 정비사, 길 닦는 사람, 배 만드는 사람, 제빵사, 정유 기술자 가운데 배우고 싶은 직업을 골라요.', '수업료는 열매 10개예요. 하루에 하나씩 사흘 동안 배우고 시험을 마치면 자격증을 받아요. 직업이 생기면 이름 앞에 직업 그림이 붙고 작업복을 입을 수 있어요. 그 회사에서 일하면 열매를 더 받는데, 견습생은 1개, 숙련공은 2개, 장인은 3개예요.'],
      go: { t: 'door', id: 'school' } });
    if (F.career) add({ id: 'craft', isle: 'main', cat: 'town', icon: '🧰', name: '작업실', label: '작업실', short: '자격증으로 직업 작품 만들기', x: CRAFTSHOP.x, z: CRAFTSHOP.z + 1.6, lbl: 'e',
      lines: ['진숲 직업학교 바로 옆이에요. 자격증을 딴 일꾼은 일주일에 하나씩 자기 직업의 작품을 만들어요. 목수는 흔들목마, 제빵사는 딸기 케이크, 배 만드는 사람은 모형 돛단배를 만들어요.', '숙련공과 장인이 되면 만들 수 있는 작품이 하나씩 늘어요. 만든 작품은 우리 집에 놓거나 친구에게 선물해요. 집에서 작품을 누르면 만든 사람 이름이 나와요.'],
      go: { t: 'door', id: 'craft' } });
    // 직업마다 그 직업만 하는 일 (2026-12-27)
    const JW = F.jobwork || [];
    if (JW.includes('oil')) { const L = balloonDoor(); add({ id: 'balloon_field', isle: 'main', cat: 'town', icon: '🎈', name: '열기구 들판', label: '열기구 들판', short: '정유 기술자가 띄운 열기구 올려다보기', x: L.x, z: L.z, lbl: 'n',
      lines: ['진숲 주유소 서쪽, 숨바꼭질 숲으로 가는 큰길 옆 풀밭이에요. 직업이 정유 기술자인 친구가 하루에 하나씩 열기구를 띄워요.', '원유를 나눌 때 나온 프로판을 가스통에 담고, 찬 바람을 넣은 풍선을 버너로 세워요. 높이마다 바람 방향이 달라서 알맞은 높이를 찾아 별을 모아요.', '누구나 하루에 한 번 불을 켜 줄 수 있어요. 열기구를 띄운 친구는 열매 1개를 받아요.'],
      go: { t: 'door', id: 'balloon_field' }, goText: '구경하러 가기' }); }
    if (JW.includes('ship')) { const L = dockDoor(); add({ id: 'boat_dock', isle: 'main', cat: 'town', icon: '⛵', name: '새 배 나루', label: '새 배 나루', short: '배 만드는 사람이 지은 배 구경하기', x: L.x, z: L.z, lbl: 's',
      lines: ['무역 항구 잔교 끝, 진숲 조선소 마당에서 동쪽으로 뻗은 널길이에요. 직업이 배 만드는 사람인 친구가 하루에 한 척씩 배를 지어 띄워요.', '물이 새는 틈을 뱃밥으로 메우고, 짐을 양쪽에 고르게 놓고, 배 옆에 그은 줄까지만 잠기게 짐을 실어요. 배와 돛 색도 골라요.', '누구나 하루에 한 번 배에 손을 흔들 수 있어요. 배를 지은 친구는 열매 1개를 받아요.'],
      go: { t: 'door', id: 'boat_dock' }, goText: '구경하러 가기' }); }
    if (JW.includes('build')) { const L = roadDoor(); add({ id: 'pattern_road', isle: 'main', cat: 'town', icon: '🧱', name: '무늬 길', label: '무늬 길', short: '길 닦는 사람이 깐 길 밟아 보기', x: L.x, z: L.z, lbl: 's',
      lines: ['진숲 건설 사무실 앞 풀밭에 있는 길이에요. 직업이 길 닦는 사람인 친구가 하루에 한 칸씩 깔아요.', '수평기 방울을 보며 모래를 판판하게 고르고, 크기가 다른 돌을 빈틈없이 끼우고, 내가 그린 무늬로 돌을 놓아 다짐기로 다져요. 한 칸을 칠하면 거울처럼 네 곳이 함께 칠해져요.', '누구나 하루에 한 번 무늬를 밟으며 뛸 수 있어요. 길을 깐 친구는 열매 1개를 받아요.'],
      go: { t: 'door', id: 'pattern_road' }, goText: '구경하러 가기' }); }
    if (JW.includes('power')) { const L = lightDoor(); add({ id: 'light_yard', isle: 'main', cat: 'town', icon: '💡', name: '별빛 마당', label: '별빛 마당', short: '전기 기술자가 만든 불빛 구경하기', x: L.x, z: L.z, lbl: 'n',
      lines: ['진숲 전력 태양광판 뒤 풀밭에 있는 마당이에요. 직업이 전기 기술자인 친구가 하루에 하나씩 불빛 장식을 만들어 세워요.', '끊어진 곳에 전기가 통하는 물건을 잇고, 전깃줄을 돌려 전구까지 길을 내고, 전구를 차례대로 달아요. 밤에 가면 더 환하게 빛나요.', '누구나 하루에 한 번 불빛을 춤추게 할 수 있어요. 친구가 하면 만든 아이가 열매 1개를 받아요(하나에 3개까지).'],
      go: { t: 'door', id: 'light_yard' }, goText: '구경하러 가기' }); }
    if (JW.includes('car')) { const L = lotDoor(); add({ id: 'car_lot', isle: 'main', cat: 'town', icon: '🔧', name: '고친 차 마당', label: '고친 차 마당', short: '정비사가 고친 차 구경하기', x: L.x, z: L.z, lbl: 's',
      lines: ['진숲 자동차 공장 앞 큰길 건너편에 있는 마당이에요. 직업이 자동차 정비사인 친구가 하루에 한 대씩 고장 난 차를 고쳐 세워 둬요.', '정비사는 차 주인 말을 듣고 시동과 전조등, 연료 바늘, 브레이크, 와이퍼, 타이어를 살펴 고장 난 곳을 찾아요. 바퀴를 끼우고 세차한 뒤 색과 무늬도 골라요.', '누구나 하루에 한 번 빵빵 인사할 수 있어요. 친구가 인사하면 차를 고친 아이가 열매 1개를 받아요(한 대에 3개까지).'],
      go: { t: 'door', id: 'car_lot' }, goText: '구경하러 가기' }); }
    if (JW.includes('wood')) add({ id: 'bird_tree', isle: 'main', cat: 'town', icon: '🐦', name: '새들의 나무', label: '새들의 나무', short: '목수가 지은 새집 구경하기', x: BIRD_TREE.x, z: BIRD_TREE.z + 2.6, lbl: 's',
      lines: ['진숲 목공소 바로 옆에 있는 큰 나무예요. 직업이 목수인 친구가 하루에 한 채씩 새집을 지어 가지에 달아요.', '새집을 단 이튿날부터 박새, 곤줄박이, 쇠박새, 진박새가 찾아와 둥지를 짓고 알을 품고 새끼를 길러요. 새집은 이레 동안 걸려 있어요.', '누구나 하루에 한 번 모이를 줄 수 있어요. 친구가 모이를 주면 새집을 지은 아이가 열매 1개를 받아요(한 채에 3개까지).'],
      go: { t: 'door', id: 'bird_tree' }, goText: '구경하러 가기' });
    // 진숲 정유와 주유소 (2026-12-25)
    if (F.oil) {
      const ow = oilW(OIL_OFFICE.x, OIL_OFFICE.z), gw = gasW(0, 0);
      add({ id: 'co_oil', isle: 'oil', cat: 'town', icon: '🛢️', name: '진숲 정유', short: '원유 나누기, 회사 통장', x: n2(ow.x), z: n2(ow.z), lbl: 's', need: 'works',
        lines: ['배로 들여온 원유를 데워 가스, 휘발유, 등유, 경유로 나누는 회사예요. 북쪽 먼바다의 작은 섬에 있어서 둘레 길 동쪽 문으로만 가요.', '월요일과 목요일 아침에 원유 실은 배가 들어오거나 주유소 기름이 모자라면 증류탑에 일이 생겨요. 세 친구가 한 단계씩 일하고 품삯을 받아요.'],
        go: { t: 'door', id: 'co_oil' } });
      add({ id: 'gas', isle: 'main', cat: 'town', icon: '⛽', name: '진숲 주유소', short: '오토바이와 자동차에 기름 넣기', x: n2(gw.x), z: n2(gw.z), lbl: 'n', need: 'oil',
        lines: ['오토바이와 자동차는 달린 만큼 기름이 줄어요. 차를 탄 채 지붕 밑으로 들어가 기름을 넣어요.', '기름이 떨어져도 천천히 갈 수 있어요. 자전거와 등에 타는 동물은 기름이 들지 않아요.'],
        go: { t: 'door', id: 'gas' } });
    }
    if (F.works || F.trade) add({ id: 'econ_board', isle: 'main', cat: 'town', icon: '📈', name: '마을 물가판', short: '회사들의 오늘 장사, 작물 시세', x: ECON_BOARD.x, z: ECON_BOARD.z, lbl: 'n',
      lines: ['마을 회사들이 오늘 열매를 얼마나 벌고 썼는지, 지난 7일 이익은 어땠는지 한눈에 봐요.', '마을 살림에 들어온 세금과 오늘 값이 내려간 작물도 봐요.'],
      go: { t: 'door', id: 'econ_board' } });
    // 진숲 비행장: 격납고, 관제탑 (2026-12-08)
    if (F.air) {
      const hW = airW(HANGAR.a - HANGAR.ha - 1.3, HANGAR.b), tW = airW(TOWER.a, TOWER.b), rW = airW(RUNWAY.a, 0);
      add({ id: 'air_hangar', isle: 'air', cat: 'play', icon: '🛩️', name: '격납고', short: '비행기 빌리기, 사기', x: n2(hW.x), z: n2(hW.z), lbl: 'w', need: 'air', lock: true,
        lines: ['비행기를 빌려 타거나 사서 섬 하늘을 마음껏 날아요. 빌리면 열매를 조금 내고 몇 분 날고, 사면 언제든 공짜로 날아요.', '경비행기, 글라이더, 곡예 복엽기, 수상비행기가 있어요. 공중제비와 옆으로 한 바퀴 같은 곡예를 하면 배지를 받아요.'],
        go: { t: 'door', id: 'air_hangar' } });
      add({ id: 'air_tower', isle: 'air', cat: 'town', icon: '🗼', name: '관제탑', short: '고리 코스 기록판, 비행 배지', x: n2(tW.x), z: n2(tW.z), lbl: 'n', need: 'air',
        lines: ['고리 코스 기록판(이번 주, 모든 기록)과 내 비행 배지를 봐요.', '비행기와 바람에 대해서도 배워요.'],
        go: { t: 'door', id: 'air_tower' } });
      add({ id: 'air_runway', isle: 'air', cat: 'town', icon: '🛫', name: '활주로', short: '비행기가 뜨고 내리는 길', x: n2(rW.x), z: n2(rW.z), lbl: 'e', need: 'air', small: true,
        lines: ['비행기는 활주로 끝에서 출발해요. 바람 자루가 대구의 진짜 바람을 따라 움직여요.'], go: { t: 'point', x: n2(rW.x), z: n2(rW.z) } });
    }
    // 진숲 언덕과 체육관 (2026-12-22): 말씀 계단 넷, 야곱의 사닥다리, 등산로, 체육관
    STAIRS.forEach((S, i) => { const p = stairPoint(i, HILL.r0 + 1.25); add({ id: S.id, isle: 'hill', cat: 'word', icon: S.icon, name: S.name, short: `${S.book} 말씀을 쓰며 오르기`, x: n2(p.x), z: n2(p.z), lbl: 's',
      lines: [S.about, '한 절을 쓰면 계단을 세 단 오르고 등불이 하나 켜져요. 글자판으로 쓰거나 낱말을 차례로 눌러요.'], reward: F.steps ? `한 줄을 다 쓰고 꼭대기에 오르면 하루에 한 번 ${F.steps}개` : null, go: { t: 'door', id: S.id } }); });
    add({ id: 'ladder', isle: 'hill', cat: 'word', icon: '🪜', name: '야곱의 사닥다리', label: '사닥다리', short: '언덕 꼭대기, 창세기 28장', x: n2(LADDER.x), z: n2(LADDER.z), lbl: 'n',
      lines: ['언덕 꼭대기에 하늘까지 닿은 사닥다리가 있어요. 야곱이 꿈에서 본 것처럼 하나님의 사자들이 오르락내리락해요.'], go: { t: 'door', id: 'ladder' } });
    add({ id: 'pray', isle: 'hill', cat: 'word', icon: '🙏', name: '마음을 올려 드리는 곳', label: '기도', short: '언덕 꼭대기, 하나님께 이야기 드리기', x: n2(PRAY.x), z: n2(PRAY.z), lbl: 's',
      lines: ['하나님께 드리고 싶은 말을 적으면 고른 색 연기를 입고 하늘로 올라가요.', '쓴 글은 어디에도 남지 않아요. 선생님도 친구도 볼 수 없어요.'], go: { t: 'door', id: 'pray' } });
    { const p = trailPoint(0.45); add({ id: 'trail', isle: 'hill', cat: 'town', icon: '🥾', name: '진숲 언덕 등산로', label: '등산로', short: '빙 돌아 꼭대기까지 걷기', x: n2(p.x), z: n2(p.z), lbl: 'n',
      lines: ['서쪽 기슭에서 시작해 언덕 뒤를 돌아 꼭대기에 닿는 길이에요. 계단으로 올라가도 되고, 풀밭 비탈을 바로 올라가도 돼요.'], go: { t: 'point', x: n2(trailPoint(0).x), z: n2(trailPoint(0).z) } }); }
    add({ id: 'gym', isle: 'hill', cat: 'play', icon: '🏋️', name: '진숲 체육관', label: '체육관', short: '달리기, 역기, 아령, 매달리기, 권투', x: n2(GYM.x), z: n2(GYM.z + 1.2), lbl: 's',
      lines: ['러닝머신에서 달리고, 역기와 아령을 들고, 철봉에 오래 매달리고, 샌드백을 쳐요. 지붕이 있어서 비 오는 날에도 좋아요.', '내 최고 기록은 이 기기에 남아요. 열매는 주지 않아요.'], go: { t: 'door', id: 'gym_dumb' } });
    if (F.nbr && v.nbrIsle) {
      const meId = c.me && c.me.id;
      for (const l of NB_LOTS) {
        const ow = v.nbrIsle.ownerOf(l.i);
        if (!ow) continue;
        const mine = ow.id === meId;
        add({ id: `nbh${l.i}`, isle: 'nbr', cat: 'town', icon: mine ? '🏡' : '🏠', name: mine ? `내 집 (${ow.name})` : `${ow.name}의 집`, label: ow.name, short: mine ? '우리 집' : '놀러 가기',
          x: l.x, z: l.z, lbl: 's', mini: true, lines: mine ? ['이웃 마을에 있는 우리 집이에요. 누르면 우리 집에 들어가요.'] : [`${ow.name}의 집이에요. 누르면 놀러 가요. ${F.hlock ? '친구가 마을에 없어도 들어갈 수 있지만, 문을 잠가 둔 집은 친구가 마을에 있을 때만 들어가요.' : '친구가 마을에 없어도 들어갈 수 있어요.'}`, '집 앞 우체통에 인사 스티커를 남길 수 있어요.'],
          go: { t: 'door', id: `nb_${l.i}` }, goText: mine ? '우리 집으로' : '놀러 가기' });
      }
    }
    return L;
  }
  // 마을 친구 (자리는 놀이동산과 같은 시계로 정해진다)
  function npcSpot(i) {
    const d = VILLAGERS[i], vg = v.villagers;
    const p = npcPos(i);
    const doing = vg && vg.doingText ? vg.doingText(p) : '';
    return { id: `npc${i}`, npc: i, isle: d.isle || 'main', cat: 'town', icon: '🌱', name: d.name, short: d.about,
      lines: [d.about, doing ? `지금: ${doing}` : null, '가까이 가서 누르면 하이파이브, 가위바위보를 하고 간식도 나눠 먹어요.'].filter(Boolean),
      go: vg ? { t: 'npc', i } : null, goText: '같이 놀러 가기' };
  }
  function npcPos(i) {
    const vg = v.villagers;
    if (!vg) return null;
    try {
      if (vg.held(i)) { const q = vg.list[i].av.root.position; return { x: q.x, z: q.z, act: 'hold' }; }
      return vg.plan(i, v.park.now());
    } catch (e) { const q = vg.list[i] && vg.list[i].av.root.position; return q ? { x: q.x, z: q.z, act: vg.list[i].act } : null; }
  }
  function myPos() {
    if (v.atHome) { const b = v.homeSpot && v.homeSpot(); return { x: b ? b.x : 0, z: b ? b.z : -17.8, ry: 0, home: true }; }
    const r = v.player && v.player.root;
    return r ? { x: r.position.x, z: r.position.z, ry: r.rotation.y } : { x: 0, z: 0, ry: 0 };
  }
  function isleOf(p) { return regionOf(p.x, p.z); }

  // ---------- 상태 ----------
  function status(sp, c) {
    if (sp.need && !(c.features || {})[sp.need]) return { cls: 'soon', text: '곧 열려요' };
    if (!sp.lock) return null;
    return c.open ? { cls: 'ok', text: '오늘은 열려 있어요. 지금 놀 수 있어요!' } : { cls: 'lock', text: `🔒 ${c.hint} 열려요` };
  }
  const unlockTo = (c) => (c.opens && c.opens.includes('tongdok') ? 'library' : !c.opens || c.opens.includes('qt') ? 'qt' : c.opens.includes('memory') ? 'memory' : 'library');

  // 문으로만 가는 섬은 아주 먼 바다에 있어서, '전체' 칸에서는 바다 빈 곳(isles.js map)에 옮겨 그린다
  const mp = (x, z) => { if (view !== 'all' || z > -200) return [x, z]; const q = OUT_ISLES.find((i) => Math.hypot(x - i.x, z - i.z) < i.r + 14); return q ? [(x - q.x) * (q.map.k || 1) + q.map.x, (z - q.z) * (q.map.k || 1) + q.map.z] : [x, z]; };
  function outIsleG(q) {
    const g = sv('g', {}), C = { cx: q.x, cy: q.z }, R = (x0, z0, w, d, fill, more = {}) => sv('rect', { x: n2(q.x + x0), y: n2(q.z + z0), width: w, height: d, fill, ...more });
    if (q.box) { const [hx, hz, c] = q.box, B = (m, fill, more = {}) => sv('rect', { x: q.x - hx - m, y: q.z - hz - m, width: (hx + m) * 2, height: (hz + m) * 2, rx: c + m, fill, ...more }); g.append(B(12, '#8FDDF0'), B(5, '#F3E2B4'), B(0, '#8DCC5F', { class: 'gm-land', 'data-isle': q.id, stroke: '#E6DCC6', 'stroke-width': 0.4 })); }
    else g.append(sv('circle', { ...C, r: q.r + 12, fill: '#8FDDF0' }), sv('circle', { ...C, r: q.r + 5, fill: '#F3E2B4' }), sv('circle', { class: 'gm-land', 'data-isle': q.id, ...C, r: q.r, fill: '#8DCC5F', stroke: '#E6DCC6', 'stroke-width': 0.4 }));
    if (q.id === 'market') { // 진숲 장터: 길, 터 스물네 곳(차린 가게는 색을 칠한다), 사무소와 도매상 (store-data.js와 같은 값)
      const by = new Map(((v.storeIsle && v.storeIsle.data && v.storeIsle.data.stores) || []).map((s) => [s.lot, s]));
      for (const z of MK_ROWS) g.append(R(-24.3, z, 48.6, MK_ST, '#E8CFA6'));
      g.append(R(-2.3, MK_ROWS[3], 4.6, 26 - MK_ROWS[3], '#E8CFA6'), R(-10, MK_ROWS[0] + MK_ST, 20, 7, '#E8CFA6'));
      for (const l of LOTS) { const s = by.get(l.lot); g.append(R(l.x - LOT_HW + 0.2, l.z - LOT_D, LOT_HW * 2 - 0.4, LOT_D - 0.3, s ? MK_KINDS[s.kind].col : '#A9D888', { rx: 0.5, stroke: s ? '#6B4429' : '#7CBD52', 'stroke-width': 0.3, ...(s ? {} : { 'stroke-dasharray': '0.7 0.5' }) })); }
      for (const O of [MK_OFFICE, MK_WARE]) g.append(R(O.x - O.hw, O.z - O.hd, O.hw * 2, O.hd * 2, '#FFF6E4', { rx: 0.3, stroke: '#C9566E', 'stroke-width': 0.35 }));
    }
    if (q.id === 'oil') { // 진숲 정유소 (oil-data.js와 같은 값)
      const P = PLANT, B = '#8A97A6';
      g.append(R(-1.3, -26, 2.6, 10, '#B07F4E'), R(P.x0 + 1.4, P.z0, P.x1 - P.x0 - 2.8, P.z1 - P.z0, '#D6D2C8', { rx: 1.5 }), R(-2.2, -1.6, 4.4, q.r - 1.6, '#A9A5B5'));
      for (const t of [...CRUDE_TANKS.map((k) => [k, '#3B3B42']), ...FUEL_TANKS.map((k) => [k, k.col])]) g.append(sv('circle', { cx: q.x + t[0].x, cy: q.z + t[0].z, r: t[0].r, fill: '#F4F1EA', stroke: t[1], 'stroke-width': 0.5 }));
      for (const t of TOWERS) g.append(sv('circle', { cx: q.x + t.x, cy: q.z + t.z, r: 1.3, fill: '#F0A23C', stroke: '#fff', 'stroke-width': 0.3 }));
      g.append(R(OIL_OFFICE.x - OIL_OFFICE.hw, OIL_OFFICE.z - OIL_OFFICE.hd, OIL_OFFICE.hw * 2, OIL_OFFICE.hd * 2, '#FFF6E4', { rx: 0.3, stroke: '#F08A3C', 'stroke-width': 0.35 }), R(RACK.x - RACK.hw, RACK.z - RACK.hd, RACK.hw * 2, RACK.hd * 2, '#F08A3C', { rx: 0.3, stroke: B, 'stroke-width': 0.2 }));
    }
    if (q.id === 'surf') { // 진숲 서핑 해변: 북쪽 모래밭과 밀려오는 파도, 가게와 기록판
      g.append(R(-44, -20.5, 88, 8.5, '#F3E2B4', { rx: 3 }), R(-1.4, -13, 2.8, 20, '#D8B27C'), R(SURF_SHOP.x - SURF_SHOP.hw, SURF_SHOP.z - SURF_SHOP.hd, SURF_SHOP.hw * 2, SURF_SHOP.hd * 2, '#F28C5A', { rx: 0.4, stroke: '#fff', 'stroke-width': 0.4 }), R(SURF_SCORE.x - 2.4, SURF_SCORE.z - 0.5, 4.8, 1, '#0F4C75'));
      for (const [i, w] of [[0, 34], [1, 28], [2, 20]]) g.append(sv('path', { d: `M${q.x - w} ${q.z - 24 - i * 5} q${w / 4} -3 ${w / 2} 0 t${w / 2} 0 t${w / 2} 0 t${w / 2} 0`, fill: 'none', stroke: '#fff', 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: 0.9 - i * 0.2 }));
    }
    if (q.id === 'snow') { // 진숲 스키장: 눈 광장과 북쪽 산, 슬로프 셋, 가게와 기록판, 리프트와 썰매장
      const pt = (list) => list.map(([x, z]) => `${n2(q.x + x)},${n2(q.z + z)}`).join(' ');
      g.append(R(-44, -13, 88, 26, '#F1F6FB', { rx: 6 }), sv('polygon', { points: pt([[-46, -13], [-34, -36], [-22, -25], [-8, -44], [8, -26], [20, -34], [46, -13]]), fill: '#DCE8F4', stroke: '#fff', 'stroke-width': 0.8, 'stroke-linejoin': 'round' }));
      for (const [x, y, c] of [[-24, -29, '#3C3C46'], [-8, -38, '#3D7FD0'], [10, -27, '#3FA45B'], [30, -23, '#F28C38']]) g.append(sv('path', { d: `M${q.x + x} ${q.z + y} q4 ${(-13 - y) / 3} 0 ${(-13 - y) / 2} t0 ${(-13 - y) / 2}`, fill: 'none', stroke: c, 'stroke-width': 1.2, 'stroke-linecap': 'round' }));
      g.append(R(SNOW_SHOP.x - SNOW_SHOP.hw, SNOW_SHOP.z - SNOW_SHOP.hd, SNOW_SHOP.hw * 2, SNOW_SHOP.hd * 2, '#A9744A', { rx: 0.4, stroke: '#fff', 'stroke-width': 0.5 }), R(SNOW_SCORE.x - 2.6, SNOW_SCORE.z - 0.5, 5.2, 1, '#24466E'), R(SNOW_LIFT.x - 2.4, SNOW_LIFT.z - 1.4, 4.8, 2.8, '#D9574F', { rx: 0.4, stroke: '#fff', 'stroke-width': 0.4 }), R(SNOW_SLED.x - 2.6, SNOW_SLED.z - 1.4, 5.2, 2.8, '#F28C38', { rx: 0.4, stroke: '#fff', 'stroke-width': 0.4 }));
    }
    g.append(R(-1.4, q.gate.z - q.z - 1.8, 2.8, 5, '#E3D3AE'));
    return g;
  }
  // ---------- 그리기 ----------
  function baseLayer() {
    const g = sv('g', { class: 'gm-base', 'aria-hidden': 'true' });
    g.append(sv('rect', { x: -150, y: -140, width: 300, height: 275, fill: '#5FC3E6' }));
    for (const q of OUT_ISLES) g.append(sv('rect', { x: q.x - 60, y: q.z - 60, width: 120, height: 120, fill: '#5FC3E6' }), outIsleG(q));
    const [land, sand, shallow] = landPts();
    g.append(sv('polygon', { points: shallow, fill: '#8FDDF0' }));
    g.append(sv('polygon', { points: sand, fill: '#F3E2B4' }));
    for (const q of OUT_ISLES) { const k = q.map.k || 1, t = sv('g', { transform: `translate(${q.map.x} ${q.map.z}) scale(${k}) translate(${-q.x} ${-q.z})` }); t.append(outIsleG(q)); g.append(t); } // '전체' 칸에서 보이는 자리
    // 나루터와 물수제비 다리 (모래 위, 땅 아래)
    const pier = (u0, u1, w) => [pierPoint(u0, -w), pierPoint(u1, -w), pierPoint(u1, w), pierPoint(u0, w)].map((p) => `${n2(p.x)},${n2(p.z)}`).join(' ');
    g.append(sv('polygon', { points: pier(0, PIER.len, PIER.hw), fill: '#B07F4E' }));
    g.append(sv('polygon', { points: pier(PIER.len - PIER.end, PIER.len, PIER.hw2), fill: '#B07F4E' }));
    g.append(sv('rect', { x: JETTY.x0, y: JETTY.z - JETTY.hw, width: JETTY.x1 - JETTY.x0, height: JETTY.hw * 2, fill: '#B07F4E' }));
    g.append(sv('polygon', { class: 'gm-land', 'data-isle': 'main', points: land, fill: '#8DCC5F' }));
    // 무역 항구 (땅 위에 그린다: 부두 마당이 땅에 걸쳐 있다)
    if ((o.ctx().features || {}).trade) {
      const Hq = HARBOR.quay, Hp = HARBOR.pier, Hh = HARBOR.head, Hs = HARBOR.ship;
      g.append(sv('rect', { x: Hq.x0, y: Hq.z0, width: Hq.x1 - Hq.x0, height: Hq.z1 - Hq.z0, fill: '#C99862', rx: 0.4 }));
      g.append(sv('rect', { x: Hp.x0, y: Hp.z - Hp.hw, width: Hp.x1 - Hp.x0, height: Hp.hw * 2, fill: '#B07F4E' }));
      g.append(sv('rect', { x: Hh.x0, y: Hh.z0, width: Hh.x1 - Hh.x0, height: Hh.z1 - Hh.z0, fill: '#B07F4E' }));
      g.append(sv('ellipse', { cx: Hs.x, cy: Hs.z, rx: Hs.len / 2, ry: Hs.beam / 2, fill: '#B5452F' }));
    }
    // 구역 바닥 (전체 보기에서 누르면 그 구역 보기). 바닷가 마을은 모래색
    for (const d of DISTRICTS) g.append(sv('circle', { class: 'gm-land', 'data-isle': d.id, cx: n2(d.I.x), cy: n2(d.I.z), r: d.I.r, fill: d.id === 'pool' ? '#EDCF92' : '#93D166', stroke: '#E6DCC6', 'stroke-width': 0.4 }));
    // 둘레 길과 큰길 (아스팔트, 가운데 흰 점선)
    for (const [w, col] of [[RING_ROAD.hw * 2 + 0.4, '#E6DCC6'], [RING_ROAD.hw * 2, '#7E838B']]) g.append(sv('circle', { cx: 0, cy: 0, r: RING_ROAD.r, fill: 'none', stroke: col, 'stroke-width': w }));
    for (const a of AVENUES) for (const [w, col] of [[a.hw * 2 + 0.4, '#E6DCC6'], [a.hw * 2, '#7E838B']]) g.append(sv('line', { x1: n2(a.x0), y1: n2(a.z0), x2: n2(a.x1), y2: n2(a.z1), stroke: col, 'stroke-width': w, 'stroke-linecap': 'round' }));
    g.append(sv('circle', { cx: 0, cy: 0, r: RING_ROAD.r, fill: 'none', stroke: '#F4F4EE', 'stroke-width': 0.25, 'stroke-dasharray': '1 1.4' }));
    // 새벽 언덕 (바위 언덕)
    g.append(sv('circle', { cx: n2(CAVE.x), cy: n2(CAVE.z), r: 3.2, fill: '#958EAA', stroke: '#766E8A', 'stroke-width': 0.3 }));
    // 마을 섬 길, 광장, 놀이 마당, 연못
    for (const [w, col] of [[2.7, '#CDB27C'], [2.3, '#EAD7A8']]) {
      for (const p of PATHS) g.append(sv('polyline', { points: p.map(([x, z]) => `${x},${z}`).join(' '), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      g.append(sv('circle', { cx: PLAZA.x, cy: PLAZA.z, r: PLAZA.r + (w - 2.3) / 2, fill: col }));
      g.append(sv('circle', { cx: YARD.x, cy: YARD.z, r: YARD.r + (w - 2.3) / 2, fill: col }));
    }
    g.append(sv('ellipse', { cx: -9.5, cy: 13, rx: 4.6, ry: 3.9, fill: '#7DB85A' }));
    g.append(sv('ellipse', { cx: -9.5, cy: 13, rx: 3.6, ry: 3.06, fill: '#6FC9E9' }));
    // 놀이동산 마당과 입구 길
    g.append(sv('rect', { x: -1.15, y: PARK_ISLE.z - PARK_ISLE.r - 1, width: 2.3, height: PARK_ISLE.r - PARK.r + 2, fill: '#EAD7A8' }));
    g.append(sv('circle', { cx: PARK.x, cy: PARK.z, r: PARK.r + 0.3, fill: '#D9B48C' }));
    g.append(sv('circle', { cx: PARK.x, cy: PARK.z, r: PARK.r, fill: '#F3DDBF' }));
    // 수영장: 둘레 바닥, 선베드 자리, 물, 다리에서 오는 나무 길
    const P = POOL, dx = P.hw + P.deck, dz = P.hd + P.deck, nx = dx - 0.6;
    g.append(sv('rect', { x: POOL_ISLE.x - POOL_ISLE.r - 1, y: POOL_ISLE.z - 1, width: P.x - dx - (POOL_ISLE.x - POOL_ISLE.r - 1) + 0.2, height: 2, fill: '#C99862' }));
    g.append(sv('rect', { x: P.x - dx, y: P.z - dz, width: dx * 2, height: dz * 2, rx: 0.5, fill: '#ECE7DC', stroke: '#CFC6B4', 'stroke-width': 0.2 }));
    g.append(sv('rect', { x: P.x - nx, y: P.z - dz - 0.75, width: nx * 2, height: 1.25, rx: 0.4, fill: '#ECE7DC' }));
    g.append(sv('rect', { x: P.x - P.hw, y: P.z - P.hd, width: P.hw * 2, height: P.hd * 2, fill: '#2E9BD0' }));
    // 보드게임 섬: 다리에서 오는 길, 탁자 둘레 길, 가운데 돌 마당 (boardisle.js와 같은 값)
    {
      const B = BOARD_ISLE, ring = Math.hypot(BG_TABLES[0].x - B.x, BG_TABLES[0].z - B.z);
      g.append(sv('line', { x1: B.x + 4.5, y1: B.z, x2: B.x + B.r + 1, y2: B.z, stroke: '#E9D2A6', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
      g.append(sv('circle', { cx: B.x, cy: B.z, r: ring, fill: 'none', stroke: '#E9D2A6', 'stroke-width': 2.2 }));
      g.append(sv('circle', { cx: B.x, cy: B.z, r: 3.4, fill: '#D9C9A8' }));
      for (const t of BG_TABLES) g.append(sv('circle', { cx: n2(t.x), cy: n2(t.z), r: PAD_R, fill: t.pad, stroke: t.color, 'stroke-width': 0.25 }));
    }
    // 숨바꼭질 섬: 바닷가 모래, 다리에서 오는 길, 둘레 길 둘, 술래 나무 마당, 숨을 곳 47군데 (hideisle.js와 같은 값)
    {
      const I = HIDE_ISLE, A = (d, r) => `${n2(I.x + Math.cos((d * Math.PI) / 180) * r)},${n2(I.z + Math.sin((d * Math.PI) / 180) * r)}`;
      g.append(sv('path', { d: `M${A(84, 23.2)} L${A(84, 29.4)} A29.4 29.4 0 0 1 ${A(166, 29.4)} L${A(166, 23.2)} A23.2 23.2 0 0 0 ${A(84, 23.2)}Z`, fill: '#EED9A6' }));
      g.append(sv('line', { x1: I.x, y1: I.z + I.r + 1, x2: I.x, y2: I.z + 3.5, stroke: '#E9D2A6', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      for (const r of PATH_R) g.append(sv('circle', { cx: I.x, cy: I.z, r, fill: 'none', stroke: '#E9D2A6', 'stroke-width': 1.7 }));
      g.append(sv('circle', { cx: I.x, cy: I.z, r: 4.5, fill: '#D9C9A8' }));
      g.append(sv('circle', { cx: HS_TREE.x, cy: HS_TREE.z, r: 2.4, fill: '#5AAB4E', stroke: '#3F7A4A', 'stroke-width': 0.25 }));
      for (const sp of HS_SPOTS) if (sp.kind !== 'barn') g.append(sv('circle', { cx: n2(sp.x), cy: n2(sp.z), r: Math.max(0.8, Math.min(1.25, HS_KINDS[sp.kind].r)), fill: '#B9D99A', stroke: '#6E9A4E', 'stroke-width': 0.2 }));
    }
    // 이웃 마을 섬: 다리에서 오는 길, 둥근 골목, 분수 마당, 마당과 골목을 잇는 길 (nbrisle.js와 같은 값)
    {
      const I = NBR_ISLE, A = (d, r) => [n2(I.x + Math.cos((d * Math.PI) / 180) * r), n2(I.z + Math.sin((d * Math.PI) / 180) * r)];
      for (const [d, r0, r1] of [[NB_BRIDGE_DEG, NB_STREET_R, I.r + 1], [NB_BRIDGE_DEG, NB_PLAZA_R, NB_STREET_R], [NB_BRIDGE_DEG + 180, NB_PLAZA_R, NB_STREET_R]]) {
        const [x1, y1] = A(d, r0), [x2, y2] = A(d, r1);
        g.append(sv('line', { x1, y1, x2, y2, stroke: '#EAD7A8', 'stroke-width': NB_STREET_W, 'stroke-linecap': 'round' }));
      }
      g.append(sv('circle', { cx: n2(I.x), cy: n2(I.z), r: NB_STREET_R, fill: 'none', stroke: '#EAD7A8', 'stroke-width': NB_STREET_W }));
      g.append(sv('circle', { cx: n2(I.x), cy: n2(I.z), r: NB_PLAZA_R, fill: '#EAD7A8' }));
      g.append(sv('circle', { cx: n2(I.x), cy: n2(I.z), r: 1.5, fill: '#7EC8F2', stroke: '#C9C2B6', 'stroke-width': 0.3 }));
    }
    // 레이싱 섬: 마당, 흙길, 경주로, 출발·도착선 (racetrack.js와 같은 값)
    {
      const W = (a, b) => { const w = raceWorld(a, b); return `${n2(w.x)},${n2(w.z)}`; };
      g.append(sv('polygon', { points: RC_PLAZA.map(([a, b]) => W(a, b)).join(' '), fill: '#E8D9B8' }));
      const loop = [];
      for (let s = 0; s < TRACK.P; s += 0.5) { const t = trackLocal(s, 0); loop.push(W(t.a, t.b)); }
      g.append(sv('polygon', { points: loop.join(' '), fill: 'none', stroke: '#C9B27E', 'stroke-width': (TRACK.BAR - 0.3) * 2, 'stroke-linejoin': 'round' }));
      g.append(sv('polygon', { points: loop.join(' '), fill: 'none', stroke: '#6F6E78', 'stroke-width': TRACK.HW * 2, 'stroke-linejoin': 'round' }));
      g.append(sv('polygon', { points: loop.join(' '), fill: 'none', stroke: '#F4F1EA', 'stroke-width': 0.25, 'stroke-dasharray': '1.4 1.6' }));
      const s0 = trackLocal(0, -TRACK.HW), s1 = trackLocal(0, TRACK.HW), [x1, y1] = W(s0.a, s0.b).split(','), [x2, y2] = W(s1.a, s1.b).split(',');
      g.append(sv('line', { x1, y1, x2, y2, stroke: '#FFFFFF', 'stroke-width': 0.9, 'stroke-dasharray': '0.45 0.45' }));
    }
    // 마을 들판: 흙길, 입구 마당, 수로와 못, 땅 24칸(밭은 흙색, 논은 물색, 내 땅은 노란 테), 농기구 가게와 관리소 (fieldisle.js와 같은 값)
    {
      const P = (a, b) => { const w = fieldW(a, b); return `${n2(w.x)},${n2(w.z)}`; };
      const quad = (a0, a1, b0, b1) => [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)].join(' ');
      const M = FIELD_MAP, mineIds = new Set(((o.ctx().fieldPlots) || []).filter((q) => q.mine).map((q) => q.id));
      g.append(sv('polygon', { points: quad(7.2, FIELD_ISLE.r - 1.2, -11, 11), fill: '#DCCBA6' }));
      g.append(sv('polygon', { points: quad(M.aW - 0.75, M.aE + 0.75, -15.6, 14.35), fill: '#E3CDA0' }));
      g.append(sv('polygon', { points: quad(M.aW - 0.8, FIELD_ISLE.r - 1, -1.25, 1.25), fill: '#E3CDA0' }));
      g.append(sv('polygon', { points: quad(M.canal.a0, M.canal.a1, M.canal.b - M.canal.hw, M.canal.b + M.canal.hw), fill: '#6FB7D6' }));
      const pc = fieldW(M.pond.a, M.pond.b);
      g.append(sv('circle', { cx: n2(pc.x), cy: n2(pc.z), r: M.pond.r, fill: '#6FB7D6' }));
      for (const p of FD_PLOTS) g.append(sv('polygon', { points: quad(p.a - PLOT_W / 2, p.a + PLOT_W / 2, p.b - PLOT_D / 2, p.b + PLOT_D / 2),
        fill: p.kind === 'paddy' ? '#9BD3E6' : '#B98A57', stroke: mineIds.has(p.id) ? '#F2C94C' : p.kind === 'paddy' ? '#C9E6EF' : '#D9B98C', 'stroke-width': mineIds.has(p.id) ? 0.6 : 0.25 }));
      const deg = n2((-FIELD_ROT * 180) / Math.PI);
      for (const [at, [hw, hd]] of [[M.tools, M.toolsHW], [M.office, M.officeHW]]) {
        const w = fieldW(at.a, at.b);
        g.append(sv('rect', { x: -hw, y: -hd, width: hw * 2, height: hd * 2, rx: 0.5, transform: `translate(${n2(w.x)} ${n2(w.z)}) rotate(${deg})`, fill: '#E9D3B1', stroke: '#B8946A', 'stroke-width': 0.3 }));
      }
    }
    // 마을 일터: 태양광 판 여섯 장과 바다 위 풍력 발전기 세 대 (works-data.js와 같은 값)
    {
      const deg = n2((-WK_ROT * 180) / Math.PI);
      for (const p of PANELS) {
        const w = wkW(p.s, p.t);
        g.append(sv('rect', { x: -PANEL.w / 2, y: -PANEL.d / 2, width: PANEL.w, height: PANEL.d, rx: 0.15, transform: `translate(${n2(w.x)} ${n2(w.z)}) rotate(${deg})`, fill: '#3A6FB0', stroke: '#C9CED6', 'stroke-width': 0.2 }));
      }
      for (const tb of TURBINES) {
        const w = wkW(tb.s, tb.t);
        g.append(sv('circle', { cx: n2(w.x), cy: n2(w.z), r: 0.95, fill: '#F4F6F8', stroke: '#9AA3AD', 'stroke-width': 0.25 }));
        for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 - Math.PI / 2; g.append(sv('line', { x1: n2(w.x), y1: n2(w.z), x2: n2(w.x + Math.cos(a) * 2.2), y2: n2(w.z + Math.sin(a) * 2.2), stroke: '#9AA3AD', 'stroke-width': 0.3, 'stroke-linecap': 'round' })); }
      }
    }
    // 진숲 빵집과 진숲 방앗간 (food-data.js와 같은 값)
    if ((o.ctx().features || {}).bakery) {
      g.append(sv('rect', { x: -BAKERY.hw, y: -BAKERY.hd, width: BAKERY.hw * 2, height: BAKERY.hd * 2, rx: 0.3, transform: `translate(${n2(BAKERY.x)} ${n2(BAKERY.z)}) rotate(${n2((-BAKERY.rot * 180) / Math.PI)})`, fill: '#FBE9CF', stroke: '#C8823E', 'stroke-width': 0.35 }));
      g.append(sv('circle', { cx: MILL.x, cy: MILL.z, r: MILL.r, fill: '#F4EBDD', stroke: '#B08A5A', 'stroke-width': 0.35 }));
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; g.append(sv('line', { x1: MILL.x, y1: MILL.z, x2: n2(MILL.x + Math.cos(a) * 3.2), y2: n2(MILL.z + Math.sin(a) * 3.2), stroke: '#8A6A44', 'stroke-width': 0.35, 'stroke-linecap': 'round' })); }
    }
    // 새 회사 셋: 자동차 공장, 건설 사무실과 공사 마당, 조선소 수리 부두 (firms-data.js와 같은 값)
    if ((o.ctx().features || {}).firms) {
      g.append(sv('rect', { x: -CAR.hw, y: -CAR.hd, width: CAR.hw * 2, height: CAR.hd * 2, rx: 0.3, transform: `translate(${n2(CAR.x)} ${n2(CAR.z)}) rotate(${n2((-CAR.rot * 180) / Math.PI)})`, fill: '#EEF1F4', stroke: '#D9483B', 'stroke-width': 0.35 }));
      g.append(sv('rect', { x: n2(BUILD_YARD.x0), y: n2(BUILD_YARD.z0), width: n2(BUILD_YARD.x1 - BUILD_YARD.x0), height: n2(BUILD_YARD.z1 - BUILD_YARD.z0), rx: 0.4, fill: '#D9BF8C' }));
      g.append(sv('rect', { x: n2(BUILD.x - BUILD.hw), y: n2(BUILD.z - BUILD.hd), width: BUILD.hw * 2, height: BUILD.hd * 2, rx: 0.3, fill: '#F7E7B4', stroke: '#E2A23A', 'stroke-width': 0.35 }));
      g.append(sv('rect', { x: HARBOR.dock.x0, y: HARBOR.dock.z0, width: n2(HARBOR.dock.x1 - HARBOR.dock.x0), height: n2(HARBOR.dock.z1 - HARBOR.dock.z0), fill: '#C99862' }));
      g.append(sv('rect', { x: SHIPYARD.x0, y: SHIPYARD.z0, width: SLIP.x0 - SHIPYARD.x0, height: SHIPYARD.z1 - SHIPYARD.z0, fill: '#B07F4E' }));
      g.append(sv('rect', { x: SLIP.x0, y: SHIPYARD.z0, width: SHIPYARD.x1 - SLIP.x0, height: SHIPYARD.z1 - SHIPYARD.z0, fill: '#2F5F8A', rx: 0.3 }));
    }
    // 진숲 비행장: 활주로(가운데 점선), 계류장, 격납고, 관제탑, 빌려주는 비행기 (air-data.js와 같은 값)
    {
      const P = (a, b) => { const w = airW(a, b); return `${n2(w.x)},${n2(w.z)}`; };
      const quad = (a0, a1, b0, b1) => [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)].join(' ');
      g.append(sv('polygon', { points: quad(APRON.a0, APRON.a1, APRON.b0, APRON.b1), fill: '#D9D6CF' }));
      g.append(sv('polygon', { points: quad(RUNWAY.a1, AIR_ISLE.r - 1.5, -1.6, 1.6), fill: '#D9D6CF' }));
      g.append(sv('polygon', { points: quad(RUNWAY.a0, RUNWAY.a1, RUNWAY.b0, RUNWAY.b1), fill: '#6F6E78' }));
      const [x1, y1] = P(RUNWAY.a, RUNWAY.b0 + 2).split(','), [x2, y2] = P(RUNWAY.a, RUNWAY.b1 - 2).split(',');
      g.append(sv('line', { x1, y1, x2, y2, stroke: '#F4F1EA', 'stroke-width': 0.25, 'stroke-dasharray': '1.4 1.2' }));
      g.append(sv('polygon', { points: quad(HANGAR.a - HANGAR.ha, HANGAR.a + HANGAR.ha, HANGAR.b - HANGAR.hb, HANGAR.b + HANGAR.hb), fill: '#C9D3DE', stroke: '#8A97A6', 'stroke-width': 0.3 }));
      const tw = airW(TOWER.a, TOWER.b);
      g.append(sv('circle', { cx: n2(tw.x), cy: n2(tw.z), r: TOWER.r, fill: '#F4F6F8', stroke: '#8A97A6', 'stroke-width': 0.3 }));
      for (const [id, at] of Object.entries(RAMP)) {
        const half = PLANES[id].wing / 2;
        g.append(sv('polygon', { points: [P(at.a - 1.6, at.b), P(at.a + 1.8, at.b + 0.35), P(at.a + 1.8, at.b - 0.35)].join(' '), fill: '#F08A3C' }));
        g.append(sv('polygon', { points: quad(at.a - 0.6, at.a + 0.1, at.b - half, at.b + half), fill: '#F08A3C' }));
      }
    }
    { // 해수욕장 부표 줄 (2026-12-28부터 바다 쪽으로 len만큼 늘인 길쭉한 모양, isles.js SWIMBEACH)
      const B = SWIMBEACH, r = B.r, nx = -B.uz * r, nz = B.ux * r, ex = B.x + B.ux * B.len, ez = B.z + B.uz * B.len;
      const d = `M${n2(B.x + nx)},${n2(B.z + nz)} L${n2(ex + nx)},${n2(ez + nz)} A${r},${r} 0 0 0 ${n2(ex - nx)},${n2(ez - nz)} L${n2(B.x - nx)},${n2(B.z - nz)} A${r},${r} 0 0 0 ${n2(B.x + nx)},${n2(B.z + nz)} Z`;
      g.append(sv('path', { d, fill: 'none', stroke: '#F6C945', 'stroke-width': 0.5, 'stroke-dasharray': '0.5 1' }));
    }
    // 진숲 언덕: 높이에 따라 옅어지는 동그라미, 등산로, 계단 네 줄, 사닥다리 (isles.js HILL과 같은 값)
    {
      const c = { cx: n2(HILL.x), cy: n2(HILL.z) };
      [[HILL.r0, '#7DBB55'], [10.8, '#8CC762'], [7.6, '#9DD373'], [HILL.r1, '#EAD7A8']].forEach(([r, f]) => g.append(sv('circle', { ...c, r, fill: f, stroke: '#6BA548', 'stroke-width': 0.2 })));
      g.append(sv('polyline', { points: Array.from({ length: 31 }, (_, i) => { const p = trailPoint(i / 30); return `${n2(p.x)},${n2(p.z)}`; }).join(' '), fill: 'none', stroke: '#EAD7A8', 'stroke-width': 1.3, 'stroke-linecap': 'round' }));
      STAIRS.forEach((S, i) => { const a = stairPoint(i, HILL.r0), b = stairPoint(i, HILL.r1); for (const [w, col, dash] of [[HILL.hw * 2, '#E9E1D0', null], [HILL.hw * 1.5, S.color, '0.35 0.87']]) g.append(sv('line', { x1: n2(a.x), y1: n2(a.z), x2: n2(b.x), y2: n2(b.z), stroke: col, 'stroke-width': w, 'stroke-dasharray': dash })); });
      g.append(sv('rect', { x: n2(GYM.x - GYM.w / 2), y: n2(GYM.z - GYM.d / 2), width: GYM.w, height: GYM.d, rx: 0.3, fill: '#4F8FD0', stroke: '#FFFFFF', 'stroke-width': 0.35 }));
    }
    // 건물과 놀이기구 바닥 (부딪히는 자리를 그대로: 큰 네모와 큰 동그라미). 이웃 마을 집은 아래(nbHouses)에서 따로 그린다. 마을 들판과 비행장은 위에서 따로 그렸다
    for (const ob of v.obstacles || []) {
      if (ob.z < -200) continue; // 문으로만 가는 섬은 위에서 그렸다
      if (Math.hypot(ob.x - FIELD_ISLE.x, ob.z - FIELD_ISLE.z) < FIELD_ISLE.r) continue;
      if (Math.hypot(ob.x - AIR_ISLE.x, ob.z - AIR_ISLE.z) < AIR_ISLE.r) continue;
      if (Math.hypot(ob.x - HILL.x, ob.z - HILL.z) < HILL_ISLE.r || Math.hypot(ob.x - GYM.x, ob.z - GYM.z) < 9) continue; // 진숲 언덕과 체육관은 위에서 그렸다
      if (ob.t === 'b' && Math.abs(ob.hw - NB_HW) < 1e-6 && Math.abs(ob.hd - NB_HD) < 1e-6 && Math.hypot(ob.x - NBR_ISLE.x, ob.z - NBR_ISLE.z) < NBR_ISLE.r) continue;
      if (ob.t === 'b' && ob.hw * ob.hd > 2) {
        const deg = n2((-Math.atan2(ob.s, ob.c) * 180) / Math.PI);
        if (Math.abs(ob.hw - ob.hd) < 0.05) { // 정사각 자리는 팔각 정자(묵상의 숲)
          const pts = [];
          for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * Math.PI * 2; pts.push(`${n2(Math.cos(a) * ob.hw * 1.08)},${n2(Math.sin(a) * ob.hw * 1.08)}`); }
          g.append(sv('polygon', { points: pts.join(' '), transform: `translate(${n2(ob.x)} ${n2(ob.z)}) rotate(${deg})`, fill: '#E9D3B1', stroke: '#B8946A', 'stroke-width': 0.3 }));
          continue;
        }
        g.append(sv('rect', { x: -ob.hw, y: -ob.hd, width: ob.hw * 2, height: ob.hd * 2, rx: 0.5, transform: `translate(${n2(ob.x)} ${n2(ob.z)}) rotate(${deg})`, fill: '#E9D3B1', stroke: '#B8946A', 'stroke-width': 0.3 }));
      } else if (ob.t === 'c' && ob.r > 2.5) {
        g.append(sv('circle', { cx: n2(ob.x), cy: n2(ob.z), r: ob.r, fill: '#E9D3B1', stroke: '#B8946A', 'stroke-width': 0.3 }));
      }
    }
    // 이웃 마을 집: 지붕 색 네모 (빈 집터는 꽃밭 색)
    for (const l of NB_LOTS) {
      const ow = v.nbrIsle && v.nbrIsle.ownerOf(l.i);
      const deg = n2((-l.rot * 180) / Math.PI);
      g.append(sv('rect', { x: -NB_HW * 0.92, y: -NB_HD * 0.92, width: NB_HW * 1.84, height: NB_HD * 1.84, rx: 0.4, transform: `translate(${n2(l.x)} ${n2(l.z)}) rotate(${deg})`,
        fill: ow ? ow.roof : '#C9E4B4', stroke: ow ? '#6B4429' : '#8CC981', 'stroke-width': 0.25, 'stroke-dasharray': ow ? null : '0.6 0.4' }));
    }
    // 롤러코스터 선로 (놀이동산 섬 둘레 바다 위)
    const tr = v.park && v.park.coaster && v.park.coaster.track;
    if (tr && tr.pts) {
      const pts = [];
      for (let i = 0; i < tr.pts.length; i += 6) pts.push(`${n2(tr.pts[i].p.x)},${n2(tr.pts[i].p.z)}`);
      pts.push(pts[0]);
      g.append(sv('polyline', { points: pts.join(' '), fill: 'none', stroke: '#E0584C', 'stroke-width': 0.5, 'stroke-linejoin': 'round', opacity: 0.85 }));
    }
    return g;
  }

  // 장소 표시 (보는 칸마다 크기가 달라서 다시 그린다)
  function pinLayer(c) {
    const V = VIEWS.find((x) => x.id === view), R = V.r, all = view === 'all';
    const g = sv('g', { class: 'gm-pins' });
    const lbl = (text, side, r, size) => {
      const at = { s: [0, r + size * 1.05, 'middle'], n: [0, -r - size * 0.45, 'middle'], e: [r + size * 0.35, size * 0.35, 'start'], w: [-r - size * 0.35, size * 0.35, 'end'] }[side || 's'];
      return sv('text', { class: 'gm-lbl', x: n2(at[0]), y: n2(at[1]), 'text-anchor': at[2], 'font-size': n2(size), 'stroke-width': n2(size * 0.3) }, text);
    };
    const pin = (sp, x, z, r, kind, extra = []) => {
      const st = status(sp, c);
      const el = sv('g', { class: `gm-pin ${kind}${sel === sp.id ? ' on' : ''}${st && st.cls !== 'ok' ? ' shut' : ''}`, 'data-id': sp.id, transform: `translate(${n2(x)} ${n2(z)})`,
        role: 'button', tabindex: '0', 'aria-label': `${sp.name}${st && st.cls === 'lock' ? ' (아직 닫혀 있어요)' : st && st.cls === 'soon' ? ' (곧 열려요)' : ''}` }, ...extra);
      // 열매 나무와 보물 자리는 누른 바로 그 자리로 가게 자리 번호를 기억한다
      const onPick = () => { lastTree = el.dataset.tree != null ? +el.dataset.tree : null; lastDig = el.dataset.dig != null ? +el.dataset.dig : null; pick(sp.id, false); };
      el.addEventListener('click', (e) => { e.stopPropagation(); onPick(); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(); } });
      return el;
    };
    // 열매 나무 (작은 사과)
    const fruit = spots.find((s) => s.id === 'fruit');
    if (fruit && !all) {
      (v.fruitTrees || []).forEach((t, i) => {
        g.append(pin(fruit, t.x, t.z, R * 0.45, 'tree', [sv('circle', { r: R * 0.5, class: 'gm-hit' }), sv('text', { class: 'gm-emo', 'font-size': n2(R * 0.85) }, '🍎')]));
        g.lastChild.dataset.tree = String(i);
      });
    }
    // 보물 캐는 자리: 모래 둔덕, 지금 반짝이는 곳은 ✨
    const dig = spots.find((s) => s.id === 'dig');
    if (dig && view !== 'park') {
      DIG_SPOTS.forEach((p, i) => {
        const on = !!(v.beach && v.beach.isActive(i));
        g.append(pin(dig, p.x, p.z, R * 0.4, 'dig' + (on ? ' shine' : ''), [sv('circle', { r: R * 0.42, fill: '#E2B865', stroke: '#fff', 'stroke-width': R * 0.08 }),
          sv('text', { class: 'gm-emo gm-spark', 'font-size': n2(R * 0.95) }, '✨')]));
        g.lastChild.dataset.dig = String(i);
      });
    }
    // 장소
    for (const sp of spots) {
      if (sp.nomap || sp.tree || sp.dig || sp.x == null) continue;
      if (sp.mini && view !== 'nbr') continue; // 이웃 마을 집은 이웃 마을 보기에서만
      const st = status(sp, c);
      const r = sp.mini ? R * 0.55 : sp.small ? R * 0.68 : R;
      const kids = [sv('circle', { class: 'gm-ring', r: n2(r * 1.32), 'stroke-width': n2(r * 0.12) }), sv('circle', { class: 'gm-dot', r, stroke: CAT[sp.cat].color, 'stroke-width': n2(r * 0.2) }),
        sv('text', { class: 'gm-emo', 'font-size': n2(r * 1.05) }, sp.icon)];
      if (st && st.cls !== 'ok') kids.push(sv('g', { transform: `translate(${n2(r * 0.78)} ${n2(-r * 0.78)})` }, sv('circle', { r: n2(r * 0.46), fill: '#fff' }), sv('text', { class: 'gm-emo', 'font-size': n2(r * 0.56) }, st.cls === 'soon' ? '⏳' : '🔒')));
      if (!all) kids.push(lbl(sp.label || sp.name, sp.lbl, r, sp.mini || sp.small ? R * 0.62 : R * 0.8));
      g.append(pin(sp, ...mp(sp.x, sp.z), r, 'place', kids));
    }
    // 구역 이름 (전체 보기)
    if (all) {
      const at = { main: [-17, -27], park: [0, PARK_ISLE.z + PARK_ISLE.r + 5], pool: [POOL_ISLE.x + 4, POOL_ISLE.z + POOL_ISLE.r + 5], board: [BOARD_ISLE.x, BOARD_ISLE.z + BOARD_ISLE.r + 5],
        hide: [HIDE_ISLE.x, HIDE_ISLE.z - HIDE_ISLE.r - 3], nbr: [NBR_ISLE.x, NBR_ISLE.z + NBR_ISLE.r + 6], race: [RACE_ISLE.x + 14, RACE_ISLE.z - RACE_ISLE.r - 3],
        ...((o.ctx().features || {}).field ? { field: [FIELD_ISLE.x, FIELD_ISLE.z - FIELD_ISLE.r - 3] } : {}),
        ...((o.ctx().features || {}).air ? { air: [AIR_ISLE.x - 8, AIR_ISLE.z - AIR_ISLE.r - 2] } : {}), hill: [HILL.x, HILL.z - HILL_ISLE.r - 2],
        ...Object.fromEntries(OUT_ISLES.filter((q) => (o.ctx().features || {})[q.id === 'market' ? 'store' : q.id]).map((q) => [q.id, [q.map.x, q.map.z + (q.box ? q.box[1] : q.r) * (q.map.k || 1) + 4]])) };
      for (const [id, [x, z]] of Object.entries(at)) {
        const t = sv('text', { class: 'gm-isle', x: n2(x), y: n2(z), 'text-anchor': 'middle', 'font-size': 4.2, 'stroke-width': 1.1, 'data-isle': id }, ISLE_NAME[id]);
        t.addEventListener('click', () => setView(id));
        g.append(t);
      }
    } else {
      // 큰길 이름표: 시내 보기에서는 둘레 길 바깥에 어느 구역으로 가는 큰길인지, 구역 보기에서는 입구 문 앞에 '시내 가는 큰길'
      const note = (x, z, text, anchor, k = 0.7) => g.append(sv('text', { class: 'gm-note', x: n2(x), y: n2(z), 'text-anchor': anchor, 'font-size': n2(R * k), 'stroke-width': n2(R * k * 0.3) }, text));
      if (view === 'main') {
        for (const a of AVENUES) {
          const d = districtById(a.id), an = (a.deg * Math.PI) / 180, x = Math.cos(an) * 36.4, z = Math.sin(an) * 36.4 + 0.8;
          note(x, z, `${d ? d.name : '새벽 언덕'} 가는 큰길`, Math.abs(Math.cos(an)) < 0.3 ? 'middle' : Math.cos(an) > 0 ? 'end' : 'start');
        }
        for (const q of OUT_ISLES) { const an = (q.town * Math.PI) / 180; note(Math.cos(an) * 37.4, Math.sin(an) * 37.4 + 0.8, `${q.name} 가는 문`, Math.cos(an) > 0 ? 'end' : 'start'); }
      } else {
        const d = districtById(view), q = outById(view);
        if (q) note(q.gate.x, q.gate.z + 3.4, '시내 가는 문', 'middle', 0.72);
        if (d) {
          const L = Math.hypot(d.gate.x, d.gate.z), x = d.gate.x - (d.gate.x / L) * 3.2, z = d.gate.z - (d.gate.z / L) * 3.2;
          note(x, z, '시내 가는 큰길', Math.abs(d.gate.x / L) < 0.3 ? 'middle' : d.gate.x > d.I.x ? 'start' : 'end', 0.72);
        }
        if (view === 'park') note(0, 46.4, '놀이동산 입구', 'middle', 0.72);
        if (view === 'pool') note(POOL.x, POOL.z - 5.3, '선베드', 'middle', 0.62);
      }
    }
    // 북쪽 표시
    const [bx, bz, bw] = V.box;
    g.append(sv('g', { class: 'gm-north', transform: `translate(${n2(bx + bw - R * 1.6)} ${n2(bz + R * 1.8)})`, 'aria-hidden': 'true' },
      sv('circle', { r: n2(R * 1.15), fill: 'rgba(255,253,247,.9)' }), sv('path', { d: `M0 ${n2(-R * 0.8)} L${n2(R * 0.42)} ${n2(R * 0.15)} L${n2(-R * 0.42)} ${n2(R * 0.15)}Z`, fill: '#E0584C' }),
      sv('text', { class: 'gm-n', y: n2(R * 0.78), 'text-anchor': 'middle', 'font-size': n2(R * 0.62) }, '북')));
    // 움직이는 것: 친구, 마을 친구, 나
    g.append(sv('g', { class: 'gm-live' }));
    return g;
  }

  // 움직이는 것: 처음(full)에 만들고, 그다음부터는 자리만 옮긴다 (나를 감싸는 물결이 끊기지 않게)
  let live = null;
  function drawLive(full = false) {
    if (!els) return;
    const layer = els.svg.querySelector('.gm-live');
    if (!layer) return;
    const R = VIEWS.find((x) => x.id === view).r, all = view === 'all';
    const tap = (el, fn) => {
      el.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
      return el;
    };
    if (full || !live || !layer.firstChild) {
      live = { npcs: [], friends: new Map(), me: null, arrow: null };
      layer.replaceChildren();
      // 마을 친구
      VILLAGERS.forEach((d, i) => {
        const el = tap(sv('g', { class: 'gm-pin npc', role: 'button', tabindex: '0', 'aria-label': `마을 친구 ${d.name}` },
          sv('circle', { class: 'gm-ring', r: n2(R * 0.9), 'stroke-width': n2(R * 0.1) }),
          sv('circle', { r: n2(R * 0.55), fill: '#DDF3D3', stroke: '#3E8F4A', 'stroke-width': n2(R * 0.12) }),
          sv('text', { class: 'gm-emo', 'font-size': n2(R * 0.62) }, '🌱'),
          all ? null : sv('text', { class: 'gm-lbl small', y: n2(R * 1.3), 'text-anchor': 'middle', 'font-size': n2(R * 0.58), 'stroke-width': n2(R * 0.16) }, d.name)), () => pick(`npc${i}`, false));
        live.npcs[i] = el;
        layer.append(el);
      });
      // 나: 빨간 동그라미와 보는 쪽 화살표
      const home = myPos().home;
      live.arrow = home ? null : sv('path', { d: `M0 ${n2(-R * 1.18)} L${n2(R * 0.45)} ${n2(-R * 0.45)} L${n2(-R * 0.45)} ${n2(-R * 0.45)}Z`, fill: '#EF6461', stroke: '#fff', 'stroke-width': n2(R * 0.08) });
      live.me = sv('g', { class: 'gm-me', 'aria-hidden': 'true' },
        sv('circle', { class: 'gm-pulse', r: n2(R * 0.9) }), live.arrow,
        sv('circle', { r: n2(R * 0.62), fill: '#EF6461', stroke: '#fff', 'stroke-width': n2(R * 0.16) }),
        sv('text', { class: 'gm-me-t', 'font-size': n2(R * 0.62) }, '나'));
      layer.append(live.me);
    }
    // 함께 접속한 친구 (들어오고 나가면 더하고 뺀다)
    const c = o.ctx(), seen = new Set();
    for (const [id, r] of v.remotes || []) {
      const q = r.av && r.av.root.position;
      if (!q || (v.hsHidden && v.hsHidden(r))) continue; // 숨바꼭질로 숨은 친구는 지도에도 보이지 않는다
      seen.add(id);
      let el = live.friends.get(id);
      if (!el) {
        const name = (c.people.get(id) || {}).name || '친구';
        el = tap(sv('g', { class: 'gm-pin friend', role: 'button', tabindex: '0', 'aria-label': `친구 ${name}` },
          sv('circle', { r: n2(R * 0.42), fill: '#3C8DD0', stroke: '#fff', 'stroke-width': n2(R * 0.12) }),
          all ? null : sv('text', { class: 'gm-lbl small', y: n2(R * 1.05), 'text-anchor': 'middle', 'font-size': n2(R * 0.58), 'stroke-width': n2(R * 0.16) }, name)), () => showFriend(id));
        live.friends.set(id, el);
        layer.insertBefore(el, layer.firstChild);
      }
      { const [fx, fz] = mp(q.x, q.z); el.setAttribute('transform', `translate(${n2(fx)} ${n2(fz)})`); }
    }
    for (const [id, el] of live.friends) if (!seen.has(id)) { el.remove(); live.friends.delete(id); }
    live.npcs.forEach((el, i) => {
      const p = npcPos(i);
      el.style.display = p ? '' : 'none';
      if (p) el.setAttribute('transform', `translate(${n2(p.x)} ${n2(p.z)})`);
      el.classList.toggle('on', sel === `npc${i}`);
    });
    const me = myPos();
    const [mx, mz] = mp(me.x, me.z);
    live.me.setAttribute('transform', `translate(${n2(mx)} ${n2(mz)})`);
    if (live.arrow) live.arrow.setAttribute('transform', `rotate(${n2((-me.ry * 180) / Math.PI + 180)})`);
    // 반짝이는 모래 자리
    for (const el of els.svg.querySelectorAll('.gm-pin.dig')) el.classList.toggle('shine', !!(v.beach && v.beach.isActive(+el.dataset.dig)));
  }

  // ---------- 고른 곳 설명 ----------
  function card() {
    const c = o.ctx();
    const sp = sel && (sel.startsWith('npc') ? npcSpot(+sel.slice(3)) : spots.find((s) => s.id === sel));
    if (!sp) {
      const me = myPos();
      return h('div', { class: 'gm-card gm-hello' },
        h('p', { class: 'gm-big' }, '가고 싶은 곳을 눌러 보세요!'),
        h('p', {}, "무엇을 할 수 있는지 알려 주고, '여기로 가기'를 누르면 그곳으로 가요. 멀면 화면이 바뀌며 바로 그 앞에 서요."),
        h('p', { class: 'gm-me-line' }, h('i', { class: 'gm-me-dot', 'aria-hidden': 'true' }), me.home ? ' 지금 나는 내 집 안에 있어요.' : ` 지금 나는 ${ISLE_NAME[isleOf(me)]}에 있어요.`),
        h('p', { class: `gm-st ${c.open ? 'ok' : 'lock'}` }, c.open ? '오늘은 놀이 마당과 놀이기구가 열려 있어요!' : `🔒 표시가 있는 놀이는 ${c.hint} 열려요.`),
        h('p', { class: 'gm-tip' }, '🍎 상점에서 쓰는 열매는 암송의 집, 묵상의 숲, ' + (TD_ON ? '통독 등대' : '필사 도서관') + '에서 모아요.'));
    }
    const st = status(sp, c);
    const go = sp.go && !(st && st.cls === 'soon');
    const btns = [];
    if (go) btns.push(h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => doGo(sp, sp.go) }, sp.goText || '여기로 가기'));
    if (go && st && st.cls === 'lock') {
      const to = unlockTo(c);
      btns.push(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => doGo(spots.find((s) => s.id === to), { t: 'door', id: to }) }, UNLOCK[to]));
    }
    return h('div', { class: 'gm-card', style: `--cat:${CAT[sp.cat].color}` },
      h('div', { class: 'gm-head' }, h('span', { class: 'gm-ico', 'aria-hidden': 'true' }, sp.icon),
        h('div', {}, h('b', {}, sp.name), h('span', { class: 'gm-where' }, sp.npc != null ? `마을 친구 · ${ISLE_NAME[sp.isle]}` : `${ISLE_NAME[sp.isle]} · ${CAT[sp.cat].name}`))),
      st ? h('p', { class: `gm-st ${st.cls}` }, st.text) : null,
      sp.now ? h('p', { class: 'gm-now' }, sp.now) : null,
      h('ul', { class: 'gm-lines' }, sp.lines.map((l) => h('li', {}, l))),
      sp.reward ? h('p', { class: 'gm-reward' }, h('b', {}, '🍎 열매'), ' ', sp.reward) : null,
      sp.subs ? h('div', { class: 'gm-subs' }, sp.subs.map((s) => h('div', { class: 'gm-sub' },
        h('span', { class: 'gm-ico small', 'aria-hidden': 'true' }, s.icon),
        h('div', {}, h('b', {}, s.name), h('span', {}, s.text)),
        h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => doGo(sp, s.go) }, '가기')))) : null,
      btns.length ? h('div', { class: 'row' }, btns) : null);
  }
  function showFriend(id) {
    const c = o.ctx();
    const name = (c.people.get(id) || {}).name || '친구';
    sel = null;
    redrawPins();
    els.card.replaceChildren(h('div', { class: 'gm-card', style: '--cat:#3C8DD0' },
      h('div', { class: 'gm-head' }, h('span', { class: 'gm-ico', 'aria-hidden': 'true' }, '🙂'), h('div', {}, h('b', {}, name), h('span', { class: 'gm-where' }, '함께 접속한 친구'))),
      h('ul', { class: 'gm-lines' }, h('li', {}, '지금 같은 마을에 있는 친구예요.')),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => o.findFriend(id) }, '찾아가기'))));
  }

  // ---------- 가기 ----------
  async function doGo(sp, go) {
    if (!go) return;
    if (go.t === 'fruit' && go.i == null && lastTree != null) go = { t: 'fruit', i: lastTree };
    if (go.t === 'dig' && go.i == null && lastDig != null) go = { t: 'dig', i: lastDig };
    if (go.t === 'door' && go.id === 'home' && v.atHome && !o.isGuest()) { o.close(); o.toast('지금 내 집에 있어요.'); return; }
    await o.before(); // 창을 닫고, 집 안이면 마을로 나온다
    const p = v.player && v.player.root.position;
    if (go.t === 'door') v.walkTo(go.id);
    else if (go.t === 'guide') v.walkToNpc();
    else if (go.t === 'point') v.walkToPoint(go.x, go.z);
    else if (go.t === 'npc') {
      const vg = v.villagers, q = vg && vg.list[go.i] && vg.list[go.i].av.root.position;
      if (!vg || !q) return;
      vg.walkTo(go.i);
      // 멀리서 가면 닿을 때까지 기다려 준다 (길은 곧은 거리보다 조금 길다)
      if (p) vg.hold(go.i, Math.min(45, (Math.hypot(q.x - p.x, q.z - p.z) / WALK) * 1.5 + 4));
    } else if (go.t === 'fruit') {
      const T = v.fruitTrees || [];
      let best = go.i != null ? go.i : -1, bd = Infinity;
      if (best < 0 && p) T.forEach((t, i) => { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) v.walkToFruit(best);
    } else if (go.t === 'dig') {
      let best = go.i != null && v.beach && v.beach.isActive(go.i) ? go.i : -1, bd = Infinity;
      if (best < 0 && p) DIG_SPOTS.forEach((s, i) => { if (!v.beach || !v.beach.isActive(i)) return; const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) v.walkToDig(best);
      else { v.walkToPoint(55.2, 3.4); o.toast('지금 반짝이는 곳이 없어요. 40초마다 새로 반짝이니 조금 기다려 봐요.', 3200); }
    } else if (go.t === 'table') {
      v.walkToPoint(11.2, 21.65, Math.PI, () => o.toast((v.dishList || []).length ? '접시를 누르면 누가 만든 요리인지 보여요.' : '아직 식탁에 요리가 없어요. 숲속 부엌에서 만들어 올려 봐요.', 3000));
    } else if (go.t === 'share') {
      const cart = v.shareCart;
      if (!cart) return;
      const a = cart.rotation.y;
      v.walkToPoint(cart.position.x + Math.sin(a) * 1.15, cart.position.z + Math.cos(a) * 1.15, a + Math.PI,
        () => o.toast((v.shareList || []).length ? '바구니를 누르면 하나 먹을 수 있어요.' : '지금은 수레가 비어 있어요.', 3000));
    }
  }

  // ---------- 구역으로 바로 가기 (2026-12-24) ----------
  // 보는 칸의 구역 단추 하나, '전체' 칸에서는 구역 모두. 누르면 화면이 바뀌며 그 구역 입구(시내는 말씀 광장)에 선다
  function flyBtns() {
    const go = async (id) => { await o.before(); if (v.goZone(id) === false && !v.warping) o.toast('하던 일을 마치고 다시 해 봐요.', 2400); };
    const ids = view === 'all' ? Object.keys(ZONES) : ZONES[view] ? [view] : [];
    return ids.map((id) => h('button', { class: 'gm-flyb' + (view === 'all' ? ' small' : ''), type: 'button', style: `--z:${ZONES[id].col}`, onclick: () => go(id) },
      h('span', { 'aria-hidden': 'true' }, ZONES[id].icon), view === 'all' ? ZONES[id].name : `${toward(id === 'main' ? '말씀 광장' : ZONES[id].name)} 바로 가기`));
  }

  // ---------- 고르기, 보는 칸 ----------
  function pick(id, fromList) {
    sel = id;
    if (fromList) { lastTree = null; lastDig = null; }
    // 목록에서 고르면 그곳이 있는 섬을 크게 본다 (마을 친구는 사는 섬)
    const sp = id.startsWith('npc') ? null : spots.find((s) => s.id === id);
    const isle = sp ? sp.isle : (VILLAGERS[+id.slice(3)] || {}).isle || 'main';
    if (fromList && isle !== view) setView(isle, true);
    redrawPins();
    els.card.replaceChildren(card());
    (fromList ? els.wrap : els.card).scrollIntoView({ block: fromList ? 'start' : 'nearest', behavior: 'smooth' });
  }
  function setView(id, quiet) {
    view = id;
    if (els.fly) els.fly.replaceChildren(...flyBtns());
    const V = VIEWS.find((x) => x.id === id);
    els.svg.setAttribute('viewBox', V.box.join(' '));
    els.svg.classList.toggle('all', id === 'all');
    for (const b of els.tabs.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.v === id ? 'true' : 'false');
    if (!quiet) redrawPins();
  }
  function redrawPins() {
    const old = els.svg.querySelector('.gm-pins');
    const c = o.ctx();
    const g = pinLayer(c);
    if (old) old.replaceWith(g); else els.svg.append(g);
    drawLive(true);
  }

  // ---------- 장소 목록 ----------
  function listBox(c) {
    const groups = [
      ['말씀 활동 (상점에서 쓰는 열매를 모아요)', (s) => s.cat === 'word'],
      ['마을', (s) => s.cat === 'town' && s.isle === 'main'],
      [`놀이 마당 ${c.open ? '(오늘은 열려 있어요)' : `(${c.hint} 열려요)`}`, (s) => s.cat === 'play' && s.isle === 'main'],
      ['놀이동산 (남쪽 큰길)', (s) => s.isle === 'park'],
      ['바닷가 마을 (남동쪽 큰길)', (s) => s.isle === 'pool'],
      ['보드게임 공원 (서쪽 큰길)', (s) => s.isle === 'board'],
      ['숨바꼭질 숲 (북쪽 큰길, 내 집 뒤)', (s) => s.isle === 'hide'],
      ['이웃 마을 (남서쪽 큰길)', (s) => s.isle === 'nbr' && !s.mini],
      ['레이싱 경기장 (북동쪽 큰길)', (s) => s.isle === 'race'],
      ['마을 들판과 일터 (서북서쪽 큰길)', (s) => s.isle === 'field'],
      ['진숲 비행장 (북서쪽 큰길)', (s) => s.isle === 'air'],
      ['진숲 언덕과 체육관 (북북동쪽 큰길)', (s) => s.isle === 'hill'],
      ['진숲 장터 (둘레 길 남동쪽 문으로)', (s) => s.isle === 'market'],
      ['진숲 정유소 (둘레 길 동쪽, 무역 항구 옆 문으로)', (s) => s.isle === 'oil'],
      ['진숲 서핑 해변 (둘레 길 남쪽, 장터 옆 문으로)', (s) => s.isle === 'surf'],
      ['진숲 스키장 (둘레 길 서쪽 문으로)', (s) => s.isle === 'snow'],
    ];
    const row = (sp) => {
      const st = status(sp, c);
      return h('button', { class: 'gm-row', type: 'button', style: `--cat:${CAT[sp.cat].color}`, onclick: () => pick(sp.id, true) },
        h('span', { class: 'gm-ico small', 'aria-hidden': 'true' }, sp.icon),
        h('span', { class: 'gm-row-t' }, h('b', {}, sp.name), h('span', {}, sp.short)),
        st && st.cls !== 'ok' ? h('span', { class: 'gm-row-st', 'aria-label': st.cls === 'soon' ? '곧 열려요' : '아직 닫혀 있어요' }, st.cls === 'soon' ? '⏳' : '🔒') : null);
    };
    return h('div', { class: 'gm-list' },
      groups.map(([title, f]) => {
        const items = spots.filter(f);
        return items.length ? h('section', {}, h('h3', {}, title), h('div', { class: 'gm-rows' }, items.map(row))) : null;
      }),
      v.villagers ? h('section', {}, h('h3', {}, '마을 친구 (구역마다 한 명, 🌱 이름표)'), h('div', { class: 'gm-rows' }, VILLAGERS.map((d, i) => row(npcSpot(i))))) : null);
  }

  // ---------- 열기 ----------
  function open(focus = null) {
    const c = o.ctx();
    spots = makeSpots(c);
    const me = myPos();
    const f = focus && spots.find((s) => s.id === focus);
    view = f && f.isle ? f.isle : isleOf(me);
    sel = f ? f.id : null;
    lastTree = null; lastDig = null;
    const svg = sv('svg', { class: 'gm-svg', viewBox: VIEWS.find((x) => x.id === view).box.join(' '), role: 'group', 'aria-label': '마을 지도. 북쪽이 위예요.' });
    svg.append(baseLayer());
    svg.addEventListener('click', (e) => {
      // 전체 보기에서 섬을 누르면 그 섬을 크게 본다
      const land = e.target.closest && e.target.closest('.gm-land');
      if (view === 'all' && land) setView(land.dataset.isle);
    });
    const tabs = h('div', { class: 'gm-tabs', role: 'group', 'aria-label': '지도 보는 곳' },
      VIEWS.map((x) => h('button', { type: 'button', 'data-v': x.id, 'aria-pressed': x.id === view ? 'true' : 'false', 'aria-label': x.id === 'all' ? '마을 전체 보기' : `${x.name} 보기`, onclick: () => setView(x.id) }, x.tab)));
    const cardBox = h('div', { class: 'gm-side', 'aria-live': 'polite' });
    const wrap = h('div', { class: 'gm-wrap' }, h('div', { class: 'gm-map' }, svg), cardBox);
    const legend = h('div', { class: 'gm-legend', 'aria-hidden': 'true' },
      h('span', {}, h('i', { class: 'gm-me-dot' }), '나'),
      h('span', {}, h('i', { class: 'lg npc' }), '마을 친구'),
      h('span', {}, h('i', { class: 'lg friend' }), '함께 접속한 친구'),
      h('span', {}, '🔒 아직 닫힌 곳'),
      ...Object.values(CAT).map((k) => h('span', {}, h('i', { class: 'lg cat', style: `border-color:${k.color}` }), k.name)));
    const fly = h('div', { class: 'gm-fly', role: 'group', 'aria-label': '바로 가기' });
    els = { svg, tabs, card: cardBox, wrap, fly };
    setView(view, true);
    redrawPins();
    cardBox.replaceChildren(card());
    o.openSheet('마을 지도', h('div', { class: 'gm' },
      h('p', { class: 'gm-intro' }, '어디에 무엇이 있는지 보고, 가고 싶은 곳을 눌러요. 북쪽이 위예요.'),
      tabs, fly, wrap, legend, listBox(c)), 'map-sheet');
    clearInterval(timer);
    timer = setInterval(() => {
      if (!svg.isConnected || document.getElementById('modal').hidden) { clearInterval(timer); return; }
      drawLive();
    }, 700);
  }

  return { open };
}
