// 진숲 어린이 마을 — 진숲 쉼터 (2026-12-15)
// 갯벌 북쪽 끝 바닷가에 걸친 나무 데크 카페. 데크는 기둥 위에 올라앉아 서쪽과 남쪽은 바다(갯벌) 위로 나가 있다.
// - 주문 창 오두막: 줄무늬 차양, 메뉴판, 주문 창(문 'cafe'). 누르면 마실 것을 고른다 (js/app.js의 openCafe)
// - 탁자 둘(파라솔, 의자 넷)과 바다를 보는 긴 의자: 벤치처럼 눌러 앉는다 (world.addBench에 모양만 바꿔 넣는다)
// - 난간과 줄전구(밤에 켜진다), 화분, 등불
// 마시는 잔: 손에 든 잔에서 김이 오르고, 앉아 있으면 가끔 홀짝 마신다 (내 화면에서만)
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic, mergeColored } from './merge.js';
import { CAFE } from './isles.js';
import { CAFE_HUT, CAFE_DOOR, CAFE_TABLES, CAFE_SEA_BENCH, drinkById } from './cafe-data.js';

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };
const cyl = (g, r0, r1, h, c, x, y, z, seg = 10) => { const o = mk(new THREE.CylinderGeometry(r0, r1, h, seg), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, seg = 10) => { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };

// 카페 의자: 벤치와 같은 앉는 높이(윗면 0.62)의 쿠션 의자 둘을 붙인 모양 (가운데가 (0,0), 앞이 +z)
function cafeBench(cushion) {
  const g = new THREE.Group();
  const W = '#B07F4E', WD = '#7A5233';
  for (const s of [-1, 1]) {
    box(g, 0.78, 0.08, 0.52, W, s * 0.45, 0.5, 0);
    box(g, 0.72, 0.1, 0.46, cushion, s * 0.45, 0.58, 0.01);
    box(g, 0.78, 0.5, 0.08, W, s * 0.45, 0.86, -0.24);
    for (const x of [-0.33, 0.33]) for (const z of [-0.2, 0.2]) box(g, 0.06, 0.5, 0.06, WD, s * 0.45 + x, 0.25, z);
  }
  return g;
}
// 손에 드는 잔 (손잡이가 원점, 잔은 아래로). hot이면 김을 단다
export function makeCup(id) {
  const d = drinkById(id) || { col: '#7B4B32', hot: true };
  const g = new THREE.Group();
  const cup = cyl(g, 0.075, 0.06, 0.15, '#FFFDF7', 0, -0.1, 0.06, 14);
  cup.castShadow = false;
  cyl(g, 0.068, 0.068, 0.012, d.col, 0, -0.03, 0.06, 14);
  if (!d.hot) { const st = cyl(g, 0.008, 0.008, 0.2, '#F25C7A', 0.03, 0.0, 0.07, 6); st.rotation.z = -0.2; } // 빨대
  const ring = mk(new THREE.TorusGeometry(0.035, 0.012, 6, 12), toon('#FFFDF7'), 0.085, -0.1, 0.06);
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  if (d.hot) {
    const steam = new THREE.Group();
    for (let i = 0; i < 3; i++) steam.add(mk(new THREE.SphereGeometry(0.03 + i * 0.008, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55, depthWrite: false }), (i - 1) * 0.02, 0.02 + i * 0.07, 0.06));
    steam.children.forEach((o) => { o.castShadow = false; });
    g.add(steam);
    g.userData.steam = steam;
  }
  g.userData.isCup = true;
  return g;
}

const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
export function buildCafe(v, { signMesh }) {
  const C = CAFE;
  const g = new THREE.Group(); // 데크와 탁자 (누르면 그 자리로 걸어간다)
  const plank = toon('#C99862'), plank2 = toon('#B98A55'), dark = toon('#7A5233'), pile = toon('#6B4A33');
  // 데크: 판자 (동서로 긴 판), 아래 들보, 바다 쪽 기둥
  const W = C.x1 - C.x0, D = C.z1 - C.z0, cx = (C.x0 + C.x1) / 2, cz = (C.z0 + C.z1) / 2;
  const n = Math.round(D / 0.42);
  for (let i = 0; i < n; i++) g.add(mk(new THREE.BoxGeometry(W, 0.07, D / n - 0.04), i % 2 ? plank : plank2, cx, 0.035, C.z0 + (i + 0.5) * (D / n)));
  g.add(mk(new THREE.BoxGeometry(W - 0.2, 0.22, D - 0.2), dark, cx, -0.12, cz));
  for (let x = C.x0 + 0.3; x <= C.x1 - 0.3; x += 2.4) for (const z of [C.z0 + 0.3, cz, C.z1 - 0.3]) g.add(mk(new THREE.CylinderGeometry(0.12, 0.14, 2.0, 8), pile, x, -1.05, z));
  // 난간: 서쪽과 남쪽 (동쪽 풀밭과 북쪽 길에서 들어온다). 남쪽 동쪽 끝 1.6은 비워 둔다 (갯벌로 내려다보는 자리)
  const rail = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (const y of [0.92, 0.5]) { const r = mk(new THREE.BoxGeometry(L, y > 0.8 ? 0.08 : 0.05, y > 0.8 ? 0.08 : 0.05), y > 0.8 ? plank : dark, mx, y, mz); r.rotation.y = -a; g.add(r); }
    const m = Math.max(1, Math.round(L / 1.3));
    for (let i = 0; i <= m; i++) g.add(mk(new THREE.BoxGeometry(0.1, 0.95, 0.1), dark, x0 + (x1 - x0) * (i / m), 0.47, z0 + (z1 - z0) * (i / m)));
  };
  rail(C.x0 + 0.05, C.z0 + 0.4, C.x0 + 0.05, C.z1 - 0.05);
  rail(C.x0 + 0.05, C.z1 - 0.05, C.x1 - 1.6, C.z1 - 0.05);
  // 줄전구: 난간 기둥 위 막대 사이로 늘어진다 (밤에 켜진다)
  const poles = [[C.x0 + 0.05, C.z0 + 0.4], [C.x0 + 0.05, cz], [C.x0 + 0.05, C.z1 - 0.05], [cx - 1.5, C.z1 - 0.05], [C.x1 - 1.6, C.z1 - 0.05]];
  for (const [x, z] of poles) g.add(mk(new THREE.CylinderGeometry(0.04, 0.05, 2.3, 6), dark, x, 1.15, z));
  const bulbM = v.glow('#FFE6A0');
  for (let k = 0; k < poles.length - 1; k++) {
    const [x0, z0] = poles[k], [x1, z1] = poles[k + 1];
    for (let i = 1; i < 7; i++) {
      const t = i / 7, sag = Math.sin(t * Math.PI) * 0.28;
      const b = mk(new THREE.SphereGeometry(0.055, 8, 6), bulbM, x0 + (x1 - x0) * t, 2.22 - sag, z0 + (z1 - z0) * t);
      b.castShadow = false;
      b.userData.noMerge = true;
      g.add(b);
    }
  }
  // 화분 (데크 모서리)
  for (const [x, z] of [[C.x1 - 0.5, C.z1 - 0.5], [C.x0 + 0.55, C.z0 + 0.9], [C.x1 - 0.5, C.z0 + 2.4]]) {
    cyl(g, 0.26, 0.2, 0.4, '#C8704B', x, 0.27, z);
    ball(g, 0.34, '#5FAE4E', x, 0.72, z); ball(g, 0.22, '#7ACB66', x + 0.16, 0.86, z - 0.08);
  }
  // 탁자와 파라솔
  const umb = ['#F28C8C', '#7FC7E8'];
  CAFE_TABLES.forEach((t, i) => {
    cyl(g, 0.48, 0.48, 0.06, '#FFFDF7', t.x, 0.74, t.z, 20);
    cyl(g, 0.05, 0.08, 0.72, dark, t.x, 0.37, t.z);
    cyl(g, 0.26, 0.3, 0.05, dark, t.x, 0.03, t.z);
    cyl(g, 0.025, 0.025, 1.8, '#FFFDF7', t.x, 1.6, t.z, 6);
    const top = mk(new THREE.ConeGeometry(1.35, 0.5, 8, 1, true), toon(umb[i % 2], { side: THREE.DoubleSide }), t.x, 2.45, t.z);
    g.add(top);
    ball(g, 0.06, '#FFFDF7', t.x, 2.72, t.z);
    // 탁자 위 작은 꽃병
    cyl(g, 0.05, 0.04, 0.14, '#BFE3F2', t.x + 0.12, 0.84, t.z - 0.05, 8);
    ball(g, 0.05, '#F6D55C', t.x + 0.12, 0.95, t.z - 0.05, 8);
  });
  // 주문 창 오두막 (남쪽을 본다). 오두막만 누르면 주문 창(문 'cafe')으로 간다
  const H = CAFE_HUT;
  const hut = new THREE.Group();
  const hx = 0, hz = 0;
  const gg = g;
  { const g = hut;
  box(g, H.w, 1.15, H.d, '#F6E3C2', hx, 0.62, hz); // 아래 벽
  box(g, H.w + 0.1, 0.1, H.d + 0.2, '#B07F4E', hx, 1.22, hz + 0.05); // 주문대
  box(g, H.w, 0.9, 0.1, '#F6E3C2', hx, 1.95, hz - H.d / 2 + 0.05); // 뒷벽 위
  for (const s of [-1, 1]) box(g, 0.12, 1.0, H.d, '#F6E3C2', hx + s * (H.w / 2 - 0.06), 1.75, hz); // 옆 기둥
  box(g, H.w + 0.3, 0.12, H.d + 0.5, '#8B5E3C', hx, 2.45, hz); // 지붕
  // 줄무늬 차양
  for (let i = 0; i < 8; i++) {
    const s = mk(new THREE.BoxGeometry((H.w + 0.3) / 8, 0.04, 0.75), toon(i % 2 ? '#FFFDF7' : '#3E8F4A'), hx - (H.w + 0.3) / 2 + (i + 0.5) * ((H.w + 0.3) / 8), 2.28, hz + H.d / 2 + 0.3);
    s.rotation.x = 0.35;
    g.add(s);
  }
  // 안쪽: 컵 선반과 주전자
  box(g, H.w - 0.4, 0.06, 0.3, '#B07F4E', hx, 1.75, hz - H.d / 2 + 0.25);
  for (let i = 0; i < 5; i++) cyl(g, 0.06, 0.05, 0.12, ['#FFFDF7', '#F6A8BE', '#BFE3F2'][i % 3], hx - 0.9 + i * 0.45, 1.85, hz - H.d / 2 + 0.25, 10);
  cyl(g, 0.13, 0.16, 0.26, '#9AA6B2', hx + 0.9, 1.4, hz - 0.2, 12);
  ball(g, 0.05, '#4E3626', hx + 0.9, 1.56, hz - 0.2, 8);
  // 메뉴판 (주문 창 옆)
  const menu = signMesh('따뜻한 쉼', 0.9, { bg: '#4E3626', fg: '#FFF4D6', border: '#7A5233' });
  menu.position.set(hx + H.w / 2 + 0.45, 1.1, hz + H.d / 2 + 0.05);
  g.add(menu);
  box(g, 0.08, 0.9, 0.08, '#7A5233', hx + H.w / 2 + 0.45, 0.45, hz + H.d / 2);
  // 간판
  const sg = signMesh('진숲 쉼터', 1.9, { bg: '#FFFDF7', fg: '#3E8F4A', border: '#8B5E3C' });
  sg.position.set(hx, 2.78, hz + H.d / 2 + 0.06);
  g.add(sg);
  // 등불 (주문 창 양옆)
  const lampM = v.glow('#FFE6A0');
  for (const s of [-1, 1]) {
    const lp = ball(g, 0.11, lampM, hx + s * (H.w / 2 + 0.05), 2.05, hz + H.d / 2 + 0.08, 10);
    lp.userData.noMerge = true;
    lp.castShadow = false;
  }
  }
  mergeColored(hut, VC);
  v.spot('cafe', '진숲 쉼터', hut, { x: H.x, z: H.z, rot: 0, door: CAFE_DOOR.z - H.z, hw: H.w / 2 + 0.05, hd: H.d / 2 + 0.05 });
  mergeColored(gg, VC);
  mergeStatic(gg);
  v.scene.add(gg);
  for (const t of CAFE_TABLES) v.addObstacleCircle(t.x, t.z, 0.5);
  for (const [x, z] of [[C.x1 - 0.5, C.z1 - 0.5], [C.x0 + 0.55, C.z0 + 0.9], [C.x1 - 0.5, C.z0 + 2.4]]) v.addObstacleCircle(x, z, 0.3);
  // 의자: 벤치 목록 맨 뒤에 붙인다 (자리 번호가 예전 벤치와 겹치지 않게). 탁자마다 북쪽(남쪽을 봄)과 남쪽(북쪽을 봄)
  const cush = ['#F6D55C', '#A9DCC4', '#F4BCCB', '#A9CBEB'];
  CAFE_TABLES.forEach((t, i) => {
    v.addBench(t.x, t.z - 0.92, 0, () => cafeBench(cush[(i * 2) % 4]));
    v.addBench(t.x, t.z + 0.92, Math.PI, () => cafeBench(cush[(i * 2 + 1) % 4]));
  });
  v.addBench(CAFE_SEA_BENCH.x + 0.45, CAFE_SEA_BENCH.z, CAFE_SEA_BENCH.ry, () => cafeBench('#F7C9A0'));
  return { update() {} };
}
