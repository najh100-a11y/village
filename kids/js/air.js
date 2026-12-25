// 진숲 어린이 마을 — 진숲 비행장: 격납고(빌려 타기, 사기, 내 비행기, 색 바꾸기)와 관제탑(고리 코스 기록판, 배지) (2026-12-08)
// 값과 규칙은 모두 서버(sql/2026-12-08-air.sql)가 정한다: 빌리는 값과 시간, 비행기 값, 놀이 마당이 열렸는지, 기록이 맞는지.
// 빌려 타면 정해진 시간만큼 날고, 산 비행기는 언제든 공짜로 마음껏 난다. 낸 열매 가운데 세금은 마을 살림에, 나머지는 진숲 비행장 통장에 들어간다.
// 나는 것은 flight.js가 한다. 여기서는 타기 전과 내린 뒤를 맡는다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message, store } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { PLANES, PLANE_IDS, PLANE_COLORS, BADGES, BADGE_IDS, RENT } from './air-data.js';
import { fmtRing } from './flight.js';

const GOOD_AT = { trainer: '처음 배우기', glider: '상승 기류 타기', biplane: '곡예비행 · 연기', seaplane: '바다에 내리기' };
const VERSE = {
  eagle: ['오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리의 날개치며 올라감 같을 것이요 달음박질하여도 곤비치 아니하겠고 걸어가도 피곤치 아니하리로다', '이사야 40장 31절'],
  dawn: ['내가 새벽 날개를 치며 바다 끝에 가서 거할찌라도 곧 거기서도 주의 손이 나를 인도하시며 주의 오른손이 나를 붙드시리이다', '시편 139편 9~10절'],
};
const verse = (k) => h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${VERSE[k][0]}"`), h('cite', {}, VERSE[k][1]));
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const minSec = (s) => { s = Math.max(0, Math.round(s)); return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}`; };

// 비행기 옆모습 (색 고를 때 보여 준다). 기수가 오른쪽
export function planeSvg(kind, color, size = 120) {
  const C = PLANE_COLORS[color] || PLANE_COLORS[0], b = C.body, t = C.trim;
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, a) => { const e = document.createElementNS(ns, tag); for (const [k, val] of Object.entries(a)) e.setAttribute(k, val); return e; };
  const svg = el('svg', { viewBox: '0 0 120 60', width: size, height: size / 2, class: 'ar-pic', 'aria-hidden': 'true' });
  const add = (...xs) => xs.forEach((x) => svg.append(x));
  // 몸통, 꼬리
  add(el('path', { d: 'M14 30 Q14 23 28 23 L88 22 Q104 23 106 30 Q104 37 88 37 L28 36 Q14 36 14 30Z', fill: b, stroke: '#3B3B42', 'stroke-width': 1.2 }),
    el('path', { d: 'M16 29 L10 10 L22 10 L30 24Z', fill: b, stroke: '#3B3B42', 'stroke-width': 1.2 }),
    el('rect', { x: 26, y: 28, width: 70, height: 3.4, fill: t }),
    el('path', { d: 'M72 23 Q76 15 86 16 L90 23Z', fill: '#BFE3F5', stroke: '#3B3B42', 'stroke-width': 1 }));
  if (kind === 'biplane') add(el('rect', { x: 52, y: 12, width: 34, height: 4, rx: 2, fill: t, stroke: '#3B3B42', 'stroke-width': 1 }), el('rect', { x: 50, y: 34, width: 36, height: 4, rx: 2, fill: t, stroke: '#3B3B42', 'stroke-width': 1 }),
    el('line', { x1: 58, y1: 16, x2: 56, y2: 34, stroke: '#3B3B42', 'stroke-width': 1.4 }), el('line', { x1: 80, y1: 16, x2: 79, y2: 34, stroke: '#3B3B42', 'stroke-width': 1.4 }));
  else if (kind === 'glider') add(el('rect', { x: 40, y: 20, width: 56, height: 3.6, rx: 1.8, fill: t, stroke: '#3B3B42', 'stroke-width': 1 }));
  else add(el('rect', { x: 50, y: 18.5, width: 38, height: 4.2, rx: 2, fill: t, stroke: '#3B3B42', 'stroke-width': 1 }));
  // 바퀴, 플로트, 프로펠러
  if (kind === 'seaplane') add(el('line', { x1: 52, y1: 36, x2: 50, y2: 47, stroke: '#3B3B42', 'stroke-width': 1.6 }), el('line', { x1: 84, y1: 36, x2: 86, y2: 47, stroke: '#3B3B42', 'stroke-width': 1.6 }),
    el('path', { d: 'M36 47 L98 47 Q106 48 104 53 L40 53 Q34 52 36 47Z', fill: '#F4F6F8', stroke: '#3B3B42', 'stroke-width': 1.2 }));
  else if (kind === 'glider') add(el('circle', { cx: 70, cy: 39, r: 3, fill: '#3B3B42' }));
  else add(el('line', { x1: 82, y1: 36, x2: 84, y2: 46, stroke: '#3B3B42', 'stroke-width': 1.6 }), el('circle', { cx: 84, cy: 48, r: 4.2, fill: '#3B3B42' }), el('circle', { cx: 30, cy: 39, r: 2.4, fill: '#3B3B42' }));
  if (kind !== 'glider') add(el('rect', { x: 106, y: 28, width: 4, height: 4, fill: '#3B3B42' }), el('ellipse', { cx: 111, cy: 30, rx: 2, ry: 13, fill: '#9AA0AA', opacity: 0.8 }));
  return svg;
}

// 조종간 그림: 왼쪽에 조종간을 움직이는 쪽, 오른쪽에 위로 드는 비행기
function stickSvg(way) {
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, a, ...kids) => { const e = document.createElementNS(ns, tag); for (const [k, val] of Object.entries(a)) e.setAttribute(k, val); e.append(...kids); return e; };
  const dy = way === 'pull' ? 9 : -9, y = 31 + dy;
  const tip = way === 'pull' ? 'M22 52 l-6 -7 h12z' : 'M22 10 l-6 7 h12z';
  return el('svg', { viewBox: '0 0 92 62', 'aria-hidden': 'true' },
    el('circle', { cx: 22, cy: 31, r: 20.5, fill: '#DCE9F5', stroke: '#fff', 'stroke-width': 3 }),
    el('path', { d: tip, fill: '#8AA4BC' }),
    el('circle', { cx: 22, cy: y - (way === 'pull' ? 5 : -5), r: 9, fill: '#E5484D', stroke: '#fff', 'stroke-width': 2.5 }),
    el('g', { transform: 'translate(68 32) rotate(-24)' },
      el('path', { d: 'M-19 0 Q-19 -4.5 -12 -4.5 L10 -5 Q19 -4 20 0 Q19 4 10 4.5 L-12 4.5 Q-19 4 -19 0Z', fill: '#FFFDF7', stroke: '#3B3B42', 'stroke-width': 1.4 }),
      el('path', { d: 'M-17 -2 L-21 -13 L-15 -13 L-10 -4Z', fill: '#E5484D', stroke: '#3B3B42', 'stroke-width': 1.4 }),
      el('rect', { x: -7, y: -1, width: 17, height: 3.4, rx: 1.7, fill: '#E5484D', stroke: '#3B3B42', 'stroke-width': 1.2 }),
      el('path', { d: 'M4 -4.8 Q7 -10 13 -4.8Z', fill: '#BFE3F5', stroke: '#3B3B42', 'stroke-width': 1.2 })));
}

export function createAir({ village, rpc, getToken, onFruits, onSessionLost, openSheet, enabled = () => true, flight, ensureOpen = async () => true, beforeFly = () => {}, onRingDone = () => {}, openBank = null, meName = () => '' }) {
  const v = village;
  let data = null, fetchedAt = 0, busy = false, body = null, view = null, loading = null, board = 'week', lastFlight = null;
  let mode = 'easy';
  try { mode = store.get('air_mode') === 'real' ? 'real' : 'easy'; } catch (e) { /* 그대로 */ }
  // 조종간 (2026-12-25, 목사님): 'pull' 아래로 당기면 올라가기(진짜 비행기), 'push' 위로 밀면 올라가기. 아직 고르지 않았으면 처음 날기 전에 묻는다
  let stick = null;
  { const s = store.get('air_stick'); if (s === 'pull' || s === 'push') stick = s; }
  const conf = () => (data && data.conf) || { rent: RENT.price, minutes: RENT.minutes, open: true, prices: Object.fromEntries(PLANE_IDS.map((id) => [id, PLANES[id].price])) };
  const owned = (id) => ((data && data.owned) || []).find((o) => o.plane === id) || null;
  const has = (b) => ((data && data.badges) || []).includes(b);
  const nowMs = () => (data ? data.now + (Date.now() - fetchedAt) : Date.now());

  function apply(r) {
    data = r;
    fetchedAt = Date.now();
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (v.airIsle) v.airIsle.setHangar(r.owned || []);
  }
  async function load() {
    if (!enabled() || !getToken()) return null;
    if (loading) return loading;
    loading = (async () => {
      try { apply(await rpc('kids_air', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); else throw e; } finally { loading = null; }
    })();
    return loading;
  }

  // ---------- 창 ----------
  async function show(title, draw) {
    view = draw;
    body = h('div', { class: 'talk air bank' }, h('p', { class: 'fb-empty' }, '비행장으로 가는 중…'));
    openSheet(title, body, 'bank-sheet');
    try { await load(); } catch (e) { body.replaceChildren(h('p', { class: 'fb-empty' }, message(e))); return; }
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '비행장이 아직 열리지 않았어요.')); return; }
    if (!modal.isOpen || !body.isConnected) return;
    if (firstVisit('air')) {
      body.replaceChildren(guideCard('air'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => redraw() }, '알겠어요')));
      return;
    }
    redraw();
  }
  let shown = null;
  function redraw() {
    if (!body || !body.isConnected || !view) return;
    body.replaceChildren(...view().filter(Boolean));
    if (shown !== view) { shown = view; const sc = document.getElementById('modalBody'); if (sc) sc.scrollTop = 0; }
  }
  const go = (fn) => { view = fn; redraw(); };
  const close = () => modal.close();
  const closeBtn = () => h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: close }, '닫기'));
  const topBar = () => h('div', { class: 'bank-top' },
    h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`),
    h('span', { class: 'pill' }, `🛩️ 내 비행기 ${(data.owned || []).length}/${PLANE_IDS.length}`),
    h('span', { class: 'pill' }, `🏅 배지 ${(data.badges || []).length}/${BADGE_IDS.length}`));

  // ---------- 격납고 ----------
  function modeBox() {
    const b = (id, label, sub) => h('button', { type: 'button', class: 'ar-mode' + (mode === id ? ' on' : ''), 'aria-pressed': mode === id ? 'true' : 'false',
      onclick: () => { mode = id; try { store.set('air_mode', id); } catch (e) { /* 그대로 */ } redraw(); } }, h('b', {}, label), h('span', {}, sub));
    return h('section', { class: 'bank-sec' }, h('h3', {}, '어떻게 날까요?'),
      h('div', { class: 'ar-modes' },
        b('easy', '🙂 쉬운 비행', '손을 떼면 날개가 수평으로 돌아오고, 땅에 부딪히기 전에 기수를 들어 줘요.'),
        b('real', '🧭 진짜 비행', '도와주는 것이 없어요. 실속도 세고 착륙도 살살 해야 해요.')));
  }
  function stickBtns(done) {
    const b = (id, label, sub) => h('button', { type: 'button', class: 'ar-mode ar-stick' + (stick === id ? ' on' : ''), 'aria-pressed': stick === id ? 'true' : 'false',
      onclick: () => { stick = id; store.set('air_stick', id); sfx.pop(); done(); } }, stickSvg(id), h('b', {}, label), h('span', {}, sub));
    return h('div', { class: 'ar-modes' },
      b('pull', '아래로 당기면 올라가기', '진짜 비행기가 이렇게 움직여요.'),
      b('push', '위로 밀면 올라가기', '손가락이 가는 쪽으로 비행기가 가요.'));
  }
  const stickBox = () => h('section', { class: 'bank-sec' }, h('h3', {}, '조종간은 어떻게 할까요?'), stickBtns(redraw));
  // 처음 날 때: 열매를 내기 전에 조종간부터 고른다
  function askStick(next, back) {
    go(() => [h('div', { class: 'ar-ask' },
      h('p', { class: 'result-big' }, '🕹️ 조종간을 골라요'),
      h('p', {}, '비행기를 하늘로 올릴 때 조종간을 어느 쪽으로 움직일까요? 고르면 바로 날아요.'),
      stickBtns(next),
      h('p', { class: 'note' }, '화살표 자판도 고른 대로 움직여요. 다음에 날기 전에 격납고에서 바꿀 수 있어요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => go(back) }, '돌아가기')))]);
  }
  const resumable = (id) => { const f = data && data.flight; return !!(f && (!id || f.plane === id) && f.how === 'rent' && f.ends && f.ends - nowMs() > 20000); };
  function resumeBox() {
    const f = data && data.flight;
    if (!f || f.how !== 'rent' || !f.ends) return null;
    const left = f.ends - nowMs();
    if (left < 20000) return null;
    const P = PLANES[f.plane];
    return h('section', { class: 'bank-sec ar-resume' }, h('p', {}, `빌린 ${P.icon} ${P.short} 시간이 ${mmss(left)} 남았어요.`),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => resume() }, '🛫 이어서 날기')));
  }
  function planeCard(id, focus) {
    const P = PLANES[id], c = conf(), o = owned(id), price = c.prices[id];
    const acts = o
      ? [h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => fly(id) }, '🛫 타기'),
        h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => go(() => colorView(id, 'paint')) }, '🎨 색 바꾸기')]
      : [h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => fly(id) }, resumable(id) ? `🛫 이어서 타기 · ${mmss(data.flight.ends - nowMs())} 남음` : `🛫 빌려 타기 · 열매 ${c.rent}개 · ${c.minutes}분`),
        h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => go(() => colorView(id, 'buy')) }, `🛒 사기 · 열매 ${price}개`)];
    return h('div', { class: 'ar-plane' + (focus ? ' focus' : '') + (o ? ' mine' : '') },
      h('div', { class: 'ar-pic-box' }, planeSvg(id, o ? o.color : 0, 112)),
      h('div', { class: 'ar-info' },
        h('b', {}, `${P.icon} ${P.name}`, o ? h('span', { class: 'ar-tag' }, '내 비행기') : null),
        h('span', { class: 'ar-good' }, `잘하는 것: ${GOOD_AT[id]}`),
        h('p', {}, P.desc),
        h('div', { class: 'ar-acts' }, acts)));
  }
  function hangarView(focus = null) {
    const c = conf();
    const ids = focus ? [focus, ...PLANE_IDS.filter((x) => x !== focus)] : PLANE_IDS;
    return [topBar(),
      c.open ? null : h('p', { class: 'bank-warn' }, '지금은 선생님이 비행장을 잠깐 닫았어요. 다음에 날아요.'),
      resumeBox(),
      modeBox(),
      stickBox(),
      h('section', { class: 'bank-sec' }, h('h3', {}, '비행기'),
        h('p', { class: 'note' }, `빌리면 열매 ${c.rent}개에 ${c.minutes}분 날아요. 사면 언제든 공짜로 마음껏 날아요.`),
        h('div', { class: 'ar-planes' }, ids.map((id) => planeCard(id, id === focus)))),
      h('section', { class: 'bank-sec' }, h('h3', {}, '조종하는 법'),
        h('ul', { class: 'fd-facts' },
          h('li', {}, `왼쪽 조종간을 끌거나 화살표 자판: ${stick === 'pull' ? '아래로 당기면' : stick === 'push' ? '위로 밀면' : '고른 쪽으로 움직이면'} 기수가 들리고, 옆으로 밀면 날개가 기울어 그쪽으로 돌아요.`),
          h('li', {}, '오른쪽 엔진 막대나 W·S 자판으로 엔진 힘을 올리고 내려요. A·D 자판은 방향키(러더)예요.'),
          h('li', {}, "땅에서는 엔진을 올리고 빨라지면 기수를 들어 떠요. 내릴 때는 엔진을 줄이고 천천히 활주로에 내려요."),
          h('li', {}, "하늘에서 '고리 코스'를 누르면 노란 고리 열 개를 지나는 시간을 재요. 복엽기는 '연기'(스페이스 자판)로 하늘에 그림을 그려요."))),
      h('p', { class: 'note' }, '비행기 값과 빌린 값 가운데 세금은 마을 살림 통장에, 나머지는 진숲 비행장 통장에 들어가요.'),
      closeBtn()];
  }
  function colorView(id, why) {
    const P = PLANES[id], c = conf(), o = owned(id), price = c.prices[id];
    let pick = o ? o.color : 1;
    const pic = h('div', { class: 'ar-pic-big' }, planeSvg(id, pick, 220));
    const name = h('p', { class: 'ar-cname' }, PLANE_COLORS[pick].name);
    const sw = PLANE_COLORS.map((C, i) => h('button', { type: 'button', class: 'ar-sw' + (i === pick ? ' on' : ''), style: `--b:${C.body};--t:${C.trim}`, 'aria-label': C.name, 'aria-pressed': i === pick ? 'true' : 'false',
      onclick: () => { pick = i; pic.replaceChildren(planeSvg(id, pick, 220)); name.textContent = C.name; sw.forEach((s, k) => { s.classList.toggle('on', k === pick); s.setAttribute('aria-pressed', k === pick ? 'true' : 'false'); }); } }));
    const out = [h('p', { class: 'result-big' }, `${P.icon} ${P.name}`), pic, name, h('div', { class: 'ar-sws', role: 'group', 'aria-label': '비행기 색' }, sw)];
    if (why === 'buy') {
      const short = price - data.fruits;
      out.push(h('p', {}, `열매 ${price}개로 사면 내 비행기가 돼요. 격납고에 세워 두고 언제든 공짜로 마음껏 탈 수 있어요.`),
        h('p', { class: 'note' }, '낸 열매 가운데 세금은 마을 살림 통장에, 나머지는 진숲 비행장 통장에 들어가요.'),
        short > 0 ? h('p', { class: 'bank-warn' }, `열매가 ${short}개 더 있어야 살 수 있어요.`) : null,
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', disabled: short > 0, onclick: () => buy(id, pick) }, `🛒 열매 ${price}개로 사기`)));
    } else {
      out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => paint(id, pick) }, '🎨 이 색으로 바꾸기')));
    }
    out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => go(() => hangarView(id)) }, '돌아가기')));
    return out;
  }
  async function buy(id, color) {
    if (busy) return;
    busy = true;
    try {
      apply(await rpc('kids_air_buy', { p_token: getToken(), p_plane: id, p_color: color }));
      sfx.fruit();
      confetti();
      toast(`${PLANES[id].icon} ${josa(PLANES[id].short, '이', '가')} 내 비행기가 됐어요! 격납고에 세워 뒀어요.`, 3400);
      view = () => hangarView(id);
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3200);
    } finally { busy = false; redraw(); }
  }
  async function paint(id, color) {
    if (busy) return;
    busy = true;
    try {
      apply(await rpc('kids_air_color', { p_token: getToken(), p_plane: id, p_color: color }));
      sfx.pop();
      toast(`${josa(PLANE_COLORS[color].name, '으로', '로')} 칠했어요.`, 2400);
      view = () => hangarView(id);
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3200);
    } finally { busy = false; redraw(); }
  }

  // ---------- 날기 ----------
  async function fly(id) {
    if (busy || !flight()) return;
    const c = conf();
    if (!c.open) { toast(message({ code: 'AIR_CLOSED' }), 2800); return; }
    // 같은 비행기를 빌린 시간이 남아 있으면 다시 내지 않고 이어서 난다
    if (resumable(id)) { resume(); return; }
    if (!owned(id) && data.fruits < c.rent) { toast(`빌리려면 열매 ${c.rent}개가 있어야 해요.`, 2800); return; }
    if (!(await ensureOpen())) return;
    if (!stick) { askStick(() => fly(id), () => hangarView(id)); return; }
    busy = true;
    try {
      const r = await rpc('kids_air_fly', { p_token: getToken(), p_plane: id });
      apply(r);
      takeOff(r.flight);
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3200);
      redraw();
    } finally { busy = false; }
  }
  async function resume() {
    if (!data.flight || !flight()) return;
    if (!(await ensureOpen())) return;
    if (!stick) { const f = data.flight; askStick(() => resume(), () => hangarView(f.plane)); return; }
    takeOff(data.flight);
  }
  function takeOff(f) {
    if (!f) return;
    close();
    beforeFly();
    const o = owned(f.plane);
    // 빌린 시간: 서버 시계를 이 기기 시계로 옮긴다
    const ends = f.ends ? Date.now() + (f.ends - nowMs()) : null;
    lastFlight = { id: f.id, plane: f.plane };
    flight().start({
      kind: f.plane, color: o ? o.color : 0, flight: { id: f.id, ends }, mode, stick, had: (data.badges || []).slice(),
      onRing: (ms) => ringDone(f.id, ms),
      onEnd: (res) => landed(res),
    });
  }
  async function ringDone(fid, ms) {
    try {
      const r = await rpc('kids_air_ring', { p_token: getToken(), p_flight: fid, p_ms: ms });
      apply(r);
      if (r.record) toast(`🏆 내 새 기록이에요! ${fmtRing(ms)}`, 3200);
      onRingDone(ms, !!r.record);
    } catch (e) {
      if (e.code === 'SESSION') { onSessionLost(); return; }
      toast(message(e), 2800);
    }
  }
  async function landed(res) {
    const fid = res.flight && res.flight.id;
    let fresh = [], err = null;
    if (fid) {
      try {
        const r = await rpc('kids_air_land', { p_token: getToken(), p_flight: fid, p_badges: res.badges || [], p_air: res.air || 0, p_alt: res.maxAlt || 0, p_loops: res.loops || 0, p_rolls: res.rolls || 0, p_crashes: res.crashes || 0 });
        apply(r);
        fresh = r.new || [];
      } catch (e) {
        if (e.code === 'SESSION') { onSessionLost(); return; }
        err = message(e);
      }
    }
    if (fresh.length) { confetti(); sfx.success(); }
    const P = PLANES[res.kind] || PLANES.trainer;
    body = h('div', { class: 'talk air bank' });
    view = () => [
      h('p', { class: 'result-big' }, res.why === 'time' ? '⏰ 빌린 시간이 끝났어요' : '🛬 비행을 마쳤어요'),
      h('ul', { class: 'fd-facts' },
        h('li', {}, `${P.icon} ${P.name}`),
        h('li', {}, `하늘에 떠 있던 시간 ${minSec(res.air || 0)}`),
        h('li', {}, `가장 높이 ${res.maxAlt || 0}m`),
        res.loops ? h('li', {}, `🔄 공중제비 ${res.loops}번`) : null,
        res.rolls ? h('li', {}, `🌀 옆으로 한 바퀴 ${res.rolls}번`) : null,
        res.crashes ? h('li', {}, `💥 부딪혀서 다시 시작 ${res.crashes}번`) : null),
      fresh.length ? h('section', { class: 'bank-sec' }, h('h3', {}, '새로 받은 배지'),
        h('div', { class: 'ar-badges' }, fresh.map((b) => badgeTile(b, true)))) : null,
      err ? h('p', { class: 'bank-warn' }, `기록을 남기지 못했어요: ${err}`) : null,
      resumeBox(),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { view = () => hangarView(res.kind); shown = null; redraw(); } }, '격납고 보기'),
        h('button', { class: 'btn btn-go', type: 'button', onclick: close }, '닫기')),
    ];
    openSheet('🛩️ 진숲 비행장', body, 'bank-sheet');
    shown = null;
    redraw();
  }

  // ---------- 관제탑 ----------
  function badgeTile(id, got) {
    const B = BADGES[id];
    return h('div', { class: 'ar-badge' + (got ? ' got' : '') }, h('span', { class: 'ar-bi', 'aria-hidden': 'true' }, got ? B.icon : '🔒'),
      h('b', {}, B.name), h('span', {}, B.how));
  }
  function boardSec() {
    const list = (board === 'week' ? data.week : data.all) || [], me = meName();
    const tab = (id, label) => h('button', { type: 'button', role: 'tab', class: board === id ? 'on' : '', 'aria-selected': board === id ? 'true' : 'false', onclick: () => { board = id; redraw(); } }, label);
    return h('section', { class: 'bank-sec' }, h('h3', {}, '⭕ 고리 코스 기록판'),
      h('div', { class: 'trade-tabs', role: 'tablist' }, tab('week', '이번 주'), tab('all', '모든 기록')),
      list.length ? h('ol', { class: 'ar-board' }, list.map((r, i) => h('li', { class: r.name === me ? 'me' : '' },
        h('span', { class: 'ar-rank' }, i < 3 ? ['🥇', '🥈', '🥉'][i] : `${i + 1}`),
        h('span', { class: 'ar-who' }, r.name), h('span', { class: 'ar-pl', 'aria-label': (PLANES[r.plane] || {}).name || '' }, (PLANES[r.plane] || {}).icon || ''),
        h('b', {}, fmtRing(r.ms)))))
        : h('p', { class: 'note' }, board === 'week' ? '이번 주에는 아직 고리 코스를 다 지난 친구가 없어요. 첫 기록을 남겨 봐요!' : '아직 기록이 없어요.'),
      h('p', { class: 'note' }, `${data.best ? `내 가장 빠른 기록 ${fmtRing(data.best)} · ` : ''}친구마다 가장 빠른 기록 하나만 올라가요. 하늘에서 '고리 코스'를 누르면 시작해요.`));
  }
  function towerView() {
    const got = new Set(data.badges || []);
    return [topBar(),
      boardSec(),
      h('section', { class: 'bank-sec' }, h('h3', {}, `🏅 비행 배지 ${got.size}/${BADGE_IDS.length}`),
        h('div', { class: 'ar-badges' }, BADGE_IDS.map((b) => badgeTile(b, got.has(b))))),
      h('section', { class: 'bank-sec' }, h('h3', {}, '📋 내 비행'),
        h('p', {}, data.flights ? `지금까지 ${data.flights}번 날았어요.` : '아직 날아 본 적이 없어요. 격납고에서 비행기를 빌려 봐요!'),
        (data.owned || []).length ? h('p', {}, `내 비행기: ${(data.owned || []).map((o) => `${PLANES[o.plane].icon} ${PLANES[o.plane].short}`).join(', ')}`) : null,
        openBank ? h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); openBank(); } }, '🏦 진숲 비행장 통장 보기')) : null),
      h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
        h('p', {}, '비행기 날개는 앞으로 빠르게 나아가며 공기를 아래로 밀어 내고, 그만큼 공기가 날개를 위로 밀어 올려요. 이 힘을 양력이라고 해요. 빨리 날수록 양력이 커져요.'),
        h('p', {}, '너무 느리게 날거나 기수를 너무 많이 들면 날개 위를 흐르던 공기가 떨어져 나가 양력이 갑자기 줄어요. 이것을 실속이라고 해요. 그래서 조종사는 빠르기를 늘 살펴요.'),
        h('p', {}, '진짜 비행기에서 조종간을 몸 쪽으로 당기면 꼬리날개에 달린 승강타가 위로 젖혀져요. 그러면 꼬리가 내려가고 기수가 들려요. 앞으로 밀면 거꾸로 기수가 숙어요.'),
        h('p', {}, '비행기는 되도록 바람을 마주 보고 떠요. 맞바람을 받으면 더 짧게 달려도 뜰 수 있어서예요. 바람 자루의 좁은 끝은 바람이 불어 가는 쪽을 가리키고, 바람이 셀수록 곧게 펴져요. 우리 비행장 바람 자루는 대구의 진짜 바람을 따라 움직여요.'),
        h('p', {}, '활주로 끝에 크게 쓰인 숫자는 그쪽으로 달릴 때 비행기가 향하는 방향(나침반 각도)을 10으로 나눈 거예요. 09는 동쪽(90도), 27은 서쪽(270도)을 향해요.'),
        h('p', {}, "라이트 형제는 1903년 12월 17일 미국 노스캐롤라이나주 키티호크 근처에서 엔진 단 비행기로 처음 하늘을 나는 데 성공했어요. 그 비행기 '플라이어'도 복엽기처럼 날개가 위아래 두 장이었어요."),
        h('p', {}, '글라이더는 엔진이 없어서 다른 비행기가 끌어 올려 주거나 줄을 감는 기계(윈치)로 띄워요. 해가 땅을 데우면 따뜻한 공기가 기둥처럼 올라가는데, 글라이더는 이 상승 기류 안에서 빙빙 돌며 높이 올라가요.'),
        verse('eagle'), verse('dawn')),
      closeBtn()];
  }

  // ---------- 문 ----------
  function onDoor(id) {
    if (id === 'air_hangar') { show('🛩️ 진숲 비행장 격납고', () => hangarView()); return true; }
    if (id === 'air_tower') { show('🗼 관제탑 · 비행 기록판', towerView); return true; }
    const m = /^air_p_(\w+)$/.exec(String(id));
    if (m && PLANES[m[1]]) { const k = m[1]; show(`${PLANES[k].icon} ${PLANES[k].name}`, () => hangarView(k)); return true; }
    return false;
  }
  function promptAct(id) {
    if (String(id).startsWith('air_p_')) return '빌리기';
    if (id === 'air_tower') return '보기';
    return '들어가기';
  }
  return { load, onDoor, promptAct, get data() { return data; }, get last() { return lastFlight; } };
}
