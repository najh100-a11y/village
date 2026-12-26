// 진숲 어린이 마을 — 제빵실 놀이 셋 (2026-12-27): 저울로 재료 재기(weigh), 손으로 빵 빚기(shape), 케이크 꾸미기(deco)
// js/jobstages.js의 놀이 엔진과 같은 꼴이다: (d, win) => { els, stop }. 직업학교 제빵사 수업과 빵집 제빵실에서 쓴다.
// 여기에는 실수 횟수가 없다. 넘치면 덜어 내고, 천천히 해도 된다. 솜씨를 겨루는 것은 오븐(timing)에서 한다.
import { h } from './ui.js';
import { sfx } from './sound.js';
import { PICS, svgBox, cakePic, CREAMS, TOPS, TOP_SPOTS, BREADS } from './baker-data.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const count = (t = '') => h('p', { class: 'jg-count' }, t);
const say = (t = '') => h('p', { class: 'wk-msg', 'aria-live': 'polite' }, t);
const comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

// ---------- 저울: 꾹 눌러 붓고, 넘치면 한 숟갈씩 던다 ----------
export function weigh(d, win) {
  const items = d.items;
  let i = 0, g = 0, pouring = false, lock = false, raf = 0, last = 0, base = 0, tickN = 0;
  const tolOf = (t) => Math.max(2, Math.round(t * 0.06));
  const num = h('b', {}, '0'), goal = h('span', {}), fill = h('i', {}), zone = h('em', {}), needle = h('u', {});
  const bowl = h('div', { class: 'ws-bowl' }, fill);
  const scale = h('div', { class: 'ws', 'aria-hidden': 'true' }, bowl, h('div', { class: 'ws-plate' }), h('div', { class: 'ws-body' }, h('div', { class: 'ws-num' }, num, 'g'), h('div', { class: 'ws-bar' }, zone, needle)));
  const list = h('ol', { class: 'fd-steps ws-list' }, items.map(([n, ic]) => h('li', {}, `${ic} ${n}`)));
  const info = count(), msg = say(d.lead);
  const cur = () => items[i];
  const max = () => cur()[2] * 1.35;
  function paint() {
    const [name, icon, t, col] = cur(), tol = tolOf(t);
    num.textContent = comma(Math.round(g));
    zone.style.left = `${((t - tol) / max()) * 100}%`; zone.style.width = `${((tol * 2) / max()) * 100}%`;
    needle.style.left = `${Math.min(100, (g / max()) * 100)}%`;
    fill.style.height = `${Math.min(88, base + (g / max()) * (86 / items.length + 14))}%`; fill.style.background = col;
    scale.classList.toggle('ok', Math.abs(g - t) <= tol);
    info.textContent = `${icon} ${name} ${comma(t)}g을 담아요`;
    [...list.children].forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'now' : ''; });
  }
  function check() {
    if (lock) return;
    const [name, , t] = cur(), tol = tolOf(t);
    if (g < t - tol) { msg.textContent = g ? `아직 가벼워요. ${comma(Math.max(1, Math.round(t - g)))}g쯤 더 담아요.` : d.lead; return; }
    if (g > t + tol) { sfx.bonk(); buzz(40); msg.textContent = `조금 많아요. '한 숟갈 덜기'로 ${comma(Math.round(g - t))}g쯤 덜어요.`; return; }
    lock = true; sfx.ding(); buzz(); msg.textContent = `${name} ${comma(Math.round(g))}g, 딱 알맞아요!`;
    setTimeout(() => {
      if (!scale.isConnected) return;
      if (i + 1 >= items.length) { win(); return; }
      base = Math.min(60, parseFloat(fill.style.height) - 6); i++; g = 0; lock = false; paint(); msg.textContent = `이번에는 ${cur()[0]}${'예요'}.`.replace(/([가-힣])예요/, (m, c) => ((c.charCodeAt(0) - 0xac00) % 28 ? `${c}이에요` : `${c}예요`));
    }, 750);
  }
  const run = (t) => {
    if (!scale.isConnected) { raf = 0; return; }
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (pouring && !lock) {
      const T = cur()[2], near = g > T * 0.72 ? 0.45 : 1; // 다 되어 가면 천천히 쏟아진다
      g = Math.min(max(), g + dt * (T / 2.3) * near);
      if (++tickN % 9 === 0) sfx.tick();
      paint();
    }
    raf = requestAnimationFrame(run);
  };
  const pour = h('button', { class: 'btn btn-go wk-big jg-holdbtn', type: 'button' }, '꾹 눌러 담기');
  const down = () => { if (!lock) pouring = true; };
  const up = () => { if (!pouring) return; pouring = false; check(); };
  pour.addEventListener('pointerdown', (e) => { e.preventDefault(); down(); try { pour.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } });
  pour.addEventListener('pointerup', up); pour.addEventListener('pointercancel', up);
  pour.addEventListener('contextmenu', (e) => e.preventDefault());
  pour.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); down(); } });
  pour.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); up(); } });
  const spoon = h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { if (lock || g <= 0) return; g = Math.max(0, g - Math.max(1, cur()[2] * 0.05)); sfx.rustle(); paint(); check(); } }, '🥄 한 숟갈 덜기');
  paint(); last = performance.now(); raf = requestAnimationFrame(run);
  return { els: [list, scale, info, msg, h('div', { class: 'row' }, spoon, pour)], stop: () => { if (raf) cancelAnimationFrame(raf); raf = 0; } };
}

// ---------- 빚기: 반죽 위에서 손짓한다 (tap 누르기, swipe 밀기, spin 둥글리기) ----------
export function shape(d, win) {
  const S = d.steps;
  let i = 0, done = 0, lock = false, dn = false, lx = 0, ly = 0, dist = 0, ang = null, sum = 0;
  const board = h('div', { class: 'bake-stage bk-board', role: 'group', 'aria-label': '반죽' });
  const list = h('ol', { class: 'fd-steps' }, S.map((x) => h('li', {}, x.name)));
  const info = count(), msg = say();
  const ACT = { tap: '👆 톡톡 누르기', swipe: '↔️ 옆으로 문지르기', spin: '🔄 빙글빙글 돌리기' };
  const cur = () => S[i];
  function paint(p = done / cur().n) {
    board.replaceChildren(svgBox(PICS[cur().pic](Math.min(1, p))));
    info.textContent = `${ACT[cur().act]} ${Math.min(done, cur().n)}/${cur().n}`;
    [...list.children].forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'now' : ''; });
  }
  const part = (f) => { if (!lock) paint((done + Math.min(0.98, f)) / cur().n); };
  function hit() {
    if (lock) return;
    done++; buzz();
    (cur().act === 'tap' ? sfx.pop : cur().act === 'spin' ? sfx.rustle : sfx.chop)();
    paint();
    board.classList.remove('hit'); void board.offsetWidth; board.classList.add('hit');
    if (done < cur().n) return;
    lock = true; sfx.ding(); dn = false;
    setTimeout(() => {
      if (!board.isConnected) return;
      if (i + 1 >= S.length) { msg.textContent = '잘 빚었어요!'; win(); return; }
      i++; done = 0; dist = 0; sum = 0; ang = null; lock = false; msg.textContent = cur().lead; paint();
    }, 480);
  }
  const at = (e) => { const r = board.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height * 0.6, r.width]; };
  board.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (lock) return;
    [lx, ly] = at(e); dn = true; dist = 0; ang = Math.atan2(ly, lx);
    try { board.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ }
    if (cur().act === 'tap') hit();
  });
  board.addEventListener('pointermove', (e) => {
    if (!dn || lock) return;
    const [x, y, w] = at(e);
    if (cur().act === 'swipe') { dist += Math.abs(x - lx); const need = w * 0.55; if (dist >= need) { dist -= need; hit(); } else part(dist / need); }
    else if (cur().act === 'spin') {
      const a = Math.atan2(y, x);
      if (ang != null && Math.hypot(x, y) > 10) { let k = a - ang; if (k > Math.PI) k -= Math.PI * 2; if (k < -Math.PI) k += Math.PI * 2; sum += Math.abs(k); }
      ang = a;
      if (sum >= Math.PI * 1.8) { sum = 0; hit(); } else part(sum / (Math.PI * 1.8));
    }
    lx = x; ly = y;
  });
  const up = () => { dn = false; };
  board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
  // 자판이나 단추로 하는 아이: 한 번 누르면 손짓 한 번
  const one = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => hit() }, '단추로 한 번 하기');
  msg.textContent = cur().lead; paint();
  return { els: [list, board, info, msg, h('div', { class: 'row' }, one)], stop: () => {} };
}

// ---------- 꾸미기: 크림 색을 골라 바르고, 올릴 것을 골라 하나씩 올린다. win('pink-berry') ----------
export function deco(d, win) {
  const kind = BREADS[d.kind] ? d.kind : 'cake';
  let step = 0, cream = 'white', top = 'berry', k = 0, tops = 0, lock = false, dn = false, lx = 0;
  const board = h('div', { class: 'bake-stage bk-board', role: 'group', 'aria-label': '케이크' });
  const list = h('ol', { class: 'fd-steps' }, ['크림 고르기', '크림 바르기', '올릴 것 고르기', '올리기'].map((t) => h('li', {}, t)));
  const info = count(), msg = say(), box = h('div', { class: 'row bk-picks' });
  const paint = () => { board.replaceChildren(svgBox(cakePic(kind, cream, top, step === 0 ? 1 : k, tops))); [...list.children].forEach((li, n) => { li.className = n < step ? 'done' : n === step ? 'now' : ''; }); };
  const chip = (label, on, run, sw) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(on), onclick: run }, sw ? h('i', { class: 'bk-sw', style: `background:${sw}` }) : null, label);
  function go() {
    paint(); info.textContent = '';
    if (step === 0) {
      msg.textContent = '어떤 크림을 바를까요?';
      box.replaceChildren(...Object.entries(CREAMS).map(([id, [n, c]]) => chip(n, cream === id, () => { cream = id; sfx.pop(); go(); }, c)), h('button', { class: 'btn btn-go', type: 'button', onclick: () => { step = 1; k = 0; go(); } }, '이 크림으로'));
    } else if (step === 1) {
      msg.textContent = '케이크 위를 문질러 크림을 골고루 발라요.';
      box.replaceChildren(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => spread(0.25) }, '단추로 한 번 바르기'));
    } else if (step === 2) {
      msg.textContent = '무엇을 올릴까요?';
      box.replaceChildren(...Object.entries(TOPS).map(([id, [n, ic]]) => chip(`${ic} ${n}`, top === id, () => { top = id; sfx.pop(); tops = 1; go(); })), h('button', { class: 'btn btn-go', type: 'button', onclick: () => { step = 3; tops = 0; go(); } }, '올리러 가기'));
    } else {
      msg.textContent = `${TOPS[top][1]} 케이크를 톡톡 눌러 여섯 개를 올려요.`; info.textContent = `${tops}/6`;
      box.replaceChildren(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: put }, '단추로 하나 올리기'));
    }
  }
  function spread(n) {
    if (step !== 1 || lock) return;
    const was = Math.floor(k * 5); k = Math.min(1, k + n); if (Math.floor(k * 5) !== was) sfx.rustle();
    paint();
    if (k >= 1) { lock = true; dn = false; sfx.ding(); buzz(); setTimeout(() => { lock = false; step = 2; tops = 1; go(); }, 450); }
  }
  function put() {
    if (step !== 3 || lock) return;
    tops++; sfx.pop(); buzz(); paint(); info.textContent = `${tops}/${TOP_SPOTS.length}`;
    if (tops >= TOP_SPOTS.length) { lock = true; sfx.ding(); msg.textContent = '예쁘게 꾸몄어요!'; setTimeout(() => { if (board.isConnected) win(`${cream}-${top}`); }, 800); }
  }
  board.addEventListener('pointerdown', (e) => { e.preventDefault(); dn = true; lx = e.clientX; try { board.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } if (step === 3) put(); });
  board.addEventListener('pointermove', (e) => { if (!dn || step !== 1) return; const m = Math.abs(e.clientX - lx); lx = e.clientX; spread(m / (board.clientWidth * 2.6)); });
  const up = () => { dn = false; };
  board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
  go();
  return { els: [list, board, info, msg, box], stop: () => {} };
}
