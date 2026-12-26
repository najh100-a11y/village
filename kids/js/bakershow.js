// 진숲 어린이 마을 — 빵집 옆 '오늘의 빵' 진열대 3D (2026-12-27)
// 제빵사가 구운 빵을 판마다 한 줄씩, 남은 수만큼 놓는다. 케이크는 고른 크림 색과 올린 것 그대로이고, 팔린 만큼 조각이 빠진다.
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';
import { BREAD_STAND } from './food-data.js';
import { BREADS, CREAMS, TOPS, RAINBOW, splitDeco } from './baker-data.js';
import { hasPack, put as putModel } from './models.js';

const mk = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), toon(c), x, y, z);
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mk(new THREE.SphereGeometry(r, 12, 9), toon(c), x, y, z); o.scale.set(sx, sy, sz); return o; };
const cyl = (rt, rb, hh, c, x, y, z, seg = 14, a0 = 0, a1 = Math.PI * 2) => mk(new THREE.CylinderGeometry(rt, rb, hh, seg, 1, false, a0, a1), toon(c), x, y, z);
const CRUST = '#D3934A', DARK = '#A8682B';

function topping(t, s = 1) {
  const g = new THREE.Group(), c = TOPS[t][2];
  if (t === 'berry') { const b = mk(new THREE.ConeGeometry(0.03 * s, 0.06 * s, 8), toon(c), 0, 0.03 * s, 0); g.add(b, cyl(0.02 * s, 0.024 * s, 0.01 * s, '#4FA35A', 0, 0.004 * s, 0, 6)); } else if (t === 'cherry') { g.add(ball(0.03 * s, c, 0, 0.028 * s, 0)); const st = cyl(0.004 * s, 0.004 * s, 0.05 * s, '#5C7A33', 0.008 * s, 0.075 * s, 0, 5); st.rotation.z = -0.4; g.add(st); } else if (t === 'cookie') { const k = cyl(0.036 * s, 0.036 * s, 0.014 * s, c, 0, 0.034 * s, 0, 10); k.rotation.x = Math.PI / 2 - 0.35; g.add(k); } else { const k = mk(new THREE.OctahedronGeometry(0.034 * s, 0), toon(c), 0, 0.034 * s, 0); g.add(k); }
  return g;
}
// 빵 하나 (케이크 조각은 cake에서)
function piece(id, deco, i) {
  const g = new THREE.Group();
  if (id === 'redbean') { g.add(ball(0.1, CRUST, 0, 0.055, 0, 1, 0.6, 1)); for (let k = 0; k < 4; k++) g.add(ball(0.009, '#2E2622', Math.cos(k * 1.6) * 0.022, 0.114, Math.sin(k * 1.6) * 0.022)); } else if (id === 'cream') { const b = ball(0.1, CRUST, 0, 0.05, 0, 1.15, 0.62, 0.8); g.add(b, ball(0.09, '#F3C94B', 0, 0.036, 0.022, 1.15, 0.26, 0.8)); for (const x of [-0.05, 0, 0.05]) g.add(box(0.008, 0.012, 0.06, DARK, x, 0.108 - Math.abs(x) * 0.25, 0.012)); } else if (id === 'cupcake') {
    const [c, t] = splitDeco(deco), f = CREAMS[c][1];
    g.add(cyl(0.066, 0.048, 0.08, '#F2A65A', 0, 0.04, 0), ball(0.066, f, 0, 0.09, 0, 1, 0.5, 1), ball(0.046, f, 0, 0.118, 0, 1, 0.55, 1));
    const p = topping(t, 1.1); p.position.y = 0.138; g.add(p);
  } else if (id === 'cinnamon') { g.add(cyl(0.09, 0.094, 0.07, CRUST, 0, 0.035, 0, 16)); for (const [r, y] of [[0.07, 0.072], [0.044, 0.074], [0.018, 0.076]]) { const t = mk(new THREE.TorusGeometry(r, 0.008, 5, 18), toon('#8E4F28'), 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t); } g.add(box(0.12, 0.008, 0.016, '#FFFDF7', 0, 0.08, 0.02)); } else if (id === 'croissant') {
    if (hasPack('food')) putModel(g, 'food', 'croissant', 0, 0, 0, 0, 0.5);
    else for (let k = -2; k <= 2; k++) g.add(ball(0.045 - Math.abs(k) * 0.007, CRUST, k * 0.045, 0.04, Math.abs(k) * 0.02));
  } else { // 곰돌이 빵
    g.add(ball(0.09, '#C98743', 0, 0.075, 0, 1.08, 0.85, 0.75));
    for (const s of [-1, 1]) g.add(ball(0.032, '#C98743', s * 0.068, 0.138, 0), ball(0.017, '#F3D3A6', s * 0.068, 0.138, 0.022), ball(0.011, '#3A2418', s * 0.034, 0.092, 0.062));
    g.add(ball(0.036, '#F8E6C6', 0, 0.058, 0.055, 1.1, 0.75, 0.7), ball(0.012, '#3A2418', 0, 0.07, 0.083));
  }
  g.rotation.y = (i % 3) * 0.25 - 0.25;
  return g;
}
// 둥근 케이크와 파이: 여섯 조각 가운데 남은 조각만
function wedges(id, deco, left) {
  const g = new THREE.Group(), n = 6, A = (Math.PI * 2) / n, R = 0.23;
  g.add(cyl(0.28, 0.26, 0.02, '#EEF2F5', 0, 0.01, 0, 22));
  const [c, t] = splitDeco(deco), f = CREAMS[c][1], H = id === 'rainbow' ? 0.24 : id === 'applepie' ? 0.07 : 0.15;
  for (let i = 0; i < left; i++) {
    const a = i * A + 0.03, w = A - 0.06, mid = a + w / 2;
    if (id === 'applepie') {
      g.add(cyl(R, R - 0.03, H, CRUST, 0, 0.02 + H / 2, 0, 6, a, w), cyl(R - 0.03, R - 0.03, 0.012, '#E9B24E', 0, 0.026 + H, 0, 6, a, w));
      for (const k of [0.1, 0.17]) { const b = box(0.02 + k * 0.7, 0.012, 0.022, CRUST, Math.sin(mid) * k, 0.036 + H, Math.cos(mid) * k); b.rotation.y = mid; g.add(b); }
      const s = box(0.02, 0.012, R - 0.03, CRUST, Math.sin(mid) * R * 0.46, 0.04 + H, Math.cos(mid) * R * 0.46); s.rotation.y = mid; g.add(s);
      continue;
    }
    // 자른 면이 보이게 속을 조금 넓게 두고, 겉에 크림을 두른다
    const L = id === 'rainbow' ? RAINBOW : ['#F2D79B', '#FFFDF7', '#F2D79B'], lh = (H - 0.02) / L.length;
    L.forEach((col, k) => g.add(cyl(R - 0.014, R - 0.014, lh, col, 0, 0.02 + lh * (L.length - k - 0.5), 0, 6, a - 0.012, w + 0.024)));
    const side = mk(new THREE.CylinderGeometry(R, R, H - 0.004, 6, 1, true, a, w), toon(f), 0, 0.02 + H / 2, 0);
    g.add(side, cyl(R, R, 0.022, f, 0, 0.02 + H, 0, 6, a, w));
    const p = topping(t, 1.25); p.position.set(Math.sin(mid) * R * 0.68, 0.03 + H, Math.cos(mid) * R * 0.68); g.add(p);
  }
  return g;
}
const ROUND = ['cake', 'applepie', 'rainbow'];

export function createBreadShow(v, { signMesh } = {}) {
  const S = BREAD_STAND, stand = new THREE.Group(), sin = Math.sin(S.rot), cos = Math.cos(S.rot);
  stand.position.set(S.x, 0, S.z); stand.rotation.y = S.rot; stand.scale.setScalar(S.s);
  stand.userData.pick = { type: 'building', id: 'bread_stand' };
  v.scene.add(stand); v.pickRoots.push(stand);
  v.addObstacleBox(S.x, S.z, 0.85 * S.s, 0.36 * S.s, S.rot);
  v.doors.push({ id: 'bread_stand', name: '오늘의 빵', pos: new THREE.Vector3(S.x + sin * 1.25, 0, S.z + cos * 1.25), group: stand });
  let things = null, key = '';
  function frame() { // 늘 서 있는 틀: 나무 상, 줄무늬 차양, 간판
    const g = new THREE.Group(), W = 1.7;
    g.add(box(W, 0.07, 0.72, '#C98E57', 0, 0.74, 0), box(W - 0.1, 0.62, 0.6, '#F7E9CF', 0, 0.4, 0), box(W, 0.1, 0.66, '#A9713F', 0, 0.05, 0));
    for (const x of [-0.55, 0, 0.55]) g.add(box(0.05, 0.62, 0.62, '#C98E57', x + (x < 0 ? -0.24 : x > 0 ? 0.24 : 0), 0.4, 0));
    for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) g.add(box(0.06, 1.05, 0.06, '#A9713F', x, 1.28, -0.28));
    for (let i = 0; i < 8; i++) { const a = box(W / 8, 0.035, 0.8, i % 2 ? '#FFFDF7' : '#E88B6A', -W / 2 + (i + 0.5) * (W / 8), 1.78, 0.02); a.rotation.x = 0.24; g.add(a); }
    if (signMesh) { const s = signMesh('오늘의 빵', 1.15, { bg: '#FFFDF7', fg: '#7A3E1F', border: '#E88B6A' }); s.position.set(0, 0.42, 0.33); s.scale.set(1, 1, 0.5); g.add(s); }
    return g;
  }
  stand.add(frame());
  function clear() {
    if (!things) return;
    stand.remove(things);
    things.traverse((o) => { if (o.isMesh && !(o.userData && o.userData.shared)) { o.geometry.dispose(); if (o.userData.signMat) { if (o.userData.signMat.map) o.userData.signMat.map.dispose(); o.userData.signMat.dispose(); } } });
    things = null;
  }
  // list: [{ bread, deco, by, left }]. 새로 구운 판부터 셋까지 놓는다
  function set(list) {
    const show = (list || []).filter((t) => t.left > 0 && BREADS[t.bread]).slice(0, 3), k = show.map((t) => `${t.id}:${t.left}`).join(',');
    if (k === key && things) return;
    key = k; clear();
    things = new THREE.Group();
    const n = show.length, w = n ? 1.62 / n : 0;
    show.forEach((t, i) => {
      const g = new THREE.Group(), cw = Math.min(w, 0.8);
      g.position.set((i - (n - 1) / 2) * w, 0.775, 0);
      if (ROUND.includes(t.bread)) { const c = wedges(t.bread, t.deco, t.left); c.position.z = 0.03; c.rotation.y = 0.35; c.scale.setScalar(n > 2 ? 0.95 : 1.1); g.add(c); } else {
        g.add(box(Math.min(cw - 0.04, 0.62), 0.018, 0.5, '#8E9BA5', 0, 0.01, 0));
        for (let j = 0; j < t.left; j++) { const p = piece(t.bread, t.deco, j); p.position.set(((j % 3) - 1) * Math.min(0.2, (cw - 0.1) / 3), 0.02, j < 3 ? 0.12 : -0.12); p.scale.setScalar(n > 2 ? 0.85 : 1); g.add(p); }
      }
      if (signMesh) { // 이름표: 빵 이름과 구운 아이
        const s = signMesh(BREADS[t.bread].name, Math.min(w - 0.06, 0.66), { bg: '#FFF8E6', fg: '#6B3A1F', border: '#C98A4B', sub: `${t.by || '친구'} 제빵사` });
        s.position.set(0, 0.5, -0.24); s.scale.set(1, 1, 0.4); g.add(s);
      }
      things.add(g);
    });
    stand.add(things);
  }
  set([]);
  return { set, root: stand };
}
