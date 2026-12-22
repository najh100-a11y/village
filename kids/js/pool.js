// 진숲 어린이 마을 — 진숲 수영장: 걸어 들어가면 헤엄친다
// 땅에 그린 물빛 바닥 위에 반투명한 물을 깔고, 물에 들어간 주민은 머리와 어깨만 물 위로 나오게 낮춘다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic, mergeColored } from './merge.js';
import { POOL_ISLE, POOL_OFF, makeIsle, makeTree, inSwimSea, SWIMBEACH } from './isles.js';

// 수영장 섬(마을 동쪽 다리 건너) 한가운데의 커다란 수영장
export const POOL = { x: 56 + POOL_OFF.x, z: -3.6 + POOL_OFF.z, hw: 6.5, hd: 3.4, deck: 1.3 }; // 예전 수영장 섬 자리(56, -3.6)에서 바닷가 마을로 옮겼다
// 선베드: 수영장 북쪽 둘레(z)에 동서로 놓인다. 길이 len, 등받이 기울기 back(라디안), 발 쪽 방향 ry(동쪽)
export const LOUNGER = { z: -POOL.hd - 1.0, len: 1.8, back: 0.32, ry: Math.PI / 2 };
export const SWIM_Y = -0.95; // 헤엄칠 때 발밑 높이 (머리와 어깨만 물 위)
const WATER_Y = 0.07;
const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
function merge(g) { mergeColored(g, VC); mergeStatic(g); }

// 물 안인지 (가장자리에서 m만큼 안쪽): 수영장, 진숲 해수욕장 바다(2026-12-22)
export function inPool(x, z, m = 0.25) {
  return inSwimSea(x, z, m) || Math.abs(x - POOL.x) < POOL.hw - m && Math.abs(z - POOL.z) < POOL.hd - m;
}
// 그 자리 물 높이가 수영장보다 얼마나 높은지 (바다는 낮다)
export const waterDY = (x, z) => (inSwimSea(x, z, -2) ? SWIMBEACH.water - WATER_Y : 0);
// 수영장 둘레 바닥까지
export function nearPool(x, z, pad = 0) {
  return Math.abs(x - POOL.x) < POOL.hw + POOL.deck + pad && Math.abs(z - POOL.z) < POOL.hd + POOL.deck + pad;
}
// 헤엄치는 자세. av.stroke: 'free'(자유형), 'back'(배영), 'fly'(접영). av.swimMoving은 마을이 정한다.
// 움직이면 몸을 물 위에 눕혀 영법대로 젓고, 멈추면 몸을 세우고 손으로 물을 저으며 떠 있다(av.swimK로 부드럽게 바꾼다).
// 몸(body)은 발이 원점이라 눕힐 때 앞으로 0.75만큼 당겨 가운데를 맞춘다. 배영은 몸을 뒤집어 얼굴이 하늘을 본다.
export const STROKES = ['free', 'back', 'fly'];
export const STROKE_NAMES = { free: '자유형', back: '배영', fly: '접영' };
const HALF_PI = Math.PI / 2;
export function swimPose(av, dt, t) {
  const stroke = STROKE_NAMES[av.stroke] ? av.stroke : 'free';
  const k0 = av.swimK || 0;
  const k = (av.swimK = k0 + ((av.swimMoving ? 1 : 0) - k0) * Math.min(1, dt * 5));
  const b = av.body;
  const [a0, a1] = av.arms, [l0, l1] = av.legs;
  if (k < 0.03) {
    b.rotation.set(0, 0, 0);
    b.position.z = 0;
    if (av.head) av.head.rotation.y = 0;
    const s = Math.sin(t * 3) * 0.35;
    a0.rotation.x = -1.1 + s; a1.rotation.x = -1.1 - s;
    a0.rotation.z = -0.7; a1.rotation.z = 0.7;
    l0.rotation.x = Math.sin(t * 10) * 0.4;
    l1.rotation.x = -Math.sin(t * 10) * 0.4;
    b.position.y += Math.sin(t * 2.4) * 0.03;
    return;
  }
  const speed = stroke === 'fly' ? 4.0 : stroke === 'back' ? 3.4 : 4.4; // 팔 젓는 빠르기
  av.swimPh = (av.swimPh || 0) + dt * speed * (0.4 + 0.6 * k);
  const ph = av.swimPh;
  const cyc = (x) => ((x % TAU) + TAU) % TAU;
  if (stroke === 'back') {
    // 배영: 하늘을 보고 누워 팔을 번갈아 머리 위로 넘긴다
    b.rotation.set(HALF_PI * k, Math.PI + Math.sin(ph) * 0.2 * k, 0);
    a0.rotation.x = -cyc(ph); a1.rotation.x = -cyc(ph + Math.PI);
    a0.rotation.z = -0.12; a1.rotation.z = 0.12;
    l0.rotation.x = Math.sin(t * 11) * 0.3; l1.rotation.x = -Math.sin(t * 11) * 0.3;
    if (av.head) av.head.rotation.y = 0;
    b.position.y = 0.76 * k;
  } else if (stroke === 'fly') {
    // 접영: 두 팔을 함께 물 위로 넘기고, 몸을 물결처럼 굽이치며 두 발로 함께 찬다
    b.rotation.set(HALF_PI * k + Math.sin(ph) * 0.1 * k, 0, 0); // 발끝을 축으로 돌아서 조금만 굽혀도 머리가 크게 오르내린다
    a0.rotation.x = a1.rotation.x = -Math.PI + cyc(ph);
    a0.rotation.z = -0.35; a1.rotation.z = 0.35;
    l0.rotation.x = l1.rotation.x = Math.sin(ph * 2) * 0.45;
    if (av.head) av.head.rotation.y = 0;
    b.position.y = 0.78 * k - Math.sin(ph) * 0.05 * k; // 팔을 물 위로 넘길 때 가슴이 솟는다
  } else {
    // 자유형: 엎드려 팔을 번갈아 앞으로 넘기고, 숨 쉴 때 고개를 옆으로 돌린다
    b.rotation.set(HALF_PI * k, Math.sin(ph) * 0.22 * k, 0);
    a0.rotation.x = -Math.PI + cyc(ph); a1.rotation.x = -Math.PI + cyc(ph + Math.PI);
    a0.rotation.z = -0.1; a1.rotation.z = 0.1;
    l0.rotation.x = Math.sin(t * 12) * 0.32; l1.rotation.x = -Math.sin(t * 12) * 0.32;
    if (av.head) av.head.rotation.y = 0.6 * Math.max(0, Math.sin(ph)) * k;
    b.position.y = 0.72 * k;
  }
  b.position.z = -0.75 * k;
}
swimPose.swim = true;

// ---------- 튜브: 물에서 '튜브' 단추를 누르면 튜브에 앉아 둥둥 뜬다 ----------
// 모양은 공짜로 골라 탄다. 친구에게는 하는 일(swim)의 자리 번호 3 + 모양 번호로 보낸다 (0~2는 영법)
export const TUBES = [
  { id: 'stripe', name: '줄무늬 튜브', icon: '🛟' },
  { id: 'donut', name: '도넛 튜브', icon: '🍩' },
  { id: 'duck', name: '오리 튜브', icon: '🦆' },
  { id: 'melon', name: '수박 튜브', icon: '🍉' },
];
export const TUBE_Y = -0.32; // 튜브를 탈 때 발밑 높이 (허리까지 물에 잠긴다)
const TUBE_R = 0.56, TUBE_T = 0.2; // 튜브 고리 반지름, 굵기
const TUBE_AT = WATER_Y - TUBE_Y + 0.05; // 아바타 발밑에서 튜브 가운데까지
const tubeProto = new Map();
function tubeModel(i) {
  if (tubeProto.has(i)) return tubeProto.get(i);
  const g = new THREE.Group();
  const ringGeo = new THREE.TorusGeometry(TUBE_R, TUBE_T, 14, 32);
  ringGeo.rotateX(Math.PI / 2);
  const id = (TUBES[i] || TUBES[0]).id;
  const add = (o) => { o.castShadow = false; o.receiveShadow = false; g.add(o); return o; };
  if (id === 'stripe') {
    const tex = canvasTex(256, 16, (c, w, h) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#FFFFFF' : '#E5484D'; c.fillRect((k * w) / 8, 0, w / 8 + 1, h); } });
    add(new THREE.Mesh(ringGeo, new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() })));
  } else if (id === 'donut') {
    add(new THREE.Mesh(ringGeo, toon('#E2A866')));
    // 윗면 분홍 설탕옷과 알록달록 스프링클
    const icing = new THREE.TorusGeometry(TUBE_R, TUBE_T * 0.82, 10, 32, Math.PI * 2);
    icing.rotateX(Math.PI / 2);
    icing.scale(1, 0.6, 1);
    icing.translate(0, TUBE_T * 0.55, 0);
    add(new THREE.Mesh(icing, toon('#F48FB8')));
    const cols = ['#FFFFFF', '#6FCF97', '#56A8F5', '#F6D55C', '#B48CF0'];
    const sprGeo = new THREE.BoxGeometry(0.07, 0.025, 0.025);
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2 + (k % 3) * 0.1, rr = TUBE_R + ((k * 37) % 7 - 3) * 0.035;
      const m = add(new THREE.Mesh(sprGeo, toon(cols[k % cols.length])));
      m.position.set(Math.cos(a) * rr, TUBE_T * 0.78, Math.sin(a) * rr);
      m.rotation.y = a * 3.1;
    }
  } else if (id === 'duck') {
    add(new THREE.Mesh(ringGeo, toon('#FFD43B')));
    // 앞(+z)에 오리 머리와 부리, 뒤에 작은 꼬리
    const head = add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), toon('#FFD43B')));
    head.position.set(0, 0.32, TUBE_R + 0.02);
    const neck = add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.24, 12), toon('#FFD43B')));
    neck.position.set(0, 0.14, TUBE_R);
    const beak = add(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), toon('#F5893B')));
    beak.scale.set(0.1, 0.045, 0.12);
    beak.position.set(0, 0.29, TUBE_R + 0.22);
    for (const sx of [-1, 1]) {
      const e = add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), toon('#2E2A2A')));
      e.position.set(sx * 0.09, 0.38, TUBE_R + 0.16);
    }
    const tail = add(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 10), toon('#FFD43B')));
    tail.rotation.x = -2.2;
    tail.position.set(0, 0.14, -TUBE_R - 0.12);
  } else {
    // 수박: 바깥은 초록 줄무늬 껍질, 윗면은 빨간 속과 까만 씨
    const tex = canvasTex(256, 16, (c, w, h) => { c.fillStyle = '#3E9B4F'; c.fillRect(0, 0, w, h); c.fillStyle = '#1F6B32'; for (let k = 0; k < 12; k++) c.fillRect((k * w) / 12, 0, w / 30, h); });
    add(new THREE.Mesh(ringGeo, new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() })));
    const flesh = new THREE.TorusGeometry(TUBE_R, TUBE_T * 0.8, 10, 32);
    flesh.rotateX(Math.PI / 2);
    flesh.scale(1, 0.5, 1);
    flesh.translate(0, TUBE_T * 0.45, 0);
    add(new THREE.Mesh(flesh, toon('#F2556B')));
    const seedGeo = new THREE.SphereGeometry(0.028, 6, 4);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.2;
      const m = add(new THREE.Mesh(seedGeo, toon('#2A2020')));
      m.scale.set(1, 0.5, 1.5);
      m.position.set(Math.cos(a) * TUBE_R, TUBE_T * 0.66, Math.sin(a) * TUBE_R);
    }
  }
  tubeProto.set(i, g);
  return g;
}
// 아바타에 튜브를 붙이거나(d: 모양 번호) 뗀다(d: null). 모양은 함께 쓰는 원본을 복제한다(지울 때 버리지 않는다)
export function setTube(av, d) {
  const cur = av._tube;
  if (cur && cur.d === d) return;
  if (cur) { av.root.remove(cur.obj); av._tube = null; }
  if (d == null) return;
  const obj = tubeModel(d).clone();
  obj.position.y = TUBE_AT;
  av.root.add(obj);
  av._tube = { d, obj, bump: 0 };
}
// 튜브에 앉은 자세: 다리는 앞으로 뻗어 튜브에 걸치고, 팔은 튜브 위에 얹는다. 움직이면 손으로 물을 젓는다
export function tubePose(av, dt, t) {
  const b = av.body;
  const [a0, a1] = av.arms, [l0, l1] = av.legs;
  const k0 = av.swimK || 0;
  const k = (av.swimK = k0 + ((av.swimMoving ? 1 : 0) - k0) * Math.min(1, dt * 5));
  b.rotation.set(-0.12, 0, 0);
  b.position.z = 0;
  if (av.head) av.head.rotation.y = Math.sin(t * 0.7) * 0.25 * (1 - k);
  l0.rotation.x = -1.35 + Math.sin(t * 3) * 0.12;
  l1.rotation.x = -1.35 - Math.sin(t * 3) * 0.12;
  const ph = (av.tubePh = (av.tubePh || 0) + dt * 6 * k);
  a0.rotation.x = -0.35 + Math.sin(ph) * 0.9 * k;
  a1.rotation.x = -0.35 - Math.sin(ph) * 0.9 * k;
  a0.rotation.z = -1.05 + k * 0.25;
  a1.rotation.z = 1.05 - k * 0.25;
  b.position.y += Math.sin(t * 2.2) * 0.02;
  // 튜브가 살랑살랑 기울고, 부딪히면 통 튄다
  const tb = av._tube;
  if (tb) {
    tb.bump = Math.max(0, tb.bump - dt * 2.5);
    const s = 1 + Math.sin(tb.bump * 18) * tb.bump * 0.18;
    tb.obj.scale.set(s, 2 - s, s);
    tb.obj.rotation.z = Math.sin(t * 1.6) * 0.05;
    tb.obj.rotation.x = Math.sin(t * 1.3 + 1) * 0.04;
  }
}
tubePose.swim = true;

function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z, cast) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, cast);
const cyl = (rt, rb, h, mat, x, y, z, seg = 12, cast) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, cast);
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const stripeTex = (cols, n) => canvasTex(256, 32, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect((i * w) / n, 0, w / n + 1, h); } });

export class Pool {
  constructor(v) {
    this.v = v;
    this.ripples = [];
    this.drops = [];
    this.build();
  }

  // 모래섬: 둘레 바닥과 물빛 타일 바닥을 땅 그림에 그리고, 야자나무를 심는다
  buildIsland() {
    const v = this.v, P = POOL, I = POOL_ISLE;
    makeIsle(v.scene, I, {
      ground: '#EDCF92',
      layer: 2,
      draw: (ctx, px, u) => {
        const ox = P.x - I.x, oz = P.z - I.z;
        const dx = P.hw + P.deck, dz = P.hd + P.deck;
        ctx.fillStyle = '#CFC6B4';
        ctx.beginPath(); ctx.roundRect(px(ox - dx - 0.15), px(oz - dz - 0.15), (dx + 0.15) * 2 * u, (dz + 0.15) * 2 * u, 0.6 * u); ctx.fill();
        // 선베드 자리: 북쪽 바닥을 조금 넓힌다
        const nx = dx - 0.6, nz = 0.75;
        ctx.beginPath(); ctx.roundRect(px(ox - nx - 0.15), px(oz - dz - nz - 0.15), (nx + 0.15) * 2 * u, (nz + 0.6) * u, 0.5 * u); ctx.fill();
        ctx.fillStyle = '#ECE7DC';
        ctx.beginPath(); ctx.roundRect(px(ox - dx), px(oz - dz), dx * 2 * u, dz * 2 * u, 0.5 * u); ctx.fill();
        ctx.beginPath(); ctx.roundRect(px(ox - nx), px(oz - dz - nz), nx * 2 * u, (nz + 0.5) * u, 0.4 * u); ctx.fill();
        ctx.fillStyle = '#2E9BD0';
        ctx.fillRect(px(ox - P.hw), px(oz - P.hd), P.hw * 2 * u, P.hd * 2 * u);
        ctx.strokeStyle = 'rgba(140,215,245,.7)';
        ctx.lineWidth = 2;
        for (let g = -P.hw; g <= P.hw + 0.01; g += 0.55) { ctx.beginPath(); ctx.moveTo(px(ox + g), px(oz - P.hd)); ctx.lineTo(px(ox + g), px(oz + P.hd)); ctx.stroke(); }
        for (let g = -P.hd; g <= P.hd + 0.01; g += 0.55) { ctx.beginPath(); ctx.moveTo(px(ox - P.hw), px(oz + g)); ctx.lineTo(px(ox + P.hw), px(oz + g)); ctx.stroke(); }
        ctx.strokeStyle = '#1F6FA0';
        ctx.lineWidth = 5;
        for (const lz of [-1.7, 1.7]) { ctx.beginPath(); ctx.moveTo(px(ox - P.hw + 0.8), px(oz + lz)); ctx.lineTo(px(ox + P.hw - 0.8), px(oz + lz)); ctx.stroke(); }
        // 다리에서 수영장까지 나무 길
        ctx.fillStyle = '#C99862';
        ctx.fillRect(px(-I.r - 1), px(-4 - I.z - 1.0), (I.r + ox - dx + 1.2) * u, 2.0 * u);
        ctx.strokeStyle = 'rgba(110,70,40,.5)';
        ctx.lineWidth = 2;
        for (let g = -I.r - 1; g < ox - dx; g += 0.45) { ctx.beginPath(); ctx.moveTo(px(g), px(-4 - I.z - 1.0)); ctx.lineTo(px(g), px(-4 - I.z + 1.0)); ctx.stroke(); }
      },
    });
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.2;
      const x = I.x + Math.cos(a) * 11.3, z = I.z + Math.sin(a) * 11.3;
      if (Math.cos(a) < -0.85) continue; // 다리 쪽은 비운다
      const t = makeTree('palm', 0.95 + (k % 3) * 0.1);
      t.position.set(x, 0, z);
      t.rotation.y = a + Math.PI;
      v.scene.add(t);
      v.addObstacleCircle(x, z, 0.3);
      v.makeFadeable(t, x, z, 1.4); // 앞에 서면 흐리게
    }
  }

  build() {
    this.buildIsland();
    const v = this.v, P = POOL;
    const root = new THREE.Group();
    root.position.set(P.x, 0, P.z);
    // 물: 물결 무늬가 천천히 흐른다
    this.waterTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#7FD3F0';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 3;
      for (let i = 0; i < 26; i++) {
        const x = (i * 97) % w, y = (i * 53) % h, r = 14 + (i % 5) * 7;
        g.beginPath();
        g.moveTo(x - r, y);
        g.bezierCurveTo(x - r / 2, y - r / 2.5, x + r / 2, y + r / 2.5, x + r, y);
        g.stroke();
      }
    });
    this.waterTex.wrapS = this.waterTex.wrapT = THREE.RepeatWrapping;
    this.waterTex.repeat.set(3, 1.7);
    const waterMat = new THREE.MeshToonMaterial({ map: this.waterTex, gradientMap: toonGradient(), transparent: true, opacity: 0.84, depthWrite: false });
    const water = mesh(new THREE.PlaneGeometry(P.hw * 2, P.hd * 2), waterMat, 0, WATER_Y, 0, false);
    water.rotation.x = -Math.PI / 2;
    water.renderOrder = 1;
    root.add(water);
    // 둘레 돌 (발로 넘어갈 수 있다)
    const rim = new THREE.Group();
    const white = toon('#F4F1EA'), blue = toon('#5FA9E0');
    rim.add(box(P.hw * 2 + 0.6, 0.12, 0.3, white, 0, 0.06, -P.hd - 0.15, false));
    rim.add(box(P.hw * 2 + 0.6, 0.12, 0.3, white, 0, 0.06, P.hd + 0.15, false));
    rim.add(box(0.3, 0.12, P.hd * 2, white, -P.hw - 0.15, 0.06, 0, false));
    rim.add(box(0.3, 0.12, P.hd * 2, white, P.hw + 0.15, 0.06, 0, false));
    // 사다리 (양쪽 끝)
    const steel = toon('#C9D3DD');
    for (const sx of [-1, 1]) {
      for (const dz of [-0.35, 0.35]) {
        const x0 = sx * (P.hw + 0.05);
        rim.add(cyl(0.035, 0.035, 0.9, steel, x0, 0.45, dz, 8));
        const top = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 6, 12, Math.PI), steel);
        top.position.set(x0 - sx * 0.25, 0.9, dz);
        top.rotation.y = sx > 0 ? 0 : Math.PI;
        rim.add(top);
      }
    }
    // 레인 줄 (가운데)
    for (let i = 0; i < 14; i++) rim.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), i % 2 ? white : blue, -P.hw + 0.4 + i * ((P.hw * 2 - 0.8) / 13), WATER_Y + 0.02, 0, false));
    merge(rim);
    root.add(rim);
    // 북쪽 둘레: 파라솔과 선베드. 선베드는 동서로 놓여 카메라에서 누운 모습이 옆으로 길게 보인다 (머리는 서쪽).
    // 선베드는 눌러서 누울 수 있다 (자리와 장애물은 마을의 addLounger가 맡는다)
    const furn = new THREE.Group();
    const umbrella = new THREE.MeshToonMaterial({ map: stripeTex(['#EF6461', '#FFFDF7'], 10), gradientMap: toonGradient() });
    const L = LOUNGER;
    for (const [x, col] of [[-4.4, '#F6D55C'], [0.2, '#7EC8F2'], [4.8, '#F6A2C4']]) {
      const z = L.z;
      const bed = new THREE.Group();
      bed.add(box(0.66, 0.08, L.len, white, 0, 0.32, 0));
      bed.add(box(0.6, 0.06, L.len / 2 + 0.27, toon(col), 0, 0.39, L.len / 4 - 0.135));
      // 등받이: 아래 끝이 방석 끝(z=-0.27)에 닿고 머리 쪽으로 L.back만큼 기울어 올라간다
      const bl = 0.66, bz = -0.27 - (bl / 2) * Math.cos(L.back), by = 0.4 + (bl / 2) * Math.sin(L.back);
      const back = box(0.6, 0.06, bl, toon(col), 0, by, bz);
      back.rotation.x = L.back;
      bed.add(back);
      const topZ = -0.27 - bl * Math.cos(L.back), topY = 0.4 + bl * Math.sin(L.back);
      bed.add(box(0.5, topY - 0.36, 0.06, white, 0, (topY + 0.36) / 2, topZ + 0.08)); // 등받이 받침
      const pillow = cyl(0.11, 0.11, 0.5, toon('#FFFDF7'), 0, topY + 0.08, topZ + 0.1, 12); // 베개
      pillow.rotation.z = Math.PI / 2;
      bed.add(pillow);
      for (const sx of [-0.28, 0.28]) for (const sz of [-L.len / 2 + 0.12, L.len / 2 - 0.12]) bed.add(box(0.05, 0.3, 0.05, white, sx, 0.15, sz));
      bed.position.set(x, 0, z);
      bed.rotation.y = L.ry;
      furn.add(bed);
      // 파라솔은 머리 쪽(서쪽)으로 떨어뜨려 선베드 사이에 둔다 (위에서 내려다볼 때 누운 친구를 가리지 않게)
      const ux = x - 2.45, uz = z - 0.2;
      furn.add(cyl(0.04, 0.04, 2.3, toon('#8A8F98'), ux, 1.15, uz, 6));
      furn.add(mesh(new THREE.ConeGeometry(0.9, 0.4, 20), umbrella, ux, 2.3, uz));
      v.addObstacleCircle(P.x + ux, P.z + uz, 0.12);
      if (v.addLounger) v.addLounger(P.x + x, P.z + z, L.ry, 0.36, L.len / 2);
    }
    merge(furn);
    root.add(furn);
    const sg = v.postSign('진숲 수영장', 1.7);
    sg.position.set(-P.hw - 0.9, 0, P.hd + 0.9);
    root.add(sg);
    v.addObstacleCircle(P.x - P.hw - 0.9, P.z + P.hd + 0.9, 0.12);
    v.scene.add(root);
    this.root = root;
    // 떠다니는 튜브 셋과 비치볼
    this.floats = [];
    const ringGeo = new THREE.TorusGeometry(0.42, 0.14, 10, 24);
    [['#EF6461', '#FFFDF7'], ['#F6D55C', '#5FA9E0'], ['#A8E0B5', '#F6A2C4']].forEach((cols, i) => {
      const m = new THREE.MeshToonMaterial({ map: stripeTex(cols, 8), gradientMap: toonGradient() });
      const r = mesh(ringGeo, m, 0, 0, 0, false);
      r.rotation.x = -Math.PI / 2;
      root.add(r);
      this.floats.push({ o: r, ph: i * 2.1, ax: 4.0 - i * 0.7, az: 2.0 - i * 0.4, sp: 0.07 + i * 0.02, y: WATER_Y + 0.05 });
    });
    const ball = mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshToonMaterial({ map: stripeTex(['#EF6461', '#FFFDF7', '#5FA9E0', '#FFFDF7', '#F6D55C', '#FFFDF7'], 6), gradientMap: toonGradient() }), 0, 0, 0, false);
    root.add(ball);
    this.floats.push({ o: ball, ph: 5, ax: 2.0, az: 1.2, sp: 0.05, y: WATER_Y + 0.22, ball: true });
    // 물결 고리와 물방울 (미리 만들어 돌려 쓴다)
    this.ringGeo = new THREE.RingGeometry(0.3, 0.38, 24);
    this.dropGeo = new THREE.SphereGeometry(0.04, 6, 4);
  }

  // 물결 고리 하나
  ripple(x, z, size = 1) {
    if (this.ripples.length > 24) return;
    const m = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7, depthWrite: false });
    const o = new THREE.Mesh(this.ringGeo, m);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, WATER_Y + 0.03 + waterDY(x, z), z);
    o.renderOrder = 2;
    this.v.scene.add(o);
    this.ripples.push({ o, life: 0, max: 1.1, size });
  }
  // 첨벙
  splash(x, z) {
    this.ripple(x, z, 1.8);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.MeshBasicMaterial({ color: '#E4F7FF', transparent: true, opacity: 0.95, depthWrite: false });
      const o = new THREE.Mesh(this.dropGeo, m);
      o.position.set(x, WATER_Y + 0.2 + waterDY(x, z), z);
      this.v.scene.add(o);
      const a = Math.random() * TAU, s = 0.8 + Math.random() * 1.2;
      this.drops.push({ o, wy: WATER_Y + waterDY(x, z), life: 0, max: 0.7, vel: V(Math.cos(a) * s, 2.2 + Math.random() * 1.6, Math.sin(a) * s) });
    }
  }

  update(T, dt) {
    this.waterTex.offset.set((T * 0.02) % 1, (T * 0.013) % 1);
    for (const f of this.floats) {
      const a = T * f.sp + f.ph;
      f.o.position.set(Math.cos(a) * f.ax, f.y + Math.sin(T * 1.6 + f.ph) * 0.03, Math.sin(a * 1.3) * f.az);
      if (f.ball) f.o.rotation.set(T * 0.4, T * 0.25, 0);
      else f.o.rotation.z = T * 0.2 + f.ph;
    }
    this.ripples = this.ripples.filter((r) => {
      r.life += dt;
      const k = r.life / r.max;
      if (k >= 1) { r.o.removeFromParent(); r.o.material.dispose(); return false; }
      r.o.scale.setScalar(r.size * (1 + k * 2.2));
      r.o.material.opacity = 0.7 * (1 - k);
      return true;
    });
    this.drops = this.drops.filter((d) => {
      d.life += dt;
      if (d.life >= d.max || d.o.position.y < d.wy) { d.o.removeFromParent(); d.o.material.dispose(); return false; }
      d.vel.y -= 9 * dt;
      d.o.position.addScaledVector(d.vel, dt);
      return true;
    });
  }
}
