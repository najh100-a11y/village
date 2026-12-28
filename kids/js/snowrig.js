// 진숲 어린이 마을 — 스키장에서 타는 모습 (2026-12-28): 탈것과 아이의 몸짓, 눈에 남는 자국
// 놀이(js/snow.js)와 친구 화면이 함께 쓴다. 눈보라는 js/surfrig.js makeSpray를 같이 쓴다.
import * as THREE from './three.module.min.js';
import { buildGear, buildPole } from './snowgear.js';
import { COLORS } from './snow-data.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RIDER = 0.86, MID = 0.62; // 공중에서 도는 가운데 (바닥에서 높이)
// 값: 앉는 자리(rx 앞으로 숙이기, ry 도는 쪽, y 높이, z 앞뒤, x 옆), 몸통(bx, by), 두 다리와 두 팔(x, z), 머리(hx, hy)
const Z = { x: 0, by: 0 };
export const POSES = {
  ski: { rx: 0.14, ry: 0, y: 0.03, z: 0, bx: 0.1, l0x: -0.22, l0z: -0.02, l1x: -0.22, l1z: 0.02, a0x: -0.85, a0z: -0.42, a1x: -0.85, a1z: 0.42, hx: -0.12, hy: 0, ...Z },
  skicrouch: { rx: 0.3, ry: 0, y: -0.04, z: -0.05, bx: 0.3, l0x: -0.75, l0z: -0.14, l1x: -0.75, l1z: 0.14, a0x: -0.6, a0z: -0.5, a1x: -0.6, a1z: 0.5, hx: -0.35, hy: 0, ...Z },
  skituck: { rx: 0.62, ry: 0, y: -0.06, z: -0.2, bx: 0.34, l0x: -1.05, l0z: -0.08, l1x: -1.05, l1z: 0.08, a0x: -1.5, a0z: 0.22, a1x: -1.5, a1z: -0.22, hx: -0.75, hy: 0, ...Z },
  skiair: { rx: 0.1, ry: 0, y: 0.1, z: 0, bx: 0.2, l0x: -0.7, l0z: -0.08, l1x: -0.7, l1z: 0.08, a0x: -0.3, a0z: -1.35, a1x: -0.3, a1z: 1.35, hx: -0.1, hy: 0, ...Z },
  skigrab: { rx: 0.25, ry: 0, y: 0.12, z: -0.04, bx: 0.5, l0x: -1.15, l0z: -0.12, l1x: -1.15, l1z: 0.12, a0x: -0.3, a0z: -1.7, a1x: -0.5, a1z: 0.25, hx: -0.2, hy: 0.3, ...Z },
  board: { rx: 0, ry: -1.4, y: 0.02, z: 0.0, bx: 0.14, l0x: -0.12, l0z: -0.5, l1x: -0.12, l1z: 0.5, a0x: -0.25, a0z: -1.15, a1x: -0.35, a1z: 1.2, hx: -0.06, hy: 1.0, ...Z },
  boardcrouch: { rx: 0, ry: -1.35, y: -0.09, z: -0.02, bx: 0.36, l0x: -0.45, l0z: -0.72, l1x: -0.45, l1z: 0.72, a0x: -0.55, a0z: -0.9, a1x: -0.6, a1z: 1.1, hx: -0.25, hy: 1.0, ...Z },
  boardair: { rx: 0, ry: -1.4, y: 0.06, z: 0, bx: 0.28, l0x: -0.5, l0z: -0.55, l1x: -0.5, l1z: 0.55, a0x: -0.2, a0z: -1.65, a1x: -0.2, a1z: 1.65, hx: -0.15, hy: 0.95, ...Z },
  boardgrab: { rx: 0, ry: -1.4, y: 0.1, z: 0, bx: 0.6, l0x: -0.95, l0z: -0.5, l1x: -0.95, l1z: 0.5, a0x: -0.5, a0z: -1.9, a1x: -0.42, a1z: 0.12, hx: -0.3, hy: 0.8, ...Z },
  rail: { rx: 0, ry: -1.4, y: -0.03, z: 0, bx: 0.26, l0x: -0.3, l0z: -0.62, l1x: -0.3, l1z: 0.62, a0x: 0, a0z: -1.5, a1x: 0, a1z: 1.5, hx: -0.2, hy: 0.9, ...Z },
  sled: { rx: -0.12, ry: 0, y: -0.14, z: -0.22, bx: 0, l0x: -1.42, l0z: -0.14, l1x: -1.42, l1z: 0.14, a0x: -0.95, a0z: 0.1, a1x: -0.95, a1z: -0.1, hx: 0.04, hy: 0, ...Z },
  sledtuck: { rx: 0.22, ry: 0, y: -0.14, z: -0.3, bx: 0.2, l0x: -1.7, l0z: -0.12, l1x: -1.7, l1z: 0.12, a0x: -1.2, a0z: 0.12, a1x: -1.2, a1z: -0.12, hx: -0.3, hy: 0, ...Z },
  tube: { rx: -0.62, ry: 0, y: 0.02, z: 0.04, bx: 0, l0x: -0.85, l0z: -0.3, l1x: -0.85, l1z: 0.3, a0x: 0.25, a0z: -0.95, a1x: 0.25, a1z: 0.95, hx: 0.35, hy: 0, ...Z },
  bob: { rx: -0.06, ry: 0, y: -0.17, z: 0.06, bx: 0, l0x: -1.5, l0z: 0, l1x: -1.5, l1z: 0, a0x: -1.05, a0z: 0.1, a1x: -1.05, a1z: -0.1, hx: 0, hy: 0, ...Z },
  luge: { rx: -1.36, ry: 0, y: 0.17, z: -0.28 + 0.62, bx: 0, l0x: 0.02, l0z: -0.05, l1x: 0.02, l1z: 0.05, a0x: 0.05, a0z: -0.14, a1x: 0.05, a1z: 0.14, hx: 0.62, hy: 0, ...Z },
  lugesit: { rx: -0.1, ry: 0, y: -0.14, z: -0.15, bx: 0.15, l0x: -1.42, l0z: -0.05, l1x: -1.42, l1z: 0.05, a0x: 0.2, a0z: -0.35, a1x: 0.2, a1z: 0.35, hx: 0, hy: 0, ...Z },
  skel: { rx: 1.5, ry: 0, y: 0.3, z: -0.78, bx: 0, l0x: 0.04, l0z: -0.02, l1x: 0.04, l1z: 0.02, a0x: 0.1, a0z: -0.2, a1x: 0.1, a1z: 0.2, hx: -0.95, hy: 0, ...Z },
  run: { rx: 0.5, ry: 0, y: 0.05, z: -0.75, bx: 0.1, l0x: 0, l0z: 0, l1x: 0, l1z: 0, a0x: -1.5, a0z: 0.1, a1x: -1.5, a1z: -0.1, hx: -0.35, hy: 0, ...Z, x: 0 },
  inrun: { rx: 0.72, ry: 0, y: -0.06, z: -0.24, bx: 0.36, l0x: -1.1, l0z: -0.04, l1x: -1.1, l1z: 0.04, a0x: 1.15, a0z: -0.16, a1x: 1.15, a1z: 0.16, hx: -0.8, hy: 0, ...Z },
  fly: { rx: 1.02, ry: 0, y: 0.02, z: -0.02, bx: 0.06, l0x: 0.02, l0z: -0.34, l1x: 0.02, l1z: 0.34, a0x: 0.42, a0z: -0.24, a1x: 0.42, a1z: 0.24, hx: -0.62, hy: 0, ...Z },
  tele: { rx: 0.02, ry: 0, y: -0.02, z: 0, bx: 0.04, l0x: -0.62, l0z: 0, l1x: 0.55, l1z: 0, a0x: 0, a0z: -1.5, a1x: 0, a1z: 1.5, hx: -0.05, hy: 0, ...Z },
  cheer: { rx: 0, ry: 0, y: 0.03, z: 0, bx: -0.05, l0x: 0, l0z: -0.1, l1x: 0, l1z: 0.1, a0x: 0, a0z: -2.7, a1x: 0, a1z: 2.7, hx: -0.12, hy: 0, ...Z },
  sitcheer: { rx: -0.12, ry: 0, y: -0.14, z: -0.22, bx: 0, l0x: -1.42, l0z: -0.14, l1x: -1.42, l1z: 0.14, a0x: 0, a0z: -2.7, a1x: 0, a1z: 2.7, hx: -0.05, hy: 0, ...Z },
  fall: { rx: -0.9, ry: 0, y: 0.1, z: 0.1, bx: 0, l0x: -0.9, l0z: -0.5, l1x: -0.5, l1z: 0.5, a0x: -0.6, a0z: -1.9, a1x: -0.6, a1z: 1.9, hx: 0.2, hy: 0, ...Z },
  chair: { rx: 0, ry: 0, y: -0.12, z: 0, bx: 0, l0x: -1.4, l0z: 0, l1x: -1.4, l1z: 0, a0x: -1.1, a0z: 0, a1x: -1.1, a1z: 0, hx: 0, hy: 0, ...Z },
};
const KEYS = Object.keys(POSES.ski); export const POSE_IDS = Object.keys(POSES);

const free = (o) => o && o.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); // 다시 쓰지 않을 모양은 그림판에서 비운다
export function makeRig(scene, o) {
  const root = new THREE.Group(), turn = new THREE.Group(), inner = new THREE.Group(), gearG = new THREE.Group(), seat = new THREE.Group();
  root.add(turn); turn.add(inner); inner.add(gearG, seat); turn.position.y = MID; inner.position.y = -MID; turn.rotation.order = 'XYZ'; seat.rotation.order = 'YXZ'; scene.add(root);
  let mesh = null, poles = [], av0 = null; const cur = { ...POSES.ski }, qT = new THREE.Quaternion(), qL = new THREE.Quaternion(), M4 = new THREE.Matrix4(), f = V3(), x = V3(), z = V3(), n = V3(0, 1, 0), FZ = V3(0, 0, 1);
  const R = {
    root, turn, seat, gearG, mode: 'ski', t: 0, lean: 0, edge: 0, vee: 0, split: 0, run: 0, wob: 0, id: '', scale: RIDER, still: false,
    swap(b) { const id = `${b.kind}/${b.color}/${b.pat}`; if (id === R.id) return; R.id = id; R.kind = b.kind; if (mesh) { gearG.remove(mesh); free(mesh); } mesh = buildGear(b.kind, b.color, b.pat); gearG.add(mesh); R.color = b.color; for (const p of poles) p.visible = b.kind === 'ski'; },
    // p: 눈 위 자리, yaw: 가는 쪽(0이면 산 아래, +z), up: 눈밭의 수직 방향, spin·flip: 공중에서 돈 각, face: 뒤로 타기, rot: 튜브가 돈 각
    put(p, yaw, up, { lean = 0, spin = 0, flip = 0, face = 0, rot = 0, dt = 0.016, hard = false } = {}) {
      R.t += dt; root.position.copy(p); n.lerp(up, hard ? 1 : 1 - Math.exp(-dt * 16)).normalize();
      f.set(Math.sin(yaw), 0, Math.cos(yaw)); z.copy(f).addScaledVector(n, -f.dot(n)).normalize(); if (z.lengthSq() < 0.5) z.set(0, 0, 1); x.crossVectors(n, z); M4.makeBasis(x, n, z); qT.setFromRotationMatrix(M4); qL.setFromAxisAngle(FZ, lean); qT.multiply(qL); root.quaternion.copy(qT);
      turn.rotation.set(flip, spin + face + rot, 0); R.lean = lean;
    },
    putQ(p, q, { spin = 0, flip = 0, dt = 0.016 } = {}) { R.t += dt; root.position.copy(p); root.quaternion.copy(q); turn.rotation.set(flip, spin, 0); n.set(0, 1, 0).applyQuaternion(q); },
    dress(av, on) { // 안전모와 스키 폴
      if (on && av0 !== av) { av0 = av; if (av.setHelmet) av.setHelmet((COLORS[R.color] || COLORS[0])[1]); poles = av.arms.map((a) => { const p = buildPole(R.color || 0); p.position.set(0, -0.42, 0.02); a.add(p); p.visible = R.kind === 'ski'; return p; }); } else if (!on && av0) { av0.arms.forEach((a, i) => { if (poles[i]) { a.remove(poles[i]); free(poles[i]); } }); if (av0.setHelmet) av0.setHelmet(null); av0 = null; poles = []; }
    },
    pose(av, dt = 0.016) {
      const to = POSES[R.mode] || POSES.ski, k = 1 - Math.exp(-dt * (R.mode === 'fall' ? 16 : 11)); for (const q of KEYS) cur[q] += (to[q] - cur[q]) * k;
      const c = cur, t = R.t, w = R.still ? 0 : 1;
      seat.position.set(c.x, c.y + 0.07, c.z); seat.rotation.set(c.rx, c.ry, 0);
      av.legs[0].rotation.set(c.l0x, 0, c.l0z); av.legs[1].rotation.set(c.l1x, 0, c.l1z); av.arms[0].rotation.set(c.a0x, 0, c.a0z); av.arms[1].rotation.set(c.a1x, 0, c.a1z);
      av.body.position.set(0, 0, 0); av.body.rotation.set(c.bx, c.by, 0); av.head.rotation.set(c.hx, c.hy, 0);
      if (R.mode === 'run') { const p = R.run; av.legs[0].rotation.x = Math.sin(p) * 0.95 - 0.35; av.legs[1].rotation.x = -Math.sin(p) * 0.95 - 0.35; seat.position.y += Math.abs(Math.cos(p)) * 0.05; } else if (R.mode === 'lugesit') { const p = R.run; for (const a of av.arms) a.rotation.x = -0.5 + Math.sin(p) * 0.9; av.body.rotation.x += Math.sin(p) * 0.12; } else if (R.mode === 'fall') { av.arms[0].rotation.x += Math.sin(t * 14) * 0.5; av.arms[1].rotation.x += Math.cos(t * 13) * 0.5; av.legs[0].rotation.x += Math.sin(t * 11) * 0.3; } else if (R.mode === 'ski' || R.mode === 'skicrouch') { av.arms[0].rotation.x += Math.sin(t * 3.1) * 0.05 * w - R.lean * 0.5; av.arms[1].rotation.x += Math.sin(t * 3.1 + 2) * 0.05 * w + R.lean * 0.5; av.body.rotation.z = -R.lean * 0.35; av.head.rotation.z = -R.lean * 0.3; } else if (R.mode.startsWith('board')) { av.arms[0].rotation.z += Math.sin(t * 2.7) * 0.07 * w; av.arms[1].rotation.z += Math.sin(t * 2.7 + 1) * 0.07 * w; } else if (R.mode === 'tube' || R.mode === 'sled') { av.head.rotation.y += Math.sin(t * 1.3) * 0.12 * w; av.legs[0].rotation.x += Math.sin(t * 5) * 0.05 * w; } else if (R.mode === 'fly') { av.body.rotation.x += Math.sin(t * 9) * 0.015; } else if (R.mode === 'cheer' || R.mode === 'sitcheer') { av.arms[0].rotation.z += Math.sin(t * 11) * 0.22; av.arms[1].rotation.z -= Math.sin(t * 11) * 0.22; }
      for (const p of poles) { p.visible = R.kind === 'ski' && !['fly', 'inrun', 'tele'].includes(R.mode); p.rotation.x = R.mode === 'skituck' ? 2.2 : R.mode === 'cheer' ? 2.4 : 1.15; }
      // 스키: 벌리기(V 모양), 앞뒤로 엇갈리기, 날 세우기
      const S = mesh && mesh.userData.parts.skis; if (S) S.forEach((s, i) => { const d = i ? -1 : 1; s.rotation.y += (-d * R.vee - s.rotation.y) * k; s.position.z += (d * R.split - s.position.z) * k; s.position.x += (-d * (0.115 + Math.abs(R.vee) * 0.42) - s.position.x) * k; s.rotation.z = R.edge; }); else if (mesh) mesh.rotation.z = R.edge * 0.6;
      if (mesh && ['skiair', 'skigrab', 'boardair', 'boardgrab'].includes(R.mode)) mesh.position.y += (0.12 - mesh.position.y) * k; else if (mesh) mesh.position.y += (0 - mesh.position.y) * k;
    },
    snap(m) { R.mode = m; Object.assign(cur, POSES[m]); }, upNow: (v) => v.copy(n),
    dispose() { if (av0) R.dress(av0, false); scene.remove(root); free(mesh); mesh = null; },
  };
  R.swap(o); return R;
}

// 눈에 남는 자국: 땅에 붙은 띠 여러 줄. lines: [옆으로 떨어진 거리, 반너비]
export function makeTrack(scene, lines, N = 120, col = [0.16, 0.27, 0.48], op = 0.26) {
  const L = lines.length, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * L * 3), cc = new Float32Array(N * 2 * L * 4), idx = []; for (let l = 0; l < L; l++) for (let i = 0; i < N - 1; i++) { const a = (l * N + i) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cc, 4)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 1; scene.add(mesh);
  let pts = [], last = null;
  return {
    mesh,
    // p: 자리, yaw: 가는 쪽, on: 눈에 닿았는지, wide: 옆으로 밀릴 때 넓어지는 만큼, ground(x, z): 땅 높이
    add(p, yaw, on, wide, ground) {
      if (last && Math.hypot(p.x - last.x, p.z - last.z) < 0.45) return; last = { x: p.x, z: p.z };
      const cx = Math.cos(yaw), cz = -Math.sin(yaw), q = { a: on ? 1 : 0, s: lines.map(([d, w]) => { const W = w + wide, A = d - W, B = d + W, r = (k) => [p.x + cx * k, 0, p.z + cz * k], a = r(A), b = r(B); a[1] = ground(a[0], a[2]) + 0.035; b[1] = ground(b[0], b[2]) + 0.035; return [a, b]; }) };
      pts.unshift(q); if (pts.length > N) pts.length = N; const n = pts.length; mesh.visible = n > 1;
      for (let l = 0; l < L; l++) for (let i = 0; i < N; i++) { const k = pts[Math.min(i, n - 1)], o = (l * N + i) * 6, c = (l * N + i) * 8, on2 = i < n && k.a && (i === 0 || pts[i - 1].a) ? 1 : 0; for (let j = 0; j < 2; j++) { pos[o + j * 3] = k.s[l][j][0]; pos[o + j * 3 + 1] = k.s[l][j][1]; pos[o + j * 3 + 2] = k.s[l][j][2]; cc[c + j * 4] = col[0]; cc[c + j * 4 + 1] = col[1]; cc[c + j * 4 + 2] = col[2]; cc[c + j * 4 + 3] = on2 * op * Math.min(1, (n - i) / 14, (N - i) / 30); } }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    },
    clear() { pts = []; last = null; mesh.visible = false; }, dispose() { scene.remove(mesh); geo.dispose(); mesh.material.dispose(); },
  };
}
export const TRACK_OF = { ski: [[0.1, 0.035], [-0.1, 0.035]], board: [[0, 0.09]], sled: [[0.18, 0.03], [-0.18, 0.03]], tube: [[0, 0.32]], jski: [[0.1, 0.045], [-0.1, 0.045]] };
