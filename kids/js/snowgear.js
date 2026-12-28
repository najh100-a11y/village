// 진숲 어린이 마을 — 스키장 탈것 모양 (2026-12-28): 스키, 스노보드, 눈썰매, 튜브, 봅슬레이, 루지, 스켈레톤
// 3D 모양과 가게에서 보여 줄 그림. 색과 무늬는 js/snow-data.js. +z가 앞, 눈에 닿는 바닥이 y 0이다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { COLORS, PATTERNS } from './snow-data.js';

const INK = '#3B3B42';
const starAt = (x, cx, cy, r, n = 5, k = 0.45) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * k : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); };
export function flakeAt(x, cx, cy, r, w) { x.save(); x.translate(cx, cy); x.lineWidth = w; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r); x.moveTo(0, -r * 0.55); x.lineTo(r * 0.28, -r * 0.8); x.moveTo(0, -r * 0.55); x.lineTo(-r * 0.28, -r * 0.8); x.stroke(); x.rotate(Math.PI / 3); } x.restore(); }
// 네모 칸 W×H를 색과 무늬로 칠한다 (위쪽이 앞)
export function paint(x, W, H, color = 0, pat = 0) {
  const [, base, trim] = COLORS[color] || COLORS[0], id = (PATTERNS[pat] || PATTERNS[0])[1], c = W / 2;
  x.fillStyle = base; x.fillRect(0, 0, W, H); x.fillStyle = trim; x.strokeStyle = trim;
  if (id === 'stripe') { x.fillRect(c - W * 0.16, 0, W * 0.12, H); x.fillRect(c + W * 0.04, 0, W * 0.12, H); }
  else if (id === 'flake') { const r = W * 0.3; for (let y = H * 0.1, i = 0; y < H; y += r * 2.4, i++) flakeAt(x, c + (i % 2 ? 1 : -1) * W * 0.1, y, r, W * 0.05); }
  else if (id === 'bolt') { x.beginPath(); const n = Math.max(3, Math.round(H / W / 1.1)); for (let i = 0; i <= n; i++) x.lineTo(c + (i % 2 ? 1 : -1) * W * 0.26, (H * i) / n); for (let i = n; i >= 0; i--) x.lineTo(c + (i % 2 ? 1 : -1) * W * 0.26 + W * 0.2, (H * i) / n); x.closePath(); x.fill(); }
  else if (id === 'star') { const r = W * 0.24; for (let y = H * 0.08, i = 0; y < H; y += r * 2.5, i++) starAt(x, c + (i % 2 ? 1 : -1) * W * 0.16, y, r); }
  else if (id === 'peak') { for (let y = H * 0.94, i = 0; y > -W; y -= W * 0.95, i++) { x.beginPath(); x.moveTo(0, y); x.lineTo(W * 0.3, y - W * 0.55); x.lineTo(W * 0.5, y - W * 0.25); x.lineTo(W * 0.74, y - W * 0.68); x.lineTo(W, y); x.closePath(); x.fill(); } }
}
const mats = new Map();
function skin(color, pat, W = 128, H = 512, rep = null) {
  const k = `${color}.${pat}.${W}.${H}.${rep || ''}`; if (mats.has(k)) return mats.get(k);
  const c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d'), W, H, color, pat);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  const m = new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient(), side: THREE.DoubleSide }); mats.set(k, m); return m;
}
const mk = (geo, c, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof c === 'string' ? toon(c) : c); o.position.set(x, y, z); o.castShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), c, x, y, z);
const tube = (pts, r, c, n = 24) => mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 6), c);

// 납작한 판: 앞뒤 자리 t(0 뒤, 1 앞)에 너비 w(t), 들림 y(t)
const geos = new Map();
function plank(key, len, th, w, y) {
  if (geos.has(key)) return geos.get(key);
  const N = 26, P = [], U = [], I = [];
  for (let i = 0; i <= N; i++) { const t = i / N, z = (t - 0.5) * len, q = Math.max(0.004, w(t)), h = y(t); for (const [s, d] of [[-1, th], [1, th], [1, 0], [-1, 0]]) { P.push(s * q, h + d, z); U.push(s < 0 ? 1 : 0, t); } }
  for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 0]]) I.push(a + p, b + p, a + q, a + q, b + p, b + q); }
  I.push(0, 1, 2, 0, 2, 3); const e = N * 4; I.push(e, e + 2, e + 1, e, e + 3, e + 2);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); geos.set(key, g); return g;
}
const bend = (t, a, b) => a * Math.pow(Math.max(0, (t - 0.84) / 0.16), 2) + b * Math.pow(Math.max(0, (0.12 - t) / 0.12), 2);
const skiGeo = () => plank('ski', 1.5, 0.03, (t) => (0.052 + 0.02 * Math.pow(Math.abs(t - 0.45) * 2, 2)) * (t > 0.93 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.93) / 0.07, 2))) : 1), (t) => bend(t, 0.17, 0.02));
const jumpGeo = () => plank('jski', 1.95, 0.03, (t) => 0.07 * (t > 0.95 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.95) / 0.05, 2))) : 1), (t) => bend(t, 0.2, 0));
const round = (t, k) => { const a = t < k ? (k - t) / k : t > 1 - k ? (t - 1 + k) / k : 0; return Math.sqrt(Math.max(0, 1 - a * a)); };
const boardGeo = () => plank('board', 1.42, 0.035, (t) => (0.135 + 0.02 * Math.pow(Math.abs(t - 0.5) * 2, 2)) * round(t, 0.13), (t) => 0.1 * (Math.pow(Math.max(0, (t - 0.82) / 0.18), 2) + Math.pow(Math.max(0, (0.18 - t) / 0.18), 2)));

// 움직이는 조각은 parts에 담는다 (스키 두 짝)
export function buildGear(kind, color = 0, pat = 0) {
  const g = new THREE.Group(), col = (COLORS[color] || COLORS[0])[1], trim = (COLORS[color] || COLORS[0])[2]; g.userData.parts = {};
  if (kind === 'ski' || kind === 'jski') {
    const two = [-1, 1].map((s) => { const q = new THREE.Group(); q.add(mk(kind === 'ski' ? skiGeo() : jumpGeo(), skin(color, pat, 64, 640)), box(0.1, 0.05, 0.3, INK, 0, 0.055, -0.03), box(0.08, 0.05, 0.06, trim, 0, 0.09, 0.12), box(0.08, 0.06, 0.07, trim, 0, 0.09, -0.16)); q.position.x = -s * 0.115; g.add(q); return q; }); // [왼발, 오른발]
    g.userData.parts.skis = two.reverse();
  } else if (kind === 'board') {
    g.add(mk(boardGeo(), skin(color, pat)));
    for (const z of [-0.24, 0.24]) { const b = new THREE.Group(); b.add(box(0.3, 0.02, 0.15, INK, 0, 0.045, 0), box(0.05, 0.12, 0.15, INK, z > 0 ? 0.13 : 0.13, 0.1, 0), box(0.24, 0.04, 0.05, trim, 0, 0.12, 0.02)); b.position.z = z; b.rotation.y = z > 0 ? 0.2 : -0.1; g.add(b); }
  } else if (kind === 'sled') {
    const hull = plank('sled', 1.16, 0.05, (t) => 0.27 * (t > 0.8 ? Math.sqrt(Math.max(0.12, 1 - Math.pow((t - 0.8) / 0.2, 2) * 0.75)) : 1), (t) => 0.1 + 0.26 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2)); g.add(mk(hull, skin(color, pat, 128, 256)));
    for (const s of [-1, 1]) { const rail = tube([[s * 0.2, 0.015, -0.55], [s * 0.2, 0.01, 0.1], [s * 0.2, 0.03, 0.4], [s * 0.19, 0.16, 0.6], [s * 0.17, 0.32, 0.6]], 0.022, INK); g.add(rail, box(0.05, 0.07, 0.94, trim, s * 0.27, 0.17, -0.1), box(0.03, 0.1, 0.05, INK, s * 0.2, 0.06, -0.35), box(0.03, 0.1, 0.05, INK, s * 0.2, 0.06, 0.15)); }
    g.add(tube([[-0.15, 0.36, 0.55], [-0.16, 0.42, 0.3], [0, 0.46, 0.12], [0.16, 0.42, 0.3], [0.15, 0.36, 0.55]], 0.014, '#F4E3B8'));
  } else if (kind === 'tube') {
    const t = new THREE.TorusGeometry(0.46, 0.21, 14, 30); t.rotateX(Math.PI / 2); g.add(mk(t, skin(color, pat, 128, 128, [6, 1]), 0, 0.2, 0));
    const f = new THREE.CircleGeometry(0.34, 20); f.rotateX(-Math.PI / 2); g.add(mk(f, INK, 0, 0.08, 0)); for (const s of [-1, 1]) g.add(tube([[s * 0.5, 0.4, -0.12], [s * 0.54, 0.48, 0], [s * 0.5, 0.4, 0.12]], 0.022, INK, 8));
  } else if (kind === 'bob') {
    // 앞이 둥글게 모이는 껍데기: 옆모습을 자리마다 다르게 잡는다. 위는 트여 있다
    const N = 18, M = 12, P = [], U = [], I = [], L = 2.3; for (let i = 0; i <= N; i++) { const t = i / N, z = (t - 0.5) * L, nose = Math.max(0, (t - 0.6) / 0.4), w = 0.36 * Math.sqrt(Math.max(0.01, 1 - nose * nose * 0.98)), hh = 0.52 * (1 - 0.62 * nose * nose), open = t > 0.62 ? 1 : 0.8; for (let j = 0; j <= M; j++) { const a = -Math.PI * 0.5 * (1 + open) + ((Math.PI * (1 + open)) * j) / M, x = Math.sin(a) * w * (1 - 0.1 * Math.max(0, -Math.cos(a))), y = 0.1 + hh * 0.5 - Math.cos(a) * hh * 0.5 + nose * 0.04; P.push(x, y, z); U.push(j / M, t); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, d = a + M + 1, f = d + 1; I.push(a, d, b, b, d, f); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); g.add(mk(q, skin(color, pat, 256, 512)));
    g.add(box(0.5, 0.03, 1.4, INK, 0, 0.16, -0.35), box(0.6, 0.46, 0.05, col, 0, 0.36, -1.12)); for (const s of [-1, 1]) { g.add(box(0.05, 0.12, 0.5, '#C9D3DF', s * 0.2, 0.06, 0.42), box(0.05, 0.12, 0.6, '#C9D3DF', s * 0.24, 0.06, -0.7), box(0.06, 0.05, 0.62, trim, s * 0.37, 0.34, -0.25)); } g.add(tube([[-0.24, 0.55, -1.14], [-0.24, 0.72, -1.24], [0.24, 0.72, -1.24], [0.24, 0.55, -1.14]], 0.022, INK));
  } else if (kind === 'luge') {
    g.add(mk(plank('luge', 1.05, 0.04, (t) => 0.17 + 0.03 * Math.sin(t * Math.PI), (t) => 0.13 + 0.05 * Math.pow(1 - t, 2)), skin(color, pat, 128, 256))); for (const s of [-1, 1]) g.add(tube([[s * 0.19, 0.03, -0.55], [s * 0.2, 0.012, -0.1], [s * 0.2, 0.012, 0.35], [s * 0.17, 0.12, 0.66], [s * 0.13, 0.28, 0.78]], 0.028, trim), box(0.05, 0.1, 0.06, INK, s * 0.19, 0.08, -0.3), box(0.05, 0.1, 0.06, INK, s * 0.19, 0.08, 0.25));
  } else if (kind === 'skel') {
    g.add(mk(plank('skel', 0.95, 0.05, () => 0.19, () => 0.09), skin(color, pat, 128, 256))); for (const s of [-1, 1]) g.add(tube([[s * 0.17, 0.05, -0.5], [s * 0.17, 0.015, -0.2], [s * 0.17, 0.015, 0.25], [s * 0.17, 0.06, 0.5]], 0.018, '#C9D3DF'), tube([[s * 0.2, 0.12, -0.2], [s * 0.27, 0.14, -0.1], [s * 0.27, 0.14, 0.12], [s * 0.2, 0.12, 0.22]], 0.02, INK, 10)); for (const z of [-0.47, 0.47]) g.add(box(0.42, 0.06, 0.06, INK, 0, 0.12, z));
  }
  return g;
}
// 스키 폴 하나 (손에 쥔다: 손잡이가 원점, 아래로 뻗는다)
export function buildPole(color = 0) { const g = new THREE.Group(), trim = (COLORS[color] || COLORS[0])[1], c = new THREE.CylinderGeometry(0.014, 0.01, 0.86, 6); c.translate(0, -0.38, 0); const b = new THREE.CylinderGeometry(0.05, 0.05, 0.015, 10); g.add(mk(c, '#C9D3DF'), mk(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 6), INK, 0, 0.02, 0), mk(b, trim, 0, -0.72, 0)); return g; }
// 가게 그림: W×H 칸에 비스듬히 놓인 탈것
export function drawGear(x, W, H, kind, color = 0, pat = 0) {
  const [, base, trim] = COLORS[color] || COLORS[0], lw = Math.max(2, W * 0.018);
  const shape = (cx, cy, w, h, rot, path) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const q = c.getContext('2d'); q.save(); path(q, c.width, c.height); q.clip(); paint(q, c.width, c.height, color, pat); q.restore(); path(q, c.width, c.height); q.lineWidth = lw; q.strokeStyle = INK; q.lineJoin = 'round'; q.stroke(); x.save(); x.translate(cx, cy); x.rotate(rot); x.drawImage(c, -w / 2, -h / 2); return () => x.restore(); };
  const pill = (r0, r1) => (q, w, h) => { const m = lw; q.beginPath(); q.moveTo(m, r0); q.quadraticCurveTo(m, m, w / 2, m); q.quadraticCurveTo(w - m, m, w - m, r0); q.lineTo(w - m, h - r1); q.quadraticCurveTo(w - m, h - m, w / 2, h - m); q.quadraticCurveTo(m, h - m, m, h - r1); q.closePath(); };
  x.clearRect(0, 0, W, H); x.lineCap = 'round';
  const dark = (a, b, w, h) => { x.fillStyle = INK; x.beginPath(); x.roundRect(a, b, w, h, h * 0.3); x.fill(); };
  if (kind === 'ski') for (const s of [-1, 1]) { const done = shape(W / 2 + s * W * 0.13, H / 2, W * 0.15, H * 0.92, 0.12, pill(H * 0.16, H * 0.03)); dark(-W * 0.055, -H * 0.03, W * 0.11, H * 0.12); done(); }
  else if (kind === 'board') { const done = shape(W / 2, H / 2, W * 0.36, H * 0.94, 0.16, pill(H * 0.15, H * 0.15)); dark(-W * 0.14, -H * 0.2, W * 0.28, H * 0.075); dark(-W * 0.14, H * 0.12, W * 0.28, H * 0.075); done(); }
  else if (kind === 'sled') { const done = shape(W / 2, H * 0.52, W * 0.6, H * 0.84, 0.1, pill(H * 0.3, H * 0.06)); x.strokeStyle = trim; x.lineWidth = W * 0.035; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * W * 0.22, -H * 0.12); x.lineTo(s * W * 0.22, H * 0.34); x.stroke(); } x.strokeStyle = INK; x.lineWidth = lw; x.beginPath(); x.moveTo(-W * 0.12, -H * 0.33); x.quadraticCurveTo(0, H * 0.02, W * 0.12, -H * 0.33); x.stroke(); done(); }
  else if (kind === 'tube') { const r = Math.min(W, H) * 0.44, done = shape(W / 2, H / 2, r * 2, r * 2, 0.2, (q, w) => { q.beginPath(); q.arc(w / 2, w / 2, w / 2 - lw, 0, 7); }); x.fillStyle = INK; x.beginPath(); x.arc(0, 0, r * 0.42, 0, 7); x.fill(); x.lineWidth = r * 0.09; x.strokeStyle = INK; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * 0.7, 0, r * 0.13, -1.3, 1.3, s < 0); x.stroke(); } done(); }
  else { const done = shape(W / 2, H / 2, W * 0.5, H * 0.94, 0.12, pill(H * 0.34, H * 0.05)); x.fillStyle = INK; x.beginPath(); x.roundRect(-W * 0.15, -H * 0.06, W * 0.3, H * 0.42, W * 0.08); x.fill(); x.fillStyle = trim; x.fillRect(-W * 0.26, 0, W * 0.05, H * 0.2); x.fillRect(W * 0.21, 0, W * 0.05, H * 0.2); done(); }
  void base;
}
