// 진숲 어린이 마을 — 탈것 모형 (자전거 셋, 오토바이 셋, 자동차 일곱과 빌린 자전거)
// 열매 상점에서 산 탈것을 타고 마을과 섬을 돌아다닌다 (화면 아래 '타기' 단추). 친구 화면에서도 같은 모양으로 보인다.
// 탈것 모형은 주민 발밑(root)에 붙이고 앞이 +z를 본다. 주민은 자세(pose)로 안장이나 의자에 앉는다.
// 칸 번호(n)는 움직임 소식(mv, st)의 v로, 모양 글자(look code)는 vl로 오간다 (js/vehicles-data.js).
// 모양: 몸 색, 바퀴(별·꽃·무지개·불꽃·황금), 옆 무늬, 꾸미개(날개·깃발·안테나 공·짐상자·꽃바구니), 부스터 불꽃 색, 경적.
// 빠르기는 걷기 5.2, 달리기 8.6과 견준다. 레이싱 섬 경주는 경주 빠르기(rs)와 바퀴·날개 보너스, 부스터를 쓴다 (js/race.js).
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';

export {
  VEHICLES, VEH_IDS, RENT_BIKE, RACE_BOOST, RACE_BOOST_SEC, vehByN, vehSpeed, vehClass, VEH_COLORS, PARTS, PART_IDS, SLOTS, SLOT_NAME, SLOT_ITEMS,
  HORNS, hornOf, FLAMES, defaultLook, lookCode, parseLook, lookParts, lookBonus, lookOwned, lookToSaved, lookFromSaved, MOUNT, isMountId,
} from './vehicles-data.js';
import { isMountId } from './vehicles-data.js';
import { makeAnyPet, PET_ITEMS, strideOf } from './critters.js';
import { VEHICLES, VEH_IDS, vehByN, VEH_COLORS, FLAMES, SLOT_ITEMS, defaultLook, lookCode, parseLook } from './vehicles-data.js';

const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const DARK = '#2F2C2C', STEEL = '#B7B4AC', GLASS = () => toon('#BFE8F8', { transparent: true, opacity: 0.55 });
function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, typeof mat === 'string' ? toon(mat) : mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), c, x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mk(new THREE.SphereGeometry(r, 14, 10), c, x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
const cyl = (g, rt, rb, h, c, x, y, z, n = 12) => { const o = mk(new THREE.CylinderGeometry(rt, rb, h, n), c, x, y, z); g.add(o); return o; };
// 두 점을 잇는 막대
function rod(g, a, b, r, c) {
  const d = V().subVectors(b, a);
  const o = mk(new THREE.CylinderGeometry(r, r, d.length(), 8), c);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(UP, d.normalize());
  g.add(o);
  return o;
}
// 유리 (그림자 없이)
function glass(g, w, h, x, y, z, tilt) {
  const o = mk(new THREE.BoxGeometry(w, h, 0.03), GLASS(), x, y, z);
  o.rotation.x = tilt;
  o.castShadow = false;
  g.add(o);
  return o;
}

// ---------- 바퀴 ----------
// 바퀴 모양 번호 (SLOT_ITEMS.w): 0 처음, 1 별, 2 꽃, 3 무지개, 4 불꽃, 5 황금
const RAINBOW = ['#EF5B5B', '#F49A4C', '#F7C948', '#6CC24A', '#4FA9DE', '#9A72D8'];
const WSTYLE = [null,
  { rim: '#F7C948', spoke: '#F7C948', cap: 'star' },
  { rim: '#F48FB8', spoke: '#FFFFFF', cap: 'flower' },
  { rim: 'rainbow', spoke: '#FFFFFF', cap: 'rainbow' },
  { rim: '#FF5A2A', spoke: '#FFC23F', cap: 'fire' },
  { rim: '#E9B949', spoke: '#E9B949', cap: 'gold' }];
// 바퀴 가운데 장식 (x 쪽을 본다: side +1이면 +x, -1이면 -x). 납작한 그림을 바퀴 옆에 붙인다
function star(r0, r1, n) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r1 : r0; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  return new THREE.ShapeGeometry(s);
}
function wheelCap(kind, rad, side, x) {
  const g = new THREE.Group();
  const flat = (geo, c, z = 0) => { const o = mk(geo, c); o.position.z = z; o.castShadow = false; g.add(o); return o; };
  if (kind === 'star') { flat(new THREE.CircleGeometry(rad, 16), '#FFF3B0'); flat(star(rad * 0.95, rad * 0.42, 5), '#F7B90F', 0.004); }
  else if (kind === 'flower') {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const p = flat(new THREE.CircleGeometry(rad * 0.4, 10), '#FF8FC0'); p.position.set(Math.cos(a) * rad * 0.55, Math.sin(a) * rad * 0.55, 0); }
    flat(new THREE.CircleGeometry(rad * 0.36, 10), '#FFD84D', 0.004);
  } else if (kind === 'rainbow') { for (let i = 0; i < 6; i++) flat(new THREE.CircleGeometry(rad, 4, (i / 6) * Math.PI * 2, Math.PI / 3), RAINBOW[i]); flat(new THREE.CircleGeometry(rad * 0.25, 10), '#FFFFFF', 0.004); }
  else if (kind === 'fire') { flat(new THREE.CircleGeometry(rad, 16), '#E8381E'); flat(star(rad * 0.92, rad * 0.5, 8), '#FF9A1F', 0.003); flat(new THREE.CircleGeometry(rad * 0.33, 10), '#FFE45C', 0.006); }
  else if (kind === 'gold') { flat(new THREE.CircleGeometry(rad, 16), '#E9B949'); flat(new THREE.RingGeometry(rad * 0.55, rad * 0.75, 16), '#B8861F', 0.003); flat(new THREE.CircleGeometry(rad * 0.25, 10), '#FFF3B0', 0.004); }
  g.rotation.y = side * Math.PI / 2;
  g.position.x = x;
  return g;
}
// 자전거·오토바이 바퀴: 굴러가는 축이 x (rotation.x로 돈다). 타이어, 바퀴 테, 바퀴살, 가운데 통. knob: 울퉁불퉁 고무
function wheel(r, tube, rim, spokes = 6, st = 0, knob = false) {
  const w = new THREE.Group();
  const S = WSTYLE[st];
  const tire = mk(new THREE.TorusGeometry(r - tube, tube, 8, 24), DARK);
  tire.rotation.y = Math.PI / 2;
  w.add(tire);
  if (knob) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const k = mk(new THREE.BoxGeometry(tube * 1.9, tube * 0.55, tube * 0.7), DARK, 0, Math.cos(a) * r, Math.sin(a) * r); k.rotation.x = -a; w.add(k); }
  const ringR = r - tube * 2.1, ringT = tube * 0.35;
  if (S && S.rim === 'rainbow') for (let i = 0; i < 6; i++) { const seg = mk(new THREE.TorusGeometry(ringR, ringT * 1.3, 6, 6, Math.PI / 3), RAINBOW[i]); seg.rotation.y = Math.PI / 2; seg.rotation.x = (i / 6) * Math.PI * 2; w.add(seg); }
  else { const ring = mk(new THREE.TorusGeometry(ringR, ringT * (S ? 1.3 : 1), 6, 20), S ? S.rim : rim); ring.rotation.y = Math.PI / 2; w.add(ring); }
  for (let i = 0; i < spokes; i++) {
    const s = mk(new THREE.BoxGeometry(0.02, (r - tube * 2) * 2, 0.02), S ? S.spoke : rim);
    s.rotation.x = (i / spokes) * Math.PI;
    w.add(s);
  }
  const hub = mk(new THREE.CylinderGeometry(tube * 0.9, tube * 0.9, 0.1, 10), S ? S.rim === 'rainbow' ? '#FFFFFF' : S.rim : rim);
  hub.rotation.z = Math.PI / 2;
  w.add(hub);
  if (S) for (const sd of [-1, 1]) w.add(wheelCap(S.cap, Math.max(0.07, r * 0.36), sd, sd * 0.052));
  mergeColored(w, VC);
  return w;
}
// 자동차 바퀴: 굵은 고무와 휠 (모양 번호에 따라 휠 무늬가 바뀐다)
function carWheel(r, w0, st = 0) {
  const w = new THREE.Group();
  const tire = mk(new THREE.CylinderGeometry(r, r, w0, 18), DARK);
  tire.rotation.z = Math.PI / 2;
  w.add(tire);
  const S = WSTYLE[st];
  for (const s of [-1, 1]) {
    if (S) w.add(wheelCap(S.cap, r * 0.62, s, s * (w0 / 2 + 0.006)));
    else {
      const cap = mk(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.02, 14), '#F4F1EA', s * (w0 / 2 + 0.005), 0, 0);
      cap.rotation.z = Math.PI / 2;
      w.add(cap);
      const nut = mk(new THREE.CylinderGeometry(r * 0.18, r * 0.18, 0.03, 8), STEEL, s * (w0 / 2 + 0.015), 0, 0);
      nut.rotation.z = Math.PI / 2;
      w.add(nut);
    }
  }
  // 굴러가는 것이 보이게 고무에 작은 점 하나
  w.add(mk(new THREE.BoxGeometry(w0 + 0.03, r * 0.22, r * 0.12), S ? (S.rim === 'rainbow' ? '#FFFFFF' : S.rim) : '#E9B949', 0, r * 0.86, 0));
  mergeColored(w, VC);
  return w;
}

// ---------- 모형 ----------
// 돌려주는 모양: root(주민 발밑에 붙인다), userData: kind(타는 자세), wheels(굴리는 바퀴와 반지름), front(핸들 쪽, 꺾는 축이 y),
// crank(자전거 페달), lift(주민 몸을 올리는 높이), seatZ(앉는 앞뒤 자리), steerK(핸들이 꺾이는 정도), tilt(몸을 숙이는 정도),
// stickers(무늬를 붙이는 곳 [x, y, z, 보는 쪽(+1 +x, -1 -x, 0 -z), 크기]), anchors(꾸미개 다는 곳: back 뒤, front 앞(앞 묶음 안이면 inFront))
// look이 없으면 그 칸의 처음 종류와 처음 모양. n 4는 빌린 자전거
export function makeVehicle(n, look) {
  if (n === 4) return makeBike({ col: '#6CC24A', rent: true, st: 0 });
  let L = typeof look === 'string' ? parseLook(look) : look;
  if (!L || !VEHICLES[L.t] || VEHICLES[L.t].n !== n) { const base = vehByN(n); L = defaultLook(base ? VEH_IDS.find((id) => VEHICLES[id] === base) : 'vh_bike'); }
  const d = VEHICLES[L.t], col = (VEH_COLORS[L.c] || VEH_COLORS[d.color])[0];
  const o = { col, st: L.w };
  const g = d.model === 'bike' ? makeBike(o) : d.model === 'mtb' ? makeBike({ ...o, mtb: true }) : d.model === 'tri' ? makeTri(o)
    : d.model === 'scooter' ? makeScooter(o) : d.model === 'sportbike' ? makeSportbike(o) : d.model === 'dirt' ? makeDirt(o)
      : d.model === 'sport' ? makeSport(o) : d.model === 'jeep' ? makeJeep(o) : d.model === 'police' ? makeRoadster({ ...o, police: true })
        : d.model === 'fire' ? makeFire(o) : d.model === 'truck' ? makeTruck(o) : d.model === 'racer' ? makeRacer(o) : makeRoadster(o);
  addSticker(g, L.s);
  addDeco(g, L.d, col);
  g.userData.look = L;
  g.userData.code = lookCode(L);
  g.userData.flame = L.f;
  g.userData.horn = L.h;
  g.traverse((o) => { if (o.isMesh) o.userData.pick = null; });
  return g;
}
function finish(g, parts) {
  mergeColored(parts.frame, VC);
  g.add(parts.frame);
  g.userData = { ...g.userData, tilt: 0.14, ...parts.data };
  g.userData.isVehicle = true;
  return g;
}

// 자전거 (빌린 자전거, 산악자전거도). o: { col, st 바퀴 모양, rent, mtb }
function makeBike({ col, st = 0, rent = false, mtb = false }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.25, AY = 0.25, ZR = -0.44, ZF = 0.44, TB = mtb ? 1.35 : 1;
  const BB = V(0, 0.27, -0.04), SEAT = V(0, 0.56, -0.17), HEAD = V(0, 0.6, 0.31), HEADB = V(0, 0.46, 0.35);
  rod(frame, BB, SEAT, 0.032 * TB, col); // 안장 대
  rod(frame, mtb ? V(0, 0.5, -0.15) : V(0, 0.52, -0.16), HEAD, 0.03 * TB, col); // 윗대
  rod(frame, BB, HEADB, 0.034 * TB, col); // 아랫대
  for (const s of [-1, 1]) {
    rod(frame, V(s * 0.04, BB.y, BB.z), V(s * 0.05, AY, ZR), 0.018 * TB, col); // 체인 쪽
    rod(frame, V(s * 0.03, 0.52, -0.16), V(s * 0.05, AY, ZR), 0.018 * TB, col);
  }
  box(frame, 0.035, 0.05, 0.28, STEEL, 0.07, AY + 0.01, (BB.z + ZR) / 2); // 체인 덮개
  ball(frame, 0.09, '#5A3D2B', 0, 0.6, -0.19, 0.95, 0.45, 1.6); // 안장
  if (!mtb) { // 흙받이 (산악자전거는 없다)
    const fender = mk(new THREE.TorusGeometry(R + 0.03, 0.025, 6, 16, Math.PI * 0.6), col);
    fender.rotation.y = Math.PI / 2;
    fender.rotation.x = Math.PI * 0.12;
    fender.position.set(0, AY, ZR);
    frame.add(fender);
  }
  const rear = wheel(R, mtb ? 0.05 : 0.035, '#D9D6CF', 6, st, mtb);
  rear.position.set(0, AY, ZR);
  g.add(rear);
  // 앞: 핸들, 앞바퀴 받침, 앞바퀴 (같이 꺾인다)
  const front = new THREE.Group();
  front.position.copy(HEADB);
  const fr = new THREE.Group();
  for (const s of [-1, 1]) {
    rod(fr, V(s * 0.045, 0.02, 0), V(s * 0.05, AY - HEADB.y, ZF - HEADB.z), mtb ? 0.03 : 0.02, STEEL);
    if (mtb) rod(fr, V(s * 0.047, -0.02, 0.01), V(s * 0.049, -0.12, 0.03), 0.038, DARK); // 앞 받침 (출렁이는 통)
  }
  rod(fr, V(0, 0, 0), V(0, 0.34, -0.04), 0.026, STEEL); // 핸들 대
  rod(fr, V(mtb ? -0.3 : -0.25, 0.34, -0.06), V(mtb ? 0.3 : 0.25, 0.34, -0.06), 0.02, mtb ? DARK : STEEL); // 핸들
  for (const s of [-1, 1]) { const gr = mk(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), DARK, s * (mtb ? 0.27 : 0.23), 0.34, -0.06); gr.rotation.z = Math.PI / 2; fr.add(gr); }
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
  const fw = wheel(R, mtb ? 0.05 : 0.035, '#D9D6CF', 6, st, mtb);
  fw.position.set(0, AY - HEADB.y, ZF - HEADB.z);
  front.add(fw);
  g.add(front);
  // 페달 (굴리는 대로 돈다)
  const crank = new THREE.Group();
  crank.position.copy(BB);
  box(crank, 0.03, 0.2, 0.03, STEEL, 0.08, 0, 0);
  box(crank, 0.03, 0.2, 0.03, STEEL, -0.08, 0, 0);
  for (const [s, y] of [[1, 0.1], [-1, -0.1]]) box(crank, 0.1, 0.025, 0.06, DARK, s * 0.12, y, 0);
  const gear = mk(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 14), STEEL, 0.06, 0, 0);
  gear.rotation.z = Math.PI / 2;
  crank.add(gear);
  g.add(crank);
  return finish(g, { frame, data: {
    kind: rent ? 'rent' : 'bike', wheels: [[rear, R], [fw, R]], front, crank, lift: 0.26, seatZ: -0.17, steerK: 0.5,
    // 무늬는 세모 틀 안에 다는 작은 가방 옆에, 꾸미개는 뒷바퀴 위 짐받이(back)와 핸들 앞(front)
    bag: [0, 0.41, 0.06], stickers: [[0.024, 0.41, 0.06, 1, 0.13], [-0.024, 0.41, 0.06, -1, 0.13]],
    anchors: { back: [0, 0.6, -0.44], rack: true, front: [0, 0.3, 0.12], inFront: true, w: 0.5 },
  } });
}

// 세발자전거: 큰 앞바퀴에 페달이 달렸고, 뒤에 작은 바퀴 둘
function makeTri({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const RF = 0.25, RR = 0.15, ZF = 0.42, ZR = -0.4, XR = 0.3;
  rod(frame, V(0, 0.56, 0.28), V(0, 0.32, -0.08), 0.04, col); // 굽은 몸대
  rod(frame, V(0, 0.32, -0.08), V(0, RR + 0.02, ZR + 0.06), 0.04, col);
  rod(frame, V(-XR, RR, ZR), V(XR, RR, ZR), 0.025, STEEL); // 뒷바퀴 축
  box(frame, 0.5, 0.05, 0.24, col, 0, RR + 0.08, ZR - 0.02); // 뒤 발판
  box(frame, 0.4, 0.17, 0.16, col, 0, RR + 0.19, ZR - 0.06); // 뒤 짐통 (무늬를 붙이는 곳)
  rod(frame, V(0, 0.32, -0.08), V(0, 0.42, -0.12), 0.03, STEEL); // 안장 대
  ball(frame, 0.1, '#5A3D2B', 0, 0.45, -0.13, 1.1, 0.45, 1.2); // 안장
  box(frame, 0.22, 0.16, 0.04, '#5A3D2B', 0, 0.55, -0.24); // 등받이
  const wheels = [];
  for (const s of [-1, 1]) { const w = wheel(RR, 0.04, '#D9D6CF', 5, st); w.position.set(s * XR, RR, ZR); g.add(w); wheels.push([w, RR]); }
  // 앞: 핸들, 앞바퀴, 페달 (같이 꺾인다)
  const front = new THREE.Group();
  front.position.set(0, 0.56, 0.3);
  const fr = new THREE.Group();
  for (const s of [-1, 1]) rod(fr, V(s * 0.05, 0, 0), V(s * 0.06, RF - 0.56, ZF - 0.3), 0.022, STEEL);
  rod(fr, V(0, 0, 0), V(0, 0.2, -0.03), 0.025, STEEL);
  rod(fr, V(-0.24, 0.2, -0.04), V(0.24, 0.2, -0.04), 0.02, STEEL);
  for (const s of [-1, 1]) {
    const gr = mk(new THREE.CylinderGeometry(0.032, 0.032, 0.1, 8), col, s * 0.22, 0.2, -0.04); gr.rotation.z = Math.PI / 2; fr.add(gr);
    for (let i = 0; i < 3; i++) { const rb = box(fr, 0.012, 0.16, 0.012, RAINBOW[(i * 2 + (s > 0 ? 1 : 0)) % 6], s * (0.28 + i * 0.012), 0.12, -0.04); rb.rotation.z = s * 0.25; } // 핸들 끝 리본
  }
  mergeColored(fr, VC);
  front.add(fr);
  const fw = wheel(RF, 0.045, '#D9D6CF', 6, st);
  fw.position.set(0, RF - 0.56, ZF - 0.3);
  front.add(fw);
  const crank = new THREE.Group();
  crank.position.set(0, RF - 0.56, ZF - 0.3);
  for (const s of [-1, 1]) { box(crank, 0.025, 0.15, 0.025, STEEL, s * 0.09, 0, 0).position.y = s * 0.06; box(crank, 0.08, 0.02, 0.05, DARK, s * 0.13, s * 0.12, 0); }
  front.add(crank);
  g.add(front);
  wheels.push([fw, RF]);
  return finish(g, { frame, data: {
    kind: 'bike', wheels, front, crank, lift: 0.1, seatZ: -0.12, steerK: 0.6, legX: -1.15,
    stickers: [[0, RR + 0.19, ZR - 0.145, 0, 0.14]],
    anchors: { back: [0, RR + 0.28, ZR - 0.06], front: [0, 0.12, 0.12], inFront: true, w: 0.45 },
  } });
}

// 오토바이 (스쿠터)
function makeScooter({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.27, AY = 0.27, ZR = -0.56, ZF = 0.56;
  ball(frame, 0.3, col, 0, 0.5, -0.06, 0.95, 0.62, 1.55); // 몸통
  ball(frame, 0.2, col, 0, 0.62, 0.38, 0.9, 1.25, 0.7); // 앞 덮개
  ball(frame, 0.17, DARK, 0, 0.68, -0.2, 1.15, 0.38, 1.9); // 안장
  ball(frame, 0.08, '#FFF6D6', 0, 0.78, 0.5, 1, 1, 0.55); // 앞불
  box(frame, 0.34, 0.04, 0.5, '#5A5656', 0, 0.3, 0.1); // 발판
  rod(frame, V(0.16, 0.33, -0.3), V(0.18, 0.4, -0.78), 0.05, '#C9C6BF'); // 배기관
  ball(frame, 0.055, '#5A5656', 0.18, 0.4, -0.8);
  ball(frame, 0.07, '#F28A3C', 0, 0.55, -0.62); // 뒷불
  for (const [z, a] of [[ZR, 0.15], [ZF, -0.55]]) { // 흙받이
    const f = mk(new THREE.TorusGeometry(R + 0.04, 0.045, 6, 16, Math.PI * 0.7), col);
    f.rotation.y = Math.PI / 2;
    f.rotation.x = a;
    f.position.set(0, AY, z);
    frame.add(f);
  }
  const rear = wheel(R, 0.075, '#C9C6BF', 5, st);
  rear.position.set(0, AY, ZR);
  g.add(rear);
  const front = new THREE.Group();
  front.position.set(0, 0.62, 0.44);
  const fr = new THREE.Group();
  for (const s of [-1, 1]) rod(fr, V(s * 0.08, 0, 0), V(s * 0.08, AY - 0.62, ZF - 0.44), 0.03, '#C9C6BF');
  rod(fr, V(0, 0, 0), V(0, 0.32, -0.04), 0.03, '#C9C6BF');
  rod(fr, V(-0.3, 0.32, -0.05), V(0.3, 0.32, -0.05), 0.025, '#C9C6BF');
  for (const s of [-1, 1]) {
    const gr = mk(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), DARK, s * 0.28, 0.32, -0.05);
    gr.rotation.z = Math.PI / 2;
    fr.add(gr);
    rod(fr, V(s * 0.2, 0.32, -0.05), V(s * 0.27, 0.5, -0.02), 0.012, '#5A5656'); // 거울 대
    const mr = mk(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), '#BFE8F8', s * 0.28, 0.52, -0.02);
    mr.rotation.x = Math.PI / 2;
    fr.add(mr);
  }
  mergeColored(fr, VC);
  front.add(fr);
  const fw = wheel(R, 0.075, '#C9C6BF', 5, st);
  fw.position.set(0, AY - 0.62, ZF - 0.44);
  front.add(fw);
  g.add(front);
  return finish(g, { frame, data: {
    kind: 'moto', wheels: [[rear, R], [fw, R]], front, lift: 0.36, seatZ: -0.2, steerK: 0.4,
    stickers: [[0.29, 0.5, -0.12, 1, 0.22], [-0.29, 0.5, -0.12, -1, 0.22]],
    anchors: { back: [0, 0.7, -0.55], front: [0, 0.12, 0.17], inFront: true, w: 0.55 },
  } });
}

// 경주용 오토바이: 매끈한 덮개, 낮은 핸들, 몸을 숙이고 탄다
function makeSportbike({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.27, AY = 0.27, ZR = -0.6, ZF = 0.6;
  ball(frame, 0.3, col, 0, 0.55, 0.08, 0.82, 0.78, 1.85); // 앞 덮개
  ball(frame, 0.2, col, 0, 0.7, -0.42, 0.78, 0.62, 1.7); // 꼬리
  ball(frame, 0.13, DARK, 0, 0.78, -0.22, 1.1, 0.4, 1.8); // 안장
  ball(frame, 0.2, '#3A3640', 0, 0.42, -0.08, 0.9, 0.85, 1.2); // 엔진
  ball(frame, 0.07, '#FFF6D6', 0, 0.66, 0.6, 1.4, 0.8, 0.5); // 앞불
  ball(frame, 0.05, '#F05A5A', 0, 0.74, -0.75, 1.4, 0.8, 0.6); // 뒷불
  glass(frame, 0.32, 0.2, 0, 0.88, 0.42, -0.75); // 바람막이
  rod(frame, V(0.13, 0.42, -0.25), V(0.16, 0.6, -0.82), 0.045, '#C9C6BF'); // 배기관
  const rear = wheel(R, 0.075, '#5A5656', 6, st);
  rear.position.set(0, AY, ZR);
  g.add(rear);
  rod(frame, V(0.09, 0.45, -0.2), V(0.09, AY, ZR), 0.03, '#5A5656'); // 뒷바퀴 팔
  const front = new THREE.Group();
  front.position.set(0, 0.72, 0.4);
  const fr = new THREE.Group();
  for (const s of [-1, 1]) {
    rod(fr, V(s * 0.08, 0, 0), V(s * 0.08, AY - 0.72, ZF - 0.4), 0.032, '#E9B949'); // 금빛 앞 받침
    rod(fr, V(s * 0.08, 0.02, -0.02), V(s * 0.24, 0.0, -0.1), 0.022, '#5A5656'); // 낮은 핸들
    const gr = mk(new THREE.CylinderGeometry(0.032, 0.032, 0.1, 8), DARK, s * 0.26, -0.005, -0.11); gr.rotation.z = Math.PI / 2; fr.add(gr);
  }
  mergeColored(fr, VC);
  front.add(fr);
  const fw = wheel(R, 0.07, '#5A5656', 6, st);
  fw.position.set(0, AY - 0.72, ZF - 0.4);
  front.add(fw);
  g.add(front);
  return finish(g, { frame, data: {
    kind: 'moto', wheels: [[rear, R], [fw, R]], front, lift: 0.42, seatZ: -0.24, steerK: 0.35, tilt: 0.42,
    stickers: [[0.245, 0.55, 0.12, 1, 0.24], [-0.245, 0.55, 0.12, -1, 0.24]],
    anchors: { back: [0, 0.8, -0.66], front: [0, 0.02, 0.16], inFront: true, w: 0.5 },
  } });
}

// 산악 오토바이: 키가 크고 울퉁불퉁 바퀴, 높은 앞 흙받이, 옆 번호판
function makeDirt({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.31, AY = 0.31, ZR = -0.62, ZF = 0.62;
  ball(frame, 0.24, col, 0, 0.74, 0.14, 0.75, 0.62, 1.25); // 기름통
  box(frame, 0.2, 0.07, 0.72, DARK, 0, 0.88, -0.22); // 긴 안장
  box(frame, 0.24, 0.24, 0.3, '#3A3640', 0, 0.5, 0.02); // 엔진
  for (const s of [-1, 1]) box(frame, 0.02, 0.22, 0.32, '#F4F1EA', s * 0.115, 0.7, -0.34); // 옆 번호판 (무늬를 붙이는 곳)
  const rf = box(frame, 0.16, 0.035, 0.62, col, 0, 0.86, -0.72); // 뒤 흙받이
  rf.rotation.x = -0.25;
  rod(frame, V(0.12, 0.55, -0.05), V(0.15, 0.8, -0.6), 0.04, '#C9C6BF'); // 높은 배기관
  rod(frame, V(0, 0.56, -0.1), V(0, AY, ZR), 0.035, '#5A5656');
  const rear = wheel(R, 0.08, '#5A5656', 6, st, true);
  rear.position.set(0, AY, ZR);
  g.add(rear);
  const front = new THREE.Group();
  front.position.set(0, 0.86, 0.4);
  const fr = new THREE.Group();
  for (const s of [-1, 1]) rod(fr, V(s * 0.08, 0, 0), V(s * 0.08, AY - 0.86, ZF - 0.4), 0.034, '#C9C6BF');
  rod(fr, V(0, 0, 0), V(0, 0.14, -0.03), 0.028, '#C9C6BF');
  rod(fr, V(-0.32, 0.16, -0.05), V(0.32, 0.16, -0.05), 0.022, DARK);
  for (const s of [-1, 1]) { const gr = mk(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 8), col, s * 0.3, 0.16, -0.05); gr.rotation.z = Math.PI / 2; fr.add(gr); }
  const ff = box(fr, 0.16, 0.035, 0.5, col, 0, -0.18, 0.28); // 높은 앞 흙받이
  ff.rotation.x = 0.2;
  ball(fr, 0.1, '#F4F1EA', 0, 0.02, 0.08, 1.4, 1.1, 0.3); // 앞 번호판
  mergeColored(fr, VC);
  front.add(fr);
  const fw = wheel(R, 0.08, '#5A5656', 6, st, true);
  fw.position.set(0, AY - 0.86, ZF - 0.4);
  front.add(fw);
  g.add(front);
  return finish(g, { frame, data: {
    kind: 'moto', wheels: [[rear, R], [fw, R]], front, lift: 0.5, seatZ: -0.18, steerK: 0.45, tilt: 0.2,
    stickers: [[0.128, 0.7, -0.34, 1, 0.19], [-0.128, 0.7, -0.34, -1, 0.19]],
    anchors: { back: [0, 0.98, -0.78], front: [0, 0.2, 0.2], inFront: true, w: 0.5 },
  } });
}

// 자동차 (지붕 없는 꼬마 자동차). police면 경찰차: 아래는 검정, 위는 몸 색, 의자 뒤 활대에 빨강·파랑 경광등, 덮개에 '경찰'
function makeRoadster({ col, st = 0, police = false }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.24, AY = 0.24, XW = 0.56, ZR = -0.64, ZF = 0.64;
  box(frame, 1.08, 0.3, 1.86, police ? DARK : col, 0, 0.36, 0); // 아래 몸통
  ball(frame, 0.5, col, 0, 0.46, 0.62, 1.06, 0.34, 0.75); // 앞 덮개 (둥글게)
  ball(frame, 0.5, col, 0, 0.47, -0.62, 1.06, 0.36, 0.7); // 뒤
  for (const s of [-1, 1]) box(frame, 0.07, 0.2, 0.86, col, s * 0.505, 0.58, -0.08); // 옆판 (앉는 곳 둘레)
  if (!police) box(frame, 0.16, 0.012, 1.0, '#FFFDF7', 0, 0.635, 0.55); // 줄무늬
  box(frame, 0.9, 0.08, 0.5, police ? '#3A3640' : '#B9443A', 0, 0.52, -0.12); // 의자 방석
  box(frame, 0.9, 0.36, 0.1, police ? '#3A3640' : '#B9443A', 0, 0.7, -0.4); // 등받이
  glass(frame, 0.92, 0.3, 0, 0.78, 0.32, -0.35); // 앞 유리
  for (const s of [-1, 1]) rod(frame, V(s * 0.47, 0.62, 0.36), V(s * 0.47, 0.92, 0.27), 0.02, '#5A5656');
  rod(frame, V(-0.47, 0.92, 0.27), V(0.47, 0.92, 0.27), 0.02, '#5A5656');
  rod(frame, V(0, 0.5, 0.42), V(0, 0.66, 0.24), 0.025, '#5A5656');
  const sw = mk(new THREE.TorusGeometry(0.12, 0.022, 6, 16), DARK, 0, 0.68, 0.22);
  sw.rotation.x = -0.9;
  frame.add(sw);
  for (const z of [0.98, -0.98]) box(frame, 1.0, 0.1, 0.08, '#E8E4DA', 0, 0.26, z); // 범퍼
  for (const s of [-1, 1]) {
    ball(frame, 0.08, '#FFF6D6', s * 0.33, 0.47, 0.93, 1, 1, 0.5); // 앞불
    ball(frame, 0.06, '#F05A5A', s * 0.38, 0.44, -0.95, 1, 1, 0.5); // 뒷불
  }
  box(frame, 0.3, 0.1, 0.015, '#FFFDF7', 0, 0.37, -0.95); // 번호판
  let blink = null;
  if (police) {
    // 의자 뒤 활대와 경광등 (번갈아 빛난다)
    for (const s of [-1, 1]) rod(frame, V(s * 0.46, 0.62, -0.5), V(s * 0.46, 1.12, -0.5), 0.025, '#5A5656');
    rod(frame, V(-0.46, 1.12, -0.5), V(0.46, 1.12, -0.5), 0.025, '#5A5656');
    const red = new THREE.MeshToonMaterial({ color: '#F0403A', gradientMap: toonGradient(), emissive: new THREE.Color('#F0403A'), emissiveIntensity: 0.9 });
    const blue = new THREE.MeshToonMaterial({ color: '#3A6BF0', gradientMap: toonGradient(), emissive: new THREE.Color('#3A6BF0'), emissiveIntensity: 0.2 });
    const lr = mk(new THREE.BoxGeometry(0.34, 0.12, 0.14), red, -0.2, 1.2, -0.5), lb = mk(new THREE.BoxGeometry(0.34, 0.12, 0.14), blue, 0.2, 1.2, -0.5);
    lr.userData.noMerge = lb.userData.noMerge = true;
    g.add(lr, lb);
    blink = [red, blue];
    const t = textPlane('경찰', 0.5, 0.2, '#2F2C2C');
    t.position.set(0, 0.632, 0.62); t.rotation.set(-Math.PI / 2 + 0.12, 0, Math.PI); // 뒤에서(타는 아이 쪽에서) 바로 읽힌다
    g.add(t);
  }
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [ZR, ZF]) { const w = carWheel(R, 0.18, st); w.position.set(sx * XW, AY, z); g.add(w); wheels.push([w, R]); }
  return finish(g, { frame, data: {
    kind: 'car', wheels, front: null, lift: 0.14, seatZ: -0.12, steerK: 0, blink,
    stickers: [[0.545, 0.37, 0.2, 1, 0.3], [-0.545, 0.37, 0.2, -1, 0.3]],
    anchors: { back: [0, 0.62, -0.74], front: [0, 0.64, 0.74], w: 1.0 },
  } });
}

// 스포츠카: 납작하고 날렵한 몸, 낮은 앞 유리, 옆 바람구멍
function makeSport({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.23, AY = 0.23, XW = 0.58, ZR = -0.68, ZF = 0.7;
  box(frame, 1.12, 0.22, 2.02, col, 0, 0.32, 0); // 아래 몸통
  const nose = box(frame, 1.06, 0.12, 0.62, col, 0, 0.45, 0.66); // 앞 덮개 (앞으로 낮아진다)
  nose.rotation.x = 0.16;
  box(frame, 1.08, 0.16, 0.66, col, 0, 0.48, -0.66); // 뒤 덮개
  for (const s of [-1, 1]) {
    box(frame, 0.05, 0.08, 1.3, DARK, s * 0.565, 0.22, 0); // 옆 문턱
    box(frame, 0.02, 0.1, 0.26, DARK, s * 0.562, 0.36, -0.34); // 바람구멍
    box(frame, 0.2, 0.05, 0.02, '#FFF6D6', s * 0.33, 0.43, 1.01); // 앞불 (가늘게)
    box(frame, 0.24, 0.05, 0.02, '#F05A5A', s * 0.3, 0.48, -1.0); // 뒷불
  }
  box(frame, 0.86, 0.06, 0.48, DARK, 0, 0.44, -0.1); // 의자 방석
  box(frame, 0.86, 0.3, 0.08, DARK, 0, 0.58, -0.36); // 등받이
  glass(frame, 0.96, 0.2, 0, 0.6, 0.28, -0.75); // 낮은 앞 유리
  const sw = mk(new THREE.TorusGeometry(0.11, 0.02, 6, 16), DARK, 0, 0.58, 0.16);
  sw.rotation.x = -1.0;
  frame.add(sw);
  rod(frame, V(0, 0.44, 0.3), V(0, 0.56, 0.18), 0.022, '#5A5656');
  box(frame, 1.1, 0.06, 0.08, '#3A3640', 0, 0.22, 1.02); // 앞 아래 날개
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [ZR, ZF]) { const w = carWheel(R, 0.2, st); w.position.set(sx * XW, AY, z); g.add(w); wheels.push([w, R]); }
  return finish(g, { frame, data: {
    kind: 'car', wheels, front: null, lift: 0.06, seatZ: -0.12, steerK: 0,
    stickers: [[0.565, 0.31, 0.2, 1, 0.24], [-0.565, 0.31, 0.2, -1, 0.24]],
    anchors: { back: [0, 0.56, -0.86], front: [0, 0.52, 0.78], w: 1.02 },
  } });
}

// 지프: 높은 몸, 큰 바퀴, 의자 뒤 막대, 뒤 예비 바퀴
function makeJeep({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.31, AY = 0.31, XW = 0.6, ZR = -0.62, ZF = 0.66;
  box(frame, 1.12, 0.34, 1.78, col, 0, 0.56, 0); // 몸통
  box(frame, 1.02, 0.1, 0.56, col, 0, 0.77, 0.6); // 덮개
  box(frame, 0.84, 0.26, 0.04, DARK, 0, 0.6, 0.9); // 앞 창살
  for (let i = 0; i < 5; i++) box(frame, 0.05, 0.22, 0.02, '#5A5656', -0.28 + i * 0.14, 0.6, 0.925);
  for (const s of [-1, 1]) {
    ball(frame, 0.08, '#FFF6D6', s * 0.36, 0.72, 0.9, 1, 1, 0.45); // 둥근 앞불
    box(frame, 0.18, 0.05, 0.9, DARK, s * 0.58, 0.38, 0.02); // 발판
    ball(frame, 0.05, '#F05A5A', s * 0.42, 0.62, -0.9, 1, 1, 0.5);
  }
  for (const z of [0.95, -0.92]) box(frame, 1.1, 0.12, 0.08, '#3A3640', 0, 0.4, z); // 범퍼
  box(frame, 0.9, 0.08, 0.5, '#5A3D2B', 0, 0.76, -0.12); // 의자
  box(frame, 0.9, 0.34, 0.1, '#5A3D2B', 0, 0.94, -0.38);
  // 앞 유리 틀 (곧게 선)
  for (const s of [-1, 1]) rod(frame, V(s * 0.5, 0.82, 0.32), V(s * 0.5, 1.16, 0.3), 0.025, '#3A3640');
  rod(frame, V(-0.5, 1.16, 0.3), V(0.5, 1.16, 0.3), 0.025, '#3A3640');
  glass(frame, 0.96, 0.3, 0, 1.0, 0.31, -0.08);
  // 의자 뒤 막대
  for (const s of [-1, 1]) rod(frame, V(s * 0.5, 0.74, -0.5), V(s * 0.5, 1.32, -0.5), 0.035, '#3A3640');
  rod(frame, V(-0.5, 1.32, -0.5), V(0.5, 1.32, -0.5), 0.035, '#3A3640');
  rod(frame, V(0, 0.74, 0.22), V(0, 0.9, 0.08), 0.025, '#5A5656');
  const sw = mk(new THREE.TorusGeometry(0.12, 0.022, 6, 16), DARK, 0, 0.92, 0.06);
  sw.rotation.x = -0.9;
  frame.add(sw);
  const spare = carWheel(0.26, 0.18, st); // 뒤 예비 바퀴
  spare.rotation.y = Math.PI / 2;
  spare.position.set(0, 0.68, -0.99);
  frame.add(spare);
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [ZR, ZF]) { const w = carWheel(R, 0.24, st); w.position.set(sx * XW, AY, z); g.add(w); wheels.push([w, R]); }
  return finish(g, { frame, data: {
    kind: 'car', wheels, front: null, lift: 0.38, seatZ: -0.12, steerK: 0,
    stickers: [[0.565, 0.56, 0.2, 1, 0.32], [-0.565, 0.56, 0.2, -1, 0.32]],
    anchors: { back: [0, 0.74, -0.78], front: [0, 0.83, 0.66], w: 1.0 },
  } });
}

// 소방차: 앞에 앉는 자리, 뒤에 장비 칸과 사다리, 빨간 경광등
function makeFire({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.27, AY = 0.27, XW = 0.6, ZR = -0.85, ZF = 0.78;
  box(frame, 1.16, 0.36, 2.36, col, 0, 0.46, -0.05); // 아래 몸통
  for (const s of [-1, 1]) box(frame, 0.01, 0.06, 2.3, '#F4F1EA', s * 0.585, 0.5, -0.05); // 하얀 줄
  box(frame, 1.06, 0.14, 0.4, col, 0, 0.7, 0.92); // 앞 덮개
  box(frame, 0.9, 0.08, 0.46, DARK, 0, 0.68, 0.38); // 의자
  box(frame, 0.9, 0.34, 0.08, DARK, 0, 0.86, 0.14); // 등받이 (뒤 장비 칸 앞)
  glass(frame, 0.96, 0.32, 0, 0.94, 0.74, -0.25);
  for (const s of [-1, 1]) rod(frame, V(s * 0.48, 0.74, 0.78), V(s * 0.48, 1.1, 0.7), 0.022, '#5A5656');
  rod(frame, V(0, 0.66, 0.74), V(0, 0.82, 0.58), 0.025, '#5A5656');
  const sw = mk(new THREE.TorusGeometry(0.12, 0.022, 6, 16), DARK, 0, 0.84, 0.56);
  sw.rotation.x = -0.9;
  frame.add(sw);
  box(frame, 1.1, 0.42, 1.08, col, 0, 0.85, -0.6); // 뒤 장비 칸
  for (const s of [-1, 1]) for (const z of [-0.85, -0.38]) box(frame, 0.02, 0.28, 0.36, '#D9D6CF', s * 0.555, 0.86, z); // 칸 문
  cyl(frame, 0.16, 0.16, 0.14, '#F4F1EA', 0.32, 1.13, -0.95, 14).rotation.z = Math.PI / 2; // 호스 감개
  // 사다리 (앞으로 살짝 올라간다)
  const lad = new THREE.Group();
  for (const s of [-1, 1]) rod(lad, V(s * 0.22, 0, -0.6), V(s * 0.22, 0, 0.95), 0.025, '#D9D6CF');
  for (let i = 0; i < 8; i++) rod(lad, V(-0.22, 0, -0.55 + i * 0.2), V(0.22, 0, -0.55 + i * 0.2), 0.018, '#D9D6CF');
  lad.position.set(0, 1.12, -0.55);
  lad.rotation.x = -0.06;
  frame.add(lad);
  for (const z of [1.14, -1.24]) box(frame, 1.08, 0.12, 0.08, '#E8E4DA', 0, 0.3, z); // 범퍼
  for (const s of [-1, 1]) { ball(frame, 0.07, '#FFF6D6', s * 0.36, 0.62, 1.12, 1, 1, 0.5); ball(frame, 0.06, '#F05A5A', s * 0.42, 0.6, -1.24, 1, 1, 0.5); }
  const red = new THREE.MeshToonMaterial({ color: '#F0403A', gradientMap: toonGradient(), emissive: new THREE.Color('#F0403A'), emissiveIntensity: 0.9 });
  const red2 = new THREE.MeshToonMaterial({ color: '#F0403A', gradientMap: toonGradient(), emissive: new THREE.Color('#F0403A'), emissiveIntensity: 0.2 });
  const l1 = mk(new THREE.SphereGeometry(0.08, 10, 8), red, -0.3, 1.12, -0.06), l2 = mk(new THREE.SphereGeometry(0.08, 10, 8), red2, 0.3, 1.12, -0.06);
  l1.userData.noMerge = l2.userData.noMerge = true;
  g.add(l1, l2);
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [ZR, ZF]) { const w = carWheel(R, 0.22, st); w.position.set(sx * XW, AY, z); g.add(w); wheels.push([w, R]); }
  return finish(g, { frame, data: {
    kind: 'car', wheels, front: null, lift: 0.3, seatZ: 0.36, steerK: 0, blink: [red, red2],
    stickers: [[0.585, 0.4, 0.3, 1, 0.3], [-0.585, 0.4, 0.3, -1, 0.3]],
    anchors: { back: [0, 1.06, -1.12], front: [0, 0.77, 0.98], w: 1.04 },
  } });
}

// 꼬마 트럭: 앞에 앉는 자리, 뒤에 짐칸 (과일 상자 둘)
function makeTruck({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const R = 0.27, AY = 0.27, XW = 0.6, ZR = -0.7, ZF = 0.64;
  box(frame, 1.12, 0.3, 2.1, col, 0, 0.44, -0.04); // 아래 몸통
  box(frame, 1.06, 0.18, 0.55, col, 0, 0.66, 0.74); // 덮개
  box(frame, 0.7, 0.16, 0.03, DARK, 0, 0.5, 1.02); // 앞 창살
  for (const s of [-1, 1]) { ball(frame, 0.07, '#FFF6D6', s * 0.38, 0.6, 1.01, 1, 1, 0.5); ball(frame, 0.05, '#F05A5A', s * 0.44, 0.58, -1.1, 1, 1, 0.5); }
  box(frame, 0.9, 0.08, 0.42, '#5A3D2B', 0, 0.64, 0.2); // 의자
  box(frame, 1.08, 0.42, 0.08, col, 0, 0.8, -0.04); // 등받이 겸 짐칸 앞벽
  glass(frame, 0.96, 0.3, 0, 0.88, 0.55, -0.25);
  for (const s of [-1, 1]) rod(frame, V(s * 0.48, 0.72, 0.58), V(s * 0.48, 1.03, 0.5), 0.022, '#5A5656');
  rod(frame, V(0, 0.62, 0.56), V(0, 0.78, 0.4), 0.025, '#5A5656');
  const sw = mk(new THREE.TorusGeometry(0.12, 0.022, 6, 16), DARK, 0, 0.8, 0.38);
  sw.rotation.x = -0.9;
  frame.add(sw);
  // 짐칸
  box(frame, 1.04, 0.04, 1.0, '#C99862', 0, 0.6, -0.58);
  for (const s of [-1, 1]) box(frame, 0.06, 0.26, 1.06, col, s * 0.53, 0.72, -0.58);
  box(frame, 1.08, 0.26, 0.06, col, 0, 0.72, -1.1);
  for (const [x, z, c] of [[-0.22, -0.4, '#EF5B5B'], [0.22, -0.78, '#F49A4C']]) { // 과일 상자
    box(frame, 0.34, 0.2, 0.28, '#C99862', x, 0.72, z);
    for (let i = 0; i < 4; i++) ball(frame, 0.055, c, x - 0.09 + (i % 2) * 0.18, 0.84, z - 0.06 + Math.floor(i / 2) * 0.12);
  }
  for (const z of [1.06, -1.14]) box(frame, 1.06, 0.1, 0.06, '#E8E4DA', 0, 0.3, z);
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [ZR, ZF]) { const w = carWheel(R, 0.22, st); w.position.set(sx * XW, AY, z); g.add(w); wheels.push([w, R]); }
  return finish(g, { frame, data: {
    kind: 'car', wheels, front: null, lift: 0.26, seatZ: 0.18, steerK: 0,
    stickers: [[0.565, 0.44, 0.42, 1, 0.3], [-0.565, 0.44, 0.42, -1, 0.3]],
    anchors: { back: [0, 0.86, -1.08], front: [0, 0.76, 0.86], w: 1.02 },
  } });
}

// 경주용 자동차: 좁은 몸, 밖으로 나온 바퀴, 앞 날개, 낮게 앉는다
function makeRacer({ col, st = 0 }) {
  const g = new THREE.Group(), frame = new THREE.Group();
  const RR = 0.29, RF = 0.23, XR = 0.62, XF = 0.6, ZR = -0.72, ZF = 0.76;
  box(frame, 0.5, 0.22, 1.7, col, 0, 0.3, -0.1); // 몸통
  ball(frame, 0.25, col, 0, 0.28, 0.82, 0.9, 0.5, 1.9); // 뾰족한 코
  for (const s of [-1, 1]) box(frame, 0.26, 0.2, 0.78, col, s * 0.36, 0.29, -0.22); // 옆 통
  box(frame, 1.26, 0.03, 0.24, '#3A3640', 0, 0.12, 1.24); // 앞 날개
  for (const s of [-1, 1]) box(frame, 0.02, 0.1, 0.26, col, s * 0.63, 0.16, 1.24);
  ball(frame, 0.2, col, 0, 0.5, -0.55, 0.9, 0.9, 1.6); // 엔진 덮개
  rod(frame, V(-0.2, 0.42, -0.36), V(0, 0.68, -0.36), 0.03, '#3A3640'); // 머리 받침 활대
  rod(frame, V(0.2, 0.42, -0.36), V(0, 0.68, -0.36), 0.03, '#3A3640');
  rod(frame, V(0, 0.32, -0.98), V(0, 0.4, -1.12), 0.06, '#5A5656'); // 배기관
  box(frame, 0.36, 0.04, 0.4, DARK, 0, 0.36, -0.08); // 의자
  const sw = mk(new THREE.TorusGeometry(0.09, 0.018, 6, 14), DARK, 0, 0.48, 0.22);
  sw.rotation.x = -1.1;
  frame.add(sw);
  // 바퀴를 잡는 막대
  for (const s of [-1, 1]) for (const [z, x] of [[ZR, XR], [ZF, XF]]) { rod(frame, V(s * 0.24, 0.36, z), V(s * (x - 0.1), 0.26, z), 0.018, '#3A3640'); rod(frame, V(s * 0.24, 0.22, z + 0.08), V(s * (x - 0.1), 0.22, z), 0.018, '#3A3640'); }
  const wheels = [];
  for (const sx of [-1, 1]) {
    const r = carWheel(RR, 0.28, st); r.position.set(sx * XR, RR, ZR); g.add(r); wheels.push([r, RR]);
    const f = carWheel(RF, 0.2, st); f.position.set(sx * XF, RF, ZF); g.add(f); wheels.push([f, RF]);
  }
  return finish(g, { frame, data: {
    kind: 'car', wheels, front: null, lift: -0.02, seatZ: -0.12, steerK: 0,
    stickers: [[0.495, 0.3, -0.2, 1, 0.2], [-0.495, 0.3, -0.2, -1, 0.2]],
    anchors: { back: [0, 0.62, -0.92], front: [0, 0.42, 0.98], w: 1.0 },
  } });
}

// ---------- 무늬 (옆에 붙이는 그림) ----------
const stickerMats = new Map();
function stickerMat(id) {
  if (stickerMats.has(id)) return stickerMats.get(id);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.lineJoin = 'round';
  const path = (pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
  const paint = (fill) => { x.strokeStyle = '#FFFFFF'; x.lineWidth = 14; x.stroke(); x.strokeStyle = '#2F2C2C'; x.lineWidth = 5; x.stroke(); x.fillStyle = fill; x.fill(); };
  if (id === 'vp_s_stripe') { for (const [o, f] of [[-26, '#FFFFFF'], [12, '#EF5B5B']]) { path([[20 + o, 118], [58 + o, 118], [118 + o, 10], [80 + o, 10]]); paint(f); } }
  else if (id === 'vp_s_heart') { x.beginPath(); x.moveTo(64, 112); x.bezierCurveTo(8, 76, 8, 20, 40, 18); x.bezierCurveTo(54, 17, 62, 28, 64, 36); x.bezierCurveTo(66, 28, 74, 17, 88, 18); x.bezierCurveTo(120, 20, 120, 76, 64, 112); x.closePath(); paint('#FF5F8A'); }
  else if (id === 'vp_s_star') { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 24 : 56; p.push([64 + Math.cos(a) * r, 68 + Math.sin(a) * r]); } path(p); paint('#FFD23F'); }
  else if (id === 'vp_s_num') { x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); paint('#FFFFFF'); x.fillStyle = '#2F2C2C'; x.font = 'bold 80px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('7', 64, 70); }
  else if (id === 'vp_s_fire') { path([[64, 8], [84, 46], [98, 30], [104, 76], [88, 112], [40, 112], [24, 76], [34, 44], [48, 60]]); paint('#FF6A1F'); path([[64, 52], [78, 80], [72, 108], [56, 108], [50, 82]]); x.fillStyle = '#FFE45C'; x.fill(); }
  else if (id === 'vp_s_bolt') { path([[72, 6], [26, 72], [58, 72], [46, 122], [102, 50], [68, 50], [84, 6]]); paint('#FFE14D'); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient(), transparent: true, alphaTest: 0.4 });
  stickerMats.set(id, m);
  return m;
}
const STICKERS = SLOT_ITEMS.s; // [없음, 줄무늬, 하트, 별, 번호 7, 불꽃, 번개]
function addSticker(g, si) {
  const id = STICKERS[si], u = g.userData;
  if (!id || !u.stickers) return;
  if (u.bag) { const b = box(g, 0.035, 0.15, 0.2, '#3A3640', ...u.bag); b.userData.noMerge = true; } // 자전거: 세모 틀 안 작은 가방
  for (const [x, y, z, face, s] of u.stickers) {
    const p = mk(new THREE.PlaneGeometry(s, s), stickerMat(id), x, y, z);
    p.castShadow = false;
    p.rotation.y = face === 1 ? Math.PI / 2 : face === -1 ? -Math.PI / 2 : Math.PI;
    g.add(p);
  }
}
// 글자 판 (경찰차 '경찰')
function textPlane(text, w, h, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = Math.round((256 * h) / w);
  const x = c.getContext('2d');
  x.fillStyle = color; x.font = `bold ${Math.round(c.height * 0.72)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, c.height / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient(), transparent: true, alphaTest: 0.4 }));
  p.userData.noMerge = true;
  return p;
}

// ---------- 꾸미개 ----------
const DECO_KIND = { vp_d_wing: 'wing', vp_d_flag: 'flag', vp_d_ball: 'ball', vp_d_box: 'box', vp_d_flower: 'flower' };
const DECOS = SLOT_ITEMS.d.map((id) => (id ? DECO_KIND[id] : null));
let flagTex = null;
function addDeco(g, di, col) {
  const kind = DECOS[di], u = g.userData, A = u.anchors;
  if (!kind || !A) return;
  const big = u.kind === 'car', w = A.w || 0.5;
  const d = new THREE.Group();
  if (kind === 'wing') { // 날개: 기둥 둘과 넓은 날개, 끝판
    const span = big ? w : 0.5, hgt = big ? 0.22 : 0.14;
    for (const s of [-1, 1]) rod(d, V(s * span * 0.3, 0, 0), V(s * span * 0.3, hgt, -0.04), 0.022, DARK);
    const wing = box(d, span, 0.035, big ? 0.26 : 0.16, col, 0, hgt + 0.02, -0.06);
    wing.rotation.x = 0.12;
    for (const s of [-1, 1]) box(d, 0.025, 0.12, big ? 0.28 : 0.18, DARK, s * span / 2, hgt + 0.02, -0.06);
  } else if (kind === 'flag') { // 깃발: 높은 막대와 체크무늬 깃발
    const x0 = big ? 0.32 : 0.06;
    rod(d, V(x0, 0, 0), V(x0, 0.95, 0), 0.014, '#F4F1EA');
    if (!flagTex) { const c = document.createElement('canvas'); c.width = 64; c.height = 40; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { x.fillStyle = (i + j) % 2 ? '#2F2C2C' : '#FFFFFF'; x.fillRect(i * 8, j * 8, 8, 8); } flagTex = new THREE.CanvasTexture(c); flagTex.colorSpace = THREE.SRGBColorSpace; }
    const fl = mk(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshToonMaterial({ map: flagTex, gradientMap: toonGradient(), side: THREE.DoubleSide }), x0, 0.83, -0.17);
    fl.rotation.y = Math.PI / 2;
    fl.userData.noMerge = true;
    d.add(fl);
  } else if (kind === 'ball') { // 안테나 공
    const x0 = big ? -0.34 : -0.05;
    rod(d, V(x0, 0, 0), V(x0, 0.75, -0.04), 0.008, '#5A5656');
    ball(d, 0.075, '#FF5A5A', x0, 0.79, -0.04);
    ball(d, 0.025, '#FFFFFF', x0 - 0.03, 0.82, 0.0);
  } else if (kind === 'box') { // 짐상자
    const bw = big ? 0.6 : 0.34, bh = big ? 0.28 : 0.22, bd = big ? 0.42 : 0.28;
    box(d, bw, bh, bd, '#C99862', 0, bh / 2, 0);
    box(d, bw + 0.01, 0.04, bd + 0.01, '#E9B949', 0, bh * 0.6, 0);
    box(d, 0.05, bh + 0.01, bd + 0.01, '#8B5E3C', 0, bh / 2, 0);
  } else if (kind === 'flower') { // 꽃바구니
    const bw = big ? 0.42 : 0.3;
    box(d, bw, 0.14, 0.22, '#C99862', 0, 0.07, 0);
    box(d, bw + 0.02, 0.03, 0.24, '#A8714A', 0, 0.14, 0);
    const fc = ['#FF8FC0', '#FFD84D', '#FFFFFF', '#F05A5A', '#9A72D8'];
    for (let i = 0; i < 5; i++) { const x = -bw / 2 + 0.06 + (i * (bw - 0.12)) / 4, z = (i % 2 ? 0.05 : -0.04); ball(d, 0.05, fc[i], x, 0.2 + (i % 2) * 0.03, z); ball(d, 0.035, '#5DB760', x + 0.03, 0.15, z + 0.02, 1.4, 0.5, 1); }
  }
  // 꽃바구니는 앞(핸들 쪽 묶음 안이면 같이 꺾인다), 나머지는 뒤
  const at = kind === 'flower' ? A.front : A.back;
  d.position.set(...at);
  if (kind !== 'flower' && A.rack && u.kind !== 'car') box(d, 0.16, 0.02, 0.32, STEEL, 0, -0.01, 0); // 자전거 뒤 짐받이
  mergeColored(d, VC);
  if (kind === 'flower' && A.inFront && u.front) u.front.add(d); else g.add(d);
}

// ---------- 타기 ----------
// 주민(av)에게 탈것 n(모양 look: 모양 글자나 look)을 붙인다 (0이면 내린다). 자세는 탈것마다 다르고, 바퀴는 spinRide로 굴린다
export function attachRide(av, n, look) {
  const cur = av.ride;
  const code = !look ? '' : typeof look === 'string' ? look : lookCode(look);
  if (cur && cur.n === n && cur.code === code) return;
  if (cur) detachRide(av);
  if (!n || !vehByN(n)) return;
  if (n === 5 && !isMountId(code)) return;
  const obj = n === 5 ? makeMount(code) : makeVehicle(n, code || null);
  av.root.add(obj);
  av.ride = { n, code, obj, spin: 0, steer: 0, lean: 0 };
  av.pose = ridePose;
}
export function detachRide(av) {
  const cur = av.ride;
  if (!cur) return;
  cur.obj.removeFromParent();
  cur.obj.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); // 재질은 함께 쓰는 것이라 그대로 둔다
  if (cur.fxMats) for (const m of cur.fxMats) m.dispose();
  av.ride = null;
  if (av.pose === ridePose) av.pose = null;
  for (const l of av.legs) l.rotation.z = 0;
  if (av.body) { av.body.position.z = 0; av.body.rotation.z = 0; }
  av.root.rotation.z = 0;
}
// 굴러간 거리 dist만큼 바퀴와 페달을 돌린다. steer: 핸들을 꺾은 정도 (-1~1, +가 왼쪽). 경광등은 번갈아 빛난다
export function spinRide(av, dist, steer = 0, dt = 0.016) {
  const r = av.ride;
  if (!r) return;
  const u = r.obj.userData;
  if (u.mount) { stepMount(r, u, dist, dt); return; }
  for (const [w, R] of u.wheels) w.rotation.x += dist / R;
  r.spin += dist / 0.25;
  r.steer += (steer - r.steer) * Math.min(1, dt * 8);
  if (u.front) u.front.rotation.y = r.steer * u.steerK;
  if (u.crank) u.crank.rotation.x = r.spin * 0.5;
  if (u.blink) { const on = Math.floor(performance.now() / 260) % 2; u.blink[0].emissiveIntensity = on ? 1.1 : 0.15; u.blink[1].emissiveIntensity = on ? 0.15 : 1.1; }
}
// 탄 자세: 몸을 안장 높이로 올리고, 자전거는 페달을 밟고, 오토바이·자동차는 다리를 앞으로 뻗는다
function ridePose(av) {
  const r = av.ride;
  if (!r) return;
  const u = r.obj.userData, k = u.kind;
  av.body.position.y = u.lift + (r.bob || 0);
  av.body.position.z = u.seatZ + 0.04;
  av.body.rotation.x = k === 'car' ? 0 : u.tilt ?? 0.14;
  if (k === 'mount') {
    // 등에 걸터앉아 두 다리를 양옆으로 벌리고, 두 손은 앞으로 (목덜미나 갈기를 잡는다)
    av.legs[0].rotation.x = av.legs[1].rotation.x = -0.3;
    av.legs[0].rotation.z = -u.spread; av.legs[1].rotation.z = u.spread;
    av.arms[0].rotation.x = av.arms[1].rotation.x = -0.95;
    av.arms[0].rotation.z = 0.12; av.arms[1].rotation.z = -0.12;
  } else if (k === 'bike' || k === 'rent') {
    const p = r.spin * 0.5, lx = u.legX ?? -0.75;
    av.legs[0].rotation.x = lx + Math.sin(p) * 0.42;
    av.legs[1].rotation.x = lx - Math.sin(p) * 0.42;
    av.arms[0].rotation.x = av.arms[1].rotation.x = -1.05;
    av.arms[0].rotation.z = -0.12; av.arms[1].rotation.z = 0.12;
  } else if (k === 'moto') {
    av.legs[0].rotation.x = av.legs[1].rotation.x = -1.05;
    av.legs[0].rotation.z = -0.18; av.legs[1].rotation.z = 0.18;
    av.arms[0].rotation.x = av.arms[1].rotation.x = -1.2 - (u.tilt > 0.3 ? 0.25 : 0);
    av.arms[0].rotation.z = -0.3; av.arms[1].rotation.z = 0.3;
  } else {
    av.legs[0].rotation.x = av.legs[1].rotation.x = -1.45;
    const s = r.steer * 0.25;
    av.arms[0].rotation.x = -1.15 + s; av.arms[1].rotation.x = -1.15 - s;
    av.arms[0].rotation.z = 0.32; av.arms[1].rotation.z = -0.32;
  }
}
export { ridePose as vehiclePose };

// 부스터 불꽃: 탈것 뒤로 불꽃이 일렁인다 (색은 모양의 불꽃 번호, 무지개는 색이 돈다). k는 0~1 (0이면 감춘다), t는 일렁이는 시계(초)
const FX_MATS = new Map();
function fxMats(fi) {
  const cols = FLAMES[fi] || FLAMES[0];
  if (!cols) return null; // 무지개: 탈것마다 따로 만든다
  if (!FX_MATS.has(fi)) FX_MATS.set(fi, [new THREE.MeshBasicMaterial({ color: cols[0], transparent: true, opacity: 0.85, depthWrite: false }),
    new THREE.MeshBasicMaterial({ color: cols[1], transparent: true, opacity: 0.95, depthWrite: false })]);
  return FX_MATS.get(fi);
}
export function boostFx(av, k, t = 0) {
  const r = av.ride;
  if (!r) return;
  if (!r.fx) {
    if (k <= 0) return;
    // 탈것 모형의 뒤 끝을 재서 그 뒤에 붙인다
    const box3 = new THREE.Box3(), m = new THREE.Matrix4();
    r.obj.updateMatrixWorld(true);
    const inv = r.obj.matrixWorld.clone().invert();
    r.obj.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); box3.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); } });
    let mats = fxMats(r.obj.userData.flame || 0);
    if (!mats) { mats = [new THREE.MeshBasicMaterial({ color: '#FF4FA0', transparent: true, opacity: 0.85, depthWrite: false }), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.95, depthWrite: false })]; r.fxMats = mats; }
    const g = new THREE.Group();
    const two = r.obj.userData.kind !== 'car';
    const xs = two ? [0] : [-0.32, 0.32];
    for (const x of xs) for (let i = 0; i < 2; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(i ? 0.11 : 0.19, i ? 0.6 : 0.95, 10, 1, true), mats[i]);
      c.rotation.x = -Math.PI / 2; // 뾰족한 끝이 뒤(-z)로
      c.position.set(x, 0, -(i ? 0.3 : 0.47));
      c.userData.noMerge = true;
      g.add(c);
    }
    g.position.set(0, two ? 0.42 : 0.32, box3.min.z - 0.05);
    r.obj.add(g);
    r.fx = g;
  }
  r.fx.visible = k > 0.02;
  if (!r.fx.visible) return;
  if (r.fxMats) r.fxMats[0].color.setHSL((t * 0.9) % 1, 0.9, 0.58);
  const f = 0.8 + 0.25 * Math.sin(t * 43) + 0.12 * Math.sin(t * 71);
  r.fx.scale.set(k, k, k * f);
}

// ---------- 등에 타는 동물 (애완동물 '특별한 친구') ----------
// back: 등 꼭대기 높이, z: 앉는 앞뒤 자리, half: 등 너비의 반 (모두 크기를 곱하기 전 값, js/critters.js 모형에 맞춘다)
const SEAT = {
  lion: { back: 0.63, z: -0.04, half: 0.2 }, tiger: { back: 0.63, z: -0.04, half: 0.2 }, bear: { back: 0.62, z: -0.06, half: 0.25 },
  trex: { back: 0.64, z: -0.05, half: 0.17 }, giraffe: { back: 0.88, z: -0.07, half: 0.15 },
};
const HIP = 0.37; // 주민 다리가 붙은 높이 (엉덩이)
function makeMount(id) {
  const d = PET_ITEMS[id], S = SEAT[d.kind];
  const size = (d.look && d.look.size) || 1;
  const parts = makeAnyPet(d);
  parts.root.scale.setScalar(size);
  const g = new THREE.Group();
  g.add(parts.root);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.pick = null; } });
  g.userData = { kind: 'mount', species: d.kind, wheels: [], front: null, steerK: 0, tilt: d.kind === 'trex' ? 0.12 : 0.06,
    lift: S.back * size - HIP + 0.05, seatZ: S.z * size, spread: Math.min(1.25, 0.45 + S.half * size * 1.6), mount: parts, scale: size, isVehicle: true }; // spread: 등이 넓을수록 다리를 더 벌린다
  return g;
}
// 걸음: 간 거리만큼 다리를 번갈아 내딛고 몸이 살짝 오르내린다. 서면 다리가 모이고 꼬리만 살랑인다
function stepMount(r, u, dist, dt) {
  const m = u.mount;
  const go = dist > 0.0005 ? 1 : 0;
  r.amp = (r.amp || 0) + (go - (r.amp || 0)) * Math.min(1, dt * 6);
  // 다리 길이에 맞춘 걸음 (critters.js strideOf). 아무리 빨리 달려도 다리가 1초에 도는 각은 cap까지
  const st = strideOf(u.species, u.scale) || { rate: 1 / (0.36 * u.scale), amp: 0.55, cap: 14 };
  r.gait = (r.gait || 0) + Math.min(dist * st.rate, st.cap * dt);
  const sw = Math.sin(r.gait) * st.amp * r.amp;
  m.legs[0].rotation.x = sw;
  m.legs[1].rotation.x = -sw;
  const bob = Math.abs(Math.sin(r.gait)) * 0.035 * r.amp;
  m.body.position.y = bob;
  r.bob = bob * u.scale;
  const t = performance.now() / 1000;
  if (m.tail) m.tail.rotation.y = Math.sin(t * (r.amp > 0.5 ? 6 : 1.8)) * (u.species === 'trex' ? 0.15 : 0.3);
  if (m.head) m.head.rotation.x = u.species === 'giraffe' ? Math.sin(r.gait) * 0.06 * r.amp : Math.sin(r.gait * 2) * 0.04 * r.amp;
}

// 상점, 가방, 꾸미기 창에 쓰는 작은 그림을 만들 모형 (주민 없이 탈것만). look이 없으면 처음 모양
export function vehicleModel(id, look) {
  const d = VEHICLES[id];
  if (!d) return makeVehicle(1);
  return makeVehicle(d.n, look || defaultLook(id));
}
