// 진숲 어린이 마을 — 전기 놀이 넷 (2026-12-27): 끊어진 곳 잇기(conduct), 전깃줄 돌려 잇기(circuit), 전구 차례 맞추기(bulbs), 불빛 고르기(lightpaint)
// js/jobstages.js의 놀이 엔진과 같은 꼴이다: (d, win) => { els, stop }. 직업학교 전기 기술자 수업과 '별빛 장식' 만들기에서 쓴다. 실수 횟수는 없다.
import { h } from './ui.js';
import { sfx } from './sound.js';
import { svgBox } from './baker-data.js';
import { PALETTES, BLINKS, lightSvg, STUFF } from './lights-data.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const info = () => h('p', { class: 'jg-count' });
const say = (t = '') => h('p', { class: 'wk-msg', 'aria-live': 'polite' }, t);
const rnd = (n) => Math.floor(Math.random() * n);
const mix = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const glow = (x, y, r, on) => `${on ? `<circle cx="${x}" cy="${y}" r="${r * 2}" fill="#FFE14A" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r * 1.45}" fill="#FFE14A" opacity=".4"/>` : ''}<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? '#FFF1A0' : '#DDE6EE'}" stroke="#8A939E" stroke-width="2"/>`;

// ---------- 끊어진 곳 잇기: 전선 사이에 물건을 놓아 불이 켜지는지 본다 ----------
export function conduct(d, win) {
  const n = d.n || 3, good = mix(STUFF.filter((s) => s[1])).slice(0, n);
  let i = 0, lock = false, now = null;
  const board = h('div', { class: 'bake-stage bk-board wd-board lt-board', role: 'img', 'aria-label': '전지와 전구를 이은 전선. 아래쪽이 끊어져 있다' }), count = info(), msg = say(), box = h('div', { class: 'gr-picks', role: 'group', 'aria-label': '이을 물건' });
  function draw() {
    const on = now && now[1], w = on ? '#FFC93C' : '#6B7480';
    board.replaceChildren(svgBox(`<g fill="none" stroke="${w}" stroke-width="6" stroke-linejoin="round"><path d="M60 78V48h76M164 48h76v102h-52M112 150H60v-28"/></g>
      <rect x="42" y="78" width="36" height="44" rx="6" fill="#3A8C5A"/><rect x="42" y="78" width="36" height="14" rx="5" fill="#E8B93C"/><rect x="52" y="71" width="16" height="8" rx="2" fill="#C9D3DB"/><g fill="#fff" font-size="17" font-weight="700" text-anchor="middle"><text x="60" y="116">−</text></g><text x="60" y="90" font-size="15" font-weight="700" text-anchor="middle" fill="#3A3640">+</text>
      ${glow(150, 38, 17, on)}<path d="M142 40q8-14 16 0" fill="none" stroke="${on ? '#FF8A3D' : '#8A939E'}" stroke-width="2.5"/><rect x="138" y="51" width="24" height="10" rx="3" fill="#8A939E"/>
      <circle cx="112" cy="150" r="6" fill="#C9D3DB"/><circle cx="188" cy="150" r="6" fill="#C9D3DB"/>${now ? `<g transform="translate(150 150) scale(1.18)">${now[2]}</g>` : '<rect x="121" y="136" width="58" height="28" rx="8" fill="none" stroke="#8A939E" stroke-width="2.5" stroke-dasharray="6 5"/>'}`));
  }
  function next() {
    now = null; lock = false; const picks = mix([good[i], ...mix(STUFF.filter((s) => !s[1])).slice(0, 3)]);
    count.textContent = `🔌 불 켜기 ${i}/${n}`; msg.textContent = i ? '다른 물건으로도 켜 볼까요?' : d.lead || '전선이 끊어져 불이 꺼졌어요. 끊어진 곳에 무엇을 이으면 불이 켜질까요?'; draw();
    box.replaceChildren(...picks.map((s) => { const p = svgBox(s[2], 'lt-stuff'); p.setAttribute('viewBox', '-38 -20 76 40'); return h('button', { class: 'gr-test lt-pick', type: 'button', onclick: (e) => put(s, e.currentTarget) }, p, s[0]); }));
  }
  function put(s, b) {
    if (lock) return;
    lock = true; now = s; draw(); msg.textContent = `${s[1] ? '불이 켜졌어요!' : '불이 켜지지 않아요.'} ${s[3]}`;
    if (!s[1]) { sfx.bonk(); buzz(40); b.disabled = true; setTimeout(() => { if (!board.isConnected) return; lock = false; now = null; draw(); }, 1500); return; }
    sfx.ding(); buzz(); i++; count.textContent = `🔌 불 켜기 ${i}/${n}`;
    box.replaceChildren(h('button', { class: 'btn btn-go', type: 'button', onclick: () => { if (i >= n) win(); else next(); } }, i >= n ? '다 켰어요' : '다음'));
  }
  next();
  return { els: [board, count, msg, box, h('p', { class: 'note' }, '진짜 콘센트에는 아무것도 넣으면 안 돼요. 전기가 훨씬 세서 크게 다쳐요.')], stop: () => {} };
}

// ---------- 전깃줄 돌려 잇기: 칸을 눌러 전선을 돌려서 전지에서 모든 전구까지 잇는다 ----------
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 위 오른쪽 아래 왼쪽
const turnR = (m) => ((m << 1) & 15) | (m >> 3);
function grid(C, R) { // 전지(왼쪽 가운데)에서 뻗어 모든 칸을 잇는 나무. 끝 칸이 전구가 된다
  for (;;) {
    const m = new Array(C * R).fill(0), src = Math.floor(R / 2) * C, seen = new Set([src]), st = [src];
    while (st.length) {
      const k = Math.random() < 0.7 ? st.length - 1 : rnd(st.length), c = st[k], x = c % C, y = Math.floor(c / C);
      const o = c === src && m[c] ? [] : mix([0, 1, 2, 3]).filter((q) => { const a = x + DIR[q][0], b = y + DIR[q][1]; return a >= 0 && a < C && b >= 0 && b < R && !seen.has(b * C + a); });
      const deg = [1, 2, 4, 8].filter((q) => m[c] & q).length;
      if (!o.length || deg >= 3) { st.splice(k, 1); continue; }
      const q = o[0], n = (y + DIR[q][1]) * C + x + DIR[q][0]; m[c] |= 1 << q; m[n] |= 1 << ((q + 2) % 4); seen.add(n); st.push(n);
    }
    const ends = m.map((v, i) => i).filter((i) => i !== src && [1, 2, 4, 8].includes(m[i]));
    if (seen.size === C * R && ends.length >= 3 && ends.length <= 6) return { m, src, ends };
  }
}
export function circuit(d, win) {
  const C = d.cols || 4, R = d.rows || 3, S = 60, G = grid(C, R), ans = [...G.m];
  const cell = G.m.map((v, i) => { if (i === G.src) return v; let k = 1 + rnd(3), q = v; while (k--) q = turnR(q); return q; });
  let done = false;
  const board = h('div', { class: 'lt-grid', role: 'group', 'aria-label': '전깃줄 판', style: `aspect-ratio:${C}/${R}` }), count = info(), msg = say(d.lead || '칸을 누르면 전선이 돌아가요. 전지에서 나온 전기가 모든 전구에 닿게 이어요.');
  const live = () => { const on = new Set([G.src]), st = [G.src]; while (st.length) { const c = st.pop(), x = c % C, y = Math.floor(c / C); for (let q = 0; q < 4; q++) { if (!(cell[c] & (1 << q))) continue; const a = x + DIR[q][0], b = y + DIR[q][1], n = b * C + a; if (a < 0 || a >= C || b < 0 || b >= R || on.has(n) || !(cell[n] & (1 << ((q + 2) % 4)))) continue; on.add(n); st.push(n); } } return on; };
  const tiles = cell.map((_, i) => { const s = svgBox('', 'lt-tile'); s.setAttribute('viewBox', `0 0 ${S} ${S}`); const b = h('button', { type: 'button', class: 'lt-cell', onclick: () => spin(i) }, s); board.append(b); return { b, s }; });
  const turns = cell.map(() => 0);
  function paint() {
    const on = live(), lit = G.ends.filter((i) => on.has(i)).length;
    tiles.forEach(({ b, s }, i) => {
      const c = on.has(i) ? '#FFC93C' : '#6B7A90', bulb = G.ends.includes(i);
      s.innerHTML = `<g stroke="${c}" stroke-width="9" stroke-linecap="round">${DIR.map(([a, e], q) => (cell[i] & (1 << q) ? `<path d="M30 30L${30 + a * 31} ${30 + e * 31}"/>` : '')).join('')}</g>${i === G.src ? '<rect x="13" y="15" width="34" height="30" rx="6" fill="#3A8C5A"/><rect x="13" y="15" width="12" height="30" rx="5" fill="#E8B93C"/><text x="36" y="37" text-anchor="middle" font-size="19" fill="#fff">⚡</text>' : bulb ? glow(30, 30, 13, on.has(i)) : `<circle cx="30" cy="30" r="5.5" fill="${c}"/>`}`;
      b.setAttribute('aria-label', `${Math.floor(i / C) + 1}줄 ${(i % C) + 1}칸 ${i === G.src ? '전지' : bulb ? (on.has(i) ? '켜진 전구' : '꺼진 전구') : '전선'}`);
    });
    count.textContent = `💡 켜진 전구 ${lit}/${G.ends.length}`;
    if (lit < G.ends.length || done) return;
    done = true; board.classList.add('done'); sfx.ding(); buzz(); help.hidden = true; msg.textContent = '길이 모두 이어졌어요. 전구가 다 켜졌어요!'; setTimeout(() => { if (board.isConnected) win(); }, 1100);
  }
  function spin(i) {
    if (done) return;
    if (i === G.src) { msg.textContent = '전지는 그 자리에 있어요. 옆 칸 전선을 돌려 이어 봐요.'; return; }
    const was = live().size; cell[i] = turnR(cell[i]); turns[i]++; tiles[i].s.style.transform = 'rotate(-90deg)'; tiles[i].s.style.transition = 'none'; paint(); void tiles[i].s.getBoundingClientRect(); tiles[i].s.style.transition = ''; tiles[i].s.style.transform = '';
    (live().size > was ? sfx.pop : sfx.tick)(); buzz(8);
  }
  function hint() { // 전기가 닿은 곳 바로 다음 칸부터 하나를 제자리로 돌려 준다
    const on = live(), bad = cell.map((v, i) => i).filter((i) => cell[i] !== ans[i]); if (!bad.length) return;
    const near = bad.find((i) => on.has(i)) ?? bad.find((i) => DIR.some(([a, b]) => { const x = (i % C) + a, y = Math.floor(i / C) + b; return x >= 0 && x < C && y >= 0 && y < R && on.has(y * C + x); })) ?? bad[0];
    cell[near] = ans[near]; sfx.pop(); msg.textContent = '한 칸을 맞춰 두었어요. 이어서 해 봐요.'; paint();
  }
  const help = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: hint }, '🔎 한 칸 도움받기');
  paint();
  return { els: [board, count, msg, h('div', { class: 'row' }, help)], stop: () => {} };
}

// ---------- 전구 차례 맞추기: 되풀이되는 차례를 찾아 다음 전구를 끼운다 ----------
const COLS = [['빨강', '#FF5A5A'], ['노랑', '#FFD84A'], ['초록', '#46D06C'], ['파랑', '#4C9BFF'], ['보라', '#B27CFF']];
const RULES = [['0', '1'], ['0', '0', '1'], ['0', '1', '1'], ['0', '1', '2'], ['0', '1', '2', '1'], ['0', '0', '1', '2']];
export function bulbs(d, win) {
  const N = 10, lines = d.n || 2, rules = mix(RULES.slice(d.easy ? 0 : 1, d.easy ? 4 : 6)).slice(0, lines);
  let i = 0, seq = [], at = 0, lock = false, cols = [];
  const board = h('div', { class: 'bake-stage bk-board wd-board lt-board', role: 'img', 'aria-label': '전구를 끼우는 줄' }), count = info(), msg = say(), box = h('div', { class: 'row bk-picks', role: 'group', 'aria-label': '끼울 전구 색' });
  const spot = (k) => { const x = 24 + (k * 252) / (N - 1), t = (k / (N - 1)) * 2 - 1; return [x, 104 - t * t * 46]; };
  function draw() {
    const L = Array.from({ length: N }, (_, k) => spot(k));
    board.replaceChildren(svgBox(`<path d="M${L.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#6B7480" stroke-width="4"/>${L.map(([x, y], k) => `<rect x="${x - 5}" y="${y - 2}" width="10" height="11" rx="2" fill="#8A939E"/>${k < at ? `<circle cx="${x}" cy="${y + 20}" r="17" fill="${cols[seq[k]][1]}" opacity=".25"/><circle cx="${x}" cy="${y + 20}" r="11" fill="${cols[seq[k]][1]}"/>` : k === at ? `<circle cx="${x}" cy="${y + 20}" r="11" fill="none" stroke="#FFF6E6" stroke-width="2.5" stroke-dasharray="4 4"/><text x="${x}" y="${y + 26}" text-anchor="middle" font-size="15" fill="#FFF6E6">?</text>` : ''}`).join('')}`));
    count.textContent = `💡 ${i + 1}번째 줄, 전구 ${at}/${N}`;
  }
  function next() {
    const r = rules[i]; cols = mix(COLS).slice(0, 4); seq = Array.from({ length: N }, (_, k) => +r[k % r.length]); at = Math.max(5, r.length * 2 - (r.length > 3 ? 1 : 0)); lock = false;
    msg.textContent = i ? '새 줄이에요. 차례가 바뀌었어요.' : d.lead || '앞에 달린 전구를 차례로 읽어 봐요. 다음은 무슨 색일까요?';
    box.replaceChildren(...mix(cols.map((c, k) => [c, k]).slice(0, Math.max(3, new Set(seq).size))).map(([c, k]) => h('button', { class: 'chip', type: 'button', onclick: () => put(k) }, h('i', { class: 'bk-sw', style: `background:${c[1]}` }), c[0]))); draw();
  }
  function put(k) {
    if (lock) return;
    if (k !== seq[at]) { sfx.bonk(); buzz(40); msg.textContent = `앞에서부터 소리 내어 읽어 봐요. ${seq.slice(0, at).map((v) => cols[v][0]).join(', ')}, 다음은?`; return; }
    at++; sfx.pop(); buzz(); draw(); msg.textContent = '맞아요! 다음 전구도 끼워요.';
    if (at < N) return;
    lock = true; sfx.ding(); msg.textContent = '차례대로 다 달았어요!';
    setTimeout(() => { if (!board.isConnected) return; i++; if (i >= lines) win(); else next(); }, 900);
  }
  next();
  return { els: [board, count, msg, box], stop: () => {} };
}

// ---------- 불빛 고르기: 색과 깜빡임. win('색-깜빡임') ----------
export function lightpaint(d, win) {
  let a = 0, b = 0;
  const board = h('div', { class: 'bake-stage bk-board wd-board lt-board' });
  const draw = () => board.replaceChildren(svgBox(lightSvg(d.item, `${a}-${b}`)));
  const chips = (label, L, get, set) => { const el = h('div', { class: 'row bk-picks wd-cols', role: 'group', 'aria-label': label }); const fill = () => el.replaceChildren(...L.map(([name, sw], k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(get() === k), onclick: () => { set(k); sfx.pop(); fill(); draw(); } }, sw ? h('i', { class: 'bk-sw', style: `background:${sw.length > 1 ? `linear-gradient(90deg, ${sw.join(', ')})` : sw[0]}` }) : null, name))); fill(); return el; };
  draw();
  return { els: [board, say('무슨 색으로 켤까요? 깜빡이는 모습도 골라요.'), chips('불빛 색', PALETTES.map(([n, c]) => [n.replace(/노란$/, '노랑').replace(/하얀$/, '하양'), c]), () => a, (k) => { a = k; }), chips('깜빡임', BLINKS.map(([n]) => [n]), () => b, (k) => { b = k; }),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { sfx.ding(); win(`${a}-${b}`); } }, '💡 이대로 켜기'))], stop: () => {} };
}
