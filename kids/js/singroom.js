// 진숲 어린이 마을 — 진숲 노래방 건물 (2026-12-15)
// 쉼터 북동쪽 풀밭의 작은 보라색 건물. 남쪽 유리문 위에 '진숲 노래방' 간판과 분홍·하늘색 네온 줄, 양옆에 스피커와 빛나는 창,
// 지붕 위에 커다란 음표. 문(문 id 'sing')을 누르면 노래방 창이 열린다 (js/karaoke.js, js/app.js의 openSing)
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { SING } from './isles.js';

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
// 빛나는 것 (밤에 켜진다): 합치지 않는다
const lit = (o) => { o.userData.noMerge = true; o.castShadow = false; return o; };

// 음표 하나 (머리 + 기둥 + 꼬리). s: 크기
function note(g, c, x, y, z, s = 1) {
  const head = ball(g, 0.16 * s, c, x, y, z, 12);
  head.scale.set(1.25, 0.9, 0.6);
  head.rotation.z = 0.35;
  box(g, 0.05 * s, 0.62 * s, 0.05 * s, c, x + 0.17 * s, y + 0.3 * s, z);
  const flag = box(g, 0.24 * s, 0.07 * s, 0.05 * s, c, x + 0.27 * s, y + 0.55 * s, z);
  flag.rotation.z = -0.5;
}

const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
export function buildSingRoom(v, { signMesh }) {
  const S = SING, W = S.w, D = S.d, H = 2.75, F = D / 2; // F: 앞벽(남쪽) 바깥 면
  const g = new THREE.Group();
  const wall = '#8E6CC4', wall2 = '#6F51A8', trim = '#F6D55C', roof = '#4A3A7A', dark = '#2E2A4A';
  // 몸통과 아래 띠
  box(g, W, H, D, wall, 0, H / 2, 0);
  box(g, W + 0.08, 0.34, D + 0.08, wall2, 0, 0.17, 0);
  // 지붕: 판과 노란 테두리 난간
  box(g, W + 0.36, 0.2, D + 0.36, roof, 0, H + 0.1, 0);
  for (const [w, d, x, z] of [[W + 0.36, 0.14, 0, F + 0.11], [W + 0.36, 0.14, 0, -F - 0.11], [0.14, D + 0.36, W / 2 + 0.11, 0], [0.14, D + 0.36, -W / 2 - 0.11, 0]]) box(g, w, 0.26, d, trim, x, H + 0.33, z);
  // 지붕 위 큰 음표 (분홍) 와 작은 음표 (하늘)
  note(g, '#FF7EB6', 1.3, H + 0.75, -0.2, 2.1);
  note(g, '#7EE0FF', -1.6, H + 0.55, 0.1, 1.4);
  // 유리문 (가운데) 과 노란 문틀, 손잡이
  box(g, 1.5, 2.05, 0.06, dark, 0, 1.03, F + 0.03);
  box(g, 0.05, 2.0, 0.08, '#5A5478', 0, 1.03, F + 0.05);
  for (const s of [-1, 1]) box(g, 0.1, 2.15, 0.12, trim, s * 0.8, 1.08, F + 0.04);
  box(g, 1.7, 0.12, 0.12, trim, 0, 2.15, F + 0.04);
  for (const s of [-1, 1]) cyl(g, 0.03, 0.03, 0.5, '#E8E3F5', s * 0.14, 1.05, F + 0.1, 6);
  // 문 앞 디딤판 (둘)
  box(g, 1.9, 0.08, 0.5, '#B9A9D6', 0, 0.04, F + 0.35);
  box(g, 1.6, 0.06, 0.42, '#CFC2E6', 0, 0.11, F + 0.3);
  // 간판: 문 위
  const sg = signMesh('진숲 노래방', 3.0, { bg: '#2B2150', fg: '#FFE66D', border: '#FF7EB6' });
  sg.position.set(0, 2.55, F + 0.08);
  g.add(sg);
  // 네온 줄: 간판 위아래 분홍, 창 둘레 하늘색 (밤에 켜진다)
  const pink = v.glow('#FF7EB6'), sky = v.glow('#7EE0FF'), gold = v.glow('#FFE66D');
  for (const y of [2.98, 2.12]) lit(box(g, 3.1, 0.05, 0.05, pink, 0, y, F + 0.1));
  // 창 둘: 안에서 빛이 새어 나온다 (왼쪽 분홍, 오른쪽 하늘)
  [[-2.05, pink], [2.05, sky]].forEach(([x, mt]) => {
    lit(box(g, 1.15, 0.95, 0.04, mt, x, 1.55, F + 0.03));
    box(g, 1.27, 0.08, 0.1, trim, x, 2.07, F + 0.05);
    box(g, 1.27, 0.08, 0.1, trim, x, 1.03, F + 0.05);
    for (const s of [-1, 1]) box(g, 0.08, 1.1, 0.1, trim, x + s * 0.6, 1.55, F + 0.05);
    box(g, 0.05, 0.95, 0.06, trim, x, 1.55, F + 0.06);
    note(g, '#FFFDF7', x - 0.15, 1.35, F + 0.09, 0.8);
  });
  // 스피커 (문 양옆 아래)
  for (const s of [-1, 1]) {
    const x = s * 1.25;
    box(g, 0.5, 0.78, 0.42, '#24212F', x, 0.39, F + 0.25);
    cyl(g, 0.16, 0.16, 0.04, '#4C4762', x, 0.28, F + 0.47, 14).rotation.x = Math.PI / 2;
    cyl(g, 0.08, 0.08, 0.04, '#4C4762', x, 0.6, F + 0.47, 12).rotation.x = Math.PI / 2;
  }
  // 옆벽: 큰 음표 그림과 작은 전구 줄
  for (const s of [-1, 1]) {
    note(g, '#FFE66D', s * (W / 2 + 0.03), 1.2, 0.3, 1.5);
    for (let i = 0; i < 6; i++) lit(ball(g, 0.06, i % 2 ? gold : pink, s * (W / 2 + 0.04), 2.5, -F + 0.4 + i * ((D - 0.8) / 5), 8));
  }
  // 앞쪽 전구 줄 (지붕 끝)
  for (let i = 0; i < 9; i++) lit(ball(g, 0.065, [pink, gold, sky][i % 3], -W / 2 + 0.35 + i * ((W - 0.7) / 8), H - 0.08, F + 0.06, 8));
  // 화분 (문 양옆 바깥)
  for (const s of [-1, 1]) {
    cyl(g, 0.24, 0.18, 0.36, '#C8704B', s * 2.7, 0.18, F + 0.4);
    ball(g, 0.3, '#5FAE4E', s * 2.7, 0.55, F + 0.4); ball(g, 0.12, '#F6A2C4', s * 2.7 + 0.12, 0.74, F + 0.32, 8);
  }
  mergeColored(g, VC);
  v.spot('sing', '진숲 노래방', g, { x: S.x, z: S.z, rot: 0, door: F + 0.95, hw: W / 2 + 0.05, hd: F + 0.05 });
  // 쉼터 쪽으로 이어지는 디딤돌 (문 앞에서 남서쪽 쉼터 데크 동쪽 끝으로)
  const st = new THREE.Group();
  const stone = toon('#D9CDB8');
  const pts = [[-66.3, -10.7], [-67.0, -9.8], [-67.8, -9.0], [-68.7, -8.3], [-69.6, -7.7]];
  pts.forEach(([x, z], i) => { const o = mk(new THREE.CylinderGeometry(0.34 - (i % 2) * 0.05, 0.36, 0.05, 10), stone, x, 0.025, z); o.castShadow = false; st.add(o); });
  v.scene.add(st);
}
