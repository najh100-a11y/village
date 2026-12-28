// 진숲 어린이 마을 — 진숲 스키장 창: 종목 고르기, 장비 가게(내 장비 사기, 색과 무늬), 기록판과 배지, 배워요 (2026-12-28)
// 목사님: "스키장과 썰매장 만들어서 썰매, 스키, 스노보드 등을 다채로운 방식으로 탈 수 있게 해줘. 겨울 스포츠모드!!"
// 값과 기록은 모두 서버(sql/2026-12-28-snow.sql)가 정한다. 눈 위를 달리는 것은 js/snow.js가 한다. 여기서는 타기 전과 타고 난 뒤를 맡는다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message, store } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { EVENTS, EVENT_IDS, GEAR, BUY_IDS, COLORS, PATTERNS, SLOPES, laneOf, showVal, BADGES, BADGE_IDS } from './snow-data.js';
import { drawGear } from './snowgear.js';

const VERSE = ['눈을 양털 같이 내리시며 서리를 재 같이 흩으시며', '시편 147편 16절, 개역한글'];
const TITLE = '⛷️ 진숲 스키장';
const LENT = { sled: { color: 0, pat: 1 }, tube: { color: 4, pat: 1 }, ski: { color: 4, pat: 1 }, board: { color: 1, pat: 5 }, bob: { color: 3, pat: 1 }, luge: { color: 7, pat: 0 }, skel: { color: 6, pat: 0 } }; // 그냥 빌려주는 장비의 색과 무늬
const ZONES = [['ski', '⛷️ 스키 산'], ['sled', '🛷 썰매장']];
const SLOPE_SUB = { easy: '넓고 완만해요. 처음이라면 여기부터 타요.', mid: '굽이가 많고 조금 가팔라요.', steep: '가장 높고 가팔라요. 몸이 붕 뜨는 언덕도 있어요.' };
// 종목마다 타는 법
const HOW = {
  sled: [['돌기', '조종간을 옆으로 끌면 몸을 기울여 그쪽으로 돌아요.'], ['빨라지기', "'몸 낮추기'를 누르고 있으면 빨라져요. 파란 얼음판을 밟으면 더 빨라져요."], ['비키기', '눈더미에 닿으면 느려지니 미리 비켜요.']],
  tube: [['벽 타기', '조종간을 옆으로 끌면 둥근 벽을 타고 올라요. 손을 놓으면 저절로 내려와요.'], ['눈꽃 모으기', '눈꽃이 놓인 쪽으로 미리 움직여요. 모두 스물네 개예요.'], ['빙글', "'빙글!'을 누르면 튜브가 돌아요."]],
  bob: [['밀기', "처음에는 '밀기!'를 빠르게 여러 번 눌러요. 세게 밀수록 빨리 달려요."], ['줄 타기', '흰 점이 초록 칸에 오래 머물게 조종간을 끌어요. 그 줄이 가장 빨라요.'], ['흔들릴 때', "'흔들림 잡기'를 누르면 썰매가 가라앉아요. 오래 누르면 조금 느려져요."]],
  free: [['돌기', '조종간을 옆으로 끌면 돌아요. 옆으로 크게 돌수록 느려져요.'], ['빨라지고 멈추기', '위로 끌면 몸을 낮춰 빨라지고, 아래로 끌면 눈을 밀며 멈춰요.'], ['뛰기', "'뛰기'를 눌렀다가 언덕 끝에서 놓으면 높이 떠요."]],
  slalom: [['깃발 지나기', '색이 같은 깃발 두 개 사이로 지나가요. 빨강 다음은 파랑이에요.'], ['미리 돌기', '깃발에 닿기 전에 다음 깃발 쪽으로 몸을 돌려요.'], ['놓치면', '깃발 하나를 놓칠 때마다 2초가 더해져요.']],
  down: [['몸 낮추기', '조종간을 위로 끌면 바람을 덜 받아 빨라져요.'], ['깃발 지나기', '깃발 여섯 쌍 사이로 지나가요. 하나를 놓치면 2초가 더해져요.'], ['굽이', '빠를수록 넓게 돌아요. 굽이에 들기 전에 미리 돌아요.']],
  park: [['뛰기', "점프대에 오를 때 '뛰기'를 누르고 있다가 파란 끝줄에서 놓아요."], ['묘기', '공중에서 옆으로 끌면 돌고 위아래로 끌면 뒤집어요. 단추를 누르면 장비를 잡아요.'], ['내려앉기', '땅이 가까워지면 조종간을 놓아요. 그러면 몸이 바로 서요.']],
  pipe: [['힘 모으기', "벽을 오를 때 '무릎 굽히기'를 누르고 있다가 파란 벽 끝에서 놓아요."], ['공중에서', '옆으로 끌면 더 돌고, 위아래로 끌면 뒤집어요. 단추를 누르면 보드를 잡아요.'], ['이어 가기', '벽을 옮겨 다니며 여러 가지 묘기를 섞으면 점수가 커져요.']],
  jump: [['미끄러지기', '도움닫기 길에서는 저절로 몸을 낮춰요.'], ['뛰기', "도약대 끝에 닿기 바로 전에 '뛰기'를 눌러요."], ['날기', '흰 점이 초록 칸에 머물게 몸을 숙이거나 들어요.'], ['내려앉기', "눈이 가까워지면 '착지 자세'를 눌러 한 발을 앞으로 내밀어요."]],
};

export function createSnowUI({ village, rpc, getToken, onFruits, onSessionLost, openSheet, enabled = () => true, snow, ensureOpen = async () => true, before = () => {}, onNews = () => {}, openBank = null, meName = () => '' }) {
  let data = null, body = null, busy = false, loading = null, tab = 'ride', view = null, board = 'week', zone = 'ski', evB = 'sled';
  let mode = store.get('snow_mode') === 'real' ? 'real' : 'easy', slope = SLOPES.includes(store.get('snow_slope')) ? store.get('snow_slope') : 'easy';
  const lifted = new Set(); // 리프트를 타고 올라가는 길은 놀 때마다 산과 썰매장에서 처음 한 번만 보여 준다
  const owned = (g) => ((data && data.owned) || []).find((o) => o.gear === g) || null;
  const lookOf = (g) => { const o = owned(g); return o ? { color: o.color, pat: o.pat } : LENT[g]; };
  const price = (g) => ((data && data.prices) || {})[g] || GEAR[g].buy;
  const gearFor = (ev) => { const L = EVENTS[ev].gears, s = store.get(`snow_gear_${ev}`); return L.includes(s) ? s : L[0]; };
  const bestOf = (ev, k = 'best') => { const m = data && data.mine && data.mine[k]; return m && m[ev] != null ? m[ev] : null; };

  function apply(r) {
    data = r;
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (village.snowPark) village.snowPark.setBoard(r.week || {});
  }
  async function load() {
    if (!enabled() || !getToken()) return null;
    if (loading) return loading;
    loading = (async () => {
      try { apply(await rpc('kids_snow', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); else throw e; } finally { loading = null; }
    })();
    return loading;
  }

  // ---------- 창 ----------
  async function open(t = 'ride', z = null) {
    tab = t; view = null; if (z) zone = z;
    body = h('div', { class: 'talk sf-ui sn-ui bank' }, h('p', { class: 'fb-empty' }, '스키장으로 가는 중…'));
    openSheet(TITLE, body, 'bank-sheet');
    try { await load(); } catch (e) { body.replaceChildren(h('p', { class: 'fb-empty' }, message(e))); return; }
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '스키장이 아직 열리지 않았어요.')); return; }
    if (!modal.isOpen || !body.isConnected) return;
    if (firstVisit('snow')) {
      body.replaceChildren(guideCard('snow'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => redraw(true) }, '알겠어요')));
      return;
    }
    redraw(true);
  }
  function redraw(top = false) {
    if (!body || !body.isConnected || !data) return;
    const V = { ride: rideView, shop: shopView, board: boardView, learn: learnView };
    body.replaceChildren(...(view ? view() : [tabs(), ...V[tab]()]).filter(Boolean));
    if (top) { const sc = document.getElementById('modalBody'); if (sc) sc.scrollTop = 0; }
  }
  const go = (t) => { tab = t; view = null; redraw(true); };
  const close = () => modal.close();
  const closeRow = () => h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: close }, '닫기'));
  const tabRow = (list, cur, on) => h('div', { class: 'trade-tabs', role: 'tablist' }, list.map(([id, label]) => h('button', { type: 'button', role: 'tab', class: cur === id ? 'on' : '', 'aria-selected': cur === id ? 'true' : 'false', onclick: () => on(id) }, label)));
  const tabs = () => tabRow([['ride', '❄️ 타러 가기'], ['shop', '🛒 장비 가게'], ['board', '🏆 기록판'], ['learn', '📖 배워요']], tab, go);
  function pic(g, L, H = 120) { // 장비 그림
    const c = document.createElement('canvas'), W = Math.round(H * 1.3), k = 2; c.width = W * k; c.height = H * k; c.className = 'sn-pic'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${COLORS[L.color][0]} ${GEAR[g].name}`);
    const x = c.getContext('2d'); drawGear(x, W * k, H * k, g, L.color, L.pat); return c;
  }

  // ---------- 타러 가기 ----------
  function rideView() {
    const card = (ev) => {
      const E = EVENTS[ev], b = bestOf(ev);
      return h('button', { type: 'button', class: 'sn-ev', onclick: () => pickEvent(ev) },
        h('span', { class: 'sn-ei', 'aria-hidden': 'true' }, E.icon), h('span', { class: 'sn-et' }, h('b', {}, E.name), h('span', {}, E.sub)), b != null ? h('small', {}, `내 기록 ${showVal(ev, b)}`) : null);
    };
    return [
      tabRow(ZONES, zone, (z) => { zone = z; redraw(); }),
      h('div', { class: 'sn-evs' }, EVENT_IDS.filter((e) => EVENTS[e].zone === zone).map(card)),
      h('p', { class: 'note' }, '장비는 모두 그냥 빌려 타요. 안전모도 꼭 씌워 줘요. 넘어져도 툭툭 털고 다시 일어나면 돼요.'),
      closeRow()];
  }
  function pickEvent(ev) {
    zone = EVENTS[ev].zone;
    view = () => {
      const E = EVENTS[ev], g = gearFor(ev), b = bestOf(ev), wk = ((data.week || {})[ev] || [])[0];
      const md = (id, label, sub) => h('button', { type: 'button', class: 'ar-mode' + (mode === id ? ' on' : ''), 'aria-pressed': mode === id ? 'true' : 'false', onclick: () => { mode = id; store.set('snow_mode', id); sfx.tick(); redraw(); } }, h('b', {}, label), h('span', {}, sub));
      return [
        h('section', { class: 'bank-sec sn-go' }, h('div', { class: 'sf-gopic' }, pic(g, lookOf(g), 150)),
          h('div', { class: 'sf-goinfo' }, h('p', { class: 'result-big' }, `${E.icon} ${ev === 'free' ? laneOf[slope].name : E.name}`), h('p', {}, E.sub),
            b != null || wk ? h('p', { class: 'note' }, [b != null ? `내 기록 ${showVal(ev, b)}` : '', wk ? `이번 주 으뜸 ${wk.name} ${showVal(ev, wk.val)}` : ''].filter(Boolean).join(' · ')) : null,
            h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => ride(ev) }, '🚦 타러 가기'), h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { view = null; redraw(true); } }, '다른 종목')))),
        ev === 'free' ? h('section', { class: 'bank-sec' }, h('h3', {}, '어느 슬로프로 갈까요?'), h('div', { class: 'ar-modes sn-slopes' }, SLOPES.map((s) => h('button', { type: 'button', class: 'ar-mode' + (slope === s ? ' on' : ''), 'aria-pressed': slope === s ? 'true' : 'false', style: `--c:${laneOf[s].col}`, onclick: () => { slope = s; store.set('snow_slope', s); sfx.tick(); redraw(); } }, h('b', {}, h('i', { 'aria-hidden': 'true' }), `${laneOf[s].name} · ${laneOf[s].level}`), h('span', {}, SLOPE_SUB[s]))))) : null,
        E.gears.length > 1 ? h('section', { class: 'bank-sec' }, h('h3', {}, '무엇을 탈까요?'), h('div', { class: 'sf-picks', role: 'group', 'aria-label': '탈 장비' }, E.gears.map((k) => h('button', { type: 'button', class: 'sf-pick' + (k === g ? ' on' : ''), 'aria-pressed': k === g ? 'true' : 'false', onclick: () => { store.set(`snow_gear_${ev}`, k); sfx.pop(); redraw(); } }, pic(k, lookOf(k), 84), h('b', {}, GEAR[k].name), h('span', {}, owned(k) ? '내 장비' : '그냥 빌려요')))), h('p', { class: 'note' }, GEAR[g].about)) : null,
        ev === 'tube' ? null : h('section', { class: 'bank-sec' }, h('h3', {}, '어떻게 탈까요?'), h('div', { class: 'ar-modes' }, md('easy', '🙂 쉬운 타기', '몸이 덜 흔들리고 잘 넘어지지 않아요.'), md('real', '🧭 진짜 타기', ev === 'sled' ? '숲 친구들이 훨씬 빨라져요.' : '스스로 균형을 잡아요. 서두르면 넘어지기도 해요.'))),
        h('section', { class: 'bank-sec' }, h('h3', {}, '타는 법'), h('ol', { class: 'guide-steps sf-how' }, HOW[ev].map(([a, c]) => h('li', {}, h('b', {}, a), h('span', {}, c)))), h('p', { class: 'note' }, '자판으로는 화살표로 움직이고 스페이스로 단추를 눌러요.')),
        closeRow()];
    };
    sfx.pop(); redraw(true);
  }

  // ---------- 장비 가게 ----------
  function shopView() {
    const card = (g) => {
      const o = owned(g), L = lookOf(g);
      return h('div', { class: 'ar-plane sf-item' + (o ? ' mine' : '') }, h('div', { class: 'ar-pic-box sf-picbox' }, pic(g, L, 140)),
        h('div', { class: 'ar-info' }, h('b', {}, GEAR[g].name, o ? h('span', { class: 'ar-tag' }, '내 장비') : null), h('p', {}, GEAR[g].about),
          h('div', { class: 'ar-acts' }, o ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => paintShop(g, 'look') }, '🎨 색과 무늬 바꾸기') : h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => paintShop(g, 'buy') }, `🛒 고르기 · 열매 ${price(g)}개`))));
    };
    return [
      h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`), h('span', { class: 'pill' }, `🎿 내 장비 ${(data.owned || []).length}/${BUY_IDS.length}`)),
      h('p', { class: 'note' }, '빌린 장비로도 모든 종목을 탈 수 있고 빠르기도 똑같아요. 내 장비를 사면 색과 무늬를 마음대로 꾸며 타요.'),
      h('div', { class: 'ar-planes' }, BUY_IDS.map(card)),
      h('p', { class: 'note' }, '장비는 진숲 목공소에서 만들어요. 낸 열매 가운데 세금은 마을 살림 통장에, 나머지는 진숲 목공소 통장에 들어가요.'),
      openBank ? h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); openBank(); } }, '🏦 진숲 목공소 통장 보기')) : null,
      closeRow()];
  }
  function paintShop(g, why) {
    let { color, pat } = lookOf(g);
    const big = h('div', { class: 'ar-pic-big sf-big-pic' }), name = h('p', { class: 'ar-cname' });
    const draw = () => { big.replaceChildren(pic(g, { color, pat }, 210)); name.textContent = `${COLORS[color][0]} · ${PATTERNS[pat][0]}`; };
    const mark = (list, k) => list.forEach((s, i) => { s.classList.toggle('on', i === k); s.setAttribute('aria-pressed', i === k ? 'true' : 'false'); });
    const sw = COLORS.map(([n, a, b], i) => h('button', { type: 'button', class: 'ar-sw' + (i === color ? ' on' : ''), style: `--b:${a};--t:${b}`, 'aria-label': n, 'aria-pressed': i === color ? 'true' : 'false', onclick: () => { color = i; mark(sw, i); sfx.tick(); draw(); } }));
    const dk = PATTERNS.map(([n], i) => h('button', { type: 'button', class: 'sf-deck' + (i === pat ? ' on' : ''), 'aria-pressed': i === pat ? 'true' : 'false', onclick: () => { pat = i; mark(dk, i); sfx.tick(); draw(); } }, n));
    draw();
    const short = price(g) - data.fruits, nodes = [
      h('p', { class: 'result-big' }, GEAR[g].name), big, name,
      h('div', { class: 'ar-sws', role: 'group', 'aria-label': '색' }, sw), h('div', { class: 'sf-decks', role: 'group', 'aria-label': '무늬' }, dk),
      why === 'buy' && short > 0 ? h('p', { class: 'bank-warn' }, `열매가 ${short}개 더 있어야 살 수 있어요.`) : null,
      why === 'buy' ? h('p', { class: 'note' }, '색과 무늬는 산 뒤에도 값 없이 바꿀 수 있어요.') : null,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => go('shop') }, '돌아가기'),
        why === 'buy' ? h('button', { class: 'btn btn-go', type: 'button', disabled: short > 0, onclick: () => send('kids_snow_buy', g, color, pat) }, `🛒 열매 ${price(g)}개로 사기`) : h('button', { class: 'btn btn-go', type: 'button', onclick: () => send('kids_snow_look', g, color, pat) }, '🎨 이대로 바꾸기'))];
    view = () => nodes; redraw(true);
  }
  async function send(fn, g, color, pat) {
    if (busy) return; busy = true;
    try {
      apply(await rpc(fn, { p_token: getToken(), p_gear: g, p_color: color, p_pat: pat }));
      if (fn === 'kids_snow_buy') { sfx.fruit(); confetti(); toast(`${GEAR[g].icon} ${josa(GEAR[g].name, '이', '가')} 내 장비가 됐어요!`, 3200); onNews(GEAR[g].name); } else { sfx.pop(); toast('장비를 새로 칠했어요.', 2200); }
      go('shop');
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3200);
    } finally { busy = false; }
  }

  // ---------- 기록판 ----------
  const badgeTile = (id, got) => h('div', { class: 'ar-badge' + (got ? ' got' : '') }, h('span', { class: 'ar-bi', 'aria-hidden': 'true' }, got ? BADGES[id].icon : '🔒'), h('b', {}, BADGES[id].name), h('span', {}, BADGES[id].how));
  function boardView() {
    const E = EVENTS[evB], list = ((board === 'week' ? data.week : data.all) || {})[evB] || [], me = meName(), got = new Set(data.badges || []), M = data.mine || {}, evs = EVENT_IDS.filter((e) => EVENTS[e].by);
    return [
      h('section', { class: 'bank-sec' }, h('h3', {}, '🏆 종목마다 으뜸'),
        h('div', { class: 'sn-chips', role: 'tablist', 'aria-label': '종목' }, evs.map((e) => h('button', { type: 'button', role: 'tab', class: e === evB ? 'on' : '', 'aria-selected': e === evB ? 'true' : 'false', onclick: () => { evB = e; sfx.tick(); redraw(); } }, `${EVENTS[e].icon} ${EVENTS[e].name}`))),
        tabRow([['week', '이번 주'], ['all', '모든 기록']], board, (b) => { board = b; redraw(); }),
        list.length ? h('ol', { class: 'ar-board sf-board' }, list.map((r, i) => h('li', { class: r.name === me ? 'me' : '' }, h('span', { class: 'ar-rank' }, i < 3 ? ['🥇', '🥈', '🥉'][i] : `${i + 1}`), h('span', { class: 'ar-who' }, r.name, h('small', {}, `${(GEAR[r.gear] || {}).name || ''}${r.easy ? '' : ' · 진짜 타기'}`)), h('b', {}, showVal(evB, r.val)))))
          : h('p', { class: 'note' }, board === 'week' ? '이번 주에는 아직 탄 친구가 없어요. 첫 기록을 남겨 봐요!' : '아직 기록이 없어요.'),
        h('p', { class: 'note' }, E.by === 'time' ? '걸린 시간이 짧을수록 위에 올라가요. 친구마다 가장 좋은 기록 하나만 올려요.' : '점수가 높을수록 위에 올라가요. 100점이 가장 높고, 친구마다 가장 좋은 기록 하나만 올려요.')),
      h('section', { class: 'bank-sec' }, h('h3', {}, '📋 내 기록'),
        M.runs ? h('ul', { class: 'fd-facts' }, h('li', {}, `지금까지 ${M.runs}번 탔어요`), evs.filter((e) => bestOf(e) != null).map((e) => h('li', {}, `${EVENTS[e].icon} ${EVENTS[e].name} ${showVal(e, bestOf(e))}`))) : h('p', {}, '아직 타 보지 않았어요. 눈썰매부터 타 볼까요?')),
      h('section', { class: 'bank-sec' }, h('h3', {}, `🏅 겨울 배지 ${got.size}/${BADGE_IDS.length}`), h('div', { class: 'ar-badges' }, BADGE_IDS.map((b) => badgeTile(b, got.has(b))))),
      closeRow()];
  }

  // ---------- 배워요 (확인한 자료는 README '진숲 스키장'에 적었다) ----------
  function learnView() {
    const sec = (title, ...ps) => h('section', { class: 'bank-sec' }, h('h3', {}, title), ps.map((p) => h('p', {}, p)));
    return [
      sec('⛷️ 스키는 어떻게 미끄러지고 돌까요?',
        '스키가 눈을 문지르면 열이 나서 눈이 아주 조금 녹아요. 그 얇은 물 위로 스키가 미끄러져요.',
        '스키는 옆이 안쪽으로 살짝 들어간 모양이에요. 그래서 기울여 날을 세우면 둥글게 휘며 돌아요. 날로만 매끈하게 돌면 속도를 거의 잃지 않고, 옆으로 밀리며 돌면 느려져요.',
        '스노보드는 왼발을 앞에 두고 타는 사람도 있고 오른발을 앞에 두고 타는 사람도 있어요. 왼발이 앞이면 레귤러, 오른발이 앞이면 구피라고 불러요.'),
      sec('🚩 회전과 활강',
        '올림픽 알파인 스키 가운데 회전은 깃발이 가장 촘촘해요. 선수는 시속 64킬로미터쯤으로 깃발 사이를 재빨리 돌아 나가요. 깃발을 빠뜨리고 되돌아가 지나지 않으면 실격이에요. 우리 마을에서는 하나에 2초를 더해요.',
        '활강은 가장 빠른 종목이에요. 시속 128킬로미터를 넘기기도 해요. 회전은 두 번 탄 시간을 더하지만 활강은 단 한 번만 타요.'),
      sec('🌙 하프파이프와 점프',
        '올림픽 하프파이프는 벽 높이가 6.7미터쯤 돼요. 심판이 저마다 100점까지 점수를 주고, 가장 높은 점수와 가장 낮은 점수를 뺀 나머지를 평균 내요. 여러 번 타서 가장 좋은 한 번만 쳐요.',
        '점프대에서는 도는 각도로 묘기 이름을 불러요. 반 바퀴는 180, 한 바퀴는 360, 한 바퀴 반은 540이에요.'),
      sec('🦅 스키점프',
        '언덕이 평평해지기 시작하는 곳에 K 기준점이 있어요. 거기까지 날면 거리 점수 60점을 받고, 더 멀리 날면 점수가 늘어요.',
        '심판 다섯 사람은 나는 모습과 내려앉는 모습을 보고 20점까지 줘요. 선수는 대부분 스키 앞을 벌려 V 모양을 만들고, 내려앉을 때는 한 발을 앞으로 내밀어요. 이 자세를 텔레마크라고 해요.'),
      sec('🧊 얼음 위의 썰매 셋',
        '루지는 누워서 발부터 내려가요. 손으로 얼음을 밀어 출발하고 몸무게를 옮겨 방향을 잡아요. 시속 120에서 145킬로미터까지 나와요.',
        '스켈레톤은 40미터쯤 달려가다 엎드려 머리부터 내려가고, 시속 130킬로미터를 넘겨요.',
        '봅슬레이는 여럿이 50미터쯤 밀고 달리다가 올라타요. 앞사람이 안에 있는 줄로 방향을 잡고 맨 뒷사람이 브레이크를 당겨요.'),
      sec('🛟 진짜 눈밭에서는 꼭 지켜요',
        '타기 전에 준비운동을 하고 안전모와 보호대를 갖춰요. 처음이라면 기초 강습부터 받고, 내 실력에 맞는 슬로프에서 타요. 속도를 줄이지 않고 곧장 내려가면 부딪히기 쉬워요.',
        '슬로프 한가운데에서 쉬지 않아요. 쉬고 싶으면 가장자리로 비켜서요. 피곤하면 멈추고 몸을 녹여요.',
        '눈썰매를 탈 때도 안전모와 무릎 보호대를 하고 물이 스미지 않는 겉옷을 입어요. 어른에게 방향을 바꾸는 법과 멈추는 법을 먼저 배워요.'),
      h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${VERSE[0]}"`), h('cite', {}, VERSE[1])),
      closeRow()];
  }

  // ---------- 타기 ----------
  async function ride(ev) {
    const S = snow();
    if (busy || !S || S.riding) return;
    if (!(await ensureOpen())) return;
    const E = EVENTS[ev], g = gearFor(ev), z = E.zone, lift = !lifted.has(z) && ev !== 'bob';
    close(); before();
    if (lift) lifted.add(z);
    let told = false, toMenu = false;
    S.start({
      ev, gear: g, slope: ev === 'free' ? slope : null, easy: ev === 'tube' ? true : mode === 'easy', look: lookOf(g), ride: lift,
      onRun: async (r, note) => {
        const was = bestOf(ev);
        try {
          const q = await rpc('kids_snow_run', { p_token: getToken(), p_event: ev, p_gear: g, p_val: r.val, p_easy: !!r.easy,
            p_info: { secs: r.secs, vmax: r.vmax, falls: r.falls, spin: r.spin, flip: r.flip, rank: r.rank || null, miss: r.miss == null ? null : r.miss, flakes: r.flakes == null ? null : r.flakes, dist: r.dist || null, slope: r.slope || null } });
          apply(q);
          const nb = (q.new || []).filter((b) => BADGES[b]), k = E.by ? ((q.week || {})[ev] || []).findIndex((x) => x.name === meName()) : -1;
          if (nb.length) { sfx.success(); confetti(); toast(`🏅 새 배지: ${nb.map((b) => `${BADGES[b].icon} ${BADGES[b].name}`).join(', ')}`, 3600); }
          note(q.skipped ? '' : q.record && was != null ? `🏆 내 새 기록이에요! 전에는 ${showVal(ev, was)}였어요.` : k >= 0 && k < 10 ? `이번 주 기록판에서 ${k + 1}등이에요.` : '');
        } catch (e) {
          if (e.code === 'SESSION') { onSessionLost(); return; }
          if (!told) { told = true; toast(`기록을 남기지 못했어요. ${message(e)}`, 3400); }
        }
      },
      onEnd: (sum) => { if (!toMenu) setTimeout(() => toast(sum.runs.length ? `⛄ ${sum.runs.length}번 신나게 탔어요. 또 와요!` : '⛄ 광장으로 돌아왔어요.', 2400), 200); },
      onMenu: () => { toMenu = true; tab = 'ride'; view = null; zone = z; body = h('div', { class: 'talk sf-ui sn-ui bank' }); openSheet(TITLE, body, 'bank-sheet'); redraw(true); },
    });
  }

  function onDoor(id) {
    if (id === 'snow_go') open('ride', 'ski'); else if (id === 'snow_sled') open('ride', 'sled'); else if (id === 'snow_shop') open('shop'); else if (id === 'snow_board') open('board'); else return false;
    return true;
  }
  const promptAct = (id) => (id === 'snow_go' ? '스키 타기' : id === 'snow_sled' ? '썰매 타기' : id === 'snow_board' ? '보기' : '들어가기');
  return { load, open, onDoor, promptAct, get data() { return data; } };
}
