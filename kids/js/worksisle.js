// 진숲 어린이 마을 — 마을 일터 3D: 진숲 목공소, 나무 마당, 진숲 전력 관리소, 태양광 판, 바닷가 풍력 발전기, 큰길 벤치, 고장 표시 (2026-12-08)
// 자리는 js/works-data.js. 무엇이 고장 났는지는 서버(kids_works)가 준 jobs로 그린다 (update).
// 풍력 발전기 날개는 대구의 진짜 바람(서버가 받은 시간별 날씨, 없으면 마을 날씨)으로 돈다.
// 바람이 초속 1.5m보다 약하면 서고, 순간 바람이 초속 20m를 넘거나 점검할 것이 있으면 멈춘다 (서버의 전기 셈과 같다).
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic } from './merge.js';
import {
  WK_ROT, wkW, WOOD_SHOP, LUMBER, POWER_HOUSE, PANEL, PANELS, TURBINES, TOWER_H, ROTOR_R, AV_BENCHES, OLD_BENCHES, WOOD_SPOTS, KIND, spotInfo,
} from './works-data.js';
import { isFirmSpot, isOilSpot } from './firms-data.js';
import { hasPack, put as putModel } from './models.js'; // Kenney 동화 마을 조각 (2026-12-09). 꾸러미가 없으면 예전 모양
import { townHouse, palette } from './townkit.js';

const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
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
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { t, c };
}
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// 떠 있는 이름표 (늘 화면을 본다): 고장, 먼지, 눈, 점검
const tagCache = new Map();
export function tagSprite(kind) {
  if (!tagCache.has(kind)) {
    const K = kind === 'export' ? { icon: '🌏', tag: '수출' } : KIND[kind] || KIND.repair; // 다른 나라 수출 주문 (2026-12-08)
    const col = { repair: '#E8714F', clean: '#B58A4A', snow: '#5FA8D8', inspect: '#E2A23A', pave: '#E2A23A', assemble: '#3D7DDB', boatfix: '#E8714F', scrape: '#3E8E7E',
      shipbuild: '#2F5F8A', furniture: '#B07F4E', bakeorder: '#C8823E', refine: '#F08A3C', export: '#2E9E6B' }[kind] || '#E8714F';
    const { t } = canvasTex(256, 112, (ctx, w, h) => {
      ctx.fillStyle = '#FFFDF7'; rrect(ctx, 6, 6, w - 12, h - 24, 26); ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = col; ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(w / 2 - 14, h - 20); ctx.lineTo(w / 2 + 14, h - 20); ctx.lineTo(w / 2, h - 4); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4E3626';
      ctx.font = `46px ${FONT}`;
      ctx.fillText(`${K.icon} ${K.tag}`, w / 2, (h - 18) / 2 + 2);
    });
    tagCache.set(kind, new THREE.SpriteMaterial({ map: t, depthWrite: false }));
  }
  const s = new THREE.Sprite(tagCache.get(kind));
  s.scale.set(1.5, 0.66, 1);
  s.renderOrder = 5;
  return s;
}

// ---------- 모양 ----------
function cone() { // 주황 고깔
  const g = new THREE.Group();
  g.add(box(0.5, 0.05, 0.5, toon('#3B3B42'), 0, 0.025, 0));
  g.add(mk(new THREE.ConeGeometry(0.2, 0.62, 12), toon('#F08A3C'), 0, 0.35, 0));
  g.add(cyl(0.135, 0.165, 0.1, toon('#FFFDF7'), 0, 0.33, 0, 12));
  return g;
}
function loosePlank() { // 떨어진 널빤지와 못
  const g = new THREE.Group();
  const p = box(1.5, 0.06, 0.22, toon('#A06E45'), 0, 0.04, 0); p.rotation.y = 0.35; p.rotation.z = 0.05; g.add(p);
  for (const x of [-0.5, 0.4]) g.add(cyl(0.015, 0.015, 0.14, toon('#9AA3AD'), x, 0.12, 0.12, 5));
  return g;
}
function logPile() {
  const g = new THREE.Group(), bark = toon('#8A5A3B'), cut = toon('#E8C99A');
  const rows = [[-0.9, -0.3, 0.3, 0.9], [-0.6, 0, 0.6], [-0.3, 0.3]];
  rows.forEach((row, j) => row.forEach((x) => {
    const r = 0.3, y = r + j * r * 1.72;
    const l = cyl(r, r, 2.6, bark, x * 1.0, y, 0, 12); l.rotation.x = Math.PI / 2; g.add(l);
    for (const s of [-1, 1]) { const e = cyl(r * 0.92, r * 0.92, 0.02, cut, x, y, s * 1.31, 12); e.rotation.x = Math.PI / 2; g.add(e); }
  }));
  for (const s of [-1, 1]) g.add(box(0.12, 1.2, 0.12, toon('#6B4429'), s * 1.35, 0.6, 0));
  return g;
}
function plankStack(n = 7) {
  const g = new THREE.Group(), cols = ['#D9AE78', '#C99862', '#E3BC88'];
  for (let i = 0; i < n; i++) g.add(box(2.2, 0.08, 0.9, toon(cols[i % 3]), (i % 2) * 0.05, 0.16 + i * 0.09, 0));
  for (const x of [-0.8, 0.8]) g.add(box(0.12, 0.12, 1.0, toon('#6B4429'), x, 0.06, 0));
  return g;
}
function sawhorse() {
  const g = new THREE.Group(), wood = toon('#8B5E3C');
  g.add(box(1.4, 0.1, 0.12, wood, 0, 0.75, 0));
  for (const x of [-0.55, 0.55]) for (const s of [-1, 1]) { const l = box(0.08, 0.85, 0.08, wood, x, 0.38, s * 0.16); l.rotation.x = s * 0.35; g.add(l); }
  const log = cyl(0.17, 0.17, 1.6, toon('#A06E45'), 0.1, 0.95, 0, 10); log.rotation.z = Math.PI / 2; g.add(log);
  // 톱
  const saw = new THREE.Group();
  saw.add(box(0.7, 0.16, 0.015, toon('#C9CED6'), 0, 0, 0));
  saw.add(box(0.2, 0.12, 0.05, toon('#C9483B'), 0.42, 0.03, 0));
  saw.position.set(0.25, 1.18, 0.0); saw.rotation.z = -0.35;
  g.add(saw);
  return g;
}
function chair(col = '#B98552') {
  const g = new THREE.Group(), m = toon(col);
  g.add(box(0.5, 0.06, 0.5, m, 0, 0.46, 0));
  g.add(box(0.5, 0.5, 0.06, m, 0, 0.74, -0.22));
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) g.add(box(0.06, 0.46, 0.06, m, x, 0.23, z));
  return g;
}
// 태양광 판 하나 (가운데가 0, 앞(-z)으로 기운다): 다리, 틀, 판, 먼지 덮개, 눈 덮개
const cellTex = (() => {
  let t = null;
  return () => t || (t = canvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#23436E'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const x = 6 + i * 41.3, y = 6 + j * 37.5;
      const gr = ctx.createLinearGradient(x, y, x + 38, y + 34);
      gr.addColorStop(0, '#3A6FB0'); gr.addColorStop(1, '#244C82');
      ctx.fillStyle = gr; ctx.fillRect(x, y, 37, 33.5);
      ctx.strokeStyle = 'rgba(200,220,255,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 12, y); ctx.lineTo(x + 12, y + 33.5); ctx.moveTo(x + 25, y); ctx.lineTo(x + 25, y + 33.5); ctx.stroke();
    }
  }).t);
})();
function solarPanel() {
  const g = new THREE.Group(), steel = toon('#9AA3AD');
  const tilt = 0.55; // 약 31도
  for (const x of [-0.85, 0.85]) {
    g.add(box(0.07, 0.62, 0.07, steel, x, 0.31, -0.35));
    g.add(box(0.07, 1.0, 0.07, steel, x, 0.5, 0.3));
  }
  const board = new THREE.Group();
  board.add(box(PANEL.w + 0.08, 0.06, PANEL.d + 0.08, toon('#C9CED6'), 0, -0.02, 0));
  const face = mk(new THREE.PlaneGeometry(PANEL.w, PANEL.d), new THREE.MeshToonMaterial({ map: cellTex(), gradientMap: toonGradient() }), 0, 0.015, 0);
  face.rotation.x = -Math.PI / 2;
  face.castShadow = false;
  board.add(face);
  board.position.set(0, 0.85, 0);
  board.rotation.x = -tilt; // 앞(-z)이 낮아지게: 판이 -z(큰길 쪽, 남남서)를 본다
  g.add(board);
  // 먼지와 눈 덮개 (보였다 숨겼다 한다)
  const dust = mk(new THREE.PlaneGeometry(PANEL.w, PANEL.d), new THREE.MeshToonMaterial({ color: '#B89466', transparent: true, opacity: 0.62, gradientMap: toonGradient(), depthWrite: false }), 0, 0.025, 0);
  dust.rotation.x = -Math.PI / 2; dust.castShadow = false; dust.visible = false; dust.userData.noMerge = true;
  const snow = mk(new THREE.BoxGeometry(PANEL.w + 0.06, 0.09, PANEL.d + 0.06), toon('#FBFDFF'), 0, 0.06, 0);
  snow.visible = false; snow.userData.noMerge = true;
  board.add(dust, snow);
  return { g, dust, snow };
}
function turbine() {
  const g = new THREE.Group(), white = toon('#F4F6F8'), grey = toon('#C9CED6');
  g.add(cyl(0.95, 1.05, 1.0, toon('#B7B4AC'), 0, -0.1, 0, 16)); // 모래밭 받침
  g.add(cyl(1.0, 1.0, 0.12, toon('#F2C94C'), 0, 0.42, 0, 16));
  g.add(cyl(0.22, 0.38, TOWER_H, white, 0, 0.4 + TOWER_H / 2, 0, 14));
  const head = new THREE.Group();
  head.position.y = 0.4 + TOWER_H + 0.25;
  head.add(box(0.6, 0.55, 1.5, white, 0, 0, 0.2)); // 발전실 (뒤가 +z)
  head.add(box(0.62, 0.08, 1.52, grey, 0, 0.3, 0.2));
  const light = ball(0.09, new THREE.MeshBasicMaterial({ color: '#E8423A' }), 0, 0.38, 0.75, 8);
  light.userData.noMerge = true;
  head.add(light);
  const rotor = new THREE.Group();
  rotor.position.set(0, 0, -0.62);
  const hub = ball(0.28, white, 0, 0, 0, 12); hub.scale.set(1, 1, 1.3); rotor.add(hub);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const blade = new THREE.Group();
    const b1 = box(0.32, ROTOR_R * 0.55, 0.06, white, 0, ROTOR_R * 0.3, 0); blade.add(b1);
    const b2 = box(0.2, ROTOR_R * 0.45, 0.05, white, 0.03, ROTOR_R * 0.78, 0); blade.add(b2);
    blade.add(box(0.21, 0.24, 0.055, toon('#E8714F'), 0.03, ROTOR_R * 0.97, 0)); // 날개 끝 빨간 띠
    blade.rotation.z = a;
    rotor.add(blade);
  }
  head.add(rotor);
  g.add(head);
  return { g, rotor, head, light };
}

export function buildWorksIsle(v, { signMesh } = {}) {
  const scene = v.scene;
  const root = new THREE.Group();
  root.rotation.y = WK_ROT;
  scene.add(root);
  const deco = new THREE.Group();
  root.add(deco);
  const obsBox = (s, t, hw, hd) => { const w = wkW(s, t); v.addObstacleBox(w.x, w.z, hw, hd, WK_ROT); };
  const obsCirc = (s, t, r, hard = false) => { const w = wkW(s, t); v.addObstacleCircle(w.x, w.z, r, hard); };

  // ---------- 땅: 나무 마당과 관리소 앞마당 (흙과 자갈) ----------
  {
    const chips = new THREE.MeshToonMaterial({ color: '#E3C79A', gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const gravel = new THREE.MeshToonMaterial({ color: '#D6CDBA', gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const pad = (s0, s1, t0, t1, mat) => { const p = mk(new THREE.PlaneGeometry(s1 - s0, t1 - t0), mat, (s0 + s1) / 2, 0.02, (t0 + t1) / 2); p.rotation.x = -Math.PI / 2; p.castShadow = false; root.add(p); };
    pad(LUMBER.s0 - 0.4, LUMBER.s1 + 0.4, LUMBER.t0 - 0.3, -2.2, chips);
    pad(WOOD_SHOP.s - 3.4, WOOD_SHOP.s + 3.4, -3.6, -2.2, chips);
    pad(POWER_HOUSE.s - 2.0, 59.2, 2.2, 3.7, gravel);
    pad(51.2, 59.2, 5.5, 7.15, gravel);
  }

  // ---------- 진숲 목공소 ----------
  {
    const g = new THREE.Group();
    const wall = toon('#C8955B'), beam = toon('#7A5233'), roof = toon('#8E4A34'), trim = toon('#FFFDF7');
    const W = WOOD_SHOP.hw * 2, D = WOOD_SHOP.hd * 2;
    if (hasPack('town')) {
      // 나무 판벽 공방: 앞 가운데는 넓은 문간, 양옆은 덧창
      g.add(townHouse({ W: 4, D: 2, cw: W / 4, cd: D / 2, roof: 'low', ridge: 'x', roofH: 1.25, eave: 0.3, variant: palette({ roofLow: '#C8704B', plank: '#E7B47C', timber: '#B07A4C' }), floors: [
        { h: 2.5, wood: true, front: ['wall-doorway-square-wide', 'wall-doorway-square-wide-curved', 'wall-window-shutters', 'wall-window-shutters'], back: ['wall', 'wall-window-small', 'wall-window-small', 'wall'], left: ['wall-window-round', 'wall'], right: ['wall', 'wall-window-round'] },
      ], extras: (h, { hw, top, o }) => putModel(h, 'town', 'chimney', -hw + 0.7, top - 0.3, -0.35, 0, [1.4, 1.8, 1.4], o) }));
    } else {
      g.add(box(W, 2.5, D, wall, 0, 1.25, 0));
      for (let y = 0.3; y < 2.5; y += 0.42) g.add(box(W + 0.04, 0.05, D + 0.04, toon('#B07F4E'), 0, y, 0)); // 널빤지 줄
      for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) g.add(box(0.18, 2.6, 0.18, beam, x, 1.3, z));
      for (const s of [-1, 1]) { const r = box(W + 0.5, 0.16, D / 2 + 0.75, roof, 0, 2.95, s * (D / 4 + 0.32)); r.rotation.x = s * 0.55; g.add(r); }
      g.add(box(W + 0.5, 0.2, 0.2, beam, 0, 3.42, 0));
      const gable = new THREE.Shape(); gable.moveTo(-D / 2, 0); gable.lineTo(D / 2, 0); gable.lineTo(0, 0.95); gable.lineTo(-D / 2, 0);
      for (const x of [-W / 2, W / 2]) { const gm = mk(new THREE.ShapeGeometry(gable), wall, x, 2.5, 0); gm.rotation.y = Math.PI / 2; g.add(gm); const gm2 = gm.clone(); gm2.rotation.y = -Math.PI / 2; g.add(gm2); }
    }
    // 열린 큰 문과 안쪽 작업대
    if (!hasPack('town')) g.add(box(1.9, 1.95, 0.06, toon('#4A3222'), -0.4, 0.98, D / 2 + 0.01));
    for (const x of [-1.42, 0.62]) g.add(box(0.14, 2.05, 0.14, trim, x, 1.02, D / 2 + 0.05));
    g.add(box(2.18, 0.14, 0.14, trim, -0.4, 2.02, D / 2 + 0.05));
    g.add(box(1.4, 0.08, 0.6, toon('#D9AE78'), -0.4, 0.82, D / 2 - 0.45));
    g.add(v.windowMesh(0.8, 0.65, 1.85, 1.5, D / 2 + 0.01));
    // 처마 밑 연장 걸이: 톱과 망치
    g.add(box(0.5, 0.12, 0.02, toon('#C9CED6'), 1.6, 2.2, D / 2 + 0.04));
    g.add(box(0.06, 0.32, 0.04, toon('#8B5E3C'), 2.15, 2.15, D / 2 + 0.04));
    g.add(box(0.2, 0.08, 0.06, toon('#4A4A55'), 2.15, 2.32, D / 2 + 0.05));
    if (signMesh) {
      const sg = signMesh('진숲 목공소', 2.5, { bg: '#FFFDF7', fg: '#6B3A1F', border: '#8E4A34' });
      sg.position.set(0, 3.05, D / 2 + 0.42); sg.rotation.x = -0.12;
      g.add(sg);
    }
    // 문 옆에 만든 의자 둘
    const c1 = chair(); c1.position.set(2.2, 0, D / 2 + 0.6); c1.rotation.y = 0.4; g.add(c1);
    const c2 = chair('#D9AE78'); c2.position.set(1.55, 0, D / 2 + 0.75); c2.rotation.y = -0.3; g.add(c2);
    const w = wkW(WOOD_SHOP.s, WOOD_SHOP.t);
    v.placeBuilding('co_wood', g, { x: w.x, z: w.z, rot: WK_ROT, hw: WOOD_SHOP.hw, hd: WOOD_SHOP.hd, doorZ: WOOD_SHOP.door, name: '진숲 목공소', fade: 4.0 });
    obsCirc(WOOD_SHOP.s + 2.0, WOOD_SHOP.t + WOOD_SHOP.hd + 0.65, 0.45);
  }
  // ---------- 나무 마당: 통나무 더미, 널빤지, 톱질 받침, 대패밥 ----------
  {
    const lp = logPile(); lp.position.set(48.4, 0, -5.3); lp.rotation.y = Math.PI / 2; deco.add(lp);
    obsBox(48.4, -5.3, 1.45, 1.4);
    const ps = plankStack(); ps.position.set(51.9, 0, -5.9); deco.add(ps);
    obsBox(51.9, -5.9, 1.15, 0.5);
    const sh = sawhorse(); sh.position.set(51.9, 0, -4.1); deco.add(sh);
    obsBox(51.9, -4.1, 0.8, 0.3);
    for (let k = 0; k < 18; k++) deco.add(box(0.12, 0.02, 0.05, toon('#F2D9A8'), 50.6 + ((k * 37) % 30) / 10, 0.035, -3.6 - ((k * 53) % 9) / 10));
    if (v.postSign) { const ps2 = v.postSign('나무 마당', 1.5); ps2.position.set(46.4, 0, -3.0); ps2.rotation.y = 0; deco.add(ps2); obsCirc(46.4, -3.0, 0.12); }
  }
  // ---------- 진숲 전력 관리소 (배터리 판이 앞에 있다) ----------
  let batteryC = null, batteryT = null;
  {
    const g = new THREE.Group();
    const wall = toon('#F4F1EA'), roof = toon('#3D7DDB'), trim = toon('#2F5E9E');
    const W = POWER_HOUSE.hw * 2, D = POWER_HOUSE.hd * 2;
    if (hasPack('town')) {
      // 하얀 회벽에 파란 평지붕 (지붕 위 번개 표시는 그대로)
      g.add(townHouse({ W: 2, D: 2, cw: W / 2, cd: D / 2, roof: 'low', ridge: 'x', roofH: 0.55, eave: 0.25, variant: palette({ plaster: '#F6F3EC', timber: '#4F7FC9', roofLow: '#3D7DDB' }), floors: [
        { h: 2.2, front: ['wall-door', 'wall-window-glass'], back: ['wall', 'wall-window-small'], left: ['wall-window-small', 'wall'], right: ['wall', 'wall-window-small'] },
      ] }));
    } else {
      g.add(box(W, 2.2, D, wall, 0, 1.1, 0));
      g.add(box(W + 0.3, 0.2, D + 0.3, roof, 0, 2.3, 0));
      g.add(box(W + 0.34, 0.08, D + 0.34, trim, 0, 2.43, 0));
      g.add(box(0.95, 1.7, 0.06, trim, -0.75, 0.85, D / 2 + 0.01));
      g.add(ball(0.045, toon('#F2C94C'), -0.42, 0.85, D / 2 + 0.06, 6));
      g.add(v.windowMesh(0.7, 0.55, 0.85, 1.45, D / 2 + 0.01));
    }
    // 지붕 위 번개 표시와 안테나
    const bolt = new THREE.Shape(); bolt.moveTo(0.05, 0.5); bolt.lineTo(-0.2, 0); bolt.lineTo(0, 0); bolt.lineTo(-0.08, -0.45); bolt.lineTo(0.22, 0.08); bolt.lineTo(0.02, 0.08); bolt.lineTo(0.05, 0.5);
    const bm = mk(new THREE.ExtrudeGeometry(bolt, { depth: 0.06, bevelEnabled: false }), toon('#F2C94C'), 0.5, 2.95, -0.03);
    g.add(bm);
    g.add(box(0.12, 0.5, 0.12, trim, 0.5, 2.62, 0));
    g.add(cyl(0.02, 0.02, 0.9, toon('#9AA3AD'), -1.0, 2.9, -0.5, 6));
    if (signMesh) {
      const sg = signMesh('진숲 전력', 2.0, { bg: '#FFFDF7', fg: '#1F4F8E', border: '#3D7DDB' });
      sg.position.set(0, 2.05, D / 2 + 0.06);
      g.add(sg);
    }
    // 배터리 판 (문 옆): 충전된 만큼, 오늘 만든 전기
    const bt = canvasTex(256, 200, () => {});
    batteryC = bt.c; batteryT = bt.t;
    const board = new THREE.Group();
    board.add(box(0.08, 1.2, 0.08, toon('#6B6F78'), -0.45, 0.6, 0), box(0.08, 1.2, 0.08, toon('#6B6F78'), 0.45, 0.6, 0));
    board.add(box(1.04, 0.84, 0.06, toon('#2F3640'), 0, 1.4, 0));
    const face = mk(new THREE.PlaneGeometry(0.96, 0.75), new THREE.MeshBasicMaterial({ map: batteryT }), 0, 1.4, 0.035);
    face.castShadow = false;
    board.add(face);
    board.position.set(W / 2 + 0.75, 0, D / 2 + 0.25);
    g.add(board);
    const w = wkW(POWER_HOUSE.s, POWER_HOUSE.t);
    v.placeBuilding('co_power', g, { x: w.x, z: w.z, rot: WK_ROT + Math.PI, hw: POWER_HOUSE.hw, hd: POWER_HOUSE.hd, doorZ: POWER_HOUSE.door, name: '진숲 전력 관리소', fade: 3.4 });
    obsCirc(POWER_HOUSE.s - POWER_HOUSE.hw - 0.75, POWER_HOUSE.t - POWER_HOUSE.hd - 0.25, 0.55);
  }
  function drawBattery(bat = 100, cap = 200, today = null) {
    if (!batteryC) return;
    const ctx = batteryC.getContext('2d'), W = 256, H = 200, k = Math.max(0, Math.min(1, bat / cap));
    ctx.fillStyle = '#18202A'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#9FD8F0'; ctx.font = `28px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('배터리', W / 2, 36);
    ctx.strokeStyle = '#E9EEF3'; ctx.lineWidth = 6; ctx.strokeRect(30, 54, 180, 70); ctx.fillStyle = '#E9EEF3'; ctx.fillRect(212, 74, 14, 30);
    ctx.fillStyle = k > 0.5 ? '#6BCB77' : k > 0.2 ? '#F2C94C' : '#E8714F'; ctx.fillRect(38, 62, 164 * k, 54);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `34px ${FONT}`; ctx.fillText(`${Math.round(bat)}칸`, W / 2, 101);
    ctx.font = `24px ${FONT}`; ctx.fillStyle = '#C9D6E2';
    ctx.fillText(today ? `오늘 ☀️${Math.round(today.solar)} 🌬️${Math.round(today.wind)}` : '전기를 모아요', W / 2, 168);
    batteryT.needsUpdate = true;
  }
  drawBattery();
  // ---------- 태양광 판 여섯 장 ----------
  const panels = new Map();
  for (const p of PANELS) {
    const sp = solarPanel();
    sp.g.position.set(p.s, 0, p.t);
    sp.g.rotation.y = 0; // 판 앞(-z)이 일터 -t(큰길 쪽)를 본다
    root.add(sp.g);
    obsBox(p.s, p.t, PANEL.w / 2 + 0.05, PANEL.d / 2 - 0.05);
    panels.set(p.id, sp);
  }
  mergeStatic(deco);
  // 판에서 관리소로 가는 전깃줄 기둥 (낮은 나무 기둥 셋)
  {
    const pg = new THREE.Group();
    for (const [s, t] of [[51.1, 6.3], [51.1, 3.4]]) { pg.add(cyl(0.07, 0.08, 1.6, toon('#8B5E3C'), s, 0.8, t, 6)); pg.add(box(0.5, 0.06, 0.06, toon('#6B4429'), s, 1.5, t)); }
    const wire = cyl(0.015, 0.015, 2.9, toon('#3B3B42'), 51.1, 1.55, 4.85, 4); wire.rotation.x = Math.PI / 2; pg.add(wire);
    mergeStatic(pg);
    root.add(pg);
    obsCirc(51.1, 6.3, 0.12, true); obsCirc(51.1, 3.4, 0.12, true);
  }
  // ---------- 풍력 발전기 세 대 (바닷가 모래밭) ----------
  const turbines = new Map();
  for (const tb of TURBINES) {
    const T = turbine();
    T.g.position.set(tb.s, 0, tb.t);
    T.g.rotation.y = 0; // 날개가 -t(마을 쪽)를 본다
    root.add(T.g);
    T.rotor.rotation.z = (tb.s * 1.7) % (Math.PI * 2);
    turbines.set(tb.id, { ...T, speed: 0, stopped: false });
  }

  // ---------- 큰길 벤치 (벤치 목록 맨 뒤에 잇는다: 예전 벤치 번호가 그대로 남게) ----------
  const benchOf = new Map(); // spot → 벤치 번호
  for (const b of AV_BENCHES) {
    benchOf.set(b.spot, v.benches.length);
    v.addBench(b.x, b.z, b.ry);
  }
  for (const o of OLD_BENCHES) benchOf.set(o.spot, o.i);

  // ---------- 고장 표시와 일하는 문 ----------
  const markers = new Map(); // spot → { g, door, kind }
  function spotPlace(spot) {
    const info = spotInfo(spot);
    if (info.bench) {
      const i = benchOf.get(spot), b = v.benches[i];
      if (!b) return null;
      const fx = Math.sin(b.ry), fz = Math.cos(b.ry), sx = Math.cos(b.ry), sz = -Math.sin(b.ry);
      return { name: info.name, mark: { x: b.x + sx * 1.25 + fx * 0.25, z: b.z + sz * 1.25 + fz * 0.25 }, tag: { x: b.x, z: b.z, y: 1.75 }, door: { x: b.x + fx * 1.0, z: b.z + fz * 1.0 }, bench: i };
    }
    if (info.panel || info.turbine) return null; // 판과 발전기는 따로 그린다
    if (info.house || !Number.isFinite(info.x) || !info.door) return null; // 수출 가구·빵 상자는 건물 안에서 한다 (표시 없음)
    return { name: info.name, mark: { x: info.x, z: info.z }, tag: { x: info.x, z: info.z, y: 1.5 }, door: info.door };
  }
  function addMarker(job) {
    const spot = job.spot, info = spotInfo(spot);
    const m = { kind: job.kind, job: job.id, g: new THREE.Group(), door: null };
    if (info.panel) {
      const sp = panels.get(spot), p = PANELS.find((q) => q.id === spot);
      const t = tagSprite(job.kind);
      const c = wkW(p.s, p.t);
      t.position.set(c.x, 2.1, c.z);
      m.g.add(t);
      m.door = { id: 'job_' + spot, name: `${info.name} · ${KIND[job.kind].tag}`, pos: new THREE.Vector3(info.door.x, 0, info.door.z), group: sp.g };
      sp.g.userData.pick = { type: 'building', id: 'job_' + spot };
      v.pickRoots.push(sp.g);
      m.pickRoot = sp.g;
    } else if (info.turbine) {
      const T = turbines.get(spot), tb = TURBINES.find((q) => q.id === spot), c = wkW(tb.s, tb.t);
      const t = tagSprite('inspect');
      t.scale.set(2.4, 1.05, 1);
      t.position.set(c.x, TOWER_H + 2.6, c.z);
      m.g.add(t);
      if (T) T.stopped = true;
    } else {
      const P = spotPlace(spot);
      if (!P) return null;
      const cn = cone(); cn.position.set(P.mark.x, 0, P.mark.z); m.g.add(cn);
      const lp = loosePlank(); lp.position.set(P.mark.x + 0.35, 0, P.mark.z - 0.45); m.g.add(lp);
      const t = tagSprite('repair'); t.position.set(P.tag.x, P.tag.y, P.tag.z); m.g.add(t);
      m.door = { id: 'job_' + spot, name: `${P.name} · 고장`, pos: new THREE.Vector3(P.door.x, 0, P.door.z), group: m.g };
      m.g.userData.pick = { type: 'building', id: 'job_' + spot };
      m.pickRoot = m.g;
      v.pickRoots.push(m.g);
      if (P.bench != null) { v.brokenBench = v.brokenBench || new Map(); v.brokenBench.set(P.bench, spot); }
    }
    m.tag = m.g.children.find((o) => o.isSprite);
    if (m.tag) m.tagY = m.tag.position.y;
    scene.add(m.g);
    if (m.door) v.doors.push(m.door);
    return m;
  }
  function removeMarker(spot, m) {
    scene.remove(m.g);
    if (m.door) { const i = v.doors.indexOf(m.door); if (i >= 0) v.doors.splice(i, 1); if (v.nearDoor === m.door) { v.nearDoor = null; if (v.on && v.on.onNearDoor) v.on.onNearDoor(null); } }
    if (m.pickRoot) { const i = v.pickRoots.indexOf(m.pickRoot); if (i >= 0) v.pickRoots.splice(i, 1); if (m.pickRoot !== m.g) delete m.pickRoot.userData.pick; }
    if (v.brokenBench) for (const [i, s] of v.brokenBench) if (s === spot) v.brokenBench.delete(i);
    const T = turbines.get(spot);
    if (T) T.stopped = false;
  }
  let lastData = null;
  function update(data) {
    lastData = data;
    const jobs = ((data && data.jobs) || []).filter((j) => !isFirmSpot(j.spot) && !isOilSpot(j.spot)); // 새 회사 셋의 일은 firmsisle.js가 그린다
    const open = new Map(jobs.map((j) => [j.spot, j]));
    for (const [spot, m] of markers) {
      const j = open.get(spot);
      if (!j || j.kind !== m.kind) { removeMarker(spot, m); markers.delete(spot); }
    }
    for (const [spot, j] of open) {
      if (markers.has(spot)) { markers.get(spot).job = j.id; continue; }
      const m = addMarker(j);
      if (m) markers.set(spot, m);
    }
    for (const [id, sp] of panels) {
      const j = open.get(id);
      sp.dust.visible = !!j && j.kind === 'clean';
      sp.snow.visible = !!j && j.kind === 'snow';
    }
    const p = (data && data.power) || {};
    drawBattery(p.battery != null ? p.battery : 100, (data && data.conf && data.conf.battery) || 200, p.today || null);
  }
  // 지금 바람 (초속 m): 서버가 받은 대구 시간별 날씨(3시간 안), 없으면 마을 날씨
  function windNow() {
    const w = lastData && lastData.weather;
    if (w && Number.isFinite(w.wind) && Date.now() - w.hour < 3 * 3600000) return { wind: w.wind, gust: Number.isFinite(w.gust) ? w.gust : w.wind };
    const k = v.wx && Number.isFinite(v.wx.wind) ? v.wx.wind : 0;
    return { wind: k, gust: k };
  }
  // 날개 도는 빠르기 (서버의 풍력 셈과 같은 모양: 초속 1.5m부터 돌기 시작해 7.5m에서 가장 세다)
  function spinOf(id) {
    const T = turbines.get(id);
    if (!T || T.stopped) return 0;
    const { wind, gust } = windNow();
    if (gust >= 20) return 0;
    const k = Math.max(0, Math.min(1, (wind - 1.5) / 6));
    return k > 0 ? 0.6 + 2.4 * k : 0;
  }
  v.tickers = v.tickers || [];
  let blink = 0;
  v.tickers.push((dt) => {
    const d = Math.min(dt || 0.016, 0.1);
    blink += d;
    for (const [id, T] of turbines) {
      const target = spinOf(id);
      T.speed += (target - T.speed) * Math.min(1, d * 0.6);
      T.rotor.rotation.z += T.speed * d;
      T.light.material.color.set(Math.sin(blink * 3) > 0 ? '#E8423A' : '#5A1A18');
    }
    for (const m of markers.values()) if (m.tag) m.tag.position.y = m.tagY + Math.sin(blink * 2.2) * 0.08;
  });

  return {
    update,
    spinOf,
    windNow,
    benchSpot: (i) => (v.brokenBench ? v.brokenBench.get(i) : null),
    doorOf: (spot) => (markers.get(spot) || {}).door || null,
    hasMarker: (spot) => markers.has(spot),
  };
}
