// 진숲 어린이 마을 — 직업 작품 스물한 가지의 3D 모양 (2026-12-25)
// 자격증을 딴 아이가 작업실에서 만들어 집에 놓거나 친구에게 선물한다. 이름과 설명은 js/homeitems.js(craft), 규칙은 서버 sql/2026-12-25-craft.sql.
// 반환: { g, anim }. anim.lamp(누르면 켜고 끈다)는 메시 하나, anim.spin은 천천히 도는 묶음 (js/home.js가 움직인다)
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';

const mk = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const T = (c) => (typeof c === 'string' ? toon(c) : c);
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), T(c), x, y, z); g.add(o); return o; };
const cyl = (g, r0, r1, h, c, x, y, z, seg = 14) => { const o = mk(new THREE.CylinderGeometry(r0, r1, h, seg), T(c), x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, seg = 12) => { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 3)), T(c), x, y, z); g.add(o); return o; };
const ring = (g, r, t, c, x, y, z, arc = Math.PI * 2, seg = 24) => { const o = mk(new THREE.TorusGeometry(r, t, 7, seg, arc), T(c), x, y, z); g.add(o); return o; };
const cone = (g, r, h, c, x, y, z, seg = 14) => { const o = mk(new THREE.ConeGeometry(r, h, seg), T(c), x, y, z); g.add(o); return o; };
const free = (o) => { o.userData.noMerge = true; return o; };
const W = '#B07F4E', WD = '#8B5E3C', WL = '#D9AE78', CR = '#FFFDF7', GOLD = '#E9B93E';
const TOP = 0.5; // 받침 위 높이
function stand(g, cloth = CR) {
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) cyl(g, 0.035, 0.03, 0.44, WD, x, 0.22, z, 8);
  cyl(g, 0.36, 0.36, 0.05, W, 0, 0.465, 0, 22); cyl(g, 0.3, 0.3, 0.014, cloth, 0, 0.497, 0, 22);
}
// 여러 전구를 메시 하나로 (켜고 끄는 재질을 한 번에 바꾸려고)
function bulbs(list, r, mat, flame = false) {
  const base = new THREE.SphereGeometry(r, 8, 6), n = base.attributes.position.count, ix = base.index.array;
  const pos = new Float32Array(n * 3 * list.length), nor = new Float32Array(n * 3 * list.length), idx = [];
  list.forEach(([x, y, z], k) => {
    for (let i = 0; i < n; i++) {
      const o = (k * n + i) * 3, py = base.attributes.position.getY(i), up = flame && py > 0 ? 1 - 0.55 * (py / r) : 1;
      pos[o] = base.attributes.position.getX(i) * up + x; pos[o + 1] = py * (flame ? (py > 0 ? 2.1 : 1) : 1) + y; pos[o + 2] = base.attributes.position.getZ(i) * up + z;
      nor[o] = base.attributes.normal.getX(i); nor[o + 1] = base.attributes.normal.getY(i); nor[o + 2] = base.attributes.normal.getZ(i);
    }
    for (const i of ix) idx.push(i + k * n);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
  const m = free(new THREE.Mesh(geo, mat)); m.castShadow = false;
  return m;
}
const starShape = (R, r, n = 5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n + Math.PI / 2, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
// 장난감 자동차 (앞이 +x, 바닥이 y 0, 길이 0.5쯤)
function toyCar(g, col, sport = false, y = 0) {
  box(g, 0.5, 0.09, 0.24, col, 0, y + 0.1, 0);
  box(g, sport ? 0.24 : 0.28, 0.09, 0.2, '#CFE9F6', sport ? -0.04 : -0.02, y + 0.185, 0); box(g, sport ? 0.2 : 0.26, 0.025, 0.21, col, sport ? -0.05 : -0.02, y + 0.24, 0);
  if (sport) { box(g, 0.06, 0.02, 0.28, col, -0.24, y + 0.23, 0); for (const s of [-1, 1]) box(g, 0.02, 0.08, 0.02, '#4A352A', -0.24, y + 0.18, s * 0.09); box(g, 0.5, 0.004, 0.06, CR, 0, y + 0.147, 0); }
  for (const a of [-0.15, 0.15]) for (const s of [-1, 1]) { const w = cyl(g, 0.065, 0.065, 0.05, '#3A3A40', a, y + 0.065, s * 0.12, 14); w.rotation.x = Math.PI / 2; const c = cyl(g, 0.03, 0.03, 0.056, '#E8ECEF', a, y + 0.065, s * 0.12, 10); c.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) { ball(g, 0.024, '#FFF3B8', 0.25, y + 0.11, s * 0.08, 8); ball(g, 0.02, '#E8483C', -0.25, y + 0.11, s * 0.08, 8); }
}
function gear(col, R, t = 0.06, teeth = 10) {
  const g = new THREE.Group(), b = mk(new THREE.CylinderGeometry(R, R, t, 26), T(col)); b.rotation.x = Math.PI / 2; g.add(b);
  for (let i = 0; i < teeth; i++) { const a = (i * Math.PI * 2) / teeth, o = mk(new THREE.BoxGeometry(R * 0.3, R * 0.3, t), T(col), Math.cos(a) * R * 1.08, Math.sin(a) * R * 1.08, 0); o.rotation.z = a; g.add(o); }
  const h = mk(new THREE.CylinderGeometry(R * 0.3, R * 0.3, t + 0.02, 16), T(CR)); h.rotation.x = Math.PI / 2; g.add(h);
  return g;
}
const sailTri = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); };
function hull(g, len, w, h, col, y) { // 앞이 +x인 배 몸통
  const s = new THREE.Shape(); s.moveTo(-len / 2, -w / 2); s.lineTo(len * 0.2, -w / 2); s.quadraticCurveTo(len * 0.42, -w * 0.4, len / 2, 0); s.quadraticCurveTo(len * 0.42, w * 0.4, len * 0.2, w / 2); s.lineTo(-len / 2, w / 2); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.62 + 0.38 * (p.getZ(i) / h); p.setX(i, p.getX(i) * (0.8 + 0.2 * (p.getZ(i) / h))); p.setY(i, p.getY(i) * k); }
  geo.computeVertexNormals();
  const o = mk(geo, T(col), 0, y, 0); o.rotation.x = -Math.PI / 2; g.add(o); return o;
}

const MAKE = {
  // ---------- 목수 ----------
  h_j_horse: (g) => { // 흔들목마 (머리가 +x)
    for (const s of [-1, 1]) { const r = ring(g, 0.62, 0.028, WD, 0, 0.66, s * 0.15, 1.35, 18); r.rotation.z = -Math.PI / 2 - 0.675; for (const x of [-0.17, 0.17]) { const l = cyl(g, 0.032, 0.028, 0.32, WL, x, 0.22, s * 0.12, 8); l.rotation.z = x > 0 ? 0.16 : -0.16; } }
    const b = mk(new THREE.CapsuleGeometry(0.14, 0.32, 5, 14), T(WL), 0, 0.46, 0); b.rotation.z = Math.PI / 2; g.add(b);
    const n = cyl(g, 0.075, 0.11, 0.3, WL, 0.27, 0.62, 0, 12); n.rotation.z = -0.5;
    const h = mk(new THREE.CapsuleGeometry(0.075, 0.13, 4, 12), T(WL), 0.4, 0.75, 0); h.rotation.z = 1.05; g.add(h);
    for (const s of [-1, 1]) { cone(g, 0.03, 0.08, WL, 0.33, 0.86, s * 0.045, 8); ball(g, 0.018, '#4A352A', 0.4, 0.79, s * 0.068, 8); }
    for (let i = 0; i < 6; i++) ball(g, 0.05, WD, 0.29 - i * 0.034, 0.85 - i * 0.062, 0, 8);
    for (let i = 0; i < 4; i++) ball(g, 0.045 - i * 0.004, WD, -0.31 - i * 0.025, 0.5 - i * 0.065, 0, 8);
    box(g, 0.2, 0.04, 0.25, '#E8604C', -0.02, 0.6, 0); box(g, 0.05, 0.1, 0.22, '#E8604C', -0.12, 0.64, 0);
    const bar = cyl(g, 0.018, 0.018, 0.34, WD, 0.24, 0.68, 0, 8); bar.rotation.x = Math.PI / 2;
  },
  h_j_train: (g) => { // 나무 기차: 기관차와 짐칸 둘 (폭 2칸)
    box(g, 1.86, 0.04, 0.5, W, 0, 0.32, 0); for (const x of [-0.8, 0.8]) for (const z of [-0.18, 0.18]) cyl(g, 0.03, 0.03, 0.3, WD, x, 0.15, z, 8);
    for (const z of [-0.1, 0.1]) box(g, 1.76, 0.015, 0.02, WD, 0, 0.348, z);
    const wheels = (x) => { for (const a of [-0.13, 0.13]) for (const s of [-1, 1]) { const w = cyl(g, 0.06, 0.06, 0.035, '#E8604C', x + a, 0.415, s * 0.115, 14); w.rotation.x = Math.PI / 2; } };
    for (const x of [0.55, 0, -0.55]) { box(g, 0.42, 0.05, 0.2, WL, x, 0.45, 0); wheels(x); }
    const b = cyl(g, 0.09, 0.09, 0.26, '#5FA9E0', 0.61, 0.56, 0, 16); b.rotation.z = Math.PI / 2; box(g, 0.14, 0.22, 0.2, '#5FA9E0', 0.42, 0.585, 0); box(g, 0.18, 0.03, 0.24, '#F6D55C', 0.42, 0.71, 0); cyl(g, 0.04, 0.028, 0.1, '#F6D55C', 0.68, 0.68, 0, 12); ball(g, 0.03, CR, 0.74, 0.56, 0, 8);
    for (const x of [0.275, -0.275]) box(g, 0.14, 0.02, 0.03, WD, x, 0.44, 0);
    box(g, 0.15, 0.15, 0.15, '#6DBE5A', 0.09, 0.55, 0); box(g, 0.13, 0.13, 0.13, '#F6D55C', -0.08, 0.54, 0); const p = cone(g, 0.09, 0.13, '#E8604C', 0.09, 0.69, 0, 4); p.rotation.y = Math.PI / 4;
    for (const [x, z] of [[-0.62, -0.04], [-0.5, 0.05], [-0.56, 0.02]]) { const l = cyl(g, 0.045, 0.045, 0.26, W, x, x === -0.56 ? 0.58 : 0.515, z, 10); l.rotation.x = Math.PI / 2; }
  },
  h_j_harp: (g) => { // 다윗의 수금 (장인)
    stand(g, '#F3E2B8');
    box(g, 0.34, 0.12, 0.13, WD, 0, TOP + 0.07, 0); box(g, 0.38, 0.03, 0.16, GOLD, 0, TOP + 0.015, 0);
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([[s * 0.13, 0.12, 0], [s * 0.24, 0.26, 0], [s * 0.21, 0.44, 0], [s * 0.15, 0.56, 0], [s * 0.21, 0.66, 0]].map(([x, y, z]) => new THREE.Vector3(x, TOP + y, z)));
      g.add(mk(new THREE.TubeGeometry(c, 22, 0.03, 9), T(W))); ball(g, 0.042, GOLD, s * 0.21, TOP + 0.67, 0, 10); ball(g, 0.034, GOLD, s * 0.14, TOP + 0.13, 0, 8);
    }
    const y = cyl(g, 0.022, 0.022, 0.4, WD, 0, TOP + 0.55, 0, 10); y.rotation.z = Math.PI / 2;
    for (let i = 0; i < 7; i++) cyl(g, 0.0055, 0.0055, 0.42, '#FFF3C4', -0.105 + i * 0.035, TOP + 0.34, 0.01, 5);
  },
  // ---------- 전기 기술자 ----------
  h_j_star: (g, a, glow) => { // 별빛 전등
    cyl(g, 0.24, 0.27, 0.06, '#30477F', 0, 0.03, 0, 22); cyl(g, 0.025, 0.025, 0.95, '#E8ECEF', 0, 0.52, 0, 10); ball(g, 0.05, GOLD, 0, 1.0, 0, 10);
    const s = free(new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.27, 0.13), { depth: 0.09, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), glow('#FFE9A8')));
    s.position.set(0, 1.27, -0.045); g.add(s); a.lamp = s;
    for (const [x, y] of [[0.34, 1.5], [-0.36, 1.12]]) { const t = mk(new THREE.ExtrudeGeometry(starShape(0.075, 0.034), { depth: 0.03, bevelEnabled: false }), T(GOLD), x, y, -0.015); g.add(t); }
  },
  y_j_string: (g, a, glow) => { // 반짝이 줄 전구 (폭 2칸)
    for (const s of [-1, 1]) { cyl(g, 0.045, 0.055, 1.75, W, s * 0.84, 0.88, 0, 10); cyl(g, 0.16, 0.19, 0.12, '#B9C0C6', s * 0.84, 0.06, 0, 14); ball(g, 0.07, GOLD, s * 0.84, 1.79, 0, 10); }
    const P = [];
    for (const [y0, sag, n] of [[1.7, 0.34, 9], [1.36, 0.3, 8]]) {
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.84, y0, 0), new THREE.Vector3(0, y0 - sag * 2, 0), new THREE.Vector3(0.84, y0, 0));
      g.add(mk(new THREE.TubeGeometry(c, 20, 0.011, 5), T('#4A5A4E')));
      for (let i = 0; i < n; i++) { const p = c.getPoint((i + 0.7) / (n + 0.4)); P.push([p.x, p.y - 0.075, p.z]); cyl(g, 0.02, 0.02, 0.035, '#4A5A4E', p.x, p.y - 0.022, p.z, 7); }
    }
    const m = bulbs(P, 0.05, glow('#FFE3A0')); g.add(m); a.lamp = m;
  },
  h_j_menorah: (g, a, glow) => { // 일곱 등잔 등대 (장인)
    cyl(g, 0.2, 0.27, 0.07, GOLD, 0, 0.035, 0, 24); cyl(g, 0.13, 0.17, 0.05, GOLD, 0, 0.095, 0, 20); cyl(g, 0.03, 0.036, 0.88, GOLD, 0, 0.54, 0, 12);
    const P = [[0, 1.05, 0]], bowl = (x) => { cyl(g, 0.05, 0.025, 0.05, GOLD, x, 0.99, 0, 12); };
    bowl(0);
    for (const r of [0.13, 0.26, 0.39]) { const t = ring(g, r, 0.021, GOLD, 0, 0.96, 0, Math.PI, 26); t.rotation.z = Math.PI; for (const s of [-1, 1]) { bowl(s * r); P.push([s * r, 1.05, 0]); } }
    for (const y of [0.3, 0.57, 0.7, 0.83]) ball(g, 0.05, '#F6D27A', 0, y, 0, 10);
    const m = bulbs(P, 0.032, glow('#FFD98A'), true); g.add(m); a.lamp = m;
  },
  // ---------- 자동차 정비사 ----------
  h_j_car: (g) => { stand(g, '#DCEBFA'); const c = new THREE.Group(); toyCar(c, '#E8483C'); c.position.y = TOP; c.rotation.y = -0.45; c.scale.setScalar(1.15); g.add(c); },
  h_j_gear: (g, a) => { // 톱니바퀴 장식
    box(g, 0.7, 0.07, 0.34, WD, 0, 0.035, 0); box(g, 0.66, 0.98, 0.05, W, 0, 0.55, -0.1); box(g, 0.56, 0.88, 0.052, '#F3E9D2', 0, 0.55, -0.097);
    const s = free(new THREE.Group()), hold = new THREE.Group();
    // 도는 축(y)을 앞으로 눕혀 톱니가 앞을 보고 돌게 한다
    const g1 = gear('#5FA9E0', 0.19); g1.rotation.x = -Math.PI / 2; s.add(g1); s.traverse((o) => { o.userData.noMerge = true; });
    hold.position.set(-0.04, 0.64, 0); hold.rotation.x = Math.PI / 2; hold.add(s); g.add(hold); a.spin = s;
    const g2 = gear('#F2A93C', 0.12, 0.06, 8); g2.position.set(0.19, 0.38, 0); g.add(g2); const g3 = gear('#6DBE5A', 0.09, 0.06, 7); g3.position.set(-0.16, 0.32, 0); g.add(g3);
    for (const [x, y] of [[-0.27, 0.97], [0.27, 0.97], [-0.27, 0.14], [0.27, 0.14]]) ball(g, 0.024, '#B9C0C6', x, y, -0.065, 8);
  },
  h_j_show: (g, a) => { // 돌아가는 자동차 전시대 (장인)
    cyl(g, 0.42, 0.45, 0.12, '#30477F', 0, 0.06, 0, 30); cyl(g, 0.38, 0.38, 0.3, '#3E5C9E', 0, 0.26, 0, 30); ring(g, 0.4, 0.02, GOLD, 0, 0.41, 0).rotation.x = Math.PI / 2;
    const s = free(new THREE.Group()); cyl(s, 0.38, 0.38, 0.05, '#E8ECEF', 0, 0, 0, 30); const c = new THREE.Group(); toyCar(c, '#F2C230', true, 0.025); c.scale.setScalar(1.25); s.add(c);
    s.traverse((o) => { o.userData.noMerge = true; }); s.position.y = 0.44; g.add(s); a.spin = s;
    for (let i = 0; i < 8; i++) ball(g, 0.026, '#FFE9A8', Math.cos(i * 0.785) * 0.385, 0.26, Math.sin(i * 0.785) * 0.385, 8);
  },
  // ---------- 길 닦는 사람 ----------
  y_j_stone: (g) => { // 마당 돌길 (폭 1칸, 길이 2칸. 밟고 지나간다)
    [[-0.17, -0.74, 0.25, 0], [0.2, -0.48, 0.22, 1], [-0.15, -0.16, 0.26, 2], [0.21, 0.12, 0.22, 0], [-0.17, 0.4, 0.25, 1], [0.17, 0.72, 0.24, 2]].forEach(([x, z, r, c], i) => {
      const o = cyl(g, r, r * 1.04, 0.05, ['#CFC8BC', '#BDB6AA', '#DAD3C6'][c], x, 0.03, z, 9); o.scale.set(1, 1, 0.82); o.rotation.y = i * 0.9; o.castShadow = false;
    });
    for (const [x, z] of [[0.36, -0.82], [-0.38, -0.44], [0.4, 0.42], [-0.38, 0.12]]) { ball(g, 0.045, '#7CC465', x, 0.03, z, 7); ball(g, 0.028, '#FFFFFF', x + 0.03, 0.075, z, 6); }
  },
  y_j_wall: (g) => { // 벽돌 꽃담 (폭 2칸)
    for (let r = 0; r < 4; r++) for (let i = 0; i < (r % 2 ? 5 : 4); i++) { const w = 0.42, x = r % 2 ? -0.86 + i * 0.43 : -0.645 + i * 0.43, edge = r % 2 && (i === 0 || i === 4); box(g, edge ? w / 2 : w, 0.13, 0.26, ['#D0785A', '#C46A4E', '#DB8A6C'][(i * 2 + r) % 3], edge ? (i ? 0.755 : -0.755) : x, 0.075 + r * 0.145, 0); }
    box(g, 1.8, 0.07, 0.36, '#E9DFCF', 0, 0.615, 0); box(g, 1.7, 0.14, 0.28, '#A9754F', 0, 0.71, 0); box(g, 1.6, 0.03, 0.2, '#6B4A35', 0, 0.78, 0);
    for (let i = 0; i < 9; i++) { const x = -0.72 + i * 0.18; ball(g, 0.075, '#6DBE5A', x, 0.82, (i % 2 ? 0.05 : -0.04), 8); ball(g, 0.055, ['#F28BA8', '#F6D55C', '#FFFFFF', '#E8604C'][i % 4], x, 0.905, (i % 2 ? 0.06 : -0.03), 8); }
  },
  y_j_gate: (g) => { // 돌 아치문 (장인, 폭 2칸)
    const C = ['#CFC8BC', '#BDB6AA', '#DAD3C6'];
    for (const s of [-1, 1]) { box(g, 0.44, 0.12, 0.5, '#A8A196', s * 0.74, 0.06, 0); for (let r = 0; r < 5; r++) for (const k of [0, 1]) box(g, r % 2 ? 0.17 + k * 0.05 : 0.22 - k * 0.05, 0.215, 0.4, C[(r + k) % 3], s * 0.74 + (k ? 0.1 : -0.1), 0.235 + r * 0.225, 0); }
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) * (Math.PI / 9), o = box(g, 0.32, 0.27, 0.42, i === 4 ? GOLD : C[i % 3], Math.cos(a) * 0.68, 1.24 + Math.sin(a) * 0.62, 0); o.rotation.z = a; }
    for (const [x, y] of [[-0.93, 1.25], [-0.88, 1.05], [-0.8, 1.45], [0.9, 0.85], [0.95, 1.05], [-0.95, 0.85]]) { ball(g, 0.085, '#6DBE5A', x, y, 0.16, 8); ball(g, 0.04, '#F28BA8', x + 0.03, y + 0.03, 0.23, 7); }
  },
  // ---------- 배 만드는 사람 ----------
  h_j_boat: (g) => { // 모형 돛단배
    stand(g, '#CFE9F6'); const b = new THREE.Group();
    hull(b, 0.56, 0.2, 0.11, W, 0.05); box(b, 0.3, 0.012, 0.13, WL, -0.05, 0.165, 0); box(b, 0.05, 0.05, 0.26, WD, -0.12, 0.025, 0); box(b, 0.05, 0.05, 0.26, WD, 0.12, 0.025, 0);
    cyl(b, 0.012, 0.014, 0.5, WD, 0, 0.4, 0, 8); const m = mk(sailTri(-0.22, 0.4), T('#FFFDF7'), -0.02, 0.22, -0.006), f = mk(sailTri(0.18, 0.32), T('#F6B8A0'), 0.025, 0.22, -0.006); b.add(m, f);
    box(b, 0.1, 0.05, 0.006, '#E8483C', 0.05, 0.63, 0); b.position.y = TOP; b.rotation.y = 0.35; g.add(b);
  },
  h_j_bottle: (g) => { // 병 속의 배
    stand(g, '#F3E2B8'); const b = new THREE.Group();
    for (const x of [-0.16, 0.14]) box(b, 0.05, 0.09, 0.24, WD, x, 0.045, 0);
    const sea = mk(new THREE.SphereGeometry(0.155, 18, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), T('#5FB7E0'), -0.02, 0.21, 0); sea.scale.set(1.5, 1, 1); b.add(sea);
    const top = cyl(b, 0.118, 0.118, 0.008, '#8FD3EF', -0.02, 0.152, 0, 22); top.scale.set(1.5, 1, 1);
    const s = new THREE.Group(); hull(s, 0.2, 0.075, 0.045, '#A9623F', 0); for (const [x, h] of [[-0.035, 0.11], [0.035, 0.125]]) { cyl(s, 0.004, 0.004, h + 0.03, WD, x, 0.045 + h / 2, 0, 6); box(s, 0.006, h * 0.62, 0.075, CR, x + 0.008, 0.06 + h * 0.45, 0); } s.position.set(-0.02, 0.152, 0); b.add(s);
    const gl = new THREE.MeshPhongMaterial({ color: '#DDF3FA', transparent: true, opacity: 0.28, shininess: 90, depthWrite: false });
    const c = free(new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.2, 8, 22), gl)); c.position.set(-0.02, 0.21, 0); c.rotation.z = Math.PI / 2; b.add(c);
    const n = free(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.13, 16, 1, true), gl)); n.position.set(0.3, 0.21, 0); n.rotation.z = -Math.PI / 2; b.add(n); const k = cyl(b, 0.045, 0.045, 0.07, '#C99862', 0.38, 0.21, 0, 12); k.rotation.z = Math.PI / 2;
    b.position.y = TOP; b.position.x = -0.03; g.add(b);
  },
  h_j_ark: (g) => { // 노아의 방주 모형 (장인, 폭 2칸)
    box(g, 1.7, 0.05, 0.62, W, 0, 0.34, 0); for (const x of [-0.72, 0.72]) for (const z of [-0.22, 0.22]) cyl(g, 0.035, 0.03, 0.32, WD, x, 0.16, z, 8); box(g, 1.6, 0.02, 0.54, '#8FD3EF', 0, 0.37, 0);
    const b = new THREE.Group(); const h0 = hull(b, 1.26, 0.42, 0.2, '#A9623F', 0); h0.scale.x = 1; for (const y of [0.07, 0.14]) box(b, 0.86, 0.014, 0.4, WD, -0.09, y, 0);
    box(b, 0.8, 0.2, 0.3, WL, -0.06, 0.3, 0); for (const s of [-1, 1]) { const r = box(b, 0.9, 0.025, 0.23, '#8B5E3C', -0.06, 0.455, s * 0.095); r.rotation.x = s * 0.55; } box(b, 0.9, 0.03, 0.04, WD, -0.06, 0.515, 0);
    for (let i = 0; i < 4; i++) box(b, 0.09, 0.08, 0.31, '#5A3D2B', -0.33 + i * 0.18, 0.32, 0); b.position.y = 0.38; g.add(b);
    const gir = (x, z) => { cyl(g, 0.018, 0.024, 0.2, '#F2C25A', x, 0.76, z, 8); ball(g, 0.036, '#F2C25A', x + 0.02, 0.87, z, 8); for (const y of [0.72, 0.79]) ball(g, 0.01, '#A9623F', x + 0.018, y, z + 0.012, 5); }; gir(0.4, -0.05); gir(0.47, 0.06);
    ball(g, 0.055, '#B9C0C6', -0.58, 0.63, 0.02, 10); ball(g, 0.036, '#B9C0C6', -0.63, 0.65, 0.02, 8); ball(g, 0.03, '#FFFFFF', -0.06, 0.935, 0, 8); ball(g, 0.018, '#FFFFFF', -0.03, 0.96, 0, 7); cone(g, 0.008, 0.02, '#F2A93C', -0.008, 0.96, 0, 5).rotation.z = -Math.PI / 2;
  },
  // ---------- 제빵사 ----------
  h_j_cake: (g) => { // 딸기 케이크
    stand(g, '#FBE3EA'); cyl(g, 0.24, 0.26, 0.02, '#FFFFFF', 0, TOP + 0.01, 0, 26); cyl(g, 0.2, 0.2, 0.09, '#F2D9A8', 0, TOP + 0.065, 0, 26); cyl(g, 0.203, 0.203, 0.025, '#F28BA8', 0, TOP + 0.12, 0, 26); cyl(g, 0.2, 0.2, 0.07, '#F2D9A8', 0, TOP + 0.165, 0, 26); cyl(g, 0.21, 0.205, 0.05, '#FFFDF7', 0, TOP + 0.22, 0, 26);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; ball(g, 0.035, '#FFFFFF', Math.cos(a) * 0.165, TOP + 0.255, Math.sin(a) * 0.165, 9); const s = cone(g, 0.032, 0.06, '#E8394B', Math.cos(a) * 0.165, TOP + 0.3, Math.sin(a) * 0.165, 10); s.rotation.y = a; }
    const b = cone(g, 0.055, 0.1, '#E8394B', 0, TOP + 0.3, 0, 12); b.castShadow = true; ball(g, 0.022, '#6DBE5A', 0, TOP + 0.25, 0.05, 7);
  },
  h_j_bread: (g) => { // 빵 바구니
    stand(g, '#F3E2B8'); cyl(g, 0.24, 0.18, 0.14, '#C99862', 0, TOP + 0.07, 0, 18); ring(g, 0.24, 0.02, '#A9754F', 0, TOP + 0.14, 0).rotation.x = Math.PI / 2; cyl(g, 0.21, 0.21, 0.02, '#FFFDF7', 0, TOP + 0.13, 0, 18);
    for (const [x, z, t, k] of [[-0.11, -0.04, 0.35, 0], [-0.02, -0.07, 0.1, 1], [0.07, -0.05, -0.22, 0]]) { const b = mk(new THREE.CapsuleGeometry(0.035, 0.36, 5, 10), T(k ? '#D9A05B' : '#C98A45'), x, TOP + 0.3, z); b.rotation.z = t; g.add(b); for (let i = -1; i < 3; i++) { const c = box(g, 0.05, 0.012, 0.01, '#F2D9A8', x - Math.sin(t) * (0.05 + i * 0.075), TOP + 0.3 + Math.cos(t) * (0.05 + i * 0.075), z + 0.034); c.rotation.z = 0.5 + t; } }
    for (const [x, z] of [[-0.12, 0.1], [0.02, 0.13], [0.14, 0.07]]) { const r = ball(g, 0.075, '#D9A05B', x, TOP + 0.17, z, 12); r.scale.y = 0.75; ball(g, 0.03, '#F2D9A8', x, TOP + 0.215, z, 8).scale.y = 0.4; }
    const c = ring(g, 0.06, 0.03, '#C98A45', 0.13, TOP + 0.24, -0.02, Math.PI * 1.15, 12); c.rotation.set(0.4, 0.3, 0.2);
  },
  h_j_house: (g) => { // 과자 집 (장인)
    stand(g, '#FFFFFF'); const B = '#C98A4F', I = '#FFFDF7'; const y = TOP;
    cyl(g, 0.31, 0.32, 0.03, I, 0, y + 0.015, 0, 26); box(g, 0.32, 0.22, 0.26, B, 0, y + 0.14, 0);
    const tri = new THREE.Shape(); tri.moveTo(-0.16, 0); tri.lineTo(0.16, 0); tri.lineTo(0, 0.17); tri.closePath(); g.add(mk(new THREE.ExtrudeGeometry(tri, { depth: 0.26, bevelEnabled: false }), T(B), 0, y + 0.25, -0.13));
    for (const s of [-1, 1]) { const r = box(g, 0.27, 0.03, 0.34, I, s * 0.1, y + 0.345, 0); r.rotation.z = -s * 0.815; for (let i = 0; i < 6; i++) { const k = (i % 3) - 1, u = i < 3 ? 0.05 : 0.15; ball(g, 0.024, ['#E8483C', '#6DBE5A', '#F6D55C', '#5FA9E0', '#F28BA8', '#A48BE0'][i], s * (0.018 + u), y + 0.445 - u * 1.06, k * 0.1, 8); } }
    box(g, 0.09, 0.14, 0.02, '#8B5E3C', 0, y + 0.1, 0.135); ball(g, 0.012, GOLD, 0.025, y + 0.1, 0.15, 6); ring(g, 0.05, 0.012, I, 0, y + 0.17, 0.138, Math.PI, 12);
    for (const s of [-1, 1]) { box(g, 0.06, 0.06, 0.02, '#FFE9A8', s * 0.105, y + 0.17, 0.133); const c = ring(g, 0.03, 0.012, '#E8483C', s * 0.21, y + 0.14, 0.18, Math.PI, 10); c.rotation.y = 0.2; cyl(g, 0.012, 0.012, 0.11, '#E8483C', s * 0.21 - 0.03, y + 0.085, 0.18, 7); cyl(g, 0.012, 0.012, 0.1, I, s * 0.21 + 0.03, y + 0.09, 0.18, 7); }
    ball(g, 0.026, '#E8394B', 0, y + 0.3, 0.135, 8); for (let i = 0; i < 7; i++) ball(g, 0.018, I, -0.15 + i * 0.05, y + 0.245, 0.14, 7);
  },
  // ---------- 정유 기술자 ----------
  h_j_lamp: (g, a, glow) => { // 기름 등잔
    stand(g, '#F3D9C4'); const C = '#C66A4A'; const b = ball(g, 0.16, C, 0, TOP + 0.09, 0, 18); b.scale.set(1.15, 0.6, 1); cyl(g, 0.07, 0.09, 0.03, '#A9543A', 0, TOP + 0.185, 0, 16); cyl(g, 0.09, 0.1, 0.025, '#A9543A', 0, TOP + 0.012, 0, 18);
    const s = cyl(g, 0.028, 0.055, 0.15, C, 0.2, TOP + 0.13, 0, 12); s.rotation.z = -1.0; const h = ring(g, 0.07, 0.018, C, -0.19, TOP + 0.11, 0, Math.PI * 1.3, 14); h.rotation.z = Math.PI * 0.85; ball(g, 0.02, '#F2D9A8', 0, TOP + 0.21, 0, 8);
    const m = bulbs([[0.275, TOP + 0.215, 0]], 0.036, glow('#FFD98A'), true); g.add(m); a.lamp = m;
  },
  h_j_drop: (g) => { // 기름 방울 시계: 아래 칸 색기름이 물속을 방울져 올라 위 칸에 모인다
    stand(g, '#DCEBFA'); const y = TOP; for (const v of [0.02, 0.56]) cyl(g, 0.17, 0.17, 0.04, WD, 0, y + v, 0, 22); for (let i = 0; i < 3; i++) cyl(g, 0.014, 0.014, 0.52, W, Math.cos(i * 2.094 + 0.5) * 0.145, y + 0.29, Math.sin(i * 2.094 + 0.5) * 0.145, 8);
    cyl(g, 0.098, 0.098, 0.06, '#F2709A', 0, y + 0.075, 0, 20); cyl(g, 0.098, 0.098, 0.09, '#F2709A', 0, y + 0.48, 0, 20);
    for (const [x, v, z, r] of [[0, 0.4, 0, 0.03], [0.035, 0.33, 0.02, 0.022], [-0.03, 0.27, 0.01, 0.026], [0.02, 0.2, -0.02, 0.022], [-0.02, 0.145, 0.02, 0.028]]) ball(g, r, '#F2709A', x, y + v, z, 10);
    const c = free(new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.49, 24), new THREE.MeshPhongMaterial({ color: '#BFE8F7', transparent: true, opacity: 0.34, shininess: 90, depthWrite: false }))); c.position.y = y + 0.29; g.add(c);
  },
  h_j_five: (g, a, glow) => { // 슬기로운 다섯 등불 (장인)
    box(g, 0.84, 0.06, 0.4, W, 0, 0.47, 0); for (const x of [-0.34, 0.34]) for (const z of [-0.13, 0.13]) cyl(g, 0.03, 0.026, 0.44, WD, x, 0.22, z, 8); box(g, 0.78, 0.014, 0.34, '#F3E2B8', 0, 0.506, 0);
    const P = [];
    [[-0.3, 0.08], [-0.15, -0.06], [0, 0.08], [0.15, -0.06], [0.3, 0.08]].forEach(([x, z], i) => { const c = ['#C66A4A', '#D9884F', '#B85A48', '#D9884F', '#C66A4A'][i], b = ball(g, 0.075, c, x, 0.56, z, 14); b.scale.y = 0.75; cyl(g, 0.03, 0.045, 0.03, c, x, 0.615, z, 12); cyl(g, 0.045, 0.05, 0.02, c, x, 0.52, z, 12); P.push([x, 0.665, z]); });
    const j = cyl(g, 0.055, 0.045, 0.14, '#7E9BB5', 0.3, 0.58, -0.1, 14); j.castShadow = true; cyl(g, 0.03, 0.04, 0.04, '#7E9BB5', 0.3, 0.665, -0.1, 12);
    const m = bulbs(P, 0.03, glow('#FFD98A'), true); g.add(m); a.lamp = m;
  },
};
export const CRAFT_MODEL_IDS = Object.keys(MAKE);
export function buildCraft(id, glow) {
  const g = new THREE.Group(), anim = {};
  (MAKE[id] || MAKE.h_j_car)(g, anim, glow || ((c) => toon(c)));
  return { g, anim };
}
