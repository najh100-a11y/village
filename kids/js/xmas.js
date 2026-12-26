// 진숲 어린이 마을 — 크리스마스 꾸미기
// 대림절 첫째 주일(성탄절 앞 네 번째 주일)부터 주현절(1월 6일)까지 섬 일곱을 크리스마스로 꾸민다. 그 밖의 날에는 아무것도 짓지 않는다.
// 주소 끝에 ?xmas=1을 붙이면 기간이 아니어도 보이고(미리 보기), ?xmas=0이면 기간이어도 감춘다.
// 날씨는 그대로 대구의 지금 날씨를 따른다(꾸미기 때문에 눈을 내리게 하지 않는다).
//
// 꾸미는 것
//   마을 섬: 광장 큰 트리(누르면 불빛이 무지개로 반짝이고 '기쁘다 구주 오셨네 만백성 맞으라' 두 소절이 울린다), 성탄 구유(누르면 누가복음 2장 이야기),
//           건물마다 전구와 화환(암송의 집 종탑, 필사 도서관 사탕 기둥, 열매 상점 사과의 산타 모자, 묵상의 숲 처마), 소나무 장식, 나무 전구, 눈사람
//   모든 섬: 가로등 사탕 줄무늬와 화환, 다리 난간 전구, 집집마다 문 화환과 지붕 전구(houses.js), 섬마다 작은 트리나 눈사람
// 전구는 낮에는 알록달록한 구슬로, 저녁과 밤에는 빛 번짐까지 더해 반짝인다. 그리기 횟수를 줄이려고 같은 재질끼리 하나로 합친다.
import { TD_ON } from './tddate.js';
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored, mergeStatic } from './merge.js';
import { BRIDGES, RACE_ISLE, RB_U, regionOf, fromOld } from './isles.js';

// ---------- 기간 ----------
// 대림절 첫째 주일: 성탄절(12월 25일) 바로 앞 주일에서 3주 앞 (성탄절이 주일이면 그 앞 주일부터 센다)
export function adventSunday(y) {
  const c = new Date(y, 11, 25);
  return new Date(y, 11, 25 - (c.getDay() || 7) - 21);
}
export function xmasSeason(d = new Date()) {
  try {
    const q = new URLSearchParams(location.search).get('xmas');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch (e) { /* 주소를 못 읽으면 날짜로 */ }
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return day >= adventSunday(d.getFullYear()) || (d.getMonth() === 0 && d.getDate() <= 6);
}
export const XMAS_ON = xmasSeason();

// ---------- 재질 ----------
const TIME = { value: 0 }; // 모든 전구가 함께 쓰는 시계
const BULB_COLS = ['#FF4747', '#FFD23F', '#45C8FF', '#5CF07A', '#FF7AD0', '#FFF1B8'].map((c) => new THREE.Color(c));
const WARM = new THREE.Color('#FFE6A0');
const ORN_COLS = ['#D9363E', '#F2B830', '#3F6FD6', '#E3E8EF', '#EF7FB6', '#8A63E6'];
const RED = '#D3313A', GREEN = '#2E7A45', GREEN2 = '#3A9152', GOLD = '#F2B830', WHITE = '#FFFDF7';

// 트리를 눌렀을 때 불빛이 무지개로 흐르는 시간(초). app.js의 찬송 두 소절(약 5초, 끝음 울림까지)과 맞춘다
const TREE_FLASH = 6.2;
// 전구가 반짝이는 셰이더: 전구마다 aTw(위상, 빠르기)로 밝기가 오르내리고, uFlash가 1이면 무지개로 흐른다
// pull: 빛 번짐 점은 카메라 쪽으로 조금 당겨 그린다 (전구가 붙은 나무·지붕 면에 반쯤 묻히지 않게)
function twinkle(sh, flash, pull = 0) {
  sh.uniforms.uTime = TIME;
  sh.uniforms.uFlash = flash;
  let vs = 'attribute vec2 aTw;\nuniform float uTime;\nuniform float uFlash;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
  vColor.xyz *= 0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * aTw.y + aTw.x));
  vColor.xyz = mix(vColor.xyz, 0.55 + 0.5 * cos(6.2832 * (aTw.x * 0.159 - uTime * 1.4 + vec3(0.0, 0.33, 0.67))), uFlash);`);
  if (pull) vs = vs.replace('#include <project_vertex>', `#include <project_vertex>
  mvPosition.z += ${pull.toFixed(2)};
  gl_Position = projectionMatrix * mvPosition;`);
  sh.vertexShader = vs;
}
// 같은 셰이더를 쓰는 재질 (복사해도 셰이더가 따라간다: 집이 흐려질 때 재질을 복사한다)
class BulbMaterial extends THREE.MeshBasicMaterial {
  constructor() { super({ vertexColors: true }); this.flash = { value: 0 }; }
  onBeforeCompile(sh) { twinkle(sh, this.flash); }
  customProgramCacheKey() { return 'xmas-bulb'; }
}
let haloTexture = null;
function haloTex() {
  if (haloTexture) return haloTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  haloTexture = new THREE.CanvasTexture(c);
  return haloTexture;
}
class HaloMaterial extends THREE.PointsMaterial {
  constructor(size) {
    super({ size, map: haloTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    this.flash = { value: 0 };
  }
  onBeforeCompile(sh) { twinkle(sh, this.flash, 0.5); }
  customProgramCacheKey() { return 'xmas-halo'; }
}
const SHARED_BULB = new BulbMaterial();
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
// 별: 늘 밝은 금빛 (빛나는 재질이라 mergeColored가 합치지 않고 따로 모인다)
const STAR_MAT = new THREE.MeshToonMaterial({ color: '#FFD447', gradientMap: toonGradient(), emissive: new THREE.Color('#FFB800'), emissiveIntensity: 0.75 });

// ---------- 모양 ----------
const GEO = {};
const geo = (k, make) => GEO[k] || (GEO[k] = make());
// 공은 크기에 따라 면 수를 줄인다 (작은 방울과 열매는 꼭짓점 35개)
const ballGeo = (r = 1) => (r < 0.16 ? geo('ball0', () => new THREE.SphereGeometry(1, 6, 4)) : r < 0.36 ? geo('ball1', () => new THREE.SphereGeometry(1, 8, 6)) : geo('ball2', () => new THREE.SphereGeometry(1, 12, 9)));
const bulbGeo = () => geo('bulb', () => new THREE.SphereGeometry(1, 5, 3));
function starGeo() {
  return geo('star', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.44 : 1;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 });
    g.translate(0, 0, -0.11);
    return g;
  });
}
function mk(g, color, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, typeof color === 'string' ? toon(color) : color);
  o.position.set(x, y, z);
  return o;
}
function ball(p, r, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const o = mk(ballGeo(r * Math.max(sx, sy, sz) * (p.userData.scale || 1)), color, x, y, z);
  o.scale.set(r * sx, r * sy, r * sz);
  p.add(o);
  return o;
}
function boxm(p, w, h, d, color, x, y, z) {
  const o = mk(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  p.add(o);
  return o;
}
function cylm(p, rt, rb, h, color, x, y, z, seg = 10) {
  const o = mk(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z);
  p.add(o);
  return o;
}
function conem(p, r, h, color, x, y, z, seg = 12) {
  const o = mk(new THREE.ConeGeometry(r, h, seg), color, x, y, z);
  p.add(o);
  return o;
}
// 장식 묶음: 그 안의 전구(지역 좌표)는 userData.bulbs, 별 빛 번짐은 userData.glows에 적어 둔다
function part() { const g = new THREE.Group(); g.userData.bulbs = []; g.userData.glows = []; return g; }
function bulb(p, x, y, z, col = null, r = 0.085) { p.userData.bulbs.push([x, y, z, col, r]); }
function star(p, size, x, y, z, ry = 0) {
  const o = new THREE.Mesh(starGeo(), STAR_MAT);
  o.scale.setScalar(size);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  p.add(o);
  p.userData.glows.push([x, y, z, size]);
  return o;
}
// 두 점 사이에 전구를 늘어뜨린다 (sag: 가운데가 처지는 깊이)
function strand(p, a, b, step = 0.4, sag = 0, cols = null, r = 0.085) {
  const n = Math.max(1, Math.round(a.distanceTo(b) / step));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    bulb(p, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * Math.sin(Math.PI * t), a.z + (b.z - a.z) * t, cols ? cols[i % cols.length] : null, r);
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// 나선 (사탕 줄무늬 리본, 야자나무 전구)
class Helix extends THREE.Curve {
  constructor(r, y0, y1, turns, r1 = r) { super(); Object.assign(this, { r, r1, y0, y1, turns }); }
  getPoint(t, out = new THREE.Vector3()) {
    const a = t * this.turns * Math.PI * 2, r = this.r + (this.r1 - this.r) * t;
    return out.set(Math.cos(a) * r, this.y0 + (this.y1 - this.y0) * t, Math.sin(a) * r);
  }
}
class Path3 extends THREE.Curve {
  constructor(pts) { super(); this.c = new THREE.CatmullRomCurve3(pts); }
  getPoint(t, out = new THREE.Vector3()) { return this.c.getPoint(t, out); }
}

// 리본 매듭: 고리 둘과 늘어진 끈 둘 (앞이 +z)
function bow(p, x, y, z, s = 1, color = RED) {
  for (const sx of [-1, 1]) {
    const loop = ball(p, 0.13 * s, color, x + sx * 0.12 * s, y + 0.02 * s, z, 1.1, 0.75, 0.45);
    loop.rotation.z = sx * 0.45;
    const tail = boxm(p, 0.07 * s, 0.24 * s, 0.03 * s, color, x + sx * 0.07 * s, y - 0.15 * s, z);
    tail.rotation.z = sx * 0.35;
  }
  ball(p, 0.06 * s, color, x, y, z + 0.02 * s);
}
// 화환 (앞이 +z, 가운데가 0)
function wreath(r = 0.3, lights = false) {
  const p = part();
  const ring = mk(geo('wreath', () => new THREE.TorusGeometry(1, 0.3, 5, 14)), GREEN);
  ring.scale.setScalar(r);
  p.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    ball(p, r * 0.24, i % 2 ? GREEN2 : '#256B3A', Math.cos(a) * r, Math.sin(a) * r, r * 0.12, 1, 1, 0.6);
  }
  for (const a of [0.6, 2.4, 3.9]) for (let k = 0; k < 2; k++) {
    ball(p, r * 0.08, '#E0262F', Math.cos(a + k * 0.12) * r * 1.05, Math.sin(a + k * 0.12) * r * 1.05 + k * r * 0.06, r * 0.26);
  }
  bow(p, 0, -r * 0.95, r * 0.3, r * 2.2);
  if (lights) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; bulb(p, Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, r * 0.3, WARM, r * 0.12); }
  return p;
}
// 선물 상자 (가운데 바닥이 0)
function present(w, h, d, color, ribbon) {
  const p = part();
  boxm(p, w, h, d, color, 0, h / 2, 0);
  boxm(p, w + 0.02, h + 0.02, 0.08, ribbon, 0, h / 2, 0);
  boxm(p, 0.08, h + 0.02, d + 0.02, ribbon, 0, h / 2, 0);
  for (const sx of [-1, 1]) {
    const loop = ball(p, 0.1, ribbon, sx * 0.09, h + 0.06, 0, 1.1, 0.7, 0.55);
    loop.rotation.z = sx * 0.5;
  }
  return p;
}
const GIFT_COLS = [[RED, GOLD], ['#3F6FD6', WHITE], ['#2E9A57', RED], [GOLD, RED], ['#8A63E6', GOLD], [WHITE, '#E0262F'], ['#EF7FB6', WHITE]];

// 크리스마스 트리 (s: 크기, gifts: 선물 상자 수). 바닥 가운데가 0, 꼭대기 별은 따로 돌려준다
function xmasTree(s = 1, gifts = 6, seed = 1) {
  const p = part();
  const rnd = mulberry(seed);
  cylm(p, 0.3 * s, 0.42 * s, 1.8 * s, '#7A4B2E', 0, 0.9 * s, 0);
  const tiers = [[2.35, 2.5, 1.5], [1.9, 2.2, 2.75], [1.45, 1.9, 3.85], [1.0, 1.6, 4.8], [0.58, 1.25, 5.65]]; // 반지름, 높이, 밑 높이
  tiers.forEach(([r, h, y0], i) => {
    const c = conem(p, r * s, h * s, i % 2 ? GREEN2 : GREEN, 0, (y0 + h / 2) * s, 0, 14);
    c.castShadow = true;
    // 금빛·붉은 줄 장식: 층마다 둘레를 한 바퀴, 물결처럼 처지게
    const yy = y0 + h * 0.22, rr = r * (1 - 0.22) + 0.05;
    const pts = [];
    for (let k = 0; k <= 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      pts.push(V(Math.cos(a) * rr * s, (yy - 0.12 * Math.abs(Math.sin(a * 3))) * s, Math.sin(a) * rr * s));
    }
    p.add(mk(new THREE.TubeGeometry(new Path3(pts), 40, 0.045 * s, 4, true), i % 2 ? '#E0262F' : GOLD));
    // 방울과 전구: 층의 아래쪽 바깥 면에
    const no = Math.round(9 * r), nb = Math.round(13 * r);
    for (let k = 0; k < no; k++) {
      const a = (k / no) * Math.PI * 2 + rnd() * 0.4, f = 0.08 + rnd() * 0.3, rad = r * (1 - f) + 0.07;
      ball(p, (0.13 + rnd() * 0.06) * s, ORN_COLS[(k + i) % ORN_COLS.length], Math.cos(a) * rad * s, (y0 + h * f - 0.08) * s, Math.sin(a) * rad * s);
    }
    for (let k = 0; k < nb; k++) {
      const a = (k / nb) * Math.PI * 2 + rnd() * 0.5, f = 0.05 + rnd() * 0.55, rad = r * (1 - f) + 0.06;
      bulb(p, Math.cos(a) * rad * s, (y0 + h * f) * s, Math.sin(a) * rad * s, null, 0.075 * s);
    }
  });
  // 나무 밑 깔개와 선물
  cylm(p, 1.35 * s, 1.35 * s, 0.04 * s, '#C62F36', 0, 0.02 * s, 0, 28);
  const torus = mk(new THREE.TorusGeometry(1.35 * s, 0.05 * s, 5, 40), WHITE, 0, 0.04 * s, 0);
  torus.rotation.x = Math.PI / 2;
  p.add(torus);
  for (let k = 0; k < gifts; k++) {
    const a = (k / gifts) * Math.PI * 2 + 0.5, [c, rb] = GIFT_COLS[k % GIFT_COLS.length];
    const w = (0.42 + (k % 3) * 0.1) * s, h = (0.3 + ((k * 2) % 3) * 0.1) * s;
    const g = present(w, h, w * 0.9, c, rb);
    g.position.set(Math.cos(a) * 0.95 * s, 0.04 * s, Math.sin(a) * 0.95 * s);
    g.rotation.y = a * 1.7;
    p.add(g);
  }
  p.userData.top = 6.95 * s;
  return p;
}

// 눈사람 (앞이 +z). glasses: 선글라스 (수영장 섬)
function snowman(glasses = false) {
  const p = part();
  const snow = '#F7FBFF';
  ball(p, 0.55, snow, 0, 0.5, 0);
  ball(p, 0.42, snow, 0, 1.25, 0);
  ball(p, 0.31, snow, 0, 1.83, 0);
  for (const y of [1.15, 1.32, 1.49]) ball(p, 0.045, '#2B2B33', 0, y, 0.4 - (y - 1.15) * 0.25);
  // 목도리
  const sc = mk(new THREE.TorusGeometry(0.3, 0.08, 6, 18), RED, 0, 1.6, 0);
  sc.rotation.x = Math.PI / 2;
  p.add(sc);
  boxm(p, 0.14, 0.42, 0.06, RED, 0.18, 1.4, 0.27).rotation.z = 0.25;
  // 얼굴: 숯 눈, 당근 코, 웃는 입
  if (glasses) {
    for (const sx of [-1, 1]) ball(p, 0.085, '#1F2A44', sx * 0.11, 1.9, 0.27, 1.1, 0.8, 0.35);
    boxm(p, 0.09, 0.02, 0.02, '#1F2A44', 0, 1.91, 0.3);
  } else for (const sx of [-1, 1]) ball(p, 0.04, '#2B2B33', sx * 0.1, 1.9, 0.27);
  const nose = conem(p, 0.05, 0.28, '#F08A24', 0, 1.82, 0.42, 8);
  nose.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) ball(p, 0.025, '#2B2B33', (i - 2) * 0.06, 1.72 - Math.cos(((i - 2) / 2) * 1.1) * 0.035, 0.28);
  // 나뭇가지 팔
  for (const sx of [-1, 1]) {
    const arm = cylm(p, 0.025, 0.035, 0.75, '#6B4429', sx * 0.68, 1.4, 0, 5);
    arm.rotation.z = -sx * 1.05;
    const f = cylm(p, 0.018, 0.022, 0.2, '#6B4429', sx * 0.93, 1.62, 0, 4);
    f.rotation.z = -sx * 0.3;
  }
  // 모자: 털모자 (빨강 줄무늬와 방울)
  const hat = cylm(p, 0.17, 0.29, 0.26, '#2E9A57', 0, 2.1, 0, 14);
  hat.rotation.x = -0.12;
  cylm(p, 0.3, 0.3, 0.08, WHITE, 0, 2.0, 0, 14);
  ball(p, 0.08, WHITE, 0, 2.27, -0.04);
  return p;
}

// 산타 모자 (밑 가운데가 0)
function santaHat(r = 0.5) {
  const p = part();
  const brim = mk(new THREE.TorusGeometry(r, r * 0.26, 6, 20), WHITE, 0, 0, 0);
  brim.rotation.x = Math.PI / 2;
  p.add(brim);
  const cone = conem(p, r * 0.95, r * 1.9, RED, r * 0.18, r * 0.9, 0, 14);
  cone.rotation.z = -0.35;
  ball(p, r * 0.26, WHITE, r * 0.62, r * 1.72, 0);
  return p;
}

// 산타 할아버지 인형 (마당 꾸미기, 2026-12-16 아이 건의): 빨간 옷과 모자, 하얀 수염, 등에 멘 선물 자루 (앞이 +z, 바닥 가운데가 0)
function santa() {
  const p = part();
  const skin = '#F2CFA8', black = '#2B2B33', sack = '#A0703F';
  // 장화와 다리
  for (const sx of [-1, 1]) {
    ball(p, 0.13, black, sx * 0.16, 0.1, 0.05, 1, 0.75, 1.3);
    cylm(p, 0.1, 0.11, 0.36, RED, sx * 0.16, 0.32, 0, 10);
  }
  // 몸통: 빨간 윗옷, 아랫단 흰 털, 가운데 흰 띠, 검은 허리띠와 금빛 버클
  ball(p, 0.42, RED, 0, 0.82, 0, 1, 1.08, 0.95);
  const hem = mk(new THREE.TorusGeometry(0.33, 0.075, 6, 20), WHITE, 0, 0.5, 0);
  hem.rotation.x = Math.PI / 2;
  p.add(hem);
  boxm(p, 0.1, 0.62, 0.06, WHITE, 0, 0.86, 0.38);
  cylm(p, 0.415, 0.415, 0.1, black, 0, 0.8, 0, 20);
  boxm(p, 0.16, 0.13, 0.05, GOLD, 0, 0.8, 0.41);
  boxm(p, 0.08, 0.06, 0.06, black, 0, 0.8, 0.42);
  // 팔: 한 팔은 손을 흔들고, 한 팔은 자루 끈을 잡는다
  const armR = cylm(p, 0.085, 0.095, 0.48, RED, 0.5, 1.15, 0, 8);
  armR.rotation.z = -0.6;
  const cuff = ball(p, 0.08, WHITE, 0.635, 1.35, 0, 1.2, 0.6, 1.2);
  cuff.rotation.z = -0.6;
  ball(p, 0.085, GREEN, 0.67, 1.43, 0);
  const armL = cylm(p, 0.085, 0.095, 0.48, RED, -0.45, 0.88, 0.05, 8);
  armL.rotation.z = -0.25;
  ball(p, 0.08, WHITE, -0.5, 0.67, 0.06, 1.2, 0.6, 1.2);
  ball(p, 0.085, GREEN, -0.51, 0.6, 0.07);
  // 얼굴: 살빛 머리, 하얀 수염과 콧수염, 둥근 코, 눈, 발그레한 볼
  ball(p, 0.25, skin, 0, 1.42, 0);
  ball(p, 0.25, WHITE, 0, 1.27, 0.08, 1.05, 1.15, 0.75);
  for (const sx of [-1, 1]) ball(p, 0.075, WHITE, sx * 0.07, 1.36, 0.22, 1.3, 0.7, 0.8);
  ball(p, 0.05, '#E8977E', 0, 1.42, 0.25);
  for (const sx of [-1, 1]) {
    ball(p, 0.028, black, sx * 0.09, 1.5, 0.215);
    ball(p, 0.045, '#F0A0A0', sx * 0.15, 1.42, 0.18, 1, 0.7, 0.5);
  }
  // 모자
  const hat = santaHat(0.235);
  hat.position.set(0, 1.6, 0);
  p.add(hat);
  // 등에 멘 선물 자루와 끈
  ball(p, 0.34, sack, -0.05, 1.0, -0.42, 1, 1.1, 0.85);
  cylm(p, 0.09, 0.12, 0.12, sack, -0.05, 1.38, -0.42, 8);
  ball(p, 0.06, GOLD, -0.05, 1.33, -0.42, 1.6, 0.5, 1.6);
  const strap = boxm(p, 0.05, 0.75, 0.04, '#7A4B2E', -0.2, 1.0, 0.1);
  strap.rotation.z = -0.55;
  return p;
}

// 성탄 구유: 마구간과 구유에 누운 아기 예수, 마리아, 요셉, 목자, 양 둘, 지붕 위 별 (앞이 +z, 바닥 가운데가 0)
function nativity() {
  const p = part();
  const wood = '#9A6A3C', dark = '#6E4A2A', hay = '#E6C163', skin = '#F2CFA8';
  boxm(p, 3.6, 0.1, 2.5, hay, 0, 0.05, 0.05);
  // 마구간: 뒷벽 판자, 기둥 넷, 뒤쪽 절반만 덮는 외쪽 지붕 (위에서 보는 카메라에도 구유와 사람들이 보이게)
  for (let i = 0; i < 6; i++) boxm(p, 0.52, 2.0, 0.1, i % 2 ? wood : '#A87645', -1.3 + i * 0.52, 1.1, -1.0);
  for (const [x, z, h] of [[-1.6, -1.0, 2.05], [1.6, -1.0, 2.05], [-1.6, -0.05, 2.35], [1.6, -0.05, 2.35]]) boxm(p, 0.16, h, 0.16, dark, x, h / 2, z);
  boxm(p, 3.4, 0.14, 0.16, dark, 0, 2.3, -0.05);
  const rf = boxm(p, 3.9, 0.12, 1.35, '#8B6136', 0, 2.27, -0.52);
  rf.rotation.x = -0.31;
  boxm(p, 3.9, 0.1, 0.22, hay, 0, 2.43, 0.12).rotation.x = -0.31; // 지붕 끝 짚
  cylm(p, 0.03, 0.03, 0.7, dark, 0, 2.7, -0.05, 5);
  star(p, 0.34, 0, 3.15, -0.05);
  // 구유와 아기
  const mg = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = boxm(mg, 0.07, 0.62, 0.07, dark, sx * 0.36, 0.3, sz * 0.16);
    leg.rotation.z = sx * 0.18;
  }
  boxm(mg, 0.95, 0.12, 0.44, wood, 0, 0.5, 0);
  for (const sz of [-1, 1]) { const side = boxm(mg, 0.95, 0.24, 0.06, wood, 0, 0.64, sz * 0.22); side.rotation.x = sz * 0.3; }
  boxm(mg, 0.86, 0.08, 0.4, hay, 0, 0.62, 0);
  ball(mg, 0.3, '#FFF7E6', -0.04, 0.72, 0, 1, 0.42, 0.45); // 강보에 싸인 아기
  ball(mg, 0.11, skin, 0.25, 0.75, 0);
  ball(mg, 0.115, '#7A4B2E', 0.27, 0.78, -0.01, 0.9, 0.85, 1);
  ball(mg, 0.105, skin, 0.27, 0.75, 0.015);
  mg.position.set(0, 0, 0.45);
  p.add(mg);
  p.userData.glows.push([0.1, 0.85, 0.45, 0.6]);
  // 사람 (몸은 긴 옷, 앞이 +z): kneel이면 무릎 꿇은 키
  const person = (x, z, ry, robe, veil, h, opts = {}) => {
    const g = new THREE.Group();
    conem(g, 0.36, h, robe, 0, h / 2, 0, 12);
    ball(g, 0.16, skin, 0, h + 0.1, 0.02);
    if (veil) { ball(g, 0.19, veil, 0, h + 0.14, -0.03, 1, 1.05, 1); conem(g, 0.24, 0.5, veil, 0, h - 0.12, -0.08, 10); }
    if (opts.beard) ball(g, 0.11, opts.beard, 0, h + 0.02, 0.08, 1, 0.9, 0.7);
    if (opts.band) { const b = mk(new THREE.TorusGeometry(0.165, 0.03, 5, 16), opts.band, 0, h + 0.2, -0.01); b.rotation.x = Math.PI / 2; g.add(b); }
    if (opts.staff) {
      cylm(g, 0.03, 0.03, h + 0.55, '#7A5233', 0.34, (h + 0.55) / 2, 0.12, 6);
      if (opts.crook) { const ck = mk(new THREE.TorusGeometry(0.12, 0.03, 5, 12, Math.PI), '#7A5233', 0.22, h + 0.55, 0.12); g.add(ck); }
    }
    for (const sx of [-1, 1]) { const arm = conem(g, 0.08, 0.5, robe, sx * 0.2, h * 0.62, 0.17, 8); arm.rotation.x = 1.2; }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    p.add(g);
  };
  person(-0.8, 0.55, 1.2, '#3E6FC9', '#DCE9FA', 0.78); // 마리아: 무릎 꿇고 아기를 본다
  person(0.85, 0.2, -1.0, '#8B5E3C', '#E8D7B5', 1.32, { beard: '#5A3A22', staff: true }); // 요셉
  person(1.95, 1.05, -0.9, '#C99862', '#F3E6C9', 1.12, { band: '#B04A3A', staff: true, crook: true }); // 목자
  // 양 둘
  const sheep = (x, z, ry, s = 1) => {
    const g = new THREE.Group();
    ball(g, 0.3, '#FBF8F0', 0, 0.42, 0, 1.25, 0.95, 0.9);
    for (let i = 0; i < 6; i++) ball(g, 0.12, '#FFFFFF', -0.22 + (i % 3) * 0.22, 0.62, -0.12 + Math.floor(i / 3) * 0.24);
    ball(g, 0.13, '#4A4A52', 0.38, 0.55, 0, 1.2, 0.9, 0.85);
    for (const sz of [-1, 1]) ball(g, 0.06, '#4A4A52', 0.33, 0.62, sz * 0.13, 1, 0.5, 1.4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylm(g, 0.04, 0.04, 0.28, '#4A4A52', sx * 0.2, 0.14, sz * 0.12, 5);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    g.scale.setScalar(s);
    p.add(g);
  };
  sheep(1.3, 1.75, 2.6, 0.9);
  sheep(-1.6, 1.25, 0.6, 0.85);
  return p;
}

// 가로등 꾸미기: 기둥을 감는 빨간 리본과 화환 (h: 등불 높이, r: 기둥 굵기)
function lampDeco(h, r) {
  const p = part();
  p.add(mk(new THREE.TubeGeometry(new Helix(r + 0.025, 0.12, h - 0.42, Math.max(3, Math.round(h * 1.9)), r * 0.78 + 0.02), 36, 0.03, 3, false), RED));
  const w = wreath(0.21);
  w.position.set(0, h - 0.78, r + 0.07);
  p.add(w);
  return p;
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- 집 (houses.js): 문 화환과 앞 지붕 끝 전구 ----------
// style별 문 자리 (buildCottage와 같은 값)
export function cottageXmas(g, style) {
  const H0 = style === 'hanok' ? 0.62 : 0.32, WH = style === 'hanok' ? 2.2 : 2.5;
  const door = style === 'mushroom' ? [-0.45, 0.32 + 1.12, 2.04] : style === 'castle' ? [0, 0.32 + 1.05, 1.68] : [-0.6, H0 + 1.38, 1.99];
  const w = wreath(style === 'castle' ? 0.3 : 0.27);
  w.position.set(...door);
  g.add(w);
  // 맞배지붕 집(오두막, 벽돌집, 통나무집): 앞 지붕 끝을 따라 전구
  if (['mushroom', 'castle', 'hanok'].includes(style)) return;
  const y = H0 + WH;
  const pts = [];
  const add = (a, b) => { const n = Math.round(a.distanceTo(b) / 0.36); for (let i = 0; i <= n; i++) pts.push(a.clone().lerp(b, i / n)); };
  add(V(-2.72, y - 0.1, 2.36), V(0, y + 1.92, 2.36));
  add(V(0, y + 1.92, 2.36), V(2.72, y - 0.1, 2.36));
  const list = [];
  pts.forEach((q, i) => {
    if (i && pts[i - 1].distanceTo(q) < 0.01) return;
    list.push([q.x, q.y, q.z, 0.075, BULB_COLS[i % BULB_COLS.length], (i * 2.399) % 6.283, 1.4 + (i % 5) * 0.35]);
  });
  g.add(new THREE.Mesh(bulbBuffer(list), SHARED_BULB));
}

// 전구 모양 한데 모으기: list = [[x, y, z, 반지름, 색, 위상, 빠르기]]. 전구는 작은 공(bulbGeo)을 옮겨 쓴다
function bulbBuffer(list) {
  const bg = bulbGeo(), pos = bg.attributes.position, idx = bg.index, n = pos.count;
  const P = new Float32Array(list.length * n * 3), C = new Float32Array(list.length * n * 3), T = new Float32Array(list.length * n * 2);
  const I = new Uint32Array(list.length * idx.count);
  list.forEach(([x, y, z, r, c, ph, sp], k) => {
    for (let i = 0; i < n; i++) {
      const o = (k * n + i) * 3;
      P[o] = x + pos.getX(i) * r; P[o + 1] = y + pos.getY(i) * r; P[o + 2] = z + pos.getZ(i) * r;
      C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b;
      T[(k * n + i) * 2] = ph; T[(k * n + i) * 2 + 1] = sp;
    }
    for (let j = 0; j < idx.count; j++) I[k * idx.count + j] = k * n + idx.getX(j);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('aTw', new THREE.BufferAttribute(T, 2));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingSphere();
  return g;
}

// ---------- 전구 시계 ----------
// 마을과 내 집의 전구가 같이 쓰는 시계 (world.js가 집 안에서도 매 장면 부른다)
export function xmasTick(t) { TIME.value = t; }

// ---------- 대림절 초: 지금 켜진 초 수 ----------
// 대림절 첫째 주일부터 주일마다 하나씩(1~4), 12월 24일부터 1월 6일까지는 가운데 흰 초까지 모두(5). 그 밖의 날은 0
export function adventLit(d = new Date()) {
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (d.getMonth() === 0 && d.getDate() <= 6) return 5;
  const a = adventSunday(d.getFullYear());
  if (day < a) return 0;
  if (d.getMonth() === 11 && d.getDate() >= 24) return 5;
  return Math.min(4, Math.floor(Math.round((day - a) / 864e5) / 7) + 1);
}

// ---------- 내 집 성탄 꾸미기 물건 (homeitems.js의 xmas 물건. home.js buildItem이 부른다) ----------
// 물건 가운데 바닥이 (0, 0), 앞이 +z. 전구는 반짝이는 전구 재질 한 덩어리로 붙여서, 집이 물건을 합쳐도 색과 반짝임이 남는다
function bulbify(p) {
  p.updateMatrixWorld(true);
  const list = [], rnd = mulberry(7);
  const walk = (o) => {
    for (const [x, y, z, col, r] of o.userData.bulbs || []) {
      const q = V(x, y, z).applyMatrix4(o.matrixWorld);
      list.push([q.x, q.y, q.z, r * o.matrixWorld.getMaxScaleOnAxis(), col || BULB_COLS[Math.floor(rnd() * BULB_COLS.length)], rnd() * 6.283, 1.1 + rnd() * 1.6]);
    }
    for (const c of o.children) walk(c);
  };
  walk(p);
  if (list.length) p.add(new THREE.Mesh(bulbBuffer(list), SHARED_BULB));
  return p;
}
// glow(c): 밤에 빛나는 재질 (home.js). 반환: { g, anim } (anim.flame: 일렁이는 촛불)
export function homeDeco(id, glow) {
  const g = part(), anim = {};
  switch (id) {
    case 'h_xtree': { // 크리스마스 트리 (화분, 세 층, 방울, 전구, 꼭대기 별)
      cylm(g, 0.27, 0.31, 0.3, '#C62F36', 0, 0.15, 0, 14);
      cylm(g, 0.29, 0.29, 0.04, GOLD, 0, 0.31, 0, 14);
      cylm(g, 0.06, 0.07, 0.3, '#7A4B2E', 0, 0.45, 0, 8);
      const rnd = mulberry(3);
      [[0.56, 0.75, 0.5], [0.45, 0.65, 0.95], [0.32, 0.55, 1.35]].forEach(([r, h, y0], i) => {
        conem(g, r, h, i % 2 ? GREEN2 : GREEN, 0, y0 + h / 2, 0, 12);
        for (let k = 0; k < 6 - i; k++) {
          const a = (k / (6 - i)) * 6.283 + i, f = 0.12 + rnd() * 0.25, rad = r * (1 - f) + 0.03;
          ball(g, 0.055, ORN_COLS[(k + i * 2) % ORN_COLS.length], Math.cos(a) * rad, y0 + h * f, Math.sin(a) * rad);
        }
        for (let k = 0; k < 9 - i * 2; k++) {
          const a = (k / (9 - i * 2)) * 6.283 + 0.4 + i, f = 0.08 + rnd() * 0.5, rad = r * (1 - f) + 0.03;
          bulb(g, Math.cos(a) * rad, y0 + h * f, Math.sin(a) * rad, null, 0.035);
        }
      });
      star(g, 0.15, 0, 2.03, 0);
      break;
    }
    case 'h_xgifts': { // 선물 상자 셋
      const a = present(0.5, 0.38, 0.44, RED, GOLD); a.position.set(-0.13, 0, 0.1); a.rotation.y = 0.3; g.add(a);
      const b = present(0.34, 0.3, 0.34, '#3F6FD6', WHITE); b.position.set(0.22, 0, -0.16); b.rotation.y = -0.4; g.add(b);
      const c = present(0.28, 0.24, 0.28, '#2E9A57', RED); c.position.set(-0.12, 0.4, 0.09); c.rotation.y = 0.9; g.add(c);
      break;
    }
    case 'h_xadvent': { // 대림절 초: 작은 둥근 탁자 위 화환과 초 넷(셋째는 분홍), 가운데 흰 초
      cylm(g, 0.44, 0.44, 0.05, '#B07F4E', 0, 0.56, 0, 20);
      cylm(g, 0.05, 0.06, 0.52, '#8B5E3C', 0, 0.28, 0, 8);
      cylm(g, 0.24, 0.26, 0.04, '#8B5E3C', 0, 0.02, 0, 14);
      const ring = mk(new THREE.TorusGeometry(0.29, 0.07, 6, 18), GREEN, 0, 0.62, 0);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.3; ball(g, 0.05, i % 2 ? GREEN2 : '#256B3A', Math.cos(a) * 0.29, 0.66, Math.sin(a) * 0.29); }
      for (const a of [0.8, 2.4, 3.9, 5.5]) ball(g, 0.03, '#E0262F', Math.cos(a) * 0.33, 0.68, Math.sin(a) * 0.33);
      const lit = adventLit();
      const flames = new THREE.Group();
      const fm = new THREE.MeshBasicMaterial({ color: '#FFC845' });
      const candle = (x, z, h, col, on) => {
        cylm(g, 0.04, 0.045, h, col, x, 0.64 + h / 2, z, 10);
        cylm(g, 0.004, 0.004, 0.04, '#3B2A20', x, 0.66 + h, z, 4);
        if (!on) return;
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.085, 7), fm);
        f.position.set(x, 0.7 + h, z);
        f.userData.noMerge = true;
        f.castShadow = false;
        flames.add(f);
        const gl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), glow('#FFE08A'));
        gl.position.set(x, 0.685 + h, z);
        g.add(gl);
      };
      // 왼쪽 앞에서 시계 방향으로 첫째, 둘째, 셋째(분홍), 넷째 주일 초
      [[-1, 1], [-1, -1], [1, -1], [1, 1]].forEach(([sx, sz], k) => candle(sx * 0.205, sz * 0.205, 0.26, k === 2 ? '#F08DB8' : '#7B4FB5', k < lit));
      candle(0, 0, 0.34, WHITE, lit >= 5);
      if (flames.children.length) { g.add(flames); anim.flame = flames; }
      break;
    }
    case 'h_xcrib': { // 성탄 구유 (마을 광장 남쪽 구유의 작은 모형)
      const n = nativity();
      n.scale.setScalar(0.47);
      n.position.z = -0.15;
      g.add(n);
      break;
    }
    case 'h_xwreath': { // 화환 받침: 나무 받침대에 건 화환 (빨간 매듭, 따뜻한 전구)
      for (const sx of [-1, 1]) { const leg = boxm(g, 0.06, 1.5, 0.06, '#8B5E3C', sx * 0.24, 0.72, 0.04); leg.rotation.z = sx * 0.12; leg.rotation.x = -0.08; }
      const back = boxm(g, 0.06, 1.4, 0.06, '#8B5E3C', 0, 0.66, -0.26); back.rotation.x = 0.34;
      boxm(g, 0.56, 0.06, 0.08, '#8B5E3C', 0, 0.62, 0.06);
      const w = wreath(0.36, true);
      w.position.set(0, 1.08, 0.12);
      g.add(w);
      break;
    }
    case 'y_xsnowman': {
      const s = snowman();
      s.scale.setScalar(0.85);
      g.add(s);
      break;
    }
    case 'y_xsanta': g.add(santa()); break; // 산타 할아버지 인형
    case 'y_xtree': {
      const t = xmasTree(0.42, 4, 11);
      star(t, 0.24, 0, t.userData.top + 0.18, 0);
      g.add(t);
      break;
    }
    case 'y_xarch': { // 전구 아치: 사탕 줄무늬 기둥 둘과 초록 아치, 꼭대기 빨간 매듭
      for (const sx of [-1, 1]) {
        cylm(g, 0.07, 0.08, 1.9, WHITE, sx * 0.85, 0.95, 0, 10);
        const rb = mk(new THREE.TubeGeometry(new Helix(0.085, 0.05, 1.85, 4), 40, 0.025, 4, false), RED, sx * 0.85, 0, 0);
        g.add(rb);
        for (let k = 0; k < 5; k++) bulb(g, sx * 0.85 + Math.cos(k * 2.2) * 0.12, 0.35 + k * 0.36, Math.sin(k * 2.2) * 0.12, null, 0.05);
      }
      const arch = mk(new THREE.TorusGeometry(0.85, 0.1, 6, 22, Math.PI), GREEN, 0, 1.9, 0);
      g.add(arch);
      for (let k = 0; k < 9; k++) ball(g, 0.11, k % 2 ? GREEN2 : '#256B3A', Math.cos((k / 8) * Math.PI) * 0.85, 1.9 + Math.sin((k / 8) * Math.PI) * 0.85, 0.04);
      for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI; bulb(g, Math.cos(a) * 0.96, 1.9 + Math.sin(a) * 0.96, 0.06, null, 0.055); }
      bow(g, 0, 2.72, 0.14, 1.6);
      break;
    }
    default:
      boxm(g, 0.5, 0.5, 0.5, '#ccc', 0, 0.25, 0);
  }
  return { g: bulbify(g), anim };
}

// ---------- 마을 전체 꾸미기 ----------
export class Xmas {
  // v: Village, signMesh: 팻말 만들기 (world.js)
  constructor(v, { signMesh } = {}) {
    this.v = v;
    this.signMesh = signMesh;
    this.root = new THREE.Group();
    this.root.name = 'xmas';
    this.hosts = [];
    this.zones = new Map();
    this.rnd = mulberry(1225);
    this.flashT = 0;
    this.glow = 0;
    this.build();
    for (const h of this.hosts) this.finish(h);
    v.scene.add(this.root);
  }

  // 장식 묶음의 주인: 흐려지는 건물(fade)에 붙은 장식은 건물과 함께 흐려지도록 재질을 따로 쓴다
  host(fade) {
    const h = { fade, g: new THREE.Group(), bulbs: [], glows: [], op: 1, mats: [], halos: [] };
    this.hosts.push(h);
    return h;
  }
  // 건물에 붙지 않은 장식은 자리(섬마다, 마을 섬은 네 쪽)끼리 묶는다. 화면 밖 묶음은 그리지 않는다
  zone(x, z) {
    let k = regionOf(x, z);
    if (k === 'main') k += (x >= 0 ? 'E' : 'W') + (z >= 0 ? 'S' : 'N');
    if (!this.zones.has(k)) this.zones.set(k, this.host(null));
    return this.zones.get(k);
  }
  // 장식 묶음(part)을 주인에게 넣는다. m을 주면 그 행렬(건물 자리)로 옮긴다
  put(h, p, m = null) {
    if (m) p.applyMatrix4(m);
    p.updateMatrixWorld(true);
    const walk = (o) => {
      for (const [x, y, z, col, r] of o.userData.bulbs || []) {
        const q = V(x, y, z).applyMatrix4(o.matrixWorld);
        h.bulbs.push([q.x, q.y, q.z, col, r * o.matrixWorld.getMaxScaleOnAxis()]);
      }
      for (const [x, y, z, s] of o.userData.glows || []) {
        const q = V(x, y, z).applyMatrix4(o.matrixWorld);
        h.glows.push([q.x, q.y, q.z, s * o.matrixWorld.getMaxScaleOnAxis()]);
      }
      for (const c of o.children) walk(c);
    };
    walk(p);
    h.g.add(p);
    return p;
  }
  // 바닥 자리에 장식 묶음을 놓는다
  place(h, p, x, z, ry = 0, s = 1, y = 0) {
    p.position.set(x, y, z);
    p.rotation.y = ry;
    p.scale.setScalar(s);
    return this.put(h, p);
  }
  // 건물: v.doors의 묶음 (자리 행렬과 흐려지는 정보)
  building(id) {
    const d = this.v.doors.find((q) => q.id === id);
    if (!d || !d.group) return null;
    d.group.updateMatrixWorld(true);
    return { m: d.group.matrixWorld.clone(), fade: d.group.userData.fade || null, group: d.group };
  }

  finish(h) {
    const g = h.g;
    this.root.add(g);
    const vc = h.fade ? VC.clone() : VC;
    mergeColored(g, vc);
    if (h.fade) g.traverse((o) => { if (o.isMesh && o.material === STAR_MAT) o.material = h.starMat || (h.starMat = STAR_MAT.clone()); });
    mergeStatic(g);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = o.material === vc && h.castShadow; o.receiveShadow = false; } });
    const mats = [vc];
    if (h.starMat) mats.push(h.starMat);
    if (h.bulbs.length) {
      const list = [], PP = [], PC = [], PT = [], rnd = this.rnd;
      for (const [x, y, z, col, r] of h.bulbs) {
        const c = col || BULB_COLS[Math.floor(rnd() * BULB_COLS.length)];
        const ph = rnd() * 6.283, sp = 1.1 + rnd() * 1.6;
        list.push([x, y, z, r, c, ph, sp]);
        PP.push(x, y, z); PC.push(c.r, c.g, c.b); PT.push(ph, sp);
      }
      const bm = h.fade ? new BulbMaterial() : SHARED_BULB;
      const mesh = new THREE.Mesh(bulbBuffer(list), bm);
      mesh.userData.noMerge = true;
      g.add(mesh);
      mats.push(bm);
      h.bulbMat = bm;
      // 빛 번짐 (저녁과 밤)
      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.Float32BufferAttribute(PP, 3));
      pg.setAttribute('color', new THREE.Float32BufferAttribute(PC, 3));
      pg.setAttribute('aTw', new THREE.Float32BufferAttribute(PT, 2));
      const hm = new HaloMaterial(1.0);
      const pts = new THREE.Points(pg, hm);
      pts.visible = false;
      pts.raycast = () => {}; // 빛 번짐은 누를 수 없다 (트리 둘레 땅을 눌러도 걸어가게)
      g.add(pts);
      h.halos.push({ pts, mat: hm, k: 0.9 });
    }
    if (h.glows.length) {
      const PP = [], PC = [], PT = [];
      for (const [x, y, z] of h.glows) { PP.push(x, y, z); PC.push(1, 0.85, 0.45); PT.push(0, 1.2); }
      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.Float32BufferAttribute(PP, 3));
      pg.setAttribute('color', new THREE.Float32BufferAttribute(PC, 3));
      pg.setAttribute('aTw', new THREE.Float32BufferAttribute(PT, 2));
      const hm = new HaloMaterial(2.6);
      const pts = new THREE.Points(pg, hm);
      pts.visible = false;
      pts.raycast = () => {};
      g.add(pts);
      h.halos.push({ pts, mat: hm, k: 0.7 });
    }
    h.mats = mats;
  }

  build() {
    const v = this.v;
    this.buildPlaza();
    this.buildNativity();
    this.buildBuildings();
    // 가로등 (섬마다 적어 둔 자리)
    for (const [x, z, h, r] of v.lampSpots || []) this.place(this.zone(x, z), lampDeco(h, r), x, z, 0);
    // 다리 난간 전구와 기둥 리본
    for (const b of BRIDGES) this.bridge(b);
    // 마을 섬 소나무: 방울, 전구, 꼭대기 별
    const rnd = mulberry(77);
    for (const [x, z, s] of v.pineSpots || []) {
      const p = part();
      [[1.3, 1.6, 1.1], [1.05, 1.4, 2.05], [0.75, 1.2, 3.0]].forEach(([r, h, y0], i) => {
        const no = 3 + (2 - i), nb = 5 + (2 - i) * 2;
        for (let k = 0; k < no; k++) {
          const a = rnd() * 6.283, f = 0.1 + rnd() * 0.3, rad = r * (1 - f) + 0.06;
          ball(p, 0.11, ORN_COLS[Math.floor(rnd() * ORN_COLS.length)], Math.cos(a) * rad, y0 + h * f - 0.05, Math.sin(a) * rad);
        }
        for (let k = 0; k < nb; k++) {
          const a = rnd() * 6.283, f = 0.05 + rnd() * 0.5, rad = r * (1 - f) + 0.05;
          bulb(p, Math.cos(a) * rad, y0 + h * f, Math.sin(a) * rad, null, 0.075);
        }
      });
      star(p, 0.26, 0, 4.32, 0);
      this.place(this.zone(x, z), p, x, z, rnd() * 6.283, s);
    }
    // 마을 섬 둥근 나무: 셋 가운데 둘에 전구를 두른다
    for (const [x, z, s] of v.treeSpots || []) {
      if (rnd() < 0.33) continue;
      this.place(this.zone(x, z), this.crownBulbs(rnd, 1.18, 2.35, 0.9, 8), x, z, 0, s);
    }
    // 다른 섬 나무 (makeTree): 흐려지는 나무는 빼고 (전구만 남아 보이지 않게)
    v.scene.updateMatrixWorld(true);
    const trees = [];
    v.scene.traverse((o) => { if (o.userData.tree && !o.userData.fade) trees.push(o); });
    for (const t of trees) {
      if (rnd() < 0.3) continue;
      const p = t.userData.tree.kind === 'palm' ? this.palmBulbs() : this.crownBulbs(rnd, 1.18, 2.35, 0.9, 7);
      this.put(this.zone(t.matrixWorld.elements[12], t.matrixWorld.elements[14]), p, t.matrixWorld);
    }
    this.buildIsles();
  }

  // 둥근 나무 잎 둘레 전구 (반지름 r, 가운데 높이 cy, 세로 납작 sy)
  crownBulbs(rnd, r, cy, sy, n) {
    const p = part();
    const warm = rnd() < 0.4;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + rnd() * 0.5, e = -0.25 + rnd() * 1.0;
      bulb(p, Math.cos(a) * Math.cos(e) * r, cy + Math.sin(e) * r * sy, Math.sin(a) * Math.cos(e) * r, warm ? WARM : null, 0.085);
    }
    return p;
  }
  // 야자나무 줄기를 감아 오르는 전구 (makeTree의 휜 줄기를 따른다)
  palmBulbs() {
    const p = part();
    for (let k = 0; k < 11; k++) {
      const y = 0.4 + k * 0.29, i = (y - 0.37) / 0.7, a = k * 1.2;
      bulb(p, i * i * 0.025 + Math.cos(a) * 0.22, y, Math.sin(a) * 0.22, k % 2 ? WARM : null, 0.08);
    }
    return p;
  }

  // ---------- 광장 큰 트리 ----------
  buildPlaza() {
    const v = this.v;
    if (v.plazaTree) v.plazaTree.visible = false; // 원래 둥근 나무는 감춘다 (자리와 장애물은 같다)
    const x = 0, z = -4.4;
    const fade = v.makeFadeable(new THREE.Group(), x, z, 3.2);
    const h = this.host(fade);
    h.castShadow = true;
    const t = xmasTree(1, 7, 25);
    this.place(h, t, x, z, 0.3);
    // 꼭대기 별은 천천히 돈다
    const s = new THREE.Mesh(starGeo().clone(), new THREE.MeshToonMaterial({ color: '#FFD447', gradientMap: toonGradient(), emissive: new THREE.Color('#FFB800'), emissiveIntensity: 0.8 }));
    s.scale.setScalar(0.55);
    s.position.set(x, t.userData.top + 0.45, z);
    s.userData.noMerge = true;
    h.g.add(s);
    h.glows.push([x, t.userData.top + 0.45, z, 0.55]);
    h.spin = s;
    this.treeStar = s;
    this.treeHost = h;
    fade.mats.push(s.material);
    s.material.userData.base = 1;
    v.addObstacleCircle(x, z, 1.25);
    h.g.userData.pick = { type: 'xmas', what: 'tree' };
    v.pickRoots.push(h.g);
  }

  // ---------- 성탄 구유 (광장 남쪽 길가) ----------
  buildNativity() {
    const v = this.v;
    const x = 4.6, z = 7.3, ry = -0.64;
    const fade = v.makeFadeable(new THREE.Group(), x, z, 2.4);
    const h = this.host(fade);
    h.castShadow = true;
    this.place(h, nativity(), x, z, ry, 1.1);
    if (this.signMesh) {
      const sg = new THREE.Group();
      sg.add(mk(new THREE.BoxGeometry(0.1, 0.9, 0.1), '#8B5E3C', 0, 0.45, 0));
      const sm = this.signMesh('아기 예수님이 오셨어요', 2.0, { bg: '#FFFDF7', fg: '#8B4A2E', border: '#C2453A', sub: '누가복음 2장' });
      sm.position.set(0, 1.05, 0.06);
      sg.add(sm);
      sg.userData.bulbs = []; sg.userData.glows = [];
      // 팻말은 구유 앞 왼쪽 (앞에서 보아), 구유를 가리지 않게 조금 비스듬히
      const lx = -2.25, lz = 1.75;
      const c = Math.cos(ry), s = Math.sin(ry);
      this.place(h, sg, x + lx * c + lz * s, z - lx * s + lz * c, ry + 0.35);
    }
    v.addObstacleBox(x + Math.sin(ry) * 0.35, z + Math.cos(ry) * 0.35, 2.15, 1.5, ry);
    const door = new THREE.Vector3(x + Math.sin(ry) * 2.75, 0, z + Math.cos(ry) * 2.75);
    v.doors.push({ id: 'xmas_nativity', name: '성탄 구유', pos: door, group: h.g });
    h.g.userData.pick = { type: 'building', id: 'xmas_nativity' };
    v.pickRoots.push(h.g);
  }

  // ---------- 마을 섬 건물 ----------
  buildBuildings() {
    // 암송의 집: 앞 박공 지붕 끝, 옆 처마, 종탑 뾰족 지붕 모서리에 전구, 문에 화환
    let b = this.building('memory');
    if (b) {
      const h = this.host(b.fade), p = part();
      strand(p, V(-4.46, 4.14, 3.66), V(0, 7.34, 3.66), 0.42);
      strand(p, V(0, 7.34, 3.66), V(4.46, 4.14, 3.66), 0.42);
      for (const sx of [-1, 1]) strand(p, V(sx * 4.5, 4.08, 3.5), V(sx * 4.5, 4.08, -3.5), 0.5, 0.12);
      const tx = -2.6, tz = -1.5, c = 1.55 / Math.SQRT2 + 0.05;
      for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) strand(p, V(tx + cx * c, 9.42, tz + cz * c), V(tx, 11.85, tz), 0.4, 0, [new THREE.Color('#FFF1B8')]);
      for (const [a, bb] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) strand(p, V(tx + a[0] * 1.18, 9.16, tz + a[1] * 1.18), V(tx + bb[0] * 1.18, 9.16, tz + bb[1] * 1.18), 0.42, 0.1);
      const w = wreath(0.4);
      w.position.set(0, 2.36, 3.02);
      p.add(w);
      this.put(h, p, b.m);
    }
    // 필사 도서관(2026-12-31까지): 박공 전구, 앞 기둥 넷을 감는 사탕 리본, 기둥 사이 초록 줄 장식과 매듭, 둥근 지붕 둘레 전구, 문 화환
    b = this.building('library');
    if (b && TD_ON) {
      // 통독 등대: 책방 박공 전구, 탑을 감아 오르는 전구 줄, 난간 아래 전구, 문 화환
      const h = this.host(b.fade), p = part(), F = 3.6;
      strand(p, V(-3.5, 3.1, F), V(0, 4.86, F), 0.4);
      strand(p, V(0, 4.86, F), V(3.5, 3.1, F), 0.4);
      for (let i = 0; i < 46; i++) {
        const t = i / 45, a = t * Math.PI * 5 + 0.4, y = 4.9 + t * 4.1, r = 2.05 - 0.7 * ((y - 1.1) / 8.2) + 0.1;
        bulb(p, Math.sin(a) * r, y, -0.9 + Math.cos(a) * r, i % 2 ? WARM : null);
      }
      const w = wreath(0.36);
      w.position.set(0, 2.2, 3.2);
      p.add(w);
      this.put(h, p, b.m);
    } else if (b) {
      const h = this.host(b.fade), p = part();
      strand(p, V(-3.38, 5.24, 4.5), V(0, 6.86, 4.5), 0.4);
      strand(p, V(0, 6.86, 4.5), V(3.38, 5.24, 4.5), 0.4);
      const cols = [-2.6, -0.9, 0.9, 2.6];
      for (const px of cols) {
        const rb = mk(new THREE.TubeGeometry(new Helix(0.3, 0.7, 4.75, 3.5, 0.27), 80, 0.045, 5, false), RED);
        rb.position.set(px, 0, 3.75);
        p.add(rb);
      }
      const sw = [-3.2, ...cols, 3.2];
      for (let i = 0; i < sw.length - 1; i++) {
        const a = V(sw[i], 4.98, 4.46), c2 = V(sw[i + 1], 4.98, 4.46);
        const pts = [];
        for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(V(a.x + (c2.x - a.x) * t, a.y - 0.32 * Math.sin(Math.PI * t), a.z + 0.05 * Math.sin(Math.PI * t))); }
        p.add(mk(new THREE.TubeGeometry(new Path3(pts), 16, 0.085, 6, false), GREEN));
        for (let k = 1; k < 8; k += 2) bulb(p, pts[k].x, pts[k].y - 0.06, pts[k].z + 0.06);
      }
      for (const px of cols) bow(p, px, 4.98, 4.56, 1.1);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; bulb(p, Math.sin(a) * 1.99, 7.12, -0.2 + Math.cos(a) * 1.99, i % 2 ? WARM : null); }
      const w = wreath(0.42);
      w.position.set(0, 2.25, 3.06);
      p.add(w);
      this.put(h, p, b.m);
    }
    // 열매 상점: 앞 지붕 끝 전구, 지붕 위 큰 사과에 산타 모자, 차양 아래 전구
    b = this.building('shop');
    if (b) {
      const h = this.host(b.fade), p = part();
      strand(p, V(-3.16, 3.1, 2.62), V(0, 4.98, 2.62), 0.38);
      strand(p, V(0, 4.98, 2.62), V(3.16, 3.1, 2.62), 0.38);
      const hat = santaHat(0.48);
      hat.position.set(0.05, 5.98, 0);
      hat.rotation.z = -0.28;
      p.add(hat);
      this.put(h, p, b.m);
    }
    // 묵상의 숲: 두 겹 처마 끝을 따라 전구, 지붕 꼭대기 별
    b = this.building('qt');
    if (b) {
      const h = this.host(b.fade), p = part();
      for (const [r, y, step, sag] of [[4.64, 3.6, 0.42, 0.14], [2.94, 4.92, 0.4, 0.1]]) {
        for (let k = 0; k < 8; k++) {
          const a0 = (k / 8) * Math.PI * 2, a1 = ((k + 1) / 8) * Math.PI * 2;
          strand(p, V(Math.sin(a0) * r, y, Math.cos(a0) * r), V(Math.sin(a1) * r, y, Math.cos(a1) * r), step, sag);
        }
      }
      star(p, 0.36, 0, 7.7, 0);
      this.put(h, p, b.m);
    }
    // 내 집: 울타리 위 전구 (문 화환과 지붕 전구는 집 모양에 붙는다)
    b = this.building('home');
    if (b) {
      const h = this.host(b.fade), p = part();
      for (const s of [-1, 1]) strand(p, V(s * 1.55, 0.78, 2.92), V(s * 3.15, 0.78, 2.92), 0.32, 0.05);
      this.put(h, p, b.m);
    }
    // 눈사람 셋 (길가 빈 풀밭)
    for (const [x, z, ry] of [[-3.9, 6.0, 0.64], [16.0, 8.0, -0.64], [-6.5, -4.2, 0.9]]) {
      this.place(this.zone(x, z), snowman(), x, z, ry);
      this.v.addObstacleCircle(x, z, 0.5);
    }
  }

  // 다리: 양쪽 위 난간에 기둥 사이마다 늘어진 전구, 기둥 하나 건너 빨간 매듭
  bridge(b) {
    const [d0, d1] = b.deck, len = d1 - d0, n = Math.round(len / 1.6);
    const W = 2.6, c0 = W / 2 - 0.05;
    let toW;
    if (b.along === 'u') toW = (c, a) => [b.sx + c * b.uz + a * b.ux, b.sz - c * b.ux + a * b.uz];
    else if (b.along === 'z') { const cx = (b.x0 + b.x1) / 2; toW = (c, a) => [cx + c, a]; } else { const cz = (b.z0 + b.z1) / 2; toW = (c, a) => [a, cz + c]; }
    const p = part();
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const a0 = d0 + (i / n) * len, a1 = d0 + ((i + 1) / n) * len;
        for (let k = 1; k <= 4; k++) {
          const t = k / 5, a = a0 + (a1 - a0) * t;
          const [x, z] = toW(s * (c0 + 0.02), a);
          bulb(p, x, 0.8 - 0.2 * Math.sin(Math.PI * t), z, null, 0.07);
        }
      }
      for (let i = 0; i <= n; i += 2) {
        const [x, z] = toW(s * (c0 + 0.09), d0 + (i / n) * len);
        const g = part();
        bow(g, 0, 0, 0, 0.9);
        g.position.set(x, 0.78, z);
        const [ox, oz] = toW(s * (c0 + 1.09), d0 + (i / n) * len); // 바깥쪽을 본다
        g.rotation.y = Math.atan2(ox - x, oz - z);
        p.add(g);
      }
    }
    const [mx, mz] = toW(0, (d0 + d1) / 2);
    this.put(this.zone(mx, mz), p);
  }

  // ---------- 다른 섬 ----------
  buildIsles() {
    const v = this.v;
    // 레이싱 섬 자리 (a: 다리를 보고 오른쪽, b: 다리 쪽이 - ) → 마을 좌표 (raceisle.js toWorld와 같다)
    const race = (a, b) => [RACE_ISLE.x - a * RB_U.z + b * RB_U.x, RACE_ISLE.z + a * RB_U.x + b * RB_U.z];
    // 놀이동산 섬 문: 아치를 따라 전구 (문과 함께 흐려진다)
    const gate = v.fadeables.find((f) => f.x === 0 && f.z === 45.0 && f.r === 2.2);
    {
      const h = gate ? this.host(gate) : this.zone(0, 45), p = part();
      for (const zz of [-0.13, 0.13]) for (let k = 0; k <= 14; k++) { const a = (k / 14) * Math.PI; bulb(p, Math.cos(a) * 1.9, 3.0 + Math.sin(a) * 1.9, zz); }
      this.place(h, p, 0, 45.0, 0);
    }
    // 섬마다 작은 트리와 눈사람 (설 수 있는 빈자리인지 확인하고 놓는다)
    const spots = [
      ['tree', -6.8, 49.2, 0.4, 0.5], ['snow', 6.8, 49.0, -0.4], // 놀이동산 섬 문 안쪽 양옆
      ['tree', ...fromOld('pool', 61.5, 3.6), -0.5, 0.48], ['snowg', ...fromOld('pool', 50.6, 3.4), 0.5], // 바닷가 마을 (선글라스 눈사람)
      ['tree', ...fromOld('board', -46.9, -10.6), -0.6, 0.48], ['snow', ...fromOld('board', -47.4, 1.2), -0.8], // 보드게임 공원 입구 양옆
      ['snow', ...fromOld('hide', 2.9, -63.6), 0.2], // 숨바꼭질 숲 입구에서 들어오는 길가
      ['tree', ...fromOld('nbr', -45.2, 39.9), -2.4, 0.5], // 이웃 마을 입구
      ['tree', ...race(-17.5, -34.5), 0.6, 0.55], ['snow', ...race(10, -37.5), 0.3], // 레이싱 섬 마당 (다리에서 들어와 양옆)
    ];
    for (const [kind, x0, z0, ry, s] of spots) {
      // 빈자리인지 보고, 막혀 있으면 둘레 2m 안에서 가장 가까운 빈자리를 찾는다
      const pad = kind === 'tree' ? 0.95 : 0.6;
      let x = x0, z = z0, ok = v.standable(x, z, pad);
      for (let r = 0.4; !ok && r <= 2; r += 0.4) for (let k = 0; k < 8 && !ok; k++) {
        x = x0 + Math.cos((k / 8) * Math.PI * 2) * r; z = z0 + Math.sin((k / 8) * Math.PI * 2) * r;
        ok = v.standable(x, z, pad);
      }
      if (!ok) continue;
      if (kind === 'tree') {
        const t = xmasTree(s, 3, Math.round(x * 7 + z));
        star(t, 0.34, 0, t.userData.top + 0.3, 0);
        this.place(this.zone(x, z), t, x, z, ry);
        v.addObstacleCircle(x, z, 0.75);
      } else {
        this.place(this.zone(x, z), snowman(kind === 'snowg'), x, z, ry);
        v.addObstacleCircle(x, z, 0.5);
      }
    }
    // 숨바꼭질 섬 술래 나무: 잎 둘레 전구와 꼭대기 별 (나무와 함께 흐려진다)
    const hs = this.building('hs_tree');
    if (hs) {
      const h = this.host(hs.fade), p = part();
      const rnd = mulberry(9);
      for (const [cx, cy, cz, r] of [[0, 4.4, 0, 2.3], [1.4, 3.9, 0.4, 1.5], [-1.5, 3.95, -0.3, 1.55], [0.2, 5.4, -0.3, 1.6]]) {
        const n = Math.round(r * 13);
        for (let k = 0; k < n; k++) {
          const a = rnd() * 6.283, e = -0.3 + rnd() * 1.1;
          bulb(p, cx + Math.cos(a) * Math.cos(e) * (r + 0.04), cy + Math.sin(e) * (r + 0.04) * 0.82, cz + Math.sin(a) * Math.cos(e) * (r + 0.04), null, 0.12);
        }
      }
      star(p, 0.5, 0.2, 7.1, -0.3);
      this.put(h, p, hs.m);
    }
    // 이웃 마을 분수 둘레 전구
    const nb = v.obstacles.find((o) => o.t === 'c' && o.r === 1.55 && o.hard);
    if (nb) {
      const p = part();
      for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; bulb(p, nb.x + Math.cos(a) * 1.52, 0.55, nb.z + Math.sin(a) * 1.52); }
      this.put(this.zone(nb.x, nb.z), p);
    }
  }

  // 광장 트리를 눌렀을 때: 불빛이 무지개로 흐르고 별이 빨리 돈다 (찬송 두 소절이 울리는 동안, 약 6초)
  tap(what) {
    if (what === 'tree') this.flashT = TREE_FLASH;
  }

  update(dt, t) {
    // 저녁·밤 빛 번짐 (v.glowLevel: 0 낮 ~ 1 밤)
    const gl = this.v.glowLevel || 0;
    if (this.flashT > 0) this.flashT = Math.max(0, this.flashT - dt);
    const fl = this.flashT > 0 ? Math.min(1, this.flashT / 0.5, (TREE_FLASH - this.flashT) / 0.25) : 0;
    if (this.treeHost) {
      if (this.treeHost.bulbMat) this.treeHost.bulbMat.flash.value = fl;
      for (const hl of this.treeHost.halos) hl.mat.flash.value = fl;
      this.treeHost.spin.rotation.y += dt * (0.6 + fl * 6);
    }
    for (const h of this.hosts) {
      const op = h.fade ? h.fade.op : 1;
      if (h.fade && op !== h.op) {
        h.op = op;
        for (const mt of h.mats) {
          const tr = op < 0.99;
          if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
          mt.opacity = op;
          mt.depthWrite = op > 0.99;
        }
      }
      for (const hl of h.halos) {
        const lit = h === this.treeHost ? Math.max(gl, fl * 0.8) : gl;
        const o = lit * hl.k * op;
        hl.pts.visible = o > 0.03;
        hl.mat.opacity = o;
      }
    }
  }
}
