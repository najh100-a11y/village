// 진숲 어린이 마을 — 탈것 (자전거, 오토바이, 자동차)
// 열매 상점에서 산 탈것을 타고 마을과 섬을 돌아다닌다 (화면 아래 '타기' 단추). 친구 화면에서도 같은 탈것을 탄 모습으로 보인다.
// 탈것 모형은 주민 발밑(root)에 붙이고 앞이 +z를 본다. 주민은 자세(pose)로 안장이나 의자에 앉는다.
// 번호(n)는 움직임 소식(mv, st)의 v로 오간다: 1 자전거, 2 오토바이, 3 자동차, 4 레이싱 섬에서 빌린 자전거.
// 빠르기는 걷기 5.2, 달리기 8.6과 견준다. 레이싱 섬 경주는 경주 빠르기(rs)와 부스터를 쓴다 (js/race.js).
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';

export { VEHICLES, VEH_IDS, RENT_BIKE, RACE_BOOST, vehByN, vehIdOf, vehSpeed, vehClass } from './vehicles-data.js';
import { VEHICLES, vehByN } from './vehicles-data.js';

const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), c, x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mk(new THREE.SphereGeometry(r, 14, 10), c, x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
// 두 점을 잇는 막대
function rod(g, a, b, r, c) {
  const d = V().subVectors(b, a);
  const o = mk(new THREE.CylinderGeometry(r, r, d.length(), 8), c);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(UP, d.normalize());
  g.add(o);
  return o;
}
// 바퀴: 굴러가는 축이 x (rotation.x로 돈다). 타이어, 바퀴살, 가운데 통
function wheel(r, tube, rim, spokes = 6) {
  const w = new THREE.Group();
  const tire = mk(new THREE.TorusGeometry(r - tube, tube, 8, 24), '#2F2C2C');
  tire.rotation.y = Math.PI / 2;
  w.add(tire);
  const ring = mk(new THREE.TorusGeometry(r - tube * 2.1, tube * 0.35, 6, 20), rim);
  ring.rotation.y = Math.PI / 2;
  w.add(ring);
  for (let i = 0; i < spokes; i++) {
    const s = mk(new THREE.BoxGeometry(0.02, (r - tube * 2) * 2, 0.02), rim);
    s.rotation.x = (i / spokes) * Math.PI;
    w.add(s);
  }
  const hub = mk(new THREE.CylinderGeometry(tube * 0.9, tube * 0.9, 0.1, 10), rim);
  hub.rotation.z = Math.PI / 2;
  w.add(hub);
  return w;
}
// 자동차 바퀴: 굵은 고무와 하얀 휠
function carWheel(r, w0) {
  const w = new THREE.Group();
  const tire = mk(new THREE.CylinderGeometry(r, r, w0, 18), '#2F2C2C');
  tire.rotation.z = Math.PI / 2;
  w.add(tire);
  for (const s of [-1, 1]) {
    const cap = mk(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.02, 14), '#F4F1EA', s * (w0 / 2 + 0.005), 0, 0);
    cap.rotation.z = Math.PI / 2;
    w.add(cap);
    const nut = mk(new THREE.CylinderGeometry(r * 0.18, r * 0.18, 0.03, 8), '#B7B4AC', s * (w0 / 2 + 0.015), 0, 0);
    nut.rotation.z = Math.PI / 2;
    w.add(nut);
  }
  // 굴러가는 것이 보이게 휠에 작은 점 하나
  w.add(mk(new THREE.BoxGeometry(w0 + 0.05, r * 0.25, r * 0.12), '#E9B949', 0, r * 0.32, 0));
  return w;
}

// ---------- 모형 ----------
// 돌려주는 모양: root(주민 발밑에 붙인다), userData.wheels(굴리는 바퀴와 반지름), userData.front(핸들 쪽, 꺾는 축이 y),
// userData.crank(자전거 페달), userData.seat(주민 몸을 올리는 높이 lift, 앞뒤 z)
export function makeVehicle(n) {
  const d = vehByN(n);
  const kind = d ? d.kind : 'bike';
  if (kind === 'car') return makeCar(d.color);
  if (kind === 'moto') return makeMoto(d.color);
  return makeBike(d ? d.color : '#4FA9DE', kind === 'rent');
}
function finish(g, parts) {
  mergeColored(parts.frame, VC);
  g.add(parts.frame);
  g.userData = { ...g.userData, ...parts.data };
  g.userData.isVehicle = true;
  g.traverse((o) => { if (o.isMesh) o.userData.pick = null; });
  return g;
}

function makeBike(col, rent) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.25, AY = 0.25, ZR = -0.44, ZF = 0.44;
  const BB = V(0, 0.27, -0.04), SEAT = V(0, 0.56, -0.17), HEAD = V(0, 0.6, 0.31), HEADB = V(0, 0.46, 0.35);
  rod(frame, BB, SEAT, 0.032, col); // 안장 대
  rod(frame, V(0, 0.52, -0.16), HEAD, 0.03, col); // 윗대
  rod(frame, BB, HEADB, 0.034, col); // 아랫대
  for (const s of [-1, 1]) {
    rod(frame, V(s * 0.04, BB.y, BB.z), V(s * 0.05, AY, ZR), 0.018, col); // 체인 쪽
    rod(frame, V(s * 0.03, 0.52, -0.16), V(s * 0.05, AY, ZR), 0.018, col);
  }
  box(frame, 0.035, 0.05, 0.28, '#B7B4AC', 0.07, AY + 0.01, (BB.z + ZR) / 2); // 체인 덮개
  ball(frame, 0.09, '#5A3D2B', 0, 0.6, -0.19, 0.95, 0.45, 1.6); // 안장
  // 뒷자리 받침과 흙받이
  const fender = mk(new THREE.TorusGeometry(R + 0.03, 0.025, 6, 16, Math.PI * 0.6), col);
  fender.rotation.y = Math.PI / 2;
  fender.rotation.x = Math.PI * 0.12;
  fender.position.set(0, AY, ZR);
  frame.add(fender);
  const rear = wheel(R, 0.035, '#D9D6CF');
  rear.position.set(0, AY, ZR);
  g.add(rear);
  // 앞: 핸들, 앞바퀴 받침, 앞바퀴 (같이 꺾인다)
  const front = new THREE.Group();
  front.position.copy(HEADB);
  const fr = new THREE.Group();
  for (const s of [-1, 1]) rod(fr, V(s * 0.045, 0.02, 0), V(s * 0.05, AY - HEADB.y, ZF - HEADB.z), 0.02, '#B7B4AC');
  rod(fr, V(0, 0, 0), V(0, 0.34, -0.04), 0.026, '#B7B4AC'); // 핸들 대
  rod(fr, V(-0.25, 0.34, -0.06), V(0.25, 0.34, -0.06), 0.02, '#B7B4AC'); // 핸들
  for (const s of [-1, 1]) { const gr = mk(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), '#2F2C2C', s * 0.23, 0.34, -0.06); gr.rotation.z = Math.PI / 2; fr.add(gr); }
  ball(fr, 0.035, '#F4D35E', -0.14, 0.38, -0.05); // 따르릉 종
  ball(fr, 0.045, '#FFF6D6', 0, 0.22, 0.05, 1, 1, 0.8); // 앞불
  if (rent) {
    // 빌린 자전거: 앞 바구니와 번호판
    const bk = new THREE.Group();
    box(bk, 0.32, 0.02, 0.24, '#C99862', 0, 0, 0);
    for (const [w, h, dd, x, z] of [[0.32, 0.16, 0.02, 0, 0.12], [0.32, 0.16, 0.02, 0, -0.12], [0.02, 0.16, 0.24, 0.16, 0], [0.02, 0.16, 0.24, -0.16, 0]]) box(bk, w, h, dd, '#C99862', x, 0.08, z);
    bk.position.set(0, 0.3, 0.12);
    fr.add(bk);
    box(frame, 0.16, 0.08, 0.01, '#FFFDF7', 0, 0.42, -0.6);
  }
  mergeColored(fr, VC);
  front.add(fr);
  const fw = wheel(R, 0.035, '#D9D6CF');
  fw.position.set(0, AY - HEADB.y, ZF - HEADB.z);
  front.add(fw);
  g.add(front);
  // 페달 (굴리는 대로 돈다)
  const crank = new THREE.Group();
  crank.position.copy(BB);
  box(crank, 0.03, 0.2, 0.03, '#B7B4AC', 0.08, 0, 0);
  box(crank, 0.03, 0.2, 0.03, '#B7B4AC', -0.08, 0, 0).rotation.x = 0;
  for (const [s, y] of [[1, 0.1], [-1, -0.1]]) box(crank, 0.1, 0.025, 0.06, '#2F2C2C', s * 0.12, y, 0);
  const gear = mk(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 14), '#B7B4AC', 0.06, 0, 0);
  gear.rotation.z = Math.PI / 2;
  crank.add(gear);
  g.add(crank);
  return finish(g, { frame, data: { kind: rent ? 'rent' : 'bike', wheels: [[rear, R], [fw, R]], front, crank, lift: 0.26, seatZ: -0.17, steerK: 0.5 } });
}

function makeMoto(col) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.27, AY = 0.27, ZR = -0.56, ZF = 0.56;
  ball(frame, 0.3, col, 0, 0.5, -0.06, 0.95, 0.62, 1.55); // 몸통
  ball(frame, 0.2, col, 0, 0.62, 0.38, 0.9, 1.25, 0.7); // 앞 덮개
  ball(frame, 0.17, '#2F2C2C', 0, 0.68, -0.2, 1.15, 0.38, 1.9); // 안장
  ball(frame, 0.08, '#FFF6D6', 0, 0.78, 0.5, 1, 1, 0.55); // 앞불
  box(frame, 0.34, 0.04, 0.5, '#5A5656', 0, 0.3, 0.1); // 발판
  rod(frame, V(0.16, 0.33, -0.3), V(0.18, 0.4, -0.78), 0.05, '#C9C6BF'); // 배기관
  ball(frame, 0.055, '#5A5656', 0.18, 0.4, -0.8);
  ball(frame, 0.07, '#F28A3C', 0, 0.55, -0.62); // 뒷불
  // 흙받이
  for (const [z, a] of [[ZR, 0.15], [ZF, -0.55]]) {
    const f = mk(new THREE.TorusGeometry(R + 0.04, 0.045, 6, 16, Math.PI * 0.7), col);
    f.rotation.y = Math.PI / 2;
    f.rotation.x = a;
    f.position.set(0, AY, z);
    frame.add(f);
  }
  const rear = wheel(R, 0.075, '#C9C6BF', 5);
  rear.position.set(0, AY, ZR);
  g.add(rear);
  const front = new THREE.Group();
  front.position.set(0, 0.62, 0.44);
  const fr = new THREE.Group();
  for (const s of [-1, 1]) rod(fr, V(s * 0.08, 0, 0), V(s * 0.08, AY - 0.62, ZF - 0.44), 0.03, '#C9C6BF');
  rod(fr, V(0, 0, 0), V(0, 0.32, -0.04), 0.03, '#C9C6BF');
  rod(fr, V(-0.3, 0.32, -0.05), V(0.3, 0.32, -0.05), 0.025, '#C9C6BF');
  for (const s of [-1, 1]) {
    const gr = mk(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), '#2F2C2C', s * 0.28, 0.32, -0.05);
    gr.rotation.z = Math.PI / 2;
    fr.add(gr);
    rod(fr, V(s * 0.2, 0.32, -0.05), V(s * 0.27, 0.5, -0.02), 0.012, '#5A5656'); // 거울 대
    const mr = mk(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), '#BFE8F8', s * 0.28, 0.52, -0.02);
    mr.rotation.x = Math.PI / 2;
    fr.add(mr);
  }
  mergeColored(fr, VC);
  front.add(fr);
  const fw = wheel(R, 0.075, '#C9C6BF', 5);
  fw.position.set(0, AY - 0.62, ZF - 0.44);
  front.add(fw);
  g.add(front);
  return finish(g, { frame, data: { kind: 'moto', wheels: [[rear, R], [fw, R]], front, lift: 0.36, seatZ: -0.2, steerK: 0.4 } });
}

function makeCar(col) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.24, AY = 0.24, XW = 0.56, ZR = -0.64, ZF = 0.64;
  box(frame, 1.08, 0.3, 1.86, col, 0, 0.36, 0); // 아래 몸통
  ball(frame, 0.5, col, 0, 0.46, 0.62, 1.06, 0.34, 0.75); // 앞 덮개 (둥글게)
  ball(frame, 0.5, col, 0, 0.47, -0.62, 1.06, 0.36, 0.7); // 뒤
  for (const s of [-1, 1]) box(frame, 0.07, 0.2, 0.86, col, s * 0.505, 0.58, -0.08); // 옆판 (앉는 곳 둘레)
  box(frame, 0.16, 0.012, 1.0, '#FFFDF7', 0, 0.635, 0.55); // 줄무늬
  box(frame, 0.9, 0.08, 0.5, '#B9443A', 0, 0.52, -0.12); // 의자 방석
  box(frame, 0.9, 0.36, 0.1, '#B9443A', 0, 0.7, -0.4); // 등받이
  // 앞 유리 테와 운전대
  const glass = mk(new THREE.BoxGeometry(0.92, 0.3, 0.03), toon('#BFE8F8', { transparent: true, opacity: 0.55 }), 0, 0.78, 0.32);
  glass.rotation.x = -0.35;
  glass.castShadow = false;
  frame.add(glass);
  for (const s of [-1, 1]) rod(frame, V(s * 0.47, 0.62, 0.36), V(s * 0.47, 0.92, 0.27), 0.02, '#5A5656');
  rod(frame, V(-0.47, 0.92, 0.27), V(0.47, 0.92, 0.27), 0.02, '#5A5656');
  rod(frame, V(0, 0.5, 0.42), V(0, 0.66, 0.24), 0.025, '#5A5656');
  const sw = mk(new THREE.TorusGeometry(0.12, 0.022, 6, 16), '#2F2C2C', 0, 0.68, 0.22);
  sw.rotation.x = -0.9;
  frame.add(sw);
  // 범퍼, 앞불, 뒷불, 번호판
  for (const z of [0.98, -0.98]) box(frame, 1.0, 0.1, 0.08, '#E8E4DA', 0, 0.26, z);
  for (const s of [-1, 1]) {
    ball(frame, 0.08, '#FFF6D6', s * 0.33, 0.47, 0.93, 1, 1, 0.5);
    ball(frame, 0.06, '#F05A5A', s * 0.38, 0.44, -0.95, 1, 1, 0.5);
  }
  box(frame, 0.3, 0.1, 0.015, '#FFFDF7', 0, 0.37, -0.95);
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [ZR, ZF]) {
    const w = carWheel(R, 0.18);
    w.position.set(sx * XW, AY, z);
    g.add(w);
    wheels.push([w, R]);
  }
  return finish(g, { frame, data: { kind: 'car', wheels, front: null, lift: 0.14, seatZ: -0.12, steerK: 0 } });
}

// ---------- 타기 ----------
// 주민(av)에게 탈것 n을 붙인다 (0이면 내린다). 자세는 탈것마다 다르고, 바퀴는 spinRide로 굴린다
export function attachRide(av, n) {
  const cur = av.ride;
  if (cur && cur.n === n) return;
  if (cur) detachRide(av);
  if (!n || !vehByN(n)) return;
  const obj = makeVehicle(n);
  av.root.add(obj);
  av.ride = { n, obj, spin: 0, steer: 0, lean: 0 };
  av.pose = ridePose;
}
export function detachRide(av) {
  const cur = av.ride;
  if (!cur) return;
  cur.obj.removeFromParent();
  cur.obj.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); // 재질은 함께 쓰는 것이라 그대로 둔다
  av.ride = null;
  if (av.pose === ridePose) av.pose = null;
  for (const l of av.legs) l.rotation.z = 0;
  if (av.body) { av.body.position.z = 0; av.body.rotation.z = 0; }
  av.root.rotation.z = 0;
}
// 굴러간 거리 dist만큼 바퀴와 페달을 돌린다. steer: 핸들을 꺾은 정도 (-1~1, +가 왼쪽)
export function spinRide(av, dist, steer = 0, dt = 0.016) {
  const r = av.ride;
  if (!r) return;
  const u = r.obj.userData;
  for (const [w, R] of u.wheels) w.rotation.x += dist / R;
  r.spin += dist / 0.25;
  r.steer += (steer - r.steer) * Math.min(1, dt * 8);
  if (u.front) u.front.rotation.y = r.steer * u.steerK;
  if (u.crank) u.crank.rotation.x = r.spin * 0.5;
}
// 탄 자세: 몸을 안장 높이로 올리고, 자전거는 페달을 밟고, 오토바이·자동차는 다리를 앞으로 뻗는다
function ridePose(av) {
  const r = av.ride;
  if (!r) return;
  const u = r.obj.userData, k = u.kind;
  av.body.position.y = u.lift;
  av.body.position.z = u.seatZ + 0.04;
  av.body.rotation.x = k === 'car' ? 0 : 0.14;
  if (k === 'bike' || k === 'rent') {
    const p = r.spin * 0.5;
    av.legs[0].rotation.x = -0.75 + Math.sin(p) * 0.42;
    av.legs[1].rotation.x = -0.75 - Math.sin(p) * 0.42;
    av.arms[0].rotation.x = av.arms[1].rotation.x = -1.05;
    av.arms[0].rotation.z = -0.12; av.arms[1].rotation.z = 0.12;
  } else if (k === 'moto') {
    av.legs[0].rotation.x = av.legs[1].rotation.x = -1.05;
    av.legs[0].rotation.z = -0.18; av.legs[1].rotation.z = 0.18;
    av.arms[0].rotation.x = av.arms[1].rotation.x = -1.2;
    av.arms[0].rotation.z = -0.3; av.arms[1].rotation.z = 0.3;
  } else {
    av.legs[0].rotation.x = av.legs[1].rotation.x = -1.45;
    const s = r.steer * 0.25;
    av.arms[0].rotation.x = -1.15 + s; av.arms[1].rotation.x = -1.15 - s;
    av.arms[0].rotation.z = 0.32; av.arms[1].rotation.z = -0.32;
  }
}
export { ridePose as vehiclePose };

// 부스터 불꽃: 탈것 뒤로 주황·노랑 불꽃이 일렁인다. k는 0~1 (0이면 감춘다), t는 일렁이는 시계(초)
const FX_MATS = [new THREE.MeshBasicMaterial({ color: '#FF7A1A', transparent: true, opacity: 0.85, depthWrite: false }),
  new THREE.MeshBasicMaterial({ color: '#FFE45C', transparent: true, opacity: 0.95, depthWrite: false })];
export function boostFx(av, k, t = 0) {
  const r = av.ride;
  if (!r) return;
  if (!r.fx) {
    if (k <= 0) return;
    // 탈것 모형의 뒤 끝을 재서 그 뒤에 붙인다
    const box = new THREE.Box3(), m = new THREE.Matrix4();
    r.obj.updateMatrixWorld(true);
    const inv = r.obj.matrixWorld.clone().invert();
    r.obj.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); } });
    const g = new THREE.Group();
    const two = r.obj.userData.kind !== 'car';
    const xs = two ? [0] : [-0.32, 0.32];
    for (const x of xs) for (let i = 0; i < 2; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(i ? 0.11 : 0.19, i ? 0.6 : 0.95, 10, 1, true), FX_MATS[i]);
      c.rotation.x = -Math.PI / 2; // 뾰족한 끝이 뒤(-z)로
      c.position.set(x, 0, -(i ? 0.3 : 0.47));
      c.userData.noMerge = true;
      g.add(c);
    }
    g.position.set(0, two ? 0.42 : 0.32, box.min.z - 0.05);
    r.obj.add(g);
    r.fx = g;
  }
  r.fx.visible = k > 0.02;
  if (!r.fx.visible) return;
  const f = 0.8 + 0.25 * Math.sin(t * 43) + 0.12 * Math.sin(t * 71);
  r.fx.scale.set(k, k, k * f);
}

// 상점과 가방에 쓰는 작은 그림을 만들 모형 (주민 없이 탈것만)
export function vehicleModel(id) {
  const d = VEHICLES[id];
  return makeVehicle(d ? d.n : 1);
}
