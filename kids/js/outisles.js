// 진숲 어린이 마을 — 문으로만 가는 섬의 땅과 바다 (2026-12-25)
// 자리와 모양은 js/isles.js OUT_ISLES. 섬마다 풀밭, 모래, 얕은 물, 물거품, 남쪽 문 앞 돌길을 깔고, 시내 둘레 길 바깥 문 앞에도 돌길을 깐다.
// 섬 위에 짓는 것은 섬마다 따로 있다 (진숲 정유소 js/oilisle.js).
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { OUT_ISLES, outF, makeTree, RING_ROAD } from './isles.js';

function loopOf(o, level, n = o.n || 120) { // 바닷가에서 level만큼 떨어진 고리
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let r = o.r + level;
    for (let k = 0; k < (o.n ? 80 : 16); k++) r -= outF(o, o.x + c * r, o.z + s * r) - level;
    out.push([o.x + c * r, o.z + s * r]);
  }
  return out;
}
const flat = (pts, hole = null) => {
  const sh = new THREE.Shape();
  pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
  if (hole) { const p = new THREE.Path(); hole.forEach(([x, z], i) => (i ? p.lineTo(x, -z) : p.moveTo(x, -z))); sh.holes.push(p); }
  const g = new THREE.ShapeGeometry(sh, 1);
  g.rotateX(-Math.PI / 2);
  return g;
};
export const outToon = (c) => new THREE.MeshToonMaterial({ color: c, gradientMap: toonGradient() }); // 나눠 쓰지 않는 재질 (겹침 차례를 바꿀 때)
const lift = (mat, k) => { mat.polygonOffset = true; mat.polygonOffsetFactor = -2 - k; mat.polygonOffsetUnits = -4 - k * 2; return mat; };

export function buildOutIsles(v) {
  const scene = v.scene, foams = [];
  const add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
  const pave = lift(outToon('#E3D3AE'), 0), edge = lift(outToon('#CDB98C'), -1);
  const strip = (x, z, ux, uz, L, w) => { // 문 앞 돌길 (x, z가 가운데)
    for (const [mat, k, y] of [[edge, 0.35, 0.012], [pave, 0, 0.016]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w + k, L + k), mat);
      m.rotation.set(-Math.PI / 2, 0, Math.atan2(ux, uz));
      m.position.set(x, y, z);
      m.receiveShadow = true;
      scene.add(m);
    }
  };
  for (const o of OUT_ISLES) {
    const loop = loopOf(o, 0), shape = new THREE.Shape();
    loop.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    const land = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.35, bevelSegments: 2, curveSegments: 1 }), o.id === 'snow' ? [toon('#E9F1F9'), toon('#9FB0C4')] : [toon('#8DCC5F'), toon('#B88A5C')]);
    land.rotation.x = -Math.PI / 2;
    land.position.y = -1.15;
    land.receiveShadow = true;
    scene.add(land);
    add(flat(loopOf(o, 5)), toon(o.id === 'snow' ? '#DCE8F4' : '#F3E2B4'), -0.95); // 스키장 섬은 눈밭과 눈 덮인 물가
    // 서핑 해변의 북쪽 바다는 파도가 그린다 (js/surfwave.js). 얕은 물과 물거품은 물가에서 끊는다
    const cut = (L) => (o.id === 'surf' ? L.map(([x, z]) => [x, Math.max(z, o.z - o.box[1] - 3.2)]) : L);
    add(flat(cut(loopOf(o, 12))), toon('#8FDDF0', { transparent: true, opacity: 0.85 }), -1.1);
    foams.push(add(flat(cut(loopOf(o, 5.6)), cut(loopOf(o, 4.9))), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7 }), -1.0));
    // 시내 쪽 문 앞 돌길: 둘레 길 바깥 가장자리에서 문 뒤까지
    const a = (o.town * Math.PI) / 180, ux = Math.cos(a), uz = Math.sin(a), r0 = RING_ROAD.r + RING_ROAD.hw - 0.2, r1 = r0 + 3.6;
    strip(ux * (r0 + r1) / 2, uz * (r0 + r1) / 2, ux, uz, r1 - r0, 4.4);
  }
  v.tickers = v.tickers || [];
  let t = 0;
  v.tickers.push((dt) => { t += Math.min(dt || 0.016, 0.1); foams.forEach((f, i) => { f.material.opacity = 0.55 + 0.18 * Math.sin(t * 0.9 + i * 2); }); });
  return { foams };
}

// 섬 둘레에 나무와 덤불을 심는다 (문과 비워 둘 곳은 뺀다). keep(x, z): 비워 둘 곳 (섬 좌표)
export function plantOut(v, o, { n = 16, r = o.r - 3.2, keep = () => false, kinds = ['round', 'round', 'palm'] } = {}) {
  let s = o.seed * 97;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2 + (rnd() - 0.5) * 0.12, d = r + (rnd() - 0.5) * 1.2, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.8 + rnd() * 0.3;
    if (Math.abs(x) < 4.6 && z > 0) continue; // 남쪽 문 앞
    if (keep(x, z)) continue;
    const t = makeTree(kinds[i % kinds.length], k);
    t.position.set(o.x + x, 0, o.z + z);
    t.rotation.y = rnd() * 6.28;
    v.scene.add(t);
    v.addObstacleCircle(o.x + x, o.z + z, 0.38 * k);
  }
}
