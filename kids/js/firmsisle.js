// 진숲 어린이 마을 — 새 회사 셋 3D: 진숲 자동차 공장, 진숲 건설 사무실과 공사 마당, 진숲 조선소 수리 부두,
// 길의 패인 곳, 배 고장 표시, 마을 물가판 (2026-12-08)
// 자리는 js/firms-data.js. 무엇을 고칠지는 서버(kids_works)가 준 jobs로 그린다 (update).
// 자동차 공장 조립 칸은 주문이 들어오면 셔터가 올라가고 조립 중인 차가 보인다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic } from './merge.js';
import { HARBOR } from './isles.js';
import {
  CAR, carW, CAR_BAYS, CAR_OFFICE, carDoor, BUILD, BUILD_YARD, buildDoor, YARD, SHIP_OFFICE, SLIP, shipDoor, ROAD_SPOTS, SHIP_SPOT, BOAT_SPOT, NEW_SHIP, firmSpot, isFirmSpot, ECON_BOARD,
} from './firms-data.js';
import { KIND } from './works-data.js';
import { tagSprite } from './worksisle.js';
import { hasPack, put as putModel } from './models.js';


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
const noMerge = (o) => { o.traverse((q) => { q.userData.noMerge = true; }); return o; };
// 세모 기둥 (z-y 평면의 세모를 x로 민다): 톱니 지붕, 박공
function wedge(pts, len, mat) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  s.lineTo(pts[0][0], pts[0][1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2);
  g.rotateY(-Math.PI / 2); // 모양의 x가 z로, 미는 방향이 x로
  return mk(g, mat);
}

// ---------- 작은 모양 ----------
function wheel(r = 0.26, w = 0.18) {
  const g = new THREE.Group();
  const t = cyl(r, r, w, toon('#2B2D33'), 0, 0, 0, 14); t.rotation.z = Math.PI / 2; g.add(t);
  const hub = cyl(r * 0.5, r * 0.5, w + 0.02, toon('#C9CED6'), 0, 0, 0, 10); hub.rotation.z = Math.PI / 2; g.add(hub);
  return g;
}
// 조립 중인 자동차 (앞이 +z): 바퀴, 뼈대, 반쯤 붙인 몸체, 운전대
function carInProgress(col) {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.62, 0.7], [0.62, 0.7], [-0.62, -0.7], [0.62, -0.7]]) { const w = wheel(); w.position.set(x, 0.26, z); g.add(w); }
  g.add(box(1.1, 0.1, 2.0, toon('#6B7380'), 0, 0.36, 0)); // 뼈대
  g.add(box(1.16, 0.42, 0.7, toon(col), 0, 0.62, 0.68)); // 보닛
  g.add(box(1.16, 0.42, 0.5, toon(col), 0, 0.62, -0.78)); // 트렁크
  g.add(box(0.5, 0.36, 0.5, toon('#4A4F57'), -0.2, 0.6, 0.0)); // 의자
  const sw = cyl(0.13, 0.13, 0.04, toon('#2B2D33'), -0.2, 0.95, 0.32, 12); sw.rotation.x = 1.1; g.add(sw);
  for (const x of [-0.55, 0.55]) g.add(box(0.05, 0.6, 0.05, toon('#9AA3AD'), x, 1.05, 0.35)); // 아직 유리를 안 끼운 기둥
  g.add(box(0.9, 0.12, 0.1, toon('#F6D55C'), 0, 0.72, 1.04)); // 앞 불빛 자리
  // 들어 올리는 받침 (리프트)
  for (const x of [-0.75, 0.75]) g.add(box(0.12, 0.05, 2.2, toon('#E2A23A'), x, 0.03, 0));
  return g;
}
function cone() {
  const g = new THREE.Group();
  g.add(box(0.5, 0.05, 0.5, toon('#3B3B42'), 0, 0.025, 0));
  g.add(mk(new THREE.ConeGeometry(0.2, 0.62, 12), toon('#F08A3C'), 0, 0.35, 0));
  g.add(cyl(0.135, 0.165, 0.1, toon('#FFFDF7'), 0, 0.33, 0, 12));
  return g;
}
// 패인 곳: 울퉁불퉁한 검은 구멍, 깨진 조각, 고깔 둘
let holeGeo = null;
function pothole() {
  const g = new THREE.Group();
  if (!holeGeo) {
    const s = new THREE.Shape(), n = 14;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, r = 0.62 + 0.14 * Math.sin(a * 3 + 0.7) + 0.08 * Math.cos(a * 5);
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.78); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.78);
    }
    holeGeo = new THREE.ShapeGeometry(s);
    holeGeo.rotateX(-Math.PI / 2);
  }
  const rim = new THREE.MeshToonMaterial({ color: '#8C8780', gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const pit = new THREE.MeshToonMaterial({ color: '#2E2C2B', gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const r1 = mk(holeGeo, rim, 0, 0.035, 0); r1.scale.set(1.18, 1, 1.18); r1.castShadow = false; g.add(r1);
  const r2 = mk(holeGeo, pit, 0, 0.04, 0); r2.castShadow = false; g.add(r2);
  for (const [x, z, s] of [[0.85, 0.2, 0.09], [0.7, -0.45, 0.07], [-0.8, 0.35, 0.08], [0.95, -0.1, 0.06]]) { const c = mk(new THREE.DodecahedronGeometry(s, 0), toon('#5B5753'), x, s * 0.6, z); g.add(c); }
  for (const [x, z] of [[-1.15, -0.55], [1.2, 0.6]]) { const c = cone(); c.position.set(x, 0, z); g.add(c); }
  return g;
}
// 작은 배 (뱃머리가 -x): 위에서 본 뾰족한 모양을 위로 민 배 몸, 갑판, 조타실
function smallBoat(hull = '#3E7CB1', trim = '#FFFDF7') {
  const g = new THREE.Group(), L = 4.4, B = 1.7;
  const s = new THREE.Shape();
  s.moveTo(-L / 2, 0); s.quadraticCurveTo(-L / 2 + 0.9, B / 2, -L / 2 + 1.6, B / 2); s.lineTo(L / 2, B / 2 - 0.1); s.lineTo(L / 2, -B / 2 + 0.1);
  s.lineTo(-L / 2 + 1.6, -B / 2); s.quadraticCurveTo(-L / 2 + 0.9, -B / 2, -L / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // 모양의 y가 -z로, 위로 민다
  const hm = mk(geo, toon(hull), 0, 0, 0); g.add(hm);
  const geo2 = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false });
  geo2.rotateX(-Math.PI / 2);
  const band = mk(geo2, toon(trim), 0, 0.9, 0); band.scale.set(1.01, 1, 1.03); g.add(band);
  g.add(box(L - 1.9, 0.05, B - 0.3, toon('#C99862'), 0.55, 0.9, 0)); // 갑판
  g.add(box(1.1, 0.8, 1.0, toon('#FFFDF7'), 0.9, 1.35, 0)); // 조타실
  g.add(box(1.2, 0.08, 1.1, toon(hull), 0.9, 1.79, 0));
  g.add(box(0.04, 0.3, 0.6, toon('#7FB8E8'), 0.33, 1.45, 0));
  return g;
}

export function buildFirmsIsle(v, { signMesh } = {}) {
  const scene = v.scene;
  let slipBoat = null, newHull = null; // 조선소 비탈길: 고치는 배와 짓는 새 배 (수출 주문이 있으면 새 배)
  const sign = (text, w, o) => (signMesh ? signMesh(text, w, o) : null);

  // ================= 진숲 자동차 공장 =================
  const bays = new Map(); // id → { shutter, car }
  {
    const g = new THREE.Group();
    const W = CAR.hw * 2, D = CAR.hd * 2, H = 3.3, TH = 0.2;
    const wall = toon('#EEF1F4'), red = toon('#D9483B'), grey = toon('#5B6470'), trim = toon('#FFFDF7'), roof = toon('#6B7380');
    // 벽: 뒤, 양옆, 앞(조립 칸 구멍을 뺀 조각), 앞 윗부분
    g.add(box(W, H, TH, wall, 0, H / 2, -D / 2 + TH / 2));
    for (const s of [-1, 1]) g.add(box(TH, H, D, wall, s * (W / 2 - TH / 2), H / 2, 0));
    const open = CAR_BAYS.map((b) => [b.lx - 0.85, b.lx + 0.85]).sort((p, q) => p[0] - q[0]);
    let x0 = -W / 2;
    for (const [a, b] of [...open, [W / 2, W / 2]]) { if (a - x0 > 0.01) g.add(box(a - x0, 2.35, TH, wall, (x0 + a) / 2, 2.35 / 2, D / 2 - TH / 2)); x0 = b; }
    g.add(box(W, H - 2.35, TH, wall, 0, 2.35 + (H - 2.35) / 2, D / 2 - TH / 2));
    g.add(box(W + 0.04, 0.32, D + 0.04, grey, 0, 0.16, 0)); // 아랫단
    g.add(box(W + 0.06, 0.24, D + 0.06, red, 0, H - 0.3, 0)); // 빨간 띠
    g.add(box(W - 0.4, 0.04, D - 0.4, toon('#B9BEC6'), 0, 0.02, 0)); // 공장 바닥
    // 톱니 지붕: 세 줄 (뒤쪽 면이 유리)
    g.add(box(W + 0.3, 0.16, D + 0.3, roof, 0, H + 0.08, 0));
    const tooth = D / 3;
    for (let i = 0; i < 3; i++) {
      const z0 = -D / 2 + i * tooth;
      const wg = wedge([[z0, 0], [z0 + tooth, 0], [z0, 0.85]], W + 0.2, roof);
      wg.position.y = H + 0.16;
      g.add(wg);
      g.add(box(W - 0.1, 0.7, 0.04, toon('#9FD3F0'), 0, H + 0.16 + 0.42, z0 - 0.03));
    }
    // 앞: 조립 칸 틀과 번호, 사무실 유리문과 차양
    for (const [i, b] of CAR_BAYS.entries()) {
      for (const s of [-1, 1]) g.add(box(0.12, 2.42, 0.14, trim, b.lx + s * 0.86, 1.21, D / 2 + 0.03));
      g.add(box(1.86, 0.14, 0.14, trim, b.lx, 2.42, D / 2 + 0.03));
      const nb = sign(`조립 ${i + 1}`, 0.95, { bg: '#FFFDF7', fg: '#B23A2F', border: '#D9483B' });
      if (nb) { nb.position.set(b.lx, 2.78, D / 2 + 0.05); g.add(nb); }
      // 셔터 (일이 없으면 내려 있다)
      const sh = new THREE.Group();
      sh.add(box(1.62, 2.22, 0.06, toon('#AEB6C0'), 0, 1.11, 0));
      for (let k = 0; k < 9; k++) sh.add(box(1.62, 0.03, 0.08, toon('#8C95A1'), 0, 0.2 + k * 0.24, 0.01));
      sh.position.set(b.lx, 0, D / 2 - 0.02);
      g.add(noMerge(sh));
      const car = carInProgress(['#D9483B', '#3D7DDB', '#F2C94C'][i % 3]);
      car.position.set(b.lx, 0.04, D / 2 - 1.35);
      car.visible = false;
      g.add(noMerge(car));
      bays.set(b.id, { shutter: sh, car });
    }
    g.add(box(0.9, 2.0, 0.05, toon('#7FB8E8'), CAR_OFFICE.lx, 1.0, D / 2 + 0.02));
    g.add(box(0.04, 1.9, 0.06, trim, CAR_OFFICE.lx, 1.0, D / 2 + 0.05));
    g.add(box(1.4, 0.08, 0.75, red, CAR_OFFICE.lx, 2.2, D / 2 + 0.38));
    g.add(ball(0.04, toon('#F2C94C'), CAR_OFFICE.lx + 0.3, 1.0, D / 2 + 0.07, 6));
    // 지붕 위 간판
    const sg = sign('진숲 자동차', 3.4, { bg: '#FFFDF7', fg: '#B23A2F', border: '#D9483B' });
    if (sg) { sg.position.set(0, H + 1.45, D / 2 - 0.35); g.add(sg); for (const s of [-1, 1]) g.add(box(0.1, 0.9, 0.1, grey, s * 1.4, H + 0.6, D / 2 - 0.4)); }
    // 옆벽 창문
    for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) { const w = v.windowMesh(0.7, 0.55, 0, 2.0, 0); w.rotation.y = s * Math.PI / 2; w.position.set(s * (W / 2 + 0.01), 2.0, z); g.add(w); }
    // 공장 앞 시멘트 마당 (조립 칸 앞에서 큰길까지)과 옆 타이어 더미
    const apron = mk(new THREE.PlaneGeometry(W + 0.6, 1.7), new THREE.MeshToonMaterial({ color: '#CFCBC2', gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 0, 0.02, D / 2 + 0.85);
    apron.rotation.x = -Math.PI / 2; apron.castShadow = false; apron.userData.noMerge = true; g.add(apron);
    for (const [x, z, n] of [[-CAR.hw - 0.8, -0.9, 3], [-CAR.hw - 0.75, 0.1, 2]]) for (let k = 0; k < n; k++) {
      g.add(cyl(0.36, 0.36, 0.22, toon('#2B2D33'), x, 0.11 + k * 0.22, z, 14));
      g.add(cyl(0.18, 0.18, 0.23, toon('#5B6470'), x, 0.11 + k * 0.22, z, 10));
    }
    if (hasPack('ind')) {
      // 지붕 뒤쪽 굴뚝 둘 (빨강·크림 줄무늬)과 물탱크 (Kenney City Kit Industrial. 2026-12-09)
      const stripe = { variant: [[4, 2, '#F4EDE2'], [5, 1, '#E0533D'], [5, 2, '#5B4A46'], [7, 2, '#FFF8EE']] };
      putModel(g, 'ind', 'chimney-medium', W / 2 - 1.1, H + 0.1, -D / 2 + 0.55, 0, 2.1, stripe);
      putModel(g, 'ind', 'chimney-basic', W / 2 - 2.0, H + 0.1, -D / 2 + 0.45, 0, 2.3, stripe);
      putModel(g, 'ind', 'water-tower', -W / 2 + 1.25, H + 0.1, -D / 2 + 0.85, 0.4, 1.35, { variant: [[5, 2, '#5E7FA8'], [6, 2, '#F4EDE2'], [4, 2, '#7A8796'], [5, 1, '#E0533D'], [7, 2, '#FFF8EE']] });
    }
    v.placeBuilding('co_car', g, { x: CAR.x, z: CAR.z, rot: CAR.rot, hw: CAR.hw, hd: CAR.hd, doorZ: CAR.hd + 1.25, name: '진숲 자동차 공장', fade: 4.6 });
    const d = v.doors[v.doors.length - 1], od = carDoor(CAR_OFFICE.lx);
    d.pos.set(od.x, 0, od.z);
    const tw = carW(-CAR.hw - 0.78, -0.4);
    v.addObstacleCircle(tw.x, tw.z, 0.75);
  }

  // ================= 진숲 건설: 사무실과 공사 마당 =================
  let crane = null;
  {
    const g = new THREE.Group();
    const W = BUILD.hw * 2, D = BUILD.hd * 2, H = 2.6;
    const yel = toon('#F2C94C'), dark = toon('#3B3B42'), white = toon('#FFFDF7');
    g.add(box(W, H, D, toon('#F7E7B4'), 0, H / 2, 0));
    for (let y = 0.35; y < H; y += 0.3) g.add(box(W + 0.03, 0.04, D + 0.03, toon('#E8D49A'), 0, y, 0)); // 컨테이너 주름
    g.add(box(W + 0.4, 0.16, D + 0.4, yel, 0, H + 0.08, 0));
    // 노랑·검정 빗금 띠
    for (let i = 0; i < 14; i++) { const st = box(0.22, 0.18, 0.04, i % 2 ? yel : dark, -W / 2 + 0.2 + i * 0.37, 0.3, D / 2 + 0.02); st.rotation.z = 0.5; g.add(st); }
    g.add(box(0.95, 1.95, 0.05, toon('#6B4429'), 0, 0.98, D / 2 + 0.02));
    g.add(ball(0.045, yel, 0.32, 0.98, D / 2 + 0.07, 6));
    g.add(v.windowMesh(0.9, 0.65, -1.55, 1.55, D / 2 + 0.01), v.windowMesh(0.9, 0.65, 1.55, 1.55, D / 2 + 0.01));
    const sg = sign('진숲 건설', 2.6, { bg: '#FFFDF7', fg: '#3B3B42', border: '#E2A23A' });
    if (sg) { sg.position.set(0, H + 0.62, D / 2 - 0.1); g.add(sg); }
    // 안전모 걸이
    for (const [x, c] of [[1.05, '#F2C94C'], [1.4, '#F08A3C']]) { const hm = ball(0.15, toon(c), x, 2.05, D / 2 + 0.16, 10); hm.scale.y = 0.7; g.add(hm); }
    v.placeBuilding('co_build', g, { x: BUILD.x, z: BUILD.z, rot: 0, hw: BUILD.hw, hd: BUILD.hd, doorZ: BUILD.hd + 1.1, name: '진숲 건설 사무실', fade: 3.6 });

    const Y = BUILD_YARD, deco = new THREE.Group();
    const dirt = new THREE.MeshToonMaterial({ color: '#D9BF8C', gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const pad = mk(new THREE.PlaneGeometry(Y.x1 - Y.x0 + 1.0, Y.z1 - Y.z0 + 0.6), dirt, (Y.x0 + Y.x1) / 2, 0.02, (Y.z0 + Y.z1) / 2);
    pad.rotation.x = -Math.PI / 2; pad.castShadow = false; deco.add(pad);
    const pad2 = mk(new THREE.PlaneGeometry(BUILD.hw * 2 + 1.6, 2.4), dirt, BUILD.x, 0.02, BUILD.z + BUILD.hd + 1.1);
    pad2.rotation.x = -Math.PI / 2; pad2.castShadow = false; deco.add(pad2);
    // 모래 더미
    const sand = mk(new THREE.ConeGeometry(1.25, 1.1, 14), toon('#E3C58F'), Y.x1 - 1.4, 0.55, Y.z1 - 1.4); deco.add(sand);
    v.addObstacleCircle(Y.x1 - 1.4, Y.z1 - 1.4, 1.1);
    // 벽돌 받침 둘
    for (const [x, z] of [[Y.x0 + 1.2, Y.z1 - 1.0], [Y.x0 + 2.6, Y.z1 - 1.0]]) {
      deco.add(box(1.0, 0.12, 1.0, toon('#B07F4E'), x, 0.06, z));
      for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) for (let k = 0; k < 2; k++) deco.add(box(0.3, 0.14, 0.45, toon(k % 2 ? '#C0603A' : '#B5523A'), x - 0.32 + a * 0.32, 0.2 + b * 0.15, z - 0.23 + k * 0.46));
      v.addObstacleBox(x, z, 0.55, 0.55);
    }
    // 관 더미
    for (let k = 0; k < 5; k++) { const p = cyl(0.17, 0.17, 2.2, toon('#9AA3AD'), Y.x0 + 1.4 + (k % 3) * 0.36 + (k > 2 ? 0.18 : 0), 0.17 + (k > 2 ? 0.3 : 0), Y.z0 + 3.0, 12); p.rotation.z = Math.PI / 2; p.rotation.y = Math.PI / 2; deco.add(p); }
    v.addObstacleBox(Y.x0 + 1.8, Y.z0 + 3.0, 0.6, 1.15);
    // 작은 굴착기
    {
      const ex = new THREE.Group();
      for (const s of [-1, 1]) ex.add(box(1.7, 0.4, 0.42, toon('#3B3B42'), 0, 0.2, s * 0.5));
      ex.add(box(1.3, 0.6, 1.2, toon('#F2C94C'), 0, 0.72, 0));
      ex.add(box(0.7, 0.75, 0.8, toon('#F2C94C'), -0.25, 1.38, 0.1));
      ex.add(box(0.05, 0.5, 0.6, toon('#9FD3F0'), 0.11, 1.42, 0.1));
      const arm = box(1.5, 0.18, 0.2, toon('#E2A23A'), 1.15, 1.3, -0.25); arm.rotation.z = 0.45; ex.add(arm);
      const arm2 = box(1.1, 0.16, 0.18, toon('#E2A23A'), 2.05, 1.05, -0.25); arm2.rotation.z = -0.9; ex.add(arm2);
      const bk = box(0.45, 0.35, 0.5, toon('#5B6470'), 2.35, 0.4, -0.25); ex.add(bk);
      ex.position.set(Y.x0 + 2.0, 0, Y.z0 + 5.0);
      ex.rotation.y = -0.35;
      deco.add(ex);
      v.addObstacleBox(Y.x0 + 2.5, Y.z0 + 5.0, 1.5, 0.75, -0.35);
    }
    // 고깔과 가림막
    for (const [x, z] of [[Y.x0 + 0.2, Y.z0 + 0.3], [Y.x1 - 0.2, Y.z0 + 0.3], [Y.x1 - 0.3, Y.z0 + 3.4]]) { const c = cone(); c.position.set(x, 0, z); deco.add(c); }
    {
      const bar = new THREE.Group();
      for (const s of [-1, 1]) bar.add(box(0.08, 0.9, 0.08, toon('#FFFDF7'), s * 0.75, 0.45, 0));
      for (let i = 0; i < 5; i++) bar.add(box(0.32, 0.22, 0.05, toon(i % 2 ? '#FFFDF7' : '#E8714F'), -0.64 + i * 0.32, 0.72, 0));
      bar.position.set(Y.x1 - 0.2, 0, Y.z0 + 1.8); bar.rotation.y = Math.PI / 2;
      deco.add(bar);
    }
    mergeStatic(deco);
    scene.add(deco);
    // 타워 크레인: 기둥(격자), 운전실, 긴 팔과 뒷팔, 무게추, 매단 짐 (팔은 천천히 돈다)
    {
      const cx = Y.x0 + 4.4, cz = Y.z0 + 1.4, Hm = 9.0;
      const base = new THREE.Group();
      base.add(box(1.4, 0.4, 1.4, toon('#9AA3AD'), 0, 0.2, 0));
      for (const [x, z] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) base.add(box(0.08, Hm, 0.08, toon('#F2C94C'), x, Hm / 2 + 0.4, z));
      for (let y = 1.0; y < Hm; y += 0.9) {
        for (const s of [-1, 1]) {
          const a = box(0.05, 0.85, 0.05, toon('#E2A23A'), 0, y + 0.4, s * 0.28); a.rotation.x = 0; a.rotation.z = 0.58; base.add(a);
          const b = box(0.05, 0.85, 0.05, toon('#E2A23A'), s * 0.28, y + 0.4, 0); b.rotation.x = 0.58; base.add(b);
        }
      }
      base.position.set(cx, 0, cz);
      mergeStatic(base);
      scene.add(base);
      v.addObstacleCircle(cx, cz, 0.85, true);
      const top = new THREE.Group();
      top.add(box(0.8, 0.7, 0.8, toon('#F2C94C'), 0, 0.35, 0));
      top.add(box(0.05, 0.4, 0.6, toon('#9FD3F0'), 0.42, 0.45, 0));
      top.add(box(6.5, 0.28, 0.32, toon('#F2C94C'), 2.9, 0.85, 0)); // 긴 팔
      top.add(box(2.4, 0.26, 0.3, toon('#F2C94C'), -1.5, 0.85, 0)); // 뒷팔
      top.add(box(0.8, 0.7, 0.6, toon('#9AA3AD'), -2.4, 0.5, 0)); // 무게추
      top.add(mk(new THREE.ConeGeometry(0.22, 1.3, 4), toon('#E2A23A'), 0, 1.55, 0));
      const line = cyl(0.015, 0.015, 3.2, toon('#3B3B42'), 4.6, -0.75, 0, 4); top.add(line);
      const load = new THREE.Group();
      load.add(box(0.9, 0.1, 0.9, toon('#B07F4E'), 0, 0, 0));
      for (let k = 0; k < 4; k++) load.add(box(0.28, 0.13, 0.4, toon('#C0603A'), -0.3 + (k % 3) * 0.3, 0.12, k > 2 ? 0.2 : -0.2));
      load.position.set(4.6, -2.45, 0);
      top.add(load);
      top.position.set(cx, Hm + 0.4, cz);
      noMerge(top);
      scene.add(top);
      crane = top;
    }
    if (v.postSign) { const ps = v.postSign('공사 마당', 1.5); ps.position.set(Y.x0 + 0.2, 0, Y.z1 + 0.3); scene.add(ps); v.addObstacleCircle(Y.x0 + 0.2, Y.z1 + 0.3, 0.12); }
  }

  // ================= 진숲 조선소: 수리 부두 =================
  {
    const TOP = 0.1, wood = toon('#B07F4E'), light = toon('#C99862'), dark = toon('#7A5233'), pile = toon('#6B4A33'), navy = toon('#2F5F8A');
    const deck = new THREE.Group();
    // 걸어 다니는 마당 (가로 널)
    const x0 = YARD.x0, x1 = SLIP.x0, n = Math.round((x1 - x0) / 0.5);
    for (let i = 0; i < n; i++) deck.add(box((x1 - x0) / n - 0.05, 0.08, YARD.z1 - YARD.z0, i % 2 ? wood : light, x0 + ((i + 0.5) / n) * (x1 - x0), TOP - 0.04, (YARD.z0 + YARD.z1) / 2));
    deck.add(box(x1 - x0 - 0.1, 0.22, YARD.z1 - YARD.z0 - 0.1, dark, (x0 + x1) / 2, TOP - 0.2, (YARD.z0 + YARD.z1) / 2));
    for (const [x, z] of [[x0 + 1.5, YARD.z0 + 0.1], [x1 - 0.1, YARD.z0 + 0.1], [x0 + 1.5, YARD.z1 - 0.1], [x1 - 0.1, YARD.z1 - 0.1]]) deck.add(cyl(0.13, 0.15, 2.2, pile, x, TOP - 1.1, z, 8));
    // 난간 (남쪽, 북쪽)
    const rail = (ax, bx, z) => {
      deck.add(box(bx - ax, 0.08, 0.08, wood, (ax + bx) / 2, TOP + 0.8, z));
      deck.add(box(bx - ax, 0.06, 0.06, wood, (ax + bx) / 2, TOP + 0.42, z));
      const k = Math.max(1, Math.round((bx - ax) / 1.4));
      for (let i = 0; i <= k; i++) deck.add(box(0.12, 0.9, 0.12, dark, ax + ((bx - ax) * i) / k, TOP + 0.42, z));
    };
    rail(x0 + 0.3, HARBOR.dock.x0, YARD.z1 - 0.06); // 동쪽 끝은 새 배 나루로 가는 길 (2026-12-27)
    // 비탈길: 레일 둘이 동쪽으로 내려가 물에 잠긴다, 받침목
    const sl = SLIP, len = sl.x1 - sl.x0, drop = 1.1, ang = Math.atan2(drop, len);
    const ramp = new THREE.Group();
    ramp.add(box(len, 0.16, sl.z1 - sl.z0, toon('#8A6A4A'), len / 2, -0.08, 0));
    for (const s of [-0.75, 0.75]) ramp.add(box(len, 0.12, 0.16, toon('#5B5E63'), len / 2, 0.06, s));
    for (let x = 0.4; x < len; x += 0.8) ramp.add(box(0.14, 0.1, sl.z1 - sl.z0 - 0.2, dark, x, 0.02, 0));
    ramp.position.set(sl.x0, TOP, (sl.z0 + sl.z1) / 2);
    ramp.rotation.z = -ang;
    deck.add(ramp);
    // 비탈 위의 배 (고치는 중): 받침 위에 올려 둔다
    const boat = smallBoat('#3E7CB1');
    const bx = sl.x0 + 2.6, by = TOP - Math.tan(ang) * 2.6 + 0.62;
    boat.position.set(bx, by, (sl.z0 + sl.z1) / 2);
    boat.rotation.z = -ang;
    slipBoat = noMerge(boat); // 수출할 새 배를 지을 때는 이 배 대신 뼈대만 있는 새 배가 올라온다
    scene.add(boat);
    // 짓는 중인 새 배 (수출 주문, 2026-12-08): 용골과 늑골, 아래쪽 널빤지 몇 장
    {
      const nh = new THREE.Group(), raw = toon('#D9B48A'), rib = toon('#B98552');
      nh.add(box(4.2, 0.16, 0.22, rib, 0, 0.0, 0)); // 용골
      nh.add(box(0.16, 1.3, 0.2, rib, -2.0, 0.6, 0)); // 이물 기둥
      for (let k = 0; k < 7; k++) {
        const x = -1.5 + k * 0.52, w = 0.55 + Math.min(k, 3) * 0.18;
        for (const s of [-1, 1]) { const r2 = box(0.1, 1.0, 0.1, rib, x, 0.5, s * w); r2.rotation.x = -s * 0.28; nh.add(r2); }
        nh.add(box(0.1, 0.1, w * 2, rib, x, 0.05, 0));
      }
      for (const s of [-1, 1]) for (const yy of [0.18, 0.4]) nh.add(box(3.2, 0.1, 0.06, raw, 0.1, yy, s * (0.95 - (0.4 - yy) * 0.6)));
      nh.position.set(bx, by - 0.2, (sl.z0 + sl.z1) / 2);
      nh.rotation.z = -ang;
      nh.visible = false;
      newHull = noMerge(nh);
      scene.add(nh);
    }
    for (const dx of [-1.3, 0, 1.3]) { const c = box(0.3, 0.55, 1.2, dark, bx + dx, TOP - Math.tan(ang) * (2.6 + dx) + 0.3, (sl.z0 + sl.z1) / 2); c.rotation.z = -ang; deck.add(c); }
    // 지붕: 기둥 넷과 박공 지붕
    const rx0 = sl.x0 + 0.2, rx1 = sl.x1 - 1.2, rz0 = YARD.z0 + 0.15, rz1 = YARD.z1 - 0.15, RH = 3.4;
    for (const x of [rx0, rx1]) for (const z of [rz0, rz1]) deck.add(box(0.18, RH, 0.18, dark, x, TOP + RH / 2 - 0.3, z));
    const half = (rz1 - rz0) / 2 + 0.45;
    for (const s of [-1, 1]) { const r = box(rx1 - rx0 + 0.6, 0.12, half / Math.cos(0.42) + 0.05, navy, (rx0 + rx1) / 2, TOP + RH + Math.tan(0.42) * half / 2 - 0.3, (rz0 + rz1) / 2 + s * half / 2); r.rotation.x = s * 0.42; deck.add(r); }
    // 사다리 (배 옆)
    for (const z of [-0.2, 0.2]) { const l = box(0.06, 1.6, 0.06, light, bx - 0.7, TOP + 0.75, sl.z1 + 0.25 + z); l.rotation.z = 0.25; deck.add(l); }
    // 가로등
    deck.add(cyl(0.06, 0.08, 2.4, toon('#3E4A52'), x0 + 0.35, TOP + 1.2, YARD.z1 - 0.45, 8));
    deck.add(box(0.3, 0.3, 0.3, v.glow ? v.glow('#FFE7A8') : toon('#FFE7A8'), x0 + 0.35, TOP + 2.5, YARD.z1 - 0.45));
    deck.add(box(0.36, 0.06, 0.36, toon('#3E4A52'), x0 + 0.35, TOP + 2.68, YARD.z1 - 0.45));
    v.addObstacleCircle(x0 + 0.35, YARD.z1 - 0.45, 0.15);
    // 닻 (사무실 옆에 세워 둔 큰 닻)
    {
      const ak = new THREE.Group(), am = toon('#4A4F57');
      ak.add(box(0.1, 1.2, 0.1, am, 0, 0.75, 0));
      ak.add(box(0.5, 0.08, 0.08, am, 0, 1.2, 0));
      const ring = mk(new THREE.TorusGeometry(0.12, 0.03, 6, 12), am, 0, 1.45, 0); ak.add(ring);
      const arc = mk(new THREE.TorusGeometry(0.38, 0.05, 6, 16, Math.PI), am, 0, 0.5, 0); arc.rotation.z = Math.PI; ak.add(arc);
      ak.position.set(x1 - 0.45, TOP, YARD.z0 + 0.5);
      deck.add(ak);
      v.addObstacleCircle(x1 - 0.45, YARD.z0 + 0.5, 0.3);
    }
    const sg = sign('진숲 조선소', 3.0, { bg: '#FFFDF7', fg: '#2F5F8A', border: '#2F5F8A' });
    if (sg) { sg.position.set((rx0 + rx1) / 2, TOP + RH - 0.75, rz1 + 0.12); deck.add(sg); }
    mergeStatic(deck);
    scene.add(deck);
    v.addObstacleBox((SLIP.x0 + YARD.x1) / 2 + 0.1, (YARD.z0 + YARD.z1) / 2, (YARD.x1 - SLIP.x0) / 2, (YARD.z1 - YARD.z0) / 2 + 0.2);
    // 사무실 (누르면 조선소 창)
    const o = new THREE.Group(), OW = SHIP_OFFICE.hw * 2, OD = SHIP_OFFICE.hd * 2;
    o.add(box(OW, 2.1, OD, toon('#F3E6CC'), 0, TOP + 1.05, 0));
    const pr = wedge([[-OD / 2 - 0.2, 0], [OD / 2 + 0.2, 0], [0, 0.7]], OW + 0.3, navy);
    pr.position.y = TOP + 2.1;
    o.add(pr);
    o.add(box(0.8, 1.7, 0.05, toon('#2F5F8A'), -0.55, TOP + 0.85, OD / 2 + 0.02));
    o.add(v.windowMesh(0.6, 0.5, 0.6, TOP + 1.4, OD / 2 + 0.01));
    const lr = mk(new THREE.TorusGeometry(0.2, 0.06, 8, 16), toon('#E8714F'), 0.6, TOP + 0.7, OD / 2 + 0.06); o.add(lr); // 구명환
    v.placeBuilding('co_ship', o, { x: SHIP_OFFICE.x, z: SHIP_OFFICE.z, rot: 0, hw: SHIP_OFFICE.hw, hd: SHIP_OFFICE.hd, doorZ: SHIP_OFFICE.hd + 1.0, name: '진숲 조선소', fade: 2.6 });
  }

  // ================= 마을 물가판 (열매 은행 북쪽 길가) =================
  {
    const E = ECON_BOARD, g = new THREE.Group(), dark = toon('#6B4429');
    for (const sx of [-1, 1]) g.add(box(0.14, 2.2, 0.14, dark, sx * 1.15, 1.1, 0));
    g.add(box(2.5, 1.35, 0.1, toon('#2F3640'), 0, 1.4, 0));
    // 칸: 회사마다 오늘 이익 막대 (꾸밈)
    const cols = ['#C8955B', '#3D7DDB', '#6FB7D6', '#D9483B', '#F2C94C', '#2F5F8A'];
    cols.forEach((c, i) => { const hgt = 0.25 + ((i * 37) % 5) * 0.1; g.add(box(0.22, hgt, 0.03, toon(c), -0.95 + i * 0.38, 0.85 + hgt / 2, 0.06)); });
    g.add(box(2.3, 0.03, 0.03, toon('#C9D6E2'), 0, 0.84, 0.06));
    g.add(box(2.6, 0.14, 0.18, dark, 0, 2.12, 0));
    const sg = sign('마을 물가판', 1.9, { bg: '#F2C94C', fg: '#4E3626', border: '#6B4429' });
    if (sg) { sg.position.set(0, 1.85, 0.1); g.add(sg); }
    g.position.set(E.x, 0, E.z);
    g.rotation.y = E.rot;
    g.userData.pick = { type: 'building', id: 'econ_board' };
    mergeStatic(g);
    scene.add(g);
    v.pickRoots.push(g);
    v.addObstacleBox(E.x, E.z, 1.3, 0.2, E.rot);
    v.doors.push({ id: 'econ_board', name: '마을 물가판', pos: new THREE.Vector3(E.x + Math.sin(E.rot) * 1.1, 0, E.z + Math.cos(E.rot) * 1.1), group: g });
  }

  // ================= 일 표시 (패인 곳, 조립 칸, 배) =================
  const markers = new Map(); // spot → { g, door, kind, tag, tagY }
  function addMarker(job) {
    const spot = job.spot, info = firmSpot(spot);
    if (!info) return null;
    const m = { kind: job.kind, job: job.id, export: job.cause === 'export', g: new THREE.Group(), door: null };
    const t = tagSprite(job.cause === 'export' ? 'export' : job.kind); // 다른 나라 수출 주문은 '🌏 수출' 표
    if (info.road) {
      const r = ROAD_SPOTS.find((q) => q.spot === spot);
      const ph = pothole();
      ph.position.set(r.x, 0, r.z);
      ph.rotation.y = Math.atan2(r.ux, r.uz);
      m.g.add(ph);
      t.position.set(r.x, 1.7, r.z);
    } else if (info.bay) {
      const b = bays.get(spot);
      if (b) { b.shutter.visible = false; b.car.visible = true; }
      const tp = carW(info.lx, CAR.hd + 0.2);
      t.position.set(tp.x, 3.35, tp.z);
    } else if (info.ship) {
      t.scale.set(2.2, 0.97, 1);
      t.position.set(SHIP_SPOT.x, 6.2, SHIP_SPOT.z);
      if (job.kind === 'scrape') { // 배 옆구리 물높이에 붙은 따개비
        for (let k = 0; k < 16; k++) {
          const x = SHIP_SPOT.x - 3.2 + (k % 8) * 0.85 + (k > 7 ? 0.4 : 0), y = 0.22 + (k > 7 ? 0.28 : 0) + ((k * 7) % 3) * 0.04;
          for (const s of [-1, 1]) {
            const bn = mk(new THREE.ConeGeometry(0.1, 0.12, 7), toon('#E9E4D8'), x, y, SHIP_SPOT.z + s * (HARBOR.ship.beam / 2 + 0.03));
            bn.rotation.x = s * Math.PI / 2;
            m.g.add(bn);
          }
        }
      } else { // 연장통
        const tb = new THREE.Group();
        tb.add(box(0.6, 0.3, 0.32, toon('#D9483B'), 0, 0.25, 0));
        tb.add(box(0.4, 0.06, 0.06, toon('#3B3B42'), 0, 0.46, 0));
        tb.position.set(info.door.x - 0.9, 0, info.door.z + 0.35);
        m.g.add(tb);
      }
    } else if (info.slip) {
      if (slipBoat) slipBoat.visible = false;
      if (newHull) newHull.visible = true;
      t.position.set(NEW_SHIP.x, 2.55, NEW_SHIP.z); // 지붕(약 3.5) 아래에 보이게
    } else if (info.boat) {
      t.position.set(BOAT_SPOT.x, 2.7, BOAT_SPOT.z);
      const tb = new THREE.Group();
      tb.add(box(0.6, 0.3, 0.32, toon('#D9483B'), 0, 0.25, 0));
      tb.add(box(0.4, 0.06, 0.06, toon('#3B3B42'), 0, 0.46, 0));
      tb.position.set(info.door.x + 0.5, 0.1, info.door.z + 0.4);
      m.g.add(tb);
    }
    m.g.add(t);
    m.tag = t; m.tagY = t.position.y;
    const K = KIND[job.kind] || KIND.repair;
    m.door = { id: 'job_' + spot, name: info.road ? info.name : `${info.name} · ${K.tag}`, pos: new THREE.Vector3(info.door.x, 0, info.door.z), group: m.g };
    m.g.userData.pick = { type: 'building', id: 'job_' + spot };
    v.pickRoots.push(m.g);
    scene.add(m.g);
    v.doors.push(m.door);
    return m;
  }
  function removeMarker(spot, m) {
    scene.remove(m.g);
    const i = v.doors.indexOf(m.door);
    if (i >= 0) v.doors.splice(i, 1);
    if (v.nearDoor === m.door) { v.nearDoor = null; if (v.on && v.on.onNearDoor) v.on.onNearDoor(null); }
    const k = v.pickRoots.indexOf(m.g);
    if (k >= 0) v.pickRoots.splice(k, 1);
    const b = bays.get(spot);
    if (b) { b.shutter.visible = true; b.car.visible = false; }
    if (spot === 'sb_new') { if (slipBoat) slipBoat.visible = true; if (newHull) newHull.visible = false; }
  }
  function update(data) {
    const jobs = ((data && data.jobs) || []).filter((j) => isFirmSpot(j.spot));
    const open = new Map(jobs.map((j) => [j.spot, j]));
    for (const [spot, m] of markers) {
      const j = open.get(spot);
      if (!j || j.kind !== m.kind || (j.cause === 'export') !== !!m.export) { removeMarker(spot, m); markers.delete(spot); }
    }
    for (const [spot, j] of open) {
      if (markers.has(spot)) { markers.get(spot).job = j.id; continue; }
      const m = addMarker(j);
      if (m) markers.set(spot, m);
    }
  }

  v.tickers = v.tickers || [];
  let t0 = 0;
  v.tickers.push((dt) => {
    const d = Math.min(dt || 0.016, 0.1);
    t0 += d;
    if (crane) crane.rotation.y = Math.sin(t0 * 0.07) * 0.75 - 0.55; // 동쪽에서 남쪽 사이를 천천히 오간다 (둘레 길 위로는 가지 않는다)
    for (const m of markers.values()) if (m.tag) m.tag.position.y = m.tagY + Math.sin(t0 * 2.2) * 0.08;
  });

  return { update, hasMarker: (spot) => markers.has(spot), doorOf: (spot) => (markers.get(spot) || {}).door || null, carDoor, buildDoor, shipDoor };
}
