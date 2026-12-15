// 진숲 어린이 마을 — 진숲 갯벌 (2026-12-15)
// 보드게임 공원 서쪽 만의 펄갯벌. 10분마다 물이 빠지고 들어온다(물때, js/getbol-data.js의 tideAt).
// - 펄: 풀밭 끝에서 바다 쪽으로 완만하게 낮아지는 진흙 판. 갯골(물길) 두 줄이 굽이쳐 바다로 나간다
// - 물: 물때에 맞춰 펄 위로 오르내리는 얕은 물 (바깥쪽과 옆쪽 가장자리는 바다 빛으로 흐려진다)
// - 거품 구멍: 열여섯 자리 가운데 다섯이 40초마다 바뀌며 보글보글. 누르면 호미로 살살 파서 갯벌 친구를 만난다
// - 칠게: 구멍 둘레에서 옆으로 걷다가 사람이 다가오거나 물이 차면 구멍으로 쏙 들어간다
// - 물때판: 풀밭 끝 나무 판. 바늘이 지금 물때(썰물·간조·밀물·만조)를 가리킨다. 누르면 물때와 갯벌 안전, 도감을 본다
// 물이 빠졌을 때만 펄 위를 걷는다(isles.js TIDE.open). 밀물이 시작되면 펄에 있던 사람은 바닷가 풀밭으로 걸어 나온다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic, mergeColored } from './merge.js';
import { landF, FLAT, TIDE, flatMudY, flatSide, flatCreek, onFlat, WALK_IN } from './isles.js';
import { tideAt, tideWaterY, GB_SPOTS, GB_WINDOW, gbWindow, gbActive, gbIcon } from './getbol-data.js';
import { sfx } from './sound.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// 바다 쪽 거리 F가 되는 x를 z 줄마다 미리 셈한다 (풀밭 쪽 -58에서 바다 쪽으로 0.1씩)
const XTAB = new Map();
function rowOf(z) {
  const k = Math.round(z * 4) / 4;
  if (XTAB.has(k)) return XTAB.get(k);
  const xs = [], fs = [];
  for (let x = -56; x > -132; x -= 0.1) { xs.push(x); fs.push(landF(x, k)); }
  const row = { xs, fs };
  XTAB.set(k, row);
  return row;
}
export function xOfF(F, z) {
  const { xs, fs } = rowOf(z);
  for (let i = 1; i < fs.length; i++) {
    if (fs[i] >= F) { const t = (F - fs[i - 1]) / ((fs[i] - fs[i - 1]) || 1); return xs[i - 1] + (xs[i] - xs[i - 1]) * t; }
  }
  return xs[xs.length - 1];
}

// 호미: 손에 쥐는 곳이 원점, 날은 아래(-y)로 구부러진다
export function makeHomi() {
  const g = new THREE.Group();
  g.add(mk(new THREE.CylinderGeometry(0.028, 0.032, 0.3, 8), toon('#B07F4E'), 0, -0.05, 0));
  const neck = mk(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), toon('#6F7880'), 0, -0.3, 0.04);
  neck.rotation.x = 0.35;
  g.add(neck);
  const blade = mk(new THREE.ConeGeometry(0.075, 0.2, 3), toon('#9AA6B2'), 0, -0.44, 0.1);
  blade.rotation.x = Math.PI * 0.8;
  blade.scale.set(1, 1, 0.35);
  g.add(blade);
  g.userData.isShovel = true; // 친구 화면의 파기 자세 정리와 같이 다룬다
  return g;
}

export class Getbol {
  constructor(v, { signMesh }) {
    this.v = v;
    this.dug = new Map();
    this.pops = [];
    this.grains = [];
    this.tide = tideAt();
    this.leaving = 0; // 밀물이 시작된 뒤 펄에서 걸어 나오는 동안 남은 초
    this.buildMud();
    this.buildWater();
    this.buildSpots();
    this.buildCrabs();
    this.buildBoard(signMesh);
  }

  // ---------- 펄 ----------
  buildMud() {
    const v = this.v;
    // 펄 무늬: 물결 자국, 작은 구멍, 반짝이는 물기 (한 장을 깔아 되풀이)
    const tex = canvasTex(512, 512, (ctx, W, H) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      const r = rng(77);
      ctx.strokeStyle = 'rgba(70,52,38,.16)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 26; i++) { // 물결 자국
        const y0 = r() * H, a = 6 + r() * 6;
        ctx.beginPath();
        for (let x = -10; x <= W + 10; x += 8) { const y = y0 + Math.sin(x * 0.045 + i) * a; if (x < 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
      }
      for (let i = 0; i < 70; i++) { // 게 구멍
        const x = r() * W, y = r() * H, s = 2.5 + r() * 4;
        ctx.fillStyle = 'rgba(40,30,22,.55)';
        ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.25)';
        ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.6, s * 0.45, 0, 7); ctx.fill();
      }
      for (let i = 0; i < 40; i++) { // 물기
        const x = r() * W, y = r() * H;
        ctx.fillStyle = 'rgba(255,255,255,.18)';
        ctx.beginPath(); ctx.ellipse(x, y, 10 + r() * 22, 3 + r() * 5, r() * 3, 0, 7); ctx.fill();
      }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const F0 = -0.6, F1 = FLAT.out + 0.5, dF = 0.5, dz = 0.5;
    const nF = Math.round((F1 - F0) / dF), nz = Math.round((FLAT.z1 - FLAT.z0) / dz);
    const pos = [], col = [], uv = [], idx = [];
    const c = new THREE.Color(), dry = new THREE.Color('#8C7662'), wet = new THREE.Color('#62523F'), creekC = new THREE.Color('#4A4236'), sand = new THREE.Color('#F3E2B4');
    // 넓게 번지는 물기 얼룩 (느린 물결 둘을 곱한다)
    const blot = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * Math.sin(z * 0.17 + 1.1);
    const r = rng(31);
    for (let j = 0; j <= nz; j++) {
      const z = FLAT.z0 + j * dz;
      for (let i = 0; i <= nF; i++) {
        const F = F0 + i * dF;
        const x = xOfF(F, z);
        const y = F < 0 ? -0.08 - 0.02 * flatSide(z) : flatMudY(F, z);
        pos.push(x, y, z);
        const side = flatSide(z);
        c.copy(dry).lerp(wet, sstep(1, 11, F)).lerp(creekC, flatCreek(F, z) * 0.8);
        c.multiplyScalar(0.86 + blot(x, z) * 0.16 + r() * 0.06);
        c.lerp(sand, Math.min(1, (1 - side) * 1.25) * (F < 5 ? 1 : 0.2)); // 옆쪽 가장자리는 모래밭 빛으로 이어진다
        col.push(c.r, c.g, c.b);
        uv.push(x / 7, z / 7);
      }
    }
    const row = nF + 1;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nF; i++) {
      const a = j * row + i, b = a + 1, d = a + row, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // 방향이 뒤집혔으면 (아래를 보면) 고친다
    if (geo.attributes.normal.getY(Math.floor(pos.length / 6)) < 0) { for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } geo.setIndex(idx); geo.computeVertexNormals(); }
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, map: tex, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const mud = new THREE.Mesh(geo, mat);
    mud.receiveShadow = true;
    v.scene.add(mud);
    this.mud = mud;
  }

  // ---------- 물 (물때에 맞춰 오르내린다) ----------
  buildWater() {
    const v = this.v;
    const F0 = -0.4, F1 = FLAT.out + 4, dF = 0.75, dz = 0.75;
    const nF = Math.round((F1 - F0) / dF), nz = Math.round((FLAT.z1 + 3 - (FLAT.z0 - 3)) / dz);
    const pos = [], col = [], idx = [];
    const c = new THREE.Color('#8FDDF0');
    for (let j = 0; j <= nz; j++) {
      const z = FLAT.z0 - 3 + j * dz;
      for (let i = 0; i <= nF; i++) {
        const F = F0 + i * dF;
        pos.push(xOfF(F, Math.max(FLAT.z0 - 3, Math.min(FLAT.z1 + 3, z))), 0, z);
        const a = (1 - sstep(FLAT.out - 1, FLAT.out + 3.5, F)) * sstep(FLAT.z0 - 3, FLAT.z0 + 3, z) * (1 - sstep(FLAT.z1 - 3, FLAT.z1 + 3, z));
        col.push(c.r, c.g, c.b, 0.82 * a);
      }
    }
    const row = nF + 1;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nF; i++) { const a = j * row + i, b = a + 1, d = a + row, e = d + 1; idx.push(a, d, b, b, d, e); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    if (geo.attributes.normal.getY(0) < 0) { for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } geo.setIndex(idx); geo.computeVertexNormals(); }
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, transparent: true, depthWrite: false, gradientMap: toonGradient() });
    const w = new THREE.Mesh(geo, mat);
    w.renderOrder = 2;
    v.scene.add(w);
    this.water = w;
  }

  // ---------- 거품 구멍 ----------
  buildSpots() {
    const v = this.v, n = GB_SPOTS.length;
    const IM = (geo, mat, k = 1) => { const m = new THREE.InstancedMesh(geo, mat, n * k); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); v.scene.add(m); return m; };
    const hole = new THREE.CircleGeometry(0.2, 14);
    hole.rotateX(-Math.PI / 2);
    this.mHole = IM(hole, new THREE.MeshBasicMaterial({ color: '#2E241C' }));
    const ring = new THREE.RingGeometry(0.34, 0.44, 24);
    ring.rotateX(-Math.PI / 2);
    this.mRing = IM(ring, new THREE.MeshBasicMaterial({ color: '#BFF3FF', transparent: true, opacity: 0.85, depthWrite: false }));
    this.mBub = IM(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#F4FDFF', transparent: true, opacity: 0.9 }), 3);
    const dugGeo = new THREE.CircleGeometry(0.34, 16);
    dugGeo.rotateX(-Math.PI / 2);
    this.mDug = IM(dugGeo, new THREE.MeshBasicMaterial({ color: '#3B3027', transparent: true, opacity: 0.8, depthWrite: false }));
    this.hits = GB_SPOTS.map((p, i) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.6, 10), new THREE.MeshBasicMaterial({ visible: false }));
      m.position.set(p.x, p.y + 0.3, p.z);
      m.userData.i = i;
      v.scene.add(m);
      v.pickRoots.push(m);
      return m;
    });
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.S = V(); this.P = V();
  }
  spot(i) { return GB_SPOTS[i]; }
  isActive(i, w = gbWindow()) { return this.tide.open && gbActive(w).includes(i) && this.dug.get(i) !== w; }
  markDug(i) { this.dug.set(i, gbWindow()); }

  // ---------- 칠게 (구경거리) ----------
  buildCrabs() {
    const v = this.v, r = rng(5);
    const g = new THREE.Group();
    const body = new THREE.SphereGeometry(0.17, 10, 6); body.scale(1.3, 0.45, 1);
    const shell = toon('#9C8A66');
    g.add(mk(body, shell, 0, 0.05, 0));
    for (const s of [-1, 1]) {
      g.add(mk(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 4), shell, s * 0.07, 0.15, 0.09)); // 길쭉한 눈자루
      g.add(mk(new THREE.SphereGeometry(0.025, 6, 4), toon('#1F1A16'), s * 0.07, 0.23, 0.09));
      for (let k = 0; k < 3; k++) { const leg = mk(new THREE.BoxGeometry(0.17, 0.018, 0.018), shell, s * 0.26, 0.04, -0.08 + k * 0.08); leg.rotation.z = s * -0.5; g.add(leg); }
      g.add(mk(new THREE.SphereGeometry(0.045, 6, 4), toon('#B8A27A'), s * 0.18, 0.08, 0.15));
    }
    const merged = mergeColored(g, VC);
    this.mCrab = new THREE.InstancedMesh(merged.geometry, VC, 22);
    this.mCrab.frustumCulled = false;
    this.mCrab.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mCrab.castShadow = true;
    v.scene.add(this.mCrab);
    this.crabs = [];
    for (let i = 0; i < 22; i++) {
      const F = 1.5 + r() * 10, z = FLAT.walkZ0 + 1 + r() * (FLAT.walkZ1 - FLAT.walkZ0 - 2);
      const x = xOfF(F, z);
      this.crabs.push({ hx: x, hz: z, F, a: r() * Math.PI * 2, ph: r() * 10, sp: 0.6 + r() * 0.5, out: 1, x, z });
    }
  }

  // ---------- 물때판 ----------
  buildBoard(signMesh) {
    const v = this.v;
    const B = { x: -64.6, z: 8 }; // 풀밭 끝. 판은 남쪽(마을을 보는 카메라 쪽)을 본다
    this.board = B;
    const g = new THREE.Group();
    const wood = toon('#8B5E3C');
    for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.14, 1.9, 0.14), wood, s * 0.95, 0.95, 0));
    const sg = signMesh('진숲 갯벌', 2.2, { bg: '#FFFDF7', fg: '#5B4636', border: '#8B5E3C' });
    sg.position.set(0, 2.05, 0.02);
    g.add(sg);
    // 물때 바늘판: 썰물(위) → 간조(오른쪽) → 밀물(아래) → 만조(왼쪽)처럼 한 바퀴. 바늘이 지금 물때를 가리킨다
    const dial = canvasTex(256, 256, (ctx, W, H) => {
      const cx = W / 2, cy = H / 2, R = 118;
      const seg = [['#7FC7E8', 0, 0.10, '썰물'], ['#E7C489', 0.10, 0.65, '간조'], ['#F2A65A', 0.65, 0.75, ''], ['#5FA9E0', 0.75, 0.90, '밀물'], ['#2F6FB8', 0.90, 1, '만조']];
      for (const [cc, a0, a1] of seg) { ctx.fillStyle = cc; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, -Math.PI / 2 + a0 * Math.PI * 2, -Math.PI / 2 + a1 * Math.PI * 2); ctx.closePath(); ctx.fill(); }
      ctx.lineWidth = 6; ctx.strokeStyle = '#FFFDF7'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      ctx.fillStyle = '#FFFDF7'; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.fill();
      ctx.font = 'bold 24px "Maplestory Bold", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const [, a0, a1, t] of seg) { if (!t) continue; const a = -Math.PI / 2 + ((a0 + a1) / 2) * Math.PI * 2; ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 4; ctx.strokeText(t, cx + Math.cos(a) * 74, cy + Math.sin(a) * 74); ctx.fillText(t, cx + Math.cos(a) * 74, cy + Math.sin(a) * 74); }
    });
    const face = mk(new THREE.CircleGeometry(0.62, 32), new THREE.MeshToonMaterial({ map: dial, gradientMap: toonGradient() }), 0, 1.15, 0.03);
    face.castShadow = false;
    g.add(face);
    g.add(mk(new THREE.CylinderGeometry(0.66, 0.66, 0.06, 32), wood, 0, 1.15, -0.02).rotateX(Math.PI / 2));
    const needle = new THREE.Group();
    needle.add(mk(new THREE.BoxGeometry(0.05, 0.5, 0.02), toon('#3A2A1E'), 0, 0.24, 0));
    needle.add(mk(new THREE.ConeGeometry(0.06, 0.12, 4), toon('#3A2A1E'), 0, 0.52, 0));
    needle.position.set(0, 1.15, 0.07);
    this.needle = needle;
    // 호미와 바구니 (판 앞)
    g.add(mk(new THREE.CylinderGeometry(0.24, 0.18, 0.22, 12), toon('#C9A267'), 0.75, 0.11, 0.55));
    const hm = makeHomi();
    hm.position.set(0.75, 0.3, 0.55);
    hm.rotation.set(0.4, 0, 0.5);
    g.add(hm);
    v.spot('getbol', '진숲 갯벌', g, { x: B.x, z: B.z, rot: 0, door: 1.3, hw: 1.1, hd: 0.25 });
    // 바늘은 움직이므로 합치지 않고 따로 붙인다 (spot이 g를 합친 뒤)
    needle.position.add(V(B.x, 0, B.z));
    v.scene.add(needle);
  }

  // ---------- 매 화면 ----------
  update(dt) {
    const v = this.v, tSec = Date.now() / 1000;
    const td = tideAt(tSec);
    const was = this.tide;
    this.tide = td;
    // 밀물이 시작되면: 펄 위에 있던 나는 바닷가 풀밭으로 걸어 나온다 (그동안만 펄을 걸을 수 있다)
    const me = v.player && v.player.root.position;
    const onMe = me && !v.atHome && onFlat(me.x, me.z);
    if (was.open && !td.open && onMe) { this.leaving = 25; this.walkOut(); if (this.onTide) this.onTide('flood'); }
    else if (!was.warn && td.warn && onMe && this.onTide) this.onTide('warn');
    else if (!was.open && td.open && this.onTide && me && Math.hypot(me.x - this.board.x, me.z - this.board.z) < 30) this.onTide('open');
    if (this.leaving > 0) { this.leaving -= dt; if (!onMe) this.leaving = 0; }
    TIDE.open = td.open || this.leaving > 0;
    // 물
    const wy = tideWaterY(td.level);
    this.water.visible = td.level > 0.005;
    this.water.position.y = wy - 0 + Math.sin(tSec * 0.9) * 0.01;
    // 바늘
    this.needle.rotation.z = -td.u * Math.PI * 2;
    // 거품 구멍
    const w = gbWindow(tSec), act = new Set(gbActive(w));
    const left = GB_WINDOW - (tSec % GB_WINDOW);
    const { M, Q, E, S, P } = this;
    const put = (im, i, x, y, z, s, sy = s) => { E.set(0, 0, 0); Q.setFromEuler(E); M.compose(P.set(x, y, z), Q, S.set(s, sy, s)); im.setMatrixAt(i, M); };
    GB_SPOTS.forEach((p, i) => {
      const dug = this.dug.get(i) === w && act.has(i);
      const dry = p.y > wy + 0.02; // 물 밖
      const on = td.open && act.has(i) && !dug && dry;
      const fade = on ? Math.min(1, (tSec % GB_WINDOW) / 0.8, left / 0.8) : 0;
      put(this.mHole, i, p.x, p.y + 0.012, p.z, dry ? 1 : 0.001);
      const pulse = 1 + Math.sin(tSec * 4 + i) * 0.12;
      put(this.mRing, i, p.x, p.y + 0.02, p.z, on ? Math.max(0.001, fade * pulse) : 0.001);
      for (let k = 0; k < 3; k++) {
        const ph = ((tSec * 0.9 + k / 3 + i * 0.37) % 1);
        put(this.mBub, i * 3 + k, p.x + Math.sin(i * 3 + k * 2.1) * 0.1, p.y + 0.03 + ph * 0.32, p.z + Math.cos(i * 2 + k * 1.7) * 0.1, on ? Math.max(0.001, fade * (1 - ph) * (0.8 + k * 0.25)) : 0.001);
      }
      put(this.mDug, i, p.x, p.y + 0.015, p.z, dug && dry ? Math.max(0.001, Math.min(1, left / 1.5)) : 0.001);
      this.hits[i].userData.pick = on ? { type: 'gbdig', i } : null;
    });
    for (const im of [this.mHole, this.mRing, this.mBub, this.mDug]) im.instanceMatrix.needsUpdate = true;
    // 칠게
    this.crabs.forEach((c, i) => {
      const y0 = flatMudY(c.F, c.hz);
      let want = y0 > wy + 0.03 ? 1 : 0; // 물이 차면 숨는다
      if (want && me && Math.hypot(me.x - c.x, me.z - c.z) < 2.3) want = 0; // 사람이 다가오면 숨는다
      if (want && v.remotes) for (const r of v.remotes.values()) { const q = r.av.root.position; if (Math.hypot(q.x - c.x, q.z - c.z) < 2.3) { want = 0; break; } }
      c.out += (want - c.out) * Math.min(1, dt * (want ? 1.2 : 6));
      if (c.out > 0.6) { // 구멍 둘레를 옆으로 걷는다
        const s = Math.sin((tSec + c.ph) * c.sp);
        c.x = c.hx + Math.cos(c.a) * s * 0.7;
        c.z = c.hz + Math.sin(c.a) * s * 0.7;
      }
      const k = Math.max(0.001, c.out);
      E.set(0, -c.a + Math.sin(tSec * 7 + i) * 0.05, 0); Q.setFromEuler(E);
      M.compose(P.set(c.x, y0 - (1 - k) * 0.12, c.z), Q, S.set(k, k, k));
      this.mCrab.setMatrixAt(i, M);
    });
    this.mCrab.instanceMatrix.needsUpdate = true;
    // 튄 진흙
    for (let k = this.grains.length - 1; k >= 0; k--) {
      const g = this.grains[k];
      g.life += dt;
      g.vel.y -= 7 * dt;
      g.m.position.addScaledVector(g.vel, dt);
      if (g.life > 0.7 || g.m.position.y < g.floor) { g.m.removeFromParent(); this.grains.splice(k, 1); }
    }
    // 떠오르는 갯벌 친구
    for (let k = this.pops.length - 1; k >= 0; k--) {
      const o = this.pops[k];
      o.life += dt;
      const y = 0.5 + Math.min(1, o.life / 0.5) * 1.0;
      v.placeLabel(o.el, o.pos, y);
      o.el.style.opacity = String(Math.max(0, Math.min(1, (o.max - o.life) / 0.4)));
      if (o.life >= o.max) { o.el.remove(); this.pops.splice(k, 1); }
    }
  }
  // 펄에서 가장 가까운 풀밭으로 걸어 나간다 (바다 쪽 거리를 거슬러)
  walkOut() {
    const v = this.v, p = v.player.root.position;
    let x = p.x, z = p.z;
    for (let it = 0; it < 8; it++) {
      const f = landF(x, z) + WALK_IN + 0.6;
      if (f <= 0) break;
      const gx = (landF(x + 0.25, z) - landF(x - 0.25, z)) / 0.5, gz = (landF(x, z + 0.25) - landF(x, z - 0.25)) / 0.5, gl = Math.hypot(gx, gz) || 1;
      x -= (gx / gl) * (f + 0.01); z -= (gz / gl) * (f + 0.01);
    }
    v.walkToPoint(x, z);
  }
  // 호미로 팔 때 진흙이 튄다
  sand(i) {
    const p = GB_SPOTS[i];
    if (!this.mudGeo) { this.mudGeo = new THREE.SphereGeometry(0.035, 5, 4); this.mudMat = toon('#5E4E3E'); }
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(this.mudGeo, this.mudMat);
      m.position.set(p.x + (Math.random() - 0.5) * 0.25, p.y + 0.06, p.z + (Math.random() - 0.5) * 0.25);
      this.v.scene.add(m);
      const a = Math.random() * Math.PI * 2, s = 0.5 + Math.random() * 0.7;
      this.grains.push({ m, life: 0, floor: p.y - 0.05, vel: V(Math.cos(a) * s * 0.6, 1.3 + Math.random(), Math.sin(a) * s * 0.6) });
    }
    sfx.dig();
  }
  // 만난 갯벌 친구를 구멍 위로 띄워 보여 준다
  popItem(i, id) {
    const p = GB_SPOTS[i];
    const el = this.v.makeLabel('', 'kv-treasure home-ok');
    el.innerHTML = gbIcon(id, 54);
    this.pops.push({ el, pos: V(p.x, p.y, p.z), life: 0, max: 2.6 });
  }
}
