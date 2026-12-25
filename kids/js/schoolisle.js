// 진숲 어린이 마을 — 진숲 직업학교 건물 (2026-12-25)
// 진숲 주유소 북쪽, 진숲 언덕 가는 큰길 동쪽 풀밭. 붉은 벽돌 학교에 시계탑과 종, 양쪽 창에 불빛, 문 앞 종이 걸린 처마.
// 오른쪽 벽에는 직업 일곱의 그림판, 앞마당에는 안전모 쓴 톱니바퀴 조각과 작업대가 있다. 문(문 id 'school')을 누르면 js/career.js 창이 열린다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { SCHOOL, CRAFTSHOP } from './isles.js';
import { CAREER_IDS, CAREERS } from './career-data.js';

function mk(geo, mat, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
const mat = (c) => (typeof c === 'string' ? toon(c) : c);
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), mat(c), x, y, z); g.add(o); return o; };
const cyl = (g, r0, r1, h, c, x, y, z, seg = 14) => { const o = mk(new THREE.CylinderGeometry(r0, r1, h, seg), mat(c), x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, seg = 10) => { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat(c), x, y, z); g.add(o); return o; };
const lit = (o) => { o.userData.noMerge = true; o.castShadow = false; return o; };
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });

// 벽에 거는 직업 그림판 (한 장의 그림)
function jobsBoard() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 300;
  const x = c.getContext('2d');
  x.fillStyle = '#FFF9EC'; x.fillRect(0, 0, 640, 300);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  CAREER_IDS.forEach((id, i) => {
    const row = i < 4 ? 0 : 1, n = row ? 3 : 4, k = row ? i - 4 : i, cx = 640 / 2 + (k - (n - 1) / 2) * 150, cy = row ? 218 : 80;
    x.fillStyle = CAREERS[id].col; x.beginPath(); x.arc(cx, cy, 56, 0, 7); x.fill();
    x.fillStyle = '#FFFDF7'; x.beginPath(); x.arc(cx, cy, 47, 0, 7); x.fill();
    x.font = '54px sans-serif'; x.fillStyle = '#4E3626'; x.fillText(CAREERS[id].icon, cx, cy + 4);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function clockFace() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#FFFDF7'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill();
  x.lineWidth = 7; x.strokeStyle = '#7A4B34'; x.stroke();
  x.fillStyle = '#7A4B34';
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, r = i % 3 ? 3 : 6; x.beginPath(); x.arc(64 + Math.sin(a) * 47, 64 - Math.cos(a) * 47, r, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildSchool(v, { signMesh }) {
  const S = SCHOOL, W = S.w, D = S.d, H = 2.6, F = D / 2;
  const g = new THREE.Group();
  const brick = '#D98A66', brick2 = '#B96A4B', trim = '#FFF6E6', roof = '#4E7F72', roof2 = '#3E675D', wood = '#8A5A3B', dark = '#4A352A';
  // 몸채와 벽돌 띠
  box(g, W, H, D, brick, 0, H / 2, 0);
  box(g, W + 0.1, 0.4, D + 0.1, brick2, 0, 0.2, 0);
  box(g, W + 0.06, 0.14, D + 0.06, trim, 0, H - 0.1, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(g, i % 2 ? 0.34 : 0.22, 0.3, 0.08, trim, s * (W / 2 - (i % 2 ? 0.17 : 0.11)), 0.6 + i * 0.4, F + 0.02);
  // 맞배지붕 (앞뒤로 기운 두 판)과 박공 벽
  const rise = 1.15, half = D / 2 + 0.35, len = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const s of [-1, 1]) { const p = box(g, W + 0.7, 0.16, len + 0.06, roof, 0, H + rise / 2 + 0.03, (s * half) / 2); p.rotation.x = s * ang; }
  box(g, W + 0.74, 0.2, 0.26, roof2, 0, H + rise + 0.06, 0);
  for (const s of [-1, 1]) {
    const tri = new THREE.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(D / 2, 0); tri.lineTo(0, rise * (D / 2) / half); tri.closePath();
    const m = mk(new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }), toon(brick), s * (W / 2 - 0.06) - 0.06, H, 0);
    m.rotation.y = Math.PI / 2; m.position.set(s * (W / 2) - (s > 0 ? 0.12 : 0), H, 0); g.add(m);
  }
  // 가운데 앞으로 나온 현관과 시계탑
  const PW = 2.5, PF = F + 0.7;
  box(g, PW, H + 0.5, 0.9, brick, 0, (H + 0.5) / 2, F + 0.25);
  box(g, PW + 0.1, 0.4, 0.96, brick2, 0, 0.2, F + 0.25);
  box(g, PW + 0.12, 0.14, 0.98, trim, 0, H + 0.5, F + 0.25);
  const TW = 1.5, TY = H + 0.55;
  box(g, TW, 1.7, TW, brick, 0, TY + 0.85, 0.75);
  box(g, TW + 0.14, 0.14, TW + 0.14, trim, 0, TY + 1.72, 0.75);
  // 종루: 기둥 넷과 노란 종
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.16, 0.8, 0.16, trim, a * 0.58, TY + 2.16, 0.75 + b * 0.58);
  cyl(g, 0.16, 0.3, 0.4, '#E9B93E', 0, TY + 2.2, 0.75, 18); ball(g, 0.17, '#E9B93E', 0, TY + 2.4, 0.75); ball(g, 0.07, dark, 0, TY + 1.97, 0.75, 8);
  const cap = mk(new THREE.ConeGeometry(1.22, 0.95, 4), toon(roof), 0, TY + 3.02, 0.75); cap.rotation.y = Math.PI / 4; g.add(cap);
  ball(g, 0.1, '#E9B93E', 0, TY + 3.55, 0.75, 8);
  // 시계 (바늘은 한국 시각)
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.52, 28), new THREE.MeshBasicMaterial({ map: clockFace(), color: '#F4F1EA' }));
  face.position.set(0, TY + 0.98, 0.75 + TW / 2 + 0.02); face.userData.noMerge = true;
  // 문: 두 짝 나무 문과 둥근 창, 계단
  box(g, 1.5, 2.0, 0.08, dark, 0, 1.0, PF + 0.0);
  for (const s of [-1, 1]) {
    box(g, 0.68, 1.86, 0.08, wood, s * 0.36, 0.97, PF + 0.05);
    box(g, 0.46, 0.5, 0.04, '#A9754F', s * 0.36, 0.55, PF + 0.1);
    ball(g, 0.06, '#E9B93E', s * 0.12, 0.98, PF + 0.13, 8);
  }
  const warm = v.glow('#FFE9B8');
  for (const s of [-1, 1]) lit(box(g, 0.42, 0.56, 0.04, warm, s * 0.36, 1.42, PF + 0.1));
  for (const s of [-1, 1]) box(g, 0.14, 2.1, 0.14, trim, s * 0.82, 1.05, PF + 0.04);
  box(g, 1.8, 0.16, 0.16, trim, 0, 2.08, PF + 0.04);
  box(g, 2.3, 0.1, 0.7, '#D8CDBD', 0, 0.05, PF + 0.4);
  const sg = signMesh('진숲 직업학교', 2.35, { bg: '#FFF9EC', fg: '#2F6A5B', border: '#4E7F72' });
  sg.position.set(0, H + 0.08, PF + 0.03);
  g.add(sg);
  // 양쪽 교실 창 (밤에 불이 켜진다)
  for (const x of [-W / 2 + 1.0, W / 2 - 1.75]) {
    const wide = x < 0 ? 1.25 : 0;
    if (!wide) continue;
    lit(box(g, wide, 1.1, 0.04, warm, x, 1.42, F + 0.03));
    box(g, wide + 0.2, 0.1, 0.12, trim, x, 2.0, F + 0.05); box(g, wide + 0.26, 0.12, 0.2, trim, x, 0.84, F + 0.08);
    for (const s of [-1, 0, 1]) box(g, 0.08, 1.12, 0.08, trim, x + (s * wide) / 2, 1.42, F + 0.05);
    box(g, wide, 0.07, 0.08, trim, x, 1.5, F + 0.05);
    box(g, wide + 0.1, 0.2, 0.26, wood, x, 0.68, F + 0.16);
    for (let i = 0; i < 5; i++) ball(g, 0.11, ['#F28BA8', '#FFD84D', '#FFFFFF'][i % 3], x - wide / 2 + 0.12 + i * ((wide - 0.24) / 4), 0.84, F + 0.18, 8);
  }
  // 오른쪽 벽: 직업 그림판
  const bx = W / 2 - 1.12;
  box(g, 1.96, 1.02, 0.07, wood, bx, 1.42, F + 0.04);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 0.88), new THREE.MeshBasicMaterial({ map: jobsBoard(), color: '#F2F0EA' }));
  board.position.set(bx, 1.42, F + 0.085); board.userData.noMerge = true;
  // 앞마당: 톱니바퀴 조각(안전모를 씌웠다)과 작업대
  const gx = -W / 2 + 0.7, gz = F + 1.35;
  cyl(g, 0.5, 0.6, 0.34, '#CFC4B4', gx, 0.17, gz, 18);
  const gear = new THREE.Group();
  const ring = mk(new THREE.TorusGeometry(0.36, 0.12, 8, 24), toon('#8FA3AD')); gear.add(ring);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, t = mk(new THREE.BoxGeometry(0.17, 0.17, 0.2), toon('#8FA3AD'), Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0); t.rotation.z = a; gear.add(t); }
  gear.position.set(gx, 0.98, gz); gear.rotation.y = 0.3; g.add(gear);
  const helm = mk(new THREE.SphereGeometry(0.36, 20, 10, 0, Math.PI * 2, 0, 1.45), toon('#F6D55C'), gx, 1.5, gz); g.add(helm);
  cyl(g, 0.42, 0.42, 0.05, '#E3BC38', gx, 1.53, gz + 0.04, 22);
  const wx = W / 2 - 0.75, wz = F + 1.3;
  box(g, 1.3, 0.12, 0.62, '#C8935E', wx, 0.72, wz);
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.1, 0.68, 0.1, wood, wx + a * 0.55, 0.34, wz + b * 0.24);
  box(g, 0.5, 0.1, 0.2, '#E8C48E', wx - 0.25, 0.83, wz); // 판자
  const hd = cyl(g, 0.035, 0.035, 0.42, '#A9754F', wx + 0.3, 0.82, wz + 0.05, 8); hd.rotation.z = Math.PI / 2; box(g, 0.1, 0.12, 0.22, '#7E8794', wx + 0.5, 0.85, wz + 0.05); // 망치
  mergeColored(g, VC);
  const hands = new THREE.Group();
  const hand = (w, l, col) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.02), new THREE.MeshBasicMaterial({ color: col })); o.geometry.translate(0, l / 2 - 0.04, 0); o.userData.noMerge = true; hands.add(o); return o; };
  const hh = hand(0.055, 0.27, '#4A352A'), mh = hand(0.04, 0.4, '#4A352A');
  hands.position.set(0, TY + 0.98, 0.75 + TW / 2 + 0.04);
  g.add(face, board, hands);
  const tick = () => { const d = new Date(Date.now() + 9 * 3600000), m = d.getUTCMinutes(), h = d.getUTCHours() % 12 + m / 60; mh.rotation.z = -(m / 60) * Math.PI * 2; hh.rotation.z = -(h / 12) * Math.PI * 2; };
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 20000);
  v.spot('school', '진숲 직업학교', g, { x: S.x, z: S.z, rot: S.rot, door: PF + 0.95, hw: W / 2 + 0.05, hd: F + 0.45 });
  v.addObstacleCircle(S.x + gx, S.z + gz, 0.62);
  v.addObstacleBox(S.x + wx, S.z + wz, 0.7, 0.36, 0);
  buildCraftShop(v, signMesh);
  return { tick };
}

// 작업실: 학교 동쪽의 지붕 있는 작업장. 뒷벽에 연장 걸이, 작업대 위에 만들던 작품 (문 id 'craft')
function buildCraftShop(v, signMesh) {
  const S = CRAFTSHOP, g = new THREE.Group(), hw = S.w / 2, hd = S.d / 2, wood = '#8A5A3B', post = '#A9754F', roof = '#E0A24A', trim = '#FFF6E6';
  box(g, S.w + 0.2, 0.08, S.d + 0.3, '#D8CDBD', 0, 0.04, 0);
  box(g, S.w - 0.1, 1.95, 0.1, '#C8935E', 0, 1.0, -hd + 0.1); for (let i = 1; i < 5; i++) box(g, S.w - 0.1, 0.03, 0.11, wood, 0, i * 0.4, -hd + 0.105);
  for (const s of [-1, 1]) { box(g, 0.13, 2.05, 0.13, post, s * (hw - 0.08), 1.03, hd - 0.1); box(g, 0.13, 2.4, 0.13, post, s * (hw - 0.08), 1.2, -hd + 0.1); }
  // 뒤가 높은 지붕과 줄무늬 차양
  const r = box(g, S.w + 0.4, 0.1, S.d + 0.55, roof, 0, 2.3, 0.04); r.rotation.x = 0.15;
  for (let i = 0; i < 9; i++) box(g, (S.w + 0.4) / 9, 0.2, 0.05, i % 2 ? trim : '#E8604C', -(S.w + 0.4) / 2 + ((i + 0.5) * (S.w + 0.4)) / 9, 2.03, hd + 0.31);
  // 연장 걸이: 톱, 망치, 스패너
  box(g, 1.7, 0.7, 0.04, '#6B4A35', 0, 1.45, -hd + 0.18);
  box(g, 0.42, 0.13, 0.02, '#D5DBE0', -0.5, 1.5, -hd + 0.22); box(g, 0.13, 0.17, 0.05, '#E8604C', -0.76, 1.5, -hd + 0.22);
  box(g, 0.05, 0.36, 0.04, '#D9AE78', -0.02, 1.42, -hd + 0.22); box(g, 0.22, 0.1, 0.07, '#7E8794', -0.02, 1.62, -hd + 0.23);
  box(g, 0.06, 0.34, 0.03, '#B9C0C6', 0.45, 1.44, -hd + 0.22); const w0 = mk(new THREE.TorusGeometry(0.08, 0.03, 6, 14, 4.6), toon('#B9C0C6'), 0.45, 1.67, -hd + 0.22); w0.rotation.z = 2.4; g.add(w0);
  // 작업대와 만들던 것
  box(g, 1.9, 0.1, 0.72, '#D9AE78', 0, 0.8, -0.18); for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.1, 0.74, 0.1, wood, a * 0.84, 0.41, -0.18 + b * 0.27); box(g, 1.6, 0.06, 0.5, wood, 0, 0.3, -0.18);
  box(g, 0.3, 0.2, 0.3, '#C99862', -0.5, 0.43, -0.18); box(g, 0.36, 0.16, 0.3, '#5FA9E0', 0.35, 0.41, -0.18);
  cyl(g, 0.17, 0.17, 0.02, trim, 0.55, 0.86, -0.12, 20); cyl(g, 0.14, 0.14, 0.12, '#F2D9A8', 0.55, 0.93, -0.12, 20); cyl(g, 0.145, 0.145, 0.04, '#FFFFFF', 0.55, 1.0, -0.12, 20); for (let i = 0; i < 5; i++) ball(g, 0.03, '#E8394B', 0.55 + Math.cos(i * 1.257) * 0.09, 1.04, -0.12 + Math.sin(i * 1.257) * 0.09, 8);
  box(g, 0.42, 0.08, 0.2, '#E8483C', -0.45, 0.95, -0.1); box(g, 0.24, 0.08, 0.17, '#CFE9F6', -0.47, 1.03, -0.1); for (const a of [-0.14, 0.14]) for (const s of [-1, 1]) { const q = cyl(g, 0.055, 0.055, 0.04, '#3A3A40', -0.45 + a, 0.905, -0.1 + s * 0.1, 12); q.rotation.x = Math.PI / 2; }
  lit(ball(g, 0.1, v.glow('#FFE9B8'), 0, 1.95, 0.1, 12)); cyl(g, 0.012, 0.012, 0.28, wood, 0, 2.15, 0.1, 6);
  mergeColored(g, VC);
  const sg = signMesh('작업실', 1.15, { bg: '#FFF9EC', fg: '#8A4B1F', border: '#E0A24A' }); sg.position.set(0, 2.42, hd + 0.3); g.add(sg);
  v.spot('craft', '작업실', g, { x: S.x, z: S.z, rot: 0, door: hd + 0.75, hw: hw + 0.05, hd: hd });
}
