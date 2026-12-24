// 진숲 어린이 마을 — 진숲 정유소 섬과 진숲 주유소 3D (2026-12-25)
// 정유소: 북쪽 먼바다의 작은 섬. 배로 들여온 원유를 탱크에 담아 두고, 증류탑 셋에서 데워 나누고, 나눈 기름을 색깔 탱크에 담아 기름차에 싣는다.
// 주유소: 시내 둘레 길 바깥. 차를 탄 채 지붕 밑으로 들어가면 기름을 넣는다. 값 표지판은 서버 값으로 다시 그린다 (update).
// 무엇을 할지는 서버(kids_works)가 준 jobs로 그린다: 일이 있는 증류탑은 불빛이 켜지고 표가 뜬다.
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';
import { mergeStatic } from './merge.js';
import { makeIsle } from './isles.js';
import { plantOut } from './outisles.js';
import { tagSprite } from './worksisle.js';
import { KIND } from './works-data.js';
import { OIL, oilW, TOWERS, CRUDE_TANKS, FUEL_TANKS, OIL_OFFICE, RACK, PLANT, TANKER, GAS, gasW, KIOSK, PUMPS, GAS_DOOR, oilSpot } from './oil-data.js';

const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 14) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const ball = (r, mat, x, y, z, seg = 12) => mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat, x, y, z);
// 관: 점들을 잇는 굵은 줄 (모서리는 둥근 공)
function pipe(pts, r, mat) {
  const g = new THREE.Group();
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a), L = d.length();
    const c = cyl(r, r, L, mat, 0, 0, 0, 8);
    c.position.copy(a).addScaledVector(d, 0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.add(c);
    if (i) g.add(ball(r * 1.12, mat, a.x, a.y, a.z, 8));
  }
  return g;
}
function textPlane(w, h, draw, S = 256) {
  const c = document.createElement('canvas');
  c.width = S; c.height = Math.round((S * h) / w);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const paint = (a) => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height, a); t.needsUpdate = true; };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  m.userData.noMerge = true;
  return { m, paint };
}
// 기름 탱크: 둥근 통, 띠, 사다리, 지붕 난간
function tank(q, col, band) {
  const g = new THREE.Group(), w = toon(col), b = toon(band), steel = toon('#9AA3AD');
  g.add(cyl(q.r, q.r, q.h, w, 0, q.h / 2, 0, 28));
  g.add(cyl(q.r + 0.03, q.r + 0.03, 0.34, b, 0, q.h * 0.62, 0, 28));
  g.add(cyl(q.r + 0.1, q.r + 0.16, 0.18, toon('#C9C4B8'), 0, 0.09, 0, 28));
  g.add(mk(new THREE.ConeGeometry(q.r + 0.06, 0.34, 28), toon('#E9EDF1'), 0, q.h + 0.17, 0));
  for (const s of [-0.16, 0.16]) g.add(box(0.05, q.h, 0.05, steel, s, q.h / 2, q.r + 0.1));
  for (let y = 0.3; y < q.h; y += 0.32) g.add(box(0.36, 0.04, 0.04, steel, 0, y, q.r + 0.1));
  return g;
}
// 기름차: 앞(운전칸)이 -x
function tankTruck() {
  const g = new THREE.Group(), or = toon('#F08A3C'), white = toon('#FFFDF7'), dark = toon('#2B2D33'), steel = toon('#C9D3DE');
  g.add(box(4.4, 0.16, 1.0, toon('#5B6470'), 0, 0.5, 0));
  g.add(box(1.0, 1.15, 1.25, or, -1.75, 1.12, 0));
  g.add(box(0.06, 0.46, 1.0, toon('#9FD8F0'), -2.26, 1.36, 0));
  for (const s of [-1, 1]) g.add(box(0.5, 0.4, 0.04, toon('#9FD8F0'), -1.75, 1.36, s * 0.63));
  const t = cyl(0.66, 0.66, 2.9, steel, 0.6, 1.24, 0, 22); t.rotation.z = Math.PI / 2; t.scale.set(1, 1, 1.05); g.add(t);
  for (const x of [-0.7, 0.6, 1.9]) { const r = cyl(0.69, 0.69, 0.1, or, x, 1.24, 0, 22); r.rotation.z = Math.PI / 2; g.add(r); }
  g.add(cyl(0.2, 0.2, 0.16, white, 0.6, 1.96, 0, 12));
  for (const x of [-1.7, 0.9, 1.6]) for (const s of [-1, 1]) { const w = cyl(0.33, 0.33, 0.24, dark, x, 0.33, s * 0.55, 16); w.rotation.x = Math.PI / 2; g.add(w); const h = cyl(0.15, 0.15, 0.26, steel, x, 0.33, s * 0.55, 10); h.rotation.x = Math.PI / 2; g.add(h); }
  g.add(ball(0.09, toon('#F6D55C'), -2.27, 0.8, 0.42, 8), ball(0.09, toon('#F6D55C'), -2.27, 0.8, -0.42, 8));
  return g;
}
// 원유 실은 배: 앞이 +x. 붉은 배 밑, 짙은 몸, 갑판의 관과 뚜껑, 뒤쪽 조타실
function crudeShip(L) {
  const g = new THREE.Group(), B = 3.6;
  const s = new THREE.Shape();
  s.moveTo(L / 2, 0); s.quadraticCurveTo(L / 2 - 1.2, B / 2, L / 2 - 3, B / 2); s.lineTo(-L / 2 + 0.6, B / 2); s.quadraticCurveTo(-L / 2, B / 2, -L / 2, B / 2 - 0.7);
  s.lineTo(-L / 2, -B / 2 + 0.7); s.quadraticCurveTo(-L / 2, -B / 2, -L / 2 + 0.6, -B / 2); s.lineTo(L / 2 - 3, -B / 2); s.quadraticCurveTo(L / 2 - 1.2, -B / 2, L / 2, 0);
  const ex = (h, y, m, k = 1) => { const q = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); q.rotateX(-Math.PI / 2); const o = mk(q, m, 0, y, 0); o.scale.set(k, 1, k); return o; };
  g.add(ex(0.5, -0.5, toon('#B5452F'), 0.99), ex(1.3, 0, toon('#33475B')), ex(0.1, 1.3, toon('#8FB59A'), 0.97));
  g.add(box(2.1, 1.7, 2.6, toon('#FFFDF7'), -L / 2 + 1.7, 2.2, 0), box(2.3, 0.7, 3.3, toon('#FFFDF7'), -L / 2 + 1.7, 3.35, 0), box(0.06, 0.4, 2.9, toon('#4B6A86'), -L / 2 + 2.87, 3.4, 0));
  g.add(cyl(0.36, 0.42, 1.3, toon('#F08A3C'), -L / 2 + 1.1, 4.3, 0, 14), cyl(0.37, 0.37, 0.26, toon('#33475B'), -L / 2 + 1.1, 4.75, 0, 14));
  for (const z of [-0.5, 0, 0.5]) { const p = cyl(0.1, 0.1, L - 7, toon('#C9D3DE'), 1.0, 1.6, z, 8); p.rotation.z = Math.PI / 2; g.add(p); }
  for (let i = 0; i < 4; i++) for (const z of [-1.05, 1.05]) g.add(cyl(0.24, 0.24, 0.16, toon('#D9483B'), -2 + i * 2, 1.48, z, 12));
  g.add(cyl(0.05, 0.05, 2.2, toon('#5B6470'), L / 2 - 2, 2.4, 0, 6));
  return g;
}

export function buildOilIsle(v, { signMesh } = {}) {
  const scene = v.scene, sign = (t, w, o) => (signMesh ? signMesh(t, w, o) : null);
  const steel = toon('#C9D3DE'), dark = toon('#5B6470'), white = toon('#FFFDF7'), orange = toon('#F08A3C');
  const at = (g, x, z) => { const w = oilW(x, z); g.position.set(w.x, g.position.y, w.z); return g; };

  // ================= 정유소 섬 =================
  // 땅 그림: 콘크리트 마당, 문에서 오는 아스팔트 길, 노란 안전선
  makeIsle(scene, { ...OIL.I, r: OIL.r - 1.4 }, { layer: 2, size: 1024, draw: (ctx, px, u) => {
    const rect = (x0, x1, z0, z1, col) => { ctx.fillStyle = col; ctx.fillRect(px(x0), px(z0), (x1 - x0) * u, (z1 - z0) * u); };
    const P = PLANT;
    rect(P.x0 - 0.3, P.x1 + 0.3, P.z0 - 0.3, P.z1 + 0.3, '#B9B4A8');
    rect(P.x0, P.x1, P.z0, P.z1, '#D6D2C8');
    ctx.fillStyle = 'rgba(0,0,0,.05)';
    for (let x = P.x0; x < P.x1; x += 3.2) ctx.fillRect(px(x), px(P.z0), 0.06 * u, (P.z1 - P.z0) * u);
    for (let z = P.z0; z < P.z1; z += 3.2) ctx.fillRect(px(P.x0), px(z), (P.x1 - P.x0) * u, 0.06 * u);
    rect(-2.4, 2.4, -1.6, OIL.r, '#FFF4E2'); rect(-2.2, 2.2, -1.6, OIL.r, '#A9A5B5'); // 문에서 증류탑 앞까지
    ctx.fillStyle = '#FFF1BE';
    for (let z = 0; z < OIL.r; z += 1.8) ctx.fillRect(px(-0.07), px(z), 0.14 * u, 0.9 * u);
    // 증류탑 앞 노란 안전선
    ctx.strokeStyle = '#F2C94C'; ctx.lineWidth = 0.16 * u;
    ctx.strokeRect(px(-7.4), px(-8.4), 14.8 * u, 5.0 * u);
    rect(RACK.x - RACK.hw - 0.5, RACK.x + RACK.hw + 0.5, RACK.z - RACK.hd - 0.6, RACK.z + RACK.hd + 0.6, '#C2BDB1');
    ctx.strokeStyle = '#FFFDF7'; ctx.lineWidth = 0.12 * u;
    ctx.strokeRect(px(RACK.x - RACK.hw - 0.2), px(RACK.z - RACK.hd - 0.3), (RACK.hw * 2 + 0.4) * u, (RACK.hd * 2 + 0.6) * u);
  } });

  const plant = new THREE.Group(); // 움직이지 않는 것 (섬 가운데 기준)
  const put = (g, x, z, ry = 0) => { g.position.x = x; g.position.z = z; g.rotation.y = ry; plant.add(g); return g; };
  const ob = (x, z, r) => { const w = oilW(x, z); v.addObstacleCircle(w.x, w.z, r, true); };
  const obox = (x, z, hw, hd) => { const w = oilW(x, z); v.addObstacleBox(w.x, w.z, hw, hd); };
  // 원유 탱크 둘 (검은 띠)
  for (const q of CRUDE_TANKS) { put(tank(q, '#F4F1EA', '#3B3B42'), q.x, q.z); ob(q.x, q.z, q.r + 0.1); }
  // 나눈 기름 탱크 셋 (색 띠와 이름)
  for (const q of FUEL_TANKS) {
    const t = tank(q, '#F4F1EA', q.col), sg = sign(q.name, 1.3, { bg: '#FFFDF7', fg: '#4E3626', border: q.col });
    if (sg) { sg.position.set(0, 1.0, q.r + 0.2); t.add(sg); }
    put(t, q.x, q.z);
    ob(q.x, q.z, q.r + 0.1);
  }
  // 증류탑 셋: 받침, 둥근 탑, 층마다 테와 난간, 꼭대기 뚜껑, 옆으로 나온 관, 앞 계기판
  const lamps = new Map();
  TOWERS.forEach((T, i) => {
    const g = new THREE.Group(), body = toon(['#E9EDF1', '#F4F6F8', '#E9EDF1'][i]);
    g.add(cyl(T.r + 0.5, T.r + 0.6, 0.4, toon('#B7B4AC'), 0, 0.2, 0, 20));
    g.add(cyl(T.r, T.r, T.h, body, 0, 0.4 + T.h / 2, 0, 24));
    g.add(ball(T.r, body, 0, 0.4 + T.h, 0, 20));
    const cols = ['#3B3B42', '#6DBE5A', '#5FA8D8', '#F2C94C', '#F6A2C4'];
    for (let k = 0; k < 5; k++) { // 아래부터 무거운 기름, 경유, 등유, 휘발유, 가스 색 테
      const y = 0.4 + T.h * (0.14 + k * 0.185);
      g.add(cyl(T.r + 0.05, T.r + 0.05, 0.22, toon(cols[k]), 0, y, 0, 24));
      const p = cyl(0.09, 0.09, 0.7, toon(cols[k]), T.r + 0.3, y, 0, 8); p.rotation.z = Math.PI / 2; g.add(p);
      if (k === 1 || k === 3) { // 걷는 발판과 난간
        g.add(cyl(T.r + 0.42, T.r + 0.42, 0.06, dark, 0, y - 0.3, 0, 20));
        const r = mk(new THREE.TorusGeometry(T.r + 0.4, 0.03, 6, 26), orange, 0, y + 0.18, 0); r.rotation.x = Math.PI / 2; g.add(r);
        for (let a = 0; a < 8; a++) g.add(box(0.03, 0.5, 0.03, orange, Math.cos(a * 0.785) * (T.r + 0.4), y - 0.05, Math.sin(a * 0.785) * (T.r + 0.4)));
      }
    }
    // 옆으로 나온 관이 모여 내려오는 기둥 관
    for (let k = 0; k < 5; k++) { const y = 0.4 + T.h * (0.14 + k * 0.185); g.add(cyl(0.06, 0.06, y - 0.35, toon(cols[k]), T.r + 0.62, (y + 0.35) / 2, (k - 2) * 0.13, 6)); }
    for (const s of [-0.16, 0.16]) g.add(box(0.04, T.h, 0.04, dark, s, 0.4 + T.h / 2, T.r + 0.08));
    for (let y = 0.7; y < T.h; y += 0.34) g.add(box(0.36, 0.035, 0.035, dark, 0, y, T.r + 0.08));
    put(g, T.x, T.z);
    ob(T.x, T.z, T.r + 0.6);
    // 계기판 (일하는 자리 옆)
    const p = new THREE.Group();
    p.add(box(1.5, 0.95, 0.3, toon('#5B7A94'), 0, 0.95, 0), box(1.7, 0.1, 0.5, dark, 0, 0.05, 0), box(0.14, 0.5, 0.14, dark, -0.5, 0.28, 0), box(0.14, 0.5, 0.14, dark, 0.5, 0.28, 0));
    for (let k = 0; k < 3; k++) { const d = cyl(0.17, 0.17, 0.05, white, -0.45 + k * 0.45, 1.1, 0.16, 16); d.rotation.x = Math.PI / 2; p.add(d); p.add(box(0.03, 0.13, 0.02, toon('#D9483B'), -0.45 + k * 0.45, 1.14, 0.2)); }
    for (let k = 0; k < 4; k++) p.add(cyl(0.05, 0.05, 0.05, toon(['#D9483B', '#F2C94C', '#6DBE5A', '#5FA8D8'][k]), -0.4 + k * 0.27, 0.74, 0.17, 10));
    const sg = sign(`증류탑 ${i + 1}호`, 1.5, { bg: '#FFFDF7', fg: '#4E3626', border: '#F08A3C' });
    if (sg) { sg.position.set(0, 1.72, 0.1); p.add(sg); }
    put(p, T.x, T.z + 2.05);
    obox(T.x, T.z + 2.05, 0.85, 0.25);
    const lm = new THREE.MeshToonMaterial({ color: '#7C8590', emissive: new THREE.Color('#FF9A3C'), emissiveIntensity: 0 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), lm);
    at(lamp, T.x, T.z);
    lamp.position.y = 0.4 + T.h + T.r + 0.2;
    scene.add(lamp);
    lamps.set(T.id, lm);
  });
  // 원유 데우는 가마와 굴뚝 (서쪽 탱크와 증류탑 사이)
  {
    const g = new THREE.Group();
    g.add(box(1.9, 1.5, 1.7, toon('#C66A4A'), 0, 0.75, 0), box(2.1, 0.16, 1.9, toon('#8A4A34'), 0, 1.55, 0), cyl(0.3, 0.38, 3.4, toon('#D98A62'), 0.3, 3.2, -0.2, 14), cyl(0.33, 0.33, 0.3, white, 0.3, 4.6, -0.2, 14));
    g.add(box(0.8, 0.62, 0.06, toon('#3B2A22'), 0, 0.6, 0.86), box(0.62, 0.44, 0.08, toon('#FFB04A', { emissive: new THREE.Color('#FF8A2A') }), 0, 0.57, 0.86));
    put(g, -8.6, -7.0);
    obox(-8.6, -7.0, 1.05, 0.95);
  }
  // 관: 원유는 검정, 나눈 기름은 색깔마다 한 줄
  const black = toon('#3B3B42');
  put(pipe([[-12.2, 0.5, -4.6], [-10.6, 0.5, -4.6], [-10.6, 0.5, -7.2], [-9.4, 0.5, -7.2]], 0.13, black), 0, 0);
  put(pipe([[-13.6, 0.5, -3.4], [-12.2, 0.5, -4.6]], 0.13, black), 0, 0);
  put(pipe([[-7.7, 1.0, -8.2], [-5.2, 1.0, -8.2], [0, 1.0, -8.6], [5.2, 1.0, -8.2]], 0.13, black), 0, 0);
  for (const T of TOWERS) put(pipe([[T.x, 1.0, T.x ? -8.2 : -8.6], [T.x, 1.0, T.z - T.r]], 0.12, black), 0, 0);
  FUEL_TANKS.forEach((q, i) => { const z = -9.3 - i * 0.34, y = 2.0 + i * 0.26, m = toon(q.col); put(pipe([[-4.2, y, z], [q.x - 0.3 * i, y, z], [q.x - 0.3 * i, y, q.z - q.r]], 0.09, m), 0, 0); });
  for (const x of [-3.4, 2.6, 7.6]) put((() => { const g = new THREE.Group(); g.add(box(0.12, 2.9, 0.12, dark, 0, 1.45, 0.25), box(0.12, 2.9, 0.12, dark, 0, 1.45, -1.05), box(0.12, 0.12, 1.5, dark, 0, 2.86, -0.4), box(0.12, 0.12, 1.5, dark, 0, 1.86, -0.4)); return g; })(), x, -9.3);
  // 부두에서 오는 원유 관과 나무 부두 (북쪽 바닷가)
  {
    const g = new THREE.Group(), wood = toon('#B07F4E'), wd = toon('#7A5233');
    g.add(box(2.6, 0.2, 9.4, wood, 0, -0.1, -20.8), box(9.5, 0.2, 2.2, wood, 0.5, -0.1, -25.0));
    for (let z = -17; z > -26; z -= 2.2) for (const s of [-1.15, 1.15]) g.add(cyl(0.13, 0.15, 1.5, wd, s, -0.8, z, 8));
    for (let x = -3.6; x <= 4.8; x += 2.1) g.add(cyl(0.13, 0.15, 1.5, wd, x, -0.8, -25.9, 8));
    put(g, 0, 0);
    put(pipe([[0.7, 1.4, -26.6], [0.7, 0.4, -25.2], [0.7, 0.4, -15.4], [-15.6, 0.4, -10.9], [-15.6, 0.4, -6.6], [-14.2, 0.4, -6.6]], 0.15, black), 0, 0);
    put(crudeShip(TANKER.len), TANKER.x, TANKER.z, Math.PI);
  }
  // 기름차 싣는 곳: 지붕, 내려오는 관, 탱크차
  {
    const g = new THREE.Group();
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cyl(0.09, 0.09, 3.0, dark, x * (RACK.hw + 0.05), 1.5, z * (RACK.hd + 0.05), 8));
    g.add(box(RACK.hw * 2 + 0.7, 0.16, RACK.hd * 2 + 0.7, orange, 0, 3.05, 0), box(RACK.hw * 2 + 0.72, 0.1, RACK.hd * 2 + 0.72, white, 0, 2.93, 0));
    const sg = sign('기름차 싣는 곳', 2.4, { bg: '#FFFDF7', fg: '#4E3626', border: '#F08A3C' });
    if (sg) { sg.position.set(0, 3.45, RACK.hd + 0.3); g.add(sg); }
    g.add(cyl(0.08, 0.08, 1.0, toon('#6DBE5A'), 0.6, 2.45, 0, 8));
    g.add(tankTruck());
    at(g, RACK.x, RACK.z);
    mergeStatic(g);
    scene.add(g);
    v.makeFadeable(g, OIL.x + RACK.x, OIL.z + RACK.z, 3.0); // 뒤에 서면 지붕이 비친다
    obox(RACK.x, RACK.z, RACK.hw, RACK.hd * 0.75);
    put(pipe([[13.0, 0.4, 0.4], [13.0, 0.4, 5.0], [13.0, 2.9, 5.0], [9.2, 2.9, 5.0]], 0.09, toon('#6DBE5A')), 0, 0);
    ob(13.0, 5.0, 0.2);
  }
  // 기름통, 고깔, 가로등, 꽃 상자
  for (const [x, z, c] of [[-3.6, 6.6, '#5FA8D8'], [-3.0, 7.2, '#5FA8D8'], [-3.0, 6.1, '#F2C94C'], [4.7, 7.6, '#6DBE5A'], [4.1, 7.1, '#D9483B']]) {
    const b = new THREE.Group();
    b.add(cyl(0.29, 0.29, 0.78, toon(c), 0, 0.39, 0, 16), cyl(0.31, 0.31, 0.05, white, 0, 0.28, 0, 16), cyl(0.31, 0.31, 0.05, white, 0, 0.54, 0, 16), cyl(0.06, 0.06, 0.05, dark, 0.13, 0.8, 0, 8));
    put(b, x, z);
    ob(x, z, 0.3);
  }
  for (const [x, z] of [[-2.9, 11.4], [2.9, 11.4], [-2.9, 3.0], [2.9, 3.0]]) {
    const l = new THREE.Group();
    l.add(cyl(0.07, 0.1, 2.9, dark, 0, 1.45, 0, 8), box(0.5, 0.08, 0.08, dark, x > 0 ? -0.2 : 0.2, 2.85, 0), mk(new THREE.SphereGeometry(0.18, 12, 8), v.glow('#FFF1B8'), x > 0 ? -0.42 : 0.42, 2.74, 0));
    put(l, x, z);
    ob(x, z, 0.15);
  }
  { // 둘레 난간 (서쪽과 동쪽, 북쪽 바닷가)
    const rail = toon('#FFFDF7');
    for (let a = 150; a <= 390; a += 7.5) {
      const A = (a * Math.PI) / 180, B = ((a + 7.5) * Math.PI) / 180, R = OIL.r - 1.7;
      if (Math.abs(a - 270) < 8) continue; // 부두로 가는 길목 (사람은 막혀 있다)
      const g = new THREE.Group(), x0 = Math.cos(A) * R, z0 = Math.sin(A) * R, x1 = Math.cos(B) * R, z1 = Math.sin(B) * R, L = Math.hypot(x1 - x0, z1 - z0);
      g.add(box(0.1, 0.8, 0.1, rail, -L / 2, 0.4, 0), box(L, 0.07, 0.06, rail, 0, 0.72, 0), box(L, 0.07, 0.06, rail, 0, 0.42, 0));
      put(g, (x0 + x1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
    }
  }
  plant.position.set(OIL.x, 0, OIL.z);
  mergeStatic(plant);
  scene.add(plant);
  // 사무실 (문은 남쪽)
  {
    const g = new THREE.Group(), O = OIL_OFFICE, W = O.hw * 2, D = O.hd * 2, H = 2.5;
    g.add(box(W, H, D, toon('#FFF6E4'), 0, H / 2, 0), box(W + 0.05, 0.5, D + 0.05, orange, 0, 0.25, 0));
    g.add(box(W + 0.6, 0.2, D + 0.6, toon('#5B7A94'), 0, H + 0.1, 0), box(W + 0.2, 0.3, D + 0.2, toon('#6F8FA8'), 0, H + 0.34, 0));
    g.add(box(1.0, 1.85, 0.08, toon('#5B7A94'), 0, 0.93, D / 2), box(0.72, 1.2, 0.1, toon('#BFE3F2'), 0, 1.15, D / 2), ball(0.06, toon('#F2C94C'), 0.36, 0.9, D / 2 + 0.08, 8));
    g.add(box(1.7, 0.1, 0.8, orange, 0, 2.05, D / 2 + 0.35), box(1.3, 0.12, 0.6, toon('#C9C4B8'), 0, 0.06, D / 2 + 0.35));
    for (const x of [-1.6, 1.6]) g.add(v.windowMesh(0.95, 0.85, x, 1.4, D / 2));
    for (const s of [-1, 1]) { const w = v.windowMesh(0.95, 0.85, s * (W / 2), 1.4, 0); w.rotation.y = (s * Math.PI) / 2; g.add(w); }
    const sg = sign('진숲 정유', 2.4, { bg: '#FFFDF7', fg: '#7A3E1F', border: '#F08A3C' });
    if (sg) { sg.position.set(0, H + 0.72, D / 2 + 0.2); g.add(sg); }
    // 지붕 위 기름방울 모양
    const drop = new THREE.Group();
    drop.add(ball(0.42, orange, 0, 0, 0, 16), mk(new THREE.ConeGeometry(0.34, 0.72, 16), orange, 0, 0.5, 0), ball(0.11, white, -0.16, 0.06, 0.34, 8));
    drop.position.set(0, H + 1.72, 0);
    g.add(drop, cyl(0.06, 0.06, 0.7, dark, 0, H + 0.95, 0, 8));
    const w = oilW(O.x, O.z);
    v.placeBuilding('co_oil', g, { x: w.x, z: w.z, rot: 0, hw: O.hw, hd: O.hd, doorZ: O.door, name: '진숲 정유', fade: 3.4 });
  }
  plantOut(v, OIL, { n: 18, r: OIL.r - 3.4, keep: (x, z) => z < 9 || Math.hypot(x, z) < 12 });
  // 문 옆 꽃밭
  {
    const fl = [], cols = ['#EF6461', '#F6D55C', '#F6A2C4', '#FFFDF7', '#A07FE3'];
    for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1, x = s * (3.1 + ((i * 37) % 23) * 0.12), z = 11.6 + ((i * 53) % 31) * 0.12; const w = oilW(x, z); fl.push([w.x, w.z, cols[i % 5]]); }
    v.addFlowers(fl);
  }

  // ================= 진숲 주유소 =================
  const price = textPlane(1.7, 1.9, (x, w, hh, a) => {
    x.fillStyle = '#2F5F8A'; x.fillRect(0, 0, w, hh);
    x.fillStyle = '#F08A3C'; x.fillRect(0, 0, w, hh * 0.27);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFFDF7';
    x.font = `${Math.round(w * 0.17)}px ${FONT}`; x.fillText('진숲 주유소', w / 2, hh * 0.145);
    x.font = `${Math.round(w * 0.13)}px ${FONT}`; x.fillStyle = '#FFE8B8'; x.fillText('기름 반 통', w / 2, hh * 0.41);
    x.font = `${Math.round(w * 0.24)}px ${FONT}`; x.fillStyle = '#FFFFFF'; x.fillText(a && a.on === false ? '쉬어요' : `🍎 ${(a && a.price) || 1}개`, w / 2, hh * 0.63);
    x.font = `${Math.round(w * 0.11)}px ${FONT}`; x.fillStyle = '#CFE3F2'; x.fillText(a ? `남은 기름 ${a.stock}통` : ' ', w / 2, hh * 0.87);
  }, 256);
  {
    const floor = new THREE.Group(); // 바닥: 아스팔트 마당, 흰 선 (합치지 않고 겹침 차례만 바꾼다)
    const plane = (w, d, lx, lz, col, k) => {
      const mt = new THREE.MeshToonMaterial({ color: col, gradientMap: toon('#FFFFFF').gradientMap, polygonOffset: true, polygonOffsetFactor: -3 - k, polygonOffsetUnits: -6 - k * 2 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mt), p = gasW(lx, lz);
      m.rotation.set(-Math.PI / 2, 0, GAS.rot); m.position.set(p.x, 0.016 + k * 0.004, p.z); m.receiveShadow = true;
      floor.add(m);
    };
    const D = GAS.z1 - GAS.z0;
    plane(GAS.hw * 2 + 0.3, D, 0, (GAS.z0 + GAS.z1) / 2, '#FFF4E2', 0);
    plane(GAS.hw * 2, D + 0.1, 0, (GAS.z0 + GAS.z1) / 2 + 0.2, '#B4B0C0', 1);
    for (const s of [-1, 1]) plane(0.12, 4.4, s * 4.1, 0.6, '#FFFDF7', 2);
    for (const lx of [-2.95, 0, 2.95]) for (const lz of [3.6, 4.7]) plane(0.5, 0.5, lx, lz, '#FFF1BE', 2);
    scene.add(floor);
    const g = new THREE.Group(), navy = toon('#2F5F8A');
    // 지붕: 기둥 넷, 흰 지붕에 주황과 파랑 띠
    for (const p of PUMPS) for (const z of [-1.9, 1.9]) g.add(cyl(0.12, 0.12, 3.35, white, p.lx, 1.68, 0.6 + z, 12));
    g.add(box(8.2, 0.42, 5.4, white, 0, 3.55, 0.6), box(8.26, 0.14, 5.46, orange, 0, 3.62, 0.6), box(8.26, 0.1, 5.46, navy, 0, 3.42, 0.6));
    for (const s of [1, -1]) { const sg = sign('진숲 주유소', 3.4, { bg: '#FFFDF7', fg: '#2F5F8A', border: '#F08A3C' }); if (sg) { sg.position.set(0, 4.15, 0.6 + s * 2.78); if (s < 0) sg.rotation.y = Math.PI; g.add(sg); } }
    // 기름 넣는 기계 둘 (바닥 턱, 몸통, 화면, 노즐과 줄)
    for (const p of PUMPS) {
      g.add(box(0.95, 0.16, 4.5, toon('#E6DCC6'), p.lx, 0.08, 0.6));
      const m = new THREE.Group();
      m.add(box(0.66, 1.5, 0.95, orange, 0, 0.91, 0), box(0.7, 0.34, 1.0, white, 0, 1.78, 0));
      for (const s of [-1, 1]) {
        m.add(box(0.04, 0.4, 0.62, toon('#2B2D33'), s * 0.34, 1.32, 0), box(0.05, 0.12, 0.36, toon('#9BE15D'), s * 0.35, 1.38, 0));
        for (const [z, c] of [[-0.26, '#F2C94C'], [0.26, '#6DBE5A']]) { m.add(box(0.1, 0.3, 0.12, toon(c), s * 0.4, 0.9, z)); const hs = mk(new THREE.TorusGeometry(0.22, 0.035, 6, 12, Math.PI), toon('#2B2D33'), s * 0.4, 0.62, z); hs.rotation.set(Math.PI, Math.PI / 2, 0); m.add(hs); }
      }
      m.position.set(p.lx, 0.16, p.lz);
      g.add(m);
    }
    // 가게 칸
    const K = KIOSK, W = K.hw * 2, D2 = K.hd * 2;
    g.add(box(W, 2.4, D2, toon('#FFF6E4'), K.lx, 1.2, K.lz), box(W + 0.4, 0.2, D2 + 0.4, navy, K.lx, 2.5, K.lz), box(W + 0.05, 0.45, D2 + 0.05, orange, K.lx, 0.23, K.lz));
    g.add(box(0.9, 1.75, 0.08, navy, 0, 0.9, K.lz + K.hd), box(0.66, 1.1, 0.1, toon('#BFE3F2'), 0, 1.1, K.lz + K.hd));
    for (const x of [-1.6, 1.6]) g.add(v.windowMesh(1.3, 0.85, x, 1.35, K.lz + K.hd));
    // 물통과 화분, 재활용 통
    for (const [x, c] of [[-3.5, '#5FA8D8'], [-3.0, '#5FA8D8']]) g.add(cyl(0.18, 0.2, 0.5, toon(c), x, 0.25, K.lz + K.hd + 0.1, 12));
    g.add(cyl(0.26, 0.2, 0.4, toon('#C66A4A'), 3.3, 0.2, K.lz + K.hd + 0.15, 12), ball(0.36, toon('#6DBE5A'), 3.3, 0.66, K.lz + K.hd + 0.15, 10));
    // 값 표지판
    g.add(cyl(0.09, 0.11, 2.1, dark, 4.75, 1.05, 4.2, 10), box(1.84, 2.04, 0.16, white, 4.75, 2.9, 4.2));
    price.m.position.set(4.75, 2.9, 4.3);
    price.paint(null);
    g.add(price.m);
    g.position.set(GAS.x, 0, GAS.z);
    g.rotation.y = GAS.rot;
    g.userData.pick = { type: 'building', id: 'gas' };
    mergeStatic(g);
    scene.add(g);
    v.pickRoots.push(g);
    const O = (lx, lz, hw, hd) => { const p = gasW(lx, lz); v.addObstacleBox(p.x, p.z, hw, hd, GAS.rot); };
    O(K.lx, K.lz, K.hw, K.hd);
    for (const p of PUMPS) O(p.lx, p.lz, 0.46, 2.2);
    { const p = gasW(4.75, 4.2); v.addObstacleCircle(p.x, p.z, 0.2, true); }
    const door = (lx, lz, sub) => { const p = gasW(lx, lz); v.doors.push({ id: 'gas', name: '진숲 주유소', pos: new THREE.Vector3(p.x, 0, p.z), group: g, sub }); };
    door(GAS_DOOR.lx, GAS_DOOR.lz, false);
    for (const s of [-1, 1]) door(s * 3.3, 0.7, true); // 바깥쪽 두 줄에서도 넣는다
    const fc = gasW(0, 0.6), f = v.makeFadeable(g, fc.x, fc.z, 4.0);
    f.near = 4.9; f.lo = 0.3; // 지붕 밑에 들어가면 지붕이 비친다
  }

  // ================= 일 표시 =================
  const markers = new Map();
  function addMarker(job) {
    const info = oilSpot(job.spot);
    if (!info) return null;
    const m = { kind: job.kind, export: job.cause === 'export', g: new THREE.Group() };
    const t = tagSprite(m.export ? 'export' : job.kind), K = KIND[job.kind] || KIND.repair;
    t.position.set(info.door.x, 2.75, info.door.z - 0.6);
    m.g.add(t);
    m.tag = t; m.tagY = t.position.y;
    m.door = { id: 'job_' + job.spot, name: `${info.name} · ${K.tag}`, pos: new THREE.Vector3(info.door.x, 0, info.door.z), group: m.g };
    m.g.userData.pick = { type: 'building', id: 'job_' + job.spot };
    v.pickRoots.push(m.g);
    scene.add(m.g);
    v.doors.push(m.door);
    const lm = lamps.get(job.spot);
    if (lm) lm.emissiveIntensity = 1;
    return m;
  }
  function removeMarker(spot, m) {
    scene.remove(m.g);
    const i = v.doors.indexOf(m.door);
    if (i >= 0) v.doors.splice(i, 1);
    if (v.nearDoor === m.door) { v.nearDoor = null; if (v.on && v.on.onNearDoor) v.on.onNearDoor(null); }
    const k = v.pickRoots.indexOf(m.g);
    if (k >= 0) v.pickRoots.splice(k, 1);
    const lm = lamps.get(spot);
    if (lm) lm.emissiveIntensity = 0;
  }
  let shown = '';
  function update(data) {
    const open = new Map(((data && data.jobs) || []).filter((j) => /^oi\d/.test(String(j.spot))).map((j) => [j.spot, j]));
    for (const [spot, m] of markers) { const j = open.get(spot); if (!j || j.kind !== m.kind || (j.cause === 'export') !== m.export) { removeMarker(spot, m); markers.delete(spot); } }
    for (const [spot, j] of open) if (!markers.has(spot)) { const m = addMarker(j); if (m) markers.set(spot, m); }
    if (data && data.fuel) setFuel(data.fuel);
  }
  function setFuel(f) { const k = `${f.on}|${f.price}|${f.stock}`; if (k !== shown) { shown = k; price.paint(f); } }
  // 굴뚝 김
  const steam = [], sm = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), sm.clone()); p.userData = { t: i / 5, noMerge: true }; scene.add(p); steam.push(p); }
  const C = oilW(-8.3, -7.2);
  v.tickers = v.tickers || [];
  let t0 = 0;
  v.tickers.push((dt) => {
    const d = Math.min(dt || 0.016, 0.1);
    t0 += d;
    const pl = v.player && v.player.root.position, near = pl && Math.hypot(pl.x - OIL.x, pl.z - OIL.z) < 60;
    for (const p of steam) {
      p.visible = !!near;
      if (!near) continue;
      p.userData.t = (p.userData.t + d * 0.18) % 1;
      const t = p.userData.t;
      p.position.set(C.x + Math.sin(t * 5) * 0.2 + t * 0.9, 4.9 + t * 3.0, C.z);
      p.scale.setScalar(0.6 + t * 2);
      p.material.opacity = 0.45 * (1 - t);
    }
    if (near) for (const [spot, m] of markers) { m.tag.position.y = m.tagY + Math.sin(t0 * 2.2) * 0.08; const lm = lamps.get(spot); if (lm) lm.emissiveIntensity = 0.7 + 0.5 * Math.sin(t0 * 4); }
  });
  return { update, setFuel };
}
// 길 찾기 점: 섬 마당과 문, 주유소 드나드는 길
export function oilRoadPoints() {
  const out = [];
  for (const [x, z] of [[0, 14.2], [0, 11], [0, 7], [0, 3], [0, -0.6], [-5.2, -1.4], [5.2, -1.4], [-10, -1], [10, 0], [-5, 2.6], [5, 2.6], [-8, 9.2], [8, 8.4], [-12, 3], [12, 2.4], [4.2, 9.4], [-4, 9.8]]) { const w = oilW(x, z); out.push([w.x, w.z]); }
  for (const [x, z] of [[0, 5.6], [0, 0.6], [0, -2.4], [3.3, 4.6], [3.3, 0.6], [-3.3, 4.6], [-3.3, 0.6], [3.3, -2.4], [-3.3, -2.4]]) { const w = gasW(x, z); out.push([w.x, w.z]); }
  return out;
}
