// 진숲 어린이 마을 — '무늬 길' 3D: 길 닦는 사람이 깐 길이 이름표와 함께 놓인다 (2026-12-27)
// set(works)로 서버가 준 길을 그린다. 길은 자리(spot 0~7)를 지키고, 부딪는 물건을 두지 않아 누구나 밟고 지나간다. cheer(id)는 돌이 통통 튀게 한다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic } from './merge.js';
import { ROAD9, roadSpot, roadDoor } from './firms-data.js';
import { PATHS9, STONES, isLook, drawTile } from './path-data.js';

const mk = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), toon(c), x, y, z); o.castShadow = true; return o; };
const flat = (w, d, c, x, y, z, k) => { const o = mk(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ color: c, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k }), x, y, z); o.rotation.x = -Math.PI / 2; return o; };

export function createPathYard(v, { signMesh } = {}) {
  const P = ROAD9, S = P.s, root = new THREE.Group(), D = roadDoor();
  root.userData.pick = { type: 'building', id: 'pattern_road' }; v.scene.add(root); v.pickRoots.push(root);
  v.doors.push({ id: 'pattern_road', name: '무늬 길', pos: new THREE.Vector3(D.x, 0, D.z), group: root });
  { // 흙바닥, 칸마다 돌 테두리와 고른 모래, 푯말
    const g = new THREE.Group(); g.add(flat(P.gx * 4 + 0.35, P.gz * 2 + 0.25, '#CBB588', P.x, 0.02, P.z + 0.05, 2));
    for (let i = 0; i < P.n; i++) {
      const q = roadSpot(i); g.add(flat(S, S, '#E9D6A6', q.x, 0.03, q.z, 4));
      for (const s of [-1, 1]) g.add(box(S + 0.14, 0.07, 0.07, '#B9AFA2', q.x, 0.035, q.z + s * (S / 2 + 0.035)), box(0.07, 0.07, S, '#B9AFA2', q.x + s * (S / 2 + 0.035), 0.035, q.z));
    }
    const sx = P.x - P.gx * 2 - 0.3, sz = P.z + 1.75; g.add(box(0.1, 1.1, 0.1, '#6B4429', sx, 0.55, sz));
    if (signMesh) { const s = signMesh('무늬 길', 1.25, { bg: '#FFF0DF', fg: '#8A4310', border: '#EE8A3C' }); s.position.set(sx, 1.15, sz + 0.07); g.add(s); }
    mergeStatic(g); root.add(g); v.addObstacleCircle(sx, sz, 0.12);
  }
  const made = new Map(); // id → { g, tile, glow, bits, joy }
  function drop(id) { const m = made.get(id); if (!m) return; root.remove(m.g); m.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.userData.signMat) { if (o.userData.signMat.map) o.userData.signMat.map.dispose(); o.userData.signMat.dispose(); } } }); made.delete(id); }
  function build(w) {
    const g = new THREE.Group(), q = roadSpot(w.spot), c = document.createElement('canvas'); c.width = c.height = 256; drawTile(c.getContext('2d'), w.item, w.look, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const tile = mk(new THREE.PlaneGeometry(S, S), new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), 0, 0.045, 0); tile.rotation.x = -Math.PI / 2; tile.userData.own = true; g.add(tile);
    const look = isLook(w.look) ? w.look : PATHS9[w.item].look, bits = Array.from({ length: 8 }, (_, i) => { const b = mk(new THREE.BoxGeometry(0.13, 0.06, 0.13), toon(STONES[+look[i * 2]][1]), 0, 0, 0); b.visible = false; g.add(b); return b; });
    if (signMesh) { const s = signMesh(w.by || '친구', 0.86, { bg: '#FFF0DF', fg: '#8A4310', border: '#EE8A3C' }); s.position.set(0, 0.13, S / 2 + 0.2); s.rotation.x = -0.75; g.add(s); }
    g.position.set(q.x, 0, q.z);
    return { g, tile, bits, joy: 0 };
  }
  function set(list) {
    const now = new Map((list || []).filter((w) => w.spot >= 0 && w.spot < P.n && PATHS9[w.item]).map((w) => [w.id, w]));
    for (const id of [...made.keys()]) if (!now.has(id)) drop(id);
    for (const w of now.values()) if (!made.has(w.id)) { const m = build(w); root.add(m.g); made.set(w.id, m); }
  }
  function cheer(id) { const m = made.get(id); if (m) m.joy = 1.8; }
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    for (const m of made.values()) {
      if (m.joy <= 0) continue;
      m.joy -= Math.min(dt || 0.016, 0.1); const on = m.joy > 0, T = 1.8 - m.joy;
      m.tile.position.y = 0.045 + (on ? Math.abs(Math.sin(T * 7)) * 0.07 : 0); // 조각돌이 세 번 튀어 오른다
      m.bits.forEach((b, i) => { b.visible = on; const a = (i / 8) * Math.PI * 2, u = (T % 0.6) / 0.6; b.position.set(Math.cos(a) * (0.2 + u * 0.55), 0.1 + Math.sin(u * Math.PI) * (0.55 + (i % 3) * 0.14), Math.sin(a) * (0.2 + u * 0.55)); b.rotation.set(T * 5 + i, T * 4, 0); });
    }
  });
  return { set, cheer, root };
}
