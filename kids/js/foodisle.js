// 진숲 어린이 마을 — 진숲 방앗간(풍차)과 진숲 빵집 3D (2026-12-08)
// 풍차: 마을 들판 북동쪽. 흰 벽돌 탑, 나무 고깔 지붕, 날개 넷(바람이 셀수록 빨리 돈다), 밀 자루와 밀가루 포대.
// 빵집: 광장 남동쪽. 크림색 벽, 갈색 지붕, 노랑·흰 줄무늬 차양, 진열 창에 빵, 굴뚝 연기. 문은 북쪽, 뒤쪽에도 간판.
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';
import { mergeStatic } from './merge.js';
import { MILL, BAKERY } from './food-data.js';
import { hasPack, put as putModel } from './models.js';
import { townHouse, palette } from './townkit.js';
import { createBreadShow } from './bakershow.js';

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 12) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const ball = (r, mat, x, y, z, seg = 10) => mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat, x, y, z);
function loaf(col = '#C98A4B') { // 둥근 빵 한 덩이
  const g = new THREE.Group();
  const b = ball(0.14, toon(col), 0, 0.08, 0, 10); b.scale.set(1.35, 0.75, 1); g.add(b);
  for (const x of [-0.07, 0, 0.07]) { const c = box(0.02, 0.012, 0.16, toon('#F0D7A8'), x, 0.165, 0); c.rotation.y = 0.5; g.add(c); }
  return g;
}
function sack(col = '#E9DDC6', s = 1) {
  const g = new THREE.Group();
  const b = ball(0.32 * s, toon(col), 0, 0.3 * s, 0, 10); b.scale.set(1, 1.15, 0.85); g.add(b);
  g.add(cyl(0.12 * s, 0.16 * s, 0.14 * s, toon(col), 0, 0.68 * s, 0, 8));
  g.add(cyl(0.13 * s, 0.13 * s, 0.03 * s, toon('#B8946A'), 0, 0.64 * s, 0, 8));
  return g;
}

export function buildFoodIsle(v, { signMesh } = {}) {
  const scene = v.scene;
  const sign = (text, w, o) => (signMesh ? signMesh(text, w, o) : null);

  // ================= 진숲 방앗간 (풍차) =================
  let sails = null;
  {
    const g = new THREE.Group(), H = 5.6, R = MILL.r;
    const wall = toon('#F4F1EA'), brick = toon('#E3DCCD'), wood = toon('#8A5A3B'), roof = toon('#B5523A'), dark = toon('#5B3E2B');
    g.add(cyl(R * 0.72, R, H, wall, 0, H / 2, 0, 16));
    for (let y = 0.5; y < H; y += 0.7) g.add(cyl(R * (1 - (y / H) * 0.28) + 0.01, R * (1 - ((y - 0.05) / H) * 0.28) + 0.01, 0.06, brick, 0, y, 0, 16)); // 벽돌 줄
    g.add(mk(new THREE.ConeGeometry(R * 0.95, 1.9, 16), roof, 0, H + 0.95, 0));
    g.add(ball(0.14, toon('#F2C94C'), 0, H + 1.95, 0, 8));
    // 문, 창, 계단
    g.add(box(0.95, 1.7, 0.08, wood, 0, 0.85, R - 0.06));
    g.add(box(1.15, 0.12, 0.12, dark, 0, 1.76, R - 0.02));
    g.add(ball(0.05, toon('#F2C94C'), 0.3, 0.85, R + 0.0, 6));
    g.add(box(1.2, 0.14, 0.5, toon('#B7B4AC'), 0, 0.07, R + 0.2));
    for (const [a, y] of [[0.6, 3.0], [-0.7, 4.2]]) { const w = v.windowMesh(0.5, 0.6, 0, 0, 0); w.position.set(Math.sin(a) * (R * 0.86), y, Math.cos(a) * (R * 0.86)); w.rotation.y = a; g.add(w); }
    const sg = sign('진숲 방앗간', 2.2, { bg: '#FFFDF7', fg: '#6B3A1F', border: '#B5523A' });
    if (sg) { sg.position.set(0, 2.35, R - 0.02); sg.rotation.x = -0.06; g.add(sg); }
    // 밀 자루와 밀가루 포대 (문 옆)
    for (const [x, z, c, s] of [[1.55, 1.2, '#D9B27A', 1], [1.95, 0.6, '#D9B27A', 0.85], [-1.6, 1.15, '#F4EBDD', 1], [-2.0, 0.55, '#F4EBDD', 0.9]]) { const k = sack(c, s); k.position.set(x, 0, z); g.add(k); }
    v.placeBuilding('mill', g, { x: MILL.x, z: MILL.z, rot: 0, hw: R, hd: R, doorZ: MILL.door, name: '진숲 방앗간', fade: 3.0 });
    // 날개 넷 (따로: 돌아간다)
    sails = new THREE.Group();
    sails.add(ball(0.28, wood, 0, 0, 0, 10));
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.add(box(0.14, 3.4, 0.1, wood, 0, 1.75, 0));
      arm.add(box(0.62, 2.6, 0.04, toon('#FFFDF7'), 0.38, 2.05, 0.04));
      for (let k = 0; k < 5; k++) arm.add(box(0.66, 0.04, 0.06, wood, 0.38, 0.9 + k * 0.55, 0.06));
      arm.rotation.z = (i / 4) * Math.PI * 2;
      sails.add(arm);
    }
    sails.position.set(MILL.x, H - 0.3, MILL.z + R * 0.78 + 0.35);
    scene.add(sails);
  }

  // ================= 진숲 빵집 =================
  let smoke = [];
  {
    const g = new THREE.Group(), W = BAKERY.hw * 2, D = BAKERY.hd * 2, H = 2.7;
    const wall = toon('#FFF3DC'), beam = toon('#8A5A3B'), roof = toon('#9C4A2F'), white = toon('#FFFDF7'), yel = toon('#F2C94C');
    const kit = hasPack('town') && hasPack('food'); // 2026-12-09: Kenney 동화 마을 조각과 음식 모델 (없으면 예전 모양)
    if (kit) {
      const R = (dx, dz) => Math.atan2(-dz, dx);
      const v2 = palette({ plaster: '#FFF3DC', timber: '#C98A55', roof: '#B85B3C', plank: '#B97A4A' });
      g.add(townHouse({ W: 3, D: 2, cw: W / 3, cd: D / 2, roof: 'high', ridge: 'x', roofH: 1.5, eave: 0.3, variant: v2, floors: [
        { h: H, front: ['wall-door', 'wall-window-glass', 'wall-window-glass'], back: ['wall-window-glass', 'wall-window-glass', 'wall'], left: ['wall-window-round', 'wall'], right: ['wall', 'wall-window-shutters'] },
      ], extras: (h, { hw, top, o }) => {
        putModel(h, 'town', 'chimney', hw - 0.9 - 0.32, top - 0.4, -0.4, 0, [1.5, 2.2, 1.5], o);
        putModel(h, 'town', 'banner-red', -hw - 0.02, 1.2, 0.5, R(-1, 0), [1, 1.3, 1], o);
        for (const sx of [-1, 1]) putModel(h, 'town', 'lantern', sx * (hw + 0.3), 0, D / 2 + 0.35, 0, 1.1, o);
      } }));
    } else g.add(box(W, H, D, wall, 0, H / 2, 0));
    if (!kit) {
      for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) g.add(box(0.16, H + 0.05, 0.16, beam, x, H / 2, z));
      // 박공 지붕 (앞뒤로 기운다)
      for (const s of [-1, 1]) { const r = box(W + 0.5, 0.16, D / 2 + 0.6, roof, 0, H + 0.55, s * (D / 4 + 0.24)); r.rotation.x = s * 0.5; g.add(r); }
      g.add(box(W + 0.5, 0.18, 0.2, beam, 0, H + 0.98, 0));
      const gable = new THREE.Shape(); gable.moveTo(-D / 2, 0); gable.lineTo(D / 2, 0); gable.lineTo(0, 0.95); gable.lineTo(-D / 2, 0);
      for (const x of [-W / 2, W / 2]) { const gm = mk(new THREE.ShapeGeometry(gable), wall, x, H, 0); gm.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2; g.add(gm); }
      // 굴뚝
      g.add(box(0.5, 1.2, 0.5, toon('#B5523A'), W / 2 - 0.9, H + 0.9, -0.4));
    }
    // 앞(+z, 문 쪽): 문, 진열 창과 빵, 차양, 간판
    for (const side of [1, -1]) {
      const z = side * (D / 2 + 0.01);
      if (side === 1 && !kit) {
        g.add(box(0.95, 1.95, 0.06, toon('#7A4E2D'), -1.35, 0.98, z));
        g.add(ball(0.05, yel, -1.05, 0.98, z + side * 0.04, 6));
      }
      const wx = side === 1 ? 0.75 : 0;
      if (!kit) g.add(box(2.0, 1.0, 0.05, toon('#BFE3F2'), wx, 1.25, z));
      g.add(box(2.1, 0.08, 0.3, beam, wx, 0.72, z + side * 0.12)); // 진열대
      if (kit) ['bread', 'croissant', 'loaf-round', 'muffin', 'loaf-baguette'].forEach((f, k) => putModel(g, 'food', f, wx - 0.8 + k * 0.4, 0.76, z + side * 0.15, side === 1 ? 0.3 * k : Math.PI + 0.3 * k, f === 'loaf-baguette' ? 0.9 : 1.5));
      else for (let k = 0; k < 4; k++) { const l = loaf(['#C98A4B', '#D9A066', '#B8763C', '#E0B070'][k]); l.position.set(wx - 0.72 + k * 0.48, 0.76, z + side * 0.14); g.add(l); }
      for (let i = 0; i < 8; i++) { const a = box(W / 8, 0.05, 0.85, i % 2 ? white : yel, -W / 2 + (i + 0.5) * (W / 8), 2.2, z + side * 0.4); a.rotation.x = side * 0.32; g.add(a); }
      const sg = sign('진숲 빵집', 2.2, { bg: '#FFFDF7', fg: '#7A3E1F', border: '#C98A4B' });
      if (sg) { sg.position.set(0, 2.6, z + side * 0.06); if (side === -1) sg.rotation.y = Math.PI; g.add(sg); }
    }
    // 매다는 빵 간판 (문 옆)
    {
      const hs = new THREE.Group();
      hs.add(box(0.06, 0.06, 0.7, beam, 0, 0, 0.35));
      const l = loaf('#C98A4B'); l.scale.setScalar(1.6); l.position.set(0, -0.32, 0.62); hs.add(l);
      hs.position.set(-2.2, 2.15, D / 2);
      g.add(hs);
    }
    // 바깥 작은 탁자와 의자 (문 옆)
    g.add(cyl(0.4, 0.4, 0.05, white, 1.9, 0.72, D / 2 + 1.0, 14));
    g.add(cyl(0.05, 0.05, 0.7, beam, 1.9, 0.36, D / 2 + 1.0, 6));
    v.placeBuilding('bakery', g, { x: BAKERY.x, z: BAKERY.z, rot: BAKERY.rot, hw: BAKERY.hw, hd: BAKERY.hd, doorZ: BAKERY.door, name: '진숲 빵집', fade: 3.6 });
    // 바깥 탁자 (부딪히게)
    const tx = BAKERY.x - Math.sin(BAKERY.rot) * 0 + (BAKERY.rot === Math.PI ? -1.9 : 1.9), tz = BAKERY.z + Math.cos(BAKERY.rot) * (BAKERY.hd + 1.0);
    v.addObstacleCircle(tx, tz, 0.45);
    // 굴뚝 연기 (빵을 굽는 중)
    const sm = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55, depthWrite: false });
    const cx = BAKERY.x + (BAKERY.rot === Math.PI ? -(W / 2 - 0.9) : W / 2 - 0.9), cz = BAKERY.z + (BAKERY.rot === Math.PI ? 0.4 : -0.4);
    for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), sm.clone()); p.userData = { t: i / 4, x: cx, z: cz }; scene.add(p); smoke.push(p); }
  }

  const show = createBreadShow(v, { signMesh }); // 빵집 동쪽 잔디밭의 '오늘의 빵' 진열대 (2026-12-27)
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    const d = Math.min(dt || 0.016, 0.1);
    if (sails) {
      const w = v.worksIsle && v.worksIsle.windNow ? v.worksIsle.windNow().wind : 2;
      sails.rotation.z -= d * (0.35 + Math.min(1.2, Math.max(0, w) * 0.12));
    }
    for (const p of smoke) {
      p.userData.t = (p.userData.t + d * 0.22) % 1;
      const t = p.userData.t;
      p.position.set(p.userData.x + Math.sin(t * 5) * 0.15 + t * 0.5, 2.7 + 1.5 + t * 2.2, p.userData.z);
      p.scale.setScalar(0.6 + t * 1.6);
      p.material.opacity = 0.5 * (1 - t);
    }
  });
  return { sails, show };
}
