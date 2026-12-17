// 진숲 어린이 마을 — 바다거북 타고 바다 헤엄치기 (2026-12-08)
// 푸른바다거북을 가진 아이는 바닷가 마을 '바다거북 나루'에서 거북 등에 타고 마을 둘레 바다를 헤엄친다.
// 물 위를 헤엄치다가 잠수하면 바닷속(바닥, 바닷가 비탈, 산호, 잘피, 해파리, 물고기 떼, 불가사리, 문어, 해마)이 보이고, 물 위에서는 돌고래를 만난다.
// 처음 만난 바다 친구는 도감에 남고(서버 kids_sea_log), 떠다니는 바다 쓰레기를 주우면 마을이 함께 모은 수에 더한다.
// 사람은 물속에서 숨을 쉴 수 없어서 바닷속에서는 숨 막대가 줄어든다. 다 줄면 저절로 물 위로 올라간다(물 위에서 4초면 다시 찬다).
// 바닷속 세상은 처음 헤엄칠 때 짓고, 헤엄치지 않을 때는 감춘다. 친구 화면에는 내 거북이 헤엄치는 모습이 보인다(sw 메시지).
// 바닷속 풍경(물빛, 물결 빛무늬, 빛줄기, 산호 정원, 다시마 숲, 물고기 무리, 쥐가오리, 공기 방울)은 js/seascape.js (2026-12-10).
import * as THREE from './three.module.min.js';
import { h, josa } from './ui.js';
import { sfx, setSeaAmb } from './sound.js';
import { toon } from './avatar.js';
import { mergeStatic } from './merge.js';
import { landF, landLoop, WORLD_CENTER } from './isles.js';
import { makeAnyPet } from './critters.js';
import { PET_ITEMS } from './pets-data.js';
import { SEABED, SWIM, TURTLE_SPOT, TURTLE_WATER, SEA_KINDS, SEA_IDS, REEFS, TRASH, TRASH_KINDS } from './turtle-data.js';
import { buildSeascape, seaToon } from './seascape.js';

const SEA_TOP = -1.15; // 바다 면 (world.js buildWater와 같다)
const RIDE_SCALE = 2.7; // 타는 거북 크기 (데리고 다니는 거북은 1.9)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const narrow = () => (window.innerWidth || 1000) < 700; // 휴대폰: 알림 글을 짧게
// 바닥 높이 (f: 바닷가에서 떨어진 거리 landF). 2026-12-14에 두 배 넘게 깊게 했다 (전에는 바닷가에서 13m 나가 14m 바닥).
// 바닷가(f 5)에서 f 12까지는 완만한 모래 턱(약 6m 깊이), f 12~24는 바다 절벽(가운데가 가장 가파르고 아래로 갈수록 완만해진다),
// 그 너머는 깊은 바닥 SEABED(-30, 바다 면에서 약 29m). 바닷속 마을(산호, 잘피, 문어 ...)은 절벽 아래 깊은 바닥에 있다
const SHELF_F = 12, SHELF_Y = -7.1, WALL_F = 24, SHELF_K = (SHELF_Y + 1.12) / (SHELF_F - 5);
export function bedY(f) {
  if (f <= SHELF_F) return -1.12 + (f - 5) * SHELF_K;
  const t = Math.min(1, (f - SHELF_F) / (WALL_F - SHELF_F)), t2 = t * t, t3 = t2 * t;
  // 모래 턱 기울기에서 이어져 바닥에서 평평해지는 3차 곡선 (에르미트)
  return (2 * t3 - 3 * t2 + 1) * SHELF_Y + (t3 - 2 * t2 + t) * SHELF_K * (WALL_F - SHELF_F) + (3 * t2 - 2 * t3) * SEABED;
}
export function floorAt(x, z) { return Math.max(SEABED, bedY(landF(x, z))); }
// 땅에서 바다 쪽 방향 (landF가 커지는 쪽)
function outward(x, z) {
  const gx = landF(x + 0.6, z) - landF(x - 0.6, z), gz = landF(x, z + 0.6) - landF(x, z - 0.6), L = Math.hypot(gx, gz) || 1;
  return { x: gx / L, z: gz / L };
}
// 거북에 탄 아이 자세: 다리를 벌려 등딱지에 걸치고 두 손으로 등딱지 앞을 잡는다
const riderPose = (av) => {
  av.legs[0].rotation.x = av.legs[1].rotation.x = -1.25;
  av.legs[0].rotation.z = 0.32; av.legs[1].rotation.z = -0.32;
  av.arms[0].rotation.x = av.arms[1].rotation.x = -0.85;
  av.arms[0].rotation.z = 0.15; av.arms[1].rotation.z = -0.15;
  av.body.position.y = 0;
};
const resetRider = (av) => {
  for (const l of [...av.legs, ...av.arms]) l.rotation.set(0, 0, 0);
  av.body.position.y = 0;
};

// ---------- 바다거북 나루 (바닷가 마을 동쪽 풀밭 끝) ----------
export function buildTurtleSpot(v, { signMesh } = {}) {
  const S = TURTLE_SPOT, g = new THREE.Group();
  const wood = toon('#8B5E3C'), rock = toon('#9AA0A6');
  const box = (w, hh, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };
  g.add(box(0.12, 1.8, 0.12, wood, -1.1, 0.9, 0), box(0.12, 1.8, 0.12, wood, 1.1, 0.9, 0));
  if (signMesh) { const sg = signMesh('🐢 바다거북 나루', 2.4, { bg: '#BFE6FA', fg: '#1F5A73', border: '#3D9CC4' }); sg.position.set(0, 1.85, 0.02); g.add(sg); }
  for (const [x, z, s] of [[-1.9, 0.4, 0.55], [1.8, 0.6, 0.42], [2.3, -0.1, 0.3]]) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rock);
    r.position.set(x, s * 0.45, z); r.scale.y = 0.7; r.castShadow = true; g.add(r);
  }
  // 구명 튜브 (팻말 기둥에 건다)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 18), toon('#F25C54'));
  ring.position.set(1.1, 1.0, 0.12);
  g.add(ring);
  const P = { x: S.x + S.ux * 2.4, z: S.z + S.uz * 2.4 }; // 팻말은 풀밭 끝 너머 모래밭에 (야자나무에 가리지 않게)
  g.position.set(P.x, 0, P.z);
  g.rotation.y = -0.35; // 팻말 글씨가 남남서쪽(마을을 내려다보는 화면 쪽)을 본다
  g.userData.pick = { type: 'building', id: 'turtle_beach' };
  v.scene.add(g);
  v.pickRoots.push(g);
  v.doors.push({ id: 'turtle_beach', name: '바다거북 나루', pos: new THREE.Vector3(S.x - S.ux * 0.4, 0, S.z - S.uz * 0.4), group: g });
  for (const sx of [-1.1, 1.1]) v.addObstacleCircle(P.x + Math.cos(g.rotation.y) * sx, P.z - Math.sin(g.rotation.y) * sx, 0.2, true);
  return { group: g };
}

// ---------- 바닷속 세상 (처음 헤엄칠 때 짓는다) ----------
// 바닷속 마을 가운데: 바다 절벽 아래 깊은 바닥이 시작하는 곳 (물가에서 약 20m)
function reefCenter(R) {
  if (R.near) { const o = outward(R.near.x, R.near.z); return { x: R.near.x + o.x * 17.5, z: R.near.z + o.z * 17.5 }; }
  const a = (R.deg * Math.PI) / 180;
  for (let d = 20; d < 196; d += 2) {
    const x = WORLD_CENTER.x + Math.cos(a) * d, z = WORLD_CENTER.z + Math.sin(a) * d;
    if (landF(x, z) > WALL_F + 1) return { x, z };
  }
  return null;
}
function buildSeaWorld(scene) {
  const root = new THREE.Group();
  root.visible = false;
  const tick = []; // 움직이는 것 (dt, t)
  const spots = []; // 만날 수 있는 바다 친구 자리 { kind, p }
  // 바닥
  const bed = new THREE.Mesh(new THREE.CircleGeometry(250, 64), seaToon('#D9C79A'));
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(WORLD_CENTER.x, SEABED, WORLD_CENTER.z);
  root.add(bed);
  // 바닷가 비탈: 모래 끝(높이선 5)에서 바다 쪽으로 나가며 모래 턱, 바다 절벽, 깊은 바닥으로 내려간다 (bedY).
  // 바닷가 점마다 바다 쪽(landF가 커지는 쪽)으로 0.5m씩 걸어가며 줄마다 자리를 정한다. 섬 사이 좁은 바다처럼 더 멀어지지 않는 곳에서는 멈춘다
  {
    const loop = landLoop(5, 2), n = loop.length;
    const ROWS = [5, 7, 9, 11, 12, 13.5, 15, 16.5, 18, 19.5, 21, 22.5, 24, 25.5], R = ROWS.length;
    const pos = [], col = [], idx = [];
    const C = (c) => new THREE.Color(c);
    const tint = [[5, C('#E6D4A4')], [11, C('#D8C592')], [13.5, C('#B9A98A')], [17, C('#9C907D')], [21, C('#A39478')], [24, C('#C9B78C')], [26, C('#D3C194')]];
    const colAt = (f) => { for (let i = 1; i < tint.length; i++) if (f <= tint[i][0]) { const [f0, c0] = tint[i - 1], [f1, c1] = tint[i]; return c0.clone().lerp(c1, (f - f0) / (f1 - f0)); } return tint[tint.length - 1][1]; };
    for (const [x0, z0] of loop) {
      let x = x0, z = z0, f = landF(x, z);
      for (const L of ROWS) {
        for (let k = 0; k < 80 && f < L; k++) {
          const o = outward(x, z), nx = x + o.x * 0.5, nz = z + o.z * 0.5, nf = landF(nx, nz);
          if (nf <= f + 0.02) break;
          x = nx; z = nz; f = nf;
        }
        const y = L === ROWS[R - 1] && f >= WALL_F ? SEABED - 0.15 : Math.max(SEABED, bedY(Math.max(5, f)));
        const c = colAt(f);
        pos.push(x, y, z);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (let r = 0; r < R - 1; r++) { const a = i * R + r, b = j * R + r; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    root.add(new THREE.Mesh(geo, seaToon('#ffffff', { vertexColors: true, side: THREE.DoubleSide })));
  }
  // 바닷속 마을
  const reefs = REEFS.map(reefCenter);
  const rnd = (() => { let s = 2024; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
  const at = (c, r) => { for (let k = 0; k < 12; k++) { const a = rnd() * Math.PI * 2, d = rnd() * r, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (landF(x, z) > 9) return { x, z }; } return { x: c.x, z: c.z }; };
  const B = {
    coral(c) {
      const g = new THREE.Group(), pal = ['#F28CA0', '#F4A259', '#9B7BD8', '#F6D365', '#EF6F6C', '#7BD3C0'];
      for (let k = 0; k < 7; k++) {
        const p = at(c, 6), y = floorAt(p.x, p.z);
        const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + rnd() * 0.6, 0), toon('#8E9AA3'));
        base.position.set(p.x, y + 0.2, p.z); base.scale.y = 0.6;
        g.add(base);
        const col = toon(pal[k % pal.length]);
        if (k % 3 === 0) { // 뇌산호
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), col); b.position.set(p.x, y + 0.75, p.z); b.scale.y = 0.62; g.add(b);
        } else if (k % 3 === 1) { // 부채산호
          const f = new THREE.Mesh(new THREE.CircleGeometry(1.1, 14), new THREE.MeshToonMaterial({ color: pal[(k + 2) % pal.length], side: THREE.DoubleSide }));
          f.position.set(p.x, y + 1.3, p.z); f.rotation.y = rnd() * Math.PI; g.add(f);
        } else { // 가지산호
          for (let j = 0; j < 5; j++) {
            const L = 0.9 + rnd() * 1.1, b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, L, 6), col);
            b.position.set(p.x + (rnd() - 0.5) * 0.6, y + 0.4 + L / 2, p.z + (rnd() - 0.5) * 0.6);
            b.rotation.set((rnd() - 0.5) * 0.9, 0, (rnd() - 0.5) * 0.9);
            g.add(b);
          }
        }
      }
      mergeStatic(g);
      root.add(g);
      spots.push({ kind: 'coral', p: V3(c.x, floorAt(c.x, c.z) + 2, c.z) });
    },
    seagrass(c) {
      const N = 110, geo = new THREE.BoxGeometry(0.09, 1, 0.025);
      geo.translate(0, 0.5, 0);
      const im = new THREE.InstancedMesh(geo, toon('#4E9A5B'), N), blades = [];
      for (let i = 0; i < N; i++) { const p = at(c, 7.5); blades.push({ x: p.x, z: p.z, y: floorAt(p.x, p.z), hgt: 1.1 + rnd() * 1.4, ry: rnd() * Math.PI, ph: rnd() * 6 }); }
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(), p = V3();
      const draw = (t) => {
        for (let i = 0; i < N; i++) {
          const b = blades[i];
          e.set(Math.sin(t * 1.3 + b.ph) * 0.18, b.ry, Math.cos(t * 1.1 + b.ph) * 0.12);
          m4.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e), s.set(1, b.hgt, 1));
          im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
      };
      draw(0);
      im.frustumCulled = false;
      root.add(im);
      tick.push((dt, t) => draw(t));
      spots.push({ kind: 'seagrass', p: V3(c.x, floorAt(c.x, c.z) + 1.5, c.z) });
    },
    jelly(c) {
      for (let k = 0; k < 4; k++) {
        const g = new THREE.Group(), p = at(c, 7), y0 = -4.5 - rnd() * 4;
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: k % 2 ? '#F6C9E8' : '#D9E8FF', transparent: true, opacity: 0.72 }));
        g.add(bell);
        const tm = new THREE.MeshBasicMaterial({ color: '#F7E1F2', transparent: true, opacity: 0.6 });
        const tents = [];
        for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2, tt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.01, 1.4, 4), tm); tt.position.set(Math.cos(a) * 0.3, -0.7, Math.sin(a) * 0.3); g.add(tt); tents.push(tt); }
        g.position.set(p.x, y0, p.z);
        root.add(g);
        const ph = rnd() * 6;
        tick.push((dt, t) => { g.position.y = y0 + Math.sin(t * 0.7 + ph) * 0.7; const k2 = 1 + Math.sin(t * 2.6 + ph) * 0.12; bell.scale.set(k2, 2 - k2, k2); tents.forEach((tt, j) => { tt.rotation.x = Math.sin(t * 2 + j + ph) * 0.25; }); });
      }
      spots.push({ kind: 'jelly', p: V3(c.x, -6.5, c.z) });
    },
    school(c) {
      const N = 30, body = new THREE.SphereGeometry(0.22, 8, 6);
      body.scale(0.45, 0.6, 1.25);
      const tail = new THREE.ConeGeometry(0.16, 0.26, 4);
      tail.rotateX(-Math.PI / 2); tail.scale(0.3, 1, 1); tail.translate(0, 0, -0.36);
      const geo = mergeTwo(body, tail);
      const im = new THREE.InstancedMesh(geo, seaToon('#C4D6E4', { caus: false, wig: true }), N), fish = [];
      for (let i = 0; i < N; i++) fish.push({ r: 3 + rnd() * 2.2, y: (rnd() - 0.5) * 2.4, ph: rnd() * Math.PI * 2, w: 0.42 + rnd() * 0.08 });
      const cy = Math.min(floorAt(c.x, c.z) + 4.5, -6); // 바닷속 마을 산호 위를 돈다
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(1, 1, 1), p = V3();
      const draw = (t) => {
        for (let i = 0; i < N; i++) {
          const f = fish[i], a = f.ph + t * f.w;
          p.set(c.x + Math.cos(a) * f.r, cy + f.y + Math.sin(t * 1.7 + f.ph) * 0.2, c.z + Math.sin(a) * f.r);
          e.set(0, Math.atan2(-Math.sin(a), Math.cos(a)), 0); // 원을 따라 앞으로
          m4.compose(p, q.setFromEuler(e), s);
          im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
      };
      draw(0);
      im.frustumCulled = false;
      root.add(im);
      tick.push((dt, t) => draw(t));
      spots.push({ kind: 'school', p: V3(c.x, cy, c.z) });
    },
    star(c) {
      for (let k = 0; k < 4; k++) {
        const g = new THREE.Group(), p = at(c, 6), mt = toon(k % 2 ? '#F28C38' : '#E8553D');
        for (let j = 0; j < 5; j++) { const a = (j / 5) * Math.PI * 2, arm = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 6), mt); arm.rotation.set(Math.PI / 2, 0, 0); arm.rotation.z = 0; const holder = new THREE.Group(); holder.rotation.y = a; arm.position.set(0, 0.05, 0.27); holder.add(arm); g.add(holder); }
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mt));
        g.scale.y = 0.5;
        g.position.set(p.x, floorAt(p.x, p.z) + 0.06, p.z);
        g.rotation.y = rnd() * Math.PI;
        mergeStatic(g);
        root.add(g);
      }
      spots.push({ kind: 'star', p: V3(c.x, floorAt(c.x, c.z) + 1.2, c.z) });
    },
    octopus(c) {
      // 2026년 12월 18일 건의함('문어가 무서워요')에 따라 순하게: 밝은 살구빛, 큰 반짝 눈, 웃는 입, 분홍 볼, 끝이 둥근 굵은 다리
      const p = at(c, 4), y = floorAt(p.x, p.z), g = new THREE.Group(), mt = toon('#E48A70');
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), toon('#7F8A93'));
      rock.position.set(0, 0.5, 0); rock.scale.y = 0.65;
      g.add(rock);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), mt);
      head.position.set(0, 1.75, -0.15); head.scale.set(0.9, 1.15, 1);
      g.add(head);
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), toon('#FFFDF7')); eye.position.set(s * 0.2, 1.64, 0.3); g.add(eye);
        const pu = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), toon('#2B2523')); pu.position.set(s * 0.2, 1.62, 0.39); g.add(pu);
        const hi = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), toon('#FFFFFF')); hi.position.set(s * 0.2 + 0.035, 1.67, 0.47); g.add(hi);
        const ck = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), toon('#F4A0A0')); ck.position.set(s * 0.33, 1.45, 0.22); ck.scale.set(1, 0.6, 0.5); g.add(ck);
      }
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), toon('#7A2E2A'));
      smile.rotation.z = Math.PI; smile.position.set(0, 1.47, 0.35); g.add(smile);
      const arms = [];
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2, holder = new THREE.Group();
        holder.position.set(0, 1.25, 0); holder.rotation.y = a;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 1.3, 8), mt);
        arm.position.set(0, -0.32, 0.6); arm.rotation.x = 1.3;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mt);
        tip.position.set(0, -0.15, 1.22);
        holder.add(arm, tip); g.add(holder); arms.push(holder);
      }
      g.position.set(p.x, y, p.z);
      root.add(g);
      tick.push((dt, t) => { arms.forEach((a, j) => { a.rotation.x = Math.sin(t * 1.6 + j) * 0.12; }); head.scale.y = 1.15 + Math.sin(t * 1.2) * 0.05; });
      spots.push({ kind: 'octopus', p: V3(p.x, y + 1.5, p.z) });
    },
    seahorse(c) {
      for (let k = 0; k < 2; k++) {
        const g = new THREE.Group(), p = at(c, 4), mt = toon(k ? '#F2B33D' : '#F08A5D');
        for (const [yy, zz, r] of [[0.55, 0, 0.16], [0.3, -0.04, 0.15], [0.07, -0.02, 0.12]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mt); s.position.set(0, yy, zz); g.add(s); }
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mt); head.position.set(0, 0.78, 0.06); g.add(head);
        const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.25, 6), mt); snout.rotation.x = Math.PI / 2 - 0.2; snout.position.set(0, 0.76, 0.24); g.add(snout);
        const tl = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 12, Math.PI * 1.4), mt); tl.position.set(0, -0.12, 0.05); tl.rotation.y = Math.PI / 2; g.add(tl);
        const y0 = floorAt(p.x, p.z) + 1.6 + rnd();
        g.position.set(p.x, y0, p.z);
        g.scale.setScalar(1.4);
        root.add(g);
        const ph = rnd() * 6;
        tick.push((dt, t) => { g.position.y = y0 + Math.sin(t * 0.9 + ph) * 0.3; g.rotation.y = Math.sin(t * 0.3 + ph) * 0.8; });
      }
      spots.push({ kind: 'seahorse', p: V3(c.x, floorAt(c.x, c.z) + 2, c.z) });
    },
    dolphin(c) {
      for (let k = 0; k < 2; k++) {
        const g = new THREE.Group(), grey = toon('#8FA3B5'), pale = toon('#DDE6EE');
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), grey); body.scale.set(0.75, 0.7, 2.1); g.add(body);
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), pale); belly.scale.set(0.7, 0.5, 1.8); belly.position.y = -0.12; g.add(belly);
        const beak = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.4, 8), grey); beak.rotation.x = Math.PI / 2; beak.position.z = 1.15; g.add(beak);
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 6), grey); fin.position.set(0, 0.45, -0.1); fin.rotation.x = -0.45; g.add(fin);
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.32), grey); fl.position.z = -1.15; g.add(fl);
        for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), toon('#2B2523')); e.position.set(s * 0.28, 0.08, 0.75); g.add(e); }
        root.add(g);
        const ph = k * 0.7, R = 10 + k * 2.5;
        const pos = V3();
        tick.push((dt, t) => {
          const a = t * 0.32 + ph, cyc = (t + k * 1.7) % 8;
          const jump = cyc > 6.6 ? Math.sin(((cyc - 6.6) / 1.4) * Math.PI) : 0; // 8초마다 한 번 물 위로 뛰어오른다
          pos.set(c.x + Math.cos(a) * R, SEA_TOP - 0.9 + jump * 2.6 + Math.sin(t * 1.4 + k) * 0.2, c.z + Math.sin(a) * R);
          g.position.copy(pos);
          g.rotation.set(cyc > 6.6 ? -Math.cos(((cyc - 6.6) / 1.4) * Math.PI) * 0.7 : 0, Math.atan2(-Math.sin(a), Math.cos(a)), 0, 'YXZ');
          fl.rotation.x = Math.sin(t * 5 + k) * 0.25;
        });
        spots.push({ kind: 'dolphin', p: g.position, moving: true });
      }
    },
  };
  reefs.forEach((c, i) => { if (!c) return; for (const k of REEFS[i].kinds) B[k](c); });
  // 바다 쓰레기: 물 위에 뜨거나 물속을 떠다닌다
  const trash = [];
  const tMats = { bag: new THREE.MeshToonMaterial({ color: '#F4F4F4', transparent: true, opacity: 0.8, side: THREE.DoubleSide }), bottle: new THREE.MeshToonMaterial({ color: '#9ED8F0', transparent: true, opacity: 0.75 }), can: toon('#C9CED6'), band: toon('#E5484D') };
  const okCenters = reefs.filter(Boolean);
  for (let i = 0; i < TRASH.n && okCenters.length; i++) {
    const c = okCenters[i % okCenters.length], p = at(c, 18), kind = TRASH_KINDS[i % TRASH_KINDS.length].id, g = new THREE.Group();
    if (kind === 'bag') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), tMats.bag); b.scale.set(1, 0.55, 0.8); g.add(b); const hd = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 4, 8), tMats.bag); hd.position.y = 0.25; g.add(hd); }
    else if (kind === 'bottle') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 8), tMats.bottle); b.rotation.z = Math.PI / 2; g.add(b); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 6), tMats.band); cap.rotation.z = Math.PI / 2; cap.position.x = 0.33; g.add(cap); }
    else { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 8), tMats.can); b.rotation.x = Math.PI / 2; g.add(b); const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.12, 8), tMats.band); bd.rotation.x = Math.PI / 2; g.add(bd); }
    const float = i % 2 === 0, y0 = float ? SEA_TOP - 0.05 : clamp(-4 - rnd() * 5, floorAt(p.x, p.z) + 1.2, -2.5);
    g.position.set(p.x, y0, p.z);
    root.add(g);
    trash.push({ g, kind, y0, float, alive: true, back: 0, ph: rnd() * 6 });
  }
  tick.push((dt, t) => { for (const q of trash) if (q.alive) { q.g.position.y = q.y0 + Math.sin(t * (q.float ? 1.6 : 0.6) + q.ph) * (q.float ? 0.06 : 0.35); q.g.rotation.y += dt * 0.2; } });
  // 바닷속 풍경 (js/seascape.js)
  const scape = buildSeascape(root, { reefs, at, rnd, floorAt, landF, center: WORLD_CENTER, top: SEA_TOP, bed: SEABED, bound: SWIM.bound, kinds: REEFS.map((r) => r.kinds) });
  scene.add(root);
  return { root, ceil: scape.ceil, scape, tick, spots, trash, reefs };
}
function mergeTwo(a, b) {
  const g = new THREE.BufferGeometry(), A = a.toNonIndexed(), Bn = b.toNonIndexed();
  for (const name of ['position', 'normal']) {
    const x = A.attributes[name].array, y = Bn.attributes[name].array, out = new Float32Array(x.length + y.length);
    out.set(x); out.set(y, x.length);
    g.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  return g;
}

// ---------- 헤엄치기 ----------
export function createSwim({ v, ui, begin, stopAll, toast, setActivity, sendNet }) {
  const scene = v.scene;
  let W = null; // 바닷속 세상
  let T = null; // 지금 헤엄
  const keys = new Set();
  const stick = { x: 0, y: 0, id: null };
  let fastBtn = false;
  const tmp = V3();
  if (window.kvDemo) { window.kvSwim = () => T; window.kvSea = () => W; } // 체험판 시험용

  function rideModel() {
    const p = makeAnyPet(PET_ITEMS.pet_turtle);
    const pivot = new THREE.Group();
    p.root.scale.setScalar(RIDE_SCALE);
    pivot.add(p.root);
    const seat = new THREE.Group();
    seat.position.set(0, 0.3, -0.04); // 등딱지 위 (거북 크기를 곱하기 전 자리)
    p.root.add(seat);
    seat.scale.setScalar(1 / RIDE_SCALE);
    return { pivot, pet: p, seat };
  }
  function animFlips(pet, t, k) {
    const [front, rear] = pet.legs;
    front.rotation.z = Math.sin(t * 2.8) * 0.65 * k;
    front.rotation.x = Math.cos(t * 2.8) * 0.25 * k;
    rear.rotation.z = Math.sin(t * 2.8 + 1.2) * 0.25 * k;
    rear.rotation.x = 0;
    pet.head.rotation.x = Math.sin(t * 1.4) * 0.05;
  }

  // ---------- 화면 ----------
  let hud = null;
  function buildHud() {
    const depth = h('b', {}, '0'), friends = h('b', {}, '0'), trash = h('b', {}, '0');
    const bar = h('i', {});
    const breath = h('span', { class: 'rc-stat tw-breath' }, h('small', {}, '숨'), h('span', { class: 'tw-bar' }, bar));
    const extra = h('span', { class: 'fl-extra' });
    const stat = (k, el, u) => h('span', { class: 'rc-stat' }, h('small', {}, k), el, u ? h('small', { class: 'fl-u' }, u) : null);
    ui.setPanel(h('div', { class: 'rc-panel fl-panel' }, h('div', { class: 'rc-stats' }, stat('깊이', depth, 'm'), breath, stat('바다 친구', friends, `/${SEA_IDS.length}`), stat('쓰레기', trash, '개')), extra));
    const knob = h('i', { class: 'fl-knob' });
    const pad = h('div', { class: 'fl-stick', role: 'application', 'aria-label': '헤엄 조종. 위로 끌면 떠오르고 아래로 끌면 잠수해요. 옆으로 끌면 그쪽으로 돌아요.' }, knob, h('span', { class: 'fl-up' }, '떠오르기'), h('span', { class: 'fl-down' }, '잠수'));
    const at = (e) => {
      const r = pad.getBoundingClientRect(), R = r.width / 2 || 1;
      let x = (e.clientX - (r.left + R)) / (R * 0.8), y = -(e.clientY - (r.top + R)) / (R * 0.8);
      const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
      stick.x = Math.abs(x) < 0.08 ? 0 : x; stick.y = Math.abs(y) < 0.08 ? 0 : y;
      knob.style.transform = `translate(${x * R * 0.62}px, ${-y * R * 0.62}px)`;
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); stick.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } at(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) at(e); });
    const off = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, off);
    const fast = h('button', { class: 'tw-fast', type: 'button', 'aria-label': '빨리 헤엄치기 (누르고 있어요)' }, h('b', {}, '🐢'), h('small', {}, '빨리'));
    const on = (e) => { e.preventDefault(); fastBtn = true; fast.classList.add('on'); try { fast.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } };
    const offF = () => { fastBtn = false; fast.classList.remove('on'); };
    fast.addEventListener('pointerdown', on);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) fast.addEventListener(ev, offF);
    const box = h('div', { class: 'fl-ctl' }, pad, fast);
    ui.root.append(box);
    hud = { depth, friends, trash, bar, extra, box };
  }
  function drawHud() {
    if (!hud || !T) return;
    hud.depth.textContent = String(Math.max(0, Math.round(SEA_TOP - T.pos.y - 0.4)));
    hud.friends.textContent = String(T.seen.size);
    hud.trash.textContent = String(T.trash);
    hud.bar.style.width = `${Math.round(T.breath * 100)}%`;
    hud.bar.parentNode.classList.toggle('low', T.breath < 0.3);
    const bits = [];
    if (T.rising) bits.push('😮‍💨 숨이 차요! 물 위로 올라가요');
    else if (T.under && T.breath < 0.3) bits.push('숨이 얼마 안 남았어요. 떠오르기!');
    else if (!T.under && T.t < 12) bits.push('조종간을 아래로 끌면 잠수해요');
    const txt = bits.join(' · ');
    if (hud.extra.textContent !== txt) hud.extra.textContent = txt;
  }

  // ---------- 자판 ----------
  const KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyC'];
  function onKey(e) {
    if (!T || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
    if (!KEYS.includes(e.code)) return;
    e.preventDefault();
    if (e.type === 'keydown') { if (e.code === 'KeyC' && !e.repeat) toggleCam(); keys.add(e.code); } else keys.delete(e.code);
  }
  function toggleCam() {
    if (!T) return;
    T.near = !T.near;
    ui.say(T.near ? '가까이에서 봐요' : '조금 멀리서 봐요');
  }

  // ---------- 시작 ----------
  // o: { name(거북 이름), had(이미 만난 바다 친구), onSee(kind), onTrash(n), onEnd(res) }
  function start(o) {
    if (!W) W = buildSeaWorld(scene);
    W.root.visible = true;
    const M = rideModel();
    scene.add(M.pivot);
    const out = outward(TURTLE_WATER.x, TURTLE_WATER.z);
    T = {
      o, M, pos: V3(TURTLE_WATER.x, SWIM.surf, TURTLE_WATER.z), yaw: Math.atan2(out.x, out.z), pitch: 0, roll: 0, speed: 0, vy: 0,
      breath: 1, t: 0, seen: new Set(o.had || []), fresh: [], bq: [], bqNext: 0, trash: 0, maxDepth: 0, under: false, rising: false, sent: 0, checkT: 0, near: false, trashTold: false,
    };
    const pl = v.player;
    begin('turtle', `🐢 ${o.name || '바다거북'} 타기`, game, [['eye', '시점', toggleCam]], -1);
    if (pl) {
      T.savedScale = pl.root.scale.x;
      M.seat.add(pl.root);
      pl.root.position.set(0, 0, 0);
      pl.root.rotation.set(0, 0, 0);
      pl.root.scale.setScalar(0.82);
      pl.pose = riderPose;
    }
    v.fadeFocusSaved = v.fadeFocus;
    v.fadeFocus = T.pos;
    buildHud();
    ui.setMain('', { hidden: true });
    document.body.classList.add('flying', 'swimming');
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    setActivity('turtle');
    ui.banner(`🐢 ${o.name ? josa(o.name, '과', '와') : '바다거북과'} 바다로!`, '조종간을 옆으로 끌면 돌고, 아래로 끌면 잠수해요. 바닷속 친구들을 만나고 바다 쓰레기를 주워요.', 4200);
    ui.say('물 위에서는 숨을 쉬고, 바닷속에서는 숨 막대가 줄어요');
    sfx.splash();
  }

  // ---------- 움직임 ----------
  function step(dt) {
    const k = (c) => (keys.has(c) ? 1 : 0);
    const turnIn = clamp(stick.x + k('ArrowRight') + k('KeyD') - k('ArrowLeft') - k('KeyA'), -1, 1);
    let vertIn = clamp(stick.y + k('ArrowUp') + k('Space') - k('ArrowDown') - k('KeyS'), -1, 1);
    const fast = fastBtn || keys.has('KeyW') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (T.rising) vertIn = 1;
    T.yaw = wrap(T.yaw - turnIn * SWIM.turn * dt);
    const want = fast ? SWIM.fast : SWIM.cruise;
    T.speed += (want - T.speed) * Math.min(1, dt * 1.6);
    const wantVy = vertIn * SWIM.vert * (fast ? 1.35 : 1);
    T.vy += (wantVy - T.vy) * Math.min(1, dt * 3);
    const fx = Math.sin(T.yaw), fz = Math.cos(T.yaw);
    let nx = T.pos.x + fx * T.speed * dt, nz = T.pos.z + fz * T.speed * dt;
    // 바닷가에 너무 가까우면 땅 쪽으로는 못 가고 바다 쪽으로 미끄러진다
    const fN = landF(nx, nz);
    if (fN < 7) {
      const o = outward(nx, nz), dx = nx - T.pos.x, dz = nz - T.pos.z, into = dx * o.x + dz * o.z;
      if (into < 0) { nx -= o.x * into; nz -= o.z * into; }
      if (fN < 6) { nx += o.x * (6 - fN) * 0.5; nz += o.z * (6 - fN) * 0.5; }
      if (!T.shoreTold) { T.shoreTold = true; ui.say('바닷가예요. 바다 쪽으로 돌아요'); setTimeout(() => { if (T) T.shoreTold = false; }, 6000); }
    }
    // 바다 끝: 마을에서 너무 멀리 가면 돌아온다
    const cx = nx - WORLD_CENTER.x, cz = nz - WORLD_CENTER.z, cd = Math.hypot(cx, cz);
    if (cd > SWIM.bound) {
      nx = WORLD_CENTER.x + (cx / cd) * SWIM.bound; nz = WORLD_CENTER.z + (cz / cd) * SWIM.bound;
      const back = Math.atan2(-cx, -cz);
      T.yaw = wrap(T.yaw + wrap(back - T.yaw) * Math.min(1, dt * 1.2));
      if (!T.edgeTold) { T.edgeTold = true; ui.say('여기가 바다 끝이에요. 마을 쪽으로 돌아가요'); setTimeout(() => { if (T) T.edgeTold = false; }, 6000); }
    }
    // 바다 절벽: 앞 바닥이 지금 높이보다 가파르게 높으면(45도 넘게) 절벽 쪽으로는 못 가고 옆으로 미끄러진다 (위로 떠올라 넘는다)
    let fl = floorAt(nx, nz) + 1.1;
    const climb = Math.hypot(nx - T.pos.x, nz - T.pos.z) + 0.02;
    if (fl > T.pos.y + climb) {
      const o = outward(nx, nz), dx = nx - T.pos.x, dz = nz - T.pos.z, into = dx * o.x + dz * o.z;
      if (into < 0) { nx -= o.x * into; nz -= o.z * into; fl = floorAt(nx, nz) + 1.1; }
      if (!T.wallTold && T.under) { T.wallTold = true; ui.say('바다 절벽이에요. 위로 떠올라 넘어가요'); setTimeout(() => { if (T) T.wallTold = false; }, 8000); }
    }
    T.pos.x = nx; T.pos.z = nz;
    T.pos.y = clamp(T.pos.y + T.vy * dt, Math.min(fl, T.pos.y + 6 * dt), SWIM.surf);
    T.pos.y = Math.max(T.pos.y, fl - 0.9); // 절벽 곁에서 바닥 속으로 깊이 들어가지 않게
    if (T.pos.y <= fl + 0.01 && T.vy < 0) T.vy = 0;
    // 숨
    const under = T.pos.y < SWIM.surf - 0.85;
    if (under && !T.under) { sfx.blub(); }
    if (!under && T.under) { sfx.splash(); }
    T.under = under;
    if (under) T.breath = Math.max(0, T.breath - dt / SWIM.breath);
    else T.breath = Math.min(1, T.breath + dt / SWIM.refill);
    if (under && T.breath <= 0 && !T.rising) { T.rising = true; ui.say('😮‍💨 숨이 차요! 물 위로 올라가요'); }
    if (!under && T.rising) T.rising = false;
    T.maxDepth = Math.max(T.maxDepth, SEA_TOP - T.pos.y - 0.4);
    // 자세
    T.pitch += (clamp(-T.vy * 0.16, -0.5, 0.5) - T.pitch) * Math.min(1, dt * 4);
    T.roll += (clamp(turnIn * 0.25, -0.3, 0.3) - T.roll) * Math.min(1, dt * 4);
  }
  // 바다 친구 만나기, 쓰레기 줍기
  function look(dt) {
    T.checkT -= dt;
    if (T.checkT > 0) return;
    T.checkT = 0.2;
    for (const s of W.spots) {
      const K = SEA_KINDS[s.kind];
      if (T.seen.has(s.kind)) continue;
      if (K.deep && !T.under) continue;
      if (T.pos.distanceTo(s.p) > K.near) continue;
      T.seen.add(s.kind);
      T.fresh.push(s.kind);
      T.bq.push(s.kind); // 한꺼번에 여럿을 만나면 차례로 보여 준다
      if (T.o.onSee) T.o.onSee(s.kind);
      break;
    }
    const now = performance.now();
    for (const q of W.trash) {
      if (!q.alive) { if (now > q.back) { q.alive = true; q.g.visible = true; } continue; }
      if (T.pos.distanceTo(q.g.position) > TRASH.near + 1.2) continue;
      q.alive = false;
      q.g.visible = false;
      q.back = now + TRASH.respawn * 1000;
      T.trash++;
      sfx.pop();
      const name = (TRASH_KINDS.find((x) => x.id === q.kind) || {}).name || '쓰레기';
      if (!T.trashTold) { T.trashTold = true; ui.banner(`🗑️ ${josa(name, '을', '를')} 주웠어요`, narrow() ? '바다 쓰레기를 주우면 바다 친구들을 지켜요.' : '바다거북은 떠다니는 비닐봉지를 좋아하는 먹이인 해파리로 알고 먹기도 해요. 바다 쓰레기를 주우면 바다 친구들을 지켜요.', 6000); }
      else ui.say(`🗑️ ${josa(name, '을', '를')} 주웠어요 (모두 ${T.trash}개)`);
      if (T.o.onTrash) T.o.onTrash(T.trash);
    }
  }

  // ---------- 놀이 틀 ----------
  const camPos = V3(), camLook = V3();
  const game = {
    cam: { pos: camPos, look: camLook },
    camSpeed: 6,
    hideTag: true,
    focus: null,
    skyExtra: 0,
    sea: true,
    update(dt) {
      if (!T) return;
      dt = Math.min(dt, 0.05);
      T.t += dt;
      step(dt);
      look(dt);
      if (T.bq.length && T.t >= T.bqNext) {
        const K = SEA_KINDS[T.bq.shift()];
        ui.banner(`${K.icon} ${josa(K.name, '을', '를')} 만났어요!`, narrow() ? '도감에 남았어요. 나루에서 자세히 봐요.' : K.fact, 5200);
        sfx.ding();
        T.bqNext = T.t + 5;
      }
      for (const f of W.tick) f(dt, T.t);
      const M = T.M;
      M.pivot.position.copy(T.pos);
      M.pivot.rotation.set(T.pitch, T.yaw, T.roll, 'YXZ');
      animFlips(M.pet, T.t, 0.4 + (T.speed / SWIM.fast) * 0.8);
      // 카메라: 거북 뒤 조금 위. 물 위에서는 물 밖에서, 바닷속에서는 바닷속에서 본다
      const fx = Math.sin(T.yaw), fz = Math.cos(T.yaw), back = T.near ? 5.2 : 8.2;
      // 바닷속에서 거북 뒤가 바다 절벽 속이면 카메라를 거북 쪽으로 당긴다
      let bk = back;
      if (T.under) for (let i = 0; i < 8 && bk > 2.4 && floorAt(T.pos.x - fx * bk, T.pos.z - fz * bk) + 0.6 > T.pos.y + 2.2; i++) bk -= (back - 2.4) / 8;
      camPos.set(T.pos.x - fx * bk, T.pos.y + (T.under ? 2.2 : 3.4), T.pos.z - fz * bk);
      camLook.set(T.pos.x + fx * 5, T.pos.y + 0.6, T.pos.z + fz * 5);
      if (T.under) camPos.y = clamp(camPos.y, floorAt(camPos.x, camPos.z) + 0.6, SEA_TOP - 0.45);
      else camPos.y = Math.max(camPos.y, SEA_TOP + 1.6);
      const cam = v.camera ? v.camera.position : v.camPos;
      W.scape.update(dt, T.t, {
        cam, under: !!(cam && cam.y < SEA_TOP - 0.02), uw: v.uwK || 0, light: v.uwLight == null ? 1 : v.uwLight, fog: scene.fog.color,
        turtle: T.pos, diving: T.under, speed: T.speed / SWIM.fast, px: v.renderer ? v.renderer.domElement.height : 600,
      });
      // 바닷속 소리: 잔잔한 물소리와 가끔 보글보글
      if (T.under !== T.ambOn) { T.ambOn = T.under; setSeaAmb(T.under ? 1 : 0); }
      if (T.under && (T.blipT = (T.blipT || 2) - dt) <= 0) { T.blipT = 1.6 + Math.random() * 3.2; sfx.bubble(); }
      game.focus = T.pos;
      game.skyExtra = T.under ? 0 : 30;
      if (sendNet && (T.sent += dt) > 0.2) {
        T.sent = 0;
        const r2 = (x) => Math.round(x * 100) / 100;
        sendNet('sw', { x: r2(T.pos.x), y: r2(T.pos.y), z: r2(T.pos.z), h: r2(T.yaw), p: r2(T.pitch), s: r2(T.speed) });
      }
      drawHud();
    },
    onExit() { finish('exit'); },
    stop() { cleanup(); },
  };
  let ending = false;
  function finish(why) {
    if (!T || ending) return;
    ending = true;
    const res = { why, fresh: T.fresh.slice(), trash: T.trash, time: Math.round(T.t), maxDepth: Math.round(T.maxDepth) };
    const cb = T.o.onEnd;
    stopAll();
    ending = false;
    if (cb) cb(res);
  }
  function cleanup() {
    if (!T) return;
    const t = T;
    T = null;
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    keys.clear();
    stick.x = stick.y = 0; stick.id = null; fastBtn = false;
    const pl = v.player;
    if (pl) {
      scene.attach(pl.root);
      pl.root.scale.setScalar(t.savedScale || 1);
      pl.root.rotation.set(0, 0, 0);
      pl.pose = null;
      resetRider(pl);
      const d = v.doors.find((x) => x.id === 'turtle_beach');
      const q = d ? d.pos : { x: TURTLE_SPOT.x, z: TURTLE_SPOT.z };
      pl.root.position.set(q.x, 0, q.z);
      if (v.camLook && v.camPos) { v.camLook.set(q.x, 0.6, q.z - 3.2); v.camPos.set(q.x, 16, q.z + 15); }
    }
    v.fadeFocus = v.fadeFocusSaved || null;
    scene.remove(t.M.pivot);
    t.M.pivot.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
    if (W) { W.root.visible = false; W.ceil.visible = false; }
    setSeaAmb(0);
    if (hud) { hud.box.remove(); hud = null; }
    document.body.classList.remove('flying', 'swimming');
    game.focus = null; game.skyExtra = 0;
    setActivity('');
  }

  // ---------- 친구 거북 ----------
  const remotes = new Map(); // id → { M, pos, tgt, t }
  function decorate(r) {
    let R = remotes.get(r.id);
    if (!R) {
      const M = rideModel();
      scene.add(M.pivot);
      R = { M, pos: V3().copy(r.av.root.position), yaw: 0, pitch: 0, tgt: null, t: 0 };
      R.pos.y = SWIM.surf;
      remotes.set(r.id, R);
    }
    v.pinRemote(r.id, { kind: 'swim', obj: R.M.seat, pose: riderPose });
    r.av.root.scale.setScalar(0.82);
  }
  function undecorate(r) {
    const R = remotes.get(r.id);
    if (!R) return;
    remotes.delete(r.id);
    if (r.pin && r.pin.kind === 'swim') v.unpinRemote(r.id);
    r.av.root.scale.setScalar(1);
    resetRider(r.av);
    scene.remove(R.M.pivot);
    R.M.pivot.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
  }
  // 친구가 보낸 자리 (p: x, y, z, h, p, s)
  function remote(id, p) {
    const R = remotes.get(id);
    if (!R) return;
    const first = !R.tgt;
    R.tgt = { x: p.x, y: p.y, z: p.z, h: p.h, p: p.p, s: p.s, at: performance.now() };
    if (first) { R.pos.set(p.x, p.y, p.z); R.yaw = p.h; R.pitch = p.p; }
  }
  v.tickers = v.tickers || [];
  v.tickers.push((dt) => {
    dt = Math.min(dt || 0.016, 0.1);
    for (const R of remotes.values()) {
      R.t += dt;
      if (R.tgt) {
        const age = Math.min(1.2, (performance.now() - R.tgt.at) / 1000);
        tmp.set(R.tgt.x + Math.sin(R.tgt.h) * R.tgt.s * age, R.tgt.y, R.tgt.z + Math.cos(R.tgt.h) * R.tgt.s * age);
        R.pos.lerp(tmp, Math.min(1, dt * 5));
        R.yaw = wrap(R.yaw + wrap(R.tgt.h - R.yaw) * Math.min(1, dt * 5));
        R.pitch += (R.tgt.p - R.pitch) * Math.min(1, dt * 5);
      }
      R.M.pivot.position.copy(R.pos);
      R.M.pivot.rotation.set(R.pitch, R.yaw, 0, 'YXZ');
      animFlips(R.M.pet, R.t, 0.8);
    }
  });

  return {
    start, decorate, undecorate, remote,
    get swimming() { return !!T; },
  };
}
