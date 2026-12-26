// 진숲 어린이 마을 — '고친 차 마당' 3D: 정비사가 고친 차가 이름표와 함께 선다 (2026-12-27)
// set(works)로 서버가 준 차를 그린다. 차는 자리(spot 0~5)를 지킨다. cheer(id)는 인사할 때 차가 통통 뛰고 전조등을 켜게 한다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic } from './merge.js';
import { CAR, CAR_LOT, carW, lotSpot, lotDoor } from './firms-data.js';
import { VEHICLES, defaultLook } from './vehicles-data.js';
import { makeVehicle } from './vehicles.js';
import { CARS, carLook } from './garage-data.js';

const mk = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), toon(c), x, y, z);
const cyl = (rt, rb, h, c, x, y, z, seg = 14) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), toon(c), x, y, z);

export function createCarLot(v, { signMesh } = {}) {
  const P = CAR_LOT, C = carW(P.lx, P.lz), root = new THREE.Group(), D = lotDoor();
  root.position.set(C.x, 0, C.z); root.rotation.y = CAR.rot; root.userData.pick = { type: 'building', id: 'car_lot' };
  v.scene.add(root); v.pickRoots.push(root);
  v.doors.push({ id: 'car_lot', name: '고친 차 마당', pos: new THREE.Vector3(D.x, 0, D.z), group: root });
  { // 바닥, 흰 줄, 표지판, 공구함과 타이어 더미
    const g = new THREE.Group(), flat = (w, d, c, x, y, z, k) => { const o = mk(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ color: c, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k }), x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
    g.add(flat(P.hw * 2, P.hd * 2, '#8E939C', 0, 0.02, 0, 2));
    for (let i = 0; i <= P.n; i++) g.add(flat(0.08, 3.5, '#FFFDF7', (i - P.n / 2) * 2.2, 0.03, 0, 4));
    const ex = -P.hw - 0.5; // 표지판 기둥
    g.add(box(0.14, 1.9, 0.14, '#8A939E', ex, 0.95, 1.9));
    if (signMesh) { const s = signMesh('고친 차 마당', 2.3, { bg: '#FFFDF7', fg: '#2F5F9E', border: '#3F7FC4' }); s.position.set(ex + 0.07, 1.85, 2.02); s.rotation.y = -CAR.rot * 0.75; g.add(s); } // 카메라가 보는 남쪽으로 돌린다
    const tx = P.hw + 0.55; // 오른쪽 끝: 공구함과 타이어
    g.add(box(0.8, 0.62, 0.45, '#D9483B', tx, 0.36, -0.6), box(0.84, 0.06, 0.49, '#A8332A', tx, 0.7, -0.6), box(0.3, 0.05, 0.05, '#FFFDF7', tx, 0.52, -0.36), box(0.3, 0.05, 0.05, '#FFFDF7', tx, 0.3, -0.36));
    for (let k = 0; k < 3; k++) g.add(cyl(0.34, 0.34, 0.2, '#2B2D33', tx, 0.1 + k * 0.21, 0.5, 14), cyl(0.17, 0.17, 0.21, '#C9D3DB', tx, 0.1 + k * 0.21, 0.5, 10));
    mergeStatic(g); root.add(g);
    for (const [lx, lz, r] of [[tx, -0.6, 0.45], [tx, 0.5, 0.38], [ex, 1.9, 0.14]]) { const q = carW(P.lx + lx, P.lz + lz); v.addObstacleCircle(q.x, q.z, r); }
  }
  // 자리마다 부딪는 원 하나. 빈자리는 반지름을 0보다 작게 두어 지나가게 한다
  const stops = Array.from({ length: P.n }, (_, i) => { const q = lotSpot(i); v.addObstacleCircle(q.x, q.z, 0.95); return v.obstacles[v.obstacles.length - 1]; });
  const made = new Map(); // id → { g, key, joy, beams }
  function drop(id) { const m = made.get(id); if (!m) return; root.remove(m.g); m.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.signMat) { if (o.userData.signMat.map) o.userData.signMat.map.dispose(); o.userData.signMat.dispose(); } } }); made.delete(id); }
  function set(list) {
    const now = new Map((list || []).filter((w) => w.spot >= 0 && w.spot < P.n && CARS[w.item]).map((w) => [w.id, w]));
    for (const [id, m] of [...made]) { const w = now.get(id); if (!w || m.key !== `${w.spot}`) drop(id); }
    for (const w of now.values()) {
      if (made.has(w.id)) continue;
      const I = CARS[w.item], [c, s] = carLook(w.look), g = new THREE.Group(), car = makeVehicle(VEHICLES[I.veh].n, { ...defaultLook(I.veh), c, s }), bb = new THREE.Box3().setFromObject(car), size = bb.getSize(new THREE.Vector3());
      const k = Math.min(1.15, 1.75 / size.x, 3.1 / size.z); // 칸 안에 들어가는 크기로
      mergeStatic(car); car.scale.setScalar(k); car.position.z = -(bb.min.z + bb.max.z) * 0.5 * k - 0.15; g.add(car);
      // 인사할 때 켜지는 전조등 빛
      const beams = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshBasicMaterial({ color: '#FFE98A', transparent: true, opacity: 0.75, depthWrite: false })); beams.rotation.x = -Math.PI / 2; beams.position.set(0, 0.05, (size.z * k) / 2 + 0.35); beams.visible = false; g.add(beams);
      if (signMesh) { const n = signMesh(w.by || '친구', 1.0, { bg: '#EEF6FF', fg: '#23456E', border: '#3F7FC4' }); n.position.set(0, 0.34, P.hd - 0.42); n.rotation.set(-0.3, 0.6, 0, 'YXZ'); g.add(n); }
      g.position.x = (w.spot - (P.n - 1) / 2) * 2.2;
      root.add(g); made.set(w.id, { g, car, beams, key: `${w.spot}`, joy: 0 });
    }
    const full = new Set([...now.values()].map((w) => w.spot)); stops.forEach((o, i) => { const r = full.has(i) ? 0.95 : -9; if (o.r !== r) { o.r = r; v.obsGrid = null; } });
  }
  function cheer(id) { const m = made.get(id); if (m) m.joy = 1.6; }
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    for (const m of made.values()) {
      if (m.joy <= 0) continue;
      m.joy -= Math.min(dt || 0.016, 0.1);
      const on = m.joy > 0; m.car.position.y = on ? Math.abs(Math.sin(m.joy * 7.8)) * 0.16 : 0; m.beams.visible = on && Math.sin(m.joy * 15) > -0.2;
    }
  });
  return { set, cheer, root };
}
