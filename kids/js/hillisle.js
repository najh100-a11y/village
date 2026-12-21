// 진숲 어린이 마을 — 진숲 언덕 (2026-12-22)
// 건의함에서 '언덕이라도 오르고 싶어요', '언덕을 오르는 말씀 계단'과 '야곱의 사다리'를 바란 것을 목사님이 만들어 보자고 했다.
// 땅 높이는 isles.js의 hillY가 정하고, 여기서는 그 높이대로 언덕, 계단 네 줄, 빙 돌아 오르는 등산로, 꼭대기의 사닥다리를 짓는다.
// 계단마다 말씀 한 절(세 단)에 등불이 하나씩 있고, 말씀을 쓰면 켜진다 (js/steps.js, setLit). 말씀은 js/hill-data.js
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored, mergeGeos } from './merge.js';
import { makeIsle, HILL, HILL_ISLE, hillSlopeY, hillY, onStair, stairPoint, GYM } from './isles.js';
import { STAIRS } from './hill-data.js';

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const rng = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const RAD = Math.PI / 180;
const RUN = (HILL.r0 - HILL.r1) / HILL.steps, RISE = HILL.H / HILL.steps;
export const VERSE_STEPS = 3; // 말씀 한 절에 오르는 단 수
// 등산로: 서쪽 기슭에서 시작해 언덕 뒤(북쪽)를 돌아 동쪽으로 꼭대기에 닿는다. k 0~1
const TRAIL = { a0: 212, a1: 362 };
export function trailPoint(k) { const a = (TRAIL.a0 + (TRAIL.a1 - TRAIL.a0) * k) * RAD, d = HILL.r0 + 0.9 + (HILL.r1 - 0.6 - HILL.r0 - 0.9) * k; return { x: HILL.x + Math.cos(a) * d, z: HILL.z + Math.sin(a) * d }; }
const nearTrail = (x, z, m) => { for (let i = 0; i <= 40; i++) { const p = trailPoint(i / 40); if (Math.hypot(x - p.x, z - p.z) < m) return true; } return false; };
// 사닥다리: 꼭대기 마당 북쪽에 서서 하늘 구름까지 닿는다. 아래 너비 w0, 위 너비 w1, 북쪽으로 기운 정도 lean
export const LADDER = { x: HILL.x, z: HILL.z - 1.7, h: 10.6, w0: 2.5, w1: 1.6, lean: 0.16 };
const LADDER_DOOR = { x: HILL.x + 0.2, z: HILL.z + 0.5 };

// 길 찾기 점: 기슭 둘레, 계단, 등산로, 꼭대기, 체육관 앞마당
export function hillRoadPoints() {
  const out = [];
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; out.push([HILL.x + Math.cos(a) * 15.2, HILL.z + Math.sin(a) * 15.2]); }
  for (let i = 0; i < HILL.stairs.length; i++) for (const d of [15.3, 11.5, 8, 4.4, 2.6]) { const p = stairPoint(i, d); out.push([p.x, p.z]); }
  for (let k = 0; k <= 8; k++) { const p = trailPoint(k / 8); out.push([p.x, p.z]); }
  for (const dx of [-5, -1.5, 2, 5]) out.push([GYM.x + dx, GYM.z + GYM.d / 2 + 1.6]);
  return out;
}

function groundTexture() {
  const S = 1024, span = HILL.r0 * 2 + 3, u = S / span, px = (v) => (v + span / 2) * u;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d'), r = rng(77);
  x.fillStyle = '#86C65A'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 700; i++) {
    x.globalAlpha = 0.35; x.fillStyle = ['#93D166', '#7BBA50', '#9BD971', '#76B44C'][i % 4];
    x.beginPath(); x.ellipse(r() * S, r() * S, 8 + r() * 26, 6 + r() * 16, r() * 3, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  x.lineCap = x.lineJoin = 'round';
  // 등산로와 꼭대기 마당
  for (const [w, col] of [[1.75, '#CDB27C'], [1.35, '#EAD7A8']]) {
    x.strokeStyle = col; x.lineWidth = w * u; x.beginPath();
    for (let i = 0; i <= 60; i++) { const p = trailPoint(i / 60), X = px(p.x - HILL.x), Z = px(p.z - HILL.z); i ? x.lineTo(X, Z) : x.moveTo(X, Z); }
    x.stroke();
    x.fillStyle = col; x.beginPath(); x.arc(px(0), px(0), (HILL.r1 - 0.35 + (w - 1.35) / 2) * u, 0, 7); x.fill();
  }
  for (let i = 0; i < 260; i++) { // 길가 자갈
    const p = trailPoint(r()), X = px(p.x - HILL.x + (r() - 0.5) * 1.1), Z = px(p.z - HILL.z + (r() - 0.5) * 1.1);
    x.fillStyle = r() < 0.5 ? '#D9C28F' : '#F4E6C0'; x.beginPath(); x.arc(X, Z, 2 + r() * 3, 0, 7); x.fill();
  }
  for (let i = 0; i < 420; i++) {
    const a = r() * 7, d = Math.sqrt(r()) * HILL.r0, X = Math.cos(a) * d, Z = Math.sin(a) * d;
    if (d < HILL.r1 + 0.3 || nearTrail(HILL.x + X, HILL.z + Z, 1.1)) continue;
    const k = r(); x.fillStyle = k < 0.5 ? 'rgba(255,255,255,.85)' : k < 0.75 ? 'rgba(255,226,120,.9)' : 'rgba(255,182,206,.9)';
    x.beginPath(); x.arc(px(X), px(Z), 2.4 + r() * 1.8, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.flipY = false;
  return { t, span };
}

function hillMesh() {
  const { t, span } = groundTexture();
  const NA = 112, R = [0, 1.5, 3];
  for (let d = 3.6; d <= HILL.r0 + 1.01; d += 0.45) R.push(d);
  const P = [], U = [], I = [];
  for (const d of R) for (let k = 0; k <= NA; k++) {
    const a = (k / NA) * Math.PI * 2, x = Math.cos(a) * d, z = Math.sin(a) * d;
    P.push(x, hillSlopeY(d) + (d > HILL.r0 + 0.7 ? -0.03 : 0.012), z); U.push(x / span + 0.5, z / span + 0.5);
  }
  for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < NA; k++) { const a = j * (NA + 1) + k, b = a + NA + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() }));
  o.position.set(HILL.x, 0, HILL.z);
  o.receiveShadow = true;
  o.castShadow = true;
  return o;
}

// 둥근 빛 그림
function glowTex(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- 하나님의 사자: 흰옷을 입고 은은히 빛나는 모습 ----------
// 창세기 28장에는 생김새가 적혀 있지 않다. 날개를 그리지 않고 흰옷과 빛으로만 나타낸다
const FIG_VC = new THREE.MeshBasicMaterial({ vertexColors: true });
function figure(i, aura) {
  const g = new THREE.Group(), body = new THREE.Group();
  const robe = ['#FFFDF4', '#FFF8E6', '#FDFBFF'][i % 3], shade = '#F0E4C6', skin = ['#F6CFA8', '#E8B78C', '#FBDCBD'][i % 3], hair = ['#6B4A33', '#4A3427', '#8A6440'][i % 3];
  const M = (c) => toon(c);
  body.add(mk(new THREE.CylinderGeometry(0.13, 0.32, 0.86, 14), M(robe), 0, 0.45, 0));
  body.add(mk(new THREE.CylinderGeometry(0.325, 0.335, 0.05, 14), M('#FFE08A'), 0, 0.045, 0));
  body.add(mk(new THREE.CylinderGeometry(0.2, 0.205, 0.05, 14), M('#FFE08A'), 0, 0.55, 0));
  body.add(mk(new THREE.SphereGeometry(0.17, 12, 8), M(robe), 0, 0.83, 0));
  const head = mk(new THREE.SphereGeometry(0.25, 18, 14), M(skin), 0, 1.13, 0); body.add(head);
  const h = mk(new THREE.SphereGeometry(0.272, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), M(hair), 0, 1.15, -0.03); h.rotation.x = -0.35; body.add(h);
  for (const s of [-1, 1]) {
    body.add(mk(new THREE.SphereGeometry(0.026, 8, 6), M('#4E3626'), s * 0.085, 1.13, 0.235));
    body.add(mk(new THREE.SphereGeometry(0.035, 8, 6), M('#F5A79A'), s * 0.14, 1.07, 0.195));
  }
  body.add(mk(new THREE.BoxGeometry(0.07, 0.016, 0.02), M('#C9674F'), 0, 1.045, 0.24));
  body.add(mk(new THREE.BoxGeometry(0.02, 0.5, 0.02), M(shade), 0.12, 0.36, 0.235));
  mergeColored(body, FIG_VC);
  g.add(body);
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.17, 0.84, 0);
    a.add(mk(new THREE.CylinderGeometry(0.05, 0.1, 0.36, 8), M(robe), 0, -0.17, 0), mk(new THREE.SphereGeometry(0.055, 8, 6), M(skin), 0, -0.38, 0));
    mergeColored(a, FIG_VC);
    g.add(a);
    return a;
  });
  const sp = new THREE.Sprite(aura);
  sp.scale.set(2.1, 2.5, 1);
  sp.position.y = 0.7;
  sp.renderOrder = 1;
  g.add(sp);
  g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  return { g, body, arms };
}

export function buildHillIsle(v, { signMesh }) {
  const scene = v.scene, VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  // 바닥: 풀밭과 기슭 둘레 길, 입구에서 이어지는 길
  makeIsle(scene, HILL_ISLE, { layer: 9, draw: (ctx, px, u) => {
    const ga = HILL_ISLE.deg * RAD + Math.PI;
    for (const [w, col] of [[2.3, '#CDB27C'], [1.9, '#EAD7A8']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(px(0), px(0), 15.1 * u, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(Math.cos(ga) * 15), px(Math.sin(ga) * 15)); ctx.lineTo(px(Math.cos(ga) * 19), px(Math.sin(ga) * 19)); ctx.stroke();
    }
  } });
  scene.add(hillMesh());

  // ---------- 말씀 계단 ----------
  const g = new THREE.Group();
  const stoneA = toon('#E9E1D0'), stoneB = toon('#DDD3BE'), side = toon('#C9BDA4');
  const lampAt = [];
  STAIRS.forEach((S, i) => {
    const yaw = -HILL.stairs[i] * RAD; // 로컬 +x가 바깥(기슭 쪽)
    const st = new THREE.Group();
    st.position.set(HILL.x, 0, HILL.z);
    st.rotation.y = yaw;
    const col = toon(S.color);
    for (let k = 0; k < HILL.steps; k++) {
      const d = HILL.r0 - (k + 0.5) * RUN, top = (k + 1) * RISE, last = k % VERSE_STEPS === VERSE_STEPS - 1;
      st.add(mk(new THREE.BoxGeometry(RUN + 0.015, 0.62, HILL.hw * 2), k % 2 ? stoneA : stoneB, d, top - 0.31, 0));
      if (last) st.add(mk(new THREE.BoxGeometry(RUN * 0.7, 0.03, HILL.hw * 2 - 0.3), col, d, top + 0.008, 0)); // 말씀 디딤돌: 계단 빛깔 띠
    }
    // 양옆 돌 난간 (비탈을 따라)
    const len = Math.hypot(HILL.r0 - HILL.r1, HILL.H), an = Math.atan2(HILL.H, HILL.r0 - HILL.r1);
    for (const s of [-1, 1]) { const b = mk(new THREE.BoxGeometry(len + 0.2, 0.34, 0.2), side, (HILL.r0 + HILL.r1) / 2, HILL.H / 2 + 0.12, s * (HILL.hw + 0.1)); b.rotation.z = -an; st.add(b); }
    // 말씀마다 등불 기둥 (오르며 보아 오른쪽)
    for (let n = 0; n < S.v.length; n++) {
      const d = HILL.r0 - (n * VERSE_STEPS + 2.5) * RUN, y = hillSlopeY(d), w = HILL.hw + 0.38;
      st.add(mk(new THREE.CylinderGeometry(0.05, 0.07, 0.86, 8), toon('#7A5233'), d, y + 0.43, -w), mk(new THREE.ConeGeometry(0.2, 0.16, 8), col, d, y + 1.17, -w));
      const p = stairPoint(i, d, -w);
      lampAt.push([p.x, y + 0.98, p.z]);
    }
    // 기슭 문: 기둥 둘과 이름판. 문을 누르면 말씀 계단을 시작하고, 계단을 누르면 그냥 걸어 올라간다
    const gate = new THREE.Group(); st.add(gate);
    for (const s of [-1, 1]) { gate.add(mk(new THREE.CylinderGeometry(0.13, 0.16, 2.5, 10), toon('#FFFDF7'), HILL.r0 + 0.35, 1.25, s * 1.3), mk(new THREE.SphereGeometry(0.2, 12, 8), col, HILL.r0 + 0.35, 2.6, s * 1.3)); }
    mergeColored(gate, VC);
    mergeColored(st, VC);
    const sg = signMesh(S.name, 2.75, { bg: '#FFFDF7', fg: '#4E3626', border: S.color, sub: S.book });
    sg.position.set(HILL.r0 + 0.35, 2.35, 0);
    sg.rotation.y = Math.PI / 2;
    gate.add(sg);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.7, 2.6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(HILL.r0 + 0.35, 1.35, 0); gate.add(hit);
    gate.userData.pick = { type: 'building', id: S.id };
    g.add(st);
    v.pickRoots.push(gate);
    const dp = stairPoint(i, HILL.r0 + 1.25);
    v.doors.push({ id: S.id, name: S.name, pos: new THREE.Vector3(dp.x, 0, dp.z) });
    for (const s of [-1, 1]) { const p = stairPoint(i, HILL.r0 + 0.35, s * 1.3); v.addObstacleCircle(p.x, p.z, 0.14, true); }
  });
  scene.add(g);
  // 등불: 켜진 것과 꺼진 것 (한 번에 그린다)
  const LN = STAIRS[0].v.length, OFF = new THREE.Color('#8F8A80'), ON = new THREE.Color('#FFE27A');
  const lampMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 12, 9), lampMat, lampAt.length);
  const M4 = new THREE.Matrix4();
  lampAt.forEach(([x, y, z], i) => { lamps.setMatrixAt(i, M4.makeTranslation(x, y, z)); lamps.setColorAt(i, OFF); });
  lamps.computeBoundingSphere();
  scene.add(lamps);
  const haloMat = new THREE.SpriteMaterial({ map: glowTex('rgba(255,232,150,.75)', 'rgba(255,220,120,0)'), transparent: true, depthWrite: false });
  const halos = lampAt.map(([x, y, z]) => { const s = new THREE.Sprite(haloMat); s.position.set(x, y, z); s.scale.setScalar(1.15); s.visible = false; scene.add(s); return s; });
  // lit: { 계단 id: 켜진 말씀 수 }
  function setLit(lit = {}) {
    STAIRS.forEach((S, i) => { for (let n = 0; n < LN; n++) { const on = n < (lit[S.id] || 0), k = i * LN + n; lamps.setColorAt(k, on ? ON : OFF); halos[k].visible = on; } });
    lamps.instanceColor.needsUpdate = true;
  }

  // ---------- 언덕의 나무, 덤불, 바위 (길과 계단을 피해서) ----------
  const nat = new THREE.Group(), r = rng(4021), placed = [];
  const free = (x, z, m) => onStair(x, z, 0.75 + m) < 0 && !nearTrail(x, z, 1.15 + m) && !placed.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + m);
  const leaf = ['#4E9E57', '#5FAE4E', '#3F8F55'];
  for (let i = 0, n = 0; i < 900 && n < 40; i++) {
    const a = r() * Math.PI * 2, d = 5.4 + r() * 8, x = HILL.x + Math.cos(a) * d, z = HILL.z + Math.sin(a) * d;
    const back = Math.sin(a) < -0.1, kind = n < 13 ? 'pine' : n < 25 ? 'bush' : 'rock';
    if (kind === 'pine' && !back && d < 8) continue; // 앞쪽 위에는 큰 나무를 두지 않아 사닥다리가 가리지 않게
    if (!free(x, z, kind === 'pine' ? 0.75 : 0.45)) continue;
    n++;
    const y = hillY(x, z), t = new THREE.Group(), s = 0.75 + r() * 0.4;
    if (kind === 'pine') {
      t.add(mk(new THREE.CylinderGeometry(0.13, 0.2, 1.1, 7), toon('#8A5A3B'), 0, 0.45, 0));
      [[1.0, 1.25, 1.35], [0.8, 1.1, 2.0], [0.55, 0.95, 2.65]].forEach(([w, h, yy]) => t.add(mk(new THREE.ConeGeometry(w, h, 9), toon(leaf[n % 3]), 0, yy, 0)));
      v.addObstacleCircle(x, z, 0.32 * s);
    } else if (kind === 'bush') {
      t.add(mk(new THREE.SphereGeometry(0.5, 10, 8), toon(leaf[n % 3]), 0, 0.22, 0), mk(new THREE.SphereGeometry(0.36, 9, 7), toon('#7ACB66'), 0.42, 0.16, 0.1));
      for (let k = 0; k < 4; k++) t.add(mk(new THREE.SphereGeometry(0.07, 6, 5), toon(['#F6A2C4', '#FFE27A', '#FFFDF7'][n % 3]), Math.cos(k * 1.7) * 0.36, 0.5, Math.sin(k * 1.7) * 0.34));
      v.addObstacleCircle(x, z, 0.5);
    } else {
      const k = mk(new THREE.DodecahedronGeometry(0.45, 0), toon(n % 2 ? '#B7B4AC' : '#A6A29A'), 0, 0.12, 0); k.scale.set(1.2, 0.75, 1); t.add(k);
      v.addObstacleCircle(x, z, 0.48);
    }
    t.position.set(x, y - 0.05, z); t.scale.setScalar(s); t.rotation.y = r() * 6;
    nat.add(t);
    placed.push([x, z, kind === 'pine' ? 0.95 : 0.6]);
  }
  // 등산로 높이 팻말과 입구 팻말
  for (const k of [0.33, 0.66]) {
    const p = trailPoint(k), a = Math.atan2(p.z - HILL.z, p.x - HILL.x), x = p.x + Math.cos(a) * 1.05, z = p.z + Math.sin(a) * 1.05;
    const s = v.postSign(`높이 ${hillY(p.x, p.z).toFixed(0)}m`, 1.15);
    s.position.set(x, hillY(x, z), z); nat.add(s); v.addObstacleCircle(x, z, 0.1);
  }
  { const p = trailPoint(0), s = v.postSign('등산로', 1.3); s.position.set(p.x - 1.35, 0, p.z + 0.6); nat.add(s); v.addObstacleCircle(p.x - 1.35, p.z + 0.6, 0.1); }
  // 꼭대기 깃발
  {
    const x = HILL.x - 2.35, z = HILL.z - 2.3, s = v.postSign('진숲 언덕 꼭대기', 1.9);
    s.position.set(x, HILL.H, z); nat.add(s); v.addObstacleCircle(x, z, 0.12, true);
  }
  mergeColored(nat, VC);
  scene.add(nat);

  // ---------- 야곱의 사닥다리 ----------
  const L = LADDER, lad = new THREE.Group(), shineMats = []; // 밤일수록 더 빛나는 재질 [재질, 낮 세기, 밤에 더할 세기]
  lad.position.set(L.x, HILL.H, L.z);
  const at = (k, side2 = 0, out = 0) => ({ x: side2 * (L.w0 + (L.w1 - L.w0) * k) / 2, y: k * L.h, z: -k * L.h * L.lean + out }); // k 0 땅 ~ 1 하늘
  {
    const items = [], tilt = -Math.atan(L.lean);
    const add = (geo, x, y, z, rx, rz) => items.push({ geo, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1)) });
    const len = L.h * Math.sqrt(1 + L.lean * L.lean), tz = Math.atan((L.w0 - L.w1) / 2 / L.h);
    for (const s of [-1, 1]) { const p = at(0.5, s); add(new THREE.BoxGeometry(0.16, len, 0.16), p.x, p.y, p.z, tilt, s * tz); }
    const n = 24;
    for (let i = 1; i < n; i++) { const k = i / n, p = at(k); add(new THREE.BoxGeometry(L.w0 + (L.w1 - L.w0) * k, 0.1, 0.24), 0, p.y, p.z, tilt, 0); }
    const wood = new THREE.Mesh(mergeGeos(items), new THREE.MeshToonMaterial({ color: '#FFE3A0', emissive: '#B98A2E', emissiveIntensity: 0.65, gradientMap: toonGradient() }));
    wood.castShadow = true;
    shineMats.push([wood.material, 0.65, 0.75]);
    lad.add(wood);
  }
  // 하늘이 열린 자리: 구름과 빛
  const top = at(1), sky = new THREE.Group();
  sky.position.set(0, top.y + 0.5, top.z - 0.4);
  const shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,248,214,1)', 'rgba(255,226,140,0)'), transparent: true, depthWrite: false, fog: false }));
  shine.scale.set(13, 9, 1); shine.position.set(0, 1.0, -1.2);
  sky.add(shine);
  {
    const items = [], cr = rng(911), geo = new THREE.SphereGeometry(1, 14, 10);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, d = 2.1 + cr() * 1.1, s = 0.75 + cr() * 0.65;
      items.push({ geo, m: new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * d * 1.25, (cr() - 0.5) * 0.8, Math.sin(a) * d * 0.7), new THREE.Quaternion(), new THREE.Vector3(s * 1.3, s * 0.75, s)) });
    }
    for (const [x, y, z, s] of [[-1.4, 0.35, 1.3, 0.75], [1.4, 0.3, 1.3, 0.75], [0, 0.7, -0.6, 1.3], [-0.9, 1.0, -0.8, 1.1], [1.0, 0.95, -0.8, 1.1]]) items.push({ geo, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(s * 1.2, s * 0.8, s)) });
    const cloud = new THREE.Mesh(mergeGeos(items), new THREE.MeshToonMaterial({ color: '#FFFFFF', emissive: '#FFF1CF', emissiveIntensity: 0.45, gradientMap: toonGradient(), fog: false }));
    sky.add(cloud);
    shineMats.push([cloud.material, 0.45, 0.4]);
  }
  lad.add(sky);
  // 사닥다리를 따라 내려오는 옅은 빛기둥
  const beamGeo = new THREE.CylinderGeometry(1.7, 2.3, L.h, 28, 1, true);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: '#FFF0B8', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.set(0, L.h / 2, -L.h * L.lean / 2);
  beam.rotation.x = -Math.atan(L.lean);
  lad.add(beam);
  // 오르내리는 하나님의 사자 여섯
  const aura = new THREE.SpriteMaterial({ map: glowTex('rgba(255,250,224,.6)', 'rgba(255,232,150,0)'), transparent: true, depthWrite: false });
  const N = 6, figs = Array.from({ length: N }, (_, i) => { const f = figure(i, aura); lad.add(f.g); return f; });
  const ease = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const PERIOD = 46; // 한 번 올랐다가 내려오는 시간 (초). 모든 기기가 같은 시계로 움직인다
  function tickLadder() {
    const T = Date.now() / 1000;
    figs.forEach((f, i) => {
      const p = ((T / PERIOD + i / N) % 1) * 2; // 0~1 오르기, 1~2 내려오기
      const up = p < 1, k = 0.02 + 0.99 * (up ? p : 2 - p);
      const turnK = up ? ease(0, 0.03, p) * (1 - ease(0.97, 1, p)) : ease(1, 1.03, p) * (1 - ease(1.97, 2, p));
      const q = at(k, 0.5 * turnK * (up ? 1 : -1), up ? 0.34 : 0.42);
      const step = Math.sin(k * L.h * 7);
      f.g.position.set(q.x, q.y - 0.02 + Math.abs(step) * 0.03, q.z);
      f.g.rotation.y = up ? Math.PI * ease(-0.02, 0.03, p) : Math.PI * (1 - ease(1, 1.03, p)); // 오를 때는 사닥다리를, 내려올 때는 앞을 본다
      f.body.rotation.z = step * 0.035;
      const reach = up ? -2.3 : -0.5;
      f.arms[0].rotation.x = reach + step * (up ? 0.45 : 0.25);
      f.arms[1].rotation.x = reach - step * (up ? 0.45 : 0.25);
      f.arms[0].rotation.z = -0.25; f.arms[1].rotation.z = 0.25;
      f.g.visible = k < 0.975; // 구름 속으로 들어가면 보이지 않는다
    });
    for (const [m, a, b] of shineMats) m.emissiveIntensity = a + b * (v.glowLevel || 0);
    beam.material.opacity = 0.11 + 0.035 * Math.sin(T * 0.9);
  }
  // 야곱이 기둥으로 세운 돌 (창세기 28장 18절)
  const stone = mk(new THREE.CylinderGeometry(0.3, 0.38, 1.05, 7), toon('#B9B3A6'), 2.05, 0.5, 1.15); stone.rotation.y = 0.4;
  const cap = mk(new THREE.SphereGeometry(0.31, 9, 6), toon('#C8C2B4'), 2.05, 1.03, 1.15); cap.scale.y = 0.45;
  lad.add(stone, cap);
  const ls = signMesh('야곱의 돌기둥', 1.25, { bg: '#FFFDF7', fg: '#6B4429', border: '#B9A98E' });
  ls.position.set(2.05, 1.5, 1.2); lad.add(ls);
  lad.userData.pick = { type: 'building', id: 'ladder' };
  scene.add(lad);
  v.pickRoots.push(lad);
  v.addObstacleBox(L.x, L.z - 0.15, L.w0 / 2 + 0.1, 0.3);
  v.addObstacleCircle(L.x + 2.05, L.z + 1.15, 0.36, true);
  v.doors.push({ id: 'ladder', name: '야곱의 사닥다리', pos: new THREE.Vector3(LADDER_DOOR.x, HILL.H, LADDER_DOOR.z) });

  // 체육관으로 이어지는 디딤돌
  const path = new THREE.Group(), pm = toon('#EAD7A8');
  for (let i = 0; i < 9; i++) { const k = i / 8, o = mk(new THREE.CylinderGeometry(0.5, 0.53, 0.05, 12), pm, HILL.x - 14.9 + (GYM.x + 6.4 - HILL.x + 14.9) * k, 0.028, HILL.z + 6.2 + (GYM.z + 4.4 - HILL.z - 6.2) * k + Math.sin(k * 5) * 0.3); o.castShadow = false; path.add(o); }
  mergeColored(path, VC);
  scene.add(path);

  // 꼭대기에 오른 것을 알린다 (오를 때마다 한 번. 기슭까지 내려가면 다시)
  const api = { setLit, onTop: null, ladder: lad };
  let topped = false;
  (v.tickers || (v.tickers = [])).push(() => {
    const c = v.camPos, near = !v.atHome && Math.hypot(c.x - HILL.x, c.z - HILL.z) < 95;
    const pq = v.player && v.player.root.position;
    const block = near && pq && v.mode === 'play' && Math.hypot(c.x - LADDER.x, c.z - LADDER.z) < 10 && Math.hypot(pq.x - HILL.x, pq.z - HILL.z) > HILL.r1 + 1; // 언덕 뒤에 있으면 화면을 가리는 사닥다리를 잠깐 감춘다
    lad.visible = (near || (v.mapT || 0) > 0.05) && !block;
    if (near) tickLadder();
    if (!v.player || v.atHome || v.mode !== 'play') return;
    const p = v.player.root.position, d = Math.hypot(p.x - HILL.x, p.z - HILL.z);
    if (!topped && d < HILL.r1 - 0.4) { topped = true; if (api.onTop) api.onTop(); } else if (topped && d > HILL.r0) topped = false;
  });
  return api;
}
