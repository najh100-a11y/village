// 진숲 어린이 마을 — 배고픔과 먹기, 진숲 방앗간, 진숲 빵집 (2026-12-08)
// 규칙과 숫자는 모두 서버(sql/2026-12-08-bakery.sql)가 정하고 셈한다. 화면은 서버가 돌려준 것을 보여 주기만 한다.
// 배고픔: 마을에서 노는 동안 1분마다 서버에 알리면(kids_hunger_tick) 논 시간만큼 배가 꺼진다. 배고프면 천천히 걷고 달리기를 못 한다.
// 먹기: 빵(가방에서, 오늘 미션 창에서), 마을 식탁의 친구 요리. 빵은 방앗간에서 밀을 빻아 빵집에서 굽거나, 빵집에서 열매로 산다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message as apiMessage } from './api.js';
import { MENU, SPECIAL, FOOD, FOOD_CONF, BELLY, bellyLevel, flourSvg } from './food-data.js';

const VERSE = {
  bread: ['오늘날 우리에게 일용할 양식을 주옵시고', '마태복음 6장 11절'],
  life: ['예수께서 가라사대 내가 곧 생명의 떡이니 내게 오는 자는 결코 주리지 아니할 터이요 나를 믿는 자는 영원히 목마르지 아니하리라', '요한복음 6장 35절'],
  share: ['또 주린 자에게 네 식물을 나눠 주며 유리하는 빈민을 네 집에 들이며 벗은 자를 보면 입히며 또 네 골육을 피하여 스스로 숨지 아니하는 것이 아니겠느냐', '이사야 58장 7절'],
  grow: ['저가 가축을 위한 풀과 사람의 소용을 위한 채소를 자라게 하시며 땅에서 식물이 나게 하시고', '시편 104편 14절'],
};
// 가방이 가득 찼을 때(BAG_FULL)는 불꽃놀이 가방과 같은 이름이라 여기서 따로 알려 준다
const message = (e) => (e && e.code === 'BAG_FULL' ? '밀가루와 빵은 99개까지 모아 둘 수 있어요. 먼저 먹거나 나눠 줘요.' : apiMessage(e));
const verse = (k) => h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${VERSE[k][0]}"`), h('cite', {}, VERSE[k][1]));
const bread = (n = 1) => `🍞`.repeat(Math.max(0, Math.min(n, 5)));

export function createFood({ village, rpc, getToken, onFruits, onCrops = () => {}, onSessionLost, openSheet, enabled = () => true, goPlace = () => {},
  people = () => [], drawFace = () => {}, msgs = {}, onGave = () => {}, say = () => {},
  exportJobs = () => [], loadWorks = () => Promise.resolve(), openExportJob = () => {}, exportCard = () => null, baker = null }) {
  let data = null, body = null, busy = false, lastLevel = null, timer = 0, view = null;
  const conf = () => ({ ...FOOD_CONF, ...((data && data.conf) || {}) });
  const foods = () => (data && data.foods) || {};
  const level = () => (data ? bellyLevel(data.full, conf()) : 'full');
  const btn = document.getElementById('hudBelly');

  // ---------- 배부름 표시와 걸음 ----------
  function paint() {
    const on = enabled() && !!data;
    if (btn) btn.hidden = !on;
    if (!on) { village.setHungry && village.setHungry(false); document.body.classList.remove('hungry'); return; }
    const L = level(), B = BELLY[L], f = Math.max(0, Math.min(100, Number(data.full) || 0));
    if (btn) {
      btn.replaceChildren(h('span', { 'aria-hidden': 'true' }, B.icon), h('span', { class: 'bb', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(f)}%;background:${B.color}` })));
      btn.className = 'belly ' + L;
      btn.setAttribute('aria-label', `배부름 ${Math.round(f)}: ${B.name}. 누르면 먹을 것을 봐요`);
      btn.title = `${B.name} (${Math.round(f)})`;
    }
    const slow = L === 'hungry' && conf().hunger;
    village.setHungry && village.setHungry(slow);
    document.body.classList.toggle('hungry', slow);
    if (lastLevel && L !== lastLevel) {
      if (L === 'hungry') { sfx.bonk(); say('꼬르륵… 배고파요'); toast('꼬르륵! 배가 고파서 걸음이 느려졌어요. 빵을 먹으면 다시 힘이 나요. (위쪽 배 그림이나 오른쪽 위 \'오늘 미션\'을 눌러요)', 5200); }
      else if (L === 'peckish' && lastLevel === 'full') toast('조금 출출해요. 빵을 챙겨 두면 좋아요.', 3000);
    }
    lastLevel = L;
  }
  function apply(r) {
    if (!r) return;
    data = r;
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (r.crops) onCrops(r.crops);
    paint();
  }
  async function load() {
    if (!enabled()) return null;
    try { apply(await rpc('kids_food', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); }
    return data;
  }
  // 1분마다: 화면을 보고 있을 때만 (다른 창에 가 있으면 세지 않는다)
  async function tick() {
    if (!enabled() || !getToken() || !village.player || document.visibilityState !== 'visible') return;
    try { apply(await rpc('kids_hunger_tick', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); }
  }
  function start() {
    stop();
    load().then(() => tick()); // 배 그림을 바로 보이고, 서버에 '지금 마을에 있어요'를 알린다
    timer = setInterval(tick, 60000);
  }
  function stop() { if (timer) clearInterval(timer); timer = 0; }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && timer) tick(); });

  // ---------- 창 ----------
  function show(title, draw) {
    view = draw;
    body = h('div', { class: 'talk food bank' }, h('p', { class: 'fb-empty' }, '여는 중…'));
    openSheet(title, body, 'bank-sheet');
    load().then(() => redraw());
  }
  function redraw() {
    if (!body || !body.isConnected || !view) return;
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '빵집이 아직 열리지 않았어요.')); return; }
    body.replaceChildren(...view().filter(Boolean));
  }
  const close = () => modal.close();
  function bellyBox() {
    const L = level(), B = BELLY[L], f = Math.max(0, Math.min(100, Number(data.full) || 0)), c = conf();
    return h('section', { class: 'bank-sec belly-sec' },
      h('div', { class: 'belly-top' }, h('span', { class: 'belly-face', 'aria-hidden': 'true' }, B.icon), h('div', {}, h('b', {}, B.name), h('span', {}, `배부름 ${Math.round(f)}`))),
      h('div', { class: 'bar belly-bar', role: 'img', 'aria-label': `배부름 ${Math.round(f)} / 100` }, h('b', { style: `width:${f}%;background:${B.color}` }), h('i', { style: `left:${c.hungry}%` }), h('i', { style: `left:${c.peckish}%` })),
      h('p', { class: 'note' }, c.hunger
        ? `마을에서 놀면 배가 조금씩 꺼져요(${c.minutes}분쯤 놀면 배가 고파져요). 배가 고프면 천천히 걷고 달리기를 못 해요. 빵 하나를 먹으면 배가 ${c.eat}만큼, 마을 식탁에서 친구 요리를 먹으면 ${c.dish}만큼 차요. 길가 나무 열매와 우리 집 식탁 요리는 하나에 ${c.snack}만큼 아주 살짝 차요(둘을 합쳐 하루 ${c.snack_day}번까지).`
        : '지금은 선생님이 배고픔을 쉬게 했어요. 배가 꺼지지 않아요.'));
  }
  function stock() {
    const F = foods(), c = conf();
    return h('div', { class: 'food-stock' },
      h('span', {}, h('span', { 'aria-hidden': 'true' }, '🌾'), ` 밀 ${data.wheat || 0}단`),
      h('span', {}, flourSvg(20), ` 밀가루 ${F.flour || 0}봉지`),
      h('span', {}, h('span', { 'aria-hidden': 'true' }, '🍞'), ` 빵 ${F.bread || 0}개`),
      ...myMenu().map((id) => h('span', {}, h('span', { 'aria-hidden': 'true' }, FOOD[id].icon), ` ${FOOD[id].name} ${F[id]}${FOOD[id].unit}`)),
      Number.isInteger(data.fruits) ? h('span', {}, h('span', { 'aria-hidden': 'true' }, '🍎'), ` 열매 ${data.fruits}개`) : null,
      h('small', {}, `밀 ${c.mill}단 → 밀가루 1봉지 → 빵 ${c.bake}개`));
  }

  // ---------- 먹기 ----------
  const menuOf = () => MENU.filter((id) => (conf().menu || {})[id]); // 서버에 새 먹을거리가 있을 때만
  const myMenu = () => [...menuOf(), ...SPECIAL].filter((id) => (foods()[id] || 0) > 0);
  async function eat(id = 'bread') {
    if (busy) return;
    busy = true;
    try {
      const r = await rpc('kids_food_eat', { p_token: getToken(), p_food: id });
      apply(r);
      sfx.munch();
      say('냠냠! 맛있다');
      toast(`냠냠! ${josa(FOOD[id].name, '을', '를')} 먹었어요. ${BELLY[level()].name}.`, 2600);
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 2800);
    } finally { busy = false; redraw(); }
  }
  function eatView() {
    const F = foods(), c = conf(), full = (Number(data.full) || 0) > c.full;
    return [bellyBox(), stock(),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-go', type: 'button', disabled: !F.bread || full, onclick: () => eat('bread') }, full ? '배가 불러요' : F.bread ? '🍞 빵 먹기' : '빵이 없어요'),
        F.bread ? h('button', { class: 'btn btn-soft', type: 'button', disabled: !(data.give_left > 0), onclick: () => { view = giveView; redraw(); } }, '🎁 친구에게 나눠 주기') : null),
      myMenu().length ? h('div', { class: 'row' }, myMenu().map((id) => h('button', { class: 'btn btn-go', type: 'button', disabled: full, onclick: () => eat(id) }, `${FOOD[id].icon} ${FOOD[id].name} 먹기 (${F[id]}${FOOD[id].unit})`))) : null,
      !F.bread && !myMenu().length ? h('p', { class: 'note' }, '빵은 진숲 빵집에서 열매로 사거나, 들판에서 거둔 밀을 방앗간에서 빻아 빵집에서 구워요.') : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); goPlace('bakery'); } }, '🥖 진숲 빵집으로 가기'),
        h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); goPlace('mill'); } }, '🌾 진숲 방앗간으로 가기')),
      verse('bread'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: close }, '닫기'))];
  }
  function openEat() { show('🍞 먹을 것', eatView); }

  // ---------- 나눠 주기 ----------
  let giveTo = null, giveN = 1, giveMsg = 'thanks';
  function giveView() {
    const F = foods(), left = Math.min(data.give_left || 0, F.bread || 0);
    if (!giveTo) {
      const list = people();
      return [h('p', { class: 'result-big' }, '누구에게 빵을 나눠 줄까요?'),
        h('p', { class: 'note' }, `오늘 더 나눠 줄 수 있는 빵 ${data.give_left || 0}개 · 내 빵 ${F.bread || 0}개. 지금 마을에 있는 친구가 먼저 나와요.`),
        list.length ? h('div', { class: 'gift-people' }, list.map((p) => {
          const cv = h('canvas', { width: 80, height: 80, class: 'fl-face', 'aria-hidden': 'true' });
          drawFace(cv, p);
          return h('button', { class: 'gift-person', type: 'button', disabled: !left, onclick: () => { giveTo = p; giveN = 1; redraw(); } }, cv, h('b', {}, p.name), p.online ? h('small', {}, '지금 마을에 있어요') : null);
        })) : h('p', { class: 'fb-empty' }, '아직 마을 친구가 없어요.'),
        verse('share'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { view = eatView; redraw(); } }, '돌아가기'))];
    }
    const p = giveTo;
    return [h('p', { class: 'result-big' }, `${josa(p.name, '이에게', '에게')} 빵 나눠 주기`),
      h('div', { class: 'gift-nums', role: 'group', 'aria-label': '몇 개 줄까요' }, [1, 2, 3, 4, 5].map((k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(giveN === k), disabled: k > left, onclick: () => { giveN = k; redraw(); } }, `🍞 ${k}`))),
      h('div', { class: 'gift-msgs', role: 'group', 'aria-label': '함께 보낼 말' }, Object.entries(msgs).map(([k, t]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(giveMsg === k), onclick: () => { giveMsg = k; redraw(); } }, t))),
      h('p', { class: 'gift-sum' }, `${josa(p.name, '이에게', '에게')} 빵 ${giveN}개와 "${msgs[giveMsg] || ''}"를 보내요.`),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { giveTo = null; redraw(); } }, '다른 친구'),
        h('button', { class: 'btn btn-go', type: 'button', disabled: !left, onclick: () => give() }, `🎁 빵 ${giveN}개 나눠 주기`))];
  }
  async function give() {
    if (busy || !giveTo) return;
    busy = true;
    const p = giveTo, n = giveN, m = giveMsg;
    try {
      const r = await rpc('kids_food_give', { p_token: getToken(), p_to: p.id, p_n: n, p_msg: m });
      apply(r);
      sfx.success(); confetti();
      onGave(p.id, n, m);
      toast(`${josa(p.name, '이에게', '에게')} 빵 ${n}개를 나눠 주었어요! "${msgs[m] || ''}"`, 3200);
      giveTo = null; view = eatView;
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3000);
    } finally { busy = false; redraw(); }
  }

  // ---------- 방앗간: 맷돌 돌리기 ----------
  let millN = 1;
  function millView() {
    const c = conf(), max = Math.min(10, Math.floor((data.wheat || 0) / c.mill));
    millN = Math.max(1, Math.min(millN, Math.max(1, max)));
    return [h('p', { class: 'wk-lead' }, '들판에서 거둔 밀을 맷돌에 빻아 밀가루를 만들어요.'), stock(),
      max ? h('section', { class: 'bank-sec' }, h('h3', {}, '🌾 밀 빻기'),
        h('p', {}, `밀 ${c.mill}단을 빻으면 밀가루 한 봉지가 돼요. 몇 봉지를 만들까요?`),
        h('div', { class: 'gift-nums' }, Array.from({ length: max }, (_, i) => i + 1).slice(0, 10).map((k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(millN === k), onclick: () => { millN = k; redraw(); } }, `${k}봉지`))),
        h('p', { class: 'note' }, `밀 ${millN * c.mill}단 → 밀가루 ${millN}봉지`),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { view = () => millGame(millN); redraw(); } }, '🪨 맷돌 돌리기 시작')))
        : h('section', { class: 'bank-sec' }, h('p', { class: 'bank-good' }, `밀이 ${c.mill}단보다 적어요. 마을 들판에서 밀을 길러 거둬 와요.`),
          h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); goPlace('field_office'); } }, '🌾 들판 관리소로 가기'))),
      h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
        h('p', {}, '밀 낟알은 세 부분으로 되어 있어요. 무게의 약 83%는 하얀 속살인 배젖, 약 14%는 겉껍질인 겨, 약 2.5%는 싹이 트는 씨눈이에요. 하얀 밀가루는 배젖으로 만들고, 통밀가루에는 겨와 씨눈도 들어 있어요.'),
        h('p', { class: 'note' }, '자료: 미국 노스다코타 주립대학교 「A Kernel of Wheat」'),
        verse('grow')),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: close }, '닫기'))];
  }
  function millGame(n) {
    const need = Math.min(2 + n, 6) * 360; // 돌릴 각도 (봉지가 많으면 조금 더 오래)
    let turned = 0, lastA = null, done = false;
    const stone = h('div', { class: 'mill-stone', role: 'img', 'aria-label': '맷돌' }, h('i', { class: 'mill-handle' }), h('span', { class: 'mill-hole' }));
    const pile = h('i', { class: 'mill-pile' });
    const bar = h('b', {});
    const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, '맷돌 손잡이를 잡고 빙글빙글 돌려요.');
    const set = () => {
      stone.style.transform = `rotate(${turned}deg)`;
      const k = Math.min(1, turned / need);
      bar.style.width = `${k * 100}%`;
      pile.style.height = `${8 + k * 46}px`;
      if (k >= 1 && !done) { done = true; msg.textContent = '고운 밀가루가 나왔어요!'; sfx.ding(); setTimeout(() => finishMill(n), 600); }
    };
    const angle = (e) => { const r = stone.getBoundingClientRect(); return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI; };
    let down = false;
    stone.addEventListener('pointerdown', (e) => { down = true; lastA = angle(e); try { stone.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } });
    stone.addEventListener('pointermove', (e) => {
      if (!down || done) return;
      const a = angle(e);
      let d = a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360;
      lastA = a;
      turned += Math.abs(d);
      if (Math.floor((turned - Math.abs(d)) / 90) !== Math.floor(turned / 90)) sfx.rustle();
      set();
    });
    const up = () => { down = false; };
    stone.addEventListener('pointerup', up); stone.addEventListener('pointercancel', up);
    const tap = h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { if (done) return; turned += 60; sfx.rustle(); set(); } }, '🔄 한 번 돌리기');
    set();
    return [h('p', { class: 'result-big' }, `🪨 밀가루 ${n}봉지 빻기`), h('div', { class: 'mill-box' }, stone, h('div', { class: 'mill-tray' }, pile)),
      h('div', { class: 'bar wk-hold' }, bar), msg,
      h('div', { class: 'row' }, tap, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { view = millView; redraw(); } }, '그만두기'))];
  }
  async function finishMill(n) {
    if (busy) return;
    busy = true;
    try {
      const r = await rpc('kids_mill', { p_token: getToken(), p_n: n });
      apply(r);
      sfx.success();
      toast(`밀가루 ${n}봉지를 만들었어요! 진숲 빵집에서 빵을 구워요.`, 3200);
      view = () => [h('p', { class: 'result-big' }, `밀가루 ${n}봉지를 만들었어요!`), stock(),
        h('p', {}, `밀가루 한 봉지로 빵 ${conf().bake}개를 구워요. 진숲 빵집은 말씀 광장 남동쪽에 있어요.`),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { close(); goPlace('bakery'); } }, '🥖 빵집으로 가기'), h('button', { class: 'btn btn-go', type: 'button', onclick: close }, '닫기'))];
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3000);
      view = millView;
    } finally { busy = false; redraw(); }
  }
  const scrollTo0 = () => { const s = document.getElementById('modalBody'); if (s) s.scrollTop = 0; };
  function openMill() { show('🌾 진숲 방앗간', millView); }

  // ---------- 빵집: 사기, 굽기 ----------
  let buyN = 1, bakeN = 1, tab = 'buy';
  const today = () => (baker && baker.on() ? baker : null); // 제빵사가 구운 오늘의 빵 (js/baker.js)
  function bakeryView() {
    const F = foods(), c = conf();
    const exJobs = exportJobs();
    if (tab === 'export' && !exJobs.length) tab = 'buy';
    if (tab === 'today' && !today()) tab = 'buy';
    const tabs = h('div', { class: 'trade-tabs', role: 'tablist' }, [...(today() ? [['today', '🥐 오늘의 빵']] : []), ['buy', menuOf().length ? '🛒 먹을거리 사기' : '🛒 빵 사기'], ['bake', '🔥 빵 굽기'], ...(exJobs.length ? [['export', `🌏 수출 ${exJobs.length}`]] : []), ['learn', '📖 배워요']].map(([id, t]) => h('button', {
      type: 'button', role: 'tab', class: tab === id ? 'on' : '', 'aria-selected': String(tab === id), onclick: () => { tab = id; redraw(); } }, t)));
    const out = [tabs, stock()];
    if (tab === 'today') {
      out.push(...today().tabView({ go: (v) => { view = v; redraw(); scrollTo0(); }, home: () => { view = bakeryView; tab = 'today'; redraw(); scrollTo0(); }, redraw }).filter(Boolean));
    } else if (tab === 'buy') {
      const can = Math.min(5, Math.floor((data.fruits || 0) / c.price));
      out.push(h('section', { class: 'bank-sec' }, h('h3', {}, `🍞 갓 구운 빵 · 하나에 열매 ${c.price}개`),
        h('div', { class: 'gift-nums' }, [1, 2, 3, 4, 5].map((k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(buyN === k), disabled: k > can, onclick: () => { buyN = k; redraw(); } }, `${bread(1)} ${k}`))),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', disabled: !can || buyN > can, onclick: () => buy(buyN) }, can ? `빵 ${buyN}개 사기 (열매 ${buyN * c.price}개)` : '열매가 모자라요')),
        h('p', { class: 'note' }, `낸 열매 가운데 ${c.tax}%는 세금으로 마을 살림에 가고, 나머지는 진숲 빵집 통장에 들어가요. 빵집은 빵 하나마다 재료 값 열매 ${c.stuff}개를 써요.`)));
      if (menuOf().length) out.push(h('section', { class: 'bank-sec' }, h('h3', {}, '🍙 빵 말고 다른 먹을거리'),
        h('div', { class: 'food-menu' }, menuOf().map((id) => { const M = c.menu[id], K = FOOD[id], ok = (data.fruits || 0) >= M.price; return h('div', { class: 'food-item' },
          h('span', { class: 'food-ic', 'aria-hidden': 'true' }, K.icon), h('div', {}, h('b', {}, K.name), h('small', {}, `${K.about} · 배부름 ${M.eat}`)),
          h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: !ok, onclick: () => buy(1, id) }, ok ? `열매 ${M.price}개로 사기` : `열매 ${M.price}개`)); })),
        h('p', { class: 'note' }, '산 먹을거리는 이름 옆 배 그림을 누르면 나오는 창에서 먹어요. 친구에게 나눠 주기와 배에 팔기는 빵만 할 수 있어요.')));
    } else if (tab === 'bake') {
      const max = Math.min(5, F.flour || 0);
      bakeN = Math.max(1, Math.min(bakeN, Math.max(1, max)));
      out.push(max ? h('section', { class: 'bank-sec' }, h('h3', {}, '🔥 내 밀가루로 빵 굽기'),
        h('p', {}, `밀가루 한 봉지로 빵 ${c.bake}개를 구워요. 굽는 값은 없어요.`),
        h('div', { class: 'gift-nums' }, Array.from({ length: max }, (_, i) => i + 1).map((k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(bakeN === k), onclick: () => { bakeN = k; redraw(); } }, `${k}봉지`))),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { view = () => bakeGame(bakeN); redraw(); } }, `🥣 반죽 시작 (빵 ${bakeN * c.bake}개)`)))
        : h('section', { class: 'bank-sec' }, h('p', { class: 'bank-good' }, '밀가루가 없어요. 진숲 방앗간에서 밀을 빻아 와요.'),
          h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); goPlace('mill'); } }, '🌾 방앗간으로 가기'))));
      out.push(h('p', { class: 'note' }, `구운 빵은 먹거나, 친구에게 나눠 주거나, 무역 항구에 온 다른 마을 배에 팔 수 있어요(빵 하나에 열매 ${c.price + 1}개, 빵집에서 사는 값보다 1개 더).`));
    } else if (tab === 'export') {
      // 다른 나라 수출 빵: 빵집 밀가루로 빵 상자를 구우면 빵집이 품삯을 주고 수출 대금을 받는다 (마을 일터 일감)
      const seen = new Set();
      for (const j of exJobs) if (j.ex && !seen.has(j.ex.id)) { seen.add(j.ex.id); const card = exportCard(j.ex); if (card) out.push(card); }
      out.push(h('section', { class: 'bank-sec' }, h('h3', {}, '📦 수출할 빵 상자 굽기'),
        h('p', {}, '빵집 밀가루로 구워요. 내 밀가루와 빵은 쓰지 않아요. 한 상자는 반죽 치대기, 오븐에서 굽기, 상자에 담기의 세 단계로, 세 친구가 한 단계씩 해요. 단계를 마칠 때마다 빵집이 품삯 열매를 주고, 세 단계가 끝나면 빵집에 수출 대금이 들어와요.'),
        h('div', { class: 'wk-jobs' }, exJobs.map((j) => h('div', { class: 'wk-job ex' }, h('span', { class: 'wk-ic', 'aria-hidden': 'true' }, '📦'),
          h('div', {}, h('b', {}, j.ex ? `${j.ex.country}에 보낼 빵 상자` : '수출할 빵 상자'), h('span', {}, `오븐 ${String(j.spot).slice(2)} · ${j.step || 0}/${j.steps || 3}단계${(j.crew || []).length ? ` · ${j.crew.join(', ')}` : ''}`)),
          j.me ? h('span', { class: 'wk-mine' }, '내 단계 끝') : h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => openExportJob(j.spot) }, `${(j.step || 0) + 1}단계`)))),
        h('p', { class: 'note' }, '한 친구는 한 일에서 한 단계만 할 수 있어요. 다른 일은 하루에 얼마든지 할 수 있어요.')));
    } else {
      out.push(h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
        h('p', {}, '빵 반죽이 부푸는 것은 이스트(효모) 덕분이에요. 이스트는 세포 하나로 된 아주 작은 균류예요. 반죽 속 당을 먹고(발효) 이산화탄소 기체를 내뿜는데, 이 기체가 반죽 속 글루텐에 갇혀 빵이 부풀어요.'),
        h('p', { class: 'note' }, '자료: Science News Explores 「Scientists Say: Yeast」'),
        h('p', {}, `밀 ${c.mill}단은 시장에서 열매 1개쯤이지만, 빻아서 빵 ${c.bake}개로 구우면 다른 마을 배에 열매 ${c.bake}개를 받고 팔 수 있어요. 손을 거쳐 만들수록 값이 더해져요.`),
        verse('life')));
    }
    out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: close }, '닫기')));
    return out;
  }
  async function buy(n, id = 'bread') {
    if (busy) return;
    busy = true;
    try {
      const r = id === 'bread' ? await rpc('kids_bread_buy', { p_token: getToken(), p_n: n }) : await rpc('kids_food_buy', { p_token: getToken(), p_food: id, p_n: n });
      apply(r);
      sfx.success();
      toast(`${FOOD[id].name} ${n}${josa(FOOD[id].unit, '을', '를')} 샀어요! 배가 고플 때 먹어요.`, 2600);
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3000);
    } finally { busy = false; redraw(); }
  }
  // 굽기 놀이: 반죽 치대기 → 부풀기 → 오븐에서 노릇할 때 꺼내기
  function bakeGame(n) {
    let step = 0, kneads = 0, ovenT0 = 0, raf = 0;
    const steps = h('ol', { class: 'fd-steps' }, ['반죽 치대기', '부풀기', '굽기'].map((t) => h('li', {}, t)));
    const stage = h('div', { class: 'bake-stage' });
    const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' });
    const ctl = h('div', { class: 'row bake-ctl' });
    const setSteps = () => [...steps.children].forEach((li, i) => { li.className = i < step ? 'done' : i === step ? 'now' : ''; });
    const dough = h('i', { class: 'bk-dough' });
    stage.append(dough);
    function go() {
      setSteps();
      ctl.replaceChildren();
      if (step === 0) {
        msg.textContent = '밀가루에 물과 이스트를 넣었어요. 반죽을 여덟 번 꾹꾹 치대요.';
        ctl.append(h('button', { class: 'btn btn-go wk-big', type: 'button', onclick: () => {
          kneads++; sfx.pop(); dough.classList.remove('squish'); void dough.offsetWidth; dough.classList.add('squish');
          msg.textContent = kneads < 8 ? `치대기 ${kneads}/8` : '반죽이 매끈해졌어요!';
          if (kneads >= 8) { step = 1; setTimeout(go, 400); }
        } }, '👐 치대기'));
      } else if (step === 1) {
        msg.textContent = '따뜻한 곳에서 기다려요. 이스트가 이산화탄소를 내뿜어 반죽이 부풀어요…';
        dough.classList.add('rise');
        for (let k = 0; k < 6; k++) stage.append(h('i', { class: 'bk-bubble', style: `left:${30 + k * 8}%;animation-delay:${k * 0.25}s` }));
        setTimeout(() => { if (!stage.isConnected) return; [...stage.querySelectorAll('.bk-bubble')].forEach((b) => b.remove()); step = 2; go(); }, 2600);
      } else if (step === 2) {
        dough.classList.add('in-oven');
        const meter = h('div', { class: 'wk-meter' }, h('span', { class: 'wk-zone', style: 'left:58%;width:22%' }), h('b', { class: 'wk-needle', style: 'left:0%' }));
        const needle = meter.querySelector('.wk-needle');
        let k = 0;
        ovenT0 = performance.now();
        const run = () => {
          if (!meter.isConnected || step !== 2) return;
          k = ((performance.now() - ovenT0) / 3200) % 1;
          needle.style.left = `${k * 100}%`;
          dough.style.filter = `brightness(${1.15 - k * 0.6}) saturate(${1 + k})`;
          raf = requestAnimationFrame(run);
        };
        raf = requestAnimationFrame(run);
        msg.textContent = '오븐에서 굽는 중! 빵 색이 노릇노릇한 초록 칸에서 꺼내요.';
        ctl.append(meter, h('button', { class: 'btn btn-go wk-big', type: 'button', onclick: () => {
          if (k >= 0.58 && k <= 0.8) { step = 3; setSteps(); cancelAnimationFrame(raf); sfx.ding(); msg.textContent = '노릇노릇 맛있게 구워졌어요!'; dough.style.filter = 'brightness(.8) saturate(1.6)'; setTimeout(() => finishBake(n), 700); }
          else if (k < 0.58) { sfx.bonk(); msg.textContent = '아직 덜 구워졌어요. 조금만 더 기다려요.'; }
          else { sfx.bonk(); msg.textContent = '앗, 너무 오래 두었어요! 다음 바퀴에 초록 칸에서 꺼내요.'; }
        } }, '🧤 오븐에서 꺼내기'));
      }
    }
    go();
    return [h('p', { class: 'result-big' }, `🔥 빵 ${n * conf().bake}개 굽기`), steps, stage, msg, ctl,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { cancelAnimationFrame(raf); step = 9; view = bakeryView; redraw(); } }, '그만두기'))];
  }
  async function finishBake(n) {
    if (busy) return;
    busy = true;
    try {
      const r = await rpc('kids_bake', { p_token: getToken(), p_n: n });
      apply(r);
      sfx.success(); confetti();
      toast(`빵 ${r.made}개를 구웠어요! 먹고, 나누고, 다른 마을 배에도 팔 수 있어요.`, 3400);
      view = () => [h('p', { class: 'result-big' }, `빵 ${r.made}개를 구웠어요!`), stock(), verse('life'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { view = eatView; redraw(); } }, '🍞 먹기·나누기'), h('button', { class: 'btn btn-go', type: 'button', onclick: close }, '닫기'))];
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3000);
      view = bakeryView;
    } finally { busy = false; redraw(); }
  }
  let wantTab = null; // 마을 일자리에서 '빵집으로 가기'를 누르고 왔으면 '수출' 칸부터
  function openBakery(which = null) {
    if (which) tab = which;
    const want = wantTab; wantTab = null;
    show('🥖 진숲 빵집', bakeryView);
    // 살 빵이 있거나 제빵사가 아직 굽지 않았으면 '오늘의 빵' 칸부터
    if (today()) { const b = today(), pick = () => { if (!which && !want && b.hasNew()) tab = 'today'; }; pick(); b.load().then(() => { pick(); if (view === bakeryView) redraw(); }); }
    loadWorks().then(() => { if (want && exportJobs().length) tab = want; if (data && view === bakeryView) redraw(); }); // 수출 빵 일감은 마을 일터 자료에서 온다
  }

  // ---------- 문, 할 일 ----------
  function onDoor(id) {
    if (id === 'mill') { openMill(); return true; }
    if (id === 'bakery') { openBakery(); return true; }
    if (id === 'bread_stand') { openBakery(today() ? 'today' : null); return true; } // 빵집 옆 진열대
    return false;
  }
  function mission() {
    if (!data || !enabled() || level() !== 'hungry' || !conf().hunger) return null;
    const F = foods();
    const mm = myMenu()[0];
    return { icon: '🍞', title: '배고파요', sub: !F.bread && mm ? `${josa(FOOD[mm].name, '이', '가')} 있어요. 먹으면 다시 힘이 나요` : F.bread ? `빵 ${F.bread}개가 있어요. 먹으면 다시 힘이 나요` : '빵집에서 빵을 사거나 마을 식탁에서 친구 요리를 먹어요', done: false, state: '먹기', go: () => openEat() };
  }
  // 마을 식탁에서 친구 요리를 먹었을 때 (서버가 배를 채운 값을 돌려준다)
  function dishAte(r) {
    if (!r || !data || r.full == null) return;
    data = { ...data, full: Number(r.full) };
    paint();
    if (r.filled) toast(`친구 요리를 먹었더니 배가 ${conf().dish}만큼 찼어요. ${BELLY[level()].name}.`, 3000);
  }
  // 서버가 돌려준 배부름으로 표시를 바꾼다 (집 식탁 요리를 먹었을 때)
  function fed(r) { if (r && r.full != null && data) { data = { ...data, full: Number(r.full) }; paint(); } }
  // 길가 나무 열매를 다 먹었을 때 (2026-12-09): 배가 아주 살짝(snack) 찬다. 하루 snack_day번까지, 20초 안에 또 먹으면 그대로 (서버가 센다)
  async function snack() {
    if (!data || !enabled() || !conf().hunger) return null;
    let r = null;
    try { r = await rpc('kids_food_snack', { p_token: getToken() }); } catch (e) { if (e.code === 'SESSION') onSessionLost(); return null; }
    if (r && r.full != null) { data = { ...data, full: Number(r.full) }; paint(); }
    return r;
  }
  if (btn) btn.addEventListener('click', () => openEat());
  const api = { load, apply, start, stop, tick, openEat, openMill, openBakery, onDoor, mission, dishAte, snack, fed, level, nextTab: (t) => { wantTab = t; }, get data() { return data; } };
  if (window.kvDemo) window.kvFood = api; // 체험판 시험용
  return api;
}
