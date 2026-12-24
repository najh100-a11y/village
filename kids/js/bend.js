// 진숲 어린이 마을 — 둥글게 넘어가는 땅 (2026-12-24, 목사님: 동물 마을 게임처럼 화면을 잡고 움직이게)
// 멀리 있는 것일수록 아래로 내려서, 땅이 통나무처럼 굴러 넘어가고 그 위로 하늘이 보이게 한다. 다음 언덕 너머에 무엇이 있는지 걸어가며 드러난다.
// 그림만 휘고 셈은 그대로다: 걷기, 부딪힘, 그림자, 친구에게 보내는 자리는 모두 평평한 땅에서 셈한다.
// 내려가는 깊이 = k × (화면 안쪽으로 주민에게서 떨어진 거리)². 주민이 선 곳은 0이라 발밑은 그대로다.
//  - 셰이더: 모든 재질의 점 셈(project_vertex, sprite)에 한 번 끼운다. 그림자 지도를 그리는 재질에는 끼우지 않는다.
//  - 큰 세모는 점이 모자라 휘지 않으므로 처음 지을 때 잘게 나눈다(tessellate).
//  - 화면 밖이라 그리지 않던 것이 휘어서 보일 수 있어서, 그릴지 고르는 셈(Frustum)도 휜 자리로 다시 본다.
//  - 이름표(HTML)와 누르기(광선)는 bendDrop으로 같은 만큼 맞춘다.
import * as THREE from './three.module.min.js';

export const BEND_K = 0.0062; // 보통 시점에서 지평선이 주민 앞 31m쯤이다
// 큰 세모를 나누는 길이. 길과 물건은 3(어긋남 0.014m), 넓은 땅은 5.4(0.045m), 바다는 17. 어긋나면 늘 조금 낮아지므로 길이 땅 밑으로 묻히지 않는다
const stepOf = (span) => (span > 300 ? 17 : span > 150 ? 5.4 : 3);
const U = { x: 0, y: 0, z: 0, w: 0 }; // x 휘는 세기, y 카메라에서 주민까지 수평 거리. 모든 재질이 이 하나를 같이 읽는다
const cam = { on: false, tan: 1, dh: 99, px: 0, py: 0, pz: 0, fx: 0, fz: -1 };
const GL = `
#ifdef KV_BEND
	if ( uBend.x > 0.0 ) {
		vec3 kvUp = viewMatrix[ 1 ].xyz;
		float kvD = kvUp.z * mvPosition.y - kvUp.y * mvPosition.z - uBend.y;
		mvPosition.xyz -= kvUp * ( uBend.x * kvD * kvD );
	}
#endif
`;
let done = false;
export function installBend() {
  if (done) return;
  done = true;
  const C = THREE.ShaderChunk, a = 'mvPosition = modelViewMatrix * mvPosition;\n';
  if (!C.project_vertex.includes(a)) { console.warn('bend: project_vertex not found'); return; }
  C.project_vertex = C.project_vertex.replace(a, a + GL);
  C.fog_pars_vertex = `#define KV_BEND\nuniform vec4 uBend;\n${C.fog_pars_vertex}`; // 그림자 지도 재질에는 이 조각이 없다
  for (const [k, S] of Object.entries(THREE.ShaderLib)) {
    if (!S.vertexShader || !S.vertexShader.includes('fog_pars_vertex')) continue;
    S.uniforms.uBend = { value: U };
    if (k === 'sprite') S.vertexShader = S.vertexShader.replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );', (m) => m + GL);
  }
  const F = THREE.Frustum.prototype, base = F.intersectsSphere, S = new THREE.Sphere();
  F.intersectsSphere = function (sp) {
    if (!cam.on || this.flat) return base.call(this, sp);
    const d = (sp.center.x - cam.px) * cam.fx + (sp.center.z - cam.pz) * cam.fz - U.y;
    // 지평선 너머로 다 넘어간 것은 그리지 않는다: 가장 가까운 끝에서 꼭대기가 지평선에 닿는 눈길보다 낮으면 땅에 가려 있다
    const n = d - sp.radius;
    if (n > cam.dh && sp.center.y + sp.radius - U.x * n * n < cam.py - cam.tan * (U.y + n) - 0.3) return false;
    if (base.call(this, sp)) return true;
    for (const s of [-1, 0, 1]) {
      const q = d + s * sp.radius;
      S.center.set(sp.center.x, sp.center.y - U.x * q * q, sp.center.z);
      S.radius = sp.radius;
      if (base.call(this, S)) return true;
    }
    return false;
  };
}
// 마을을 그리기 직전에 켠다. k 세기, at 주민 자리. 끄면(k 0) 예전처럼 평평하다
export function setBend(k, camera, at) {
  if (!(k > 1e-5)) { U.x = 0; cam.on = false; return; }
  const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1;
  cam.fx = -e[8] / l; cam.fz = -e[10] / l;
  cam.px = e[12]; cam.py = e[13]; cam.pz = e[14];
  U.x = k;
  U.y = (at.x - cam.px) * cam.fx + (at.z - cam.pz) * cam.fz;
  // 지평선: 카메라에서 휜 땅에 닿는 눈길의 기울기(tan)와, 주민에게서 그 닿는 곳까지 거리(dh)
  const b = 4 * k * U.y;
  cam.tan = (-b + Math.sqrt(b * b + 16 * k * Math.max(1, cam.py))) / 2;
  cam.dh = cam.tan / (2 * k);
  cam.on = true;
}
export function bendOff() { U.x = 0; cam.on = false; }
// 자리 (x, z)가 지금 화면에서 얼마나 내려가 보이는지. 마지막에 그린 화면 기준
const last = { k: 0, d0: 0, px: 0, pz: 0, fx: 0, fz: -1 };
export function keepBend() { last.k = U.x; last.d0 = U.y; last.px = cam.px; last.pz = cam.pz; last.fx = cam.fx; last.fz = cam.fz; }
export function bendDrop(x, z) {
  if (!last.k) return 0;
  const d = (x - last.px) * last.fx + (z - last.pz) * last.fz - last.d0;
  return last.k * d * d;
}
// 누른 줄(광선)이 휜 땅(높이 y0)에 닿는 거리 t (닿지 않으면 -1). 하늘을 누르면 -1
export function bendHit(ray, y0 = 0, far = 90) {
  const o = ray.origin, d = ray.direction, f = (t) => o.y + d.y * t - y0 + bendDrop(o.x + d.x * t, o.z + d.z * t);
  let t0 = 0, v0 = f(0);
  for (let t = 0.5; t <= far; t += 0.5) {
    const v = f(t);
    if (v0 > 0 && v <= 0) {
      let a = t0, b = t;
      for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
      return (a + b) / 2;
    }
    t0 = t; v0 = v;
  }
  return -1;
}

// 큰 세모 나누기: 월드에서 땅에 누인 길이가 stepOf보다 긴 변을 반으로 나누기를 되풀이한다. 같은 변은 같은 곳에서 나뉘어 틈이 생기지 않는다.
// 처음에는 남북 길이만 보았는데, 시점을 옆으로 돌려도 땅이 휘게 동서 길이도 본다 (2026-12-25)
export function tessellate(root) {
  root.updateMatrixWorld(true);
  const users = new Map();
  root.traverse((o) => { if (o.isMesh) users.set(o.geometry, (users.get(o.geometry) || 0) + 1); });
  let meshes = 0, added = 0;
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.noTess || (o.material && o.material.isShaderMaterial)) return;
    const g = o.geometry, P = g.attributes.position;
    if (!P || P.isInterleavedBufferAttribute || Object.keys(g.morphAttributes).length) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const e = o.matrixWorld.elements, bb = g.boundingBox;
    const wide = (q) => Math.abs(e[q]) * (bb.max.x - bb.min.x) + Math.abs(e[q + 4]) * (bb.max.y - bb.min.y) + Math.abs(e[q + 8]) * (bb.max.z - bb.min.z);
    const sx = wide(0), sz = wide(2), step = stepOf(Math.min(sx, sz)); // 좁고 긴 길은 어느 쪽으로 뻗어도 잘게
    if (!(Math.max(sx, sz) > step)) return;
    const names = Object.keys(g.attributes), A = names.map((n) => g.attributes[n]);
    if (A.some((x) => x.isInterleavedBufferAttribute || x.isInstancedBufferAttribute)) return;
    const n0 = P.count, idx = g.index ? g.index.array : null, count = idx ? idx.length : n0;
    const X = new Array(n0), Z = new Array(n0), far = (a, b) => Math.hypot(X[a] - X[b], Z[a] - Z[b]);
    for (let i = 0; i < n0; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); X[i] = e[0] * x + e[4] * y + e[8] * z; Z[i] = e[2] * x + e[6] * y + e[10] * z; }
    const get = (i) => (idx ? idx[i] : i);
    let big = false;
    for (let i = 0; i + 2 < count && !big; i += 3) { const a = get(i), b = get(i + 1), c = get(i + 2); big = Math.max(far(a, b), far(b, c), far(c, a)) > step; }
    if (!big) return;
    const out = A.map((x) => Array.from(x.array)), mid = new Map(), res = [], groups = [];
    const half = (a, b) => {
      const k = a < b ? a * 4194304 + b : b * 4194304 + a;
      let m = mid.get(k);
      if (m !== undefined) return m;
      m = Z.length;
      X.push((X[a] + X[b]) / 2);
      Z.push((Z[a] + Z[b]) / 2);
      A.forEach((x, j) => { const s = x.itemSize, o2 = out[j]; for (let q = 0; q < s; q++) { const v = (o2[a * s + q] + o2[b * s + q]) / 2; o2.push(x.array instanceof Float32Array ? v : Math.round(v)); } });
      mid.set(k, m);
      return m;
    };
    const tri = (a, b, c) => {
      const ab = far(a, b), bc = far(b, c), ca = far(c, a), M = Math.max(ab, bc, ca);
      if (M <= step) { res.push(a, b, c); return; }
      if (M === ab) { const m = half(a, b); tri(a, m, c); tri(m, b, c); } else if (M === bc) { const m = half(b, c); tri(a, b, m); tri(a, m, c); } else { const m = half(c, a); tri(a, b, m); tri(m, b, c); }
    };
    const list = g.groups.length ? g.groups : [{ start: 0, count, materialIndex: 0 }];
    for (const q of list) {
      const s = res.length, end = Math.min(count, q.start + q.count);
      for (let i = q.start; i + 2 < end; i += 3) tri(get(i), get(i + 1), get(i + 2));
      groups.push([s, res.length - s, q.materialIndex]);
    }
    const ng = users.get(g) > 1 ? new THREE.BufferGeometry() : g; // 여러 곳이 같이 쓰는 모양은 따로 떼어 낸다
    names.forEach((n, j) => { const x = A[j], na = new THREE.BufferAttribute(new x.array.constructor(out[j]), x.itemSize, x.normalized); ng.setAttribute(n, na); });
    ng.setIndex(res);
    const grouped = g.groups.length > 0; // 지우기 전에 봐 둔다 (ng와 g가 같은 모양일 때 묶음이 사라져 풀밭이 그려지지 않았다. 2026-12-25 고침)
    ng.clearGroups();
    if (grouped) for (const q of groups) ng.addGroup(...q);
    ng.computeBoundingBox(); ng.computeBoundingSphere();
    if (ng !== g) { o.geometry = ng; users.set(g, users.get(g) - 1); } else g.dispose(); // 벌써 그린 적이 있으면 새 점으로 다시 올린다
    meshes += 1;
    added += Z.length - n0;
  });
  return { meshes, added };
}
