// 진숲 어린이 마을 — 진숲 비행장 3D (2026-12-08)
// 시내 북서쪽 큰길 끝. 가운데 계류장(비행기를 세워 두는 콘크리트 마당) 뒤로 활주로(길이 40)가 있고,
// 계류장 한쪽에 둥근 지붕 격납고(안에 내가 산 비행기가 서 있다), 다른 쪽에 관제탑, 활주로 끝에 바람 자루가 있다.
// 계류장에는 빌려주는 비행기 네 대(경비행기, 복엽기, 수상비행기, 글라이더)가 서 있다. 누르면 격납고 창이 열린다.
// 바람 자루는 대구의 지금 바람(마을 날씨)이 불어 가는 쪽을 가리키고, 바람이 셀수록 곧게 선다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { AIR_ISLE, makeIsle } from './isles.js';
import { mergeStatic } from './merge.js';
import { airW, AIR_ROT, RUNWAY, APRON, HANGAR, TOWER, WINDSOCK, RAMP, PLANES, AIR_GATE_A } from './air-data.js';
import { buildPlane } from './planes.js';

const I = AIR_ISLE;
const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 12) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);

export function buildAirIsle(v, { signMesh } = {}) {
  const scene = v.scene;
  // ---------- 땅 그림: 활주로, 계류장, 유도로, 입구 길 (비행장 좌표로 그린다) ----------
  makeIsle(scene, I, {
    layer: 3,
    ground: '#8DCC5F',
    size: 2048,
    draw: (ctx, px, u) => {
      ctx.save();
      const UAx = Math.cos(AIR_ROT), UAz = -Math.sin(AIR_ROT);
      ctx.setTransform(u * UAx, u * UAz, u * -UAz, u * UAx, px(0), px(0));
      const rect = (a0, a1, b0, b1, col) => { ctx.fillStyle = col; ctx.fillRect(a0, b0, a1 - a0, b1 - b0); };
      rect(APRON.a1 - 0.5, I.r + 1, -2.2, 2.2, '#C9C4B8'); // 입구 길
      rect(APRON.a0, APRON.a1, APRON.b0, APRON.b1, '#C9C4B8'); // 계류장
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      for (let a = APRON.a0; a < APRON.a1; a += 3) for (let b = APRON.b0; b < APRON.b1; b += 3) ctx.fillRect(a + 2.95, b, 0.05, 3);
      rect(RUNWAY.a0 - 0.6, RUNWAY.a1 + 0.6, RUNWAY.b0 - 1.5, RUNWAY.b1 + 1.5, '#9FD07A'); // 활주로 둘레 잔디
      rect(RUNWAY.a0, RUNWAY.a1, RUNWAY.b0, RUNWAY.b1, '#5E636B'); // 활주로
      // 흰 가장자리 선, 가운데 점선, 끝 줄무늬
      ctx.fillStyle = '#F4F4EE';
      rect(RUNWAY.a0 + 0.15, RUNWAY.a0 + 0.3, RUNWAY.b0 + 0.5, RUNWAY.b1 - 0.5, '#F4F4EE');
      rect(RUNWAY.a1 - 0.3, RUNWAY.a1 - 0.15, RUNWAY.b0 + 0.5, RUNWAY.b1 - 0.5, '#F4F4EE');
      for (let b = RUNWAY.b0 + 6; b < RUNWAY.b1 - 6; b += 3) rect(RUNWAY.a - 0.08, RUNWAY.a + 0.08, b, b + 1.6, '#F4F4EE');
      for (const end of [RUNWAY.b0 + 0.8, RUNWAY.b1 - 2.8]) for (let k = 0; k < 6; k++) { const a = RUNWAY.a0 + 0.55 + k * 0.7; rect(a, a + 0.42, end, end + 2.0, '#F4F4EE'); }
      // 유도로 노란 선 (계류장 가운데에서 활주로로)
      rect(APRON.a0, APRON.a0 + 3.5, -0.08, 0.08, '#F2C94C');
      rect(-1.0, APRON.a1 - 0.6, -0.08, 0.08, '#F2C94C');
      ctx.restore();
      // 활주로 번호: 활주로가 놓인 방향(마을 북쪽 기준 55도와 235도)을 10도 단위로 반올림해 끝자리를 뗀다 (60도 06, 240도 24)
      for (const [b, t, flip] of [[RUNWAY.b0 + 4.2, '24', false], [RUNWAY.b1 - 4.2, '06', true]]) {
        ctx.save();
        const w = airW(RUNWAY.a, b);
        ctx.translate(px(w.x - I.x), px(w.z - I.z));
        ctx.rotate(-AIR_ROT + (flip ? -Math.PI / 2 : Math.PI / 2));
        ctx.fillStyle = '#F4F4EE';
        ctx.font = `${Math.round(u * 2.2)}px ${FONT}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(t, 0, 0);
        ctx.restore();
      }
    },
  });

  const root = new THREE.Group();
  root.position.set(I.x, 0, I.z);
  root.rotation.y = AIR_ROT;
  scene.add(root);
  const deco = new THREE.Group();
  root.add(deco);
  const obsBox = (a, b, ha, hb) => { const w = airW(a, b); v.addObstacleBox(w.x, w.z, ha, hb, AIR_ROT); };
  const obsCirc = (a, b, r, hard = false) => { const w = airW(a, b); v.addObstacleCircle(w.x, w.z, r, hard); };

  // 활주로 가장자리 등 (밤에 빛난다)
  for (let b = RUNWAY.b0; b <= RUNWAY.b1; b += 5) for (const a of [RUNWAY.a0 - 0.35, RUNWAY.a1 + 0.35]) {
    deco.add(cyl(0.06, 0.08, 0.25, toon('#6B6F78'), a, 0.12, b, 6));
    const l = mk(new THREE.SphereGeometry(0.09, 8, 6), v.glow(Math.abs(b) >= 19.9 ? '#7BE07B' : '#F6F2D8'), a, 0.3, b);
    l.castShadow = false;
    deco.add(l);
  }
  // ---------- 격납고: 둥근 지붕, 큰 문은 활주로 쪽 ----------
  const hangarIn = new THREE.Group(); // 안에 세운 내 비행기 (update로 바꾼다)
  {
    const g = new THREE.Group();
    const roof = toon('#D9DEE5'), rib = toon('#9AA3AD'), wall = toon('#B9C1CB');
    const L = HANGAR.ha * 2, R = HANGAR.hb;
    // 반원통 지붕: 길이 L(a 방향), 반지름 R(b 방향). 열린 쪽이 -a(로컬 +z가 -a가 되게 돌린다)
    const shell = mk(new THREE.CylinderGeometry(R, R, L, 28, 1, true, -Math.PI / 2, Math.PI), roof, 0, 0, 0);
    shell.material = toon('#D9DEE5', { side: THREE.DoubleSide });
    shell.rotation.x = -Math.PI / 2; // 원기둥 축이 z, 반원이 위쪽
    g.add(shell);
    for (let k = 0; k <= 4; k++) { const r2 = mk(new THREE.TorusGeometry(R + 0.04, 0.07, 5, 24, Math.PI), rib, 0, 0, -L / 2 + (k / 4) * L); g.add(r2); }
    // 뒤 벽 (반원)
    const back = mk(new THREE.CircleGeometry(R, 24, 0, Math.PI), toon('#B9C1CB', { side: THREE.DoubleSide }), 0, 0, -L / 2 + 0.02);
    g.add(back);
    // 열린 앞쪽: 양옆 반쯤 연 미닫이문, 위 이름판
    for (const s of [-1, 1]) g.add(box(1.2, 2.6, 0.12, toon('#8FB8F0'), s * (R - 1.1), 1.3, L / 2 - 0.1));
    if (signMesh) { const sg = signMesh('격납고', 2.2, { bg: '#FFFDF7', fg: '#2E3F73', border: '#3D8BDB' }); sg.position.set(0, R + 0.45, L / 2 - 0.2); g.add(sg); }
    g.add(box(R * 2 - 0.2, 0.04, L - 0.2, toon('#B5B0A4'), 0, 0.02, 0)); // 바닥
    const w = airW(HANGAR.a, HANGAR.b);
    // 묶음의 +z(열린 쪽)가 비행장 -a가 되게: 비행장 rot에서 반 바퀴 더 (+a가 로컬 -z)
    v.placeBuilding('air_hangar', g, { x: w.x, z: w.z, rot: AIR_ROT + Math.PI / 2 + Math.PI, hw: R, hd: HANGAR.ha, doorZ: HANGAR.ha + 1.3, name: '격납고', fade: 5.0 });
    hangarIn.position.set(w.x, 0, w.z);
    hangarIn.rotation.y = AIR_ROT + Math.PI / 2 + Math.PI;
    scene.add(hangarIn);
  }
  // ---------- 관제탑 ----------
  let beacon = null;
  {
    const g = new THREE.Group();
    const wall = toon('#F4F1EA'), trim = toon('#3D8BDB');
    g.add(box(3.0, 2.4, 3.0, wall, 0, 1.2, 0));
    g.add(box(1.0, 1.7, 0.08, trim, 0, 0.85, 1.52));
    g.add(v.windowMesh(0.7, 0.55, 0.95, 1.6, 1.51));
    g.add(cyl(0.85, 0.95, TOWER.h - 4.2, wall, 0, 2.4 + (TOWER.h - 4.2) / 2, 0, 14));
    const cabY = TOWER.h - 1.3;
    g.add(cyl(TOWER.r + 0.15, TOWER.r, 0.25, trim, 0, cabY - 0.9, 0, 8));
    const gl = mk(new THREE.CylinderGeometry(TOWER.r, TOWER.r - 0.2, 1.5, 8), v.glow('#9FD8F0'), 0, cabY, 0);
    g.add(gl);
    g.add(cyl(TOWER.r + 0.3, TOWER.r + 0.1, 0.3, trim, 0, cabY + 0.9, 0, 8));
    g.add(cyl(0.04, 0.04, 1.2, toon('#9AA3AD'), 0.4, cabY + 1.6, 0, 6));
    const bea = mk(new THREE.SphereGeometry(0.16, 10, 8), v.glow('#E8423A'), 0, cabY + 1.2, 0);
    bea.userData.noMerge = true; // 깜빡이게 따로 둔다
    g.add(bea);
    beacon = bea;
    if (signMesh) { const sg = signMesh('관제탑', 1.8, { bg: '#FFFDF7', fg: '#2E3F73', border: '#3D8BDB' }); sg.position.set(0, 2.05, 1.55); g.add(sg); }
    const w = airW(TOWER.a, TOWER.b);
    // 문이 비행장 가운데(-b) 쪽을 본다
    v.placeBuilding('air_tower', g, { x: w.x, z: w.z, rot: AIR_ROT + Math.PI, hw: 1.5, hd: 1.5, doorZ: 2.3, name: '관제탑 · 비행 기록판', fade: 4.0 });
  }
  // ---------- 바람 자루 ----------
  const sock = new THREE.Group();
  {
    const pole = new THREE.Group();
    pole.add(cyl(0.06, 0.08, 4.2, toon('#C9CED6'), 0, 2.1, 0, 8));
    pole.add(cyl(0.3, 0.35, 0.15, toon('#6B6F78'), 0, 0.07, 0, 10));
    const w = airW(WINDSOCK.a, WINDSOCK.b);
    pole.position.set(w.x, 0, w.z);
    mergeStatic(pole);
    scene.add(pole);
    for (let k = 0; k < 5; k++) {
      const r0 = 0.36 - k * 0.05, r1 = 0.36 - (k + 1) * 0.05;
      const seg = mk(new THREE.CylinderGeometry(r1, r0, 0.42, 12, 1, true), toon(k % 2 ? '#FFFDF7' : '#F08A3C', { side: THREE.DoubleSide }), 0, 0, 0.21 + k * 0.42);
      seg.rotation.x = Math.PI / 2;
      sock.add(seg);
    }
    sock.position.set(w.x, 4.05, w.z);
    sock.rotation.order = 'YXZ'; // 바람 쪽으로 돌린 다음 아래로 늘어진다
    scene.add(sock);
    v.addObstacleCircle(w.x, w.z, 0.3, true);
  }
  // ---------- 빌려주는 비행기 (계류장) ----------
  const ramp = new Map();
  for (const [id, at] of Object.entries(RAMP)) {
    const p = buildPlane(id, 0);
    const holder = new THREE.Group();
    holder.add(p);
    holder.position.set(at.a, 0, at.b);
    holder.rotation.y = -Math.PI / 2; // 기수(+z)가 -a(활주로) 쪽
    root.add(holder);
    mergeStatic(p);
    holder.userData.pick = { type: 'building', id: 'air_p_' + id };
    v.pickRoots.push(holder);
    const w = airW(at.a, at.b);
    const half = PLANES[id].wing / 2;
    obsBox(at.a, at.b, 2.6, half);
    // 문: 꼬리 뒤(+a, 입구 쪽)
    const d = airW(at.a + 3.4, at.b);
    v.doors.push({ id: 'air_p_' + id, name: `${PLANES[id].name} 빌리기`, pos: new THREE.Vector3(d.x, 0, d.z), group: holder });
    ramp.set(id, { holder, w });
  }
  // 바퀴 고임목과 안내판, 입구 팻말
  if (signMesh) {
    const g = new THREE.Group();
    g.add(box(0.12, 1.9, 0.12, toon('#8B5E3C'), -1.4, 0.95, 0), box(0.12, 1.9, 0.12, toon('#8B5E3C'), 1.4, 0.95, 0));
    const sg = signMesh('활주로 · 격납고 · 관제탑', 2.9, { bg: '#8FB8F0', fg: '#1F3A66', border: '#3D8BDB' });
    sg.position.set(0, 1.95, 0);
    g.add(sg);
    g.position.set(AIR_GATE_A - 3.0, 0, -3.6);
    g.rotation.y = Math.PI / 2;
    mergeStatic(g);
    root.add(g);
    obsCirc(AIR_GATE_A - 3.0, -5.0, 0.12); obsCirc(AIR_GATE_A - 3.0, -2.2, 0.12);
  }
  // 둘레 나무 (활주로, 계류장, 입구 길을 비운다)
  for (let k = 0; k < 30; k++) {
    const an = (k / 30) * Math.PI * 2, r = I.r - 1.3, a = Math.cos(an) * r, b = Math.sin(an) * r;
    if (a > 9 && Math.abs(b) < 3.5) continue;
    if (a < -3 && Math.abs(b) < 22) continue; // 활주로 둘레
    if (a > APRON.a0 - 1 && a < APRON.a1 + 1 && Math.abs(b) < APRON.b1 + 1.5) continue;
    if (Math.hypot(a - TOWER.a, b - TOWER.b) < 3.5) continue;
    const t = new THREE.Group();
    t.add(cyl(0.16, 0.22, 1.3, toon('#8A5A3B'), 0, 0.65, 0, 7));
    t.add(mk(new THREE.ConeGeometry(1.0, 1.9, 9), toon('#4A9C5F'), 0, 2.0, 0), mk(new THREE.ConeGeometry(0.75, 1.5, 9), toon('#3F8F55'), 0, 2.8, 0));
    t.position.set(a, 0, b);
    deco.add(t);
    obsCirc(a, b, 0.4);
  }
  mergeStatic(deco);

  // ---------- 움직이는 것: 바람 자루, 관제탑 불빛 ----------
  let t = 0;
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    t += Math.min(dt || 0.016, 0.1);
    const wx = v.wx || {}, wind = Number.isFinite(wx.wind) ? wx.wind : 0;
    // 바람이 불어 가는 쪽 (불어오는 쪽 + 180도). 북쪽이 -z, 동쪽이 +x
    const to = Number.isFinite(wx.dir) ? ((wx.dir + 180) * Math.PI) / 180 : null;
    const want = to == null ? sock.rotation.y : Math.atan2(Math.sin(to), -Math.cos(to));
    sock.rotation.y += Math.atan2(Math.sin(want - sock.rotation.y), Math.cos(want - sock.rotation.y)) * Math.min(1, (dt || 0.016) * 1.5);
    const k = Math.min(1, wind / 7.7); // 비행장 바람 자루는 15노트(초속 약 7.7m)에서 다 펴지게 만든다
    sock.rotation.x = (1 - k) * 1.2 + Math.sin(t * 3.1) * 0.05 * k;
    if (beacon) beacon.visible = t % 1.4 < 0.7; // 관제탑 꼭대기 빨간 불이 깜빡인다
  });

  // 격납고 안에 내가 가진 비행기를 세운다: list [{ plane, color }]
  let lastKey = '';
  function setHangar(list) {
    const key = JSON.stringify(list || []);
    if (key === lastKey) return;
    lastKey = key;
    for (const ch of [...hangarIn.children]) { hangarIn.remove(ch); ch.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
    (list || []).slice(0, 4).forEach((o, i) => {
      const p = buildPlane(o.plane, o.color || 0);
      p.scale.setScalar(0.62);
      p.position.set((i % 2 ? 1 : -1) * 2.2, 0, 1.6 - Math.floor(i / 2) * 3.5);
      p.rotation.y = 0; // 기수가 문 쪽(+z)
      mergeStatic(p);
      hangarIn.add(p);
    });
  }
  // 이륙하는 자리 (활주로 b +17에서 -b 쪽으로)
  return { setHangar, ramp, sock };
}
