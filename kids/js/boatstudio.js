// 진숲 어린이 마을 — 배 만들기 놀이 넷 (2026-12-27): 틈 메우기(leak), 짐 균형 맞추기(trim), 알맞게 싣기(loadline), 색 고르기(boatpaint)
// js/jobstages.js의 놀이 엔진과 같은 꼴이다: (d, win) => { els, stop }. 직업학교 배 만드는 사람 수업과 '새 배' 만들기에서 쓴다. 실수 횟수는 없다.
import { h } from './ui.js';
import { sfx } from './sound.js';
import { svgBox } from './baker-data.js';
import { BOATS, HULLS, TOPS, boatLook, boatSvg } from './boats-data.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const info = () => h('p', { class: 'jg-count' });
const say = (t = '') => h('p', { class: 'wk-msg', 'aria-live': 'polite' }, t);
const rnd = (n) => Math.floor(Math.random() * n);
const mixed = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const spotOf = (board, e) => { const r = board.getBoundingClientRect(), k = Math.min(r.width / 300, r.height / 180); return [(e.clientX - r.left - (r.width - 300 * k) / 2) / k, (e.clientY - r.top - (r.height - 180 * k) / 2) / k]; };
const wave = (y) => `M-20 ${y}q12-6 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0v190H-20Z`;

// ---------- 틈 메우기: 물이 새는 곳을 눌러 뱃밥을 끼우고, 들어온 물을 퍼낸다 ----------
export function leak(d, win) {
  const N = d.n || 8; let made = 0, plugs = [], holes = [], water = 0, T = 0, last = 0, raf = 0, phase = 0, scoop = 0;
  const board = h('div', { class: 'bake-stage bk-board wd-board bo-hull', role: 'img', 'aria-label': '배 안쪽. 널빤지 틈으로 물이 샌다' }), count = info(), msg = say(d.lead || '시험 삼아 물에 띄웠더니 널빤지 틈으로 물이 새요. 물줄기가 나오는 곳을 눌러 뱃밥을 끼워요. 뱃밥은 틈을 메우는 낡은 밧줄이나 천이에요.');
  board.append(svgBox(`<g>${[0, 1, 2, 3, 4].map((r) => `<rect x="-20" y="${r * 36}" width="340" height="35" fill="${r % 2 ? '#C08A4E' : '#CB965A'}"/><path d="M${40 + (r % 2) * 70} ${r * 36}v35M${190 + (r % 2) * 60} ${r * 36}v35" stroke="#8E6237" stroke-width="2"/>`).join('')}${[60, 150, 240].map((x) => `<rect x="${x - 6}" y="0" width="12" height="180" rx="4" fill="#9A6B3C"/>`).join('')}</g><g class="bo-plug"></g><g class="bo-jet"></g><path class="bo-water" fill="#4C9BC9" opacity=".78"/>`));
  const plugG = board.querySelector('.bo-plug'), jetG = board.querySelector('.bo-jet'), wat = board.querySelector('.bo-water');
  const SEAM = []; for (let r = 1; r < 5; r++) for (let c = 0; c < 6; c++) SEAM.push([30 + c * 47 + (r % 2) * 8, r * 36]);
  const free = mixed(SEAM.filter(([, y]) => y < 150));
  const add = () => { if (made >= N || !free.length) return; const [x, y] = free.pop(); holes.push({ x, y, t: 0, s: Math.random() < 0.5 ? -1 : 1 }); made++; sfx.splash(); };
  const show = () => { count.textContent = phase ? `🪣 남은 물 ${Math.ceil(water)}` : `🧵 메운 틈 ${plugs.length}/${N}`; };
  function draw() {
    plugG.innerHTML = plugs.map(([x, y]) => `<g><rect x="${x - 15}" y="${y - 5}" width="30" height="10" rx="5" fill="#EAD9AE" stroke="#B79B5E" stroke-width="1.5"/><path d="M${x - 9} ${y - 4}l4 8M${x - 1} ${y - 4}l4 8M${x + 7} ${y - 4}l4 8" stroke="#B79B5E" stroke-width="1.5"/></g>`).join('');
    jetG.innerHTML = holes.map((o) => { const w = Math.sin(T * 9 + o.x) * 3, e = 24 + Math.min(1, o.t) * 16; return `<g><ellipse cx="${o.x}" cy="${o.y}" rx="11" ry="4" fill="#3E2A1C"/><path d="M${o.x} ${o.y}q${o.s * (e * 0.7)} ${-10 + w} ${o.s * e} ${32 + w}" fill="none" stroke="#7CC4EA" stroke-width="8" stroke-linecap="round"/><path d="M${o.x} ${o.y}q${o.s * (e * 0.65)} ${-10 + w} ${o.s * (e - 5)} ${26 + w}" fill="none" stroke="#E6F6FF" stroke-width="2.5" stroke-linecap="round"/><circle cx="${o.x + o.s * e}" cy="${o.y + 38 + w}" r="4" fill="#7CC4EA"/></g>`; }).join('');
    wat.setAttribute('d', wave(178 - water * 1.5 + Math.sin(T * 2) * 1.5));
  }
  function loop(ts) {
    if (!board.isConnected && last) return;
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; T += dt;
    if (!phase) {
      holes.forEach((o) => { o.t += dt; }); water = Math.min(46, water + holes.length * dt * 1.5); // 배가 가라앉는 일은 없다
      const cap = 1 + Math.min(2, Math.floor(made / 3)); if (made < N && (holes.length === 0 || (holes.length < cap && Math.random() < dt * 0.9))) add();
    }
    draw(); raf = requestAnimationFrame(loop);
  }
  function plug(o) {
    holes = holes.filter((q) => q !== o); plugs.push([o.x, o.y]); sfx.pop(); buzz(); show(); if (plugs.length < N) { msg.textContent = '쏙! 틈이 막혔어요.'; return; }
    phase = 1; water = Math.max(10, water); sfx.ding(); msg.textContent = '틈을 모두 메웠어요! 이제 바가지로 물을 퍼내요. 배 안을 톡톡 눌러요.'; btn.textContent = '🪣 물 퍼내기'; show();
  }
  function bail() { if (scoop) return; water = Math.max(0, water - 5); sfx.splash(); buzz(10); show(); if (water > 0) return; scoop = 1; btn.hidden = true; sfx.ding(); msg.textContent = '배 안이 뽀송뽀송해졌어요!'; setTimeout(() => { if (board.isConnected) win(); }, 1000); }
  board.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (phase) { bail(); return; }
    const [x, y] = spotOf(board, e), near = holes.map((o) => [Math.min(Math.hypot(o.x - x, o.y - y), Math.hypot(o.x + o.s * 18 - x, o.y + 12 - y)), o]).sort((a, b) => a[0] - b[0])[0];
    if (near && near[0] < 30) plug(near[1]); else sfx.tick();
  });
  const btn = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { if (phase) bail(); else if (holes[0]) plug(holes[0]); } }, '🧵 단추로 한 군데 메우기');
  add(); show(); draw(); raf = requestAnimationFrame(loop);
  return { els: [board, count, msg, h('div', { class: 'row' }, btn)], stop: () => cancelAnimationFrame(raf) };
}

// ---------- 짐 균형 맞추기: 무거운 짐은 가운데 가까이, 가벼운 짐은 멀리 ----------
const AT = [-3, -2, -1, 1, 2, 3], CRATE = ['', '#8CCBEA', '#F2C94C', '#EF8A5A', '#C05B4A'];
function cargo(k) { // 균형이 맞는 놓기를 하나 고른 뒤 몇 개만 남기고 걷는다
  for (;;) {
    const at = mixed(AT).slice(0, k), w = at.map(() => 1 + rnd(4));
    if (at.reduce((a, q, i) => a + q * w[i], 0) !== 0) continue;
    if (k === 2 && w[0] === w[1]) continue;
    if (k > 2 && at.every((q) => at.includes(-q))) continue; // 양쪽이 똑같은 뻔한 문제는 뺀다
    return at.map((q, i) => ({ w: w[i], at: q }));
  }
}
const crate = (x, y, w) => { const s = 20 + w * 4; return `<g transform="translate(${x} ${y})"><rect x="${-s / 2}" y="${-s}" width="${s}" height="${s}" rx="3" fill="${CRATE[w]}" stroke="#3A2A20" stroke-opacity=".45" stroke-width="1.6"/><path d="M${-s / 2} ${-s * 0.5}H${s / 2}" stroke="#3A2A20" stroke-opacity=".25" stroke-width="1.6"/><circle cy="${-s / 2}" r="9" fill="#FFFDF5"/><text y="${-s / 2 + 5}" font-size="14" font-weight="700" text-anchor="middle" fill="#3A2A20">${w}</text></g>`; };
export function trim(d, win) {
  const R = d.n || 2; let i = 0, all = [], put = new Map(), fixed = 0, sel = null, done = false, was = 0; // put: 자리 → 짐 번호
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky bo-trim', role: 'group', 'aria-label': '짐을 놓을 배' }), pic = h('div', { class: 'bo-pic' }), count = info(), msg = say(), tray = h('div', { class: 'pv-tray', role: 'group', 'aria-label': '실을 짐' });
  const spots = AT.map((q, k) => h('button', { type: 'button', class: 'bo-spot', style: `left:${((150 + q * 36 - (q < 0 ? -14 : 14)) / 300) * 100}%`, onclick: () => tap(k) }));
  board.append(pic, ...spots);
  const force = () => [...put].reduce((a, [k, c]) => a + AT[k] * all[c].w, 0);
  function draw() {
    const f = force(), deg = Math.max(-11, Math.min(11, f * 1.6));
    pic.replaceChildren(svgBox(`<g class="bo-tilt" style="--from:${was - deg}deg" transform="rotate(${deg} 150 128)"><path d="M18 112H282L262 152H42Z" fill="#3E7CB1"/><path d="M16 106H284L281 116H19Z" fill="#FFFDF5" stroke="#3A2A20" stroke-opacity=".2"/><path d="M150 106V60" stroke="#B98552" stroke-width="4"/><path d="M150 60l24 8-24 9Z" fill="${done ? '#46B36A' : '#EF6461'}"/>
      ${AT.map((q, k) => { const x = 150 + q * 36 - (q < 0 ? -14 : 14); return put.has(k) ? crate(x, 106, all[put.get(k)].w) + (put.get(k) < fixed ? `<path d="M${x - 14} 104L${x + 14} 104" stroke="#3A2A20" stroke-width="3"/>` : '') : `<rect x="${x - 13}" y="80" width="26" height="25" rx="4" fill="#fff" opacity=".55" stroke="#8A939E" stroke-width="1.6" stroke-dasharray="4 3"/>`; }).join('')}</g><path d="${wave(136)}" fill="#4C9BC9" opacity=".9"/><path d="M144 172l6-10 6 10Z" fill="#FFFDF5"/>`));
    was = deg;
    spots.forEach((b, k) => b.setAttribute('aria-label', `가운데에서 ${AT[k] < 0 ? '왼쪽' : '오른쪽'}으로 ${Math.abs(AT[k])}째 자리 ${put.has(k) ? `무게 ${all[put.get(k)].w} 짐` : '비었어요'}`));
    count.textContent = `⚖️ 균형 맞춘 배 ${i}/${R}`;
    const inn = new Set(put.values());
    tray.replaceChildren(...all.map((c, k) => [c, k]).filter(([, k]) => !inn.has(k)).map(([c, k]) => { const s = svgBox(crate(20, 38, c.w), 'pv-piece'); s.setAttribute('viewBox', '0 0 40 40'); s.style.width = s.style.height = '42px'; return h('button', { type: 'button', class: 'pv-pick', 'aria-pressed': String(sel === k), 'aria-label': `무게 ${c.w} 짐`, onclick: () => { sel = sel === k ? null : k; sfx.tick(); draw(); } }, s); }));
  }
  function next() {
    const k = 3 + (i || d.hard ? 1 : 0); all = cargo(k); fixed = k > 3 ? 2 : 1; put = new Map(all.slice(0, fixed).map((c, q) => [AT.indexOf(c.at), q])); sel = null; done = false; was = 0;
    msg.textContent = i ? '이번에는 짐이 더 많아요. 양쪽 힘이 같아지게 놓아 봐요.' : d.lead || '짐이 한쪽에 쏠려 배가 기울었어요. 남은 짐을 골라 빈자리에 놓아 배를 반듯하게 세워요.'; draw();
  }
  function tap(k) {
    if (done) return;
    if (put.has(k)) {
      const c = put.get(k); if (c < fixed) { sfx.tick(); msg.textContent = '이 짐은 밧줄로 묶어 두어서 옮길 수 없어요.'; return; }
      put.delete(k); sel = c; sfx.pop(); draw(); msg.textContent = '짐을 다시 들었어요. 다른 자리에 놓아 봐요.'; return;
    }
    if (sel === null) { sfx.tick(); msg.textContent = '아래에서 짐을 먼저 골라요.'; return; }
    put.set(k, sel); sel = null; sfx.drop ? sfx.drop() : sfx.pop(); buzz(); const f = force(); draw();
    if (put.size < all.length) { msg.textContent = f ? `배가 ${f > 0 ? '오른쪽' : '왼쪽'}으로 기울었어요. 남은 짐은 어디에 놓을까요?` : '반듯해졌어요. 그런데 짐이 아직 남았어요.'; return; }
    if (f) { sfx.bonk(); msg.textContent = `${f > 0 ? '오른쪽' : '왼쪽'}이 무거워요. 짐을 눌러 옮겨요. 무거운 짐은 가운데 가까이, 가벼운 짐은 멀리 놓으면 힘이 비슷해져요.`; return; }
    done = true; i++; draw(); sfx.ding(); buzz(); msg.textContent = '배가 반듯하게 떴어요!'; setTimeout(() => { if (!board.isConnected) return; if (i >= R) win(); else next(); }, 1300);
  }
  function hint() { // 균형이 맞는 차례대로 하나를 놓아 준다
    if (done) return;
    for (const [k, c] of [...put]) if (AT.indexOf(all[c].at) !== k) put.delete(k);
    const c = all.findIndex((_, q) => ![...put.values()].includes(q)); if (c < 0) return;
    sel = c; tap(AT.indexOf(all[c].at)); if (!done) msg.textContent = '짐 하나를 놓아 두었어요. 남은 짐을 놓아 봐요.';
  }
  next();
  return { els: [board, count, msg, tray, h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: hint }, '🔎 짐 하나 도움받기'))], stop: () => {} };
}

// ---------- 알맞게 싣기: 배 옆에 그은 선까지만 잠기게 짐을 싣는다 ----------
export function loadline(d, win) {
  const R = d.n || 2, U = 7; let i = 0, goal = 8, list = [], on = new Set(), done = false, was = 0;
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky', role: 'img', 'aria-label': '짐을 싣는 배' }), count = info(), msg = say(), tray = h('div', { class: 'pv-tray', role: 'group', 'aria-label': '부두에 놓인 짐' });
  const sum = () => [...on].reduce((a, k) => a + list[k], 0);
  function draw() {
    const s = sum(), y = Math.min(s, goal + 4) * U - goal * U, L = [...on]; // 배가 내려앉은 만큼
    let x = 92; const top = L.map((k) => { const w = 14 + list[k] * 7, r = `<rect x="${x}" y="62" width="${w}" height="24" rx="3" fill="${CRATE[Math.min(4, list[k])]}" stroke="#3A2A20" stroke-opacity=".45" stroke-width="1.5"/><text x="${x + w / 2}" y="79" text-anchor="middle" font-size="13" font-weight="700" fill="#3A2A20">${list[k]}</text>`; x += w + 3; return r; }).join('');
    // 물 높이 134에 배 옆의 줄이 닿으면 알맞게 실었다
    board.replaceChildren(svgBox(`<g class="bo-sink" style="--from:${was - y}px" transform="translate(0 ${y})"><rect x="40" y="48" width="40" height="38" rx="4" fill="#FFFDF5" stroke="#3A2A20" stroke-opacity=".25"/><rect x="46" y="55" width="10" height="10" rx="2" fill="#8FD0F0"/><rect x="62" y="55" width="10" height="10" rx="2" fill="#8FD0F0"/><rect x="36" y="42" width="48" height="8" rx="3" fill="#F08A3C"/>${top}
      <path d="M26 86H280L254 206H48Z" fill="#D9483B"/><path d="M26 86H280L278 95H28Z" fill="#FFFDF5"/>
      <g stroke="#FFFDF5" stroke-width="2.2">${Array.from({ length: goal + 5 }, (_, k) => k - 4).map((k) => `<path d="M${k ? 222 : 208} ${134 + k * U}h${k ? 12 : 30}"/>`).join('')}</g><g fill="none" stroke="#FFFDF5" stroke-width="4"><circle cx="152" cy="134" r="15"/><path d="M126 134H178"/></g></g><path d="${wave(134)}" fill="#4C9BC9" opacity=".62"/><path d="M-20 134H320" stroke="#EAF7FF" stroke-width="1.5" stroke-dasharray="8 6"/>`));
    was = y; count.textContent = `📦 배에 실은 짐 ${s} · 알맞게 실은 배 ${i}/${R}`;
    tray.replaceChildren(...list.map((w, k) => h('button', { type: 'button', class: 'pv-pick bo-crate', 'aria-pressed': String(on.has(k)), style: `--c:${CRATE[Math.min(4, w)]}`, 'aria-label': `무게 ${w} 짐 ${on.has(k) ? '내리기' : '싣기'}`, onclick: () => flip(k) }, String(w), h('small', {}, on.has(k) ? '실음' : '싣기'))));
  }
  function next() {
    done = false; on = new Set(); was = 0;
    for (;;) { list = mixed([1, 2, 3, 4, 5, 6]).slice(0, 5); const ans = mixed([0, 1, 2, 3, 4]).slice(0, 3).reduce((a, k) => a + list[k], 0); if (ans >= 6 && ans <= 9) { goal = ans; break; } }
    msg.textContent = i ? '새 배가 왔어요. 이번에도 선까지만 잠기게 실어요.' : d.lead || '배 옆 동그라미에 그은 줄이 만재흘수선이에요. 물이 이 줄에 딱 닿을 때까지만 짐을 실을 수 있어요. 눈금 한 칸이 무게 1이에요.'; draw();
  }
  function flip(k) { if (done) return; if (on.has(k)) on.delete(k); else on.add(k); sfx.pop(); buzz(8); draw(); const g = goal - sum(); msg.textContent = g > 0 ? '줄이 아직 물 위에 있어요. 더 실을 수 있어요.' : g < 0 ? '줄이 물속으로 들어갔어요. 너무 무거우니 짐을 내려요.' : '물이 줄에 딱 닿았어요!'; }
  function sail() {
    if (done) return; const g = goal - sum();
    if (g) { sfx.bonk(); buzz(40); msg.textContent = g > 0 ? `눈금을 세어 봐요. 물에서 줄까지 ${g}칸 남았어요.` : '이대로 나가면 위험해요. 파도가 배 위로 넘어올 수 있어요. 짐을 덜어 내요.'; return; }
    done = true; i++; draw(); sfx.toot ? sfx.toot() : sfx.ding(); buzz(); msg.textContent = '알맞게 실었어요. 이제 나가도 안전해요!'; setTimeout(() => { if (!board.isConnected) return; if (i >= R) win(); else next(); }, 1400);
  }
  next();
  return { els: [board, count, msg, tray, h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: sail }, '⚓ 이만큼 싣기'))], stop: () => {} };
}

// ---------- 색 고르기: 배 색과 돛(지붕) 색. win('배-돛') ----------
export function boatpaint(d, win) {
  let [a, b] = boatLook(BOATS[d.item] ? BOATS[d.item].look : '0-0');
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky' });
  const draw = () => board.replaceChildren(svgBox(boatSvg(d.item, `${a}-${b}`)));
  const row = (label, L, get, set) => { const el = h('div', { class: 'row bk-picks pv-cols', role: 'group', 'aria-label': label }); const fill = () => el.replaceChildren(...L.map(([name, c], k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(get() === k), onclick: () => { set(k); sfx.pop(); fill(); draw(); } }, h('i', { class: 'bk-sw', style: `background:${c}` }), name))); fill(); return el; };
  draw();
  return { els: [board, h('p', { class: 'jg-count' }, '배 색'), row('배 색', HULLS.map(([n, c]) => [{ 빨간: '빨강', 파란: '파랑', 노란: '노랑', 하얀: '하양' }[n] || n, c]), () => a, (k) => { a = k; }), h('p', { class: 'jg-count' }, '돛과 지붕 색'), row('돛과 지붕 색', TOPS, () => b, (k) => { b = k; }),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { sfx.ding(); win(`${a}-${b}`); } }, '🌊 물에 띄우기'))], stop: () => {} };
}
