// 진숲 어린이 마을 — 서핑보드 모양 (2026-12-27): 3D 보드와 가게에서 보여 줄 그림. 종류, 색, 무늬는 surf-data.js
// 보드는 +z가 앞(코), 물에 닿는 바닥이 y 0쯤이다. 코는 위로 살짝 들렸다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { BOARDS, BOARD_COLORS, DECKS } from './surf-data.js';

// 앞뒤 자리 t(꼬리 0, 코 1)에서 반너비 (가장 넓은 곳이 1)
export function outline(B, t) {
  const m = 0.5 + 0.04 * B.nose;
  if (t >= m) { const u = (t - m) / (1 - m); return Math.pow(Math.max(0, 1 - Math.pow(u, 2 + 1.4 * B.nose)), 0.5 + 0.35 * (1 - B.nose)); }
  const u = (m - t) / m, tail = B.tail === 'square' ? 0.62 : B.tail === 'swallow' ? 0.66 : 0.34;
  return tail + (1 - tail) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.3)));
}
const dark = '#3B3B42';
// 위에서 본 그림: 가로 S, 세로 S×3.2. pad면 둘레를 비우고 윤곽선을 그린다 (가게 그림)
export function drawBoard(ctx, W, H, kind, color = 0, deck = 0, line = false) {
  const B = BOARDS[kind] || BOARDS.sponge, [, base, trim] = BOARD_COLORS[color] || BOARD_COLORS[0], id = (DECKS[deck] || DECKS[0])[1], sp = kind === 'sponge';
  const L = line ? H * 0.94 : H, mw = line ? W * 0.44 : W * 0.5, y0 = (H - L) / 2, Y = (t) => y0 + (1 - t) * L;
  ctx.save();
  if (line) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) ctx.lineTo(W / 2 + outline(B, i / 40) * mw, Y(i / 40) - (i ? 0 : 0));
    for (let i = 40; i >= 0; i--) ctx.lineTo(W / 2 - outline(B, i / 40) * mw, Y(i / 40));
    if (B.tail === 'swallow') ctx.lineTo(W / 2, Y(0.09));
    ctx.closePath();
    ctx.lineWidth = W * 0.05; ctx.strokeStyle = dark; ctx.lineJoin = 'round'; ctx.stroke(); ctx.clip();
  }
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
  if (sp) { ctx.fillStyle = trim; ctx.fillRect(0, 0, W, Y(0.72) - 0); ctx.fillStyle = base; ctx.fillRect(0, 0, W, Y(0.8)); }
  const c = W / 2;
  if (id === 'stripe') { ctx.fillStyle = trim; ctx.fillRect(c - W * 0.13, 0, W * 0.26, H); ctx.fillStyle = base; ctx.fillRect(c - W * 0.05, 0, W * 0.1, H); }
  else if (id === 'wave') { ctx.fillStyle = trim; for (const t of [0.78, 0.62, 0.46]) { ctx.beginPath(); ctx.moveTo(0, Y(t)); for (let i = 0; i <= 24; i++) ctx.lineTo((i / 24) * W, Y(t) + Math.sin((i / 24) * Math.PI * 4) * W * 0.09); for (let i = 24; i >= 0; i--) ctx.lineTo((i / 24) * W, Y(t - 0.045) + Math.sin((i / 24) * Math.PI * 4) * W * 0.09); ctx.closePath(); ctx.fill(); } }
  else if (id === 'sun') { const y = Y(0.62); ctx.fillStyle = trim; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(c, y); ctx.lineTo(c + Math.cos(a - 0.12) * W, y + Math.sin(a - 0.12) * W); ctx.lineTo(c + Math.cos(a + 0.12) * W, y + Math.sin(a + 0.12) * W); ctx.fill(); } ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(c, y, W * 0.24, 0, 7); ctx.fill(); }
  else if (id === 'flower') for (const [x, t, r] of [[0.32, 0.74, 0.15], [0.68, 0.6, 0.17], [0.36, 0.46, 0.14]]) { ctx.fillStyle = trim; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - 1.57; ctx.beginPath(); ctx.arc(x * W + Math.cos(a) * r * W * 0.75, Y(t) + Math.sin(a) * r * W * 0.75, r * W * 0.55, 0, 7); ctx.fill(); } ctx.fillStyle = '#F9C846'; ctx.beginPath(); ctx.arc(x * W, Y(t), r * W * 0.42, 0, 7); ctx.fill(); }
  else if (id === 'fish') for (const [x, t, f] of [[0.46, 0.72, 1], [0.54, 0.57, -1], [0.46, 0.42, 1]]) { const y = Y(t), r = W * 0.2; ctx.fillStyle = trim; ctx.beginPath(); ctx.ellipse(x * W, y, r, r * 0.6, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x * W - f * r * 0.8, y); ctx.lineTo(x * W - f * r * 1.7, y - r * 0.55); ctx.lineTo(x * W - f * r * 1.7, y + r * 0.55); ctx.fill(); ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(x * W + f * r * 0.5, y - r * 0.12, r * 0.13, 0, 7); ctx.fill(); }
  if (!sp) { ctx.fillStyle = 'rgba(90,60,40,.5)'; ctx.fillRect(c - W * 0.012, 0, W * 0.024, H); } // 가운데 심
  ctx.fillStyle = dark; ctx.globalAlpha = 0.85; ctx.beginPath(); // 발판
  ctx.rect(c - W * 0.24, Y(0.2), W * 0.48, L * 0.1); ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
}
const texes = new Map(), geos = new Map();
function deckTex(kind, color, deck) {
  const key = `${kind}.${color}.${deck}`;
  if (texes.has(key)) return texes.get(key);
  const c = document.createElement('canvas'); c.width = 128; c.height = 512;
  drawBoard(c.getContext('2d'), 128, 512, kind, color, deck);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() });
  texes.set(key, m);
  return m;
}
export const THICK = 0.09;
const rocker = (t) => 0.11 * Math.pow(Math.max(0, (t - 0.55) / 0.45), 2.2) + 0.035 * Math.pow(Math.max(0, (0.25 - t) / 0.25), 2);
function boardGeo(kind) {
  if (geos.has(kind)) return geos.get(kind);
  const B = BOARDS[kind], N = 28, M = 16, P = [], UV = [], I = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = Math.max(0.004, outline(B, t)) * B.w * 0.5, th = THICK * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.9 + 0.08))));
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), X = Math.sign(x) * Math.pow(Math.abs(x), 0.8) * w;
      const z = (t - 0.5) * B.len + (B.tail === 'swallow' ? 0.17 * Math.max(0, 1 - t / 0.16) * (1 - Math.abs(x)) : 0);
      P.push(X, rocker(t) + th * 0.5 + (y > 0 ? 0.45 : 0.55) * y * th, z);
      UV.push(0.5 + X / B.w, y > -0.15 ? t : 0.5 + (t - 0.5) * 0.02); // 바닥은 한 빛깔
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  geos.set(kind, g);
  return g;
}
export function buildBoard(kind, color = 0, deck = 0) {
  if (!BOARDS[kind]) kind = 'sponge';
  const B = BOARDS[kind], g = new THREE.Group(), m = new THREE.Mesh(boardGeo(kind), deckTex(kind, color, deck));
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  const fin = toon(BOARD_COLORS[color] ? BOARD_COLORS[color][2] : '#FFFDF7'), z0 = -B.len * 0.42;
  const put = (x, z, k) => { const s = new THREE.Shape(); s.moveTo(-0.1, 0); s.quadraticCurveTo(-0.13, -0.12, -0.17, -0.18); s.quadraticCurveTo(-0.02, -0.13, 0.07, 0); const f = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), fin); f.rotation.y = -Math.PI / 2; f.position.set(x, 0.025, z); f.scale.setScalar(k); g.add(f); };
  if (B.fins !== 2) put(0, z0, 1);
  if (B.fins > 1) for (const s of [-1, 1]) put(s * B.w * 0.27, z0 + 0.2, 0.75);
  g.userData = { kind, color, deck, len: B.len };
  return g;
}
export function boardPic(kind, color, deck, h = 150) {
  const c = document.createElement('canvas'), H = h * 2, W = Math.round(H * 0.3);
  c.width = W; c.height = H; c.style.height = `${h}px`; c.style.width = `${W / 2}px`; c.className = 'sf-pic'; c.setAttribute('aria-hidden', 'true');
  const B = BOARDS[kind], k = B.len / 2.85, x = c.getContext('2d');
  x.translate((W * (1 - (B.w / 0.6) * 0.98)) / 2, (H * (1 - k)) / 2);
  drawBoard(x, W * (B.w / 0.6) * 0.98, H * k, kind, color, deck, true);
  return c;
}
