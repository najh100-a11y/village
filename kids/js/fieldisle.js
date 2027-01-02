// 진숲 어린이 마을 — 마을 들판 (2026-12-08)
// 시내 서북서쪽 큰길 끝. 가운데 큰 흙길 양쪽으로 땅 24칸이 있다: 북쪽(입구에서 보아 오른쪽) 밭 12칸, 남쪽 첫 줄 밭 4칸, 남쪽 둘째·셋째 줄 논 8칸.
// 땅 한 칸에는 작물이 6포기씩 4줄(24포기) 자란다. 논 바깥(남쪽 끝)에 수로가 있고, 수로 동쪽 끝에 작은 못과 물레방아가 있다.
// 입구 마당에 농기구 가게(괭이, 물뿌리개, 낫을 사거나 빌리고, 경운기, 스프링클러, 콤바인을 하루 빌린다)와 들판 관리소(땅 사기, 빌리기)가 있다.
// 땅 모습(갈았는지, 물을 댔는지, 무엇이 얼마나 자랐는지, 잡초, 거둔 줄)은 서버(kids_field)가 준 것으로 그린다 (update).
// 자리: 들판 가운데에서 입구 쪽이 a(+), 그 오른쪽 90도가 b(+)인 들판 좌표로 적는다 (fieldW로 마을 좌표로 바꾼다).
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { FIELD_ISLE, makeIsle, makeTree } from './isles.js';
import { mergeStatic, mergeColored } from './merge.js';
import { buildPlant } from './home.js';
import { hasPack, put as putModel } from './models.js';
import { townHouse, palette } from './townkit.js';

const I = FIELD_ISLE;
const D2R = Math.PI / 180;
const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const UA = { x: -Math.cos(I.deg * D2R), z: -Math.sin(I.deg * D2R) }; // 입구(시내) 쪽
const VB = { x: -UA.z, z: UA.x };
export const FIELD_ROT = Math.atan2(-UA.z, UA.x); // 들판 묶음의 rotation.y (들판 a축이 마을 UA, b축이 VB)
export function fieldW(a, b) { return { x: I.x + a * UA.x + b * VB.x, z: I.z + a * UA.z + b * VB.z }; }
export const PLOT_W = 4.8, PLOT_D = 3.4; // 땅 한 칸 (a 방향 길이, b 방향 깊이)
const COLS = [4.5, -1.7, -7.9, -14.1]; // 입구 쪽부터
const ROWS = [2.9, 7.7, 12.5]; // 가운데 길에서 바깥쪽으로
const A_W = -17.2, A_E = 7.6; // 땅 둘레 길 (서쪽 끝, 동쪽 끝)
const CANAL = { a0: -17.4, a1: 8.6, b: 14.9, hw: 0.4 }; // 논 바깥 수로
const POND = { a: 10.3, b: 13.4, r: 1.7 };
export const FIELD_GATE_A = 22.6;
const TOOLS_AT = { a: 15.4, b: -7.4 }, OFFICE_AT = { a: 15.4, b: 7.4 };
// 지도(js/guide.js)가 쓰는 자리
export const FIELD_MAP = { aW: A_W, aE: A_E, canal: CANAL, pond: POND, tools: TOOLS_AT, office: OFFICE_AT, toolsHW: [2.55, 1.95], officeHW: [2.2, 1.75] };

// 땅 24칸: id, 종류(dry 밭, paddy 논), 이름, 들판 좌표, 문(가운데 길 쪽 흙길 위)
export const PLOTS = [];
{
  const add = (id, kind, a, b) => {
    const side = Math.sign(b), db = side * (Math.abs(b) - PLOT_D / 2 - 0.55);
    const w = fieldW(a, b), d = fieldW(a, db);
    PLOTS.push({ id, kind, name: kind === 'paddy' ? `논 ${id - 16}` : `밭 ${id}`, a, b, side, x: w.x, z: w.z, door: d, doorB: db });
  };
  for (let r = 0; r < 3; r++) COLS.forEach((a, c) => add(r * 4 + c + 1, 'dry', a, -ROWS[r]));
  COLS.forEach((a, c) => add(13 + c, 'dry', a, ROWS[0]));
  for (let r = 1; r < 3; r++) COLS.forEach((a, c) => add(17 + (r - 1) * 4 + c, 'paddy', a, ROWS[r]));
  PLOTS.sort((p, q) => p.id - q.id);
}
export const plotById = (id) => PLOTS[id - 1];
// 길 그물에 쓸 점들: 가운데 길, 둘레 길, 줄 사이 길, 땅 문 앞, 마당
export function fieldRoadPoints() {
  const out = [], P = (a, b) => { const w = fieldW(a, b); out.push([w.x, w.z]); };
  for (let a = -17; a <= 21; a += 3) P(a, 0);
  const cross = [A_E, 1.4, -4.8, -11.0, A_W];
  for (const a of cross) for (const b of [-14.9, -10.1, -5.3, 5.3, 10.1]) P(a, b);
  for (const p of PLOTS) out.push([p.door.x, p.door.z]);
  for (const [a, b] of [[TOOLS_AT.a, -4.0], [OFFICE_AT.a, 4.0], [11, -3], [11, 3], [19, -3], [19, 3], [10.5, 9.5], [10.5, -9.5]]) P(a, b);
  return out;
}

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 10) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const ball = (r, mat, x, y, z, seg = 10) => mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat, x, y, z);
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { t, c };
}

// ---------- 농기계 모양 (가게 앞에 세워 두고, 빌려 쓰면 땅 위를 지나간다) ----------
// 경운기: 빨간 엔진, 바퀴 둘, 긴 손잡이, 뒤에 흙을 가는 날
export function buildTiller() {
  const g = new THREE.Group();
  const red = toon('#D9473A'), dark = toon('#3B3B42'), steel = toon('#9AA3AD');
  g.add(box(0.7, 0.45, 0.5, red, 0.15, 0.55, 0));
  g.add(box(0.4, 0.2, 0.36, toon('#F2F2EE'), 0.18, 0.86, 0));
  g.add(cyl(0.05, 0.05, 0.3, dark, 0.38, 0.95, 0.12, 8));
  for (const s of [-1, 1]) {
    const wh = cyl(0.32, 0.32, 0.16, dark, 0, 0.32, s * 0.36, 16); wh.rotation.x = Math.PI / 2; g.add(wh);
    const hub = cyl(0.12, 0.12, 0.18, steel, 0, 0.32, s * 0.36, 10); hub.rotation.x = Math.PI / 2; g.add(hub);
    const hd = cyl(0.03, 0.03, 1.3, steel, -0.75, 0.85, s * 0.22, 6); hd.rotation.z = Math.PI / 2 - 0.35; g.add(hd);
    g.add(cyl(0.045, 0.045, 0.16, dark, -1.35, 1.08, s * 0.22, 6));
  }
  const blade = cyl(0.17, 0.17, 0.55, steel, -0.55, 0.18, 0, 10); blade.rotation.x = Math.PI / 2; g.add(blade);
  g.add(box(0.3, 0.06, 0.6, red, -0.55, 0.38, 0));
  return g;
}
// 콤바인: 초록 몸통, 노란 지붕 운전석, 앞에 벼를 베어 들이는 머리, 무한궤도
export function buildCombine() {
  const g = new THREE.Group();
  const green = toon('#3E9A5A'), yel = toon('#F2C94C'), dark = toon('#3B3B42'), steel = toon('#9AA3AD');
  for (const s of [-1, 1]) g.add(box(1.7, 0.36, 0.32, dark, 0, 0.2, s * 0.55));
  g.add(box(1.5, 0.6, 1.0, green, -0.1, 0.7, 0));
  g.add(box(0.7, 0.62, 0.8, toon('#CFE9F2'), 0.4, 1.3, 0.05));
  g.add(box(0.8, 0.08, 0.9, yel, 0.4, 1.64, 0.05));
  g.add(box(0.5, 0.5, 0.5, green, -0.55, 1.25, -0.15));
  const spout = cyl(0.07, 0.07, 0.9, yel, -0.6, 1.55, 0.35, 8); spout.rotation.x = 0.9; g.add(spout);
  g.add(box(0.5, 0.25, 1.5, yel, 1.05, 0.35, 0));
  const reel = cyl(0.14, 0.14, 1.4, steel, 1.25, 0.6, 0, 10); reel.rotation.x = Math.PI / 2; g.add(reel);
  for (let i = 0; i < 6; i++) { const t = box(0.04, 0.32, 0.04, dark, 1.32, 0.4 + (i % 2) * 0.05, -0.6 + i * 0.24); t.rotation.z = -0.5; g.add(t); }
  return g;
}
// 스프링클러: 세발 받침, 돌아가는 머리
export function buildSprinkler() {
  const g = new THREE.Group();
  const steel = toon('#9AA3AD'), blue = toon('#3D7DDB');
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const l = cyl(0.025, 0.025, 0.7, steel, Math.cos(a) * 0.18, 0.3, Math.sin(a) * 0.18, 6); l.rotation.z = Math.cos(a) * 0.45; l.rotation.x = -Math.sin(a) * 0.45; g.add(l); }
  g.add(cyl(0.04, 0.04, 0.7, steel, 0, 0.9, 0, 8));
  const head = new THREE.Group();
  head.add(cyl(0.09, 0.09, 0.12, blue, 0, 0, 0, 10));
  const arm = cyl(0.025, 0.025, 0.6, blue, 0, 0.02, 0, 6); arm.rotation.z = Math.PI / 2; head.add(arm);
  head.position.y = 1.28;
  g.add(head);
  g.userData.head = head;
  return g;
}
// 손 도구 (가게 칸 그림): 괭이, 물뿌리개, 낫
export function buildHoe() {
  const g = new THREE.Group();
  const h = cyl(0.03, 0.03, 1.1, toon('#8B5E3C'), 0, 0.55, 0, 6); h.rotation.z = 0.5; g.add(h);
  const b = box(0.3, 0.05, 0.16, toon('#9AA3AD'), -0.33, 0.06, 0); b.rotation.z = 0.5; g.add(b);
  return g;
}
export function buildCan() {
  const g = new THREE.Group(), c = toon('#3E9A5A');
  g.add(cyl(0.2, 0.22, 0.38, c, 0, 0.19, 0, 14));
  const sp = cyl(0.03, 0.05, 0.46, c, 0.3, 0.3, 0, 8); sp.rotation.z = -0.9; g.add(sp);
  g.add(cyl(0.07, 0.04, 0.05, toon('#2E7A45'), 0.47, 0.44, 0, 8).rotateZ(-0.9));
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 5, 12, Math.PI), c); hd.position.set(-0.05, 0.38, 0); g.add(hd);
  return g;
}
export function buildSickle() {
  const g = new THREE.Group();
  const h = cyl(0.03, 0.03, 0.42, toon('#8B5E3C'), 0, 0.21, 0, 6); g.add(h);
  const bl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 4, 14, Math.PI * 0.9), toon('#C9CED6'));
  bl.position.set(0.18, 0.42, 0); bl.rotation.z = Math.PI * 0.55; g.add(bl);
  return g;
}
// 허수아비 (들판 서쪽 끝)
function scarecrow() {
  const g = new THREE.Group();
  const wood = toon('#8B5E3C');
  g.add(cyl(0.06, 0.07, 2.0, wood, 0, 1.0, 0, 6));
  const arm = cyl(0.04, 0.04, 1.5, wood, 0, 1.45, 0, 6); arm.rotation.z = Math.PI / 2; g.add(arm);
  g.add(box(0.55, 0.6, 0.3, toon('#4D7DDB'), 0, 1.35, 0));
  for (const s of [-1, 1]) { const sl = box(0.45, 0.18, 0.2, toon('#4D7DDB'), s * 0.45, 1.47, 0); g.add(sl); g.add(ball(0.08, toon('#E9C88F'), s * 0.72, 1.45, 0, 8)); }
  g.add(ball(0.22, toon('#F2E3C0'), 0, 1.9, 0, 12));
  g.add(cyl(0.34, 0.34, 0.04, toon('#E2B64A'), 0, 2.06, 0, 16));
  g.add(cyl(0.16, 0.2, 0.18, toon('#E2B64A'), 0, 2.15, 0, 12));
  g.add(box(0.16, 0.04, 0.01, toon('#3B3B42'), 0, 1.86, 0.215));
  for (const s of [-1, 1]) g.add(ball(0.025, toon('#3B3B42'), s * 0.07, 1.95, 0.2, 6));
  return g;
}
// 물레방아 (수로 끝 못)
function waterWheel() {
  const g = new THREE.Group();
  const wood = toon('#9C6B3F'), dark = toon('#6B4A33');
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 6, 24), wood); rim.castShadow = true;
  const wheel = new THREE.Group();
  for (const z of [-0.22, 0.22]) { const r = rim.clone(); r.position.z = z; wheel.add(r); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const p = box(0.08, 0.32, 0.5, wood, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0); p.rotation.z = a; wheel.add(p); const sp = box(0.9, 0.04, 0.04, dark, Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0); sp.rotation.z = a; wheel.add(sp); }
  wheel.add(cyl(0.12, 0.12, 0.6, dark, 0, 0, 0, 8).rotateX(Math.PI / 2));
  wheel.position.y = 0.95;
  g.add(wheel);
  for (const z of [-0.4, 0.4]) g.add(box(0.14, 1.1, 0.14, dark, 0, 0.55, z));
  g.userData.wheel = wheel;
  return g;
}

export function buildFieldIsle(v, { signMesh } = {}) {
  const scene = v.scene;
  // 땅: 흙길(가운데 길, 둘레 길, 줄 사이 길), 입구 마당, 수로와 못, 논 사이 물길
  makeIsle(scene, I, {
    layer: 3,
    ground: '#8DCC5F',
    draw: (ctx, px, u) => {
      ctx.save();
      ctx.setTransform(u * UA.x, u * UA.z, u * VB.x, u * VB.z, px(0), px(0));
      const rect = (a0, a1, b0, b1, col) => { ctx.fillStyle = col; ctx.fillRect(a0, b0, a1 - a0, b1 - b0); };
      const dirt = '#E3CDA0', gravel = '#DCCBA6';
      rect(7.2, I.r + 1, -11, 11, gravel); // 입구 마당
      rect(A_W - 0.8, I.r + 1, -1.25, 1.25, dirt); // 가운데 길
      rect(A_W - 0.75, A_E + 0.75, -15.6, 14.35, dirt); // 땅 둘레 (땅이 덮는다)
      ctx.fillStyle = '#C9AE7C';
      for (let k = 0; k < 160; k++) { const a = A_W + ((k * 37) % 240) / 10, b = -15 + ((k * 53) % 300) / 10; ctx.fillRect(a, b, 0.12, 0.06); }
      // 수로와 못, 논 사이 물길
      rect(CANAL.a0, CANAL.a1, CANAL.b - CANAL.hw - 0.15, CANAL.b + CANAL.hw + 0.15, '#B7A98C');
      rect(CANAL.a0, CANAL.a1, CANAL.b - CANAL.hw, CANAL.b + CANAL.hw, '#6FB7D6');
      ctx.fillStyle = '#B7A98C'; ctx.beginPath(); ctx.arc(POND.a, POND.b, POND.r + 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6FB7D6'; ctx.beginPath(); ctx.arc(POND.a, POND.b, POND.r, 0, Math.PI * 2); ctx.fill();
      for (const a of [A_E - 0.45, 1.95, -4.25, -10.45]) rect(a - 0.1, a + 0.1, 5.9, CANAL.b, '#7EC3DD');
      ctx.restore();
    },
  });

  // 묶음: 들판 좌표 그대로 짓는다
  const root = new THREE.Group();
  root.position.set(I.x, 0, I.z);
  root.rotation.y = FIELD_ROT;
  scene.add(root);
  const deco = new THREE.Group();
  root.add(deco);
  const stone = toon('#B7B0A2');
  // 수로 돌 둑과 물, 못
  for (const s of [-1, 1]) deco.add(box(CANAL.a1 - CANAL.a0, 0.12, 0.16, stone, (CANAL.a0 + CANAL.a1) / 2, 0.06, CANAL.b + s * (CANAL.hw + 0.08)));
  const waterMat = toon('#6FC0E0', { transparent: true, opacity: 0.85 });
  const canalW = mk(new THREE.PlaneGeometry(CANAL.a1 - CANAL.a0, CANAL.hw * 2), waterMat, (CANAL.a0 + CANAL.a1) / 2, 0.05, CANAL.b);
  canalW.rotation.x = -Math.PI / 2; canalW.castShadow = false;
  root.add(canalW);
  const pondW = mk(new THREE.CircleGeometry(POND.r, 28), waterMat, POND.a, 0.05, POND.b);
  pondW.rotation.x = -Math.PI / 2; pondW.castShadow = false;
  root.add(pondW);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; deco.add(ball(0.2 + (k % 3) * 0.05, stone, POND.a + Math.cos(a) * (POND.r + 0.1), 0.08, POND.b + Math.sin(a) * (POND.r + 0.1), 6)); }
  // 물꼬 (수로에서 논으로 물을 대는 작은 나무 문)
  for (const p of PLOTS.filter((q) => q.kind === 'paddy' && Math.abs(q.b) > 10)) deco.add(box(0.5, 0.3, 0.1, toon('#8B5E3C'), p.a, 0.15, CANAL.b - CANAL.hw - 0.05));
  // 물레방아
  const ww = waterWheel();
  ww.position.set(POND.a + 1.2, 0, POND.b + 0.6);
  ww.rotation.y = Math.PI / 2;
  root.add(ww);
  // 허수아비 (서쪽 끝)
  const sc = scarecrow();
  sc.position.set(-19.4, 0, 0);
  sc.rotation.y = Math.PI / 2;
  deco.add(sc);
  // 짚더미 (관리소 옆)
  for (const [a, b] of [[10.2, 10.0], [11.0, 10.6], [10.6, 9.4]]) { const hb = cyl(0.42, 0.42, 0.7, toon('#E7C873'), a, 0.35, b, 14); hb.rotation.x = Math.PI / 2; deco.add(hb); }
  // 길 끝 나무 둘레 (땅에 걸리지 않는 곳)
  const trees = [];
  for (let k = 0; k < 26; k++) {
    const an = (k / 26) * Math.PI * 2, r = I.r - 1.4, a = Math.cos(an) * r, b = Math.sin(an) * r;
    if (a > 7 && Math.abs(b) < 3) continue; // 입구
    if (a > A_W - 1.6 && a < A_E + 1.6 && Math.abs(b) < 16.4) continue; // 땅과 수로
    if (Math.hypot(a - POND.a, b - POND.b) < POND.r + 2.5) continue;
    if (Math.hypot(a - TOOLS_AT.a, b - TOOLS_AT.b) < 4.6 || Math.hypot(a - OFFICE_AT.a, b - OFFICE_AT.b) < 4.6) continue;
    trees.push([a, b, k]);
  }
  for (const [a, b, k] of trees) {
    const t = makeTree('round', 0.8 + (k % 3) * 0.12);
    t.position.set(a, 0, b);
    deco.add(t);
  }
  mergeStatic(deco);
  // 장애물 (마을 좌표)
  const obsBox = (a, b, hw, hd) => { const w = fieldW(a, b); v.addObstacleBox(w.x, w.z, hw, hd, FIELD_ROT); };
  const obsCirc = (a, b, r, hard = false) => { const w = fieldW(a, b); v.addObstacleCircle(w.x, w.z, r, hard); };
  obsBox((CANAL.a0 + CANAL.a1) / 2, CANAL.b, (CANAL.a1 - CANAL.a0) / 2, CANAL.hw + 0.15);
  obsCirc(POND.a, POND.b, POND.r + 0.2);
  obsCirc(POND.a + 1.2, POND.b + 0.6, 0.5);
  obsCirc(-19.4, 0, 0.3, true);
  obsCirc(10.6, 10.0, 1.0);
  for (const [a, b] of trees) obsCirc(a, b, 0.45);

  // ---------- 농기구 가게 (빨간 헛간, 앞에 도구 걸이) ----------
  {
    const g = new THREE.Group();
    const wall = toon('#C9483B'), trim = toon('#FFFDF7'), roof = toon('#6B6F78'), wood = toon('#8B5E3C');
    const kit = hasPack('town');
    if (kit) {
      // 빨간 판자 헛간 (Kenney Fantasy Town Kit 조각. 2026-12-09)
      const h = townHouse({ W: 3, D: 2, cw: 5.0 / 3, cd: 1.6, roof: 'high', ridge: 'z', roofH: 1.45, eave: 0.25,
        variant: palette({ plank: '#C9483B', timber: '#FFF4E4', roof: '#959CAA', stone: '#8B8F98' }),
        floors: [{ h: 2.4, wood: true, front: ['wall-window-shutters', 'wall-doorway-square-wide', 'wall-window-shutters'], back: ['wall', 'wall-window-small', 'wall'], left: ['wall-window-small', 'wall'], right: ['wall', 'wall-window-small'] }],
        extras: (hh, { hw, o }) => {
          for (const sx of [-1, 1]) putModel(hh, 'town', 'lantern', sx * (hw + 0.28), 0, 1.0, 0, 1.0, o);
        } });
      h.position.z = -0.3;
      g.add(h);
      g.add(box(1.5, 1.9, 0.06, toon('#5B3424'), 0, 0.95, 1.05)); // 문 안쪽 그늘
    } else {
      g.add(box(5.0, 2.4, 3.2, wall, 0, 1.2, -0.3));
      for (const s of [-1, 1]) { const r = box(2.9, 0.16, 3.6, roof, s * 1.25, 2.95, -0.3); r.rotation.z = s * -0.5; g.add(r); }
      g.add(box(0.2, 0.2, 3.6, roof, 0, 3.6, -0.3));
      // 박공 (앞뒤 세모 벽)
      const gable = new THREE.Shape(); gable.moveTo(-2.5, 0); gable.lineTo(2.5, 0); gable.lineTo(0, 1.25); gable.lineTo(-2.5, 0);
      for (const z of [1.3, -1.9]) { const gm = mk(new THREE.ShapeGeometry(gable), wall, 0, 2.4, z); gm.material = wall; g.add(gm); }
      // 큰 문틀과 X자 문살 (열려 있다)
      g.add(box(2.4, 1.9, 0.08, toon('#5B3424'), 0, 0.95, 1.32));
      for (const x of [-1.25, 1.25]) g.add(box(0.14, 2.0, 0.14, trim, x, 1.0, 1.36));
      g.add(box(2.64, 0.14, 0.14, trim, 0, 2.0, 1.36));
    }
    // 도구 걸이: 괭이, 낫, 물뿌리개
    const rack = new THREE.Group();
    rack.add(box(1.9, 0.08, 0.08, wood, 0, 1.55, 0));
    const hoe = new THREE.Group(); hoe.add(cyl(0.025, 0.025, 1.1, wood, 0, -0.5, 0, 6)); hoe.add(box(0.26, 0.04, 0.14, toon('#9AA3AD'), 0.08, -1.05, 0.04)); hoe.position.set(-0.6, 1.55, 0.05); rack.add(hoe);
    const sk = new THREE.Group(); sk.add(cyl(0.025, 0.025, 0.4, wood, 0, -0.2, 0, 6)); const bl = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 4, 12, Math.PI), toon('#C9CED6')); bl.position.set(0.12, -0.45, 0); bl.rotation.z = Math.PI / 2; sk.add(bl); sk.position.set(0, 1.55, 0.05); rack.add(sk);
    const can = new THREE.Group(); can.add(cyl(0.14, 0.16, 0.3, toon('#3E9A5A'), 0, 0, 0, 12)); const sp = cyl(0.025, 0.04, 0.35, toon('#3E9A5A'), 0.2, 0.08, 0, 6); sp.rotation.z = -0.9; can.add(sp); can.position.set(0.62, 1.2, 0.05); rack.add(can);
    rack.position.set(0, 0, 1.38);
    g.add(rack);
    if (!kit) g.add(v.windowMesh(0.7, 0.6, -1.85, 1.5, 1.32), v.windowMesh(0.7, 0.6, 1.85, 1.5, 1.32));
    const sg = signMesh('농기구 가게', 2.4, { bg: '#FFFDF7', fg: '#8E2E25', border: '#8E2E25' });
    sg.position.set(0, 2.65, 1.36);
    g.add(sg);
    const w = fieldW(TOOLS_AT.a, TOOLS_AT.b);
    v.placeBuilding('field_tools', g, { x: w.x, z: w.z, rot: FIELD_ROT, hw: 2.55, hd: 1.95, doorZ: 2.5, name: '농기구 가게', fade: 3.8 });
  }
  // 가게 옆에 빌려주는 경운기와 콤바인
  {
    const t = buildTiller();
    t.position.set(TOOLS_AT.a - 3.8, 0, TOOLS_AT.b + 0.6);
    t.rotation.y = -Math.PI / 2;
    const c = buildCombine();
    c.position.set(TOOLS_AT.a + 3.9, 0, TOOLS_AT.b - 0.2);
    c.rotation.y = Math.PI / 2;
    const park = new THREE.Group();
    park.add(t, c);
    mergeStatic(park);
    root.add(park);
    obsBox(TOOLS_AT.a - 3.8, TOOLS_AT.b + 0.6, 0.5, 1.1);
    obsBox(TOOLS_AT.a + 3.9, TOOLS_AT.b - 0.2, 0.9, 1.25);
  }
  // ---------- 들판 관리소 (땅을 사고 빌리는 곳) ----------
  {
    const g = new THREE.Group();
    const wall = toon('#F3E6CC'), roof = toon('#4F8A4B'), wood = toon('#8B5E3C');
    if (hasPack('town')) {
      // 하얀 회벽과 나무 기둥, 초록 지붕 (Kenney Fantasy Town Kit 조각. 2026-12-09)
      const h = townHouse({ W: 3, D: 2, cw: 1.4, cd: 1.5, roof: 'low', ridge: 'x', roofH: 1.2, eave: 0.3,
        variant: palette({ plaster: '#FBF1DD', timber: '#8B5E3C', roofLow: '#5E9A55', stone: '#9A9488' }),
        floors: [{ h: 2.2, front: ['wall-window-shutters', 'wall-door', 'wall-window-shutters'], back: ['wall-window-glass', 'wall', 'wall-window-glass'], left: ['wall-window-round', 'wall'], right: ['wall', 'wall-window-round'] }],
        extras: (hh, { hw, top, o }) => {
          putModel(hh, 'town', 'chimney', -hw + 0.7, top - 0.35, -0.45, 0, [1.3, 1.9, 1.3], o);
          putModel(hh, 'town', 'banner-green', hw + 0.02, 1.15, 0.45, 0, [1, 1.2, 1], o);
        } });
      h.position.z = -0.2;
      g.add(h);
    } else {
      g.add(box(4.2, 2.2, 3.0, wall, 0, 1.1, -0.2));
      for (const s of [-1, 1]) { const r = box(2.5, 0.16, 3.4, roof, s * 1.05, 2.62, -0.2); r.rotation.z = s * -0.45; g.add(r); }
      const gable = new THREE.Shape(); gable.moveTo(-2.1, 0); gable.lineTo(2.1, 0); gable.lineTo(0, 0.95); gable.lineTo(-2.1, 0);
      for (const z of [1.3, -1.7]) g.add(mk(new THREE.ShapeGeometry(gable), wall, 0, 2.2, z));
      g.add(box(1.0, 1.7, 0.08, toon('#8B5E3C'), 0, 0.85, 1.32));
      g.add(ball(0.05, toon('#F2C94C'), 0.35, 0.85, 1.38, 6));
      g.add(v.windowMesh(0.8, 0.6, -1.35, 1.35, 1.32), v.windowMesh(0.8, 0.6, 1.35, 1.35, 1.32));
    }
    // 들판 지도판 (문 옆)
    const { t: mapTex } = canvasTex(256, 192, (c, w, h) => {
      c.fillStyle = '#FFFDF7'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#E3CDA0'; c.fillRect(0, h / 2 - 8, w, 16);
      for (const p of PLOTS) {
        const x = 128 + (p.a - (-4.8)) * 9.2 - 22, y = h / 2 + p.b * 6.2 - 10;
        c.fillStyle = p.kind === 'paddy' ? '#7EC3DD' : '#B98A57';
        c.fillRect(x, y, 44, 20);
      }
      c.fillStyle = '#3E7FB0'; c.fillRect(0, h / 2 + CANAL.b * 6.2 - 3, w * 0.86, 6);
      c.strokeStyle = '#6B4429'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
    });
    const mapBoard = new THREE.Group();
    mapBoard.add(box(0.1, 1.3, 0.1, wood, -0.55, 0.65, 0), box(0.1, 1.3, 0.1, wood, 0.55, 0.65, 0));
    const face = mk(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshToonMaterial({ map: mapTex, gradientMap: toonGradient() }), 0, 1.25, 0.06);
    mapBoard.add(box(1.3, 1.0, 0.08, wood, 0, 1.25, 0), face);
    mapBoard.position.set(2.7, 0, 1.0);
    g.add(mapBoard);
    const sg = signMesh('들판 관리소', 2.2, { bg: '#FFFDF7', fg: '#2F6B3A', border: '#2F6B3A' });
    sg.position.set(0, 2.35, 1.36);
    g.add(sg);
    const w = fieldW(OFFICE_AT.a, OFFICE_AT.b);
    v.placeBuilding('field_office', g, { x: w.x, z: w.z, rot: FIELD_ROT + Math.PI, hw: 2.2, hd: 1.75, doorZ: 2.4, name: '들판 관리소', fade: 3.6 });
    const mb = fieldW(OFFICE_AT.a - 2.7, OFFICE_AT.b - 1.0);
    v.addObstacleCircle(mb.x, mb.z, 0.7);
  }
  // 입구 안쪽 이름 팻말 (마을 문은 world.js가 짓는다)
  if (signMesh) {
    const g = new THREE.Group();
    g.add(box(0.12, 1.9, 0.12, toon('#8B5E3C'), -1.3, 0.95, 0), box(0.12, 1.9, 0.12, toon('#8B5E3C'), 1.3, 0.95, 0));
    const sg = signMesh('밭 · 논 · 농기구', 2.7, { bg: '#E2B64A', fg: '#4E3626', border: '#8B5E3C' });
    sg.position.set(0, 1.95, 0);
    g.add(sg);
    g.position.set(19.6, 0, -2.6);
    g.rotation.y = Math.PI / 2; // 입구에서 들어오는 쪽을 본다
    mergeStatic(g);
    root.add(g);
    obsCirc(19.6, -3.9, 0.12); obsCirc(19.6, -1.3, 0.12);
  }

  // ---------- 땅 24칸 ----------
  const ROW_Z = (p, i) => -p.side * (1.2 - 0.8 * i); // 줄 i(문 쪽이 0)의 땅 안쪽 z
  const PLANT_X = [-1.875, -1.125, -0.375, 0.375, 1.125, 1.875];
  const C = {
    grass: '#8CC965', grass2: '#6FAE4E', soil: '#9A6A45', ridge: '#7A4E33', wet: '#5B3A26', stub: '#CDB078', stubStalk: '#E2C77E',
    mud: '#7A5A3E', bund: '#9C7A50', bundTop: '#86B85A', weed: '#4E8F3A', weedFlower: '#F6D55C', seed: '#E9C88F', fert: '#F2EEE4',
  };
  const templates = new Map(); // 작물·자람 단계 → 꼭짓점 색을 입힌 모양
  function template(crop, stage) {
    const key = crop + ':' + stage;
    if (templates.has(key)) return templates.get(key);
    const { g } = buildPlant('s_' + crop, stage, '', 0);
    if (g.children[0]) g.remove(g.children[0]); // 집 밭의 흙 둔덕은 빼고
    const holder = new THREE.Group();
    holder.add(g);
    const mesh = mergeColored(holder, VC);
    const geo = mesh ? mesh.geometry : new THREE.BufferGeometry();
    templates.set(key, geo);
    return geo;
  }
  // 깃발 천: 기둥에서 바깥으로 뻗는 세모
  const flagGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0.24); sh.lineTo(0.78, 0); sh.lineTo(0, -0.24); sh.closePath(); return new THREE.ShapeGeometry(sh); })();
  const flagMats = { pole: toon('#F4EEDF'), knob: toon('#F2C94C'), cloth: new THREE.MeshToonMaterial({ color: '#E0483E', gradientMap: toonGradient(), side: THREE.DoubleSide }) };
  const plots = PLOTS.map((p) => {
    const g = new THREE.Group();
    g.position.set(p.a, 0, p.b);
    root.add(g);
    // 팻말: 땅 이름과 주인 (문 쪽 왼쪽 모서리)
    const { t, c } = canvasTex(256, 128, () => {});
    const sign = new THREE.Group();
    const post = box(0.07, 0.7, 0.07, toon('#8B5E3C'), 0, 0.35, 0);
    const face = mk(new THREE.PlaneGeometry(0.76, 0.38), new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() }), 0, 0.82, 0.03);
    face.castShadow = false;
    sign.add(post, box(0.82, 0.44, 0.05, toon('#8B5E3C'), 0, 0.82, 0), face);
    sign.position.set(-PLOT_W / 2 + 0.36, 0, -p.side * (PLOT_D / 2 - 0.12)); // 문 쪽 모서리, 문 쪽을 본다
    sign.rotation.y = p.side > 0 ? Math.PI : 0;
    g.add(sign);
    // 내 땅 깃발 (2027-01-02 건의 194번): 멀리서도 내 땅을 알아보게 팻말 반대쪽 모서리에 빨간 깃발을 꽂는다. 내 땅일 때만 보인다
    const flag = new THREE.Group();
    flag.add(cyl(0.04, 0.05, 2.2, flagMats.pole, 0, 1.1, 0, 6));
    const cloth = mk(flagGeo, flagMats.cloth, 0.04, 1.8, 0);
    cloth.castShadow = false;
    flag.add(cloth, mk(new THREE.SphereGeometry(0.07, 8, 6), flagMats.knob, 0, 2.24, 0));
    flag.position.set(PLOT_W / 2 - 0.3, 0, -p.side * (PLOT_D / 2 - 0.12));
    flag.rotation.y = p.side > 0 ? Math.PI : 0;
    flag.visible = false;
    g.add(flag);
    g.userData.pick = { type: 'building', id: 'fp_' + p.id };
    v.pickRoots.push(g);
    v.addObstacleBox(p.x, p.z, PLOT_W / 2, PLOT_D / 2, FIELD_ROT);
    const door = { id: 'fp_' + p.id, name: p.name, pos: new THREE.Vector3(p.door.x, 0, p.door.z), group: g };
    v.doors.push(door);
    return { p, g, base: null, plants: null, water: null, signC: c, signT: t, key: '', signKey: null, door, waterLevel: 0, flag };
  });

  function drawSign(q, owner, mine) {
    const key = (owner || '') + (mine ? '*' : '');
    if (key === q.signKey) return;
    q.signKey = key;
    q.flag.visible = !!mine;
    const ctx = q.signC.getContext('2d'), W = 256, H = 128;
    ctx.fillStyle = mine ? '#FFF1C4' : '#FFFDF7';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = q.p.kind === 'paddy' ? '#2F6F9A' : '#6B4429';
    ctx.font = `44px ${FONT}`;
    ctx.fillText(q.p.name, W / 2, 40);
    ctx.fillStyle = owner ? '#4E3626' : '#7A8A6A';
    ctx.font = `${owner && owner.length > 6 ? 28 : 34}px ${FONT}`;
    ctx.fillText(owner ? (mine ? `${owner} (나)` : owner) : '빈 땅', W / 2, 94);
    q.signT.needsUpdate = true;
  }

  // 땅 한 칸 모습: 흙(갈았는지, 물을 줬는지), 논둑, 거둔 줄의 그루터기, 잡초, 씨앗, 비료
  function buildBase(q, s, now) {
    const p = q.p, g = new THREE.Group(), M = {};
    const mat = (col) => M[col] || (M[col] = toon(col));
    const paddy = p.kind === 'paddy';
    const pr = s.pr || 0, hv = s.c ? s.hv || 0 : 0, look = s.look || 'wild';
    const watered = !paddy && s.c && s.wt && now - s.wt < 12 * 3600000;
    // 바닥 판
    g.add(box(PLOT_W, 0.1, PLOT_D, mat(paddy ? C.mud : pr > 0 || s.c ? C.soil : look === 'stub' ? C.stub : C.grass), 0, 0.05, 0));
    if (paddy) {
      for (const s2 of [-1, 1]) {
        g.add(box(PLOT_W + 0.3, 0.24, 0.18, mat(C.bund), 0, 0.12, s2 * (PLOT_D / 2 + 0.06)));
        g.add(box(0.18, 0.24, PLOT_D, mat(C.bund), s2 * (PLOT_W / 2 + 0.06), 0.12, 0));
        g.add(box(PLOT_W + 0.3, 0.03, 0.2, mat(C.bundTop), 0, 0.255, s2 * (PLOT_D / 2 + 0.06)));
      }
    }
    for (let i = 0; i < 4; i++) {
      const z = ROW_Z(p, i);
      if (s.c && i < hv) { // 거둔 줄: 그루터기
        g.add(box(PLOT_W - 0.3, 0.05, 0.5, mat(C.stub), 0, 0.12, z));
        for (const x of PLANT_X) g.add(cyl(0.025, 0.03, 0.12, mat(C.stubStalk), x, 0.18, z, 5));
      } else if (pr > i || s.c) { // 간 줄: 이랑 (물을 준 줄은 짙게)
        const wet = watered || (!paddy && s.c && i < (s.wr || 0));
        if (!paddy) g.add(box(PLOT_W - 0.3, 0.12, 0.5, mat(wet ? C.wet : C.ridge), 0, 0.14, z));
        else if (s.c && !s.fl) { // 물을 뺀 논 (중간 물떼기, 거두기 전): 마른 흙에 실금이 간다 (2026-12-14 논물 관리)
          g.add(box(PLOT_W - 0.3, 0.04, 0.6, mat('#B39770'), 0, 0.12, z));
          let r = (p.id * 31 + i * 7) % 97;
          const rnd = () => { r = (r * 37 + 11) % 97; return r / 97; };
          for (let k = 0; k < 7; k++) {
            const cr = box(0.36 + rnd() * 0.4, 0.008, 0.025, mat('#6B5136'), -2.1 + k * 0.7 + rnd() * 0.3, 0.143, z + (rnd() - 0.5) * 0.42);
            cr.rotation.y = (rnd() - 0.5) * 2.2;
            g.add(cr);
          }
        } else g.add(box(PLOT_W - 0.3, 0.04, 0.6, mat(C.ridge), 0, 0.12, z));
      } else if (look === 'stub') {
        for (const x of PLANT_X) g.add(cyl(0.025, 0.03, 0.1, mat(C.stubStalk), x, 0.15, z, 5));
      } else { // 풀밭
        for (let k = 0; k < 5; k++) { const tf = mk(new THREE.ConeGeometry(0.08, 0.28, 4), mat(k % 2 ? C.grass2 : C.grass), -1.9 + k * 0.95 + (i % 2) * 0.4, 0.24, z); g.add(tf); }
      }
    }
    if (s.c) {
      const grown = s.s ? (now - s.s) / 3600000 : 0, need = s.need || 72;
      if (grown / need < 0.04) for (let i = 0; i < 4; i++) for (const x of PLANT_X) g.add(ball(0.035, mat(C.seed), x, 0.22, ROW_Z(p, i), 5)); // 막 뿌린 씨앗
      if (s.ft) for (let k = 0; k < 10; k++) g.add(ball(0.03, mat(C.fert), -2.0 + k * 0.44, 0.21, ROW_Z(p, k % 4) + 0.28, 4)); // 비료 알갱이
      // 잡초 (남은 만큼, 자리는 땅마다 정해져 있다)
      const spots = [[-1.5, 0.4], [0.75, -0.4], [1.7, 0.75]];
      for (let k = 0; k < Math.min(3, s.weeds || 0); k++) {
        const [x, zz] = spots[(k + p.id) % 3];
        for (let j = 0; j < 4; j++) { const w = mk(new THREE.ConeGeometry(0.06, 0.34, 4), mat(C.weed), x + Math.cos(j * 1.6) * 0.08, 0.32, zz * p.side + Math.sin(j * 1.6) * 0.08); w.rotation.z = (j - 1.5) * 0.3; g.add(w); }
        g.add(ball(0.05, mat(C.weedFlower), x, 0.5, zz * p.side, 6));
      }
    }
    mergeColored(g, VC);
    mergeStatic(g);
    return g;
  }
  function stageOf(s, now) {
    if (!s.c || !s.s) return -1;
    const k = (now - s.s) / 3600000 / (s.need || 72);
    if (s.ripe || k >= 1) return 3;
    if (k < 0.04) return -1;
    return k < 0.35 ? 1 : 2;
  }
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = new THREE.Vector3(), P4 = new THREE.Vector3(), E4 = new THREE.Euler();
  function buildPlants(q, s, now) {
    const st = stageOf(s, now);
    if (st < 0) return null;
    const geo = template(s.c, st);
    const hv = s.hv || 0, n = (4 - hv) * 6;
    if (n <= 0) return null;
    const im = new THREE.InstancedMesh(geo, VC, n);
    const k = (now - s.s) / 3600000 / (s.need || 72);
    const sc = (st === 2 ? 0.75 + 0.25 * Math.min(1, k) : 0.85) * (s.c === 'rice' || s.c === 'wheat' ? 1.0 : 0.82);
    let j = 0;
    for (let i = hv; i < 4; i++) for (let x = 0; x < 6; x++) {
      const h = ((q.p.id * 31 + i * 7 + x * 13) % 17) / 17;
      E4.set(0, h * Math.PI * 2, 0);
      M4.compose(P4.set(PLANT_X[x] + (h - 0.5) * 0.08, s.c === 'rice' ? 0.12 : 0.2, ROW_Z(q.p, i)), Q4.setFromEuler(E4), S4.setScalar(sc * (0.92 + h * 0.16)));
      im.setMatrixAt(j++, M4);
    }
    im.castShadow = true;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    return im;
  }
  const paddyWater = new THREE.MeshToonMaterial({ color: '#7FC6E0', transparent: true, opacity: 0.72, gradientMap: toonGradient(), depthWrite: false });
  function setWater(q, on, animate) {
    if (q.p.kind !== 'paddy') return;
    if (!q.water) {
      q.water = mk(new THREE.PlaneGeometry(PLOT_W, PLOT_D), paddyWater, 0, 0.11, 0);
      q.water.rotation.x = -Math.PI / 2;
      q.water.castShadow = false;
      q.water.renderOrder = 2;
      q.g.add(q.water);
    }
    q.waterTo = on ? 1 : 0;
    if (!animate) q.waterLevel = q.waterTo;
    q.water.visible = q.waterLevel > 0.01 || q.waterTo > 0;
    q.water.position.y = 0.06 + 0.13 * q.waterLevel;
  }

  // 서버가 준 들판 모습으로 다시 그린다 (바뀐 칸만). me: 내 아이 id (내 땅 팻말을 노랗게)
  let lastNow = 0;
  function update(list, now = Date.now(), { animate = false } = {}) {
    lastNow = now;
    for (const s of list || []) {
      const q = plots[s.id - 1];
      if (!q) continue;
      const st = s.held ? s : { id: s.id, kind: s.kind, pr: 0, look: 'wild' };
      drawSign(q, s.held ? s.owner : null, !!s.mine);
      const nm = s.held && s.owner ? `${q.p.name} · ${s.owner}${s.mine ? ' (나)' : ''}` : `${q.p.name} · 빈 땅`;
      if (nm !== q.door.name) {
        q.door.name = nm;
        if (v.nearDoor === q.door && v.on && v.on.onNearDoor) v.on.onNearDoor(q.door); // 떠 있는 '보기' 말풍선도 새 이름으로
      }
      if (q.hold) continue; // 일하는 모습을 천천히 보여 주는 동안에는 일하기 전 모습을 두고, 끝나면 다시 그린다 (play)
      const key = JSON.stringify([st.pr, st.fl, st.look, st.c, st.s, st.hv, st.wr, st.weeds, st.ft, stageOf(st, now),
        !!(st.c && st.wt && now - st.wt < 12 * 3600000), st.ripe]);
      if (key === q.key) continue;
      q.key = key;
      q.st = st;
      if (q.base) { q.g.remove(q.base); q.base.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
      q.base = buildBase(q, st, now);
      q.g.add(q.base);
      if (q.plants) { q.g.remove(q.plants); q.plants.dispose(); }
      q.plants = buildPlants(q, st, now);
      if (q.plants) q.g.add(q.plants);
      setWater(q, !!st.fl, animate);
    }
  }
  update(PLOTS.map((p) => ({ id: p.id, kind: p.kind, held: false })));

  // ---------- 일하는 모습 (나만 본다): 흙먼지, 물방울, 반짝이, 기계가 지나간다 ----------
  const fxList = [];
  function puff(q, color, rows, n = 40, up = 1.2) {
    const pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) {
      const row = rows[i % rows.length];
      pos[i * 3] = -2.2 + Math.random() * 4.4; pos[i * 3 + 1] = 0.25; pos[i * 3 + 2] = ROW_Z(q.p, row) + (Math.random() - 0.5) * 0.4;
      vel.push([(Math.random() - 0.5) * 0.6, up * (0.6 + Math.random() * 0.8), (Math.random() - 0.5) * 0.6]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mt = new THREE.PointsMaterial({ color, size: 0.16, transparent: true, opacity: 1, depthWrite: false });
    const pts = new THREE.Points(geo, mt);
    q.g.add(pts);
    fxList.push({ t: 0, T: 1.4, tick: (t, dt) => {
      const a = geo.attributes.position.array;
      for (let i = 0; i < n; i++) { a[i * 3] += vel[i][0] * dt; a[i * 3 + 1] += vel[i][1] * dt; a[i * 3 + 2] += vel[i][2] * dt; vel[i][1] -= 2.2 * dt; if (a[i * 3 + 1] < 0.15) { a[i * 3 + 1] = 0.15; vel[i][1] = 0; } }
      geo.attributes.position.needsUpdate = true;
      mt.opacity = Math.max(0, 1 - t / 1.4);
    }, end: () => { q.g.remove(pts); geo.dispose(); mt.dispose(); } });
  }
  function drive(q, model, rows, { spray = false } = {}) {
    const T = 2.6;
    model.scale.setScalar(0.85);
    q.g.add(model);
    const head = model.userData.head;
    fxList.push({ t: 0, T, tick: (t) => {
      const k = Math.min(1, t / T);
      if (spray) {
        model.position.set(0, 0, 0);
        if (head) head.rotation.y = t * 9;
        if (Math.random() < 0.6) puff(q, '#8FD3F0', [Math.floor(Math.random() * 4)], 6, 2.2);
      } else {
        // 줄마다 왔다 갔다 (가는 줄이 여럿이면 차례로)
        const n = rows.length, seg = Math.min(n - 1, Math.floor(k * n)), kk = k * n - seg, dir = seg % 2 ? -1 : 1;
        model.position.set(dir * (-2.6 + 5.2 * kk), 0, ROW_Z(q.p, rows[seg]));
        model.rotation.y = dir > 0 ? 0 : Math.PI;
        if (Math.random() < 0.35) puff(q, '#8A6A4A', [rows[seg]], 4, 0.8);
      }
    }, end: () => { q.g.remove(model); } });
  }
  // act: plough, flood, sow, water, weed, fert, harvest. rows: 이번에 일한 줄들
  function fx(id, act, { machine = false, rows = [0] } = {}) {
    const q = plots[id - 1];
    if (!q) return;
    if (act === 'plough') { if (machine) drive(q, buildTiller(), rows); else puff(q, '#8A6A4A', rows, 50); }
    else if (act === 'water') { if (machine) drive(q, buildSprinkler(), rows, { spray: true }); else puff(q, '#7EC8F2', rows, 46, 0.5); }
    else if (act === 'harvest') { if (machine) drive(q, buildCombine(), rows); puff(q, '#FFD96A', rows, 50, 1.6); }
    else if (act === 'sow') puff(q, '#E9C88F', [0, 1, 2, 3], 60, 0.9);
    else if (act === 'weed') puff(q, '#5FA64A', [Math.floor(Math.random() * 4)], 30, 1.4);
    else if (act === 'fert') puff(q, '#F2EEE4', [0, 1, 2, 3], 50, 0.9);
    else if (act === 'flood') puff(q, '#8FD3F0', [0, 1, 2, 3], 50, 1.0);
    else if (act === 'drain') puff(q, '#B39770', [0, 1, 2, 3], 40, 0.6); // 논물 빼기: 물이 빠지며 흙이 드러난다
  }
  // ---------- 일하는 모습 천천히 보기 (2027-01-03 건의함 193) ----------
  // 단추를 누르면 한 번에 끝나 버려 농사짓는 맛이 안 난다는 건의로 만들었다. 서버가 일을 받아 준 뒤, 그 땅은 일하기 전 모습을 그대로 두고(hold)
  // 괭이, 물뿌리개, 씨앗 자루, 비료 자루, 낫, 기계가 포기 자리(한 줄 6자리)를 하나씩 지나가며 그 자리만 바꿔 보여 준다. 다 끝나면 서버가 준 모습으로 다시 그린다.
  // 나만 보는 모습이고 규칙과 숫자는 바꾸지 않는다.
  const FM = {};
  const fmat = (col) => FM[col] || (FM[col] = toon(col));
  function hold(id) { const q = plots[id - 1]; if (q) q.hold = true; }
  function release(id) {
    const q = plots[id - 1];
    if (!q || !q.hold) return;
    q.hold = false;
    if (lastList) update(lastList, lastNow, { animate: true });
  }
  // 한 자리에서 튀는 알갱이 (흙, 물방울, 낟알)
  function puffAt(q, x, z, color, n = 10, up = 1, spread = 0.35, size = 0.12) {
    const pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) {
      pos[i * 3] = x + (Math.random() - 0.5) * spread; pos[i * 3 + 1] = 0.28; pos[i * 3 + 2] = z + (Math.random() - 0.5) * spread;
      vel.push([(Math.random() - 0.5) * 0.8, up * (0.5 + Math.random() * 0.8), (Math.random() - 0.5) * 0.8]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mt = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 1, depthWrite: false });
    const pts = new THREE.Points(geo, mt);
    q.g.add(pts);
    fxList.push({ t: 0, T: 0.9, tick: (t, dt) => {
      const a = geo.attributes.position.array;
      for (let i = 0; i < n; i++) { a[i * 3] += vel[i][0] * dt; a[i * 3 + 1] += vel[i][1] * dt; a[i * 3 + 2] += vel[i][2] * dt; vel[i][1] -= 3 * dt; if (a[i * 3 + 1] < 0.15) { a[i * 3 + 1] = 0.15; vel[i][1] = 0; } }
      geo.attributes.position.needsUpdate = true;
      mt.opacity = Math.max(0, 1 - t / 0.9);
    }, end: () => { q.g.remove(pts); geo.dispose(); mt.dispose(); } });
  }
  function bag(color) {
    const g = new THREE.Group();
    g.add(box(0.3, 0.34, 0.22, fmat(color), 0, 0, 0));
    g.add(cyl(0.05, 0.09, 0.1, fmat('#C9A46A'), 0, 0.2, 0, 8));
    return g;
  }
  // 한 자리(포기 자리)에 걸리는 시간(초): 손으로 하면 천천히, 기계는 빨리
  const STEP = { plough: 0.55, water: 0.4, harvest: 0.5, sow: 0.17, fert: 0.11, weed: 2.2 };
  // id 땅에서 act 일을 천천히 보여 주고, 끝나면 풀린다(Promise). rows: 이번에 일한 줄, crop: 심은 것, weeds: 일하기 전 잡초 수
  function play(id, act, { machine = false, rows = [0], crop = null } = {}) {
    const q = plots[id - 1];
    if (!q) return Promise.resolve();
    const s0 = q.st || {}, p = q.p, paddy = p.kind === 'paddy';
    if (act === 'flood' || act === 'drain') { // 논물: 물꼬 쪽에서부터 천천히 차오르거나 빠진다
      q.waterK = 0.26;
      release(id);
      return new Promise((done) => {
        let last = -1;
        fxList.push({ t: 0, T: 4, tick: (t) => {
          const k = Math.floor(t / 0.5);
          if (k !== last && k < 8) { last = k; const row = 3 - (k % 4); puffAt(q, PLANT_X[(k * 5) % 6], ROW_Z(p, row), act === 'flood' ? '#8FD3F0' : '#B39770', 8, 0.6, 0.6); }
        }, end: () => { q.waterK = null; done(); } });
      });
    }
    return new Promise((done) => {
      const extra = new THREE.Group();
      q.g.add(extra);
      const steps = [];
      if (act === 'weed') {
        const spots = [[-1.5, 0.4], [0.75, -0.4], [1.7, 0.75]], k = Math.max(0, Math.min(3, s0.weeds || 1) - 1);
        const [x, zz] = spots[(k + p.id) % 3];
        steps.push({ x, z: zz * p.side, row: 0, k: 0 });
      } else {
        const list = act === 'sow' || act === 'fert' ? [0, 1, 2, 3] : rows;
        list.forEach((row, ri) => { for (let j = 0; j < 6; j++) { const k = ri % 2 ? 5 - j : j; steps.push({ x: PLANT_X[k], z: ROW_Z(p, row), row, k, dir: ri % 2 ? -1 : 1 }); } });
      }
      const dt = machine ? 0.18 : STEP[act] || 0.4, T = steps.length * dt + 0.6;
      // 도구
      let tool = null, pivot = new THREE.Group(), mach = null;
      if (machine) {
        mach = act === 'plough' ? buildTiller() : act === 'water' ? buildSprinkler() : buildCombine();
        mach.scale.setScalar(0.85);
        extra.add(mach);
      } else {
        tool = act === 'plough' || act === 'weed' ? buildHoe() : act === 'water' ? buildCan() : act === 'harvest' ? buildSickle() : bag(act === 'fert' ? '#F2EEE4' : act === 'sow' && crop === 'rice' ? '#86B85A' : '#D8B27A');
        pivot.add(tool);
        extra.add(pivot);
      }
      const hv0 = s0.c ? s0.hv || 0 : 0;
      const Z = new THREE.Matrix4().makeScale(0, 0, 0);
      const falling = [];
      function reveal(st) {
        const { x, z, row, k } = st;
        if (act === 'plough') {
          extra.add(box(0.76, paddy ? 0.18 : 0.3, paddy ? 0.6 : 0.5, fmat(C.ridge), x, paddy ? 0.09 : 0.15, z));
          puffAt(q, x, z, '#8A6A4A', 10, 1.1);
        } else if (act === 'water') {
          extra.add(box(0.78, 0.135, 0.53, fmat(C.wet), x, 0.142, z));
          if (!machine) puffAt(q, x, z, '#7EC8F2', 6, 0.4, 0.3, 0.09);
        } else if (act === 'harvest') {
          const i = (row - hv0) * 6 + k;
          if (q.plants && i >= 0 && i < q.plants.count) { q.plants.setMatrixAt(i, Z); q.plants.instanceMatrix.needsUpdate = true; }
          extra.add(box(0.78, 0.05, 0.5, fmat(C.stub), x, 0.12, z), cyl(0.025, 0.03, 0.12, fmat(C.stubStalk), x, 0.18, z, 5));
          puffAt(q, x, z, '#FFD96A', 10, 1.4);
        } else if (act === 'sow') {
          if (crop === 'rice') for (let j = 0; j < 3; j++) { const c = mk(new THREE.ConeGeometry(0.03, 0.2, 4), fmat('#6DB84A'), x + (j - 1) * 0.04, 0.24, z); c.rotation.z = (j - 1) * 0.25; extra.add(c); }
          else extra.add(ball(crop === 'potato' ? 0.06 : 0.035, fmat(crop === 'potato' ? '#B58A55' : C.seed), x, 0.22, z, 6));
        } else if (act === 'fert') {
          for (let j = 0; j < 2; j++) extra.add(ball(0.03, fmat(C.fert), x + (j - 0.5) * 0.3, 0.21, z + 0.2, 4));
          puffAt(q, x, z + 0.2, '#F2EEE4', 5, 0.4, 0.3, 0.07);
        } else if (act === 'weed') {
          const w = new THREE.Group();
          for (let j = 0; j < 4; j++) { const c = mk(new THREE.ConeGeometry(0.06, 0.34, 4), fmat(C.weed), Math.cos(j * 1.6) * 0.08, 0.17, Math.sin(j * 1.6) * 0.08); c.rotation.z = (j - 1.5) * 0.3; w.add(c); }
          w.add(cyl(0.01, 0.03, 0.2, fmat('#C9B08A'), 0, -0.08, 0, 5)); // 뿌리
          w.position.set(x, 0.15, z);
          extra.add(w);
          falling.push({ o: w, t0: null, up: true });
          puffAt(q, x, z, '#8A6A4A', 14, 1.2);
        }
        if (act === 'sow' || act === 'fert') { // 자루에서 떨어지는 알갱이
          const b = ball(act === 'sow' && crop === 'potato' ? 0.06 : 0.04, fmat(act === 'fert' ? C.fert : crop === 'rice' ? '#6DB84A' : C.seed), x, 0.75, z, 6);
          extra.add(b);
          falling.push({ o: b, t0: null });
        }
      }
      let done1 = -1;
      fxList.push({ t: 0, T, tick: (t, d) => {
        const i = Math.min(steps.length - 1, Math.floor(t / dt)), u = Math.min(1, (t - i * dt) / dt), st = steps[i], prev = steps[Math.max(0, i - 1)];
        const mv = Math.min(1, u / 0.3), x = prev.x + (st.x - prev.x) * mv, z = prev.z + (st.z - prev.z) * mv;
        if (mach) {
          if (act === 'water') { mach.position.set(0, 0, 0); if (mach.userData.head) mach.userData.head.rotation.y = t * 9; if (Math.random() < 0.5) puffAt(q, (Math.random() - 0.5) * 4.4, ROW_Z(p, st.row), '#8FD3F0', 4, 1.6, 0.5, 0.09); }
          else { mach.position.set(x + (st.dir || 1) * (act === 'plough' ? 0.5 : -1.0), 0, z); mach.rotation.y = (st.dir || 1) > 0 ? 0 : Math.PI; }
        } else {
          pivot.position.set(x + (act === 'harvest' ? 0.25 : 0.4), act === 'sow' || act === 'fert' ? 0.75 : act === 'water' ? 0.45 : 0.15, z + (act === 'water' ? -0.25 * p.side : 0));
          const sw = u < 0.5 ? u / 0.5 : u < 0.65 ? 1 - (u - 0.5) / 0.15 : 0; // 들어 올렸다가 내려찍는다
          if (act === 'plough' || act === 'weed') pivot.rotation.z = -1.0 * sw + 0.1;
          else if (act === 'harvest') { pivot.rotation.z = 0.5; pivot.rotation.y = -1.2 * sw + 0.4; }
          else if (act === 'water') pivot.rotation.z = u > 0.2 && u < 0.85 ? -0.55 : 0;
          else pivot.rotation.z = Math.sin(u * Math.PI) * -0.5;
          if (act === 'water' && u > 0.25 && u < 0.85 && Math.random() < 0.5) puffAt(q, st.x, st.z, '#7EC8F2', 3, 0.2, 0.25, 0.08);
        }
        // 그 자리에서 일이 일어나는 때: 손은 내려찍는 때, 기계는 지나가는 때
        const at = machine ? 0.5 : act === 'water' ? 0.3 : act === 'sow' || act === 'fert' ? 0.2 : 0.6;
        if (u >= at && done1 < i) { for (let j = done1 + 1; j <= i; j++) reveal(steps[j]); done1 = i; }
        for (const f of falling) {
          if (f.t0 == null) f.t0 = t;
          const k = t - f.t0;
          if (f.up) { f.o.position.y = 0.15 + k * 1.4; f.o.rotation.z = k * 4; f.o.visible = k < 0.8; }
          else f.o.position.y = Math.max(0.22, 0.75 - k * k * 6);
        }
      }, end: () => {
        q.g.remove(extra);
        extra.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
        release(id);
        done();
      } });
    });
  }
  // 움직이는 것: 물레방아, 논물 차오르기, 일하는 모습
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    const d = Math.min(dt || 0.016, 0.1);
    if (ww.userData.wheel) ww.userData.wheel.rotation.z -= d * 0.8;
    for (const q of plots) if (q.water && q.waterLevel !== q.waterTo) {
      q.waterLevel += Math.sign(q.waterTo - q.waterLevel) * Math.min(Math.abs(q.waterTo - q.waterLevel), d * (q.waterK || 0.7));
      q.water.visible = q.waterLevel > 0.01;
      q.water.position.y = 0.06 + 0.13 * q.waterLevel;
    }
    const now = performance.now();
    for (let i = fxList.length - 1; i >= 0; i--) {
      const f = fxList[i];
      if (f.t0 == null) f.t0 = now;
      f.t = (now - f.t0) / 1000; // 화면이 느려도 정해진 시간에 끝나게 실제 시간으로 잰다
      f.tick(Math.min(f.t, f.T), d);
      if (f.t >= f.T) { f.end(); fxList.splice(i, 1); }
    }
  });
  // 자람이 한 단계 넘어가면 (서버를 다시 부르지 않아도) 다시 그린다
  let lastList = null;
  function refresh(now) { if (lastList) update(lastList, now); }

  return {
    update: (list, now, opt) => { lastList = list; update(list, now, opt); },
    refresh, fx, hold, release, play,
    plotOf: (id) => plots[id - 1] && plots[id - 1].p,
    doorOf: (id) => plots[id - 1] && plots[id - 1].p.door,
  };
}
