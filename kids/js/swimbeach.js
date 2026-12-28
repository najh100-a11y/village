// 진숲 어린이 마을 — 진숲 해수욕장 (2026-12-22)
// 건의함에서 '바다에서 수영하고 싶어요'를 두 번 바랐다. 놀이동산과 바닷가 마을 사이 오목한 바닷가에 모래 비탈을 깔고,
// 노란 부표 줄 안에서만 걸어 들어가 헤엄치게 했다. 자리와 높이는 isles.js SWIMBEACH, 헤엄은 수영장과 같은 코드(pool.js, world.js swimTick)를 쓴다
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { SWIMBEACH, beachSlopeY, landF, swimBeachD } from './isles.js';
import { LOUNGER } from './pool.js';

const B = SWIMBEACH;
export const SB_SIGN = { x: 38.6, z: 38.2 }; // 안내판 앞 (문 자리)
const mk = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, toon(c)); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
// 길 찾기 점: 들어가는 곳, 모래밭, 바다
export function swimBeachPoints() { return [[40, 35.8], [40.4, 38], [40, 41], [35.5, 41], [45, 41.5], [31, 45], [38, 46], [45.5, 47], [30.5, 51], [38, 52], [44, 53.5], [35, 57], [41, 62], [43, 67]]; }

// 선베드 (모양과 길이, 등받이 기울기는 수영장 선베드 pool.js와 같아서 누운 자세 world.js LIE가 그대로 맞는다). 발 쪽이 +z
export const LOUNGE_RY = Math.atan2(B.uz, -B.ux); // 길이 방향이 바닷가를 따라간다
function lounger(col) {
  const g = new THREE.Group(), L = LOUNGER, w = '#FFFDF7';
  g.add(mk(new THREE.BoxGeometry(0.66, 0.08, L.len), w, 0, 0.32, 0));
  g.add(mk(new THREE.BoxGeometry(0.6, 0.06, L.len / 2 + 0.27), col, 0, 0.39, L.len / 4 - 0.135));
  const bl = 0.66, back = mk(new THREE.BoxGeometry(0.6, 0.06, bl), col, 0, 0.4 + (bl / 2) * Math.sin(L.back), -0.27 - (bl / 2) * Math.cos(L.back));
  back.rotation.x = L.back;
  g.add(back);
  const topZ = -0.27 - bl * Math.cos(L.back), topY = 0.4 + bl * Math.sin(L.back);
  g.add(mk(new THREE.BoxGeometry(0.5, topY - 0.36, 0.06), w, 0, (topY + 0.36) / 2, topZ + 0.08));
  const pillow = mk(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 12), w, 0, topY + 0.08, topZ + 0.1);
  pillow.rotation.z = Math.PI / 2;
  g.add(pillow);
  for (const sx of [-0.28, 0.28]) for (const sz of [-L.len / 2 + 0.12, L.len / 2 - 0.12]) g.add(mk(new THREE.BoxGeometry(0.05, 0.36, 0.05), w, sx, 0.14, sz));
  return g;
}

export function buildSwimBeach(v, { signMesh }) {
  const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  // 모래 비탈: 물가로 갈수록 젖은 모래빛. 옆쪽 끝은 원래 모래밭 높이로 잇는다
  // 2026-12-28 부표 줄이 바다 쪽으로 늘어나 가운데 줄(swimBeachD)에서 잰 거리로 깐다. 모래는 물가 쪽(F 6.4까지)에만 깔리므로 넓이는 그대로다
  const N = 64, R = B.r + B.edge, P = [], C = [], I = [], dry = new THREE.Color('#F3E2B4'), wet = new THREE.Color('#D9BE8A'), c = new THREE.Color(), ok = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = B.x - R + (2 * R * i) / N, z = B.z - R + (2 * R * j) / N, F = landF(x, z), d = swimBeachD(x, z);
    const s = 1 - THREE.MathUtils.smoothstep(d, B.r, R), y = F <= 0 ? -0.03 : -0.97 + (beachSlopeY(F) + 0.97) * (F < 5 ? s : 1);
    ok.push(d <= R + 0.4 && F > -0.7 && F < 6.4);
    P.push(x, y + (F > 0 ? 0.012 : 0), z);
    c.copy(dry).lerp(wet, THREE.MathUtils.smoothstep(F, 3.2, 5)); C.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, e = a + N + 1, f = e + 1; if (ok[a] && ok[b] && ok[e] && ok[f]) I.push(a, e, b, b, e, f); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals();
  const sand = new THREE.Mesh(g, VC);
  sand.receiveShadow = true;
  v.scene.add(sand);

  // 파라솔과 선베드, 모래성, 안전요원 의자
  const deco = new THREE.Group(), yAt = (x, z) => beachSlopeY(landF(x, z));
  for (const [x, z, a, b] of [[33.6, 41.6, '#EF6461', '#FFFDF7'], [46.2, 41.2, '#5DA9E9', '#FFFDF7'], [29.4, 44.6, '#F6D55C', '#FFFDF7']]) {
    const y = yAt(x, z);
    deco.add(mk(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), '#FFFDF7', x, y + 1.1, z));
    for (let k = 0; k < 8; k++) { const o = mk(new THREE.ConeGeometry(1.45, 0.6, 3, 1, false, (k / 8) * Math.PI * 2, Math.PI / 4), k % 2 ? a : b, x, y + 2.35, z); deco.add(o); }
    // 2026-12-29 건의함 '해변가 의자에 앉을 수가 없어요': 기울인 돗자리 대신 바닷가 마을 수영장과 같은 선베드를 놓고 눌러서 눕게 했다.
    // 바닷가를 따라 길게 놓아(비탈과 직각) 발밑 높이가 거의 같다. 자리는 마을 쉼터 의자 다음, 벤치 목록 맨 뒤에 붙인다 (world.js swimLoungers)
    const cx = x + B.ux * 0.85 + B.uz * 0.2, cz = z + B.uz * 0.85 - B.ux * 0.2, cy = yAt(cx, cz);
    const bed = lounger(a);
    bed.position.set(cx, cy, cz);
    bed.rotation.y = LOUNGE_RY;
    deco.add(bed);
    (v.swimLoungers || (v.swimLoungers = [])).push({ x: cx, z: cz, y: cy });
    v.addObstacleCircle(x, z, 0.12, true);
  }
  { // 모래성
    const x = 36.2, z = 43.4, y = yAt(x, z);
    for (const [dx, dz, r, hh] of [[0, 0, 0.42, 0.6], [0.55, 0.1, 0.22, 0.42], [-0.5, 0.15, 0.24, 0.46], [0.05, 0.5, 0.2, 0.36]]) { deco.add(mk(new THREE.CylinderGeometry(r * 0.8, r, hh, 12), '#E6CB92', x + dx, y + hh / 2 - 0.05, z + dz), mk(new THREE.ConeGeometry(r * 0.85, r, 12), '#D9BE8A', x + dx, y + hh + r * 0.4 - 0.05, z + dz)); }
    deco.add(mk(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), '#8B5E3C', x, y + 1.15, z), mk(new THREE.BoxGeometry(0.24, 0.15, 0.02), '#EF6461', x + 0.12, y + 1.32, z));
    v.addObstacleCircle(x, z, 0.62, true);
  }
  { // 안전요원 의자
    const x = 42.6, z = 42.6, y = yAt(x, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = mk(new THREE.BoxGeometry(0.09, 1.9, 0.09), '#FFFDF7', x + sx * 0.42, y + 0.85, z + sz * 0.42); p.rotation.set(-sz * 0.08, 0, sx * 0.08); deco.add(p); }
    for (let k = 0; k < 3; k++) deco.add(mk(new THREE.BoxGeometry(0.9, 0.07, 0.07), '#FFFDF7', x, y + 0.4 + k * 0.45, z - 0.46));
    deco.add(mk(new THREE.BoxGeometry(0.95, 0.09, 0.85), '#EF6461', x, y + 1.8, z), mk(new THREE.BoxGeometry(0.95, 0.8, 0.09), '#EF6461', x, y + 2.2, z - 0.4));
    const ring = mk(new THREE.TorusGeometry(0.26, 0.08, 8, 20), '#F08A3C', x + 0.5, y + 1.25, z + 0.1); ring.rotation.y = Math.PI / 2; deco.add(ring);
    v.addObstacleBox(x, z, 0.5, 0.5);
  }
  mergeColored(deco, VC);
  v.scene.add(deco);

  // 부표 줄: 바다 쪽 둘레 (모래밭은 비운다). 물가 쪽 반원, 바다 쪽으로 곧게 뻗은 두 줄, 바다 쪽 끝 반원을 0.9m쯤 간격으로 잇는다
  const pts = [], rr = B.r + 0.45, nx = -B.uz, nz = B.ux, a0 = Math.atan2(B.uz, B.ux);
  const put = (x, z) => { if (landF(x, z) > 5.6) pts.push([x, z, pts.length]); };
  for (let k = 0; k <= 45; k++) { const a = a0 + Math.PI / 2 + (k / 45) * Math.PI; put(B.x + Math.cos(a) * rr, B.z + Math.sin(a) * rr); }
  const ns = Math.max(1, Math.round(B.len / 0.9));
  for (const s of [-1, 1]) for (let k = 1; k < ns; k++) { const t = (k / ns) * B.len; put(B.x + B.ux * t + s * nx * rr, B.z + B.uz * t + s * nz * rr); }
  for (let k = 0; k <= 45; k++) { const a = a0 - Math.PI / 2 + (k / 45) * Math.PI; put(B.x + B.ux * B.len + Math.cos(a) * rr, B.z + B.uz * B.len + Math.sin(a) * rr); }
  const buoys = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 9), new THREE.MeshToonMaterial({ gradientMap: toonGradient() }), pts.length);
  const M = new THREE.Matrix4(), y1 = new THREE.Color('#F6C945'), y2 = new THREE.Color('#FFFDF7');
  pts.forEach(([x, z, k], i) => { buoys.setMatrixAt(i, M.makeTranslation(x, B.water, z)); buoys.setColorAt(i, k % 4 ? y1 : y2); });
  buoys.computeBoundingSphere();
  v.scene.add(buoys);
  (v.tickers || (v.tickers = [])).push(() => { // 물결에 까딱까딱 (가까이 있을 때만)
    if (v.atHome || swimBeachD(v.camLook.x, v.camLook.z) > 50) return;
    pts.forEach(([x, z, k], i) => buoys.setMatrixAt(i, M.makeTranslation(x, B.water + 0.04 + Math.sin(v.time * 1.7 + k * 0.7) * 0.05, z)));
    buoys.instanceMatrix.needsUpdate = true;
  });

  // 안내판
  const sg = new THREE.Group();
  for (const s of [-1, 1]) sg.add(mk(new THREE.CylinderGeometry(0.07, 0.08, 1.9, 8), '#8B5E3C', s * 0.95, 0.95, 0));
  mergeColored(sg, VC);
  const bd = signMesh('진숲 해수욕장', 2.3, { bg: '#FFFDF7', fg: '#2F6FB8', border: '#F6C945', sub: '노란 부표 안에서 놀아요' });
  bd.position.set(0, 1.55, 0.06); sg.add(bd);
  const sx = SB_SIGN.x - 1.7, sz = SB_SIGN.z - 0.6;
  sg.position.set(sx, 0, sz);
  sg.userData.pick = { type: 'building', id: 'swimbeach' };
  v.scene.add(sg); v.pickRoots.push(sg);
  for (const s of [-1, 1]) v.addObstacleCircle(sx + s * 0.95, sz, 0.1, true);
  v.doors.push({ id: 'swimbeach', name: '진숲 해수욕장', pos: new THREE.Vector3(SB_SIGN.x, 0, SB_SIGN.z), group: sg });
}
