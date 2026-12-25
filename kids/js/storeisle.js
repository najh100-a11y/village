// 진숲 어린이 마을 — 진숲 장터 섬과 아이들 가게 3D (2026-12-25)
// 북쪽 먼바다의 네모난 섬. 가운데 길 양쪽으로 터가 네 줄 있고, 처음에는 모두 빈터다. 아이가 투자해 차린 가게만 선다 (update).
// 가게는 지붕 없는 장터 가게라 길에서 안이 들여다보인다. 벽지, 바닥, 차양, 가구, 진열한 물건이 서버 값 그대로 보인다.
// 단계가 오르면 넓어지고, 옆벽과 창, 깃발 줄, 등이 붙는다.
import * as THREE from './three.module.min.js';
import { Avatar, toon } from './avatar.js';
import { mergeStatic } from './merge.js';
import { outToon } from './outisles.js';
import { makeTree } from './isles.js';
import { goodModel, heap } from './goods3d.js';
import { normalizeAvatar } from './face.js';
import { josa } from './ui.js';
import { VILLAGERS } from './villagers.js';
import { MK, mkW, CELL, LOTS, ROW_Z, LOT_HW, LOT_D, STREET, OFFICE, WARE, GRID, KINDS, GOODS, FIXTURES, WALLS, FLOORS, CLOTHS, GUESTS, fixSize, storeName } from './store-data.js';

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
  let gotAt = Date.now(), gotNow = Date.now(), newSales = () => {}; // 받은 때와 그때의 서버 시각, 새로 팔린 것 살피기(아래 손님)
  const lots = new Map(); // lot → { key, g, obs, fade }
  let data = null;
  const dropLot = (L) => {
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
    if (old) dropLot(old);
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
  // 아직 화면에서 건네지 않은 물건은 진열장에 남겨 둔다 (pend: 터 → { 물건: 수 }). 손님이 가게 앞에 닿아 받을 때 줄어든다
  const pend = new Map();
  const drawLot = (q, s) => {
    const P = s && pend.get(q.lot);
    if (P) { const stock = { ...(s.stock || {}) }; for (const [k, n] of Object.entries(P)) if (n > 0) stock[k] = (stock[k] || 0) + n; setLot(q, { ...s, stock }); } else setLot(q, s);
  };
  const storeAt = (lot) => ((data && data.stores) || []).find((s) => s.lot === lot) || null;
  function update(r) {
    data = r || data;
    if (r) { gotAt = Date.now(); if (Number.isFinite(r.now)) gotNow = r.now; newSales(); }
    for (const q of LOTS) drawLot(q, storeAt(q.lot));
  }
  update(null);

  // ---------- 손님 (2026-12-25) ----------
  // 누가 언제 와서 무엇을 사는지는 서버가 정한다(kids__store_tick). 화면은 그대로 보여 준다:
  //   사러 오는 손님(buy): 서버가 알려 준 다음 손님(next)이 그때에 맞춰 문에서 걸어와 물건을 받고 열매를 낸다. 갑자기 팔린 것(sold)이 있으면 그 손님이 걸어와 받아 간다.
  //   사 가는 손님(carry): 내가 장터에 들어오기 전에 오늘 사 간 손님 몇이 산 물건을 들고 다닌다.
  //   구경하는 손님(look): 사지 않고 둘러본다. 산 것처럼 보이지 않게 말로 알린다.
  const LOOKS = Object.fromEntries(Object.entries(GUESTS).map(([k, g]) => [k, g.npc ? { ...g, av: [VILLAGERS.find((n) => n.name === k).av] } : g]));
  const WHO = Object.keys(LOOKS), GATE_Z = 23.4;
  const guests = [], bag = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#FFFDF7'; x.beginPath(); x.arc(48, 44, 38, 0, 7); x.fill(); x.beginPath(); x.moveTo(38, 78); x.lineTo(58, 78); x.lineTo(48, 94); x.fill(); x.font = '44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🛍️', 48, 47); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthWrite: false }); })();
  const hooks = { onSale: null }; // js/store.js가 소리를 낸다
  const srvNow = () => gotNow + (Date.now() - gotAt);
  const openNow = () => { if (!data || data.sunday || (data.conf && data.conf.on === false)) return false; const h = new Date(srvNow() + 9 * 3600000).getUTCHours(); return h >= 9 && h < 19; };
  const hasGoods = () => ((data && data.stores) || []).filter((s) => Object.values(s.stock || {}).some((q) => q > 0));
  const pick = (L) => L[Math.floor(Math.random() * L.length)];
  let nearNow = false, queue = [], every = 0, look = 0;
  const seen = new Map(); // 터 → 벌써 본 마지막 판매 번호

  // 사람 (여럿이면 나란히). x, z는 장터 가운데에서 잰 자리
  function person(who, x, z) {
    const L = LOOKS[who] || LOOKS[WHO[0]], root = new THREE.Group(), n = L.av.length;
    const avs = L.av.map((a, k) => { const av = new Avatar(normalizeAvatar(a)); av.root.position.set(n > 1 ? (k - (n - 1) / 2) * 1.05 : 0, 0, a.small ? 0.45 : k % 2 ? -0.4 : 0); av.root.scale.setScalar((L.sc || 1) * (a.small || 1)); root.add(av.root); return av; });
    const w = mkW(x, z);
    root.position.set(w.x, 0, w.z);
    scene.add(root);
    return { who, root, avs, top: 1.95 * (L.sc || 1) + 0.55, tag: v.makeLabel((L.face === '🌱' ? '🌱 ' : '') + who, 'kv-tag kv-npc'), bub: null, coin: null, via: [], wait: 0, step: '', sp: 1.7 + Math.random() * 0.3, held: false };
  }
  function drop(g) { // 화면에서 치운다
    scene.remove(g.root); g.avs.forEach((a) => { if (a.held) a.held.obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); a.dispose(); });
    g.tag.remove(); if (g.bub) g.bub.el.remove(); if (g.coin) g.coin.el.remove(); if (g.sprite) g.root.remove(g.sprite);
  }
  const talk = (g, text, life = 2.6) => { if (g.bub) g.bub.el.remove(); g.bub = { el: v.makeLabel(text, 'kv-bubble npc-say'), life }; };
  const give = (g, good) => { const m = goodModel(good); g.avs[0].hold(m); m.scale.setScalar(1.35); m.rotation.x = -0.15; m.position.set(0, -0.5, 0.14); g.held = true; };
  const names = (goods) => { const c = {}; for (const k of goods) c[k] = (c[k] || 0) + 1; return Object.entries(c).map(([k, n]) => (GOODS[k] ? GOODS[k].name : '물건') + (n > 1 ? ` ${n}개` : '')); };

  // 길: 앞길을 따라 가운데 길로 나와서 가게 앞이나 문으로
  const here = (g) => ({ x: g.root.position.x - MK.x, z: g.root.position.z - MK.z });
  function route(p, q) {
    const side = (Math.random() - 0.5) * 2, street = (z) => ROW_Z.reduce((a, r) => (Math.abs(r + 2.3 - z) < Math.abs(a + 2.3 - z) ? r : a), ROW_Z[0]) + 2.3, out = [];
    const from = p.z < ROW_Z[0] + STREET ? street(p.z) : null, to = q ? q.z + 2.3 : null;
    if (from != null && from !== to) out.push([p.x, from + side * 0.4], [side, from + side * 0.4]); else if (from != null) out.push([p.x, from + side * 0.4]);
    if (!q) out.push([side * 0.6, GATE_Z]); else { if (from !== to) out.push([side, to + side * 0.4]); out.push([q.x + side * 0.5, to + side * 0.4], [q.x + side * 0.5, q.z + 1.2]); }
    return out;
  }
  const walkLen = (p, via) => via.reduce((a, [x, z]) => ({ d: a.d + Math.hypot(x - a.x, z - a.z), x, z }), { d: 0, x: p.x, z: p.z }).d;
  const leave = (g) => { g.lot = 0; g.step = 'leave'; g.via = route(here(g), null); };
  const enter = (who, mode, lot) => { const g = person(who, (Math.random() - 0.5) * 1.2, GATE_Z); Object.assign(g, { mode, lot, step: 'go', via: route(here(g), LOTS[lot - 1]) }); g.root.rotation.y = Math.PI; guests.push(g); return g; };
  const come = (g, lot) => Object.assign(g, { mode: 'buy', lot, step: 'go', wait: 0, sale: null, said: false, late: 0, via: route(here(g), LOTS[lot - 1]) }); // 벌써 와 있던 손님이 그 가게로 간다
  const busy = (who) => guests.some((g) => g.who === who) || (host && host.who === who) || queue.some((q) => q.who === who);
  const nAv = () => guests.reduce((a, g) => a + g.avs.length, 0);

  // 한 손님이 산 것을 묶는다 (손님맞이로 여러 개를 샀으면 한 줄씩 적혀 있다)
  function groupSales(s) {
    const by = new Map();
    for (const l of s.sold || []) { const k = `${l.w}:${l.t}`, o = by.get(k) || { lot: s.lot, who: l.w, t: l.t, n: 0, goods: [], sum: 0 }; o.n = Math.max(o.n, l.n); o.goods.push(l.g); o.sum += l.p; by.set(k, o); }
    return [...by.values()].sort((a, b) => a.t - b.t);
  }
  const hold = (sale, d) => { const P = pend.get(sale.lot) || {}; for (const k of sale.goods) P[k] = (P[k] || 0) + d; if (Object.values(P).some((n) => n > 0)) pend.set(sale.lot, P); else pend.delete(sale.lot); };
  newSales = () => {
    for (const s of (data && data.stores) || []) {
      const L = groupSales(s), last = seen.get(s.lot), key = `${s.id}`;
      const fresh = last && last.key === key ? L.filter((x) => x.n > last.n) : [];
      seen.set(s.lot, { key, n: L.reduce((a, x) => Math.max(a, x.n), last && last.key === key ? last.n : 0) });
      if (!nearNow) continue;
      for (const sale of fresh) {
        if (host && data.mine && data.mine.lot === s.lot && host.who === sale.who) { const g = host; host = null; if (g.sprite) { g.root.remove(g.sprite); g.sprite = null; } Object.assign(g, { mode: 'carry', lot: s.lot, sale, step: 'thank', wait: 1.8 }); guests.push(g); give(g, sale.goods[0]); talk(g, '고마워요! 또 올게요.', 2.4); continue; } // 내가 직접 맞은 손님
        queue = queue.filter((o) => o.who !== sale.who);
        const w = guests.find((g) => g.who === sale.who);
        if (w ? w.sale && w.step !== 'leave' : nAv() > 9) continue; // 다른 물건을 받는 중이거나 너무 붐비면 셈만 한다
        hold(sale, 1);
        if (!w) enter(sale.who, 'buy', s.lot).sale = sale;
        else if (w.mode === 'buy' && w.lot === s.lot && w.step === 'go') w.sale = sale; // 기다리던 손님
        else { come(w, s.lot); w.sale = sale; }
      }
    }
  };
  function paid(g) { // 물건을 받고 열매를 낸다
    hold(g.sale, -1); g.done = true;
    const q = LOTS[g.lot - 1]; if (q) drawLot(q, storeAt(g.lot));
    give(g, g.sale.goods[0]); g.avs[0].celebrate();
    if (g.coin) g.coin.el.remove();
    g.coin = { el: v.makeLabel(`🍎 +${g.sale.sum}`, 'kv-bubble mk-coin'), t: 0 };
    if (hooks.onSale) hooks.onSale(g.sale, playerDist(g) < 14);
  }
  const playerDist = (g) => { const p = v.player && v.player.root.position; return p ? Math.hypot(p.x - g.root.position.x, p.z - g.root.position.z) : 999; };
  const thanks = (goods) => { const K = GOODS[goods[0]]; return !K || K.eat ? pick(['잘 먹을게요!', '맛있겠다! 고마워요.', '와, 신선해 보여요!']) : pick(['정말 예뻐요!', '집에 놓아야지!', '선물하면 좋아하겠다!']); };
  // 가게 앞에서 하는 일
  function act(g) {
    if (g.step === 'go') {
      if (g.mode === 'look') { talk(g, pick(['오늘은 구경만 할게요.', '우와, 예쁜 가게다!', '무엇을 파는 가게일까?']), 3); g.step = 'seen'; g.wait = 3.6; return; }
      if (g.mode === 'carry') { leave(g); return; }
      if (g.sale) { talk(g, `${names(g.sale.goods).join('랑 ')} 주세요!`, 2.4); g.step = 'ask'; g.wait = 2.2; return; }
      if (!g.said) { g.said = true; talk(g, '무엇을 살까?', 3); }
      g.late = (g.late || 0) + 0.5; g.wait = 0.5; // 서버가 셈할 때까지 기다린다
      if (g.late > 26 && !g.sale) { talk(g, '다음에 또 올게요!', 2.4); g.step = 'seen'; g.wait = 2.2; }
      return;
    }
    if (g.step === 'ask') { paid(g); g.step = 'paid'; g.wait = 1.3; return; }
    if (g.step === 'paid') { talk(g, thanks(g.sale.goods), 2.4); g.step = 'thank'; g.wait = 2.2; return; }
    if (g.step === 'thank') { leave(g); return; }
    if (g.step === 'seen') { const L = g.mode === 'look' && !g.twice ? hasGoods().filter((s) => s.lot !== g.lot) : []; g.twice = true; if (L.length && Math.random() < 0.6) { g.lot = pick(L).lot; g.step = 'go'; g.via = route(here(g), LOTS[g.lot - 1]); } else leave(g); return; }
    g.off = true;
  }
  // 내 가게 앞에서 주인을 기다리는 손님 (손님맞이). 서버가 정한 손님(mine.guest)이 있을 때만 서 있고, 맞고 나면 물건을 들고 돌아간다
  let host = null;
  function tickHost(d) {
    const m = data && data.mine, g = m && m.guest, key = nearNow && g ? `${m.lot}:${g.i}:${g.who}` : '';
    if (host && host.key !== key) { drop(host); host = null; }
    if (!key) return;
    if (!host) {
      const q = LOTS[m.lot - 1]; host = person(g.who, q.x + 1.15, q.z + 0.95);
      const b = new THREE.Sprite(bag); b.scale.set(0.9, 0.9, 1); host.root.add(b); host.sprite = b; host.root.rotation.y = Math.PI * 0.92; host.key = key; host.t = 0;
    }
    host.t += d; host.sprite.position.y = host.top + 0.75 + Math.sin(host.t * 3) * 0.08; host.avs.forEach((a) => a.update(d, false)); labels(host, d);
  }
  function labels(g, d) {
    const on = playerDist(g) < 24, top = g.top;
    if (on) v.placeLabel(g.tag, g.root.position, top); else g.tag.style.display = 'none';
    if (g.bub) { g.bub.life -= d; if (g.bub.life <= 0) { g.bub.el.remove(); g.bub = null; } else if (on) { g.bub.el.style.opacity = String(Math.min(1, g.bub.life / 0.4)); v.placeLabel(g.bub.el, g.root.position, top + 0.5); } else g.bub.el.style.display = 'none'; }
    if (g.coin) { g.coin.t += d; if (g.coin.t > 1.8) { g.coin.el.remove(); g.coin = null; } else { g.coin.el.style.opacity = String(Math.min(1, (1.8 - g.coin.t) / 0.5)); v.placeLabel(g.coin.el, g.root.position, top + 0.55 + g.coin.t * 0.7); } }
  }
  function clearAll() { guests.splice(0).forEach(drop); if (host) { drop(host); host = null; } queue = []; if (pend.size) { pend.clear(); for (const q of LOTS) drawLot(q, storeAt(q.lot)); } }
  // 장터에 들어왔을 때: 오늘 사 간 손님 가운데 가장 가까운 때의 셋이 산 물건을 들고 다닌다
  function arrive() {
    look = 5 + Math.random() * 6; every = 1;
    queue = !openNow() ? [] : ((data && data.stores) || []).flatMap(groupSales).sort((a, b) => b.t - a.t).filter((x, i, L) => L.findIndex((y) => y.who === x.who) === i && LOOKS[x.who]).slice(0, 3).map((x, i) => ({ who: x.who, sale: x, at: 1 + i * 7 }));
  }
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    const d = Math.min(dt || 0.016, 0.1), p = v.player && !v.atHome ? v.player.root.position : null, near = !!p && Math.hypot(p.x - MK.x, p.z - MK.z) < 42;
    if (near !== nearNow) { nearNow = near; if (near) arrive(); else clearAll(); }
    if (!near) return;
    tickHost(d);
    // 사 가는 손님: 가게 앞에서 나와 문으로 간다
    for (const o of queue) o.at -= d;
    if (queue.length && queue[0].at <= 0) {
      const o = queue.shift(), q = LOTS[o.sale.lot - 1], s = storeAt(o.sale.lot);
      if (q && s && !busy(o.who)) { const g = person(o.who, q.x, q.z + 1.3); Object.assign(g, { mode: 'carry', lot: o.sale.lot, sale: o.sale, step: 'thank', wait: 3.2 }); guests.push(g); give(g, o.sale.goods[0]); talk(g, `${s.name || '친구'}네에서 ${josa(names(o.sale.goods)[0], '을', '를')} 샀어요!`, 4); }
    }
    // 사러 오는 손님: 서버가 정한 때에 가게 앞에 닿게 나선다
    every -= d;
    if (every <= 0) {
      every = 1;
      for (const s of (data && data.stores) || []) {
        if (!s.next || !LOOKS[s.next.w] || guests.some((g) => g.mode === 'buy' && g.lot === s.lot)) continue;
        const left = (s.next.t - srvNow()) / 1000;
        if (left < -20 || left > walkLen({ x: 0, z: GATE_Z }, route({ x: 0, z: GATE_Z }, LOTS[s.lot - 1])) / 1.85 + 2) continue;
        queue = queue.filter((o) => o.who !== s.next.w);
        const old = guests.find((g) => g.who === s.next.w);
        if (!old) enter(s.next.w, 'buy', s.lot); else if (!old.sale || old.step === 'leave') come(old, s.lot);
      }
    }
    // 구경하는 손님: 한산할 때만 하나둘
    look -= d;
    if (look <= 0) { look = 9 + Math.random() * 8; const L = hasGoods(), free = WHO.filter((w) => !busy(w)); if (openNow() && L.length && !queue.length && nAv() < 3) enter(pick(free), 'look', pick(L).lot); }
    for (let i = guests.length - 1; i >= 0; i--) {
      const g = guests[i], q = g.root.position, to = g.via[0];
      let moving = false;
      if (g.wait > 0) {
        g.wait -= d;
        const want = g.step === 'thank' ? 0 : Math.PI, df = Math.atan2(Math.sin(want - g.root.rotation.y), Math.cos(want - g.root.rotation.y)); g.root.rotation.y += df * Math.min(1, d * 6);
      } else if (to) {
        const dx = MK.x + to[0] - q.x, dz = MK.z + to[1] - q.z, L = Math.hypot(dx, dz);
        if (L < 0.08) g.via.shift(); else {
          const st = Math.min(L, g.sp * d), want = Math.atan2(dx, dz), df = Math.atan2(Math.sin(want - g.root.rotation.y), Math.cos(want - g.root.rotation.y));
          q.x += (dx / L) * st; q.z += (dz / L) * st; g.root.rotation.y += df * Math.min(1, d * 9); moving = true;
        }
      } else act(g);
      g.avs.forEach((a) => { a.update(d, moving, 0.75); if (g.held && a === g.avs[0]) a.arms[1].rotation.x = -0.95; }); // 산 물건은 앞으로 들어 보인다
      labels(g, d);
      if (g.off) { drop(g); guests.splice(i, 1); }
    }
  });
  return { update, hooks, get guests() { return guests; }, get host() { return host; }, of: storeAt, get data() { return data; } };
}
// 길 찾기 점: 줄마다 앞길과 가게 앞, 가운데 길, 마당
export function storeRoadPoints() {
  const out = [], P = (x, z) => { const w = mkW(x, z); out.push([w.x, w.z]); };
  for (const z of ROW_Z) { for (const x of [-23, -16.95, -9.65, -3, 0, 3, 9.65, 16.95, 23]) P(x, z + 2.2); for (const q of LOTS.filter((l) => l.z === z)) P(q.x, z + 1.3); }
  for (const z of [22, 18.5, 16, 6.5, -3, -12.6]) P(0, z);
  for (const [x, z] of [[-12.4, 22.6], [12.4, 22.6], [-7, 21.8], [7, 21.8], [-7, 16.6], [7, 16.6]]) P(x, z);
  return out;
}
