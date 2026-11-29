// 진숲 어린이 마을 — 레이싱 섬 (마을 섬 북동쪽, 동쪽 길이 꺾이는 곳에서 비스듬한 나무 다리를 건넌다)
// 섬 가운데에 운동장 모양 경주로(곧은 길 둘과 반원 둘, 한 바퀴 약 99.7)가 있고, 다리 쪽 곧은 길에 출발·도착 문(신호등)이 있다.
// 다리에서 들어오면 넓은 마당에 '출발선' 부스, 기록판, 빌리는 자전거가 있고, 경주로 건너편에는 관람석, 가운데 잔디밭에는 시상대가 있다.
// 경주로 반원 바깥에는 타이어 벽이 있다. 경주는 js/race.js가 맡고, 이 파일은 섬 모양과 경주로 좌표를 정한다.
// 섬 기준 좌표: a는 경주로가 길게 놓인 쪽(관람석을 보고 서면 오른쪽 +), b는 다리 반대쪽(관람석 쪽 +).
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { RACE_ISLE, RB_U, makeIsle, makeTree } from './isles.js';
import { mergeStatic, mergeColored } from './merge.js';
import { makeVehicle } from './vehicles.js';

const I = RACE_ISLE;
const BX = RB_U.x, BZ = RB_U.z; // 관람석 쪽 (다리가 뻗은 쪽)
const AX = -BZ, AZ = BX; // 관람석을 보고 섰을 때 오른쪽
const TAU = Math.PI * 2;
const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
// 경주로: 곧은 길 반 길이 L, 반원 반지름 R(가운데 줄), 반너비 HW, 벽까지 BAR(가운데 줄에서), LAPS 바퀴
export const TRACK = { L: 10, R: 9.5, HW: 2.6, BAR: 4.2, LAPS: 3 };
TRACK.P = 4 * TRACK.L + TAU * TRACK.R; // 한 바퀴 (가운데 줄)

export function toWorld(a, b) { return { x: I.x + a * AX + b * BX, z: I.z + a * AZ + b * BZ }; }
export function toLocal(x, z) { const dx = x - I.x, dz = z - I.z; return { a: dx * AX + dz * AZ, b: dx * BX + dz * BZ }; }
// 섬 기준 방향 (da, db)을 마을의 rotation.y로
export function yawOf(da, db) { return Math.atan2(da * AX + db * BX, da * AZ + db * BZ); }
// 바라보는 쪽이 -b(다리 쪽)인 물건의 rotation.y와, +b(관람석 쪽)인 물건의 rotation.y
export const FACE_BRIDGE = Math.atan2(-BX, -BZ), FACE_STAND = Math.atan2(BX, BZ);

// 가운데 줄 s(0~P), 옆 c(바깥이 +)의 섬 기준 자리와 앞 방향. s 0은 출발선 (다리 쪽 곧은 길 가운데), +a 쪽으로 달린다
export function trackLocal(s, c = 0) {
  const { L, R, P } = TRACK;
  s = ((s % P) + P) % P;
  const q = R + c, h = Math.PI * R;
  if (s < L) return { a: s, b: -q, ta: 1, tb: 0 };
  if (s < L + h) { const f = (s - L) / R; return { a: L + q * Math.sin(f), b: -q * Math.cos(f), ta: Math.cos(f), tb: Math.sin(f) }; }
  if (s < 3 * L + h) { const d = s - L - h; return { a: L - d, b: q, ta: -1, tb: 0 }; }
  if (s < 3 * L + 2 * h) { const f = (s - 3 * L - h) / R; return { a: -L - q * Math.sin(f), b: q * Math.cos(f), ta: -Math.cos(f), tb: -Math.sin(f) }; }
  return { a: s - P, b: -q, ta: 1, tb: 0 };
}
// 마을 자리 + 앞 방향(rotation.y)
export function trackPoint(s, c = 0) {
  const t = trackLocal(s, c), w = toWorld(t.a, t.b);
  return { x: w.x, z: w.z, yaw: yawOf(t.ta, t.tb) };
}
// 섬 기준 자리 → 가운데 줄 s와 옆 c (바깥 +)
export function trackProject(a, b) {
  const { L, R, P } = TRACK, h = Math.PI * R;
  if (a > L) return { s: L + Math.atan2(a - L, -b) * R, c: Math.hypot(a - L, b) - R };
  if (a < -L) return { s: 3 * L + h + Math.atan2(-a - L, b) * R, c: Math.hypot(a + L, b) - R };
  if (b < 0) return { s: a >= 0 ? a : P + a, c: -b - R };
  return { s: L + h + (L - a), c: b - R };
}
// 출발 자리 넷: 출발선 뒤에 둘씩 엇갈려 선다 (s는 출발선에서 거꾸로 간 거리, 음수)
export const GRID = [{ s: -1.8, c: -1.15 }, { s: -3.2, c: 1.15 }, { s: -5.0, c: -1.15 }, { s: -6.4, c: 1.15 }];
export function gridPoint(i) { const g = GRID[i] || GRID[0]; return { ...trackPoint(g.s, g.c), s: g.s, c: g.c }; }
// 마당 물건 자리 (섬 기준)
export const BOOTH = { a: -3.4, b: -15.6 }; // 출발선 부스 ('race')
export const BOARD = { a: 3.6, b: -15.6 }; // 기록판 ('race_board')
const RENT_AT = { a: -9.6, b: -16.2 }; // 빌리는 자전거 자리
const GATE_B = -21.4; // 섬 들어오는 문
const STAND = { b: 15.7, hw: 7.2, hd: 1.9 }; // 관람석
const PODIUM = { a: 0, b: 0.4 };

// 길 그물에 쓸 점들 (다리 끝, 마당, 경주로 둘레, 잔디밭)
export function raceRoadPoints() {
  const out = [];
  const add = (a, b) => { const w = toWorld(a, b); out.push([w.x, w.z]); };
  for (const b of [-22.6, -19.5]) add(0, b);
  for (const a of [-12, -7, -2.5, 2.5, 7, 12]) add(a, -18.5);
  for (const a of [-6, 0, 6]) add(a, -13.6);
  add(BOOTH.a, BOOTH.b - 1.6); add(BOARD.a, BOARD.b - 1.6);
  for (let s = 0; s < TRACK.P; s += 5) { const t = trackLocal(s, 0); add(t.a, t.b); }
  for (const a of [-7, -3.5, 3.5, 7]) add(a, -2.4);
  for (const a of [-5, 0, 5]) add(a, 3.4);
  for (const a of [-8, 0, 8]) add(a, STAND.b - STAND.hd - 1.1);
  return out;
}

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), c, x, y, z); g.add(o); return o; };
const cyl = (g, rt, rb, h, c, x, y, z, n = 12) => { const o = mk(new THREE.CylinderGeometry(rt, rb, h, n), c, x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z) => { const o = mk(new THREE.SphereGeometry(r, 14, 10), c, x, y, z); g.add(o); return o; };
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// 체크무늬 띠 그림 (출발·도착 문, 섬 들어오는 문)
function bannerTex(text, { sub = '', bg = '#FFFDF7', fg = '#2F2C2C' } = {}) {
  return canvasTex(1024, 256, (ctx, w, h) => {
    const sq = 32;
    for (let y = 0; y < h; y += sq) for (let x = 0; x < w; x += sq) { ctx.fillStyle = ((x + y) / sq) % 2 ? '#2F2C2C' : '#FFFFFF'; ctx.fillRect(x, y, sq, sq); }
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(sq, sq * 0.75, w - sq * 2, h - sq * 1.5, 26); ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let size = sub ? 96 : 118;
    ctx.font = `${size}px ${FONT}`;
    while (ctx.measureText(text).width > w - 140 && size > 40) { size -= 4; ctx.font = `${size}px ${FONT}`; }
    ctx.fillText(text, w / 2, sub ? h * 0.42 : h / 2 + 6);
    if (sub) { ctx.font = `44px ${FONT}`; ctx.globalAlpha = 0.8; ctx.fillText(sub, w / 2, h * 0.76); }
  });
}
const texMat = (t) => new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() });

export function buildRaceIsle(v, { signMesh } = {}) {
  const scene = v.scene;
  const { L, R, HW, BAR, P } = TRACK;
  // ---------- 땅 그림: 경주로, 연석, 출발선, 마당, 잔디밭 ----------
  makeIsle(scene, I, {
    layer: 6,
    draw: (ctx, px, u) => {
      const Pt = (a, b) => [px(a * AX + b * BX), px(a * AZ + b * BZ)];
      const line = (c, w, color, s0 = 0, s1 = P, dash = null) => {
        ctx.strokeStyle = color; ctx.lineWidth = w * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.setLineDash(dash ? dash.map((d) => d * u) : []);
        ctx.beginPath();
        for (let s = s0, k = 0; s <= s1 + 1e-6; s += 0.25, k++) { const t = trackLocal(s, c); const [x, y] = Pt(t.a, t.b); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
        ctx.setLineDash([]);
      };
      // 마당 (다리에서 경주로까지 밝은 돌바닥)
      ctx.fillStyle = '#E8D9B8';
      ctx.beginPath();
      { const pts = [[-14, -13.2], [14, -13.2], [12, -21], [3.2, -24.5], [-3.2, -24.5], [-12, -21]]; pts.forEach(([a, b], i) => { const [x, y] = Pt(a, b); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(160,130,90,0.35)'; ctx.lineWidth = 0.08 * u;
      for (let a = -13; a <= 13; a += 1.6) { const [x1, y1] = Pt(a, -13.3), [x2, y2] = Pt(a * 0.8, -23); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
      // 관람석 앞 마당
      ctx.fillStyle = '#E3D3B0';
      { const pts = [[-9, STAND.b - STAND.hd - 1.7], [9, STAND.b - STAND.hd - 1.7], [9, STAND.b + STAND.hd + 0.6], [-9, STAND.b + STAND.hd + 0.6]]; ctx.beginPath(); pts.forEach(([a, b], i) => { const [x, y] = Pt(a, b); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); }
      // 바퀴 자국 나는 흙길(벽 안쪽 여유)
      line(0, (BAR - 0.4) * 2, '#C9B27E');
      // 경주로
      line(0, HW * 2, '#6F6E78');
      line(-0.9, 0.05, 'rgba(255,255,255,0.08)'); line(0.9, 0.05, 'rgba(255,255,255,0.08)');
      line(0, 0.14, '#F4F1EA', 0, P, [1.2, 1.4]); // 가운데 점선
      for (const c of [-HW + 0.12, HW - 0.12]) line(c, 0.14, '#FFFFFF');
      // 반원 연석 (빨강·하양)
      for (const c of [-HW - 0.18, HW + 0.18]) for (const [s0, s1] of [[L, L + Math.PI * R], [3 * L + Math.PI * R, 3 * L + 2 * Math.PI * R]]) {
        line(c, 0.36, '#FFFFFF', s0, s1);
        line(c, 0.36, '#E5484D', s0, s1, [0.9, 0.9]);
      }
      // 출발·도착선 (체크무늬 두 줄)
      { const sq = 0.42, n = Math.round((HW * 2) / sq);
        for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
          ctx.fillStyle = (i + j) % 2 ? '#2F2C2C' : '#FFFFFF';
          const c0 = -HW + (i * HW * 2) / n, c1 = -HW + ((i + 1) * HW * 2) / n, a0 = -sq + j * sq, a1 = a0 + sq;
          const q = [[a0, -R - c0], [a1, -R - c0], [a1, -R - c1], [a0, -R - c1]].map(([a, b]) => Pt(a, b));
          ctx.beginPath(); q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
        }
      }
      // 출발 자리 표시 (ㄷ 모양)
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.1 * u;
      for (const g of GRID) {
        const t = trackLocal(g.s, g.c);
        const q = [[t.a + 0.5, t.b - 0.55], [t.a - 0.5, t.b - 0.55], [t.a - 0.5, t.b + 0.55], [t.a + 0.5, t.b + 0.55]].map(([a, b]) => Pt(a, b));
        ctx.beginPath(); q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      }
      // 달리는 쪽 화살표 (곧은 길마다 둘)
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (const s of [5.5, L + Math.PI * R + 6, L + Math.PI * R + 14, 3 * L + 2 * Math.PI * R + 4.5]) {
        const t = trackLocal(s, 0);
        const tip = Pt(t.a + t.ta * 0.8, t.b + t.tb * 0.8), l1 = Pt(t.a - t.ta * 0.3 - t.tb * 0.7, t.b - t.tb * 0.3 + t.ta * 0.7), l2 = Pt(t.a - t.ta * 0.3 + t.tb * 0.7, t.b - t.tb * 0.3 - t.ta * 0.7);
        ctx.beginPath(); ctx.moveTo(...tip); ctx.lineTo(...l1); ctx.lineTo(...l2); ctx.closePath(); ctx.fill();
      }
      // 잔디밭 무늬 (가운데 잔디 줄무늬)
      ctx.fillStyle = 'rgba(120,190,90,0.35)';
      for (let k = -3; k <= 3; k++) {
        const q = [[-L, k * 1.8 - 0.45], [L, k * 1.8 - 0.45], [L, k * 1.8 + 0.45], [-L, k * 1.8 + 0.45]].map(([a, b]) => Pt(a, b));
        ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
      }
    },
  });

  const deco = new THREE.Group();
  const place = (g, a, b, rot = FACE_BRIDGE, y = 0) => { const w = toWorld(a, b); g.position.set(w.x, y, w.z); g.rotation.y = rot; return g; };
  // ---------- 출발·도착 문과 신호등 ----------
  const lampMats = ['#E5484D', '#F7C948', '#5BC46A'].map((c) => new THREE.MeshToonMaterial({ color: '#4A4646', gradientMap: toonGradient(), emissive: new THREE.Color(c), emissiveIntensity: 0, userData: { on: c } }));
  {
    const g = new THREE.Group();
    const span = HW + 0.55;
    for (const s of [-1, 1]) {
      cyl(g, 0.16, 0.2, 3.9, '#F4F1EA', s * span, 1.95, 0, 12);
      for (let k = 0; k < 5; k++) cyl(g, 0.165, 0.165, 0.22, k % 2 ? '#E5484D' : '#F4F1EA', s * span, 0.5 + k * 0.7, 0, 12);
    }
    const bm = texMat(bannerTex('출발 · 도착', { sub: '세 바퀴를 돌아요' }));
    const banner = mk(new THREE.BoxGeometry(span * 2 + 0.5, 0.95, 0.14), [toon('#2F2C2C'), toon('#2F2C2C'), toon('#2F2C2C'), toon('#2F2C2C'), bm, bm]);
    banner.position.set(0, 3.55, 0);
    g.add(banner);
    // 신호등 (빨강, 노랑, 초록): 출발선을 바라보는 쪽(-a)과 반대쪽 둘 다
    const tl = new THREE.Group();
    box(tl, 1.25, 0.46, 0.3, '#2F2C2C', 0, 0, 0);
    lampMats.forEach((m, i) => { for (const z of [-0.16, 0.16]) { const l = mk(new THREE.SphereGeometry(0.15, 14, 10), m, (i - 1) * 0.38, 0, z); l.scale.z = 0.5; l.userData.noMerge = true; tl.add(l); } });
    tl.position.set(0, 2.85, 0);
    g.add(tl);
    // 문은 경주로를 가로지른다: 문의 x가 경주로 옆(b), 문의 z가 달리는 쪽(a)
    const w = toWorld(0, -R);
    g.position.set(w.x, 0, w.z);
    g.rotation.y = Math.atan2(AX, AZ); // 문 앞(+z)이 +a(달리는 쪽), 문의 x가 경주로를 가로지르는 b
    mergeStatic(g); // 신호등 불(noMerge)과 그림 띠는 따로 남는다
    deco.add(g);
    for (const s of [-1, 1]) { const p = toWorld(0, -R + s * span); v.addObstacleCircle(p.x, p.z, 0.22, true); }
  }
  function setLights(k) {
    // k: '' 모두 꺼짐, 'r' 빨강, 'y' 노랑, 'g' 초록
    lampMats.forEach((m, i) => { m.emissiveIntensity = (k === 'r' && i === 0) || (k === 'y' && i === 1) || (k === 'g' && i === 2) ? 1.6 : 0; m.color.set(m.emissiveIntensity ? m.userData.on : '#4A4646'); });
  }
  setLights('');

  // ---------- 섬 들어오는 문 ----------
  {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      cyl(g, 0.13, 0.16, 3.1, '#F4F1EA', s * 2.1, 1.55, 0, 10);
      ball(g, 0.18, '#E5484D', s * 2.1, 3.15, 0);
      // 체크무늬 깃발
      const fl = mk(new THREE.PlaneGeometry(0.8, 0.55), new THREE.MeshToonMaterial({ map: canvasTex(64, 44, (c) => { for (let y = 0; y < 44; y += 11) for (let x = 0; x < 64; x += 16) { c.fillStyle = ((x / 16 + y / 11) % 2) ? '#2F2C2C' : '#FFFFFF'; c.fillRect(x, y, 16, 11); } }), gradientMap: toonGradient(), side: THREE.DoubleSide }), s * 2.1 + s * 0.42, 2.85, 0);
      g.add(fl);
    }
    const bm = texMat(bannerTex('레이싱 섬', { sub: '출발선 부스를 누르면 경주해요' }));
    const banner = mk(new THREE.BoxGeometry(4.0, 1.0, 0.12), [toon('#2F2C2C'), toon('#2F2C2C'), toon('#2F2C2C'), toon('#2F2C2C'), bm, bm]);
    banner.position.set(0, 2.45, 0);
    g.add(banner);
    place(g, 0, GATE_B);
    deco.add(g);
    for (const s of [-1, 1]) { const p = toWorld(s * 2.1 * -1, GATE_B); v.addObstacleCircle(p.x, p.z, 0.2, true); }
  }

  // ---------- 출발선 부스 ('race') ----------
  {
    const g = new THREE.Group();
    box(g, 2.0, 1.0, 1.2, '#F4F1EA', 0, 0.5, 0);
    box(g, 2.1, 0.12, 1.3, '#E5484D', 0, 1.02, 0);
    for (const s of [-1, 1]) cyl(g, 0.06, 0.06, 1.3, '#B7B4AC', s * 0.9, 1.7, -0.45, 8);
    const roof = mk(new THREE.BoxGeometry(2.3, 0.14, 1.5), texMat(canvasTex(256, 64, (c) => { for (let x = 0; x < 256; x += 32) { c.fillStyle = (x / 32) % 2 ? '#E5484D' : '#FFFFFF'; c.fillRect(x, 0, 32, 64); } })), 0, 2.4, 0);
    g.add(roof);
    // 앞에 체크무늬 깃발을 든 받침
    cyl(g, 0.04, 0.04, 1.5, '#5A5656', 0.75, 1.75, 0.5, 6);
    const fl = mk(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshToonMaterial({ map: canvasTex(56, 40, (c) => { for (let y = 0; y < 40; y += 10) for (let x = 0; x < 56; x += 14) { c.fillStyle = ((x / 14 + y / 10) % 2) ? '#2F2C2C' : '#FFFFFF'; c.fillRect(x, y, 14, 10); } }), gradientMap: toonGradient(), side: THREE.DoubleSide }), 1.1, 2.25, 0.5);
    g.add(fl);
    if (signMesh) {
      const sg = signMesh('🏁 출발선', 1.9, { bg: '#2F2C2C', fg: '#FFFDF7', border: '#E5484D', sub: '눌러서 경주하기' });
      sg.position.set(0, 0.6, 0.62);
      g.add(sg);
    }
    place(g, BOOTH.a, BOOTH.b);
    g.userData.pick = { type: 'building', id: 'race' };
    mergeStatic(g);
    scene.add(g);
    v.pickRoots.push(g);
    const p = toWorld(BOOTH.a, BOOTH.b);
    v.addObstacleBox(p.x, p.z, 1.05, 0.65, FACE_BRIDGE);
    const d = toWorld(BOOTH.a, BOOTH.b - 1.6);
    v.doors.push({ id: 'race', name: '레이싱 섬 출발선', pos: new THREE.Vector3(d.x, 0, d.z), group: g });
  }
  // ---------- 기록판 ('race_board') ----------
  {
    const g = new THREE.Group();
    for (const s of [-1, 1]) cyl(g, 0.09, 0.11, 2.4, '#8B5E3C', s * 1.3, 1.2, 0, 8);
    const bm = texMat(canvasTex(512, 300, (c, w, h) => {
      c.fillStyle = '#2F5E3A'; c.beginPath(); c.roundRect(0, 0, w, h, 26); c.fill();
      c.fillStyle = '#3F7A4A'; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 18); c.fill();
      c.fillStyle = '#FFE08A'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `64px ${FONT}`; c.fillText('🏆 기록판', w / 2, 80);
      c.fillStyle = '#FFFDF7'; c.font = `34px ${FONT}`;
      c.fillText('이번 주 가장 빠른 기록', w / 2, 160);
      c.fillText('자전거 · 오토바이 · 자동차', w / 2, 215);
    }));
    const panel = mk(new THREE.BoxGeometry(2.7, 1.6, 0.1), [toon('#5A3D2B'), toon('#5A3D2B'), toon('#5A3D2B'), toon('#5A3D2B'), bm, toon('#5A3D2B')], 0, 1.65, 0);
    g.add(panel);
    place(g, BOARD.a, BOARD.b);
    g.userData.pick = { type: 'building', id: 'race_board' };
    mergeStatic(g);
    scene.add(g);
    v.pickRoots.push(g);
    const p = toWorld(BOARD.a, BOARD.b);
    v.addObstacleBox(p.x, p.z, 1.4, 0.15, FACE_BRIDGE);
    const d = toWorld(BOARD.a, BOARD.b - 1.6);
    v.doors.push({ id: 'race_board', name: '레이싱 기록판', pos: new THREE.Vector3(d.x, 0, d.z), group: g });
  }
  // ---------- 빌리는 자전거 (꾸미기: 거치대에 세 대) ----------
  {
    const g = new THREE.Group();
    box(g, 3.2, 0.08, 0.5, '#B7B4AC', 0, 0.04, 0);
    for (let i = 0; i < 3; i++) {
      const bk = makeVehicle(4);
      bk.position.set((i - 1) * 1.0, 0, 0);
      bk.rotation.y = Math.PI / 2;
      g.add(bk);
      cyl(g, 0.03, 0.03, 0.5, '#5A5656', (i - 1) * 1.0, 0.25, 0.3, 6);
    }
    if (signMesh) {
      const sg = signMesh('빌리는 자전거', 1.6, { bg: '#6CC24A', fg: '#FFFDF7', border: '#3F7A4A' });
      const post = new THREE.Group();
      box(post, 0.1, 1.3, 0.1, '#8B5E3C', 0, 0.65, 0);
      sg.position.set(0, 1.45, 0.06);
      post.add(sg);
      post.position.set(2.1, 0, 0);
      g.add(post);
    }
    place(g, RENT_AT.a, RENT_AT.b);
    mergeStatic(g);
    deco.add(g);
    const p = toWorld(RENT_AT.a, RENT_AT.b);
    v.addObstacleBox(p.x, p.z, 1.9, 0.55, FACE_BRIDGE);
    const q = toWorld(RENT_AT.a - 2.1, RENT_AT.b);
    v.addObstacleCircle(q.x, q.z, 0.12);
  }

  // ---------- 관람석 (경주로 건너편, 경주로를 본다) ----------
  {
    const g = new THREE.Group();
    const cols = ['#4FA9DE', '#F7C948', '#EF5B5B', '#6CC24A', '#B18CE0'];
    for (let r = 0; r < 3; r++) {
      const z = 0.9 - r * 1.15, y = 0.3 + r * 0.45;
      box(g, STAND.hw * 2, y + 0.05, 1.15, '#D9D6CF', 0, (y + 0.05) / 2, z);
      for (let k = 0; k < 13; k++) box(g, 0.75, 0.12, 0.6, cols[(k + r) % cols.length], -STAND.hw + 0.65 + k * ((STAND.hw * 2 - 1.3) / 12), y + 0.11, z + 0.15);
    }
    // 지붕 (줄무늬 천막)
    for (const s of [-1, 1]) for (const z of [-1.6, 1.4]) cyl(g, 0.07, 0.07, 3.6, '#F4F1EA', s * (STAND.hw - 0.3), 1.8, z, 8);
    const rm = texMat(canvasTex(512, 64, (c) => { for (let x = 0; x < 512; x += 32) { c.fillStyle = (x / 32) % 2 ? '#4FA9DE' : '#FFFFFF'; c.fillRect(x, 0, 32, 64); } }));
    const roof = mk(new THREE.BoxGeometry(STAND.hw * 2 + 0.4, 0.1, 3.6), rm, 0, 3.6, -0.1);
    roof.rotation.x = -0.12;
    g.add(roof);
    if (signMesh) {
      const sg = signMesh('관람석', 1.8, { bg: '#4FA9DE', fg: '#FFFDF7', border: '#2F7FB0' });
      sg.position.set(0, 3.25, 1.45);
      g.add(sg);
    }
    place(g, 0, STAND.b, FACE_BRIDGE);
    mergeColored(g, VC);
    mergeStatic(g);
    deco.add(g);
    const p = toWorld(0, STAND.b);
    v.addObstacleBox(p.x, p.z, STAND.hw, STAND.hd, FACE_BRIDGE);
  }
  // ---------- 시상대와 우승컵 (가운데 잔디밭) ----------
  {
    const g = new THREE.Group();
    for (const [x, h, c, n] of [[0, 0.9, '#F7C948', '1'], [-1.25, 0.6, '#C9CED6', '2'], [1.25, 0.42, '#D9A066', '3']]) {
      box(g, 1.2, h, 1.1, '#F4F1EA', x, h / 2, 0);
      box(g, 1.22, 0.12, 1.12, c, x, h - 0.06, 0);
      const t = texMat(canvasTex(64, 64, (ctx) => { ctx.fillStyle = c; ctx.fillRect(0, 0, 64, 64); ctx.fillStyle = '#5A3D2B'; ctx.font = `48px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, 32, 36); }));
      const pl = mk(new THREE.PlaneGeometry(0.5, 0.5), t, x, h * 0.45, 0.56);
      g.add(pl);
    }
    // 우승컵 (1등 자리 위)
    const cup = new THREE.Group();
    cyl(cup, 0.18, 0.24, 0.12, '#C9A13A', 0, 0.06, 0, 14);
    cyl(cup, 0.05, 0.05, 0.3, '#E9B949', 0, 0.27, 0, 8);
    cyl(cup, 0.3, 0.12, 0.42, '#F2C94C', 0, 0.62, 0, 16);
    for (const s of [-1, 1]) { const hd = mk(new THREE.TorusGeometry(0.13, 0.035, 6, 12, Math.PI), '#F2C94C', s * 0.3, 0.66, 0); hd.rotation.z = s * Math.PI / 2; cup.add(hd); }
    cup.position.set(0, 0.9, 0);
    g.add(cup);
    place(g, PODIUM.a, PODIUM.b, FACE_BRIDGE);
    mergeColored(g, VC);
    mergeStatic(g);
    deco.add(g);
    const p = toWorld(PODIUM.a, PODIUM.b);
    v.addObstacleBox(p.x, p.z, 1.9, 0.6, FACE_BRIDGE);
  }
  // ---------- 타이어 벽 (반원 바깥) ----------
  {
    const pts = [];
    for (const [cx, sgn] of [[L, 1], [-L, -1]]) {
      const rr = R + BAR + 0.35;
      const n = Math.round((Math.PI * rr) / 0.95);
      for (let k = 0; k <= n; k++) {
        const f = (k / n) * Math.PI;
        const a = cx + sgn * rr * Math.sin(f), b = -sgn * rr * Math.cos(f);
        if (Math.abs(a) < L + 0.3) continue; // 곧은 길 옆은 비워 둔다 (마당과 관람석 쪽으로 드나든다)
        pts.push([a, b, k]);
      }
    }
    const geo = new THREE.TorusGeometry(0.26, 0.13, 8, 14);
    const mats = [toon('#2F2C2C'), toon('#E5484D'), toon('#F4F1EA')];
    const ims = mats.map((m) => { const im = new THREE.InstancedMesh(geo, m, pts.length * 2); im.castShadow = true; im.receiveShadow = true; im.count = 0; return im; });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), sc = new THREE.Vector3(1, 1, 1);
    for (const [a, b, k] of pts) {
      const w = toWorld(a, b);
      for (let j = 0; j < 2; j++) {
        const im = j === 1 ? ims[k % 2 ? 1 : 2] : ims[0];
        m4.compose(new THREE.Vector3(w.x, 0.14 + j * 0.25, w.z), q, sc);
        im.setMatrixAt(im.count++, m4);
      }
      v.addObstacleCircle(w.x, w.z, 0.42);
    }
    for (const im of ims) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); scene.add(im); }
  }
  // ---------- 깃대, 고깔, 야자나무 ----------
  {
    const flagCols = ['#E5484D', '#F7C948', '#4FA9DE', '#6CC24A', '#B18CE0'];
    const flags = new THREE.Group();
    const spots = [[-12.5, -14.6], [12.5, -14.6], [-9.6, STAND.b - 0.3], [9.6, STAND.b - 0.3], [-6.2, GATE_B + 0.3], [6.2, GATE_B + 0.3]];
    spots.forEach(([a, b], i) => {
      const f = new THREE.Group();
      cyl(f, 0.05, 0.06, 3.2, '#F4F1EA', 0, 1.6, 0, 8);
      const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0.9, -0.25); tri.lineTo(0, -0.5); tri.closePath();
      const fl = mk(new THREE.ShapeGeometry(tri), new THREE.MeshToonMaterial({ color: flagCols[i % flagCols.length], gradientMap: toonGradient(), side: THREE.DoubleSide }), 0.05, 3.1, 0);
      f.add(fl);
      place(f, a, b, FACE_BRIDGE + 0.6 * (i % 2 ? 1 : -1));
      flags.add(f);
      const w = toWorld(a, b);
      v.addObstacleCircle(w.x, w.z, 0.1);
    });
    deco.add(flags);
    const cones = new THREE.Group();
    for (const [a, b] of [[-13.6, -13.6], [13.6, -13.6], [-1.6, GATE_B + 1.3], [1.6, GATE_B + 1.3]]) {
      const c = new THREE.Group();
      cyl(c, 0.04, 0.26, 0.6, '#F28A3C', 0, 0.3, 0, 12);
      cyl(c, 0.17, 0.2, 0.09, '#FFFFFF', 0, 0.3, 0, 12);
      box(c, 0.55, 0.05, 0.55, '#F28A3C', 0, 0.025, 0);
      place(c, a, b);
      cones.add(c);
      const w = toWorld(a, b);
      v.addObstacleCircle(w.x, w.z, 0.28);
    }
    deco.add(cones);
    // 야자나무: 섬 둘레 가운데 벽, 관람석, 마당과 겹치지 않는 곳
    for (let k = 0; k < 28; k++) {
      const f = (k / 28) * TAU, rr = 21.8 + (k % 3) * 0.5;
      const a = Math.cos(f) * rr, b = Math.sin(f) * rr;
      if (b < -12.5 && Math.abs(a) < 15.5) continue; // 마당과 다리
      if (b > STAND.b - STAND.hd - 1.5 && Math.abs(a) < STAND.hw + 2.6) continue; // 관람석
      if (Math.hypot(a - L, b) < R + BAR + 1.3 || Math.hypot(a + L, b) < R + BAR + 1.3) continue; // 타이어 벽 안쪽
      const t = makeTree(k % 4 === 1 ? 'round' : 'palm', 0.85 + (k % 3) * 0.1);
      const w = toWorld(a, b);
      t.position.set(w.x, 0, w.z);
      t.rotation.y = k * 1.7;
      deco.add(t);
      v.addObstacleCircle(w.x, w.z, 0.3);
    }
  }
  scene.add(deco);
  return { setLights };
}
