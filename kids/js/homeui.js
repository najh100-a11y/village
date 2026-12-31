// 진숲 어린이 마을 — 내 집 화면: 들어가고 나가기, 집 꾸미기 판, 밭 돌보기
import { TD_ON } from './tddate.js';
import * as THREE from './three.module.min.js';
import { HOME_O, itemThumb, objThumb } from './home.js';
import { buildCottage, HOUSE_STYLES, HOUSE_IDS, ROOF_COLORS, lookOf, isFreeHouse, houseItem } from './houses.js';
import { salePrice } from './economy.js';
import {
  HOME_ITEMS, HOME_IDS, ZONE_NAMES, GARDEN, YARD_RECTS, isSeed, footprint, canPlace,
  growStage, growHours, canWater, GROW, CROPS, HARVEST, needHours, leftText, setServerNow, serverNow,
  SPACES, BUILD_IDS, PLAN, spaces, spaceById, isIndoor, YARD_PARTS, WALLS, FLOORS, styleOf, fitsZone, nudgeSpot, cellZone, cleanRooms,
  isBed, plantsOn, carryPlant, bedAt, hasUp, UP, UP_Y,
} from './homeitems.js';
import { h, toast, josa, confetti, icon } from './ui.js';
import { passageBlock, isStory } from './social.js';
import { openPiano } from './piano.js';
import { RECIPES, COOK_KIND, ingInfo } from './play-data.js';
import { PET_ITEMS } from './pets-data.js';
import { pianoKey, setScene, sceneNow } from './sound.js';

// 꾸미기 판의 칸: 지은 방들(내 방, 거실, 주방, 방 2, 방 3), 앞마당, 옆마당, 밭
const OUT_TABS = { yard: '🌳 앞마당', yard2: '🌲 옆마당', garden: '🥕 밭' };
const tabName = (t) => (SPACES[t] ? SPACES[t].name : { yard: '앞마당', yard2: '옆마당', garden: '밭' }[t] || '');
const clip = (r, part) => ({ x0: Math.max(r.x0, part.x0), x1: Math.min(r.x1, part.x1), z0: r.z0, z1: r.z1 });
// 놓인 상자 텃밭의 땅 (네모)
const bedRect = (b) => { const f = footprint(b.k, b.r || 0); return { id: b.id, x0: b.x, x1: b.x + f.w, z0: b.z, z1: b.z + f.d }; };
// 그 칸에서 물건을 찾아 놓을 땅. 밭 칸은 우리 밭과 상자 텃밭들 (focus: 먼저 볼 텃밭 id, 없으면 우리 밭부터)
function tabRects(t, layout = [], focus = null) {
  if (t === 'garden') {
    const beds = layout.filter((e) => isBed(e.k)).map(bedRect);
    const f = beds.find((b) => b.id === focus);
    return f ? [f, GARDEN, ...beds.filter((b) => b !== f)] : [GARDEN, ...beds];
  }
  if (YARD_PARTS[t]) return YARD_RECTS.map((r) => clip(r, YARD_PARTS[t])).filter((r) => r.x1 > r.x0);
  const s = spaceById(t);
  return s ? [s] : [];
}
// 놓인 물건이 있는 칸 (꾸미기 중 물건을 누르면 그 칸으로). 상자 텃밭 자체는 마당 물건이다
function tabOfEntry(e) {
  if (e.f === 1) return 'up'; // 2층에 놓은 물건
  const z = isBed(e.k) ? 'yard' : cellZone(e.x, e.z);
  if (isIndoor(z) || z === 'garden') return z;
  return e.x < YARD_PARTS.yard.x0 ? 'yard2' : 'yard';
}
// 물건이 그 칸에 놓이는 것인지
function itemInTab(id, t) {
  const it = HOME_ITEMS[id];
  if (isIndoor(t)) return it.zone === 'room' || (it.zone === 'kitchen' && t === 'kitchen') || (it.zone === 'bath' && t === 'bath');
  if (YARD_PARTS[t]) return it.zone === 'yard';
  return it.zone === t;
}
// 방마다 먼저 보이는 물건 묶음
const TAB_GRP = { room: 'bed', living: 'living', kitchen: 'kitchen', room2: 'bed', room3: 'bed', bath: 'bath', up: 'bed' };
// 그 방에만 놓는 물건 (주방, 화장실)
const ONLY = { kitchen: '주방', bath: '화장실' };
const STAGE_TEXT = ['씨앗을 심었어요. 곧 싹이 나요.', '싹이 났어요!', '쑥쑥 자라는 중이에요.'];
const AGAIN_TEXT = '열매를 땄어요. 다시 열매가 맺히는 중이에요.';
const AGAIN_FLOWER = '꽃을 딴 자리에 새 꽃봉오리가 자라고 있어요.';
// 거둘 때 가끔 (세 번에 한 번쯤) 붙이는 말: 가꾸는 것은 우리 몫이고, 자라게 하시는 분은 하나님이다
const GIFT_LINES = [
  '씨앗도, 햇빛과 비도 하나님이 주셨어요.',
  '고린도전서 3장 6절 말씀처럼, 심고 물을 준 것은 우리지만 자라게 하신 분은 하나님이에요.',
  '오늘 거둔 것도 하나님이 주신 선물이에요. 감사해요!',
  '땀 흘려 가꾸고, 감사하며 거둬요.',
];
export const giftLine = () => GIFT_LINES[Math.floor(Math.random() * GIFT_LINES.length)];
// 밭을 가꾸는 순간에 붙이는 말 (2026-12-31 건의함: 텃밭 가꾸기가 기다림과 기대로 가득하게)
const WATER_LINES = [
  '흙이 물을 머금었어요. 뿌리가 시원하게 마시고 있어요.',
  '목마른 잎이 기지개를 켜요. 쑥쑥 자라라!',
  '물을 준 만큼 조금 더 빨리 자라요. 내일도 보러 와요.',
  '흙이 촉촉해졌어요. 기다리는 동안 무럭무럭 자랄 거예요.',
];
const HARVEST_LINES = [
  '씨앗 때부터 기다린 보람이 있어요!',
  '물 주고 기다린 날들이 이렇게 열매가 되었어요.',
  '정성껏 기른 것이라 더 소중해요.',
];
const FLOWER_LINES = [
  '기다린 만큼 예쁘게 피었어요.',
  '오늘 핀 꽃을 오래오래 기억해요.',
  '예쁜 꽃을 소중한 사람에게 보여 주고 싶어요.',
];
const pickLine = (list) => list[Math.floor(Math.random() * list.length)];
const later = (ms) => new Promise((ok) => setTimeout(ok, ms));
// 밭 가꾸는 순간(home.js gardenFx)을 틀고, 물이 흙에 닿거나 식물이 뽑히는 때까지 기다린 뒤 fn을 꼭 한 번 부른다.
// 화면이 멈춰 순간이 흐르지 않아도 5초 뒤에는 부른다 (밭 모양이 서버 기록과 같아지게)
// 화면 위 그림 글자 (2026-12-31): 집 화면은 멀리서 보므로 3D 순간만으로는 작다. 식물 자리 위에 큰 그림 글자가 떠올랐다 사라진다
function popOver(v, pos, text, cls = '') {
  if (!pos || !v.labels || !v.camera || !v.w) return;
  const q = pos.clone().project(v.camera);
  if (q.z > 1) return;
  const el = document.createElement('div');
  el.className = `garden-pop home-ok ${cls}`;
  el.setAttribute('aria-hidden', 'true');
  el.textContent = text;
  el.style.left = `${(q.x * 0.5 + 0.5) * v.w}px`;
  el.style.top = `${(-q.y * 0.5 + 0.5) * v.h}px`;
  v.labels.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
async function fxMid(H, kind, id, opt, fn) {
  let fired = false;
  const once = () => { if (!fired) { fired = true; fn(); } };
  let mid;
  const reached = new Promise((ok) => { mid = ok; });
  const started = H && H.gardenFx(kind, id, { ...opt, onMid: () => { once(); mid(); } });
  if (started) await Promise.race([reached, later(5000)]);
  once();
}
const newId = () => Math.random().toString(36).slice(2, 10);
// 집 모양 작은 그림 (상점과 집 모양 고르기)
export const houseThumb = (s) => objThumb(`house_${s}`, () => buildCottage(s, HOUSE_STYLES[s].roof), [0.5, 0.4, 1]);
// 서버가 적은 자람 기록 (없는 칸은 지운다)
const growOf = (pl) => ({ t: pl && pl.t, g: (pl && pl.g) || undefined, w: (pl && pl.w) || undefined, n: (pl && pl.n) || undefined });

export function createHomeUI(o) {
  let leaving = null; // 나가는 중 (화면이 덮이는 동안 또 누르면 같은 것을 기다린다)
  // o: { village, rpc, getToken, getMe, features, sfx, setActivity, openShop, openMaker, openSheet, modal, message, onSessionLost, setFruits,
  //      onlineFriends, sendHouseInvite, sendPiano, nbr: { unseen(), myNotes(), leaveNote(guest) } (이웃 마을 인사),
  //      onlineIds(), getPerson(id) (집 잠그기: 주인이 마을에 없으면 잠긴 집에 들어가지 못한다) }
  const v = o.village;
  let st = null; // { layout, items }
  let guest = null; // 친구 집에 놀러 왔을 때 { id, name }
  const invited = new Map(); // 친구 id → 마지막으로 부른 때 (같은 친구를 너무 자주 부르지 않게)
  let busy = false, editing = false, tab = 'room', editCtrl = null, building = false;
  let mode = null; // { kind: 'place', e, from } | { kind: 'sel', id }
  let gardenFocus = null; // 밭 칸에서 보고 있는 상자 텃밭 id (null이면 우리 밭)
  let saveTimer = null, saving = false, dirty = false, farmBusy = false;

  // ---------- 화면 조각 ----------
  const bar = h('div', { class: 'home-bar', hidden: true });
  // 내 집: 꾸미기, 친구 부르기, 마을로 / 친구 집: 우리 집으로, 마을로
  function drawBar() {
    const btn = (label, fn, cls = 'btn-soft') => h('button', { class: `btn ${cls}`, type: 'button', onclick: fn }, label);
    const nb = o.features().nbr && o.nbr ? o.nbr : null;
    if (guest) bar.replaceChildren(btn('🏠 우리 집으로', () => enter()), nb ? btn('💌 인사 남기기', () => nb.leaveNote(guest)) : null, btn('🏡 마을로', () => exit()));
    else {
      const n = nb ? nb.unseen() : 0;
      bar.classList.toggle('folded', barFold);
      // 아래 단추 숨기기 (2027-01-01, 건의함): 접으면 '단추' 하나만 남고, 누르면 다시 나온다. 고른 것은 이 기기에 남는다
      if (barFold) {
        bar.replaceChildren(h('button', { class: 'btn btn-soft btn-small home-fold', type: 'button', title: '아래 단추 꺼내기', 'aria-label': '아래 단추 꺼내기', 'aria-expanded': 'false', onclick: () => setFold(false) }, '⬆️ 단추', n ? h('span', { class: 'nb-badge' }, n > 9 ? '9+' : String(n)) : null));
        return;
      }
      bar.replaceChildren(btn('🛋️ 집 꾸미기', () => startEdit(), 'btn-go'),
        lockOn() ? btn(st && st.locked ? '🔒 잠금' : '🔓 열림', () => openLock()) : null,
        o.features().farm && o.openBasket ? btn('🧺 바구니', () => o.openBasket()) : null,
        o.features().visit ? btn('👋 친구 부르기', () => openInvite()) : null,
        nb ? h('button', { class: 'btn btn-soft', type: 'button', onclick: () => nb.myNotes() }, '💌 다녀간 친구', n ? h('span', { class: 'nb-badge' }, n > 9 ? '9+' : String(n)) : null) : null,
        btn('🏡 마을로', () => exit()),
        h('button', { class: 'btn btn-soft home-fold', type: 'button', title: '아래 단추 숨기기', 'aria-label': '아래 단추 숨기기', 'aria-expanded': 'true', onclick: () => setFold(true) }, '⬇️ 숨기기'));
    }
  }
  let barFold = false;
  try { barFold = localStorage.getItem('kv.home.barFold') === '1'; } catch (e) { /* 그대로 */ }
  function setFold(off) {
    barFold = off;
    try { localStorage.setItem('kv.home.barFold', off ? '1' : '0'); } catch (e) { /* 그대로 */ }
    drawBar();
  }
  const act = h('div', { class: 'he-act', hidden: true });
  const hint = h('p', { class: 'he-hint' });
  const tabs = h('div', { class: 'he-tabs', role: 'tablist' });
  const list = h('div', { class: 'he-list' });
  const extra = h('div', { class: 'he-extra', hidden: true });
  const panel = h('div', { class: 'home-edit', hidden: true }, act,
    h('div', { class: 'he-panel' },
      h('div', { class: 'he-top' }, tabs,
        h('div', { class: 'he-btns' },
          h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => o.openShop() }, '🍎 열매 상점'),
          h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => stopEdit() }, '다 했어요'))),
      hint, list, extra));
  document.body.append(bar, panel);

  const placed = (k) => (v.homeSpace ? v.homeSpace.layout.filter((e) => e.k === k).length : 0);
  const owned = (k) => (st && st.items && st.items[k]) || 0;
  const expandOn = () => !!o.features().expand;
  const lockOn = () => !!o.features().hlock;
  const housesOn = () => !!o.features().houses;
  const upFeat = () => !!o.features().up2; // 2층 집 (2026-12-15)
  // 서버가 준 집 모양 (집 넓히기가 아직 서버에 없으면 공사 터를 보이지 않는다)
  // look: 집 모양, auto: 지붕 색이 '옷 색깔'일 때 쓸 집 주인의 옷 색
  const plan = (r, auto) => ({ rooms: cleanRooms(r && r.rooms), up: !!(r && (r.up || hasUp(r.rooms))), style: (r && r.style) || {}, lot: expandOn(), look: r && r.look, auto });
  // 집 모양이 바뀌어 제자리에 맞지 않게 된 물건(새로 난 문 자리 등)은 가방으로 돌려 놓는다
  function tidyLayout() {
    const H = v.homeSpace;
    if (!H || guest) return [];
    const off = H.layout.filter((e) => !fitsZone(e, H.layout));
    if (!off.length) return [];
    const bagged = [];
    for (const e of off) {
      const to = nudgeSpot(H.layout.filter((x) => fitsZone(x) || x.id === e.id), e); // 같은 방 가까운 빈자리로
      if (to) H.put(to); else { H.take(e.id); bagged.push(e); }
    }
    scheduleSave(true);
    return bagged;
  }

  // ---------- 들어가고 나가기 ----------
  // back: 나올 때 설 자리 { x, z, rot } (이웃 마을 우리 집 앞에서 들어갔을 때). 없으면 마을 섬 '내 집' 문 앞
  async function enter(back = null) {
    if (!back || !Number.isFinite(back.x)) back = null;
    if (busy || (v.atHome && !guest)) return;
    if (!o.features().home) { o.openMaker(false); return; }
    if (v.atHome) await exit(true); // 친구 집에서 우리 집으로
    busy = true;
    try {
      st = await o.rpc('kids_home', { p_token: o.getToken() });
      if (Number.isFinite(st.fruits)) o.setFruits(st.fruits);
      setServerNow(st.now);
      if (o.onCrops) o.onCrops(st.crops);
    } catch (e) {
      busy = false;
      if (e.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(e), 2800);
      return;
    }
    if (o.cover) await o.cover('home'); // 둥근 창이 닫혔다가 집 안에서 열린다 (2026-12-24)
    busy = false;
    const me = o.getMe();
    guest = null;
    st.up = hasUp(st.rooms); // 2층 방은 rooms에 'up'으로 (1층 방 줄과 따로 본다)
    st.rooms = cleanRooms(st.rooms);
    v.enterHome(st.layout || [], me ? me.village_name : '', me ? me.id : null, false, { ...plan(st, v.homeAutoRoof), upLot: upFeat() }, back);
    // 집에서 쉬는 내 동물 (가진 동물 가운데 데리고 다니지 않는 동물이 애완동물 집에서 쉰다)
    ownedPets = [...new Set([...(Array.isArray(st.rest_pets) ? st.rest_pets.map((p) => p && p.item) : []), ...(o.myPets ? o.myPets() : [])])].filter(Boolean);
    refreshRest();
    if (housesOn()) v.setHomeLook(st.look); // 마을의 우리 집도 서버에 있는 모양으로
    tidyLayout();
    loadDishes(null);
    loadFrame(null);
    o.setActivity('home');
    o.sfx.door();
    document.body.classList.add('at-home');
    drawBar();
    bar.hidden = false;
    let first = false;
    try { first = !localStorage.getItem('kv.home.tip'); localStorage.setItem('kv.home.tip', '1'); } catch (e) { /* 그대로 */ }
    let buildTip = false;
    if (!first && o.features().expand && st.rooms.length < BUILD_IDS.length) {
      try { buildTip = !localStorage.getItem('kv.home.build.tip'); localStorage.setItem('kv.home.build.tip', '1'); } catch (e) { /* 그대로 */ }
    }
    const nb = o.features().nbr && o.nbr ? o.nbr.unseen() : 0;
    if (o.features().nbr && o.nbr && o.nbr.refresh) o.nbr.refresh(); // 그사이 다녀간 인사가 있으면 '다녀간 친구' 수가 바로 바뀐다
    toast(first ? "내 집에 왔어요! '집 꾸미기'를 누르면 방과 마당과 밭을 꾸밀 수 있어요. 옷장을 누르면 옷을 갈아입어요."
      : buildTip ? "집을 넓힐 수 있어요! 내 방 왼쪽 '집 넓히기 공사 터' 팻말을 누르면 거실, 주방, 방을 지을 수 있어요."
        : nb ? `💌 우리 집에 친구가 다녀갔어요(인사 ${nb}개)! 아래 '다녀간 친구'를 눌러 보세요.` : '내 집에 왔어요!', first || buildTip ? 5600 : nb ? 4200 : 2000);
  }
  // quiet: 다른 집으로 바로 옮겨 갈 때 (소리와 하는 일 알림을 건너뛴다)
  async function exit(quiet = false) {
    if (!v.atHome) return;
    if (!quiet && o.cover) { if (leaving) return leaving; leaving = o.cover('out'); await leaving; leaving = null; if (!v.atHome) return; }
    if (looking) endLook(false);
    if (piano) piano.close();
    if (swingUi) swingUi.stop();
    if (editing) stopEdit();
    if (!guest) await flush();
    clearTimeout(styleTimer);
    building = false;
    document.body.classList.remove('home-building');
    guest = null;
    v.exitHome();
    if (!quiet) { o.setActivity(''); o.sfx.door(); }
    document.body.classList.remove('at-home');
    bar.hidden = true;
  }

  // ---------- 친구 집에 놀러 가기 ----------
  // back: 나올 때 설 자리 (이웃 마을에서 그 집을 눌러 들어갔으면 그 집 앞)
  async function visit(id, back = null) {
    const me = o.getMe();
    if (!me) return;
    if (id === me.id) return enter(back);
    if (busy || (guest && guest.id === id)) return;
    if (!o.features().visit) { toast('친구 집에 놀러 가기는 곧 열려요!', 2400); return; }
    busy = true;
    let r;
    try { r = await o.rpc('kids_home_visit', { p_token: o.getToken(), p_child: id }); setServerNow(r.now); } catch (e) {
      busy = false;
      if (e.code === 'SESSION') { o.onSessionLost(); return; }
      if (e.code === 'HOME_LOCKED') { lockedToast(id); return; }
      toast(o.message(e), 2800);
      return;
    }
    if (o.cover) await o.cover('visit', `${r.name || '친구'}네 집`);
    busy = false;
    if (v.atHome) await exit(true);
    guest = { id, name: r.name || '친구', locked: !!r.locked, crafts: r.crafts || {} };
    v.enterHome(r.layout || [], guest.name, id, true, plan(r, r.avatar ? v.autoRoofOf(r.avatar) : null), back);
    if (v.homeSpace) v.homeSpace.setRestPets(Array.isArray(r.rest_pets) ? r.rest_pets : []); // 친구가 집에 두고 다니는 동물
    loadDishes(id);
    loadFrame(id);
    o.setActivity('visit');
    o.sfx.door();
    document.body.classList.add('at-home');
    drawBar();
    bar.hidden = false;
    const nb = o.features().nbr && o.nbr;
    toast(`${guest.name}네 집에 놀러 왔어요! 가구에 앉아 보고, 마당과 밭도 구경해요.${nb ? " 나갈 때 '인사 남기기'로 인사 스티커를 남겨 봐요." : ''}`, nb ? 4200 : 3200);
  }
  // ---------- 네컷 사진 액자 (2026-12-16) ----------
  // 내 방 뒤 벽 액자에 건 사진 (내 집이든 친구 집이든). 받는 사이 다른 집으로 옮겼으면 버린다
  async function loadFrame(child) {
    const H = v.homeSpace;
    if (!H || !H.setFramePhoto) return;
    H.setFramePhoto(null);
    const me = o.getMe(), owner = child || (me && me.id);
    if (!owner || !o.features().booth) return;
    let r;
    try { r = await o.rpc('kids_photo_frame', { p_token: o.getToken(), p_owner: owner }); } catch (e) { return; }
    if (!v.atHome || (child ? !(guest && guest.id === child) : !!guest)) return;
    H.setFramePhoto(r && r.image ? r.image : null);
  }
  // ---------- 식탁에 차린 요리 (2026-12-09) ----------
  // 집에 들어가면 서버에서 받아 탁자 위에 그린다 (못 받으면 빈 식탁). 받는 사이 다른 집으로 옮겼으면 버린다
  async function loadDishes(child) {
    if (!v.homeSpace || !v.homeSpace.setTableDishes) return;
    const want = child || 'me';
    let list = [];
    try { list = await o.rpc('kids_home_dishes', child ? { p_token: o.getToken(), p_child: child } : { p_token: o.getToken() }); } catch (e) { return; }
    if (!v.atHome || !v.homeSpace || (guest ? guest.id : 'me') !== want) return;
    v.homeSpace.setTableDishes(list);
  }

  // 차린 요리를 눌렀을 때: 무슨 요리인지 보여 주고, 내 집이면 치울 수 있다
  function onTableDish(table, slot) {
    const H = v.homeSpace;
    const d = H && H.tableDish ? H.tableDish(table, slot) : null;
    if (!d) return;
    o.sfx.pop(true);
    const rc = d.kind === 'recipe' ? RECIPES.find((r) => r.id === (d.items || [])[0]) : null;
    const ck = COOK_KIND[d.kind];
    const what = rc ? `요리책 요리 · ${rc.ref}에 나오는 음식` : ck ? `${ck[2]} ${ck[0]} · ${(d.items || []).map((id) => (ingInfo(id) || {}).name).filter(Boolean).join(', ')}` : '';
    const whose = guest ? `${josa(guest.name, '이가', '가')} 우리 집 식탁에 차린 요리예요.` : '우리 집 식탁에 차린 요리예요. 친구가 놀러 오면 볼 수 있어요.';
    const close = h('button', { class: 'btn btn-plain', type: 'button', onclick: () => o.modal.close() }, '닫기');
    // 먹기 (2026-12-09): 길가 나무 열매처럼 배가 아주 살짝 찬다 (서버 kids_home_dish_eat. 나무 열매와 같은 간식 몫을 쓴다)
    const eat = guest ? null : h('button', {
      class: 'btn btn-go', type: 'button',
      onclick: async (e) => {
        const btn = e.currentTarget; // await 뒤에는 e.currentTarget이 비므로 미리 잡아 둔다
        btn.disabled = true;
        let r;
        try { r = await o.rpc('kids_home_dish_eat', { p_token: o.getToken(), p_table: table, p_slot: slot }); } catch (err) {
          if (err.code === 'SESSION') { o.onSessionLost(); return; }
          toast(err.code === 'TOO_FAST' ? '방금 간식을 먹었어요. 조금 있다가 먹어요.' : o.message(err), 2600);
          btn.disabled = false;
          return;
        }
        if (v.homeSpace) v.homeSpace.clearTableDish(table, slot);
        if (o.onFed) o.onFed(r);
        o.modal.close();
        if (o.sfx.munch) o.sfx.munch();
        const nm = d.name || '요리';
        toast(r && r.filled ? `${josa(nm, '을', '를')} 냠냠 먹었어요. 배가 아주 살짝 찼어요!${r.left === 0 ? ' 간식으로 배를 채우는 건 오늘 여기까지예요.' : ''}`
          : r && r.left === 0 ? `${josa(nm, '을', '를')} 냠냠 먹었어요. 간식으로는 오늘 배를 더 채울 수 없어요. 배가 고프면 빵을 먹어요.`
            : `${josa(nm, '을', '를')} 냠냠 먹었어요. 정말 맛있어요!`, 3000);
      },
    }, '먹기');
    const clear = guest ? null : h('button', {
      class: 'btn', type: 'button',
      onclick: async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        try { await o.rpc('kids_home_dish_clear', { p_token: o.getToken(), p_table: table, p_slot: slot }); } catch (err) {
          if (err.code === 'SESSION') { o.onSessionLost(); return; }
          toast(o.message(err), 2600);
          btn.disabled = false;
          return;
        }
        if (v.homeSpace) v.homeSpace.clearTableDish(table, slot);
        o.modal.close();
        toast('식탁을 깨끗이 치웠어요.', 2000);
      },
    }, '치우기');
    o.openSheet(`🍽️ ${d.name || '요리'}`, h('div', { class: 'talk' },
      h('p', { class: 'result-big' }, d.name || '요리'),
      what ? h('p', {}, what) : null,
      h('p', { class: 'note' }, whose),
      guest ? null : h('p', { class: 'note' }, '먹으면 길가 나무 열매처럼 배가 아주 살짝 차요(나무 열매와 합쳐 하루 열 번까지). 배가 많이 고플 때는 빵이나 마을 식탁의 친구 요리를 먹어요. 주방에서 또 요리하면 빈자리에 차려지고, 자리가 다 차면 가장 먼저 차린 요리와 바뀌어요.'),
      h('div', { class: 'row' }, close, clear, eat)), 'talk-sheet');
  }

  // ---------- 애완동물 집에서 쉬는 동물 ----------
  let ownedPets = [];
  function refreshRest() {
    if (!v.atHome || guest || !v.homeSpace) return;
    const out = o.myPets ? o.myPets() : [];
    v.homeSpace.setRestPets(ownedPets.filter((it) => !out.includes(it)).map((item) => ({ item, name: o.petName ? o.petName(item) : '', wear: o.petWear ? o.petWear(item) : null })));
  }
  // 쉬는 동물을 눌렀을 때
  function onRestPet(info) {
    if (!info) return;
    if (o.petSound) o.petSound(info.kind);
    const nm = info.name || (PET_ITEMS[info.item] ? PET_ITEMS[info.item].name : '애완동물');
    const whose = guest ? `${guest.name}네 ` : '';
    toast(`${whose}${josa(nm, '이가', '가')} ${info.house ? `${info.house}에서 ` : ''}쉬다가 깼어요! 💕`, 2400);
  }
  // ---------- 집 잠그기: 잠가 두면 내가 마을에 없을 때 친구들이 들어오지 못한다 (서버 kids_home_visit가 막는다) ----------
  function lockedToast(id) {
    const p = o.getPerson ? o.getPerson(id) : null, name = (p && (p.name || p.village_name)) || '친구';
    toast(`🔒 ${name}네 집 문이 잠겨 있어요. ${josa(name, '이가', '가')} 마을에 들어오면 놀러 갈 수 있어요.`, 3600);
  }
  let lockBusy = false;
  function openLock() {
    if (guest || !st) return;
    const on = !!st.locked;
    const pick = (want, label, sub) => h('button', {
      class: 'lock-opt' + (on === want ? ' on' : ''), type: 'button', 'aria-pressed': String(on === want),
      onclick: () => setLock(want),
    }, h('b', {}, label), h('span', {}, sub));
    o.openSheet('우리 집 문', h('div', { class: 'talk home-lock' },
      h('p', {}, '문을 잠가 두면 내가 마을에 없을 때 친구들이 우리 집에 들어오지 못해요. 내가 마을에 있을 때는 잠가 두어도 친구들이 놀러 올 수 있어요.'),
      h('div', { class: 'lock-opts' },
        pick(true, '🔒 비울 때 잠그기', '내가 마을에 없으면 문이 잠겨요'),
        pick(false, '🔓 늘 열어 두기', '언제든 친구들이 놀러 와요')),
      h('p', { class: 'note' }, "'나가기'를 누르고 나가면 바로, 앱을 그냥 닫으면 2~3분쯤 뒤에 문이 잠겨요. 그때 우리 집에 있던 친구도 마을로 돌아가요. 이웃 마을 우체통에 인사를 남기는 것은 잠가 두어도 할 수 있어요."),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => o.modal.close() }, '다 했어요'))), 'talk-sheet');
  }
  async function setLock(want) {
    if (lockBusy || !st || !!st.locked === want) return;
    lockBusy = true;
    try {
      const r = await o.rpc('kids_home_lock', { p_token: o.getToken(), p_locked: want });
      st.locked = !!r.locked;
      o.sfx.tick();
      toast(st.locked ? '🔒 이제 내가 마을에 없을 때는 우리 집 문이 잠겨요.' : '🔓 우리 집 문을 늘 열어 두었어요.', 2800);
      if (v.atHome && !guest) v.sendHouse({ u: 1 }); // 놀러 와 있는 친구도 알게
      if (o.modal.isOpen) openLock();
      drawBar();
    } catch (e) {
      if (e.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(e), 3000);
    } finally { lockBusy = false; }
  }
  // 놀러 간 잠긴 집의 주인이 마을을 나가면: 서버가 문을 잠근 것을 확인하고(30초마다, 4분까지) 마을로 돌아간다
  let lockWatch = 0;
  function ownerLeft(id) {
    if (!guest || guest.id !== id || !guest.locked) return;
    clearTimeout(lockWatch);
    let n = 0;
    const tick = async () => {
      if (!guest || guest.id !== id || !v.atHome) return;
      if (o.onlineIds && o.onlineIds().includes(id)) return; // 다시 들어왔다
      try { await o.rpc('kids_home_visit', { p_token: o.getToken(), p_child: id }); } catch (e) {
        if (e.code === 'HOME_LOCKED' && guest && guest.id === id) {
          const name = guest.name;
          await exit();
          toast(`🔒 ${josa(name, '이가', '가')} 마을을 나가서 집 문이 잠겼어요. 마을로 돌아왔어요.`, 3600);
          return;
        }
      }
      if (++n < 8) lockWatch = setTimeout(tick, 30000);
    };
    lockWatch = setTimeout(tick, 30000);
  }

  // 친구가 집을 새로 꾸몄을 때 다시 불러온다
  async function refreshGuest() {
    if (!guest || !v.atHome) return;
    const id = guest.id;
    try {
      const r = await o.rpc('kids_home_visit', { p_token: o.getToken(), p_child: id });
      if (guest && guest.id === id && v.homeSpace) {
        guest.locked = !!r.locked;
        const H = v.homeSpace;
        const auto = r.avatar ? v.autoRoofOf(r.avatar) : H.lookAuto, look = lookOf(r.look);
        const lookNew = look.s !== H.look.s || look.c !== H.look.c || auto !== H.lookAuto;
        if (lookNew) { H.look = look; H.lookAuto = auto; }
        const upNew = hasUp(r.rooms) !== !!H.upOn;
        if (upNew) H.upOn = hasUp(r.rooms);
        if (lookNew || upNew || JSON.stringify(cleanRooms(r.rooms)) !== JSON.stringify(H.rooms) || JSON.stringify(r.style || {}) !== JSON.stringify(H.style)) H.setPlan(cleanRooms(r.rooms), r.style || {});
        H.setLayout(r.layout || []);
      }
    } catch (e) { /* 다음에 */ }
  }
  // 우리 집으로 친구 부르기 (지금 마을에 있는 친구)
  function openInvite() {
    if (guest) return;
    const me = o.getMe();
    const list = (o.onlineFriends ? o.onlineFriends() : []).filter((p) => p && p.id !== (me && me.id));
    const here = new Set([...v.remotes.values()].filter((r) => v.inMyHouse(r)).map((r) => r.id));
    const rows = list.map((p) => {
      const inHouse = here.has(p.id);
      const recent = Date.now() - (invited.get(p.id) || 0) < 20000;
      return h('div', { class: 'fl-row' },
        h('div', { class: 'fl-main' }, h('b', {}, p.name, p.teacher ? h('span', { class: 't-badge' }, '선생님') : null), h('span', {}, inHouse ? '우리 집에 와 있어요' : recent ? '방금 불렀어요' : '')),
        h('div', { class: 'fl-acts' }, h('button', {
          class: 'btn btn-go btn-small', type: 'button', disabled: inHouse || recent,
          onclick: () => {
            invited.set(p.id, Date.now());
            o.sendHouseInvite(p.id);
            o.sfx.pop();
            o.modal.close();
            toast(`${p.name}에게 우리 집에 놀러 오라고 했어요!`, 2600);
          },
        }, '👋 부르기')));
    });
    o.openSheet('우리 집에 친구 부르기', h('div', { class: 'talk friends' },
      rows.length ? h('div', { class: 'fl-list' }, rows) : h('p', { class: 'fb-empty' }, '지금 마을에 있는 친구가 없어요. 친구가 들어오면 부를 수 있어요.'),
      h('p', { class: 'note' }, '부른 친구 화면에 "놀러 가기" 단추가 떠요. 친구는 친구 목록에서 언제든 우리 집에 놀러 올 수도 있어요.')), 'talk-sheet');
  }

  // ---------- 저장 ----------
  function scheduleSave(now = false) {
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, now ? 0 : 700);
  }
  async function save() {
    if (saving) { saveTimer = setTimeout(save, 300); return; }
    if (!dirty || !v.homeSpace) return;
    saving = true;
    dirty = false;
    const layout = v.homeSpace.layout.map(({ id, k, x, z, r, f }) => ({ id, k, x, z, r: r || 0, ...(f === 1 ? { f: 1 } : {}) })); // f: 1은 2층에 놓은 것
    try {
      const r = await o.rpc('kids_home_save', { p_token: o.getToken(), p_layout: layout, p_plan: 2 }); // p_plan: 복도 있는 집
      st.items = r.items || st.items;
      st.layout = layout;
      setServerNow(r.now);
      // 식물이 언제 심겼는지는 서버가 적은 대로 맞춘다
      if (r.plants && v.homeSpace) {
        for (const [id, pl] of Object.entries(r.plants)) {
          const e = v.homeSpace.entry(id);
          if (e && (e.t !== pl.t || (e.g || 0) !== (pl.g || 0) || (e.n || 0) !== (pl.n || 0) || (e.w || 0) !== (pl.w || 0))) v.homeSpace.put({ id, k: e.k, x: e.x, z: e.z, r: e.r || 0, ...growOf(pl) });
        }
      }
      if (editing) drawList();
      v.sendHouse({ u: 1 }); // 우리 집에 놀러 온 친구 화면도 새로 꾸민 대로
    } catch (e) {
      if (e.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(e), 3000);
      // 서버에 있는 대로 되돌린다
      try {
        st = await o.rpc('kids_home', { p_token: o.getToken() });
        setServerNow(st.now);
        if (v.homeSpace) v.homeSpace.setLayout(st.layout || []);
        if (editing) drawList();
      } catch (err) { /* 다음에 */ }
    } finally { saving = false; }
  }
  async function flush() {
    clearTimeout(saveTimer);
    if (dirty) await save();
  }

  // ---------- 꾸미기 ----------
  // 칸마다 카메라: 방과 밭은 가까이, 마당은 넓게 (아래쪽 꾸미기 판에 가리지 않게 보는 곳을 조금 앞으로)
  function tabCam(t) {
    let x, z, far;
    if (YARD_PARTS[t]) { x = (YARD_PARTS[t].x0 + YARD_PARTS[t].x1) / 2; z = 2.6; far = 1; }
    else if (t === 'garden') {
      // 상자 텃밭을 골라 보고 있으면 그 텃밭을, 아니면 우리 밭을 가까이
      const b = gardenFocus && v.homeSpace && v.homeSpace.entry(gardenFocus);
      const r = b && isBed(b.k) ? bedRect(b) : GARDEN;
      x = (r.x0 + r.x1) / 2; z = r.z1 + 0.8; far = 0.5;
    }
    else { const sp = spaceById(t) || spaceById('room'); x = (sp.x0 + sp.x1) / 2; z = (sp.z0 + sp.z1) / 2 + 1.6; far = 0.5; }
    const y = t === 'up' ? UP_Y : 0; // 2층 방은 2층 바닥을 본다
    return { look: new THREE.Vector3(HOME_O.x + x, y, HOME_O.z + z), pos: new THREE.Vector3(HOME_O.x + x, y + 31 * far, HOME_O.z + z + 17.9 * far) };
  }
  // 방 칸을 볼 때는 그 방과 카메라 사이 벽(뒷줄 방 앞의 벽)을 흐리게
  function editFocus(t) {
    const sp = SPACES[t] && spaceById(t);
    v.fadeFocus = sp ? new THREE.Vector3(HOME_O.x + (sp.x0 + sp.x1) / 2, t === 'up' ? UP_Y : 0, HOME_O.z + (sp.z0 + sp.z1) / 2) : null;
  }
  function setTab(t) {
    tab = t;
    if (editing && v.homeSpace) v.homeSpace.editFloor = t === 'up' ? 1 : 0; // 2층 방 칸이면 2층을, 아니면 1층을 보인다
    if (editCtrl) { Object.assign(editCtrl.cam, tabCam(t)); editFocus(t); }
  }
  function startEdit(first = null) {
    if (!v.atHome || editing || guest) return;
    if (piano) piano.close();
    if (v.sitting && v.sitting.swing) v.standUp();
    editing = true;
    if (first) tab = first;
    if (!tabList().includes(tab)) tab = 'room';
    if (v.homeSpace) v.homeSpace.editFloor = tab === 'up' ? 1 : 0;
    editCtrl = {
      cam: tabCam(tab),
      camSpeed: 3,
      onTap: (ray) => onEditTap(ray),
      update: () => {},
      stop: () => { if (editing) stopEdit(true); },
    };
    v.enterGame(editCtrl);
    editFocus(tab);
    if (innerWidth < innerHeight) v.view.game.zoom = 1.45; // 세로 화면은 조금 멀리서
    document.body.classList.add('home-editing');
    bar.hidden = true;
    panel.hidden = false;
    mode = null;
    drawTabs();
    drawList();
    drawAct();
  }
  function stopEdit(fromGame = false) {
    if (!editing) return;
    editing = false;
    editCtrl = null;
    v.fadeFocus = null;
    if (v.homeSpace) v.homeSpace.editFloor = null;
    cancelMode();
    if (!fromGame) v.exitGame();
    document.body.classList.remove('home-editing');
    panel.hidden = true;
    bar.hidden = !v.atHome;
    flush();
  }
  // 칸 목록: 지은 방(내 방, 거실, 주방, 방 2, 방 3 차례), 앞마당, 옆마당(집 넓히기가 있을 때), 밭
  function tabList() {
    const H = v.homeSpace;
    return ['room', ...BUILD_IDS.filter((id) => H && H.rooms.includes(id)), ...(H && H.upOn ? ['up'] : []), 'yard', ...(expandOn() ? ['yard2'] : []), 'garden'];
  }
  function tabLabel(t) {
    if (SPACES[t]) return t === 'room' && (!v.homeSpace || (!v.homeSpace.rooms.length && !v.homeSpace.upOn)) ? '🛏️ 방' : `${SPACES[t].icon} ${SPACES[t].name}`;
    return expandOn() ? OUT_TABS[t] : { yard: '🌳 마당', garden: '🥕 밭' }[t];
  }
  function drawTabs() {
    tabs.replaceChildren(...tabList().map((z) => h('button', {
      class: 'he-tab', role: 'tab', type: 'button', 'aria-selected': String(tab === z),
      onclick: () => { if (z === 'garden') gardenFocus = null; setTab(z); cancelMode(); drawTabs(); drawList(); drawAct(); },
    }, tabLabel(z))));
    const on = tabs.querySelector('[aria-selected="true"]');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function drawList() {
    const pref = TAB_GRP[tab];
    const ids = HOME_IDS.filter((id) => itemInTab(id, tab) && owned(id) > 0)
      .sort((a, b) => (HOME_ITEMS[a].grp === pref ? 0 : 1) - (HOME_ITEMS[b].grp === pref ? 0 : 1));
    const cards = ids.map((id) => {
      const it = HOME_ITEMS[id];
      const left = owned(id) - placed(id);
      const img = itemThumb(id);
      return h('button', {
        class: 'he-item' + (left > 0 ? '' : ' none') + (mode && mode.kind === 'place' && !mode.from && mode.e.k === id ? ' on' : ''),
        type: 'button',
        onclick: () => pick(id),
      }, img ? h('img', { src: img, alt: '' }) : h('span', { class: 'he-noimg' }, '?'),
      h('b', {}, it.name), h('small', {}, left > 0 ? `${left}개 남음` : '모두 놓았어요'));
    });
    const shopTab = isIndoor(tab) ? 'room' : YARD_PARTS[tab] ? 'yard' : tab;
    cards.push(h('button', { class: 'he-item shop', type: 'button', onclick: () => o.openShop(shopTab, TAB_GRP[tab]) }, h('span', { class: 'he-plus' }, '+'), h('b', {}, '더 사기'), h('small', {}, '열매 상점')));
    list.replaceChildren(...cards);
    // 주방(화장실)이 없는데 주방(화장실) 물건을 가지고 있으면 알려 준다
    const kitchenNote = isIndoor(tab) ? Object.entries(ONLY).map(([z, name]) => {
      const n = spaceById(z) ? 0 : HOME_IDS.filter((id) => HOME_ITEMS[id].zone === z && owned(id) > 0).length;
      return n ? ` ${name} 물건 ${n}가지는 ${josa(name, '을', '를')} 지으면 놓을 수 있어요.` : '';
    }).join('') : '';
    if (!ids.length) hint.textContent = tab === 'garden' ? '아직 씨앗이 없어요. 열매 상점에서 씨앗을 사면 밭에 심을 수 있어요.' : `아직 ${tabName(tab)}에 놓을 물건이 없어요. 열매 상점에서 사 올 수 있어요.${kitchenNote}`;
    else if (!mode) hint.textContent = tab === 'garden' ? `씨앗을 고르고 밭의 빈칸을 눌러 심어요. 심은 것을 누르면 옮기거나 뽑을 수 있어요.${v.homeSpace && v.homeSpace.layout.some((e) => isBed(e.k)) ? ' 아래 텃밭 단추로 상자 텃밭을 볼 수 있어요.' : ''}` : `물건을 고르고 놓을 곳을 눌러요. 놓은 물건을 누르면 옮기거나 돌릴 수 있어요.${kitchenNote}`;
    drawExtra();
  }
  // 꾸미기 판 아래 단추: 벽지·바닥 바꾸기(방 칸), 집 넓히기(아직 지을 방이 있으면)
  function drawExtra() {
    const H = v.homeSpace;
    const can = expandOn() && H && (H.rooms.length < BUILD_IDS.length || (upFeat() && !H.upOn));
    // 밭 칸: 상자 텃밭이 있으면 볼 밭을 고른다 (우리 밭, 텃밭 1, 텃밭 2 ...)
    const beds = tab === 'garden' && H ? H.layout.filter((e) => isBed(e.k)) : [];
    const bedChips = beds.length ? [null, ...beds.map((b) => b.id)].map((id, i) => h('button', {
      class: 'he-chip' + (gardenFocus === id ? ' on' : ''), type: 'button', 'aria-pressed': String(gardenFocus === id),
      onclick: () => { focusGarden(id); if (mode && mode.kind === 'place' && !mode.from && isSeed(mode.e.k)) pick(mode.e.k); },
    }, i ? `📦 텃밭 ${i}` : '🥕 우리 밭')) : [];
    extra.replaceChildren(...[
      ...bedChips,
      expandOn() && isIndoor(tab) ? h('button', { class: 'he-chip', type: 'button', onclick: () => openStyle(tab) }, `🎨 ${tabName(tab)} 벽지·바닥`) : null,
      can ? h('button', { class: 'he-chip', type: 'button', onclick: () => openBuild(true) }, '🏗️ 집 넓히기') : null,
      housesOn() ? h('button', { class: 'he-chip', type: 'button', onclick: () => openLook() }, '🏡 집 모양') : null].filter(Boolean));
    extra.hidden = !extra.children.length;
  }
  function drawAct() {
    if (!mode) { act.hidden = true; return; }
    act.hidden = false;
    const btn = (label, fn, cls = 'btn-soft', dis = false) => h('button', { class: `btn ${cls} btn-small`, type: 'button', disabled: dis, onclick: fn }, label);
    if (mode.kind === 'place') {
      const ok = canPlace(v.homeSpace.layout, mode.e, mode.from ? mode.from.id : null);
      const seed = isSeed(mode.e.k);
      act.replaceChildren(
        h('span', { class: 'he-what' }, HOME_ITEMS[mode.e.k].name),
        seed ? null : btn('↻ 돌리기', () => rotateGhost()),
        btn(seed ? '✓ 여기에 심기' : '✓ 여기에 놓기', () => confirmPlace(), 'btn-go', !ok),
        btn('그만', () => { cancelMode(); drawList(); drawAct(); }, 'btn-plain'));
      const z = HOME_ITEMS[mode.e.k].zone;
      hint.textContent = ok ? '좋아요! 다른 곳에 두려면 그곳을 눌러요.' : `빨간색은 놓을 수 없는 자리예요. ${z === 'room' ? '집 안 방' : ZONE_NAMES[z]}의 빈 곳을 눌러 봐요.`;
    } else if (mode.kind === 'sel') {
      const e = v.homeSpace.entry(mode.id);
      if (!e) { mode = null; act.hidden = true; return; }
      const seed = isSeed(e.k);
      act.replaceChildren(
        h('span', { class: 'he-what' }, seed ? HOME_ITEMS[e.k].grown : HOME_ITEMS[e.k].name),
        isBed(e.k) ? btn('🌱 심기', () => plantIn(e.id), 'btn-go') : null,
        btn('옮기기', () => startMove(e)),
        seed ? null : btn('↻ 돌리기', () => rotateSel(e)),
        btn(seed ? '뽑기' : '가방에 넣기', () => putBack(e)),
        btn('닫기', () => { cancelMode(); drawAct(); }, 'btn-plain'));
      hint.textContent = seed ? '뽑으면 씨앗이 다시 가방으로 돌아가요. 자라던 것은 처음부터 다시 자라요.'
        : isBed(e.k) ? `'심기'를 누르면 이 텃밭에 씨앗을 심어요. 옮기거나 돌리면 심은 것도 함께 가요.` : '옮기거나 돌리거나, 가방에 다시 넣을 수 있어요.';
    }
  }
  function cancelMode() {
    const H = v.homeSpace;
    if (!H) { mode = null; return; }
    if (mode && mode.kind === 'place' && mode.from) {
      const it = H.items.get(mode.from.id);
      if (it && it.obj) it.obj.visible = true;
    }
    H.clearGhost();
    H.clearSel();
    mode = null;
  }
  // 이 물건을 놓을 첫 빈자리 (구역 가운데에서 가까운 곳부터)
  function firstFree(k, r = 0) {
    const it = HOME_ITEMS[k];
    const f = footprint(k, r);
    const L = v.homeSpace.layout;
    const rects = itemInTab(k, tab) ? tabRects(tab, L, gardenFocus) : ONLY[it.zone] ? tabRects(it.zone, L) : [];
    let best = null, bd = Infinity;
    for (const R of rects) {
      if (best && tab === 'garden') break; // 밭 칸: 보고 있는 밭(우리 밭이나 고른 상자 텃밭)부터 채운다
      // 주방은 조리대 앞을 비워 두도록 조리대 뒤 벽 앞 줄부터 채운다
      const kit = R.id === 'kitchen';
      const cx = kit ? R.x0 + 3 : (R.x0 + R.x1) / 2, cz = kit ? R.z0 + 0.5 : (R.z0 + R.z1) / 2;
      for (let x = R.x0; x <= R.x1 - f.w; x++) for (let z = R.z0; z <= R.z1 - f.d; z++) {
        const e = { id: '_', k, x, z, r, ...(R.id === 'up' ? { f: 1 } : {}) }; // 2층 방이면 2층에
        if (it.zone === 'yard' && x <= 5 && x + f.w > 4 && z <= -7 && z + f.d > -7) continue; // 처음 자리는 '우리 밭' 팻말(밭 아래 가운데)을 가리지 않게
        if (!canPlace(v.homeSpace.layout, e)) continue;
        const d = Math.hypot(x + f.w / 2 - cx, z + f.d / 2 - cz);
        if (d < bd) { bd = d; best = e; }
      }
    }
    return best;
  }
  function pick(k) {
    if (owned(k) - placed(k) <= 0) { toast('가진 것을 모두 놓았어요. 놓은 것을 옮기거나, 열매 상점에서 더 살 수 있어요.', 3000); return; }
    cancelMode();
    const only = ONLY[HOME_ITEMS[k].zone];
    if (only && !spaceById(HOME_ITEMS[k].zone)) { toast(`${only} 물건은 ${only}에만 놓아요. '집 넓히기'에서 ${josa(only, '을', '를')} 지으면 놓을 수 있어요.`, 3400); return; }
    const spot = firstFree(k) || (footprint(k, 0).w !== footprint(k, 0).d ? firstFree(k, 1) : null); // 안 들어가면 돌려서
    if (!spot) { toast(`${only || tabName(tab)}에 빈자리가 없어요. 다른 물건을 옮기거나 가방에 넣어 봐요.`, 3200); return; }
    mode = { kind: 'place', e: { ...spot, id: newId() }, from: null };
    if (tab === 'garden') { const b = bedAt(v.homeSpace.layout, spot.x, spot.z); focusGarden(b ? b.id : null); }
    o.sfx.pop();
    showGhost();
    drawList();
  }
  // 밭 칸에서 볼 밭: 우리 밭(null)이나 상자 텃밭 id. 카메라가 그리로 간다
  function focusGarden(id) {
    if (gardenFocus === id) return;
    gardenFocus = id;
    if (editCtrl && tab === 'garden') Object.assign(editCtrl.cam, tabCam('garden'));
    drawExtra();
  }
  function startMove(e) {
    cancelMode();
    const it = v.homeSpace.items.get(e.id);
    if (it && it.obj) it.obj.visible = false;
    mode = { kind: 'place', e: { ...e }, from: e };
    showGhost();
  }
  function showGhost() {
    const ok = canPlace(v.homeSpace.layout, mode.e, mode.from ? mode.from.id : null);
    v.homeSpace.showGhost(mode.e, ok);
    drawAct();
  }
  function rotateGhost() {
    if (!mode || mode.kind !== 'place') return;
    const e = mode.e;
    e.r = ((e.r || 0) + 1) % 4;
    o.sfx.tick();
    showGhost();
  }
  function confirmPlace() {
    const H = v.homeSpace;
    if (!H || !mode || mode.kind !== 'place') return;
    const e = mode.e;
    if (!canPlace(H.layout, e, mode.from ? mode.from.id : null)) return;
    if (mode.from) {
      const from = { ...mode.from }, to = { ...from, x: e.x, z: e.z, r: e.r || 0 }; // from: 옮기기 전 자리 (put이 같은 물건을 고치므로 먼저 떠 둔다)
      const carry = isBed(e.k) ? plantsOn(H.layout, from).map((p) => ({ ...p })) : [];
      H.put(to);
      for (const p of carry) H.put(carryPlant(from, to, p)); // 텃밭에 심은 것도 함께 옮긴다 (자람 기록은 그대로)
      const it = H.items.get(mode.from.id);
      if (it && it.obj) it.obj.visible = true;
    } else {
      const n = { id: e.id, k: e.k, x: e.x, z: e.z, r: e.r || 0, ...(e.f === 1 ? { f: 1 } : {}) };
      if (isSeed(e.k)) n.t = serverNow();
      H.put(n);
      if (isSeed(e.k)) { H.gardenFx('plant', n.id); popOver(v, H.plantWorld(n.id, 0.2), '🌱', 'gp-sprout'); } // 씨앗이 흙에 떨어지고 흙이 덮인다
    }
    o.sfx.pop();
    H.clearGhost();
    const k = e.k, seed = isSeed(k);
    mode = null;
    scheduleSave();
    drawList();
    drawAct();
    if (seed) hint.textContent = CROPS[k] ? `씨앗을 흙에 살포시 묻었어요. 이제 기다리는 시간이에요. ${josa(HOME_ITEMS[k].grown, '은', '는')} ${leftText(CROPS[k].need)}쯤 지나면 ${CROPS[k].crop && HARVEST[CROPS[k].crop].kind !== 'flower' ? '거둘 수 있어요' : '꽃이 펴요'}. 꾸미기를 마치고 밭을 누르면 물을 줄 수 있어요.` : '심었어요!';
  }
  function rotateSel(e) {
    const H = v.homeSpace;
    const n = { ...e, r: ((e.r || 0) + 1) % 4 };
    if (!canPlace(H.layout, n, e.id)) { toast('여기서는 돌릴 자리가 없어요. 조금 옮긴 다음 돌려 봐요.', 2600); return; }
    const from = { ...e };
    const carry = isBed(e.k) ? plantsOn(H.layout, from).map((p) => ({ ...p })) : [];
    H.put(n);
    for (const p of carry) H.put(carryPlant(from, n, p));
    o.sfx.tick();
    H.showSel(e.id);
    scheduleSave();
  }
  // 상자 텃밭에 심기: 밭 칸으로 가서 그 텃밭을 본다 (씨앗을 고르면 그 텃밭 빈칸부터)
  function plantIn(id) {
    cancelMode();
    gardenFocus = id;
    setTab('garden');
    drawTabs();
    drawList();
    drawAct();
    hint.textContent = '씨앗을 고르면 이 상자 텃밭의 빈칸에 먼저 심어요. 다른 칸을 누르면 그리로 옮겨요.';
  }
  function putBack(e) {
    const H = v.homeSpace;
    if (isBed(e.k) && plantsOn(H.layout, e).length) { toast('심은 것이 있는 상자 텃밭은 가방에 넣을 수 없어요. 먼저 거두거나 뽑아요. 옮기거나 돌리면 심은 것도 함께 가요.', 3600); return; }
    if (isBed(e.k) && gardenFocus === e.id) gardenFocus = null;
    cancelMode();
    H.take(e.id);
    o.sfx.close();
    scheduleSave();
    drawList();
    drawAct();
  }
  function onEditTap(ray) {
    const H = v.homeSpace;
    if (!H) return;
    if (mode && mode.kind === 'place') {
      const c = H.cellAt(ray, mode.e.f === 1); // 2층 물건은 2층 바닥에서
      if (!c) return;
      const f = footprint(mode.e.k, mode.e.r || 0);
      mode.e.x = Math.floor(c.x - f.w / 2 + 0.5);
      mode.e.z = Math.floor(c.z - f.d / 2 + 0.5);
      showGhost();
      return;
    }
    let p = H.pickAt(ray);
    if (p && p.type === 'tabledish') p = { type: 'homeitem', id: p.table }; // 꾸밀 때 차린 요리를 누르면 그 탁자를 고른 것으로
    if (p && (p.type === 'homeitem' || p.type === 'plant')) {
      const e = H.entry(p.id);
      if (!e) return;
      cancelMode();
      if (isSeed(e.k)) { const b = bedAt(H.layout, e.x, e.z); gardenFocus = b ? b.id : null; }
      setTab(tabOfEntry(e));
      drawTabs();
      drawList();
      mode = { kind: 'sel', id: p.id };
      H.showSel(p.id);
      o.sfx.tap();
      drawAct();
      return;
    }
    if (mode) { cancelMode(); drawAct(); drawList(); }
  }

  // 상자 텃밭을 누르면: 심은 수와 빈칸, '씨앗 심기'로 집 꾸미기의 밭 칸에서 이 텃밭을 본다
  function openBedInfo(e) {
    const H = v.homeSpace, n = plantsOn(H.layout, e).length, f = footprint(e.k, e.r || 0), all = f.w * f.d;
    if (guest) { v.say('me', n ? '쑥쑥 자라라!' : '텃밭이 비어 있네!'); return; }
    o.openSheet('상자 텃밭', h('div', { class: 'talk' },
      h('p', {}, n ? `이 텃밭에 ${n}포기를 심었어요. 심은 것을 누르면 물을 주거나 거둘 수 있어요.` : '아직 아무것도 심지 않은 텃밭이에요.'),
      n < all ? h('p', { class: 'note' }, `빈칸이 ${all - n}칸 있어요. '씨앗 심기'를 누르면 집 꾸미기에서 이 텃밭에 심어요.`) : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => o.modal.close() }, '닫기'),
        n < all ? h('button', { class: 'btn btn-go', type: 'button', onclick: () => { o.modal.close(); startEdit('garden'); if (editing) plantIn(e.id); } }, '🌱 씨앗 심기') : null)), 'talk-sheet');
  }

  // ---------- 밭 돌보기 (꾸미기 아닐 때 식물을 누르면) ----------
  // 식물마다 며칠씩 걸려 자란다. 다 자란 채소와 열매는 수확 바구니에 모아서 마을 나눔 수레에 나누거나 열매 상점에서 판다
  function plantLines(e) {
    const it = HOME_ITEMS[e.k], c = CROPS[e.k] || {};
    const stage = growStage(e);
    const veg = !!c.crop; // 거둘 수 있는 것 (작물과 꽃)
    const flower = veg && HARVEST[c.crop] && HARVEST[c.crop].kind === 'flower';
    const left = Math.max(0, needHours(e) - growHours(e));
    const lines = [];
    if (stage < 3) {
      lines.push((e.n || 0) > 0 ? (flower ? AGAIN_FLOWER : AGAIN_TEXT) : STAGE_TEXT[stage]);
      lines.push(left < 1 ? (flower ? '이제 곧 꽃이 피어요!' : '이제 곧 다 자라요!') : `${flower ? ((e.n || 0) > 0 ? '다시 피려면' : '꽃이 피려면') : '거두려면'} ${leftText(left)}쯤 더 기다려요.`);
    } else lines.push(flower ? `${josa(it.grown, '이', '가')} 활짝 피었어요! 꽃을 딸 수 있어요.` : `${josa(it.grown, '이', '가')} 다 자랐어요! 거둘 수 있어요.`);
    if (veg && !flower && c.picks > 1) lines.push(`${josa(it.grown, '은', '는')} 한 포기에서 ${c.picks}번까지 딸 수 있어요. 지금까지 ${Math.min(c.picks, e.n || 0)}번 땄어요.`);
    if (flower) lines.push(`꽃을 따도 ${josa(it.grown, '은', '는')} 밭에 남아서 ${leftText(c.again)} 뒤에 또 피어요.`);
    return { stage, veg, flower, lines, c };
  }
  // 자라는 길 (2026-12-31 건의함): 씨앗, 싹, 자라는 중, 다 자람(꽃) 네 걸음과 지금 자리, 다음 걸음까지 얼마나 왔는지를 그린다.
  // 열매나 꽃을 딴 뒤 다시 맺는 중이면 '다시 맺는 중'에서 다 자람까지 간다. 심은 지 며칠째인지도 적는다 (서버가 적은 심은 때)
  function growPath(e, stage, flower) {
    const again = (e.n || 0) > 0;
    const steps = again ? [['🌿', flower ? '새 봉오리' : '다시 맺는 중'], [flower ? '🌸' : '🧺', flower ? '활짝' : '다 자람']]
      : [['🌰', '씨앗'], ['🌱', '싹'], ['🌿', '자라는 중'], [flower ? '🌸' : '🧺', flower ? '활짝' : '다 자람']];
    const at = again ? (stage >= 3 ? 1 : 0) : stage;
    const need = needHours(e), hrs = growHours(e);
    const from = again ? 0 : [0, GROW.sprout, need * 0.5, need][at], to = again ? need : [GROW.sprout, need * 0.5, need, need][at];
    const k = stage >= 3 ? 1 : Math.max(0, Math.min(1, (hrs - from) / Math.max(0.01, to - from)));
    const days = e.t && !again ? Math.floor(Math.max(0, serverNow() - e.t) / 86400000) + 1 : 0;
    return h('div', { class: 'grow-path' },
      h('ol', { class: 'gp-steps', 'aria-label': '자라는 길' }, ...steps.map(([ic, name], i) => h('li', { class: i < at ? 'done' : i === at ? 'now' : '', 'aria-current': i === at ? 'step' : null },
        h('span', { class: 'gp-ic', 'aria-hidden': 'true' }, ic), h('span', { class: 'gp-name' }, name),
        i === at && at < steps.length - 1 ? h('span', { class: 'gp-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(k * 100)}%` })) : null))),
      days ? h('p', { class: 'gp-day' }, `심은 지 ${days}일째예요.`) : null);
  }
  function onPlant(id) {
    const H = v.homeSpace;
    const e = H && H.entry(id);
    if (!e) return;
    const it = HOME_ITEMS[e.k];
    const { stage, veg, flower, lines, c } = plantLines(e);
    if (guest) {
      // 친구 밭: 구경만 한다
      o.openSheet(`${guest.name}네 밭`, h('div', { class: 'talk' },
        h('p', { class: 'result-big' }, it.grown),
        growPath(e, stage, flower),
        ...lines.map((l) => h('p', {}, l)),
        h('p', { class: 'note' }, '친구 밭이에요. 물 주기와 거두기는 밭 주인만 할 수 있어요.'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => o.modal.close() }, '알겠어요'))), 'talk-sheet');
      return;
    }
    const water = stage < 3 && canWater(e);
    const waited = e.w ? Math.max(0, GROW.waterEvery - (serverNow() - e.w) / 3600000) : 0;
    const body = h('div', { class: 'talk' },
      h('p', { class: 'result-big' }, it.grown),
      growPath(e, stage, flower),
      ...lines.map((l) => h('p', {}, l)),
      stage < 3 && !water ? h('p', { class: 'note' }, `물을 주었어요. ${leftText(waited)} 뒤에 또 줄 수 있어요. 물을 주면 ${GROW.water}시간만큼 빨리 자라요.`) : null,
      stage < 3 && water ? h('p', { class: 'note' }, `물을 주면 ${GROW.water}시간만큼 빨리 자라요. 물은 ${GROW.waterEvery}시간에 한 번 줄 수 있어요.`) : null,
      stage === 3 && veg ? h('p', { class: 'note' }, flower
        ? `꽃을 따면 ${it.grown} ${c.yield}${HARVEST[c.crop].unit}가 수확 바구니에 담겨요. 열매 상점에서 팔거나 무역 항구에 온 배의 주문에 보낼 수 있어요.`
        : `거두면 ${it.grown} ${c.yield}${HARVEST[c.crop].unit}가 수확 바구니에 담겨요. 친구들과 나눠 먹거나, 열매 상점에서 팔거나, 무역 항구 주문에 보낼 수 있어요.`) : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => o.modal.close() }, '닫기'),
        water ? h('button', { class: 'btn btn-go', type: 'button', onclick: () => { o.modal.close(); waterPlant(e); } }, '💧 물 주기') : null,
        stage === 3 && veg ? h('button', { class: 'btn btn-go', type: 'button', onclick: () => { o.modal.close(); harvestPlant(e); } }, flower ? '✂️ 꽃 따기' : '🧺 거두기') : null));
    o.openSheet(bedAt(H.layout, e.x, e.z) ? '상자 텃밭' : '우리 밭', body, 'talk-sheet');
  }
  async function waterPlant(e) {
    const H = v.homeSpace;
    if (!canWater(e) || farmBusy) return;
    farmBusy = true;
    try {
      await flush();
      const r = await o.rpc('kids_garden_water', { p_token: o.getToken(), p_id: e.id });
      setServerNow(r.now);
      // 물뿌리개가 기울어 물방울이 떨어지고, 물이 흙에 닿을 때 흙이 젖는다 (home.js gardenFx)
      const wp = H && H.plantWorld(e.id, 0.3);
      const wet = () => {
        popOver(v, wp, '💧', 'gp-drop');
        const cur = H && H.entry(e.id);
        if (cur) H.put({ id: cur.id, k: cur.k, x: cur.x, z: cur.z, r: cur.r || 0, ...growOf(r.plant) });
        o.sfx.splash();
        v.sendHouse({ u: 1 });
      };
      v.say('me', '💧');
      await fxMid(H, 'water', e.id, {}, wet);
      toast(`${HOME_ITEMS[e.k].grown}에 물을 주었어요. ${pickLine(WATER_LINES)}`, 3200);
    } catch (err) {
      if (err.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(err), 2800);
    } finally { farmBusy = false; }
  }
  async function harvestPlant(e) {
    const H = v.homeSpace;
    if (growStage(e) < 3 || farmBusy) return;
    farmBusy = true;
    try {
      await flush();
      const r = await o.rpc('kids_garden_harvest', { p_token: o.getToken(), p_id: e.id });
      setServerNow(r.now);
      const hv = HARVEST[r.crop], cp = CROPS[e.k];
      // 식물이 조금씩 흔들리다 잎이 흩날리고, 거둔 것이 반짝이며 떠오른다. 밭 모양은 뽑히는 때에 바꾼다 (home.js gardenFx)
      const wp = H && H.plantWorld(e.id, 0.3);
      const pull = () => { // 한 번만 (fxMid가 지켜 준다)
        popOver(v, wp, `${hv.icon}`, 'gp-prize');
        popOver(v, wp, `+${r.got}`, 'gp-count');
        for (let i = 0; i < 3; i++) popOver(v, wp, '✨', `gp-spark gp-s${i}`);
        const cur = H && H.entry(e.id);
        if (r.done) { if (H) H.take(e.id); }
        else if (cur) H.put({ id: cur.id, k: cur.k, x: cur.x, z: cur.z, r: cur.r || 0, ...growOf(r.plant) });
        if (st && r.items && H) { st.items = r.items; st.layout = H.layout.map(({ id, k, x, z, r: rr }) => ({ id, k, x, z, r: rr || 0 })); }
        o.sfx.success();
        v.sendHouse({ u: 1 });
      };
      if (o.onCrops) o.onCrops(r.crops);
      v.say('me', hv.kind === 'flower' ? '✂️ 살살…' : '🧺 영차…');
      await fxMid(H, 'harvest', e.id, { crop: r.crop }, pull);
      v.celebrate();
      v.say('me', `${hv.icon} 와, ${hv.name}!`);
      const more = hv.kind === 'flower' ? ` ${leftText(cp.again)} 뒤에 또 피어요.`
        : !r.done ? ` 다시 열리면 ${cp.picks - r.picks}번 더 딸 수 있어요.` : (cp.picks > 1 ? ' 이 포기는 다 땄어요. 새로 심어 봐요.' : '');
      const thanks = Math.random() < 0.35 ? giftLine() : pickLine(hv.kind === 'flower' ? FLOWER_LINES : HARVEST_LINES);
      toast(`${hv.name} ${r.got}${hv.unit}를 수확 바구니에 담았어요!${more} ${thanks}`, 5200);
    } catch (err) {
      if (err.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(err), 2800);
    } finally { farmBusy = false; }
  }
  // 비가 밭에 물을 준다: 대구에 비가 오면 물을 줄 수 있는 식물 모두에 물을 준다 (서버 kids_garden_rain). 받은 식물 수를 돌려준다
  let rainBusy = false;
  async function rainWater() {
    if (rainBusy || !o.features().farm) return 0;
    rainBusy = true;
    try {
      const r = await o.rpc('kids_garden_rain', { p_token: o.getToken() });
      setServerNow(r.now);
      const H = v.homeSpace;
      if (H && v.atHome && !guest && Array.isArray(r.plants)) {
        for (const pl of r.plants) { const cur = H.entry(pl.id); if (cur) H.put({ id: cur.id, k: cur.k, x: cur.x, z: cur.z, r: cur.r || 0, ...growOf(pl) }); }
      }
      return r.n || 0;
    } catch (err) {
      if (err.code === 'SESSION') o.onSessionLost();
      return 0;
    } finally { rainBusy = false; }
  }
  // ---------- 피아노: 의자에 앉으면 건반이 나온다 (js/piano.js) ----------
  let piano = null, pianoScene = 'village';
  let pnBuf = null, pnTimer = null; // 같은 집 친구에게 들려줄 음 (1.2초씩 모아 보낸다)
  function openPianoHere() {
    if (piano && piano.open) return;
    pianoScene = sceneNow() === 'piano' ? 'village' : sceneNow();
    setScene('piano'); // 치는 동안 배경음악을 멈춘다
    piano = openPiano({
      standing: () => !v.sitting,
      onCover: (px) => v.setBottomCover(px),
      onPlay: (m) => queueNote(m),
      onDone: (song) => { v.celebrate(); toast(`🎉 '${song.name}'${josa(song.name, '을', '를').slice(song.name.length)} 끝까지 쳤어요!`, 3000); },
      onClose: () => {
        piano = null;
        v.setBottomCover(0);
        sendNotes();
        setScene(pianoScene);
        if (v.sitting && v.sitting.home) v.standUp();
      },
    });
  }
  function queueNote(m) {
    if (!o.sendPiano || !v.house || !v.houseCompany()) return;
    const now = performance.now();
    if (!pnBuf) { pnBuf = { t0: now, n: [] }; pnTimer = setTimeout(sendNotes, 1200); }
    if (pnBuf.n.length < 32) pnBuf.n.push([m, Math.min(5000, Math.round(now - pnBuf.t0))]);
  }
  function sendNotes() {
    clearTimeout(pnTimer);
    pnTimer = null;
    const b = pnBuf;
    pnBuf = null;
    if (b && b.n.length && v.house) o.sendPiano({ h: v.house, n: b.n, _t: b.t0 });
  }
  // 같은 집에 있는 친구가 친 음을 듣는다 (친구가 친 순서와 간격 그대로, 조금 늦게)
  const pnBubble = new Map(); // 친구 id → 마지막으로 🎵를 띄운 때 (자주 띄우지 않는다)
  function remotePiano(id, p) {
    const r = v.remotes && v.remotes.get(id);
    if (!r || !v.inMyHouse(r) || p.h !== v.house) return;
    const now = performance.now();
    if (!(now - (pnBubble.get(id) || 0) < 6000)) { pnBubble.set(id, now); v.say(id, '🎵'); }
    for (const [m, dt] of p.n) {
      setTimeout(() => { const rel = pianoKey(m, { vel: 0.65 }); setTimeout(rel, 700); }, dt);
    }
  }

  // ---------- 그네 타기: 그네에 앉으면 '힘껏 구르기'로 높이 흔든다 ----------
  let swingUi = null;
  function startSwing(id) {
    if (swingUi) swingUi.stop();
    const H = v.homeSpace;
    const meter = h('i');
    let yay = false, lastSide = 0, lastPush = 0;
    const pump = () => {
      const rd = H && H.ride(id);
      if (!rd || !v.sitting || !v.sitting.swing) return;
      const now = performance.now();
      if (now - lastPush < 180) return; // 너무 빨리 누르면 한 번으로
      lastPush = now;
      H.ride(id, rd.want + 0.13);
      o.sfx.hop();
      if (rd.want >= 0.95 && !yay) { yay = true; v.say('me', '야호!'); }
      v.sendHouse(); // 같은 집 친구 화면의 그네도 그만큼 높이
    };
    const el = h('div', { class: 'swing-bar', role: 'group', 'aria-label': '그네 타기' },
      h('div', { class: 'swing-meter', 'aria-hidden': 'true' }, h('span', {}, '높이'), h('b', {}, meter)),
      h('button', { class: 'btn btn-sun swing-push', type: 'button', 'data-quiet': '', onclick: pump }, '힘껏 구르기!'),
      h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => v.standUp() }, '내리기'));
    document.body.append(el);
    document.body.classList.add('swing-on');
    const onKey = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) pump(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); v.standUp(); }
    };
    window.addEventListener('keydown', onKey, true);
    const tick = setInterval(() => {
      if (!v.sitting || !v.sitting.swing || v.sitting.swing.id !== id) { stop(); return; }
      const rd = H.ride(id);
      if (!rd) return;
      meter.style.width = `${Math.round(Math.min(1, rd.amp) * 100)}%`;
      // 높이 흔들리면 가운데를 지날 때마다 바람 소리
      const side = Math.sign(Math.sin(rd.phase));
      if (side !== lastSide && lastSide !== 0 && rd.amp > 0.5) o.sfx.whoosh();
      lastSide = side;
    }, 50);
    function stop() {
      clearInterval(tick);
      window.removeEventListener('keydown', onKey, true);
      el.remove();
      document.body.classList.remove('swing-on');
      if (swingUi && swingUi.el === el) swingUi = null;
    }
    swingUi = { el, stop };
    toast("그네에 앉았어요! '힘껏 구르기'를 누를수록 높이 올라가요.", 2600);
  }

  // 미끄럼틀 소리: 미끄러지기 시작하면 쉬익, 내려서면 통
  function onSlide(k) {
    if (k === 'go') o.sfx.whoosh();
    else if (k === 'done') o.sfx.jump();
  }

  // 책장: 하나님 나라 이야기 다시 읽기 (2026-12-16 아이 건의 "책장에서 책을 꺼내 읽고 싶어요", 목사님이 이것만 넣자고 정함).
  // 필사 도서관과 같은 kids_copy_week로 지금까지 올라온 이야기를 읽기만 한다 (열매, 필사, 친구 글은 없다)
  async function openBookshelf() {
    o.sfx.tap();
    o.openSheet('📚 우리 집 책장', h('div', { class: 'mem copy' }, h('p', { class: 'empty-big' }, '책을 꺼내고 있어요…')));
    const open = () => !document.getElementById('modal').hidden;
    const dateText = (ws) => { const d = new Date(ws + 'T00:00:00'); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
    async function show(week) {
      let d;
      try { d = await o.rpc('kids_copy_week', { p_token: o.getToken(), p_week: week || null }); } catch (e) {
        if (e.code === 'SESSION') { o.modal.close(); o.onSessionLost(); return; }
        if (open()) o.modal.setBody(h('div', { class: 'mem' }, h('p', { class: 'empty-big' }, o.message(e))));
        return;
      }
      if (!open()) return;
      const w = d.week;
      if (!w) {
        o.modal.setBody(h('div', { class: 'mem' }, h('p', { class: 'empty-big' }, '아직 책장에 꽂힌 이야기가 없어요.'),
          h('p', {}, '필사 도서관에 하나님 나라 이야기가 올라오면 여기서도 다시 읽을 수 있어요.')));
        return;
      }
      const story = isStory(w.passage);
      o.modal.setBody(h('div', { class: 'mem copy' },
        h('p', { class: 'copy-intro' }, TD_ON ? '2026년에 필사하며 읽은 하나님 나라 이야기를 책장에서 다시 꺼내 읽어요.' : '필사 도서관에서 읽은 하나님 나라 이야기를 책장에서 다시 꺼내 읽어요.'),
        h('div', { class: 'day-nav' },
          h('button', { class: 'btn btn-plain', type: 'button', disabled: !d.prev, onclick: () => show(d.prev) }, icon('back'), '이전'),
          h('span', { class: 'day-now' }, w.is_current ? '이번 주' : `${dateText(w.week_start)} 주`),
          h('button', { class: 'btn btn-plain next', type: 'button', disabled: !d.next, onclick: () => show(d.next) }, '다음', icon('back'))),
        story
          ? h('article', { class: 'verse-card story-card' },
            h('div', { class: 'verse-tags' }, h('span', { class: 'tag' }, '하나님 나라 이야기')),
            h('h3', { class: 'story-title' }, w.theme),
            h('p', { class: 'qt-ref' }, `성경 ${w.ref}`),
            w.intro ? h('p', { class: 'copy-intro' }, w.intro) : null,
            passageBlock(w.passage),
            h('p', { class: 'verse-ver' }, '진숲 어린이 마을 · 하나님 나라 이야기'))
          : h('div', { class: 'empty' }, h('p', { class: 'empty-big' }, '이 주에는 이야기 대신 성경 말씀을 따라 썼어요.'),
            h('p', {}, "'이전'이나 '다음'을 눌러 다른 이야기를 꺼내 봐요."))));
    }
    show(null);
  }

  // 꾸미기 아닐 때 물건을 누르면 (작은 재미)
  function onHomeItem(id) {
    const e = v.homeSpace && v.homeSpace.entry(id);
    if (!e) return;
    const CI = HOME_ITEMS[e.k]; // 직업 작품이면 만든 친구 이름을 알려 준다
    if (CI && CI.craft) { const who = ((guest ? guest.crafts : st && st.crafts) || {})[e.k] || []; if (who.length) toast(`🧰 ${CI.name} · 만든 이: ${[...new Set(who)].join(', ')}`, 2600); }
    if (e.k === 'h_piano') openPianoHere();
    else if (e.k === 'y_fountain') { o.sfx.splash(); v.say('me', '시원해!'); }
    else if (e.k === 'y_swing' && v.sitting && v.sitting.swing) startSwing(id);
    else if (e.k === 'y_slide') { if (!v.sliding) { o.sfx.jump(); v.jump(); v.say('me', '야호!'); } } // 탈 때는 world가 사다리부터 태운다
    else if (e.k === 'y_swing') { o.sfx.jump(); v.jump(); v.say('me', '야호!'); }
    else if (e.k === 'h_bed' || e.k === 'h_bunk') v.say('me', '포근해~');
    else if (e.k === 'h_shelf') openBookshelf();
    else if (['h_fridge', 'h_sink', 'h_tv', 'h_lamp', 'y_lamp', 'h_globe', 'h_washbasin', 'h_toilet', 'h_bathtub', 'h_shower', 'h_laundry'].includes(e.k)) {
      const r = v.homeSpace.poke(id);
      if (r === 'fridge') { o.sfx.open(); v.say('me', '시원해!'); setTimeout(() => o.sfx.close(), 2500); }
      else if (r === 'sink') { o.sfx.splash(); v.say('me', '손을 깨끗이 씻어요!'); }
      else if (r === 'basin') { o.sfx.splash(); v.say('me', '어푸어푸, 세수 끝!'); }
      else if (r === 'flush') { o.sfx.splash(); setTimeout(() => o.sfx.whoosh(), 350); v.say('me', '쏴아아~'); }
      else if (r === 'tub') { o.sfx.blub(); setTimeout(() => o.sfx.blub(), 500); v.say('me', v.sitting && v.sitting.home ? '보글보글, 따뜻해~' : '꽥꽥! 고무 오리야 안녕!'); }
      else if (r === 'shower') { o.sfx.splash(); v.say('me', '샤워 쏴아~'); }
      else if (r === 'laundry') { o.sfx.whoosh(); v.say('me', '빨래가 빙글빙글!'); }
      else if (r === 'tv-on') { o.sfx.tap(); v.say('me', '구름이 흘러가요~'); }
      else if (r === 'tv-off') o.sfx.tap();
      else if (r === 'lamp-on') { o.sfx.tap(); v.say('me', '불이 환하게 켜졌어요!'); v.sendHouse(); } // 같은 집 친구 화면에서도 (2026-12-16)
      else if (r === 'lamp-off') { o.sfx.tap(); v.say('me', '딸깍, 불을 껐어요.'); v.sendHouse(); }
      else if (r === 'globe') { o.sfx.whoosh(); v.say('me', '빙글빙글!'); }
    }
    else if (e.k === 'h_clock') {
      const d = new Date(), hh = d.getHours();
      o.sfx.ding();
      v.say('me', `지금은 ${hh < 12 ? '오전' : '오후'} ${(hh % 12) || 12}시 ${d.getMinutes()}분!`);
    }
    else if (e.k === 'h_fishtank') { o.sfx.blub(); v.say('me', '물고기야 안녕!'); }
    else if (e.k === 'h_fireplace') v.say('me', '따뜻해~');
    else if (e.k === 'h_towel') v.say('me', '보송보송!');
    else if (HOME_ITEMS[e.k] && HOME_ITEMS[e.k].market) v.say('me', { h_f_rose: '장미 향기가 좋아요!', h_f_sun: '해바라기가 활짝 웃어요!', h_f_tulip: '튤립이 참 예뻐요!', h_f_cosmos: '가을 들판 같아요!', h_c_lav: '라벤더 향이 솔솔~', h_c_card: '꽃잎이 아직도 고와요!', h_c_basket: '무엇을 담아 볼까?', h_c_wreath: '동글동글 수국 리스!' }[e.k] || '정말 예뻐요!'); // 장터에서 산 것
    else if (e.k === 'h_oven') v.say('me', '따끈따끈!');
    else if (e.k === 'y_birdhouse') o.sfx.tweet();
    else if (e.k === 'y_gbed') openBedInfo(e);
    else if (e.k === 'y_mailbox') {
      v.say('me', '편지 왔나?');
      if (!guest && o.openMail) setTimeout(() => o.openMail(), 600); // 우리 집 우체통은 쪽지함
    }
  }

  // ---------- 집 넓히기 공사: 공사 터 팻말이나 꾸미기 판의 '집 넓히기'에서 ----------
  const buildPrice = (id) => (st && st.build && Number.isFinite(st.build[id]) ? st.build[id] : SPACES[id].price);
  const buildBase = (id) => (st && st.build_base && Number.isFinite(st.build_base[id]) ? st.build_base[id] : SPACES[id].price);
  function openBuild(fromEdit = false) {
    if (guest) { toast(`${guest.name}네 집 공사 터예요. 집 넓히기는 우리 집에서 할 수 있어요.`, 2800); return; }
    if (!st || !v.homeSpace) return;
    if (!expandOn()) { toast('집 넓히기는 곧 열려요!', 2400); return; }
    const H = v.homeSpace;
    const fruits = o.getFruits ? o.getFruits() : null;
    const ids = [...BUILD_IDS, ...(upFeat() ? ['up'] : [])]; // 2층 방은 맨 끝에
    const isBuilt = (id) => (id === 'up' ? !!H.upOn : H.rooms.includes(id));
    const left = ids.filter((id) => !isBuilt(id));
    const rows = ids.map((id) => {
      const sp = SPACES[id], built = isBuilt(id), price = buildPrice(id), base = buildBase(id);
      return h('div', { class: 'shop-item build-row' + (built ? ' built' : '') },
        h('div', { class: 'build-ic', 'aria-hidden': 'true' }, sp.icon),
        h('div', {}, h('b', {}, sp.name), h('p', {}, sp.desc),
          !built && price < base ? h('p', { class: 'build-sale' }, `할인해서 열매 ${price}개 (원래 ${base}개)`) : null),
        h('div', { class: 'acts' }, built
          ? h('span', { class: 'build-done' }, '지었어요 ✓')
          : h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => askBuild(id, fromEdit) }, `🍎 ${price}개로 짓기`)));
    });
    o.openSheet('집 넓히기 공사', h('div', { class: 'talk shop build' },
      fruits != null ? h('p', { class: 'shop-fruit' }, `내 열매 🍎 ${fruits}개`) : null,
      h('p', {}, left.length ? (BUILD_IDS.includes('bath') ? '거실, 주방, 방, 화장실을 하나씩 지어서 집을 넓혀요. 화장실 말고 다른 방을 처음 지으면 복도와 현관이 함께 생겨요.' : '거실, 주방, 방을 하나씩 지어서 집을 넓혀요. 처음 방을 지으면 복도와 현관이 함께 생겨요.') : '집을 다 넓혔어요! 방마다 꾸미기를 즐겨 봐요.'),
      h('div', { class: 'shop-list' }, rows),
      h('p', { class: 'note' }, `방마다 자리가 정해져 있어요. 거실은 내 방 옆, 주방은 복도 건너편, 방 2와 방 3은 뒤쪽이에요. 방마다 복도로 나가는 문이 있어요.${BUILD_IDS.includes('bath') ? ' 화장실은 내 방 뒤에 생기고 내 방에서 들어가요.' : ''}${ids.includes('up') ? ' 2층 방은 내 방 위에 생기고, 집 동쪽 바깥 나무 계단으로 올라가요.' : ''} 공사비는 열매로 내고, 한 번 지은 방은 그대로 남아요.`)), 'talk-sheet');
  }
  function askBuild(id, fromEdit) {
    const sp = SPACES[id], price = buildPrice(id);
    const fruits = o.getFruits ? o.getFruits() : null;
    if (fruits != null && fruits < price) { toast(`열매가 ${price - fruits}개 더 있어야 ${josa(sp.name, '을', '를')} 지을 수 있어요. 말씀 활동으로 열매를 모아요!`, 3600); return; }
    o.openSheet('집 넓히기 공사', h('div', { class: 'talk' },
      h('p', { class: 'result-big' }, `${sp.icon} ${sp.name}`),
      h('p', {}, `열매 ${price}개로 ${josa(sp.name, '을', '를')} 지을까요?`),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => openBuild(fromEdit) }, '아니요'),
        h('button', { class: 'btn btn-go', type: 'button', onclick: () => doBuild(id, fromEdit) }, '네, 지어요!'))), 'talk-sheet');
  }
  async function doBuild(id, fromEdit) {
    if (building || !v.homeSpace) return;
    building = true;
    let r;
    try {
      await flush();
      r = await o.rpc('kids_home_build', { p_token: o.getToken(), p_space: id });
    } catch (e) {
      building = false;
      if (e.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(e), 3000);
      return;
    }
    o.modal.close();
    if (Number.isFinite(r.fruits)) o.setFruits(r.fruits);
    st.up = hasUp(r.rooms);
    st.rooms = cleanRooms(r.rooms);
    if (editing) stopEdit();
    if (v.sitting) v.standUp();
    const H = v.homeSpace;
    const rect = id === 'up' ? { ...UP, y: UP_Y } : { ...PLAN[id] };
    const cy = rect.y || 0;
    const cx = (rect.x0 + rect.x1) / 2, cz = (rect.z0 + rect.z1) / 2;
    let applied = false, off = [];
    const apply = () => {
      if (applied) return;
      applied = true;
      H.upOn = !!st.up;
      H.setPlan(st.rooms, st.style || {});
      off = tidyLayout();
      v.sendHouse({ u: 1 }); // 우리 집에 놀러 온 친구 화면에도 새 방이
    };
    const far = innerWidth < innerHeight ? 1.9 : 1; // 세로 화면은 멀리서 방 전체가 들어오게
    const ctrl = {
      cam: { look: new THREE.Vector3(HOME_O.x + cx, cy + 0.6, HOME_O.z + cz + 0.2), pos: new THREE.Vector3(HOME_O.x + cx, cy + 0.6 + 9.9 * far, HOME_O.z + cz + 0.2 + 13.3 * far) },
      camSpeed: 2.4,
      onTap: () => {},
      update: () => {},
      stop: () => { H.endFx(); apply(); building = false; v.fadeFocus = null; document.body.classList.remove('home-building'); }, // 공사 장면 중에 다른 놀이로 바뀌어도 방은 지어 둔다
    };
    v.enterGame(ctrl);
    v.fadeFocus = new THREE.Vector3(HOME_O.x + cx, cy, HOME_O.z + cz); // 뒷줄 방이면 앞방 벽을 흐리게
    document.body.classList.add('home-building');
    o.sfx.pop();
    H.buildFx(rect, {
      onHit: () => o.sfx.hammer(),
      onMid: () => { apply(); o.sfx.success(); confetti(); v.celebrate(); },
      onEnd: () => {
        building = false;
        v.fadeFocus = null;
        document.body.classList.remove('home-building');
        if (v.game === ctrl) v.exitGame();
        const sp = SPACES[id];
        const more = id === 'kitchen' ? ' 주방 조리대를 누르면 요리할 수 있어요.' : id === 'bath' ? ' 내 방 뒤쪽 문으로 들어가요. 열매 상점에서 변기, 세면대, 욕조를 사서 놓아 봐요.' : id === 'up' ? ' 집 동쪽 바깥 나무 계단을 누르면 2층으로 올라가요.' : '';
        const moved = off.length ? ` 새로 난 ${id === 'up' ? '계단' : '문'} 자리에 있던 물건 ${off.length}개는 가방에 넣어 두었어요.` : '';
        toast(fromEdit ? `${josa(sp.name, '이', '가')} 생겼어요! 새 가구를 놓아 봐요.${more}${moved}` : `${josa(sp.name, '이', '가')} 생겼어요! '집 꾸미기'에서 ${josa(sp.name, '을', '를')} 꾸며 봐요.${more}${moved}`, 4600);
        if (fromEdit) startEdit(id);
      },
    });
  }

  // ---------- 벽지와 바닥: 방마다 고른다 (열매는 들지 않는다) ----------
  let styleTimer = null, styleBusy = false;
  function openStyle(space) {
    const H = v.homeSpace;
    if (!H || guest || !spaceById(space)) return;
    const cur = styleOf(H.style, space);
    const sw = (kind, key, def) => {
      const on = (kind === 'w' ? cur.w : cur.f) === key;
      const bg = def.pat === 'stripe' ? `repeating-linear-gradient(90deg, ${def.c} 0 8px, ${def.c2} 8px 16px)`
        : def.pat === 'dots' ? `radial-gradient(${def.c2} 3px, transparent 4px) 0 0 / 14px 14px, ${def.c}`
          : def.pat === 'check' ? `conic-gradient(${def.c2} 25%, ${def.c} 0 50%, ${def.c2} 0 75%, ${def.c} 0) 0 0 / 18px 18px`
            : def.pat === 'plank' ? `repeating-linear-gradient(90deg, ${def.c} 0 14px, ${def.c2} 14px 16px)` : def.c;
      return h('button', {
        class: 'style-sw' + (on ? ' on' : ''), type: 'button', 'aria-pressed': String(on),
        onclick: () => { pickStyle(space, kind, key); openStyle(space); },
      }, h('i', { style: `background:${bg}` }), h('span', {}, def.name));
    };
    o.openSheet(`${tabName(space)} 벽지·바닥`, h('div', { class: 'talk home-style' },
      h('h3', {}, '벽지'), h('div', { class: 'style-row' }, Object.entries(WALLS).map(([k, d]) => sw('w', k, d))),
      h('h3', {}, '바닥'), h('div', { class: 'style-row' }, Object.entries(FLOORS).map(([k, d]) => sw('f', k, d))),
      h('p', { class: 'note' }, '누르면 바로 바뀌어요. 벽지와 바닥은 열매 없이 몇 번이든 바꿀 수 있어요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => o.modal.close() }, '다 골랐어요'))), 'talk-sheet style-sheet');
  }
  function pickStyle(space, kind, key) {
    const H = v.homeSpace;
    if (!H) return;
    const cur = styleOf(H.style, space);
    H.style[space] = { ...cur, [kind]: key };
    H.buildHouse();
    o.sfx.tick();
    clearTimeout(styleTimer);
    styleTimer = setTimeout(() => saveStyle(space), 500);
  }
  async function saveStyle(space) {
    const H = v.homeSpace;
    if (!H || guest) return;
    if (styleBusy) { styleTimer = setTimeout(() => saveStyle(space), 300); return; }
    styleBusy = true;
    const want = styleOf(H.style, space);
    try {
      const r = await o.rpc('kids_home_style', { p_token: o.getToken(), p_space: space, p_wall: want.w, p_floor: want.f });
      if (st) st.style = r.style || st.style;
      v.sendHouse({ u: 1 });
    } catch (e) {
      if (e.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(e), 3000);
      if (st && v.homeSpace) v.homeSpace.setPlan(v.homeSpace.rooms, st.style || {}); // 서버에 있는 대로
    } finally { styleBusy = false; }
  }

  // ---------- 집 모양: 마당에서 본 우리 집 모양과 지붕 색 (오두막·벽돌집은 누구나, 나머지는 열매로 산다) ----------
  const lookPanel = h('div', { class: 'look-panel', hidden: true });
  document.body.append(lookPanel);
  let looking = null; // { ctrl, saved: 서버에 있는 모양, cur: 지금 보이는 모양 }
  let lookTimer = null, lookBusy = false, houseBuying = false;
  const ownsHouse = (s) => isFreeHouse(s) || !!(st && Array.isArray(st.houses) && st.houses.includes(s));
  const housePrice = (s) => salePrice(HOUSE_STYLES[s].price, st && st.sale);
  // 집 전체가 앞에서 보이는 자리: 집 너비가 화면에 다 들어오고, 아래쪽 고르기 판에 가리지 않는 위쪽 빈 곳 가운데에 집이 오게
  function lookCam() {
    const H = v.homeSpace, cam = v.camera;
    const rs = H.rects || spaces();
    const x0 = Math.min(...rs.map((r) => r.x0)), x1 = Math.max(...rs.map((r) => r.x1));
    const halfV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), halfH = halfV * cam.aspect;
    const p = lookPanel.hidden ? 0.4 : Math.min(0.62, lookPanel.getBoundingClientRect().height / innerHeight); // 판이 가리는 몫
    const el = 0.4, yaw = 0.1;
    // 세로 화면에서는 긴 집 전체 대신 가운데 18칸 너비만 (너무 작아지지 않게. 끌어서 돌려 볼 수 있다)
    const span = Math.min(x1 - x0 + 6, cam.aspect < 1 ? 18 : 99);
    const dist = Math.max(span / 2 / halfH + 3.2, 6.5 / ((1 - p) * halfV), 12); // 앞벽이 가운데보다 3.2쯤 가깝다
    const C = new THREE.Vector3(HOME_O.x + (x0 + x1) / 2, 2.2, HOME_O.z - 7);
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)); // 집에서 카메라 쪽
    const up = new THREE.Vector3(-Math.sin(yaw) * Math.sin(el), Math.cos(el), -Math.cos(yaw) * Math.sin(el)); // 화면 위쪽
    const look = C.addScaledVector(up, -dist * halfV * p);
    // 멀리서 보면 내 집 섬 안개를 그만큼 뒤로 (끝나면 되돌린다)
    const fog = H.scene.fog;
    if (!H.lookFog) H.lookFog = { near: fog.near, far: fog.far };
    fog.near = Math.max(H.lookFog.near, dist + 12);
    fog.far = Math.max(H.lookFog.far, dist + 80);
    return { look, pos: look.clone().addScaledVector(dir, dist) };
  }
  function lookFogBack() {
    const H = v.homeSpace;
    if (!H || !H.lookFog) return;
    H.scene.fog.near = H.lookFog.near;
    H.scene.fog.far = H.lookFog.far;
    H.lookFog = null;
  }
  addEventListener('resize', () => { if (looking && v.homeSpace) looking.ctrl.cam = lookCam(); });
  function openLook() {
    if (guest) { toast(`${guest.name}네 집이에요. 집 모양은 우리 집에서 바꿀 수 있어요.`, 2600); return; }
    if (!st || !v.homeSpace || !v.atHome) return;
    if (!housesOn()) { toast('집 모양 고르기는 곧 열려요!', 2400); return; }
    if (looking || building) return;
    if (editing) stopEdit();
    if (piano) piano.close();
    if (swingUi) swingUi.stop();
    o.modal.close();
    const saved = lookOf(st.look);
    const ctrl = { cam: null, camSpeed: 2.4, onTap: () => {}, update: () => {}, stop: () => endLook(false) };
    looking = { ctrl, saved, cur: { ...saved } };
    document.body.classList.add('home-looking');
    drawLook();
    lookPanel.hidden = false;
    ctrl.cam = lookCam(); // 판 높이를 안 뒤에
    v.homeSpace.forceShell = true; // 고르는 동안은 늘 지붕과 앞벽을 덮어 둔다
    v.enterGame(ctrl);
    o.sfx.pop();
  }
  // 다 골랐을 때: 산 모양이면 저장하고, 미리 보기만 한 모양이면 원래대로
  function endLook(leaveGame = true) {
    const L = looking;
    if (!L) return;
    looking = null;
    clearTimeout(lookTimer);
    lookPanel.hidden = true;
    document.body.classList.remove('home-looking');
    const H = v.homeSpace;
    if (H) H.forceShell = false;
    lookFogBack();
    if (ownsHouse(L.cur.s)) saveLook(L.cur);
    else {
      if (H && v.atHome && !guest) H.setLook(lookOf(st && st.look), v.homeAutoRoof);
      toast(`${josa(HOUSE_STYLES[L.cur.s].name, '은', '는')} 미리 보기만 해서 원래 모양으로 돌아왔어요.`, 2800);
    }
    if (leaveGame && v.game === L.ctrl) v.exitGame();
  }
  function pickLook(patch) {
    const L = looking;
    if (!L || !v.homeSpace) return;
    L.cur = lookOf({ ...L.cur, ...patch });
    v.homeSpace.setLook(L.cur, v.homeAutoRoof);
    o.sfx.tick();
    drawLook();
    clearTimeout(lookTimer);
    const want = L.cur;
    if (ownsHouse(want.s)) lookTimer = setTimeout(() => saveLook(want), 500);
  }
  async function saveLook(want) {
    if (!st || guest) return;
    const now = lookOf(st.look);
    if (want.s === now.s && want.c === now.c) return;
    if (lookBusy) { lookTimer = setTimeout(() => saveLook(want), 300); return; }
    lookBusy = true;
    try {
      const r = await o.rpc('kids_home_look', { p_token: o.getToken(), p_style: want.s, p_roof: want.c });
      if (!st) return;
      st.look = r.look || st.look;
      if (Array.isArray(r.houses)) st.houses = r.houses;
      if (looking) looking.saved = lookOf(st.look);
      v.setHomeLook(st.look); // 마을의 우리 집도
      if (v.atHome && !guest) v.sendHouse({ u: 1 }); // 놀러 온 친구 화면도 새 모양으로
      if (looking) drawLook();
    } catch (e) {
      if (e.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(e), 3000);
      const back = lookOf(st && st.look);
      if (looking) looking.cur = back;
      if (v.homeSpace && v.atHome && !guest) v.homeSpace.setLook(back, v.homeAutoRoof);
      if (looking) drawLook();
    } finally { lookBusy = false; }
  }
  function askHouse(s) {
    const d = HOUSE_STYLES[s], price = housePrice(s);
    const fruits = o.getFruits ? o.getFruits() : null;
    if (fruits != null && fruits < price) { toast(`열매가 ${price - fruits}개 더 있어야 ${josa(d.name, '을', '를')} 살 수 있어요. 말씀 활동으로 열매를 모아요!`, 3600); return; }
    o.openSheet('집 모양 사기', h('div', { class: 'talk' },
      h('p', { class: 'result-big' }, `🏡 ${d.name}`),
      h('p', {}, `열매 ${price}개로 ${josa(d.name, '을', '를')} 살까요? 한 번 사면 계속 내 것이라, 언제든 이 모양으로 바꿀 수 있어요.`),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => o.modal.close() }, '아니요'),
        h('button', { class: 'btn btn-go', type: 'button', onclick: () => buyHouse(s) }, '네, 살래요!'))), 'talk-sheet');
  }
  async function buyHouse(s) {
    if (houseBuying) return;
    houseBuying = true;
    let r;
    try { r = await o.rpc('kids_shop_buy', { p_token: o.getToken(), p_item: houseItem(s), p_n: 1 }); } catch (e) {
      houseBuying = false;
      if (e.code === 'SESSION') { o.onSessionLost(); return; }
      toast(o.message(e), 3000);
      return;
    }
    houseBuying = false;
    o.modal.close();
    if (Number.isFinite(r.fruits)) o.setFruits(r.fruits);
    if (o.onShopData) o.onShopData(r);
    if (st) st.houses = HOUSE_IDS.filter((k) => ((r.items || {})[houseItem(k)] || 0) > 0);
    o.sfx.success();
    confetti();
    const name = HOUSE_STYLES[s].name;
    if (looking && looking.cur.s === s) {
      clearTimeout(lookTimer);
      saveLook(looking.cur);
      drawLook();
      toast(`${josa(name, '이', '가')} 우리 집 모양이 됐어요!`, 3000);
    } else toast(`${josa(name, '을', '를')} 샀어요! 집 모양 고르기에서 언제든 바꿀 수 있어요.`, 3200);
  }
  function drawLook() {
    const L = looking;
    if (!L) return;
    const cur = L.cur, d = HOUSE_STYLES[cur.s], own = ownsHouse(cur.s);
    const cards = HOUSE_IDS.map((s) => {
      const it = HOUSE_STYLES[s], mine = ownsHouse(s), on = cur.s === s, img = houseThumb(s);
      const tag = L.saved.s === s ? '우리 집' : mine ? (isFreeHouse(s) ? '누구나' : '내 것') : `🍎 ${housePrice(s)}`;
      return h('button', { class: 'look-card' + (on ? ' on' : '') + (mine ? '' : ' lock'), type: 'button', 'aria-pressed': String(on), onclick: () => pickLook({ s }) },
        img ? h('img', { src: img, alt: '' }) : h('span', { class: 'he-noimg' }, '🏠'), h('b', {}, it.name), h('small', {}, tag));
    });
    const sws = Object.entries(ROOF_COLORS).map(([k, rc]) => {
      const on = cur.c === k, c = rc.c || v.homeAutoRoof || d.roof;
      return h('button', { class: 'look-sw' + (on ? ' on' : ''), type: 'button', 'aria-pressed': String(on), onclick: () => pickLook({ c: k }) },
        h('i', { style: `background:${c}` }, k === 'auto' ? '👕' : ''), h('span', {}, rc.name));
    });
    const p = housePrice(cur.s);
    const info = own ? h('p', { class: 'he-hint' }, `${d.desc} 누르면 바로 바뀌어요. 지붕 색은 열매 없이 몇 번이든 바꿀 수 있어요.`)
      : h('div', { class: 'look-buy' }, h('p', {}, `${d.desc} 지금은 미리 보는 중이에요.`),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => askHouse(cur.s) }, p < d.price ? h('s', { class: 'was' }, String(d.price)) : null, `🍎 ${p}개로 사기`));
    lookPanel.replaceChildren(h('div', { class: 'he-panel' },
      h('div', { class: 'he-top' }, h('b', { class: 'look-title' }, '🏡 집 모양 고르기'),
        h('div', { class: 'he-btns' }, h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => endLook() }, '다 했어요'))),
      h('div', { class: 'look-cards' }, cards), info,
      h('div', { class: 'look-roof' }, h('b', {}, '지붕 색'), h('div', { class: 'look-sws' }, sws))));
  }

  // 상점에서 산 뒤 (가진 수가 바뀌었다)
  function onShopChanged(items) {
    if (!st) return;
    const next = {};
    for (const id of HOME_IDS) if (items && items[id] > 0) next[id] = items[id];
    st.items = next;
    if (items) st.houses = HOUSE_IDS.filter((k) => (items[houseItem(k)] || 0) > 0);
    if (editing) drawList();
    if (looking) drawLook();
  }

  // 로그인 화면으로 돌아갈 때: 저장하지 않고 바로 마을로 돌려 둔다
  function reset() {
    clearTimeout(saveTimer);
    dirty = false;
    if (editing) { editing = false; cancelMode(); if (v.mode === 'game') v.exitGame(); }
    if (v.atHome) v.exitHome();
    document.body.classList.remove('at-home', 'home-editing');
    panel.hidden = true;
    bar.hidden = true;
    st = null;
    guest = null;
    building = false;
    clearTimeout(styleTimer);
    clearTimeout(lookTimer);
    looking = null;
    lookFogBack();
    lookPanel.hidden = true;
    document.body.classList.remove('home-looking');
  }

  return {
    enter, exit, reset, onPlant, onHomeItem, reloadFrame: () => { if (v.atHome) loadFrame(guest ? guest.id : null); }, onSlide, onShopChanged, startEdit, stopEdit, visit, refreshGuest, openInvite, remotePiano, openBuild, openLook, ownerLeft, openLock,
    onRestPet, rainWater, onTableDish,
    // 데리고 다니는 동물이 바뀌었을 때 (새로 산 동물도 우리 집 동물에 더한다)
    refreshRest(items) { if (Array.isArray(items)) ownedPets = [...new Set([...ownedPets, ...items])]; refreshRest(); },
    get editing() { return editing; },
    get guest() { return guest; },
    get looking() { return !!looking; },
    redrawBar() { if (!bar.hidden) drawBar(); },
    onDoor(id) {
      if (id === 'home-exit') { exit(); return true; }
      if (id === 'home-build') { openBuild(false); return true; }
      if (id === 'home-up' || id === 'home-down') { v.walkStairs(); return true; } // 2층 집 계단
      if (id === 'home-cook') {
        if (guest) { toast(`${guest.name}네 주방이에요. 요리는 우리 집 주방이나 마을 숲속 부엌에서 해요.`, 2800); return true; }
        if (o.openCook) o.openCook();
        return true;
      }
      if (id === 'home-closet') {
        if (guest) { toast(`${guest.name}네 옷장이에요. 옷은 우리 집 옷장에서 갈아입어요.`, 2600); return true; }
        o.openMaker(false);
        return true;
      }
      return false;
    },
  };
}
