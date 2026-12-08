// 진숲 어린이 마을 — 마을 일터: 진숲 목공소, 진숲 전력, 마을 살림 장부, 일자리 (2026-12-08)
// 규칙과 숫자는 모두 서버(sql/2026-12-08-works.sql)가 정하고 셈한다. 화면은 서버가 돌려준 것을 보여 주기만 한다.
// 고장은 대구의 진짜 날씨(센 바람, 비, 눈)와 아침 6시 정기 일감으로 생긴다. 아이가 그 자리에 가서 작은 놀이로 고치면
// 그 회사가 품삯을 준다(하루 몇 번까지). 주일에는 일을 쉰다.
// 일 놀이: 망치질(고치기), 문질러 닦기(먼지, 눈), 세 단계 점검(풍력 발전기, 전력 관리소에서).
// 2026-12-08 새 회사 셋(sql/2026-12-08-firms.sql): 진숲 자동차(차례대로 조립), 진숲 건설(길 메우기), 진숲 조선소(배 망치질, 따개비 떼기).
// 2026-12-08 다른 나라 수출 주문(sql/2026-12-08-exports.sql): 자동차, 배, 가구, 빵 상자. 하나 만들 때마다 회사에 수출 대금이 들어온다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { guideCard, firstVisit } from './social.js';
import { fromCode, iconOf } from './weather.js';
import { COMPANY, KIND, CAUSE, AUTO, spotInfo, COUNTRY, PRODUCT, houseOf } from './works-data.js';
import { firmOf } from './firms-data.js';
import { assembleGame, paveGame, buildGame, bakeBoxGame } from './firmgames.js';

const ACC_KIND = {
  village: { seed: '처음 살림', tax: '세금 (상점 물건값의 10%)', power: '마을 전기 값', fee: '고친 값 (벤치·다리·길·배)' },
  wood: { seed: '처음 밑천', sale: '나무 가구 판 값', export: '가구 수출 대금', stuff: '수출 가구 나무 값', fee: '고친 값 (마을 살림에서)', wage: '일꾼 품삯', power: '목공소 전기 값', give: '나눔 통장에 낸 열매' },
  power: { seed: '처음 밑천', power: '전기 판 값', wage: '일꾼 품삯', fix: '바깥 기술자 점검 값', give: '나눔 통장에 낸 열매' },
  air: { seed: '처음 밑천', rent: '비행기 빌려준 값', sale: '비행기 판 값', give: '나눔 통장에 낸 열매' },
  car: { seed: '처음 밑천', sale: '탈것과 부품 판 값', export: '자동차 수출 대금', stuff: '수출 자동차 부품 값', wage: '일꾼 품삯', give: '나눔 통장에 낸 열매' },
  build: { seed: '처음 밑천', sale: '집 모양·집 넓히기 판 값', fee: '길 메운 값 (마을 살림에서)', wage: '일꾼 품삯', give: '나눔 통장에 낸 열매' },
  ship: { seed: '처음 밑천', fee: '배 고친 값과 무역 배 운임', export: '배 수출 대금', stuff: '수출 배 나무와 돛 값', wage: '일꾼 품삯', give: '나눔 통장에 낸 열매' },
  bake: { seed: '처음 밑천', sale: '빵 판 값', export: '빵 수출 대금', stuff: '밀가루와 재료 값', wage: '일꾼 품삯', give: '나눔 통장에 낸 열매' },
};
// 고칠 곳이 어느 회사 일인지
const accOf = (spot) => firmOf(spot) || (/^(pv|wt)/.test(spot) ? 'power' : /^bk/.test(spot) ? 'bake' : 'wood');
const FIRMS = ['car', 'build', 'ship'];
const n1 = (x) => { const v = Math.round((Number(x) || 0) * 10) / 10; return Number.isInteger(v) ? String(v) : v.toFixed(1); };
const sign = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + n1(Math.abs(x));
const md = (d) => { const [, m, dd] = String(d).split('-'); return `${Number(m)}/${Number(dd)}`; };
function ago(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return m < 2 ? '방금' : `${m}분 전`;
  const hr = Math.round(m / 60);
  return hr < 24 ? `${hr}시간 전` : `${Math.round(hr / 24)}일 전`;
}
const VERSE = {
  carpenter: ['이 사람이 마리아의 아들 목수가 아니냐', '마가복음 6장 3절 앞부분'],
  heart: ['무슨 일을 하든지 마음을 다하여 주께 하듯하고 사람에게 하듯하지 말라', '골로새서 3장 23절'],
  wind: ['안개를 땅끝에서 일으키시며 비를 위하여 번개를 만드시며 바람을 그 곳간에서 내시는도다', '시편 135편 7절'],
  sun: ['하나님이 그 해를 악인과 선인에게 비취게 하시며 비를 의로운 자와 불의한 자에게 내리우심이니라', '마태복음 5장 45절 뒷부분'],
  rest: ['엿새 동안은 힘써 네 모든 일을 행할 것이나 제 칠일은 너의 하나님 여호와의 안식일인즉 너나 네 아들이나 네 딸이나 네 남종이나 네 여종이나 네 육축이나 네 문안에 유하는 객이라도 아무 일도 하지 말라', '출애굽기 20장 9~10절'],
  skill: ['네가 자기 사업에 근실한 사람을 보았느냐 이러한 사람은 왕 앞에 설 것이요 천한 자 앞에 서지 아니하리라', '잠언 22장 29절'],
  rock: ['그러므로 누구든지 나의 이 말을 듣고 행하는 자는 그 집을 반석 위에 지은 지혜로운 사람 같으리니', '마태복음 7장 24절'],
  ark: ['너는 잣나무로 너를 위하여 방주를 짓되 그 안에 간들을 막고 역청으로 그 안팎에 칠하라', '창세기 6장 14절'],
};
// 이름 끝이 숫자면 읽는 소리로 조사를 고른다 (일·칠·팔은 ㄹ받침, 삼·육·십은 받침, 이·사·오·구는 받침 없음)
const DIG = { 0: 'b', 1: 'l', 2: '', 3: 'b', 4: '', 5: '', 6: 'b', 7: 'l', 8: 'l', 9: '' };
const pj = (w, withB, withoutB) => { const ch = String(w).slice(-1); return /[0-9]/.test(ch) ? w + (DIG[ch] ? withB : withoutB) : josa(w, withB, withoutB); };
const verse = (k) => h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${VERSE[k][0]}"`), h('cite', {}, VERSE[k][1]));

export function createWorks({ village, rpc, getToken, onFruits, onSessionLost, openSheet, enabled = () => true, onJobDone = () => {}, demo = false, goPlace = () => {}, hasAir = () => false, hasFirms = () => false, hasBakery = () => false, goBakeryExport = () => goPlace('bakery') }) {
  const v = village;
  let data = null, fetchedAt = 0, busy = false, body = null, view = null, loading = null, tab = 'wood', atHouse = null, raf = 0;
  const nowMs = () => (data ? data.now + (Date.now() - fetchedAt) : Date.now());
  const conf = () => (data && data.conf) || { wage: 2, cap: 3, tax: 10, fee: 3, demand: 100, per: 20, battery: 200 };
  const acc = (id) => ((data && data.accounts) || []).find((a) => a.id === id) || { id, cash: 0, days: [], today: {} };
  const jobs = (account) => ((data && data.jobs) || []).filter((j) => (!account || j.account === account) && (hasFirms() || !FIRMS.includes(j.account)));
  const jobOf = (spot) => ((data && data.jobs) || []).find((j) => j.spot === spot) || null;
  const left = () => Math.max(0, conf().cap - ((data && data.mine) || 0));

  function apply(r) {
    data = r;
    fetchedAt = Date.now();
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (v.worksIsle) v.worksIsle.update(r);
    if (v.firmsIsle) v.firmsIsle.update(hasFirms() ? r : { jobs: [] });
  }
  async function load() {
    if (!enabled()) return null;
    if (loading) return loading;
    loading = (async () => {
      try { apply(await rpc('kids_works', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); else throw e; } finally { loading = null; }
    })();
    return loading;
  }
  // 마을에 있으면 2분마다 새로 받는다 (고장이 새로 생기거나 친구가 고친 것)
  let lastLoad = 0;
  setInterval(() => {
    if (!v.player || v.atHome || !getToken() || !enabled() || busy) return;
    if (Date.now() - lastLoad > 120000) { lastLoad = Date.now(); load().catch(() => {}); }
  }, 5000);

  // ---------- 창 ----------
  async function show(title, draw) {
    stopRaf();
    view = draw;
    body = h('div', { class: 'talk works bank' }, h('p', { class: 'fb-empty' }, '일터로 가는 중…'));
    openSheet(title, body, 'bank-sheet');
    try { await load(); } catch (e) { body.replaceChildren(h('p', { class: 'fb-empty' }, message(e))); return; }
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '일터가 아직 열리지 않았어요.')); return; }
    if (!modal.isOpen || !body.isConnected) return;
    if (firstVisit('works')) {
      body.replaceChildren(guideCard('works'), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => redraw() }, '알겠어요')));
      return;
    }
    redraw();
  }
  let shown = null;
  function redraw() {
    if (!body || !body.isConnected || !view) return;
    stopRaf();
    body.replaceChildren(...view().filter(Boolean));
    // 다른 화면으로 바뀌었으면 맨 위부터 보여 준다
    if (shown !== view) { shown = view; const sc = document.getElementById('modalBody'); if (sc) sc.scrollTop = 0; }
  }
  let stopExtra = null; // 놀이가 따로 돌리는 그리기(길 메우기 붓기)를 멈춘다
  function stopRaf() { if (raf) cancelAnimationFrame(raf); raf = 0; if (stopExtra) { stopExtra(); stopExtra = null; } }
  const close = () => { stopRaf(); modal.close(); };

  function tabs() {
    const has = (id) => ((data && data.accounts) || []).some((a) => a.id === id);
    const ids = ['wood', 'power', ...(hasAir() && has('air') ? ['air'] : []), ...(hasFirms() ? FIRMS.filter(has) : []), ...(hasBakery() && has('bake') ? ['bake'] : []), 'village'];
    return h('div', { class: 'trade-tabs', role: 'tablist' }, ids.map((id) => h('button', {
      type: 'button', role: 'tab', class: tab === id ? 'on' : '', 'aria-selected': tab === id ? 'true' : 'false',
      onclick: () => { tab = id; view = companyView; shown = null; redraw(); },
    }, `${COMPANY[id].icon} ${COMPANY[id].short}`)));
  }
  function sundayBox() {
    return h('section', { class: 'bank-sec wk-sunday' }, h('h3', {}, '오늘은 주일이에요'),
      h('p', {}, '주일에는 일을 쉬고 예배하며 쉬어요. 고장 난 곳은 내일 고쳐요.'), verse('rest'));
  }
  function capLine() {
    const c = conf(), mine = (data && data.mine) || 0;
    return h('p', { class: 'wk-cap' }, data.sunday ? '주일에는 일을 쉬어요' : `오늘 한 일 ${mine}/${c.cap}번 · 한 번에 품삯 열매 ${c.wage}개`);
  }
  // 회사 통장: 가진 열매, 오늘 들어오고 나간 것, 지난 7일
  function ledger(id) {
    const a = acc(id), names = ACC_KIND[id], today = a.today || {};
    const lines = Object.entries(today).filter(([k]) => k !== 'seed').sort((p, q) => q[1] - p[1]);
    const days = [];
    const t0 = new Date(String(data.today) + 'T12:00:00');
    for (let i = 6; i >= 0; i--) {
      const d = new Date(t0); d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const x = (a.days || []).find((q) => q.day === key) || { in: 0, out: 0, give: 0 };
      days.push({ key, in: Number(x.in) || 0, out: Number(x.out) || 0, give: Number(x.give) || 0 });
    }
    const max = Math.max(1, ...days.map((d) => Math.max(d.in, d.out + d.give)));
    return h('section', { class: 'bank-sec' },
      h('h3', {}, `${COMPANY[id].icon} ${COMPANY[id].name} 통장`),
      h('p', { class: 'big-n' }, `열매 ${n1(a.cash)}개`),
      lines.length ? h('ul', { class: 'log' }, lines.map(([k, s]) => h('li', {}, h('span', {}, `오늘 ${names[k] || k}`), h('span', { class: s < 0 ? 'wk-out' : 'wk-in' }, `${sign(s)}개`))))
        : h('p', { class: 'note' }, '오늘은 아직 들어오고 나간 열매가 없어요.'),
      h('div', { class: 'wk-chart', role: 'img', 'aria-label': `지난 7일 들어온 열매와 나간 열매: ${days.map((d) => `${md(d.key)} 들어옴 ${n1(d.in)}, 나감 ${n1(d.out + d.give)}`).join(', ')}` },
        days.map((d) => h('div', { class: 'wk-day' },
          h('div', { class: 'wk-bars' },
            h('i', { class: 'in', style: `height:${Math.round((d.in / max) * 100)}%` }),
            h('i', { class: 'out', style: `height:${Math.round(((d.out + d.give) / max) * 100)}%` })),
          h('span', {}, md(d.key))))),
      h('p', { class: 'note wk-legend' }, h('i', { class: 'in' }), '들어온 열매 ', h('i', { class: 'out' }), '나간 열매 (나눔 포함) · 회사 통장은 열매를 0.1개까지 셈해요'));
  }
  function jobRow(j) {
    const info = spotInfo(j.spot), K = KIND[j.kind] || KIND.repair;
    let act;
    if (j.kind === 'inspect') {
      act = atHouse === 'power' && !data.sunday
        ? h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: !left(), onclick: () => startJob(j) }, '점검하기')
        : h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); goPlace('co_power'); } }, '관리소로 가기');
    } else if (houseOf(j.spot)) { // 수출 가구(목공소 안 작업대)와 빵 상자(빵집 오븐): 그 건물에서 한다
      const hs = houseOf(j.spot);
      act = hs.door === 'co_wood' && atHouse === 'wood' && !data.sunday
        ? h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: !left(), onclick: () => startJob(j) }, '만들기')
        : h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); if (hs.door === 'bakery') goBakeryExport(); else goPlace(hs.door); } }, `${pj(hs.name, '으로', '로')} 가기`);
    } else act = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); goPlace('job_' + j.spot); } }, '가기');
    const ex = exportOf(j);
    return h('div', { class: 'wk-job' + (ex ? ' ex' : '') }, h('span', { class: 'wk-ic', 'aria-hidden': 'true' }, ex ? '🌏' : K.icon),
      h('div', {}, h('b', {}, ex ? `${ex.country}에 보낼 ${PRODUCT[ex.product].name}` : info.name), h('span', {}, ex ? `${info.name} · ${K.verb} · ${ago(nowMs() - j.at)}` : `${CAUSE[j.cause] || ''} · ${ago(nowMs() - j.at)}`)), act);
  }
  const JOB_TITLE = { wood: '🔨 고칠 곳과 만들 가구', power: '🧽 닦고 점검할 것', car: '🔩 조립할 자동차', build: '🚧 메울 길', ship: '⚓ 손볼 배와 지을 배', bake: '📦 수출할 빵 상자' };
  const JOB_EMPTY = {
    wood: '지금은 고칠 곳이 없어요. 바람이 세게 불거나 아침이 되면 생겨요.',
    power: '지금은 닦거나 점검할 것이 없어요.',
    car: '지금은 조립할 주문이 없어요. 열매 상점에서 탈것이 팔리거나 다른 나라에서 수출 주문이 오면 들어와요.',
    bake: '지금은 수출할 빵 주문이 없어요. 다른 나라에서 빵 주문이 오면 빵집 오븐에서 구워요.',
    build: '지금은 패인 길이 없어요. 큰비가 오거나, 얼었던 땅이 녹거나, 화요일·금요일 아침이 되면 생겨요.',
    ship: '지금은 손볼 배가 없어요. 센 바람이 불거나 수요일 아침이 되면 생겨요.',
  };
  // ---------- 다른 나라 수출 주문 ----------
  const exportOf = (j) => (j && j.export ? ((data && data.exports) || []).find((e) => e.id === j.export) || null : null);
  const exportsOf = (account) => ((data && data.exports) || []).filter((e) => !account || e.account === account)
    .filter((e) => (e.account !== 'bake' || hasBakery()) && (FIRMS.includes(e.account) ? hasFirms() : true));
  function dueText(ms) {
    const d = new Date(ms), t = new Date(nowMs());
    const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 86400000);
    const when = days <= 0 ? '오늘' : days === 1 ? '내일' : days === 2 ? '모레' : `${d.getMonth() + 1}월 ${d.getDate()}일`;
    return `${when} 밤 ${d.getHours() > 12 ? d.getHours() - 12 : d.getHours()}시까지`;
  }
  function flag(country) {
    const C = COUNTRY[country] || { flag: ['#DDD', '#FFF', '#DDD'], mark: '🏳️' };
    return h('span', { class: 'ex-flag', 'aria-hidden': 'true', style: `--f1:${C.flag[0]};--f2:${C.flag[1]};--f3:${C.flag[2]}` }, h('i', {}, C.mark));
  }
  function exportCard(e) {
    const P = PRODUCT[e.product] || PRODUCT.car, done = Number(e.done) || 0, need = Number(e.need) || 1, waiting = need - (Number(e.placed) || 0);
    const pct = Math.round((done / need) * 100), closed = e.closed != null;
    const state = closed ? (e.result === 'done' ? `다 보냈어요! ${(e.makers || []).length ? `함께 만든 친구: ${e.makers.join(', ')}` : ''}` : '기한이 지나 남은 것은 취소됐어요')
      : `${dueText(e.due)} 보내야 해요${waiting > 0 ? ` · ${pj(`${waiting}${P.unit}`, '은', '는')} ${e.product === 'car' ? '조립 칸이' : '자리가'} 비면 들어와요` : ''}`;
    return h('div', { class: 'ex-card' + (closed ? ' closed' : '') },
      flag(e.country),
      h('div', { class: 'ex-body' },
        h('b', {}, `${e.country}: ${P.icon} ${P.name} ${need}${P.unit}`),
        h('span', { class: 'ex-story' }, `${P.story}. 하나 만들 때마다 ${(COMPANY[e.account] || COMPANY.wood).name}에 수출 대금 열매 ${n1(e.price)}개가 들어와요.`),
        h('div', { class: 'trade-bar ex-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(need), 'aria-valuenow': String(done) },
          h('span', { style: `width:${pct}%` }), h('b', {}, `${done} / ${need}${P.unit}`)),
        h('span', { class: 'ex-state' }, state)));
  }
  function exportsSec(account = null) {
    const list = exportsOf(account);
    if (!list.length) return null;
    return h('section', { class: 'bank-sec ex-sec' }, h('h3', {}, '🌏 다른 나라 수출 주문'), ...list.map(exportCard),
      h('p', { class: 'note' }, '다른 나라에 물건을 파는 것을 수출이라고 해요. 마을 안에서만 팔 때보다 회사가 더 많이 벌 수 있어요. 만든 친구는 지금처럼 품삯 열매를 받아요.'));
  }
  function jobsSec(account) {
    const list = jobs(account);
    const done = ((data && data.done) || []).filter((d) => accOf(d.spot) === account);
    return h('section', { class: 'bank-sec' },
      h('h3', {}, JOB_TITLE[account] || '🔨 할 일'),
      capLine(),
      list.length ? h('div', { class: 'wk-jobs' }, list.map(jobRow)) : h('p', { class: 'bank-good' }, JOB_EMPTY[account] || '지금은 할 일이 없어요.'),
      done.length ? h('details', { class: 'wk-done' }, h('summary', {}, `오늘 끝난 일 ${done.length}개`),
        h('ul', { class: 'log' }, done.map((d) => h('li', {}, h('span', {}, d.by ? `${d.by}: ${spotInfo(d.spot).name} ${(KIND[d.kind] || KIND.repair).done}` : `${spotInfo(d.spot).name}: ${AUTO[d.auto] || '끝났어요'}`), h('span', {}, ago(nowMs() - d.at)))))) : null);
  }
  function powerSec() {
    const p = data.power || {}, c = conf(), w = data.weather, today = p.today || { solar: 0, wind: 0, hours: 0 };
    const isle = v.worksIsle, wind = isle ? isle.windNow() : { wind: 0, gust: 0 };
    const tState = (id) => {
      if (jobOf(id)) return '점검을 기다려요 (멈춤)';
      if (wind.gust >= 20) return '바람이 너무 세서 멈췄어요';
      if (wind.wind < 1.5) return '바람이 약해서 서 있어요';
      return '돌고 있어요';
    };
    const wx = w ? fromCode(w.code) : null;
    const bat = Number(p.battery) || 0, k = Math.max(0, Math.min(1, bat / (c.battery || 200)));
    const days = (p.days || []).slice(-7);
    const max = Math.max(c.demand || 100, ...days.map((d) => Number(d.made) || 0));
    return [
      h('section', { class: 'bank-sec' }, h('h3', {}, '⚡ 지금 전기'),
        w ? h('p', { class: 'wk-wx' }, `${iconOf({ kind: wx.kind, isDay: true })} 대구 ${wx.label} · ${Math.round(w.temp)}° · 햇빛 ${Math.round(w.rad)}W/㎡ · 바람 초속 ${n1(w.wind)}m (순간 ${n1(w.gust)}m)`)
          : h('p', { class: 'note' }, '대구 날씨를 받는 중이에요.'),
        h('ul', { class: 'fd-facts' },
          h('li', {}, `☀️ 오늘 태양광 판이 만든 전기 ${n1(today.solar)}칸`),
          h('li', {}, `🌬️ 오늘 풍력 발전기가 만든 전기 ${n1(today.wind)}칸`),
          ...['wt1', 'wt2', 'wt3'].map((id) => h('li', {}, `${spotInfo(id).name}: ${tState(id)}`))),
        h('div', {}, h('b', {}, `🔋 배터리 ${n1(bat)}/${c.battery}칸`), h('div', { class: 'bar' }, h('b', { style: `width:${Math.round(k * 100)}%;background:linear-gradient(90deg,#9BE15D,#3E8F4A)` }))),
        h('p', { class: 'note' }, `마을은 하루에 전기 ${c.demand}칸을 써요(목공소가 하나 고칠 때마다 10칸 더). 전기 ${c.per}칸에 열매 1개를 받고 밤 11시에 하루를 마감해요. 남은 전기는 배터리에 모아 두었다가 흐린 날에 써요.`)),
      days.length ? h('section', { class: 'bank-sec' }, h('h3', {}, '📊 지난날 전기'),
        h('div', { class: 'wk-chart power', role: 'img', 'aria-label': days.map((d) => `${md(d.day)} 만든 전기 ${n1(d.made)}칸, 쓸 전기 ${d.demand}칸${d.short ? ', 모자람' : ''}`).join(', ') },
          days.map((d) => h('div', { class: 'wk-day' + (d.short ? ' short' : '') },
            h('div', { class: 'wk-bars' },
              h('i', { class: 'sun', style: `height:${Math.round((d.solar / max) * 100)}%` }),
              h('i', { class: 'wind', style: `height:${Math.round((d.wind / max) * 100)}%` }),
              h('b', { class: 'need', style: `bottom:${Math.round((d.demand / max) * 100)}%` })),
            h('span', {}, md(d.day)), d.short ? h('em', {}, '모자람') : null))),
        h('p', { class: 'note wk-legend' }, h('i', { class: 'sun' }), '태양광 ', h('i', { class: 'wind' }), '풍력 ', h('i', { class: 'need' }), '마을이 쓸 전기')) : null,
      h('p', { class: 'note wk-credit' }, '날씨 자료: Open-Meteo.com (CC BY 4.0). 기상 모델로 셈한 값이라 실제 하늘과 조금 다를 수 있어요.'),
    ];
  }
  function lessons(id) {
    if (id === 'wood') return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, '목공소는 나무로 침대, 책상, 의자 같은 가구를 만들어요. 열매 상점에서 나무 가구가 팔리면 값의 10%는 세금으로 마을 살림에 가고, 나머지는 목공소 통장에 들어와요.'),
      h('p', {}, '바람에 부서지거나 낡은 벤치와 나무 다리를 고치면 마을 살림이 목공소에 고친 값을 내고, 목공소는 일한 친구에게 품삯을 줘요. 하루에 이익이 남으면 그 10분의 1을 모아 나눔 통장에 내요.'),
      verse('carpenter'), verse('heart'));
    if (id === 'air') return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, '진숲 비행장은 비행기를 빌려주고 팔아요. 친구가 낸 열매 가운데 세금은 마을 살림 통장에 가고, 나머지는 비행장 통장에 들어와요.'),
      h('p', {}, '비행장도 하루에 이익이 남으면 그 10분의 1을 모아 나눔 통장에 내요.'));
    if (id === 'car') return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, '진숲 자동차는 열매 상점의 탈것(자전거, 자동차 같은 것)과 꾸미기 부품을 만들어 팔아요. 팔린 값 가운데 세금은 마을 살림에 가고, 나머지는 자동차 회사 통장에 들어와요.'),
      h('p', {}, '탈것이 하나 팔리면 공장에 조립 주문이 들어와요. 조립 칸 앞에 가서 정해진 차례대로 부품을 달면 회사가 품삯을 줘요.'),
      h('p', {}, '1913년 미국의 포드 자동차 공장은 차 만드는 일을 84단계로 나누고 일꾼마다 한 단계만 맡게 한 뒤, 차가 줄을 따라 움직이며 만들어지는 조립 라인을 들여왔어요. 그래서 차 한 대를 만드는 시간이 12시간이 넘던 것에서 1시간 33분으로 줄었어요.'),
      h('p', { class: 'note' }, '자료: HISTORY.com, Ford\'s assembly line starts rolling'),
      verse('skill'));
    if (id === 'build') return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, '진숲 건설은 집 모양(한옥, 통나무집 같은 것)과 집 넓히기 공사를 팔고, 마을 길의 패인 곳을 메워요. 길을 메우면 마을 살림이 건설 회사에 메운 값을 내요.'),
      h('p', {}, '길이 패는 까닭: 물이 길 밑에 스며들어 고이면 그 위로 차가 지나갈 때 겉이 내려앉아 구멍이 생겨요. 겨울에는 스며든 물이 얼면서 부풀었다가 녹으면 그 자리가 꺼져요. 차가 계속 지나가면 구멍은 더 커져요.'),
      h('p', {}, '그래서 메울 때는 먼저 구멍 속을 깨끗하고 마르게 한 다음 새 아스팔트를 채우고 다져요.'),
      h('p', { class: 'note' }, '자료: 미국 메릴랜드주 도로청(MDOT SHA) 「Potholes」 안내문'),
      verse('rock'));
    if (id === 'bake') return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, '진숲 빵집은 빵을 구워 팔아요. 빵이 하나 팔리면 세금을 뺀 값이 빵집 통장에 들어오고, 빵집은 빵 하나마다 밀가루와 재료 값을 써요. 들어온 열매에서 재료 값을 빼고 남은 것이 빵집의 이익이에요.'),
      h('p', {}, '방앗간에서 밀을 빻고 빵집에서 굽는 것은 값이 없어요. 아이들이 직접 구운 빵은 아이들 것이에요.'));
    if (id === 'ship') return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, '진숲 조선소는 무역 항구에 오는 배와 바다 낚시 배를 손봐요. 다른 마을 주문을 마을이 다 채우면 그 짐을 배로 실어 가는 값(운임)으로 열매 2개를 조선소가 받아요.'),
      h('p', {}, '배 밑바닥에는 따개비 같은 바다 생물과 작은 생물, 바다풀이 붙어 자라요. 이것을 생물 부착(바이오파울링)이라고 해요. 붙은 것이 많을수록 배 겉이 거칠어져 물의 저항이 커지고, 배가 연료를 더 많이 써요. 다른 바다로 생물을 옮겨 퍼뜨리기도 해요.'),
      h('p', { class: 'note' }, '자료: 국제해사기구(IMO) GloFouling 「The issue」, 우즈홀 해양연구소(WHOI) 「Barnacles and Biofilms」'),
      verse('ark'));
    if (id === 'power') return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, '태양광 판은 햇빛이 셀수록 전기를 많이 만들어요. 먼지가 앉거나 눈이 덮이면 전기를 덜 만들어서 닦아 줘야 해요. 비가 오면 비가 먼지를 씻어 줘요.'),
      h('p', {}, '풍력 발전기는 바람이 너무 약하면 서 있고, 너무 세면 부서지지 않게 스스로 멈춰요. 우리 마을 발전기는 순간 바람이 초속 20m를 넘으면 멈춰요.'),
      verse('wind'), verse('sun'));
    return h('section', { class: 'bank-sec' }, h('h3', {}, '배워요'),
      h('p', {}, `열매 상점에서 물건을 사면 물건값의 ${conf().tax}%가 세금으로 마을 살림 통장에 들어가요. 마을 살림은 그 열매로 마을이 쓰는 전기 값과 벤치·나무 다리, 길, 배를 고친 값을 내요.`),
      h('p', {}, '우리나라에서 물건을 살 때 내는 부가가치세의 세율도 10%예요. 세금은 모두가 함께 쓰는 길, 다리, 전기 같은 것을 돌보는 데 쓰여요.'),
      h('p', { class: 'note' }, '친구가 내는 값은 그대로예요. 낸 값 가운데 일부가 마을 살림으로 나뉘어 가는 거예요.'));
  }
  function companyView() {
    const out = [tabs(), h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`))];
    if (data.sunday) out.push(sundayBox());
    if (tab === 'wood') out.push(h('p', { class: 'wk-lead' }, '나무로 가구를 만들고, 마을의 벤치와 나무 다리를 고쳐요.'), exportsSec('wood'), jobsSec('wood'), ledger('wood'), lessons('wood'));
    else if (tab === 'power') out.push(h('p', { class: 'wk-lead' }, '대구의 진짜 햇빛과 바람으로 전기를 만들어 마을에 팔아요.'), jobsSec('power'), ...powerSec(), ledger('power'), lessons('power'));
    else if (tab === 'air') out.push(h('p', { class: 'wk-lead' }, '비행기를 빌려주고 팔아요.'), ledger('air'), lessons('air'));
    else if (tab === 'car') out.push(h('p', { class: 'wk-lead' }, '탈것과 부품을 만들어 팔고, 주문이 오면 자동차를 조립해요.'), exportsSec('car'), jobsSec('car'), ledger('car'), lessons('car'));
    else if (tab === 'build') out.push(h('p', { class: 'wk-lead' }, '집 모양과 집 넓히기를 팔고, 마을 길의 패인 곳을 메워요.'), jobsSec('build'), ledger('build'), lessons('build'));
    else if (tab === 'bake') out.push(h('p', { class: 'wk-lead' }, '빵을 구워 팔아요. 방앗간에서는 아이들이 밀을 빻아요.'), h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { close(); goPlace('bakery'); } }, '🥖 진숲 빵집으로 가기')), exportsSec('bake'), jobsSec('bake'), ledger('bake'), lessons('bake'));
    else if (tab === 'ship') out.push(h('p', { class: 'wk-lead' }, '배를 고치고 따개비를 떼어 내고, 무역 배 짐을 실어 날라요. 다른 나라 주문이 오면 새 배도 지어요.'), exportsSec('ship'), jobsSec('ship'), ledger('ship'), lessons('ship'));
    else out.push(h('p', { class: 'wk-lead' }, '마을 살림은 마을 모두의 통장이에요.'), ledger('village'), lessons('village'));
    if (demo) out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => demoStorm() }, '🌬️ 체험판에서만: 센 바람이 불게 하기')));
    out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => close() }, '닫기')));
    return out;
  }
  // 바로가기의 '마을 일자리': 모든 회사의 일을 한눈에 (누르면 그곳으로 간다)
  function jobsAllView() {
    const out = [h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`))];
    if (data.sunday) out.push(sundayBox());
    const ids = ['wood', 'power', ...(hasFirms() ? FIRMS : []), ...(hasBakery() ? ['bake'] : [])];
    const all = jobs();
    out.push(h('p', { class: 'wk-lead' }, '마을 회사들이 일꾼을 찾아요. 가서 일하면 그 회사가 품삯 열매를 줘요.'), exportsSec(),
      h('section', { class: 'bank-sec' }, h('h3', {}, '🔨 오늘 일자리'), capLine(),
        all.length ? h('div', { class: 'wk-jobs' }, ids.flatMap((id) => {
          const L = jobs(id);
          return L.length ? [h('p', { class: 'wk-co' }, `${COMPANY[id].icon} ${COMPANY[id].name}`), ...L.map(jobRow)] : [];
        })) : h('p', { class: 'bank-good' }, '지금은 일자리가 없어요. 바람이 세게 불거나, 큰비가 오거나, 아침이 되면 생겨요.')),
      h('section', { class: 'bank-sec' }, h('h3', {}, '🏢 회사 통장 보기'),
        h('div', { class: 'wk-cos' }, [...new Set([...ids.filter((id) => id !== 'bake'), ...(hasAir() && ((data && data.accounts) || []).some((a) => a.id === 'air') ? ['air'] : []), ...(hasBakery() && ((data && data.accounts) || []).some((a) => a.id === 'bake') ? ['bake'] : []), 'village'])].map((id) => h('button', {
          class: 'btn btn-soft btn-small', type: 'button', onclick: () => { tab = id; view = companyView; shown = null; redraw(); },
        }, `${COMPANY[id].icon} ${COMPANY[id].short}`)))),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => close() }, '닫기')));
    return out;
  }
  function openJobs() { atHouse = null; show('🔨 마을 일자리', jobsAllView); }
  function openCompany(id, house = null) {
    tab = id;
    atHouse = house;
    const HOUSE = { power: '⚡ 진숲 전력 관리소', wood: '🪚 진숲 목공소', car: '🚗 진숲 자동차 공장', build: '🏗️ 진숲 건설 사무실', ship: '⚓ 진숲 조선소', bake: '🥖 진숲 빵집 통장' };
    show(HOUSE[house] || (id === 'air' ? '🛩️ 진숲 비행장 통장' : '🏢 마을 일터'), companyView);
  }

  // ---------- 일하기 ----------
  async function openJob(spot) {
    atHouse = null;
    await show('🔨 마을 일터', () => {
      const j = jobOf(spot);
      if (!j) return [h('p', { class: 'result-big' }, '여기는 고칠 것이 없어요'), h('p', {}, '친구가 먼저 고쳤거나 비가 씻어 주었어요.'), h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => close() }, '닫기'))];
      return preJob(j);
    });
  }
  function preJob(j) {
    const info = spotInfo(j.spot), K = KIND[j.kind], c = conf(), ex = exportOf(j);
    const out = [h('p', { class: 'result-big' }, ex ? `${ex.country}에 보낼 ${PRODUCT[ex.product].name}` : `${info.name}: ${CAUSE[j.cause] || K.tag}`)];
    if (ex) out.push(exportCard(ex));
    if (data.sunday) { out.push(sundayBox()); }
    else if (!left()) out.push(h('p', { class: 'bank-good' }, `오늘은 일을 ${c.cap}번 다 했어요. 내일 또 일해요!`));
    else {
      const how = {
        repair: '초록 칸에 바늘이 올 때 망치를 내리쳐서 못 세 개를 박아요.', clean: '판 위를 손가락(마우스)으로 문질러 먼지를 닦아요.', snow: '판 위를 문질러 눈을 치워요. 눈은 두 번 문질러야 해요.', inspect: '멈추고, 볼트를 조이고, 날개를 살펴봐요.',
        assemble: '뼈대, 바퀴, 몸체, 운전대, 불빛 검사. 조립 라인 차례대로 부품을 눌러요.', pave: '구멍 속 부스러기를 쓸어 내고, 아스팔트를 알맞게 붓고, 쿵쿵 다져요.',
        boatfix: '바람에 들뜬 배 널빤지에 못을 박아요. 초록 칸에 바늘이 올 때 망치를 내리쳐요.', scrape: '배 밑바닥을 손가락(마우스)으로 문질러 따개비를 떼어 내요. 따개비는 두 번 문질러야 떨어져요.',
        shipbuild: '용골, 늑골, 널빤지, 갑판, 돛대, 물 검사. 조선소 차례대로 새 배를 지어요.',
        furniture: '자 재기, 톱질, 사포질, 다리 달기, 칠하기, 흔들어 보기. 차례대로 가구를 만들어요.',
        bakeorder: '빵집 밀가루로 반죽을 치대고, 부풀리고, 오븐에서 노릇할 때 꺼내 상자에 담아요.',
      }[j.kind];
      out.push(h('p', {}, how), h('p', { class: 'note' }, `다 하면 ${pj((COMPANY[j.account] || COMPANY.wood).name, '이', '가')} 품삯 열매 ${c.wage}개를 줘요.${ex ? ` 회사에는 수출 대금 열매 ${n1(ex.price)}개가 들어와요.` : ''} 오늘 ${left()}번 더 할 수 있어요.`),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => startJob(j) }, `${K.icon} ${K.verb} 시작`)));
    }
    out.push(h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => close() }, '닫기')));
    return out;
  }
  function startJob(j) {
    if (data.sunday) { toast(message({ code: 'SUNDAY' }), 2800); return; }
    if (!left()) { toast(message({ code: 'JOB_CAP' }), 2800); return; }
    const back = () => { stopRaf(); view = () => preJob(j); redraw(); };
    const title = spotInfo(j.spot).name;
    const game = j.kind === 'repair' || j.kind === 'boatfix' ? hammerGame : j.kind === 'inspect' ? inspectGame
      : j.kind === 'assemble' ? (x) => assembleGame(x, { finish, back, title })
        : j.kind === 'pave' ? (x) => paveGame(x, { finish, back, title, setRaf: (f) => { stopExtra = f; } })
          : j.kind === 'shipbuild' ? (x) => buildGame(x, { finish, back, title: '새 배 짓기', what: 'ship' })
            : j.kind === 'furniture' ? (x) => buildGame(x, { finish, back, title: '수출할 가구 만들기', what: 'furniture' })
              : j.kind === 'bakeorder' ? (x) => bakeBoxGame(x, { finish, back, title: '수출할 빵 상자 굽기', setRaf: (f) => { stopExtra = f; } }) : wipeGame;
    view = () => game(j);
    redraw();
  }
  async function finish(j) {
    if (busy) return;
    busy = true;
    stopRaf();
    try {
      const r = await rpc('kids_job_done', { p_token: getToken(), p_job: j.id });
      apply(r);
      sfx.fruit();
      confetti();
      const info = spotInfo(j.spot), K = KIND[j.kind], ex = r.export || null, P = ex ? PRODUCT[ex.product] || PRODUCT.car : null;
      const exLine = ex ? (Number(ex.done) >= Number(ex.need) ? `${ex.country}에 보낼 ${P.name} ${pj(`${ex.need}${P.unit}`, '을', '를')} 다 만들었어요! 배에 실어 보내요. 🚢` : `${ex.country}에 보낼 ${P.name} ${ex.need}${P.unit} 가운데 ${ex.done}${P.unit}째를 만들었어요.`) : '';
      toast(ex ? `${exLine} 품삯 열매 ${r.wage}개를 받았어요.` : `${pj(info.name, '을', '를')} ${K.done}! 품삯 열매 ${r.wage}개를 받았어요.`, 3600);
      onJobDone(j, ex ? `🌏 ${ex.country}에 보낼 ${pj(P.name, '을', '를')} ${K.done}` : null);
      view = () => [h('p', { class: 'result-big' }, `고마워요! ${K.done}`), ex ? h('p', { class: 'bank-good' }, `${exLine} ${(COMPANY[j.account] || COMPANY.wood).name}에 수출 대금 열매 ${n1(ex.price)}개가 들어왔어요.`) : null,
        h('p', {}, `${pj((COMPANY[j.account] || COMPANY.wood).name, '이', '가')} 품삯 열매 ${r.wage}개를 줬어요. ${left() ? `오늘 ${left()}번 더 일할 수 있어요.` : '오늘 일은 다 했어요. 내일 또 일해요!'}`),
        verse(j.account === 'car' ? 'skill' : 'heart'),
        h('div', { class: 'row' },
          h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { tab = j.account; view = companyView; redraw(); } }, '다른 일 보기'),
          h('button', { class: 'btn btn-go', type: 'button', onclick: () => close() }, '닫기'))];
    } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return; }
      toast(message(e), 3200);
      try { await load(); } catch (e2) { /* 그대로 */ }
      view = () => (jobOf(j.spot) ? preJob(jobOf(j.spot)) : [h('p', { class: 'result-big' }, message(e)), h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => close() }, '닫기'))]);
    } finally { busy = false; redraw(); }
  }
  // 망치질: 바늘이 초록 칸에 올 때 내리친다. 못 셋, 못마다 두 번
  function hammerGame(j) {
    const need = 2, hits = [0, 0, 0];
    let cur = 0, t0 = performance.now(), pos = 0, lock = false;
    const nails = hits.map(() => h('span', { class: 'wk-nail' }));
    const needle = h('b', { class: 'wk-needle' });
    const zone = h('span', { class: 'wk-zone' });
    const meter = h('div', { class: 'wk-meter', 'aria-hidden': 'true' }, zone, needle);
    const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, '바늘이 초록 칸에 오면 쾅!');
    const board = h('div', { class: 'wk-plank' + (j.spot.startsWith('bn_') ? ' bench' : '') + (j.kind === 'boatfix' ? ' hull' : '') }, nails);
    const draw = () => nails.forEach((n, i) => { n.style.height = `${Math.max(6, 34 - hits[i] * 14)}px`; n.classList.toggle('now', i === cur); n.classList.toggle('in', hits[i] >= need); });
    const zoneAt = () => { const w = 0.24 - cur * 0.03; const c = [0.5, 0.36, 0.62][cur] || 0.5; return [c - w / 2, c + w / 2]; };
    const placeZone = () => { const [a, b] = zoneAt(); zone.style.left = `${a * 100}%`; zone.style.width = `${(b - a) * 100}%`; };
    const tick = () => {
      if (!meter.isConnected) { raf = 0; return; }
      const sp = 1.6 + cur * 0.45;
      pos = (Math.sin(((performance.now() - t0) / 1000) * sp * Math.PI) + 1) / 2;
      needle.style.left = `${pos * 100}%`;
      raf = requestAnimationFrame(tick);
    };
    const hit = () => {
      if (lock || cur >= 3) return;
      const [a, b] = zoneAt();
      if (pos >= a && pos <= b) {
        hits[cur]++;
        sfx.hammer();
        if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) { /* 그대로 */ }
        if (hits[cur] >= need) { cur++; msg.textContent = cur >= 3 ? '다 박았어요!' : `못 ${cur}개를 박았어요. 다음 못!`; placeZone(); }
        else msg.textContent = '쾅! 한 번 더!';
        draw();
        if (cur >= 3) { lock = true; setTimeout(() => finish(j), 450); }
      } else {
        sfx.bonk();
        msg.textContent = '삐끗! 초록 칸에서 쳐요.';
        board.classList.remove('shake'); void board.offsetWidth; board.classList.add('shake');
      }
    };
    draw(); placeZone();
    raf = requestAnimationFrame(tick);
    return [h('p', { class: 'result-big' }, `🔨 ${spotInfo(j.spot).name} 고치기`), j.kind === 'boatfix' ? h('p', { class: 'note' }, '센 바람에 배 옆 널빤지가 들떴어요. 못을 단단히 박아요.') : null, board, meter, msg,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go wk-big', type: 'button', onclick: hit }, '🔨 쾅!')),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { view = () => preJob(j); redraw(); } }, '그만두기'))];
  }
  // 문질러 닦기: 6×4 칸. 먼지는 한 번, 눈은 두 번
  function wipeGame(j) {
    const hull = j.kind === 'scrape';
    const C = 6, R = 4, need = j.kind === 'snow' || hull ? 2 : 1, dirt = new Array(C * R).fill(need);
    const cells = dirt.map(() => h('i', { class: 'wk-cell ' + (hull ? 'barnacle' : j.kind === 'snow' ? 'snow' : 'dust') }));
    const grid = h('div', { class: 'wk-panel' + (hull ? ' hull' : ''), role: 'img', 'aria-label': hull ? '배 밑바닥' : '태양광 판' }, cells.map((c) => h('span', { class: 'wk-pv' }, c)));
    const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, `깨끗한 칸 0/${C * R}`);
    let down = false, last = -1, done = false, sounds = 0;
    const paint = () => cells.forEach((c, i) => { c.style.opacity = String(dirt[i] / need); });
    const clean = (i) => {
      if (done || i < 0 || i >= dirt.length || dirt[i] <= 0) return;
      dirt[i]--;
      if (++sounds % 3 === 0) sfx.rustle();
      paint();
      const n = dirt.filter((x) => x <= 0).length;
      msg.textContent = `깨끗한 칸 ${n}/${C * R}`;
      if (n >= C * R) { done = true; msg.textContent = hull ? '배 밑바닥이 매끈해졌어요!' : '반짝반짝 깨끗해요!'; sfx.ding(); setTimeout(() => finish(j), 500); }
    };
    const cellAt = (e) => {
      const r = grid.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * C), y = Math.floor(((e.clientY - r.top) / r.height) * R);
      return x >= 0 && x < C && y >= 0 && y < R ? y * C + x : -1;
    };
    grid.addEventListener('pointerdown', (e) => { down = true; last = -1; try { grid.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } const i = cellAt(e); last = i; clean(i); });
    grid.addEventListener('pointermove', (e) => { if (!down) return; const i = cellAt(e); if (i !== last) { last = i; clean(i); } });
    const up = () => { down = false; last = -1; };
    grid.addEventListener('pointerup', up);
    grid.addEventListener('pointercancel', up);
    paint();
    // 자판으로도: 한 줄씩 닦기
    const rowBtn = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { const i = dirt.findIndex((x) => x > 0); if (i < 0) return; const r0 = Math.floor(i / C) * C; for (let k = r0; k < r0 + C; k++) if (dirt[k] > 0) clean(k); } }, hull ? '한 줄 긁기' : '한 줄 닦기');
    return [h('p', { class: 'result-big' }, `${KIND[j.kind].icon} ${spotInfo(j.spot).name} ${KIND[j.kind].verb}`), grid, msg,
      h('div', { class: 'row' }, rowBtn, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { view = () => preJob(j); redraw(); } }, '그만두기'))];
  }
  // 풍력 발전기 점검: 멈추기(꾹 누르기), 볼트 조이기(차례대로), 날개 살펴보기
  function inspectGame(j) {
    let step = 0, holdT = 0, holdRaf = 0, next = 1;
    const box = h('div', { class: 'wk-inspect' });
    const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' });
    const steps = h('ol', { class: 'fd-steps' }, ['멈추기', '볼트 조이기', '날개 살펴보기'].map((t) => h('li', {}, t)));
    const setSteps = () => [...steps.children].forEach((li, i) => { li.className = i < step ? 'done' : i === step ? 'now' : ''; });
    function stage() {
      setSteps();
      if (step === 0) {
        const bar = h('b', {});
        const btn = h('button', { class: 'btn btn-go wk-big', type: 'button' }, '⏹️ 꾹 눌러서 멈추기');
        const start = () => {
          const t0 = performance.now() - holdT * 1500;
          const run = () => { holdT = Math.min(1, (performance.now() - t0) / 1500); bar.style.width = `${holdT * 100}%`; if (holdT >= 1) { sfx.ding(); step = 1; stage(); return; } holdRaf = requestAnimationFrame(run); };
          cancelAnimationFrame(holdRaf); holdRaf = requestAnimationFrame(run);
        };
        const stop = () => { cancelAnimationFrame(holdRaf); if (holdT < 1) { holdT = 0; bar.style.width = '0%'; } };
        btn.addEventListener('pointerdown', start);
        btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop); btn.addEventListener('pointercancel', stop);
        btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); holdT = Math.min(1, holdT + 0.34); bar.style.width = `${holdT * 100}%`; if (holdT >= 1) { sfx.ding(); step = 1; stage(); } } });
        msg.textContent = '날개가 다 설 때까지 멈춤 단추를 꾹 누르고 있어요.';
        box.replaceChildren(h('div', { class: 'bar wk-hold' }, bar), btn);
      } else if (step === 1) {
        next = 1;
        const order = [1, 2, 3, 4].sort(() => Math.random() - 0.5);
        const bolts = order.map((n) => {
          const b = h('button', { class: 'wk-bolt', type: 'button', 'aria-label': `${n}번 볼트` }, String(n));
          b.addEventListener('click', () => {
            if (b.classList.contains('ok')) return;
            if (n === next) { b.classList.add('ok'); sfx.chop(); next++; if (next > 4) { step = 2; setTimeout(stage, 350); } else msg.textContent = `${next}번 볼트를 조여요.`; }
            else { sfx.bonk(); msg.textContent = `${next}번부터 차례대로 조여요.`; }
          });
          return b;
        });
        msg.textContent = '1번 볼트부터 차례대로 눌러 조여요.';
        box.replaceChildren(h('div', { class: 'wk-bolts' }, bolts));
      } else if (step === 2) {
        let seen = 0;
        const blades = [1, 2, 3].map((n) => {
          const b = h('button', { class: 'wk-blade', type: 'button' }, `날개 ${n}`);
          b.addEventListener('click', () => { if (b.classList.contains('ok')) return; b.classList.add('ok'); b.textContent = `날개 ${n} ✓ 괜찮아요`; sfx.tick(); seen++; if (seen >= 3) { msg.textContent = '다 살펴봤어요. 다시 돌려요!'; box.append(h('div', { class: 'row' }, h('button', { class: 'btn btn-go wk-big', type: 'button', onclick: () => finish(j) }, '▶️ 다시 돌리기'))); } });
          return b;
        });
        msg.textContent = '날개 세 개를 하나씩 눌러 금 간 데가 없는지 살펴봐요.';
        box.replaceChildren(h('div', { class: 'wk-blades' }, blades));
      }
    }
    stage();
    return [h('p', { class: 'result-big' }, `🔧 ${spotInfo(j.spot).name} 점검`), steps, box, msg,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { cancelAnimationFrame(holdRaf); view = companyView; redraw(); } }, '그만두기'))];
  }
  async function demoStorm() {
    if (busy) return;
    busy = true;
    try { apply(await rpc('kids_works_demo_storm', { p_token: getToken() })); toast('센 바람이 불어서 벤치가 부서졌어요 (체험판).', 2600); } catch (e) { toast(message(e), 2600); } finally { busy = false; redraw(); }
  }

  // ---------- 문, 알림판 ----------
  function onDoor(id) {
    if (id === 'co_wood') { openCompany('wood', 'wood'); return true; }
    if (id === 'co_power') { openCompany('power', 'power'); return true; }
    if (/^co_(car|build|ship)$/.test(String(id))) { if (!hasFirms()) return false; openCompany(id.slice(3), id.slice(3)); return true; }
    if (String(id).startsWith('job_')) { openJob(id.slice(4)); return true; }
    return false;
  }
  function promptAct(id) {
    if (!String(id).startsWith('job_')) return '들어가기';
    const j = jobOf(id.slice(4));
    if (data && data.sunday) return '주일 쉼';
    return j ? KIND[j.kind].verb : '보기';
  }
  // 알림판 '오늘 할 일': 마을 일자리
  async function mission() {
    try { await load(); } catch (e) { return null; }
    if (!data || data.sunday) return null;
    const list = jobs(), c = conf(), mine = data.mine || 0;
    if (!list.length && !mine) return null;
    const nk = (...ks) => list.filter((j) => ks.includes(j.kind)).length;
    const rep = nk('repair'), cl = nk('clean', 'snow'), ins = nk('inspect'), pv = nk('pave'), asm = nk('assemble'), bt = nk('boatfix', 'scrape');
    const sb = nk('shipbuild'), fu = nk('furniture'), bo = nk('bakeorder'), exn = list.filter((j) => j.export).length;
    const parts = [exn ? `🌏 수출 일 ${exn}개` : '', rep ? `고칠 곳 ${rep}곳` : '', cl ? `닦을 판 ${cl}장` : '', ins ? `점검 ${ins}대` : '', pv ? `메울 길 ${pv}곳` : '', asm ? `조립할 차 ${asm}대` : '', bt ? `손볼 배 ${bt}척` : '',
      sb ? `지을 배 ${sb}척` : '', fu ? `만들 가구 ${fu}점` : '', bo ? `구울 빵 상자 ${bo}개` : ''].filter(Boolean);
    const first = list.find((j) => j.kind !== 'inspect');
    return { icon: '🔨', title: '마을 일자리', sub: mine >= c.cap ? `오늘 일 ${mine}/${c.cap}번을 다 했어요` : parts.length ? `${parts.join(', ')} · 품삯 열매 ${c.wage}개` : '지금은 일이 없어요',
      done: mine >= c.cap || !list.length, state: mine >= c.cap ? '다 함' : list.length ? '일 있음' : '없음',
      go: () => (first && houseOf(first.spot) && houseOf(first.spot).door === 'bakery' ? goBakeryExport() : goPlace(first ? (houseOf(first.spot) ? houseOf(first.spot).door : 'job_' + first.spot) : list.length ? 'co_power' : 'co_wood')) };
  }
  // 고장 난 벤치를 누르면
  function onBrokenBench(spot) {
    const j = jobOf(spot);
    if (!j) return;
    goPlace('job_' + spot);
  }

  // 빵집 창의 '수출 빵' 칸: 빵 상자 일감과 그 주문
  const bakeJobs = () => jobs('bake').map((j) => ({ ...j, ex: exportOf(j) }));
  return { load, onDoor, promptAct, mission, onBrokenBench, openCompany, openJobs, openJob, bakeJobs, exportCard, get data() { return data; } };
}
