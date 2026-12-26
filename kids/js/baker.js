// 진숲 어린이 마을 — 제빵사만 하는 일: 오늘의 빵 (2026-12-27)
// 지금 직업이 제빵사인 아이는 하루에 한 판(여섯 개) 특별한 빵이나 케이크를 굽는다. 구운 아이 이름과 함께 빵집 진열대에 오늘과 내일 놓이고, 다른 아이들이 산다.
// 규칙과 숫자는 모두 서버(sql/2026-12-27-baker.sql)가 정한다. 빵 이름과 만드는 차례, 그림은 js/baker-data.js, 놀이는 js/bakestudio.js, 마을의 진열대는 js/bakershow.js.
import { h, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { miniGame } from './jobstages.js';
import { BREADS, BREAD_IDS, breadName, breadPic, bakeSteps } from './baker-data.js';
import { LEVELS } from './career-data.js';

const row = (...k) => h('div', { class: 'row' }, k.filter(Boolean));
const btn = (text, cls, onclick, more = {}) => h('button', { class: `btn ${cls}`, type: 'button', onclick, ...more }, text);
const sec = (title, ...k) => h('section', { class: 'bank-sec' }, title ? h('h3', {}, title) : null, ...k.filter(Boolean));

export function createBaker({ village, rpc, getToken, onFruits = () => {}, onFood = () => {}, onAvatar = () => {}, onSessionLost = () => {}, enabled = () => true, goPlace = () => {}, close = () => {}, onNews = () => {}, onBaked = () => {}, say = () => {}, demo = false }) {
  let data = null, busy = false, stopGame = null;
  const conf = () => ({ tray: 6, per: 2, pay: 1, days: 2, menu: {}, ...((data && data.conf) || {}) });
  const menuOf = (id) => conf().menu[id] || { price: 3, eat: 60, lv: BREADS[id].lv };
  const trays = () => ((data && data.trays) || []).filter((t) => BREADS[t.bread]);
  const onSale = () => trays().filter((t) => t.left > 0);

  function apply(r) {
    if (!r || !r.conf) return;
    data = r;
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (r.food) onFood(r.food);
    if (r.avatar) onAvatar(r.avatar);
    if (village.foodIsle && village.foodIsle.show) village.foodIsle.show.set(trays());
  }
  // 진열대를 받아 온다. 내 빵이 그사이 팔렸으면 한 번 알려 준다
  async function load() {
    if (!enabled() || !getToken()) return null;
    try { apply(await rpc('kids_baker', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); return null; }
    const n = data && data.mine ? data.mine.fresh : 0;
    if (n > 0) {
      toast(`내가 구운 빵이 ${n}개 팔려서 열매 ${n * conf().pay}개를 벌었어요!`, 4200); sfx.fruit();
      rpc('kids_baker', { p_token: getToken(), p_seen: true }).then(apply).catch(() => {});
    }
    return data;
  }
  async function call(fn, args) {
    if (busy) return null;
    busy = true;
    try { const r = await rpc(fn, { p_token: getToken(), ...args }); apply(r); return r; } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return null; }
      sfx.bonk(); toast(message(e), 3200);
      return null;
    } finally { busy = false; }
  }
  const stop = () => { if (stopGame) { stopGame(); stopGame = null; } };

  // ---------- 빵집 창의 '오늘의 빵' 칸. go(그리는 함수)로 화면을 바꾸고 home()으로 빵집 창에 돌아온다 (js/food.js) ----------
  function tabView({ go, home, redraw }) {
    if (!data) return [h('p', { class: 'fb-empty' }, '진열대를 여는 중…')];
    const c = conf(), list = trays();
    return [data.can ? bakerSec(go, home) : null,
      list.length ? sec('🥐 오늘의 빵 진열대', h('div', { class: 'bk-trays' }, list.map((t) => trayCard(t, redraw))),
        h('p', { class: 'note' }, `제빵사가 구운 빵은 하루에 한 판, ${c.tray}개뿐이에요. 하나를 먹으면 배가 ${menuOf(list[0].bread).eat}만큼 차요. 한 판에서 ${c.per}개까지 살 수 있고, 하나 팔릴 때마다 구운 친구가 열매 ${c.pay}개를 받아요. 다음 날까지 남은 빵은 이웃에게 나눠요.`))
        : sec('🥐 오늘의 빵 진열대', h('p', { class: 'fb-empty' }, data.can ? '진열대가 비어 있어요. 오늘의 빵을 구워 채워 봐요!' : '오늘은 아직 진열대가 비어 있어요. 제빵사가 빵을 구우면 여기에 놓여요.')),
      data.can ? null : sec('🧑‍🍳 나도 오늘의 빵을 굽고 싶어요', h('p', {}, '진숲 직업학교에서 제빵사 자격증을 따면 날마다 한 판씩 특별한 빵과 케이크를 구워 내 이름으로 진열대에 올릴 수 있어요.'),
        row(btn('🏫 직업학교로 가기', 'btn-soft btn-small', () => { close(); goPlace('school'); })))];
  }
  function trayCard(t, redraw) {
    const B = BREADS[t.bread], M = menuOf(t.bread), c = conf(), poor = (data.fruits || 0) < M.price, per = t.got >= c.per;
    return h('div', { class: 'bk-tray' + (t.left ? '' : ' out') }, breadPic(t.bread, t.deco), h('div', { class: 'bk-info' },
      h('b', {}, breadName(t.bread, t.deco)), h('span', {}, t.me ? '내가 구운 빵' : `${t.by || '친구'} 제빵사가 구웠어요`),
      h('small', {}, `${t.today ? '오늘' : '어제'} 구움 · ${t.left ? `${t.left}${B.unit} 남음` : '다 팔렸어요'}${t.yum ? ` · 😋 맛있어요 ${t.yum}` : ''}`)),
    h('div', { class: 'bk-act' },
      t.me ? null : btn(!t.left ? '다 팔림' : per ? '다 샀어요' : `열매 ${M.price}개`, 'btn-go btn-small', () => buy(t, redraw), { disabled: !t.left || per || poor, 'aria-label': `${B.name} 열매 ${M.price}개로 사기` }),
      !t.me && t.got && !t.yummed ? btn('😋 맛있어요', 'btn-soft btn-small', async () => { if (await call('kids_baker_yum', { p_tray: t.id })) { sfx.pop(); onNews({ k: 'yum' }); toast(`${josa(t.by || '친구', '이에게', '에게')} 맛있다고 전했어요!`, 2600); redraw(); } }) : null));
  }
  async function buy(t, redraw) {
    const r = await call('kids_baker_buy', { p_tray: t.id }), B = BREADS[t.bread];
    if (r) { sfx.success(); onNews({ k: 'buy' }); toast(`${t.by || '친구'} 제빵사가 구운 ${B.name} 한 ${B.unit}, 잘 샀어요! 배가 고플 때 먹어요.`, 3000); } else await load();
    redraw();
  }

  // ---------- 제빵실 ----------
  function bakerSec(go, home) {
    const c = conf(), m = data.mine || {}, done = data.baked;
    return sec('🧑‍🍳 나는 진숲 빵집 제빵사', m.trays ? h('p', { class: 'cr-rank' }, h('b', { style: '--c:#D9A05B' }, `구운 판 ${m.trays}`), h('span', {}, `팔린 빵 ${m.sold}개${m.yum ? ` · 😋 맛있어요 ${m.yum}` : ''}${m.shared ? ` · 이웃에게 나눈 빵 ${m.shared}개` : ''}`)) : null,
      done ? h('p', { class: 'bank-good' }, '오늘 빵은 다 구웠어요. 내일 또 구워요!') : h('p', {}, `오늘은 무엇을 구울까요? 하루에 한 판, ${c.tray}개를 구워요.`),
      done ? null : h('div', { class: 'bk-menu' }, BREAD_IDS.map((id) => {
        const lock = data.lv < menuOf(id).lv, B = BREADS[id];
        return h('button', { class: 'bk-pick', type: 'button', disabled: lock, onclick: () => { sfx.pop(); go(() => breadView(id, go, home)); } }, breadPic(id, B.deco ? 'white-berry' : null), h('b', {}, B.name), h('small', {}, lock ? `${LEVELS[menuOf(id).lv][1]} ${LEVELS[menuOf(id).lv][0]}이 되면` : B.deco ? '내 마음대로 꾸며요' : '\u00a0'));
      })));
  }
  function breadView(id, go, home) {
    const B = BREADS[id], c = conf(), M = menuOf(id), P = bakeSteps(id);
    return [h('p', { class: 'result-big' }, `${B.icon} ${B.name}`), h('figure', { class: 'bk-fig' }, breadPic(id, B.deco ? 'white-berry' : null), h('small', {}, B.about)),
      h('ol', { class: 'fd-steps' }, P.map((x) => h('li', {}, x.name))),
      h('p', { class: 'note' }, `재료는 빵집이 대요. 다 구우면 자격 수당 열매 ${data.bonus || 0}개를 받고, 진열대에서 하나 팔릴 때마다 열매 ${c.pay}개를 더 벌어요. 파는 값은 열매 ${M.price}개예요.`),
      row(btn('다른 빵 고르기', 'btn-plain', () => home()), btn('🥣 굽기 시작', 'btn-go', () => go(() => studioView(id, go, home))))];
  }
  function studioView(id, go, home) {
    const B = BREADS[id], P = bakeSteps(id);
    const strip = h('ol', { class: 'fd-steps bk-strip' }, P.map((x) => h('li', {}, x.name)));
    stop();
    const g = miniGame({ engine: 'chain', parts: P, show: (i) => { [...strip.children].forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'now' : ''; }); } }, (deco) => { stop(); finish(id, B.deco ? deco : null, go, home); });
    stopGame = g.stop;
    return [h('p', { class: 'result-big' }, `${B.icon} ${B.name} 굽기`), strip, ...g.els, row(btn('그만두기', 'btn-plain btn-small', () => { stop(); home(); }))];
  }
  async function finish(id, deco, go, home) {
    const r = await call('kids_baker_bake', { p_bread: id, p_deco: deco });
    if (!r) { await load(); home(); return; }
    const B = BREADS[id], nm = breadName(id, deco), lv = r.career && r.career.up ? r.lv : 0;
    confetti(); sfx.success(); say('갓 구운 빵 나왔어요!');
    onBaked(id, deco); onNews({ k: 'new', b: id });
    go(() => [h('p', { class: 'result-big' }, `${josa(nm, '이', '가')} 나왔어요!`), h('figure', { class: 'bk-fig big' }, breadPic(id, deco)),
      h('p', { class: 'bank-good' }, `빵집 진열대에 내 이름으로 ${conf().tray}${B.unit}를 올렸어요.${r.paid ? ` 자격 수당 열매 ${r.paid}개도 받았어요.` : ''}`.replace('조각를', '조각을')),
      lv ? h('p', { class: 'bank-good' }, `${LEVELS[lv][1]} 이제 ${josa(LEVELS[lv][0], '이에요', '예요')}! 구울 수 있는 빵이 셋 늘었어요.`) : null,
      h('p', { class: 'note' }, '빵집 앞에 나가 보면 진열대에 놓인 내 빵을 볼 수 있어요. 친구들이 사 가면 알려 줄게요.'),
      row(btn('진열대 보기', 'btn-soft', () => home()), btn('밖에 나가 보기', 'btn-go', () => close()))]);
  }

  // 오늘 할 일: 제빵사가 오늘 빵을 아직 굽지 않았을 때
  async function mission() {
    if (!enabled()) return null;
    if (!data) await load();
    if (!data || !data.can) return null;
    return { icon: '🧑‍🍳', title: '오늘의 빵 굽기', sub: data.baked ? '오늘의 빵을 진열대에 올렸어요' : '진숲 빵집에서 내 이름으로 한 판을 구워요', done: !!data.baked, state: data.baked ? '마침' : '굽기', go: () => goPlace('bakery') };
  }
  // 친구가 굽거나 사 갔다: 진열대를 다시 받는다 (몰아서 한 번)
  let wait = 0;
  function onNet(p, name) {
    if (!enabled()) return;
    if (p.k === 'new' && BREADS[p.b]) toast(`${name} 제빵사가 ${josa(BREADS[p.b].name, '을', '를')} 구웠어요! 진숲 빵집 진열대에 있어요.`, 3600);
    clearTimeout(wait); wait = setTimeout(() => load(), 900);
  }
  const api = { on: () => enabled(), load, tabView, mission, onNet, stop, hasNew: () => !!data && ((data.can && !data.baked) || onSale().some((t) => !t.me)), count: () => onSale().length, reset: () => { data = null; }, get data() { return data; } };
  if (demo) window.kvBaker = api;
  return api;
}
