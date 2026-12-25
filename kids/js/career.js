// 진숲 어린이 마을 — 진숲 직업학교: 입학, 사흘 수업(배우기, 실습, 시험), 자격증, 직업과 작업복 (2026-12-25)
// 수업료와 차례, 자격증은 모두 서버(sql/2026-12-25-career.sql)가 정한다. 건물은 js/schoolisle.js, 배우는 글과 문제는 js/career-data.js.
import { h, modal, toast, confetti, josa } from './ui.js';
import { sfx } from './sound.js';
import { message } from './api.js';
import { STAGES, miniGame } from './jobstages.js';
import { CAREERS, CAREER_IDS, SCHOOL_VERSE, LESSONS, LEVELS, levelOf } from './career-data.js';

const row = (...k) => h('div', { class: 'row' }, k.filter(Boolean));
const btn = (text, cls, onclick, more = {}) => h('button', { class: `btn ${cls}`, type: 'button', onclick, ...more }, text);
const sec = (title, ...k) => h('section', { class: 'bank-sec' }, title ? h('h3', {}, title) : null, ...k.filter(Boolean));
const verse = (t, ref, gloss) => h('blockquote', { class: 'tithe-verse small' }, h('p', {}, `"${t}"`), h('cite', {}, ref), gloss ? h('small', { class: 'cr-gloss' }, gloss) : null);
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const NTH = ['첫째', '둘째', '셋째'];
const md = (d) => { const m = /^(\d+)-(\d+)-(\d+)$/.exec(d || ''); return m ? `${+m[1]}년 ${+m[2]}월 ${+m[3]}일` : ''; };

export function createCareer({ rpc, getToken, onFruits = () => {}, onAvatar = () => {}, onSessionLost = () => {}, openSheet, enabled = () => true, goPlace = () => {}, onCert = () => {}, demo = false }) {
  let data = null, busy = false, body = null, view = null, stopGame = null;
  const conf = () => ({ on: true, fee: 10, bonus: 1, levels: [8, 25], ...((data && data.conf) || {}) });
  const cert = (id) => (data && data.certs && data.certs[id]) || null;
  const rank = (id) => LEVELS[levelOf((cert(id) || {}).n || 0, conf().levels)];

  function apply(r) {
    if (!r) return;
    data = r;
    if (Number.isInteger(r.fruits)) onFruits(r.fruits);
    if (r.avatar) onAvatar(r.avatar);
  }
  async function load() { if (enabled()) apply(await rpc('kids_career', { p_token: getToken() })); }
  async function call(fn, args = {}) {
    if (busy) return null;
    busy = true;
    try { const r = await rpc(fn, { p_token: getToken(), ...args }); apply(r); return r; } catch (e) {
      if (e.code === 'SESSION') { close(); onSessionLost(); return null; }
      sfx.bonk(); toast(message(e), 3200);
      try { await load(); } catch (e2) { /* 그대로 */ }
      return null;
    } finally { busy = false; }
  }

  // ---------- 창 ----------
  const stop = () => { if (stopGame) { stopGame(); stopGame = null; } };
  const close = () => { stop(); modal.close(); };
  function redraw(top = true) { if (!body || !body.isConnected || !view) return; stop(); body.replaceChildren(...view().filter(Boolean)); if (top) { const s = document.getElementById('modalBody'); if (s) s.scrollTop = 0; } }
  const go = (v) => { view = v; redraw(); };
  async function open(v = homeView) {
    stop(); view = v;
    body = h('div', { class: 'talk bank career' }, h('p', { class: 'fb-empty' }, '학교 문을 여는 중…'));
    openSheet('🏫 진숲 직업학교', body, 'bank-sheet');
    try { await load(); } catch (e) { if (e.code === 'SESSION') { close(); onSessionLost(); return; } body.replaceChildren(h('p', { class: 'fb-empty' }, message(e))); return; }
    if (!data) { body.replaceChildren(h('p', { class: 'fb-empty' }, '직업학교가 곧 열려요.')); return; }
    redraw();
  }
  // 다음 수업은 언제: 토요일이면 주일을 쉬고 월요일
  const nextDay = (name) => (new Date(data.now + 9 * 3600000).getUTCDay() === 6 ? `내일은 주일이라 쉬고, 월요일에 '${name}' 시간이 있어요.` : `내일은 '${name}' 시간이에요.`);
  const steps = (n) => h('ol', { class: 'fd-steps' }, LESSONS.map((L, i) => h('li', { class: i < n ? 'done' : i === n ? 'now' : '' }, L[0])));
  const levelBar = (id) => {
    const n = (cert(id) || {}).n || 0, lv = conf().levels, k = levelOf(n, lv);
    if (k === 2) return h('p', { class: 'note' }, `지금까지 일 ${n}번. 이 일을 아주 잘하는 장인이에요.`);
    const a = k ? lv[0] : 0, b = lv[k];
    return h('div', { class: 'cr-lv' }, h('div', { class: 'bar' }, h('b', { style: `width:${Math.max(4, ((n - a) / (b - a)) * 100)}%` })), h('small', {}, `일 ${n}번 했어요. ${b - n}번 더 하면 ${LEVELS[k + 1][0]}!`));
  };

  // 다니는 과정: 오늘 할 수업
  function courseSec() {
    const id = data.course, C = CAREERS[id];
    if (!C) return null;
    const n = data.step || 0, L = LESSONS[n];
    return sec(`${C.icon} ${C.name} 과정을 다니고 있어요`, steps(n),
      data.sunday ? h('p', { class: 'bank-good' }, '오늘은 주일이라 학교도 쉬어요. 내일 만나요!')
        : data.today ? [h('p', { class: 'bank-good' }, `오늘 수업은 마쳤어요. ${nextDay(L[0])}`), demo ? row(btn('⏩ 체험판에서만: 하루 보내기', 'btn-plain btn-small', async () => { if (await call('kids_career_demo_next')) redraw(); })) : null]
          : [h('p', {}, `오늘은 ${NTH[n]} 날, '${L[0]}' 시간이에요. ${josa(L[2], '이', '가')} 기다려요.`), row(btn(`${L[1]} ${L[0]} 시작`, 'btn-go', () => startLesson()))]);
  }
  // 내 직업
  function mySec() {
    const id = data.job, C = CAREERS[id];
    if (!C) return null;
    const R = rank(id);
    return sec(`${C.icon} 내 직업은 ${C.name}`, h('p', { class: 'cr-rank' }, h('b', { style: `--c:${C.col}` }, `${R[1]} ${R[0]}`), h('span', {}, C.co)), levelBar(id),
      h('p', { class: 'note' }, conf().bonus ? `${C.co}에서 일하면 품삯에 자격 수당 열매 ${conf().bonus}개를 더 받아요. 수당은 마을 살림에서 나와요.` : `${C.co}에서 일해요.`),
      row(btn(`🚶 일하러 가기`, 'btn-go', () => { close(); goPlace(C.door); }), btn(data.work ? '👕 작업복 벗기' : `🦺 작업복 입기`, 'btn-soft', async () => {
        const on = !data.work, r = await call('kids_career_wear', { p_on: on });
        if (r) { sfx.pop(); toast(on ? `${josa(C.wear, '을', '를')} 입었어요!` : '내 옷으로 갈아입었어요.', 2600); redraw(false); }
      })));
  }
  function certSec() {
    const ids = CAREER_IDS.filter((id) => cert(id));
    if (!ids.length) return null;
    return sec('📜 내 자격증', h('div', { class: 'cr-certs' }, ids.map((id) => {
      const C = CAREERS[id], R = rank(id), mine = data.job === id;
      return h('div', { class: 'wk-job' + (mine ? ' ex' : '') }, h('b', { class: 'cr-ic', style: `--c:${C.col}`, 'aria-hidden': 'true' }, C.icon),
        h('div', {}, h('b', {}, C.name), h('span', {}, `${R[0]} · 일 ${cert(id).n || 0}번 · ${md(cert(id).at)}에 받음`)),
        mine ? h('span', { class: 'pill' }, '지금 직업') : btn('이 직업으로', 'btn-soft btn-small', () => go(() => moveView(id))));
    })));
  }
  function moveView(id) {
    const C = CAREERS[id], N = CAREERS[data.job];
    return [h('p', { class: 'result-big' }, `${C.icon} ${josa(C.name, '이', '가')} 될까요?`),
      h('p', {}, `${N ? `${N.name}에서 ${josa(C.name, '으로', '로')} 옮겨요. ` : ''}자격증과 경력은 그대로 남아요. 직업은 하루에 한 번만 바꿀 수 있어요.`),
      row(btn('다시 생각할래요', 'btn-plain', () => go(homeView)), btn('옮길래요', 'btn-go', async () => {
        const r = await call('kids_career_set', { p_job: id });
        if (r) { sfx.success(); toast(`이제 ${josa(C.name, '이에요', '예요')}!`, 2800); }
        go(homeView);
      }))];
  }
  function homeView() {
    const c = conf(), folks = (data.folks || []).filter((f) => CAREERS[f.job]);
    const free = CAREER_IDS.filter((id) => !cert(id) && data.course !== id);
    return [h('div', { class: 'bank-top' }, h('span', { class: 'pill' }, `🍎 가진 열매 ${data.fruits}개`)),
      c.on === false ? h('p', { class: 'bank-good' }, '지금은 선생님이 직업학교를 쉬게 했어요.') : null,
      courseSec(), mySec(), certSec(),
      free.length ? sec(data.course || data.job ? '🎒 다른 직업도 배워 봐요' : '🎒 배우고 싶은 직업을 골라요',
        h('p', { class: 'note' }, `수업료는 열매 ${c.fee}개예요. 하루에 하나씩 사흘 동안 배우고 시험을 마치면 자격증을 받아요. 자격증이 없어도 마을 일은 누구나 할 수 있고, 품삯은 어느 직업이나 같아요.`),
        h('div', { class: 'cr-grid' }, free.map((id) => { const C = CAREERS[id]; return h('button', { class: 'cr-job', type: 'button', style: `--c:${C.col}`, onclick: () => go(() => jobView(id)) }, h('i', { 'aria-hidden': 'true' }, C.icon), h('b', {}, C.name), h('small', {}, C.co)); }))) : null,
      folks.length ? sec('👋 마을의 일꾼들', h('div', { class: 'cr-folks' }, folks.map((f) => h('span', { class: 'pill' }, `${CAREERS[f.job].icon} ${f.name}`)))) : null,
      verse(SCHOOL_VERSE[0], SCHOOL_VERSE[1], SCHOOL_VERSE[2]), row(btn('닫기', 'btn-plain', close))];
  }
  function jobView(id) {
    const C = CAREERS[id], c = conf(), busyC = data.course && CAREERS[data.course], poor = data.fruits < c.fee;
    return [h('p', { class: 'result-big' }, `${C.icon} ${C.name}`), h('p', {}, C.does),
      sec('🗓️ 사흘 수업', h('ol', { class: 'store-steps' }, LESSONS.map(([a, i, t]) => h('li', {}, h('b', {}, `${i} ${a}`), h('span', {}, t))))),
      sec('🎁 자격증을 받으면', h('ul', { class: 'cr-list' }, h('li', {}, `${C.icon} 그림이 내 이름 앞에 붙어요.`), h('li', {}, `${josa(C.wear, '으로', '로')} 된 작업복을 입을 수 있어요.`), c.bonus ? h('li', {}, `${C.co}에서 일할 때마다 열매 ${c.bonus}개를 더 받아요.`) : null, h('li', {}, '일을 많이 하면 숙련공을 거쳐 장인이 돼요.'))),
      c.on === false ? h('p', { class: 'bank-good' }, '지금은 선생님이 직업학교를 쉬게 했어요.')
        : data.sunday ? h('p', { class: 'bank-good' }, '오늘은 주일이라 학교도 쉬어요. 내일 입학할 수 있어요.')
          : busyC ? h('p', { class: 'bank-good' }, `지금 다니는 ${busyC.name} 과정을 마치면 배울 수 있어요.`)
            : h('p', { class: 'note' }, poor ? `수업료는 열매 ${c.fee}개예요. ${c.fee - data.fruits}개를 더 모아서 다시 와요.` : `수업료 열매 ${c.fee}개는 마을 살림에 들어가 마을 길과 벤치를 고치는 데 써요.`),
      row(btn('다른 직업 보기', 'btn-plain', () => go(homeView)), c.on !== false && !data.sunday && !busyC ? btn(`🎒 열매 ${c.fee}개 내고 입학하기`, 'btn-go', async () => {
        const r = await call('kids_career_join', { p_job: id });
        if (r) { sfx.success(); toast(`${C.name} 과정에 입학했어요! 바로 첫 수업을 들을 수 있어요.`, 3200); go(homeView); } else redraw(false);
      }, { disabled: poor }) : null)];
  }

  // ---------- 수업 ----------
  function startLesson() {
    const id = data.course, n = data.step || 0;
    if (n === 0) go(cardsView(id, 0)); else if (n === 1) go(gameView(id, 0)); else go(quizView(id, 4, () => go(gameView(id, 2))));
  }
  const top3 = (id, n, text) => [h('p', { class: 'result-big' }, `${CAREERS[id].icon} ${CAREERS[id].name} ${LESSONS[n][0]}`), text ? h('p', { class: 'jg-stage' }, text) : null];
  const quit = () => btn('그만두기', 'btn-plain btn-small', () => go(homeView));
  // 첫날: 말씀 한 장, 배움 카드 넷, 문제 셋
  function cardsView(id, i) {
    return () => {
      const C = CAREERS[id], all = C.cards.length + 1, card = i ? C.cards[i - 1] : null;
      return [...top3(id, 0, `${i + 1} / ${all}`),
        card ? h('div', { class: 'cr-card', style: `--c:${C.col}` }, h('i', { 'aria-hidden': 'true' }, card[0]), h('b', {}, card[1]), h('p', {}, card[2]))
          : h('div', { class: 'cr-card bible' }, h('i', { 'aria-hidden': 'true' }, '📖'), h('b', {}, C.who.name), h('p', {}, C.who.say), verse(C.who.verse, C.who.ref, C.who.gloss)),
        row(i ? btn('이전', 'btn-plain', () => go(cardsView(id, i - 1))) : quit(), i + 1 < all ? btn('다음', 'btn-go', () => { sfx.pop(); go(cardsView(id, i + 1)); }) : btn('📝 문제 풀기', 'btn-go', () => go(quizView(id, 3, () => finish(1)))))];
    };
  }
  // 문제: 틀리면 까닭을 읽고 다시 고른다. 다 맞혀야 넘어간다
  function quizView(id, count, done) {
    const C = CAREERS[id], Q = shuffle(C.quiz).slice(0, count).map(([q, a, why]) => ({ q, right: a[0], opts: shuffle(a), why }));
    let k = 0;
    const one = () => {
      const x = Q[k], msg = h('p', { class: 'cr-why', 'aria-live': 'polite' }), next = row(quit());
      const box = h('div', { class: 'cr-opts' }, x.opts.map((o) => h('button', { class: 'btn btn-soft', type: 'button', onclick: (ev) => {
        const el = ev.currentTarget;
        if (o !== x.right) { sfx.bonk(); el.disabled = true; el.classList.add('no'); msg.textContent = '다시 생각해 볼까요? 남은 답에서 골라요.'; return; }
        sfx.success(); el.classList.add('yes'); [...box.children].forEach((b) => { b.disabled = true; });
        msg.textContent = `맞았어요! ${x.why}`;
        const last = k + 1 >= Q.length;
        next.replaceChildren(btn(last ? (count > 3 ? '🔨 솜씨 시험 보기' : '수업 마치기') : '다음 문제', 'btn-go', () => { if (last) done(); else { k++; go(one); } }));
        next.scrollIntoView({ block: 'nearest' });
      } }, o)));
      return [...top3(id, count > 3 ? 2 : 0, `문제 ${k + 1} / ${Q.length}`), h('p', { class: 'cr-q' }, x.q), box, msg, next];
    };
    return one;
  }
  // 실습(놀이 1·2)과 솜씨 시험(놀이 3)
  function gameView(id, i) {
    return () => {
      const C = CAREERS[id], d = STAGES[C.kind][i];
      const g = miniGame(d, () => { stop(); sfx.success(); if (i === 0) go(gameView(id, 1)); else finish(i === 1 ? 2 : 3); });
      stopGame = g.stop;
      return [...top3(id, i === 2 ? 2 : 1, i === 2 ? `솜씨 시험: ${d.name}` : `실습 ${i + 1} / 2: ${d.name}`), ...g.els, row(btn('그만두기', 'btn-plain btn-small', () => { stop(); go(homeView); }))];
    };
  }
  async function finish(n) {
    const id = data.course, C = CAREERS[id], r = await call('kids_career_lesson', { p_step: n });
    if (!r) { go(homeView); return; }
    if (n < 3) {
      go(() => [h('p', { class: 'result-big' }, n === 1 ? '첫 수업을 마쳤어요!' : '실습을 마쳤어요!'), steps(n),
        h('p', { class: 'bank-good' }, `${nextDay(LESSONS[n][0])} 또 만나요!`), row(btn('학교 둘러보기', 'btn-soft', () => go(homeView)), btn('닫기', 'btn-go', close))]);
      return;
    }
    confetti(); sfx.success();
    onCert(id, !!r.hired);
    go(() => [h('p', { class: 'result-big' }, '축하해요! 자격증을 받았어요'),
      h('div', { class: 'cr-paper', style: `--c:${C.col}` }, h('small', {}, '진숲 직업학교'), h('i', { 'aria-hidden': 'true' }, C.icon), h('b', {}, `${C.name} 자격증`), h('p', {}, '사흘 동안 부지런히 배우고 시험을 잘 마쳤으므로 이 자격증을 드립니다.'), h('span', {}, md((cert(id) || {}).at))),
      r.hired ? h('p', {}, `이제 ${josa(C.name, '이에요', '예요')}! 이름 앞에 ${C.icon} 그림이 붙고 작업복도 입었어요.`) : h('p', {}, `자격증이 하나 늘었어요. '내 자격증'에서 직업을 옮길 수 있어요.`),
      h('p', { class: 'bank-good' }, `${C.co}에 일감이 있는지 보러 가 볼까요?`),
      verse('네가 자기 사업에 근실한 사람을 보았느냐 이러한 사람은 왕 앞에 설 것이요 천한 자 앞에 서지 아니하리라', '잠언 22장 29절', "'근실하다'는 부지런하고 참되다는 말이에요."),
      row(btn('학교 둘러보기', 'btn-soft', () => go(homeView)), btn('🚶 일터로 가기', 'btn-go', () => { close(); goPlace(C.door); }))]);
  }

  // 알림판 '오늘 할 일': 다니는 과정이 있을 때만
  async function mission() {
    try { await load(); } catch (e) { return null; }
    if (!data || !data.course || data.sunday || conf().on === false) return null;
    const C = CAREERS[data.course], n = data.step || 0;
    return { icon: '🏫', title: '직업학교', sub: `${C.name} 과정 ${data.today ? `${NTH[n - 1]} 날 수업을 마쳤어요` : `${NTH[n]} 날 '${LESSONS[n][0]}'`}`, done: !!data.today, state: data.today ? '마침' : '수업', go: () => goPlace('school') };
  }
  return { open, load, mission, reset: () => { data = null; }, get data() { return data; } };
}
