// 진숲 어린이 마을 — 레이싱 섬 (마을 섬 북동쪽, 동쪽 길이 꺾이는 곳에서 비스듬한 나무 다리를 건넌다)
// 섬 가운데에 한 바퀴 약 220.6인 경주로가 있다 (모양은 js/racetrack.js). 다리 쪽 곧은 길에 출발·도착 문(신호등)이 있고,
// 다리에서 들어오면 넓은 마당에 '출발선' 부스, 기록판, 빌리는 자전거, 출발선을 보는 관람석이 있다. 왼쪽 잔디밭에는 시상대가 있다.
// 둥근 길 바깥에는 타이어 벽이 있다. 경주는 js/race.js가 맡고, 이 파일은 섬 기준 좌표를 마을 좌표로 바꾸고 섬을 짓는다.
// 섬 기준 좌표: a는 출발선에서 달리는 쪽(다리에서 들어와 경주로를 보고 서면 오른쪽 +), b는 다리 반대쪽(+).
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { RACE_ISLE, RB_U, makeIsle, makeTree } from './isles.js';
import { mergeStatic, mergeColored } from './merge.js';
import { makeVehicle } from './vehicles.js';
import { TRACK, trackLocal, trackProject, GRID, TRACK_BENDS, BOOTH, BOARD, RENT_AT, GATE_B, STAND, PODIUM, PLAZA } from './racetrack.js';

export { TRACK, trackLocal, trackProject, GRID, BOOTH, BOARD, TRACK_BENDS };
const I = RACE_ISLE;
const BX = RB_U.x, BZ = RB_U.z; // 다리가 뻗은 쪽 (+b)
const AX = -BZ, AZ = BX; // +b를 보고 섰을 때 오른쪽 (+a)
const TAU = Math.PI * 2;
const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

export function toWorld(a, b) { return { x: I.x + a * AX + b * BX, z: I.z + a * AZ + b * BZ }; }
export function toLocal(x, z) { const dx = x - I.x, dz = z - I.z; return { a: dx * AX + dz * AZ, b: dx * BX + dz * BZ }; }
// 섬 기준 방향 (da, db)을 마을의 rotation.y로
export function yawOf(da, db) { return Math.atan2(da * AX + db * BX, da * AZ + db * BZ); }
// 바라보는 쪽이 -b(다리 쪽)인 물건의 rotation.y와, +b(경주로 쪽)인 물건의 rotation.y
export const FACE_BRIDGE = Math.atan2(-BX, -BZ), FACE_STAND = Math.atan2(BX, BZ);
// 마을 자리 + 앞 방향(rotation.y)
export function trackPoint(s, c = 0) {
  const t = trackLocal(s, c), w = toWorld(t.a, t.b);
  return { x: w.x, z: w.z, yaw: yawOf(t.ta, t.tb) };
}
export function gridPoint(i) { const g = GRID[i] || GRID[0]; return { ...trackPoint(g.s, g.c), s: g.s, c: g.c }; }
// 섬 기준 자리가 경주로 벽 안쪽(가운데 줄에서 BAR + m 안)인지
const nearTrack = (a, b, m = 0) => trackProject(a, b).d < TRACK.BAR + m;

// 길 그물에 쓸 점들 (다리 끝, 마당, 경주로 가운데 줄, 잔디밭)
export function raceRoadPoints() {
  const out = [];
  const add = (a, b) => { const w = toWorld(a, b); out.push([w.x, w.z]); };
  for (const b of [-42, -39.8]) add(0, b);
  for (const a of [-18, -12, -6, 0, 6, 12, 18]) add(a, -35.6);
  for (const a of [-16, -9, 0, 9, 22]) add(a, -27.2);
  add(BOOTH.a, BOOTH.b - 1.6); add(BOARD.a, BOARD.b - 1.6);
  for (let s = 0; s < TRACK.P; s += 6) { const t = trackLocal(s, 0); add(t.a, t.b); }
  // 잔디밭 (경주로 안쪽 두 곳), U자 머리핀 안쪽과 아래(타이어 벽을 돌아가는 길), 섬 둘레 (타이어 벽 바깥)
  for (const [a, b] of [[-17.5, -4], [-21, 7], [-19, 18], [14, 0], [17, 7], [16, 16], [12, -9], [-1.3, 8], [-1.3, 16], [-10.5, -12.2], [0, -12.6], [10.5, -12.2]]) if (!nearTrack(a, b, 0.6)) add(a, b);
  for (let k = 0; k < 28; k++) { const f = (k / 28) * TAU, a = Math.cos(f) * 41.1, b = Math.sin(f) * 41.1; if (!nearTrack(a, b, 0.8)) add(a, b); }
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
const checkerTex = (w, h, sx, sy) => canvasTex(w, h, (c) => { for (let y = 0; y < h; y += sy) for (let x = 0; x < w; x += sx) { c.fillStyle = ((x / sx + y / sy) % 2) ? '#2F2C2C' : '#FFFFFF'; c.fillRect(x, y, sx, sy); } });

export function buildRaceIsle(v, { signMesh } = {}) {
  const scene = v.scene;
  const { HW, BAR, P } = TRACK;
  // ---------- 땅 그림: 경주로, 연석, 출발선, 마당 ----------
  makeIsle(scene, I, {
    layer: 6,
    size: 1536, // 섬이 커서 그림도 크게 (1미터에 16칸쯤)
    draw: (ctx, px, u) => {
      const Pt = (a, b) => [px(a * AX + b * BX), px(a * AZ + b * BZ)];
      const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([a, b], i) => { const [x, y] = Pt(a, b); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); };
      const line = (c, w, color, s0 = 0, s1 = P, dash = null) => {
        ctx.strokeStyle = color; ctx.lineWidth = w * u; ctx.lineCap = dash ? 'butt' : 'round'; ctx.lineJoin = 'round';
        ctx.setLineDash(dash ? dash.map((d) => d * u) : []);
        ctx.beginPath();
        for (let s = s0, k = 0; s <= s1 + 1e-6; s += 0.25, k++) { const t = trackLocal(Math.min(s, s1), c); const [x, y] = Pt(t.a, t.b); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        if (s0 === 0 && s1 === P) ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
      };
      // 마당 (다리에서 경주로까지 밝은 돌바닥, 돌 줄눈)
      poly(PLAZA, '#E8D9B8');
      ctx.strokeStyle = 'rgba(160,130,90,0.3)'; ctx.lineWidth = 0.07 * u;
      for (let a = -20; a <= 24; a += 1.8) { const [x1, y1] = Pt(a, -25.5), [x2, y2] = Pt(a * 0.55, -41.6); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
      for (let b = -27; b > -41; b -= 2.2) { const k = (b + 25.4) / -16.4, half = 22 - k * 13; const [x1, y1] = Pt(-half, b), [x2, y2] = Pt(half + 1.5, b); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
      // 시상대 둘레 동그란 꽃밭
      { const [x, y] = Pt(PODIUM.a, PODIUM.b); ctx.fillStyle = '#E3D3B0'; ctx.beginPath(); ctx.arc(x, y, 3.4 * u, 0, TAU); ctx.fill();
        for (let k = 0; k < 18; k++) { const f = (k / 18) * TAU; ctx.fillStyle = ['#F28AB2', '#FFD84D', '#FFFFFF'][k % 3]; ctx.beginPath(); ctx.arc(x + Math.cos(f) * 3.75 * u, y + Math.sin(f) * 3.75 * u, 0.24 * u, 0, TAU); ctx.fill(); } }
      // 바퀴 자국 나는 흙길(벽 안쪽 여유)
      line(0, (BAR - 0.3) * 2, '#C9B27E');
      // 경주로
      line(0, HW * 2, '#6F6E78');
      for (const c of [-1.2, 1.2]) line(c, 0.06, 'rgba(255,255,255,0.07)');
      line(0, 0.16, '#F4F1EA', 0, P, [1.4, 1.6]); // 가운데 점선
      for (const c of [-HW + 0.14, HW - 0.14]) line(c, 0.16, '#FFFFFF');
      // 둥근 길 연석 (빨강·하양)
      for (const [s0, s1] of TRACK_BENDS) for (const c of [-HW - 0.22, HW + 0.22]) {
        line(c, 0.44, '#FFFFFF', s0 - 1, s1 + 1);
        line(c, 0.44, '#E5484D', s0 - 1, s1 + 1, [1.0, 1.0]);
      }
      // 출발·도착선 (체크무늬 두 줄)
      { const sq = 0.45, n = Math.round((HW * 2) / sq);
        for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
          ctx.fillStyle = (i + j) % 2 ? '#2F2C2C' : '#FFFFFF';
          const c0 = -HW + (i * HW * 2) / n, c1 = -HW + ((i + 1) * HW * 2) / n, s0 = -sq + j * sq, s1 = s0 + sq;
          const q = [[s0, c0], [s1, c0], [s1, c1], [s0, c1]].map(([s, c]) => { const t = trackLocal(s, c); return Pt(t.a, t.b); });
          ctx.beginPath(); q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
        }
      }
      // 출발 자리 표시 (ㄷ 모양)
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.12 * u;
      for (const g of GRID) {
        const q = [[0.6, -0.7], [-0.6, -0.7], [-0.6, 0.7], [0.6, 0.7]].map(([ds, dc]) => { const t = trackLocal(g.s + ds, g.c + dc); return Pt(t.a, t.b); });
        ctx.beginPath(); q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      }
      // 달리는 쪽 화살표 (곧은 길과 큰 굽잇길 앞)
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (const s of [6, 47.6, 88.5, 126, 172, 178, 211]) {
        const t = trackLocal(s, 0);
        const tip = Pt(t.a + t.ta * 1.0, t.b + t.tb * 1.0), l1 = Pt(t.a - t.ta * 0.35 - t.tb * 0.85, t.b - t.tb * 0.35 + t.ta * 0.85), l2 = Pt(t.a - t.ta * 0.35 + t.tb * 0.85, t.b - t.tb * 0.35 - t.ta * 0.85);
        ctx.beginPath(); ctx.moveTo(...tip); ctx.lineTo(...l1); ctx.lineTo(...l2); ctx.closePath(); ctx.fill();
      }
    },
  });

  const deco = new THREE.Group();
  const place = (g, a, b, rot = FACE_BRIDGE, y = 0) => { const w = toWorld(a, b); g.position.set(w.x, y, w.z); g.rotation.y = rot; return g; };
  // ---------- 출발·도착 문과 신호등 (벽 바깥에 기둥을 세워 흙길까지 덮는다) ----------
  const lampMats = ['#E5484D', '#F7C948', '#5BC46A'].map((c) => new THREE.MeshToonMaterial({ color: '#4A4646', gradientMap: toonGradient(), emissive: new THREE.Color(c), emissiveIntensity: 0, userData: { on: c } }));
  {
    const g = new THREE.Group();
    const span = BAR + 0.3, H = 6.0; // 띠는 높이 6 (달릴 때 뒤따르는 카메라가 띠 아래로 지나간다)
    for (const s of [-1, 1]) {
      cyl(g, 0.2, 0.25, H + 0.4, '#F4F1EA', s * span, (H + 0.4) / 2, 0, 12);
      for (let k = 0; k < 8; k++) cyl(g, 0.205, 0.205, 0.26, k % 2 ? '#E5484D' : '#F4F1EA', s * span, 0.55 + k * 0.72, 0, 12);
    }
    const bm = texMat(bannerTex('출발 · 도착', { sub: '세 바퀴를 돌아요' }));
    const banner = mk(new THREE.BoxGeometry(span * 2 + 0.6, 1.5, 0.16), [toon('#2F2C2C'), toon('#2F2C2C'), toon('#2F2C2C'), toon('#2F2C2C'), bm, bm]);
    banner.position.set(0, H, 0);
    g.add(banner);
    // 신호등 (빨강, 노랑, 초록): 앞뒤 둘 다
    const tl = new THREE.Group();
    box(tl, 1.6, 0.58, 0.34, '#2F2C2C', 0, 0, 0);
    lampMats.forEach((m, i) => { for (const z of [-0.18, 0.18]) { const l = mk(new THREE.SphereGeometry(0.19, 14, 10), m, (i - 1) * 0.48, 0, z); l.scale.z = 0.5; l.userData.noMerge = true; tl.add(l); } });
    tl.position.set(0, H - 1.1, 0);
    g.add(tl);
    // 문의 x가 경주로를 가로지르고, 문 앞(+z)이 달리는 쪽이다
    const t = trackPoint(0, 0);
    g.position.set(t.x, 0, t.z);
    g.rotation.y = t.yaw;
    mergeStatic(g); // 신호등 불(noMerge)과 그림 띠는 따로 남는다
    deco.add(g);
    for (const s of [-1, 1]) { const p = trackPoint(0, s * span); v.addObstacleCircle(p.x, p.z, 0.26, true); }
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
      const fl = mk(new THREE.PlaneGeometry(0.8, 0.55), new THREE.MeshToonMaterial({ map: checkerTex(64, 44, 16, 11), gradientMap: toonGradient(), side: THREE.DoubleSide }), s * 2.1 + s * 0.42, 2.85, 0);
      g.add(fl);
    }
    const bm = texMat(bannerTex('레이싱 경기장', { sub: '출발선 부스를 누르면 경주해요' }));
    const banner = mk(new THREE.BoxGeometry(4.0, 1.0, 0.12), [toon('#2F2C2C'), toon('#2F2C2C'), toon('#2F2C2C'), toon('#2F2C2C'), bm, bm]);
    banner.position.set(0, 2.45, 0);
    g.add(banner);
    place(g, 0, GATE_B);
    deco.add(g);
    for (const s of [-1, 1]) { const p = toWorld(s * 2.1, GATE_B); v.addObstacleCircle(p.x, p.z, 0.2, true); }
  }

  // ---------- 출발선 부스 ('race') ----------
  {
    const g = new THREE.Group();
    box(g, 2.0, 1.0, 1.2, '#F4F1EA', 0, 0.5, 0);
    box(g, 2.1, 0.12, 1.3, '#E5484D', 0, 1.02, 0);
    for (const s of [-1, 1]) cyl(g, 0.06, 0.06, 1.3, '#B7B4AC', s * 0.9, 1.7, -0.45, 8);
    const roof = mk(new THREE.BoxGeometry(2.3, 0.14, 1.5), texMat(canvasTex(256, 64, (c) => { for (let x = 0; x < 256; x += 32) { c.fillStyle = (x / 32) % 2 ? '#E5484D' : '#FFFFFF'; c.fillRect(x, 0, 32, 64); } })), 0, 2.4, 0);
    g.add(roof);
    cyl(g, 0.04, 0.04, 1.5, '#5A5656', 0.75, 1.75, 0.5, 6);
    const fl = mk(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshToonMaterial({ map: checkerTex(56, 40, 14, 10), gradientMap: toonGradient(), side: THREE.DoubleSide }), 1.1, 2.25, 0.5);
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
    v.doors.push({ id: 'race', name: '레이싱 경기장 출발선', pos: new THREE.Vector3(d.x, 0, d.z), group: g });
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

  // ---------- 관람석 (출발선 오른쪽 마당, 경주로를 본다) ----------
  {
    const g = new THREE.Group();
    const cols = ['#4FA9DE', '#F7C948', '#EF5B5B', '#6CC24A', '#B18CE0'];
    for (let r = 0; r < 3; r++) {
      const z = 0.9 - r * 1.15, y = 0.3 + r * 0.45;
      box(g, STAND.hw * 2, y + 0.05, 1.15, '#D9D6CF', 0, (y + 0.05) / 2, z);
      for (let k = 0; k < 12; k++) box(g, 0.75, 0.12, 0.6, cols[(k + r) % cols.length], -STAND.hw + 0.65 + k * ((STAND.hw * 2 - 1.3) / 11), y + 0.11, z + 0.15);
    }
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
    place(g, STAND.a, STAND.b, FACE_STAND);
    mergeColored(g, VC);
    mergeStatic(g);
    deco.add(g);
    const p = toWorld(STAND.a, STAND.b);
    v.addObstacleBox(p.x, p.z, STAND.hw, STAND.hd, FACE_STAND);
  }
  // ---------- 시상대와 우승컵 (왼쪽 잔디밭, 출발선 쪽을 본다) ----------
  {
    const g = new THREE.Group();
    for (const [x, h, c, n] of [[0, 0.9, '#F7C948', '1'], [-1.25, 0.6, '#C9CED6', '2'], [1.25, 0.42, '#D9A066', '3']]) {
      box(g, 1.2, h, 1.1, '#F4F1EA', x, h / 2, 0);
      box(g, 1.22, 0.12, 1.12, c, x, h - 0.06, 0);
      const t = texMat(canvasTex(64, 64, (ctx) => { ctx.fillStyle = c; ctx.fillRect(0, 0, 64, 64); ctx.fillStyle = '#5A3D2B'; ctx.font = `48px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, 32, 36); }));
      const pl = mk(new THREE.PlaneGeometry(0.5, 0.5), t, x, h * 0.45, 0.56);
      g.add(pl);
    }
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
  // ---------- 타이어 벽 (둥근 길 바깥) ----------
  {
    const pts = [];
    const off = BAR + 0.35;
    for (const [s0, s1, sg] of TRACK_BENDS) {
      // 왼쪽으로 도는 길은 오른쪽(+c)이, 오른쪽으로 도는 길은 왼쪽(-c)이 바깥이다. 바깥 둘레를 0.95마다
      const t0 = trackLocal(s0, 0), R = 1 / Math.abs(t0.k || trackLocal((s0 + s1) / 2, 0).k);
      const ds = 0.95 * R / (R + off);
      const n = Math.max(2, Math.round((s1 - s0) / ds));
      for (let k = 0; k <= n; k++) {
        const t = trackLocal(s0 + ((s1 - s0) * k) / n, sg * off);
        if (trackProject(t.a, t.b).d < off - 0.05) continue; // 다른 구간 벽 안쪽이면 비운다
        if (Math.hypot(t.a, t.b) > I.walk - 0.6) continue;
        pts.push([t.a, t.b, pts.length]);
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
      v.addObstacleCircle(w.x, w.z, 0.42, true); // 이어진 벽이라 나무처럼 비켜 갈 수 없다 (길 찾기가 돌아가게)
    }
    for (const im of ims) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); scene.add(im); }
  }
  // ---------- 깃대, 고깔, 나무 ----------
  {
    const flagCols = ['#E5484D', '#F7C948', '#4FA9DE', '#6CC24A', '#B18CE0'];
    const flags = new THREE.Group();
    const spots = [[-19.5, -26.6], [-8.5, -26.6], [8.5, -26.6], [23, -26.6], [-6.2, GATE_B + 0.3], [6.2, GATE_B + 0.3], [-14.5, -1.5], [-20.5, 3.5]];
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
    mergeStatic(flags);
    deco.add(flags);
    const cones = new THREE.Group();
    for (const [a, b] of [[-1.6, GATE_B + 1.3], [1.6, GATE_B + 1.3], [-21.5, -30], [24, -29]]) {
      const c = new THREE.Group();
      cyl(c, 0.04, 0.26, 0.6, '#F28A3C', 0, 0.3, 0, 12);
      cyl(c, 0.17, 0.2, 0.09, '#FFFFFF', 0, 0.3, 0, 12);
      box(c, 0.55, 0.05, 0.55, '#F28A3C', 0, 0.025, 0);
      place(c, a, b);
      cones.add(c);
      const w = toWorld(a, b);
      v.addObstacleCircle(w.x, w.z, 0.28);
    }
    mergeStatic(cones);
    deco.add(cones);
    // 나무: 섬 둘레와 잔디밭 (경주로 벽, 마당, 관람석, 시상대와 겹치지 않는 곳)
    const trees = new THREE.Group();
    const spotsT = [];
    for (let k = 0; k < 44; k++) { const f = (k / 44) * TAU, rr = 40.2 + (k % 3) * 0.55; spotsT.push([Math.cos(f) * rr, Math.sin(f) * rr]); }
    for (const ab of [[-20, -9], [-13, -10], [-24, 9], [-13.5, 11], [-19, 14], [12, -10], [17, -1], [12.5, 9], [18, 8], [-27, -24], [27, -22], [-33, -16], [33, -12], [0, 31], [-6, 34], [8, 33]]) spotsT.push(ab);
    let k = 0;
    for (const [a, b] of spotsT) {
      if (Math.hypot(a, b) > I.walk + 0.3) continue;
      if (b < -24 && a > -24 && a < 27) continue; // 마당과 관람석
      if (nearTrack(a, b, 1.6)) continue; // 경주로 벽과 타이어
      if (Math.hypot(a - PODIUM.a, b - PODIUM.b) < 4.6) continue;
      const t = makeTree(k % 4 === 1 ? 'round' : 'palm', 0.85 + (k % 3) * 0.1);
      const w = toWorld(a, b);
      t.position.set(w.x, 0, w.z);
      t.rotation.y = k * 1.7;
      trees.add(t);
      v.addObstacleCircle(w.x, w.z, 0.3);
      k++;
    }
    mergeColored(trees, VC);
    mergeStatic(trees);
    deco.add(trees);
  }
  scene.add(deco);
  return { setLights };
}
