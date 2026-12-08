// 진숲 어린이 마을 — 비행기 모양 네 가지 (2026-12-08): 연습용 경비행기, 글라이더, 곡예 복엽기, 수상비행기
// 기수(앞)가 +z, 위가 +y, 오른쪽 날개가 -x 쪽이다. 바퀴(또는 플로트) 바닥이 y 0에 닿는다.
// userData: prop(도는 프로펠러), seat(조종사가 앉는 자리), tail(연기가 나오는 꼬리 끝), gear(바닥에서 무게 중심까지 높이), wing(날개 길이)
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';
import { PLANES, PLANE_COLORS } from './air-data.js';

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 12) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const zcyl = (rt, rb, h, mat, x, y, z, seg = 14) => { const o = cyl(rt, rb, h, mat, x, y, z, seg); o.rotation.x = Math.PI / 2; return o; }; // 앞뒤로 누운 원기둥 (rt가 +z 쪽)
const glass = () => toon('#A9DDF3', { transparent: true, opacity: 0.55 });

function propeller(r = 0.75, col = '#3B3B42') {
  const g = new THREE.Group();
  g.add(mk(new THREE.SphereGeometry(0.16, 10, 8), toon('#C9CED6'), 0, 0, 0.06));
  for (const s of [-1, 1]) { const b = box(0.14, r, 0.04, toon(col), 0, s * r / 2, 0); b.rotation.y = s * 0.25; g.add(b); }
  // 빨리 돌 때 보이는 흐린 원
  const blur = mk(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: '#E9EEF3', transparent: true, opacity: 0, depthWrite: false }), 0, 0, -0.01);
  blur.castShadow = false;
  g.add(blur);
  g.userData.blur = blur;
  return g;
}
function wheel(x, y, z, r = 0.2) {
  const w = cyl(r, r, 0.12, toon('#2F2C2C'), x, y, z, 14);
  w.rotation.z = Math.PI / 2;
  return w;
}

// 날개 위가 높은 작은 비행기 (경비행기, 수상비행기)
function highWing(c, { floats = false } = {}) {
  const g = new THREE.Group(), body = toon(c.body), trim = toon(c.trim), dark = toon('#3B3B42');
  const gy = floats ? 1.05 : 0.75; // 몸통 아래 높이
  // 몸통: 조종석 상자, 앞 엔진, 꼬리로 가늘어지는 뒷몸
  g.add(box(1.0, 1.0, 2.0, body, 0, gy + 0.5, 0.6));
  g.add(zcyl(0.38, 0.5, 0.7, body, 0, gy + 0.45, 1.95));
  g.add(zcyl(0.5, 0.2, 2.6, body, 0, gy + 0.55, -1.7));
  g.add(box(1.02, 0.16, 2.02, trim, 0, gy + 0.32, 0.6)); // 옆 줄무늬
  g.add(box(0.92, 0.5, 0.06, glass(), 0, gy + 0.85, 1.6)); // 앞 유리
  for (const s of [-1, 1]) g.add(box(0.06, 0.42, 1.2, glass(), s * 0.5, gy + 0.82, 0.55)); // 옆 창
  // 날개: 몸통 위, 받침대 둘
  g.add(box(PLANES.trainer.wing, 0.12, 1.1, body, 0, gy + 1.06, 0.6));
  for (const s of [-1, 1]) {
    g.add(box(0.55, 0.13, 1.12, trim, s * (PLANES.trainer.wing / 2 - 0.3), gy + 1.06, 0.6)); // 날개 끝 색
    const st = box(0.06, 1.1, 0.06, dark, s * 1.05, gy + 0.55, 0.55); st.rotation.z = s * 0.62; g.add(st);
  }
  // 꼬리 날개
  g.add(box(2.0, 0.08, 0.7, body, 0, gy + 0.62, -2.85));
  g.add(box(0.08, 0.9, 0.8, trim, 0, gy + 1.05, -2.8));
  const prop = propeller(0.7);
  prop.position.set(0, gy + 0.45, 2.33);
  g.add(prop);
  if (floats) {
    for (const s of [-1, 1]) {
      g.add(box(0.36, 0.34, 3.4, trim, s * 0.95, 0.22, 0.4));
      g.add(zcyl(0.04, 0.18, 0.45, trim, s * 0.95, 0.24, 2.3, 8));
      for (const z of [-0.3, 1.0]) { const l = box(0.06, 0.9, 0.06, dark, s * 0.72, 0.75, z); l.rotation.z = s * 0.45; g.add(l); }
    }
  } else {
    for (const s of [-1, 1]) { g.add(wheel(s * 0.75, 0.2, 0.35)); const l = box(0.06, 0.6, 0.06, dark, s * 0.6, 0.5, 0.35); l.rotation.z = -s * 0.5; g.add(l); }
    g.add(wheel(0, 0.17, 2.0, 0.17)); g.add(box(0.05, 0.55, 0.05, dark, 0, 0.45, 2.0));
  }
  const seat = new THREE.Object3D(); seat.position.set(0, gy + 0.08, 0.75); g.add(seat);
  const tail = new THREE.Object3D(); tail.position.set(0, gy + 0.6, -3.1); g.add(tail);
  Object.assign(g.userData, { prop, seat, tail, wing: PLANES.trainer.wing });
  return g;
}
// 곡예 복엽기: 둥근 엔진 덮개, 위아래 날개, 열린 조종석, 바퀴 덮개
function biplane(c) {
  const g = new THREE.Group(), body = toon(c.body), trim = toon(c.trim), dark = toon('#3B3B42');
  const gy = 0.85;
  g.add(zcyl(0.55, 0.55, 0.6, toon('#C9CED6'), 0, gy + 0.5, 1.75, 16)); // 엔진 덮개
  g.add(zcyl(0.55, 0.5, 1.9, body, 0, gy + 0.5, 0.55));
  g.add(zcyl(0.5, 0.16, 2.6, body, 0, gy + 0.55, -1.7));
  g.add(zcyl(0.56, 0.56, 0.12, trim, 0, gy + 0.5, 1.35, 16)); // 엔진 띠
  // 열린 조종석 가장자리와 작은 바람막이
  g.add(mk(new THREE.TorusGeometry(0.42, 0.06, 6, 16), dark, 0, gy + 1.0, 0.2).rotateX(Math.PI / 2));
  g.add(box(0.6, 0.28, 0.04, glass(), 0, gy + 1.15, 0.72));
  const W = PLANES.biplane.wing;
  g.add(box(W, 0.1, 0.95, body, 0, gy + 0.15, 0.75)); // 아래 날개
  g.add(box(W, 0.1, 0.95, body, 0, gy + 1.45, 0.95)); // 위 날개
  for (const s of [-1, 1]) {
    g.add(box(0.5, 0.11, 0.97, trim, s * (W / 2 - 0.28), gy + 1.45, 0.95), box(0.5, 0.11, 0.97, trim, s * (W / 2 - 0.28), gy + 0.15, 0.75));
    for (const z of [0.5, 1.2]) g.add(box(0.05, 1.3, 0.05, dark, s * (W / 2 - 0.55), gy + 0.8, z)); // 날개 사이 기둥
    const cs = box(0.05, 1.0, 0.05, dark, s * 0.45, gy + 1.0, 1.1); cs.rotation.z = -s * 0.35; g.add(cs);
    const wp = box(0.22, 0.42, 0.55, trim, s * 0.7, 0.3, 1.0); g.add(wp); // 바퀴 덮개
    g.add(wheel(s * 0.7, 0.2, 1.0));
    const l = box(0.06, 0.75, 0.06, dark, s * 0.5, 0.55, 1.0); l.rotation.z = -s * 0.5; g.add(l);
  }
  g.add(box(1.8, 0.08, 0.7, body, 0, gy + 0.6, -2.85));
  g.add(box(0.08, 0.95, 0.85, trim, 0, gy + 1.05, -2.75));
  g.add(cyl(0.08, 0.08, 0.15, dark, 0, 0.2, -2.9, 8)); // 꼬리 바퀴
  const prop = propeller(0.8);
  prop.position.set(0, gy + 0.5, 2.1);
  g.add(prop);
  const seat = new THREE.Object3D(); seat.position.set(0, gy + 0.2, 0.15); g.add(seat);
  const tail = new THREE.Object3D(); tail.position.set(0, gy + 0.55, -3.1); g.add(tail);
  Object.assign(g.userData, { prop, seat, tail, wing: W });
  return g;
}
// 글라이더: 가늘고 긴 몸통, 아주 긴 날개, 물방울 유리 덮개, T자 꼬리, 바퀴 하나
function glider(c) {
  const g = new THREE.Group(), body = toon(c.body === '#F08A3C' ? '#F4F6F8' : c.body), trim = toon(c.body === '#F08A3C' ? '#F08A3C' : c.trim), dark = toon('#3B3B42');
  const gy = 0.55;
  g.add(zcyl(0.18, 0.46, 1.2, body, 0, gy + 0.45, 1.6));
  g.add(zcyl(0.46, 0.46, 1.0, body, 0, gy + 0.45, 0.5));
  g.add(zcyl(0.46, 0.1, 3.4, body, 0, gy + 0.55, -1.7));
  const can = mk(new THREE.SphereGeometry(0.42, 14, 10), glass(), 0, gy + 0.82, 0.85); can.scale.set(0.95, 0.7, 1.8); g.add(can);
  const W = PLANES.glider.wing;
  g.add(box(W, 0.07, 0.75, body, 0, gy + 0.62, 0.2));
  for (const s of [-1, 1]) { g.add(box(0.6, 0.08, 0.77, trim, s * (W / 2 - 0.32), gy + 0.62, 0.2)); const wt = box(0.08, 0.28, 0.3, trim, s * (W / 2 - 0.02), gy + 0.75, 0.15); g.add(wt); }
  g.add(box(0.08, 1.05, 0.6, trim, 0, gy + 1.05, -3.2));
  g.add(box(1.7, 0.06, 0.5, body, 0, gy + 1.55, -3.25));
  g.add(wheel(0, 0.2, 0.4, 0.2));
  const seat = new THREE.Object3D(); seat.position.set(0, gy + 0.12, 0.85); g.add(seat);
  const tail = new THREE.Object3D(); tail.position.set(0, gy + 0.55, -3.4); g.add(tail);
  Object.assign(g.userData, { prop: null, seat, tail, wing: W });
  return g;
}

// kind: trainer, glider, biplane, seaplane. color: 색 번호(0~7)
export function buildPlane(kind, color = 0) {
  const c = PLANE_COLORS[color] || PLANE_COLORS[0];
  const g = kind === 'biplane' ? biplane(c) : kind === 'glider' ? glider(c) : highWing(c, { floats: kind === 'seaplane' });
  g.userData.kind = kind;
  // 바닥에서 무게 중심(움직임의 가운데)까지: 바퀴로 섰을 때 몸통 가운데쯤
  g.userData.gear = kind === 'seaplane' ? 1.4 : kind === 'glider' ? 0.95 : kind === 'biplane' ? 1.3 : 1.15;
  return g;
}
// 프로펠러 돌리기 (rps: 1초에 몇 바퀴)
export function spinProp(plane, rps, dt) {
  const p = plane.userData.prop;
  if (!p) return;
  p.rotation.z += rps * Math.PI * 2 * dt;
  const b = p.userData.blur;
  if (b) b.material.opacity = Math.min(0.45, Math.max(0, (rps - 4) / 20));
  for (const ch of p.children) if (ch !== b && ch.geometry && ch.geometry.type === 'BoxGeometry') ch.visible = rps < 18;
}
