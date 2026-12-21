// 진숲 어린이 마을 — 진숲 체육관 운동 다섯 가지 (2026-12-22)
// 러닝머신(빠르기 고르기), 역기(단추를 눌러 들어 올리기), 아령(왼팔·오른팔 번갈아), 오래 매달리기(손힘이 떨어지기 전에 꽉 잡기), 권투 연습(30초 동안 나온 손으로 치기).
// 줄넘기처럼 말씀 활동을 하지 않아도 할 수 있고, 열매는 주지 않는다. 내 최고 기록은 이 기기에만 남는다(서버를 쓰지 않는다).
import * as THREE from './three.module.min.js';
import { h, confetti } from './ui.js';
import { sfx } from './sound.js';
import { SEATS, GYM_KINDS, relax } from './gymisle.js';
import { GYM } from './isles.js';

const TIP = '진짜 역기와 아령은 꼭 어른과 함께 들어요.';
export const HANG = { drain: 0.13, more: 0.0075, grab: 0.1 }; // 손힘: 1초에 줄어드는 양, 버틸수록 더 줄어드는 양, 한 번 꽉 잡을 때 차는 양
export const BOX_SEC = 30;

export function createGym({ v, ui, begin, stopAll, portrait, live, onCelebrate, toast, myId }) {
  const key = () => `kv.gym.${myId() || 'me'}`;
  const read = () => { try { return JSON.parse(localStorage.getItem(key()) || '{}') || {}; } catch (e) { return {}; } };
  // 최고 기록이면 true
  function record(k, n) {
    const all = read();
    if (!(n > (all[k] || 0))) return false;
    all[k] = n;
    try { localStorage.setItem(key(), JSON.stringify(all)); } catch (e) { /* 기록만 남지 않는다 */ }
    return true;
  }

  function open(id) {
    const kind = Object.keys(GYM_KINDS).find((k) => GYM_KINDS[k].id === id);
    if (!kind || !v.gym || !v.player) return;
    const seat = v.gym.freeSeat(kind);
    if (!seat) { toast('친구가 쓰고 있어요. 다른 운동을 먼저 해 볼까요?', 2600); return; }
    stopAll();
    const K = GYM_KINDS[kind], pl = v.player, st = { ph: 0, v: 0, k: 0, a: 0, b: 0, p: [0, 0], sway: 0, drop: 0 };
    pl.drop();
    v.placePlayer(seat.wx, seat.wz, seat.rot, v.gym.rootY(seat.i, st));
    const far = portrait() ? 1.5 : 1.3, P = new THREE.Vector3(seat.wx + (kind === 'box' ? 0.45 : 0), 1.25, seat.wz);
    const game = { cam: { look: P, pos: P.clone().add(new THREE.Vector3((kind === 'box' ? 0.6 : 1.7) * far, 1.35 * far, 6.0 * far)) }, camSpeed: 3, cover: { top: 120, bottom: 200 } };
    let play = null; // 운동마다 { update(dt), key(code), stop() }
    game.update = (dt) => { if (play) play.update(dt); pl.root.position.y = v.gym.rootY(seat.i, st); };
    const kd = (e) => { if (e.repeat) return; const c = e.code; if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(c)) { e.preventDefault(); if (play && play.key) play.key(c); } };
    game.stop = () => {
      window.removeEventListener('keydown', kd);
      document.body.classList.remove('gym-on');
      if (play && play.stop) play.stop();
      pl.pose = null; relax(pl);
      v.placePlayer(seat.wx + (kind === 'box' ? -0.2 : 0), GYM.z + 1.75, 0, 0);
    };
    begin('gym', K.name, game, [], seat.i);
    document.body.classList.add('gym-on');
    pl.pose = (av, dt) => v.gym.pose(seat.i, av, st, dt);
    window.addEventListener('keydown', kd);
    ui.setMain('', { hidden: true, onClick: null });
    play = { run, bar, dumb, hang, box }[kind](st, game);
  }

  // 화면 아래 판: 큰 수와 단추들
  function board(unit, best) {
    const n = h('b', { class: 'jr-count' }, '0'), sub = h('span', { class: 'jr-sub' }, best || '');
    const btns = h('div', { class: 'gym-btns' });
    const extra = h('div', { class: 'gym-extra' });
    ui.setPanel(h('div', { class: 'jr-panel gym-panel' }, extra, h('div', { class: 'jr-num' }, n, h('span', { class: 'jr-unit' }, unit), sub)), btns);
    return {
      set(t, bump = false) { if (n.textContent === String(t)) return; n.textContent = String(t); if (bump) { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); } },
      sub(t) { sub.textContent = t; }, extra, btns,
    };
  }
  // 누르는 순간 움직이는 큰 단추
  const press = (label, fn, cls = '') => { const b = h('button', { class: `gym-btn ${cls}`, type: 'button', 'data-quiet': '' }, label); b.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); }); b.addEventListener('click', (e) => { if (e.detail === 0) fn(); }); return b; };
  const cheer = (big, small) => { ui.banner(big, small, 2200); confetti(); onCelebrate(); };

  // ---------- 러닝머신 ----------
  function run(st) {
    let dist = 0, step = 0, mark = 100;
    const best = read().run || 0, B = board('m', best ? `가장 멀리 ${best}m` : '');
    const names = ['멈춤', '걷기', '달리기', '빨리'], bs = names.map((t, i) => press(t, () => set(i)));
    const set = (i) => { st.v = i; bs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); if (i) sfx.tick(); ui.say(i ? '비가 와도 괜찮아요. 내 빠르기로 달려요!' : '빠르기를 골라요.'); };
    B.btns.replaceChildren(...bs);
    set(1);
    return {
      update(dt) {
        const sp = [0, 1.4, 2.8, 4.2][st.v];
        dist += sp * dt; st.ph += dt * [0, 7, 11.5, 15][st.v];
        const k = Math.floor(st.ph / Math.PI);
        if (st.v && k !== step) { step = k; sfx.step('', st.v > 1); }
        B.set(Math.floor(dist));
        if (dist >= mark) { ui.banner(`${mark}m!`, '잘 달리고 있어요', 1300); sfx.ding(); mark += 100; }
      },
      stop() { record('run', Math.floor(dist)); },
      key(c) { if (c === 'ArrowUp' || c === 'ArrowRight' || c === 'Space') set(Math.min(3, st.v + 1)); else set(Math.max(0, st.v - 1)); },
    };
  }

  // ---------- 역기: 누를 때마다 조금씩 올라가고, 머리 위까지 들면 한 번 ----------
  function bar(st) {
    let n = 0, want = 0, hold = 0;
    const best = read().bar || 0, B = board('번', best ? `가장 많이 ${best}번` : '');
    const up = () => { if (hold > 0) return; want = Math.min(1, want + 0.2); sfx.clack(); };
    B.btns.replaceChildren(press('으쌰!', up, 'big'));
    ui.say(`단추를 잇달아 눌러 머리 위까지 들어 올려요. ${TIP}`);
    return {
      update(dt) {
        if (hold > 0) { hold -= dt; st.shake = 0; if (hold <= 0) want = 0; } else { want = Math.max(0, want - dt * 0.32); st.shake = want > 0.1 ? 1 : 0; }
        st.k += (want - st.k) * Math.min(1, dt * (hold > 0 ? 10 : want === 0 ? 5 : 9));
        if (hold <= 0 && st.k > 0.94) { hold = 0.7; want = 1; n++; B.set(n, true); sfx.success(); if (record('bar', n)) B.sub(`가장 많이 ${n}번`); if (n % 5 === 0) cheer(`${n}번!`, '힘이 세졌어요'); }
      },
      key: up,
    };
  }

  // ---------- 아령: 왼팔과 오른팔을 번갈아 ----------
  function dumb(st) {
    let n = 0, next = 0, t = [0, 0];
    const best = read().dumb || 0, B = board('번', best ? `가장 많이 ${best}번` : '');
    const bs = [press('⬅ 왼팔', () => lift(0)), press('오른팔 ➡', () => lift(1))];
    // 거울을 보듯 화면 왼쪽에 보이는 팔(arms[0])이 '왼팔' 단추다
    const lift = (q) => {
      if (q !== next) { sfx.whoosh(); ui.say(`이번에는 ${next ? '오른팔' : '왼팔'} 차례예요!`); return; }
      if (t[1 - q] > 0.45) return; // 너무 빨리 바꾸지 않게
      t[q] = 0.62; next = 1 - q; n++; B.set(n, true); sfx.pop();
      bs.forEach((b, i) => b.classList.toggle('now', i === next));
      if (record('dumb', n)) B.sub(`가장 많이 ${n}번`);
      if (n % 20 === 0) cheer(`${n}번!`, '팔이 튼튼해졌어요');
    };
    B.btns.replaceChildren(...bs); bs[0].classList.add('now');
    ui.say(`왼팔, 오른팔을 번갈아 들어요. ${TIP}`);
    return {
      update(dt) { t = t.map((x) => Math.max(0, x - dt)); const s = (x) => Math.sin((1 - x / 0.62) * Math.PI) * (x > 0 ? 1 : 0); st.a = s(t[0]); st.b = s(t[1]); },
      key(c) { if (c === 'ArrowLeft') lift(0); else if (c === 'ArrowRight') lift(1); else lift(next); },
    };
  }

  // ---------- 오래 매달리기 ----------
  function hang(st) {
    let grip = 1, t = 0, on = false, mark = 10;
    const B = board('초', read().hang ? `가장 오래 ${read().hang}초` : '');
    const fill = h('i', {}), meter = h('div', { class: 'gym-grip', role: 'img', 'aria-label': '손힘' }, fill);
    B.extra.replaceChildren(h('span', {}, '손힘'), meter);
    const start = () => { grip = 1; t = 0; on = true; mark = 10; st.drop = 0; st.sway = 0.4; B.set(0); B.btns.replaceChildren(press('꽉 잡기!', grab, 'big')); ui.say('손힘이 다 떨어지기 전에 꽉 잡아요. 오래 버틸수록 더 빨리 빠져요!'); };
    const grab = () => { if (!on) return; grip = Math.min(1, grip + HANG.grab); sfx.tick(); };
    start();
    return {
      update(dt) {
        if (on) {
          t += dt; grip -= (HANG.drain + HANG.more * t) * dt; st.sway = 0.4 + (1 - grip) * 1.4;
          B.set(Math.floor(t));
          if (t >= mark) { ui.banner(`${mark}초!`, '잘 버티고 있어요', 1000); sfx.ding(); mark += 10; }
          if (grip <= 0) {
            on = false; grip = 0; sfx.land();
            const s = Math.floor(t), nb = s > 0 && record('hang', s);
            if (nb) { cheer(`${s}초 매달렸어요!`, '내 최고 기록이에요!'); B.sub(`가장 오래 ${s}초`); } else ui.banner(`${s}초 매달렸어요!`, '잘했어요', 2200);
            ui.say('손을 털고 한 번 더 해 볼까요?');
            B.btns.replaceChildren(press('다시 하기', start, 'big'));
          }
        } else st.drop = Math.min(1, st.drop + dt * 4);
        fill.style.width = `${Math.round(grip * 100)}%`; fill.classList.toggle('low', grip < 0.35);
      },
      key() { if (on) grab(); },
    };
  }

  // ---------- 권투 연습: 나온 손으로 샌드백 치기 ----------
  function box(st) {
    let left = 0, n = 0, combo = 0, want = 0, punch = [0, 0];
    const B = board('번', read().box ? `가장 많이 ${read().box}번` : '');
    const cue = h('b', { class: 'gym-cue' }, '준비');
    B.extra.replaceChildren(cue);
    const bs = [press('⬅ 왼손', () => hit(0)), press('오른손 ➡', () => hit(1))];
    const ask = () => { want = Math.random() < 0.5 ? 0 : 1; cue.textContent = want ? '오른손!' : '왼손!'; cue.dataset.s = want; bs.forEach((b, i) => b.classList.toggle('now', i === want)); };
    const start = () => { left = BOX_SEC; n = 0; combo = 0; B.set(0); B.btns.replaceChildren(...bs); ask(); ui.say('나온 손으로 샌드백을 쳐요. 30초 동안 몇 번 칠까요?'); };
    const hit = (q) => {
      if (left <= 0) return;
      punch[q] = 1;
      if (q !== want) { combo = 0; sfx.whoosh(); B.sub(`남은 시간 ${Math.ceil(left)}초`); return; }
      n++; combo++; B.set(n, true); v.gym.hitBag(1); sfx.bonk();
      if (combo % 10 === 0) ui.banner(`${combo}번 잇달아!`, '박자가 딱 맞아요', 900);
      ask();
    };
    B.btns.replaceChildren(press('시작!', start, 'big'));
    ui.say('샌드백으로 하는 운동이에요. 사람은 때리지 않아요!');
    return {
      update(dt) {
        punch = punch.map((x) => Math.max(0, x - dt * 5)); st.p = punch.map((x) => Math.sin(Math.min(1, x) * Math.PI * 0.5));
        if (left > 0) {
          left -= dt; B.sub(`남은 시간 ${Math.max(0, Math.ceil(left))}초`);
          if (left <= 0) {
            left = 0; cue.textContent = '끝!';
            const nb = n > 0 && record('box', n);
            if (nb) cheer(`${n}번 쳤어요!`, '내 최고 기록이에요!'); else ui.banner(`${n}번 쳤어요!`, '잘했어요', 2200);
            B.sub(`가장 많이 ${read().box || 0}번`);
            B.btns.replaceChildren(press('다시 하기', start, 'big'));
          }
        }
      },
      key(c) { if (left <= 0) { if (c === 'Space') start(); } else if (c === 'ArrowLeft') hit(0); else if (c === 'ArrowRight') hit(1); },
    };
  }
  return { open };
}
