// 진숲 어린이 마을 — 길 닦기 놀이 넷 (2026-12-27): 수평 맞추기(level), 돌 끼워 맞추기(lay), 무늬 놓기(pathpaint), 다지고 모래 쓸기(tamp)
// js/jobstages.js의 놀이 엔진과 같은 꼴이다: (d, win, 앞 단계가 남긴 모양) => { els, stop }. 직업학교 길 닦는 사람 수업과 '무늬 길' 만들기에서 쓴다. 실수 횟수는 없다.
import { h } from './ui.js';
import { sfx } from './sound.js';
import { svgBox } from './baker-data.js';
import { STONES, PATHS9, FLIP, lookAt, isLook, shade, stone, tileSvg } from './path-data.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const info = () => h('p', { class: 'jg-count' });
const say = (t = '') => h('p', { class: 'wk-msg', 'aria-live': 'polite' }, t);
const rnd = (n) => Math.floor(Math.random() * n);
const mixed = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const chip = (text, onclick, more = {}) => h('button', { class: 'chip', type: 'button', onclick, ...more }, text);

// ---------- 수평 맞추기: 방울이 가운데 올 때까지 낮은 쪽에 모래를 더한다 ----------
export function level(d, win) {
  const n = d.n || 3; let i = 0, tilt = 0, lock = false, was = 0; // tilt > 0: 오른쪽이 높다
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky', role: 'img', 'aria-label': '모래 위에 올려 둔 수평기' }), count = info(), msg = say(), box = h('div', { class: 'row pv-acts' });
  function draw() {
    const deg = -tilt * (i ? 0.7 : 2.4), b = 150 + tilt * 11; // 둘째 자리부터는 눈으로 알아보기 어려울 만큼만 기운다
    board.replaceChildren(svgBox(`<g transform="rotate(${deg} 150 126)"><rect x="-20" y="126" width="340" height="80" fill="#E6CF9C"/><g fill="#C9AE74"><circle cx="40" cy="146" r="2.5"/><circle cx="92" cy="160" r="2"/><circle cx="150" cy="148" r="2.5"/><circle cx="214" cy="162" r="2"/><circle cx="266" cy="146" r="2.5"/></g>
      <rect x="22" y="116" width="256" height="11" rx="3" fill="#C08A4E"/><rect x="42" y="62" width="216" height="54" rx="9" fill="#F2B632"/><rect x="42" y="62" width="216" height="9" rx="4" fill="#FFD470"/><circle cx="62" cy="91" r="8" fill="#C98F1E"/><circle cx="238" cy="91" r="8" fill="#C98F1E"/>
      <rect x="84" y="74" width="132" height="32" rx="16" fill="#D7F26B" stroke="#8A939E" stroke-width="3"/><rect x="88" y="77" width="124" height="9" rx="4.5" fill="#fff" opacity=".45"/><path d="M129 75v30M171 75v30" stroke="#4B5563" stroke-width="2.5"/><g class="pv-bub" style="--from:${(was - tilt) * 11}px"><ellipse cx="${b}" cy="90" rx="17" ry="10.5" fill="#F7FFDC" stroke="#8FAF2C" stroke-width="2"/><ellipse cx="${b - 5}" cy="86" rx="5" ry="2.5" fill="#fff"/></g></g>`));
    was = tilt; count.textContent = `📏 판판하게 고른 자리 ${i}/${n}`;
  }
  function next() {
    lock = false; tilt = (Math.random() < 0.5 ? -1 : 1) * (i ? 1 + rnd(4) : 3); was = tilt; draw();
    msg.textContent = i ? '이번에는 조금만 기울어서 눈으로는 알기 어려워요. 방울을 믿어 봐요.' : d.lead || '방울은 높은 쪽으로 올라가요. 낮은 쪽에 모래를 더해 방울을 두 줄 한가운데로 데려와요.';
    box.replaceChildren(chip('⬅️ 왼쪽에 모래', () => add(-1)), chip('오른쪽에 모래 ➡️', () => add(1)), h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: check }, '👌 판판해요'));
  }
  function add(s) {
    if (lock) return;
    if (Math.abs(tilt + s) > 5) { sfx.bonk(); msg.textContent = `${s > 0 ? '오른쪽' : '왼쪽'}은 벌써 높아요. 방울이 없는 쪽에 모래를 더해요.`; return; }
    tilt += s; sfx.pop(); buzz(8); draw(); msg.textContent = tilt ? `모래 한 삽! 방울이 ${tilt > 0 ? '오른쪽' : '왼쪽'}에 있어요.` : '방울이 두 줄 사이에 쏙 들어왔어요!';
  }
  function check() {
    if (lock) return;
    if (tilt) { sfx.bonk(); buzz(40); const up = tilt > 0 ? '오른쪽' : '왼쪽'; msg.textContent = `방울이 아직 ${up}으로 가 있어요. ${up}이 더 높다는 말이에요.`; return; }
    lock = true; i++; sfx.ding(); buzz(); draw(); msg.textContent = i >= n ? '자리를 모두 판판하게 골랐어요!' : '판판해요! 다음 자리로 가요.';
    setTimeout(() => { if (!board.isConnected) return; if (i >= n) win(); else next(); }, 1000);
  }
  next();
  return { els: [board, count, msg, box], stop: () => {} };
}

// ---------- 돌 끼워 맞추기: 크기가 다른 돌로 빈틈없이 채운다 ----------
const FORM = [[[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [-1, 1]]];
function split(C, R) { // 돌을 놓아 가며 판을 채운다. 한 칸짜리는 많아야 하나
  for (;;) {
    const own = new Array(C * R).fill(-1), list = []; let one = 0;
    for (let k = 0; k < C * R; k++) {
      if (own[k] >= 0) continue;
      const x = k % C, y = Math.floor(k / C), f = mixed(FORM).find((F) => F.every(([a, b]) => x + a >= 0 && x + a < C && y + b < R && own[(y + b) * C + x + a] < 0)) || [[0, 0]];
      if (f.length === 1) one++;
      f.forEach(([a, b]) => { own[(y + b) * C + x + a] = list.length; }); list.push({ f, at: k });
    }
    if (one <= 1) return list;
  }
}
const lump = (f, x, y, k, gap = 0.07) => { // 이웃한 칸을 이어 돌 하나로 그린다
  const has = (a, b) => f.some((q) => q[0] === a && q[1] === b), c = STONES[k][1];
  return `<g fill="${c}">${f.map(([a, b]) => `<path d="M${x + a + gap} ${y + b + gap}H${x + a + 1 - (has(a + 1, b) ? -gap : gap)}V${y + b + 1 - gap}H${x + a + gap}Z"/>${has(a, b + 1) ? `<path d="M${x + a + gap} ${y + b + 0.5}h${1 - gap * 2}v1h${-(1 - gap * 2)}Z"/>` : ''}${has(a + 1, b) && has(a, b + 1) && has(a + 1, b + 1) ? `<path d="M${x + a + 0.5} ${y + b + 0.5}h1v1h-1Z"/>` : ''}`).join('')}</g><g fill="#fff" opacity=".22">${f.map(([a, b]) => `<circle cx="${x + a + 0.32}" cy="${y + b + 0.3}" r=".09"/>`).join('')}</g>`;
};
export function lay(d, win) {
  const C = d.cols || 5, R = d.rows || 4, P = split(C, R).map((p, i) => ({ ...p, i, col: [1, 2, 3, 4, 5][i % 5], pos: -1 })); let sel = null, done = false;
  const order = mixed(P.map((p) => p.i));
  const board = h('div', { class: 'pv-lay', role: 'group', 'aria-label': '돌을 끼울 자리', style: `aspect-ratio:${C}/${R};--c:${C}` }), count = info(), msg = say(d.lead || '돌을 하나 고르고 놓을 자리를 눌러요. 빈틈이 남지 않게 끼워 맞춰요. 놓은 돌을 누르면 다시 들어 올려요.'), tray = h('div', { class: 'pv-tray', role: 'group', 'aria-label': '남은 돌' });
  const svg = svgBox('', 'pv-svg'); svg.setAttribute('viewBox', `0 0 ${C} ${R}`); board.append(svg);
  const cells = Array.from({ length: C * R }, (_, k) => { const b = h('button', { type: 'button', class: 'pv-cell', onclick: () => tap(k) }); board.append(b); return b; });
  const cover = (p, at) => p.f.map(([a, b]) => [(at % C) + a, Math.floor(at / C) + b]);
  const who = (k) => P.find((p) => p.pos >= 0 && cover(p, p.pos).some(([x, y]) => y * C + x === k));
  const fits = (p, at) => cover(p, at).every(([x, y]) => x >= 0 && x < C && y >= 0 && y < R && !who(y * C + x));
  function draw() {
    const put = P.filter((p) => p.pos >= 0);
    svg.innerHTML = `<rect width="${C}" height="${R}" fill="#E6CF9C"/><g stroke="#CDB37A" stroke-width=".03" stroke-dasharray=".1 .1">${Array.from({ length: C - 1 }, (_, x) => `<path d="M${x + 1} 0V${R}"/>`).join('')}${Array.from({ length: R - 1 }, (_, y) => `<path d="M0 ${y + 1}H${C}"/>`).join('')}</g>${put.map((p) => lump(p.f, p.pos % C, Math.floor(p.pos / C), p.col)).join('')}`;
    cells.forEach((b, k) => b.setAttribute('aria-label', `${Math.floor(k / C) + 1}줄 ${(k % C) + 1}칸 ${who(k) ? '돌이 놓였어요' : '비었어요'}`));
    count.textContent = `🧱 놓은 돌 ${put.length}/${P.length}`;
    tray.replaceChildren(...order.map((i) => P[i]).filter((p) => p.pos < 0).map((p) => {
      const x0 = Math.min(...p.f.map((q) => q[0])), w = Math.max(...p.f.map((q) => q[0])) - x0 + 1, t = Math.max(...p.f.map((q) => q[1])) + 1, s = svgBox(lump(p.f, -x0, 0, p.col), 'pv-piece');
      s.setAttribute('viewBox', `0 0 ${w} ${t}`); s.style.width = `${w * 22}px`; s.style.height = `${t * 22}px`;
      return h('button', { type: 'button', class: 'pv-pick', 'aria-pressed': String(sel === p.i), 'aria-label': `${p.f.length}칸짜리 돌, 가로 ${w} 세로 ${t}`, onclick: () => { sel = sel === p.i ? null : p.i; sfx.tick(); draw(); if (sel !== null) msg.textContent = '좋아요. 이 돌이 들어갈 자리를 눌러요.'; } }, s);
    }));
  }
  function tap(k) {
    if (done) return;
    const on = who(k);
    if (on) { on.pos = -1; sel = on.i; sfx.pop(); draw(); msg.textContent = '돌을 다시 들었어요. 다른 자리에 놓아 봐요.'; return; }
    if (sel === null) { msg.textContent = '아래에서 돌을 먼저 골라요.'; sfx.tick(); return; }
    const p = P[sel], x = k % C, y = Math.floor(k / C), at = p.f.map(([a, b]) => [x - a, y - b]).filter(([a, b]) => a >= 0 && a < C && b >= 0).map(([a, b]) => b * C + a).find((q) => fits(p, q));
    if (at === undefined) { sfx.bonk(); buzz(40); msg.textContent = '이 돌은 그 자리에 들어가지 않아요. 다른 자리나 다른 돌을 찾아봐요.'; return; }
    p.pos = at; sel = null; sfx.ding(); buzz(); draw(); msg.textContent = '딱 맞아요! 다음 돌을 골라요.'; end();
  }
  function end() {
    if (P.some((p) => p.pos < 0)) return;
    done = true; help.hidden = true; board.classList.add('done'); msg.textContent = '빈틈없이 다 끼웠어요!'; setTimeout(() => { if (board.isConnected) win(); }, 1100);
  }
  function hint() { // 제자리가 아닌 돌은 내려놓고 하나를 놓아 준다
    if (done) return;
    const bad = P.filter((p) => p.pos >= 0 && p.pos !== p.at); bad.forEach((p) => { p.pos = -1; });
    const p = P.find((q) => q.pos < 0); if (!p) return;
    p.pos = p.at; sel = null; sfx.pop(); draw(); msg.textContent = bad.length ? '자리를 바꿔야 하는 돌은 내려놓고, 하나를 맞춰 두었어요.' : '돌 하나를 맞춰 두었어요. 이어서 해 봐요.'; end();
  }
  const help = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: hint }, '🔎 돌 하나 도움받기');
  draw();
  return { els: [board, count, msg, tray, h('div', { class: 'row' }, help)], stop: () => {} };
}

// ---------- 무늬 놓기: 한 칸을 칠하면 거울처럼 네 곳이 함께 칠해진다. win(열여섯 글자) ----------
export function pathpaint(d, win) {
  const item = PATHS9[d.item] ? d.item : 'square'; let L = '0'.repeat(16).split(''), col = 2, dn = false, last = -1;
  const board = h('div', { class: 'pv-sq pv-paint', role: 'group', 'aria-label': '무늬 판. 한 칸을 칠하면 네 곳이 함께 바뀐다' }), msg = say('한 칸을 칠하면 거울에 비춘 듯 네 곳이 함께 칠해져요. 이런 무늬를 대칭이라고 해요.');
  const svg = svgBox('', 'pv-svg'); svg.setAttribute('viewBox', '0 0 8 8'); board.append(svg);
  // 왼쪽 위 열여섯 칸은 자판으로도 고를 수 있다
  const keys = Array.from({ length: 16 }, (_, k) => { const b = h('button', { type: 'button', class: 'pv-key', style: `left:${(k % 4) * 12.5}%;top:${Math.floor(k / 4) * 12.5}%`, onclick: (e) => { if (e.detail === 0) put(k); } }); board.append(b); return b; });
  const draw = () => { svg.innerHTML = `${tileSvg(item, L.join(''))}<path d="M4 0V8M0 4H8" stroke="#fff" stroke-width=".05" stroke-dasharray=".18 .14" opacity=".85"/>`; keys.forEach((b, k) => b.setAttribute('aria-label', `${Math.floor(k / 4) + 1}줄 ${(k % 4) + 1}칸 ${STONES[+L[k]][0]}`)); };
  const put = (k) => { if (L[k] === String(col)) return; L[k] = String(col); sfx.pop(); buzz(6); draw(); };
  const at = (e) => { const r = board.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * 8), y = Math.floor(((e.clientY - r.top) / r.height) * 8); return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : lookAt(x, y); };
  board.addEventListener('pointerdown', (e) => { e.preventDefault(); dn = true; try { board.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } last = at(e); if (last >= 0) put(last); });
  board.addEventListener('pointermove', (e) => { if (!dn) return; const k = at(e); if (k < 0 || k === last) return; last = k; put(k); });
  const up = () => { dn = false; }; board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
  const cols = h('div', { class: 'row bk-picks pv-cols', role: 'group', 'aria-label': '돌 색' });
  const fill = () => cols.replaceChildren(...STONES.map(([n, c], k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(col === k), onclick: () => { col = k; sfx.tick(); fill(); } }, h('i', { class: 'bk-sw', style: `background:${c}` }), n.replace('노란색', '노랑').replace(/색$/, ''))));
  fill(); draw();
  return { els: [board, msg, cols, h('div', { class: 'row' }, chip('🎲 무늬 보여 줘', () => { L = lucky(); sfx.pop(); draw(); msg.textContent = '마음에 들면 그대로 두고, 색을 바꿔 내 무늬로 고쳐도 좋아요.'; }), chip('↺ 처음부터', () => { L = '0'.repeat(16).split(''); sfx.tick(); draw(); })),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { sfx.ding(); win(L.join('')); } }, '🧱 이대로 놓기'))], stop: () => {} };
}
// 가운데에서 바깥으로, 또는 비스듬히 되풀이되는 무늬 하나
function lucky() {
  const c = mixed([0, 1, 2, 3, 4, 5]).slice(0, 3), F = [(x, y) => Math.min(x, y), (x, y) => x + y, (x, y) => (x % 2) + (y % 2), (x, y) => Math.max(x, y), (x, y) => (x === y ? 0 : x > y ? 1 : 2) % 3, (x, y) => (x * y) % 3][rnd(6)];
  return Array.from({ length: 16 }, (_, k) => String(c[F(k % 4, Math.floor(k / 4)) % 3]));
}

// ---------- 다지기: 판 다짐기를 두 번 밀어 돌을 고르고, 마른 모래를 쓸어 틈을 채운다. win(받은 무늬) ----------
export function tamp(d, win, got) {
  const item = PATHS9[d.item] ? d.item : 'square', look = isLook(got) ? got : isLook(d.look) ? d.look : lucky().join('');
  const up = Array.from({ length: 64 }, () => 1 + rnd(2)), hitAt = new Array(64).fill(0); let sand = new Array(64).fill(0), phase = 0, dn = false, done = false, px = 0, py = 0, row = 0;
  const board = h('div', { class: 'pv-sq', role: 'img', 'aria-label': '놓은 돌' }), count = info(), msg = say(d.lead || '돌 높이가 들쭉날쭉해요. 판 다짐기를 손가락으로 밀어요. 두 번씩 지나가면 판판해져요.');
  const svg = svgBox(`<rect width="8" height="8" fill="#8D744C"/><g class="pv-sand"></g><g class="pv-stones"></g><g class="pv-tool"></g>`, 'pv-svg'); svg.setAttribute('viewBox', '0 0 8 8'); board.append(svg);
  const sandG = svg.querySelector('.pv-sand'), stG = svg.querySelector('.pv-stones'), toolG = svg.querySelector('.pv-tool');
  sandG.innerHTML = Array.from({ length: 64 }, (_, k) => `<rect x="${k % 8}" y="${Math.floor(k / 8)}" width="1.02" height="1.02" fill="#EAD49E" opacity="0"/>`).join('');
  stG.innerHTML = Array.from({ length: 64 }, (_, k) => { const x = k % 8, y = Math.floor(k / 8), a = lookAt(x, y), [, , fx, fy] = FLIP[(x > 3 ? 1 : 0) + (y > 3 ? 2 : 0)]; return `<g><rect x="${x + 0.07}" y="${y + 0.07}" width=".9" height=".9" rx=".1" fill="#3A2A20" class="pv-sh"/><g class="pv-up"><g transform="translate(${x + (fx < 0 ? 1 : 0)} ${y + (fy < 0 ? 1 : 0)}) scale(${fx} ${fy})">${stone(item, a % 4, Math.floor(a / 4)).map(([p, s]) => `<path d="${p}" fill="${shade(+look[a], s)}"/>`).join('')}</g></g></g>`; }).join('');
  const lift = (k) => { const g = stG.children[k]; g.lastChild.setAttribute('transform', `translate(${-0.05 * up[k]} ${-0.09 * up[k]})`); g.firstChild.setAttribute('opacity', up[k] ? 0.2 + up[k] * 0.12 : 0); };
  const num = () => (phase ? sand.filter((v) => v).length : up.filter((v) => !v).length);
  const say2 = () => { count.textContent = phase ? `🧹 모래를 채운 자리 ${num()}/64` : `🧱 판판해진 돌 ${num()}/64`; };
  const tool = (x, y) => { toolG.innerHTML = phase ? `<g transform="translate(${x} ${y})"><path d="M0 0L1.5-2.6" stroke="#B07F4E" stroke-width=".2"/><path d="M-.75-.25h1.3l.35 1h-2Z" fill="#E8B93C"/><path d="M-.55.1v.6M-.15.1v.6M.25.1v.6" stroke="#B98A1E" stroke-width=".07"/></g>` : `<g transform="translate(${x} ${y})"><path d="M.2-.4L1.5-2.1" stroke="#4B5563" stroke-width=".16"/><rect x="-1.05" y="-.2" width="2.1" height=".95" rx=".16" fill="#6B7480"/><rect x="-.62" y="-.75" width="1.24" height=".75" rx=".16" fill="#EE8A3C"/><circle cx="0" cy="-.38" r=".2" fill="#FFF1C9"/></g>`; };
  function rub(x, y, r = 1.25, force = false) {
    if (done) return;
    const now = performance.now(); let hit = false;
    for (let k = 0; k < 64; k++) {
      if (Math.hypot((k % 8) + 0.5 - x, Math.floor(k / 8) + 0.5 - y) > r) continue;
      if (phase) { if (!sand[k]) { sand[k] = 1; sandG.children[k].setAttribute('opacity', 1); hit = true; } } else if (up[k] && (force || now - hitAt[k] > 380)) { up[k] -= 1; hitAt[k] = now; lift(k); hit = true; }
    }
    if (hit) { buzz(8); say2(); after(); }
  }
  function after() {
    if (num() < (phase ? 64 : 61)) return;
    if (!phase) {
      up.fill(0); up.forEach((_, k) => lift(k)); done = true; say2(); sfx.ding(); msg.textContent = '돌이 모두 판판해졌어요! 이제 돌 틈을 채워요.';
      setTimeout(() => { if (!board.isConnected) return; phase = 1; done = false; row = 0; dn = false; msg.textContent = '마른 모래를 뿌렸어요. 빗자루로 쓸어 돌 틈에 넣어요. 틈이 차면 돌이 흔들리지 않아요.'; btn.textContent = '🧹 단추로 한 줄 쓸기'; tool(4, 4); say2(); }, 1100);
    } else { done = true; toolG.innerHTML = ''; board.classList.add('done'); btn.hidden = true; sfx.ding(); msg.textContent = '길이 다 됐어요! 이제 마음껏 밟아도 돼요.'; setTimeout(() => { if (board.isConnected) win(look); }, 1200); }
  }
  const at = (e) => { const r = board.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 8, ((e.clientY - r.top) / r.height) * 8]; };
  board.addEventListener('pointerdown', (e) => { e.preventDefault(); if (done) return; dn = true; try { board.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } [px, py] = at(e); tool(px, py); rub(px, py); sfx.tick(); });
  board.addEventListener('pointermove', (e) => { if (!dn || done) return; const [x, y] = at(e); if (Math.hypot(x - px, y - py) < 0.25) return; px = x; py = y; tool(x, y); rub(x, y); });
  const off = () => { dn = false; }; board.addEventListener('pointerup', off); board.addEventListener('pointercancel', off);
  const btn = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { if (done) return; const y = row % 8; row++; tool(7, y + 0.5); sfx.pop(); for (let x = 0; x < 8 && !done; x++) for (let q = 0; q < (phase ? 1 : 2) && !done; q++) rub(x + 0.5, y + 0.5, 0.3, true); } }, '🚧 단추로 한 줄 밀기');
  up.forEach((_, k) => lift(k)); tool(4, 4); say2();
  return { els: [board, count, msg, h('div', { class: 'row' }, btn)], stop: () => {} };
}
