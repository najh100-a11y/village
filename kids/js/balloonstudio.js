// 진숲 어린이 마을 — 열기구 놀이 넷 (2026-12-27): 가스통 채우기(gasfill), 바람 넣고 세우기(inflate), 바람 타고 별 모으기(windfly), 무늬 색 고르기(balloonpaint)
// js/jobstages.js의 놀이 엔진과 같은 꼴이다: (d, win) => { els, stop }. 직업학교 정유 기술자 수업과 '열기구' 띄우기에서 쓴다. 실수 횟수는 없다.
import { h } from './ui.js';
import { sfx } from './sound.js';
import { svgBox } from './baker-data.js';
import { BALLOONS, MAINS, SUBS, balloonLook, balloonSvg, envelope, basket, MOUTH } from './balloon-data.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const info = () => h('p', { class: 'jg-count' });
const say = (t = '') => h('p', { class: 'wk-msg', 'aria-live': 'polite' }, t);
const rnd = (n) => Math.floor(Math.random() * n);
// 누르고 있는 동안 켜지는 단추 (손가락, 마우스, 자판)
function holdBtn(text, set) {
  const b = h('button', { class: 'btn btn-go wk-big jg-holdbtn', type: 'button' }, text), on = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } set(true); }, off = () => set(false);
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); set(true); } }); b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); off(); } }); b.addEventListener('blur', off);
  return b;
}
function ticker(f) { let raf = 0, last = 0, dead = false; const go = (t) => { if (dead) return; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; f(dt); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); return () => { dead = true; cancelAnimationFrame(raf); }; }

// ---------- 가스통 채우기: 열 칸 가운데 여덟 칸까지만 채운다 ----------
export function gasfill(d, win) {
  const N = d.n || 3; let i = 0, lv = 0, on = false, lock = false, T = 0; const done = [];
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky', role: 'img', 'aria-label': '프로판을 채우는 가스통' }), count = info(), msg = say(d.lead || '원유를 나눌 때 나온 프로판을 가스통에 담아요. 프로판은 따뜻해지면 부피가 늘어나요. 그래서 열 칸 가운데 여덟 칸까지만 채워요.');
  const Y = (k) => 150 - k * 11.4;
  function draw() {
    const top = Y(lv * 10), w = Math.sin(T * 6) * 1.5;
    board.replaceChildren(svgBox(`<path d="M206 34H150v14" fill="none" stroke="#8A939E" stroke-width="7"/><circle cx="214" cy="34" r="13" fill="${on ? '#4FA765' : '#D9483B'}"/><path d="${on ? 'M214 24v20' : 'M204 34h20'}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <rect x="104" y="30" width="92" height="126" rx="22" fill="#F4F6F8" stroke="#8A939E" stroke-width="4"/><clipPath id="blTank"><rect x="107" y="33" width="86" height="120" rx="19"/></clipPath><g clip-path="url(#blTank)"><path d="M100 ${top + w}q12-5 25 0t25 0 25 0 25 0v160H100Z" fill="#6FC3E8"/>${on ? `<path d="M150 40V${top}" stroke="#6FC3E8" stroke-width="7"/>` : ''}<rect x="104" y="${Y(8.35)}" width="92" height="${Y(7.4) - Y(8.35)}" fill="#4FA765" opacity=".35"/></g>
      <path d="M104 ${Y(8)}H196" stroke="#2F7D46" stroke-width="3" stroke-dasharray="7 4"/><g fill="#5B6470" font-size="11" text-anchor="end">${[2, 4, 6, 8, 10].map((k) => `<text x="98" y="${Y(k) + 4}" ${k === 8 ? 'fill="#2F7D46" font-weight="700" font-size="14"' : ''}>${k}</text>`).join('')}</g><rect x="116" y="154" width="68" height="9" rx="3" fill="#8A939E"/>
      ${done.map((_, k) => `<g transform="translate(${36 + (k % 2) * 30} ${116 + Math.floor(k / 2) * 34})"><rect x="-11" y="-15" width="22" height="28" rx="7" fill="#F4F6F8" stroke="#8A939E" stroke-width="2"/><rect x="-8" y="-6" width="16" height="16" rx="4" fill="#6FC3E8"/></g>`).join('')}`));
    count.textContent = `🛢️ 채운 가스통 ${i}/${N}`;
  }
  const set = (v) => { if (lock || v === on) return; on = v; if (on) { sfx.tick(); return; } check(); };
  function check() {
    const k = lv * 10; draw(); if (k < 0.3) return;
    if (k < 7.4) { msg.textContent = `아직 ${Math.floor(k)}칸쯤이에요. 조금 더 눌러 여덟 칸까지 채워요.`; return; }
    if (k > 8.35) { sfx.bonk(); buzz(40); lock = true; msg.textContent = '너무 많이 담았어요. 부피가 늘어날 자리가 없으면 위험해요. 덜어 내고 다시 해요.'; setTimeout(() => { if (!board.isConnected) return; lv = 0.35; lock = false; draw(); }, 1500); return; }
    lock = true; i++; done.push(1); sfx.ding(); buzz(); msg.textContent = i >= N ? '가스통을 다 채웠어요!' : '딱 여덟 칸이에요! 다음 통도 채워요.'; draw(); setTimeout(() => { if (!board.isConnected) return; if (i >= N) { win(); return; } lv = 0; lock = false; draw(); }, 1000);
  }
  const btn = holdBtn('🔵 꾹 눌러 채우기', set);
  const stop = ticker((dt) => { T += dt; if (!on) return; lv += dt * (0.26 + i * 0.05); if (lv >= 1) { lv = 1; on = false; check(); } draw(); });
  draw();
  return { els: [board, count, msg, h('div', { class: 'row' }, btn)], stop };
}

// ---------- 바람 넣고 세우기: 찬 바람을 넷 중 셋만큼 채운 뒤, 버너를 짧게 켰다 쉬었다 하며 세운다 ----------
export function inflate(d, win) {
  const item = BALLOONS[d.item] ? d.item : 'stripe', look = BALLOONS[item].look, N = d.n || 6; let air = 0, on = false, up = 0, show = 0, phase = 0, rest = 0, fire = 0, T = 0, end = false;
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky', role: 'img', 'aria-label': '땅에 눕힌 열기구' }), count = info(), msg = say(d.lead || '풍선을 땅에 눕히고 송풍기로 찬 바람을 넣어요. 넷 중 셋만큼 부풀면 멈춰요.'), box = h('div', { class: 'row' });
  const R = 40;
  function draw() {
    const k = phase ? 1 : 0.14 + air * 0.86, ang = 90 * (1 - show), wob = Math.sin(T * 5) * (on ? 0.02 : 0.008), mx = 98 + show * 54, my = (150 - R * k) * (1 - show) + 126 * show; // 입구를 축으로 일으킨다
    board.replaceChildren(svgBox(`<path d="M-20 152H320V200H-20Z" fill="#A9D08E"/>${phase ? '' : `<g transform="translate(36 128)"><path d="M0 14v12M-12 26H12" stroke="#5B6470" stroke-width="6" stroke-linecap="round"/><circle r="19" fill="#F4F6F8" stroke="#5B6470" stroke-width="4"/><g transform="rotate(${on ? T * 900 : 0})"><path d="M0 0L-4-15H4ZM0 0L13 9 9 14ZM0 0L-13 9-9 14Z" fill="#EE8A3C"/></g>${on ? '<path d="M25-8h14M27 0h18M25 8h14" stroke="#7FB8E8" stroke-width="3" stroke-linecap="round"/>' : ''}</g>`}
      <g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${ang.toFixed(1)})">${basket(0, 0, R, fire > 0 ? 1.4 : 0)}<g transform="scale(${(k + wob).toFixed(3)} 1)">${envelope(item, look, 0, MOUTH[1] * R, R)}</g></g>
      ${phase ? '' : `<g transform="translate(262 44)"><circle r="26" fill="#FFFDF5" stroke="#8A939E" stroke-width="3"/>${air > 0.01 ? `<path d="M0 0V-23A23 23 0 ${air > 0.5 ? 1 : 0} 1 ${(Math.sin(Math.min(0.999, air) * Math.PI * 2) * 23).toFixed(1)} ${(-Math.cos(Math.min(0.999, air) * Math.PI * 2) * 23).toFixed(1)}Z" fill="${air > 0.81 ? '#EF6461' : air > 0.69 ? '#4FA765' : '#7FB8E8'}"/>` : ''}<path d="M0-23V23M-23 0H23" stroke="#3A2A20" stroke-opacity=".35" stroke-width="1.5"/><path d="M0 0H-24" stroke="#2F7D46" stroke-width="4"/></g>`}`));
    count.textContent = phase ? `🔥 버너 ${up}/${N}번` : '🌬️ 넷 중 셋까지';
  }
  const set = (v) => { if (phase || v === on) return; on = v; if (on) { sfx.whoosh(); return; } stopFan(); };
  function stopFan() {
    if (air < 0.05) return;
    if (air < 0.69) { msg.textContent = '아직 납작해요. 초록 줄까지 바람을 더 넣어요.'; return; }
    if (air > 0.81) { sfx.bonk(); air = 0.55; msg.textContent = '찬 바람을 너무 많이 넣었어요. 뜨거운 공기가 들어갈 자리를 남겨 둬요. 조금 빼 두었으니 다시 맞춰요.'; draw(); return; }
    phase = 1; air = 1; sfx.ding(); msg.textContent = '넷 중 셋만큼 찼어요! 이제 버너로 공기를 데워요. 짧게 켜고, 불이 꺼지면 조금 쉬었다가 다시 켜요.'; box.replaceChildren(burn); draw();
  }
  const burn = h('button', { class: 'btn btn-go wk-big', type: 'button', onclick: () => {
    if (end) return;
    if (rest > 0) { sfx.tick(); msg.textContent = '아직 쉬는 시간이에요. 천이 뜨거워지지 않게 잠깐 기다려요.'; return; }
    fire = 0.45; rest = 1.1; up++; sfx.whoosh(); buzz(30); msg.textContent = up >= N ? '우뚝! 데운 공기가 찬 공기보다 가벼워서 풍선이 떠올라요.' : up === Math.ceil(N / 2) ? '풍선이 일어서기 시작해요. 쉬었다가 또 켜요.' : '화르륵! 이제 조금 쉬어요.';
    if (up >= N) { end = true; sfx.ding(); setTimeout(() => { if (board.isConnected) win(); }, 1900); }
  } }, '🔥 버너 켜기');
  box.append(holdBtn('🌬️ 꾹 눌러 바람 넣기', set));
  const stop = ticker((dt) => { T += dt; if (on) { air = Math.min(1, air + dt * 0.24); if (air >= 1) { on = false; stopFan(); } } if (phase) { rest = Math.max(0, rest - dt); fire = Math.max(0, fire - dt); show += (up / N - show) * Math.min(1, dt * 2.6); burn.classList.toggle('bl-rest', rest > 0); } if (on || phase || T < 0.2) draw(); });
  draw();
  return { els: [board, count, msg, box], stop };
}

// ---------- 바람 타고 별 모으기: 높이마다 바람 방향이 다르다. 불을 켜면 오르고 끄면 내려온다 ----------
const LAYER = [{ y0: 0, y1: 58, v: -26 }, { y0: 58, y1: 112, v: 26 }, { y0: 112, y1: 170, v: -13 }];
export function windfly(d, win) {
  const item = BALLOONS[d.item] ? d.item : 'stripe', look = d.look || BALLOONS[item].look, N = d.n || 5; let x = 150, y = 138, vy = 0, on = false, got = 0, T = 0, wait = 0, end = false, star = null, puff = 0;
  const board = h('div', { class: 'bake-stage bk-board bl-sky', role: 'img', 'aria-label': '하늘. 위와 아래는 바람이 왼쪽으로, 가운데는 오른쪽으로 분다' }), count = info(), msg = say(d.lead || '불을 켜면 떠오르고 끄면 천천히 내려와요. 화살표를 보고 별이 있는 쪽으로 부는 바람을 찾아 올라타요.');
  board.append(svgBox(`<g>${LAYER.map((L, k) => `<rect x="-20" y="${L.y0}" width="340" height="${L.y1 - L.y0}" fill="${['#A9D8F2', '#C4E6F7', '#DDF2FB'][k]}"/>`).join('')}</g><path d="M-20 170q90-14 170-6t170-4v40H-20Z" fill="#A9D08E"/><g class="bl-wind"></g><g class="bl-star"></g><g class="bl-me"></g>`));
  const windG = board.querySelector('.bl-wind'), starG = board.querySelector('.bl-star'), meG = board.querySelector('.bl-me'), pic = `${basket(0, 0, 17, 0)}${envelope(item, look, 0, MOUTH[1] * 17, 17)}`, cy = MOUTH[1] * 17; // 풍선 가운데까지
  const layer = (q) => LAYER.find((L) => q < L.y1) || LAYER[2];
  function next() { let q; do { const k = got === 0 ? 1 : rnd(3); q = { x: 34 + rnd(232), y: [34, 84, 128][k] + rnd(12) - 6, k }; } while (Math.hypot(q.x - x, q.y - (y + cy)) < 74 || (star && star.k === q.k && N > 3)); star = { ...q, t: 0 }; }
  function draw() {
    windG.innerHTML = LAYER.map((L, k) => rnd2(k).map(([a, b]) => { const s = Math.sign(L.v), px = ((((a + T * L.v) % 340) + 340) % 340) - 20, py = L.y0 + b * (L.y1 - L.y0); return `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${s} 1)" stroke="#fff" stroke-width="${k === 2 ? 2.5 : 3.5}" fill="none" stroke-linecap="round" opacity=".95"><path d="M-${k === 2 ? 12 : 18} 0H8M2-5L8 0 2 5"/></g>`; }).join('')).join('');
    if (star) starG.innerHTML = `<g transform="translate(${star.x.toFixed(1)} ${(star.y + Math.sin(T * 3) * 2).toFixed(1)}) scale(${(1 + Math.sin(T * 4) * 0.07).toFixed(2)})"><circle r="17" fill="#FFE98A" opacity=".5"/><path d="M0-13L3.8-4.6 13-4 6 2.2 8.2 11.5 0 6.5-8.2 11.5-6 2.2-13-4-3.8-4.6Z" fill="#F7B93C" stroke="#fff" stroke-width="1.5"/></g>`; else starG.innerHTML = '';
    meG.innerHTML = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-layer(y + cy).v * 0.12).toFixed(1)})">${pic}${on ? `<path d="M-3.5 1q-5-9 3.5-${14 + (T * 40) % 5}q8 6 3.5 ${14 + (T * 40) % 5}Z" fill="#FF9F3F"/>` : ''}</g>`;
    count.textContent = `⭐ 모은 별 ${got}/${N}`;
  }
  const W2 = LAYER.map((_, k) => Array.from({ length: 4 }, (_u, i) => [i * 85 + k * 30, 0.25 + ((i * 2 + k) % 3) * 0.26])), rnd2 = (k) => W2[k];
  const set = (v) => { if (end || v === on) return; on = v; if (on && T - puff > 0.4) { puff = T; sfx.whoosh(); } };
  const stop = ticker((dt) => {
    T += dt; const L = layer(y + cy);
    if (!end) {
      vy += ((on ? -46 : 30) - vy) * Math.min(1, dt * 1.7); y += vy * dt; if (y > 150) { y = 150; vy = 0; } if (y < 62) { y = 62; vy = Math.max(0, vy); } // 땅과 하늘 끝
      const mv = y > 148 ? 0 : L.v; x += mv * dt * (d.easy ? 1 : 1.2); if (x < 18) x = 18; if (x > 282) x = 282;
      if (star) {
        star.t += dt; if (star.t > 14) { star.x += Math.sign(x - star.x) * dt * 9; star.y += Math.sign(y + cy - star.y) * dt * 4; if (star.t < 14.1) msg.textContent = '별이 바람을 타고 조금씩 다가와요.'; } // 오래 못 잡으면 별이 다가온다
        if (Math.hypot(star.x - x, star.y - (y + cy)) < 27 || Math.hypot(star.x - x, star.y - y) < 20) { got++; sfx.gem ? sfx.gem() : sfx.ding(); buzz(); star = got < N ? star : null; if (got < N) { msg.textContent = got === 1 ? '별을 땄어요! 다음 별은 어느 바람을 타야 할까요?' : `별 ${got}개를 모았어요!`; next(); } else { end = true; on = false; sfx.success(); msg.textContent = '별을 다 모았어요! 이제 천천히 내려가요.'; btn.hidden = true; } }
      }
    } else { y += (150 - y) * Math.min(1, dt * 1.3); wait += dt; if (wait > 2 && wait < 90) { wait = 100; if (board.isConnected) win(d.look); } }
    draw();
  });
  board.addEventListener('pointerdown', (e) => { e.preventDefault(); try { board.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } set(true); }); board.addEventListener('pointerup', () => set(false)); board.addEventListener('pointercancel', () => set(false));
  const btn = holdBtn('🔥 꾹 눌러 불 켜기', set); next(); draw();
  return { els: [board, count, msg, h('div', { class: 'row' }, btn)], stop };
}

// ---------- 무늬 색 고르기: 바탕색과 무늬색. win('바탕-무늬') ----------
export function balloonpaint(d, win) {
  const item = BALLOONS[d.item] ? d.item : 'stripe', rain = item === 'rainbow'; let [a, b] = balloonLook(BALLOONS[item].look);
  const board = h('div', { class: 'bake-stage bk-board wd-board wd-sky bl-big' });
  const draw = () => board.replaceChildren(svgBox(balloonSvg(item, `${a}-${b}`)));
  const row = (label, L, get, put) => { const el = h('div', { class: 'row bk-picks pv-cols', role: 'group', 'aria-label': label }); const fill = () => el.replaceChildren(...L.map(([name, c], k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(get() === k), onclick: () => { put(k); sfx.pop(); fill(); draw(); } }, h('i', { class: 'bk-sw', style: `background:${c}` }), name))); fill(); return el; };
  draw();
  return { els: [board, h('p', { class: 'jg-count' }, rain ? '꼭대기와 아래쪽 색' : '바탕색'), row('바탕색', MAINS.map(([n, c]) => [{ 빨간: '빨강', 노란: '노랑', 파란: '파랑' }[n] || n, c]), () => a, (k) => { a = k; }), ...(rain ? [] : [h('p', { class: 'jg-count' }, '무늬 색'), row('무늬 색', SUBS, () => b, (k) => { b = k; })]),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { sfx.ding(); win(`${a}-${b}`); } }, '🎈 이대로 띄우기'))], stop: () => {} };
}
