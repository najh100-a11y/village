// 진숲 어린이 마을 — 통독 등대 건물 (2026-12-26, 목사님: "필사도서관을 허물고 다시 지어야 할듯!")
// 2027년 1월 1일부터 필사 도서관 자리에 선다(js/tddate.js). 흰 등대에 파란 띠, 발치에 작은 책방, 앞마당에 펼친 큰 성경책이 있다.
// 그날 통독 이야기를 읽은 아이 수만큼 꼭대기 난간 등불이 하나씩 켜지고(열두 개까지), 많이 켜질수록 밤에 도는 불빛이 밝고 길어진다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';

export const TD_HOUSE = { x: 11.2, z: -13.4, rot: -0.32 };
const TZ = -0.9, TOP = 9.3; // 등대 몸통 가운데와 난간 바닥 높이

function mk(geo, mat, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
const M = new Map();
const mat = (c) => (typeof c !== 'string' ? c : M.get(c) || (M.set(c, toon(c)), M.get(c)));
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), mat(c), x, y, z); g.add(o); return o; };
const cyl = (g, r0, r1, h, c, x, y, z, seg = 24) => { const o = mk(new THREE.CylinderGeometry(r0, r1, h, seg), mat(c), x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, seg = 12) => { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat(c), x, y, z); g.add(o); return o; };

export function buildTdHouse(v, { signMesh, prism, openBook, pageTex }) {
  const g = new THREE.Group();
  const white = '#FFFDF7', blue = '#4F7FCB', deep = '#35599C', stone = '#D9D2C2', stone2 = '#C8BFAC', wood = '#7C5235', gold = '#F4C542', wall = '#FFF6E4';
  // 돌 바닥과 등대 둘레 바위
  box(g, 9.0, 0.4, 7.0, stone, 0, 0.2, 0);
  cyl(g, 2.7, 3.0, 0.9, stone2, 0, 0.75, TZ, 22);
  for (const [x, z, r] of [[-2.9, -2.3, 0.6], [2.8, -2.5, 0.7], [3.2, -1.3, 0.45], [-3.3, -1.2, 0.42]]) ball(g, r, stone2, x, 0.45, z, 9).scale.y = 0.75;
  // 등대 몸통: 위로 갈수록 가늘어지는 흰 탑에 파란 띠 셋
  const R0 = 2.05, R1 = 1.35, Y0 = 1.1, H = TOP - Y0, rad = (y) => R0 + (R1 - R0) * ((y - Y0) / H);
  cyl(g, R1, R0, H, white, 0, Y0 + H / 2, TZ, 32);
  for (const [a, b] of [[2.9, 4.1], [5.4, 6.6], [7.9, 8.8]]) cyl(g, rad(b) + 0.03, rad(a) + 0.03, b - a, blue, 0, (a + b) / 2, TZ, 32);
  for (const [y, a] of [[4.75, 0.55], [7.25, -0.35], [6.0, 2.7]]) { // 나선 계단 창
    const r = rad(y), w = new THREE.Group();
    w.add(mk(new THREE.BoxGeometry(0.62, 0.86, 0.12), mat(deep)), mk(new THREE.BoxGeometry(0.44, 0.68, 0.16), v.glow('#FFE2A0')));
    w.position.set(Math.sin(a) * r, y, TZ + Math.cos(a) * r); w.rotation.y = a; g.add(w);
  }
  // 난간과 불빛방
  cyl(g, 2.0, 1.6, 0.35, deep, 0, TOP - 0.1, TZ, 28);
  cyl(g, 2.05, 2.05, 0.12, white, 0, TOP + 0.13, TZ, 28);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; cyl(g, 0.045, 0.045, 0.62, white, Math.sin(a) * 1.88, TOP + 0.5, TZ + Math.cos(a) * 1.88, 6); }
  const rail = mk(new THREE.TorusGeometry(1.88, 0.05, 6, 36), mat(white), 0, TOP + 0.8, TZ); rail.rotation.x = Math.PI / 2; g.add(rail);
  cyl(g, 1.12, 1.12, 0.4, blue, 0, TOP + 0.38, TZ, 24);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; box(g, 0.09, 1.3, 0.09, deep, Math.sin(a) * 1.02, TOP + 1.22, TZ + Math.cos(a) * 1.02).rotation.y = a; }
  cyl(g, 1.2, 1.2, 0.14, deep, 0, TOP + 1.92, TZ, 24);
  g.add(mk(new THREE.ConeGeometry(1.42, 1.15, 24), mat('#E8604C'), 0, TOP + 2.55, TZ));
  ball(g, 0.17, gold, 0, TOP + 3.16, TZ);
  box(g, 0.1, 0.72, 0.1, gold, 0, TOP + 3.6, TZ); box(g, 0.44, 0.1, 0.1, gold, 0, TOP + 3.72, TZ); // 십자가
  // 발치의 작은 책방: 앞으로 나온 집, 박공지붕, 두 짝 문, 양쪽 창
  const F = 3.0;
  box(g, 6.2, 2.7, 2.9, wall, 0, 1.75, F - 1.45);
  box(g, 6.34, 0.3, 3.0, stone2, 0, 0.55, F - 1.45);
  const roof = prism(7.0, 1.75, 3.5, mat(blue)); roof.position.set(0, 3.08, F - 1.35); g.add(roof);
  const gable = prism(5.7, 1.35, 0.12, mat(wall)); gable.position.set(0, 3.14, F + 0.44); g.add(gable);
  box(g, 1.7, 2.3, 0.14, wood, 0, 1.55, F + 0.02); box(g, 0.05, 2.2, 0.08, '#5E3D27', 0, 1.55, F + 0.09);
  for (const s of [-1, 1]) { box(g, 0.5, 0.7, 0.04, v.glow('#FFE2A0'), s * 0.42, 2.0, F + 0.1); ball(g, 0.07, gold, s * 0.14, 1.45, F + 0.13, 8); box(g, 0.14, 2.4, 0.2, white, s * 0.93, 1.6, F + 0.03); }
  box(g, 2.1, 0.16, 0.24, white, 0, 2.82, F + 0.04);
  for (const s of [-1, 1]) {
    g.add(v.windowMesh(1.05, 1.15, s * 2.05, 1.85, F + 0.05));
    box(g, 1.3, 0.22, 0.32, wood, s * 2.05, 1.08, F + 0.2);
    for (let i = 0; i < 4; i++) ball(g, 0.12, ['#F28BA8', '#FFD84D', '#FFFFFF', '#8FB8F0'][i], s * 2.05 - 0.42 + i * 0.28, 1.26, F + 0.22, 8);
  }
  const sg = signMesh('통독 등대', 2.7, { bg: '#FFFDF7', fg: '#2F4A8A', border: '#4F7FCB' }); sg.position.set(0, 3.62, F + 0.56); g.add(sg);
  // 문 앞 계단은 책 세 권
  ['#EF6461', '#4FA36C', '#4D7DDB'].forEach((c, i) => {
    box(g, 2.7 - i * 0.45, 0.13, 1.15 - i * 0.3, c, 0, 0.065 + i * 0.13, F + 1.1 - i * 0.16);
  });
  // 앞마당의 펼친 성경책
  const stand = new THREE.Group();
  const bk = openBook(2.3, 1.5, '#8B4A2E', pageTex(['온 교회가', '함께'], ''), pageTex(['성경을', '읽어요'], '통독'));
  bk.position.set(0, 1.15, 0); bk.rotation.x = 0.62;
  stand.add(bk); box(stand, 0.3, 1.1, 0.3, wood, 0, 0.55, -0.12); box(stand, 1.3, 0.14, 0.8, wood, 0, 0.07, -0.05);
  stand.position.set(4.35, 0, 4.2); stand.rotation.y = -0.3; g.add(stand);
  // 등대 옆에 쌓은 책
  ['#EF6461', '#4FA36C', '#4D7DDB', '#F49A4C', '#A07FE3'].forEach((c, i) => box(g, 1.05 - i * 0.07, 0.24, 0.72, c, -3.85 + (i % 2) * 0.08, 0.52 + i * 0.25, 2.3));

  const { x, z, rot } = TD_HOUSE;
  v.placeBuilding('library', g, { x, z, rot, hw: 4.5, hd: 3.6, doorZ: 4.9, name: '통독 등대', fade: 5.8 });
  v.addObstacleBox(x + Math.cos(rot) * 4.35 + Math.sin(rot) * 4.2, z - Math.sin(rot) * 4.35 + Math.cos(rot) * 4.2, 0.9, 0.6, rot - 0.3);

  // 움직이는 불빛은 따로 둔다: 가운데 등, 아이마다 하나씩 켜는 난간 등불, 도는 빛줄기 둘
  const lamp = new THREE.Group();
  lamp.position.set(x, 0, z); lamp.rotation.y = rot;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), new THREE.MeshBasicMaterial({ color: '#FFF1C4' }));
  core.position.set(0, TOP + 1.2, TZ);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 1.28, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#CFEBFF', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.set(0, TOP + 1.22, TZ);
  const off = new THREE.MeshToonMaterial({ color: '#B9C2D0', gradientMap: toonGradient() }), on = new THREE.MeshBasicMaterial({ color: '#FFD45C' });
  const bulbGeo = new THREE.SphereGeometry(0.15, 10, 8);
  const bulbs = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2, b = new THREE.Mesh(bulbGeo, off); // 앞에서부터 켜지게 0번이 정면
    b.position.set(Math.sin(a) * 1.88, TOP + 0.95, TZ + Math.cos(a) * 1.88);
    return b;
  });
  const order = bulbs.map((_, i) => i).sort((p, q) => Math.min(p, 12 - p) - Math.min(q, 12 - q) || p - q);
  // 빛줄기는 멀어질수록 옅어진다
  const gc = document.createElement('canvas'); gc.width = 4; gc.height = 128;
  const gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.35, '#8A8A8A'); gr.addColorStop(0.88, '#000000'); gr.addColorStop(1, '#000000'); gx.fillStyle = gr; gx.fillRect(0, 0, 4, 128);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#FFF0B8', map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const beams = new THREE.Group(); beams.position.set(0, TOP + 1.2, TZ);
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.7, 12, 18, 1, true), beamMat);
    c.rotation.z = (s * Math.PI) / 2; c.position.x = s * 6.4; beams.add(c);
  }
  lamp.add(core, glass, beams, ...bulbs);
  v.scene.add(lamp);
  const fade = g.userData.fade;
  let lit = 0, rest = false; // rest: 통독을 쉬는 주일. 등불은 끄지만 등대 불빛은 켜 둔다
  const api = {
    lit: 0,
    setLit(n, r = false) {
      rest = r;
      lit = api.lit = Math.max(0, Math.min(12, Math.round(n) || 0));
      order.forEach((k, i) => { bulbs[k].material = i < lit ? on : off; });
      core.material.color.set(lit || rest ? '#FFE07A' : '#DCE3EE');
      beams.scale.x = 0.75 + (lit / 12) * 0.6;
    },
  };
  api.setLit(0);
  v.tickers = v.tickers || [];
  v.tickers.push(() => {
    lamp.visible = !fade || fade.op > 0.55; // 등대에 가려 흐려질 때는 불빛도 함께 감춘다
    const dark = v.glowLevel || 0;
    beams.visible = (lit > 0 || rest) && dark > 0.2;
    if (beams.visible) { beams.rotation.y = v.time * 0.45; beamMat.opacity = (0.24 + (lit / 12) * 0.2) * Math.min(1, dark * 1.3); }
    if (lit) core.scale.setScalar(1 + Math.sin(v.time * 2.2) * 0.05);
  });
  return api;
}

// 12월 31일까지 필사 도서관 앞에 세워 두는 알림판
export function buildTdNotice(v, { canvasTexture, font }) {
  const { x, z, rot } = TD_HOUSE, g = new THREE.Group();
  const tex = canvasTexture(420, 300, (c, w, h) => {
    c.fillStyle = '#2F4A8A'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFDF7'; c.fillRect(12, 12, w - 24, h - 24);
    c.textAlign = 'center'; c.fillStyle = '#6B4429'; c.font = `36px ${font}`; c.fillText('이 자리에 새로 지어요', w / 2, 78);
    c.fillStyle = '#2F4A8A'; c.font = `72px ${font}`; c.fillText('통독 등대', w / 2, 168);
    c.fillStyle = '#C2453A'; c.font = `40px ${font}`; c.fillText('1월 1일에 만나요!', w / 2, 240);
  });
  const face = new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() }), side = mat('#8B5E3C');
  for (const s of [-1, 1]) box(g, 0.1, 1.7, 0.1, '#8B5E3C', s * 0.72, 0.85, -0.06);
  g.add(mk(new THREE.BoxGeometry(1.75, 1.25, 0.08), [side, side, side, side, face, side], 0, 1.25, 0));
  for (const s of [-1, 1]) { // 고깔
    const c = mk(new THREE.ConeGeometry(0.2, 0.55, 14), mat('#F47B3A'), s * 1.25, 0.32, 0.12); g.add(c);
    cyl(g, 0.115, 0.15, 0.1, '#FFFDF7', s * 1.25, 0.34, 0.12, 14); box(g, 0.46, 0.06, 0.46, '#F47B3A', s * 1.25, 0.03, 0.12);
  }
  const lx = 4.5, lz = 4.6, px = x + Math.cos(rot) * lx + Math.sin(rot) * lz, pz = z - Math.sin(rot) * lx + Math.cos(rot) * lz;
  g.position.set(px, 0, pz); g.rotation.y = rot - 0.15;
  g.userData.pick = { type: 'building', id: 'library' };
  v.scene.add(g); v.pickRoots.push(g);
  v.addObstacleBox(px, pz, 1.5, 0.35, rot - 0.15);
}
