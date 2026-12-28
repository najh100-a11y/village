// 진숲 어린이 마을 — 겨울 스포츠 놀이 (2026-12-28)
// 목사님: "스키장과 썰매장 만들어서 썰매, 스키, 스노보드 등을 다채로운 방식으로 탈 수 있게 해줘. 겨울 스포츠모드!!"
// 종목 아홉 가지: 눈썰매 경주, 튜브, 얼음 썰매길(봅슬레이·루지·스켈레톤), 자유롭게 타기, 깃발 회전, 활강, 점프 놀이터, 하프파이프, 스키점프.
// 미끄러지는 셈은 js/snowride.js, 산은 js/snowhill.js, 몸짓은 js/snowrig.js. 여기서는 화면과 조종, 카메라, 차례를 맡는다.
// 넘어져도 다치지 않고 툭툭 털고 일어난다. 안전모는 늘 쓴다.
import * as THREE from './three.module.min.js';
import { h } from './ui.js';
import { sfx, setSurfAmb } from './sound.js';
import { SNOW_O, FOOT, toS, laneOf, hgt, grad, EVENTS, GEAR, GEAR_IDS, GATES, DOWN_GATES, FLAKES, ICE, PILES, PIPE, pipeDeck, JUMP, jumpIn, BOB, bobAt, showVal, COLORS, PATTERNS } from './snow-data.js';
import { newSlope, slopeStep, coast, newPipe, pipeStep, pipePos, pipeScore, newJump, jumpStep, jumpScore, newBob, bobStep, parkScore, tubeScore, spinName, trickPts, gatesOf, timeLeft } from './snowride.js';
import { buildSnowHill, LIFTS, CARPET } from './snowhill.js';
import { makeRig, makeTrack, TRACK_OF, POSE_IDS } from './snowrig.js';
import { makeSpray } from './surfrig.js';
import { makeAnyPet } from './critters.js';
import { PET_ITEMS } from './pets-data.js';

const win = () => sfx.tune();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
const narrow = () => (window.innerWidth || 1000) < 700;
const uOf = (z) => SNOW_O.z - FOOT - z, ground = (x, z) => hgt(x - SNOW_O.x, uOf(z));
const GO_DOOR = { sled: 'snow_sled', ski: 'snow_go' };
const RIVALS = [['pet_rabbit', '토끼'], ['pet_bear', '곰'], ['pet_cat', '고양이'], ['pet_dog', '강아지']];

export function createSnow({ v, ui, begin, stopAll, setActivity, sendNet }) {
  const scene = v.scene;
  let HILL = null, spray = null, flurry = null, S = null, hud = null, btnDown = false;
  const keys = new Set(), stick = { x: 0, y: 0, id: null };
  if (window.kvDemo) { window.kvSnow = () => S; window.kvSnowHill = () => HILL; }

  // ---------- 산과 눈 ----------
  function hill(on) {
    if (on && !HILL) { HILL = buildSnowHill(scene, { signMesh: v.signMesh || null, small: narrow() }); spray = makeSpray(scene, narrow() ? 150 : 240); flurry = makeFlurry(scene, narrow() ? 150 : 260); addGuests(); }
    if (HILL) { HILL.root.visible = !!on; flurry.im.visible = !!on; if (!on) { spray.clear(); HILL.show(null); } for (const g of guests) g.rig.root.visible = !!on && !S; }
  }
  // 하늘에서 내리는 눈송이: 카메라 둘레 네모 칸 안에서 돌고 돈다
  function makeFlurry(sc, N) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), B = [30, 18, 30], at = Array.from({ length: N }, () => [Math.random() * B[0], Math.random() * B[1], Math.random() * B[2], 0.8 + Math.random() * 0.8, Math.random() * 6]);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    const im = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.13, transparent: true, depthWrite: false, opacity: 0.9 })); im.frustumCulled = false; im.visible = false; im.renderOrder = 4; sc.add(im); let t = 0;
    const m = (a, b) => ((a % b) + b) % b;
    return { im, update(dt, p) { t += dt; at.forEach((q, i) => { q[1] -= q[3] * dt; pos[i * 3] = p.x + m(q[0] + Math.sin(t * 0.7 + q[4]) * 0.5 - p.x, B[0]) - B[0] / 2; pos[i * 3 + 1] = p.y + m(q[1] - p.y, B[1]) - B[1] / 2 + 2; pos[i * 3 + 2] = p.z + m(q[2] - p.z, B[2]) - B[2] / 2; }); geo.attributes.position.needsUpdate = true; } };
  }

  // ---------- 숲 친구들 ----------
  const guests = [];
  function petRig(item, color, pat, kind = 'sled') {
    const rig = makeRig(scene, { kind, color, pat }), p = makeAnyPet(PET_ITEMS[item] || PET_ITEMS.pet_dog); p.root.scale.setScalar(item === 'pet_bear' ? 1.25 : 1.35); p.root.position.set(0, kind === 'tube' ? 0.12 : 0.13, -0.18); rig.seat.add(p.root); if (p.legs) p.legs.forEach((l, i) => { if (l.rotation) l.rotation.x = i === 0 ? -0.5 : 0.5; });
    return { rig, pet: p };
  }
  // 앞에 있는 눈더미를 비키고 얼음판을 찾아가는 숲 친구
  function rivalInput(q) {
    const R = q.R, L = laneOf[R.lane], off = R.x - L.cx(R.u);
    if (R.lane === 'sled') {
      let goal = q.want; for (const [a, u] of PILES) if (u < R.u && R.u - u < 17 && Math.abs(goal - a) < 1.9) goal = a + (goal >= a ? 2 : -2); if (q.ice) for (const [a, u] of ICE) if (u < R.u && R.u - u < 24) goal = a;
      q.goal += (goal - q.goal) * 0.06;
    } else q.goal = q.want;
    const want = Math.atan2(L.cx(R.u - 8) + clamp(q.goal, -L.hw + 1.2, L.hw - 1.2) - R.x, 9); void off;
    return { x: clamp(-wrap(want - R.th) * 3, -1, 1), y: 0, btn: q.fast };
  }
  function addGuests() { // 썰매장에서 노는 친구들 (경기가 없을 때 보인다)
    [['pet_rabbit', 7, 2, 'sled'], ['pet_dog', 4, 0, 'sled'], ['pet_bear', 1, 3, 'tube']].forEach(([it, c, p, kind], i) => { const G = petRig(it, c, p, kind); G.R = newSlope({ ev: 'free', lane: kind === 'tube' ? 'tube' : 'sled', gear: kind, easy: true, u: 60 + i * 45 }); G.R.vu = -5; G.want = -4 + i * 5; G.goal = G.want; G.wait = 0; G.rig.root.visible = false; guests.push(G); });
  }
  function placeRig(q, dt, hard) { const R = q.R, s = toS(R.x, R.u), [gx, gu] = R.air ? [0, 0.12] : grad(R.x, R.u); q.p = (q.p || V3()).set(s.x, R.y, s.z); q.rig.put(q.p, R.th, tmpU.set(-gx, 1, gu).normalize(), { lean: -R.tilt * 0.3, rot: R.gear === 'tube' ? R.rot : 0, dt, hard }); if (q.pet && q.pet.head) q.pet.head.rotation.y = Math.sin(q.rig.t * 1.7) * 0.25; }
  const tmpU = V3();
  function tickGuests(dt) {
    for (const g of guests) { const R = g.R; if (R.done) { const v0 = coast(R, dt); if (v0 < 0.4 && (g.wait += dt) > 2.5) { const L = laneOf[R.lane]; Object.assign(R, newSlope({ ev: 'free', lane: R.lane, gear: R.gear, easy: true, u: L.start - 6 })); g.want = (Math.random() - 0.5) * (L.hw - 2) * 1.5; g.wait = 0; g.rig.root.visible = true; } } else for (let t = dt; t > 1e-4; t -= 0.025) { slopeStep(R, rivalInput(g), Math.min(t, 0.025)); R.ev_.length = 0; } placeRig(g, dt); }
  }

  // ---------- 화면 ----------
  function buildHud() {
    const E = EVENTS[S.ev], extra = h('span', { class: 'fl-extra sf-extra' }), a = h('b', {}, '0.00'), b = h('b', {}, '0'), c = h('b', {}, ''), cl = h('small', {}, '');
    const stat = (k, el, u) => h('span', { class: 'rc-stat' }, k, el, u ? h('small', { class: 'fl-u' }, u) : null);
    const stats = h('div', { class: 'rc-stats' }, stat(h('small', {}, '시간'), a, '초'), stat(h('small', {}, '빠르기'), b, 'km/h'), stat(cl, c));
    const dot = h('i', {}), gl = h('small', {}, ''), gr = h('small', {}, ''), gauge = h('div', { class: 'sf-pocket sn-gauge', hidden: true, 'aria-hidden': 'true' }, gl, h('span', { class: 'sf-line sn-line' }, dot), gr);
    const bar = h('i', {}), power = h('div', { class: 'sf-power sn-power', hidden: true }, h('small', {}, '힘'), h('span', { class: 'sf-bar' }, bar));
    ui.setPanel(h('div', { class: 'rc-panel fl-panel sf-panel' }, stats, gauge, power, extra));
    const knob = h('i', { class: 'fl-knob' }), up = h('span', { class: 'fl-up' }, ''), down = h('span', { class: 'fl-down' }, ''), pad = h('div', { class: 'fl-stick sf-stick', role: 'application', 'aria-label': '조종간. 왼쪽과 오른쪽으로 끌면 돌고, 위로 끌면 몸을 낮춰 빨라지고, 아래로 끌면 느려져요.' }, knob, up, down);
    const at = (e) => { const r = pad.getBoundingClientRect(), R = r.width / 2 || 1; let x = (e.clientX - (r.left + R)) / (R * 0.8), y = -(e.clientY - (r.top + R)) / (R * 0.8); const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } stick.x = Math.abs(x) < 0.1 ? 0 : x; stick.y = Math.abs(y) < 0.2 ? 0 : y; knob.style.transform = `translate(${x * R * 0.62}px, ${-y * R * 0.62}px)`; };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); stick.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } at(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) at(e); });
    const off = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, off);
    const act = h('button', { class: 'sf-act', type: 'button', 'data-quiet': '' });
    act.addEventListener('pointerdown', (e) => { e.preventDefault(); btnDown = true; act.classList.add('on'); try { act.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } press(); });
    const offB = () => { btnDown = false; act.classList.remove('on'); }; for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) act.addEventListener(ev, offB);
    act.addEventListener('click', (e) => { if (e.detail === 0) { press(); btnDown = true; setTimeout(offB, 260); } });
    const box = h('div', { class: 'fl-ctl sf-ctl' }, pad, act), fade = h('div', { class: 'sf-fade' }), card = h('div', { class: 'sf-card sn-card', hidden: true, role: 'status' }), big = h('div', { class: 'sn-count', 'aria-live': 'assertive' });
    ui.root.append(box, fade, card, big);
    hud = { a, b, c, cl, stats, gauge, gl, gr, dot, power, bar, extra, pad, up, down, act, box, fade, card, big, label: '' }; void E;
  }
  const setAct = (icon, label, cls = '') => { const k = `${icon}${label}${cls}`; if (!hud || hud.label === k) return; hud.label = k; hud.act.className = `sf-act ${cls}${btnDown ? ' on' : ''}`; hud.act.replaceChildren(h('b', {}, icon), h('small', {}, label)); hud.act.setAttribute('aria-label', label); };
  const tell = (t) => { if (hud && hud.extra.textContent !== t) hud.extra.textContent = t; };
  const txt = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function pop(t, cls = '') { ui.root.querySelectorAll('.sf-pop').forEach((e) => e.remove()); const el = h('span', { class: `sf-pop ${cls}` }, t); ui.root.append(el); setTimeout(() => el.remove(), 1300); }
  function phase(p) {
    S.ph = p; S.pt = 0; if (!hud) return;
    hud.stats.hidden = !['go', 'ride', 'out'].includes(p); hud.box.hidden = p === 'score' || p === 'out'; hud.pad.hidden = p !== 'ride' && p !== 'ready' && p !== 'go'; hud.card.hidden = p !== 'score'; hud.gauge.hidden = !(p === 'ride' && (S.kind === 'bob' || S.kind === 'jump')); hud.power.hidden = true;
  }

  // ---------- 자판 ----------
  const KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'Enter', 'KeyC'];
  function onKey(e) {
    if (!S || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) || !KEYS.includes(e.code) || (e.code === 'Enter' && e.target && e.target.tagName === 'BUTTON')) return;
    e.preventDefault();
    if (e.type === 'keydown') { if (e.repeat) return; if (e.code === 'KeyC') toggleCam(); if (e.code === 'Space' || e.code === 'Enter') { if (S.ph === 'score') again(); else press(); } keys.add(e.code); } else keys.delete(e.code);
  }
  const inp = () => { const k = (c) => (keys.has(c) ? 1 : 0); return { x: clamp(stick.x + k('ArrowRight') + k('KeyD') - k('ArrowLeft') - k('KeyA'), -1, 1), y: clamp(stick.y + k('ArrowUp') + k('KeyW') - k('ArrowDown') - k('KeyS'), -1, 1), btn: btnDown || keys.has('Space') || keys.has('Enter') }; };
  const CAMS = ['뒤에서 봐요', '멀리서 봐요', '옆에서 봐요'];
  function toggleCam() { if (!S) return; S.cam = (S.cam + 1) % CAMS.length; pop(`👀 ${CAMS[S.cam]}`); S.camHard = true; }

  // ---------- 시작 ----------
  // o: { ev, gear, look: {color, pat}, easy, slope(자유롭게 타기), ride(리프트를 탈지), onRun(res, note), onEnd(sum), onMenu() }
  function start(o) {
    hill(true);
    const pl = v.player, E = EVENTS[o.ev], kind = o.ev === 'pipe' ? 'pipe' : o.ev === 'jump' ? 'jump' : o.ev === 'bob' ? 'bob' : 'slope', lane = o.ev === 'free' ? o.slope || 'easy' : E.lane;
    const gk = o.ev === 'jump' ? 'jski' : o.gear, rig = makeRig(scene, { kind: gk, color: o.look.color, pat: o.look.pat }), tk = TRACK_OF[gk];
    S = { o, ev: o.ev, kind, lane, gear: o.gear, easy: !!o.easy, rig, track: tk ? makeTrack(scene, tk) : null, cam: 0, pos: V3(), up: V3(0, 1, 0), yaw: 0, cy: 0, t: 0, ph: '', pt: 0, runs: [], shake: 0, sent: 0, dist: 1, tum: 0, cheer: 0, say: 0, zone: E.zone, best: null };
    begin('snow', `${E.icon} ${o.ev === 'free' ? laneOf[lane].name : o.ev === 'bob' ? GEAR[o.gear].name : E.name}`, game, [['eye', '시점', toggleCam]], -1);
    if (pl) { S.savedScale = pl.root.scale.x; rig.seat.add(pl.root); pl.root.position.set(0, 0, 0); pl.root.rotation.set(0, 0, 0); pl.root.scale.setScalar(rig.scale); rig.dress(pl, true); pl.pose = (av) => { if (S) S.rig.pose(av, S.dt || 0.016); }; }
    v.fadeFocusSaved = v.fadeFocus; v.fadeFocus = S.pos; v.bendK = 0;
    HILL.show(o.ev === 'free' ? (lane === 'easy' ? 'easy' : null) : o.ev);
    for (const g of guests) g.rig.root.visible = false;
    if (o.ev === 'sled') S.rivals = RIVALS.slice(0, 3).map(([it, name], i) => ({ ...petRig(it, [7, 3, 1][i], [4, 0, 5][i]), name }));
    buildHud(); ui.setMain('', { hidden: true }); document.body.classList.add('flying', 'surfing', 'snowing');
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
    setActivity('snow');
    if (o.ride && kind !== 'bob') up_(); else reset();
    S.camHard = true; place(0.016, true); frameCam(0.016, true);
  }
  // 리프트나 무빙워크를 타고 올라가는 길 (건너뛸 수 있다)
  function up_() {
    const L = laneOf[S.lane] || laneOf.steep, top = Math.min(S.kind === 'pipe' ? 250 : S.kind === 'jump' ? 250 : L.start, S.zone === 'sled' ? CARPET.u1 : 300); S.lift = { u: Math.max(S.zone === 'sled' ? CARPET.u0 : LIFTS[0].u0, top - (S.zone === 'sled' ? 40 : 62)), top, l: HILL.lifts[S.kind === 'slope' && S.lane !== 'steep' ? 0 : 1] };
    phase('lift'); S.rig.snap(S.zone === 'sled' ? 'cheer' : 'chair'); setAct('⏩', '바로 출발', 'soft'); tell(S.zone === 'sled' ? '무빙워크를 타고 올라가요' : '리프트를 타고 산 위로 올라가요');
  }
  function reset() {
    const o = S.o; S.R = null; S.finT = 0; S.tum = 0; S.cheer = 0; S.trick = 0; S.note = ''; if (S.track) S.track.clear(); spray.clear();
    HILL.show(o.ev === 'free' ? (S.lane === 'easy' ? 'easy' : null) : o.ev);
    if (S.kind === 'pipe') S.R = newPipe({ gear: S.gear, easy: S.easy }); else if (S.kind === 'jump') S.R = newJump({ easy: S.easy }); else if (S.kind === 'bob') S.R = newBob({ gear: S.gear, easy: S.easy }); else {
      const L = laneOf[S.lane]; S.R = newSlope({ ev: S.ev, lane: S.lane, gear: S.gear, easy: S.easy });
      if (S.rivals) { const slots = [-5.1, -1.7, 1.7, 5.1], me = 1 + (S.runs.length % 2); S.R.x = L.cx(S.R.u) + slots[me]; let k = 0; S.rivals.forEach((q, i) => { if (k === me) k++; q.R = newSlope({ ev: 'race', lane: 'sled', gear: 'sled', easy: true, x: L.cx(L.start) + slots[k] }); q.want = slots[k] * 0.9; q.goal = q.want; q.R.k = (S.easy ? [0.93, 0.97, 1.0] : [0.99, 1.03, 1.06])[i] + (Math.random() - 0.5) * 0.03; q.fast = i > 0; q.ice = i === 2 || Math.random() < 0.4; q.done = 0; k++; placeRig(q, 0.016, true); }); }
    }
    S.yaw = S.cy = 0; S.camHard = true; phase('ready'); S.rig.snap(idle()); hints(); if (S.kind === 'slope') { txt(hud.a, '0.0'); txt(hud.b, '0'); third(S.R); }
  }
  const idle = () => (S.kind === 'pipe' ? S.gear : S.kind === 'jump' ? 'inrun' : S.kind === 'bob' ? (S.gear === 'luge' ? 'lugesit' : 'run') : S.gear);
  function hints() {
    const lab = { slope: S.gear === 'tube' ? ['', '천천히'] : S.gear === 'sled' ? ['', '멈추기'] : ['몸 낮추기', '멈추기'], pipe: ['', ''], jump: ['몸 숙이기', '몸 들기'], bob: ['', ''] }[S.kind]; hud.up.textContent = lab[0]; hud.down.textContent = lab[1];
    hud.gl.textContent = S.kind === 'bob' ? '왼쪽' : '들림'; hud.gr.textContent = S.kind === 'bob' ? '오른쪽' : '숙임';
    setAct('🚦', '출발!', 'go');
    tell({ sled: '단추를 누르면 신호에 맞춰 함께 출발해요', tube: '눈꽃을 많이 모으며 내려가요', free: `${(laneOf[S.lane] || {}).name}: 마음대로 내려가요`, slalom: '빨강, 파랑 깃발 두 개 사이를 차례로 지나가요', down: '몸을 낮추면 빨라져요. 깃발 사이로 지나가요', park: '점프대에서 날아올라 조종간을 끌면 묘기가 나와요', pipe: '벽을 오를 때 단추를 누르고 있다가 벽 끝에서 놓아요', jump: '빨간 끝에 닿기 바로 전에 단추를 눌러 뛰어요', bob: S.gear === 'luge' ? '단추를 빠르게 눌러 손으로 얼음을 밀어요' : '단추를 빠르게 눌러 달리며 밀어요' }[S.ev]);
  }

  // ---------- 단추 ----------
  function press() {
    if (!S) return;
    if (S.ph === 'lift') { cut(reset); return; }
    if (S.ph === 'ready' && S.pt > 0.25 && !S.fading) { sfx.pop(); if (EVENTS[S.ev].by === 'time' && S.kind !== 'bob') { phase('go'); S.n = 4; } else launch(); }
  }
  function launch() { phase('ride'); btnDown = false; hud.act.classList.remove('on'); keys.delete('Space'); keys.delete('Enter'); if (S.kind === 'slope') { S.R.vu = S.gear === 'sled' || S.gear === 'tube' ? -3.2 : -4.4; if (S.rivals) for (const q of S.rivals) q.R.vu = -3; } sfx.whoosh(); if (S.kind !== 'bob') { hud.big.textContent = '출발!'; hud.big.className = 'sn-count go on'; setTimeout(() => hud && (hud.big.className = 'sn-count'), 700); } }
  function cut(fn) { if (S.fading) return; S.fading = true; hud.fade.classList.add('on'); setTimeout(() => { if (!S) return; S.fading = false; fn(); S.camHard = true; hud.fade.classList.remove('on'); }, 360); }

  // ---------- 때마다 ----------
  function step(dt) {
    S.pt += dt;
    if (S.ph === 'lift') { S.lift.u += dt * (S.zone === 'sled' ? 5 : 8); if (S.lift.u >= S.lift.top) cut(reset); return; }
    if (S.ph === 'go') { const n = 3 - Math.floor(S.pt / 0.75); if (n !== S.n) { S.n = n; if (n > 0) { hud.big.textContent = String(n); hud.big.className = 'sn-count'; void hud.big.offsetWidth; hud.big.className = 'sn-count on'; sfx.tick(); } else { sfx.ding(); launch(); } } return; }
    if (S.ph === 'ride') { const I = inp(); ({ slope: rideSlope, pipe: ridePipe, jump: rideJump, bob: rideBob })[S.kind](I, dt); return; }
    if (S.ph === 'out') { S.finT += dt; if (S.kind === 'slope') { coast(S.R, dt); if (S.gear === 'tube') S.R.rot += wrap(0.45 - S.R.rot) * Math.min(1, dt * 2.6); } else if (S.kind === 'pipe') { S.R.s += 5 * Math.max(0, 1 - S.finT / 1.6) * dt; S.R.a *= 1 - dt * 3; } else if (S.kind === 'jump') jumpStep(S.R, { x: 0, y: 0, btn: false }, dt); else bobStep(S.R, { x: 0, btn: false }, dt); if (S.rivals) rivals(dt); if (S.finT > (S.kind === 'bob' ? 1.5 : 2.1) && !S.fading) { phase('score'); card(S.last); } return; }
    if (S.ph === 'score' && S.rivals) rivals(dt);
  }
  function rivals(dt) {
    for (const q of S.rivals) { const R = q.R; if (R.done) coast(R, dt); else { slopeStep(R, rivalInput(q), dt); for (const e of R.ev_.splice(0)) if (e.k === 'pile') puff(e.x, e.u, 8); if (R.done) q.done = R.time; } }
    if (S.ph !== 'ride') return;
    const all = [S.R, ...S.rivals.map((q) => q.R)]; // 옆 썰매와 부딪치면 서로 밀려난다
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const a = all[i], b = all[j], dx = a.x - b.x; if (Math.abs(dx) < 0.78 && Math.abs(a.u - b.u) < 1.15 && !a.air && !b.air) { const s = Math.sign(dx) || 1, k = (0.78 - Math.abs(dx)) * 0.5; a.x += s * k; b.x -= s * k; if ((a.vx - b.vx) * s < 0) { const m = (a.vx + b.vx) / 2; a.vx = m + s * 1.2; b.vx = m - s * 1.2; if (i === 0) { sfx.bonk(); S.shake = 0.15; } } } }
  }
  const rank = () => 1 + S.rivals.filter((q) => (q.R.done ? (S.R.done ? q.R.time < S.R.time : true) : q.R.u < S.R.u)).length;
  function puff(x, u, n = 14, vx = 0, vu = 0, k = 1) { const s = toS(x, u), y = hgt(x, u); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.random() * 2.2 * k; spray.add(s.x, y + 0.12, s.z, Math.cos(a) * q + vx * 0.5, 1 + Math.random() * 2.4 * k, Math.sin(a) * q - vu * 0.5, 0.05 + Math.random() * 0.1 * k, 0.9); } }
  function trick(e) { // 내려앉은 묘기를 알린다
    const n = spinName(e), p = Math.round(trickPts(e)); S.cheer = 0.8;
    if (n) { pop(`${e.flip ? '🤸' : e.spin >= 540 ? '🌀' : '✨'} ${n} +${p}`); if (e.flip || e.spin >= 360) win(); else sfx.ding(); } else if (e.h > 0.9 || e.air > 0.8) { pop(`🕊️ ${e.d ? `${e.d}m 날았어요` : `${e.h}m 떠올랐어요`}`); sfx.ding(); } else sfx.land();
    S.spinMax = Math.max(S.spinMax || 0, e.spin); S.flipMax = Math.max(S.flipMax || 0, e.flip);
  }
  function third(R) { // 화면 위 셋째 칸: 종목마다 다른 숫자
    const gs = gatesOf(S.ev), fl = S.ev === 'tube' || (S.ev === 'free' && S.lane === 'easy');
    if (S.rivals) { txt(hud.cl, '순위'); txt(hud.c, `${rank()}/4`); } else if (gs) { txt(hud.cl, '깃발'); txt(hud.c, `${R.gi - R.miss}/${gs.length}`); } else if (fl) { txt(hud.cl, '눈꽃'); txt(hud.c, `${R.items.size}/${FLAKES[S.lane].length}`); } else if (S.ev === 'park') { txt(hud.cl, '점수'); txt(hud.c, parkScore(R).toFixed(0)); } else { txt(hud.cl, '남은 길'); txt(hud.c, `${Math.max(0, Math.round(R.u - laneOf[S.lane].fin))}m`); }
  }
  function rideSlope(I, dt) {
    const R = S.R, was = R.down; slopeStep(R, I, dt); if (S.rivals) rivals(dt);
    for (const e of R.ev_.splice(0)) {
      if (e.k === 'land') { trick(e); puff(R.x, R.u, Math.min(26, 8 + e.hit * 2), R.vx, R.vu); S.shake = Math.min(0.35, e.hit * 0.03); } else if (e.k === 'fall') { pop('❄️ 데굴데굴!'); sfx.bonk(); puff(R.x, R.u, 34, R.vx * 0.6, R.vu * 0.6, 1.4); S.shake = 0.4; S.tum = 0; } else if (e.k === 'up') { pop('💪 툭툭 털고 다시!'); sfx.hop(); } else if (e.k === 'air') { if (e.v > 7) sfx.whoosh(); } else if (e.k === 'hop') sfx.jump(); else if (e.k === 'net') { sfx.boing(); S.shake = 0.2; pop('🥅 그물이 받아 줬어요'); } else if (e.k === 'pile') { sfx.crash(true); puff(e.x, e.u, 30, R.vx * 0.4, R.vu * 0.4, 1.3); pop('❄️ 눈더미에 퐁!'); S.shake = 0.3; } else if (e.k === 'ice') { sfx.boost(); pop('🧊 쌔앵!'); } else if (e.k === 'whirl') sfx.whoosh(); else if (e.k === 'flake') { const f = HILL.flakes[S.lane === 'tube' ? 'tube' : 'easy']; if (f) f.off.add(e.i); sfx.fruit(); puff(R.x, R.u, 5); } else if (e.k === 'gate') { if (e.brush) { sfx.clack(); puff(R.x, R.u, 6); } else sfx.tick(); } else if (e.k === 'miss') { pop('🚩 깃발을 놓쳤어요 +2초'); sfx.fail(); } else if (e.k === 'railOn') { sfx.clack(); } else if (e.k === 'rail') { pop(`${e.kind === 'box' ? '📦 상자' : '🛤️ 레일'} 타기${e.side ? ' · 옆으로!' : ''} +${Math.round(trickPts({ rail: e.kind, t: e.t, side: e.side }))}`); sfx.ding(); } else if (e.k === 'finish') { finish(); return; }
    }
    if (was > 0 && R.down <= 0) S.tum = 0;
    const v2 = Math.hypot(R.vx, R.vu), G = GEAR[S.gear], free = S.gear === 'ski' || S.gear === 'board';
    txt(hud.a, R.t.toFixed(1)); txt(hud.b, String(Math.round(R.v * 3.6)));
    third(R);
    if (S.gear === 'tube') setAct('🌀', '빙글!'); else if (S.gear === 'sled') setAct('💨', '몸 낮추기', R.tuck ? 'on' : ''); else if (R.air) setAct('✋', '잡기', R.grabbing ? 'on' : 'tap'); else setAct('🦘', '뛰기');
    hud.power.hidden = !(free && R.charge > 0.05); if (!hud.power.hidden) { hud.bar.style.width = `${R.charge * 100}%`; hud.power.classList.toggle('full', R.charge >= 0.98); }
    tell(R.down > 0 ? '' : R.off > 0.3 ? '깊은 눈이라 느려져요. 다진 눈으로 돌아가요' : R.air && free && R.airT + (S.left = timeLeft(R)) > 0.7 ? '옆으로 끌면 돌고, 위아래로 끌면 뒤집어요' : R.t < 5 && free ? '옆으로 끌면 돌아요. 위로 끌면 몸을 낮춰 빨라져요' : R.t < 5 && S.gear === 'sled' ? '몸을 기울여 눈더미를 비키고 파란 얼음판을 밟아요' : R.t < 5 && S.gear === 'tube' ? '옆으로 끌면 벽을 타고 올라가요' : v2 < 2 && R.t > 3 ? '산 아래쪽으로 돌면 다시 미끄러져요' : S.ev === 'park' && !R.air && RNEAR(R) ? RNEAR(R) : ''); void G;
  }
  const RNEAR = (R) => { const k = [[196, '작은'], [142, '가운데'], [76, '큰']].find(([u]) => R.u > u && R.u - u < 22); return k ? `${k[1]} 점프대가 다가와요! 끝에서 단추를 놓으면 더 높이 떠요` : (R.u > 172 && R.u < 186) || (R.u > 112 && R.u < 124) ? '양옆 레일과 상자 위로 올라타 봐요' : ''; };
  function ridePipe(I, dt) {
    const R = S.R; pipeStep(R, I, dt);
    for (const e of R.ev_.splice(0)) { if (e.k === 'air') sfx.whoosh(); else if (e.k === 'pump') { if (e.q > 0.75) { pop('💪 딱 맞았어요!'); sfx.jump(); } else if (e.q > 0.2) sfx.jump(); else pop('조금 일러요'); } else if (e.k === 'land') { trick({ ...e, spin: e.spin > 180 ? e.spin : 0 }); S.spinMax = Math.max(S.spinMax || 0, e.spin); const p = pipePos(R); for (let i = 0; i < 9; i++) { const s = toS(p.x, p.u); spray.add(s.x, p.y + 0.1, s.z, -R.w * (1 + Math.random() * 2), 0.6 + Math.random() * 1.6, 1.5 + Math.random() * 2, 0.05 + Math.random() * 0.07, 0.7); } } else if (e.k === 'fall') { pop('❄️ 데굴데굴!'); sfx.bonk(); S.shake = 0.4; S.tum = 0; } else if (e.k === 'up') { pop('💪 툭툭 털고 다시!'); sfx.hop(); } else if (e.k === 'finish') { finish(); return; } }
    txt(hud.a, R.t.toFixed(1)); txt(hud.b, String(Math.round(R.v * 3.6))); txt(hud.cl, R.air ? '높이' : '점수'); txt(hud.c, R.air ? `${R.h.toFixed(1)}m` : pipeScore(R).toFixed(0));
    const upw = R.a * R.va > 0; setAct(R.air ? '✋' : '🦵', R.air ? '잡기' : R.charge > 0.3 && upw ? '벽 끝에서 놓기!' : '무릎 굽히기', R.air ? (R.grabbing ? 'on' : 'tap') : R.charge > 0.3 && upw && Math.abs(R.a) / PIPE.L > 0.6 ? 'now' : '');
    hud.power.hidden = R.air || R.charge < 0.05; if (!hud.power.hidden) { hud.bar.style.width = `${R.charge * 100}%`; hud.power.classList.toggle('full', R.charge >= 0.98); }
    tell(R.air ? '옆으로 끌면 돌고, 위아래로 끌면 뒤집어요' : R.hits < 3 ? '벽을 오를 때 누르고, 파란 벽 끝에서 놓아요' : '');
  }
  function rideJump(I, dt) {
    const R = S.R; jumpStep(R, I, dt);
    for (const e of R.ev_.splice(0)) { if (e.k === 'leap') { sfx.jump(); S.leap = Math.abs(e.d - 0.9) < 1.4 ? '딱 맞게 뛰었어요!' : e.d > 0.9 ? '조금 일찍 뛰었어요' : '조금 늦었어요'; } else if (e.k === 'fly') { sfx.whoosh(); pop(`🦅 ${S.leap || (S.easy ? '날아올라요!' : '단추를 안 눌렀어요')}`); } else if (e.k === 'tele') { if (e.h < 3) sfx.pop(); } else if (e.k === 'touch') { const s = toS(JUMP.cx, R.u); for (let i = 0; i < 30; i++) spray.add(s.x + (Math.random() - 0.5), R.y + 0.1, s.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2.4, R.v * 0.4 + Math.random() * 2, 0.06 + Math.random() * 0.1, 0.9); S.shake = 0.3; pop(`${R.dist.toFixed(1)}m! ${e.q > 0.55 ? '🤸 텔레마크 멋져요' : ''}`); if (R.dist >= JUMP.K) win(); else sfx.ding(); if (R.fell) { S.tum = 0.01; sfx.bonk(); } R.cheerAt = 1; } else if (e.k === 'finish') { finish(); return; } }
    txt(hud.a, R.t.toFixed(1)); txt(hud.b, String(Math.round(R.v * 3.6))); txt(hud.cl, R.ph === 'out' ? '거리' : '높이'); txt(hud.c, R.ph === 'out' ? `${R.dist.toFixed(1)}m` : `${Math.max(0, R.ph === 'fly' ? R.hgt || 0 : R.y - hgt(JUMP.cx, R.u)).toFixed(0)}m`);
    if (R.ph === 'in') { const d = R.u - JUMP.lip, now = d < 7; setAct('🦘', now ? '지금 뛰기!' : '뛰기', now ? 'now' : ''); tell(now ? '지금이에요!' : '몸을 낮춰 빨라져요. 끝에서 단추를 눌러요'); } else if (R.ph === 'fly') { const land = -R.vy > 0 ? (R.hgt || 9) / Math.max(1, -R.vy - R.v * 0.35) : 9; setAct('🤸', '착지 자세', R.tele ? 'on' : land < 0.75 ? 'now' : ''); tell(R.tele ? '두 팔을 벌리고 한 발을 앞으로!' : land < 0.75 ? '지금 단추를 눌러 내려앉을 준비!' : '흰 점이 초록 칸에 머물게 몸을 숙이고 들어요'); } else { setAct('🦅', '', 'soft'); tell(''); }
    hud.gauge.hidden = R.ph !== 'fly'; hud.dot.style.left = `${clamp(50 + R.lean * 42, 3, 97)}%`;
  }
  function rideBob(I, dt) {
    const R = S.R; bobStep(R, I, dt);
    for (const e of R.ev_.splice(0)) { if (e.k === 'push') { sfx.step('', true); S.rig.runV = 13; } else if (e.k === 'on') { sfx.whoosh(); pop(S.gear === 'bob' ? '🚀 올라타요!' : S.gear === 'luge' ? '🦶 누워요!' : '🪖 엎드려요!'); } else if (e.k === 'wall') { sfx.bonk(); S.shake = 0.3; pop('💥 벽에 쿵!'); } else if (e.k === 'finish') { finish(); return; } }
    txt(hud.a, R.t.toFixed(2)); txt(hud.b, String(Math.round(R.v * 3.6)));
    if (R.ph === 'push') { txt(hud.cl, '밀기'); txt(hud.c, `${Math.max(0, Math.ceil(BOB.push - R.s))}m`); setAct(S.gear === 'luge' ? '🖐️' : '🏃', '밀기!', 'tap'); hud.gauge.hidden = true; hud.power.hidden = false; hud.bar.style.width = `${clamp(R.v / 9, 0, 1) * 100}%`; tell('단추를 빠르게 눌러요! 세게 밀수록 빨라져요'); } else { hud.gauge.hidden = false; hud.power.hidden = true; txt(hud.cl, '줄 타기'); txt(hud.c, `${Math.round((R.best / (R.bestN || 1)) * 100)}점`); setAct('🧊', '흔들림 잡기', btnDown ? 'on' : ''); hud.dot.style.left = `${clamp(50 - (R.miss || 0) * 38, 3, 97)}%`; const q = bobAt(R.s + R.v * 0.7), k = q.k; tell(R.t < 9 || Math.abs(R.miss || 0) > 0.45 ? '흰 점이 초록 칸에 오게 끌어요. 가장 빠른 줄이에요' : Math.abs(k) > 0.03 ? (k > 0 ? '왼쪽 굽이예요' : '오른쪽 굽이예요') : ''); }
  }

  // ---------- 끝 ----------
  function finish() {
    const R = S.R, E = EVENTS[S.ev], km = Math.round((R.vmax || 0) * 3.6);
    let val = null; const info = { vmax: km, spin: S.spinMax || 0, flip: S.flipMax || 0, easy: S.easy };
    if (S.ev === 'sled') { val = R.time; info.rank = rank(); } else if (S.ev === 'slalom' || S.ev === 'down') { val = R.time; info.miss = R.miss; } else if (S.ev === 'bob') val = R.time; else if (S.ev === 'tube') { val = tubeScore(R); info.flakes = R.items.size; } else if (S.ev === 'park') val = parkScore(R); else if (S.ev === 'pipe') val = pipeScore(R); else if (S.ev === 'jump') { val = R.fell ? Math.max(1, jumpScore(R) - 15) : jumpScore(R); info.dist = R.dist; }
    const res = { ev: S.ev, gear: S.gear, slope: S.lane, val: val == null ? null : Math.round(E.by === 'time' ? val * 1000 : val * 10), secs: Math.round((R.time || R.t) * 100) / 100, falls: R.falls || 0, ...info };
    const prev = S.runs.filter((r) => r.val != null).map((r) => r.val); res.top = val != null && prev.length > 0 && (E.by === 'time' ? res.val < Math.min(...prev) : res.val > Math.max(...prev));
    S.last = res; S.runs.push(res); S.spinMax = S.flipMax = 0; S.leap = ''; phase('out'); tell(''); if (S.kind === 'slope') S.fs = R.x > laneOf[S.lane].cx(R.u) + 1 ? -1 : 1;
    if (S.kind === 'slope' && !R.air) S.cheer = 9; if (S.kind === 'bob') S.cheer = 9;
    if (S.ev === 'sled') pop(res.rank === 1 ? '🥇 1등으로 들어왔어요!' : `${['', '', '🥈', '🥉', '🎽'][res.rank]} ${res.rank}등으로 들어왔어요`); else if (S.kind !== 'jump') pop('🏁 도착!'); if (S.ev !== 'sled' || res.rank === 1) win(); else sfx.ding();
    if (S.o.onRun) S.o.onRun(res, (t) => { if (S && S.last === res) { S.note = t; const n = hud && hud.card.querySelector('.sf-sum'); if (n) { n.textContent = t; n.hidden = !t; } } });
  }
  function card(r) {
    const E = EVENTS[S.ev], R = S.R, li = (a, b) => h('li', {}, h('span', {}, a), h('b', {}, b)), L = [];
    const head = { sled: r.rank === 1 ? '숲 친구들을 모두 앞질렀어요!' : `넷 가운데 ${r.rank}등이에요`, tube: r.flakes >= 24 ? '눈꽃을 하나도 놓치지 않았어요!' : `눈꽃 ${r.flakes}개를 모았어요`, bob: `${GEAR[S.gear].name}로 얼음길을 끝까지 달렸어요`, free: `${(laneOf[S.lane] || {}).name}를 다 내려왔어요`, slalom: r.miss ? `깃발 ${r.miss}개를 놓쳐 ${r.miss * 2}초를 더했어요` : '깃발을 하나도 놓치지 않았어요!', down: r.miss ? `깃발 ${r.miss}개를 놓쳐 ${r.miss * 2}초를 더했어요` : '가장 가파른 슬로프를 내려왔어요!', park: '점프 놀이터를 다 내려왔어요', pipe: `벽을 ${R.hits || 0}번 오르내렸어요`, jump: `${(r.dist || 0).toFixed(1)}미터를 날았어요` }[S.ev];
    if (E.by !== 'time') L.push(li('걸린 시간', `${r.secs.toFixed(1)}초`)); L.push(li('가장 빠를 때', `${r.vmax}km/h`)); if (S.kind === 'jump') L.push(li('거리', `${r.dist.toFixed(1)}m`), li('자세', `${(R.style * 2).toFixed(0)}/40점`)); if (S.kind === 'bob') L.push(li('줄 타기', `${Math.round((R.best / (R.bestN || 1)) * 100)}점`), li('벽에 닿은 횟수', `${R.hit}번`)); if (S.kind === 'pipe') L.push(li('가장 높이', `${Math.max(0, ...R.pts.map((p) => p.h)).toFixed(1)}m`)); if (S.ev === 'park') L.push(li('묘기', `${R.pts.length}번`)); if (r.falls) L.push(li('넘어짐', `${r.falls}번`)); if (S.ev === 'free' && S.lane === 'easy') L.push(li('눈꽃', `${R.items.size}개`));
    const tr = S.ev === 'park' || S.ev === 'pipe' ? R.pts.map((p) => (p.rail ? `${p.rail === 'box' ? '상자' : '레일'}${p.side ? ' 옆으로' : ''}` : spinName({ ...p, spin: p.half && p.spin <= 180 ? 0 : p.spin }))).filter(Boolean).slice(0, 8) : [];
    hud.card.replaceChildren(...[
      r.val != null ? h('div', { class: 'sf-score' }, h('b', {}, E.by === 'time' ? (r.val / 1000).toFixed(2) : (r.val / 10).toFixed(1)), h('small', {}, E.by === 'time' ? '초' : '점')) : h('div', { class: 'sf-score' }, h('b', {}, '🏔️')),
      h('p', { class: 'sf-big' }, r.top ? `오늘 가장 좋은 기록이에요! ${head}` : head), h('p', { class: 'sf-small' }, tipOf(r)), h('ul', { class: 'sf-list' }, L), tr.length ? h('p', { class: 'sf-tr' }, tr.map((t) => h('span', {}, t))) : null, h('p', { class: 'sf-sum', hidden: !S.note }, S.note || ''),
      h('div', { class: 'row sn-row' }, h('button', { type: 'button', class: 'btn btn-go', onclick: again }, '다시 타기'), S.o.onMenu ? h('button', { type: 'button', class: 'btn btn-soft', onclick: menu }, '다른 종목') : null)].filter(Boolean));
  }
  function tipOf(r) {
    const R = S.R;
    if (S.ev === 'sled') return r.rank === 1 ? '파란 얼음판을 밟으면 더 빨라져요.' : '눈더미를 비키고, 곧은 길에서는 몸을 낮춰 봐요.';
    if (S.ev === 'tube') return '벽을 타고 오르면 다음 눈꽃 쪽으로 저절로 미끄러져 내려와요.';
    if (S.ev === 'bob') return R.hit ? '굽이에 들기 전에 미리 조종간을 살짝 끌어 봐요.' : '흰 점이 초록 칸에 오래 머물수록 빨라져요.';
    if (S.ev === 'slalom') return r.miss ? '깃발을 지나기 전에 다음 깃발 쪽으로 미리 돌기 시작해요.' : '깃발에 바짝 붙어 돌면 길이 짧아져 더 빨라져요.';
    if (S.ev === 'down') return '몸을 낮추면 바람을 덜 받아 빨라져요.';
    if (S.ev === 'park') return r.falls ? '내려앉기 전에 조종간을 놓으면 몸이 바로 서요.' : '여러 가지 묘기를 섞으면 점수가 커져요.';
    if (S.ev === 'pipe') return '벽 끝 바로 앞에서 단추를 놓을수록 더 높이 솟아요.';
    if (S.ev === 'jump') return r.dist >= JUMP.K ? '기준점인 빨간 줄을 넘었어요!' : '도약대 끝에 닿기 바로 전에 뛰면 더 멀리 날아요.';
    return '슬로프마다 가파르기가 달라요.';
  }
  function again() { if (!S || S.ph !== 'score' || S.fading) return; sfx.tick(); cut(reset); }
  function menu() { const cb = S && S.o.onMenu; quit(); if (cb) cb(); }

  // ---------- 자리 놓기 ----------
  const qA = new THREE.Quaternion(), M4 = new THREE.Matrix4(), bx = V3(), by = V3(), bz = V3(), tq = V3();
  const basis = (f, n) => { by.copy(n).normalize(); bz.copy(f).addScaledVector(by, -f.dot(by)).normalize(); bx.crossVectors(by, bz); return qA.setFromRotationMatrix(M4.makeBasis(bx, by, bz)); };
  function place(dt, hard) {
    const rig = S.rig, R = S.R;
    if (S.ph === 'lift') {
      const L = S.lift; if (S.zone === 'sled') { const u = L.u, s = toS(CARPET.x, u); S.pos.set(s.x, hgt(CARPET.x, u) + 0.18, s.z); rig.gearG.visible = false; rig.mode = 'ski'; rig.put(S.pos, Math.PI, UP, { dt, hard }); return; }
      const t = 0.48 * clamp((L.u - L.l.u0) / (L.l.u1 - L.l.u0), 0, 1); HILL.liftAt(L.l, t, tq); S.chair = S.chair || HILL.chair(); S.chair.visible = true; S.chair.position.copy(tq); S.pos.set(tq.x + SNOW_O.x, tq.y - 1.93, tq.z + SNOW_O.z - FOOT); rig.mode = 'chair'; rig.put(S.pos, Math.PI, UP, { dt, hard }); rig.gearG.visible = S.gear !== 'sled'; seatChair(true); return;
    }
    seatChair(false); rig.gearG.visible = true; if (S.chair) S.chair.visible = false; if (!R) return;
    if (S.kind === 'slope') {
      const s = toS(R.x, R.u), [gx, gu] = R.air ? [0, 0.1] : grad(R.x, R.u); S.pos.set(s.x, R.y, s.z); S.up.set(-gx, 1, gu).normalize();
      const fallen = R.down > 0; if (fallen) S.tum += dt * 9 * clamp(R.down, 0, 1); const slipK = S.gear === 'board' ? 0.7 : 0.35;
      S.yaw = S.gear === 'tube' ? 0 : R.th + (S.ph === 'out' ? clamp(R.slip, -1.2, 1.2) : clamp(R.slip * slipK, -0.7, 0.7)) + (R.rail ? (R.board || 0) * 1 : 0);
      rig.edge = -R.tilt * 0.35; rig.put(S.pos, S.yaw, S.up, { lean: S.gear === 'tube' ? 0 : -R.tilt * (S.gear === 'sled' ? 0.3 : 0.62), spin: R.spin, flip: fallen ? S.tum : R.flip, face: R.face, rot: S.gear === 'tube' ? R.rot : 0, dt, hard });
      rig.mode = slopeMode(R, fallen);
      if (S.track) S.track.add(S.pos, S.yaw, !R.air && !fallen && !R.rail && S.ph !== 'ready', Math.min(0.5, Math.abs(Math.sin(R.slip)) * (S.gear === 'board' ? 0.55 : 0.3)), ground);
      const hard2 = Math.abs(Math.sin(R.slip)) * R.v + Math.abs(R.tilt) * R.v * 0.35; // 눈보라: 옆으로 밀리거나 날을 세울 때 바깥쪽으로 튄다
      if (!R.air && !R.rail && (S.ph === 'ride' || S.ph === 'out') && R.v > 2.5) { const n = hard2 > 2.4 ? Math.min(6, hard2 / 2.2) : Math.random() < R.v * dt * 2.2 ? 1 : 0, side = R.tilt > 0 ? 1 : -1; for (let i = 0; i < n; i++) { const k = Math.random() - 0.5; spray.add(S.pos.x + Math.sin(S.yaw) * k, S.pos.y + 0.05, S.pos.z + Math.cos(S.yaw) * k, (R.vx * 0.55) - side * Math.cos(S.yaw) * (0.6 + Math.random() * hard2 * 0.32), 0.7 + Math.random() * (0.8 + hard2 * 0.22), -R.vu * 0.55 + side * Math.sin(S.yaw) * Math.random() * 2, 0.04 + Math.random() * 0.09, 0.7); } }
    } else if (S.kind === 'pipe') {
      const p = pipePos(R), s = toS(p.x, p.u), sl = Math.atan(PIPE.slope), D = tq.set(0, -Math.sin(sl), Math.cos(sl)), ct = Math.cos(p.t), st = Math.sin(p.t); S.pos.set(s.x, p.y, s.z);
      const lat = V3(ct, st, 0), N = V3(-st, ct, ct * Math.sin(sl)); let spin = 0;
      if (R.air) { const vh = Math.max(1, Math.sqrt(2 * 9.4 * R.amp)), b = Math.atan2(R.vs, vh), T = (2 * vh) / 9.4, f = lat.multiplyScalar(R.w * vh).addScaledVector(D, R.vs); N.lerp(UP, 0.3 * Math.sin(clamp(R.airT / T, 0, 1) * Math.PI)).normalize(); basis(f, N); spin = -(R.spin - R.w * 2 * b * Math.min(1, R.airT / T)); } else basis(lat.multiplyScalar(S.ph === 'ready' ? 0.4 : R.va || 0.1).addScaledVector(D, R.vs), N);
      if (R.down > 0) S.tum += dt * 9; else S.tum = 0; rig.putQ(S.pos, qA, { spin, flip: R.down > 0 ? S.tum : R.flip, dt }); rig.edge = 0; const bd = S.gear === 'board';
      rig.mode = R.down > 0 ? 'fall' : S.ph === 'out' ? 'cheer' : R.air ? (R.grabbing ? (bd ? 'boardgrab' : 'skigrab') : bd ? 'boardair' : 'skiair') : btnDown || R.charge > 0.05 ? (bd ? 'boardcrouch' : 'skicrouch') : bd ? 'board' : 'ski';
    } else if (S.kind === 'jump') {
      const s = toS(JUMP.cx, R.u); S.pos.set(s.x, R.y + 0.04, s.z); let pitch;
      if (R.ph === 'fly') { pitch = Math.atan2(R.vy, -R.vu) + 0.3 + (S.fp = (S.fp || 0) + (-R.lean * 0.35 - (S.fp || 0)) * Math.min(1, dt * 6)); rig.vee = R.tele ? 0.02 : 0.3 * clamp(R.air * 3, 0, 1); rig.split = R.tele ? 0.3 : 0; rig.mode = R.tele ? 'tele' : 'fly'; } else { pitch = -Math.atan(R.m || 0.3); rig.vee = 0; rig.split = R.ph === 'out' && !R.fell ? 0.3 * clamp(1.7 - (R.out || 0), 0, 1) : 0; rig.mode = R.ph === 'in' ? 'inrun' : R.fell && R.out < 1.4 ? 'fall' : R.out < 0.9 ? 'tele' : 'cheer'; if (R.fell && R.out < 1.4) S.tum += dt * 8; else S.tum = 0; }
      S.up.set(0, Math.cos(pitch), -Math.sin(pitch)); rig.put(S.pos, 0, S.up, { flip: S.tum, dt, hard }); if (S.track) S.track.add(S.pos, 0, R.ph === 'out', 0, ground);
      if (R.ph === 'out' && R.v > 4 && Math.random() < 0.8) spray.add(S.pos.x + (Math.random() - 0.5) * 0.5, S.pos.y + 0.05, S.pos.z - 0.5, (Math.random() - 0.5) * 2, 0.8 + Math.random() * 1.4, R.v * 0.4, 0.05 + Math.random() * 0.08, 0.7);
    } else {
      const b = bobAt(R.s), a = R.ph === 'push' ? 0 : R.a, cr = BOB.R - 0.04, c = Math.cos(b.th), sn = Math.sin(b.th), lat = cr * Math.sin(a), s = toS(b.x + c * lat, b.u + sn * lat); S.pos.set(s.x, b.y + BOB.R - cr * Math.cos(a), s.z);
      const f = V3(sn, -b.m, c), N = V3(-Math.sin(a) * c, Math.cos(a), Math.sin(a) * sn); f.x += c * clamp((R.av || 0) / Math.max(4, R.v), -0.2, 0.2) * 1.2; f.z -= sn * clamp((R.av || 0) / Math.max(4, R.v), -0.2, 0.2) * 1.2; basis(f, N); rig.putQ(S.pos, qA, { dt }); S.bobTh = b.th;
      rig.runV = (rig.runV || 0) * Math.exp(-dt * 1.2); rig.run += dt * (R.ph === 'push' && S.ph === 'ride' ? 4 + rig.runV : 0);
      const push = R.ph === 'push'; rig.mode = push ? (S.gear === 'luge' ? 'lugesit' : 'run') : S.cheer > 0 && S.ph === 'out' && S.gear === 'bob' ? 'sitcheer' : S.gear === 'bob' ? 'bob' : S.gear;
      if (!push && R.v > 6 && Math.random() < R.v * dt * 1.6) spray.add(S.pos.x - sn * 0.7, S.pos.y + 0.04, S.pos.z - c * 0.7, (Math.random() - 0.5) * 1.6, 0.5 + Math.random(), (Math.random() - 0.5) * 1.6, 0.03 + Math.random() * 0.04, 0.5);
    }
    if (S.rivals && S.ph !== 'lift') for (const q of S.rivals) if (q.R) placeRig(q, dt, hard);
    S.cheer = Math.max(0, S.cheer - dt);
  }
  function seatChair(on) { const g = S.rig.gearG; g.position.set(0, on ? -0.34 : 0, on ? 0.3 : 0); }
  function slopeMode(R, fallen) {
    const g = S.gear; if (g === 'tube') return 'tube'; if (g === 'sled') return S.ph === 'out' && R.v < 7 ? 'sitcheer' : R.tuck && S.ph === 'ride' ? 'sledtuck' : 'sled';
    if (fallen) return 'fall'; if (S.ph === 'out' && R.v < 4) return 'cheer'; const b = g === 'board'; if (R.rail) return b ? 'rail' : 'skicrouch';
    if (R.air && R.airT > 0.12) return R.grabbing ? (b ? 'boardgrab' : 'skigrab') : b ? 'boardair' : 'skiair'; if (R.charge > 0.05) return b ? 'boardcrouch' : 'skicrouch'; if (R.tuck) return b ? 'boardcrouch' : 'skituck'; return Math.abs(R.tilt) > 0.55 ? (b ? 'boardcrouch' : 'skicrouch') : b ? 'board' : 'ski';
  }

  // ---------- 카메라 ----------
  const camPos = V3(), camLook = V3(), cp = V3(), cl = V3();
  function frameCam(dt, hard) {
    const p = S.pos, R = S.R, tall = v.camera && v.camera.aspect < 0.8 ? 1.3 : 1, k = (r) => (hard ? 1 : 1 - Math.exp(-dt * r));
    if (S.ph === 'lift') { if (S.zone === 'sled') { cp.set(p.x + 3.4 * tall, p.y + 2.6, p.z + 5.6 * tall); cl.set(p.x - 0.3, p.y + 1.1, p.z - 3); } else { cp.set(p.x + (tall > 1 ? 3.6 : 4.2), p.y + 1.7, p.z + 5.2 * tall * (tall > 1 ? 1.15 : 1)); cl.set(p.x - 0.6, p.y + 0.5, p.z - (tall > 1 ? 0.7 : 3.5)); } } else if (S.kind === 'slope') {
      const vel = Math.hypot(R.vx, R.vu), dir = vel > 2 ? clamp(Math.atan2(R.vx, -R.vu), -1.1, 1.1) * 0.62 : 0, gate = S.ev === 'slalom' ? 0.5 : 1; S.cy += (dir * gate - S.cy) * k(3.2);
      const D = (S.cam === 1 ? 10.5 : S.cam === 2 ? 6.5 : 7.2 + vel * 0.09) * tall, H = S.cam === 1 ? 5.2 : S.cam === 2 ? 2.2 : 2.7 + vel * 0.035; S.fy = S.fy == null || hard ? p.y : S.fy + (p.y - S.fy) * k(R.air ? 7 : 14);
      const yaw = S.cam === 2 ? S.cy + 1.35 : S.cy, sx = Math.sin(yaw), cz = Math.cos(yaw); cp.set(p.x - sx * D, 0, p.z - cz * D); const gy = ground(cp.x, cp.z); cp.y = Math.max(gy + 1.1, (S.cam === 2 ? S.fy : gy * 0.55 + (S.fy + D * 0.24) * 0.45) + H * (tall > 1 ? 1.2 : 1)); const ah = S.cam === 2 ? 1 : 4.2; cl.set(p.x + Math.sin(S.cy) * ah, S.fy + 0.95 - (S.cam === 2 ? 0 : ah * 0.16), p.z + Math.cos(S.cy) * ah);
      if (S.ph === 'out' || S.ph === 'score') { const a = clamp(S.ph === 'score' ? 1 : S.finT / 1.6, 0, 1), e = a * a * (3 - 2 * a); const sd = S.fs || 1; tq.set(p.x + 2.6 * sd, p.y + 1.7, p.z + 5.4 * tall); cp.lerp(tq, e); cp.x += Math.sin(e * Math.PI) * 5.2 * sd; cp.y += Math.sin(e * Math.PI) * 0.6; tq.set(p.x, p.y + 0.95, p.z); cl.lerp(tq, Math.min(1, a * 2.4)); } // 앞으로 돌아 나올 때 아이 옆을 넓게 돈다. 숲이 있는 가장자리 말고 슬로프 가운데 쪽으로 돈다
    } else if (S.kind === 'pipe') {
      const u = PIPE.u1 - R.s / Math.hypot(1, PIPE.slope), D = (S.cam === 1 ? 14 : 8.6) * tall, s = toS(PIPE.cx, u + D), side = S.cam === 2 ? 5.5 : 0; cp.set(s.x + (p.x - s.x) * (tall > 1 ? 0.6 : 0.3) + side, pipeDeck(u + D) + (S.cam === 1 ? 3.6 : 1.5) + (R.air ? R.h * 0.35 : 0), s.z); S.cx = (S.cx == null || hard ? p.x : S.cx + (p.x - S.cx) * k(4)); cl.set(s.x + (S.cx - s.x) * (tall > 1 ? 0.97 : 0.72), pipeDeck(u) - 1 + (R.air ? R.h * 0.55 : 0), toS(0, u - 1.5).z);
      if (S.ph === 'out' || S.ph === 'score') { cp.set(p.x + 2.4, p.y + 1.9, p.z + 5.4 * tall); cl.set(p.x, p.y + 0.9, p.z); }
    } else if (S.kind === 'jump') {
      if (R.ph === 'in') { const cu = R.u + 5.2 * tall; cp.set(p.x + 0.9, Math.max(p.y + 2.4, jumpIn(Math.min(JUMP.topU, cu)) + 2.3 + clamp((cu - JUMP.topU) / 5, 0, 1) * 1.7), p.z - 5.2 * tall); cl.set(p.x, p.y - 1.4, p.z + 6); if (S.cam === 2) { cp.set(p.x + 8, p.y + 1.6, p.z + 2); cl.set(p.x, p.y + 0.4, p.z); } } else if (R.ph === 'fly') { const a = clamp(R.air * 1.1, 0, 1), sd = S.cam === 1 ? 13 : 7.2; cp.set(p.x + 1.6 + a * (sd - 1.6) * (tall > 1 ? 0.8 : 1), p.y + 2.8 - a * 1.2, p.z - 5.2 * tall + a * 2.2); cl.set(p.x, p.y - 0.6 + a * 0.6, p.z + 6 - a * (tall > 1 ? 5.3 : 4)); } else { const a = clamp((R.out || 0) * 0.9, 0, 1); cp.set(p.x + 7 - a * 4, p.y + 2 + a * 0.2, p.z - 3 * tall + a * 9 * tall); cl.set(p.x, p.y + 0.8, p.z + 1 - a); }
      cp.y = Math.max(cp.y, ground(cp.x, cp.z) + 0.8);
    } else {
      const lie = S.gear !== 'bob' && R.ph !== 'push', D = (S.cam === 1 ? 9 : lie ? 5.6 : 5.4) * tall, b = bobAt(Math.max(0, R.s - D)), q = bobAt(R.s + 5.5), s = toS(b.x, b.u), w = toS(q.x, q.u); cp.set(s.x, b.y + (S.cam === 1 ? 4.8 : lie ? 2.9 : 2.6), s.z); if (R.s < D) { cp.z -= (D - R.s); cp.y += 0.4; } cl.set(w.x, q.y + 0.5, w.z); if (S.cam === 2) { cp.set(p.x + 4, p.y + 5, p.z + 2); cl.copy(p); }
      cl.lerp(tq.set(p.x, p.y + 0.6, p.z), 0.45);
    }
    if (S.ph === 'score') { const e = clamp(S.pt * 2.2, 0, 1); if (tall > 1) { cl.y -= 1.5 * e; cp.y += 0.3 * e; } else { tq.copy(cl).sub(cp).setY(0).normalize(); cl.x -= tq.z * 1.75 * e; cl.z += tq.x * 1.75 * e; } } // 점수판이 뜨면 아이를 판 옆이나 위에 둔다
    S.shake = Math.max(0, S.shake - dt); const j = S.shake * 0.4; const kk = S.kind === 'jump' || S.kind === 'pipe' ? k(9) : S.kind === 'bob' ? k(12) : k(S.ph === 'lift' ? 5 : 16);
    S.cp = S.cp || cp.clone(); S.cl = S.cl || cl.clone(); if (hard) { S.cp.copy(cp); S.cl.copy(cl); } else { S.cp.lerp(cp, kk); S.cl.lerp(cl, kk); }
    // 빠르게 달릴 때 카메라가 처지지 않도록 앞으로 간 만큼은 바로 따라간다
    if (!hard && S.pp) { const dx = p.x - S.pp.x, dy = p.y - S.pp.y, dz = p.z - S.pp.z; if (Math.hypot(dx, dz) < 3) { S.cp.x += dx * (1 - kk); S.cp.z += dz * (1 - kk); S.cp.y += dy * (1 - kk) * 0.8; S.cl.x += dx * (1 - kk); S.cl.z += dz * (1 - kk); S.cl.y += dy * (1 - kk) * 0.8; } } S.pp = (S.pp || V3()).copy(p);
    camPos.set(S.cp.x + (Math.random() - 0.5) * j, Math.max(S.cp.y, ground(S.cp.x, S.cp.z) + 0.55) + (Math.random() - 0.5) * j, S.cp.z); camLook.copy(S.cl);
  }

  const game = {
    cam: { pos: camPos, look: camLook }, camSpeed: 60, hideTag: true, focus: null, skyExtra: 118, viewFar: 440, shadowExt: 34, focusY: 0,
    update(dt) {
      if (!S) return; dt = Math.min(dt, 0.05); S.t += dt; S.dt = dt;
      for (let left = dt; left > 1e-4 && S; left -= 0.0125) step(Math.min(left, 0.0125));
      if (!S) return;
      const hard = S.camHard; place(dt, hard); frameCam(dt, hard); HILL.update(dt); spray.update(dt); flurry.update(dt, camPos);
      if (hard && v.camPos) { v.camPos.copy(camPos); v.camLook.copy(camLook); } S.camHard = false; game.focus = S.pos; game.focusY = S.pos.y; hiss();
      if (sendNet && (S.sent += dt) > 0.16) { S.sent = 0; sendNet('sn', packet()); }
    },
    onExit() { quit(); }, stop() { cleanup(); },
  };
  // 눈 위를 가르는 소리: 빠를수록, 옆으로 밀릴수록 크다. 날아오르면 바람 소리만 남는다
  let hissT = 0;
  function hiss() { if (performance.now() - hissT < 140) return; hissT = performance.now(); const R = S.R; let lv = 0, low = 0; if (R && (S.ph === 'ride' || S.ph === 'out')) { const vv = clamp((R.v || 0) / 22, 0, 1), air = R.air || (S.kind === 'jump' && R.ph === 'fly'); lv = air ? vv * 0.35 : 0.12 + vv * 0.6 + (S.kind === 'slope' ? Math.abs(Math.sin(R.slip || 0)) * 0.5 : 0); low = S.kind === 'bob' ? 1 : 0; if (R.down > 0) lv = 0.5; } setSurfAmb(clamp(lv, 0, 1), low); }

  let leaving = false;
  function quit() { if (!S || leaving) return; leaving = true; const sum = { runs: S.runs.slice(), time: Math.round(S.t), ev: S.ev }, cb = S.o.onEnd; stopAll(); leaving = false; if (cb) cb(sum); }
  function cleanup() {
    if (!S) return; const s = S; S = null;
    window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); keys.clear(); stick.x = stick.y = 0; stick.id = null; btnDown = false;
    const pl = v.player;
    if (pl) {
      scene.attach(pl.root); s.rig.dress(pl, false); pl.root.scale.setScalar(s.savedScale || 1); pl.root.rotation.set(0, 0, 0); pl.pose = null; for (const l of [...pl.legs, ...pl.arms]) l.rotation.set(0, 0, 0); pl.body.rotation.set(0, 0, 0); pl.body.position.set(0, 0, 0); pl.head.rotation.set(0, 0, 0);
      const d = v.doors.find((x) => x.id === GO_DOOR[s.zone]), q = d ? d.pos : { x: SNOW_O.x, z: SNOW_O.z }; pl.root.position.set(q.x, 0, q.z); if (v.camLook && v.camPos) { v.camLook.set(q.x, 0.6, q.z - 3.2); v.camPos.set(q.x, 16, q.z + 15); }
    }
    v.fadeFocus = v.fadeFocusSaved || null; s.rig.dispose(); if (s.chair) s.chair.removeFromParent(); if (s.track) s.track.dispose(); if (s.rivals) for (const q of s.rivals) q.rig.dispose(); spray.clear(); setSurfAmb(0); HILL.show(null); for (const g of guests) g.rig.root.visible = true;
    if (hud) { hud.box.remove(); hud.fade.remove(); hud.card.remove(); hud.big.remove(); hud = null; } document.body.classList.remove('flying', 'surfing', 'snowing'); game.focus = null; setActivity('');
  }

  // ---------- 친구 ----------
  // 보내는 것: g 탈것, c d 색과 무늬, x y z 자리, q 몸의 방향, r [돈 각, 뒤집은 각], m 몸짓
  const r2 = (x) => Math.round(x * 100) / 100, KINDS = [...GEAR_IDS, 'jski'];
  function packet() { const rg = S.rig, q = rg.root.quaternion, t = rg.turn.rotation; return { g: Math.max(0, KINDS.indexOf(rg.kind)), c: S.o.look.color, d: S.o.look.pat, x: r2(S.pos.x), y: r2(S.pos.y), z: r2(S.pos.z), q: [r2(q.x), r2(q.y), r2(q.z), r2(q.w)], r: [r2(wrap(t.y)), r2(wrap(t.x))], m: Math.max(0, POSE_IDS.indexOf(rg.mode)) }; }
  const remotes = new Map();
  function decorate(r) {
    let R = remotes.get(r.id); if (!R) { R = { rig: makeRig(scene, { kind: 'ski', color: 0, pat: 0 }), p: V3(), q: new THREE.Quaternion(), tgt: null, spin: 0, flip: 0 }; R.rig.root.visible = false; remotes.set(r.id, R); }
    v.pinRemote(r.id, { kind: 'snow', obj: R.rig.seat, pose: (av) => R.rig.pose(av, 0.016) }); r.av.root.scale.setScalar(R.rig.scale); R.rig.dress(r.av, true); R.av = r.av;
  }
  function undecorate(r) {
    const R = remotes.get(r.id); if (!R) return; remotes.delete(r.id); R.rig.dress(r.av, false); if (r.pin && r.pin.kind === 'snow') v.unpinRemote(r.id); r.av.root.scale.setScalar(1);
    for (const l of [...r.av.legs, ...r.av.arms]) l.rotation.set(0, 0, 0); r.av.body.rotation.set(0, 0, 0); r.av.body.position.set(0, 0, 0); r.av.head.rotation.set(0, 0, 0); R.rig.dispose();
  }
  function remote(id, p) {
    const R = remotes.get(id); if (!R) return; const jump = !R.tgt || Math.hypot(R.p.x - p.x, R.p.z - p.z) > 25; R.tgt = { p: V3(p.x, p.y, p.z), q: new THREE.Quaternion(...p.q).normalize(), r: p.r }; if (jump) { R.p.copy(R.tgt.p); R.q.copy(R.tgt.q); }
    const id0 = R.rig.id; R.rig.swap({ kind: KINDS[p.g] || 'ski', color: p.c % COLORS.length, pat: p.d % PATTERNS.length }); if (id0 !== R.rig.id && R.av) { R.rig.dress(R.av, false); R.rig.dress(R.av, true); } R.rig.mode = POSE_IDS[p.m] || 'ski'; R.rig.vee = R.rig.mode === 'fly' ? 0.3 : 0; R.rig.split = R.rig.mode === 'tele' ? 0.3 : 0; R.rig.root.visible = true;
  }
  // ---------- 스키장에 걸어서 왔을 때 ----------
  let near = false, nearT = 0; v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    dt = Math.min(dt || 0.016, 0.1); const pl = v.player;
    if (!S && (nearT -= dt) < 0) { nearT = 0.4; const p = pl && pl.root.position, was = near; near = !!p && !v.atHome && v.mode !== 'game' && Math.hypot(p.x - SNOW_O.x, p.z - SNOW_O.z) < 80; v.snowNear = near; if (near !== was || (HILL && HILL.root.visible !== near)) hill(near); }
    if (!S && near && HILL) { HILL.update(dt); tickGuests(dt); flurry.update(dt, v.camLook || pl.root.position); spray.update(dt); }
    if (S && ['free', 'park', 'pipe', 'slalom', 'down', 'jump'].includes(S.ev) === false) void 0;
    for (const R of remotes.values()) { const g = R.tgt; if (!g) continue; const k = 1 - Math.exp(-dt * 9); R.p.lerp(g.p, k); R.q.slerp(g.q, k); R.spin += wrap(g.r[0] - R.spin) * k; R.flip += wrap(g.r[1] - R.flip) * k; R.rig.putQ(R.p, R.q, { spin: R.spin, flip: R.flip, dt }); }
  });
  const api = { start, decorate, undecorate, remote, hill, get riding() { return !!S; } };
  if (window.kvDemo) window.kvSnowApi = api;
  return api;
}
export { GATES, DOWN_GATES, jumpIn, showVal };
