// 진숲 어린이 마을 — 진숲 서핑 해변 창: 바다로 나가기, 서핑 가게(보드 사기, 색과 무늬), 파도 기록판과 배지, 배워요 (2026-12-27)
// 목사님: "파도타기, 서핑을 구현하면 좋겠네. 서핑보드를 살 수도 있고, 아무튼 파도타기를 실감나게."
// 값과 기록은 모두 서버(sql/2026-12-27-surf.sql)가 정한다. 파도를 타는 것은 js/surf.js가 한다. 여기서는 타기 전과 나온 뒤를 맡는다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message, store } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { BOARDS, BOARD_IDS, BOARD_COLORS, DECKS, STATS, SIZES, BADGES, BADGE_IDS } from './surf-data.js';
import { boardPic } from './surfboard.js';

const VERSE = ['높이 계신 여호와의 능력은 많은 물 소리와 바다의 큰 파도보다 위대하시니이다', '시편 93편 4절'];
const LENT = { board: 'sponge', color: 0, deck: 1 }; // 가게에서 그냥 빌려주는 스펀지 보드
const pt = (n) => (n / 10).toFixed(1); // 서버는 점수를 열 배 한 수(1~100)로 적는다
const TITLE = '🏄 진숲 서핑 해변';

export function createSurfUI({ village, rpc, getToken, onFruits, onSessionLost, openSheet, enabled = () => true, surf, ensureOpen = async () => true, before = () => {}, onNews = () => {}, openBank = null, meName = () => '' }) {
  let data = null, body = null, busy = false, loading = null, tab = 'sea', view = null, board = 'week', fresh = [];
  let mode = store.get('surf_mode') === 'real' ? 'real' : 'easy', pickId = store.get('surf_board') || 'sponge';
  const owned = (id) => ((data && data.owned) || []).find((o) => o.board === id) || null;
  const mine = (id) => (id === 'sponge' ? LENT : owned(id));
  const price = (id) => ((data && data.prices) || {})[id] || BOARDS[id].price;
  const picked = () => (mine(pickId) ? pickId : 'sponge');

  function apply(r) {
    data = r;
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (village.surfBeach) village.surfBeach.setBoard(r.week || []);
  }
  async function load() {
    if (!enabled() || !getToken()) return null;
    if (loading) return loading;
    loading = (async () => {
      try { apply(await rpc('kids_surf', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); else throw e; } finally { loading = null; }
    })();
    return loading;
  }

  // ---------- 창 ----------
  async function open(t = 'sea') {
    tab = t; view = null;
    body = h('div', { class: 'talk sf-ui bank' }, h('p', { class: 'fb-empty' }, '서핑 해변으로 가는 중…'));
    openSheet(TITLE, body, 'bank-sheet');
    try { await load(); } catch (e) { body.replaceChildren(h('p', { class: 'fb-empty' }, message(e))); return; }
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '서핑 해변이 아직 열리지 않았어요.')); return; }
    if (!modal.isOpen || !body.isConnected) return;
    if (firstVisit('surf')) {
      body.replaceChildren(guideCard('surf'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => redraw(true) }, '알겠어요')));
      return;
    }
    redraw(true);
  }
  function redraw(top = false) {
    if (!body || !body.isConnected || !data) return;
    const V = { sea: seaView, shop: shopView, board: boardView, learn: learnView };
    body.replaceChildren(...(view ? view() : [tabs(), ...V[tab]()]).filter(Boolean));
    if (top) { const sc = document.getElementById('modalBody'); if (sc) sc.scrollTop = 0; }
  }
  const go = (t) => { tab = t; view = null; redraw(true); };
  const close = () => modal.close();
  const closeRow = () => h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: close }, '닫기'));
  function tabs() {
    const b = (id, label) => h('button', { type: 'button', role: 'tab', class: tab === id ? 'on' : '', 'aria-selected': tab === id ? 'true' : 'false', onclick: () => go(id) }, label);
    return h('div', { class: 'trade-tabs', role: 'tablist' }, b('sea', '🌊 바다로'), b('shop', '🛒 서핑 가게'), b('board', '🏆 기록판'), b('learn', '📖 배워요'));
  }
  const pic = (id, L, H = 132) => boardPic(id, L.color, L.deck, H);
  function stats(id) {
    const B = BOARDS[id];
    return h('dl', { class: 'sf-stats' }, STATS.flatMap(([k, name]) => [h('dt', {}, name), h('dd', { 'aria-label': `5칸 가운데 ${Math.max(1, Math.round(B[k] * 5))}칸` }, [1, 2, 3, 4, 5].map((i) => h('i', { class: i <= Math.max(1, Math.round(B[k] * 5)) ? 'on' : '' })))]));
  }

  // ---------- 바다로 ----------
  function seaView() {
    const cur = picked(), L = mine(cur), ids = BOARD_IDS.filter((id) => mine(id)), M = data.mine || {};
    const md = (id, label, sub) => h('button', { type: 'button', class: 'ar-mode' + (mode === id ? ' on' : ''), 'aria-pressed': mode === id ? 'true' : 'false', onclick: () => { mode = id; store.set('surf_mode', id); sfx.tick(); redraw(); } }, h('b', {}, label), h('span', {}, sub));
    return [
      h('section', { class: 'bank-sec tw-go sf-go' },
        h('div', { class: 'sf-gopic' }, pic(cur, L, 168)),
        h('div', { class: 'sf-goinfo' },
          h('p', { class: 'result-big' }, BOARDS[cur].name),
          h('p', {}, BOARDS[cur].about),
          stats(cur),
          h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => ride() }, '🌊 파도 타러 가기')))),
      M.rides ? h('p', { class: 'note' }, `지금까지 파도 ${M.rides}개를 탔고, 가장 높은 점수는 ${pt(M.best)}점이에요.`) : null,
      h('section', { class: 'bank-sec' }, h('h3', {}, '타고 나갈 보드'),
        h('div', { class: 'sf-picks', role: 'group', 'aria-label': '타고 나갈 보드' }, ids.map((id) => h('button', { type: 'button', class: 'sf-pick' + (id === cur ? ' on' : ''), 'aria-pressed': id === cur ? 'true' : 'false', onclick: () => { pickId = id; store.set('surf_board', id); sfx.pop(); redraw(); } },
          pic(id, mine(id), 96), h('b', {}, BOARDS[id].name), h('span', {}, id === 'sponge' ? '그냥 빌려요' : '내 보드'))),
          ids.length < BOARD_IDS.length ? h('button', { type: 'button', class: 'sf-pick more', onclick: () => go('shop') }, h('i', { 'aria-hidden': 'true' }, '🛒'), h('b', {}, '새 보드'), h('span', {}, '가게 보기')) : null)),
      h('section', { class: 'bank-sec' }, h('h3', {}, '어떻게 탈까요?'),
        h('div', { class: 'ar-modes' }, md('easy', '🙂 쉬운 서핑', '손을 떼도 보드가 파도를 따라가요. 일어설 시간도 넉넉해요.'), md('real', '🧭 진짜 서핑', '보드를 스스로 다스려요. 파도를 앞지르거나 늦으면 금방 놓쳐요.'))),
      h('section', { class: 'bank-sec' }, h('h3', {}, '타는 법'),
        h('ol', { class: 'guide-steps sf-how' }, [
          ['파도 고르기', '바다에 앉아 다가오는 파도를 골라요. 어느 쪽으로 달릴지도 정해요. 화살표 자판으로도 고를 수 있어요.'],
          ['젓기', "파도가 오면 '젓기'를 빠르게 눌러 힘을 초록 줄까지 채워요. 스페이스 자판을 눌러도 돼요."],
          ['일어서기', "파도가 보드를 밀면 '일어서기'를 바로 눌러요."],
          ['달리기', '조종간을 아래로 끌면 미끄러져 내려가며 빨라지고, 위로 끌면 물마루로 올라가요. 번갈아 끌면 기술 점수가 붙어요. 화살표 위아래 자판도 돼요.'],
          ['통 타기', '큰 파도는 끝이 말려 통이 돼요. 단추를 누르고 있으면 웅크린 채 통 속으로 들어가요. 닫히기 전에 놓고 달려 나와요.'],
        ].map(([a, b]) => h('li', {}, h('b', {}, a), h('span', {}, b))))),
      closeRow()];
  }

  // ---------- 서핑 가게 ----------
  function shopView() {
    const card = (id) => {
      const o = owned(id), L = mine(id) || { color: BOARD_IDS.indexOf(id), deck: 1 };
      return h('div', { class: 'ar-plane sf-item' + (o ? ' mine' : '') },
        h('div', { class: 'ar-pic-box sf-picbox' }, pic(id, L, 150)),
        h('div', { class: 'ar-info' },
          h('b', {}, BOARDS[id].name, o ? h('span', { class: 'ar-tag' }, '내 보드') : id === 'sponge' ? h('span', { class: 'ar-tag' }, '그냥 빌려요') : null),
          h('p', {}, BOARDS[id].about), stats(id),
          h('div', { class: 'ar-acts' },
            id === 'sponge' || o ? h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { pickId = id; store.set('surf_board', id); go('sea'); } }, '🌊 이 보드로 타기') : h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => paintShop(id, 'buy') }, `🛒 고르기 · 열매 ${price(id)}개`),
            o ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => paintShop(id, 'look') }, '🎨 색과 무늬 바꾸기') : null)));
    };
    return [
      h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`), h('span', { class: 'pill' }, `🏄 내 보드 ${(data.owned || []).length}/${BOARD_IDS.length - 1}`)),
      h('p', { class: 'note' }, '한 번 사면 언제든 값 없이 타요. 보드마다 잘하는 일이 달라서 같은 파도도 다르게 탈 수 있어요.'),
      h('div', { class: 'ar-planes' }, BOARD_IDS.map(card)),
      h('p', { class: 'note' }, '보드는 진숲 조선소에서 만들어요. 낸 열매 가운데 세금은 마을 살림 통장에, 나머지는 진숲 조선소 통장에 들어가요.'),
      openBank ? h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); openBank(); } }, '🏦 진숲 조선소 통장 보기')) : null,
      closeRow()];
  }
  function paintShop(id, why) {
    const o = owned(id);
    let color = o ? o.color : BOARD_IDS.indexOf(id), deck = o ? o.deck : 1;
    const big = h('div', { class: 'ar-pic-big sf-big-pic' }), name = h('p', { class: 'ar-cname' });
    const draw = () => { big.replaceChildren(boardPic(id, color, deck, 240)); name.textContent = `${BOARD_COLORS[color][0]} · ${DECKS[deck][0]}`; };
    const mark = (list, k) => list.forEach((s, i) => { s.classList.toggle('on', i === k); s.setAttribute('aria-pressed', i === k ? 'true' : 'false'); });
    const sw = BOARD_COLORS.map(([n, a, b], i) => h('button', { type: 'button', class: 'ar-sw' + (i === color ? ' on' : ''), style: `--b:${a};--t:${b}`, 'aria-label': n, 'aria-pressed': i === color ? 'true' : 'false', onclick: () => { color = i; mark(sw, i); sfx.tick(); draw(); } }));
    const dk = DECKS.map(([n], i) => h('button', { type: 'button', class: 'sf-deck' + (i === deck ? ' on' : ''), 'aria-pressed': i === deck ? 'true' : 'false', onclick: () => { deck = i; mark(dk, i); sfx.tick(); draw(); } }, n));
    draw();
    const short = price(id) - data.fruits, nodes = [
      h('p', { class: 'result-big' }, BOARDS[id].name), big, name,
      h('div', { class: 'ar-sws', role: 'group', 'aria-label': '보드 색' }, sw), h('div', { class: 'sf-decks', role: 'group', 'aria-label': '보드 무늬' }, dk),
      why === 'buy' && short > 0 ? h('p', { class: 'bank-warn' }, `열매가 ${short}개 더 있어야 살 수 있어요.`) : null,
      why === 'buy' ? h('p', { class: 'note' }, '색과 무늬는 산 뒤에도 값 없이 바꿀 수 있어요.') : null,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => go('shop') }, '돌아가기'),
        why === 'buy' ? h('button', { class: 'btn btn-go', type: 'button', disabled: short > 0, onclick: () => send('kids_surf_buy', id, color, deck) }, `🛒 열매 ${price(id)}개로 사기`) : h('button', { class: 'btn btn-go', type: 'button', onclick: () => send('kids_surf_look', id, color, deck) }, '🎨 이대로 바꾸기'))];
    view = () => nodes;
    redraw(true);
  }
  async function send(fn, id, color, deck) {
    if (busy) return;
    busy = true;
    try {
      apply(await rpc(fn, { p_token: getToken(), p_board: id, p_color: color, p_deck: deck }));
      pickId = id; store.set('surf_board', id);
      if (fn === 'kids_surf_buy') { sfx.fruit(); confetti(); toast(`🏄 ${josa(BOARDS[id].name, '이', '가')} 내 보드가 됐어요!`, 3200); onNews(BOARDS[id].name); go('sea'); } else { sfx.pop(); toast('보드를 새로 칠했어요.', 2200); go('shop'); }
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3200);
    } finally { busy = false; }
  }

  // ---------- 기록판 ----------
  const badgeTile = (id, got) => h('div', { class: 'ar-badge' + (got ? ' got' : '') }, h('span', { class: 'ar-bi', 'aria-hidden': 'true' }, got ? BADGES[id].icon : '🔒'), h('b', {}, BADGES[id].name), h('span', {}, BADGES[id].how));
  function boardView() {
    const list = (board === 'week' ? data.week : data.all) || [], me = meName(), got = new Set(data.badges || []), M = data.mine || {};
    const t = (id, label) => h('button', { type: 'button', role: 'tab', class: board === id ? 'on' : '', 'aria-selected': board === id ? 'true' : 'false', onclick: () => { board = id; redraw(); } }, label);
    return [
      h('section', { class: 'bank-sec' }, h('h3', {}, '🏆 최고의 파도'),
        h('div', { class: 'trade-tabs', role: 'tablist' }, t('week', '이번 주'), t('all', '모든 기록')),
        list.length ? h('ol', { class: 'ar-board sf-board' }, list.map((r, i) => h('li', { class: r.name === me ? 'me' : '' },
          h('span', { class: 'ar-rank' }, i < 3 ? ['🥇', '🥈', '🥉'][i] : `${i + 1}`),
          h('span', { class: 'ar-who' }, r.name, h('small', {}, `${(SIZES.find((z) => z.id === r.size) || SIZES[0]).name} · ${(BOARDS[r.board] || BOARDS.sponge).name}${r.easy ? '' : ' · 진짜 서핑'}`)),
          h('b', {}, `${pt(r.score)}점`))))
          : h('p', { class: 'note' }, board === 'week' ? '이번 주에는 아직 파도를 탄 친구가 없어요. 첫 기록을 남겨 봐요!' : '아직 기록이 없어요.'),
        h('p', { class: 'note' }, '친구마다 가장 높은 파도 하나만 올라가요. 점수는 탄 시간과 기술, 통 속에 있던 시간, 빠르기를 셈하고 큰 파도일수록 높아져요. 한 파도에 10점이 가장 높아요.')),
      h('section', { class: 'bank-sec' }, h('h3', {}, '📋 내 파도'),
        M.rides ? h('ul', { class: 'fd-facts' }, h('li', {}, `탄 파도 ${M.rides}개`), h('li', {}, `가장 높은 점수 ${pt(M.best)}점${M.week ? ` (이번 주 ${pt(M.week)}점)` : ''}`), h('li', {}, `가장 오래 탄 시간 ${Number(M.secs).toFixed(1)}초`)) : h('p', {}, '아직 파도를 타 보지 않았어요. 스펀지 보드를 빌려 첫 파도를 타 봐요!')),
      h('section', { class: 'bank-sec' }, h('h3', {}, `🏅 서핑 배지 ${got.size}/${BADGE_IDS.length}`), h('div', { class: 'ar-badges' }, BADGE_IDS.map((b) => badgeTile(b, got.has(b))))),
      closeRow()];
  }

  // ---------- 배워요 (확인한 자료는 README '진숲 서핑 해변'에 적었다) ----------
  function learnView() {
    const sec = (title, ...ps) => h('section', { class: 'bank-sec' }, h('h3', {}, title), ps.map((p) => (typeof p === 'string' ? h('p', {}, p) : p)));
    return [
      sec('🌊 파도는 어떻게 생길까요?',
        '바람이 바다 위를 지나며 물에 힘을 건네주면 파도가 생겨요. 먼바다에서는 파도 모양이 멀리까지 달려가도 물은 거의 제자리에 머물러요.',
        '파도가 얕은 바닷가에 다가오면 느려지고 키가 커져요. 앞이 점점 가팔라지다가 버티지 못하면 무너지며 하얗게 부서져요.',
        '바닥이 완만하면 물마루에서 거품이 흘러내리며 천천히 부서지고, 모래톱이나 산호초처럼 바닥이 갑자기 얕아지면 물마루가 앞으로 말려 통을 만들어요. 통은 서핑하는 사람이 찾아다니는 파도예요.'),
      sec('🏅 서핑 대회는 이렇게 점수를 매겨요',
        '올림픽에서는 심판 다섯 사람이 파도 하나마다 0.1점에서 10점까지 점수를 줘요. 가장 높은 점수와 가장 낮은 점수를 빼고 남은 셋을 평균 내요.',
        '선수는 여러 파도를 타지만 가장 좋은 파도 둘만 더해요. 그래서 20점이 만점이에요. 우리 마을에서도 파도를 타고 나면 좋은 파도 둘을 더해서 보여 줘요.'),
      sec('🛟 진짜 바다에서는 꼭 지켜요',
        '혼자서는 절대로 서핑하지 않아요. 먼저 땅 위에서 엎드리고 일어서는 법을 배우고, 겉이 말랑말랑한 보드로 작은 파도부터 타요.',
        '파도 하나에는 한 사람만 타는 것이 서핑 예절이에요. 먼저 탄 사람 앞으로 끼어들지 않아요.',
        '이안류는 바닷가에서 먼바다로 빠르게 흘러 나가는 물살이에요. 휩쓸리면 놀라지 말고 물에 뜨는 것을 붙잡고 안전요원을 기다려요. 헤엄을 잘 치는 사람은 물살이 흐르는 쪽에서 45도로 비스듬히 빠져나와요.',
        '우리 해변에 꽂힌 검은색과 흰색 바둑판 깃발은 서핑보드를 타는 구역이라는 표시예요. 영국 인명구조 단체 RNLI가 돌보는 바닷가에서 써요. 이 구역에서는 헤엄치지 않아요.'),
      h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${VERSE[0]}"`), h('cite', {}, VERSE[1])),
      closeRow()];
  }

  // ---------- 타기 ----------
  async function ride() {
    const S = surf();
    if (busy || !S || S.surfing) return;
    if (!(await ensureOpen())) return;
    const id = picked(), L = mine(id), tips = !store.get('surf_told');
    close();
    before();
    fresh = [];
    let told = false;
    S.start({
      easy: mode === 'easy', tips, board: { kind: id, color: L.color, deck: L.deck },
      onRide: async (r) => {
        store.set('surf_told', '1');
        try {
          const q = await rpc('kids_surf_ride', { p_token: getToken(), p_board: id, p_size: r.size, p_secs: r.secs, p_score: Math.max(1, Math.round(r.score * 10)), p_tube: r.tube, p_tricks: r.tricks.slice(0, 20), p_easy: !!r.easy });
          apply(q);
          const nb = (q.new || []).filter((b) => BADGES[b]);
          fresh.push(...nb);
          if (nb.length) { sfx.success(); confetti(); toast(`🏅 새 배지: ${nb.map((b) => `${BADGES[b].icon} ${BADGES[b].name}`).join(', ')}`, 3600); } else if (q.record && q.mine && q.mine.rides > 1) toast(`🏆 내 새 기록이에요! ${pt(q.score)}점`, 3000);
        } catch (e) {
          if (e.code === 'SESSION') { onSessionLost(); return; }
          if (!told) { told = true; toast(`기록을 남기지 못했어요. ${message(e)}`, 3400); }
        }
      },
      onEnd: (sum) => back(sum, id),
    });
  }
  function back(sum, id) {
    if (!sum.rides.length) { toast('🏖️ 바닷가로 돌아왔어요. 파도가 또 와요!', 2600); return; }
    const top = Math.max(...sum.rides.map((r) => r.score)), two = sum.best.reduce((a, b) => a + b, 0), long = Math.max(...sum.rides.map((r) => r.secs));
    tab = 'sea';
    view = () => [
      h('p', { class: 'result-big' }, '🏖️ 바다에서 나왔어요'),
      h('ul', { class: 'fd-facts' }, h('li', {}, `${BOARDS[id].name}로 파도 ${sum.rides.length}개를 탔어요`), h('li', {}, `가장 높은 점수 ${top.toFixed(1)}점`), sum.rides.length > 1 ? h('li', {}, `좋은 파도 둘을 더하면 ${two.toFixed(1)}점 (20점 만점)`) : null, h('li', {}, `가장 오래 탄 시간 ${long.toFixed(1)}초`)),
      fresh.length ? h('section', { class: 'bank-sec' }, h('h3', {}, '새로 받은 배지'), h('div', { class: 'ar-badges' }, fresh.map((b) => badgeTile(b, true)))) : null,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-soft', type: 'button', onclick: () => go('board') }, '🏆 기록판 보기'), h('button', { class: 'btn btn-go', type: 'button', onclick: () => go('sea') }, '🌊 또 타기'), h('button', { class: 'btn btn-plain', type: 'button', onclick: close }, '닫기'))];
    body = h('div', { class: 'talk sf-ui bank' });
    openSheet(TITLE, body, 'bank-sheet');
    redraw(true);
  }

  function onDoor(id) {
    const t = { surf_go: 'sea', surf_shop: 'shop', surf_board: 'board' }[id];
    if (!t) return false;
    open(t);
    return true;
  }
  const promptAct = (id) => (id === 'surf_go' ? '파도 타기' : id === 'surf_board' ? '보기' : '들어가기');
  return { load, open, onDoor, promptAct, get data() { return data; } };
}
