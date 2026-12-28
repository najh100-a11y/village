// 진숲 어린이 마을 — 해수욕장 모래 마당 3D (2026-12-29). 자료와 규칙은 js/sand-data.js, 만드는 놀이는 js/sand.js
// 마당마다 나무판을 두른 모래 바닥을 짓고, 서버에서 받은 모래상(칸 높이와 놓은 것)을 그린다. 비탈 위라도 모래 바닥은 반듯하고,
// 바다 쪽 나무판이 더 길게 내려간다. 깊이 판 칸(-2단)에는 바닷물이 고여 보인다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { beachSlopeY, landF } from './isles.js';
import { SAND_PLOTS, SAND_RY, SAND_N, SAND_CELL, SAND_U, SAND_BASE, SAND_KINDS, flatSand, cellH } from './sand-data.js';

const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const W = SAND_N * SAND_CELL, HALF = W / 2;
const groundY = (x, z) => beachSlopeY(landF(x, z));
const SAND = new THREE.Color('#F0DCA8'), WET = new THREE.Color('#CDAE78'), HIGH = new THREE.Color('#F8E9C2');
const mk = (geo, c, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, toon(c)); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const MOLD = '#E3C68C', MOLD2 = '#D4B47A';

// 칸 하나에 놓는 것 (칸 가운데, 모래 위가 y 0. 앞이 +z)
function piece(k) {
  const g = new THREE.Group(), id = SAND_KINDS[k].id;
  if (id === 'tower') {
    g.add(mk(new THREE.CylinderGeometry(0.085, 0.11, 0.2, 14), MOLD, 0, 0.1, 0));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(mk(new THREE.BoxGeometry(0.04, 0.045, 0.04), MOLD2, Math.cos(a) * 0.07, 0.222, Math.sin(a) * 0.07)); }
  } else if (id === 'round') {
    g.add(mk(new THREE.CylinderGeometry(0.1, 0.105, 0.15, 16), MOLD, 0, 0.075, 0));
    g.add(mk(new THREE.SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MOLD2, 0, 0.15, 0));
  } else if (id === 'wall') {
    g.add(mk(new THREE.BoxGeometry(SAND_CELL, 0.13, 0.09), MOLD, 0, 0.065, 0));
    for (const x of [-0.09, 0, 0.09]) g.add(mk(new THREE.BoxGeometry(0.05, 0.045, 0.09), MOLD2, x, 0.152, 0));
  } else if (id === 'gate') {
    for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.075, 0.2, 0.1), MOLD, s * 0.095, 0.1, 0));
    g.add(mk(new THREE.BoxGeometry(SAND_CELL, 0.06, 0.1), MOLD2, 0, 0.23, 0));
    g.add(mk(new THREE.BoxGeometry(0.11, 0.15, 0.02), '#8A6A44', 0, 0.075, 0.045)); // 문
  } else if (id === 'peak') {
    g.add(mk(new THREE.ConeGeometry(0.11, 0.27, 14), MOLD, 0, 0.135, 0));
  } else if (id === 'turtle') {
    const shell = mk(new THREE.SphereGeometry(0.1, 14, 8), MOLD, 0, 0.02, 0); shell.scale.set(1, 0.55, 1.25); g.add(shell);
    g.add(mk(new THREE.SphereGeometry(0.04, 10, 8), MOLD2, 0, 0.03, 0.14));
    for (const [x, z] of [[-0.09, 0.07], [0.09, 0.07], [-0.08, -0.08], [0.08, -0.08]]) { const f = mk(new THREE.SphereGeometry(0.035, 8, 6), MOLD2, x, 0.01, z); f.scale.set(1.3, 0.4, 0.8); g.add(f); }
    for (const [x, z] of [[0, 0], [-0.045, 0.04], [0.045, 0.04], [-0.045, -0.04], [0.045, -0.04]]) { const d = mk(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 6), MOLD2, x, 0.072 - Math.hypot(x, z) * 0.25, z); g.add(d); }
  } else if (id === 'shell') {
    const s = mk(new THREE.ConeGeometry(0.06, 0.03, 9, 1, false, 0, Math.PI), '#F7B7A3', 0, 0.012, 0); s.rotation.x = -Math.PI / 2 + 0.2; s.scale.set(1, 1, 0.6); g.add(s);
    g.add(mk(new THREE.BoxGeometry(0.03, 0.012, 0.02), '#EE9E88', 0, 0.008, -0.03));
  } else if (id === 'conch') {
    const c = mk(new THREE.ConeGeometry(0.038, 0.12, 10), '#F1D3B3', 0, 0.035, 0); c.rotation.z = Math.PI / 2 - 0.2; g.add(c);
    g.add(mk(new THREE.SphereGeometry(0.03, 8, 6), '#F6B8A0', -0.05, 0.03, 0));
  } else if (id === 'star') {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, b = mk(new THREE.BoxGeometry(0.075, 0.02, 0.028), '#F08A5D', Math.cos(a) * 0.04, 0.012, Math.sin(a) * 0.04); b.rotation.y = -a; g.add(b); }
    g.add(mk(new THREE.CylinderGeometry(0.025, 0.025, 0.022, 10), '#F3A07A', 0, 0.013, 0));
  } else if (id === 'flag') {
    g.add(mk(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6), '#8B5E3C', 0, 0.17, 0));
    const f = mk(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, -0.04, 0), new THREE.Vector3(0, -0.08, 0)]), '#EF6461', 0.005, 0.34, 0);
    f.geometry.setIndex([0, 1, 2, 0, 2, 1]); f.geometry.computeVertexNormals(); g.add(f);
  } else if (id === 'pebble') {
    for (const [x, z, s, c] of [[-0.03, 0.01, 0.045, '#9AA0A6'], [0.035, -0.02, 0.035, '#B7BCC2'], [0.01, 0.045, 0.028, '#7F868D']]) { const p = mk(new THREE.SphereGeometry(s, 9, 7), c, x, s * 0.4, z); p.scale.y = 0.55; g.add(p); }
  } else if (id === 'weed') {
    for (const [x, rz, h] of [[-0.03, 0.3, 0.16], [0.0, -0.1, 0.2], [0.035, -0.35, 0.14]]) { const b = mk(new THREE.BoxGeometry(0.02, h, 0.008), '#3F8F5A', x + Math.sin(rz) * h / 2, Math.cos(rz) * h / 2, 0); b.rotation.z = -rz; g.add(b); }
  }
  return g;
}

// 마당 이름표 (친구 이름이 바뀔 때만 다시 그린다)
function nameTag(text) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,253,247,.94)'; x.beginPath(); x.roundRect(4, 4, 376, 76, 30); x.fill();
  x.lineWidth = 6; x.strokeStyle = '#E3B96A'; x.stroke();
  x.fillStyle = '#6B4429'; x.font = `38px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = text; while (x.measureText(s).width > 340 && s.length > 2) s = s.slice(0, -2) + '…';
  x.fillText(s, 192, 44);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  sp.scale.set(1.5, 0.375, 1);
  return sp;
}

export function buildSandPlots(v, { signMesh }) {
  const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  const sandMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  const waterMat = new THREE.MeshToonMaterial({ color: '#6CC3E6', transparent: true, opacity: 0.85, gradientMap: toonGradient() });
  const cs = Math.cos(SAND_RY), sn = Math.sin(SAND_RY);
  const toWorld = (P, lx, lz) => ({ x: P.x + lx * cs + lz * sn, z: P.z - lx * sn + lz * cs });
  const plots = SAND_PLOTS.map((P, slot) => {
    // 마당 네 귀퉁이와 가운데 가운데 가장 높은 땅에 모래 바닥을 맞춘다
    let hi = -9, lo = 9;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const w = toWorld(P, a * (HALF + 0.1), b * (HALF + 0.1)), y = groundY(w.x, w.z); hi = Math.max(hi, y); lo = Math.min(lo, y); }
    const root = new THREE.Group();
    root.position.set(P.x, hi, P.z);
    root.rotation.y = SAND_RY;
    // 둘레 나무판 (바다 쪽이 낮은 비탈이라 아래로 더 내려간다)
    const frame = new THREE.Group(), top = SAND_BASE + 0.07, bot = lo - hi - 0.06, fh = top - bot, L = W + 0.16;
    for (const [x, z, w, d] of [[0, -HALF - 0.04, L, 0.08], [0, HALF + 0.04, L, 0.08], [-HALF - 0.04, 0, 0.08, W], [HALF + 0.04, 0, 0.08, W]]) frame.add(mk(new THREE.BoxGeometry(w, fh, d), '#B07F4E', x, bot + fh / 2, z));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) frame.add(mk(new THREE.BoxGeometry(0.12, fh + 0.04, 0.12), '#8A5F3A', x * (HALF + 0.04), bot + fh / 2 + 0.02, z * (HALF + 0.04)));
    // 바닥 아래 채움 (비탈 쪽 틈이 보이지 않게)
    frame.add(mk(new THREE.BoxGeometry(W, SAND_BASE - 0.16 - bot, W), '#E2C994', 0, bot + (SAND_BASE - 0.16 - bot) / 2, 0));
    // 팻말: 마당 번호
    const stake = new THREE.Group();
    stake.add(mk(new THREE.CylinderGeometry(0.03, 0.035, 0.75, 6), '#8B5E3C', 0, 0.375, 0));
    mergeColored(frame, VC);
    mergeColored(stake, VC);
    const sg = signMesh(`모래 마당 ${slot + 1}`, 0.8, { bg: '#FFFDF7', fg: '#6B4429', border: '#E3B96A' });
    sg.position.set(0, 0.68, 0.03); stake.add(sg);
    stake.position.set(-HALF - 0.32, top - 0.07, -HALF + 0.1);
    root.add(frame, stake);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(W, W), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.y = SAND_BASE - 0.105;
    root.add(water);
    const live = new THREE.Group(); // 모래 바닥과 놓은 것 (다시 그릴 때 통째로 바꾼다)
    root.add(live);
    root.userData.pick = { type: 'building', id: `sand_${slot}` };
    v.scene.add(root);
    v.pickRoots.push(root);
    v.addObstacleBox(P.x, P.z, HALF + 0.08, HALF + 0.08, SAND_RY);
    const st = toWorld(P, 0, HALF + 0.75); // 바다 쪽 앞에 서서 만든다
    v.doors.push({ id: `sand_${slot}`, name: `모래 마당 ${slot + 1}`, pos: new THREE.Vector3(st.x, 0, st.z) });
    return { slot, P, root, live, y0: hi, stand: st, data: null, by: '', tag: null, sig: '' };
  });

  // 모래 바닥: 칸 가운데는 그 칸 높이, 귀퉁이와 변은 둘레 칸의 가운데 높이. 가장자리는 둘레 판에 붙는다
  function sandMesh(d) {
    const M = SAND_N * 2 + 1, P = [], C = [], I = [], c = new THREE.Color();
    const hAt = (i, j) => { // 그물 점 (i, j) 높이 (단)
      const cx = [], cz = [];
      if (i % 2) cx.push((i - 1) / 2); else { if (i / 2 - 1 >= 0) cx.push(i / 2 - 1); if (i / 2 < SAND_N) cx.push(i / 2); }
      if (j % 2) cz.push((j - 1) / 2); else { if (j / 2 - 1 >= 0) cz.push(j / 2 - 1); if (j / 2 < SAND_N) cz.push(j / 2); }
      let s = 0, n = 0;
      for (const a of cx) for (const b of cz) { s += cellH(d, b * SAND_N + a); n++; }
      const edge = i === 0 || j === 0 || i === M - 1 || j === M - 1;
      return edge ? Math.min(0, s / n) : s / n;
    };
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const hh = hAt(i, j);
      P.push(-HALF + (i * SAND_CELL) / 2, SAND_BASE + hh * SAND_U, -HALF + (j * SAND_CELL) / 2);
      if (hh < 0) c.copy(SAND).lerp(WET, Math.min(1, -hh / 2)); else c.copy(SAND).lerp(HIGH, Math.min(1, hh / 3));
      C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i, b = a + 1, e = a + M, f = e + 1; I.push(a, e, b, b, e, f); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, sandMat); m.receiveShadow = true; m.castShadow = false;
    return m;
  }
  const cellCenter = (c) => ({ x: -HALF + ((c % SAND_N) + 0.5) * SAND_CELL, z: -HALF + (Math.floor(c / SAND_N) + 0.5) * SAND_CELL });

  // 모래상을 그린다. d가 없으면 빈 마당(반듯한 모래). by: 만든 친구 이름 (없으면 이름표를 떼어 낸다)
  function render(slot, d, by = '') {
    const p = plots[slot];
    if (!p) return;
    const data = d || { h: flatSand(), it: [] };
    const sig = JSON.stringify(data) + '|' + by;
    if (sig === p.sig) return;
    p.sig = sig;
    p.data = d || null;
    for (const o of [...p.live.children]) { p.live.remove(o); o.traverse((q) => { if (q.isMesh && q.geometry) q.geometry.dispose(); }); }
    p.live.add(sandMesh(data));
    const items = new THREE.Group();
    for (const [k, c, r] of data.it) {
      const o = piece(k), cc = cellCenter(c);
      o.position.set(cc.x, SAND_BASE + cellH(data, c) * SAND_U, cc.z);
      o.rotation.y = (r * Math.PI) / 2;
      items.add(o);
    }
    if (items.children.length) { mergeColored(items, VC); p.live.add(items); }
    if (p.by !== by) {
      if (p.tag) { p.root.remove(p.tag); p.tag.material.map.dispose(); p.tag.material.dispose(); p.tag = null; }
      p.by = by;
      if (by) { p.tag = nameTag(`${by}의 모래상`); p.tag.position.set(0, SAND_BASE + 0.95, 0); p.root.add(p.tag); }
    }
  }
  plots.forEach((p) => render(p.slot, null, ''));

  // 고르는 칸 표시 (만드는 동안만 보인다)
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(SAND_CELL * 0.92, SAND_CELL * 0.92), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.45, depthWrite: false }));
  mark.rotation.x = -Math.PI / 2; mark.visible = false; mark.renderOrder = 3;
  function showMark(slot, c, d) {
    const p = plots[slot];
    if (!p || c == null || c < 0) { mark.visible = false; return; }
    if (mark.parent !== p.root) p.root.add(mark);
    const cc = cellCenter(c);
    mark.position.set(cc.x, SAND_BASE + cellH(d, c) * SAND_U + 0.012, cc.z);
    mark.visible = true;
  }
  // 월드 자리 (x, z)가 마당의 몇째 칸인지 (밖이면 -1)
  function cellAt(slot, x, z) {
    const p = plots[slot], dx = x - p.P.x, dz = z - p.P.z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    const i = Math.floor((lx + HALF) / SAND_CELL), j = Math.floor((lz + HALF) / SAND_CELL);
    return i < 0 || j < 0 || i >= SAND_N || j >= SAND_N ? -1 : j * SAND_N + i;
  }
  const centerOf = (slot) => { const p = plots[slot]; return new THREE.Vector3(p.P.x, p.y0 + SAND_BASE, p.P.z); };
  const slotOf = (id) => { const m = /^sand_(\d)$/.exec(String(id)); return m && plots[+m[1]] ? +m[1] : -1; };
  return { plots, render, showMark, cellAt, centerOf, slotOf, toWorld: (slot, lx, lz) => toWorld(plots[slot].P, lx, lz) };
}
