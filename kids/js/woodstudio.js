// 진숲 어린이 마을 — 목공 놀이 셋 (2026-12-27): 자로 재서 자르기(ruler), 홈 맞춰 끼우기(joint), 색칠하기(paint)
// js/jobstages.js의 놀이 엔진과 같은 꼴이다: (d, win) => { els, stop }. 직업학교 목수 수업과 '마을 새집' 만들기에서 쓴다.
// 여기에는 실수 횟수가 없다. 자의 눈금을 스스로 읽게 하려고 지금 몇 센티미터인지는 글로 알려 주지 않는다.
import { h } from './ui.js';
import { sfx } from './sound.js';
import { svgBox } from './baker-data.js';
import { houseSvg, WALLS, ROOFS } from './birdhouse-data.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const info = () => h('p', { class: 'jg-count' });
const say = (t = '') => h('p', { class: 'wk-msg', 'aria-live': 'polite' }, t);
const strip = (names) => h('ol', { class: 'fd-steps' }, names.map((t) => h('li', {}, t)));
const mark = (list, i) => [...list.children].forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'now' : ''; });

// ---------- 자로 재서 자르기: 연필을 끌어 눈금에 맞추고, 금을 그은 뒤 톱을 위아래로 켠다 ----------
const X0 = 16, CM = 13.4, LEN = 20; // 자는 20cm
export function ruler(d, win) {
  const items = d.items, STROKES = 4;
  let i = 0, x = 4, phase = 'mark', cut = 0, lock = false, dn = false, ly = 0, dist = 0;
  const board = h('div', { class: 'bake-stage bk-board wd-board', role: 'group', 'aria-label': '널빤지와 자' });
  const list = strip(items.map(([n, cm]) => `${n} ${cm}cm`)), count = info(), msg = say(d.lead || '연필을 끌어 자의 눈금에 맞춰요.');
  const px = (cm) => X0 + cm * CM;
  const cur = () => items[i];
  function draw() {
    const c = px(x), off = phase === 'fall' ? 22 : 0, ticks = [];
    for (let k = 0; k <= LEN; k++) {
      const t = px(k), big = k % 5 === 0;
      ticks.push(`<path d="M${t} 104v${big ? 20 : 12}" stroke="#5A3A1E" stroke-width="${big ? 2.6 : 1.4}"/>`);
      if (big) ticks.push(`<text x="${t}" y="140" text-anchor="middle" font-size="14" fill="#5A3A1E">${k}</text>`);
      if (k < LEN) ticks.push(`<path d="M${t + CM / 2} 104v7" stroke="#5A3A1E" stroke-width="1" opacity=".5"/>`);
    }
    const right = `<g transform="translate(${off} ${off * 0.7}) rotate(${off ? 5 : 0} ${c} 70)"><rect x="${c}" y="36" width="${Math.max(0, 292 - c)}" height="62" fill="#E0B27C"/><path d="M${c + 8} 54H286M${c + 14} 76H290" stroke="#C99559" stroke-width="2.5" opacity="${292 - c > 30 ? 0.8 : 0}"/></g>`;
    board.replaceChildren(svgBox(`${right}<rect x="8" y="36" width="${c - 8}" height="62" fill="#D9A56A"/><path d="M14 54H${c - 6}M20 78H${c - 10}" stroke="#BD8649" stroke-width="2.5"/>
      <rect x="6" y="102" width="288" height="44" rx="6" fill="#FFE08A" stroke="#D9A73E" stroke-width="2"/>${ticks.join('')}
      ${phase === 'mark' ? `<path d="M${c} 30V104" stroke="#3A3A40" stroke-width="2" stroke-dasharray="5 4"/><g transform="translate(${c} 32) rotate(24)"><path d="M0 0-6-14V-30H6v16Z" fill="#F4C152"/><path d="M0 0-2.5-6h5Z" fill="#3A3A40"/><rect x="-6" y="-31" width="12" height="7" fill="#EE8A86"/></g>`
    : phase === 'saw' ? `<path d="M${c} 34V100" stroke="#B0302A" stroke-width="2.5"/><path d="M${c} 36v${(62 * cut) / STROKES}" stroke="#3A2418" stroke-width="5"/><g transform="translate(${c} ${40 + (cut % 2) * 26 + 18 * Math.min(1, dist)})"><path d="M-5-34h10v62l-5 6-5-6Z" fill="#C9D3DB"/><path d="M-5-30l-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 4" fill="#C9D3DB"/><rect x="-9" y="-52" width="18" height="20" rx="7" fill="#C9483B"/></g>` : ''}`));
  }
  function paint() {
    const [name, cm] = cur();
    count.textContent = phase === 'saw' ? `🪚 위아래로 쓱싹 ${cut}/${STROKES}` : `📏 ${name}: 왼쪽 끝에서 ${cm}cm`;
    act.textContent = phase === 'saw' ? '🪚 단추로 한 번 켜기' : '✏️ 여기에 금 긋기';
    less.hidden = more.hidden = phase !== 'mark';
    mark(list, i); draw();
  }
  const move = (cm) => { const v = Math.max(1, Math.min(LEN, cm)), was = Math.round(x); x = v; if (Math.round(x) !== was) sfx.tick(); draw(); };
  function line() {
    const cm = cur()[1], gap = x - cm;
    if (Math.abs(gap) > 0.42) { sfx.bonk(); buzz(40); msg.textContent = `눈금을 다시 세어 봐요. ${gap > 0 ? '조금 더 왼쪽' : '조금 더 오른쪽'}이 ${cm}cm예요.`; return; }
    x = cm; phase = 'saw'; cut = 0; dist = 0; sfx.pop(); buzz(); msg.textContent = '금을 따라 톱질해요. 톱을 위아래로 문질러요.'; paint();
  }
  function stroke() {
    if (lock || phase !== 'saw') return;
    cut++; dist = 0; sfx.chop(); buzz(); paint();
    if (cut < STROKES) return;
    lock = true; dn = false; phase = 'fall'; draw(); sfx.ding(); msg.textContent = `${cur()[0]}, 딱 맞게 잘랐어요!`;
    setTimeout(() => {
      if (!board.isConnected) return;
      if (i + 1 >= items.length) { win(); return; }
      i++; phase = 'mark'; x = 4; lock = false; msg.textContent = '다음 나무도 연필을 끌어 눈금에 맞춰요.'; paint();
    }, 750);
  }
  const at = (e) => { const r = board.getBoundingClientRect(), k = Math.min(r.width / 300, r.height / 180); return [(e.clientX - r.left - (r.width - 300 * k) / 2) / k, (e.clientY - r.top) / k]; };
  board.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (lock) return;
    dn = true; dist = 0; const [vx, vy] = at(e); ly = vy;
    try { board.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ }
    if (phase === 'mark') move((vx - X0) / CM);
  });
  board.addEventListener('pointermove', (e) => {
    if (!dn || lock) return;
    const [vx, vy] = at(e);
    if (phase === 'mark') move((vx - X0) / CM);
    else if (phase === 'saw') { dist += Math.abs(vy - ly) / 60; ly = vy; if (dist >= 1) stroke(); else draw(); }
  });
  const up = () => { dn = false; };
  board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
  const step = (k) => () => { if (!lock && phase === 'mark') move(Math.round(x * 2) / 2 + k); };
  const less = h('button', { class: 'btn btn-soft btn-small', type: 'button', 'aria-label': '연필을 왼쪽으로', onclick: step(-0.5) }, '◀'), more = h('button', { class: 'btn btn-soft btn-small', type: 'button', 'aria-label': '연필을 오른쪽으로', onclick: step(0.5) }, '▶');
  const act = h('button', { class: 'btn btn-go', type: 'button', onclick: () => { if (lock) return; if (phase === 'saw') stroke(); else line(); } });
  paint();
  return { els: [list, board, count, msg, h('div', { class: 'row wd-row' }, less, act, more)], stop: () => {} };
}

// ---------- 홈 맞춰 끼우기: 아래 나무의 홈에 빈틈없이 들어갈 조각을 고른다 ----------
const U = 16, H0 = 40; // 홈 한 칸 높이, 조각 몸통 높이
const rnd = (n) => Math.floor(Math.random() * n);
const same = (a, b) => a.every((v, k) => v === b[k]);
function profile(n) { // 이웃한 칸이 들쭉날쭉하고, 뒤집으면 달라지는 모양
  for (;;) { const p = Array.from({ length: n }, () => rnd(3)); let turn = 0; for (let k = 1; k < n; k++) if (p[k] !== p[k - 1]) turn++; if (turn >= n - 2 && Math.max(...p) - Math.min(...p) === 2 && !same(p, [...p].reverse())) return p; }
}
function decoys(p, m) {
  const out = [[...p].reverse()];
  while (out.length < m) { const q = [...p], k = rnd(p.length), v = rnd(3); if (v === q[k]) continue; q[k] = v; if (Math.max(...q) !== 2 || Math.min(...q) !== 0 || out.some((o) => same(o, q))) continue; out.push(q); }
  return out;
}
const lowPath = (p, w, x, y) => { let s = `M${x} ${y + H0}V${y - p[0] * U}`; p.forEach((v, k) => { s += `H${x + (k + 1) * w}`; if (k + 1 < p.length) s += `V${y - p[k + 1] * U}`; }); return `${s}V${y + H0}Z`; };
// 위 조각: 아랫면이 홈과 맞물린다 (아랫면 높이 = 홈 높이)
const upPath = (p, w, x, y) => { let s = `M${x} ${y - 2 * U - H0}V${y - p[0] * U}`; p.forEach((v, k) => { s += `H${x + (k + 1) * w}`; if (k + 1 < p.length) s += `V${y - p[k + 1] * U}`; }); return `${s}V${y - 2 * U - H0}Z`; };
const GRAIN = (x, y, w) => `<path d="M${x + 10} ${y}h${w - 26}M${x + 20} ${y + 11}h${w - 34}" stroke="#7A4E2D" stroke-width="2" opacity=".35"/>`;
export function joint(d, win) {
  const n = d.n || 3, cells = d.cells || 4, pick = d.picks || 3, W = 176 / cells, BX = 62, BY = 128;
  let i = 0, p = null, cand = [], lock = false;
  const board = h('div', { class: 'bake-stage bk-board wd-board', 'aria-label': '홈이 파인 나무' }), count = info(), msg = say(d.lead || '빈틈없이 들어갈 조각을 골라 봐요.');
  const box = h('div', { class: 'wd-picks' });
  function draw(q, y = 0, cls = '') {
    board.replaceChildren(svgBox(`<path d="${lowPath(p, W, BX, BY)}" fill="#C98E57" stroke="#7A4E2D" stroke-width="2"/>${GRAIN(BX, BY + 16, 176)}${q ? `<g class="wd-drop ${cls}" style="--y:${y}px"><path d="${upPath(q, W, BX, BY)}" fill="#E8C28E" stroke="#7A4E2D" stroke-width="2"/>${GRAIN(BX, BY - 2 * U - H0 + 14, 176)}</g>` : `<text x="150" y="52" text-anchor="middle" font-size="17" fill="#8A6A4A">어떤 조각이 맞을까요?</text>`}`));
  }
  function next() {
    p = profile(cells); cand = [p, ...decoys(p, pick - 1)].sort(() => Math.random() - 0.5); lock = false;
    count.textContent = `🧩 끼우기 ${i}/${n}`; draw(null);
    box.replaceChildren(...cand.map((q, k) => {
      const s = svgBox(`<path d="${upPath(q, W, BX, 118)}" fill="#E8C28E" stroke="#7A4E2D" stroke-width="3"/>`, 'wd-piece'); s.setAttribute('viewBox', `${BX - 8} ${118 - 2 * U - H0 - 6} 192 ${2 * U + H0 + 14}`);
      return h('button', { class: 'wd-pick', type: 'button', 'aria-label': `${k + 1}번 조각`, onclick: (e) => put(q, e.currentTarget) }, s);
    }));
  }
  function put(q, b) {
    if (lock) return;
    lock = true;
    if (q === p) {
      draw(q, 0, 'fit'); sfx.hammer(); buzz(); msg.textContent = '딱! 못이 없어도 꼭 맞아요.'; i++; count.textContent = `🧩 끼우기 ${i}/${n}`;
      setTimeout(() => { if (!board.isConnected) return; sfx.ding(); if (i >= n) win(); else { msg.textContent = '다음 홈도 맞춰 봐요.'; next(); } }, 900);
    } else { // 닿는 데까지만 내려간다
      const gap = Math.max(...p.map((v, k) => v - q[k])) * U;
      draw(q, -gap, 'miss'); sfx.bonk(); buzz(40); b.disabled = true; msg.textContent = '틈이 생겼어요. 튀어나온 곳과 들어간 곳을 하나씩 견주어 봐요.';
      setTimeout(() => { if (!board.isConnected) return; lock = false; draw(null); }, 1300);
    }
  }
  next();
  return { els: [board, count, msg, box], stop: () => {} };
}

// ---------- 색칠하기: 벽과 지붕 색을 고른다. win('벽-지붕') ----------
export function paint(d, win) {
  let a = 0, b = 0;
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky' });
  const draw = () => board.replaceChildren(svgBox(houseSvg(d.item, `${a}-${b}`)));
  const chips = (label, L, get, set) => { const el = h('div', { class: 'row bk-picks wd-cols', role: 'group', 'aria-label': label }); const fill = () => el.replaceChildren(...L.map(([n, c], k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(get() === k), onclick: () => { set(k); sfx.pop(); fill(); draw(); } }, h('i', { class: 'bk-sw', style: `background:${c}` }), n))); fill(); return el; };
  draw();
  return { els: [board, say('벽과 지붕을 무슨 색으로 칠할까요?'), chips('벽 색', WALLS, () => a, (k) => { a = k; }), chips('지붕 색', ROOFS, () => b, (k) => { b = k; }),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { sfx.ding(); win(`${a}-${b}`); } }, '🖌️ 다 칠했어요'))], stop: () => {} };
}
