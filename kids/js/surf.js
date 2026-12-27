// 진숲 어린이 마을 — 파도타기 놀이 (2026-12-27)
// 목사님: "진숲어린이마을에 파도타기, 서핑을 구현하면 좋겠네. 서핑보드를 살 수도 있고, 아무튼 파도타기를 실감나게 구현할 수 있으면 좋겠다."
// 차례는 진짜 파도타기를 따른다: 파도가 부서지는 곳 바깥에 앉아 기다린다 → 물가를 보고 엎드려 젓는다 → 파도가 밀어 주면 일어선다
// → 부서지는 물마루 바로 앞의 가파른 앞면을 비스듬히 달린다 → 물마루를 넘어 나온다. (자료는 README '진숲 서핑 해변')
// 물에 빠져도 다치지 않고 점수만 매긴다. 파도는 시계로 셈하므로(js/surf-data.js) 함께 타는 친구도 같은 파도를 본다.
import * as THREE from './three.module.min.js';
import { h } from './ui.js';
import { sfx, setSurfAmb } from './sound.js';
import { WAVE, BOARDS, BOARD_IDS, BOARD_COLORS, DECKS, TRICKS, SURF_Y, SURF_X, SHORE_Z, toW, wavesAt, waveOf, crestD } from './surf-data.js';
import { look, newRide, rideStep, scoreOf, takeoff, pull, NEED, LEAK, PADDLE, CATCH_S } from './surfride.js';
import { createSurfSea } from './surfwave.js';
import { makeRig, makeSpray, makeWake, seaAt, POSE_IDS } from './surfrig.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const narrow = () => (window.innerWidth || 1000) < 700;
const SIT_D = 93; // 파도를 기다리는 자리 (물가에서). 가장 큰 파도가 부서지는 곳(82)보다 바깥
const ENDS = {
  kick: ['멋지게 나왔어요!', '파도를 넘어 스스로 끝냈어요.'], beach: ['물가까지 왔어요!', '파도를 끝까지 탔어요.'], foam: ['하얀 거품을 타고 왔어요', '다음에는 부서지는 물마루보다 조금 앞에서 달려 봐요.'],
  sink: ['보드가 멈췄어요', '파도 앞면에서 멀어지면 느려져요. 하얀 물마루 가까이에서 달려요.'], lip: ['풍덩!', '떨어지는 물마루에 맞았어요.'], close: ['풍덩!', '통이 닫히기 전에 나와야 해요.'], white: ['풍덩!', '거품이 발밑을 휩쓸었어요.'],
};

export function createSurf({ v, ui, begin, stopAll, setActivity, sendNet }) {
  const scene = v.scene;
  let SEA = null, spray = null, S = null;
  const now = () => Date.now() / 1000;
  const keys = new Set(), stick = { x: 0, y: 0, id: null };
  let btnDown = false;
  if (window.kvDemo) { window.kvSurf = () => S; window.kvSurfSea = () => SEA; }

  // ---------- 바다 ----------
  // 파도는 서핑 해변 가까이에 있거나(놀러 온 아이도 본다) 타는 동안에만 그린다
  function sea(on) {
    if (on && !SEA) { SEA = createSurfSea(scene, { quality: narrow() ? 0.8 : 1 }); spray = makeSpray(scene, narrow() ? 170 : 260); }
    if (SEA) SEA.root.visible = !!on;
    if (spray && !on) spray.clear();
  }
  // 부서지는 자리에서 튀는 물보라 (가까운 파도만)
  let mist = 0;
  function seaSpray(dt, t, at) {
    mist += dt * (narrow() ? 26 : 44);
    const list = wavesAt(t).filter((w) => t > w.tb && crestD(w, t) > 14);
    while (mist > 1) {
      mist -= 1;
      if (!list.length) continue;
      const w = list[(Math.random() * list.length) | 0], dir = Math.random() < 0.5 ? -1 : 1, r = (t - w.tb) * WAVE.VP - (0.5 + Math.random() * 1.6) * WAVE.VP;
      if (r < 0) continue;
      const x = w.xp + dir * r, L = look(w, x, 1.35 * w.h, t);
      if (Math.abs(x) > 95 || Math.hypot(x + SURF_X - at.x, SHORE_Z - L.d - at.z) > 60) continue;
      const q = toW(x, L.d - (0.9 + Math.random() * 0.9) * w.h);
      spray.add(q.x, SURF_Y + 0.35 * w.h, q.z, (Math.random() - 0.5) * 2.4, 1.6 + Math.random() * 1.7 * Math.sqrt(w.h), 1.5 + Math.random() * 2.5, 0.05 + Math.random() * 0.1 * Math.sqrt(w.h), 0.9);
    }
  }

  // ---------- 화면 ----------
  let hud = null;
  function buildHud() {
    const extra = h('span', { class: 'fl-extra sf-extra' }), waves = h('div', { class: 'sf-waves', role: 'group', 'aria-label': '다가오는 파도' });
    const bar = h('i', {}), need = h('i', { class: 'sf-need' }), power = h('div', { class: 'sf-power', hidden: true }, h('small', {}, '젓는 힘'), h('span', { class: 'sf-bar' }, bar, need));
    const dot = h('i', {}), pocket = h('div', { class: 'sf-pocket', hidden: true, 'aria-hidden': 'true' }, h('small', {}, '거품'), h('span', { class: 'sf-line' }, h('u', {}), dot), h('small', {}, '잔잔'));
    const time = h('b', {}, '0'), speed = h('b', {}, '0'), tr = h('b', {}, '0');
    const stat = (k, el, u) => h('span', { class: 'rc-stat' }, h('small', {}, k), el, u ? h('small', { class: 'fl-u' }, u) : null);
    const stats = h('div', { class: 'rc-stats', hidden: true }, stat('시간', time, '초'), stat('빠르기', speed, 'km/h'), stat('기술', tr, '번'));
    ui.setPanel(h('div', { class: 'rc-panel fl-panel sf-panel' }, waves, power, stats, pocket, extra));
    const knob = h('i', { class: 'fl-knob' });
    const pad = h('div', { class: 'fl-stick sf-stick', role: 'application', 'aria-label': '보드 조종. 위로 끌면 파도 위로 오르고, 아래로 끌면 파도 아래로 내려가요.' }, knob, h('span', { class: 'fl-up' }, '파도 위로'), h('span', { class: 'fl-down' }, '파도 아래로'));
    const at = (e) => {
      const r = pad.getBoundingClientRect(), R = r.width / 2 || 1;
      let x = (e.clientX - (r.left + R)) / (R * 0.8), y = -(e.clientY - (r.top + R)) / (R * 0.8);
      const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
      stick.x = Math.abs(x) < 0.12 ? 0 : x; stick.y = Math.abs(y) < 0.12 ? 0 : y;
      knob.style.transform = `translate(${x * R * 0.62}px, ${-y * R * 0.62}px)`;
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); stick.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } at(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) at(e); });
    const off = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, off);
    const act = h('button', { class: 'sf-act', type: 'button', 'data-quiet': '' });
    act.addEventListener('pointerdown', (e) => { e.preventDefault(); btnDown = true; act.classList.add('on'); try { act.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } press(); });
    const offB = () => { btnDown = false; act.classList.remove('on'); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) act.addEventListener(ev, offB);
    act.addEventListener('click', (e) => { if (e.detail === 0) press(); }); // 자판이나 화면 읽기 프로그램으로 누를 때
    const side = h('div', { class: 'sf-dir', role: 'group', 'aria-label': '타고 갈 쪽' });
    const box = h('div', { class: 'fl-ctl sf-ctl' }, h('div', { class: 'sf-left' }, side, pad), act), fade = h('div', { class: 'sf-fade' }), card = h('div', { class: 'sf-card', hidden: true, role: 'status' });
    ui.root.append(box, fade, card);
    hud = { waves, power, bar, need, pocket, dot, time, speed, tr, stats, extra, pad, act, side, box, fade, card, label: '', chips: '' };
  }
  const setAct = (icon, label, cls = '') => { const k = `${icon}${label}${cls}`; if (!hud || hud.label === k) return; hud.label = k; hud.act.className = `sf-act ${cls}${btnDown ? ' on' : ''}`; hud.act.replaceChildren(h('b', {}, icon), h('small', {}, label)); hud.act.setAttribute('aria-label', label); };
  const tell = (t) => { if (hud && hud.extra.textContent !== t) hud.extra.textContent = t; };
  function phase(p) {
    S.ph = p; S.pt = 0;
    if (!hud) return;
    hud.waves.hidden = p !== 'sit' && p !== 'go'; hud.power.hidden = p !== 'paddle'; hud.stats.hidden = hud.pocket.hidden = p !== 'ride';
    hud.pad.hidden = p !== 'ride'; hud.side.hidden = p !== 'sit'; hud.card.hidden = p !== 'score'; hud.box.hidden = p === 'score' || p === 'end';
    document.body.classList.toggle('sf-riding', p === 'ride' || p === 'pop');
  }
  function drawDir() {
    hud.side.replaceChildren(...[[-1, '◀', '왼쪽으로'], [1, '▶', '오른쪽으로']].map(([d, a, n]) => h('button', { type: 'button', class: `sf-dbtn${S.dir === d ? ' on' : ''}`, 'aria-pressed': String(S.dir === d), onclick: () => { S.dir = d; sfx.tick(); drawDir(); } }, d < 0 ? `${a} ${n}` : `${n} ${a}`)));
  }
  // 앞으로 탈 수 있는 파도 (젓기 시작까지 남은 시간)
  function coming(t) {
    const out = [], k0 = Math.floor(t / WAVE.P) - 2;
    for (let k = k0; k < k0 + 10 && out.length < 4; k++) { const w = waveOf(k), T = takeoff(w, S.dir), left = T.tc - PADDLE - 0.7 - t; if (left > 0) out.push({ w, left }); }
    return out;
  }
  function drawSit(t) {
    const L = coming(t);
    if (!L.some((q) => q.w.k === S.pick)) S.pick = L[0] ? L[0].w.k : null;
    const key = L.map((q) => q.w.k).join() + S.pick + S.ph;
    if (hud.chips !== key) {
      hud.chips = key;
      hud.waves.replaceChildren(h('small', { class: 'sf-wt' }, S.ph === 'go' ? '이 파도를 탈 거예요' : '다가오는 파도'), ...L.map((q) => h('button', { type: 'button', class: `sf-wave${q.w.k === S.pick ? ' on' : ''}`, 'data-k': String(q.w.k), style: { '--c': q.w.size.col }, disabled: S.ph === 'go' || null, onclick: () => { S.pick = q.w.k; hud.chips = ''; sfx.tick(); } }, h('i', { style: { transform: `scale(${(0.5 + q.w.h * 0.17).toFixed(2)})` } }, '🌊'), h('b', {}, q.w.size.short), h('small', {}, ''))));
    }
    L.forEach((q) => { const el = hud.waves.querySelector(`[data-k="${q.w.k}"] small`); if (el) { const n = `${Math.max(1, Math.ceil(q.left))}초`; if (el.textContent !== n) el.textContent = n; } });
    const P = L.find((q) => q.w.k === S.pick);
    if (S.ph === 'sit') { setAct('🏄', '이 파도 타기', 'go'); tell(narrow() ? '파도를 고르고 ‘이 파도 타기’를 눌러요' : '탈 파도를 고르고 ‘이 파도 타기’를 눌러요. 한 파도에는 한 사람만 타요.'); }
    return P;
  }

  // ---------- 자판 ----------
  const KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space', 'Enter', 'KeyC'];
  function onKey(e) {
    if (!S || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) || !KEYS.includes(e.code)) return;
    if (e.code === 'Enter' && e.target && e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    if (e.type === 'keydown') {
      if (e.repeat) return;
      if (e.code === 'KeyC') toggleCam();
      if (e.code === 'Space' || e.code === 'Enter') { if (S.ph === 'score') again(); else press(); }
      if (S.ph === 'sit' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { S.dir = e.code === 'ArrowLeft' ? -1 : 1; drawDir(); }
      keys.add(e.code);
    } else keys.delete(e.code);
  }
  const CAMS = [['바로 뒤에서 봐요', 'back'], ['바닷가 쪽에서 봐요', 'side'], ['바다 위에서 봐요', 'high']];
  function toggleCam() { if (!S) return; S.cam = (S.cam + 1) % CAMS.length; ui.say(CAMS[S.cam][0]); }

  // ---------- 시작 ----------
  // o: { easy, board: {kind,color,deck}, tips(처음이면 true), onRide(res), onEnd(sum) }
  function start(o) {
    sea(true);
    const rig = makeRig(scene, o.board), wake = makeWake(scene), t = now(), pl = v.player;
    S = { o, rig, wake, easy: !!o.easy, dir: 1, cam: 0, x: (Math.random() - 0.5) * 8, d: SIT_D, yaw: Math.PI, pos: V3(), y: 0, m: 0, ph: 'sit', pt: 0, t: 0, pick: null, w: null, R: null, rides: [], best: [], pw: 0, stroke: 0, lean: 0, nose: 0.12, shake: 0, sent: 0, taps: 0, told: new Set() };
    begin('surf', `🏄 ${BOARDS[o.board.kind].name}`, game, [['eye', '시점', toggleCam]], -1);
    if (pl) {
      S.savedScale = pl.root.scale.x;
      rig.seat.add(pl.root);
      pl.root.position.set(0, 0, 0); pl.root.rotation.set(0, 0, 0); pl.root.scale.setScalar(rig.scale);
      pl.pose = (av) => { if (S) S.rig.pose(av, S.dt || 0.016); };
    }
    v.fadeFocusSaved = v.fadeFocus; v.fadeFocus = S.pos;
    v.bendK = 0; // 둥근 땅은 놀이에서 펴진다. 천천히 펴지는 동안 파도가 아래로 휘어 보이지 않게 바로 편다
    buildHud(); drawDir();
    ui.setMain('', { hidden: true });
    document.body.classList.add('flying', 'surfing');
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
    setActivity('surf');
    phase('sit');
    rig.snap('sit');
    place(t, 0.016, true);
    frameCam(0.016, true);
    ui.banner(S.easy ? '🏄 쉬운 서핑' : '🏄 진짜 서핑', S.o.tips ? '파도가 부서지는 곳보다 바깥에 앉아 파도를 기다려요. 위에서 탈 파도를 골라요.' : '탈 파도를 골라요. 큰 파도일수록 점수가 커요.', 3800);
    ui.say(S.easy ? '손을 떼면 보드가 알아서 파도를 따라가요' : '보드를 스스로 다스려요. 균형을 잃으면 풍덩!');
    sfx.splash();
  }

  // ---------- 단추 ----------
  function press() {
    if (!S) return;
    if (S.ph === 'sit') { if (S.pick != null) { S.w = waveOf(S.pick); S.TO = takeoff(S.w, S.dir); hud.chips = ''; if (ui.bannerEl) ui.bannerEl.classList.remove('show'); phase('go'); sfx.pop(); } return; }
    if (S.ph === 'go') { S.w = null; hud.chips = ''; phase('sit'); sfx.tick(); return; } // 마음이 바뀌면 다시 고른다
    if (S.ph === 'paddle') {
      S.pw = Math.min(1.15, S.pw + pull(S.o.board.kind, S.easy)); S.strokeV = 1.9; S.taps++; sfx.splash();
      const p = S.pos, dir = S.taps % 2 ? 1 : -1;
      for (let i = 0; i < 5; i++) spray.add(p.x + dir * 0.5, SURF_Y + S.y + 0.1, p.z + 0.5, (Math.random() - 0.5) + dir * 0.6, 1.4 + Math.random(), -1.2 - Math.random(), 0.04 + Math.random() * 0.05, 0.5);
      return;
    }
    if (S.ph === 'pop' && S.pt > 0.12) standUp();
  }
  function standUp() {
    const lim = S.easy ? 2 : 1.15, q = clamp(1 - (S.pt - 0.25) / lim, 0, 1);
    S.R = newRide(S.w, { board: S.o.board.kind, easy: S.easy, dir: S.dir, x: S.x, s: S.s, v: 5 + 0.6 * q });
    S.R.th = 0.35;
    S.popQ = q; S.wake.clear();
    phase('ride');
    sfx.pop();
    pop(q > 0.7 ? '⚡ 번개처럼 일어섰어요!' : '🏄 일어섰어요!');
    if (!S.told.has('ride') && S.o.tips) { S.told.add('ride'); ui.say('조종간을 아래로, 위로 번갈아 끌면 빨라지고 기술이 나와요'); }
  }

  // ---------- 때마다 ----------
  const inp = () => { const k = (c) => (keys.has(c) ? 1 : 0); return clamp(stick.y + k('ArrowUp') + k('KeyW') - k('ArrowDown') - k('KeyS'), -1, 1); };
  function step(dt, t) {
    S.pt += dt;
    if (S.ph === 'sit' || S.ph === 'go') {
      const P = drawSit(t);
      if (S.ph === 'go') {
        setAct('↩️', '다시 고르기', 'soft');
        const left = S.TO.tc - PADDLE - t;
        tell(left > 2.2 ? `파도를 기다려요 (${Math.ceil(left)}초)` : '물가 쪽으로 돌아 엎드려요!');
        // 탈 자리로 옮겨 가며, 곧 저을 때가 되면 물가를 보고 엎드린다
        const goD = left > 6 ? SIT_D : clamp(S.TO.at(t), S.TO.d, SIT_D);
        S.x += clamp(S.TO.x - S.x, -3.2 * dt, 3.2 * dt);
        S.d += clamp(goD - S.d, -4.5 * dt, 4.5 * dt);
        const turn = left < 5.5 || Math.abs(goD - S.d) > 1;
        S.yaw = wrap(S.yaw + clamp(wrap((turn ? 0 : Math.PI) - S.yaw), -2.6 * dt, 2.6 * dt));
        S.rig.mode = turn ? 'prone' : 'sit';
        if (turn) S.strokeV = Math.max(S.strokeV || 0, 0.8);
        if (left <= 0) { S.pw = S.easy ? 0.18 : 0.05; S.taps = 0; phase('paddle'); pop('💪 저어요!'); }
      } else { S.rig.mode = 'sit'; S.d += clamp(SIT_D - S.d, -3 * dt, 3 * dt); S.yaw = wrap(S.yaw + clamp(wrap(Math.PI - S.yaw), -2 * dt, 2 * dt)); }
      const q = seaAt(S.x, S.d, t); S.y = q.y; S.m = q.m; S.nose = S.ph === 'sit' ? 0.12 : 0.03; S.lean = Math.sin(t * 1.1) * 0.05;
      void P;
    } else if (S.ph === 'paddle') {
      setAct('💪', '젓기', 'tap');
      S.pw = Math.max(0, S.pw - LEAK * dt);
      const left = S.TO.tc - t;
      tell(left > 1.4 ? '파도가 와요! 단추를 빠르게 눌러 초록 줄까지 채워요' : '지금이에요! 힘껏!');
      hud.bar.style.width = `${Math.min(100, (S.pw / 1.15) * 100)}%`; hud.need.style.left = `${(NEED / 1.15) * 100}%`; hud.power.classList.toggle('full', S.pw >= NEED);
      S.rig.mode = 'prone'; S.yaw = wrap(S.yaw - S.yaw * Math.min(1, dt * 5));
      S.x += clamp(S.TO.x - S.x, -2 * dt, 2 * dt); S.d += clamp(S.TO.at(t) - S.d, -5 * dt, 5 * dt);
      const q = seaAt(S.x, S.d, t); S.y = q.y; S.m = q.m; S.nose = 0.03; S.lean = 0;
      if (left <= 0) {
        if (S.pw >= NEED || (S.easy && S.rides.length === 0 && S.miss >= 2)) { S.s = CATCH_S * S.w.h; S.wx = S.x; phase('pop'); sfx.whoosh ? sfx.whoosh() : sfx.splash(); } else {
          S.miss = (S.miss || 0) + 1; S.w = null; phase('sit'); hud.chips = '';
          ui.banner('🌊 파도가 밑으로 지나갔어요', '파도만큼 빨라져야 파도가 밀어 줘요. 다음에는 더 빨리 저어요.', 2600); sfx.boing ? sfx.boing() : sfx.tick();
        }
      }
    } else if (S.ph === 'pop') {
      setAct('⬆️', '일어서기!', 'now');
      const lim = S.easy ? 2 : 1.15;
      tell('파도가 밀어요! 벌떡 일어서요!');
      S.rig.mode = 'prone'; S.s += (0.78 * S.w.h - S.s) * Math.min(1, dt * 1.4);
      S.x += S.dir * WAVE.VP * 0.86 * clamp(S.pt * 1.6, 0, 1) * dt; S.yaw += (S.dir * 0.7 - S.yaw) * Math.min(1, dt * 2.5);
      const L = look(S.w, S.x, S.s, t); S.y = L.y; S.m = L.m; S.d = L.d - S.s; S.nose = 0.06;
      if (S.pt > lim) { if (S.easy && !S.R0) { S.R0 = 1; standUp(); ui.say('이번에는 저절로 일어섰어요. 다음에는 단추를 눌러요!'); } else { S.R = newRide(S.w, { board: S.o.board.kind, easy: S.easy, dir: S.dir, x: S.x, s: S.s, v: 4 }); S.R.none = true; finish('late', t); } }
    } else if (S.ph === 'ride') ride(dt, t);
    else if (S.ph === 'end') ending(dt, t);
    else if (S.ph === 'score') {
      S.rig.mode = 'sit'; const q = seaAt(S.x, S.d, t); S.y = q.y; S.m = q.m; S.nose = 0.12; S.lean = Math.sin(t * 1.1) * 0.05;
      if (S.pt > 9) again();
    }
  }
  function ride(dt, t) {
    const R = S.R, crouch = btnDown || keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    setAct('🧎', R.w.B > 0.35 ? '웅크려 통 타기' : '웅크리기', crouch ? 'on' : '');
    rideStep(R, { steer: inp(), crouch }, dt, t);
    S.x = R.x; S.s = R.s; S.y = R.y; S.m = R.m; S.d = crestD(R.w, t) - R.s;
    S.yaw = Math.atan2(R.dir * Math.sin(R.th), Math.cos(R.th));
    // 도는 쪽으로 보드를 기울인다 (옆날이 물을 문다)
    const L = clamp((-R.om * R.dir * R.v) / 26, -0.75, 0.75);
    S.lean += (L - S.lean) * Math.min(1, dt * 9); S.rig.lean = -S.lean * 1.3 * R.dir; S.nose = 0.05 + clamp((R.v - 5) * 0.012, 0, 0.06);
    S.rig.mode = crouch ? 'crouch' : S.cheer > 0 ? 'cheer' : 'stand'; S.cheer = Math.max(0, (S.cheer || 0) - dt);
    // 물보라: 세게 돌 때 꼬리에서 바깥으로 부채처럼 튄다
    const hard = Math.abs(R.om) * R.v;
    if (hard > 7 && !R.inTube) {
      const n = Math.min(5, hard / 5), tail = 0.8, dirx = Math.sin(S.yaw), dirz = Math.cos(S.yaw), side = Math.sign(R.om) * R.dir; // 도는 바깥쪽
      for (let i = 0; i < n; i++) { const a = Math.random(); spray.add(S.pos.x - dirx * tail * a, S.pos.y + 0.06, S.pos.z - dirz * tail * a, -dirz * side * (1 + Math.random() * 2.6) + dirx * 1.5, 1.4 + Math.random() * 2.6 * Math.min(1.5, hard / 12), dirx * side * (1 + Math.random() * 2.6) + dirz * 1.5 - 1, 0.035 + Math.random() * 0.08, 0.75); }
    } else if (Math.random() < R.v * dt * 3) spray.add(S.pos.x - Math.sin(S.yaw) * 0.9, S.pos.y + 0.03, S.pos.z - Math.cos(S.yaw) * 0.9, (Math.random() - 0.5) * 1.2, 0.7 + Math.random() * 0.8, (Math.random() - 0.5) * 1.2 - 1, 0.03 + Math.random() * 0.04, 0.5);
    if (!R.inFoam) S.wake.add(R.w, R.x - R.dir * Math.sin(R.th) * 0.75, R.s - Math.cos(R.th) * 0.75, t, dt, clamp(R.v / 5, 0.3, 1));
    for (const e of R.ev.splice(0)) {
      if (e.k === 'tubeIn') { pop('🌀 통 속이에요!'); sfx.ding(); }
      else if (e.k === 'tubeOut') { S.cheer = 1.1; pop(`🌀 통에서 나왔어요! ${e.t.toFixed(1)}초`); sfx.win ? sfx.win() : sfx.ding(); }
      else if (e.k === 'trick' && e.id !== 'tube') { const T = TRICKS[e.id]; pop(`${T.icon} ${T.name}`); sfx.pop(); if (e.id === 'top') { sfx.splash(); S.shake = 0.25; } }
    }
    hud.time.textContent = R.t.toFixed(0); hud.speed.textContent = String(Math.round(R.v * 3.6)); hud.tr.textContent = String(R.tricks.length);
    hud.dot.style.left = `${clamp(50 - R.b * 22, 2, 98)}%`;
    const slow = R.v < 3 && !R.inFoam;
    tell(R.inTube ? '통이 닫히기 전에 단추를 놓고 달려 나와요!' : R.inFoam ? '거품에 잡혔어요. 옆으로 달려 나가요!' : slow ? '느려졌어요! 아래로 끌어 미끄러져 내려가요' : R.b < -1.9 ? '너무 앞질렀어요. 하얀 쪽으로 되돌아가요' : R.t < 5 && S.rides.length < 2 ? '조종간을 아래로, 위로 번갈아 끌어 봐요' : R.w.B > 0.35 && R.t < 9 ? '큰 파도예요! 단추를 누르고 있으면 통 속으로 들어가요' : '');
    if (R.end) finish(R.end, t);
  }
  // 기술 이름을 화면에 잠깐 띄운다
  function pop(txt) { ui.root.querySelectorAll('.sf-pop').forEach((e) => e.remove()); const el = h('span', { class: 'sf-pop' }, txt); ui.root.append(el); setTimeout(() => el.remove(), 1300); }

  // ---------- 끝 ----------
  function finish(why, t) {
    const R = S.R, wipe = ['lip', 'close', 'white', 'late'].includes(why);
    S.why = why; S.vy = 0; S.spin = 0;
    phase('end'); tell('');
    if (wipe) { S.rig.mode = 'wipe'; S.shake = 0.5; sfx.splash(); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, q = Math.random() * 3; spray.add(S.pos.x, S.pos.y + 0.3, S.pos.z, Math.cos(a) * q, 2 + Math.random() * 3.6, Math.sin(a) * q + 2, 0.05 + Math.random() * 0.12, 1.1); } } else { S.rig.mode = 'cheer'; if (why === 'kick') { S.vy = 2.6; sfx.whoosh ? sfx.whoosh() : sfx.pop(); } }
    if (R && !R.none) {
      R.end = why;
      const sc = scoreOf(R), res = { score: sc, secs: Math.round(R.t * 10) / 10, size: R.w.size.id, h: Math.round(R.w.h * 10) / 10, tube: Math.round(R.tube * 10) / 10, tricks: R.tricks.slice(), vmax: Math.round(R.vmax * 3.6), far: Math.round(R.far), board: S.o.board.kind, easy: S.easy, end: why, popQ: Math.round((S.popQ || 0) * 100) / 100 };
      S.last = res; S.rides.push(res);
      S.best = S.rides.map((q) => q.score).sort((a, b) => b - a).slice(0, 2);
      if (S.o.onRide) S.o.onRide(res);
    } else S.last = null;
    void t;
  }
  function ending(dt, t) {
    // 끝난 뒤 1.6초: 넘어 나가면 물마루 뒤로 내려앉고, 빠지면 거품 속에서 구르고, 물가까지 왔으면 손을 든다
    const w = S.w, k = S.why;
    setAct('🏄', '', 'soft');
    if (k === 'kick') { S.s -= (WAVE.C + 1.2) * dt; S.x += S.dir * 2 * dt; S.vy -= 9.8 * dt; const L = look(w, S.x, S.s, t); S.y = Math.max(L.y, S.y + S.vy * dt); S.m = L.over ? -0.25 : L.m; S.nose = clamp(S.vy * 0.1, -0.3, 0.35); S.yaw += (S.dir * 2.4 - S.yaw) * Math.min(1, dt * 2); } else if (k === 'beach' || k === 'foam' || k === 'sink') { S.s += (k === 'sink' ? -WAVE.C + 0.8 : -0.4) * dt; S.x += S.dir * 1.2 * dt; const q = seaAt(S.x, crestD(w, t) - S.s, t); S.y = q.y; S.m = q.m; S.nose = 0.03; if (k === 'sink' && S.pt > 0.5) S.rig.mode = 'sit'; } else {
      S.s += -0.6 * dt; const q = seaAt(S.x, crestD(w, t) - S.s, t);
      S.y = q.y - 0.55 * Math.sin(Math.min(1, S.pt / 1.3) * Math.PI) - 0.1; S.m = q.m; S.spin += dt * 7; S.lean = Math.sin(S.spin) * 0.9; S.nose = Math.cos(S.spin) * 0.7;
      if (Math.random() < 0.6) spray.add(S.pos.x + (Math.random() - 0.5) * 1.6, S.pos.y + 0.4, S.pos.z + (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, 1 + Math.random(), 0.05 + Math.random() * 0.1, 0.7);
      if (S.pt > 1.25) { S.rig.mode = 'sit'; S.lean *= 0.7; S.nose *= 0.7; }
    }
    S.d = crestD(w, t) - S.s;
    if (S.pt > 1.7 && !S.fading) { S.fading = true; hud.fade.classList.add('on'); setTimeout(() => { if (!S) return; S.fading = false; back(); hud.fade.classList.remove('on'); }, 420); }
  }
  // 파도를 기다리는 자리로 돌아간다
  function back() {
    S.x = (Math.random() - 0.5) * 8; S.d = SIT_D; S.yaw = Math.PI; S.w = null; S.R = null; S.lean = 0; S.wake.clear(); S.rig.snap('sit'); S.camHard = true; hud.chips = '';
    if (S.last) { phase('score'); card(S.last); } else { phase('sit'); ui.banner('🌊 풍덩!', '늦게 일어서면 물마루가 덮쳐요. 파도가 밀면 바로 일어서요.', 2600); }
  }
  function again() { if (!S || S.ph !== 'score' || S.pt < 0.4) return; hud.chips = ''; phase('sit'); sfx.tick(); }
  function card(r) {
    const cnt = {}; for (const id of r.tricks) cnt[id] = (cnt[id] || 0) + 1;
    const [big, small] = ENDS[r.end] || ENDS.beach, sum = S.best.reduce((a, b) => a + b, 0), rec = S.rides.length > 1 && r.score >= S.best[0] && S.rides.filter((q) => q.score === r.score).length === 1;
    const li = (a, b) => h('li', {}, h('span', {}, a), h('b', {}, b));
    hud.card.replaceChildren(
      h('div', { class: 'sf-score' }, h('b', {}, r.score.toFixed(1)), h('small', {}, '점')),
      h('p', { class: 'sf-big' }, rec ? `오늘 가장 높은 점수예요! ${big}` : big), h('p', { class: 'sf-small' }, small),
      h('ul', { class: 'sf-list' }, li('탄 시간', `${r.secs.toFixed(1)}초`), li('파도 높이', `${r.h.toFixed(1)}m`), li('빠르기', `${r.vmax}km/h`), r.tube > 0.3 ? li('통 속', `${r.tube.toFixed(1)}초`) : li('간 거리', `${r.far}m`)),
      Object.keys(cnt).length ? h('p', { class: 'sf-tr' }, ...Object.entries(cnt).map(([id, n]) => h('span', {}, `${TRICKS[id].icon} ${TRICKS[id].name}${n > 1 ? ` ×${n}` : ''}`))) : h('p', { class: 'sf-tr' }, h('span', {}, S.easy ? '조종간을 위아래로 끌면 기술 점수가 붙어요' : '기술을 부리면 점수가 올라가요')),
      h('p', { class: 'sf-sum' }, `오늘 좋은 파도 둘을 더하면 ${sum.toFixed(1)}점 (20점 만점)`),
      h('button', { type: 'button', class: 'btn btn-go', onclick: again }, '다음 파도 기다리기'));
    if (r.score >= 7) sfx.win ? sfx.win() : sfx.ding(); else sfx.ding();
  }

  // ---------- 자리와 카메라 ----------
  const camPos = V3(), camLook = V3();
  function place(t, dt, hard) {
    const q = toW(S.x, S.d);
    S.pos.set(q.x, SURF_Y + S.y - 0.02, q.z);
    S.stroke += (S.strokeV || 0) * dt; S.strokeV = Math.max(S.ph === 'paddle' ? 0.55 : 0, (S.strokeV || 0) - dt * 1.6); S.rig.stroke = S.stroke;
    S.rig.put(S.pos, S.yaw, S.m, { lean: S.lean, nose: S.nose, dt, hard });
    void t;
  }
  function frameCam(dt, hard) {
    const p = S.pos, ph = S.ph, D = S.dir, tall = (v.camera && v.camera.aspect < 0.8) ? 1.35 : 1;
    let ox, oy, oz, lx, ly, lz, base = SURF_Y;
    if (ph === 'sit' || ph === 'score') { ox = 1.6; oy = 2.3; oz = 6.2; lx = 0; ly = 1.2; lz = -4; base = SURF_Y + S.y * 0.6; } // 물가 쪽에서 먼바다를 본다: 파도가 다가온다
    else if (ph === 'go' || ph === 'paddle') { ox = -D * 2.2; oy = 1.9; oz = 5.4; lx = D * 0.4; ly = 1.0; lz = -2.6; base = SURF_Y + S.y * 0.7; } // 앞에서: 등 뒤로 파도가 솟는다
    else {
      const R = S.R, hgt = S.w ? S.w.h : 1.5, inT = !!(R && R.inTube && ph === 'ride');
      // 통 속에 들어가면 카메라가 통 앞으로 건너뛴다. 잠깐 들락날락할 때 화면이 튀지 않게 조금 기다린다
      S.tubeT = clamp((S.tubeT || 0) + (inT ? dt * 4 : -dt * 1.6), 0, 1);
      const was = S.tubeCam; if (S.tubeT >= 1) S.tubeCam = true; else if (S.tubeT <= 0 || ph !== 'ride') S.tubeCam = false;
      const tube = S.tubeCam; if (!!was !== !!tube) { hard = true; S.camHard2 = true; }
      base = p.y;
      if (tube) { ox = D * 3.9; oy = 0.55; oz = 1.9; lx = -D * 0.6; ly = 0.75; lz = -0.1; } // 통 앞에서 통 속을 들여다본다
      else if (S.cam === 1) { ox = -D * 0.6; oy = 1.7; oz = 8.8 + hgt; lx = D * 0.8; ly = 0.6; lz = 0; }
      else if (S.cam === 2) { ox = -D * 3.5; oy = 7.2; oz = 7.5; lx = D * 2; ly = 0; lz = -0.5; }
      else { ox = -D * 5.2; oy = 1.85 + hgt * 0.18; oz = 5.2; lx = D * 2.9; ly = 0.75; lz = -0.7; }
      if (ph === 'pop') { ox = -D * 3; oz = 5.6; oy = 1.7; lx = D * 1.2; }
      if (ph === 'end' && S.rig.mode === 'wipe' || (ph === 'end' && S.why !== 'kick' && S.why !== 'beach')) { ox = D * 2.4; oy = 3.1; oz = 8.4; lx = 0; ly = 0.5; lz = 0; base = SURF_Y + 0.4; } // 빠졌을 때: 물가 쪽 조금 위에서 거품 속을 본다
      else if (ph === 'end' && S.why === 'kick') { ox = -D * 2.6; oy = 4.6; oz = 7.4; lx = D * 0.4; ly = 0.2; lz = -1.5; } // 물마루 너머로 넘어가는 모습
    }
    if (tall > 1) lx *= 0.45;
    const k = hard ? 1 : 1 - Math.exp(-dt * (ph === 'ride' ? 3.2 : 2.4));
    const C = (S.co = S.co || { ox, oy, oz, lx, ly, lz, base });
    for (const [n, x] of [['ox', ox], ['oy', oy], ['oz', oz], ['lx', lx], ['ly', ly], ['lz', lz]]) C[n] += (x - C[n]) * k;
    C.base += (base - C.base) * (hard ? 1 : 1 - Math.exp(-dt * 6));
    S.shake = Math.max(0, S.shake - dt); const j = S.shake * 0.25;
    camPos.set(p.x + C.ox * tall + (Math.random() - 0.5) * j, C.base + C.oy * tall + (Math.random() - 0.5) * j, p.z + C.oz * tall);
    // 카메라가 물속으로 들어가지 않게
    const w = seaAt(camPos.x - SURF_X, SHORE_Z - camPos.z, now()); camPos.y = Math.max(camPos.y, SURF_Y + w.y + 0.45);
    camLook.set(p.x + C.lx, C.base + C.ly, p.z + C.lz);
  }
  const game = {
    cam: { pos: camPos, look: camLook }, camSpeed: 14, hideTag: true, focus: null, skyExtra: 30,
    update(dt) {
      if (!S) return;
      dt = Math.min(dt, 0.05);
      const t = now();
      S.t += dt; S.dt = dt;
      SEA.set(t);
      for (let left = dt; left > 1e-4 && S; left -= 0.017) { const q = Math.min(left, 0.017); step(q, t - left + q); if (S.ph !== 'ride') { if (left > q) step(left - q, t); break; } }
      if (!S) return;
      place(t, dt, S.camHard);
      S.wake.draw(t);
      seaSpray(dt, t, S.pos); spray.update(dt);
      frameCam(dt, S.camHard);
      if ((S.camHard || S.camHard2) && v.camPos) { v.camPos.copy(camPos); v.camLook.copy(camLook); }
      S.camHard = S.camHard2 = false;
      game.focus = S.pos;
      roar(t, S.pos, S.R && S.R.inTube && S.ph === 'ride' ? 1 : 0);
      if (sendNet && (S.sent += dt) > 0.2) { S.sent = 0; sendNet('sf', packet()); }
    },
    onExit() { quit(); },
    stop() { cleanup(); },
  };
  // 파도 소리: 부서지는 파도에 가까울수록 크다. 통 속에서는 웅웅 울린다
  let roarT = 0;
  function roar(t, at, tube) {
    if (performance.now() - roarT < 180) return;
    roarT = performance.now();
    let lv = 0.12;
    for (const w of wavesAt(t)) { if (t < w.tb) continue; const d = crestD(w, t), q = Math.hypot(Math.max(0, Math.abs(at.x - SURF_X - w.xp) - (t - w.tb) * WAVE.VP), SHORE_Z - d - at.z); lv = Math.max(lv, clamp(1 - q / 42, 0, 1) * clamp(0.35 + w.h * 0.22, 0, 1)); }
    setSurfAmb(lv, tube);
  }
  let ending2 = false;
  function quit() {
    if (!S || ending2) return;
    ending2 = true;
    const sum = { rides: S.rides.slice(), best: S.best.slice(), time: Math.round(S.t) }, cb = S.o.onEnd;
    stopAll();
    ending2 = false;
    if (cb) cb(sum);
  }
  function cleanup() {
    if (!S) return;
    const s = S;
    S = null;
    window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
    keys.clear(); stick.x = stick.y = 0; stick.id = null; btnDown = false;
    const pl = v.player;
    if (pl) {
      scene.attach(pl.root);
      pl.root.scale.setScalar(s.savedScale || 1); pl.root.rotation.set(0, 0, 0); pl.pose = null;
      for (const l of [...pl.legs, ...pl.arms]) l.rotation.set(0, 0, 0);
      pl.body.rotation.set(0, 0, 0); pl.body.position.set(0, 0, 0); pl.head.rotation.set(0, 0, 0);
      const d = v.doors.find((x) => x.id === 'surf_go'), q = d ? d.pos : { x: SURF_X, z: SHORE_Z + 8 };
      pl.root.position.set(q.x, 0, q.z);
      if (v.camLook && v.camPos) { v.camLook.set(q.x, 0.6, q.z - 3.2); v.camPos.set(q.x, 16, q.z + 15); }
    }
    v.fadeFocus = v.fadeFocusSaved || null;
    s.wake.dispose(); s.rig.dispose();
    setSurfAmb(0);
    if (hud) { hud.box.remove(); hud.fade.remove(); hud.card.remove(); hud = null; }
    document.body.classList.remove('flying', 'surfing', 'sf-riding');
    game.focus = null;
    setActivity('');
  }

  // ---------- 친구 ----------
  // 보내는 것: k 타는 파도(없으면 0), x 옆 자리, q 파도를 탈 때는 물마루에서의 거리 s 아니면 물가에서의 거리 d, h 보는 쪽, p 몸짓, v 빠르기, b c k 보드
  const r2 = (x) => Math.round(x * 100) / 100;
  function packet() {
    const on = S.w && (S.ph === 'ride' || S.ph === 'pop' || S.ph === 'end'), B = S.o.board;
    return { k: on ? S.w.k : 0, x: r2(S.x), q: r2(on ? S.s : S.d), h: r2(S.yaw), p: Math.max(0, POSE_IDS.indexOf(S.rig.mode)), s: r2(S.ph === 'ride' ? S.R.v : 0), b: BOARD_IDS.indexOf(B.kind), c: B.color, d: B.deck };
  }
  const remotes = new Map();
  function decorate(r) {
    let R = remotes.get(r.id);
    if (!R) { const rig = makeRig(scene, { kind: 'sponge', color: 0, deck: 0 }); R = { rig, x: 0, q: SIT_D, k: 0, yaw: Math.PI, tgt: null }; rig.root.visible = false; remotes.set(r.id, R); }
    v.pinRemote(r.id, { kind: 'surf', obj: R.rig.seat, pose: (av) => R.rig.pose(av, 0.016) });
    r.av.root.scale.setScalar(R.rig.scale);
  }
  function undecorate(r) {
    const R = remotes.get(r.id);
    if (!R) return;
    remotes.delete(r.id);
    if (r.pin && r.pin.kind === 'surf') v.unpinRemote(r.id);
    r.av.root.scale.setScalar(1);
    for (const l of [...r.av.legs, ...r.av.arms]) l.rotation.set(0, 0, 0);
    r.av.body.rotation.set(0, 0, 0); r.av.body.position.set(0, 0, 0); r.av.head.rotation.set(0, 0, 0);
    R.rig.dispose();
  }
  function remote(id, p) {
    const R = remotes.get(id);
    if (!R) return;
    const first = !R.tgt || R.k !== p.k;
    R.tgt = { ...p, at: performance.now() };
    if (first) { R.x = p.x; R.q = p.q; R.yaw = p.h; }
    R.k = p.k; R.rig.mode = POSE_IDS[p.p] || 'sit';
    R.rig.swap({ kind: BOARD_IDS[p.b] || 'sponge', color: p.c % BOARD_COLORS.length, deck: p.d % DECKS.length });
    R.rig.root.visible = true;
  }
  const tp = V3();
  let near = false, nearT = 0;
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    dt = Math.min(dt || 0.016, 0.1);
    const t = now(), pl = v.player;
    // 서핑 해변에 걸어서 온 아이도 파도가 치는 모습을 본다
    if (!S && (nearT -= dt) < 0) {
      nearT = 0.4;
      const p = pl && pl.root.position, was = near;
      near = !!p && !v.atHome && v.mode !== 'game' && Math.hypot(p.x - SURF_X, p.z - (SHORE_Z + 10)) < 95;
      if (near !== was || (SEA && SEA.root.visible !== near)) { sea(near); if (!near) setSurfAmb(0); }
    }
    if (!S && near && SEA) { SEA.set(t); if (pl) { seaSpray(dt * 0.6, t, pl.root.position); roar(t, pl.root.position, 0); } spray.update(dt); }
    for (const R of remotes.values()) {
      const g = R.tgt;
      if (!g) continue;
      const age = Math.min(1, (performance.now() - g.at) / 1000), w = g.k ? waveOf(g.k) : null, k = Math.min(1, dt * 6);
      R.x += (g.x + Math.sin(g.h) * g.s * age - R.x) * k; R.q += (g.q + (w && g.s ? (Math.cos(g.h) * g.s - WAVE.C) * age * 0.5 : 0) - R.q) * k; R.yaw = wrap(R.yaw + wrap(g.h - R.yaw) * k);
      let y, m, d;
      if (w && t - w.t0 < (WAVE.D0 + 4) / WAVE.C) { const L = look(w, R.x, R.q, t); y = L.y; m = L.over ? 0 : L.m; d = L.d - R.q; } else { d = w ? SIT_D : R.q; const q = seaAt(R.x, d, t); y = q.y; m = q.m; }
      const q = toW(R.x, d); tp.set(q.x, SURF_Y + y - 0.02, q.z);
      R.rig.stroke += dt * 0.9; R.rig.put(tp, R.yaw, m, { dt, nose: 0.05 });
    }
  });

  const api = { start, decorate, undecorate, remote, get surfing() { return !!S; } };
  if (window.kvDemo) window.kvSurfApi = api;
  return api;
}
