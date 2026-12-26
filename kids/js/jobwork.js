// 진숲 어린이 마을 — 직업마다 그 직업을 가진 아이만 하는 일 (2026-12-27)
// 지금 그 직업인 아이가 하루에 하나를 만들면 마을에 이름과 함께 며칠 놓이고, 다른 아이들이 와서 반겨 준다.
// 규칙과 숫자는 서버(sql/2026-12-27-jobwork.sql)가, 이름과 차례는 js/jobwork-data.js가 정한다. 마을에 보이는 모습은 직업마다 3D 파일(예: js/birdtree.js)이 그린다.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { miniGame } from './jobstages.js';
import { svgBox } from './baker-data.js';
import { LEVELS, CAREERS } from './career-data.js';
import { JOBWORK, JOBWORK_IDS } from './jobwork-data.js';

const row = (...k) => h('div', { class: 'row' }, k.filter(Boolean));
const btn = (text, cls, onclick, more = {}) => h('button', { class: `btn ${cls}`, type: 'button', onclick, ...more }, text);
const sec = (title, ...k) => h('section', { class: 'bank-sec' }, title ? h('h3', {}, title) : null, ...k.filter(Boolean));

export function createJobwork({ rpc, getToken, openSheet, shows = () => ({}), onFruits = () => {}, onAvatar = () => {}, onSessionLost = () => {}, enabled = () => [], goPlace = () => {}, onNews = () => {}, onMade = () => {}, say = () => {}, demo = false }) {
  let data = null, busy = false, body = null, view = null, job = null, stopGame = null;
  const on = (id) => (enabled() || []).includes(id) && !!JOBWORK[id];
  const conf = () => ({ pay: 1, paymax: 3, jobs: {}, ...((data && data.conf) || {}) });
  const jobConf = (id) => conf().jobs[id] || { days: 7, menu: {} };
  const works = (id) => ((data && data.works) || []).filter((w) => w.job === id && JOBWORK[id].items[w.item]);
  const pic = (J, item, look, w, cls = 'bk-pic') => { const s = svgBox(J.svg(item, look, w), cls); s.setAttribute('viewBox', J.view || '50 0 210 170'); return s; };

  function apply(r) {
    if (!r || !r.conf) return;
    data = r;
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (r.avatar) onAvatar(r.avatar);
    const S = shows();
    for (const id of JOBWORK_IDS) if (S[id]) S[id].set(works(id));
  }
  // 마을에 놓인 것을 받아 온다. 그사이 친구들이 반겨 주었으면 한 번 알려 준다
  async function load() {
    if (!JOBWORK_IDS.some(on) || !getToken()) return null;
    try { apply(await rpc('kids_jobwork', { p_token: getToken() })); } catch (e) { if (e.code === 'SESSION') onSessionLost(); return null; }
    const n = data && data.mine ? data.mine.fresh : 0;
    if (n > 0) {
      const J = JOBWORK[data.job];
      toast(J ? J.fresh(n * conf().pay) : `친구들이 내가 만든 것을 반겨 주어서 열매 ${n * conf().pay}개를 받았어요!`, 4200); sfx.fruit();
      rpc('kids_jobwork', { p_token: getToken(), p_seen: true }).then(apply).catch(() => {});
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

  const I = (J, id) => J.items[id].name;
  const sample = (J, id) => (typeof J.sample === 'function' ? J.sample(id) : J.sample);
  // 직업마다 다른 말 (정비사는 만들지 않고 고친다)
  const word = (J) => ({ did: '만들었어요', start: '만들기 시작', end: '다 만들면', stuff: '재료는', ...J.word });

  // ---------- 창 ----------
  const stop = () => { if (stopGame) { stopGame(); stopGame = null; } };
  const close = () => { stop(); modal.close(); };
  function redraw(top = true) { if (!body || !body.isConnected || !view) return; stop(); body.replaceChildren(...view().filter(Boolean)); if (top) { const s = document.getElementById('modalBody'); if (s) s.scrollTop = 0; } }
  const go = (v) => { view = v; redraw(); };
  async function open(id) {
    if (!on(id)) { toast('곧 열려요! 조금만 기다려 줘요.', 2600); return; }
    stop(); job = id; view = homeView;
    const J = JOBWORK[id];
    body = h('div', { class: 'talk bank jobwork' }, h('p', { class: 'fb-empty' }, '살펴보는 중…'));
    openSheet(`${J.icon} ${J.title}`, body, 'bank-sheet');
    if (!(await load()) && !data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '지금은 볼 수 없어요. 조금 뒤에 다시 와요.')); return; }
    redraw();
  }
  function homeView() {
    const J = JOBWORK[job], list = works(job), mine = data.job === job, L = jobConf(job);
    return [h('p', { class: 'wk-lead' }, J.lead), mine ? makerSec() : null,
      list.length ? sec(`${J.icon} 지금 볼 수 있는 ${list.length}${J.unit}`, h('div', { class: 'bk-trays' }, list.map(card)), h('p', { class: 'note' }, J.note(conf(), L))) : sec(null, h('p', { class: 'fb-empty' }, J.empty)),
      mine ? null : sec(`${CAREERS[job].icon} 나도 하고 싶어요`, h('p', {}, J.invite), row(btn('🏫 직업학교로 가기', 'btn-soft btn-small', () => { close(); goPlace('school'); }))),
      J.verse ? h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${J.verse[0]}"`), h('cite', {}, J.verse[1]), h('small', { class: 'cr-gloss' }, J.verse[2])) : null,
      row(btn('닫기', 'btn-plain', close))];
  }
  function card(w) {
    const J = JOBWORK[job], x = J.extra ? J.extra(w) : '';
    return h('div', { class: 'bk-tray' }, pic(J, w.item, w.look, w), h('div', { class: 'bk-info' }, h('b', {}, J.full(w.item, w.look)), h('span', {}, `${w.me ? '내가' : `${w.by || '친구'} ${josa(J.who, '이', '가')}`} ${word(J).did}`),
      h('span', { class: 'jw-state' }, J.state(w)), x ? h('small', {}, x) : null, w.cheers ? h('small', {}, `${J.cheer.label} ${w.cheers}번`) : null),
    h('div', { class: 'bk-act' }, w.cheered ? h('span', { class: 'pill' }, J.cheer.done) : btn(J.cheer.label, 'btn-soft btn-small', () => cheer(w))));
  }
  async function cheer(w) {
    const J = JOBWORK[job], r = await call('kids_jobwork_cheer', { p_work: w.id });
    if (r) { (sfx[J.cheer.sound] || sfx.pop)(); const S = shows()[job]; if (S && S.cheer) S.cheer(w.id); onNews({ k: 'cheer', j: job, w: w.id }); toast(J.cheer.toast(w), 2600); } else await load();
    redraw(false);
  }
  function makerSec() {
    const J = JOBWORK[job], C = CAREERS[job], m = data.mine || {}, L = jobConf(job);
    return sec(`${C.icon} 나는 ${C.name}`, m.n ? h('p', { class: 'cr-rank' }, h('b', { style: `--c:${C.col}` }, `지금까지 ${m.n}${J.unit}`), m.cheers ? h('span', {}, `친구들이 ${m.cheers}번 반겨 주었어요`) : null) : null,
      data.done ? h('p', { class: 'bank-good' }, J.doneToday) : h('p', {}, J.pick),
      data.done ? null : h('div', { class: 'bk-menu' }, Object.entries(J.items).map(([id, I]) => {
        const lv = L.menu[id] === undefined ? I.lv : L.menu[id], lock = data.lv < lv;
        return h('button', { class: 'bk-pick', type: 'button', disabled: lock, onclick: () => { sfx.pop(); go(() => itemView(id)); } }, pic(J, id, sample(J, id)), h('b', {}, I.name), h('small', {}, lock ? `${LEVELS[lv][1]} ${josa(LEVELS[lv][0], '이', '가')} 되면` : '\u00a0'));
      })));
  }
  function itemView(id) {
    const J = JOBWORK[job], I = J.items[id];
    return [h('p', { class: 'result-big' }, `${J.icon} ${I.name}`), h('figure', { class: 'bk-fig' }, pic(J, id, sample(J, id)), h('small', {}, I.about)), h('ol', { class: 'fd-steps' }, J.steps(id).map((x) => h('li', {}, x.name))),
      h('p', { class: 'note' }, `${word(J).stuff} ${josa(CAREERS[job].co, '이', '가')} 대요. ${word(J).end} 자격 수당 열매 ${data.bonus || 0}개를 받아요.`),
      row(btn('다른 것 고르기', 'btn-plain', () => go(homeView)), btn(`${CAREERS[job].icon} ${word(J).start}`, 'btn-go', () => go(() => studioView(id))))];
  }
  function studioView(id) {
    const J = JOBWORK[job], P = J.steps(id), strip = h('ol', { class: 'fd-steps bk-strip' }, P.map((x) => h('li', {}, x.name)));
    stop();
    const g = miniGame({ engine: 'chain', parts: P, show: (i) => { [...strip.children].forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'now' : ''; }); } }, (look) => { stop(); finish(id, look); });
    stopGame = g.stop;
    return [h('p', { class: 'result-big' }, `${J.icon} ${I(J, id)}`), strip, ...g.els, row(btn('그만두기', 'btn-plain btn-small', () => { stop(); go(homeView); }))];
  }
  async function finish(id, look) {
    const J = JOBWORK[job], r = await call('kids_jobwork_make', { p_job: job, p_item: id, p_look: look });
    if (!r) { await load(); go(homeView); return; }
    const lv = r.career && r.career.up ? r.lv : 0, w = ((data && data.works) || []).find((x) => x.id === r.made);
    confetti(); sfx.success(); say(`${josa(I(J, id), '을', '를')} 다 ${word(J).did}!`);
    onMade(job, id, look); onNews({ k: 'new', j: job, i: id });
    go(() => [h('p', { class: 'result-big' }, `${josa(J.full(id, look), '이', '가')} 다 됐어요!`), h('figure', { class: 'bk-fig big' }, pic(J, id, look, w)),
      h('p', { class: 'bank-good' }, `${J.ready}${r.paid ? ` 자격 수당 열매 ${r.paid}개도 받았어요.` : ''}`),
      lv ? h('p', { class: 'bank-good' }, `${LEVELS[lv][1]} 이제 ${josa(LEVELS[lv][0], '이에요', '예요')}! ${J.more}`) : null,
      row(btn('모두 보기', 'btn-soft', () => go(homeView)), btn('밖에서 보기', 'btn-go', close))]);
  }

  // 회사 창과 직업학교에 넣는 칸: 지금 이 직업인 아이에게만
  function jobSec(id) {
    if (!on(id) || !data || data.job !== id) return null;
    const J = JOBWORK[id];
    return sec(`${J.icon} ${josa(CAREERS[id].name, '이라서', '라서')} 하는 일`, h('p', { class: data.done ? 'bank-good' : '' }, data.done ? J.doneToday : J.pick), row(btn(`${J.icon} ${data.done ? `${J.title} 보기` : J.verb}`, 'btn-go', () => open(id))));
  }
  // 오늘 할 일: 그 직업인데 오늘 아직 만들지 않았을 때
  async function mission() {
    if (!JOBWORK_IDS.some(on)) return null;
    if (!data) await load();
    const J = data && JOBWORK[data.job];
    if (!J) return null;
    const [title, sub, done, act] = J.mission;
    return { icon: J.icon, title, sub: data.done ? done : sub, done: !!data.done, state: data.done ? '마침' : act, go: () => goPlace(J.door) };
  }
  // 친구가 만들거나 반겨 주었다: 다시 받는다 (몰아서 한 번)
  let wait = 0;
  function onNet(p, name) {
    if (!on(p.j)) return;
    const J = JOBWORK[p.j];
    if (p.k === 'new' && J.items[p.i]) toast(J.news(name, p.i), 3600);
    if (p.k === 'cheer') { const S = shows()[p.j]; if (S && S.cheer) S.cheer(Number(p.w)); }
    clearTimeout(wait); wait = setTimeout(() => load(), 900);
  }
  const api = { on, load, open, jobSec, mission, onNet, stop, works, reset: () => { data = null; }, get data() { return data; } };
  if (demo) window.kvJobwork = api;
  return api;
}
