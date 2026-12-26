// 진숲 어린이 마을 — '새들의 나무' 3D: 목수가 지은 새집이 가지마다 걸린다 (2026-12-27)
// set(works)로 서버가 준 새집을 그린다. 새집은 자리(spot 0~7)를 지키고, 며칠째인지(age)에 따라 새와 새끼가 보인다. cheer(id)는 모이를 줄 때 새가 뛰게 한다.
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';
import { mergeStatic } from './merge.js';
import { BIRD_TREE } from './works-data.js';
import { splitLook, WALLS, ROOFS, birdOf, chicksOf, HOUSES } from './birdhouse-data.js';

const mk = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), toon(c), x, y, z);
const cyl = (rt, rb, h, c, x, y, z, seg = 14) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), toon(c), x, y, z);
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, seg = 14) => { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)), toon(c), x, y, z); o.scale.set(sx, sy, sz); return o; };
const turn = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const BARK = '#8A5A3B';

// 지붕 두 장 (용마루가 앞뒤로)
function gableRoof(g, w, d, y, rise, col, over = 0.05) {
  const half = w / 2 + over, len = Math.hypot(half, rise), a = Math.atan2(rise, half);
  for (const s of [-1, 1]) g.add(turn(box(len + 0.02, 0.045, d + over * 2, col, (s * half) / 2, y + rise / 2, 0), 0, 0, -s * a));
}
function gable(g, w, d, y, rise, col) { // 앞뒤 세모 벽
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rise); s.lineTo(-w / 2, 0);
  const o = mk(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), toon(col), 0, y, -d / 2); g.add(o);
}
const holeAt = (g, y, z, r = 0.075) => { g.add(turn(cyl(r + 0.02, r + 0.02, 0.02, BARK, 0, y, z), Math.PI / 2), turn(cyl(r, r, 0.024, '#2B1C14', 0, y, z + 0.002), Math.PI / 2), turn(cyl(0.012, 0.012, 0.1, BARK, 0, y - r - 0.045, z + 0.05, 6), Math.PI / 2)); };
// 새집 하나: 바닥 가운데가 (0,0,0), 앞이 +z. userData.hole = 구멍 자리
export function birdhouse(item, look) {
  const g = new THREE.Group(), [a, b] = splitLook(look), W = WALLS[a][1], R = ROOFS[b][1];
  let hy = 0.3, hz = 0.18;
  g.add(box(0.5, 0.04, 0.46, BARK, 0, 0.02, 0));
  if (item === 'round') {
    g.add(box(0.4, 0.26, 0.34, W, 0, 0.17, 0), turn(mk(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 18, 1, false, -Math.PI / 2, Math.PI), toon(W), 0, 0.3, 0), -Math.PI / 2, 0, 0));
    g.add(turn(mk(new THREE.CylinderGeometry(0.245, 0.245, 0.42, 20, 1, false, -Math.PI / 2, Math.PI), toon(R), 0, 0.3, -0.02), -Math.PI / 2, 0, 0)); hz = 0.195; hy = 0.3;
    g.add(turn(mk(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 18, 1, false, -Math.PI / 2, Math.PI), toon(W), 0, 0.3, 0.192), -Math.PI / 2, 0, 0)); hz = 0.205;
  } else if (item === 'log') {
    g.add(cyl(0.2, 0.21, 0.42, W, 0, 0.25, 0, 14), turn(cyl(0.02, 0.28, 0.16, R, 0, 0.54, 0, 14), 0)); hy = 0.3; hz = 0.2;
    for (const k of [-1.9, 1.9, 2.6, -2.7]) g.add(box(0.02, 0.3, 0.02, BARK, Math.sin(k) * 0.205, 0.25, Math.cos(k) * 0.205));
  } else if (item === 'two') {
    g.add(box(0.38, 0.56, 0.32, W, 0, 0.32, 0), box(0.44, 0.035, 0.38, BARK, 0, 0.34, 0)); gable(g, 0.38, 0.32, 0.6, 0.2, W); gableRoof(g, 0.38, 0.32, 0.6, 0.22, R); hy = 0.21; hz = 0.165; holeAt(g, 0.5, hz, 0.055);
  } else if (item === 'mush') {
    g.add(cyl(0.16, 0.2, 0.34, W, 0, 0.21, 0, 16), ball(0.34, R, 0, 0.37, 0, 1, 0.72, 1, 18), cyl(0.325, 0.3, 0.03, '#FFF6E6', 0, 0.37, 0, 18)); hy = 0.22; hz = 0.175;
    for (const [an, e, r] of [[0.3, 0.6, 0.05], [1.5, 0.5, 0.045], [-0.9, 0.55, 0.05], [2.8, 0.6, 0.05], [0.2, 1.2, 0.055], [-2.2, 0.7, 0.045]]) g.add(ball(r, '#FFFDF7', Math.sin(an) * Math.cos(e) * 0.33, 0.37 + Math.sin(e) * 0.24, Math.cos(an) * Math.cos(e) * 0.33, 1, 0.7, 1, 8));
  } else if (item === 'post') {
    g.add(box(0.36, 0.26, 0.4, W, 0, 0.17, 0), turn(mk(new THREE.CylinderGeometry(0.18, 0.18, 0.4, 18, 1, false, -Math.PI / 2, Math.PI), toon(W), 0, 0.3, 0), -Math.PI / 2, 0, 0), turn(mk(new THREE.CylinderGeometry(0.205, 0.205, 0.36, 18, 1, false, -Math.PI / 2, Math.PI), toon(R), 0, 0.3, -0.04), -Math.PI / 2, 0, 0), box(0.41, 0.26, 0.36, R, 0, 0.17, -0.04));
    g.add(box(0.02, 0.26, 0.03, '#6B4A35', 0.225, 0.4, 0.02), box(0.02, 0.09, 0.15, '#E8484A', 0.225, 0.5, 0.09)); hy = 0.28; hz = 0.205;
  } else if (item === 'bell') {
    g.add(box(0.42, 0.32, 0.36, W, 0, 0.2, 0)); gable(g, 0.42, 0.36, 0.36, 0.2, W); gableRoof(g, 0.42, 0.36, 0.36, 0.22, R); hy = 0.25; hz = 0.185;
    for (const s of [-1, 1]) g.add(box(0.03, 0.2, 0.14, W, s * 0.07, 0.65, 0)); g.add(turn(cyl(0.005, 0.15, 0.14, R, 0, 0.82, 0, 4), 0, Math.PI / 4), ball(0.045, '#E8B93C', 0, 0.65, 0, 1, 1.1, 1, 10), box(0.022, 0.17, 0.022, BARK, 0, 0.96, 0), box(0.1, 0.022, 0.022, BARK, 0, 0.98, 0));
  } else if (item === 'castle') {
    g.add(box(0.44, 0.42, 0.36, W, 0, 0.25, 0), box(0.47, 0.03, 0.39, R, 0, 0.4, 0));
    for (const x of [-0.18, 0, 0.18]) for (const z of [-0.14, 0.14]) g.add(box(0.09, 0.1, 0.08, W, x, 0.51, z)); for (const s of [-1, 1]) g.add(box(0.08, 0.1, 0.09, W, s * 0.18, 0.51, 0));
    g.add(box(0.018, 0.34, 0.018, '#6B4A35', 0, 0.62, 0), box(0.16, 0.1, 0.012, R, 0.09, 0.74, 0)); hy = 0.24; hz = 0.185;
  } else if (item === 'ark') {
    const h = turn(mk(new THREE.CylinderGeometry(0.2, 0.13, 0.2, 18), toon(W), 0, 0.14, 0), 0); h.scale.set(1.7, 1, 1.05); g.add(h); const rim = turn(cyl(0.21, 0.21, 0.03, R, 0, 0.245, 0, 18)); rim.scale.set(1.7, 1, 1.05); g.add(rim);
    g.add(box(0.36, 0.2, 0.24, W, 0, 0.35, 0)); gable(g, 0.36, 0.24, 0.45, 0.13, W); gableRoof(g, 0.36, 0.24, 0.45, 0.15, R); hy = 0.36; hz = 0.125;
  } else { g.add(box(0.4, 0.32, 0.34, W, 0, 0.2, 0)); gable(g, 0.4, 0.34, 0.36, 0.22, W); gableRoof(g, 0.4, 0.34, 0.36, 0.24, R); hy = 0.27; hz = 0.175; }
  holeAt(g, hy, hz, item === 'ark' || item === 'two' ? 0.06 : 0.075);
  g.userData.hole = { y: hy, z: hz };
  return g;
}
function bird(B, s = 1) { // 앉은 새: 앞(+z)을 본다
  const g = new THREE.Group();
  g.add(ball(0.075, B.body, 0, 0.085, -0.01, 0.92, 0.9, 1.15, 12), ball(0.066, B.belly, 0, 0.078, 0.022, 0.9, 0.9, 1, 12), ball(0.056, B.cap, 0, 0.165, 0.03, 1, 0.95, 1, 12));
  for (const x of [-1, 1]) g.add(ball(0.03, B.cheek, x * 0.032, 0.153, 0.055, 0.8, 0.75, 0.9, 8), ball(0.0085, '#FFFFFF', x * 0.03, 0.18, 0.073, 1, 1, 1, 6), turn(box(0.018, 0.05, 0.11, B.body, x * 0.068, 0.095, -0.03), 0.35, 0, 0));
  if (B.tie) g.add(turn(box(0.024, 0.085, 0.012, B.cap, 0, 0.08, 0.085), -0.12));
  const bk = turn(mk(new THREE.ConeGeometry(0.014, 0.04, 6), toon('#3A3A40'), 0, 0.158, 0.095), Math.PI / 2); g.add(bk, turn(box(0.04, 0.012, 0.12, B.body, 0, 0.075, -0.11), 0.3));
  g.scale.setScalar(s); return g;
}
function chick() { const g = new THREE.Group(); g.add(ball(0.04, '#C9BBA2', 0, 0, 0, 1, 1, 1, 8)); const m = turn(mk(new THREE.ConeGeometry(0.022, 0.03, 4), toon('#F6C945'), 0, 0.004, 0.04), -Math.PI / 2); g.add(m); for (const s of [-1, 1]) g.add(ball(0.006, '#222222', s * 0.018, 0.018, 0.034, 1, 1, 1, 5)); return g; }

// 가지 끝 여덟 자리: [각도(남쪽이 90도), 높이, 줄기에서 거리]
const SPOTS = [[92, 1.02, 1.45], [38, 1.2, 1.5], [146, 1.2, 1.5], [65, 2.08, 1.2], [118, 2.08, 1.2], [8, 2.2, 1.35], [172, 2.2, 1.35], [90, 2.95, 0.62]];
const at = (i) => { const [a, y, r] = SPOTS[i], k = (a * Math.PI) / 180; return { x: Math.cos(k) * r, y, z: Math.sin(k) * r, rot: Math.PI / 2 - k }; };

export function createBirdTree(v, { signMesh } = {}) {
  const P = BIRD_TREE, root = new THREE.Group();
  root.position.set(P.x, 0, P.z); root.userData.pick = { type: 'building', id: 'bird_tree' };
  v.scene.add(root); v.pickRoots.push(root);
  v.addObstacleCircle(P.x, P.z, P.r);
  v.doors.push({ id: 'bird_tree', name: '새들의 나무', pos: new THREE.Vector3(P.x + 0.3, 0, P.z + 2.6), group: root });
  { // 나무: 줄기, 뿌리, 가지, 뒤쪽에 모인 잎
    const g = new THREE.Group();
    g.add(cyl(0.2, 0.34, 2.9, BARK, 0, 1.45, 0, 12));
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; g.add(ball(0.16, BARK, Math.cos(a) * 0.32, 0.06, Math.sin(a) * 0.32, 1.5, 0.7, 0.9, 8)); }
    SPOTS.forEach((_, i) => { // 줄기에서 올라가는 가지와 새집을 얹는 판
      const p = at(i), y0 = Math.max(0.5, p.y - 0.62), A = new THREE.Vector3(0, y0, 0), B = new THREE.Vector3(p.x, p.y - 0.03, p.z), L = A.distanceTo(B), o = cyl(0.055, 0.095, L, BARK, 0, 0, 0, 8);
      o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(o, cyl(0.2, 0.14, 0.05, BARK, p.x, p.y - 0.02, p.z, 10));
      g.add(ball(0.13, '#5FA44F', p.x * 0.62, y0 + (p.y - y0) * 0.72, p.z * 0.62, 1.3, 0.8, 1, 8));
    });
    for (const [x, y, z, r, c] of [[0, 3.1, -0.75, 0.95, '#5FA44F'], [-0.95, 2.75, -0.75, 0.78, '#549646'], [0.95, 2.75, -0.75, 0.78, '#549646'], [-0.5, 2.0, -1.0, 0.62, '#4B8B3F'], [0.55, 2.0, -1.0, 0.62, '#4B8B3F'], [0, 3.75, -0.7, 0.6, '#6DB35B']]) g.add(ball(r, c, x, y, z, 1.05, 0.88, 0.85, 14));
    if (signMesh) { // 푯말
      g.add(box(0.09, 1.0, 0.09, '#8B5E3C', 1.35, 0.5, 1.75)); const s = signMesh('새들의 나무', 1.25, { bg: '#FFFDF7', fg: '#5B4227', border: '#8B5E3C' }); s.position.set(1.35, 1.12, 1.81); g.add(s);
    }
    mergeStatic(g); root.add(g);
  }
  const made = new Map(); // id → { g, birds, key }
  function drop(id) { const m = made.get(id); if (!m) return; root.remove(m.g); m.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.signMat) { if (o.userData.signMat.map) o.userData.signMat.map.dispose(); o.userData.signMat.dispose(); } } }); made.delete(id); }
  function set(list) {
    const now = new Map((list || []).filter((w) => w.spot >= 0 && w.spot < SPOTS.length && HOUSES[w.item]).map((w) => [w.id, w]));
    for (const [id, m] of [...made]) { const w = now.get(id); if (!w || m.key !== `${w.spot}.${w.age}`) drop(id); }
    for (const w of now.values()) {
      if (made.has(w.id)) continue;
      const g = new THREE.Group(), p = at(w.spot), H = birdhouse(w.item, w.look), hole = H.userData.hole, birds = [], B = birdOf(w.id);
      mergeStatic(H); g.add(H); g.position.set(p.x, p.y, p.z); g.rotation.y = p.rot; g.scale.setScalar(1.18);
      const add = (o, x, y, z, ry = 0, hop = 0.05) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); birds.push({ o, y, hop, t: w.id * 1.7 + birds.length }); };
      if (w.age === 1 || w.age === 2) add(bird(B), 0.2, 0.04, hole.z + 0.06, 0.5); // 찾아와서 살펴본다, 둥지를 짓는다
      if (w.age === 3) { const h = bird(B, 0.95); h.position.z = -0.09; const q = new THREE.Group(); q.add(h); add(q, 0, hole.y - 0.155, hole.z + 0.01, 0, 0.012); } // 알을 품다가 내다본다
      if (w.age >= 4) { const n = chicksOf(w.id); for (let i = 0; i < n; i++) add(chick(), (i - (n - 1) / 2) * 0.062, hole.y + 0.01 - (i % 2) * 0.016, hole.z + 0.02, 0, 0.02); add(bird(B), 0.21, 0.04, hole.z + 0.07, -0.6); }
      if (signMesh) { const s = signMesh(w.by || '친구', 0.52, { bg: '#FFF8E6', fg: '#6B3A1F', border: '#C98A4B' }); s.position.set(0, -0.12, 0.27); s.scale.set(1, 1, 0.3); g.add(s); }
      root.add(g); made.set(w.id, { g, birds, key: `${w.spot}.${w.age}`, joy: 0 });
    }
  }
  function cheer(id) { const m = made.get(id); if (m) m.joy = 2.4; }
  v.tickers = v.tickers || [];
  let T = 0;
  v.tickers.push((dt) => {
    if (!made.size) return;
    const p = v.player && v.player.root ? v.player.root.position : null; // 멀리 있으면 움직이지 않는다
    if (p && Math.hypot(p.x - P.x, p.z - P.z) > 28) return;
    const d = Math.min(dt || 0.016, 0.1); T += d;
    for (const m of made.values()) {
      if (m.joy > 0) m.joy -= d;
      for (const b of m.birds) { const k = m.joy > 0 ? 9 : 2.2, s = Math.sin(T * k + b.t); b.o.position.y = b.y + Math.max(0, s) * (m.joy > 0 ? b.hop * 2.2 : s > 0.72 ? b.hop : 0); b.o.rotation.z = Math.sin(T * 1.3 + b.t) * 0.06; }
    }
  });
  return { set, cheer, root };
}
