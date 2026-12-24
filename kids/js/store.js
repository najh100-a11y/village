// 진숲 어린이 마을 — 내 가게: 빈터 고르고 투자하기, 물건 만들기, 꾸미기, 넓히기, 금고, 친구 가게에서 사기 (2026-12-25)
// 값과 셈은 모두 서버(sql/2026-12-25-store.sql)가 정한다. 화면은 보여 주고 고르게 할 뿐이다. 3D는 js/storeisle.js, 목록은 js/store-data.js.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { HARVEST } from './homeitems.js';
import { miniGame } from './jobstages.js';
import { CONF, KINDS, KIND_IDS, GOODS, GAMES, goodsOf, FIXTURES, FIX_IDS, WALLS, FLOORS, CLOTHS, GRID, LEVEL_NAME, LOTS, ROW_Z, LOT_X, fixSize, canPlace, storeName, lotAt, mkW } from './store-data.js';

const ago = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); if (m < 60) return m < 2 ? '방금' : `${m}분 전`; const hr = Math.round(m / 60); return hr < 24 ? `${hr}시간 전` : `${Math.round(hr / 24)}일 전`; };
const crop = (id) => HARVEST[id] || { name: id, unit: '개', sell: 1, icon: '🌱' };
const row = (...k) => h('div', { class: 'row' }, k.filter(Boolean));
const btn = (text, cls, onclick, more = {}) => h('button', { class: `btn ${cls}`, type: 'button', onclick, ...more }, text);
const sec = (title, ...k) => h('section', { class: 'bank-sec' }, title ? h('h3', {}, title) : null, ...k);
const verse = (t, ref) => h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${t}"`), h('cite', {}, ref));

export function createStore({ village, rpc, getToken, me = () => null, onFruits = () => {}, onCrops = () => {}, onSessionLost = () => {}, openSheet, enabled = () => true, goPlace = () => {}, onFull = () => {}, say = () => {}, onChange = () => {} }) {
  let data = null, fetchedAt = 0, busy = false, body = null, view = null, tab = 'home', stopGame = null, ed = null, lastLoad = 0, loading = null;
  const conf = () => ({ ...CONF, ...((data && data.conf) || {}) });
  const now = () => (data ? data.now + (Date.now() - fetchedAt) : Date.now());
  const list = () => (data && data.stores) || [];
  const mine = () => { const m = data && data.mine; return m ? { ...m, ...(list().find((s) => s.lot === m.lot) || {}) } : null; };
  const nStock = (s) => Object.values(s.stock || {}).reduce((a, n) => a + n, 0);
  const at = (lot) => list().find((s) => s.lot === lot) || null;

  function apply(r) {
    if (!r) return;
    data = r; fetchedAt = Date.now(); lastLoad = Date.now();
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (r.crops) onCrops(r.crops);
    if (Number.isFinite(r.full)) onFull(r);
    if (village.storeIsle && !ed) village.storeIsle.update(r);
  }
  function load() {
    if (!enabled()) return Promise.resolve();
    if (loading) return loading;
    loading = (async () => { try { apply(await rpc('kids_stores', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); else throw e; } finally { loading = null; } })();
    return loading;
  }
  // 장터에 있는 동안 2분마다, 친구가 바꾸면 바로 다시 받는다
  const inMarket = () => { const p = village.player && village.player.root.position; return !!p && !village.atHome && Math.hypot(p.x - mkW(0, 0).x, p.z - mkW(0, 0).z) < 45; };
  setInterval(() => { if (getToken() && enabled() && !busy && !ed && inMarket() && Date.now() - lastLoad > 120000) load().catch(() => {}); }, 6000);
  async function call(fn, args, { done = null } = {}) {
    if (busy) return null;
    busy = true;
    try { const r = await rpc(fn, { p_token: getToken(), ...args }); apply(r); if (done) done(r); return r; } catch (e) {
      if (e.code === 'SESSION') { modal.close(); onSessionLost(); return null; }
      sfx.bonk(); toast(message(e), 3200);
      try { await load(); } catch (e2) { /* 그대로 */ }
      return null;
    } finally { busy = false; }
  }

  // ---------- 창 ----------
  const stop = () => { if (stopGame) { stopGame(); stopGame = null; } };
  function redraw(top = false) { if (!body || !body.isConnected || !view) return; stop(); body.replaceChildren(...view().filter(Boolean)); if (top) { const s = document.getElementById('modalBody'); if (s) s.scrollTop = 0; } }
  const go = (v) => { view = v; redraw(true); };
  async function show(title, v) {
    stop(); view = v;
    body = h('div', { class: 'talk bank mktui' }, h('p', { class: 'fb-empty' }, '장터로 가는 중…'));
    openSheet(title, body, 'bank-sheet');
    try { await load(); } catch (e) { body.replaceChildren(h('p', { class: 'fb-empty' }, message(e))); return; }
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '장터가 아직 열리지 않았어요.')); return; }
    redraw(true);
  }
  const close = () => { stop(); modal.close(); };
  const purse = (...more) => h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`), ...more);
  const sunday = () => sec('오늘은 주일이에요', h('p', {}, '주일에는 장터도 쉬고 예배하며 쉬어요. 가게 꾸미기는 할 수 있어요.'));
  const offBox = () => (conf().on === false ? sec('장터가 쉬어요', h('p', {}, '지금은 선생님이 장터를 쉬게 했어요.')) : null);

  // ---------- 장터 사무소 ----------
  function lotMap(pick = null) {
    const c = data.mine && data.mine.lot;
    return h('div', { class: 'lot-map', role: 'group', 'aria-label': '장터 터 그림. 아래가 문 쪽이에요' }, ...ROW_Z.map((_, r) => h('div', { class: 'lot-row' }, ...LOT_X.map((__, i) => {
      const n = r * 6 + i + 1, s = at(n), mineIs = n === c;
      return h('button', { type: 'button', class: `lot${s ? ' taken' : ''}${mineIs ? ' me' : ''}${i === 2 ? ' gap' : ''}`, style: s ? `--c:${KINDS[s.kind].col}` : '', 'aria-label': s ? storeName(s) : `빈터 ${n}번`, onclick: () => (s ? go(() => (mineIs ? myView() : shopView(n))) : pick ? pick(n) : go(() => lotView(n))) },
        h('b', { 'aria-hidden': 'true' }, s ? KINDS[s.kind].icon : n), h('small', {}, s ? (mineIs ? '내 가게' : s.name || '친구') : '빈터'));
    }))).reverse(), h('p', { class: 'lot-gate' }, '🚪 시내 가는 문'));
  }
  function officeView() {
    const m = mine(), c = conf(), free = 24 - list().length;
    return [purse(), offBox(), h('p', { class: 'wk-lead' }, '여기는 장터예요. 빈터를 골라 열매를 투자하면 내 가게를 차릴 수 있어요.'),
      m ? sec(`🏪 ${storeName(m)}`, h('p', {}, `${LEVEL_NAME[m.level - 1]} · ${m.lot}번 터 · 지금까지 투자한 열매 ${m.spent}개, 번 열매 ${m.total}개`), row(btn('내 가게 열기', 'btn-go', () => { tab = 'home'; go(myView); }), btn('가게 앞으로 가기', 'btn-soft', () => { close(); goPlace(`st_${m.lot}`); })))
        : sec('🌱 가게 차리는 차례', h('ol', { class: 'store-steps' }, ...[
          ['터 고르기', `아래 그림에서 빈터를 골라요. 지금 ${free}곳이 비어 있어요.`], ['투자하기', `열매 ${c.cost[0]}개를 내면 터를 얻고 작은 좌판을 차려요. 계산대와 나무 상자 매대를 함께 받아요.`],
          ['물건 만들기', '거둔 채소와 꽃으로 물건을 만들어 진열해요. 재료가 없으면 도매상에서 사요.'], ['꾸미고 넓히기', '벽지, 진열장, 화분을 사서 꾸미고, 열매를 더 투자해 가게를 넓혀요. 잘 꾸민 가게에 손님이 많이 와요.'],
          ['금고 열기', `손님이 낸 열매가 금고에 모여요. 하루에 ${c.cap}개까지 벌어요.`]].map(([a, b]) => h('li', {}, h('b', {}, a), h('span', {}, b))))),
      sec('🗺️ 장터 그림', h('p', { class: 'note' }, m ? '친구 가게를 누르면 무엇을 파는지 볼 수 있어요.' : '빈터를 누르면 그 자리에 가게를 차려요.'), lotMap()),
      verse('무슨 일을 하든지 마음을 다하여 주께 하듯하고 사람에게 하듯하지 말라', '골로새서 3장 23절'), row(btn('닫기', 'btn-plain', close))];
  }
  // ---------- 빈터: 가게 차리기 ----------
  let kindSel = null;
  function lotView(n) {
    const c = conf(), m = mine(), cost = c.cost[0], ok = data.fruits >= cost;
    if (m) return [purse(), h('p', { class: 'result-big' }, `빈터 ${n}번`), h('p', {}, `나는 벌써 ${m.lot}번 터에 가게가 있어요. 한 사람이 한 곳만 차릴 수 있어요.`), row(btn('내 가게 열기', 'btn-go', () => go(myView)), btn('닫기', 'btn-plain', close))];
    return [purse(), offBox(), h('p', { class: 'result-big' }, `빈터 ${n}번에 가게를 차릴까요?`), h('p', { class: 'note' }, '어떤 가게를 할지 골라요. 나중에 열매 10개를 내고 바꿀 수 있어요.'),
      h('div', { class: 'kind-grid', role: 'radiogroup', 'aria-label': '가게 종류' }, ...KIND_IDS.map((id) => { const K = KINDS[id]; return h('button', { type: 'button', role: 'radio', 'aria-checked': kindSel === id ? 'true' : 'false', class: 'kind' + (kindSel === id ? ' on' : ''), style: `--c:${K.col}`, onclick: () => { kindSel = id; sfx.tick(); redraw(); } },
        h('b', {}, `${K.icon} ${K.name}`), h('span', {}, K.desc), h('small', {}, goodsOf(id).map((g) => g.name).join(', '))); })),
      ok ? null : h('p', { class: 'bank-good' }, `열매 ${cost - data.fruits}개가 더 있어야 해요. 말씀 활동과 마을 일로 모아 봐요.`),
      row(btn(`🍎 ${cost}개를 투자해 차리기`, 'btn-go', () => openStore(n), { disabled: !kindSel || !ok || busy || conf().on === false }), btn('다른 터 보기', 'btn-plain', () => go(officeView)))];
  }
  async function openStore(n) {
    if (!kindSel) return;
    const r = await call('kids_store_open', { p_lot: n, p_kind: kindSel });
    if (!r) { redraw(); return; }
    confetti(); sfx.fruit(); onChange(null);
    say('내 가게를 열었어요!');
    tab = 'make';
    go(() => [h('p', { class: 'result-big' }, `${storeName(mine())}가 문을 열었어요!`), h('p', { class: 'bank-good' }, '이제 물건을 만들어 진열해 봐요. 손님은 월요일부터 토요일까지 아침 9시에서 저녁 7시 사이에 와요.'), row(btn('🧺 물건 만들기', 'btn-go', () => go(myView)), btn('가게 구경하기', 'btn-soft', () => { close(); goPlace(`st_${n}`); }))]);
  }

  // ---------- 내 가게 ----------
  function tabs() {
    return h('div', { class: 'trade-tabs', role: 'tablist' }, ...[['home', '🏪 가게'], ['make', '🧺 만들기'], ['deco', '🎨 꾸미기'], ['grow', '📈 넓히기']].map(([id, t]) => h('button', { type: 'button', role: 'tab', class: tab === id ? 'on' : '', 'aria-selected': tab === id ? 'true' : 'false', onclick: () => { tab = id; if (id === 'deco') { startEdit(); return; } go(myView); } }, t)));
  }
  function myView() {
    const m = mine();
    if (!m) return officeView();
    if (tab === 'make') return [tabs(), purse(), data.sunday ? sunday() : null, offBox(), ...makeView(m)];
    if (tab === 'grow') return [tabs(), purse(), ...growView(m)];
    tab = 'home';
    return [tabs(), purse(), data.sunday ? sunday() : null, offBox(), ...homeView(m)];
  }
  function stockLine(s) {
    const L = Object.entries(s.stock || {}).filter(([, n]) => n > 0);
    return L.length ? h('div', { class: 'bag-chips' }, ...L.map(([id, n]) => h('span', { class: 'pill' }, `${GOODS[id].icon} ${GOODS[id].name} ${n}개`))) : h('p', { class: 'bank-good' }, '진열한 물건이 없어요. 물건이 있어야 손님이 사 가요.');
  }
  function homeView(m) {
    const c = conf(), cap = c.cap, k = cap ? Math.min(1, m.today / cap) : 0;
    return [h('p', { class: 'result-big' }, `${KINDS[m.kind].icon} ${storeName(m)}`),
      sec('💰 금고', h('p', { class: 'big-n' }, `열매 ${m.till}개`), h('div', { class: 'bar' }, h('b', { style: `width:${Math.round(k * 100)}%;background:linear-gradient(90deg,#F6D55C,#6DBE5A)` })),
        h('p', { class: 'note' }, `오늘 ${m.today}개를 벌었어요. 하루에 ${cap}개까지 벌 수 있어요.${m.today >= cap ? ' 오늘 장사는 끝! 내일 또 손님이 와요.' : ''}`), row(btn(m.till ? `금고 열기 🍎 +${m.till}` : '금고가 비었어요', 'btn-go', take, { disabled: !m.till || busy }))),
      sec(`🧺 진열한 물건 ${nStock(m)}/${c.room[m.level - 1]}개`, stockLine(m), row(btn('물건 만들기', 'btn-soft', () => { tab = 'make'; go(myView); }))),
      sec('🚶 손님', h('p', {}, `요즘 하루에 손님이 ${m.visits}명쯤 와요. 꾸밈 점수 ${m.pts}점.`), h('p', { class: 'note' }, '가게를 넓히고, 꾸미고, 물건을 여러 가지 놓으면 손님이 더 와요. 친구가 와서 사도 금고에 들어가요.'),
        m.log.length ? h('ul', { class: 'log' }, ...m.log.map((l) => h('li', {}, h('span', {}, `${l.kid ? '🙂 ' : ''}${josa(l.who || '손님', '이', '가')} ${GOODS[l.good] ? josa(GOODS[l.good].name, '을', '를') : '물건을'} 샀어요`), h('span', { class: 'wk-in' }, `+${l.price} · ${ago(now() - l.at)}`)))) : h('p', { class: 'fb-empty' }, '아직 다녀간 손님이 없어요.')),
      row(btn('닫기', 'btn-plain', close))];
  }
  async function take() {
    const r = await call('kids_store_take', {});
    if (r) { if (r.took > 0) { sfx.fruit(); toast(`금고에서 열매 ${r.took}개를 꺼냈어요!`, 2600); } onChange(null); }
    redraw();
  }
  function makeView(m) {
    const c = conf(), know = c.kinds[m.level - 1], room = c.room[m.level - 1], full = nStock(m) + c.batch > room;
    return [h('p', { class: 'wk-lead' }, `한 번 만들면 ${c.batch}개가 나와요. 진열장에 ${nStock(m)}/${room}개가 있어요.`), full ? h('p', { class: 'bank-good' }, '진열장이 가득 찼어요. 손님이 사 가면 더 만들어요.') : null,
      ...goodsOf(m.kind).map((g) => {
        const C = crop(g.crop), have = (data.crops || {})[g.crop] || 0, lack = Math.max(0, g.need - have), n = Math.ceil(lack / C.sell), lock = g.n > know;
        return h('div', { class: 'good' + (lock ? ' lock' : '') }, h('span', { class: 'good-ic', 'aria-hidden': 'true' }, lock ? '🔒' : g.icon), h('div', {}, h('b', {}, g.name), h('span', {}, lock ? `${LEVEL_NAME[g.n - 2]}로 넓히면 배워요` : `하나에 열매 ${g.price}개 · 지금 ${(m.stock || {})[g.id] || 0}개`), lock ? null : h('span', { class: lack ? 'lack' : '' }, `${C.icon} ${C.name} ${g.need}${C.unit}로 ${c.batch}개 (가진 것 ${have}${C.unit})`)),
          lock ? null : lack ? btn(`재료 사기 🍎${n}`, 'btn-soft btn-small', () => mat(g, n), { disabled: busy || data.fruits < n }) : btn('만들기', 'btn-go btn-small', () => play(g), { disabled: busy || full || data.sunday || c.on === false }));
      }),
      h('p', { class: 'note' }, '재료는 내 밭과 마을 들판에서 거두거나 도매상에서 사요. 직접 기른 재료로 만들면 더 많이 남아요.'), row(btn('닫기', 'btn-plain', close))];
  }
  async function mat(g, n) {
    const C = crop(g.crop), r = await call('kids_store_mat', { p_good: g.id, p_n: n });
    if (r) { sfx.fruit(); toast(`${C.icon} ${C.name} ${josa(`${r.got}${C.unit}`, '을', '를')} 샀어요.`, 2400); }
    redraw();
  }
  function play(g) {
    const d = GAMES[g.game];
    go(() => { const e = miniGame({ ...d, pic: g.icon, icon: d.engine === 'taps' ? crop(g.crop).icon : d.icon }, () => made(g)); stopGame = e.stop; return [h('p', { class: 'result-big' }, `${g.icon} ${g.name} 만들기`), h('p', { class: 'jg-stage' }, d.name), ...e.els, row(btn('그만두기', 'btn-plain btn-small', () => { stop(); go(myView); }))]; });
  }
  async function made(g) {
    stop();
    const r = await call('kids_store_make', { p_good: g.id });
    if (r) { sfx.ding(); confetti(); toast(`${g.icon} ${g.name} ${r.made}개를 진열했어요!`, 2800); onChange(null); }
    go(myView);
  }
  function growView(m) {
    const c = conf(), L = m.level, next = L < 3 ? c.cost[L] : 0, [gx, gy] = GRID[L - 1];
    const line = (i) => { const [x, y] = GRID[i]; return `바닥 ${x}×${y}칸, 진열 ${c.room[i]}개, 물건 ${c.kinds[i]}가지`; };
    return [h('p', { class: 'result-big' }, `${LEVEL_NAME[L - 1]} (${L}단계)`), h('p', { class: 'note' }, `바닥 ${gx}×${gy}칸, 진열 ${c.room[L - 1]}개, 물건 ${c.kinds[L - 1]}가지`),
      L < 3 ? sec(`📈 ${LEVEL_NAME[L]}로 넓히기`, h('p', {}, line(L)), h('p', { class: 'note' }, L === 1 ? '벽이 높아지고 옆벽과 깃발 줄이 생겨요. 새 물건을 배우고 냉장고와 손님 탁자를 놓을 수 있어요.' : '가장 큰 가게예요. 등불과 화분이 앞에 놓이고 분수도 놓을 수 있어요.'), row(btn(`🍎 ${next}개를 투자해 넓히기`, 'btn-go', up, { disabled: busy || data.fruits < next })), data.fruits < next ? h('p', { class: 'note' }, `열매 ${next - data.fruits}개가 더 있어야 해요.`) : null)
        : h('p', { class: 'bank-good' }, '가장 큰 가게예요! 이제 멋지게 꾸며 봐요.'),
      sec('🔁 가게 종류 바꾸기', nStock(m) ? h('p', { class: 'note' }, '진열한 물건을 다 판 다음에 바꿀 수 있어요.') : h('div', { class: 'bag-chips' }, ...KIND_IDS.filter((k) => k !== m.kind).map((k) => btn(`${KINDS[k].icon} ${KINDS[k].name} 🍎${c.rekind}`, 'btn-soft btn-small', () => rekind(k), { disabled: busy || data.fruits < c.rekind })))),
      row(btn('닫기', 'btn-plain', close))];
  }
  async function up() {
    const r = await call('kids_store_up', {});
    if (r) { confetti(); sfx.fruit(); toast(`가게가 ${LEVEL_NAME[mine().level - 1]}로 커졌어요!`, 3000); onChange(null); }
    redraw();
  }
  async function rekind(k) { const r = await call('kids_store_kind', { p_kind: k }); if (r) { sfx.fruit(); toast(`이제 ${josa(KINDS[k].name, '이에요', '예요')}!`, 2600); onChange(null); } redraw(); }

  // ---------- 친구 가게 ----------
  function shopView(n, note = null) {
    const s = at(n), c = conf();
    if (!s) return lotView(n);
    const L = Object.entries(s.stock || {}).filter(([id, q]) => q > 0 && GOODS[id]);
    return [purse(), data.sunday ? sunday() : null, h('p', { class: 'result-big' }, `${KINDS[s.kind].icon} ${storeName(s)}`), note ? h('p', { class: 'bank-good' }, note) : null,
      s.full ? h('p', { class: 'bank-good' }, '오늘은 장사가 다 끝났어요. 내일 다시 와요!') : null,
      L.length ? h('div', { class: 'good-list' }, ...L.map(([id, q]) => { const g = GOODS[id]; return h('div', { class: 'good' }, h('span', { class: 'good-ic', 'aria-hidden': 'true' }, g.icon), h('div', {}, h('b', {}, g.name), h('span', {}, `${q}개 남음${g.eat ? ' · 먹으면 배가 조금 불러요' : ''}`)),
        btn(`사기 🍎${g.price}`, 'btn-go btn-small', () => buy(s, id), { disabled: busy || s.full || data.sunday || c.on === false || data.fruits < g.price })); })) : h('p', { class: 'fb-empty' }, '아직 진열한 물건이 없어요. 나중에 다시 와 봐요.'),
      h('p', { class: 'note' }, `내가 낸 열매는 ${s.name || '친구'}의 금고로 들어가요. 한 가게에서 하루에 ${c.friend_day}개까지 살 수 있어요.`), row(btn('장터 그림 보기', 'btn-soft btn-small', () => go(officeView)), btn('닫기', 'btn-plain', close))];
  }
  async function buy(s, id) {
    const g = GOODS[id], r = await call('kids_store_buy', { p_owner: s.id, p_good: id });
    if (!r) { redraw(); return; }
    sfx.fruit(); if (g.eat) sfx.munch();
    onChange({ to: s.id, g: id });
    say(g.eat ? `냠냠, ${g.name} 맛있다!` : `${josa(g.name, '이', '가')} 정말 예뻐요!`);
    go(() => shopView(s.lot, g.eat ? `${g.icon} ${josa(g.name, '을', '를')} 맛있게 먹었어요. 고마워요, ${s.name || '친구'}!` : `${g.icon} ${josa(g.name, '을', '를')} 샀어요. 고마워요, ${s.name || '친구'}!`));
  }

  // ---------- 꾸미기 (아래쪽 판: 바닥 그림과 가구 목록. 위쪽으로 진짜 가게가 바로 바뀌어 보인다) ----------
  function startEdit() {
    const m = mine();
    if (!m || ed) return;
    close();
    ed = { items: (m.items || []).map((e) => ({ ...e })), look: { w: 0, f: 0, c: 0, ...(m.look || {}) }, sel: -1, hold: null, tab: 'shelf', dirty: false, el: null };
    const p = lotAt(m.lot), w = mkW(p.x, p.z);
    village.placePlayer(w.x, w.z + 2.4, Math.PI);
    ed.el = h('div', { class: 'store-edit', role: 'dialog', 'aria-label': '가게 꾸미기' });
    ed.bg = h('div', { class: 'store-edit-bg', onclick: () => { if (ed) { ed.sel = -1; ed.hold = null; drawEdit(); } } });
    document.body.append(ed.bg, ed.el);
    ed.face = village.faceView(0); // 꾸미는 동안에는 가게 앞에서 본다
    ed.zoom = village.view.play.zoom; village.setZoom(innerWidth < innerHeight ? 0.95 : 0.8);
    document.body.classList.add('store-editing');
    drawEdit();
    village.shiftView(Math.min(0.42, ed.el.offsetHeight / innerHeight / 2) - 0.09); // 판 위쪽 빈 곳에 가게가 오게
  }
  const owned = (k) => ((data.mine && data.mine.own) || {})[k] || 0;
  const spare = (k) => owned(k) - ed.items.filter((e) => e.k === k).length;
  function preview() { const m = mine(); ed.dirty = true; village.storeIsle.update({ ...data, stores: list().map((s) => (s.lot === m.lot ? { ...s, look: { ...ed.look }, items: ed.items.map((e) => ({ ...e })) } : s)) }); }
  function tapCell(x, y) {
    const m = mine();
    if (ed.hold) {
      const [w, d] = fixSize(ed.hold.k, ed.hold.r), [gx, gy] = GRID[m.level - 1], e = { ...ed.hold, x: Math.max(0, Math.min(gx - w, x)), y: Math.max(0, Math.min(gy - d, y)) };
      if (!canPlace(ed.items, m.level, e)) { sfx.bonk(); toast('거기에는 놓을 수 없어요. 빈칸을 눌러요.', 1800); return; }
      ed.items.push(e); ed.sel = ed.items.length - 1; ed.hold = null; sfx.pop(); preview(); drawEdit(); return;
    }
    ed.sel = -1; drawEdit();
  }
  function act(k) {
    const e = ed.items[ed.sel], m = mine();
    if (!e) return;
    if (k === 'rot') {
      for (let i = 1; i <= 3; i++) { const q = { ...e, r: (e.r + i) % 4 }, [w, d] = fixSize(q.k, q.r), [gx, gy] = GRID[m.level - 1]; q.x = Math.min(q.x, gx - w); q.y = Math.min(q.y, gy - d); if (canPlace(ed.items, m.level, q, ed.sel)) { ed.items[ed.sel] = q; sfx.tick(); preview(); drawEdit(); return; } }
      toast('여기에서는 돌릴 자리가 없어요.', 1800); return;
    }
    ed.items.splice(ed.sel, 1); ed.sel = -1; sfx.pop();
    if (k === 'move') { ed.hold = { k: e.k, r: e.r }; toast('놓을 칸을 눌러요.', 1600); }
    preview(); drawEdit();
  }
  async function buyFix(id) {
    const f = FIXTURES[id], r = await call('kids_store_fix', { p_fix: id });
    if (!r) { drawEdit(); return; }
    sfx.fruit();
    if (f) { ed.hold = { k: id, r: 0 }; toast(`${josa(f.name, '을', '를')} 샀어요. 놓을 칸을 눌러요!`, 2400); } else { ed.look[id[0]] = Number(id.slice(1)); preview(); toast('새로 바꿨어요!', 1800); }
    drawEdit();
  }
  function drawEdit() {
    if (!ed || !ed.el) return;
    const m = mine(), [gx, gy] = GRID[m.level - 1], e = ed.items[ed.sel], scroll = ed.el.querySelector('.se-list'), sx = scroll ? scroll.scrollTop : 0;
    const grid = h('div', { class: 'se-grid' + (ed.hold ? ' hold' : ''), style: `--gx:${gx};--gy:${gy};background-color:${FLOORS[ed.look.f][1]}`, role: 'grid', 'aria-label': '가게 바닥. 위쪽이 뒷벽이에요' });
    for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) grid.append(h('button', { type: 'button', class: 'se-cell', style: `grid-area:${y + 1}/${x + 1}`, 'aria-label': `${y + 1}째 줄 ${x + 1}째 칸`, onclick: () => tapCell(x, y) }));
    ed.items.map((q, i) => [q, i]).sort((a, b) => FIXTURES[a[0].k].layer - FIXTURES[b[0].k].layer).forEach(([q, i]) => {
      const f = FIXTURES[q.k], [w, d] = fixSize(q.k, q.r);
      grid.append(h('button', { type: 'button', class: `se-item l${f.layer}${i === ed.sel ? ' on' : ''}${f.slots ? ' shelf' : ''}`, style: `grid-area:${q.y + 1}/${q.x + 1}/${q.y + 1 + d}/${q.x + 1 + w}`, 'aria-label': f.name, onclick: (ev) => { if (ed.hold) { const b = ev.currentTarget.getBoundingClientRect(); tapCell(q.x + Math.floor(((ev.clientX - b.left) / b.width) * w), q.y + Math.floor(((ev.clientY - b.top) / b.height) * d)); return; } ed.sel = i; sfx.tick(); drawEdit(); } },
        h('span', { 'aria-hidden': 'true' }, f.icon), h('i', { class: `dir d${q.r}`, 'aria-hidden': 'true' })));
    });
    const T = [['shelf', '진열장'], ['deco', '꾸밈'], ['w', '벽지'], ['f', '바닥'], ['c', '천 색']];
    const card = (id) => { const f = FIXTURES[id], n = spare(id), lock = f.lv > m.level; return h('div', { class: 'se-card' + (lock ? ' lock' : '') }, h('span', { class: 'se-ic', 'aria-hidden': 'true' }, lock ? '🔒' : f.icon), h('div', {}, h('b', {}, f.name), h('small', {}, lock ? `${LEVEL_NAME[f.lv - 1]}부터 놓아요` : `${f.w}×${f.d}칸 · 꾸밈 ${f.pts}점`)),
      lock ? null : n > 0 ? btn(`놓기 (${n})`, 'btn-go btn-small', () => { ed.hold = { k: id, r: 0 }; ed.sel = -1; sfx.tick(); drawEdit(); }) : btn(`🍎 ${f.price}`, 'btn-soft btn-small', () => buyFix(id), { disabled: busy || data.fruits < f.price || owned(id) >= 6, 'aria-label': `${f.name} 열매 ${f.price}개에 사기` })); };
    const paper = (kind, i) => { const [name, col] = (kind === 'w' ? WALLS : FLOORS)[i], have = i < 2 || owned(kind + i), on = ed.look[kind] === i; return h('button', { type: 'button', class: `se-paper p-${kind}${i}${on ? ' on' : ''}`, style: `--c:${col}`, disabled: !have && (busy || data.fruits < conf().paper), onclick: () => { if (have) { ed.look[kind] = i; sfx.tick(); preview(); drawEdit(); } else buyFix(kind + i); } }, h('i', {}), h('b', {}, name), h('small', {}, on ? '쓰는 중' : have ? '고르기' : `🍎 ${conf().paper}`)); };
    const items = ed.tab === 'shelf' ? FIX_IDS.filter((k) => FIXTURES[k].slots).map(card) : ed.tab === 'deco' ? FIX_IDS.filter((k) => !FIXTURES[k].slots).map(card)
      : ed.tab === 'c' ? CLOTHS.map((c, i) => h('button', { type: 'button', class: 'se-paper cloth' + (ed.look.c === i ? ' on' : ''), style: `--c:${c}`, 'aria-label': `천 색 ${i + 1}`, onclick: () => { ed.look.c = i; sfx.tick(); preview(); drawEdit(); } }, h('i', {}), h('small', {}, ed.look.c === i ? '쓰는 중' : '고르기'))) : (ed.tab === 'w' ? WALLS : FLOORS).map((_, i) => paper(ed.tab, i));
    const pts = ed.items.reduce((a, q) => a + FIXTURES[q.k].pts, 0) + (ed.look.w >= 2 ? 3 : 0) + (ed.look.f >= 2 ? 3 : 0);
    ed.el.replaceChildren(h('div', { class: 'se-head' }, h('b', {}, '🎨 가게 꾸미기'), h('span', { class: 'pill' }, `🍎 ${data.fruits}`), h('span', { class: 'pill' }, `꾸밈 ${pts}점`), btn('다 했어요', 'btn-go btn-small', () => endEdit())),
      h('div', { class: 'se-body' }, h('div', { class: 'se-left' }, h('p', { class: 'se-wall', 'aria-hidden': 'true' }, '뒷벽'), grid, h('div', { class: 'se-acts' }, e ? [btn('🔄 돌리기', 'btn-soft btn-small', () => act('rot')), btn('✋ 옮기기', 'btn-soft btn-small', () => act('move')), btn('📥 치우기', 'btn-plain btn-small', () => act('put'))]
        : ed.hold ? [h('span', { class: 'se-tip' }, `${FIXTURES[ed.hold.k].icon} 놓을 칸을 눌러요`), btn('🔄', 'btn-soft btn-small', () => { ed.hold.r = (ed.hold.r + 1) % 4; sfx.tick(); toast(['앞을 보게', '오른쪽을 보게', '뒤를 보게', '왼쪽을 보게'][ed.hold.r] + ' 놓아요.', 1300); }, { 'aria-label': '돌리기' }), btn('그만', 'btn-plain btn-small', () => { ed.hold = null; drawEdit(); })] : h('span', { class: 'se-tip' }, '가구를 누르면 옮기거나 돌려요'))),
        h('div', { class: 'se-right' }, h('div', { class: 'se-tabs', role: 'tablist' }, ...T.map(([id, t]) => h('button', { type: 'button', role: 'tab', class: ed.tab === id ? 'on' : '', 'aria-selected': ed.tab === id ? 'true' : 'false', onclick: () => { ed.tab = id; drawEdit(); } }, t))), h('div', { class: 'se-list' + (['w', 'f', 'c'].includes(ed.tab) ? ' papers' : '') }, ...items))));
    const l2 = ed.el.querySelector('.se-list'); if (l2 && ed.lastTab === ed.tab) l2.scrollTop = sx; ed.lastTab = ed.tab;
  }
  async function endEdit(quiet = false) {
    if (!ed) return;
    const e = ed;
    e.el.remove(); e.bg.remove(); document.body.classList.remove('store-editing'); village.setZoom(e.zoom || 1); village.shiftView(0); village.faceView(e.face || 0);
    if (e.dirty) {
      busy = false;
      ed = null;
      const r = await call('kids_store_save', { p_look: e.look, p_items: e.items });
      if (r) { onChange(null); if (!quiet) toast('가게를 꾸몄어요! 손님들이 좋아할 거예요.', 2400); } else village.storeIsle.update(data);
    } else { ed = null; village.storeIsle.update(data); }
  }

  // ---------- 문 ----------
  function onDoor(id) {
    if (id === 'mk_office') { show('🏪 장터 사무소', officeView); return true; }
    if (id === 'mk_ware') { show('📦 도매상', () => { const m = mine(); if (m) { tab = 'make'; return myView(); } return [purse(), h('p', { class: 'result-big' }, '가게 재료를 파는 곳이에요'), h('p', {}, '가게를 차리면 여기에서 물건 만들 재료를 살 수 있어요. 먼저 장터 사무소에서 빈터를 골라 봐요.'), row(btn('🏪 빈터 고르기', 'btn-go', () => go(officeView)), btn('닫기', 'btn-plain', close))]; }); return true; }
    const q = /^st_(\d+)$/.exec(String(id));
    if (!q) return false;
    const n = Number(q[1]);
    if (ed) return true;
    tab = 'home';
    show(at(n) ? '🏪 진숲 장터' : '🌱 빈터', () => { const s = at(n), m = data.mine; return !s ? lotView(n) : m && m.lot === n ? myView() : shopView(n); });
    return true;
  }
  function promptAct(id) {
    const q = /^st_(\d+)$/.exec(String(id));
    if (!q) return '들어가기';
    const s = at(Number(q[1]));
    return !s ? (data && data.mine ? '보기' : '가게 차리기') : data && data.mine && data.mine.lot === s.lot ? '내 가게' : '물건 보기';
  }
  // 오늘 미션: 가게가 있는 아이만
  async function mission() {
    try { await load(); } catch (e) { return null; }
    const m = mine();
    if (!m || data.sunday || conf().on === false) return null;
    const n = nStock(m);
    return { icon: '🏪', title: '내 가게', sub: m.till ? `금고에 열매 ${m.till}개가 있어요` : n ? `물건 ${n}개를 팔고 있어요 · 오늘 ${m.today}개 벌었어요` : '진열장이 비었어요. 물건을 만들어 봐요', done: !m.till && n > 0, state: m.till ? '금고 열기' : n ? '장사 중' : '만들기', go: () => openMine() };
  }
  function openMine() { tab = 'home'; if (mine() || !data) show('🏪 내 가게', myView); else show('🏪 장터 사무소', officeView); }
  // 친구가 가게를 바꾸거나 내 물건을 샀다 (js/net.js mkt)
  function onNet(p, name) {
    if (p.to && p.to === me() && p.g && GOODS[p.g]) { toast(`🏪 ${josa(name || '친구', '이', '가')} 내 가게에서 ${josa(GOODS[p.g].name, '을', '를')} 샀어요!`, 4200); sfx.fruit(); }
    if (!ed && !busy && (inMarket() || p.to === me())) load().then(() => { if (body && body.isConnected && modal.isOpen && !stopGame) redraw(); }).catch(() => {});
  }
  return { load, onDoor, promptAct, mission, openMine, onNet, endEdit, get editing() { return !!ed; }, get data() { return data; }, reset: () => { if (ed) { ed.el.remove(); ed.bg.remove(); village.shiftView(0); village.faceView(ed.face || 0); ed = null; document.body.classList.remove('store-editing'); } data = null; if (village.storeIsle) village.storeIsle.update({ stores: [] }); } };
}
