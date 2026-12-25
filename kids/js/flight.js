// 진숲 어린이 마을 — 비행 놀이 (2026-12-08)
// 진숲 비행장에서 비행기를 빌리거나 산 비행기를 타고 섬 하늘을 마음대로 난다. 아이 화면에서만 움직임을 셈하고,
// 친구들에게는 자리와 자세(fl)를 보내 친구 화면에도 내 비행기가 날아다닌다.
// 움직임(놀이용으로 쉽게 만든 셈): 엔진 힘과 공기 저항으로 빠르기가 정해지고, 오르면 느려지고 내려가면 빨라진다.
// 날개를 기울이면 그쪽으로 돈다. 너무 느리면(실속) 기수가 숙고 떨어진다. 마을 좌표 한 칸을 1m로 본다.
// 쉬운 비행: 손을 떼면 날개가 저절로 수평으로 돌아오고, 땅 가까이에서 빨리 내려가면 기수를 조금 들어 준다.
// 조종간 (2026-12-25, 목사님): 진짜 비행기처럼 당기면(아래로) 기수가 들리게 할지, 밀면(위로) 들리게 할지 타기 전에 고른다. 화살표 자판도 같이 바뀐다.
// 진짜 비행: 도와주는 것이 없고, 실속이 더 세고, 착륙을 더 살살 해야 한다.
// 땅이나 바다에 부딪혀도 다치는 장면 없이 활주로 끝으로 돌아온다. 수상비행기는 바다에 내릴 수 있다.
// 곡예: 기수를 계속 들어 하늘에서 한 바퀴(루프), 옆으로 한 바퀴(롤), 거꾸로 3초 날기. 고리 코스: 고리 열 개를 차례로 지나는 시간.
// 글라이더는 엔진이 없어서 비행장 위 높이 45m에서 견인줄을 풀고 시작하고, 상승 기류(마을 네 곳)를 만나면 올라간다.
import * as THREE from './three.module.min.js';
import { h, josa } from './ui.js';
import { sfx, engine } from './sound.js';
import { landF, hillY } from './isles.js';
import { buildPlane, spinProp } from './planes.js';
import { PLANES, PLANE_IDS, RINGS, RING_R, THERMALS, THERMAL_LIFT, THERMAL_TOP, SKY, RUNWAY, airW, airLocal, AIR_VB, BADGES } from './air-data.js';

const G = 9.8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1);
const fmtT = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const fmtRing = (ms) => `${(ms / 1000).toFixed(1)}초`;
// 땅 높이: 땅 0, 모래 -0.95, 바다 -1.15 (물 위)
function surfaceAt(x, z) {
  const f = landF(x, z);
  if (f <= 0) return { y: hillY(x, z), kind: 'land' }; // 진숲 언덕은 언덕 높이
  if (f < 5) return { y: -0.95, kind: 'sand' };
  return { y: -1.15, kind: 'water' };
}
const onRunway = (x, z) => { const { a, b } = airLocal(x, z); return a >= RUNWAY.a0 - 0.4 && a <= RUNWAY.a1 + 0.4 && b >= RUNWAY.b0 - 1 && b <= RUNWAY.b1 + 1; };
// 조종사 자세: 다리는 앞으로, 두 손은 조종간
const pilotPose = (av) => {
  av.legs[0].rotation.x = av.legs[1].rotation.x = -1.45;
  av.arms[0].rotation.x = av.arms[1].rotation.x = -1.0;
  av.arms[0].rotation.z = 0.2; av.arms[1].rotation.z = -0.2;
  av.body.position.y = 0;
};

export function createFlight({ v, ui, begin, stopAll, toast, setActivity, sendNet }) {
  const scene = v.scene;
  let F = null; // 지금 비행
  const keys = new Set();
  const stick = { x: 0, y: 0, id: null };
  const tmpQ = new THREE.Quaternion(), tmpV = V3(), tmpV2 = V3();
  if (window.kvDemo) window.kvFlight = () => F; // 체험판 시험용

  // ---------- 고리와 상승 기류 (처음 날 때 짓는다) ----------
  let ringGroup = null, ringMeshes = [], thermalFx = null;
  function buildSky() {
    if (ringGroup) return;
    ringGroup = new THREE.Group();
    ringGroup.visible = false;
    const geo = new THREE.TorusGeometry(RING_R, 0.32, 8, 40);
    RINGS.forEach((r, i) => {
      const next = RINGS[i + 1] || RINGS[i - 1];
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#F2C94C', transparent: true, opacity: 0.85 }));
      m.position.set(r.x, r.y, r.z);
      m.lookAt(next.x, i + 1 < RINGS.length ? next.y : r.y, next.z); // 고리 구멍이 다음 고리 쪽을 본다
      if (i + 1 >= RINGS.length) m.rotateY(Math.PI);
      // 번호 표
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFDF7'; ctx.beginPath(); ctx.arc(64, 64, 58, 0, 7); ctx.fill();
      ctx.fillStyle = '#C9433F'; ctx.font = 'bold 72px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), 64, 70);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
      sp.scale.set(2.2, 2.2, 1);
      sp.position.set(r.x, r.y + RING_R + 1.6, r.z);
      ringGroup.add(m, sp);
      ringMeshes.push({ m, sp, normal: V3(0, 0, 1).applyQuaternion(m.quaternion) });
    });
    scene.add(ringGroup);
    // 상승 기류: 위로 떠오르는 반짝이 (비행 중에만 보인다)
    const N = 46, pos = new Float32Array(THERMALS.length * N * 3), seeds = [];
    THERMALS.forEach((t, k) => { for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * t.r; seeds.push([t.x + Math.cos(a) * d, Math.random() * THERMAL_TOP, t.z + Math.sin(a) * d]); } });
    const geoP = new THREE.BufferGeometry();
    geoP.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    thermalFx = new THREE.Points(geoP, new THREE.PointsMaterial({ color: '#FFF1B8', size: 0.55, transparent: true, opacity: 0.65, depthWrite: false }));
    thermalFx.userData.seeds = seeds;
    thermalFx.frustumCulled = false;
    thermalFx.visible = false;
    scene.add(thermalFx);
  }

  const climb = () => (F && F.pull ? '아래로 당기면' : '위로 밀면');

  // ---------- 화면: 계기판, 조종간, 속도 막대 ----------
  let hud = null;
  function buildHud() {
    const spd = h('b', {}, '0'), alt = h('b', {}, '0'), time = h('b', {}, '-');
    const extra = h('span', { class: 'fl-extra' });
    const arrow = h('div', { class: 'fl-arrow', hidden: true }, h('span', { class: 'fl-arrow-i' }, '➤'), h('small', {}, ''));
    const stat = (k, el, u) => h('span', { class: 'rc-stat' }, h('small', {}, k), el, u ? h('small', { class: 'fl-u' }, u) : null);
    const panel = h('div', { class: 'rc-panel fl-panel' }, h('div', { class: 'rc-stats' }, stat('빠르기', spd, 'km/h'), stat('높이', alt, 'm'), stat('남은 시간', time)), extra);
    ui.setPanel(panel);
    // 조종간 (왼쪽): 위아래로 끌면 기수를 들거나 숙이고(어느 쪽이 오르기인지는 타기 전에 고른 대로), 옆으로 하면 그쪽으로 기울여 돈다
    const UP = '올라가기', DOWN = '내려가기';
    const knob = h('i', { class: 'fl-knob' });
    const pad = h('div', { class: 'fl-stick', role: 'application', 'aria-label': `조종간. ${F.pull ? '아래로 당기면 올라가고 위로 밀면' : '위로 밀면 올라가고 아래로 당기면'} 내려가요. 옆으로 끌면 그쪽으로 돌아요.` }, knob, h('span', { class: 'fl-up' }, F.pull ? DOWN : UP), h('span', { class: 'fl-down' }, F.pull ? UP : DOWN));
    const at = (e) => {
      const r = pad.getBoundingClientRect(), R = r.width / 2 || 1;
      let x = (e.clientX - (r.left + R)) / (R * 0.8), y = -(e.clientY - (r.top + R)) / (R * 0.8);
      const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
      stick.x = Math.abs(x) < 0.08 ? 0 : x; stick.y = Math.abs(y) < 0.08 ? 0 : y;
      knob.style.transform = `translate(${x * R * 0.62}px, ${-y * R * 0.62}px)`;
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); stick.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } at(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) at(e); });
    const off = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, off);
    // 속도 막대 (오른쪽): 위로 올릴수록 엔진을 세게
    const fill = h('i', { class: 'fl-thr-fill' }), thrLabel = h('small', {}, '엔진');
    const thr = h('div', { class: 'fl-thr', role: 'slider', tabindex: '0', 'aria-label': '엔진 세기', 'aria-valuemin': '0', 'aria-valuemax': '100' }, fill, h('b', {}, '▲'), thrLabel);
    let thrId = null;
    const setThr = (e) => { const r = thr.getBoundingClientRect(); if (F) F.throttle = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); };
    thr.addEventListener('pointerdown', (e) => { e.preventDefault(); thrId = e.pointerId; try { thr.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } setThr(e); });
    thr.addEventListener('pointermove', (e) => { if (e.pointerId === thrId) setThr(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) thr.addEventListener(ev, (e) => { if (e.pointerId === thrId) thrId = null; });
    const box = h('div', { class: 'fl-ctl' }, pad, thr);
    ui.root.append(box, arrow);
    hud = { spd, alt, time, extra, arrow, box, fill, thr, thrLabel, knob };
  }
  function drawHud() {
    if (!hud || !F) return;
    const y0 = surfaceAt(F.pos.x, F.pos.z).y;
    hud.spd.textContent = String(Math.round(F.speed * 3.6));
    hud.alt.textContent = String(Math.max(0, Math.round(F.pos.y - F.gear - Math.max(0, y0))));
    hud.time.textContent = F.endsAt ? fmtT((F.endsAt - Date.now()) / 1000) : '마음껏';
    const eng = F.spec.engine !== false;
    hud.thr.hidden = !eng;
    if (eng) { hud.fill.style.height = `${Math.round(F.throttle * 100)}%`; hud.thr.setAttribute('aria-valuenow', String(Math.round(F.throttle * 100))); }
    const bits = [];
    if (F.stallK > 0.05 && !F.onGround) bits.push('⚠️ 너무 느려요! 기수를 숙여요');
    if (F.inThermal) bits.push('🌤️ 상승 기류!');
    if (F.ring && F.ring.next < RINGS.length) bits.push(`⭕ 고리 ${F.ring.next + 1}/${RINGS.length}${F.ring.t0 ? ` · ${fmtRing(performance.now() - F.ring.t0)}` : ''}`);
    if (F.onGround && F.speed < 1) bits.push(eng ? '엔진을 올리고 조종간을 ' + climb() + ' 날아올라요' : '');
    const txt = bits.filter(Boolean).join(' · ');
    if (hud.extra.textContent !== txt) hud.extra.textContent = txt;
    // 다음 고리 방향 화살표 (카메라 기준)
    if (F.ring && F.ring.next < RINGS.length) {
      const r = RINGS[F.ring.next];
      const cam = v.camera;
      tmpV.set(r.x, r.y, r.z).project(cam);
      const onScreen = tmpV.z < 1 && Math.abs(tmpV.x) < 0.9 && Math.abs(tmpV.y) < 0.9;
      hud.arrow.hidden = onScreen;
      if (!onScreen) {
        let ax = tmpV.x, ay = tmpV.y;
        if (tmpV.z > 1) { ax = -ax; ay = -ay; }
        const ang = Math.atan2(-ay, ax);
        hud.arrow.firstChild.style.transform = `rotate(${ang}rad)`;
        hud.arrow.lastChild.textContent = `${Math.round(F.pos.distanceTo(tmpV2.set(r.x, r.y, r.z)))}m`;
      }
    } else hud.arrow.hidden = true;
  }

  // ---------- 자판 ----------
  const KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'KeyC'];
  function onKey(e) {
    if (!F || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
    if (!KEYS.includes(e.code)) return;
    e.preventDefault();
    if (e.type === 'keydown') {
      if (e.code === 'Space' && !e.repeat) toggleSmoke();
      if (e.code === 'KeyC' && !e.repeat) toggleCam();
      keys.add(e.code);
    } else keys.delete(e.code);
  }

  // ---------- 비행 시작 ----------
  // o: { kind, color, flight: { id, ends (ms, 빌린 비행만) }, mode: 'easy' | 'real', stick: 'pull' | 'push', name, onRing(ms), onEnd(result) }
  function start(o) {
    buildSky();
    const spec = PLANES[o.kind] || PLANES.trainer;
    const model = buildPlane(o.kind, o.color || 0);
    const pivot = new THREE.Group();
    model.position.y = -model.userData.gear;
    pivot.add(model);
    scene.add(pivot);
    F = {
      o, kind: o.kind, spec, model, pivot, gear: model.userData.gear, mode: o.mode === 'real' ? 'real' : 'easy', pull: o.stick === 'pull',
      pos: V3(), q: new THREE.Quaternion(), speed: 0, throttle: 0, onGround: true, onWater: false, t: 0, stallK: 0,
      endsAt: o.flight && o.flight.ends ? o.flight.ends : null, timeUp: 0, crashes: 0, smoke: false, smokeT: 0,
      ring: null, inThermal: false, thermalGain: 0, air: 0, maxAlt: 0, badges: new Set(), stunt: { pitch: 0, roll: 0, sawUp: false, sawInv: false, idleP: 0, idleR: 0, inv: 0 },
      loops: 0, rolls: 0, sent: 0, respawnT: 0, camMode: 'chase', lastPos: V3(),
    };
    placeAtStart();
    // 엔진 소리와 바람 소리 (2026-12-09). 글라이더는 엔진이 없어서 바람 소리만
    F.eng = spec.engine !== false ? engine('prop') : null;
    F.wind = engine('wind');
    // 조종사: 내 주민을 조종석에 앉힌다 (조금 작게)
    const pl = v.player;
    begin('fly', `${spec.icon} ${spec.name}`, game, [['eye', '시점', toggleCam], ['star', '고리 코스', toggleRings], ...(spec.smoke ? [['leaf', '연기', toggleSmoke]] : [])], -1);
    if (pl) {
      F.savedScale = pl.root.scale.x;
      model.userData.seat.add(pl.root);
      pl.root.position.set(0, 0, 0);
      pl.root.rotation.set(0, 0, 0);
      pl.root.scale.setScalar(0.72);
      pl.pose = pilotPose;
    }
    v.fadeFocusSaved = v.fadeFocus;
    v.fadeFocus = F.pos;
    buildHud();
    ui.setMain('', { hidden: true });
    document.body.classList.add('flying');
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    thermalFx.visible = true;
    setActivity('fly');
    if (spec.engine === false) ui.banner('🪁 견인줄을 풀었어요!', '천천히 내려가며 날아요. 반짝이는 상승 기류를 찾아봐요.', 3800);
    else ui.banner('🛫 활주로에 섰어요', `엔진을 올리고 빨라지면 조종간을 ${F.pull ? '아래로 당겨요' : '위로 밀어요'}.`, 3800);
    ui.say(F.mode === 'easy' ? '쉬운 비행 · 손을 떼면 날개가 수평으로 돌아와요' : '진짜 비행 · 살살 다뤄요');
    sfx.whoosh();
  }
  // 활주로 끝에서 시작 (글라이더는 비행장 위 45m에서 견인줄을 푼다)
  function placeAtStart() {
    const s = airW(RUNWAY.a, RUNWAY.b1 - 3);
    const dir = V3(-AIR_VB.x, 0, -AIR_VB.z); // -b 쪽으로 달린다
    const yaw = Math.atan2(dir.x, dir.z);
    F.q.setFromAxisAngle(Y, yaw);
    if (F.spec.engine === false) {
      F.pos.set(s.x, 45, s.z);
      F.speed = 19;
      F.onGround = false;
      F.throttle = 0;
    } else {
      F.pos.set(s.x, F.gear, s.z);
      F.speed = 0;
      F.onGround = true;
      F.throttle = 0;
    }
    F.onWater = false;
    F.stallK = 0;
    F.lastPos.copy(F.pos);
    F.pivot.position.copy(F.pos);
    F.pivot.quaternion.copy(F.q);
  }

  // ---------- 곡예·연기·시점·고리 ----------
  function toggleSmoke() {
    if (!F || !F.spec.smoke) return;
    F.smoke = !F.smoke;
    ui.say(F.smoke ? '연기를 뿜어요! 하늘에 그림을 그려 봐요' : '연기를 껐어요');
  }
  function toggleCam() {
    if (!F) return;
    F.camMode = F.camMode === 'chase' ? 'cockpit' : 'chase';
    v.setFirstPerson(F.camMode === 'cockpit');
    ui.say(F.camMode === 'cockpit' ? '조종석에서 봐요' : '뒤에서 봐요');
  }
  function toggleRings() {
    if (!F) return;
    if (F.ring) { F.ring = null; ringGroup.visible = false; ui.say('고리 코스를 그만했어요'); return; }
    F.ring = { next: 0, t0: 0 };
    ringGroup.visible = true;
    ringMeshes.forEach((r) => { r.m.visible = true; r.sp.visible = true; });
    paintRings();
    ui.banner('⭕ 고리 코스', '노란 고리 1번부터 10번까지 차례로 지나요. 1번을 지나면 시간이 가요.', 4200);
  }
  function paintRings() {
    ringMeshes.forEach((r, i) => {
      const done = F.ring && i < F.ring.next, cur = F.ring && i === F.ring.next;
      r.m.visible = !done; r.sp.visible = !done;
      r.m.material.color.set(cur ? '#F2C94C' : '#FFFFFF');
      r.m.material.opacity = cur ? 0.95 : 0.35;
    });
  }
  // 고리를 지났는지: 지난번 자리에서 이번 자리까지 고리 판을 건넜고, 건넌 곳이 고리 안이면
  function checkRing(prev, cur) {
    const R = F.ring;
    if (!R || R.next >= RINGS.length) return;
    const rm = ringMeshes[R.next], c = rm.m.position, n = rm.normal;
    const d0 = tmpV.subVectors(prev, c).dot(n), d1 = tmpV2.subVectors(cur, c).dot(n);
    if ((d0 > 0) === (d1 > 0) && Math.abs(d1) > 0.01) return;
    const k = d0 / (d0 - d1 || 1e-6);
    const hit = tmpV.copy(prev).lerp(cur, clamp(k, 0, 1));
    if (hit.distanceTo(c) > RING_R + 0.4) return;
    if (R.next === 0) R.t0 = performance.now();
    R.next++;
    sfx.ding();
    paintRings();
    if (R.next >= RINGS.length) {
      const ms = Math.round(performance.now() - R.t0);
      sfx.success();
      ui.banner(`⭕ 고리 코스 완주! ${fmtRing(ms)}`, '관제탑 기록판에 남겨요.', 4200);
      earn('rings');
      if (F.o.onRing) F.o.onRing(ms, F.kind);
      R.done = ms;
      setTimeout(() => { if (F && F.ring === R) { F.ring = null; ringGroup.visible = false; } }, 2500);
    } else if (R.next === 1) ui.say('출발! 2번 고리로');
  }
  function earn(id) {
    if (!F || F.badges.has(id)) return;
    F.badges.add(id);
    const B = BADGES[id];
    if (B && !(F.o.had || []).includes(id)) { ui.banner(`${B.icon} ${B.name}!`, '새 배지를 받았어요.', 3200); sfx.fruit(); }
  }

  // ---------- 움직임 ----------
  function step(dt) {
    const sp = F.spec, easy = F.mode === 'easy';
    const k = (c) => (keys.has(c) ? 1 : 0);
    let pitchIn = clamp((stick.y + k('ArrowUp') - k('ArrowDown')) * (F.pull ? -1 : 1), -1, 1); // +면 기수를 든다
    const rollIn = clamp(stick.x + k('ArrowRight') - k('ArrowLeft'), -1, 1);
    const yawIn = k('KeyD') - k('KeyA');
    if (sp.engine !== false) F.throttle = clamp(F.throttle + (k('KeyW') - k('KeyS')) * dt * 0.7, 0, 1);
    const fwd = V3(0, 0, 1).applyQuaternion(F.q), up = V3(0, 1, 0).applyQuaternion(F.q), right = V3(-1, 0, 0).applyQuaternion(F.q);
    const stall = sp.stall - (easy ? 2 : 0);
    // 빠르기: 엔진 - 공기 저항 - 오르막
    let acc = (sp.thrust || 0) * F.throttle - sp.drag * F.speed * F.speed - G * 0.8 * fwd.y; // 오르막·내리막 (놀이라서 조금 덜)
    if (F.onGround) acc -= (F.throttle < 0.05 ? (keys.has('KeyS') ? 7 : 2.5) : 0.6) + (F.onWater ? 1.2 : 0);
    F.speed = clamp(F.speed + acc * dt, 0, sp.max * 1.35);
    const ctl = clamp(F.speed / (stall + 6), 0.25, 1); // 느리면 조종이 덜 듣는다
    if (F.onGround) {
      // 땅(물) 위: 날개는 수평, 옆으로 밀면 그쪽으로 방향을 튼다. 빨라지고 조종간을 당기면 뜬다
      const yaw = -(rollIn + yawIn * 0.6) * (F.speed > 0.5 ? 1.1 : 0.6) * dt;
      const e = new THREE.Euler().setFromQuaternion(F.q, 'YXZ');
      F.q.setFromEuler(new THREE.Euler(0, e.y + yaw, 0, 'YXZ'));
      // 쉬운 비행은 충분히 빨라지면 저절로 뜬다 (내려가기 쪽으로 밀고 있으면 땅에서 달린다)
      if ((pitchIn > 0.25 && F.speed >= sp.lift) || (easy && pitchIn >= 0 && F.speed >= sp.lift + 1.5 && F.spec.engine !== false)) {
        F.onGround = false; F.onWater = false;
        F.q.multiply(tmpQ.setFromAxisAngle(X, -0.18));
        F.pos.y += 0.15;
        if (!F.badges.has('first_flight')) earn('first_flight');
      }
      const vel = V3(0, 0, 1).applyQuaternion(F.q).multiplyScalar(F.speed);
      F.pos.addScaledVector(vel, dt);
      const s1 = surfaceAt(F.pos.x, F.pos.z);
      if (F.onGround) {
        if (s1.kind === 'water' && !sp.water) { crash('water'); return; }
        F.onWater = s1.kind === 'water';
        F.pos.y = s1.y + F.gear;
      }
    } else {
      // 하늘: 기수 들기·숙이기, 날개 기울이기, 방향타
      F.stallK = F.speed < stall ? clamp(1 - F.speed / stall, 0, 1) : 0;
      // 쉬운 비행: 땅 가까이에서 빨리 내려가면 기수를 조금 든다
      const gy = surfaceAt(F.pos.x, F.pos.z).y;
      const hgt = F.pos.y - F.gear - Math.max(gy, -1.15);
      // (2.6초 안에 부딪힐 것 같으면 뒤집혔어도 날개를 바로 세우고 기수를 하늘 쪽으로 돌린다)
      const sink = -(fwd.y * F.speed - F.stallK * F.stallK * 6);
      if (easy && sink > 0.5 && hgt / sink < 2.6) {
        const ax = tmpV.crossVectors(fwd, Y);
        if (ax.lengthSq() > 1e-4) F.q.premultiply(tmpQ.setFromAxisAngle(ax.normalize(), 1.8 * dt));
        F.q.multiply(tmpQ.setFromAxisAngle(Z, -Math.atan2(-right.y, up.y) * Math.min(1, dt * 3)));
        pitchIn = 0;
        if (!F.saveSaid || performance.now() - F.saveSaid > 5000) { F.saveSaid = performance.now(); ui.say('앗, 땅이 가까워요! 기수를 들었어요'); }
      } else if (easy && hgt < 7 && fwd.y < -0.15 && pitchIn <= 0 && up.y > 0.3) pitchIn = Math.max(pitchIn, 0.6);
      if (easy && pitchIn < 0 && fwd.y < -0.8 && up.y > 0) pitchIn = 0; // 쉬운 비행: 거꾸로 곤두박질하지 않게
      const pr = pitchIn * sp.pitch * ctl, rr = rollIn * sp.roll * ctl, yr = yawIn * 0.6 * ctl;
      F.q.multiply(tmpQ.setFromAxisAngle(X, -pr * dt)); // 기수 들기 (+x축으로 -)
      F.q.multiply(tmpQ.setFromAxisAngle(Z, rr * dt)); // 오른쪽으로 기울이기 (+z축으로 +)
      F.q.multiply(tmpQ.setFromAxisAngle(Y, -yr * dt)); // 오른쪽으로 방향 (+y축으로 -)
      // 기울인 만큼 돈다 (하늘 위쪽 축으로)
      const bank = Math.asin(clamp(-right.y, -1, 1));
      const turn = -Math.sin(bank) * Math.max(0, up.y) * 1.15 * ctl;
      F.q.premultiply(tmpQ.setFromAxisAngle(Y, turn * dt));
      // 쉬운 비행: 손을 떼면 날개가 수평으로
      // (조종간을 모두 놓고 0.4초가 지나면. 공중제비 중에는 그대로)
      F.idle = Math.abs(rollIn) < 0.1 && Math.abs(pitchIn) < 0.1 ? (F.idle || 0) + dt : 0;
      if (easy && F.idle > 0.4) {
        const lv = Math.atan2(-right.y, up.y); // 수평에서 기운 각 (뒤집혔으면 큰 값)
        F.q.multiply(tmpQ.setFromAxisAngle(Z, -lv * Math.min(1, dt * 1.1)));
      }
      // 쉬운 비행: 조종간을 놓으면 기수도 천천히 수평으로 (거의 똑바로 서거나 뒤집혔을 때는 그대로 둬서 공중제비를 끝낼 수 있게)
      if (easy && Math.abs(pitchIn) < 0.1 && up.y > 0.35) {
        const pa = Math.asin(clamp(fwd.y, -1, 1));
        if (Math.abs(pa) < 1.45) F.q.multiply(tmpQ.setFromAxisAngle(X, pa * Math.min(1, dt * 0.9)));
      }
      // 실속: 기수가 숙고 아래로 떨어진다
      if (F.stallK > 0) F.q.premultiply(tmpQ.setFromAxisAngle(right, -F.stallK * (easy ? 0.9 : 1.6) * dt)); // 오른쪽 축으로 -: 기수가 숙는다
      F.q.normalize();
      // 곡예 알아채기
      const S = F.stunt;
      if (pitchIn > 0.3 && Math.abs(rollIn) < 0.5) { S.pitch += pr * dt; S.idleP = 0; } else if ((S.idleP += dt) > 1.2) { S.pitch = 0; S.sawUp = false; S.sawInv = false; }
      if (fwd.y > 0.8) S.sawUp = true;
      if (up.y < -0.5) S.sawInv = true;
      if (S.pitch > Math.PI * 1.8 && S.sawUp && S.sawInv) { F.loops++; earn('loop'); ui.say(`🔄 공중제비! (${F.loops}번째)`); S.pitch = 0; S.sawUp = false; S.sawInv = false; sfx.success(); }
      if (Math.abs(rollIn) > 0.4 && Math.sign(rollIn) === Math.sign(S.roll || rollIn)) { S.roll += rr * dt; S.idleR = 0; } else if ((S.idleR += dt) > 0.8 || Math.sign(rollIn) !== Math.sign(S.roll)) { S.roll = 0; }
      if (Math.abs(S.roll) > Math.PI * 1.9) { F.rolls++; earn('roll'); ui.say(`🌀 옆으로 한 바퀴! (${F.rolls}번째)`); S.roll = 0; sfx.success(); }
      if (up.y < -0.75 && (S.inv += dt) > 3) earn('inverted'); // 뒤집혀 난 시간을 모두 더해 3초
      // 움직이기: 앞으로 + 실속이면 아래로 + 상승 기류
      const vel = V3(0, 0, 1).applyQuaternion(F.q).multiplyScalar(F.speed);
      vel.y -= F.stallK * F.stallK * (easy ? 6 : 10);
      F.inThermal = false;
      for (const t of THERMALS) if (Math.hypot(F.pos.x - t.x, F.pos.z - t.z) < t.r && F.pos.y < THERMAL_TOP) { vel.y += THERMAL_LIFT; F.inThermal = true; }
      if (F.inThermal && F.kind === 'glider') { F.thermalGain += THERMAL_LIFT * dt; if (F.thermalGain > 15) earn('thermal'); }
      F.pos.addScaledVector(vel, dt);
      // 하늘 끝: 너무 높으면 내려오고, 너무 멀리 가면 섬 쪽으로 돈다
      if (F.pos.y > SKY.ceiling) { F.pos.y = SKY.ceiling; if (fwd.y > 0) F.q.premultiply(tmpQ.setFromAxisAngle(right, -0.8 * dt)); }
      const dx = F.pos.x - SKY.center.x, dz = F.pos.z - SKY.center.z, dist = Math.hypot(dx, dz);
      if (dist > SKY.bound) {
        const want = Math.atan2(-dx, -dz), cur = Math.atan2(fwd.x, fwd.z);
        const diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
        F.q.premultiply(tmpQ.setFromAxisAngle(Y, clamp(diff, -1, 1) * 0.9 * dt));
        if (!F.boundSaid || performance.now() - F.boundSaid > 6000) { F.boundSaid = performance.now(); ui.say('바다가 끝없이 넓어요. 섬 쪽으로 돌아가요'); }
      }
      F.maxAlt = Math.max(F.maxAlt, hgt);
      if (hgt > 3) F.air += dt;
      // 땅·물에 닿았나
      const s = surfaceAt(F.pos.x, F.pos.z);
      if (F.pos.y - F.gear <= s.y) {
        const vy = vel.y;
        const fwd2 = V3(0, 0, 1).applyQuaternion(F.q), up2 = V3(0, 1, 0).applyQuaternion(F.q), right2 = V3(-1, 0, 0).applyQuaternion(F.q);
        const bank2 = Math.abs(Math.asin(clamp(-right2.y, -1, 1))), pitch2 = Math.asin(clamp(fwd2.y, -1, 1));
        const soft = vy > (easy ? -6.5 : -4.2) && bank2 < (easy ? 0.45 : 0.3) && pitch2 > -0.35 && pitch2 < 0.5 && up2.y > 0.5;
        const surfOk = s.kind === 'land' || (s.kind === 'water' && sp.water);
        if (soft && surfOk) {
          F.onGround = true;
          F.onWater = s.kind === 'water';
          F.pos.y = s.y + F.gear;
          const e = new THREE.Euler().setFromQuaternion(F.q, 'YXZ');
          F.q.setFromEuler(new THREE.Euler(0, e.y, 0, 'YXZ'));
          sfx.tug();
          if (F.onWater) { earn('sea'); ui.say('🌊 바다 위에 사뿐히 내려앉았어요!'); }
          else if (onRunway(F.pos.x, F.pos.z)) { earn('landing'); ui.say('🛬 활주로에 잘 내렸어요! 엔진을 내리면 멈춰요'); }
          else ui.say('풀밭에 내렸어요');
        } else crash(s.kind === 'water' ? 'water' : 'land');
      }
    }
  }
  function crash(kind) {
    F.crashes++;
    sfx[kind === 'water' ? 'splash' : 'bonk']();
    ui.banner(kind === 'water' ? '풍덩!' : '쿵!', '다치지 않았어요. 활주로 끝으로 돌아가요.', 2600);
    F.respawnT = 1.4;
    F.speed = 0;
    F.pivot.visible = false;
    puff(F.pos, kind === 'water' ? '#BFE6FA' : '#D9C7A6', 30);
  }

  // ---------- 연기와 물보라 ----------
  const puffs = [];
  function puff(at, color, n = 1, size = 0.9) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) { pos[i * 3] = at.x; pos[i * 3 + 1] = at.y; pos[i * 3 + 2] = at.z; vel.push([(Math.random() - 0.5) * (n > 1 ? 6 : 0.6), (Math.random() * (n > 1 ? 5 : 0.4)), (Math.random() - 0.5) * (n > 1 ? 6 : 0.6)]); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mt = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.85, depthWrite: false });
    const p = new THREE.Points(geo, mt);
    p.frustumCulled = false;
    scene.add(p);
    puffs.push({ p, geo, mt, vel, t: 0, T: n > 1 ? 1.4 : 5.5, grow: n > 1 ? 0 : 1.6 });
  }
  function tickPuffs(dt) {
    for (let i = puffs.length - 1; i >= 0; i--) {
      const q = puffs[i];
      q.t += dt;
      const a = q.geo.attributes.position.array;
      for (let j = 0; j < q.vel.length; j++) { a[j * 3] += q.vel[j][0] * dt; a[j * 3 + 1] += q.vel[j][1] * dt; a[j * 3 + 2] += q.vel[j][2] * dt; }
      q.geo.attributes.position.needsUpdate = true;
      q.mt.opacity = 0.85 * (1 - q.t / q.T);
      if (q.grow) q.mt.size += q.grow * dt;
      if (q.t >= q.T) { scene.remove(q.p); q.geo.dispose(); q.mt.dispose(); puffs.splice(i, 1); }
    }
  }

  // ---------- 놀이 틀 (마을이 매 화면 부른다) ----------
  const camPos = V3(), camLook = V3();
  const game = {
    cam: { pos: camPos, look: camLook },
    camSpeed: 7,
    hideTag: true,
    focus: null,
    skyExtra: 0,
    update(dt) {
      if (!F) return;
      dt = Math.min(dt, 0.05);
      F.t += dt;
      if (F.respawnT > 0) {
        F.respawnT -= dt;
        if (F.respawnT <= 0) { placeAtStart(); F.pivot.visible = true; }
      } else {
        F.lastPos.copy(F.pos);
        const n = dt > 0.025 ? 2 : 1;
        for (let i = 0; i < n && F && F.respawnT <= 0; i++) step(dt / n);
        if (F && F.respawnT <= 0) checkRing(F.lastPos, F.pos);
      }
      if (!F) return;
      F.pivot.position.copy(F.pos);
      F.pivot.quaternion.copy(F.q);
      spinProp(F.model, F.spec.engine === false ? 0 : 6 + F.throttle * 34, dt);
      // 엔진은 손잡이(엔진 힘)를 따라 높아지고, 바람은 빠를수록 커진다. 부딪혀서 다시 나오는 동안에는 엔진을 낮추고 바람을 멈춘다
      const gone = F.respawnT > 0, kv = F.speed / F.spec.max;
      if (F.eng) F.eng.set(gone ? 0 : 0.82 * F.throttle + 0.18 * Math.min(1, kv), gone ? 0 : F.throttle);
      if (F.wind) F.wind.set(gone || F.onGround ? 0.25 * kv : kv);
      // 연기
      if (F.smoke && !F.onGround && F.respawnT <= 0 && (F.smokeT += dt) > 0.05) { F.smokeT = 0; F.model.userData.tail.getWorldPosition(tmpV); puff(tmpV, '#FFFFFF', 1, 0.9); }
      tickPuffs(dt);
      // 상승 기류 반짝이
      if (thermalFx) {
        const a = thermalFx.geometry.attributes.position.array, sd = thermalFx.userData.seeds;
        for (let i = 0; i < sd.length; i++) { sd[i][1] = (sd[i][1] + dt * THERMAL_LIFT * 1.6) % THERMAL_TOP; a[i * 3] = sd[i][0]; a[i * 3 + 1] = sd[i][1]; a[i * 3 + 2] = sd[i][2]; }
        thermalFx.geometry.attributes.position.needsUpdate = true;
      }
      // 카메라: 뒤 조금 위에서 (돌 때 너무 흔들리지 않게 수평 앞쪽과 섞는다)
      const fwd = V3(0, 0, 1).applyQuaternion(F.q), fh = V3(fwd.x, 0, fwd.z);
      if (fh.lengthSq() < 0.01) fh.set(0, 0, 1); else fh.normalize();
      const d = fwd.clone().multiplyScalar(0.45).add(fh.multiplyScalar(0.55)).normalize();
      const back = F.onGround ? 9 : 11 + F.speed * 0.08;
      camPos.copy(F.pos).addScaledVector(d, -back).add(tmpV.set(0, F.onGround ? 3.4 : 3.0, 0));
      camLook.copy(F.pos).addScaledVector(d, 6).add(tmpV.set(0, 0.6, 0));
      const gy = surfaceAt(camPos.x, camPos.z).y;
      if (camPos.y < gy + 1.2) camPos.y = gy + 1.2;
      game.focus = F.pos;
      game.skyExtra = Math.min(240, Math.max(0, F.pos.y - 8) * 2.2 + (F.onGround ? 0 : 50));
      // 남은 시간
      if (F.endsAt && Date.now() > F.endsAt && !F.timeUp) {
        F.timeUp = performance.now();
        ui.banner('⏰ 빌린 시간이 끝났어요', '10초 뒤에 비행장으로 돌아가요. 더 날려면 다시 빌려요.', 5000);
      }
      if (F.timeUp && performance.now() - F.timeUp > 10000) { finish('time'); return; }
      // 친구에게 내 비행기 자리 알리기 (보내는 양은 net이 줄인다)
      if (sendNet && (F.sent += dt) > 0.2) {
        F.sent = 0;
        const e = new THREE.Euler().setFromQuaternion(F.q, 'YXZ');
        const r2 = (x) => Math.round(x * 100) / 100;
        sendNet('fl', { x: r2(F.pos.x), y: r2(F.pos.y), z: r2(F.pos.z), h: r2(e.y), p: r2(e.x), r: r2(e.z), s: r2(F.speed), k: PLANE_IDS.indexOf(F.kind), c: F.o.color || 0, m: F.smoke ? 1 : 0 });
      }
      drawHud();
    },
    onExit() { finish('exit'); },
    stop() { cleanup(); },
  };
  let ending = false;
  function finish(why) {
    if (!F || ending) return;
    ending = true;
    const res = { why, kind: F.kind, flight: F.o.flight, badges: [...F.badges], loops: F.loops, rolls: F.rolls, air: Math.round(F.air), maxAlt: Math.round(F.maxAlt), crashes: F.crashes };
    const cb = F.o.onEnd;
    stopAll();
    ending = false;
    if (cb) cb(res);
  }
  function cleanup() {
    if (!F) return;
    const f = F;
    F = null;
    if (f.eng) f.eng.stop();
    if (f.wind) f.wind.stop();
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    keys.clear();
    stick.x = stick.y = 0; stick.id = null;
    if (v.fp) v.setFirstPerson(false);
    const pl = v.player;
    if (pl) {
      scene.attach(pl.root);
      pl.root.scale.setScalar(f.savedScale || 1);
      pl.root.rotation.set(0, 0, 0);
      pl.pose = null;
      // 격납고 앞으로 내린다
      const d = v.doors.find((x) => x.id === 'air_hangar');
      if (d) pl.root.position.set(d.pos.x, 0, d.pos.z); else pl.root.position.set(f.pos.x, 0, f.pos.z);
      // 화면도 바로 격납고 앞으로 (하늘에서 땅까지 길게 미끄러지지 않게)
      const q = pl.root.position;
      if (v.camLook && v.camPos) { v.camLook.set(q.x, 0.6, q.z - 3.2); v.camPos.set(q.x, 16, q.z + 15); }
    }
    v.fadeFocus = v.fadeFocusSaved || null;
    scene.remove(f.pivot);
    f.pivot.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
    if (ringGroup) ringGroup.visible = false;
    if (thermalFx) thermalFx.visible = false;
    for (const q of puffs.splice(0)) { scene.remove(q.p); q.geo.dispose(); q.mt.dispose(); }
    if (hud) { hud.box.remove(); hud.arrow.remove(); hud = null; }
    document.body.classList.remove('flying');
    game.focus = null; game.skyExtra = 0;
    setActivity('');
  }

  // ---------- 친구 비행기 ----------
  const remotes = new Map(); // id → { plane, pivot, seat, tgt: { pos, q, s }, at }
  function decorate(r) {
    let R = remotes.get(r.id);
    if (!R) {
      const pivot = new THREE.Group();
      scene.add(pivot);
      R = { pivot, plane: null, kind: null, color: null, pos: V3().copy(r.av.root.position), q: new THREE.Quaternion(), tgt: null, smoke: 0, smokeT: 0 };
      R.pos.y = 30;
      remotes.set(r.id, R);
    }
    setRemotePlane(R, R.kind || 'trainer', R.color || 0);
    v.pinRemote(r.id, { kind: 'fly', obj: R.plane.userData.seat, pose: pilotPose });
    r.av.root.scale.setScalar(0.72);
  }
  function setRemotePlane(R, kind, color) {
    if (R.plane && R.kind === kind && R.color === color) return;
    if (R.plane) { R.pivot.remove(R.plane); R.plane.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }
    R.plane = buildPlane(kind, color);
    R.plane.position.y = -R.plane.userData.gear;
    R.pivot.add(R.plane);
    R.kind = kind; R.color = color;
  }
  function undecorate(r) {
    const R = remotes.get(r.id);
    if (!R) return;
    remotes.delete(r.id);
    if (r.pin && r.pin.kind === 'fly') v.unpinRemote(r.id);
    r.av.root.scale.setScalar(1);
    scene.remove(R.pivot);
    R.pivot.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
  }
  // 친구가 보낸 자리 (p: x, y, z, h, p, r, s, k, c, m)
  function remote(id, p) {
    const r = v.remotes.get(id);
    const R = remotes.get(id);
    if (!r || !R) return;
    const kind = PLANE_IDS[p.k] || 'trainer';
    const reseat = R.kind !== kind || R.color !== p.c;
    setRemotePlane(R, kind, p.c || 0);
    if (reseat) v.pinRemote(id, { kind: 'fly', obj: R.plane.userData.seat, pose: pilotPose });
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.p, p.h, p.r, 'YXZ'));
    const first = !R.tgt;
    R.tgt = { pos: V3(p.x, p.y, p.z), q, s: p.s, at: performance.now() };
    R.smoke = p.m === 1;
    if (first) { R.pos.copy(R.tgt.pos); R.q.copy(q); }
  }
  // 친구 비행기 움직이기: 받은 자리에서 앞으로 날아간 만큼 더해 미리 그리고, 부드럽게 따라간다
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    dt = Math.min(dt || 0.016, 0.1);
    for (const R of remotes.values()) {
      if (!R.tgt) continue;
      const age = Math.min(1.5, (performance.now() - R.tgt.at) / 1000);
      const fwd = V3(0, 0, 1).applyQuaternion(R.tgt.q);
      const want = tmpV.copy(R.tgt.pos).addScaledVector(fwd, R.tgt.s * age);
      R.pos.lerp(want, Math.min(1, dt * 6));
      R.q.slerp(R.tgt.q, Math.min(1, dt * 6));
      R.pivot.position.copy(R.pos);
      R.pivot.quaternion.copy(R.q);
      spinProp(R.plane, R.kind === 'glider' ? 0 : 20, dt);
      if (R.smoke && (R.smokeT += dt) > 0.08) { R.smokeT = 0; R.plane.userData.tail.getWorldPosition(tmpV2); puff(tmpV2, '#FFFFFF', 1, 0.9); }
    }
    if (!F && puffs.length) tickPuffs(dt);
  });

  return {
    start, decorate, undecorate, remote,
    get flying() { return !!F; },
    get kind() { return F ? F.kind : null; },
  };
}
