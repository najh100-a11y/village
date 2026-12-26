// 진숲 어린이 마을 — '별빛 마당' 3D: 전기 기술자가 만든 불빛 장식이 이름표와 함께 선다 (2026-12-27)
// set(works)로 서버가 준 장식을 그린다. 낮에는 은은하게, 밤에는 환하게 빛난다(v.glowLevel). cheer(id)는 불빛이 잠깐 빠르게 춤추게 한다.
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';
import { mergeStatic, mergeGeos } from './merge.js';
import { LIGHT_YARD, lightSpot, lightDoor } from './works-data.js';
import { LIGHTS, PALETTES, lightLook, bulbsOf, phaseOf } from './lights-data.js';

const mk = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), toon(c), x, y, z);
const K = 0.0215, BASE = 1.6; // 무늬 한 칸 크기, 가운데 높이

let haloTex = null; // 밤에 번지는 빛
function halo() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (haloTex = new THREE.CanvasTexture(c));
}
export function createLightYard(v, { signMesh } = {}) {
  const root = new THREE.Group(), D = lightDoor();
  root.userData.pick = { type: 'building', id: 'light_yard' }; v.scene.add(root); v.pickRoots.push(root);
  v.doors.push({ id: 'light_yard', name: '별빛 마당', pos: new THREE.Vector3(D.x, 0, D.z), group: root });
  { // 푯말과 빈자리마다 작은 받침
    const g = new THREE.Group(), p = LIGHT_YARD.sign;
    g.add(box(0.1, 1.3, 0.1, '#5B6470', p.x, 0.65, p.z));
    if (signMesh) { const s = signMesh('별빛 마당', 1.6, { bg: '#2E3560', fg: '#FFE9A8', border: '#E8B93C' }); s.position.set(p.x, 1.35, p.z + 0.07); g.add(s); }
    for (let i = 0; i < LIGHT_YARD.n; i++) { const q = lightSpot(i); g.add(mk(new THREE.CylinderGeometry(0.3, 0.36, 0.14, 12), toon('#8A939E'), q.x, 0.07, q.z)); v.addObstacleCircle(q.x, q.z, 0.34); }
    mergeStatic(g); root.add(g); v.addObstacleCircle(p.x, p.z, 0.12);
  }
  const made = new Map(); // id → { g, mats[셋], halos[셋], b, joy }
  function drop(id) { const m = made.get(id); if (!m) return; root.remove(m.g); m.g.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); if (o.userData.own) o.material.dispose(); if (o.userData.signMat) { if (o.userData.signMat.map) o.userData.signMat.map.dispose(); o.userData.signMat.dispose(); } } }); made.delete(id); }
  function build(w) {
    const g = new THREE.Group(), q = lightSpot(w.spot), [a, b] = lightLook(w.look), cols = PALETTES[a][1].map((c) => new THREE.Color(c)), y0 = BASE + q.up;
    const frame = new THREE.Group(); frame.add(box(0.07, y0 - 0.3, 0.07, '#5B6470', 0, (y0 - 0.3) / 2, -0.03));
    for (const s of LIGHTS[w.item].strokes) for (let i = 1; i < s.length; i++) { // 전구를 매단 철사 틀
      const [x1, y1] = s[i - 1], [x2, y2] = s[i], L = Math.hypot(x2 - x1, y2 - y1) * K; if (L < 0.01) continue;
      const o = box(L, 0.022, 0.022, '#6B7480', ((x1 + x2) / 2) * K, y0 + ((y1 + y2) / 2) * K, 0); o.rotation.z = Math.atan2(y2 - y1, x2 - x1); o.castShadow = false; frame.add(o);
    }
    mergeStatic(frame); g.add(frame);
    const list = bulbsOf(w.item), parts = b === 1 ? 2 : b === 2 ? 3 : 1, mats = [], halos = [];
    for (let k = 0; k < parts; k++) {
      const mine = list.filter((p) => phaseOf(p[2], cols.length, parts) === k), items = [], pos = [], col = [];
      for (const [x, y, i] of mine) {
        const c = cols[i % cols.length], geo = new THREE.IcosahedronGeometry(0.06, 1); items.push({ geo, m: new THREE.Matrix4().makeTranslation(x * K, y0 + y * K, 0.03) });
        pos.push(x * K, y0 + y * K, 0.06); col.push(c.r, c.g, c.b);
      }
      const geo = mergeGeos(items), per = geo.attributes.position.count / mine.length, vc = new Float32Array(geo.attributes.position.count * 3);
      mine.forEach(([, , i], j) => { const c = cols[i % cols.length]; for (let t = 0; t < per; t++) vc.set([c.r, c.g, c.b], (j * per + t) * 3); });
      geo.setAttribute('color', new THREE.BufferAttribute(vc, 3)); items.forEach((t) => t.geo.dispose());
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.own = true; g.add(m); mats.push(m.material);
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const pt = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.62, map: halo(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); pt.userData.own = true; g.add(pt); halos.push(pt);
    }
    if (signMesh) { const s = signMesh(w.by || '친구', 0.72, { bg: '#2E3560', fg: '#FFE9A8', border: '#E8B93C' }); s.position.set(0, 0.32, 0.36); s.rotation.x = -0.25; g.add(s); }
    g.position.set(q.x, 0, q.z);
    return { g, mats, halos, b, joy: 0 };
  }
  function set(list) {
    const now = new Map((list || []).filter((w) => w.spot >= 0 && w.spot < LIGHT_YARD.n && LIGHTS[w.item]).map((w) => [w.id, w]));
    for (const id of [...made.keys()]) if (!now.has(id)) drop(id);
    for (const w of now.values()) if (!made.has(w.id)) { const m = build(w); root.add(m.g); made.set(w.id, m); }
  }
  function cheer(id) { const m = made.get(id); if (m) m.joy = 3; }
  v.tickers = v.tickers || [];
  let T = 0;
  v.tickers.push((dt) => {
    if (!made.size) return;
    const d = Math.min(dt || 0.016, 0.1), G = v.glowLevel || 0; T += d;
    for (const m of made.values()) {
      if (m.joy > 0) m.joy -= d;
      const n = m.mats.length, step = Math.floor(T * (m.joy > 0 ? 7 : m.b === 2 ? 2.6 : 1.3));
      m.mats.forEach((mt, k) => {
        const on = n === 1 ? (m.joy > 0 ? step % 2 : 1) : n === 2 ? step % 2 === k : step % 3 === k; // 깜빡일 때도 꺼진 전구가 어렴풋이 보인다
        mt.color.setScalar(on ? 0.82 + 0.18 * G : 0.34); m.halos[k].material.opacity = on ? 0.2 + 0.6 * G : 0; m.halos[k].visible = on ? true : false;
      });
    }
  });
  return { set, cheer, root };
}
