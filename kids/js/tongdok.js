// 진숲 어린이 마을 — 통독 등대 창 (2026-12-26, 목사님)
// 온 교회가 그날 읽는 통독 본문을 아이 눈높이 이야기로 읽고, 쉬운 물음 하나에 답하면 등대에 불이 켜진다. 이어서 그날 말씀으로 묵상한다.
// 성경책을 펴서 그날 본문을 다 읽었으면 스스로 적고 열매를 더 받는다. 서버: kids_tongdok_day, kids_tongdok_read, kids_tongdok_full
import { h, icon, modal, toast, confetti, josa } from './ui.js';
import { message } from './api.js';
import { REWARD } from './economy.js';
import { guideCard, firstVisit, dayLabel, face } from './social.js';

const WHO = [['family', '👨‍👩‍👧', '가족이랑'], ['alone', '🙋', '혼자서'], ['friend', '🧑‍🤝‍🧑', '친구랑']];

export function createTongdok({ rpc, getToken, onFruits, onCelebrate, onDone, onLit = () => {}, onSessionLost, openQt, openOld = null }) {
  const canSpeak = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  let data = null, order = [], talking = false;

  const lost = (e) => { if (e.code === 'SESSION') { modal.close(); onSessionLost(); return true; } return false; };
  function hush() { if (talking) { talking = false; try { window.speechSynthesis.cancel(); } catch (e) { /* 괜찮다 */ } } }
  // 이야기 들려주기: 문단마다 나누어 읽고, 읽는 문단에 색을 칠한다
  function speak(btn, paras, ps) {
    if (!canSpeak) return;
    if (talking) { hush(); return; }
    try {
      window.speechSynthesis.cancel();
      talking = true;
      btn.lastChild.textContent = '그만 듣기';
      const end = () => { talking = false; btn.lastChild.textContent = '들어 보기'; ps.forEach((p) => p.classList.remove('now')); };
      paras.forEach((t, i) => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = 'ko-KR'; u.rate = 0.92;
        u.onstart = () => ps.forEach((p, k) => p.classList.toggle('now', k === i));
        u.onend = () => { if (i === paras.length - 1 || !talking) end(); };
        u.onerror = end;
        window.speechSynthesis.speak(u);
      });
    } catch (e) { talking = false; }
  }

  async function load(day) {
    hush();
    modal.setTitle('통독 등대');
    modal.setBody(h('div', { class: 'mem' }, h('p', { class: 'empty-big' }, '이야기를 펼치고 있어요…')));
    try {
      data = await rpc('kids_tongdok_day', { p_token: getToken(), p_day: day || null });
    } catch (e) {
      if (lost(e)) return;
      modal.setBody(h('div', { class: 'mem' }, h('p', { class: 'empty-big' }, message(e))));
      return;
    }
    if (data.friends && data.td && data.td.is_today) onLit(data.friends.length);
    order = data.td ? data.td.quiz.o.map((_, i) => i).sort(() => Math.random() - 0.5) : [];
    render();
  }

  function guideView(back) {
    modal.setTitle('통독 등대');
    modal.setBody(h('div', { class: 'mem' }, guideCard('tongdok'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: back }, '알겠어요, 읽어 볼래요'))));
  }

  // 오늘 어디까지 했는지: 이야기, 묵상, 성경책
  function track(mine, qt) {
    const st = (on, ic, t) => h('li', { class: on ? 'on' : '' }, h('span', { 'aria-hidden': 'true' }, on ? '✓' : ic), t, h('span', { class: 'sr-only' }, on ? ' 마침' : ' 아직'));
    return h('ol', { class: 'td-track' }, st(!!mine, '📖', '이야기 읽기'), qt ? st(!!(mine && mine.qt), '🌿', '묵상하기') : null, st(!!(mine && mine.full), '✝', '성경책 읽기'));
  }

  function render() {
    const d = data;
    modal.setTitle('통독 등대');
    if (!d.td) {
      modal.setBody(h('div', { class: 'mem' },
        h('div', { class: 'empty' }, h('p', { class: 'empty-big' }, d.next_start ? `통독은 ${dayLabel(d.next_start)}부터 시작해요.` : '이야기를 준비하고 있어요.'),
          h('p', {}, '그날부터 온 교회가 같은 말씀을 함께 읽어요.')),
        guideCard('tongdok', { compact: true })));
      return;
    }
    const t = d.td, mine = d.mine;
    const flow = t.flow ? h('p', { class: 'copy-intro' }, t.flow) : null;
    const ps = t.story.map((p) => h('p', {}, p));
    const heard = [flow, ...ps].filter(Boolean);
    const listen = h('button', { class: 'btn btn-soft btn-small', type: 'button' }, icon('speaker'), h('span', {}, '들어 보기'));
    listen.addEventListener('click', () => speak(listen, heard.map((p) => p.textContent), heard));
    const nav = h('div', { class: 'day-nav' },
      h('button', { class: 'btn btn-plain', type: 'button', disabled: !d.prev, onclick: () => load(d.prev) }, icon('back'), '이전'),
      h('span', { class: 'day-now' }, t.is_today ? `오늘 · ${dayLabel(t.day)}` : dayLabel(t.day)),
      h('button', { class: 'btn btn-plain next', type: 'button', disabled: !d.next, onclick: () => load(d.next) }, '다음', icon('back')));
    modal.setBody(h('div', { class: 'mem td' },
      nav,
      !t.is_today && !d.next ? h('p', { class: 'reward-note' }, new Date().getDay() === 0 ? '주일에는 통독을 쉬어요. 이번 주에 빠뜨린 날이 있으면 지금 읽어도 좋아요.' : '오늘 이야기는 아직 준비하고 있어요. 지난 이야기를 읽어 봐요.') : null,
      track(mine, t.qt),
      h('article', { class: 'verse-card story-card' },
        h('div', { class: 'verse-tags' }, h('span', { class: 'tag' }, `통독 · ${t.ref}`), mine ? h('span', { class: 'tag tag-red' }, '읽었어요') : null),
        h('h3', { class: 'story-title' }, t.title),
        flow,
        h('div', { class: 'passage story' }, ps),
        h('div', { class: 'row start' },
          canSpeak ? listen : null,
          h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { hush(); guideView(render); } }, '통독은 어떻게 해요?'))),
      t.lens ? h('section', { class: 'td-lens' }, h('b', {}, '🔎 하나님 나라 돋보기'), h('p', {}, t.lens)) : null,
      mine ? doneBox() : quizBox(),
      friends(),
      openOld ? h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { hush(); openOld(); } }, '✏️ 지난 필사 이야기 보기')) : null));
  }

  function quizBox() {
    const t = data.td;
    const say = h('p', { class: 'td-say', role: 'status' }, REWARD.tongdok ? `맞히면 등대에 불이 켜지고 열매 ${REWARD.tongdok}개를 받아요.` : '맞히면 등대에 불이 켜져요.');
    const btns = order.map((i) => {
      const b = h('button', { class: 'td-opt', type: 'button' }, t.quiz.o[i]);
      b.addEventListener('click', async () => {
        btns.forEach((x) => { x.disabled = true; });
        let r;
        try { r = await rpc('kids_tongdok_read', { p_token: getToken(), p_day: t.day, p_answer: i }); } catch (e) {
          btns.forEach((x) => { x.disabled = false; });
          if (!lost(e)) say.textContent = message(e);
          return;
        }
        if (!r.ok) {
          b.classList.add('no');
          btns.forEach((x) => { if (!x.classList.contains('no')) x.disabled = false; });
          say.textContent = '다시 한번 이야기를 살펴볼까요? 틀려도 괜찮아요.';
          return;
        }
        hush();
        b.classList.add('yes');
        onFruits(r.fruits);
        if (t.is_today) onLit(r.lit);
        confetti(); onCelebrate();
        if (r.first && t.is_today) onDone('tongdok'); // 지난 날을 읽었을 때는 친구들에게 알리지 않는다
        toast(r.gained ? `등대에 불을 켰어요! 열매 ${r.gained}개를 받았어요.` : '등대에 불을 켰어요!', 3000);
        await load(t.day);
        const box = document.querySelector('.td-done');
        if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return b;
    });
    return h('section', { class: 'td-quiz' }, h('b', {}, '이야기를 다 읽었나요?'), h('p', { class: 'td-q' }, t.quiz.q), h('div', { class: 'td-opts' }, btns), say);
  }

  function doneBox() {
    const t = data.td, mine = data.mine, now = t.is_today ? '오늘' : '이날';
    const wrap = h('section', { class: 'td-done' });
    if (t.qt) {
      wrap.append(h('p', { class: 'result-big' }, mine.qt ? '🌿 묵상까지 마쳤어요!' : '💡 등대에 불을 켰어요!'),
        h('p', {}, mine.qt ? `${now} 말씀을 마음에 담고 즐겁게 지내요.` : `이제 ${now} 말씀에 머물러 볼까요?${t.is_today ? ' 묵상까지 마치면 놀이가 열려요.' : ''}`),
        h('div', { class: 'row' }, h('button', { class: `btn ${mine.qt ? 'btn-soft' : 'btn-go'}`, type: 'button', onclick: () => { hush(); openQt(t.day); } }, mine.qt ? '묵상 다시 보기' : `이어서 묵상하기 · 열매 ${REWARD.qt}개`)));
    } else wrap.append(h('p', { class: 'result-big' }, '💡 등대에 불을 켰어요!'));
    const book = h('div', { class: 'td-book' });
    const draw = (ask) => {
      if (mine.full) { book.replaceChildren(h('b', {}, `📖 성경책으로 ${josa(t.ref, '을', '를')} 다 읽었어요!`), h('p', {}, '정말 잘했어요. 다음 이야기도 함께 읽어요.')); return; }
      if (!ask) {
        book.replaceChildren(h('b', {}, `📖 성경책에서 ${josa(t.ref, '을', '를')} 펴 봐요`),
          h('p', {}, `이 이야기는 성경을 간추린 글이에요. 온 교회는 ${now} ${t.ref} 전체를 읽어요. 성경책으로 다 읽었다면 알려 주세요.${REWARD.tongdok_full ? ` 열매 ${REWARD.tongdok_full}개를 더 받아요.` : ''}`),
          h('div', { class: 'row' }, h('button', { class: 'btn btn-soft', type: 'button', onclick: () => draw(true) }, '성경책으로 다 읽었어요')));
        return;
      }
      const err = h('p', { class: 'err', role: 'alert' });
      book.replaceChildren(h('b', {}, '누구랑 읽었나요?'), h('div', { class: 'td-who' }, WHO.map(([id, ic, label]) => h('button', { class: 'td-opt', type: 'button', onclick: async (e) => {
        e.currentTarget.disabled = true;
        let r;
        try { r = await rpc('kids_tongdok_full', { p_token: getToken(), p_day: t.day, p_who: id }); } catch (x) { if (!lost(x)) err.textContent = message(x); return; }
        onFruits(r.fruits);
        confetti();
        toast(r.gained ? `성경책을 끝까지 읽었군요! 열매 ${r.gained}개를 받았어요.` : '성경책을 끝까지 읽었군요!', 3000);
        mine.full = true;
        await load(t.day);
      } }, h('span', { 'aria-hidden': 'true' }, ic + ' '), label))), err,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => draw(false) }, '아직 다 안 읽었어요')));
    };
    draw(false);
    wrap.append(book);
    return wrap;
  }

  function friends() {
    const L = data.friends || [];
    return h('section', { class: 'fboard' },
      h('div', { class: 'sub-head' }, h('h3', {}, data.td.is_today ? '오늘 불을 켠 친구들' : '이날 불을 켠 친구들'), h('p', {}, L.length ? `${L.length}명` : '')),
      L.length ? h('ul', { class: 'td-faces' }, L.map((f) => h('li', { class: f.me ? 'me' : '' }, face(f.avatar), h('span', {}, f.name), f.full ? h('small', { title: '성경책으로 다 읽었어요' }, '📖') : null)))
        : h('p', { class: 'fb-empty' }, '아직 아무도 불을 켜지 않았어요. 첫 번째로 켜 볼까요?'),
      data.total ? h('p', { class: 'note' }, `나는 지금까지 ${data.total}일 읽었어요.`) : null);
  }

  function open(day) {
    modal.open('통독 등대', h('div', { class: 'mem' }), { cls: 'copy-sheet', onClose: hush });
    if (firstVisit('tongdok')) guideView(() => load(day));
    else load(day);
  }
  return { open, hush };
}
