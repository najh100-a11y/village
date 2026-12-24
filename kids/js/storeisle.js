// 진숲 어린이 마을 — 진숲 장터 섬과 아이들 가게 3D (2026-12-25)
// 북쪽 먼바다의 네모난 섬. 가운데 길 양쪽으로 터가 네 줄 있고, 처음에는 모두 빈터다. 아이가 투자해 차린 가게만 선다 (update).
// 가게는 지붕 없는 장터 가게라 길에서 안이 들여다보인다. 벽지, 바닥, 차양, 가구, 진열한 물건이 서버 값 그대로 보인다.
// 단계가 오르면 넓어지고, 옆벽과 창, 깃발 줄, 등이 붙는다.
import * as THREE from './three.module.min.js';
import { Avatar, toon } from './avatar.js';
import { randomAvatar } from './face.js';
import { mergeStatic } from './merge.js';
import { outToon } from './outisles.js';
import { makeTree } from './isles.js';
import { MK, mkW, CELL, LOTS, ROW_Z, LOT_HW, LOT_D, STREET, OFFICE, WARE, GRID, KINDS, GOODS, FIXTURES, WALLS, FLOORS, CLOTHS, fixSize, storeName } from './store-data.js';

const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z, sz = 1) => mk(new THREE.BoxGeometry(w, h, d, 1, 1, sz), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 12) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const ball = (r, mat, x, y, z, seg = 10) => mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat, x, y, z);
const G = (...kids) => { const g = new THREE.Group(), L = kids.filter(Boolean); if (L.length) g.add(...L); return g; };
const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };

// ---------- 벽지와 바닥 무늬 ----------
const texCache = new Map();
function patTex(key, draw, S = 128) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = S;
  draw(c.getContext('2d'), S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}
const petal = (x, cx, cy, r, col, mid) => { x.fillStyle = col; for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.75, 0, 7); x.fill(); } x.fillStyle = mid; x.beginPath(); x.arc(cx, cy, r * 0.6, 0, 7); x.fill(); };
const WALL_DRAW = [
  null,
  (x, S) => { x.strokeStyle = '#B98855'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo((i * S) / 4, 0); x.lineTo((i * S) / 4, S); x.stroke(); } x.fillStyle = 'rgba(120,80,40,.35)'; for (const [a, b] of [[18, 30], [50, 90], [84, 44], [112, 104]]) { x.beginPath(); x.ellipse(a, b, 3, 8, 0, 0, 7); x.fill(); } },
  (x, S) => { x.fillStyle = '#EAF6FB'; for (let i = 0; i < 4; i++) x.fillRect((i * S) / 4, 0, S / 8, S); },
  (x, S) => { x.fillStyle = '#FFFFFF'; for (const [a, b] of [[32, 32], [96, 96]]) { x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); } x.fillStyle = '#F28BA8'; for (const [a, b] of [[96, 32], [32, 96]]) { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); } },
  (x, S) => { x.fillStyle = '#8CC46F'; for (const [a, b, r] of [[30, 36, 0.6], [94, 30, -0.6], [62, 88, 0.2], [112, 100, 1.1], [12, 104, -1]]) { x.beginPath(); x.ellipse(a, b, 7, 14, r, 0, 7); x.fill(); } },
  (x, S) => { x.fillStyle = '#B4634A'; x.fillRect(0, 0, S, S); x.fillStyle = '#CF7D62'; for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) x.fillRect(c * 64 + (r % 2 ? 32 : 0) + 3, r * 32 + 3, 58, 26); },
  (x, S) => { x.fillStyle = '#FBE38A'; for (const [a, b, r] of [[24, 28, 6], [88, 18, 4], [60, 66, 7], [108, 84, 5], [20, 104, 4], [78, 112, 3]]) { x.beginPath(); for (let k = 0; k < 10; k++) { const q = (k * Math.PI) / 5 - Math.PI / 2, m = k % 2 ? r * 0.45 : r; x.lineTo(a + Math.cos(q) * m, b + Math.sin(q) * m); } x.closePath(); x.fill(); } },
  (x, S) => { petal(x, 34, 34, 9, '#FFFFFF', '#F49A4C'); petal(x, 98, 96, 9, '#F6A2C4', '#FFFDF7'); petal(x, 100, 30, 5, '#8FC7E8', '#FFFDF7'); petal(x, 30, 98, 5, '#A48BE0', '#FFFDF7'); },
];
const FLOOR_DRAW = [
  (x, S) => { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#BE8C57' : '#CDA06C'; x.fillRect(0, i * 32, S, 32); x.fillStyle = 'rgba(80,50,20,.35)'; x.fillRect(0, i * 32, S, 2); x.fillRect((i * 47) % 128, i * 32, 2, 32); } },
  (x, S) => { x.fillStyle = '#B7B1A4'; x.fillRect(0, 0, S, S); x.fillStyle = '#CFCABD'; for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) x.fillRect(c * 64 + 2, r * 64 + 2, 60, 60); },
  (x, S) => { x.fillStyle = '#5B6470'; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); },
  (x, S) => { x.fillStyle = '#FBE3EA'; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); x.strokeStyle = '#E79DB4'; x.lineWidth = 2; x.strokeRect(0, 0, 64, 64); x.strokeRect(64, 64, 64, 64); },
  (x, S) => { x.fillStyle = '#7CBD52'; for (let i = 0; i < 26; i++) x.fillRect((i * 37) % 128, (i * 61) % 128, 3, 9); petal(x, 40, 84, 4, '#FFFFFF', '#F2C94C'); petal(x, 98, 30, 4, '#F6A2C4', '#F2C94C'); },
  (x, S) => { x.strokeStyle = '#C9E6F6'; x.lineWidth = 5; for (let r = 0; r < 4; r++) { x.beginPath(); for (let a = 0; a <= S; a += 8) x.lineTo(a, r * 32 + 16 + Math.sin((a / S) * 12.56 + r) * 6); x.stroke(); } },
  (x, S) => { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#7A4E2D' : '#8F6240'; x.fillRect(i * 32, 0, 32, S); x.fillStyle = 'rgba(30,15,5,.4)'; x.fillRect(i * 32, 0, 2, S); x.fillRect(i * 32, (i * 53) % 128, 32, 2); } },
  (x, S) => { const C = ['#EF6B6B', '#F49A4C', '#F2C94C', '#6DBE5A', '#4FA9DE', '#A48BE0', '#FFFDF7']; for (let i = 0; i < 34; i++) { x.fillStyle = C[i % 7]; x.beginPath(); x.ellipse((i * 43) % 128, (i * 29) % 128, 9, 7, i, 0, 7); x.fill(); } },
];
const patMat = (kind, i, rx, ry) => {
  const [, base] = (kind === 'w' ? WALLS : FLOORS)[i] || WALLS[0], draw = (kind === 'w' ? WALL_DRAW : FLOOR_DRAW)[i];
  if (!draw) return toon(base);
  const t = patTex(kind + i, (x, S) => { x.fillStyle = base; x.fillRect(0, 0, S, S); draw(x, S); }).clone();
  t.needsUpdate = true;
  t.repeat.set(rx, ry);
  return new THREE.MeshToonMaterial({ map: t, gradientMap: toon('#FFFFFF').gradientMap });
};

// ---------- 진열한 물건 (바닥이 y 0, 너비 0.24쯤) ----------
const basket = (col = '#C99862') => G(cyl(0.13, 0.1, 0.1, toon(col), 0, 0.05, 0, 12));
const heap = (g, col, r, n = 5, y = 0.12) => { for (let k = 0; k < n; k++) { const a = (k / Math.max(1, n - 1)) * 6.283, d = k === n - 1 ? 0 : 0.065; g.add(ball(r, toon(col), Math.cos(a) * d, y + (k === n - 1 ? 0.05 : 0), Math.sin(a) * d, 8)); } return g; };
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

// ---------- 가구 (바닥 가운데가 원점, 앞이 +z) ----------
const WD = '#B07F4E', WL = '#D9A873', DK = '#7A5233', CR = '#FFFDF7';
const FIX_MODEL = {
  sf_counter: () => G(box(1.44, 0.8, 0.56, toon(WL), 0, 0.4, 0), box(1.54, 0.08, 0.66, toon(DK), 0, 0.84, 0), box(1.3, 0.5, 0.04, toon(CR), 0, 0.4, 0.29), box(0.34, 0.22, 0.28, toon('#5B6470'), 0.45, 0.99, 0), box(0.3, 0.12, 0.05, toon('#9BE15D'), 0.45, 1.14, 0.06), box(0.34, 0.05, 0.12, toon('#C9CED6'), 0.45, 0.92, 0.18)),
  sf_crate: () => { const g = G(box(1.4, 0.34, 0.6, toon(DK), 0, 0.17, 0)); for (const [y, z] of [[0.42, 0.14], [0.6, -0.16]]) { g.add(box(1.4, 0.08, 0.3, toon(WL), 0, y, z)); g.add(box(1.44, 0.14, 0.03, toon(WD), 0, y + 0.03, z + 0.15)); for (const x of [-0.7, 0, 0.7]) g.add(box(0.03, 0.14, 0.3, toon(WD), x, y + 0.03, z)); } g.add(box(1.4, 0.3, 0.3, toon(DK), 0, 0.42, -0.16)); return g; },
  sf_table: (c) => { const g = G(box(1.44, 0.05, 0.66, toon(CR), 0, 0.72, 0)); g.add(box(1.46, 0.3, 0.02, toon(CR), 0, 0.58, 0.33), box(1.46, 0.3, 0.02, toon(CR), 0, 0.58, -0.33)); for (let k = 0; k < 6; k++) g.add(ball(0.1, toon(k % 2 ? c : CR), -0.6 + k * 0.24, 0.44, 0.33, 8)); for (const [x, z] of [[-0.6, -0.24], [0.6, -0.24], [-0.6, 0.24], [0.6, 0.24]]) g.add(box(0.06, 0.7, 0.06, toon(DK), x, 0.35, z)); return g; },
  sf_shelf: () => { const g = G(box(1.5, 1.75, 0.05, toon(WL), 0, 0.88, -0.26)); for (const x of [-0.74, 0.74]) g.add(box(0.06, 1.78, 0.56, toon(WD), x, 0.89, 0)); for (const y of [0.06, 0.26, 0.76, 1.26, 1.76]) g.add(box(1.5, 0.05, 0.56, toon(WD), 0, y, 0)); return g; },
  sf_glass: () => G(box(1.48, 0.28, 0.6, toon('#4E3626'), 0, 0.14, 0), box(1.44, 0.03, 0.54, toon('#FFF1B8', { emissive: new THREE.Color('#5A4A20') }), 0, 0.31, 0), box(1.42, 0.03, 0.5, toon('#EAF6FB'), 0, 0.69, 0), box(1.48, 0.05, 0.6, toon('#4E3626'), 0, 1.06, 0), ...[-0.72, 0.72].map((x) => box(0.05, 0.78, 0.6, toon('#4E3626'), x, 0.68, 0)), box(1.44, 0.75, 0.02, toon('#CFE9F6', { transparent: true, opacity: 0.28 }), 0, 0.68, 0.29)),
  sf_fridge: () => { const w = toon('#F4F6F8'), g = G(box(1.5, 1.9, 0.06, w, 0, 0.95, -0.28)); for (const x of [-0.73, 0.73]) g.add(box(0.07, 1.9, 0.62, w, x, 0.95, 0)); for (const y of [0.12, 1.86]) g.add(box(1.5, y > 1 ? 0.22 : 0.24, 0.62, w, 0, y, 0)); for (const y of [0.29, 0.75, 1.21]) g.add(box(1.4, 0.03, 0.5, toon('#BFD9EA'), 0, y, 0)); g.add(box(1.4, 1.5, 0.02, toon('#BFE3F2', { transparent: true, opacity: 0.25 }), 0, 1.0, 0.3), box(1.3, 0.14, 0.03, toon('#4FA9DE'), 0, 1.86, 0.32), box(0.04, 0.6, 0.05, toon('#8A97A6'), 0, 1.0, 0.33)); return g; },
  sf_cart: (c) => { const g = G(box(1.4, 0.12, 1.06, toon(WL), 0, 0.7, 0), box(1.46, 0.16, 0.05, toon(WD), 0, 0.78, 0.53), box(1.46, 0.16, 0.05, toon(WD), 0, 0.78, -0.53)); for (const s of [-1, 1]) { const w = mk(new THREE.TorusGeometry(0.36, 0.05, 8, 20), toon(DK), s * 0.76, 0.4, 0); w.rotation.y = Math.PI / 2; g.add(w); for (let k = 0; k < 3; k++) { const b = box(0.03, 0.68, 0.04, toon(DK), s * 0.76, 0.4, 0); b.rotation.x = (k * Math.PI) / 3; g.add(b); } g.add(box(0.07, 0.07, 0.6, toon(DK), s * 0.5, 0.72, 0.8)); } for (const [x, z] of [[-0.66, -0.5], [0.66, -0.5], [-0.66, 0.5], [0.66, 0.5]]) g.add(box(0.05, 1.1, 0.05, toon(DK), x, 1.25, z)); for (let k = 0; k < 6; k++) { const a = box(0.25, 0.04, 1.3, toon(k % 2 ? CR : c), -0.63 + k * 0.25, 1.82, 0); g.add(a); } return g; },
  sd_menu: () => { const b = G(box(0.56, 0.86, 0.05, toon(WD), 0, 0.5, 0), box(0.48, 0.74, 0.06, toon('#3F5A4A'), 0, 0.5, 0.005), box(0.3, 0.03, 0.02, toon(CR), 0, 0.76, 0.04), ...[0, 1, 2, 3].map((k) => box(0.34 - (k % 2) * 0.1, 0.02, 0.02, toon(['#F6D55C', '#F6A2C4', '#9BD971', '#BFE3F2'][k]), -0.02, 0.62 - k * 0.12, 0.04))); b.rotation.x = -0.18; b.position.z = 0.08; const g = G(b); const l = box(0.5, 0.8, 0.03, toon(DK), 0, 0.42, -0.14); l.rotation.x = 0.22; g.add(l); return g; },
  sd_pot: () => { const g = G(cyl(0.22, 0.16, 0.3, toon('#C66A4A'), 0, 0.15, 0, 14), cyl(0.24, 0.24, 0.05, toon('#D98A62'), 0, 0.3, 0, 14), ball(0.22, toon('#6DBE5A'), 0, 0.42, 0, 10)); ['#EF6B6B', '#F6D55C', '#F6A2C4', '#FFFDF7', '#A48BE0', '#EF6B6B'].forEach((c, k) => g.add(ball(0.07, toon(c), Math.cos(k * 1.05) * 0.17, 0.52 + (k % 2) * 0.07, Math.sin(k * 1.05) * 0.17, 8))); return g; },
  sd_tree: () => G(box(0.42, 0.34, 0.42, toon(CR), 0, 0.17, 0), box(0.46, 0.05, 0.46, toon(WL), 0, 0.35, 0), cyl(0.04, 0.05, 0.4, toon(DK), 0, 0.55, 0, 8), ball(0.28, toon('#5FAE4E'), 0, 0.92, 0, 12), ball(0.2, toon('#6DBE5A'), 0, 1.24, 0, 12)),
  sd_stool: (c) => G(cyl(0.22, 0.22, 0.09, toon(c), 0, 0.46, 0, 16), ...[0, 1, 2, 3].map((k) => { const a = k * 1.571 + 0.785, l = cyl(0.025, 0.025, 0.44, toon(DK), Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14, 6); return l; })),
  sd_balloon: () => { const g = G(cyl(0.16, 0.18, 0.12, toon('#8A97A6'), 0, 0.06, 0, 12)); [['#EF6B6B', -0.16, 1.5, 0], ['#F2C94C', 0.17, 1.62, 0.05], ['#4FA9DE', 0, 1.85, -0.08], ['#F28BA8', -0.04, 1.4, 0.16], ['#6DBE5A', 0.1, 1.38, -0.16]].forEach(([c, x, y, z]) => { const b = ball(0.19, toon(c), x, y, z, 12); b.scale.y = 1.15; g.add(b); const L = Math.hypot(x, y - 0.1, z), s = cyl(0.008, 0.008, L, toon(CR), x / 2, (y + 0.1) / 2, z / 2, 4); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - 0.1, z).normalize()); g.add(s); }); return g; },
  sd_lamp: () => G(cyl(0.18, 0.2, 0.05, toon('#4E3626'), 0, 0.03, 0, 14), cyl(0.025, 0.025, 1.4, toon('#4E3626'), 0, 0.75, 0, 8), mk(new THREE.CylinderGeometry(0.16, 0.26, 0.32, 16, 1, true), toon('#FFE9B0', { side: THREE.DoubleSide, emissive: new THREE.Color('#7A5A1E') }), 0, 1.5, 0), ball(0.09, toon('#FFF6D8', { emissive: new THREE.Color('#FFD27A') }), 0, 1.45, 0, 10)),
  sd_radio: () => G(cyl(0.26, 0.26, 0.05, toon(WL), 0, 0.5, 0, 16), cyl(0.04, 0.12, 0.48, toon(DK), 0, 0.25, 0, 10), box(0.36, 0.22, 0.16, toon('#EF6B6B'), 0, 0.64, 0), box(0.14, 0.14, 0.02, toon(CR), -0.08, 0.64, 0.085), cyl(0.035, 0.035, 0.03, toon('#F2C94C'), 0.1, 0.66, 0.09, 10), (() => { const a = cyl(0.008, 0.008, 0.3, toon('#8A97A6'), 0.13, 0.88, 0, 5); a.rotation.z = -0.35; return a; })()),
  sd_bear: () => { const f = toon('#C99862'), c = toon('#F1DDBB'), g = G(ball(0.3, f, 0, 0.32, 0, 14), ball(0.19, c, 0, 0.3, 0.16, 12), ball(0.24, f, 0, 0.76, 0.02, 14), ball(0.11, c, 0, 0.71, 0.21, 10), ball(0.03, toon('#3B2A22'), 0, 0.74, 0.31, 6)); for (const s of [-1, 1]) g.add(ball(0.09, f, s * 0.18, 0.95, 0, 10), ball(0.028, toon('#3B2A22'), s * 0.09, 0.81, 0.23, 6), ball(0.1, f, s * 0.29, 0.42, 0.1, 10), ball(0.11, f, s * 0.17, 0.1, 0.24, 10)); g.add(box(0.2, 0.07, 0.05, toon('#EF6B6B'), 0, 0.55, 0.2)); return g; },
  sd_table: (c) => { const g = G(cyl(0.44, 0.44, 0.06, toon(CR), 0, 0.68, 0, 22), cyl(0.05, 0.05, 0.64, toon(DK), 0, 0.34, 0, 8), cyl(0.24, 0.26, 0.04, toon(DK), 0, 0.03, 0, 16), cyl(0.06, 0.05, 0.12, toon(c), 0.14, 0.77, 0.05, 10), cyl(0.12, 0.1, 0.02, toon('#BFE3F2'), -0.12, 0.72, -0.02, 14), ball(0.06, toon('#F2A93C'), -0.12, 0.77, -0.02, 8)); for (const s of [-1, 1]) g.add(cyl(0.17, 0.17, 0.07, toon(c), s * 0.58, 0.42, 0.18 * s, 14), cyl(0.03, 0.12, 0.4, toon(DK), s * 0.58, 0.2, 0.18 * s, 8)); return g; },
  sd_bench: (c) => G(box(1.4, 0.12, 0.5, toon(WL), 0, 0.36, 0), box(1.36, 0.1, 0.46, toon(c), 0, 0.46, 0), box(1.4, 0.5, 0.08, toon(WD), 0, 0.72, -0.24), ...[-0.6, 0.6].map((x) => box(0.1, 0.32, 0.44, toon(DK), x, 0.16, 0)), box(0.34, 0.26, 0.1, toon('#F2C94C'), -0.42, 0.64, -0.12)),
  sd_rug: (c) => G(...[[0.76, c, 0.012], [0.62, CR, 0.018], [0.46, c, 0.024], [0.2, CR, 0.03]].map(([r, col, y]) => { const m = cyl(r, r, 0.012, toon(col), 0, y, 0, 30); m.castShadow = false; return m; })),
  sd_mat: (c) => G(...Array.from({ length: 7 }, (_, k) => { const m = box(2.28 / 7, 0.02, 1.44, toon(k % 2 ? CR : c), -1.14 + (k + 0.5) * (2.28 / 7), 0.014, 0); m.castShadow = false; return m; })),
  sd_fount: () => G(cyl(0.66, 0.7, 0.3, toon('#C9C2B6'), 0, 0.15, 0, 26), cyl(0.56, 0.56, 0.04, toon('#7EC8F2'), 0, 0.29, 0, 26), cyl(0.1, 0.14, 0.7, toon('#C9C2B6'), 0, 0.6, 0, 12), cyl(0.32, 0.14, 0.12, toon('#C9C2B6'), 0, 0.96, 0, 18), cyl(0.27, 0.27, 0.03, toon('#9FD8F2'), 0, 1.02, 0, 18), ball(0.09, toon('#BFE8F8'), 0, 1.12, 0, 10), ...[0, 1, 2, 3, 4, 5].map((k) => ball(0.05, toon('#DFF3FB'), Math.cos(k * 1.047) * 0.36, 0.62, Math.sin(k * 1.047) * 0.36, 6))),
};
export const fixModel = (k, col = '#EF6B6B') => (FIX_MODEL[k] || FIX_MODEL.sd_pot)(col);

// 글씨 그림 (간판)
function signTex(text, icon, col, W = 640, H = 132) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, W, H);
  x.fillStyle = '#FFFDF7'; x.beginPath(); if (x.roundRect) x.roundRect(9, 9, W - 18, H - 18, 26); else x.rect(9, 9, W - 18, H - 18); x.fill();
  x.fillStyle = '#4E3626'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = 66;
  do { x.font = `${s}px ${FONT}`; s -= 3; } while (x.measureText(`${icon} ${text}`).width > W - 56 && s > 26);
  x.fillText(`${icon} ${text}`, W / 2, H / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 가게 한 채 (앞줄 가운데가 원점, 앞이 +z). s: { kind, level, look, items, stock, name, full }. 부딪히는 자리도 함께 돌려준다
export function buildStore(s, { sunday = false } = {}) {
  const g = new THREE.Group(), obs = [], K = KINDS[s.kind] || KINDS.veg, L = Math.max(1, Math.min(3, s.level || 1));
  const [gx, gy] = GRID[L - 1], W = gx * CELL, D = gy * CELL, look = s.look || {}, cloth = CLOTHS[look.c || 0] || CLOTHS[0], F0 = -0.35; // 앞 가장자리 z
  const H = [1.75, 2.3, 2.75][L - 1], T = 0.14, zc = F0 - D / 2;
  const trim = toon(CR), dark = toon(DK), clothM = toon(cloth);
  // 바닥
  const fl = box(W + T * 2, 0.08, D + T, toon('#B7A27C'), 0, 0.0, zc - T / 2, 2); fl.castShadow = false; g.add(fl);
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(W, D, 1, 3), patMat('f', look.f || 0, W / 1.6, D / 1.6)); fm.rotation.x = -Math.PI / 2; fm.position.set(0, 0.048, zc); fm.receiveShadow = true; g.add(fm);
  g.add(box(W + T * 2, 0.1, 0.12, trim, 0, 0.05, F0 + 0.04)); // 문턱
  // 뒷벽과 옆벽: 안쪽은 벽지, 바깥은 회벽
  const wallMat = patMat('w', look.w || 0, W / 1.2, H / 1.2), sideMat = patMat('w', look.w || 0, D / 1.2, H / 1.2), out = toon('#EADBC0');
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); back.position.set(0, H / 2 + 0.04, F0 - D + 0.02); back.receiveShadow = true; g.add(back);
  g.add(box(W + T * 2, H, T, out, 0, H / 2, F0 - D - T / 2 + 0.01), box(W + T * 2 + 0.1, 0.12, T + 0.12, trim, 0, H + 0.04, F0 - D - T / 2));
  obs.push({ x: 0, z: F0 - D - T / 2, hw: W / 2 + T, hd: T / 2 + 0.05 });
  for (const sd of [-1, 1]) {
    if (L === 1) { g.add(box(T, 0.42, D, out, sd * (W / 2 + T / 2), 0.21, zc, 2), box(T + 0.08, 0.07, D + 0.06, trim, sd * (W / 2 + T / 2), 0.45, zc, 2), box(0.1, H, 0.1, dark, sd * (W / 2 + T / 2), H / 2, F0 - 0.05)); }
    else { // 뒤는 높고 앞은 낮은 옆벽
      const lo = L === 2 ? 0.9 : 1.15, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(D, 0); sh.lineTo(D, H); sh.lineTo(D * 0.62, H); sh.quadraticCurveTo(D * 0.4, H, D * 0.32, lo); sh.lineTo(0, lo); sh.lineTo(0, 0);
      const ex = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }); ex.rotateY(Math.PI / 2); // 모양 x가 -z로
      const w = mk(ex, out, sd > 0 ? W / 2 : -W / 2 - T, 0, F0); g.add(w);
      const pg = new THREE.ShapeGeometry(sh), uv = pg.attributes.uv, P = pg.attributes.position; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / D, P.getY(i) / H);
      pg.rotateY(Math.PI / 2);
      const m2 = sideMat.clone(); m2.side = THREE.DoubleSide;
      const inn = new THREE.Mesh(pg, m2); inn.position.set(sd * (W / 2 - 0.012), 0, F0); inn.receiveShadow = true; g.add(inn);
      g.add(box(0.16, lo + 0.14, 0.16, trim, sd * (W / 2 + T / 2), lo / 2 + 0.07, F0 - 0.02), ball(0.12, clothM, sd * (W / 2 + T / 2), lo + 0.24, F0 - 0.02, 12));
    }
    obs.push({ x: sd * (W / 2 + T / 2), z: zc, hw: T / 2 + 0.02, hd: D / 2 });
  }
  // 차양: 뒷벽 위에서 앞으로 나온 줄무늬 천
  const aw = L === 1 ? D * 0.62 : 1.15, n = Math.round(W / 0.4);
  for (let i = 0; i < n; i++) {
    const a = box(W / n + 0.002, 0.05, aw, i % 2 ? trim : clothM, -W / 2 + (i + 0.5) * (W / n), H - 0.14, F0 - D + aw / 2); a.rotation.x = 0.2; g.add(a);
    const e = mk(new THREE.CylinderGeometry(W / n / 2, W / n / 2, 0.05, 10, 1, false, 0, Math.PI), i % 2 ? trim : clothM, -W / 2 + (i + 0.5) * (W / n), H - 0.26, F0 - D + aw * 0.99); e.rotation.set(Math.PI / 2, Math.PI / 2, 0); g.add(e);
  }
  // 간판 (뒷벽 위)
  const sw = Math.min(W + 0.3, [3.2, 3.9, 4.6][L - 1]), st = new THREE.MeshToonMaterial({ map: signTex(storeName(s), K.icon, K.col), gradientMap: toon('#FFFFFF').gradientMap });
  const sg = mk(new THREE.BoxGeometry(sw, sw * 0.206, 0.12), [dark, dark, dark, dark, st, dark], 0, H + 0.12 + sw * 0.103, F0 - D + 0.02);
  g.add(sg);
  for (const x of [-sw / 2 - 0.02, sw / 2 + 0.02]) g.add(ball(0.13, clothM, x, H + 0.12 + sw * 0.206, F0 - D + 0.02, 10));
  // 넓힌 가게: 앞 기둥 사이 깃발 줄, 가장 큰 가게는 등과 앞 화분
  if (L >= 2) {
    const y0 = L === 2 ? 2.05 : 2.45, px = W / 2 + T / 2, C = ['#EF6B6B', '#F2C94C', '#4FA9DE', '#6DBE5A', '#F28BA8'];
    for (const x of [-px, px]) g.add(cyl(0.045, 0.055, y0, dark, x, y0 / 2, F0 - 0.02, 8));
    const N = L === 2 ? 9 : 13;
    for (let i = 0; i <= N; i++) { const q = i / N, x = -px + q * px * 2, y = y0 - 0.05 - Math.sin(q * Math.PI) * 0.34; if (i % (L === 3 ? 2 : 1) === 0) { const f = mk(new THREE.ConeGeometry(0.11, 0.2, 3), toon(C[i % 5]), x, y - 0.1, F0 - 0.02); f.rotation.x = Math.PI; f.scale.z = 0.2; g.add(f); } else g.add(ball(0.06, toon('#FFF1B8', { emissive: new THREE.Color('#C98A2A') }), x, y - 0.05, F0 - 0.02, 8)); }
  }
  if (L === 3) for (const x of [-W / 2 - 0.02, W / 2 + 0.02]) { const p = FIX_MODEL.sd_tree(); p.position.set(x, 0, F0 + 0.36); p.scale.setScalar(0.85); g.add(p); obs.push({ c: 0.22, x, z: F0 + 0.36 }); }
  // 영업 알림판
  { const has = Object.values(s.stock || {}).some((q) => q > 0), t = sunday ? ['주일 쉼', '#8A97A6'] : s.full ? ['오늘 장사 끝', '#E8604C'] : has ? ['영업 중', '#3E8F4A'] : ['준비 중', '#E2A23A'];
    const b = mk(new THREE.BoxGeometry(0.74, 0.3, 0.05), [dark, dark, dark, dark, new THREE.MeshToonMaterial({ map: signTex(t[0], '', t[1], 256, 104), gradientMap: toon('#FFFFFF').gradientMap }), dark], -W / 2 + 0.42, 0.62, F0 + 0.14);
    g.add(b, cyl(0.03, 0.03, 0.56, dark, -W / 2 + 0.42, 0.28, F0 + 0.12, 6)); }
  // 가구와 진열한 물건
  const slots = [];
  for (const e of s.items || []) {
    const f = FIXTURES[e.k];
    if (!f) continue;
    const [w, d] = fixSize(e.k, e.r), x = -W / 2 + (e.x + w / 2) * CELL, z = F0 - D + (e.y + d / 2) * CELL, ry = (e.r || 0) * (Math.PI / 2);
    const m = fixModel(e.k, cloth); at(m, x, 0.05, z, ry); g.add(m);
    if (f.layer === 1) obs.push(w * d === 1 ? { c: 0.27, x, z } : { x, z, hw: (w * CELL) / 2 - 0.07, hd: (d * CELL) / 2 - 0.07 });
    if (f.slots) for (const [sx, sy, sz] of f.slots) slots.push({ x: x + sx * Math.cos(ry) + sz * Math.sin(ry), y: 0.05 + sy, z: z - sx * Math.sin(ry) + sz * Math.cos(ry), ry });
  }
  const goods = Object.entries(s.stock || {}).filter(([id, q]) => q > 0 && GOODS[id]).flatMap(([id, q]) => Array(Math.min(q, 16)).fill(id));
  const step = Math.max(1, slots.length / Math.max(1, goods.length));
  goods.slice(0, slots.length).forEach((id, i) => { const p = slots[Math.floor(i * step)]; g.add(at(goodModel(id), p.x, p.y, p.z, p.ry + ((i * 37) % 7) * 0.05 - 0.15)); });
  return { g, obs, W, D, zc };
}

export function buildStoreIsle(v, { signMesh } = {}) {
  const scene = v.scene, sign = (t, w, o) => (signMesh ? signMesh(t, w, o) : null);
  // ---------- 길: 가운데 길, 줄마다 앞길, 문 앞 마당 (벽돌 무늬) ----------
  const brick = patTex('mkroad', (x, S) => { x.fillStyle = '#E8CFA6'; x.fillRect(0, 0, S, S); for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { x.fillStyle = ['#EFD9B4', '#E3C595', '#EBD2A9'][(r * 2 + c + 3) % 3]; x.fillRect(c * 64 + (r % 2 ? 32 : 0) + 2, r * 32 + 2, 60, 28); } });
  const lay = (x0, x1, z0, z1, k = 0) => {
    for (const e of [0.22, 0]) {
      const w = x1 - x0 + e * 2, d = z1 - z0 + e * 2, mt = outToon(e ? '#C9A873' : '#FFFFFF');
      if (!e) { const t = brick.clone(); t.needsUpdate = true; t.repeat.set(w / 2.4, d / 2.4); mt.map = t; }
      mt.polygonOffset = true; mt.polygonOffsetFactor = -2 - (e ? 0 : 1) - k; mt.polygonOffsetUnits = -4 - (e ? 0 : 2) - k * 2;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 1, Math.max(1, Math.ceil(d / 3))), mt);
      m.rotation.x = -Math.PI / 2; m.position.set(MK.x + (x0 + x1) / 2, e ? 0.01 : 0.014 + k * 0.002, MK.z + (z0 + z1) / 2); m.receiveShadow = true;
      scene.add(m);
    }
  };
  for (const z of ROW_Z) lay(-24.3, 24.3, z, z + STREET);
  lay(-10, 10, ROW_Z[0] + STREET, 22.6, 1);
  lay(-2.3, 2.3, ROW_Z[3] + STREET, 26, 2);
  // ---------- 사무소, 도매상 ----------
  const house = (id, O, name, icon, col, roofC, extra) => {
    const g = new THREE.Group(), W = O.hw * 2, D = O.hd * 2, H = 2.35;
    g.add(box(W, H, D, toon('#FFF6E4'), 0, H / 2, 0), box(W + 0.06, 0.4, D + 0.06, toon(col), 0, 0.2, 0));
    for (const s of [-1, 1]) { const r = box(W + 0.7, 0.16, D / 2 + 0.55, toon(roofC), 0, H + 0.42, s * (D / 4 + 0.2)); r.rotation.x = s * 0.5; g.add(r); }
    g.add(box(W + 0.7, 0.16, 0.2, toon(DK), 0, H + 0.82, 0));
    const gs = new THREE.Shape(); gs.moveTo(-D / 2, 0); gs.lineTo(D / 2, 0); gs.lineTo(0, 0.82); gs.lineTo(-D / 2, 0);
    for (const x of [-W / 2, W / 2]) { const m = mk(new THREE.ShapeGeometry(gs), toon('#FFF6E4', { side: THREE.DoubleSide }), x, H, 0); m.rotation.y = Math.PI / 2; g.add(m); }
    g.add(box(0.95, 1.75, 0.08, toon(col), 0, 0.88, D / 2), box(0.68, 1.0, 0.1, toon('#BFE3F2'), 0, 1.1, D / 2), ball(0.05, toon('#F2C94C'), 0.36, 0.85, D / 2 + 0.08, 8));
    for (const x of [-1.75, 1.75]) g.add(v.windowMesh(1.0, 0.8, x, 1.35, D / 2));
    const n = 9; for (let i = 0; i < n; i++) { const a = box((W * 0.96) / n, 0.05, 0.7, toon(i % 2 ? CR : col), -W * 0.48 + ((i + 0.5) * W * 0.96) / n, 2.02, D / 2 + 0.32); a.rotation.x = 0.3; g.add(a); }
    const sg = sign(`${icon} ${name}`, 2.7, { bg: '#FFFDF7', fg: '#4E3626', border: col }); if (sg) { sg.position.set(0, 2.55, D / 2 + 0.3); g.add(sg); }
    if (extra) extra(g, W, D);
    const w = mkW(O.x, O.z);
    v.placeBuilding(id, g, { x: w.x, z: w.z, rot: 0, hw: O.hw, hd: O.hd, doorZ: O.hd + 1.1, name, fade: 3.4 });
  };
  house('mk_office', OFFICE, '장터 사무소', '🏪', '#F28BA8', '#C9566E', (g, W, D) => { g.add(cyl(0.03, 0.04, 1.6, toon(DK), W / 2 + 0.1, 3.1, 0, 6), box(0.7, 0.42, 0.03, toon('#F28BA8'), W / 2 + 0.47, 3.62, 0)); });
  house('mk_ware', WARE, '도매상', '📦', '#5FA8D8', '#3D6F93', (g, W, D) => {
    for (const [x, z, s, c] of [[-W / 2 - 0.6, 0.5, 0.7, WL], [-W / 2 - 0.55, -0.35, 0.6, WD], [-W / 2 - 0.6, 0.45, 0.45, WL]]) g.add(box(s, s, s, toon(c), x, s / 2 + (s < 0.5 ? 0.7 : 0), z));
    ['#E8483C', '#F49A4C', '#9BD971'].forEach((c, k) => { const b = G(cyl(0.3, 0.24, 0.3, toon(WL), 0, 0.15, 0, 14)); heap(b, c, 0.11, 6, 0.34); b.children.slice(1).forEach((q) => { q.position.x *= 2; q.position.z *= 2; }); b.position.set(-1.9 + k * 1.9 + (k === 1 ? 0 : 0), 0, D / 2 + 0.95); if (k !== 1) g.add(b); });
  });
  // ---------- 가로등, 꽃 상자, 만국기 ----------
  const deco = new THREE.Group();
  const ob = (x, z, r) => { const w = mkW(x, z); v.addObstacleCircle(w.x, w.z, r, true); };
  const flags = ['#EF6B6B', '#F2C94C', '#4FA9DE', '#6DBE5A', '#F28BA8', '#A48BE0'];
  ROW_Z.forEach((z, r) => {
    for (const s of [-1, 1]) {
      deco.add(cyl(0.06, 0.09, 3.0, toon('#5B6470'), s * 2.55, 1.5, z + 0.25, 8), mk(new THREE.SphereGeometry(0.2, 12, 8), v.glow('#FFF1B8'), s * 2.55, 3.1, z + 0.25));
      ob(s * 2.55, z + 0.25, 0.14);
      for (const x of [9.65, 16.95]) { deco.add(box(0.5, 0.34, 0.5, toon(WL), s * x, 0.17, z - 0.1)); ['#EF6B6B', '#F6D55C', '#F6A2C4'].forEach((c, k) => deco.add(ball(0.13, toon(c), s * x + (k - 1) * 0.14, 0.44, z - 0.1 + (k % 2) * 0.1, 8))); deco.add(ball(0.18, toon('#6DBE5A'), s * x, 0.32, z - 0.1, 8)); ob(s * x, z - 0.1, 0.3); }
    }
    for (let i = 0; i <= 12; i++) { const q = i / 12, f = mk(new THREE.ConeGeometry(0.13, 0.26, 3), toon(flags[(i + r) % 6]), -2.55 + q * 5.1, 2.95 - Math.sin(q * Math.PI) * 0.5, z + 0.25); f.rotation.x = Math.PI; f.scale.z = 0.2; deco.add(f); }
  });
  deco.position.set(MK.x, 0, MK.z);
  mergeStatic(deco);
  scene.add(deco);
  for (const [x, z, k, s] of [[-24.2, 21.5, 'round', 1], [-21, 23.4, 'palm', 0.9], [-7.2, 23.9, 'round', 0.8], [7.4, 23.8, 'round', 0.85], [21.2, 23.3, 'palm', 0.95], [24.3, 20.8, 'round', 0.95], [-20.6, 18.8, 'round', 0.8], [20.4, 18.9, 'round', 0.8], [-4.6, 21.0, 'palm', 0.75], [4.8, 21.2, 'palm', 0.75]]) { const t = makeTree(k, s), w = mkW(x, z); t.position.set(w.x, 0, w.z); t.rotation.y = x; scene.add(t); v.addObstacleCircle(w.x, w.z, 0.38 * s); }
  { const fl = []; for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1, x = s * (3.2 + ((i * 41) % 40) * 0.09), z = 23.2 + ((i * 29) % 16) * 0.1; const w = mkW(x, z); fl.push([w.x, w.z, flags[i % 6]]); } v.addFlowers(fl); }

  // ---------- 터 ----------
  const lots = new Map(); // lot → { key, g, obs, fade }
  let data = null;
  const drop = (L) => {
    scene.remove(L.g);
    L.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (const o of L.obs) { const i = v.obstacles.indexOf(o); if (i >= 0) v.obstacles.splice(i, 1); }
    const k = v.pickRoots.indexOf(L.g); if (k >= 0) v.pickRoots.splice(k, 1);
    const f = v.fadeables.indexOf(L.fade); if (f >= 0) v.fadeables.splice(f, 1);
    v.obsGrid = null;
  };
  function emptyLot(q) { // 빈터: 말뚝과 줄, 팻말
    const g = new THREE.Group(), wood = toon(DK);
    for (const [x, z] of [[-LOT_HW + 0.3, -0.5], [LOT_HW - 0.3, -0.5], [-LOT_HW + 0.3, -LOT_D + 0.4], [LOT_HW - 0.3, -LOT_D + 0.4]]) g.add(cyl(0.06, 0.07, 0.62, wood, x, 0.31, z, 7), ball(0.08, toon('#F2C94C'), x, 0.65, z, 8));
    for (const z of [-LOT_D + 0.4]) g.add(box(LOT_HW * 2 - 0.6, 0.035, 0.035, toon(CR), 0, 0.5, z));
    for (const x of [-LOT_HW + 0.3, LOT_HW - 0.3]) g.add(box(0.035, 0.035, LOT_D - 0.9, toon(CR), x, 0.5, -LOT_D / 2 - 0.05, 2));
    const sg = sign(`빈터 ${q.lot}번`, 1.5, { bg: '#FFFDF7', fg: '#4E3626', border: '#6DBE5A' });
    g.add(cyl(0.05, 0.06, 1.1, wood, 0, 0.55, -0.6, 7)); if (sg) { sg.position.set(0, 1.15, -0.55); g.add(sg); }
    for (let k = 0; k < 7; k++) g.add(ball(0.09, toon(k % 2 ? '#6DBE5A' : '#7ACB66'), -2.4 + ((k * 17) % 11) * 0.46, 0.07, -1.4 - ((k * 7) % 5) * 0.66, 6));
    return { g, obs: [{ c: 0.1, x: 0, z: -0.6 }] };
  }
  function setLot(q, s) {
    const key = s ? JSON.stringify([s.id, s.name, s.kind, s.level, s.look, s.items, s.stock, !!s.full, data && data.sunday]) : 'empty';
    const old = lots.get(q.lot);
    if (old && old.key === key) return;
    if (old) drop(old);
    const B = s ? buildStore(s, { sunday: !!(data && data.sunday) }) : emptyLot(q), w = mkW(q.x, q.z);
    B.g.position.set(w.x, 0, w.z);
    B.g.userData.pick = { type: 'building', id: `st_${q.lot}` };
    mergeStatic(B.g);
    scene.add(B.g);
    v.pickRoots.push(B.g);
    const obs = [];
    for (const o of B.obs) { const n0 = v.obstacles.length; if (o.c) v.addObstacleCircle(w.x + o.x, w.z + o.z, o.c, true); else v.addObstacleBox(w.x + o.x, w.z + o.z, o.hw, o.hd); obs.push(v.obstacles[n0]); }
    const bz = w.z + B.zc - B.D / 2, fade = s ? v.makeFadeable(B.g, w.x, bz, 1.2) : null; // 뒷벽 너머에 섰을 때만 비친다 (가게 안에서는 그대로)
    if (fade) fade.pts = [-1, 0, 1].map((k) => [w.x + k * B.W * 0.36, bz, 1.2]);
    lots.set(q.lot, { key, g: B.g, obs, fade });
    const d = doors.get(q.lot);
    d.name = s ? storeName(s) : `빈터 ${q.lot}번`;
    d.group = B.g;
    d.pos.z = w.z + (s ? 0.75 : 0.5);
    if (v.nearDoor === d && v.on && v.on.onNearDoor) v.on.onNearDoor(d); // 앞에 서 있을 때 가게가 생기면 알림 글도 바꾼다
  }
  const doors = new Map();
  for (const q of LOTS) { const w = mkW(q.x, q.z), d = { id: `st_${q.lot}`, name: '', pos: new THREE.Vector3(w.x, 0, w.z + 0.6), group: null }; doors.set(q.lot, d); v.doors.push(d); }
  function update(r) {
    data = r || data;
    const by = new Map(((data && data.stores) || []).map((s) => [s.lot, s]));
    for (const q of LOTS) setLot(q, by.get(q.lot) || null);
  }
  update(null);

  // ---------- 손님 (꾸밈): 문에서 들어와 물건이 있는 가게 앞에 서서 구경하고 돌아간다. 진짜 손님 셈은 서버가 한다 ----------
  const guests = [], bag = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#FFFDF7'; x.beginPath(); x.arc(48, 44, 38, 0, 7); x.fill(); x.beginPath(); x.moveTo(38, 78); x.lineTo(58, 78); x.lineTo(48, 94); x.fill(); x.font = '44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🛍️', 48, 47); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthWrite: false }); })();
  const openNow = () => { if (!data || data.sunday || (data.conf && data.conf.on === false)) return false; const h = (new Date((data.now || Date.now()) + 9 * 3600000)).getUTCHours(); return h >= 9 && h < 19; };
  const hasGoods = () => ((data && data.stores) || []).filter((s) => Object.values(s.stock || {}).some((q) => q > 0));
  const plan = (g) => { // 다음 갈 곳: 가게 두세 곳을 들르고 문으로
    const L = hasGoods(), leave = g.left <= 0 || !L.length, s = leave ? null : L[Math.floor(Math.random() * L.length)], p = g.av.root.position, here = { x: p.x - MK.x, z: p.z - MK.z }, side = (Math.random() - 0.5) * 2;
    const street = (z) => ROW_Z.reduce((a, r) => (Math.abs(r + 2.3 - z) < Math.abs(a + 2.3 - z) ? r : a), ROW_Z[0]) + 2.3;
    const out = [];
    if (here.z < ROW_Z[0] + STREET) out.push([here.x, street(here.z) + side * 0.4], [side, street(here.z) + side * 0.4]);
    if (leave) { out.push([side * 0.6, 23.4]); g.next = null; } else { const q = LOTS[s.lot - 1], z = q.z + 2.3 + side * 0.4; out.push([side, z], [q.x + side * 0.9, z], [q.x + side * 0.9, q.z + 1.25]); g.next = q; }
    g.via = out; g.left -= 1;
  };
  function spawn() {
    const av = new Avatar(randomAvatar()), w = mkW((Math.random() - 0.5) * 1.2, 23.4), b = new THREE.Sprite(bag);
    av.root.position.set(w.x, 0, w.z); av.root.scale.setScalar(0.96 + Math.random() * 0.1);
    b.scale.set(0.8, 0.8, 1); b.position.y = 2.5; b.visible = false; av.root.add(b);
    scene.add(av.root);
    const g = { av, b, left: 2 + Math.floor(Math.random() * 2), wait: 0, via: [], next: null, sp: 1.5 + Math.random() * 0.5 };
    guests.push(g); plan(g);
  }
  function gone(i) { const [g] = guests.splice(i, 1); scene.remove(g.av.root); g.av.dispose(); }
  // 내 가게 앞에서 주인을 기다리는 손님 (손님맞이, 2026-12-25). 서버가 정한 손님(mine.guest)이 있을 때만 서 있고, 맞고 나면 다음 손님으로 바뀐다
  let host = null;
  const dropHost = () => { if (host) { scene.remove(host.av.root); host.av.dispose(); host = null; } };
  function tickHost(d, near) {
    const m = data && data.mine, g = m && m.guest, key = near && g ? `${m.lot}:${g.i}` : '';
    if (host && host.key !== key) dropHost();
    if (!key) return;
    if (!host) {
      const q = LOTS[m.lot - 1], av = new Avatar(randomAvatar()), b = new THREE.Sprite(bag), w = mkW(q.x + 1.15, q.z + 0.95);
      av.root.position.set(w.x, 0, w.z); av.root.rotation.y = Math.PI * 0.92; b.scale.set(0.9, 0.9, 1); b.position.y = 2.5; av.root.add(b);
      scene.add(av.root); host = { key, av, b, t: 0 };
    }
    host.t += d; host.b.position.y = 2.5 + Math.sin(host.t * 3) * 0.08; host.av.update(d, false);
  }
  let every = 0;
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    const d = Math.min(dt || 0.016, 0.1), p = v.player && !v.atHome ? v.player.root.position : null, near = !!p && Math.hypot(p.x - MK.x, p.z - MK.z) < 42;
    tickHost(d, near);
    if (!near) { while (guests.length) gone(0); every = 0; return; }
    every -= d;
    if (every <= 0) { every = 4 + Math.random() * 4; const n = hasGoods().length; if (openNow() && n && guests.length < Math.min(4, 1 + n)) spawn(); }
    for (let i = guests.length - 1; i >= 0; i--) {
      const g = guests[i], q = g.av.root.position;
      if (g.wait > 0) { g.wait -= d; g.av.root.rotation.y += Math.atan2(Math.sin(Math.PI - g.av.root.rotation.y), Math.cos(Math.PI - g.av.root.rotation.y)) * Math.min(1, d * 6); g.b.visible = g.wait < 2.2; g.av.update(d, false); if (g.wait <= 0) { g.b.visible = false; plan(g); } continue; }
      const to = g.via[0];
      if (!to) { if (g.next) g.wait = 3.5 + Math.random() * 3; else gone(i); continue; }
      const dx = MK.x + to[0] - q.x, dz = MK.z + to[1] - q.z, L = Math.hypot(dx, dz);
      if (L < 0.08) { g.via.shift(); g.av.update(d, false); continue; }
      const st = Math.min(L, g.sp * d); q.x += (dx / L) * st; q.z += (dz / L) * st;
      const want = Math.atan2(dx, dz), df = Math.atan2(Math.sin(want - g.av.root.rotation.y), Math.cos(want - g.av.root.rotation.y)); g.av.root.rotation.y += df * Math.min(1, d * 9);
      g.av.update(d, true, 0.75);
    }
  });
  return { update, of: (lot) => ((data && data.stores) || []).find((s) => s.lot === lot) || null, get data() { return data; } };
}
// 길 찾기 점: 줄마다 앞길과 가게 앞, 가운데 길, 마당
export function storeRoadPoints() {
  const out = [], P = (x, z) => { const w = mkW(x, z); out.push([w.x, w.z]); };
  for (const z of ROW_Z) { for (const x of [-23, -16.95, -9.65, -3, 0, 3, 9.65, 16.95, 23]) P(x, z + 2.2); for (const q of LOTS.filter((l) => l.z === z)) P(q.x, z + 1.3); }
  for (const z of [22, 18.5, 16, 6.5, -3, -12.6]) P(0, z);
  for (const [x, z] of [[-12.4, 22.6], [12.4, 22.6], [-7, 21.8], [7, 21.8], [-7, 16.6], [7, 16.6]]) P(x, z);
  return out;
}
