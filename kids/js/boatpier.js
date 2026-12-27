// 진숲 어린이 마을 — '새 배 나루' 3D: 배 만드는 사람이 지은 배가 이름표와 함께 물에 떠 있다 (2026-12-27)
// set(works)로 서버가 준 배를 그린다. 배는 자리(spot 0~5)를 지키고 물결에 흔들린다. cheer(id)는 배가 크게 흔들리며 물을 튀긴다.
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';
import { mergeStatic } from './merge.js';
import { HARBOR } from './isles.js';
import { BOAT_DOCK, dockSpot, dockDoor } from './firms-data.js';
import { SEA_Y } from './sea.js';
import { BOATS, paintOf, boatLook, deckY, GLASS } from './boats-data.js';

const mk = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), toon(c), x, y, z);
const cyl = (r, h, c, x, y, z, seg = 10) => mk(new THREE.CylinderGeometry(r, r, h, seg), toon(c), x, y, z);
const rod = (x1, y1, z1, x2, y2, z2, t, c) => { const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), d = b.clone().sub(a), o = mk(new THREE.CylinderGeometry(t / 2, t / 2, d.length(), 6), toon(c)); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
const LAMP = new THREE.MeshBasicMaterial({ color: '#FFE98A' });
const side = new Map(); // 양면으로 보이는 돛 (색마다 하나)
const cloth = (c) => { if (!side.has(c)) { const m = toon(c).clone(); m.side = THREE.DoubleSide; side.set(c, m); } return side.get(c); };

// 배 몸: 고물에서 이물까지 단면을 이어 붙인다. y0~y1은 갑판에서 잰 줄무늬일 때만 쓴다
function hullGeo(H, band = 0) {
  const n = 12, L = H.L / 2, rake = H.slope ? 0.42 : 0.24, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = (H.B / 2) * (t < 0.45 ? 0.86 + 0.14 * Math.sin((t / 0.45) * Math.PI / 2) : 1 - ((t - 0.45) / 0.55) ** 2.3) + 0.012, top = deckY(H, t), x = -L + H.L * t, back = rake * t ** 3, k = band ? 1.025 : 1;
    const lo = band ? top - band : -H.F, wl = band ? w * k : w * 0.66, xl = band ? x : x - back + (1 - t) * 0.08;
    pos.push(x, top + (band ? 0.012 : 0), w * k, xl, lo, wl, xl, lo, -wl, x, top + (band ? 0.012 : 0), -w * k);
  }
  for (let i = 0; i < n; i++) { const a = i * 4, b = a + 4; idx.push(a, a + 1, b, b, a + 1, b + 1, a + 3, b + 3, a + 2, b + 3, b + 2, a + 2); if (!band) idx.push(a + 1, a + 2, b + 1, b + 1, a + 2, b + 2); }
  idx.push(0, 3, 1, 1, 3, 2); // 고물 벽
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const q = g.toNonIndexed(); q.computeVertexNormals(); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((q.attributes.position.count) * 2), 2)); return q;
}
function deckGeo(H) {
  const n = 12, L = H.L / 2, pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const t = i / n, w = (H.B / 2) * (t < 0.45 ? 0.86 + 0.14 * Math.sin((t / 0.45) * Math.PI / 2) : 1 - ((t - 0.45) / 0.55) ** 2.3) * 0.95, y = deckY(H, t) - 0.035; pos.push(-L + H.L * t, y, w, -L + H.L * t, y, -w); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const q = g.toNonIndexed(); q.computeVertexNormals(); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q;
}
// 배 한 척: 뱃머리가 +x, 물 높이가 y 0
export function makeCraft(item, look) {
  const B = BOATS[item] || BOATS.sail, C = paintOf(look), g = new THREE.Group();
  if (B.logs) {
    for (let i = 0; i < B.logs; i++) { const o = cyl(0.115, 1.9 + (i % 2) * 0.12, i % 2 ? '#B98552' : '#A87545', 0, 0.09, (i - (B.logs - 1) / 2) * 0.225, 9); o.rotation.z = Math.PI / 2; g.add(o); }
    for (const x of [-0.5, 0.6]) g.add(box(0.1, 0.05, 1.36, '#E6CF9C', x, 0.215, 0));
  } else {
    const H = B.hull, hm = mk(hullGeo(H), cloth(C('a'))); g.add(hm);
    g.add(mk(deckGeo(H), cloth('#C99862')));
    if (H.stripe) g.add(mk(hullGeo(H, 0.09), cloth(H.stripe === 2 ? '#E8B93C' : C('b'))));
  }
  for (const [k, ...q] of B.parts) {
    if (k === 'b') g.add(box(q[2], q[3], q[4], C(q[5]), q[0], q[1] + q[3] / 2, 0));
    if (k === 'c') g.add(cyl(q[2], q[3], C(q[4]), q[0], q[1] + q[3] / 2, 0, 12));
    if (k === 'l') g.add(rod(q[0], q[1], 0, q[2], q[3], 0, Math.max(0.025, q[4]), C(q[5])));
    if (k === 's') { const s = new THREE.Shape(q[0].map(([x, y]) => new THREE.Vector2(x, y))), o = mk(new THREE.ShapeGeometry(s), cloth(C(q[1])), 0, 0, 0.03 + (q[2] || 0)); g.add(o); }
    if (k === 'w') for (let i = 0; i < q[3]; i++) g.add(box(q[5], q[5], q[4] + 0.03, GLASS, q[0] + ((q[1] - q[0]) * i) / Math.max(1, q[3] - 1), q[2], 0));
    if (k === 'g') for (let i = 0; i < q[3]; i++) { const t = (i + 0.5) / q[3]; g.add(mk(new THREE.IcosahedronGeometry(0.05, 0), LAMP, q[0] + (q[1] - q[0]) * t, q[2] - t * 0.22, 0)); }
    if (k === 'r') for (const s of [-1, 1]) g.add(mk(new THREE.TorusGeometry(q[2] * 0.85, q[3] * 0.8, 6, 12), toon('#2B2D33'), q[0], q[1], s * (B.hull.B / 2 + 0.02)));
    if (k === 'o') for (const s of [-1, 1]) { g.add(rod(q[0], q[1], s * 0.36, q[0] - 0.22, -0.04, s * 0.88, 0.045, '#D9A56A')); const o = box(0.2, 0.03, 0.12, '#D9A56A', q[0] - 0.26, -0.03, s * 0.95); g.add(o); }
  }
  if (B.floes) for (const [x, z, r] of [[1.35, 0.42, 0.3], [1.25, -0.5, 0.24]]) { const o = mk(new THREE.CylinderGeometry(r, r * 1.05, 0.1, 6), toon('#F4FBFF'), x, 0.02, z); g.add(o); }
  mergeStatic(g);
  return g;
}

export function createBoatPier(v, { signMesh } = {}) {
  const P = BOAT_DOCK, R = HARBOR.dock, TOP = 0.1, root = new THREE.Group(), D = dockDoor();
  root.userData.pick = { type: 'building', id: 'boat_dock' }; v.scene.add(root); v.pickRoots.push(root);
  v.doors.push({ id: 'boat_dock', name: '새 배 나루', pos: new THREE.Vector3(D.x, 0, D.z), group: root });
  { // 나루 바닥과 말뚝, 배를 묶는 기둥, 푯말
    const g = new THREE.Group(), L = R.x1 - R.x0, cz = (R.z0 + R.z1) / 2, W = R.z1 - R.z0, n = Math.round(L / 0.5);
    for (let i = 0; i < n; i++) g.add(box(L / n - 0.05, 0.08, W, i % 2 ? '#B07F4E' : '#C99862', R.x0 + ((i + 0.5) / n) * L, TOP - 0.045, cz));
    for (const z of [R.z0 + 0.12, R.z1 - 0.12]) g.add(box(L - 0.1, 0.16, 0.1, '#7A5233', (R.x0 + R.x1) / 2, TOP - 0.17, z));
    for (let x = R.x0 + 1.9; x <= R.x1; x += 2.75) for (const z of [R.z0 + 0.12, R.z1 - 0.12]) g.add(cyl(0.12, 2.2, '#6B4A33', x, TOP - 1.1, z, 8));
    for (let i = 0; i < 3; i++) { const q = dockSpot(i); g.add(cyl(0.09, 0.42, '#6B4A33', q.x, TOP + 0.2, R.z1 - 0.14, 8), cyl(0.12, 0.05, '#4A4F57', q.x, TOP + 0.4, R.z1 - 0.14, 8)); }
    const sx = R.x1 - 0.35; g.add(box(0.1, 1.5, 0.1, '#6B4429', sx, TOP + 0.75, R.z0 + 0.45));
    if (signMesh) { const s = signMesh('새 배 나루', 1.5, { bg: '#EEF6FF', fg: '#23456E', border: '#34507F' }); s.position.set(sx - 0.1, TOP + 1.5, R.z0 + 0.52); g.add(s); }
    mergeStatic(g); root.add(g); v.addObstacleCircle(sx, R.z0 + 0.45, 0.12);
  }
  const made = new Map(); // id → { g, craft, spray, joy, ph }
  function drop(id) { const m = made.get(id); if (!m) return; root.remove(m.g); m.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.signMat) { if (o.userData.signMat.map) o.userData.signMat.map.dispose(); o.userData.signMat.dispose(); } } }); made.delete(id); }
  function build(w) {
    const g = new THREE.Group(), q = dockSpot(w.spot), craft = makeCraft(w.item, w.look); g.add(craft);
    const spray = Array.from({ length: 7 }, (_, i) => { const o = mk(new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.02, 0), toon('#E6F6FF')); o.visible = false; g.add(o); return o; });
    if (signMesh) { // 이름표를 단 작은 뗏널
      const f = new THREE.Group(); f.add(box(0.95, 0.07, 0.26, '#C99862', 0, 0.02, 0)); const s = signMesh(w.by || '친구', 0.88, { bg: '#EEF6FF', fg: '#23456E', border: '#34507F' }); s.position.set(0, 0.17, 0.03); s.rotation.x = -0.6; f.add(s); f.position.set(0, 0, 0.82); g.add(f);
    }
    g.position.set(q.x, SEA_Y + 0.02, q.z); return { g, craft, spray, joy: 0, ph: w.spot * 1.7 };
  }
  function set(list) {
    const now = new Map((list || []).filter((w) => w.spot >= 0 && w.spot < P.n && BOATS[w.item]).map((w) => [w.id, w]));
    for (const id of [...made.keys()]) if (!now.has(id)) drop(id);
    for (const w of now.values()) if (!made.has(w.id)) { const m = build(w); root.add(m.g); made.set(w.id, m); }
  }
  function cheer(id) { const m = made.get(id); if (m) m.joy = 2.4; }
  v.tickers = v.tickers || [];
  let T = 0;
  v.tickers.push((dt) => {
    if (!made.size) return;
    const d = Math.min(dt || 0.016, 0.1); T += d;
    for (const m of made.values()) {
      if (m.joy > 0) m.joy -= d;
      const on = m.joy > 0, k = on ? 1 + 3 * Math.min(1, m.joy) : 1, s = on ? 2.4 : 1;
      m.craft.position.y = Math.sin(T * 1.3 * s + m.ph) * 0.035 * k; m.craft.rotation.set(Math.sin(T * 1.1 * s + m.ph) * 0.035 * k, 0, Math.sin(T * 0.9 * s + m.ph * 2) * 0.03 * k);
      m.spray.forEach((o, i) => { o.visible = on; if (!on) return; const u = ((2.4 - m.joy) * 1.4 + i * 0.13) % 1; o.position.set((i % 2 ? 1 : -1) * (0.9 + u * 0.35), Math.sin(u * Math.PI) * (0.5 + (i % 3) * 0.12), ((i - 3) / 3) * 0.4); });
    }
  });
  return { set, cheer, root };
}
