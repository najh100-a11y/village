// 진숲 어린이 마을 — 함께 접속하기
// 실제: Supabase Realtime (broadcast + presence). 체험판: 같은 브라우저의 다른 탭(BroadcastChannel) + 예시 친구 둘.
import { TD_ON } from './tddate.js';
import { cleanChat } from './chatfilter.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, REALTIME_BUDGET } from './config.js';
import { RIDE_PETS } from './pets-data.js';
import { VEH_IDS } from './vehicles-data.js';

export const PHRASES = {
  hi: '안녕!', nice: '반가워!', together: '같이 가자!', good: '잘했어!', go: '힘내!', thanks: '고마워!',
  bless: '축복해!', memory: '암송의 집에서 만나!', qt: '오늘 묵상했어?', copy: TD_ON ? '통독 같이 하자!' : '필사 같이 하자!', wait: '잠깐 기다려 줘!', bye: '내일 또 만나!',
};
export const EMOTES = { heart: '❤️', clap: '👏', smile: '😊', wave: '👋', pray: '🙏', star: '⭐' };
// 놀이기구를 타며 외치는 말 (말하기 판에는 나오지 않는다)
export const SHOUTS = { yay: '야호!', beep: '빵빵!', yum: '냠냠!', ring: '따르릉!', toot: '뿌우~!', siren: '삐뽀삐뽀!', quack: '꽥꽥!', tune: '랄랄라~', roar: '어흥!', growl: '으르렁~', rawr: '크아앙!', snort: '킁킁!' };
export const TRADE_TOWNS = ['바람골 마을', '등대섬 마을', '솔숲 마을', '은빛강 마을', '해오름 마을', '구름언덕 마을', '별빛 마을']; // 서버 kids__trade_make와 같다
const EVENTS = ['mv', 'st', 'say', 'chat', 'dm', 'done', 'av', 'inv', 'invr', 'act', 'fish', 'art', 'dish', 'ob', 'fw', 'ate', 'bug', 'jp', 'gift', 'hm', 'hinv', 'pc', 'share', 'pn', 'hroom', 'hj', 'hjr', 'lrope', 'lj', 'ljr', 'rroom', 'rj', 'rjr', 'pbo', 'pbj', 'pbjr', 'nanum', 'trade', 'job', 'fl', 'sw', 'bi', 'bj', 'bjr', 'bus', 'lsh', 'mkt', 'bk', 'sf', 'sn'];
export const GAME_KINDS = ['omok', 'cook', 'ark', 'bg_fruit', 'bg_n77', 'bg_code', 'bg_mancala', 'bg_yut', 'bg_dots', 'hide', 'jrteam', 'dgn', 'race', 'photo']; // photo: 진숲 네컷 사진관 (2026-12-17 빠진 것 고침)
export const ACTS = ['', 'fish', 'omok', 'cook', 'art', 'memory', 'qt', 'copy', 'watch', 'ferris', 'viking', 'carousel', 'bumper', 'bench', 'eat', 'bug', 'home', 'coaster', 'swim', 'sea', 'visit', 'dig', 'skip', 'ark', 'bgame', 'hs', 'hsh', 'jrope', 'jrteam', 'dgn', 'race', 'fly', 'turtle', 'sing', 'photo', 'steps', 'gym', 'bus', 'surf', 'snow'];
const ID_RE = /^[A-Za-z0-9-]{1,64}$/;
const GID_RE = /^[a-z0-9]{8,12}$/;
const WORD_RE = /^[a-z]{2,12}$/;
const PET_RE = /^pet_[a-z]{2,10}$/;
const CRAFT_RE = /^[hy]_j_[a-z]{2,10}$/; // 직업 작품 (2026-12-25)

const LOOK_RE = /^\d{1,2}(\.\d{1,2}){6}$/;
const VX_RE = /^[a-z]{2,10}(\.[a-z]{2,10}){0,39}$/; // 탈것에 태우지 않는 애완동물 (pet_ 뺀 id를 점으로 이음, 2026-12-21) // 탈것 모양 글자 (자세한 검사는 받은 뒤 parseLook이 한다)
// 받은 메시지를 믿을 수 있는 모양으로만 걸러 낸다
export function clean(type, p) {
  if (!p || typeof p !== 'object') return null;
  const num = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 400; // 마을과 배가 다니는 바다, 문으로만 가는 북쪽 섬(z -310쯤까지, 2026-12-25)을 다 담는 넓이
  // r: 1이면 달리는 중, u: 1이면 우산을 폈다
  // v: 탄 탈것 칸 (1 자전거, 2 오토바이, 3 자동차, 4 레이싱 섬에서 빌린 자전거, 5 등에 타는 동물), vl: 탈것 모양 글자 ('종류.색.바퀴.무늬.꾸미개.불꽃.경적' 숫자 일곱. 5는 동물 id)
  const veh = Number.isInteger(p.v) && p.v >= 1 && p.v <= 4 ? { v: p.v, ...(p.v <= 3 && typeof p.vl === 'string' && LOOK_RE.test(p.vl) ? { vl: p.vl } : {}), ...(typeof p.vx === 'string' && VX_RE.test(p.vx) ? { vx: p.vx } : {}) }
    : p.v === 5 && typeof p.vl === 'string' && RIDE_PETS.includes(p.vl) ? { v: 5, vl: p.vl } : {};
  if (type === 'mv') return num(p.x) && num(p.z) && num(p.tx) && num(p.tz) ? { x: p.x, z: p.z, tx: p.tx, tz: p.tz, ...(p.r === 1 ? { r: 1 } : {}), ...(p.u === 1 ? { u: 1 } : {}), ...veh } : null;
  if (type === 'st') return num(p.x) && num(p.z) ? { x: p.x, z: p.z, ...(p.u === 1 ? { u: 1 } : {}), ...(p.w === 1 ? { w: 1 } : {}), ...veh } : null; // w: 1이면 구역 문으로 옮겨 왔다 (2026-12-24)
  if (type === 'say') return PHRASES[p.p] || EMOTES[p.p] || SHOUTS[p.p] ? { p: p.p } : null;
  if (type === 'chat') { const t = typeof p.m === 'string' ? cleanChat(p.m) : ''; return t ? { m: t } : null; }
  if (type === 'done') return ['memory', 'qt', 'copy', 'tongdok'].includes(p.k) ? { k: p.k } : null;
  if (type === 'av') return {};
  if (type === 'inv') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) && GAME_KINDS.includes(p.k)
    && (p.x == null || WORD_RE.test(p.x)) ? { to: p.to, g: p.g, k: p.k, x: p.x || null } : null;
  if (type === 'invr') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) && typeof p.ok === 'boolean'
    ? { to: p.to, g: p.g, ok: p.ok, b: p.b === 1 || p.b === 2 ? p.b : 0 } : null;
  // 숨바꼭질 열린 방 알림: g 방 번호, n 지금 사람 수, m 최대 사람 수, s 0 모이는 중 · 1 하는 중 · 2 닫힘
  if (type === 'hroom') return GID_RE.test(p.g) && Number.isInteger(p.n) && p.n >= 0 && p.n <= 8 && Number.isInteger(p.m) && p.m >= 2 && p.m <= 8 && [0, 1, 2].includes(p.s)
    ? { g: p.g, n: p.n, m: p.m, s: p.s } : null;
  // 열린 방에 들어가도 되는지 묻기(hj)와 방장의 대답(hjr: b 1 꽉 참, 2 닫힌 방)
  if (type === 'hj') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) ? { to: p.to, g: p.g } : null;
  if (type === 'hjr') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) && typeof p.ok === 'boolean'
    ? { to: p.to, g: p.g, ok: p.ok, b: p.b === 1 || p.b === 2 ? p.b : 0 } : null;
  // 긴 줄 함께 넘기 방 알림: g 방 번호, n 지금 사람 수, m 최대, s 0 모이는 중 · 1 줄을 돌리는 중 · 2 닫힘, e 줄이 돌기 시작한 지 몇 초
  if (type === 'lrope') return GID_RE.test(p.g) && Number.isInteger(p.n) && p.n >= 0 && p.n <= 8 && Number.isInteger(p.m) && p.m >= 2 && p.m <= 8 && [0, 1, 2].includes(p.s)
    && typeof p.e === 'number' && Number.isFinite(p.e) && p.e > -10 && p.e < 36000 ? { g: p.g, n: p.n, m: p.m, s: p.s, e: p.e } : null; // e가 음수면 곧 돌기 시작한다
  // 긴 줄 방에 들어가도 되는지 묻기(lj)와 방장의 대답(ljr: b 1 꽉 참, 2 닫힌 방, 3 줄을 돌리는 중)
  if (type === 'lj') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) ? { to: p.to, g: p.g } : null;
  if (type === 'ljr') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) && typeof p.ok === 'boolean'
    ? { to: p.to, g: p.g, ok: p.ok, b: [1, 2, 3].includes(p.b) ? p.b : 0 } : null;
  // 네컷 사진관 방 알림 (2026-12-16): g 방 번호, n 지금 사람 수, m 최대, s 0 모이는 중 · 1 찍는 중 · 2 닫힘
  if (type === 'pbo') return GID_RE.test(p.g) && Number.isInteger(p.n) && p.n >= 0 && p.n <= 4 && Number.isInteger(p.m) && p.m >= 2 && p.m <= 4 && [0, 1, 2].includes(p.s)
    ? { g: p.g, n: p.n, m: p.m, s: p.s } : null;
  // 사진관 방에 들어가도 되는지 묻기(pbj)와 방장의 대답(pbjr: b 1 꽉 참, 2 닫힌 방, 3 찍는 중)
  if (type === 'pbj') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) ? { to: p.to, g: p.g } : null;
  if (type === 'pbjr') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) && typeof p.ok === 'boolean'
    ? { to: p.to, g: p.g, ok: p.ok, b: [1, 2, 3].includes(p.b) ? p.b : 0 } : null;
  // 레이싱 섬 경주 방 알림: g 방 번호, n 지금 사람 수, m 최대, s 0 모이는 중(또는 한 판 끝) · 1 달리는 중 · 2 닫힘, e 초록불이 켜진 뒤 몇 초 (음수면 곧 켜진다)
  if (type === 'rroom') return GID_RE.test(p.g) && Number.isInteger(p.n) && p.n >= 0 && p.n <= 4 && Number.isInteger(p.m) && p.m >= 2 && p.m <= 4 && [0, 1, 2].includes(p.s)
    && typeof p.e === 'number' && Number.isFinite(p.e) && p.e > -10 && p.e < 3600 ? { g: p.g, n: p.n, m: p.m, s: p.s, e: p.e } : null;
  // 경주 방에 들어가도 되는지 묻기(rj)와 방장의 대답(rjr: b 1 꽉 참, 2 닫힌 방, 3 달리는 중)
  if (type === 'rj') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) ? { to: p.to, g: p.g } : null;
  if (type === 'rjr') return typeof p.to === 'string' && ID_RE.test(p.to) && GID_RE.test(p.g) && typeof p.ok === 'boolean'
    ? { to: p.to, g: p.g, ok: p.ok, b: [1, 2, 3].includes(p.b) ? p.b : 0 } : null;
  // 관광버스 함께 타기 (2026-12-24): bi 운전하는 아이가 친구를 부른다, bj 타도 되는지 묻는다(y 1이면 부름에 대답한 것),
  // bjr 운전하는 아이의 대답(ok면 s 자리 번호. b 1 자리가 꽉 참, 2 버스를 안 탐, 3 다음에, 4 내려 줌), bus 함께 탄 아이가 알린다(h 운전하는 아이, 빈 글자면 내렸다)
  if (type === 'bi') return typeof p.to === 'string' && ID_RE.test(p.to) ? { to: p.to } : null;
  if (type === 'bj') return typeof p.to === 'string' && ID_RE.test(p.to) ? { to: p.to, y: p.y === 1 ? 1 : 0 } : null;
  if (type === 'bjr') return typeof p.to === 'string' && ID_RE.test(p.to) && typeof p.ok === 'boolean'
    ? (p.ok ? ([0, 1, 2, 3].includes(p.s) ? { to: p.to, ok: true, s: p.s } : null) : { to: p.to, ok: false, b: [1, 2, 3, 4].includes(p.b) ? p.b : 3 }) : null;
  if (type === 'bus') return p.h === '' ? { h: '' } : typeof p.h === 'string' && ID_RE.test(p.h) && [0, 1, 2, 3].includes(p.s) ? { h: p.h, s: p.s } : null; // 자리는 넷 (js/vehicles.js paxSeats)
  // s: 앉은 자리 번호 (놀이기구 의자, 벤치)
  if (type === 'act') return ACTS.includes(p.a) ? { a: p.a, s: Number.isInteger(p.s) && p.s >= 0 && p.s < 64 ? p.s : -1 } : null;
  if (type === 'fish') return WORD_RE.test(p.f) ? { f: p.f } : null;
  if (type === 'art') return p.k === 'photo' ? { k: 'photo' } : {}; // k 'photo': 네컷 사진을 인화했다 (2026-12-16)
  if (type === 'dish') return {};
  // 나눔 수레: s 나눔 바구니 번호, e 1이면 먹었다(0이면 새로 올렸다)
  if (type === 'share') return Number.isSafeInteger(p.s) && p.s > 0 ? { s: p.s, e: p.e === 1 ? 1 : 0 } : null;
  if (type === 'jp') return {}; // 폴짝 뛰었다
  // 애완동물 돌보기 (안아 주기, 먹이 주기). i: 돌보는 동물 (예전 화면은 없이 보낸다)
  // k가 t_로 시작하면 재주 (js/petwear-data.js TRICKS, 2026-12-24)
  if (type === 'lsh') return p.i === '' || (typeof p.i === 'string' && PET_RE.test(p.i)) ? { i: p.i } : null; // 산책 목줄: 함께 걷는 동물 ('' 마침)
  if (type === 'pc') return p.k === 'hug' || p.k === 'feed' || /^t_(sit|spin|jump|roll|dance)$/.test(p.k) ? { k: p.k, i: typeof p.i === 'string' && PET_RE.test(p.i) ? p.i : null } : null;
  // 불꽃놀이: 종류와 쏜 자리
  if (type === 'fw') return ['fw_spark', 'fw_flower', 'fw_heart', 'fw_volley'].includes(p.k) && num(p.x) && num(p.z) ? { k: p.k, x: p.x, z: p.z } : null;
  // 열매 은행 나눔 통장: n 나눈 열매(1~50), r 1이면 목표를 채웠다 (분수는 받는 쪽이 서버에서 다시 확인한 뒤에 세운다)
  if (type === 'nanum') return p.r === 1 ? { r: 1 } : p.b === 1 ? { b: 1 } : // r 목표를 채움, b 나눔 종을 울림
    Number.isInteger(p.n) && p.n >= 1 && p.n <= 50 ? { n: p.n } : null;
  // 무역 항구: 친구가 배 주문을 다 채웠다 (t: 배가 온 마을 이름. 화면이 아는 이름만 받는다)
  if (type === 'trade') return typeof p.t === 'string' && TRADE_TOWNS.includes(p.t) ? { t: p.t } : null;
  // 비행기 자리 (진숲 비행장): x·y·z 자리, h·p·r 방향·기수·날개 기울기(라디안), s 빠르기, k 비행기 종류 차례, c 색 차례, m 1이면 연기
  if (type === 'fl') {
    const big = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 400;
    const ang = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 7;
    return big(p.x) && big(p.z) && typeof p.y === 'number' && p.y > -5 && p.y < 200 && ang(p.h) && ang(p.p) && ang(p.r)
      && typeof p.s === 'number' && p.s >= 0 && p.s < 90 && Number.isInteger(p.k) && p.k >= 0 && p.k <= 3 && Number.isInteger(p.c) && p.c >= 0 && p.c <= 7
      ? { x: p.x, y: p.y, z: p.z, h: p.h, p: p.p, r: p.r, s: p.s, k: p.k, c: p.c, m: p.m === 1 ? 1 : 0 } : null;
  }
  // 바다거북 헤엄 (바다거북 나루): x·y·z 자리(y는 바다 면 아래), h·p 방향·기울기(라디안), s 빠르기
  if (type === 'sw') {
    const big = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 400;
    const ang = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 7;
    return big(p.x) && big(p.z) && typeof p.y === 'number' && p.y > -20 && p.y < 1 && ang(p.h) && ang(p.p) && typeof p.s === 'number' && p.s >= 0 && p.s < 20
      ? { x: p.x, y: p.y, z: p.z, h: p.h, p: p.p, s: p.s } : null;
  }
  // 파도타기 (진숲 서핑 해변, 2026-12-27): k 타는 파도 번호(앉아 기다리면 0), x 옆 자리, q 물마루에서(앉아 있으면 물가에서) 잰 거리, h 보는 쪽, p 몸짓, s 빠르기, b·c·d 보드 종류·색·무늬
  if (type === 'sf') {
    const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
    return int(p.k, 0, 1e9) && num(p.x, -140, 140) && num(p.q, -40, 140) && num(p.h, -7, 7) && int(p.p, 0, 6) && num(p.s, 0, 20) && int(p.b, 0, 4) && int(p.c, 0, 7) && int(p.d, 0, 5)
      ? { k: p.k, x: p.x, q: p.q, h: p.h, p: p.p, s: p.s, b: p.b, c: p.c, d: p.d } : null;
  }
  // 겨울 운동 (진숲 스키장, 2026-12-28): g 탈것, c·d 색과 무늬, x·y·z 자리, q 몸의 방향(사원수), r [돈 각, 뒤집은 각], m 몸짓
  if (type === 'sn') {
    const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, arr = (v, n, k) => Array.isArray(v) && v.length === n && v.every((x) => num(x, -k, k));
    return int(p.g, 0, 7) && int(p.c, 0, 7) && int(p.d, 0, 5) && num(p.x, -580, -80) && num(p.y, -5, 125) && num(p.z, -660, -230) && arr(p.q, 4, 1.01) && arr(p.r, 2, 7) && int(p.m, 0, 40)
      ? { g: p.g, c: p.c, d: p.d, x: p.x, y: p.y, z: p.z, q: p.q.slice(), r: p.r.slice(), m: p.m } : null;
  }
  // 마을 일터: 친구가 일을 마쳤다 (s: 고장 자리. 받는 쪽은 서버에서 다시 받아 그린다)
  // 오늘의 빵 (2026-12-27): 제빵사가 구웠거나(k new, b 빵) 누가 샀다(buy), 맛있어요를 보냈다(yum). 받는 쪽은 서버에서 다시 받는다
  if (type === 'jw') return ['new', 'cheer'].includes(p.k) && /^(wood|power|car|build|ship|oil)$/.test(p.j) ? { k: p.k, j: p.j, ...(typeof p.i === 'string' && /^[a-z]{2,10}$/.test(p.i) ? { i: p.i } : {}), ...(Number.isInteger(p.w) && p.w > 0 ? { w: p.w } : {}) } : null;
  if (type === 'bk') return ['new', 'buy', 'yum'].includes(p.k) ? { k: p.k, ...(typeof p.b === 'string' && /^[a-z]{3,10}$/.test(p.b) ? { b: p.b } : {}) } : null;
  // 진숲 장터 (2026-12-25): 가게가 바뀌었다. to와 g가 있으면 그 친구 가게에서 물건 g를 샀다
  if (type === 'mkt') return { ...(typeof p.to === 'string' && ID_RE.test(p.to) ? { to: p.to } : {}), ...(typeof p.g === 'string' && /^[a-z]_[a-z]{3,8}$/.test(p.g) ? { g: p.g } : {}) };
  if (type === 'job') return typeof p.s === 'string' && /^(bn_[a-z]{3,6}|dock|yard|pv[1-6]|wt[1-3]|rd[1-8]|cf[1-3]|sb_(ship|boat|new)|wf[1-3]|bk[1-3]|oi[1-3])$/.test(p.s) ? { s: p.s } : null;
  // 마을 식탁 요리를 먹었다 (d: 요리 번호)
  if (type === 'ate') return Number.isSafeInteger(p.d) && p.d > 0 ? { d: p.d } : null;
  // 곤충을 잡았다 (s: 자리, w: 시간 칸, b: 곤충)
  if (type === 'bug') return Number.isInteger(p.s) && p.s >= 0 && p.s < 32 && Number.isInteger(p.w) && p.w >= 0 && p.w < 1e9 && /^[a-z_]{3,20}$/.test(p.b) ? { s: p.s, w: p.w, b: p.b } : null;
  // 선물: 열매(n 1~10) 또는 애완동물(n 0, p 동물). 실제 선물은 받는 쪽이 서버에서 확인한다
  if (type === 'gift') {
    if (typeof p.to !== 'string' || !ID_RE.test(p.to) || !WORD_RE.test(p.m)) return null;
    if (Number.isInteger(p.n) && p.n >= 1 && p.n <= 10) return { to: p.to, n: p.n, m: p.m };
    return p.n === 0 && typeof p.p === 'string' && (PET_RE.test(p.p) || CRAFT_RE.test(p.p)) ? { to: p.to, n: 0, m: p.m, p: p.p } : null;
  }
  // 집 안에서 움직이기: h 집 주인(빈 글자면 집에서 나감), x·z 집 안 자리, tx·tz 가는 곳,
  // 앉거나 누웠으면 y 높이·ro 방향·l(1 누움), w: 그네를 타면 흔들리는 크기(x·z는 그네 가운데),
  // a: 1 막 들어옴(먼저 있던 친구가 자기 자리를 알려 준다), u: 1 집을 새로 꾸몄음
  if (type === 'hm') {
    if (p.h === '') return { h: '' };
    if (typeof p.h !== 'string' || !ID_RE.test(p.h) || !num(p.x) || !num(p.z)) return null;
    const out = { h: p.h, x: p.x, z: p.z };
    if (num(p.tx) && num(p.tz)) { out.tx = p.tx; out.tz = p.tz; }
    if (num(p.y) && p.y >= 0 && p.y < 6 && num(p.ro)) { out.y = p.y; out.ro = p.ro; if (p.l === 1) out.l = 1; } // 2층(바닥 2.66) 침대·의자까지
    if (p.f === 1) out.f = 1; // 2층에 있다 (2026-12-15)
    // 방 불 (2026-12-16): lo 끈 방 비트, lp 끈 등 id, ln 켠 등 id, lv 바꾼 차례
    if (Number.isInteger(p.lv) && p.lv >= 0 && p.lv < 1e7 && Number.isInteger(p.lo) && p.lo >= 0 && p.lo < 65536) {
      const ids = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && /^[\w-]{1,24}$/.test(x)).slice(0, 40) : []);
      out.lv = p.lv; out.lo = p.lo; out.lp = ids(p.lp); out.ln = ids(p.ln);
    }
    if (num(p.w) && p.w >= 0 && p.w <= 1.2) out.w = p.w; // 그네를 타는 중 (흔들리는 크기)
    if (p.sl === 1) out.sl = 1; // 미끄럼틀을 타기 시작했다 (x·z는 사다리 아래)
    if (p.a === 1) out.a = 1;
    if (p.u === 1) out.u = 1;
    return out;
  }
  // 집 피아노로 친 음: h 집 주인, n [음(midi 36~96), 처음 음부터 지난 ms] 32개까지 (같은 집에 있는 친구만 듣는다)
  if (type === 'pn') {
    if (typeof p.h !== 'string' || !ID_RE.test(p.h) || !Array.isArray(p.n) || p.n.length < 1 || p.n.length > 32) return null;
    const n = [];
    for (const x of p.n) {
      if (!Array.isArray(x) || !Number.isInteger(x[0]) || x[0] < 36 || x[0] > 96 || !Number.isInteger(x[1]) || x[1] < 0 || x[1] > 6000) return null;
      n.push([x[0], x[1]]);
    }
    return { h: p.h, n };
  }
  // 우리 집에 놀러 오라고 부르기 (받는 아이만 본다)
  if (type === 'hinv') return typeof p.to === 'string' && ID_RE.test(p.to) ? { to: p.to } : null;
  // 둘이 대화: 받는 아이만 화면에 띄운다
  if (type === 'dm') { const t = typeof p.m === 'string' ? cleanChat(p.m) : ''; return t && typeof p.to === 'string' && ID_RE.test(p.to) ? { to: p.to, m: t } : null; }
  // 오목 구경: 판(13×13 = 169칸, 0 빈칸 1 검은 돌 2 흰 돌), 검은 돌·흰 돌 주인(g는 숲지기 솔), 이긴 쪽, 판 번호, 마지막 수
  if (type === 'ob') {
    const who = (v) => v === 'g' || (typeof v === 'string' && ID_RE.test(v));
    return typeof p.b === 'string' && /^[012]{169}$/.test(p.b) && who(p.k) && who(p.w) && [0, 1, 2, 3].includes(p.x)
      && Number.isInteger(p.r) && p.r >= 1 && p.r < 1000 && Number.isInteger(p.l) && p.l >= -1 && p.l < 169
      ? { b: p.b, k: p.k, w: p.w, x: p.x, r: p.r, l: p.l } : null;
  }
  return null;
}

// 보내는 양 조절: 사람이 많을수록 한 사람이 보내는 횟수를 줄인다 (무료 한도 안에서 끊기지 않게).
// 움직임(mv, st)은 가장 최근 것 하나만 남기고, 인사·마침·꾸미기(say, done, av)는 먼저 보낸다.
const MAX_RATE = 2.5;
const round2 = (v) => +v.toFixed(2);
export class Outbox {
  constructor(post, peerCount, posNow) {
    this.post = post;
    this.peerCount = peerCount;
    this.posNow = posNow || (() => null);
    this.tokens = 1;
    this.last = performance.now();
    this.move = null;
    this.queue = [];
    this.timer = setInterval(() => this.flush(), 250);
  }
  rate() {
    const n = this.peerCount() + 1;
    return Math.min(MAX_RATE, REALTIME_BUDGET / (n * n));
  }
  push(ev, payload) {
    if (ev === 'inv' || ev === 'invr' || ev === 'dm' || ev === 'gift' || ev === 'hinv' || ev === 'hj' || ev === 'hjr' || ev === 'lj' || ev === 'ljr' || ev === 'rj' || ev === 'rjr' || ev === 'pbj' || ev === 'pbjr' || ev === 'bi' || ev === 'bj' || ev === 'bjr') { if (this.peerCount() > 0) this.post(ev, payload); return; } // 초대·대답·둘이 대화·선물·집에 부르기·방 들어가기는 바로
    if (ev === 'hroom' || ev === 'lrope' || ev === 'rroom' || ev === 'pbo') { // 열린 방 알림은 가장 새 것 하나만 (새로 들어온 친구에게도 다시 알린다)
      if (ev === 'hroom') this.lastRoom = payload.s === 2 ? null : payload;
      else if (ev === 'lrope') this.lastLrope = payload.s === 2 ? null : payload;
      else if (ev === 'pbo') this.lastPhoto = payload.s === 2 ? null : payload;
      else this.lastRace = payload.s === 2 ? null : payload;
      this.queue = this.queue.filter((m) => m[0] !== ev);
      this.queue.push([ev, payload]);
      while (this.queue.length > 4) this.queue.shift();
      this.flush();
      return;
    }
    if (ev === 'hm') {
      // 집 안 움직임은 가장 새 것 하나만. 들어오고 나가는 것(a, 빈 h)과 새로 꾸민 것(u)은 잃지 않게 차례에 넣는다
      if (payload.h !== '') this.lastHouse = { h: payload.h, x: payload.x, z: payload.z };
      else this.lastHouse = null;
      if (payload.a || payload.u || payload.sl || payload.h === '') { this.hmove = null; this.queue = this.queue.filter((m) => m[0] !== 'hm'); this.queue.push([ev, payload]); while (this.queue.length > 4) this.queue.shift(); }
      else this.hmove = [ev, payload];
      this.flush();
      return;
    }
    if (ev === 'pn') {
      // 피아노 음은 한 묶음으로 모아 둔다: 아직 못 보낸 묶음이 있으면 뒤에 이어 붙인다(시간 차이만큼 밀어서, 32개까지)
      const at = Number.isFinite(payload._t) ? payload._t : performance.now();
      if (this.pn && this.pn.h === payload.h) {
        const shift = Math.max(0, Math.round(at - this.pn.at));
        for (const [m, dt] of payload.n) if (this.pn.n.length < 32 && dt + shift <= 6000) this.pn.n.push([m, dt + shift]);
      } else this.pn = { h: payload.h, n: payload.n.slice(0, 32), at };
      this.flush();
      return;
    }
    if (ev === 'ob') this.queue = this.queue.filter((m) => m[0] !== 'ob'); // 오목 판은 가장 새 것만
    if (ev === 'jp') this.queue = this.queue.filter((m) => m[0] !== 'jp'); // 점프는 하나만
    if (ev === 'st' && this.move && this.move[1] && this.move[1].w) payload = { ...payload, w: 1 }; // 아직 못 보낸 구역 문 소식은 이어 전한다
    if (ev === 'mv' || ev === 'st' || ev === 'fl' || ev === 'sw' || ev === 'sf' || ev === 'sn') this.move = [ev, payload]; // 비행기·바다거북 자리도 가장 새 것 하나만
    else {
      if (ev === 'act') { this.queue = this.queue.filter((m) => m[0] !== 'act'); this.lastAct = payload; }
      if (ev === 'bus') { this.queue = this.queue.filter((m) => m[0] !== 'bus'); this.lastBus = payload.h ? payload : null; } // 탄 버스는 새로 들어온 친구에게도
      if (ev === 'lsh') { this.queue = this.queue.filter((m) => m[0] !== 'lsh'); this.lastLeash = payload.i ? payload : null; }
      this.queue.push([ev, payload]);
      while (this.queue.length > 3) { const k = this.queue.findIndex((m) => m[0] !== 'bus'); this.queue.splice(k < 0 ? 0 : k, 1); } // 버스 타고 내린 소식은 잃지 않게
    }
    this.flush();
  }
  // 새로 들어온 친구에게 내 자리와 지금 하는 일(놀이기구, 벤치)을 알린다
  announce() {
    if (!this.move) this.move = ['st', null];
    if (this.lastAct && this.lastAct.a && !this.queue.some((m) => m[0] === 'act')) this.queue.push(['act', this.lastAct]);
    if (this.lastBus && !this.queue.some((m) => m[0] === 'bus')) this.queue.push(['bus', this.lastBus]); // 함께 탄 관광버스도
    if (this.lastLeash && !this.queue.some((m) => m[0] === 'lsh')) this.queue.push(['lsh', this.lastLeash]); // 산책 중인 동물도
    if (this.lastHouse && !this.queue.some((m) => m[0] === 'hm')) this.queue.push(['hm', { ...this.lastHouse, a: 1 }]); // 어느 집에 있는지도
    if (this.lastRoom && !this.queue.some((m) => m[0] === 'hroom')) this.queue.push(['hroom', this.lastRoom]); // 열어 둔 숨바꼭질 방도
    if (this.lastLrope && !this.queue.some((m) => m[0] === 'lrope')) this.queue.push(['lrope', this.lastLrope]); // 열어 둔 긴 줄넘기 방도
    if (this.lastRace && !this.queue.some((m) => m[0] === 'rroom')) this.queue.push(['rroom', this.lastRace]); // 열어 둔 경주 방도
    if (this.lastPhoto && !this.queue.some((m) => m[0] === 'pbo')) this.queue.push(['pbo', this.lastPhoto]); // 열어 둔 사진관 방도
    this.flush();
  }
  freshMove() {
    let [ev, p] = this.move;
    this.move = null;
    if (ev === 'fl' || ev === 'sw' || ev === 'sf' || ev === 'sn') return [ev, p]; // 나는 중, 헤엄치는 중, 파도 타는 중, 눈 위를 달리는 중에는 받은 그대로
    const now = this.posNow();
    if (!now) return p ? [ev, p] : null;
    const x = round2(now.x), z = round2(now.z);
    const u = now.u === 1 ? { u: 1 } : {}; // 우산
    if (now.v) u.v = now.v; // 탈것
    if (now.vl) u.vl = now.vl; // 탈것 모양
    if (now.vx) u.vx = now.vx; // 탈것에 태우지 않는 애완동물
    if (ev === 'mv' && p) {
      if (Math.hypot(p.tx - x, p.tz - z) < 0.2) return ['st', { x, z, ...u }];
      return ['mv', { x, z, tx: p.tx, tz: p.tz, ...(p.r === 1 ? { r: 1 } : {}), ...u }];
    }
    return ['st', { x, z, ...(p && p.w ? { w: 1 } : {}), ...u }];
  }
  flush() {
    const t = performance.now();
    this.tokens = Math.min(1, this.tokens + ((t - this.last) / 1000) * this.rate());
    this.last = t;
    if (this.peerCount() === 0) { this.move = null; this.hmove = null; this.pn = null; this.queue.length = 0; return; } // 아무도 없으면 보내지 않는다
    while (this.tokens >= 1) {
      let m = this.queue.length ? this.queue.shift() : null;
      if (!m && this.hmove) { m = this.hmove; this.hmove = null; }
      if (!m && this.pn) { m = ['pn', { h: this.pn.h, n: this.pn.n }]; this.pn = null; }
      if (!m && this.move) m = this.freshMove();
      if (!m) break;
      this.tokens -= 1;
      this.post(m[0], m[1]);
    }
  }
  stop() { clearInterval(this.timer); this.move = null; this.hmove = null; this.pn = null; this.lastHouse = null; this.lastBus = null; this.lastRoom = null; this.lastLrope = null; this.lastRace = null; this.queue.length = 0; }
}

class SupabaseNet {
  constructor(h) { this.h = h; this.peers = new Set(); }
  start(room, myId) {
    if (!window.supabase || !room) { this.h.onStatus('off'); return; }
    this.myId = myId;
    this.room = room;
    this.out = new Outbox((ev, p) => this.post(ev, p), () => this.peers.size, this.h.posNow);
    this.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 8 } },
    });
    const ch = this.client.channel(`kv2-${room}`, { config: { broadcast: { self: false }, presence: { key: myId, enabled: true } } });
    this.ch = ch;
    for (const ev of EVENTS) {
      ch.on('broadcast', { event: ev }, (msg) => {
        const p = msg && msg.payload;
        if (!p || typeof p.i !== 'string' || p.i === myId) return;
        this.h.onMsg(ev, p.i, p);
      });
    }
    ch.on('presence', { event: 'sync' }, () => {
      const now = new Set(Object.keys(ch.presenceState()));
      now.delete(myId);
      for (const id of now) if (!this.peers.has(id)) { this.peers.add(id); this.h.onJoin(id); }
      for (const id of [...this.peers]) if (!now.has(id)) { this.peers.delete(id); this.h.onLeave(id); }
    });
    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        try { await ch.track({ at: Date.now() }); } catch (e) { /* 다음 동기화 때 다시 */ }
        this.h.onStatus('on');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        this.h.onStatus('off');
      }
    });
  }
  send(ev, payload) { if (this.out) this.out.push(ev, payload); }
  announce() { if (this.out) this.out.announce(); }
  isBot() { return false; }
  botBusy() {}
  // 두 사람만 쓰는 놀이 채널 (오목, 함께 요리)
  openGame(gid, onMsg, onReady) {
    if (!this.client) return null;
    const ch = this.client.channel(`kv2-${this.room}-g-${gid}`, { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: 'g' }, (msg) => {
      const p = msg && msg.payload;
      if (p && typeof p === 'object' && p._f !== this.myId) onMsg(p);
    });
    ch.subscribe((status) => { if (status === 'SUBSCRIBED' && onReady) onReady(); });
    return {
      send: (p) => { try { ch.send({ type: 'broadcast', event: 'g', payload: { ...p, _f: this.myId } }); } catch (e) { /* 다시 보낸다 */ } },
      close: () => { try { this.client.removeChannel(ch); } catch (e) { /* 무시 */ } },
    };
  }
  post(ev, payload) {
    if (!this.ch) return;
    try { this.ch.send({ type: 'broadcast', event: ev, payload: { ...payload, i: this.myId } }); } catch (e) { /* 끊겼을 때는 무시 */ }
  }
  stop() {
    if (this.out) { this.out.stop(); this.out = null; }
    if (this.ch) { try { this.client.removeChannel(this.ch); } catch (e) { /* 무시 */ } }
    this.ch = null;
    for (const id of this.peers) this.h.onLeave(id);
    this.peers.clear();
  }
}

// 체험판: 다른 탭과 예시 친구들
const BOT_ROUTE = [[0, 9], [0, 2.5], [-3, -7.5], [-8, -8.6], [-3, -7.5], [-6, -0.5], [-11.5, 3], [-6, -0.5], [0, 2.5],
  [6, -0.5], [12, 3], [6, -0.5], [3, -7.5], [8, -8.6], [3, -7.5], [1.6, -9.2], [0, -15], [1.6, -9.2], [3, -7.5], [0, 2.5]];
const BOT_LINES = ['hi', 'nice', 'together', 'qt', 'memory', 'good', 'heart', 'clap', 'smile', 'copy'];

class DemoNet {
  constructor(h) { this.h = h; this.peers = new Map(); this.bots = []; }
  start(room, myId, bots = []) {
    this.myId = myId;
    this.out = new Outbox((ev, p) => this.post({ t: 'ev', ev, p }), () => this.peers.size + this.bots.length, this.h.posNow);
    try {
      this.bc = new BroadcastChannel('kv-demo-room');
      this.bc.onmessage = (e) => this.receive(e.data);
    } catch (e) { this.bc = null; }
    this.hello = setInterval(() => { this.post({ t: 'hello' }); this.expire(); }, 2500);
    this.post({ t: 'hello' });
    this.h.onStatus('on');
    // 예시 친구 (이 기기 안에서만 움직이는 가짜 친구)
    bots.filter((b) => b.id !== myId).slice(0, 2).forEach((b, k) => {
      const bot = { id: b.id, i: (k * 9) % BOT_ROUTE.length, pos: [...BOT_ROUTE[(k * 9) % BOT_ROUTE.length]], wait: 1 + k * 2, saidAt: 4 + k * 5, done: false };
      this.bots.push(bot);
      this.h.onJoin(bot.id);
      this.h.onMsg('st', bot.id, { x: bot.pos[0], z: bot.pos[1] });
    });
    // 체험판: 조금 지나면 예시 친구가 오목 한 판을 청한다 (한 번만)
    this.botInvite = setTimeout(() => {
      const bot = this.bots.find((b) => !b.busy);
      if (bot && this.out) this.h.onMsg('inv', bot.id, { to: myId, g: Math.random().toString(36).slice(2, 10).padEnd(8, '0'), k: 'omok' });
    }, 70000);
    let last = performance.now();
    this.tick = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      for (const bot of this.bots) this.stepBot(bot, dt);
    }, 200);
  }
  stepBot(bot, dt) {
    if (bot.bus) { this.botBus(bot, dt); return; }
    if (bot.busy) return;
    bot.saidAt -= dt;
    if (bot.saidAt <= 0) {
      bot.saidAt = 9 + Math.random() * 10;
      this.h.onMsg('say', bot.id, { p: BOT_LINES[Math.floor(Math.random() * BOT_LINES.length)] });
    }
    if (!bot.done && performance.now() > 25000 + this.bots.indexOf(bot) * 15000) {
      bot.done = true;
      this.h.onMsg('done', bot.id, { k: this.bots.indexOf(bot) === 0 ? 'qt' : 'memory' });
    }
    // 체험판: 조금 지나면 예시 친구도 놀이기구를 30초쯤 탄다 (한 번씩)
    const k = this.bots.indexOf(bot);
    if (!bot.rode && performance.now() > 40000 + k * 22000) {
      bot.rode = true;
      bot.riding = 30;
      const [a, seat] = k === 0 ? ['carousel', 2] : ['ferris', 5];
      this.h.onMsg('act', bot.id, { a, s: seat });
    }
    if (bot.riding > 0) {
      bot.riding -= dt;
      if (bot.riding <= 0) this.h.onMsg('act', bot.id, { a: '' });
      return;
    }
    if (bot.wait > 0) { bot.wait -= dt; return; }
    const [tx, tz] = BOT_ROUTE[bot.i];
    const dx = tx - bot.pos[0], dz = tz - bot.pos[1];
    const d = Math.hypot(dx, dz);
    if (!bot.moving) {
      bot.moving = true;
      this.h.onMsg('mv', bot.id, { x: bot.pos[0], z: bot.pos[1], tx, tz });
    }
    const step = 3.2 * dt;
    if (d <= step) {
      bot.pos = [tx, tz];
      bot.i = (bot.i + 1) % BOT_ROUTE.length;
      bot.moving = false;
      if (Math.random() < 0.35) { bot.wait = 1.5 + Math.random() * 3; this.h.onMsg('st', bot.id, { x: tx, z: tz }); }
    } else {
      bot.pos = [bot.pos[0] + (dx / d) * step, bot.pos[1] + (dz / d) * step];
    }
  }
  // 체험판: 내 관광버스에 탄 예시 친구. 40초쯤 타고 내리고, 내가 버스에서 내리면(2초 넘게) 같이 내린다
  botBus(bot, dt) {
    const me = this.h.posNow && this.h.posNow();
    const busOn = !!(me && me.v === 3 && String(me.vl || '').split('.')[0] === String(VEH_IDS.indexOf('vh_car_bus')));
    bot.bus.miss = busOn ? 0 : bot.bus.miss + dt;
    bot.bus.t -= dt;
    if (bot.bus.t > 0 && bot.bus.miss < 2) return;
    this.botOffBus(bot);
  }
  botOffBus(bot) {
    if (!bot.bus) return;
    bot.bus = null;
    bot.busy = false;
    const me = this.h.posNow && this.h.posNow();
    if (me) bot.pos = [me.x + 1.8, me.z];
    this.h.onMsg('bus', bot.id, { h: '' });
    this.h.onMsg('act', bot.id, { a: '' });
    this.h.onMsg('st', bot.id, { x: bot.pos[0], z: bot.pos[1] });
    bot.wait = 2;
    bot.moving = false;
  }
  post(m) { if (this.bc) try { this.bc.postMessage({ ...m, from: this.myId }); } catch (e) { /* 무시 */ } }
  receive(m) {
    if (!m || typeof m.from !== 'string' || m.from === this.myId) return;
    // 같은 친구를 다른 탭에서 실제로 쓰고 있으면 예시로 움직이던 것을 멈춘다
    this.bots = this.bots.filter((b) => b.id !== m.from);
    if (!this.peers.has(m.from)) {
      this.peers.set(m.from, Date.now());
      this.h.onJoin(m.from);
      this.post({ t: 'hello' });
    }
    this.peers.set(m.from, Date.now());
    if (m.t === 'bye') { this.peers.delete(m.from); this.h.onLeave(m.from); return; }
    if (m.t === 'ev' && EVENTS.includes(m.ev)) this.h.onMsg(m.ev, m.from, m.p || {});
  }
  expire() {
    const now = Date.now();
    for (const [id, at] of [...this.peers]) if (now - at > 8000) { this.peers.delete(id); this.h.onLeave(id); }
  }
  send(ev, payload) {
    // 예시 친구에게 보낸 초대는 예시 친구가 대신 대답한다
    if (ev === 'inv' && this.isBot(payload.to)) {
      const bot = this.bots.find((b) => b.id === payload.to);
      setTimeout(() => {
        if (!this.out) return;
        const ok = !bot.busy;
        if (ok) this.botBusy(bot.id, true, payload.k);
        this.h.onMsg('invr', bot.id, { to: this.myId, g: payload.g, ok, b: ok ? 0 : 1 });
      }, 1300);
      return;
    }
    if (ev === 'invr' && this.isBot(payload.to)) { if (payload.ok) this.botBusy(payload.to, true, 'omok'); return; }
    // 관광버스: 예시 친구를 부르면 타겠다고 묻고, 태워 주면 탄다. 내려 주면 내린다
    if ((ev === 'bi' || ev === 'bjr') && this.isBot(payload.to)) {
      const bot = this.bots.find((b) => b.id === payload.to);
      if (ev === 'bi') { setTimeout(() => { if (this.out && !bot.busy && !bot.bus && !(bot.riding > 0)) this.h.onMsg('bj', bot.id, { to: this.myId, y: 1 }); }, 1200); return; }
      if (payload.ok && !bot.busy) {
        bot.bus = { t: 40, miss: 0 };
        bot.busy = true;
        this.h.onMsg('bus', bot.id, { h: this.myId, s: payload.s });
        this.h.onMsg('act', bot.id, { a: 'bus' });
      } else if (!payload.ok && payload.b === 4) this.botOffBus(bot);
      return;
    }
    if (this.out) this.out.push(ev, payload);
  }
  announce() { if (this.out) this.out.announce(); }
  isBot(id) { return this.bots.some((b) => b.id === id); }
  botBusy(id, on, kind) {
    const bot = this.bots.find((b) => b.id === id);
    if (!bot) return;
    bot.busy = on;
    this.h.onMsg('act', bot.id, { a: on ? (String(kind).startsWith('bg_') ? 'bgame' : kind === 'hide' ? 'hs' : kind) : '' });
    if (on) this.h.onMsg('st', bot.id, { x: bot.pos[0], z: bot.pos[1] });
  }
  openGame(gid, onMsg, onReady) {
    let bc = null;
    try { bc = new BroadcastChannel(`kv-demo-g-${gid}`); } catch (e) { return null; }
    bc.onmessage = (e) => { const p = e.data; if (p && p._f !== this.myId) onMsg(p); };
    setTimeout(() => onReady && onReady(), 50);
    return {
      send: (p) => { try { bc.postMessage({ ...p, _f: this.myId }); } catch (e) { /* 무시 */ } },
      close: () => { try { bc.close(); } catch (e) { /* 무시 */ } },
    };
  }
  stop() {
    clearTimeout(this.botInvite);
    if (this.out) { this.out.stop(); this.out = null; }
    this.post({ t: 'bye' });
    clearInterval(this.hello);
    clearInterval(this.tick);
    if (this.bc) this.bc.close();
    for (const id of this.peers.keys()) this.h.onLeave(id);
    for (const b of this.bots) this.h.onLeave(b.id);
    this.peers.clear();
    this.bots = [];
  }
}

export function createNet(demo, handlers) {
  return demo ? new DemoNet(handlers) : new SupabaseNet(handlers);
}
