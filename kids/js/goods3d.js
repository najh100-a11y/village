// 진숲 어린이 마을 — 장터 물건 3D 모양 (2026-12-25에 js/storeisle.js에서 따로 떼었다)
// 가게 진열장(js/storeisle.js), 손님 손에 든 물건, 우리 집에 놓는 꽃과 소품(js/home.js)이 함께 쓴다.
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 12) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const ball = (r, mat, x, y, z, seg = 10) => mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat, x, y, z);
const G = (...kids) => { const g = new THREE.Group(), L = kids.filter(Boolean); if (L.length) g.add(...L); return g; };

// ---------- 진열한 물건 (바닥이 y 0, 너비 0.24쯤) ----------
const basket = (col = '#C99862') => G(cyl(0.13, 0.1, 0.1, toon(col), 0, 0.05, 0, 12));
export const heap = (g, col, r, n = 5, y = 0.12) => { for (let k = 0; k < n; k++) { const a = (k / Math.max(1, n - 1)) * 6.283, d = k === n - 1 ? 0 : 0.065; g.add(ball(r, toon(col), Math.cos(a) * d, y + (k === n - 1 ? 0.05 : 0), Math.sin(a) * d, 8)); } return g; };
const glass = (col, top) => G(cyl(0.075, 0.06, 0.2, toon(col), 0, 0.1, 0, 12), cyl(0.08, 0.08, 0.02, toon('#FFFDF7'), 0, 0.205, 0, 12), (() => { const s = cyl(0.012, 0.012, 0.16, toon('#EF6B6B'), 0.02, 0.27, 0, 6); s.rotation.z = -0.25; return s; })(), ball(0.035, toon(top), -0.045, 0.23, 0.02, 8));
const bouquet = (col, wrap, n = 5) => { const g = G(mk(new THREE.ConeGeometry(0.1, 0.22, 10, 1, true), toon(wrap, { side: THREE.DoubleSide }), 0, 0.11, 0)); g.children[0].rotation.x = Math.PI; for (let k = 0; k < n; k++) { const a = (k / (n - 1)) * 6.283, d = k === n - 1 ? 0 : 0.06; g.add(ball(0.045, toon(col), Math.cos(a) * d, 0.25 + (k === n - 1 ? 0.03 : 0), Math.sin(a) * d, 8)); } g.add(ball(0.07, toon('#6DBE5A'), 0, 0.19, 0, 8)); return g; };
const GOOD_MODEL = {
  g_tomato: () => heap(G(box(0.26, 0.08, 0.2, toon('#D9B27A'), 0, 0.04, 0)), '#E8483C', 0.055),
  g_potato: () => heap(G(cyl(0.12, 0.11, 0.12, toon('#E9DDC6'), 0, 0.06, 0, 10)), '#C9A06E', 0.055, 4, 0.13),
  g_strawb: () => heap(basket('#F6E3B8'), '#E8394B', 0.05, 6),
  g_melon: () => G(ball(0.14, toon('#3E8E4A'), 0, 0.14, 0, 14), ...[0, 1, 2].map((k) => { const t = mk(new THREE.TorusGeometry(0.139, 0.012, 5, 18), toon('#256B34'), 0, 0.14, 0); t.rotation.y = (k * Math.PI) / 3; return t; })),
  j_tomato: () => glass('#E8604C', '#E8483C'), j_carrot: () => glass('#F49A4C', '#F49A4C'), j_strawb: () => glass('#F28BA8', '#E8394B'), j_melon: () => glass('#F2705C', '#3E8E4A'),
  s_potato: () => { const g = G(box(0.14, 0.14, 0.08, toon('#EF6B6B'), 0, 0.07, 0)); for (let k = 0; k < 6; k++) g.add(box(0.018, 0.14, 0.018, toon('#F6D55C'), -0.05 + k * 0.02, 0.17 + (k % 3) * 0.012, (k % 2) * 0.02 - 0.01)); return g; },
  s_corn: () => { const c = mk(new THREE.CapsuleGeometry(0.05, 0.14, 4, 10), toon('#F6C945'), 0, 0.2, 0); return G(c, cyl(0.012, 0.012, 0.12, toon('#C99862'), 0, 0.06, 0, 6), cyl(0.07, 0.07, 0.012, toon('#FFFDF7'), 0, 0.006, 0, 12)); },
  s_rice: () => G(cyl(0.13, 0.12, 0.02, toon('#FFFDF7'), 0, 0.01, 0, 14), ball(0.05, toon('#F6BFD0'), -0.05, 0.06, 0.03, 9), ball(0.05, toon('#FFFFFF'), 0.055, 0.06, 0.03, 9), ball(0.05, toon('#BFE0A6'), 0, 0.06, -0.05, 9), ball(0.045, toon('#F6D55C'), 0, 0.13, 0, 9)),
  s_pumpkin: () => G(cyl(0.13, 0.12, 0.02, toon('#FFFDF7'), 0, 0.01, 0, 14), cyl(0.1, 0.1, 0.03, toon('#F2A93C'), 0, 0.035, 0, 14), cyl(0.09, 0.09, 0.03, toon('#E8903A'), 0.01, 0.065, 0, 14)),
  f_rose: () => bouquet('#D7263D', '#FBE3EA'), f_tulip: () => bouquet('#F2709A', '#CFE9F6'),
  f_sun: () => { const g = G(cyl(0.08, 0.06, 0.12, toon('#C66A4A'), 0, 0.06, 0, 12), cyl(0.012, 0.012, 0.14, toon('#6DBE5A'), 0, 0.18, 0, 6)); const f = G(); for (let k = 0; k < 8; k++) f.add(ball(0.035, toon('#FFD23F'), Math.cos(k * 0.785) * 0.07, Math.sin(k * 0.785) * 0.07, 0, 6)); f.add(ball(0.05, toon('#8A5A3B'), 0, 0, 0.01, 8)); f.position.set(0, 0.28, 0.02); g.add(f); return g; },
  f_cosmos: () => { const g = heap(basket('#D9A873'), '#F59AC0', 0.05, 6, 0.14); g.add(mk(new THREE.TorusGeometry(0.12, 0.012, 5, 14, Math.PI), toon('#B07F4E'), 0, 0.1, 0)); return g; },
  c_lav: () => { const p = ball(0.09, toon('#A48BE0'), 0, 0.08, 0, 10); p.scale.set(1, 0.95, 0.8); return G(p, cyl(0.03, 0.055, 0.06, toon('#A48BE0'), 0, 0.19, 0, 8), cyl(0.04, 0.04, 0.018, toon('#F2C94C'), 0, 0.165, 0, 8)); },
  c_card: () => { const c = box(0.2, 0.15, 0.012, toon('#FFFDF7'), 0, 0.09, 0); c.rotation.x = -0.25; return G(c, ball(0.03, toon('#F6D55C'), 0, 0.1, 0.03, 8), ...[0, 1, 2, 3, 4].map((k) => ball(0.02, toon('#F6A2C4'), Math.cos(k * 1.257) * 0.045, 0.1 + Math.sin(k * 1.257) * 0.045, 0.028, 6))); },
  c_basket: () => G(cyl(0.12, 0.09, 0.12, toon('#E2B64A'), 0, 0.06, 0, 14), cyl(0.125, 0.125, 0.025, toon('#C9962E'), 0, 0.12, 0, 14), mk(new THREE.TorusGeometry(0.11, 0.013, 5, 14, Math.PI), toon('#C9962E'), 0, 0.12, 0)),
  c_wreath: () => { const g = G(); for (let k = 0; k < 9; k++) g.add(ball(0.038, toon(k % 3 ? '#7EA6F2' : '#B9C9F8'), Math.cos(k * 0.698) * 0.085, 0.13 + Math.sin(k * 0.698) * 0.085, 0, 7)); g.add(ball(0.03, toon('#EF6B6B'), 0, 0.045, 0.03, 7)); return g; },
};
export const goodModel = (id) => (GOOD_MODEL[id] || GOOD_MODEL.g_tomato)();

// 우리 집에 놓는 모양: 하얀 천을 덮은 작은 나무 받침 위에 물건을 크게 올린다 (id는 h_를 뗀 물건 이름)
const VASE = { f_rose: '#BFE3F2', f_tulip: '#FBE3A0' };
export function homeGood(id) {
  const g = new THREE.Group(), W = toon('#B07F4E'), D = toon('#8B5E3C');
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) g.add(cyl(0.035, 0.03, 0.44, D, x, 0.22, z, 8));
  g.add(cyl(0.33, 0.33, 0.05, W, 0, 0.465, 0, 20), cyl(0.27, 0.27, 0.014, toon('#FFFDF7'), 0, 0.497, 0, 20));
  const m = goodModel(id);
  if (VASE[id]) { // 꽃다발은 꽃병에 꽂는다
    const v = cyl(0.13, 0.1, 0.24, toon(VASE[id]), 0, 0.62, 0, 16), r = mk(new THREE.TorusGeometry(0.13, 0.014, 6, 18), toon('#FFFDF7'), 0, 0.74, 0);
    r.rotation.x = Math.PI / 2; g.add(v, r);
    m.position.y = 0.56; m.scale.setScalar(1.75);
  } else { m.position.y = 0.504; m.scale.setScalar(2); }
  g.add(m);
  return g;
}
