// 진숲 어린이 마을 — 파도타기 모습: 보드와 탄 아이의 몸짓, 물보라, 보드가 남기는 물길 (2026-12-27)
// 놀이(js/surf.js)와 친구 화면이 함께 쓴다. 자리 셈은 js/surf-data.js와 js/surfride.js.
import * as THREE from './three.module.min.js';
import { buildBoard, THICK } from './surfboard.js';
import { WAVE, SURF_Y, SHORE_Z, SURF_X, wavesAt, crestD } from './surf-data.js';
import { look } from './surfride.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const RIDER = 0.86; // 보드에 선 아이 크기

// 바다 한 곳(x, d)의 물 높이와 기울기. 여러 파도 가운데 가장 높은 것
export function seaAt(x, d, t) {
  let y = 0, m = 0;
  for (const w of wavesAt(t)) {
    const s = crestD(w, t) - d;
    if (s > 4.4 * w.h || s < -7 * w.h) continue;
    const L = look(w, x, s, t);
    if (L.y > y) { y = L.y; m = L.over ? clamp(-0.3 * L.A * Math.min(1, -s / (2 * w.h)), -0.5, 0) : Math.min(1.2, L.m); }
  }
  return { y: y + Math.sin(t * 1.3 + x * 0.4 + d * 0.3) * 0.045, m };
}

// ---------- 몸짓 ----------
// 값: 앉는 자리 (앞뒤 기울기 rx, 도는 쪽 ry, 높이 y, 앞뒤 z), 몸통(bx, by, bz), 두 다리와 두 팔(x, z), 머리(hx, hy)
const POSES = {
  sit: { rx: 0.08, ry: 0, y: -0.27, z: -0.12, bx: -0.04, by: 0, bz: 0, l0x: -1.05, l0z: -0.62, l1x: -1.05, l1z: 0.62, a0x: -0.55, a0z: -0.3, a1x: -0.55, a1z: 0.3, hx: 0, hy: 0 },
  prone: { rx: 1.2, ry: 0, y: 0.34, z: -0.92, bx: 0, by: 0, bz: 0, l0x: 0.1, l0z: -0.1, l1x: 0.1, l1z: 0.1, a0x: -2.4, a0z: -0.3, a1x: -2.4, a1z: 0.3, hx: -0.82, hy: 0 },
  pop: { rx: 0.5, ry: -0.5, y: 0.02, z: -0.3, bx: 0.5, by: 0, bz: 0, l0x: -0.9, l0z: -0.35, l1x: -0.5, l1z: 0.35, a0x: -0.9, a0z: -0.2, a1x: -0.9, a1z: 0.2, hx: -0.5, hy: 0.3 },
  stand: { rx: 0, ry: -1.2, y: -0.1, z: 0.02, bx: 0.24, by: 0, bz: 0, l0x: 0.05, l0z: -0.78, l1x: -0.05, l1z: 0.78, a0x: -0.2, a0z: -1.25, a1x: -0.4, a1z: 1.4, hx: -0.08, hy: 0.85 },
  crouch: { rx: 0, ry: -1.15, y: -0.2, z: -0.02, bx: 0.42, by: 0, bz: 0, l0x: -0.35, l0z: -0.95, l1x: -0.35, l1z: 0.95, a0x: -0.5, a0z: -0.95, a1x: -0.7, a1z: 1.35, hx: -0.25, hy: 0.85 },
  cheer: { rx: 0, ry: -1.0, y: -0.06, z: 0.02, bx: -0.05, by: 0, bz: 0, l0x: 0, l0z: -0.5, l1x: 0, l1z: 0.5, a0x: 0, a0z: -2.7, a1x: 0, a1z: 2.7, hx: -0.15, hy: 0.7 },
  wipe: { rx: 0.6, ry: 0, y: -0.2, z: 0, bx: 0.2, by: 0, bz: 0, l0x: -0.8, l0z: -0.5, l1x: 0.6, l1z: 0.5, a0x: -2.4, a0z: -0.7, a1x: -2.0, a1z: 0.9, hx: 0, hy: 0 },
};
const KEYS = Object.keys(POSES.sit);
export const POSE_IDS = ['sit', 'prone', 'pop', 'stand', 'crouch', 'cheer', 'wipe'];

// ---------- 보드와 탄 아이 ----------
// rig.put(자리), rig.pose(av) 를 프레임마다 부른다
export function makeRig(scene, board) {
  const root = new THREE.Group(), pivot = new THREE.Group(), seat = new THREE.Group();
  let mesh = buildBoard(board.kind, board.color, board.deck);
  pivot.add(mesh); root.add(pivot, seat); seat.rotation.order = 'YXZ';
  scene.add(root);
  const cur = { ...POSES.sit }, qB = new THREE.Quaternion(), qU = new THREE.Quaternion(), qS = new THREE.Quaternion(), qO = new THREE.Quaternion(), e = new THREE.Euler(), M4 = new THREE.Matrix4();
  const f = V3(), n = V3(), x = V3(), z = V3(), c0 = () => cur.rx / 0.9; // 엎드리면 몸이 보드와 나란하고, 서면 몸을 세운다
  const R = {
    root, pivot, seat, kind: board.kind, mode: 'sit', stroke: 0, strokeV: 0, lean: 0, t: 0, spin: 0, id: `${board.kind}/${board.color}/${board.deck}`,
    // 물 위 자리 놓기: p (세상 자리), yaw 가는 쪽(0이면 물가), m 물의 기울기, lean 옆으로 기울이기, nose 앞코 들기
    put(p, yaw, m, { lean = 0, nose = 0, dt = 0.016, hard = false } = {}) {
      R.t += dt;
      root.position.copy(p);
      const k = hard ? 1 : 1 - Math.exp(-dt * 14);
      const basis = (up, q) => { f.set(Math.sin(yaw), 0, Math.cos(yaw)); n.set(0, 1, m * up).normalize(); z.copy(f).addScaledVector(n, -f.dot(n)).normalize(); x.crossVectors(n, z); M4.makeBasis(x, n, z); q.setFromRotationMatrix(M4); };
      basis(0.75, qB); qO.setFromEuler(e.set(-nose, 0, lean, 'YXZ')); qB.multiply(qO);
      pivot.quaternion.slerp(qB, k);
      const ride = clamp(1 - c0(), 0, 1); basis(0.75 - 0.5 * ride, qU); qO.setFromEuler(e.set(0, 0, lean * 0.75, 'YXZ')); qU.multiply(qO);
      qS.slerp(qU, k);
      const c = cur; e.set(c.rx, c.ry, 0, 'YXZ'); qO.setFromEuler(e);
      seat.quaternion.copy(qS).multiply(qO);
      seat.position.set(0, THICK + c.y, c.z).applyQuaternion(qS);
    },
    // 몸짓: mode로 부드럽게 옮겨 간다. stroke는 팔을 젓는 자리(0~1마다 한 바퀴)
    pose(av, dt = 0.016) {
      const to = POSES[R.mode] || POSES.sit, k = 1 - Math.exp(-dt * (R.mode === 'stand' && cur.rx > 0.2 ? 11 : 9));
      for (const q of KEYS) cur[q] += (to[q] - cur[q]) * k;
      const c = cur, t = R.t;
      av.legs[0].rotation.set(c.l0x, 0, c.l0z); av.legs[1].rotation.set(c.l1x, 0, c.l1z);
      av.arms[0].rotation.set(c.a0x, 0, c.a0z); av.arms[1].rotation.set(c.a1x, 0, c.a1z);
      av.body.position.y = 0; av.body.position.z = 0;
      av.body.rotation.set(c.bx, c.by, c.bz);
      av.head.rotation.x = c.hx; av.head.rotation.y = c.hy; av.head.rotation.z = 0;
      if (R.mode === 'prone') {
        const p = R.stroke * Math.PI * 2;
        av.arms[0].rotation.x = -Math.PI + (p % (Math.PI * 2)); av.arms[1].rotation.x = -Math.PI + ((p + Math.PI) % (Math.PI * 2));
        av.legs[0].rotation.x = 0.1 + Math.sin(t * 7) * 0.08; av.legs[1].rotation.x = 0.1 - Math.sin(t * 7) * 0.08;
      } else if (R.mode === 'sit') {
        av.legs[0].rotation.x += Math.sin(t * 1.6) * 0.18; av.legs[1].rotation.x += Math.sin(t * 1.6 + 1.7) * 0.18;
      } else if (R.mode === 'stand' || R.mode === 'crouch') {
        // 균형 잡기: 두 팔이 살짝 흔들리고, 도는 쪽으로 몸을 비튼다
        const w = Math.sin(t * 3.1) * 0.07, L = clamp(R.lean, -1, 1);
        av.arms[0].rotation.z += w - L * 0.35; av.arms[1].rotation.z += w - L * 0.35;
        av.body.rotation.z = -0.05 + Math.sin(t * 2.3) * 0.02; av.body.rotation.y = L * 0.3; av.head.rotation.y += L * 0.25;
        if (R.mode === 'crouch') { av.arms[1].rotation.z += Math.sin(t * 9) * 0.03; }
      } else if (R.mode === 'wipe') { av.arms[0].rotation.x += Math.sin(t * 13) * 0.6; av.arms[1].rotation.x += Math.cos(t * 11) * 0.6; }
    },
    swap(b) { const id = `${b.kind}/${b.color}/${b.deck}`; if (id === R.id) return; R.id = id; R.kind = b.kind; pivot.remove(mesh); mesh = buildBoard(b.kind, b.color, b.deck); pivot.add(mesh); },
    snap(mode) { R.mode = mode; Object.assign(cur, POSES[mode]); },
    scale: RIDER,
    dispose() { scene.remove(root); },
  };
  return R;
}

// ---------- 물보라 ----------
// 하얀 물방울: 부드러운 얼룩 그림을 점마다 다른 크기로 뿌린다. 흩어지며 커지고 옅어진다
let dropTex = null;
function drops() {
  if (dropTex) return dropTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const dot = (cx, cy, q, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, q); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.45, `rgba(255,255,255,${a * 0.75})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, q, 0, 6.3); x.fill(); };
  dot(32, 32, 20, 0.85); for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 6 + r() * 9; dot(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 7 + r() * 6, 0.5); }
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 19 + r() * 9; dot(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 1.6 + r() * 2.4, 0.95); }
  dropTex = new THREE.CanvasTexture(c); dropTex.colorSpace = THREE.SRGBColorSpace;
  return dropTex;
}
export function makeSpray(scene, N = 240) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), siz = new Float32Array(N), col = new Float32Array(N * 4);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aS', new THREE.BufferAttribute(siz, 1)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const mat = new THREE.PointsMaterial({ map: drops(), size: 1, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('uniform float size;', 'uniform float size;\nattribute float aS;').replace('gl_PointSize = size;', 'gl_PointSize = size * aS;'); };
  mat.customProgramCacheKey = () => 'kv-surf-spray';
  const im = new THREE.Points(geo, mat);
  im.frustumCulled = false; im.visible = false; im.renderOrder = 3;
  scene.add(im);
  const P = Array.from({ length: N }, () => ({ life: 0, max: 1, r: 0.1, p: V3(), v: V3() }));
  let at = 0;
  return {
    im,
    add(x, y, z, vx, vy, vz, r = 0.09, life = 0.8) { const o = P[at]; at = (at + 1) % N; o.p.set(x, y, z); o.v.set(vx, vy, vz); o.r = r; o.life = o.max = life; },
    update(dt) {
      let any = 0;
      for (let i = 0; i < N; i++) {
        const o = P[i];
        if (o.life > 0) { o.life -= dt; o.v.y -= 8.6 * dt; o.v.x *= 1 - dt * 0.8; o.v.z *= 1 - dt * 0.8; o.p.addScaledVector(o.v, dt); any++; }
        const u = o.life > 0 ? 1 - o.life / o.max : 1;
        pos[i * 3] = o.p.x; pos[i * 3 + 1] = o.p.y; pos[i * 3 + 2] = o.p.z; siz[i] = o.life > 0 ? o.r * (3.2 + u * 5.5) : 0;
        col[i * 4] = 0.96; col[i * 4 + 1] = 0.99; col[i * 4 + 2] = 1; col[i * 4 + 3] = o.life > 0 ? Math.min(1, u * 10) * Math.pow(1 - u, 0.7) * 0.95 : 0;
      }
      im.visible = any > 0;
      if (any) for (const k of ['position', 'aS', 'color']) geo.attributes[k].needsUpdate = true;
    },
    clear() { for (const o of P) o.life = 0; im.visible = false; },
    dispose() { scene.remove(im); geo.dispose(); mat.dispose(); },
  };
}

// ---------- 물길 ----------
// 보드가 지나간 자리에 남는 하얀 줄. 물은 제자리에 있고 파도가 지나가므로, 물길은 파도 앞면을 타고 위로 올라가 물마루 뒤로 사라진다
export function makeWake(scene, N = 34) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), col = new Float32Array(N * 2 * 4), idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 2;
  scene.add(mesh);
  let pts = [], acc = 0;
  return {
    mesh,
    add(w, x, s, t, dt, k = 1) { acc += dt; if (acc < 0.055) return; acc = 0; pts.unshift({ w, x, d: crestD(w, t) - s, t, k }); if (pts.length > N) pts.length = N; },
    draw(t) {
      const n = pts.length;
      mesh.visible = n > 2;
      if (n < 3) return;
      const P = [];
      for (let i = 0; i < N; i++) {
        const p = pts[Math.min(i, n - 1)], age = t - p.t, s = crestD(p.w, t) - p.d, L = look(p.w, p.x, s, t);
        P.push({ x: p.x + SURF_X, y: SURF_Y + L.y + 0.03, z: SHORE_Z - p.d, a: L.over || i >= n - 1 ? 0 : Math.max(0, 1 - age / 1.9) * (1 - i / (n - 1)) * 0.75 * p.k, r: 0.07 + age * 0.26 });
      }
      for (let i = 0; i < N; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], p = P[i];
        let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        const o = i * 6, c = i * 8;
        pos[o] = p.x - dz * p.r; pos[o + 1] = p.y; pos[o + 2] = p.z + dx * p.r;
        pos[o + 3] = p.x + dz * p.r; pos[o + 4] = p.y; pos[o + 5] = p.z - dx * p.r;
        for (let j = 0; j < 2; j++) { col[c + j * 4] = 0.92; col[c + j * 4 + 1] = 0.98; col[c + j * 4 + 2] = 1; col[c + j * 4 + 3] = p.a; }
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    },
    clear() { pts = []; mesh.visible = false; },
    dispose() { scene.remove(mesh); geo.dispose(); mesh.material.dispose(); },
  };
}
export { WAVE, UP };
