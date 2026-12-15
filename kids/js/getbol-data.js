// 진숲 어린이 마을 — 진숲 갯벌 자료 (2026-12-15)
// 보드게임 공원 서쪽 만에 펄갯벌이 있다(땅 모양은 js/isles.js의 FLAT). 물이 빠지면(간조) 걸어 들어가서,
// 거품이 보글거리는 구멍을 호미로 살살 파 갯벌 친구를 만나 살펴보고 다시 갯벌에 돌려보낸다. 열매는 주지 않는다.
// 무엇이 나올지는 서버(kids_getbol_find)가 정하고, 만난 친구는 가방의 '갯벌 도감'에 모인다.
// 생물 설명은 아래 자료에서 확인한 것만 아이 말로 옮겼다 (README '진숲 갯벌').
import { landF, FLAT, flatMudY } from './isles.js';

// ---------- 물때 ----------
// 진짜 바다는 밀물과 썰물이 하루에 두 번씩 바뀐다(높은 물과 높은 물 사이 약 12시간 25분, NOAA).
// 마을 갯벌은 놀이로 10분(600초)마다 한 바퀴 돈다. 모든 기기가 같은 시계(Date.now)로 셈해서 친구 화면에서도 물때가 같다.
// u(0~1): 0 만조 → 0.10 물이 다 빠짐(간조, 들어갈 수 있다) → 0.65 밀물 알림 → 0.75 밀물 시작(못 들어간다) → 0.90 만조
// 서버 kids_getbol_find도 같은 셈으로 물이 빠졌을 때만 찾게 한다.
export const TIDE_P = 600;
export const TIDE_OPEN = [0.10, 0.75];
export const TIDE_WARN = 0.65;
const sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export function tideAt(tSec = Date.now() / 1000) {
  const u = (((tSec % TIDE_P) + TIDE_P) % TIDE_P) / TIDE_P;
  // 물 높이 (0: 다 빠짐, 1: 가득): 썰물 0~0.10, 간조 0.10~0.75, 밀물 0.75~0.90, 만조 0.90~1
  const level = u < 0.10 ? 1 - sm(u / 0.10) : u < 0.75 ? 0 : u < 0.90 ? sm((u - 0.75) / 0.15) : 1;
  const open = u >= TIDE_OPEN[0] && u < TIDE_OPEN[1];
  const warn = u >= TIDE_WARN && u < TIDE_OPEN[1];
  // 다음에 바뀌기까지 남은 초 (열려 있으면 밀물까지, 닫혀 있으면 들어갈 수 있을 때까지)
  const left = open ? (TIDE_OPEN[1] - u) * TIDE_P : ((u < TIDE_OPEN[0] ? TIDE_OPEN[0] - u : 1 - u + TIDE_OPEN[0])) * TIDE_P;
  const name = u < 0.10 ? '썰물' : u < TIDE_WARN ? '간조' : u < 0.75 ? '밀물 곧' : u < 0.90 ? '밀물' : '만조';
  return { u, level, open, warn, left, name };
}
// 물 높이 (바다 면 -1.15에서 만조 -0.12까지)
export const tideWaterY = (level) => FLAT.sea + (FLAT.sea * -1 - 0.12) * level;

// ---------- 갯벌 친구 ----------
// rarity: 0 흔해요, 1 가끔 보여요, 2 드물어요, 3 아주 드물어요 (서버 kids_getbol_kinds와 같다)
// months: 나오는 달 (없으면 늘). desc: 도감 설명. say: 만났을 때 한마디
export const GB_KINDS = [
  { id: 'chilge', name: '칠게', rarity: 0, col: '#8A7B5C',
    desc: '우리나라 갯벌에 아주 흔한 게예요. 눈자루가 길고 가늘어서 눈이 쏙 솟아 있어요. 갯벌 구멍과 구멍 사이를 재빠르게 오가요.',
    say: '눈이 쏙 솟아 있어요!' },
  { id: 'worm', name: '갯지렁이', rarity: 0, col: '#C9746A',
    desc: '갯벌 바닥에 사는 동물 가운데 아주 많은 무리예요. 흙 속의 유기물(생물에서 나온 부스러기)을 먹어서 갯벌 흙을 깨끗하게 하는 데 큰 몫을 해요.',
    say: '갯벌 청소부예요!' },
  { id: 'clam', name: '바지락', rarity: 0, col: '#B9A58A',
    desc: '껍데기에 가는 줄이 그물처럼 엇갈려 있는 조개예요. 모래와 펄이 섞인 갯벌에 살고, 우리나라 바닷가 어디에나 있지만 서해안에 특히 많아요.',
    say: '꼭 닫았어요.' },
  { id: 'snail', name: '고둥', rarity: 0, col: '#7C8C7A',
    desc: '갯벌 위를 기어 다녀요. 지나간 자리에 길게 줄 자국이 남아요.',
    say: '지나간 자리에 줄이 생겨요!' },
  { id: 'nongge', name: '농게', rarity: 1, col: '#C8463C',
    desc: '수컷은 집게발 한쪽이 아주 크고 붉어요. 진흙 갯벌에 곧게 구멍을 파고 살다가 물이 빠지면 나와서 먹이를 먹어요. 우리나라 서해와 남해에 사는데, 갯벌을 메우면서 사는 곳이 많이 줄었어요.',
    say: '빨간 집게발이 커다래요!' },
  { id: 'razor', name: '가리맛조개', rarity: 1, col: '#D8C49A',
    desc: '껍데기가 길쭉한 네모꼴이고 얇아요. 염분이 적은 만의 갯벌 진흙에 30~60cm 깊이로 구멍을 파고 살아요.',
    say: '길쭉해요!' },
  { id: 'mudskip', name: '짱뚱어', rarity: 2, col: '#6F7F86', months: [5, 6, 7, 8, 9, 10, 11],
    desc: '물이 빠진 갯벌 위에 나와서 먹이를 찾는 물고기예요. 우리나라에서는 서해안과 서남해안 펄갯벌에만 살아요. 물이 따뜻한 5월부터 11월까지 갯벌에 나오고, 그 밖의 때에는 굴속에서 지내요. 주로 갯벌의 작은 규조류를 먹어요.',
    say: '물고기인데 갯벌 위에 나와 있어요!',
    off: '짱뚱어는 물이 따뜻한 5월부터 11월까지만 나와요. 지금은 굴속에서 지내요.' },
  { id: 'gaebul', name: '개불', rarity: 2, col: '#E8939A',
    desc: '모래와 진흙 바닥에 U자 모양 굴을 파고 살아요. 끈끈한 점액으로 그물을 쳐서, 굴로 흘러드는 물속 먹이 부스러기를 걸러 먹어요. 몸길이는 10~30cm쯤이에요.',
    say: '말랑말랑해요!' },
  { id: 'nakji', name: '낙지', rarity: 3, col: '#B56A5A',
    desc: '팔이 여덟 개인데 몸집에 비해 아주 길어요. 얕은 바다의 돌 틈이나 진흙 속에 숨어 살고, 우리나라에서는 특히 전라남북도 바닷가에서 많이 잡혀요.',
    say: '꿈틀꿈틀! 아주 드문 친구예요!' },
];
export const gbKind = (id) => GB_KINDS.find((k) => k.id === id) || null;
export const GB_RARITY = { 0: '흔해요', 1: '가끔 보여요', 2: '드물어요', 3: '아주 드물어요!' };
// 지금(서울 시각) 그 친구가 나오는 달인지
export function inSeason(k, d = new Date()) {
  if (!k || !k.months) return true;
  const m = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(d));
  return k.months.includes(m);
}

// ---------- 거품 구멍 ----------
// 펄 위 열여섯 자리 가운데 다섯이 40초마다 바뀌며 보글보글 거품이 오른다. 자리는 바다 쪽 거리(F)와 옆(z)으로 정한다
export const GB_WINDOW = 40;
const GB_ACTIVE = 5;
function xAt(F, z) { // landF가 F가 되는 x (그 z 줄에서 바다 쪽으로 걸어 나가며 찾는다)
  let x = -58;
  while (x > -130 && landF(x, z) < F) x -= 0.1;
  return x;
}
export const GB_SPOTS = [
  [2.6, 0.5], [4.2, 3.0], [6.0, 7.5], [3.4, 9.5], [7.8, 11.0], [5.2, 13.0], [9.4, 6.0], [10.6, 14.5],
  [2.8, 16.0], [6.6, 18.5], [9.0, 20.0], [4.4, 21.0], [11.0, 2.0], [8.2, -1.0], [3.0, 5.6], [11.4, 9.5],
].map(([F, z]) => { const x = xAt(F, z); return { x, z, F, y: flatMudY(F, z) }; });
export const gbWindow = (tSec = Date.now() / 1000) => Math.floor(tSec / GB_WINDOW);
export function gbActive(w) {
  let s = (Math.imul((w | 0) + 7919, 2246822519) ^ 0x85ebca6b) >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const idx = GB_SPOTS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, GB_ACTIVE);
}

// ---------- 물때판 이야기 ----------
// 해양경찰청 갯벌 안전수칙(정책브리핑 2020-06-25)에서 아이에게 맞는 것만 옮겼다
export const GB_SAFETY = [
  '갯벌에 들어가기 전에 물이 빠지는 때(간조)와 차는 때(만조)를 꼭 확인해요.',
  '혼자 들어가지 않아요. 두 사람 넘게 함께 가요.',
  '밤이나 안개 낀 날에는 갯벌에 들어가지 않아요.',
  '펄에 발이 빠지면 당황하지 말고, 누워서 자전거 페달을 밟듯이 다리를 움직여 빼내요.',
];

// ---------- 그림 ----------
// 도감과 알림 카드에 쓰는 작은 그림 (SVG). size: 픽셀
export function gbIcon(id, size = 48) {
  const k = gbKind(id);
  const c = k ? k.col : '#999';
  const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/><circle cx="${x}" cy="${y}" r="1.4" fill="#222"/>`;
  let body = '';
  switch (id) {
    case 'chilge': // 납작한 게, 길쭉한 눈자루
      body = `<ellipse cx="24" cy="29" rx="14" ry="8" fill="${c}"/><rect x="15" y="15" width="2.2" height="11" rx="1" fill="${c}"/><rect x="30.8" y="15" width="2.2" height="11" rx="1" fill="${c}"/>${eye(16.1, 14)}${eye(31.9, 14)}`
        + `<path d="M10 31 L3 36 M12 34 L6 40 M38 31 L45 36 M36 34 L42 40" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="9" cy="25" rx="4" ry="2.6" fill="${c}"/><ellipse cx="39" cy="25" rx="4" ry="2.6" fill="${c}"/>`;
      break;
    case 'nongge': // 한쪽 집게발이 크고 붉다
      body = `<ellipse cx="22" cy="30" rx="11" ry="8" fill="#6E5A4B"/>${eye(18, 20)}${eye(26, 20)}<path d="M18 22 L18 26 M26 22 L26 26" stroke="#6E5A4B" stroke-width="2"/>`
        + `<path d="M31 26 Q42 14 44 24 Q46 32 36 33 Z" fill="${c}"/><path d="M38 20 L44 13" stroke="${c}" stroke-width="4" stroke-linecap="round"/><ellipse cx="9" cy="28" rx="3" ry="2" fill="#6E5A4B"/>`
        + `<path d="M13 34 L6 39 M16 36 L10 42 M30 35 L34 41" stroke="#6E5A4B" stroke-width="2.2" stroke-linecap="round"/>`;
      break;
    case 'worm':
      body = `<path d="M6 32 Q12 20 20 28 T34 26 T44 18" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M8 30 L5 33 M14 24 L12 21 M21 29 L22 33 M28 27 L28 23 M35 25 L37 29" stroke="#A45A52" stroke-width="1.6"/>${eye(43, 17)}`;
      break;
    case 'clam':
      body = `<path d="M8 30 Q24 6 40 30 Q24 40 8 30 Z" fill="${c}"/><path d="M14 29 L24 13 M24 31 L24 13 M34 29 L24 13 M11 26 Q24 22 37 26" stroke="#8E7A60" stroke-width="1.3" fill="none"/>`;
      break;
    case 'snail':
      body = `<path d="M8 34 L40 34 Q44 34 42 30 L34 30" fill="#9AAE8C"/><circle cx="24" cy="24" r="11" fill="${c}"/><path d="M24 24 m-6 0 a6 6 0 1 0 6 -6 a3.5 3.5 0 1 0 -2 3" fill="none" stroke="#56634F" stroke-width="1.8"/>`
        + `<path d="M40 30 L44 24 M42 31 L47 27" stroke="#9AAE8C" stroke-width="1.6" stroke-linecap="round"/><path d="M2 40 L30 40" stroke="#8C7A5E" stroke-width="1.4" stroke-dasharray="3 2"/>`;
      break;
    case 'razor':
      body = `<rect x="6" y="19" width="36" height="11" rx="5.5" fill="${c}" transform="rotate(-18 24 24)"/><path d="M10 27 L40 17" stroke="#B5A07A" stroke-width="1.2" transform="rotate(0)"/><ellipse cx="41" cy="15" rx="3" ry="2.2" fill="#F1E6CC"/>`;
      break;
    case 'mudskip':
      body = `<path d="M6 30 Q16 20 32 24 Q40 26 42 30 Q34 35 16 34 Z" fill="${c}"/><path d="M14 23 Q20 12 28 23" fill="#4F8FB8"/><circle cx="36" cy="22" r="3.6" fill="#fff"/><circle cx="36" cy="22" r="1.9" fill="#222"/>`
        + `<path d="M6 30 L1 25 L1 35 Z" fill="${c}"/><path d="M22 33 L20 39 M27 33 L27 39" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="28" r="1" fill="#A8E0F5"/><circle cx="26" cy="29" r="1" fill="#A8E0F5"/>`;
      break;
    case 'gaebul':
      body = `<path d="M8 26 Q8 18 18 19 L34 21 Q42 22 41 28 Q40 34 32 33 L16 32 Q8 31 8 26 Z" fill="${c}"/><path d="M14 22 Q24 26 36 24" stroke="#F4B8BC" stroke-width="2" fill="none"/>`;
      break;
    case 'nakji':
      body = `<ellipse cx="24" cy="15" rx="9" ry="10" fill="${c}"/>${eye(20, 16)}${eye(28, 16)}`
        + [-14, -8, -3, 3, 8, 14].map((d, i) => `<path d="M${24 + d * 0.4} 22 Q${24 + d} 34 ${24 + d * 1.6} ${42 - (i % 2) * 3}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`).join('');
      break;
    default:
      body = `<circle cx="24" cy="24" r="12" fill="${c}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${body}</svg>`;
}
