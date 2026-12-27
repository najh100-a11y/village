// 진숲 어린이 마을 — '열기구 들판' 3D: 정유 기술자가 띄운 열기구가 줄에 매여 이름표와 함께 떠 있다 (2026-12-27)
// set(works)로 서버가 준 열기구를 그린다. 열기구는 자리(spot 0~4)를 지키고 천천히 오르내린다. cheer(id)는 버너를 켜고 하늘 높이 올랐다 내려오게 한다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic } from './merge.js';
import { BALLOON_FIELD, balloonSpot, balloonDoor } from './oil-data.js';
import { BALLOONS, profile, MOUTH, drawWrap } from './balloon-data.js';

const mk = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), toon(c), x, y, z);
const cyl = (rt, rb, h, c, x, y, z, seg = 12) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), toon(c), x, y, z);
const rod = (a, b, t, c) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), o = mk(new THREE.CylinderGeometry(t, t, d.length(), 5), toon(c)); o.position.copy(p).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = false; return o; };
const R = 1.08, BY = 0.62, FIRE = [new THREE.MeshBasicMaterial({ color: '#FF9F3F' }), new THREE.MeshBasicMaterial({ color: '#FFF1A0' })]; // 풍선 반지름, 바구니 바닥 높이, 불꽃
// 풍선: 옆모습을 돌려 만들고, 앞면(+z)에 무늬 한가운데(g 2)가 오게 돌린다
function envGeo() {
  const N = 26, pts = Array.from({ length: N + 1 }, (_, i) => { const [r, y] = profile(1 - i / N); return new THREE.Vector2(Math.max(0.001, r) * R, (y - MOUTH[1]) * R); });
  return new THREE.LatheGeometry(pts, 32); // u: 둘레, v: 입구 0에서 꼭대기 1
}
export function createBalloonField(v, { signMesh } = {}) {
  const P = BALLOON_FIELD, root = new THREE.Group(), D = balloonDoor();
  root.userData.pick = { type: 'building', id: 'balloon_field' }; v.scene.add(root); v.pickRoots.push(root);
  v.doors.push({ id: 'balloon_field', name: '열기구 들판', pos: new THREE.Vector3(D.x, 0, D.z), group: root });
  { // 자리마다 고리 말뚝과 동그란 풀밭 표시, 푯말, 송풍기
    const g = new THREE.Group(), ring = new THREE.MeshToonMaterial({ color: '#FFFDF5', gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    for (let i = 0; i < P.n; i++) { const q = balloonSpot(i), o = mk(new THREE.RingGeometry(0.72, 0.8, 28), ring, q.x, 0.025, q.z); o.rotation.x = -Math.PI / 2; o.castShadow = false; g.add(o, cyl(0.07, 0.09, 0.16, '#5B6470', q.x, 0.08, q.z, 8)); }
    const s0 = P.sign; g.add(box(0.1, 1.3, 0.1, '#6B4429', s0.x, 0.65, s0.z));
    if (signMesh) { const s = signMesh('열기구 들판', 1.65, { bg: '#FFF0ED', fg: '#9E2F26', border: '#E2513F' }); s.position.set(s0.x, 1.35, s0.z + 0.07); g.add(s); }
    mergeStatic(g); root.add(g); v.addObstacleCircle(s0.x, s0.z, 0.12);
  }
  // 바구니 밑을 지나가지 않게 자리마다 부딪는 원 하나. 빈자리는 반지름을 0보다 작게 둔다
  const stops = Array.from({ length: P.n }, (_, i) => { const q = balloonSpot(i); v.addObstacleCircle(q.x, q.z, 0.5); return v.obstacles[v.obstacles.length - 1]; });
  const made = new Map(); // id → { g, fly, fire, rope, joy, ph }
  function drop(id) { const m = made.get(id); if (!m) return; root.remove(m.g); m.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.userData.signMat) { if (o.userData.signMat.map) o.userData.signMat.map.dispose(); o.userData.signMat.dispose(); } } }); made.delete(id); }
  function build(w) {
    const g = new THREE.Group(), q = balloonSpot(w.spot), fly = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 256; drawWrap(c.getContext('2d'), w.item, w.look, 512, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const env = mk(envGeo(), new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient(), side: THREE.DoubleSide })); env.userData.own = true; env.position.y = BY + 0.86; env.rotation.y = -Math.PI / 2; fly.add(env); // 둘레 u 0.25(g 2)가 +z를 본다
    const b = new THREE.Group(), r = MOUTH[0] * R * 0.9, k = 0.22;
    b.add(box(0.46, 0.34, 0.46, '#C08A4E', 0, BY + 0.17, 0), box(0.5, 0.06, 0.5, '#8E6237', 0, BY + 0.35, 0), box(0.48, 0.03, 0.48, '#8E6237', 0, BY + 0.12, 0), cyl(0.06, 0.07, 0.1, '#5B6470', 0, BY + 0.68, 0, 8));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.add(rod([x * k, BY + 0.37, z * k], [x * r * 0.75, BY + 0.9, z * r * 0.75], 0.012, '#6B4A33'));
    mergeStatic(b); fly.add(b);
    const fire = new THREE.Group(); fire.add(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 8), FIRE[0]), new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 8), FIRE[1])); fire.position.y = BY + 0.94; fire.visible = false; fly.add(fire);
    g.add(fly);
    const rope = mk(new THREE.CylinderGeometry(0.014, 0.014, 1, 5), toon('#EAD9AE')); rope.castShadow = false; g.add(rope); // 땅의 말뚝에서 바구니까지
    if (signMesh) { const s = signMesh(w.by || '친구', 0.86, { bg: '#FFF0ED', fg: '#9E2F26', border: '#E2513F' }); s.position.set(0, 0.26, 0.86); s.rotation.x = -0.4; g.add(s); }
    g.position.set(q.x, 0, q.z); return { g, fly, fire, rope, joy: 0, ph: w.spot * 1.9 };
  }
  function set(list) {
    const now = new Map((list || []).filter((w) => w.spot >= 0 && w.spot < P.n && BALLOONS[w.item]).map((w) => [w.id, w]));
    for (const id of [...made.keys()]) if (!now.has(id)) drop(id);
    for (const w of now.values()) if (!made.has(w.id)) { const m = build(w); root.add(m.g); made.set(w.id, m); }
    const full = new Set([...now.values()].map((w) => w.spot)); stops.forEach((o, i) => { const r = full.has(i) ? 0.5 : -9; if (o.r !== r) { o.r = r; v.obsGrid = null; } });
  }
  const JOY = 6;
  function cheer(id) { const m = made.get(id); if (m) m.joy = JOY; }
  v.tickers = v.tickers || [];
  let T = 0;
  v.tickers.push((dt) => {
    if (!made.size) return;
    const d = Math.min(dt || 0.016, 0.1); T += d;
    for (const m of made.values()) {
      if (m.joy > 0) m.joy = Math.max(0, m.joy - d);
      const u = m.joy > 0 ? 1 - m.joy / JOY : 0, lift = u ? Math.sin(Math.min(1, u) * Math.PI) ** 1.4 * 2.6 : 0, y = Math.sin(T * 0.7 + m.ph) * 0.1 + lift; // 올랐다가 천천히 내려온다
      m.fly.position.set(Math.sin(T * 0.4 + m.ph) * (0.05 + lift * 0.12), y, 0); m.fly.rotation.z = Math.sin(T * 0.5 + m.ph) * 0.025;
      m.fire.visible = (u > 0 && u < 0.45 && Math.sin(T * 9) > -0.6) || (!u && (T + m.ph * 3) % 7 < 0.5); if (m.fire.visible) m.fire.scale.set(1, 0.85 + Math.sin(T * 30) * 0.2, 1);
      const top = BY + y - 0.02, x = m.fly.position.x; m.rope.position.set(x / 2, (top + 0.14) / 2, 0); m.rope.scale.y = Math.max(0.05, Math.hypot(top - 0.14, x)); m.rope.rotation.z = -Math.atan2(x, top - 0.14);
    }
  });
  return { set, cheer, root };
}
