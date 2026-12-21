// 진숲 어린이 마을 — 진숲 체육관 (2026-12-22)
// 건의함에서 '체육관을 만들어 주세요'(역기, 아령, 오래 매달리기, 복싱, 비 오는 날 러닝머신)를 바란 것을 목사님이 만들어 보자고 했다.
// 진숲 언덕 서쪽 옆, 앞(남쪽)이 트인 건물이다. 안에 여덟 자리가 있고, 나와 친구 모두 같은 자세 함수(pose)로 움직인다. 놀이는 js/gym.js
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored, mergeStatic } from './merge.js';
import { GYM } from './isles.js';
import { resetLimbs } from './park.js';

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const T = (c) => (typeof c === 'string' ? toon(c) : c);
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), T(c), x, y, z); g.add(o); return o; };
const cyl = (g, r0, r1, h, c, x, y, z, seg = 14) => { const o = mk(new THREE.CylinderGeometry(r0, r1, h, seg), T(c), x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, seg = 12) => { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 3)), T(c), x, y, z); g.add(o); return o; };

const FLOOR = 0.06, BAR_Y = 2.86, HANG_Y = 0.62, BELT_Y = 0.24, BAG = { x: 5.95, z: -0.2 };
// 자리 (번호는 친구에게 보내는 자리 번호): k 운동, x·z 건물 가운데에서 잰 자리, rot 보는 쪽
export const SEATS = [
  { k: 'run', x: -6.45, z: -0.35, rot: 0 }, { k: 'run', x: -5.0, z: -0.35, rot: 0 },
  { k: 'bar', x: -3.05, z: -0.45, rot: 0 },
  { k: 'dumb', x: -1.15, z: -0.2, rot: 0 }, { k: 'dumb', x: 0.3, z: -0.2, rot: 0 },
  { k: 'hang', x: 2.0, z: -0.5, rot: 0 }, { k: 'hang', x: 3.45, z: -0.5, rot: 0 },
  { k: 'box', x: 5.05, z: -0.2, rot: Math.PI / 2 },
].map((s, i) => ({ ...s, i, wx: GYM.x + s.x, wz: GYM.z + s.z, y: s.k === 'run' ? BELT_Y : FLOOR }));
export const GYM_KINDS = {
  run: { id: 'gym_run', name: '러닝머신', icon: '🏃', x: -5.7 },
  bar: { id: 'gym_bar', name: '역기 들기', icon: '🏋️', x: -3.05 },
  dumb: { id: 'gym_dumb', name: '아령 운동', icon: '💪', x: -0.45 },
  hang: { id: 'gym_hang', name: '오래 매달리기', icon: '🙌', x: 2.7 },
  box: { id: 'gym_box', name: '권투 연습', icon: '🥊', x: 5.2 },
};

// 팔을 뻗어 손이 몸 좌표 (x, y, z)에 닿게 한다 (짧은 팔은 조금 늘인다)
const DOWN = new THREE.Vector3(0, -1, 0), dir = new THREE.Vector3();
function reach(av, i, x, y, z) {
  const a = av.arms[i];
  dir.set(x, y, z).sub(a.position);
  const d = dir.length() || 1;
  a.quaternion.setFromUnitVectors(DOWN, dir.multiplyScalar(1 / d));
  a.scale.set(1, Math.max(0.75, Math.min(3.2, d / 0.44)), 1);
}
export function relax(av) { for (const a of av.arms) { a.scale.set(1, 1, 1); a.rotation.set(0, 0, 0); } resetLimbs(av); av.body.rotation.x = 0; }
const mix = (a, b, k) => a + (b - a) * k;

export function buildGym(v, { signMesh }) {
  const G = GYM, W = G.w, D = G.d, H = 3.6, VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  const root = new THREE.Group(); // 바닥, 뒤벽, 옆벽, 기구 (흐려지지 않는다)
  root.position.set(G.x, 0, G.z);
  // 앞마당과 바닥
  box(root, W + 0.6, 0.05, 3.2, '#EAD7A8', 0, 0.012, D / 2 + 1.5).castShadow = false;
  box(root, W, FLOOR, D, '#E9B872', 0, FLOOR / 2, 0);
  for (let i = 1; i < 15; i++) box(root, 0.03, 0.01, D - 0.3, '#D7A35E', -W / 2 + i, FLOOR + 0.002, 0).castShadow = false;
  // 뒤벽과 옆벽: 아래는 파란 보호대, 위는 크림색, 가운데 거울과 창
  box(root, W, H, 0.2, '#FFF3DC', 0, H / 2, -D / 2 + 0.1);
  box(root, W - 0.1, 0.95, 0.08, '#4F8FD0', 0, 0.53, -D / 2 + 0.24);
  for (const s of [-1, 1]) { box(root, 0.2, H, D * 0.62, '#FFF3DC', s * (W / 2 - 0.1), H / 2, -D * 0.19); box(root, 0.08, 0.95, D * 0.6, '#4F8FD0', s * (W / 2 - 0.24), 0.53, -D * 0.19); }
  for (const [x, w] of [[-5.7, 2.6], [-1.6, 3.6], [2.72, 3.0]]) { box(root, w + 0.14, 1.5, 0.04, '#FFFFFF', x, 1.95, -D / 2 + 0.22); box(root, w, 1.36, 0.04, '#BFE3F2', x, 1.95, -D / 2 + 0.24); box(root, 0.06, 1.36, 0.05, '#E4F6FC', x - w * 0.22, 1.95, -D / 2 + 0.25).rotation.z = -0.5; }
  // 바닥 매트
  for (const [x, w, c] of [[-3.05, 2.3, '#5C6673'], [-0.45, 2.7, '#7CC46F'], [2.72, 2.8, '#F0A34A'], [5.3, 2.5, '#E0605A']]) box(root, w, 0.04, 2.5, c, x, FLOOR + 0.02, -0.3).castShadow = false;
  // 러닝머신 둘
  const belts = [];
  for (const s of SEATS.filter((q) => q.k === 'run')) {
    box(root, 1.05, 0.2, 2.2, '#4A5563', s.x, 0.12, s.z);
    for (const q of [-1, 1]) { box(root, 0.09, 0.05, 2.0, '#F0A34A', s.x + q * 0.48, 0.245, s.z); const p = box(root, 0.08, 1.05, 0.08, '#C9CED6', s.x + q * 0.5, 0.74, s.z + 0.85); p.rotation.x = 0.12; box(root, 0.07, 0.07, 0.62, '#4A5563', s.x + q * 0.5, 1.02, s.z + 0.62); }
    const pn = box(root, 1.08, 0.3, 0.1, '#4A5563', s.x, 1.2, s.z + 0.93); pn.rotation.x = 0.5;
    const c = document.createElement('canvas'); c.width = 16; c.height = 64;
    const x = c.getContext('2d'); x.fillStyle = '#2F3742'; x.fillRect(0, 0, 16, 64); x.fillStyle = '#566272'; x.fillRect(0, 4, 16, 6); x.fillRect(0, 36, 16, 6);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); t.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 2.06), new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() }));
    b.rotation.x = -Math.PI / 2; b.position.set(s.x, 0.228, s.z); b.receiveShadow = true; b.userData.noMerge = true;
    root.add(b); belts[s.i] = t;
  }
  // 아령 받침대 (뒤쪽)
  box(root, 2.3, 0.08, 0.42, '#8A6440', -0.45, 0.62, -2.35);
  for (const s of [-1, 1]) box(root, 0.1, 0.6, 0.36, '#6B4A33', -0.45 + s * 1.05, 0.32, -2.35);
  for (let i = 0; i < 4; i++) { const x = -1.2 + i * 0.5, c = ['#EF6461', '#5DA9E9', '#F6D55C', '#7CC46F'][i]; cyl(root, 0.03, 0.03, 0.26, '#C9CED6', x, 0.76, -2.35).rotation.x = Math.PI / 2; for (const s of [-1, 1]) cyl(root, 0.1, 0.1, 0.1, c, x, 0.76, -2.35 + s * 0.14).rotation.x = Math.PI / 2; }
  // 철봉 (두 사람)
  for (const x of [1.18, 4.26]) { cyl(root, 0.07, 0.09, BAR_Y + 0.05, '#D9483B', x, BAR_Y / 2, -0.05); cyl(root, 0.26, 0.3, 0.08, '#8A2F26', x, FLOOR + 0.06, -0.05); }
  { const b = cyl(root, 0.045, 0.045, 3.1, '#E8EBF0', 2.72, BAR_Y, -0.05); b.rotation.z = Math.PI / 2; }
  // 샌드백 거는 틀
  cyl(root, 0.08, 0.1, 3.0, '#4A5563', BAG.x + 0.85, 1.5, BAG.z - 1.0); box(root, 0.12, 0.12, 1.15, '#4A5563', BAG.x + 0.85, 2.98, BAG.z - 0.5); box(root, 0.95, 0.12, 0.12, '#4A5563', BAG.x + 0.42, 2.98, BAG.z);
  // 문마다 이름 팻말 (뒤벽 위)
  mergeColored(root, VC);
  for (const K of Object.values(GYM_KINDS)) { const sg = signMesh(K.name, 1.7, { bg: '#FFFDF7', fg: '#4E3626', border: '#4F8FD0' }); sg.position.set(K.x, 3.12, -D / 2 + 0.26); root.add(sg); }
  v.scene.add(root);

  // 움직이는 기구: 역기, 아령, 샌드백
  const bar = new THREE.Group();
  cyl(bar, 0.035, 0.035, 2.1, '#E8EBF0', 0, 0, 0).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) for (const [x, r, c] of [[0.82, 0.3, '#EF6461'], [0.93, 0.25, '#5DA9E9'], [1.02, 0.2, '#F6D55C']]) cyl(bar, r, r, 0.1, c, s * x, 0, 0, 20).rotation.z = Math.PI / 2;
  mergeColored(bar, VC); v.scene.add(bar);
  const dumbs = {};
  for (const s of SEATS.filter((q) => q.k === 'dumb')) dumbs[s.i] = [0, 1].map(() => { const d = new THREE.Group(); cyl(d, 0.03, 0.03, 0.26, '#C9CED6', 0, 0, 0).rotation.z = Math.PI / 2; for (const q of [-1, 1]) cyl(d, 0.115, 0.115, 0.11, s.i === 3 ? '#F2789F' : '#5DA9E9', q * 0.15, 0, 0).rotation.z = Math.PI / 2; mergeColored(d, VC); v.scene.add(d); return d; });
  const bag = new THREE.Group();
  bag.position.set(G.x + BAG.x, 2.95, G.z + BAG.z);
  cyl(bag, 0.012, 0.012, 0.75, '#8A97A6', 0, -0.37, 0); cyl(bag, 0.3, 0.3, 1.45, '#D9483B', 0, -1.45, 0, 20); ball(bag, 0.3, '#D9483B', 0, -0.73, 0).scale.y = 0.35; ball(bag, 0.3, '#D9483B', 0, -2.17, 0).scale.y = 0.35;
  for (const y of [-1.0, -1.85]) cyl(bag, 0.306, 0.306, 0.09, '#FFF3DC', 0, y, 0, 20);
  mergeColored(bag, VC); v.scene.add(bag);
  const swing = { a: 0, w: 0 };
  function hitBag(p = 1) { swing.w += 2.4 * p; }

  // 지붕과 앞 기둥: 안에 들어가면 흐려진다
  const top = new THREE.Group();
  box(top, W + 0.8, 0.26, D + 0.9, '#4F8FD0', 0, H + 0.13, 0.05);
  box(top, W + 0.9, 0.16, 0.14, '#FFFFFF', 0, H + 0.18, D / 2 + 0.5);
  for (const x of [-W / 2 + 0.2, -W / 6, W / 6, W / 2 - 0.2]) { cyl(top, 0.14, 0.16, H, '#FFFDF7', x, H / 2, D / 2 - 0.1); cyl(top, 0.2, 0.22, 0.2, '#F0A34A', x, 0.14, D / 2 - 0.1); }
  // 지붕 위 커다란 아령
  { const b = cyl(top, 0.13, 0.13, 2.0, '#E8EBF0', 0, H + 1.6, 0); b.rotation.z = Math.PI / 2; for (const s of [-1, 1]) for (const [x, r, c] of [[0.95, 0.62, '#EF6461'], [1.3, 0.45, '#F6D55C']]) cyl(top, r, r, 0.3, c, s * x, H + 1.6, 0, 24).rotation.z = Math.PI / 2; for (const s of [-1, 1]) box(top, 0.16, 1.0, 0.16, '#FFFFFF', s * 0.5, H + 0.75, 0); }
  const sg = signMesh('진숲 체육관', 4.2, { bg: '#FFFDF7', fg: '#2F6FB8', border: '#F0A34A' });
  sg.position.set(0, H - 0.18, D / 2 + 0.5); top.add(sg);
  top.traverse((o) => { if (o.isMesh) o.castShadow = false; }); // 안이 어둡지 않게 지붕은 그림자를 드리우지 않는다
  mergeStatic(top);
  top.position.set(G.x, 0, G.z);
  v.scene.add(top);
  const fade = v.makeFadeable(top, G.x, G.z, 5);
  fade.pts = [-5, 0, 5].map((dx) => [G.x + dx, G.z, 3.6]);
  fade.lo = 0.1;

  // 부딪히는 자리와 문
  v.addObstacleBox(G.x, G.z - D / 2 + 0.1, W / 2, 0.2);
  for (const s of [-1, 1]) v.addObstacleBox(G.x + s * (W / 2 - 0.1), G.z - D * 0.19, 0.15, D * 0.31);
  for (const s of SEATS) if (s.k === 'run') v.addObstacleBox(s.wx, s.wz, 0.55, 1.1);
  v.addObstacleBox(G.x - 3.05, G.z + 0.05, 1.1, 0.35);
  v.addObstacleBox(G.x - 0.45, G.z - 2.35, 1.15, 0.25);
  v.addObstacleCircle(G.x + BAG.x, G.z + BAG.z, 0.35, true);
  for (const x of [1.18, 4.26]) v.addObstacleCircle(G.x + x, G.z - 0.05, 0.14, true);
  for (const x of [-W / 2 + 0.2, -W / 6, W / 6, W / 2 - 0.2]) v.addObstacleCircle(G.x + x, G.z + D / 2 - 0.1, 0.16, true);
  for (const K of Object.values(GYM_KINDS)) {
    v.doors.push({ id: K.id, name: K.name, pos: new THREE.Vector3(G.x + K.x, 0, G.z + 1.75) });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(K.id === 'gym_run' || K.id === 'gym_hang' || K.id === 'gym_dumb' ? 2.6 : 1.9, 2.4, 2.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(G.x + K.x, 1.2, G.z - 0.4);
    hit.userData.pick = { type: 'building', id: K.id };
    v.scene.add(hit); v.pickRoots.push(hit);
  }

  // ---------- 자세 (나와 친구가 같이 쓴다) ----------
  const used = {};
  // st: { ph 걸음, v 빠르기, k 역기 높이 0~1, a·b 아령 높이, sway 매달려 흔들리기, drop 떨어지기, p 주먹 [왼, 오] }
  function pose(i, av, st, dt) {
    const s = SEATS[i];
    used[i] = v.time;
    const B = av.body, L = av.legs;
    if (s.k === 'run') {
      const run = st.v || 0, sw = Math.sin(st.ph || 0), amp = run ? 0.55 + 0.17 * run : 0;
      L[0].rotation.x = sw * amp; L[1].rotation.x = -sw * amp;
      av.arms[0].rotation.x = -sw * amp; av.arms[1].rotation.x = sw * amp;
      B.position.y = run ? Math.abs(Math.sin(st.ph)) * (0.04 + 0.025 * run) : B.position.y;
      B.rotation.x = run * 0.045;
      belts[i].offset.y += dt * run * 0.75;
    } else if (s.k === 'bar') {
      const k = st.k || 0, low = Math.max(0, 1 - k * 2), hi = Math.max(0, k * 2 - 1);
      B.position.y = -0.1 * low; B.rotation.x = 0.34 * low;
      const y = low > 0 ? mix(0.95, 0.4, low) : mix(0.95, 2.3, hi), z = mix(mix(0.52, 0.62, Math.min(1, k * 2)), 0.2, hi * hi) + Math.sin(hi * Math.PI) * 0.35;
      for (const q of [0, 1]) reach(av, q, (q ? 1 : -1) * mix(0.42, 0.62, hi), y - B.position.y, z);
      L[0].rotation.x = -0.35 * low; L[1].rotation.x = -0.35 * low;
      bar.position.set(s.wx, s.y + y + (st.shake || 0) * 0.02 * Math.sin(v.time * 40), s.wz + z);
      bar.rotation.z = (st.shake || 0) * 0.02 * Math.sin(v.time * 23);
    } else if (s.k === 'dumb') {
      [st.a || 0, st.b || 0].forEach((k, q) => {
        const sg2 = q ? 1 : -1, x = sg2 * mix(0.47, 0.44, k), y = mix(0.42, 1.02, k), z = mix(0.1, 0.42, k) + Math.sin(k * Math.PI) * 0.12;
        reach(av, q, x, y, z);
        dumbs[i][q].position.set(s.wx + x, s.y + y, s.wz + z);
      });
    } else if (s.k === 'hang') {
      const dr = st.drop || 0, sway = (st.sway || 0) * Math.sin(v.time * 2.1);
      for (const q of [0, 1]) reach(av, q, (q ? 1 : -1) * mix(0.66, 0.5, dr), mix(BAR_Y - HANG_Y - s.y, 0.5, dr), mix(0.45, 0.1, dr));
      B.rotation.z = sway * 0.08 * (1 - dr); B.position.y = 0;
      L[0].rotation.x = 0.12 + sway * 0.3; L[1].rotation.x = 0.12 - sway * 0.3;
    } else {
      const [p0, p1] = st.p || [0, 0];
      B.position.y = Math.abs(Math.sin(v.time * 6)) * 0.035; B.rotation.x = 0.06;
      B.rotation.y = (p0 - p1) * -0.35;
      reach(av, 0, mix(-0.3, -0.05, p0), 1.0, mix(0.42, 0.8, p0));
      reach(av, 1, mix(0.3, 0.05, p1), 1.0, mix(0.42, 0.8, p1));
      L[0].rotation.x = -0.18; L[1].rotation.x = 0.2;
    }
  }
  // 주민 뿌리 높이 (매달리면 발이 뜬다)
  const rootY = (i, st = {}) => SEATS[i].y + (SEATS[i].k === 'hang' ? HANG_Y * (1 - (st.drop || 0)) : 0);
  const restBar = () => { bar.position.set(SEATS[2].wx, 0.4, SEATS[2].wz + 0.52); bar.rotation.z = 0; };
  const restDumb = (i) => dumbs[i].forEach((d, q) => d.position.set(SEATS[i].wx + (q ? 0.3 : -0.3), FLOOR + 0.15, SEATS[i].wz + 0.35));
  restBar(); restDumb(3); restDumb(4);

  // 그 운동의 빈 자리 (없으면 null)
  function freeSeat(kind) {
    const busy = new Set([...v.remotes.values()].filter((r) => r.actName === 'gym').map((r) => r.actSeat));
    return SEATS.find((s) => s.k === kind && !busy.has(s.i)) || null;
  }
  // 친구 화면: 친구가 그 자리에서 운동하는 모습 (횟수와 박자는 친구 화면과 똑같지는 않다)
  function decorate(r) {
    const s = SEATS[r.actSeat];
    if (!s) return;
    if (r.pin && r.pin.kind === 'gym' && r.pin.seat === s.i) return;
    const st = { ph: 0, v: 2, sway: 1, p: [0, 0] };
    let t = 0, last = -1;
    v.pinRemote(r.id, { kind: 'gym', seat: s.i, auto: true, x: s.wx, y: rootY(s.i, st), z: s.wz, rot: s.rot, pose: (av, dt) => {
      t += dt;
      if (s.k === 'run') st.ph += dt * 13;
      if (s.k === 'bar') st.k = 0.5 - 0.5 * Math.cos(t * 1.4);
      if (s.k === 'dumb') { st.a = Math.max(0, Math.sin(t * 2.6)); st.b = Math.max(0, -Math.sin(t * 2.6)); }
      if (s.k === 'box') { const w = Math.sin(t * 5), n = Math.floor((t * 5) / Math.PI); st.p = [Math.max(0, w) ** 3, Math.max(0, -w) ** 3]; if (n !== last) { last = n; hitBag(0.5); } }
      pose(s.i, av, st, dt);
    } });
  }
  function undecorate(r) { if (r.pin && r.pin.kind === 'gym') { relax(r.av); v.unpinRemote(r.id); } }

  (v.tickers || (v.tickers = [])).push((dt) => {
    // 샌드백 흔들림 (추처럼)
    swing.w += (-9 * swing.a - 1.6 * swing.w) * dt; swing.a += swing.w * dt; swing.a = Math.max(-0.5, Math.min(0.5, swing.a));
    bag.rotation.z = swing.a;
    // 아무도 쓰지 않는 기구는 제자리로
    if (used[2] != null && v.time - used[2] > 0.25) { used[2] = null; restBar(); }
    for (const i of [3, 4]) if (used[i] != null && v.time - used[i] > 0.25) { used[i] = null; restDumb(i); }
  });
  const cover = [{ x0: G.x - W / 2 - 0.4, x1: G.x + W / 2 + 0.4, z0: G.z - D / 2 - 0.4, z1: G.z + D / 2 + 0.5, cx: G.x, cz: G.z }]; // 비를 막는 지붕 자리
  return { pose, rootY, freeSeat, decorate, undecorate, hitBag, cover };
}
