// 진숲 어린이 마을 — 정비소 놀이 넷 (2026-12-27): 고장 찾기(clinic), 바퀴 너트 조이기(nuts), 세차(wash), 색칠하기(carpaint)
// js/jobstages.js의 놀이 엔진과 같은 꼴이다: (d, win) => { els, stop }. 직업학교 정비사 수업과 '고장 찾기' 일에서 쓴다.
// 고장 찾기는 짐작으로 답하지 못한다. 까닭이 되는 곳을 살펴본 뒤에야 답을 받는다. 실수 횟수는 없다.
import { h, josa } from './ui.js';
import { sfx } from './sound.js';
import { svgBox } from './baker-data.js';
import { CAR_COLS, STICKERS, FIRST, carSvg, TESTS, FAULTS, FAULT_IDS, PROOF, SCENE } from './garage-data.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const info = () => h('p', { class: 'jg-count' });
const say = (t = '') => h('p', { class: 'wk-msg', 'aria-live': 'polite' }, t);
const mix = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

// 누른 곳을 300×180 그림 좌표로
const spotOf = (board, e) => { const r = board.getBoundingClientRect(), k = Math.min(r.width / 300, r.height / 180); return [(e.clientX - r.left - (r.width - 300 * k) / 2) / k, (e.clientY - r.top - (r.height - 180 * k) / 2) / k]; };

// ---------- 고장 찾기: 차 주인 말을 듣고, 여기저기 살펴본 뒤 고장 난 부품을 고른다 ----------
export function clinic(d, win) {
  const n = d.n || 2, item = d.item || 'open';
  // 한 번에 같은 말을 하는 고장이 거듭 나오지 않게 고른다
  const list = []; for (const f of mix(FAULT_IDS)) if (list.length < n && !list.some((x) => FAULTS[x].say === FAULTS[f].say)) list.push(f);
  let i = 0, seen = {}, lock = false;
  const board = h('div', { class: 'bake-stage bk-board wd-board gr-board', role: 'img', 'aria-label': '살펴보는 차' }), count = info(), msg = say(), tests = h('div', { class: 'gr-tests', role: 'group', 'aria-label': '살펴볼 곳' }), notes = h('ul', { class: 'gr-notes' }), picks = h('div', { class: 'gr-picks', role: 'group', 'aria-label': '고장 난 부품 고르기' });
  const cur = () => FAULTS[list[i]];
  const show = (inner) => board.replaceChildren(svgBox(inner));
  function look(t) {
    if (lock) return;
    const f = cur(), bad = f.bad[t];
    seen[t] = true; show(SCENE[t](list[i])); msg.textContent = bad || TESTS[t][1]; msg.classList.toggle('bad', !!bad); (bad ? sfx.bonk : t === 'key' ? sfx.honk : sfx.pop)(); buzz();
    paint();
  }
  function paint() {
    count.textContent = `🔍 고장 ${i + 1}/${list.length}`;
    tests.replaceChildren(...Object.entries(TESTS).map(([t, [name]]) => h('button', { class: `gr-test${seen[t] ? ' seen' : ''}`, type: 'button', disabled: lock, onclick: () => look(t) }, name)));
    const saw = Object.keys(TESTS).filter((t) => seen[t]), fine = saw.filter((t) => !cur().bad[t]); // 이상한 점은 한 줄씩, 멀쩡한 곳은 한 줄에 모아 적는다
    notes.replaceChildren(...saw.filter((t) => cur().bad[t]).map((t) => h('li', { class: 'bad' }, h('b', {}, '이상해요 '), cur().bad[t])), ...(fine.length ? [h('li', {}, h('b', {}, '괜찮아요 '), fine.map((t) => TESTS[t][2]).join(', '))] : []));
  }
  function answers() {
    const right = list[i], same = FAULT_IDS.filter((f) => f !== right && FAULTS[f].say === cur().say), rest = mix(FAULT_IDS.filter((f) => f !== right && !same.includes(f)));
    picks.replaceChildren(h('p', {}, '고장 난 곳은 어디일까요?'), ...mix([right, ...same, ...rest].slice(0, 4)).map((f) => h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: (e) => answer(f, e.currentTarget) }, FAULTS[f].part)));
  }
  function answer(f, b) {
    if (lock) return;
    const miss = PROOF[f].find((t) => !seen[t]);
    if (miss) { sfx.bonk(); msg.classList.remove('bad'); msg.textContent = `짐작만으로는 몰라요. ${josa(TESTS[miss][2], '을', '를')} 먼저 살펴봐요.`; return; }
    if (f !== list[i]) {
      const t = PROOF[f].find((x) => !cur().bad[x]) || PROOF[f][0];
      sfx.bonk(); buzz(40); b.disabled = true; msg.classList.add('bad'); msg.textContent = cur().bad[t] ? `이상한 곳은 맞아요. 그런데 본 것을 다시 읽어 봐요. "${cur().bad[t]}"` : `그곳은 괜찮았어요. "${TESTS[t][1]}"`;
      return;
    }
    lock = true; sfx.hammer(); buzz(); picks.replaceChildren(); notes.replaceChildren(); paint(); show(carSvg(item, FIRST[item])); msg.classList.remove('bad'); msg.textContent = cur().fix;
    picks.replaceChildren(h('p', { class: 'bank-good' }, cur().why), h('button', { class: 'btn btn-go', type: 'button', onclick: () => { sfx.ding(); if (i + 1 >= list.length) win(); else { i++; next(); } } }, i + 1 >= list.length ? '다 고쳤어요' : '다음 고장 찾기'));
  }
  function next() { seen = {}; lock = false; show(carSvg(item, FIRST[item])); msg.classList.remove('bad'); msg.textContent = `차 주인이 말해요. "${cur().say}"`; answers(); paint(); }
  next();
  return { els: [board, count, msg, tests, notes, picks], stop: () => {} };
}

// ---------- 바퀴 너트 조이기: 바로 옆이 아닌 건너편 너트를 차례로, 절반 힘으로 한 바퀴 돌고 온 힘으로 한 바퀴 더 ----------
const NP = [0, 1, 2, 3, 4].map((k) => { const a = ((k * 72 - 90) * Math.PI) / 180; return [150 + Math.cos(a) * 34, 92 + Math.sin(a) * 34]; });
export function nuts(d, win) {
  let on = [0, 0, 0, 0, 0], last = -1, round = 1, lock = false, spin = false;
  const board = h('div', { class: 'bake-stage bk-board wd-board gr-board', role: 'group', 'aria-label': '너트 다섯 개가 달린 바퀴' }), count = info(), msg = say(d.lead || '바퀴를 끼웠어요. 너트를 하나 골라 절반 힘으로 조여요.');
  function draw() {
    const bolts = NP.map(([x, y], k) => `<g><g transform="rotate(${on[k] * 40} ${x} ${y})"><path d="${[0, 1, 2, 3, 4, 5].map((q) => { const a = (q * 60 * Math.PI) / 180; return `${q ? 'L' : 'M'}${(x + Math.cos(a) * 12).toFixed(1)} ${(y + Math.sin(a) * 12).toFixed(1)}`; }).join('')}Z" fill="${['#9AA3AD', '#F7C948', '#4CAF6A'][on[k]]}" stroke="#3A3640" stroke-width="2"/></g><circle cx="${x}" cy="${y}" r="4" fill="#3A3640"/></g>`).join('');
    const w = last >= 0 && !spin ? `<g transform="translate(${NP[last][0]} ${NP[last][1]}) rotate(${round === 1 ? 20 : 65})"><path d="M10-6h74q8 6 0 12H10Z" fill="#C9483B"/><path d="M14-9a16 16 0 1 0 0 18l-9-6V-3Z" fill="none" stroke="#C9483B" stroke-width="6"/></g>` : '';
    board.replaceChildren(svgBox(`<ellipse cx="150" cy="168" rx="80" ry="7" fill="#2B2D33" opacity=".18"/><g class="${spin ? 'gr-spin' : ''}" style="transform-origin:150px 92px"><circle cx="150" cy="92" r="76" fill="#2B2D33"/><g stroke="#4A5058" stroke-width="5">${[...Array(18)].map((_, q) => { const a = (q * 20 * Math.PI) / 180; return `<path d="M${(150 + Math.cos(a) * 66).toFixed(1)} ${(92 + Math.sin(a) * 66).toFixed(1)}L${(150 + Math.cos(a) * 75).toFixed(1)} ${(92 + Math.sin(a) * 75).toFixed(1)}"/>`; }).join('')}</g><circle cx="150" cy="92" r="56" fill="#D5DAE0" stroke="#8A939E" stroke-width="4"/><circle cx="150" cy="92" r="11" fill="#8A939E"/>${bolts}</g>${w}`));
    btns.replaceChildren(...on.map((v, k) => h('button', { class: 'chip', type: 'button', disabled: v >= round, onclick: () => tap(k) }, `${k + 1}번`)));
    count.textContent = `🔧 ${round === 1 ? '절반 힘으로' : '온 힘으로'} ${on.filter((v) => v >= round).length}/5`;
  }
  board.addEventListener('pointerdown', (e) => { // 손가락에 가장 가까운 너트
    e.preventDefault();
    const [x, y] = spotOf(board, e), k = NP.map(([a, b], q) => [Math.hypot(a - x, b - y), q]).sort((a, b) => a[0] - b[0])[0];
    if (k[0] < 24) tap(k[1]);
  });
  const btns = h('div', { class: 'row bk-picks', role: 'group', 'aria-label': '너트 고르기 (위에서부터 시계 방향)' });
  function tap(k) {
    if (lock || on[k] >= round) return;
    const gap = Math.abs(k - last);
    if (last >= 0 && (gap === 1 || gap === 4) && on.some((v) => v >= round)) { sfx.bonk(); buzz(40); msg.textContent = '바로 옆 너트예요. 별을 그리듯 건너편 너트를 골라요.'; return; }
    on[k]++; last = k; sfx.hammer(); buzz(); msg.textContent = round === 1 ? '돌돌돌! 이번에는 건너편 너트예요.' : '꽉! 다음 건너편 너트로 가요.'; draw();
    if (!on.every((v) => v >= round)) return;
    if (round === 1) { round = 2; msg.textContent = '모두 절반쯤 조였어요. 이제 같은 차례로 온 힘을 다해 조여요.'; draw(); return; }
    lock = true; spin = true; draw(); sfx.ding(); msg.textContent = '다섯 개를 모두 꽉 조였어요. 바퀴가 잘 돌아요!'; setTimeout(() => { if (board.isConnected) win(); }, 1100);
  }
  draw();
  return { els: [board, count, msg, btns], stop: () => {} };
}

// ---------- 세차: 진흙을 손가락으로 문질러 닦는다 ----------
export function wash(d, win) {
  const item = d.item || 'open', mud = [];
  for (let k = 0; k < 90 && mud.length < 15; k++) { const x = 56 + Math.random() * 184, y = 62 + Math.random() * 68; if (!mud.some((m) => Math.hypot(m.x - x, m.y - y) < 21)) mud.push({ x, y, r: 10 + Math.random() * 6, hp: 3 }); }
  let dn = false, done = false, px = 0, py = 0, foam = 0;
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky', role: 'img', 'aria-label': '진흙이 묻은 차' }), count = info(), msg = say('시험 삼아 한 바퀴 달렸더니 진흙이 튀었어요. 손가락으로 문질러 닦아요.');
  const left = () => mud.filter((m) => m.hp > 0);
  board.append(svgBox(`${carSvg(item, FIRST[item])}<g class="gr-mud"></g><g class="gr-foam"></g>`));
  const mudG = board.querySelector('.gr-mud'), foamG = board.querySelector('.gr-foam');
  function draw() {
    mudG.innerHTML = left().map((m) => `<g opacity="${m.hp / 3}"><circle cx="${m.x}" cy="${m.y}" r="${m.r}" fill="#7A5230"/><circle cx="${m.x + m.r * 0.8}" cy="${m.y + 5}" r="${m.r * 0.45}" fill="#7A5230"/><circle cx="${m.x - m.r * 0.7}" cy="${m.y - 6}" r="${m.r * 0.35}" fill="#8E6237"/></g>`).join('');
    count.textContent = `🧽 남은 진흙 ${left().length}`;
  }
  function rub(x, y, k = 1) {
    if (done) return;
    let hit = false;
    for (const m of left()) if (Math.hypot(m.x - x, m.y - y) < m.r + 12) { m.hp -= k; hit = true; if (m.hp <= 0) sfx.pop(); }
    foamG.innerHTML = [0, 1, 2, 3].map((q) => `<circle cx="${x + Math.cos(q * 1.7 + foam) * 13}" cy="${y + Math.sin(q * 2.1 + foam) * 11}" r="${6 + (q % 2) * 3}" fill="#fff" opacity=".85"/>`).join(''); foam += 0.6;
    if (!hit) return;
    buzz(8); draw();
    if (!left().length) { done = true; foamG.innerHTML = '<g fill="#F7C93C"><path d="M70 40l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1ZM232 52l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/></g>'; msg.textContent = '반짝반짝! 새 차처럼 깨끗해요.'; sfx.ding(); setTimeout(() => { if (board.isConnected) win(); }, 1000); }
  }
  const at = (e) => spotOf(board, e);
  board.addEventListener('pointerdown', (e) => { e.preventDefault(); dn = true; try { board.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } [px, py] = at(e); rub(px, py); });
  board.addEventListener('pointermove', (e) => { if (!dn) return; const [x, y] = at(e); if (Math.hypot(x - px, y - py) < 7) return; px = x; py = y; rub(x, y); });
  const up = () => { dn = false; };
  board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
  draw();
  return { els: [board, count, msg, h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { const m = left()[0]; if (m) rub(m.x, m.y, 3); } }, '🧽 단추로 한 군데 닦기'))], stop: () => {} };
}

// ---------- 색칠하기: 차 색과 무늬를 고른다. win('색-무늬') ----------
export function carpaint(d, win) {
  let [a, b] = (FIRST[d.item] || '0-0').split('-').map(Number);
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky' });
  const draw = () => board.replaceChildren(svgBox(carSvg(d.item, `${a}-${b}`)));
  const chips = (label, L, get, set) => { const el = h('div', { class: 'row bk-picks wd-cols', role: 'group', 'aria-label': label }); const fill = () => el.replaceChildren(...L.map(([icon, name], k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(get() === k), 'aria-label': name, onclick: () => { set(k); sfx.pop(); fill(); draw(); } }, icon(), name))); fill(); return el; };
  draw();
  return { els: [board, say('차 주인이 마음대로 꾸며 달라고 했어요. 색과 무늬를 골라요.'), chips('차 색', CAR_COLS.map(([, c, name]) => [() => h('i', { class: 'bk-sw', style: `background:${c}` }), name]), () => a, (k) => { a = k; }),
    chips('무늬', STICKERS.map(([n, e]) => [() => (e ? `${e} ` : ''), n]), () => b, (k) => { b = k; }), h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { sfx.ding(); win(`${a}-${b}`); } }, '🖌️ 다 칠했어요'))], stop: () => {} };
}
