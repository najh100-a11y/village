// 진숲 어린이 마을 — 내 집: 방, 마당, 밭을 꾸민다
// 내 집은 마을과 떨어진 따로 된 장면(scene)이다. 마을 섬과 겹치지 않게 멀리(HOME_O) 둔다.
// 들어가면 내 주민과 애완동물, 해와 하늘빛이 이 장면으로 옮겨 오고, 나가면 마을로 돌아간다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient, Avatar } from './avatar.js';
import { mergeStatic, mergeColored } from './merge.js';
import { makeTree } from './isles.js';
import {
  HOME_ITEMS, HARVEST, ROOM, GARDEN, ISLAND, footprint, centerOf, growStage, isSeed, setBeds, bedAt, wetPlant,
  WALLS, FLOORS, BUILD_IDS, PLAN, HALL, HALL_STYLE, hallRect, doorList, setRooms, builtRooms, spaces, styleOf, cookAt,
  UP, UP_Y, STAIR, STAIR_BOTTOM, STAIR_TOP, LANDING, UP_DOOR, setUp, LIGHT_IDS,
} from './homeitems.js';
import { buildShell, wallSkin, lookOf, roofColor } from './houses.js';
import { PET_ITEMS } from './pets-data.js';
import { makeAnyPet } from './critters.js';
import { dressPet, undress, flapWear } from './petwear.js';
import { cleanWear } from './petwear-data.js';
import { homeDeco } from './xmas.js';
import { homeGood } from './goods3d.js';
import { buildCraft } from './craft3d.js';

export const HOME_O = { x: 1000, z: 1000 };
// 앉거나 누울 수 있는 가구: seats(물건 안 자리 x, z), y(뿌리 높이: 앉으면 발, 누우면 엉덩이), front(앞에 서는 곳 z), side(침대 옆),
// turn(앉아서 보는 쪽을 돌린다: 피아노 의자는 건반 쪽을 본다), swing(그네: 앉으면 발판과 함께 흔들린다)
const SWING_REST = 0.3, SWING_MAX = 1.0, SWING_W = 2.45; // 그네: 가만히 탈 때 흔들림, 가장 높이, 흔들리는 빠르기(라디안/초, 한 번 오가는 데 약 2.6초)
// 미끄럼틀: 미끄럼판 기울기(라디안)와 판 가운데 (물건 안 좌표)
export const SLIDE_TILT = Math.atan2(1.32, 2.15);
const SLIDE_C = { y: 0.8, z: 0.25 };
// seats의 [x, z] 뒤에 [보는 쪽, 일어서는 곳 z]를 더 줄 수 있다 (식탁 의자: 식탁을 마주 보고, 의자 뒤로 일어선다)
// upper: 2층 침대 위 칸. y(누우면 엉덩이 높이), side(사다리 옆 일어서는 곳 [x, z]), ladder(사다리 앞 오르는 곳 [x, z]), top(다 올랐을 때 발 높이)

// 식탁에 차린 요리 자리 (2026-12-09, 서버 sql/2026-12-09-home-dishes.sql의 kids__dish_slots와 자리 수가 같다)
// 탁자 물건 안 좌표 [x, 윗면 높이, z, 크기]. 식탁은 놓여 있는 흰 접시 네 개 위, 피크닉 탁자는 체크무늬 천 양옆, 동그란 탁자는 찻잔 옆
export const DISH_SLOTS = {
  h_dtable: [[-0.42, 0.815, -0.28, 0.55], [0.42, 0.815, -0.28, 0.55], [-0.42, 0.815, 0.28, 0.55], [0.42, 0.815, 0.28, 0.55]],
  y_picnic: [[-0.52, 0.785, 0.16, 0.55], [0.55, 0.785, 0.18, 0.55]],
  h_table: [[-0.15, 0.63, -0.12, 0.45]],
};
const DISH_ORDER = ['h_dtable', 'y_picnic', 'h_table'];

const REST = {
  h_bed: { lie: true, seats: [[0, -0.05]], y: 0.86, side: 1.45, front: 1.95 },
  h_bunk: { lie: true, seats: [[0, -0.05]], y: 0.77, side: 1.45, front: 1.95, upper: { y: 1.87, side: [1.45, 1.14], ladder: [1.2, 1.14], top: 1.55 } },
  h_sofa: { seats: [[-0.38, 0.06], [0.38, 0.06]], y: 0.3, front: 0.95 },
  h_bigsofa: { seats: [[-0.88, 0.06], [0, 0.06], [0.88, 0.06]], y: 0.3, front: 0.95 },
  h_chair: { seats: [[0, 0.02]], y: 0.29, front: 0.8 },
  h_rocking: { seats: [[0, 0.02]], y: 0.3, front: 0.85 },
  h_beanbag: { seats: [[0, 0.06]], y: 0.2, front: 0.85 },
  h_dtable: { seats: [[-0.42, 1.04, Math.PI, 1.85], [0.42, 1.04, Math.PI, 1.85], [-0.42, -1.04, 0, -1.85], [0.42, -1.04, 0, -1.85]], y: 0.28, front: 1.85 },
  y_bench: { seats: [[-0.45, 0.02], [0.45, 0.02]], y: 0.24, front: 0.85 },
  h_piano: { seats: [[0, 0.64]], y: 0.22, front: 1.25, turn: Math.PI },
  y_swing: { seats: [[0, 0.02]], y: 0.33, front: 1.4, swing: true },
  h_toilet: { seats: [[0, 0.04]], y: 0.2, front: 0.85 },
  h_bathtub: { seats: [[0, -0.55]], y: -0.14, front: 1.95 }, // 욕조 바닥(0.1)에 앉으면 물(0.5)이 배까지 온다
};
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
const GATE = { x: 0, z: 9.2 }, CLOSET = { x: -9.45, z: -8.55 };
const WALK = { x0: ISLAND.x0 + 0.6, x1: ISLAND.x1 - 0.6, z0: ISLAND.z0 + 0.6, z1: ISLAND.z1 - 0.7 };
const PR = 0.42;
const PLANT_Y = 0.13; // 밭 식물의 뿌리 높이 (두둑 윗면 0.16보다 조금 아래)
const WH = 2.4, TRIM = '#C99862';
// 선분 p-q가 네모(x0~x1, z0~z1)를 지나는지
function segHitsRect(p, q, x0, x1, z0, z1) {
  let t0 = 0, t1 = 1;
  const dx = q.x - p.x, dz = q.z - p.z;
  for (const [pp, qq] of [[-dx, p.x - x0], [dx, x1 - p.x], [-dz, p.z - z0], [dz, z1 - p.z]]) {
    if (pp === 0) { if (qq < 0) return false; continue; }
    const t = qq / pp;
    if (pp < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t0 < t1;
}

// 벽지와 바닥 그림 (같은 무늬는 한 번만 만든다)
const patTex = new Map();
function patternTex(kind, c, c2, rx, ry) {
  const key = `${kind}|${c}|${c2}|${rx}|${ry}`;
  if (patTex.has(key)) return patTex.get(key);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  x.fillStyle = c; x.fillRect(0, 0, 64, 64);
  x.fillStyle = c2;
  if (kind === 'plank') { x.fillRect(0, 0, 3, 64); x.globalAlpha = 0.35; x.fillRect(30, 20, 2, 18); x.fillRect(46, 44, 2, 14); }
  else if (kind === 'check') { x.fillRect(0, 0, 32, 32); x.fillRect(32, 32, 32, 32); }
  else if (kind === 'soft') { let s = 3; for (let i = 0; i < 70; i++) { s = (s * 16807) % 2147483647; const px = s % 64; s = (s * 16807) % 2147483647; x.fillRect(px, s % 64, 2, 2); } }
  else if (kind === 'stripe') { x.fillRect(0, 0, 16, 64); x.fillRect(32, 0, 16, 64); }
  else if (kind === 'dots') { for (const [px, py] of [[16, 16], [48, 48]]) { x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); } }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  const mat = new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() });
  patTex.set(key, mat);
  return mat;
}
// 방 바닥 (가로 8, 세로 6): 나무는 한 칸에 널빤지 하나, 타일은 반 칸씩, 카펫은 두 칸에 한 번
function floorMat(key) {
  const f = FLOORS[key] || FLOORS.wood;
  if (f.pat === 'plank') return patternTex('plank', f.c, f.c2, 8, 1);
  if (f.pat === 'check') return patternTex('check', f.c, f.c2, 8, 6);
  return patternTex('soft', f.c, f.c2, 4, 3);
}
// 벽: 무늬 없는 벽지는 색만 (꼭짓점 색으로 합친다), 무늬 벽지는 벽 길이에 맞춰 무늬를 되풀이한다
function wallMat(key, len) {
  const w = WALLS[key] || WALLS.cream;
  if (!w.pat) return w.c;
  return patternTex(w.pat, w.c, w.c2, Math.max(1, Math.round(len * 1.6)), 4);
}
const wallSolid = (key) => (WALLS[key] || WALLS.cream).c;

// ---------- 모양 도우미 ----------
function m(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (g, w, h, d, c, x, y, z) => { const o = m(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };
const cyl = (g, rt, rb, h, c, x, y, z, seg = 16) => { const o = m(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, seg = 12) => { const o = m(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };
// 방 불 (2026-12-16): 불 켠 방 바닥에 번지는 따뜻한 빛 (가운데가 밝은 둥근 무늬, 한 번만 만든다)
let poolTex = null;
function lightPoolTex() {
  if (poolTex) return poolTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(0.45, 'rgba(255,200,130,0.55)'); gr.addColorStop(1, 'rgba(255,190,120,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  poolTex = new THREE.CanvasTexture(c);
  poolTex.colorSpace = THREE.SRGBColorSpace;
  return poolTex;
}
const SW_ON = toon('#F6A24C'), SW_OFF = toon('#8E8576');
function hash(s) { let x = 0; for (const ch of String(s)) x = (x * 31 + ch.charCodeAt(0)) | 0; return Math.abs(x); }
function prismGeo(width, height, depth) {
  const s = new THREE.Shape();
  s.moveTo(-width / 2, 0); s.lineTo(width / 2, 0); s.lineTo(0, height); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

// 텔레비전 화면: 구름이 흘러가는 들판 그림 (모든 텔레비전이 같은 그림을 옆으로 흘려 보낸다)
let tvTex = null, tvOn = null;
const tvOff = new THREE.MeshBasicMaterial({ color: '#1E1E24' });
// 스탠드와 정원등 켜고 끄기 (2026-12-16 아이 건의 "집에 전등을 켤 수 있으면"): 켠 등은 낮에도 환하고, 끈 등은 밤에도 빛나지 않는다
let lampOnMat = null, lampOffMat = null;
function lampMat(on) {
  if (!lampOnMat) {
    lampOnMat = new THREE.MeshToonMaterial({ color: '#FFF4CF', gradientMap: toonGradient(), emissive: new THREE.Color('#FFD27A'), emissiveIntensity: 1 });
    lampOffMat = toon('#E4DDC8');
  }
  return on ? lampOnMat : lampOffMat;
}
function tvMat(on) {
  if (!on) return tvOff;
  if (!tvTex) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const x = c.getContext('2d');
    const sky = x.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, '#7EC8F2'); sky.addColorStop(1, '#CDEBF8');
    x.fillStyle = sky; x.fillRect(0, 0, 512, 128);
    x.fillStyle = '#FFE08A'; x.beginPath(); x.arc(400, 34, 16, 0, 7); x.fill();
    x.fillStyle = '#FFFFFF';
    for (const [cx, cy, s] of [[60, 30, 1], [230, 22, 0.8], [330, 44, 0.7], [470, 26, 0.9]]) {
      for (const [dx, dy, r] of [[0, 0, 14], [15, -5, 12], [28, 0, 11], [14, 5, 12]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); x.fill(); }
    }
    for (const [col, base, amp, f] of [['#9BD971', 88, 12, 2], ['#6DBE5A', 104, 10, 3]]) {
      x.fillStyle = col; x.beginPath(); x.moveTo(0, 128);
      for (let i = 0; i <= 512; i += 8) x.lineTo(i, base - Math.sin((i / 512) * Math.PI * 2 * f) * amp);
      x.lineTo(512, 128); x.fill();
    }
    for (let i = 0; i < 9; i++) { x.fillStyle = ['#EF6461', '#F6D55C', '#FFFFFF'][i % 3]; x.beginPath(); x.arc(30 + i * 56, 112 + (i % 2) * 6, 4, 0, 7); x.fill(); }
    tvTex = new THREE.CanvasTexture(c);
    tvTex.colorSpace = THREE.SRGBColorSpace;
    tvTex.wrapS = THREE.RepeatWrapping;
    tvTex.repeat.set(0.5, 1);
  }
  if (!tvOn) tvOn = new THREE.MeshBasicMaterial({ map: tvTex });
  return tvOn;
}

// ---------- 물건 모양 (가운데가 (0,0), 앞이 +z) ----------
// glow(c): 밤에 빛나는 재질. 반환: { g, anim } (anim: 움직이는 부분)
export function buildItem(id, glow) {
  if (HOME_ITEMS[id] && HOME_ITEMS[id].xmas) return homeDeco(id, glow); // 성탄 꾸미기 물건 (js/xmas.js)
  if (HOME_ITEMS[id] && HOME_ITEMS[id].craft) return buildCraft(id, glow); // 직업 작품 (js/craft3d.js)
  if (HOME_ITEMS[id] && HOME_ITEMS[id].market) return { g: homeGood(id.slice(2)), anim: {} }; // 장터에서 산 꽃과 소품
  const g = new THREE.Group();
  const anim = {};
  const W = '#B07F4E', WD = '#8B5E3C';
  switch (id) {
    case 'h_bed':
      box(g, 1.8, 0.32, 2.8, W, 0, 0.28, 0);
      box(g, 1.7, 0.2, 2.65, '#FFFDF7', 0, 0.54, 0.02);
      box(g, 1.74, 0.2, 1.8, '#5FA9E0', 0, 0.6, 0.45);
      box(g, 1.74, 0.05, 0.2, '#FFFDF7', 0, 0.71, -0.42);
      box(g, 0.95, 0.16, 0.45, '#FFF6E0', 0, 0.72, -1.05);
      box(g, 1.8, 1.0, 0.12, WD, 0, 0.6, -1.4);
      ball(g, 0.1, '#F6D55C', -0.7, 1.12, -1.4, 8); ball(g, 0.1, '#F6D55C', 0.7, 1.12, -1.4, 8);
      for (const x of [-0.8, 0.8]) box(g, 0.12, 0.18, 0.12, WD, x, 0.09, 1.3);
      break;
    case 'h_desk':
      box(g, 1.8, 0.08, 0.8, W, 0, 0.76, 0);
      for (const x of [-0.82, 0.82]) for (const z of [-0.32, 0.32]) box(g, 0.08, 0.72, 0.08, WD, x, 0.36, z);
      box(g, 0.6, 0.35, 0.7, W, 0.55, 0.52, 0);
      ball(g, 0.04, '#F6D55C', 0.55, 0.52, 0.37, 6);
      box(g, 0.5, 0.03, 0.36, '#FFFDF7', -0.3, 0.815, 0.05);
      box(g, 0.32, 0.03, 0.03, '#F6D55C', -0.3, 0.84, 0.2);
      cyl(g, 0.07, 0.06, 0.18, '#5FA9E0', 0.6, 0.89, -0.2, 10);
      break;
    case 'h_chair':
      box(g, 0.52, 0.08, 0.52, W, 0, 0.46, 0);
      for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22]) box(g, 0.07, 0.45, 0.07, WD, x, 0.22, z);
      box(g, 0.52, 0.5, 0.07, W, 0, 0.74, -0.23);
      box(g, 0.44, 0.06, 0.44, '#EF8FA0', 0, 0.52, 0.01);
      break;
    case 'h_sofa':
      box(g, 1.8, 0.36, 0.8, '#EF8FA0', 0, 0.26, 0.02);
      box(g, 1.8, 0.55, 0.22, '#E07587', 0, 0.62, -0.3);
      for (const x of [-0.86, 0.86]) box(g, 0.2, 0.36, 0.8, '#E07587', x, 0.5, 0.02);
      for (const x of [-0.38, 0.38]) box(g, 0.74, 0.12, 0.6, '#F6A2C4', x, 0.5, 0.08);
      box(g, 0.34, 0.3, 0.1, '#FFE08A', -0.5, 0.72, -0.15);
      for (const x of [-0.8, 0.8]) box(g, 0.1, 0.08, 0.1, WD, x, 0.04, 0.3);
      break;
    case 'h_shelf': {
      box(g, 1.8, 1.9, 0.08, WD, 0, 0.95, -0.18);
      for (const x of [-0.87, 0.87]) box(g, 0.08, 1.9, 0.44, W, x, 0.95, 0);
      for (const y of [0.05, 0.62, 1.22, 1.86]) box(g, 1.8, 0.07, 0.44, W, 0, y, 0);
      const cols = ['#EF6461', '#5FA9E0', '#F6D55C', '#5DB760', '#A07FE3', '#F49A4C'];
      let k = 0;
      for (const y of [0.09, 0.66, 1.26]) {
        let x = -0.78;
        while (x < 0.7) {
          const w = 0.08 + ((k * 7) % 4) * 0.02, h = 0.34 + ((k * 5) % 3) * 0.06;
          box(g, w, h, 0.3, cols[k % cols.length], x + w / 2, y + h / 2, 0.02);
          x += w + 0.015; k++;
          if (k % 9 === 4) x += 0.18;
        }
      }
      break;
    }
    case 'h_table':
      cyl(g, 0.42, 0.42, 0.06, W, 0, 0.6, 0, 20);
      cyl(g, 0.05, 0.05, 0.58, WD, 0, 0.3, 0, 8);
      cyl(g, 0.22, 0.26, 0.04, WD, 0, 0.02, 0, 14);
      cyl(g, 0.12, 0.12, 0.02, '#FFFDF7', 0.1, 0.64, 0.05, 12);
      cyl(g, 0.06, 0.05, 0.09, '#FFFDF7', 0.1, 0.69, 0.05, 10);
      break;
    case 'h_rug': {
      // 방 바닥 윗면이 0.06이라 그보다 위에 깐다 (겹마다 0.005씩 높여 무늬가 보이게)
      const rug = [[0.95, '#F49A4C', 0.07], [0.75, '#FFE08A', 0.075], [0.52, '#5FA9E0', 0.08], [0.28, '#F6A2C4', 0.085]];
      for (const [r, c, top] of rug) {
        const o = cyl(g, r, r, top - 0.058, c, 0, (top + 0.058) / 2, 0, 32);
        o.castShadow = false;
      }
      break;
    }
    case 'h_lamp': {
      cyl(g, 0.18, 0.22, 0.06, '#6B6B78', 0, 0.03, 0, 14);
      cyl(g, 0.03, 0.03, 1.25, '#6B6B78', 0, 0.66, 0, 6);
      const shade = cyl(g, 0.16, 0.3, 0.34, '#FFE08A', 0, 1.36, 0, 16);
      shade.castShadow = false;
      const bulb = ball(g, 0.11, glow('#FFF2B3'), 0, 1.24, 0, 10);
      bulb.userData.noMerge = true; // 누르면 켜고 끈다 (poke)
      anim.lamp = bulb;
      break;
    }
    case 'h_pot':
      cyl(g, 0.24, 0.18, 0.36, '#D9784E', 0, 0.18, 0, 14);
      cyl(g, 0.26, 0.26, 0.06, '#C9683E', 0, 0.37, 0, 14);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const lf = ball(g, 0.2, i % 2 ? '#5DB760' : '#4FA64A', Math.cos(a) * 0.14, 0.62 + (i % 3) * 0.12, Math.sin(a) * 0.14, 10);
        lf.scale.set(0.6, 1.3, 0.6);
      }
      ball(g, 0.18, '#6DBE5A', 0, 0.86, 0, 10);
      break;
    case 'h_toys':
      box(g, 0.72, 0.42, 0.6, '#F6D55C', 0, 0.21, 0);
      box(g, 0.76, 0.06, 0.64, '#F49A4C', 0, 0.44, 0);
      ball(g, 0.18, '#C98B4E', -0.12, 0.6, -0.05, 12);
      ball(g, 0.07, '#C98B4E', -0.25, 0.74, -0.05, 8); ball(g, 0.07, '#C98B4E', 0.01, 0.74, -0.05, 8);
      ball(g, 0.06, '#FFF3DA', -0.12, 0.56, 0.11, 8);
      ball(g, 0.14, '#EF6461', 0.2, 0.56, 0.1, 12);
      break;
    case 'h_piano':
      box(g, 1.6, 1.05, 0.5, '#5A3D2B', 0, 0.55, -0.1);
      box(g, 1.6, 0.08, 0.32, '#5A3D2B', 0, 0.74, 0.28);
      box(g, 1.45, 0.04, 0.24, '#FFFDF7', 0, 0.8, 0.3);
      for (let i = 0; i < 9; i++) if (i % 7 !== 2 && i % 7 !== 6) box(g, 0.06, 0.04, 0.13, '#2E2A2A', -0.6 + i * 0.15, 0.83, 0.25);
      box(g, 0.6, 0.06, 0.32, '#EF6461', 0, 0.45, 0.62);
      for (const x of [-0.25, 0.25]) box(g, 0.06, 0.42, 0.06, '#5A3D2B', x, 0.21, 0.62);
      box(g, 0.5, 0.3, 0.02, '#FFFDF7', 0, 1.2, 0.16);
      break;
    case 'h_bunk': {
      // 2층 침대: 네 기둥, 아래 칸(누울 수 있다)과 위 칸, 오른쪽 앞 사다리
      for (const x of [-0.86, 0.86]) for (const z of [-1.36, 1.36]) box(g, 0.1, 2.0, 0.1, WD, x, 1.0, z);
      for (const [y, quilt] of [[0.3, '#5DB760'], [1.4, '#F49A4C']]) {
        box(g, 1.72, 0.2, 2.72, W, 0, y, 0);
        box(g, 1.64, 0.16, 2.6, '#FFFDF7', 0, y + 0.18, 0.02);
        box(g, 1.68, 0.16, 1.7, quilt, 0, y + 0.22, 0.48);
        box(g, 0.9, 0.14, 0.42, '#FFF6E0', 0, y + 0.32, -1.02);
      }
      box(g, 0.05, 0.22, 2.0, W, -0.88, 1.78, -0.3); // 위 칸 난간
      box(g, 1.72, 0.22, 0.05, W, 0, 1.78, -1.37);
      for (const z of [0.95, 1.33]) box(g, 0.05, 1.7, 0.05, '#C99862', 0.93, 0.85, z);
      for (let i = 0; i < 5; i++) box(g, 0.06, 0.04, 0.42, '#C99862', 0.93, 0.25 + i * 0.32, 1.14);
      break;
    }
    case 'h_drawer':
      box(g, 1.7, 0.96, 0.66, W, 0, 0.5, 0);
      box(g, 1.78, 0.05, 0.72, WD, 0, 1.0, 0);
      for (const y of [0.2, 0.5, 0.8]) {
        box(g, 1.56, 0.25, 0.04, '#E2B47F', 0, y, 0.34);
        for (const x of [-0.42, 0.42]) ball(g, 0.04, '#F6D55C', x, y, 0.37, 6);
      }
      box(g, 0.34, 0.4, 0.04, '#FFFDF7', -0.45, 1.24, -0.12); // 사진 액자
      box(g, 0.26, 0.3, 0.02, '#9FD8F0', -0.45, 1.25, -0.1);
      cyl(g, 0.08, 0.1, 0.22, '#7EC8E3', 0.45, 1.13, 0, 10);
      ball(g, 0.09, '#F6A2C4', 0.45, 1.3, 0, 8);
      break;
    case 'h_dresser': {
      box(g, 1.6, 0.06, 0.55, W, 0, 0.76, -0.12);
      for (const x of [-0.74, 0.74]) box(g, 0.08, 0.73, 0.5, WD, x, 0.37, -0.12);
      box(g, 0.5, 0.36, 0.48, W, 0.45, 0.55, -0.12);
      ball(g, 0.04, '#F6D55C', 0.45, 0.55, 0.13, 6);
      const fr = cyl(g, 0.44, 0.44, 0.05, '#F6A2C4', 0, 1.3, -0.36, 24); fr.rotation.x = Math.PI / 2;
      const mr = cyl(g, 0.37, 0.37, 0.06, '#D7EEF8', 0, 1.3, -0.35, 24); mr.rotation.x = Math.PI / 2;
      box(g, 0.08, 0.3, 0.08, WD, 0, 0.92, -0.36);
      cyl(g, 0.05, 0.05, 0.14, '#C9A0E8', -0.45, 0.86, -0.15, 8);
      ball(g, 0.06, '#FFE08A', -0.25, 0.83, -0.05, 8);
      cyl(g, 0.2, 0.2, 0.06, '#F6A2C4', 0, 0.42, 0.3, 14); // 작은 의자
      cyl(g, 0.04, 0.04, 0.4, WD, 0, 0.2, 0.3, 6);
      break;
    }
    case 'h_globe': {
      cyl(g, 0.2, 0.24, 0.05, WD, 0, 0.025, 0, 14);
      cyl(g, 0.03, 0.03, 0.62, '#C99862', 0, 0.34, 0, 6);
      const tilt = new THREE.Group();
      tilt.position.set(0, 0.92, 0);
      tilt.rotation.z = 0.41; // 지구는 23.4도 기울어 있다
      const arc = m(new THREE.TorusGeometry(0.31, 0.014, 6, 24, Math.PI), toon('#F6D55C')); // 지구본을 잡은 반원 테
      arc.rotation.z = -Math.PI / 2;
      tilt.add(arc);
      const spin = new THREE.Group();
      ball(spin, 0.26, '#5FA9E0', 0, 0, 0, 18);
      for (const [a, b, s] of [[0.4, 0.3, 0.13], [2.2, -0.2, 0.15], [3.6, 0.5, 0.1], [4.8, -0.4, 0.12], [1.3, 0.9, 0.08]]) {
        const lnd = ball(spin, s, '#6DBE5A', Math.cos(a) * Math.cos(b) * 0.24, Math.sin(b) * 0.24, Math.sin(a) * Math.cos(b) * 0.24, 8);
        lnd.scale.set(1, 0.7, 1);
      }
      tilt.add(spin);
      g.add(tilt);
      tilt.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
      anim.spin = spin;
      break;
    }
    case 'h_bigsofa':
      box(g, 2.8, 0.36, 0.8, '#5FA9E0', 0, 0.26, 0.02);
      box(g, 2.8, 0.58, 0.22, '#4C8FC4', 0, 0.64, -0.3);
      for (const x of [-1.36, 1.36]) box(g, 0.2, 0.38, 0.8, '#4C8FC4', x, 0.5, 0.02);
      for (const x of [-0.88, 0, 0.88]) box(g, 0.84, 0.12, 0.6, '#8CC6EE', x, 0.5, 0.08);
      box(g, 0.36, 0.32, 0.1, '#FFE08A', -0.95, 0.74, -0.15);
      box(g, 0.36, 0.32, 0.1, '#F6A2C4', 0.95, 0.74, -0.15);
      for (const x of [-1.3, 1.3]) box(g, 0.1, 0.08, 0.1, WD, x, 0.04, 0.3);
      break;
    case 'h_coffee':
      box(g, 1.5, 0.06, 0.62, W, 0, 0.42, 0);
      for (const x of [-0.68, 0.68]) for (const z of [-0.24, 0.24]) box(g, 0.07, 0.39, 0.07, WD, x, 0.2, z);
      box(g, 1.36, 0.04, 0.5, WD, 0, 0.13, 0);
      cyl(g, 0.22, 0.17, 0.04, '#FFFDF7', -0.32, 0.47, 0, 16);
      ball(g, 0.08, '#EF4A3E', -0.38, 0.54, -0.04, 8); ball(g, 0.08, '#F49A4C', -0.24, 0.54, 0.03, 8);
      for (let i = 0; i < 5; i++) ball(g, 0.04, '#8E5BC4', -0.32 + (i % 3) * 0.05, 0.53 + (i > 2 ? 0.05 : 0), 0.1, 6);
      box(g, 0.34, 0.05, 0.25, '#5FA9E0', 0.38, 0.475, 0.04);
      box(g, 0.3, 0.04, 0.22, '#EF6461', 0.4, 0.52, 0.02);
      break;
    case 'h_tv': {
      box(g, 1.7, 0.5, 0.5, W, 0, 0.25, 0.05);
      for (const x of [-0.42, 0.42]) { box(g, 0.78, 0.38, 0.03, '#E2B47F', x, 0.26, 0.31); ball(g, 0.035, '#F6D55C', x + (x < 0 ? 0.3 : -0.3), 0.26, 0.34, 6); }
      box(g, 0.36, 0.04, 0.22, '#3B3B45', 0, 0.52, -0.05);
      box(g, 0.07, 0.14, 0.05, '#3B3B45', 0, 0.6, -0.08);
      box(g, 1.32, 0.8, 0.07, '#2E2E36', 0, 1.06, -0.08);
      // 화면: 구름이 흘러가는 들판 그림 (누르면 켜고 끈다)
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.68), tvMat(true));
      scr.position.set(0, 1.06, -0.04);
      scr.userData.noMerge = true;
      g.add(scr);
      anim.tv = scr;
      break;
    }
    case 'h_fishtank': {
      box(g, 1.7, 0.62, 0.58, WD, 0, 0.31, 0);
      box(g, 1.6, 0.06, 0.5, '#F3E2B4', 0, 0.65, 0);
      for (const [x, hh] of [[-0.6, 0.42], [-0.5, 0.3], [0.55, 0.5], [0.66, 0.34]]) box(g, 0.04, hh, 0.04, '#4FA64A', x, 0.68 + hh / 2, -0.08);
      ball(g, 0.1, '#B9B3A8', 0.2, 0.7, 0.05, 8).scale.set(1.4, 0.7, 1);
      const glass = new THREE.MeshBasicMaterial({ color: '#BFE8F7', transparent: true, opacity: 0.32, depthWrite: false });
      const tank = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.78, 0.54), glass);
      tank.position.set(0, 1.01, 0);
      tank.castShadow = false;
      tank.renderOrder = 2;
      g.add(tank);
      box(g, 1.7, 0.05, 0.58, '#3B3B45', 0, 1.42, 0);
      const fishes = [];
      for (const [col, y, z, sp] of [['#F49A4C', 0.95, 0.06, 0.5], ['#5FA9E0', 1.12, -0.08, 0.38], ['#F6D55C', 0.86, 0.12, 0.62]]) {
        const f = new THREE.Group();
        const body = ball(f, 0.07, col, 0, 0, 0, 8); body.scale.set(1.6, 1, 0.7);
        const tail = m(new THREE.ConeGeometry(0.06, 0.1, 4), toon(col), -0.14, 0, 0); tail.rotation.z = Math.PI / 2; f.add(tail);
        ball(f, 0.018, '#2E2A2A', 0.07, 0.025, 0.035, 5);
        f.position.set(0, y, z);
        f.userData = { y, sp, ph: fishes.length * 2.1 };
        f.traverse((o) => { if (o.isMesh) { o.userData.noMerge = true; o.castShadow = false; } });
        g.add(f);
        fishes.push(f);
      }
      anim.fish = fishes;
      const bub = new THREE.Group();
      const bm = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7, depthWrite: false });
      for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), bm); b.userData.noMerge = true; bub.add(b); }
      bub.position.set(0.2, 0, 0.05);
      g.add(bub);
      anim.bubbles = bub;
      break;
    }
    case 'h_clock': {
      box(g, 0.56, 1.95, 0.4, '#8B5E3C', 0, 0.98, 0);
      box(g, 0.64, 0.1, 0.46, '#6B4429', 0, 2.0, 0);
      { const r = m(prismGeo(0.64, 0.2, 0.44), toon('#6B4429'), 0, 2.05, 0); g.add(r); }
      box(g, 0.64, 0.1, 0.46, '#6B4429', 0, 0.05, 0);
      const face = cyl(g, 0.21, 0.21, 0.03, '#FFFDF7', 0, 1.62, 0.2, 20); face.rotation.x = Math.PI / 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        box(g, 0.025, i % 3 ? 0.03 : 0.05, 0.01, '#3B3B45', Math.sin(a) * 0.17, 1.62 + Math.cos(a) * 0.17, 0.218).rotation.z = -a;
      }
      box(g, 0.32, 0.78, 0.02, '#F3E2B4', 0, 0.86, 0.205);
      const hand = (len, wd, col, z) => {
        const p = new THREE.Group();
        p.position.set(0, 1.62, z);
        const b = box(p, wd, len, 0.012, col, 0, len / 2 - 0.02, 0);
        b.userData.noMerge = true; b.castShadow = false;
        g.add(p);
        return p;
      };
      const hour = hand(0.11, 0.03, '#2E2A2A', 0.225), minute = hand(0.16, 0.02, '#2E2A2A', 0.232);
      ball(g, 0.018, '#F6D55C', 0, 1.62, 0.238, 6);
      const pend = new THREE.Group();
      pend.position.set(0, 1.22, 0.215);
      const rod = box(pend, 0.02, 0.5, 0.012, '#C99862', 0, -0.25, 0);
      const bob = cyl(pend, 0.08, 0.08, 0.02, '#F6D55C', 0, -0.52, 0, 14); bob.rotation.x = Math.PI / 2;
      for (const o of [rod, bob]) { o.userData.noMerge = true; o.castShadow = false; }
      g.add(pend);
      anim.clock = { hour, minute, pend };
      break;
    }
    case 'h_rocking': {
      for (const x of [-0.24, 0.24]) {
        box(g, 0.06, 0.06, 0.74, WD, x, 0.06, 0);
        for (const s of [-1, 1]) { const tip = box(g, 0.06, 0.06, 0.2, WD, x, 0.1, s * 0.44); tip.rotation.x = -s * 0.5; }
        for (const z of [-0.2, 0.2]) box(g, 0.06, 0.38, 0.06, WD, x, 0.27, z);
      }
      box(g, 0.56, 0.07, 0.52, W, 0, 0.47, 0);
      box(g, 0.48, 0.06, 0.44, '#F6D55C', 0, 0.53, 0.02);
      const back = box(g, 0.56, 0.72, 0.06, W, 0, 0.88, -0.28); back.rotation.x = -0.14;
      for (const x of [-0.29, 0.29]) box(g, 0.06, 0.06, 0.48, WD, x, 0.7, 0);
      break;
    }
    case 'h_beanbag':
      ball(g, 0.44, '#F49A4C', 0, 0.26, 0.04, 14).scale.set(1, 0.6, 1);
      ball(g, 0.36, '#E8853A', 0, 0.5, -0.2, 14).scale.set(1.05, 0.95, 0.6);
      break;
    case 'h_bigrug': {
      // 네모 러그: 바닥(0.06) 위로 겹마다 조금씩 높인다
      const lay = (w, d, c, top) => { const o = box(g, w, top - 0.058, d, c, 0, (top + 0.058) / 2, 0); o.castShadow = false; return o; };
      lay(2.86, 1.86, '#5FA9E0', 0.07);
      lay(2.6, 1.6, '#FFFDF7', 0.075);
      lay(2.4, 1.4, '#8CC6EE', 0.08);
      for (let i = -2; i <= 2; i++) { const o = box(g, 0.22, 0.03, 0.22, i % 2 ? '#F6D55C' : '#F6A2C4', i * 0.45, 0.07, 0); o.rotation.y = Math.PI / 4; o.castShadow = false; }
      break;
    }
    case 'h_tallplant': {
      cyl(g, 0.27, 0.2, 0.44, '#FFFDF7', 0, 0.22, 0, 14);
      cyl(g, 0.29, 0.29, 0.05, '#E5DCCB', 0, 0.45, 0, 14);
      cyl(g, 0.24, 0.24, 0.02, '#7A5233', 0, 0.47, 0, 14);
      cyl(g, 0.035, 0.045, 1.1, '#6B8E3A', 0, 1.0, 0, 6);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4, y = 0.85 + i * 0.16, r = 0.22 + (i % 3) * 0.05;
        const lf = ball(g, 0.24, i % 2 ? '#4FA64A' : '#5DB760', Math.cos(a) * r, y, Math.sin(a) * r, 10);
        lf.scale.set(1.1, 0.25, 0.7);
        lf.rotation.set(0.35 * Math.sin(a), -a, 0.5 * Math.cos(a));
      }
      break;
    }
    case 'h_fireplace': {
      // 벽돌 몸통: 가운데가 뚫린 아궁이 (안쪽 벽은 검게)
      box(g, 1.9, 0.06, 0.7, '#B9B3A8', 0, 0.03, 0.05);
      for (const x of [-0.68, 0.68]) {
        box(g, 0.44, 1.3, 0.55, '#C96F4E', x, 0.71, -0.14);
        for (let r = 0; r < 6; r++) box(g, 0.45, 0.02, 0.56, '#A85A3E', x, 0.28 + r * 0.2, -0.14);
      }
      box(g, 0.92, 0.5, 0.55, '#C96F4E', 0, 1.11, -0.14);
      box(g, 0.93, 0.02, 0.56, '#A85A3E', 0, 1.08, -0.14);
      box(g, 0.92, 0.06, 0.55, '#B9B3A8', 0, 0.09, -0.14);
      box(g, 0.92, 0.7, 0.04, '#2E2622', 0, 0.47, -0.39);
      box(g, 1.96, 0.1, 0.66, '#FFFDF7', 0, 1.4, -0.1);
      for (const x of [-0.15, 0.15]) { const lg = cyl(g, 0.06, 0.06, 0.55, '#7A5233', x * 0.5, 0.2, 0.05 + x * 0.3, 8); lg.rotation.set(0, 0.3 + x, Math.PI / 2); }
      const flame = new THREE.Group();
      flame.position.set(0, 0.24, 0.05);
      for (const [x, s, c] of [[0, 1, '#F6A54C'], [-0.14, 0.7, '#F49A4C'], [0.14, 0.75, '#FFD27A'], [0, 0.5, '#FFF2B3']]) {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.38 * s, 7), new THREE.MeshBasicMaterial({ color: c }));
        f.position.set(x, 0.17 * s, c === '#FFF2B3' ? 0.04 : 0);
        f.userData.noMerge = true; f.castShadow = false;
        flame.add(f);
      }
      g.add(flame);
      anim.flame = flame;
      cyl(g, 0.05, 0.05, 0.18, '#FFFDF7', -0.6, 1.5, -0.1, 8);
      ball(g, 0.03, glow('#FFE08A'), -0.6, 1.62, -0.1, 6);
      box(g, 0.32, 0.26, 0.04, '#F6D55C', 0.45, 1.55, -0.25);
      box(g, 0.24, 0.18, 0.02, '#9FD8F0', 0.45, 1.55, -0.22);
      break;
    }
    // 주방
    case 'h_dtable': {
      box(g, 1.6, 0.07, 1.0, W, 0, 0.76, 0);
      for (const x of [-0.7, 0.7]) for (const z of [-0.4, 0.4]) box(g, 0.08, 0.73, 0.08, WD, x, 0.365, z);
      box(g, 0.42, 0.01, 0.96, '#EF6461', 0, 0.8, 0);
      for (const x of [-0.42, 0.42]) for (const z of [-0.28, 0.28]) cyl(g, 0.14, 0.12, 0.02, '#FFFDF7', x, 0.81, z, 14);
      cyl(g, 0.06, 0.05, 0.16, '#7EC8E3', 0, 0.88, 0, 10);
      ball(g, 0.07, '#F6D55C', 0, 1.0, 0, 8);
      // 의자 넷: 앞뒤로 둘씩, 등받이가 바깥쪽
      for (const s of [-1, 1]) for (const x of [-0.42, 0.42]) {
        box(g, 0.46, 0.07, 0.44, W, x, 0.46, s * 1.02);
        box(g, 0.4, 0.05, 0.38, '#F6A2C4', x, 0.51, s * 1.02);
        for (const dx of [-0.19, 0.19]) for (const dz of [-0.18, 0.18]) box(g, 0.06, 0.45, 0.06, WD, x + dx, 0.22, s * 1.02 + dz);
        box(g, 0.46, 0.5, 0.06, W, x, 0.74, s * 1.22);
      }
      break;
    }
    case 'h_fridge': {
      box(g, 0.8, 0.62, 0.7, '#EEF3F6', 0, 1.5, 0);
      box(g, 0.78, 0.6, 0.05, '#F7FAFC', 0, 1.5, 0.37);
      box(g, 0.04, 0.3, 0.05, '#B7C3CB', 0.3, 1.45, 0.41);
      // 아래 칸: 안이 보이는 통 (문을 열면 보인다)
      box(g, 0.8, 1.18, 0.05, '#EEF3F6', 0, 0.6, -0.33);
      for (const x of [-0.38, 0.38]) box(g, 0.04, 1.18, 0.7, '#EEF3F6', x, 0.6, 0);
      box(g, 0.8, 0.04, 0.7, '#EEF3F6', 0, 0.02, 0);
      box(g, 0.8, 0.03, 0.7, '#B7C3CB', 0, 1.19, 0);
      box(g, 0.72, 1.1, 0.02, '#DDEEF5', 0, 0.6, -0.3);
      for (const y of [0.4, 0.78]) box(g, 0.72, 0.02, 0.6, '#FFFFFF', 0, y, 0);
      box(g, 0.12, 0.26, 0.12, '#FFFDF7', -0.2, 0.92, 0); box(g, 0.12, 0.05, 0.12, '#5FA9E0', -0.2, 1.06, 0);
      ball(g, 0.08, '#EF4A3E', 0.05, 0.88, 0.05, 8); ball(g, 0.08, '#9BD971', 0.2, 0.88, -0.05, 8);
      box(g, 0.3, 0.12, 0.2, '#F6A2C4', 0.1, 0.48, 0); box(g, 0.3, 0.03, 0.2, '#FFFDF7', 0.1, 0.555, 0);
      cyl(g, 0.05, 0.03, 0.22, '#F49A4C', -0.2, 0.5, 0.05, 6).rotation.z = Math.PI / 2;
      const hinge = new THREE.Group();
      hinge.position.set(0.4, 0, 0.35);
      const door = box(hinge, 0.8, 1.16, 0.05, '#F7FAFC', -0.4, 0.6, 0.025);
      const hd = box(hinge, 0.04, 0.4, 0.05, '#B7C3CB', -0.1, 0.8, 0.07);
      for (const o of [door, hd]) o.userData.noMerge = true;
      g.add(hinge);
      anim.door = hinge;
      break;
    }
    case 'h_sink': {
      box(g, 1.7, 0.85, 0.6, '#FFFDF7', 0, 0.425, 0);
      for (const x of [-0.42, 0.42]) { box(g, 0.78, 0.7, 0.03, '#CFE6F2', x, 0.42, 0.31); box(g, 0.04, 0.18, 0.04, '#B7C3CB', x + (x < 0 ? 0.3 : -0.3), 0.6, 0.34); }
      box(g, 1.8, 0.06, 0.66, '#B7C3CB', 0, 0.88, 0);
      box(g, 0.76, 0.012, 0.44, '#7F949F', -0.3, 0.915, 0.03);
      box(g, 0.66, 0.012, 0.34, '#AFC4CE', -0.3, 0.922, 0.03);
      cyl(g, 0.03, 0.03, 0.3, '#B7C3CB', -0.3, 1.06, -0.22, 8);
      box(g, 0.05, 0.05, 0.22, '#B7C3CB', -0.3, 1.2, -0.12);
      ball(g, 0.04, '#EF6461', -0.18, 1.0, -0.24, 6);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6), new THREE.MeshBasicMaterial({ color: '#9FD8F0', transparent: true, opacity: 0.8 }));
      water.position.set(-0.3, 1.05, -0.02);
      water.visible = false;
      water.userData.noMerge = true;
      g.add(water);
      anim.water = water;
      for (let i = 0; i < 4; i++) cyl(g, 0.15, 0.13, 0.02, '#FFFDF7', 0.45, 0.93 + i * 0.025, 0.02, 14);
      cyl(g, 0.06, 0.05, 0.12, '#F6A2C4', 0.7, 0.97, -0.15, 8);
      break;
    }
    case 'h_cupboard': {
      box(g, 1.7, 0.85, 0.5, '#E2B47F', 0, 0.425, 0);
      for (const x of [-0.42, 0.42]) { box(g, 0.78, 0.72, 0.03, '#EBC995', x, 0.43, 0.26); ball(g, 0.035, '#F6D55C', x + (x < 0 ? 0.3 : -0.3), 0.6, 0.29, 6); }
      box(g, 1.76, 0.05, 0.54, '#C99862', 0, 0.87, 0);
      // 위칸: 앞이 트인 선반에 접시와 컵
      box(g, 1.7, 1.0, 0.04, '#E2B47F', 0, 1.4, -0.2);
      for (const x of [-0.83, 0.83]) box(g, 0.04, 1.0, 0.36, '#E2B47F', x, 1.4, -0.04);
      for (const y of [1.25, 1.62, 1.9]) box(g, 1.7, 0.04, 0.36, '#C99862', 0, y, -0.04);
      for (let i = 0; i < 4; i++) { const p = cyl(g, 0.14, 0.14, 0.02, ['#FFFDF7', '#BFE3F5', '#FFFDF7', '#F9D5E0'][i], -0.6 + i * 0.4, 1.42, -0.14, 16); p.rotation.x = Math.PI / 2 - 0.25; }
      for (let i = 0; i < 5; i++) cyl(g, 0.06, 0.05, 0.12, ['#EF6461', '#5FA9E0', '#F6D55C', '#5DB760', '#F6A2C4'][i], -0.64 + i * 0.32, 1.7, -0.02, 10);
      break;
    }
    case 'h_oven':
      box(g, 0.8, 0.9, 0.66, '#EDEDF0', 0, 0.45, 0);
      box(g, 0.78, 0.03, 0.64, '#2E2E36', 0, 0.915, 0);
      for (const x of [-0.18, 0.18]) for (const z of [-0.15, 0.15]) cyl(g, 0.1, 0.1, 0.012, '#55555F', x, 0.935, z, 12);
      box(g, 0.6, 0.38, 0.03, '#3B3B45', 0, 0.45, 0.33);
      box(g, 0.48, 0.26, 0.02, glow('#F6B26B'), 0, 0.45, 0.35);
      box(g, 0.56, 0.04, 0.05, '#B7C3CB', 0, 0.72, 0.37);
      for (let i = 0; i < 4; i++) ball(g, 0.03, '#3B3B45', -0.27 + i * 0.18, 0.83, 0.34, 6);
      break;
    // 화장실
    case 'h_toilet': {
      const WT = '#FFFDF7';
      box(g, 0.52, 0.5, 0.2, WT, 0, 0.66, -0.36); // 물통
      box(g, 0.56, 0.05, 0.24, '#E3EEF4', 0, 0.935, -0.36);
      cyl(g, 0.045, 0.045, 0.03, '#B7C3CB', 0.16, 0.97, -0.36, 8); // 물 내리는 단추
      cyl(g, 0.17, 0.13, 0.36, WT, 0, 0.18, -0.02, 16); // 받침
      cyl(g, 0.24, 0.2, 0.06, WT, 0, 0.39, 0.03, 18).scale.z = 1.18;
      const ring = m(new THREE.TorusGeometry(0.19, 0.045, 8, 20), toon('#BFE3F5'), 0, 0.44, 0.03);
      ring.rotation.x = Math.PI / 2;
      ring.scale.y = 1.18;
      g.add(ring);
      box(g, 0.42, 0.04, 0.48, '#BFE3F5', 0, 0.72, -0.21).rotation.x = -1.32; // 올려 둔 뚜껑
      const water = m(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 16), toon('#7FD0EE'), 0, 0.425, 0.03);
      water.scale.z = 1.18;
      water.userData.noMerge = true;
      g.add(water);
      const swirl = new THREE.Group();
      for (let i = 0; i < 4; i++) { const b = ball(swirl, 0.035, '#FFFFFF', Math.cos(i * 1.57) * 0.09, 0, Math.sin(i * 1.57) * 0.09, 6); b.userData.noMerge = true; b.castShadow = false; }
      swirl.position.set(0, 0.435, 0.03);
      swirl.visible = false;
      g.add(swirl);
      anim.flush = { water, swirl };
      break;
    }
    case 'h_washbasin': {
      cyl(g, 0.08, 0.11, 0.68, '#FFFDF7', 0, 0.34, -0.14, 12);
      box(g, 0.74, 0.16, 0.5, '#FFFDF7', 0, 0.76, -0.12);
      box(g, 0.58, 0.012, 0.32, '#AFC4CE', 0, 0.846, -0.08);
      box(g, 0.7, 1.08, 0.06, '#E8C690', 0, 1.38, -0.44); // 뒤판과 거울
      box(g, 0.56, 0.62, 0.02, '#CFE6F2', 0, 1.56, -0.405);
      box(g, 0.07, 0.36, 0.01, '#FFFFFF', -0.14, 1.62, -0.393);
      box(g, 0.04, 0.26, 0.01, '#FFFFFF', -0.03, 1.66, -0.393);
      cyl(g, 0.025, 0.025, 0.16, '#B7C3CB', 0, 0.92, -0.32, 8);
      box(g, 0.04, 0.04, 0.14, '#B7C3CB', 0, 0.99, -0.26);
      ball(g, 0.035, '#EF6461', -0.13, 0.88, -0.32, 6); ball(g, 0.035, '#5FA9E0', 0.13, 0.88, -0.32, 6);
      cyl(g, 0.045, 0.04, 0.1, '#F6A2C4', 0.27, 0.89, -0.27, 8); // 칫솔 컵
      box(g, 0.016, 0.16, 0.016, '#5DB760', 0.28, 0.98, -0.27); box(g, 0.016, 0.16, 0.016, '#F6D55C', 0.255, 0.97, -0.26);
      box(g, 0.11, 0.04, 0.07, '#FFE08A', -0.27, 0.86, -0.22); // 비누
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 6), new THREE.MeshBasicMaterial({ color: '#9FD8F0', transparent: true, opacity: 0.8 }));
      water.position.set(0, 0.92, -0.2);
      water.visible = false;
      water.userData.noMerge = true;
      g.add(water);
      anim.water = water;
      break;
    }
    case 'h_bathtub': {
      // 바닥까지 막힌 욕조: 안에 앉으면 다리는 물속(벽 안)에 가린다
      const TB = '#FFFDF7', RIM = '#E3EEF4';
      box(g, 1.8, 0.1, 2.8, TB, 0, 0.05, 0);
      for (const x of [-0.82, 0.82]) box(g, 0.16, 0.62, 2.8, TB, x, 0.31, 0);
      for (const z of [-1.32, 1.32]) box(g, 1.8, 0.62, 0.16, TB, 0, 0.31, z);
      for (const x of [-0.84, 0.84]) box(g, 0.22, 0.06, 2.86, RIM, x, 0.64, 0);
      for (const z of [-1.34, 1.34]) box(g, 1.86, 0.06, 0.22, RIM, 0, 0.64, z);
      for (const x of [-0.6, 0.6]) box(g, 0.3, 0.05, 0.03, '#BFE3F5', x, 0.3, 1.415); // 앞면 물결 띠
      box(g, 1.2, 0.05, 0.03, '#BFE3F5', 0, 0.42, 1.415);
      box(g, 1.48, 0.02, 2.48, '#9FD8F0', 0, 0.5, 0); // 물
      for (const [x, z, r] of [[-0.55, -1.0, 0.16], [-0.3, -1.1, 0.12], [0.5, -1.05, 0.15], [0.6, -0.7, 0.11], [-0.6, 0.3, 0.13], [0.55, 0.9, 0.14], [-0.45, 1.0, 0.11], [0.1, 1.08, 0.12]]) ball(g, r, '#FFFFFF', x, 0.52, z, 10).scale.y = 0.6; // 거품
      cyl(g, 0.03, 0.03, 0.22, '#B7C3CB', 0, 0.78, -1.33, 8); // 수도꼭지
      box(g, 0.05, 0.05, 0.2, '#B7C3CB', 0, 0.88, -1.24);
      const duck = new THREE.Group();
      ball(duck, 0.11, '#FFD54A', 0, 0, 0, 10).scale.set(1, 0.8, 1.25);
      ball(duck, 0.075, '#FFD54A', 0, 0.11, 0.08, 10);
      const beak = m(new THREE.ConeGeometry(0.035, 0.07, 6), toon('#F49A4C'), 0, 0.1, 0.17); beak.rotation.x = Math.PI / 2; duck.add(beak);
      for (const x of [-0.035, 0.035]) ball(duck, 0.014, '#2E2A2A', x, 0.14, 0.14, 5);
      duck.traverse((o) => { if (o.isMesh) { o.userData.noMerge = true; o.castShadow = false; } });
      duck.position.set(0.38, 0.55, 0.55);
      g.add(duck);
      const bub = new THREE.Group();
      const bm = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.85, depthWrite: false });
      for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 3) * 0.02, 8, 6), bm); b.userData.noMerge = true; bub.add(b); }
      bub.visible = false;
      g.add(bub);
      anim.tub = { duck, bub };
      break;
    }
    case 'h_shower': {
      box(g, 0.94, 0.08, 0.94, '#E3EEF4', 0, 0.04, 0); // 받침
      for (let i = 0; i < 3; i++) box(g, 0.7, 0.012, 0.06, '#B7C3CB', 0, 0.086, -0.2 + i * 0.2);
      box(g, 0.94, 2.1, 0.05, '#CFE6F2', 0, 1.05, -0.445); // 뒤 타일 벽
      for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) if ((r + k) % 2) box(g, 0.22, 0.33, 0.01, '#FFFFFF', -0.345 + k * 0.23, 0.22 + r * 0.34, -0.417);
      box(g, 0.04, 1.9, 0.86, '#BFE3F5', -0.45, 1.0, 0.0); // 옆 칸막이
      cyl(g, 0.025, 0.025, 1.6, '#B7C3CB', 0.3, 1.2, -0.39, 8); // 물 올라가는 관
      box(g, 0.04, 0.04, 0.32, '#B7C3CB', 0.3, 2.0, -0.25);
      const head = cyl(g, 0.13, 0.09, 0.06, '#B7C3CB', 0.3, 1.97, -0.08, 14);
      head.rotation.x = 0.3;
      ball(g, 0.04, '#EF6461', 0.15, 1.15, -0.4, 6); ball(g, 0.04, '#5FA9E0', 0.45, 1.15, -0.4, 6);
      const drops = new THREE.Group();
      const dm = new THREE.MeshBasicMaterial({ color: '#9FD8F0', transparent: true, opacity: 0.85 });
      for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), dm); d.userData.noMerge = true; d.userData.ph = (i * 0.37) % 1; d.userData.dx = Math.cos(i * 2.4) * 0.09; d.userData.dz = Math.sin(i * 2.4) * 0.09; drops.add(d); }
      drops.position.set(0.3, 0, -0.06);
      drops.visible = false;
      g.add(drops);
      anim.shower = drops;
      break;
    }
    case 'h_laundry': {
      box(g, 0.8, 0.92, 0.66, '#FFFDF7', 0, 0.46, -0.02);
      box(g, 0.8, 0.14, 0.04, '#E3EEF4', 0, 0.82, 0.32);
      for (let i = 0; i < 3; i++) ball(g, 0.03, ['#5FA9E0', '#7CC46A', '#EF6461'][i], -0.25 + i * 0.1, 0.82, 0.35, 6);
      box(g, 0.14, 0.06, 0.02, '#3B3B45', 0.22, 0.82, 0.345);
      cyl(g, 0.27, 0.27, 0.04, '#B7C3CB', 0, 0.4, 0.31, 20).rotation.x = Math.PI / 2; // 문 테두리
      const glass = m(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 20), new THREE.MeshBasicMaterial({ color: '#BFE3F5' }), 0, 0.4, 0.33);
      glass.rotation.x = Math.PI / 2;
      glass.userData.noMerge = true;
      g.add(glass);
      const drum = new THREE.Group();
      for (const [a, c] of [[0, '#EF8FA0'], [2.1, '#F6D55C'], [4.2, '#7FD8BE']]) {
        const b = box(drum, 0.13, 0.08, 0.02, c, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
        b.rotation.z = a;
        b.userData.noMerge = true; b.castShadow = false;
      }
      drum.position.set(0, 0.4, 0.345);
      g.add(drum);
      anim.drum = drum;
      break;
    }
    case 'h_towel':
      for (const x of [-0.38, 0.38]) { box(g, 0.06, 1.3, 0.06, '#C99862', x, 0.65, -0.3); box(g, 0.08, 0.04, 0.3, '#C99862', x, 0.02, -0.3); }
      for (const y of [0.9, 1.25]) cyl(g, 0.025, 0.025, 0.8, '#E8C690', 0, y, -0.3, 8).rotation.z = Math.PI / 2;
      // 수건 둘: 아래 막대에 분홍, 위 막대에 하늘색 (끝에 흰 줄무늬)
      box(g, 0.6, 0.5, 0.05, '#F6A2C4', -0.02, 0.67, -0.25);
      for (let i = 0; i < 2; i++) box(g, 0.6, 0.03, 0.055, '#FFFFFF', -0.02, 0.48 + i * 0.05, -0.25);
      box(g, 0.5, 0.42, 0.05, '#9FD8F0', 0.03, 1.06, -0.35);
      for (let i = 0; i < 2; i++) box(g, 0.5, 0.025, 0.055, '#FFFFFF', 0.03, 0.9 + i * 0.045, -0.35);
      break;
    case 'h_bathmat': {
      // 방 바닥 윗면이 0.06이라 그보다 위에 깐다 (전에는 바닥 아래에 묻혀 안 보였다)
      const mat = box(g, 1.7, 0.072 - 0.058, 0.8, '#A9DCC4', 0, (0.072 + 0.058) / 2, 0);
      mat.castShadow = false;
      for (const x of [-0.84, 0.84]) for (let k = 0; k < 6; k++) { const o = box(g, 0.06, 0.068 - 0.058, 0.06, '#FFFFFF', x, (0.068 + 0.058) / 2, -0.33 + k * 0.13); o.castShadow = false; } // 술
      for (const [x, z] of [[-0.55, -0.18], [-0.15, 0.15], [0.25, -0.15], [0.6, 0.2], [-0.5, 0.25], [0.05, -0.25]]) { const o = cyl(g, 0.07, 0.07, 0.008, '#FFFFFF', x, 0.076, z, 10); o.castShadow = false; } // 물방울 무늬
      break;
    }
    // 마당
    case 'y_bench':
      for (const z of [-0.12, 0.06, 0.24]) box(g, 1.8, 0.07, 0.16, W, 0, 0.46, z);
      for (const y of [0.68, 0.86]) box(g, 1.8, 0.14, 0.06, W, 0, y, -0.3);
      for (const x of [-0.75, 0.75]) { box(g, 0.1, 0.46, 0.5, '#4A4A55', x, 0.23, 0); box(g, 0.08, 0.56, 0.08, '#4A4A55', x, 0.74, -0.3); }
      break;
    case 'y_lamp':
      cyl(g, 0.16, 0.2, 0.12, '#4A4A55', 0, 0.06, 0, 10);
      cyl(g, 0.05, 0.06, 1.55, '#4A4A55', 0, 0.85, 0, 8);
      { const bulb = ball(g, 0.22, glow('#FFF4CF'), 0, 1.78, 0, 14); bulb.userData.noMerge = true; anim.lamp = bulb; } // 누르면 켜고 끈다 (poke)
      cyl(g, 0.02, 0.2, 0.12, '#4A4A55', 0, 2.02, 0, 10);
      break;
    case 'y_swing': {
      for (const s of [-1, 1]) {
        for (const z of [-0.5, 0.5]) {
          const leg = cyl(g, 0.06, 0.07, 2.3, '#EF6461', s * 1.25, 1.1, z * 0.75, 8);
          leg.rotation.x = -z * 0.42;
        }
      }
      const bar = cyl(g, 0.07, 0.07, 2.7, '#EF6461', 0, 2.16, 0, 8);
      bar.rotation.z = Math.PI / 2;
      const seat = new THREE.Group();
      seat.position.set(0, 2.12, 0);
      for (const x of [-0.3, 0.3]) box(seat, 0.025, 1.55, 0.025, '#8A8F98', x, -0.78, 0);
      box(seat, 0.72, 0.06, 0.32, '#F6D55C', 0, -1.56, 0);
      g.add(seat);
      seat.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
      anim.swing = seat;
      // 그네를 탄 주민이 붙는 자리 (발판 위에 앉은 뿌리 자리: 앉는 판 0.26 아래)
      const rider = new THREE.Object3D();
      rider.position.set(0, -1.79, 0.02);
      seat.add(rider);
      anim.rider = rider;
      break;
    }
    case 'y_fountain': {
      cyl(g, 0.92, 0.98, 0.36, '#B9B3A8', 0, 0.18, 0, 24);
      cyl(g, 0.8, 0.8, 0.04, '#7FD0EE', 0, 0.34, 0, 24);
      cyl(g, 0.14, 0.18, 0.75, '#B9B3A8', 0, 0.62, 0, 12);
      cyl(g, 0.38, 0.2, 0.14, '#B9B3A8', 0, 1.02, 0, 16);
      cyl(g, 0.32, 0.32, 0.03, '#7FD0EE', 0, 1.08, 0, 16);
      const drops = new THREE.Group();
      const dm = toon('#BFEAFB');
      for (let i = 0; i < 6; i++) { const d = ball(drops, 0.05, dm, 0, 1.2, 0, 6); d.userData.noMerge = true; d.castShadow = false; }
      g.add(drops);
      anim.drops = drops;
      break;
    }
    case 'y_birdhouse':
      cyl(g, 0.05, 0.06, 1.2, WD, 0, 0.6, 0, 8);
      box(g, 0.42, 0.42, 0.42, '#5FA9E0', 0, 1.4, 0);
      { const r = m(prismGeo(0.6, 0.3, 0.5), toon('#EF6461'), 0, 1.61, 0); g.add(r); }
      cyl(g, 0.08, 0.08, 0.02, '#2E2A2A', 0, 1.45, 0.21, 12).rotation.x = Math.PI / 2;
      box(g, 0.04, 0.04, 0.16, WD, 0, 1.33, 0.27);
      ball(g, 0.08, '#F6D55C', 0.08, 1.92, 0.05, 10);
      break;
    case 'y_picnic':
      box(g, 1.6, 0.08, 0.9, W, 0, 0.74, 0);
      for (const x of [-0.65, 0.65]) box(g, 0.08, 0.72, 0.7, WD, x, 0.37, 0);
      for (const z of [-0.72, 0.72]) {
        box(g, 1.6, 0.07, 0.3, W, 0, 0.44, z);
        for (const x of [-0.65, 0.65]) box(g, 0.07, 0.42, 0.07, WD, x, 0.21, z);
      }
      box(g, 0.7, 0.01, 0.5, '#EF6461', 0, 0.785, 0);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i + j) % 2) box(g, 0.23, 0.012, 0.16, '#FFFDF7', i * 0.233, 0.79, j * 0.166);
      ball(g, 0.08, '#EF6461', 0.4, 0.86, -0.15, 8);
      break;
    case 'y_tree': {
      const t = makeTree('round', 0.62);
      g.add(t);
      break;
    }
    case 'y_slide': {
      for (const x of [-0.3, 0.3]) box(g, 0.07, 1.6, 0.07, '#5FA9E0', x, 0.8, -1.35);
      for (let i = 0; i < 4; i++) box(g, 0.6, 0.05, 0.06, '#5FA9E0', 0, 0.3 + i * 0.36, -1.35);
      for (const x of [-0.3, 0.3]) box(g, 0.07, 1.4, 0.07, '#5FA9E0', x, 0.7, -0.85);
      box(g, 0.66, 0.08, 0.56, '#F6D55C', 0, 1.42, -1.1);
      const ch = box(g, 0.56, 0.06, 2.3, '#EF6461', 0, 0.8, 0.25);
      ch.rotation.x = SLIDE_TILT; // 사다리 쪽(뒤)이 높고 앞이 낮다
      for (const x of [-0.3, 0.3]) { const rl = box(g, 0.06, 0.16, 2.3, '#F49A4C', x, 0.88, 0.25); rl.rotation.x = ch.rotation.x; }
      break;
    }
    case 'y_gbed': {
      // 상자 텃밭 (가로 3칸, 세로 2칸): 나무 판자 테두리 안에 흙 두둑 두 줄. 두둑 윗면은 0.16 (우리 밭과 같아서 식물을 PLANT_Y에 심는다)
      box(g, 2.86, 0.08, 1.86, '#8A6440', 0, 0.04, 0);
      for (const z of [-0.5, 0.5]) box(g, 2.74, 0.12, 0.7, '#7A5233', 0, 0.1, z);
      for (const [x, z, w, d] of [[0, -0.95, 3.0, 0.1], [0, 0.95, 3.0, 0.1], [-1.45, 0, 0.1, 2.0], [1.45, 0, 0.1, 2.0]]) {
        box(g, w, 0.26, d, W, x, 0.13, z);
        box(g, w + 0.01, 0.025, d + 0.01, WD, x, 0.135, z); // 판자 두 장 사이 줄
      }
      for (const x of [-1.45, 1.45]) for (const z of [-0.95, 0.95]) box(g, 0.14, 0.32, 0.14, WD, x, 0.16, z);
      break;
    }
    case 'y_mailbox':
      box(g, 0.08, 0.95, 0.08, WD, 0, 0.47, 0);
      box(g, 0.36, 0.3, 0.5, '#EF6461', 0, 1.06, 0);
      cyl(g, 0.18, 0.18, 0.5, '#EF6461', 0, 1.2, 0, 14).rotation.x = Math.PI / 2;
      box(g, 0.03, 0.22, 0.03, '#F6D55C', 0.2, 1.24, 0.1);
      box(g, 0.03, 0.08, 0.14, '#F6D55C', 0.2, 1.32, 0.16);
      break;
    // ---------- 애완동물 집 (앞이 +z. 쉬는 동물은 HomeSpace.refreshRest가 따로 놓는다) ----------
    case 'y_doghouse': {
      const PL = '#E9C68E', PLD = '#C99862';
      box(g, 1.3, 0.85, 1.15, PL, 0, 0.425, -0.38);
      for (const y of [0.22, 0.45, 0.68]) box(g, 1.32, 0.025, 1.17, PLD, 0, y, -0.38); // 판자 줄
      { const r = m(prismGeo(1.62, 0.6, 1.4), toon('#E5484D'), 0, 0.84, -0.38); g.add(r); }
      box(g, 0.08, 0.6, 1.42, '#C23B40', 0, 1.42, -0.38).scale.set(1, 0.12, 1); // 용마루
      // 동그란 문 (어두운 안쪽)
      box(g, 0.56, 0.42, 0.04, '#3A2A22', 0, 0.23, 0.2);
      cyl(g, 0.28, 0.28, 0.04, '#3A2A22', 0, 0.44, 0.2, 18).rotation.x = Math.PI / 2;
      box(g, 0.5, 0.13, 0.03, '#F6D55C', 0, 0.86, 0.21); // 이름판
      for (const x of [-0.16, 0, 0.16]) ball(g, 0.025, '#B8862E', x, 0.86, 0.23, 6);
      // 밥그릇과 뼈다귀
      cyl(g, 0.2, 0.16, 0.1, '#5FA9E0', 0.62, 0.05, 0.55, 16);
      cyl(g, 0.16, 0.16, 0.02, '#A8662E', 0.62, 0.095, 0.55, 14);
      box(g, 0.26, 0.05, 0.06, '#FFFDF7', -0.62, 0.04, 0.62).rotation.y = 0.5;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) ball(g, 0.04, '#FFFDF7', -0.62 + sx * 0.11 * Math.cos(0.5) + sz * 0.03 * Math.sin(0.5), 0.05, 0.62 - sx * 0.11 * Math.sin(0.5) + sz * 0.03 * Math.cos(0.5), 6);
      break;
    }
    case 'y_hutch': {
      // 다리 위 바닥, 뒤와 옆벽, 비스듬한 지붕 (앞은 열려 있어 토끼가 보인다)
      for (const x of [-0.72, 0.72]) for (const z of [-0.3, 0.3]) box(g, 0.07, 0.38, 0.07, WD, x, 0.19, z);
      box(g, 1.6, 0.06, 0.74, W, 0, 0.39, 0);
      box(g, 1.5, 0.03, 0.64, '#E8D27A', 0, 0.435, 0.02); // 지푸라기
      box(g, 1.6, 0.62, 0.05, W, 0, 0.72, -0.35);
      for (const x of [-0.78, 0.78]) box(g, 0.05, 0.62, 0.74, W, x, 0.72, 0);
      { const r = box(g, 1.76, 0.06, 0.92, '#7FB069', 0, 1.1, 0.04); r.rotation.x = -0.18; }
      box(g, 0.05, 0.62, 0.05, WD, 0.05, 0.72, 0.33); // 가운데 기둥
      // 당근과 물병
      { const c = cyl(g, 0.0, 0.05, 0.24, '#F28C28', 0.35, 0.48, 0.12, 10); c.rotation.z = Math.PI / 2; }
      ball(g, 0.04, '#5DB760', 0.49, 0.48, 0.12, 6);
      cyl(g, 0.06, 0.06, 0.22, '#BFE6FF', 0.6, 0.62, -0.28, 10);
      break;
    }
    case 'y_nest': {
      const tor = new THREE.TorusGeometry(0.3, 0.11, 8, 20);
      tor.rotateX(Math.PI / 2);
      g.add(m(tor, toon('#D9B45A'), 0, 0.1, 0));
      cyl(g, 0.3, 0.26, 0.08, '#E8D27A', 0, 0.06, 0, 16);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const st = box(g, 0.2, 0.015, 0.02, '#C9A24A', Math.cos(a) * 0.34, 0.18, Math.sin(a) * 0.34); st.rotation.y = -a + 0.6; st.rotation.z = 0.3; }
      ball(g, 0.07, '#FFF8EC', 0.16, 0.12, -0.12, 10).scale.set(1, 1.25, 1); // 알 하나
      break;
    }
    case 'h_cattower': {
      box(g, 0.82, 0.08, 0.82, '#C9A47A', 0, 0.04, 0);
      cyl(g, 0.08, 0.08, 1.12, '#D9C29A', 0.18, 0.62, 0.18, 10); // 발톱 긁는 기둥
      cyl(g, 0.07, 0.07, 1.12, '#D9C29A', -0.2, 0.62, -0.18, 10);
      cyl(g, 0.3, 0.3, 0.06, '#F3E6D0', -0.1, 0.62, 0.05, 18);
      // 꼭대기 둥근 잠자리 (둘레 쿠션)
      cyl(g, 0.36, 0.34, 0.08, '#F3E6D0', 0, 1.2, 0, 20);
      const rim = new THREE.TorusGeometry(0.31, 0.06, 8, 20);
      rim.rotateX(Math.PI / 2);
      g.add(m(rim, toon('#F6A2C4'), 0, 1.27, 0));
      // 줄에 매달린 공
      cyl(g, 0.006, 0.006, 0.3, '#5A3D2B', 0.3, 0.45, -0.2, 4);
      ball(g, 0.06, '#EF6461', 0.3, 0.28, -0.2, 10);
      break;
    }
    case 'h_birdcage': {
      cyl(g, 0.22, 0.26, 0.05, '#C9A24A', 0, 0.025, 0, 16);
      cyl(g, 0.03, 0.03, 0.72, '#C9A24A', 0, 0.38, 0, 8);
      cyl(g, 0.34, 0.34, 0.05, '#E8B04A', 0, 0.75, 0, 20);
      const bars = new THREE.Group();
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; cyl(bars, 0.008, 0.008, 0.62, '#E8B04A', Math.cos(a) * 0.32, 1.08, Math.sin(a) * 0.32, 4); }
      g.add(bars);
      const dome = new THREE.SphereGeometry(0.32, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      g.add(m(dome, toon('#E8B04A', { side: THREE.DoubleSide, transparent: true, opacity: 0.35 }), 0, 1.38, 0));
      const ring = new THREE.TorusGeometry(0.06, 0.015, 6, 12);
      g.add(m(ring, toon('#E8B04A'), 0, 1.76, 0));
      // 횃대와 그네
      { const pr = cyl(g, 0.015, 0.015, 0.58, '#A8662E', 0, 1.02, 0, 6); pr.rotation.z = Math.PI / 2; }
      for (const x of [-0.1, 0.1]) cyl(g, 0.004, 0.004, 0.3, '#5A3D2B', x, 1.32, 0.14, 4);
      { const sw = cyl(g, 0.012, 0.012, 0.22, '#EF6461', 0, 1.17, 0.14, 6); sw.rotation.z = Math.PI / 2; }
      cyl(g, 0.05, 0.05, 0.04, '#5FA9E0', 0.2, 0.8, -0.12, 10); // 모이통
      break;
    }
    case 'h_petbed': {
      cyl(g, 0.4, 0.42, 0.08, '#E07587', 0, 0.04, 0, 20);
      cyl(g, 0.3, 0.3, 0.07, '#FFE3EC', 0, 0.1, 0, 20);
      const rim = new THREE.TorusGeometry(0.34, 0.1, 8, 20);
      rim.rotateX(Math.PI / 2);
      g.add(m(rim, toon('#F6A2C4'), 0, 0.13, 0));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; ball(g, 0.025, '#FFFFFF', Math.cos(a) * 0.34, 0.22, Math.sin(a) * 0.34, 6); }
      break;
    }
    default:
      if (isSeed(id)) return buildPlant(id, 3, 'thumb');
      box(g, 0.5, 0.5, 0.5, '#ccc', 0, 0.25, 0);
  }
  return { g, anim };
}

// 밭의 식물 (stage 0: 씨앗 심은 흙, 1: 싹, 2: 자라는 중, 3: 다 자람)
// n: 열매를 딴 횟수 (토마토·딸기는 딴 뒤에도 잎이 다 자란 채로 남는다)
// 꽃 한 송이 (꽃 종류마다). 밭의 꽃과 딴 꽃(buildCrop)이 같이 쓴다. (x, y, z)는 꽃받침 자리, k는 크기
const FLOWER_TINT = {
  rose: ['#D7263D', '#F25C7A', '#FFFFFF', '#F6D55C'],
  tulip: ['#EF4A6A', '#FFD23F', '#F6A2C4', '#A07FE3'],
  cosmos: ['#F59AC0', '#FFFFFF', '#D6457A'],
  hydrangea: ['#7EA6F2', '#A98BE0', '#F59AC0'],
  carnation: ['#F25C7A', '#D7263D', '#F6A2C4', '#FFFFFF'],
};
export function flowerTint(kind, seed = '') { const l = FLOWER_TINT[kind]; return l ? l[hash(seed) % l.length] : null; }
function bloom(g, kind, seed, x, y, z, k = 1) {
  const c = flowerTint(kind, seed);
  switch (kind) {
    case 'rose': {
      ball(g, 0.075 * k, c, x, y + 0.04 * k, z, 10).scale.set(1, 0.9, 1); // 가운데 꼭 오므린 꽃잎
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const p = ball(g, 0.06 * k, c, x + Math.cos(a) * 0.065 * k, y + 0.02 * k, z + Math.sin(a) * 0.065 * k, 8); p.scale.set(1, 0.75, 0.6); p.rotation.y = -a; }
      ball(g, 0.045 * k, '#4FA64A', x, y - 0.035 * k, z, 6).scale.set(1.3, 0.5, 1.3); // 꽃받침
      break;
    }
    case 'tulip': {
      cyl(g, 0.12 * k, 0.07 * k, 0.2 * k, c, x, y + 0.08 * k, z, 6);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const p = ball(g, 0.07 * k, c, x + Math.cos(a) * 0.07 * k, y + 0.2 * k, z + Math.sin(a) * 0.07 * k, 6); p.scale.set(0.8, 1.3, 0.8); }
      break;
    }
    case 'sunflower': {
      const head = new THREE.Group();
      head.position.set(x, y, z);
      head.rotation.x = 0.35;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const p = ball(head, 0.1 * k, '#FFD23F', Math.cos(a) * 0.2 * k, Math.sin(a) * 0.2 * k, 0, 8); p.scale.set(0.5, 1.1, 0.25); p.rotation.z = a - Math.PI / 2; }
      ball(head, 0.14 * k, '#7A5233', 0, 0, 0.03 * k, 10).scale.set(1, 1, 0.4);
      g.add(head);
      return head;
    }
    case 'mum': { // 작은 꽃잎이 소복한 노란 국화
      ball(g, 0.06 * k, '#E9A92A', x, y, z, 8).scale.set(1, 0.7, 1);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const p = ball(g, 0.04 * k, '#F7C531', x + Math.cos(a) * 0.07 * k, y - 0.005, z + Math.sin(a) * 0.07 * k, 6); p.scale.set(1.5, 0.45, 0.7); p.rotation.y = -a; }
      break;
    }
    case 'cosmos': case 'daisy': { // 납작한 꽃잎 여덟(코스모스), 열둘(데이지)과 노란 가운데
      const n = kind === 'daisy' ? 12 : 8, col = kind === 'daisy' ? '#FFFFFF' : c, r = kind === 'daisy' ? 0.06 : 0.075;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const p = ball(g, 0.045 * k, col, x + Math.cos(a) * r * k, y, z + Math.sin(a) * r * k, 6); p.scale.set(1.5, 0.25, 0.7); p.rotation.y = -a; }
      ball(g, 0.035 * k, '#F6C143', x, y + 0.01 * k, z, 8).scale.set(1, 0.55, 1);
      break;
    }
    case 'hydrangea': { // 작은 꽃 여러 개가 모인 동그란 꽃송이
      ball(g, 0.15 * k, c, x, y, z, 10);
      for (let i = 0; i < 14; i++) {
        const t = Math.acos(1 - (2 * (i + 0.5)) / 14), a = i * 2.4;
        if (Math.cos(t) < -0.4) continue;
        ball(g, 0.045 * k, i % 3 ? c : '#FFFFFF', x + Math.sin(t) * Math.cos(a) * 0.15 * k, y + Math.cos(t) * 0.15 * k, z + Math.sin(t) * Math.sin(a) * 0.15 * k, 6).scale.set(1, 0.6, 1);
      }
      break;
    }
    case 'lavender': { // 보라색 꽃이 줄줄이 달린 이삭
      for (let i = 0; i < 6; i++) ball(g, (0.032 - i * 0.003) * k, i % 2 ? '#9C7BD6' : '#7E5CC2', x, y + i * 0.045 * k, z, 6).scale.set(1, 1.3, 1);
      break;
    }
    case 'lily': { // 나팔 모양 흰 꽃과 주황 꽃술
      const cone = m(new THREE.ConeGeometry(0.09 * k, 0.2 * k, 8, 1, true), toon('#FFFDF4'), x, y, z);
      cone.material.side = THREE.DoubleSide;
      cone.rotation.x = Math.PI; // 넓은 쪽이 위로
      g.add(cone);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const p = ball(g, 0.05 * k, '#FFFDF4', x + Math.cos(a) * 0.1 * k, y + 0.1 * k, z + Math.sin(a) * 0.1 * k, 6); p.scale.set(1.5, 0.3, 0.6); p.rotation.y = -a; p.rotation.z = 0.4; }
      for (let i = 0; i < 3; i++) ball(g, 0.014 * k, '#E8862F', x + (i - 1) * 0.025 * k, y + 0.12 * k, z, 4);
      break;
    }
    case 'carnation': { // 초록 꽃받침 위에 주름진 꽃잎
      cyl(g, 0.03 * k, 0.02 * k, 0.07 * k, '#6FA86A', x, y - 0.04 * k, z, 6);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (i % 3) * 0.022 * k; ball(g, 0.04 * k, c, x + Math.cos(a) * r, y + 0.01 * k + (i % 2) * 0.012 * k, z + Math.sin(a) * r, 6).scale.set(1.2, 0.6, 1.2); }
      break;
    }
    default:
      ball(g, 0.07 * k, '#F6A2C4', x, y, z, 8);
  }
  return null;
}
// wet: 물을 준 지 12시간이 안 된 식물은 발밑 흙이 짙고 조금 넓게 젖어 보인다 (2026-12-17 건의함: 물 준 식물만 흙빛이 바뀌게)
export function buildPlant(id, stage, seed = '', n = 0, wet = false) {
  const g = new THREE.Group();
  const anim = {};
  const kind = id.slice(2);
  const L = '#5DB760', L2 = '#4FA64A';
  ball(g, wet ? 0.36 : 0.3, wet ? '#4A2F1C' : '#7A5233', 0, 0.02, 0, 10).scale.set(1, 0.32, 1);
  if (stage === 0) {
    for (const [x, z] of [[-0.08, 0.02], [0.07, -0.05], [0.02, 0.09]]) ball(g, 0.035, '#E9C88F', x, 0.11, z, 6);
    return { g, anim };
  }
  const leaf = (x, y, z, s, ry, c = L) => { const o = ball(g, 0.12 * s, c, x, y, z, 8); o.scale.set(1.5, 0.35, 0.8); o.rotation.y = ry; o.rotation.z = 0.3; return o; };
  if (stage === 1) {
    cyl(g, 0.015, 0.02, 0.18, L2, 0, 0.17, 0, 5);
    leaf(-0.07, 0.27, 0, 0.7, 0); leaf(0.07, 0.27, 0, 0.7, Math.PI);
    return { g, anim };
  }
  const grown = stage === 3;
  const s = grown || n > 0 ? 1 : 0.65;
  switch (kind) {
    case 'carrot':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const st = cyl(g, 0.012, 0.018, 0.45 * s, L, Math.cos(a) * 0.05, 0.25 * s + 0.05, Math.sin(a) * 0.05, 5); st.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); ball(g, 0.07 * s, L2, Math.cos(a) * 0.14 * s, 0.5 * s + 0.04, Math.sin(a) * 0.14 * s, 6); }
      if (grown) cyl(g, 0.11, 0.07, 0.12, '#F49A4C', 0, 0.1, 0, 10);
      break;
    case 'tomato':
      cyl(g, 0.02, 0.02, 0.9 * s, '#C9A06E', 0.12, 0.45 * s, -0.08, 5);
      cyl(g, 0.02, 0.025, 0.7 * s, L2, 0, 0.35 * s, 0, 5);
      for (let i = 0; i < 6; i++) leaf(Math.cos(i * 2.1) * 0.12, 0.2 + i * 0.1 * s, Math.sin(i * 2.1) * 0.12, 1 * s, i * 2.1);
      if (grown) for (const [x, y, z] of [[0.12, 0.42, 0.1], [-0.12, 0.55, 0.06], [0.05, 0.3, -0.12]]) ball(g, 0.09, '#EF4A3E', x, y, z, 10);
      break;
    case 'cabbage':
      ball(g, 0.26 * s, '#9BD971', 0, 0.2 * s, 0, 12).scale.set(1, 0.85, 1);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; leaf(Math.cos(a) * 0.22 * s, 0.12, Math.sin(a) * 0.22 * s, 1.6 * s, -a, '#7CC456'); }
      if (grown) ball(g, 0.18, '#C9EBA0', 0, 0.36, 0, 10);
      break;
    case 'strawberry':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; leaf(Math.cos(a) * 0.14, 0.14, Math.sin(a) * 0.14, 1.2 * s, -a, L2); }
      // 다 자라면 잎 사이사이 바깥쪽에 빨간 딸기 네 알 (한 번에 거두는 수와 같다). 잎에 가리지 않게 잎과 잎 사이에 단다
      if (grown) for (let i = 0; i < 4; i++) {
        const a = ((i + 0.5) / 5) * Math.PI * 2, x = Math.cos(a) * 0.29, z = Math.sin(a) * 0.29;
        const b = ball(g, 0.085, '#E8394B', x, 0.11, z, 10); b.scale.set(1, 1.2, 1);
        const cap = ball(g, 0.045, L, x, 0.21, z, 6); cap.scale.set(1.5, 0.45, 1.5);
        for (const [dx, dz] of [[0.035, 0.045], [-0.045, 0.025], [0.01, -0.05]]) ball(g, 0.01, '#FFE08A', x + dx, 0.13, z + dz, 4); // 씨
      }
      break;
    case 'potato': // 낮게 우거진 잎, 다 자라면 흙 위로 감자가 보이고 하얀 꽃이 핀다
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; leaf(Math.cos(a) * 0.13 * s, 0.16 * s + (i % 2) * 0.08 * s, Math.sin(a) * 0.13 * s, 1.3 * s, -a, i % 2 ? L : L2); }
      ball(g, 0.12 * s, L2, 0, 0.28 * s, 0, 8);
      if (grown) {
        for (const [x, z, r] of [[0.2, 0.12, 0.08], [-0.18, 0.16, 0.07], [0.05, -0.22, 0.075]]) ball(g, r, '#C9A06E', x, 0.06, z, 8).scale.set(1.25, 0.8, 1);
        for (const [x, z] of [[0.05, 0.04], [-0.07, -0.03], [0.02, -0.08]]) ball(g, 0.03, '#FFFDF7', x, 0.42, z, 6);
      }
      break;
    case 'corn': { // 키 큰 옥수숫대, 긴 잎, 꼭대기 수염꽃, 다 자라면 옥수수 두 자루
      const h = grown ? 1.45 : 0.8 * s + 0.2;
      cyl(g, 0.03, 0.04, h, '#7DB85A', 0, h / 2, 0, 6);
      for (let i = 0; i < 5; i++) { const y = h * (0.25 + i * 0.14); const lf = ball(g, 0.12, i % 2 ? L : L2, (i % 2 ? 1 : -1) * 0.16, y, 0, 6); lf.scale.set(1.9, 0.2, 0.5); lf.rotation.y = i * 1.3; lf.rotation.z = (i % 2 ? -1 : 1) * 0.5; }
      if (grown) {
        for (let i = 0; i < 4; i++) { const st = cyl(g, 0.006, 0.01, 0.18, '#D9B86A', Math.cos(i * 1.6) * 0.03, h + 0.08, Math.sin(i * 1.6) * 0.03, 4); st.rotation.z = Math.cos(i * 1.6) * 0.5; }
        for (const [sx, y] of [[1, 0.62], [-1, 0.82]]) {
          const cob = cyl(g, 0.055, 0.045, 0.26, '#F6D55C', sx * 0.09, y, 0.02, 8); cob.rotation.z = -sx * 0.35;
          const husk = ball(g, 0.06, '#9BD971', sx * 0.07, y - 0.08, 0.02, 6); husk.scale.set(1, 1.8, 1); husk.rotation.z = -sx * 0.35;
        }
      }
      break;
    }
    case 'pumpkin': case 'watermelon': { // 땅을 기는 덩굴과 큰 잎, 다 자라면 큰 열매
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; const lf = ball(g, 0.13 * s, i % 2 ? L : L2, Math.cos(a) * 0.24 * s, 0.1, Math.sin(a) * 0.24 * s, 8); lf.scale.set(1.2, 0.3, 1.2); }
      const vine = cyl(g, 0.015, 0.015, 0.5 * s, L2, 0, 0.06, 0, 5); vine.rotation.z = Math.PI / 2;
      if (grown) {
        if (kind === 'pumpkin') { const pk = buildCrop('pumpkin'); pk.scale.setScalar(1.5); pk.position.set(0.12, 0, 0.1); g.add(pk); }
        else { const wm = buildCrop('watermelon'); wm.scale.setScalar(1.35); wm.position.set(0.1, 0, 0.08); g.add(wm); }
      }
      break;
    }
    case 'sunflower': {
      const h = grown ? 1.5 : 0.7;
      cyl(g, 0.03, 0.04, h, L2, 0, h / 2, 0, 6);
      leaf(0.12, h * 0.4, 0, 1.3, 0); leaf(-0.12, h * 0.6, 0, 1.3, Math.PI);
      if (grown) anim.sway = bloom(g, 'sunflower', seed, 0, h + 0.05, 0.05);
      break;
    }
    case 'tulip': {
      const h = grown ? 0.6 : 0.3;
      cyl(g, 0.018, 0.022, h, L2, 0, h / 2, 0, 5);
      leaf(0.07, 0.12, 0, 1.2, 0.3); leaf(-0.07, 0.16, 0, 1.2, Math.PI - 0.3);
      if (grown) bloom(g, 'tulip', seed, 0, h, 0);
      break;
    }
    case 'rose': { // 잎이 달린 줄기 셋, 다 자라면 두 송이
      for (const [x, z, h] of [[-0.07, 0.02, 0.55], [0.07, -0.03, 0.5], [0, 0.08, 0.38]]) {
        const hh = h * (grown || n > 0 ? 1 : 0.7);
        cyl(g, 0.012, 0.016, hh, '#3F8A44', x, hh / 2, z, 5);
        leaf(x + 0.05, hh * 0.55, z, 0.7, 0.4, '#3F8A44');
      }
      if (grown) { bloom(g, 'rose', seed, -0.07, 0.6, 0.02); bloom(g, 'rose', seed, 0.07, 0.55, -0.03, 0.9); }
      break;
    }
    case 'mum': { // 둥근 덤불, 다 자라면 노란 국화 셋
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; leaf(Math.cos(a) * 0.12 * s, 0.18 * s, Math.sin(a) * 0.12 * s, 1.1 * s, -a, '#4C9A4A'); }
      ball(g, 0.16 * s, '#4C9A4A', 0, 0.24 * s, 0, 8).scale.set(1, 0.75, 1);
      if (grown) for (const [x, z] of [[-0.09, 0.05], [0.09, 0.04], [0, -0.09]]) bloom(g, 'mum', seed, x, 0.38, z);
      break;
    }
    case 'cosmos': { // 가는 줄기 셋, 다 자라면 납작한 꽃 셋
      const h = grown || n > 0 ? 0.75 : 0.45;
      for (const [x, z, k] of [[-0.06, 0.03, 1], [0.06, -0.02, 0.92], [0.01, 0.07, 0.85]]) {
        const st = cyl(g, 0.008, 0.012, h * k, '#6BAF4F', x, (h * k) / 2, z, 4); st.rotation.z = x * 0.8;
        for (let j = 0; j < 3; j++) { const lf = ball(g, 0.05, '#6BAF4F', x + (j % 2 ? 0.04 : -0.04), h * k * (0.3 + j * 0.2), z, 4); lf.scale.set(1.6, 0.15, 0.3); }
        if (grown) bloom(g, 'cosmos', seed + x, x + x * 0.5, h * k + 0.01, z);
      }
      break;
    }
    case 'hydrangea': { // 큰 잎 덤불, 다 자라면 동그란 꽃송이
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const lf = ball(g, 0.1 * s, L2, Math.cos(a) * 0.16 * s, 0.2 * s, Math.sin(a) * 0.16 * s, 8); lf.scale.set(1.4, 0.5, 1); lf.rotation.y = -a; }
      ball(g, 0.15 * s, L2, 0, 0.26 * s, 0, 8);
      if (grown) bloom(g, 'hydrangea', seed, 0, 0.48, 0);
      break;
    }
    case 'lavender': { // 은빛 도는 가는 잎과 보라색 이삭 넷
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const lf = ball(g, 0.06 * s, '#8DAE8A', Math.cos(a) * 0.08 * s, 0.12 * s, Math.sin(a) * 0.08 * s, 4); lf.scale.set(0.4, 2.2, 0.4); lf.rotation.z = Math.cos(a) * 0.5; lf.rotation.x = Math.sin(a) * 0.5; }
      const h = grown || n > 0 ? 0.55 : 0.35;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4, x = Math.cos(a) * 0.06, z = Math.sin(a) * 0.06;
        const st = cyl(g, 0.006, 0.008, h, '#8DAE8A', x, h / 2, z, 4); st.rotation.z = -x * 2; st.rotation.x = z * 2;
        if (grown) bloom(g, 'lavender', seed, x * 1.6, h - 0.02, z * 1.6);
      }
      break;
    }
    case 'lily': { // 곧은 줄기와 긴 잎, 다 자라면 흰 나팔꽃 둘
      const h = grown || n > 0 ? 0.75 : 0.45;
      cyl(g, 0.015, 0.02, h, '#4C9A4A', 0, h / 2, 0, 5);
      for (let i = 0; i < 4; i++) { const lf = ball(g, 0.08, '#4C9A4A', (i % 2 ? 0.07 : -0.07), 0.12 + i * 0.12, 0, 6); lf.scale.set(1.6, 0.2, 0.45); lf.rotation.z = (i % 2 ? -1 : 1) * 0.4; lf.rotation.y = i; }
      if (grown) {
        for (const [x, z, ry] of [[0.08, 0.02, 0.5], [-0.07, -0.03, -0.6]]) {
          const st = cyl(g, 0.008, 0.008, 0.12, '#4C9A4A', x / 2, h - 0.02, z / 2, 4); st.rotation.z = -x * 6;
          bloom(g, 'lily', seed, x, h + 0.02, z);
        }
      }
      break;
    }
    case 'daisy': { // 낮은 잎 무더기와 작은 흰 꽃 둘
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; leaf(Math.cos(a) * 0.09 * s, 0.07, Math.sin(a) * 0.09 * s, 0.8 * s, -a, '#5DB760'); }
      if (grown) for (const [x, z, h] of [[-0.05, 0.03, 0.26], [0.06, -0.03, 0.22]]) { cyl(g, 0.007, 0.009, h, '#5DB760', x, h / 2, z, 4); bloom(g, 'daisy', seed, x, h, z, 1.1); }
      break;
    }
    case 'carnation': { // 회녹색 가는 잎, 다 자라면 꽃 둘
      const h = grown || n > 0 ? 0.55 : 0.35;
      for (const [x, z, k] of [[-0.05, 0.02, 1], [0.05, -0.02, 0.9]]) {
        cyl(g, 0.008, 0.01, h * k, '#7FA88A', x, (h * k) / 2, z, 4);
        for (let j = 0; j < 2; j++) { const lf = ball(g, 0.05, '#7FA88A', x + (j ? 0.035 : -0.035), h * k * (0.3 + j * 0.25), z, 4); lf.scale.set(1.8, 0.15, 0.3); }
        if (grown) bloom(g, 'carnation', seed, x, h * k + 0.04, z, 1.1);
      }
      break;
    }
    case 'wheat': { // 밀 (마을 들판): 가는 밀대 여럿, 다 자라면 금빛 이삭
      const h = grown ? 0.8 : 0.5 * s + 0.1, col = grown ? '#D9B45A' : '#7DB85A';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3, r = 0.05 + (i % 3) * 0.025, x = Math.cos(a) * r, z = Math.sin(a) * r, hh = h * (0.85 + (i % 3) * 0.08);
        const st = cyl(g, 0.008, 0.012, hh, col, x, hh / 2, z, 4); st.rotation.z = -x * 1.2; st.rotation.x = z * 1.2;
        if (grown) { const ear = ball(g, 0.035, '#E9C15A', x * 1.5, hh + 0.04, z * 1.5, 6); ear.scale.set(0.7, 2.2, 0.7); }
        else if (i % 2) { const lf = ball(g, 0.04, L, x * 1.2, hh * 0.5, z * 1.2, 4); lf.scale.set(2.2, 0.2, 0.5); lf.rotation.y = a; }
      }
      break;
    }
    case 'rice': { // 벼 (마을 들판의 논): 가는 잎 다발, 다 자라면 고개 숙인 금빛 이삭
      const h = grown ? 0.72 : 0.42 * s + 0.1, col = grown ? '#C9B45A' : '#6DBE5A';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, hh = h * (0.8 + (i % 3) * 0.1);
        const bl = cyl(g, 0.004, 0.012, hh, col, Math.cos(a) * (0.03 + hh * 0.12), hh / 2, Math.sin(a) * (0.03 + hh * 0.12), 3);
        bl.rotation.z = -Math.cos(a) * 0.28; bl.rotation.x = Math.sin(a) * 0.28;
      }
      if (grown) for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const pn = ball(g, 0.03, '#E6C86A', Math.cos(a) * 0.13, h * 0.86, Math.sin(a) * 0.13, 6);
        pn.scale.set(0.8, 2.4, 0.8); pn.rotation.z = -Math.cos(a) * 0.9; pn.rotation.x = Math.sin(a) * 0.9;
      }
      break;
    }
    default:
      leaf(0, 0.2, 0, 1.4, 0);
  }
  return { g, anim };
}

// 거둔 채소와 열매 하나 (나눔 수레, 먹을 때 손에 든 것). 바닥 가운데가 (0, 0, 0)
export function buildCrop(crop) {
  const g = new THREE.Group();
  const L = '#5DB760';
  if (crop === 'carrot') {
    const c = cyl(g, 0.055, 0.008, 0.24, '#F49A4C', 0, 0.12, 0, 8);
    c.rotation.z = Math.PI / 2;
    c.position.set(0.02, 0.055, 0);
    for (let i = 0; i < 3; i++) { const st = cyl(g, 0.008, 0.012, 0.13, L, -0.13, 0.08, (i - 1) * 0.025, 5); st.rotation.z = 1.2 + i * 0.12; }
  } else if (crop === 'tomato') {
    ball(g, 0.075, '#EF4A3E', 0, 0.07, 0, 12).scale.set(1, 0.85, 1);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const lf = ball(g, 0.025, L, Math.cos(a) * 0.025, 0.135, Math.sin(a) * 0.025, 6); lf.scale.set(1.4, 0.4, 0.6); lf.rotation.y = -a; }
  } else if (crop === 'cabbage') {
    ball(g, 0.11, '#C9EBA0', 0, 0.1, 0, 12).scale.set(1, 0.9, 1);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const lf = ball(g, 0.09, '#7CC456', Math.cos(a) * 0.06, 0.08, Math.sin(a) * 0.06, 8); lf.scale.set(1, 0.9, 0.5); lf.rotation.y = -a + Math.PI / 2; }
  } else if (crop === 'strawberry') {
    const b = ball(g, 0.05, '#E8394B', 0, 0.06, 0, 10);
    b.scale.set(1, 1.25, 1);
    ball(g, 0.026, L, 0, 0.12, 0, 6).scale.set(1.6, 0.45, 1.6);
  } else if (crop === 'potato') {
    ball(g, 0.07, '#C9A06E', 0, 0.055, 0, 10).scale.set(1.3, 0.8, 1);
    for (const [x, y, z] of [[0.04, 0.09, 0.03], [-0.05, 0.07, -0.03], [0.07, 0.05, -0.04]]) ball(g, 0.008, '#8E6A3E', x, y, z, 4);
  } else if (crop === 'corn') {
    const cob = cyl(g, 0.045, 0.038, 0.22, '#F6D55C', 0, 0.05, 0, 10); cob.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { const h = ball(g, 0.05, '#9BD971', -0.1, 0.05 + s * 0.02, s * 0.02, 6); h.scale.set(1.8, 0.6, 0.8); }
  } else if (crop === 'pumpkin' || crop === 'watermelon') {
    // 둥근 열매에 세로줄 (호박은 골, 수박은 진한 줄무늬)
    const pk = crop === 'pumpkin', body = pk ? '#F08A2C' : '#79C25E', line = pk ? '#D9701C' : '#2E6B34';
    const r = pk ? 0.12 : 0.13, sy = pk ? 0.72 : 0.82, sx = pk ? 1 : 1.18;
    ball(g, r, body, 0, r * sy, 0, 14).scale.set(sx, sy, 1);
    const n = pk ? 8 : 7, outer = new THREE.Group(); // 열매와 같게 늘린 틀 안에서 줄을 돌려 단다
    outer.scale.set(sx, sy, 1);
    outer.position.y = r * sy;
    for (let i = 0; i < n; i++) {
      const rib = new THREE.Group();
      ball(rib, r * 1.015, line, 0, 0, 0, 12).scale.set(pk ? 0.2 : 0.3, 1, 1);
      rib.rotation.y = (i / n) * Math.PI * 2;
      outer.add(rib);
    }
    g.add(outer);
    if (pk) { const st = cyl(g, 0.016, 0.022, 0.06, '#6B7A3A', 0, r * sy * 2 + 0.02, 0, 6); st.rotation.z = 0.3; }
  } else if (crop === 'rice') { // 쌀 한 봉지 (끈으로 묶은 자루)
    const b = ball(g, 0.09, '#F2EAD3', 0, 0.09, 0, 12);
    b.scale.set(1, 1.1, 0.9);
    cyl(g, 0.035, 0.05, 0.05, '#E3D6B4', 0, 0.2, 0, 8);
    ball(g, 0.04, '#FFFDF7', 0, 0.232, 0, 8).scale.set(1, 0.5, 1);
    cyl(g, 0.05, 0.05, 0.016, '#B5452F', 0, 0.178, 0, 10);
  } else if (crop === 'wheat') { // 밀 한 단 (묶은 밀대와 이삭)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, oy = 0.045 + Math.sin(a) * 0.025, oz = Math.cos(a) * 0.025;
      const st = cyl(g, 0.006, 0.006, 0.24, '#D9B45A', -0.03, oy, oz, 4); st.rotation.z = Math.PI / 2;
      const ear = ball(g, 0.022, '#E9C15A', 0.12, oy, oz * 1.6, 6); ear.scale.set(2.4, 0.75, 0.75);
    }
    cyl(g, 0.04, 0.04, 0.03, '#B5452F', -0.02, 0.045, 0, 10).rotation.z = Math.PI / 2;
  } else if (HARVEST[crop] && HARVEST[crop].kind === 'flower') {
    // 딴 꽃 한 송이: 눕힌 줄기 끝에 꽃
    const st = cyl(g, 0.008, 0.01, 0.26, '#4FA64A', -0.05, 0.03, 0, 5); st.rotation.z = Math.PI / 2;
    const k = crop === 'sunflower' ? 0.45 : crop === 'hydrangea' ? 0.6 : 0.9;
    const head = new THREE.Group();
    head.position.set(0.08, 0.05, 0);
    head.rotation.z = -Math.PI / 2.4;
    bloom(head, crop, '', 0, 0, 0, k);
    g.add(head);
  } else {
    ball(g, 0.06, '#E8394B', 0, 0.06, 0, 10);
  }
  return g;
}

// ---------- 작은 그림 (상점과 꾸미기 판) ----------
const thumbs = new Map();
let thumbR = null, thumbScene = null, thumbCam = null;
function ensureThumbR() {
  if (thumbR) return;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  thumbR = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
  thumbR.setPixelRatio(1);
  thumbR.setSize(128, 128, false);
  thumbScene = new THREE.Scene();
  thumbScene.add(new THREE.HemisphereLight('#ffffff', '#9CD07A', 1.9));
  const sun = new THREE.DirectionalLight('#FFF4E0', 1.6);
  sun.position.set(3, 6, 5);
  thumbScene.add(sun);
  thumbCam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
}
// 아무 3D 물건의 작은 그림 (애완동물 상점 칸 등). build()는 Group을 돌려준다. dir: 카메라가 보는 쪽
export function objThumb(key, build, dir = [0.15, 0.45, 1]) {
  if (thumbs.has(key)) return thumbs.get(key);
  const url = renderObj(build, dir);
  if (url) thumbs.set(key, url);
  return url;
}
// 한 번만 쓰는 그림 (탈것 꾸미기 미리 보기처럼 자주 바뀌는 것은 모아 두지 않는다). px: 그림 크기
export function renderObj(build, dir = [0.15, 0.45, 1], px = 128, pad = 0.03) {
  try {
    ensureThumbR();
    if (px !== 128) thumbR.setSize(px, px, false);
    const g = build();
    thumbScene.add(g);
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g);
    const ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
    const r = Math.max(size.x, size.y, size.z) * 0.5 + pad;
    const dist = r / Math.tan(THREE.MathUtils.degToRad(15));
    thumbCam.position.copy(ctr).addScaledVector(new THREE.Vector3(...dir).normalize(), dist);
    thumbCam.lookAt(ctr);
    thumbR.setClearColor(0x000000, 0);
    thumbR.render(thumbScene, thumbCam);
    const url = thumbR.domElement.toDataURL('image/png');
    thumbScene.remove(g);
    g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    if (px !== 128) thumbR.setSize(128, 128, false);
    return url;
  } catch (e) {
    if (thumbR && px !== 128) thumbR.setSize(128, 128, false);
    return '';
  }
}
// 내 주민이 꾸미기 물건을 입은 작은 그림 (상점 목록). view: 'head' 머리, 'hair' 머리 모양(비스듬히 옆에서, 어깨까지), 'body' 앞모습, 'back' 뒷모습
export function avatarThumb(data, view = 'body') {
  const key = view + JSON.stringify(data);
  if (thumbs.has(key)) return thumbs.get(key);
  try {
    ensureThumbR();
    const av = new Avatar(data);
    av.update(0, false);
    av.body.position.y = 0;
    av.root.rotation.y = view === 'back' ? Math.PI - 0.6 : view === 'hair' ? 0.95 : 0.3;
    thumbScene.add(av.root);
    if (view === 'head') { thumbCam.position.set(0, 1.85, 3.7); thumbCam.lookAt(0, 1.5, 0); }
    else if (view === 'hair') { thumbCam.position.set(0, 1.75, 4.6); thumbCam.lookAt(0, 1.3, 0); }
    else { thumbCam.position.set(0, 1.45, 5.4); thumbCam.lookAt(0, 0.95, 0); }
    thumbR.setClearColor(0x000000, 0);
    thumbR.render(thumbScene, thumbCam);
    const url = thumbR.domElement.toDataURL('image/png');
    thumbScene.remove(av.root);
    av.dispose();
    thumbs.set(key, url);
    return url;
  } catch (e) {
    return '';
  }
}

export function itemThumb(id) {
  if (thumbs.has(id)) return thumbs.get(id);
  try {
    ensureThumbR();
    const glowM = new THREE.MeshToonMaterial({ color: '#FFF2B3', gradientMap: toonGradient(), emissive: new THREE.Color('#FFD27A'), emissiveIntensity: 0.6 });
    const { g } = isSeed(id) ? buildPlant(id, 3, 'thumb') : buildItem(id, () => glowM);
    thumbScene.add(g);
    const bb = new THREE.Box3().setFromObject(g);
    const ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
    const r = Math.max(size.x, size.y, size.z) * 0.62 + 0.05;
    const dist = r / Math.tan(THREE.MathUtils.degToRad(15)) * 1.05;
    const dir = new THREE.Vector3(0.55, 0.62, 1).normalize();
    thumbCam.position.copy(ctr).addScaledVector(dir, dist);
    thumbCam.lookAt(ctr);
    thumbR.setClearColor(0x000000, 0);
    thumbR.render(thumbScene, thumbCam);
    const url = thumbR.domElement.toDataURL('image/png');
    thumbScene.remove(g);
    g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    thumbs.set(id, url);
    return url;
  } catch (e) {
    return '';
  }
}

function signTex(text, sub = '') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 144;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6B4429'; ctx.beginPath(); ctx.roundRect(0, 0, 512, 144, 34); ctx.fill();
  ctx.fillStyle = '#FFFDF7'; ctx.beginPath(); ctx.roundRect(9, 9, 494, 126, 28); ctx.fill();
  ctx.fillStyle = '#6B4429'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = sub ? 54 : 62;
  const F = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.font = `${size}px ${F}`;
  while (ctx.measureText(text).width > 450 && size > 28) { size -= 2; ctx.font = `${size}px ${F}`; }
  ctx.fillText(text, 256, sub ? 56 : 75);
  if (sub) { ctx.font = `30px ${F}`; ctx.globalAlpha = 0.8; ctx.fillText(sub, 256, 108); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- 내 집 ----------
// 잠자는 동물 머리 위에 떠오르는 'Z' (그림 하나를 함께 쓴다)
let zzTex = null;
function zzSprite() {
  if (!zzTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 44px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 7;
    g.strokeStyle = '#5A6FB0';
    g.strokeText('Z', 32, 34);
    g.fillStyle = '#FFFFFF';
    g.fillText('Z', 32, 34);
    zzTex = new THREE.CanvasTexture(c);
    zzTex.colorSpace = THREE.SRGBColorSpace;
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: zzTex, transparent: true, depthWrite: false }));
  sp.renderOrder = 5;
  return sp;
}

export class HomeSpace {
  constructor(v) {
    this.v = v;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#A6DDF6', 45, 110);
    this.root = new THREE.Group();
    this.root.position.set(HOME_O.x, 0, HOME_O.z);
    this.scene.add(this.root);
    this.baseObs = []; // 대문 기둥, 옷장
    this.houseObs = []; // 방 벽, 주방 조리대 (집을 넓히면 다시 만든다)
    this.itemObs = [];
    this.houseG = null;
    this.houseFades = [];
    this.housePicks = [];
    this.areaDoors = [];
    this.rooms = [];
    this.style = {};
    this.upLot = false; // 2층 짓기 팻말을 세울지 (내 집이고 2층 짓기가 열렸을 때)
    this.upOn = false; // 2층이 있는지 (enterHome이 서버 rooms의 'up'으로 정한다)
    this.upG = null; // 2층 방 (1층에 있을 때 감춘다)
    // 방 불 (2026-12-16): off 끈 방, lamp 끈 스탠드(물건 id), lv 바꾼 차례 (같은 집 친구와 맞출 때 더 나중 것을 따른다)
    this.lights = { off: new Set(), lamp: new Map(), lv: 0 }; // off: 끈 방, lamp: 누른 등(true 켬, false 끔. 없으면 밤에만 저절로), lv: 바꾼 차례
    this.lightParts = []; // 방마다 { id, nub, mat, pool }
    this.onLights = null; // 불 상태가 바뀌면 (내 집이면 기억해 둔다)
    this.upObs = []; // 2층 벽과 층계참 난간
    this.editFloor = null; // 꾸미기 중 보는 층 (0, 1. 꾸미지 않으면 null)
    this.kitchenSpot = null;
    this.fx = null;
    this.look = lookOf(null); // 집 모양 { s: 모양, c: 지붕 색 }
    this.lookAuto = null; // 지붕 색 '옷 색깔'일 때 쓸 주인 옷 색
    this.shell = null; // 마당에서 볼 때만 덮이는 지붕과 앞벽
    this.forceShell = false; // 집 모양 고르기 중에는 늘 덮는다
    this.items = new Map(); // id → { e, obj, anim, stage }
    this.layout = [];
    this.restWant = []; // 집에서 쉬는 동물 [{ item, name }] (주인이 데리고 다니지 않는 동물)
    this.restPets = []; // 애완동물 집에 놓인 쉬는 동물 { item, name, houseId, root, parts, pose, wake, ph }
    this.pickRoots = [];
    this.ghost = null;
    this.sel = null;
    this.t = 0;
    this.build();
    this.setPlan([], {});
  }

  // 마을 좌표 ↔ 집 안 좌표
  toLocal(p) { return { x: p.x - HOME_O.x, z: p.z - HOME_O.z }; }
  toWorld(x, z) { return new THREE.Vector3(x + HOME_O.x, 0, z + HOME_O.z); }

  build() {
    const R = this.root, v = this.v;
    // 바다와 모래
    const sea = new THREE.Mesh(new THREE.CircleGeometry(160, 48), toon('#5FC3E6'));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.15;
    R.add(sea);
    const sand = new THREE.Mesh(new THREE.BoxGeometry(ISLAND.x1 - ISLAND.x0 + 3, 0.6, ISLAND.z1 - ISLAND.z0 + 3), toon('#F3E2B4'));
    sand.position.set((ISLAND.x0 + ISLAND.x1) / 2, -1.05, (ISLAND.z0 + ISLAND.z1) / 2);
    sand.receiveShadow = true;
    R.add(sand);
    // 땅 (잔디, 돌길)
    const S = 2048, SX = ISLAND.x1 - ISLAND.x0, SZ = ISLAND.z1 - ISLAND.z0;
    const c = document.createElement('canvas');
    c.width = S; c.height = Math.round(S * SZ / SX);
    const ctx = c.getContext('2d');
    const u = S / SX;
    const px = (x) => (x - ISLAND.x0) * u, pz = (z) => (z - ISLAND.z0) * u;
    ctx.fillStyle = '#8DCC5F'; ctx.fillRect(0, 0, c.width, c.height);
    let sd = 7;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < Math.round(SX * 20); i++) {
      ctx.globalAlpha = 0.35; ctx.fillStyle = ['#97D468', '#83C457', '#9BD971'][i % 3];
      ctx.beginPath(); ctx.ellipse(rnd() * c.width, rnd() * c.height, 8 + rnd() * 26, 6 + rnd() * 16, rnd() * 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 돌길: 대문에서 방문까지
    ctx.fillStyle = '#EAD7A8';
    const step = (x, z, r = 0.42) => { ctx.beginPath(); ctx.ellipse(px(x), pz(z), r * u, r * 0.8 * u, rnd(), 0, 7); ctx.fill(); };
    for (let z = 9.6; z > -3.2; z -= 0.95) { step(-0.5 + Math.sin(z) * 0.12, z); step(0.45 + Math.cos(z) * 0.1, z - 0.45, 0.36); }
    for (let z = -3.4; z > -7.2; z -= 0.9) step(-0.5, z);
    for (let x = -1.7; x > HALL.door + 0.6; x -= 0.95) step(x, 2.2 + Math.sin(x) * 0.12); // 현관으로 (복도 앞)
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const shape = new THREE.Shape();
    const rr = 1.6, { x0, x1, z0, z1 } = ISLAND;
    shape.moveTo(x0 + rr, z0); shape.lineTo(x1 - rr, z0); shape.quadraticCurveTo(x1, z0, x1, z0 + rr);
    shape.lineTo(x1, z1 - rr); shape.quadraticCurveTo(x1, z1, x1 - rr, z1); shape.lineTo(x0 + rr, z1);
    shape.quadraticCurveTo(x0, z1, x0, z1 - rr); shape.lineTo(x0, z0 + rr); shape.quadraticCurveTo(x0, z0, x0 + rr, z0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.3, bevelSegments: 2 });
    // 그림 좌표: 모양의 (x, y=z)를 0~1로
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / SX, 1 - (pos.getY(i) - z0) / SZ);
    const top = new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() });
    const ground = new THREE.Mesh(geo, [top, toon('#B88A5C')]);
    // ExtrudeGeometry는 +z로 두께가 생긴다. x축으로 90도 돌리면 모양의 y가 z로, 두께가 아래(-y)로 간다 (윗면은 모서리 둥글림만큼 위)
    ground.rotation.x = Math.PI / 2;
    ground.position.y = -0.2;
    ground.receiveShadow = true;
    R.add(ground);
    this.ground = ground;

    // 방 바닥과 벽은 buildHouse가 지은 방 수에 맞춰 만든다
    // 문패
    this.signMat = new THREE.MeshToonMaterial({ map: signTex('우리 집'), gradientMap: toonGradient() });
    const sign = m(new THREE.BoxGeometry(1.6, 0.45, 0.06), [toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), this.signMat], -1.76, 2.75, -6.5);
    sign.rotation.y = Math.PI / 2;
    R.add(sign);

    // 옷장 (누르면 꾸미기)
    const cl = new THREE.Group();
    box(cl, 0.95, 2.0, 0.62, '#B07F4E', 0, 1.0, 0);
    box(cl, 0.42, 1.5, 0.03, '#BFE3F5', -0.22, 1.1, 0.32);
    box(cl, 0.42, 1.5, 0.03, '#C99862', 0.22, 1.1, 0.32);
    ball(cl, 0.04, '#F6D55C', 0.04, 1.1, 0.35, 6); ball(cl, 0.04, '#F6D55C', 0.4 - 0.4, 1.1, 0.35, 6);
    box(cl, 1.0, 0.1, 0.66, '#8B5E3C', 0, 2.03, 0);
    mergeColored(cl, VC);
    cl.position.set(-9.45, 0, -9.6);
    cl.userData.pick = { type: 'building', id: 'home-closet' };
    R.add(cl);
    this.pickRoots.push(cl);
    this.baseObs.push({ x: -9.45, z: -9.6, hw: 0.5, hd: 0.35 });

    // 밭 (나무 테두리와 흙 두둑)
    const gd = new THREE.Group();
    const gw = GARDEN.x1 - GARDEN.x0, gdp = GARDEN.z1 - GARDEN.z0, gx = (GARDEN.x0 + GARDEN.x1) / 2, gz = (GARDEN.z0 + GARDEN.z1) / 2;
    box(gd, gw + 0.2, 0.08, gdp + 0.2, '#8A6440', gx, 0.04, gz);
    for (let z = GARDEN.z0; z < GARDEN.z1; z++) box(gd, gw - 0.1, 0.12, 0.7, '#7A5233', gx, 0.1, z + 0.5);
    for (const [xx, zz, w, d] of [[gx, GARDEN.z0 - 0.12, gw + 0.4, 0.16], [gx, GARDEN.z1 + 0.12, gw + 0.4, 0.16], [GARDEN.x0 - 0.12, gz, 0.16, gdp + 0.4], [GARDEN.x1 + 0.12, gz, 0.16, gdp + 0.4]]) box(gd, w, 0.22, d, '#B07F4E', xx, 0.11, zz);
    gd.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    mergeColored(gd, VC);
    R.add(gd);
    const gs = m(new THREE.BoxGeometry(1.5, 0.42, 0.06), [toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), new THREE.MeshToonMaterial({ map: signTex('우리 밭'), gradientMap: toonGradient() }), toon('#6B4429')], gx, 0.65, GARDEN.z1 + 0.35);
    R.add(gs);
    box(R, 0.06, 0.5, 0.06, '#6B4429', gx, 0.25, GARDEN.z1 + 0.33);

    // 대문 (마을로 가는 길)
    const gt = new THREE.Group();
    for (const x of [-1.25, 1.25]) { box(gt, 0.22, 2.3, 0.22, '#B07F4E', x, 1.15, 0); ball(gt, 0.16, '#F6D55C', x, 2.4, 0, 10); }
    box(gt, 2.8, 0.18, 0.26, '#8B5E3C', 0, 2.2, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { box(gt, 0.1, 0.65, 0.1, '#FFFDF7', s * (1.65 + i * 0.45), 0.33, 0); }
    for (const s of [-1, 1]) box(gt, 1.5, 0.08, 0.06, '#FFFDF7', s * 2.3, 0.48, 0);
    mergeColored(gt, VC);
    const gsg = m(new THREE.BoxGeometry(2.2, 0.62, 0.06), [toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), new THREE.MeshToonMaterial({ map: signTex('마을로 가는 길', '눌러서 나가요'), gradientMap: toonGradient() }), toon('#6B4429')], 0, 2.62, 0.05);
    gt.add(gsg);
    gt.position.set(0, 0, 9.85);
    gt.userData.pick = { type: 'building', id: 'home-exit' };
    R.add(gt);
    this.pickRoots.push(gt);
    for (const x of [-1.25, 1.25]) this.baseObs.push({ x, z: 9.85, hw: 0.15, hd: 0.15 });
    // 둘레 덤불
    const hedge = new THREE.Group();
    for (let x = ISLAND.x0 + 0.8; x < ISLAND.x1 - 0.5; x += 1.1) {
      if (Math.abs(x) < 3.4) continue;
      ball(hedge, 0.55, '#5FAE4E', x, 0.35, ISLAND.z1 - 0.55, 10).scale.set(1, 0.8, 0.8);
    }
    for (let z = ISLAND.z0 + 0.8; z < ISLAND.z1 - 0.6; z += 1.1) for (const x of [ISLAND.x0 + 0.5, ISLAND.x1 - 0.5]) ball(hedge, 0.5, '#57A148', x, 0.32, z, 10).scale.set(0.8, 0.8, 1);
    for (let x = ISLAND.x0 + 0.8; x < ISLAND.x1 - 0.5; x += 1.1) ball(hedge, 0.5, '#57A148', x, 0.32, ISLAND.z0 + 0.5, 10).scale.set(1, 0.8, 0.8);
    mergeColored(hedge, VC);
    R.add(hedge);
    mergeStatic(R, { shallow: true });

    // 마을 문 목록에 대문과 옷장을 더한다 (가까이 가면 '나가기' 안내가 뜬다)
    v.doors.push({ id: 'home-exit', name: '마을로 가는 길', pos: this.toWorld(GATE.x, GATE.z), group: gt });
    v.doors.push({ id: 'home-closet', name: '옷장', pos: this.toWorld(CLOSET.x, CLOSET.z), group: cl });
    // 놓은 물건들
    this.itemRoot = new THREE.Group();
    R.add(this.itemRoot);
    this.itemRootUp = new THREE.Group(); // 2층에 놓은 물건 (2층 방과 함께 감춘다)
    R.add(this.itemRootUp);
  }

  setOwner(name) {
    const t = signTex(`${name || '우리'}의 집`);
    if (this.signMat.map) this.signMat.map.dispose();
    this.signMat.map = t;
    this.signMat.needsUpdate = true;
  }

  // ---------- 집 모양: 지은 방(rooms: 지은 차례)과 방마다 벽지·바닥(style) ----------
  setPlan(rooms, style) {
    setUp(this.upOn); // 2층 계단 자리를 비워 두려면 방 목록보다 먼저
    setRooms(rooms);
    this.rooms = builtRooms();
    this.style = style && typeof style === 'object' ? JSON.parse(JSON.stringify(style)) : {};
    this.buildHouse();
  }
  // 집 모양 바꾸기 (모양과 지붕 색). autoC: 지붕 색이 '옷 색깔'일 때 쓸 색
  setLook(look, autoC) {
    this.look = lookOf(look);
    if (autoC !== undefined) this.lookAuto = autoC;
    this.buildHouse();
  }
  clearHouse() {
    const v = this.v;
    if (!this.houseG) return;
    if (this.shell) { for (const mt of this.shell.mats) mt.dispose(); this.shell = null; }
    this.houseG.removeFromParent();
    this.houseG.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
    for (const f of this.houseFades) for (const mt of f.mats) mt.dispose();
    v.fadeables = v.fadeables.filter((f) => !this.houseFades.includes(f));
    this.pickRoots = this.pickRoots.filter((o) => !this.housePicks.includes(o));
    for (let i = v.doors.length - 1; i >= 0; i--) if (['home-build', 'home-cook', 'home-up', 'home-down'].includes(v.doors[i].id)) v.doors.splice(i, 1);
    this.houseG = null;
    this.houseFades = [];
    this.housePicks = [];
    this.houseObs = [];
    this.upObs = [];
    this.upG = null;
    this.areaDoors = [];
    this.kitchenSpot = null;
    for (const L of this.lightParts) { L.mat.dispose(); L.pool.material.dispose(); }
    this.lightParts = [];
  }
  buildHouse() {
    const v = this.v;
    this.clearHouse();
    const G = new THREE.Group();
    this.houseG = G;
    const hall = hallRect(this.rooms);
    const rects = [...spaces(), ...(hall ? [hall] : [])];
    this.rects = rects;
    const doors = doorList(this.rooms);
    const styleFor = (r) => (r.id === 'hall' ? HALL_STYLE : styleOf(this.style, r.id));
    const obs = (x, z, hw, hd) => this.houseObs.push({ x, z, hw, hd });
    const inRect = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
    const rectAt = (x, z) => rects.find((r) => inRect(r, x, z)) || null;
    // 벽 묶음: 합쳐서 그리고, 카메라와 나 사이에 오면 흐려진다
    const wallGroup = (grp, x, z, r) => {
      mergeColored(grp, VC);
      mergeStatic(grp);
      G.add(grp);
      this.houseFades.push(v.makeFadeable(grp, HOME_O.x + x, HOME_O.z + z, r));
    };
    // 바닥
    for (const r of rects) {
      const fl = m(new THREE.BoxGeometry(r.x1 - r.x0, 0.06, r.z1 - r.z0), floorMat(styleFor(r).f), (r.x0 + r.x1) / 2, 0.03, (r.z0 + r.z1) / 2);
      fl.castShadow = false;
      fl.userData.noMerge = true;
      G.add(fl);
    }
    // 벽 한 토막을 짓는다. vert: 세로 벽(x = line, z를 따라 a~b), 아니면 가로 벽(z = line, x를 따라 a~b)
    // faces: [{ off, th, mat(len) }] 줄에서 벗어난 거리(+는 x나 z가 큰 쪽)와 두께. door: 문 가운데 (문 폭 1.4, 높이 1.9)
    const run = (grp, vert, line, a, b, faces, { door = null, h = WH } = {}) => {
      const segs = (door == null ? [[a, b]] : [[a, door - 0.7], [door + 0.7, b]]).filter(([p, q]) => q - p > 0.04);
      const put = (p, q, y0, y1, f) => {
        const len = q - p, mid = (p + q) / 2, hh = y1 - y0;
        if (vert) box(grp, f.th, hh, len, f.mat(len), line + f.off, y0 + hh / 2, mid);
        else box(grp, len, hh, f.th, f.mat(len), mid, y0 + hh / 2, line + f.off);
      };
      for (const f of faces) {
        for (const [p, q] of segs) put(p, q, 0, h, f);
        if (door != null && h > 1.95) put(door - 0.7, door + 0.7, 1.9, h, f); // 문 위
      }
      const lo = Math.min(...faces.map((f) => f.off - f.th / 2)), hi = Math.max(...faces.map((f) => f.off + f.th / 2));
      for (const [p, q] of segs) {
        const c = (lo + hi) / 2, t = (hi - lo) / 2;
        if (vert) obs(line + c, (p + q) / 2, t, (q - p) / 2); else obs((p + q) / 2, line + c, (q - p) / 2, t);
      }
      return { lo, hi };
    };
    const done = new Set();
    const front = new THREE.Group(); // 앞벽(낮은 벽)은 흐리지 않고 한데 합친다
    for (const r of rects) {
      const st = styleFor(r);
      for (const side of ['n', 's', 'w', 'e']) {
        const vert = side === 'w' || side === 'e';
        const out = side === 'e' || side === 's' ? 1 : -1;
        const line = side === 'n' ? r.z0 : side === 's' ? r.z1 : side === 'w' ? r.x0 : r.x1;
        const [A, B] = vert ? [r.z0, r.z1] : [r.x0, r.x1];
        // 이 변을 1칸씩 따라가며 바깥 이웃(지은 방이나 복도)을 찾아 같은 이웃끼리 묶는다
        const pieces = [];
        for (let t = A; t < B - 1e-6; t += 1) {
          const nb = vert ? rectAt(line + out * 0.5, t + 0.5) : rectAt(t + 0.5, line + out * 0.5);
          const last = pieces[pieces.length - 1];
          if (last && last.nb === nb) last.b = t + 1; else pieces.push({ a: t, b: t + 1, nb });
        }
        for (const pc of pieces) {
          const key = `${vert ? 'x' : 'z'}|${line}|${pc.a}|${pc.b}`;
          if (done.has(key)) continue;
          done.add(key);
          const door = doors.find((d) => d.wall === (vert ? 'x' : 'z') && d.w === line && d.c > pc.a && d.c < pc.b
            && [d.a, d.b].includes(r.id) && [d.a, d.b].includes(pc.nb ? pc.nb.id : 'yard'));
          const c = door ? door.c : null;
          const mid = (pc.a + pc.b) / 2, len = pc.b - pc.a;
          const cx = vert ? line : mid, cz = vert ? mid : line;
          if (pc.nb) {
            // 방과 방(복도) 사이 벽: 양쪽 면이 저마다 벽지
            const lowR = out < 0 ? pc.nb : r, highR = out < 0 ? r : pc.nb, sl = styleFor(lowR), sh = styleFor(highR);
            const grp = new THREE.Group();
            run(grp, vert, line, pc.a, pc.b, [{ off: -0.05, th: 0.1, mat: (l) => wallMat(sl.w, l) }, { off: 0.05, th: 0.1, mat: (l) => wallMat(sh.w, l) }], { door: c });
            if (vert) box(grp, 0.26, 0.12, len + 0.2, TRIM, line, WH, mid); else box(grp, len + 0.2, 0.12, 0.26, TRIM, mid, WH, line);
            if (c != null) { if (vert) box(grp, 0.28, 0.12, 1.5, '#8B5E3C', line, 1.88, c); else box(grp, 1.5, 0.12, 0.28, '#8B5E3C', c, 1.88, line); }
            if (r.id === 'kitchen' && side === 'n') this.kitchenTiles(grp, r, line + 0.1);
            if (pc.nb.id === 'kitchen' && side === 's') this.kitchenTiles(grp, pc.nb, line + 0.1);
            wallGroup(grp, cx, cz, len / 2 + 0.2);
            continue;
          }
          // 바깥 벽: 끝에서 벽이 꺾이는 바깥 모서리면 벽 두께만큼 늘려 귀퉁이를 막는다 (같은 줄로 이어지는 벽과는 겹치지 않게)
          const endOut = (t) => (vert ? !rectAt(line + out * 0.1, t) && !rectAt(line - out * 0.1, t) : !rectAt(t, line + out * 0.1) && !rectAt(t, line - out * 0.1));
          // 귀퉁이는 뒤벽이 덮고, 앞쪽 귀퉁이는 옆벽이 덮는다 (두 벽이 겹치면 면이 깜박인다)
          const a = pc.a - (side === 'n' && endOut(pc.a - 0.1) ? 0.2 : 0);
          const b = pc.b + (side !== 's' && endOut(pc.b + 0.1) ? 0.2 : 0);
          if (side === 's') {
            // 앞벽: 낮게 해서 안이 보이게 (현관은 문틀과 발판, 마당 돌길)
            const fc = wallSolid(st.w);
            run(front, vert, line, a, b, [{ off: 0.1, th: 0.2, mat: () => fc }], { door: c, h: 0.55 });
            const segs = c == null ? [[a, b]] : [[a, c - 0.7], [c + 0.7, b]];
            for (const [p, q] of segs) {
              if (q - p < 0.05) continue;
              box(front, q - p, 0.08, 0.28, TRIM, (p + q) / 2, 0.58, line + 0.1);
              for (let x = p + 0.6, k2 = 0; x < q - 0.3; x += 1.15, k2++) ball(front, 0.12, ['#EF6461', '#F6D55C', '#F6A2C4'][(k2 + Math.round(x)) % 3], x, 0.7, line + 0.14, 8);
            }
            if (c != null) {
              for (const x of [c - 0.78, c + 0.78]) box(front, 0.16, 0.9, 0.28, TRIM, x, 0.45, line + 0.1);
              box(front, 1.3, 0.02, 0.62, '#C9733F', c, 0.012, line + 0.58); // 문 앞 발판
              for (let z = line + 1.1, k2 = 0; z < 2.6; z += 0.9, k2++) cyl(front, 0.36, 0.36, 0.03, '#EAD7A8', c + (k2 % 2 ? 0.25 : -0.2), 0.015, z, 12);
            }
            continue;
          }
          // 뒤벽과 옆벽: 안쪽은 벽지, 바깥 면은 집 모양. 창문
          const grp = new THREE.Group();
          run(grp, vert, line, a, b, [{ off: out * 0.1, th: 0.2, mat: (l) => wallMat(st.w, l) }, { off: out * 0.22, th: 0.04, mat: (l) => wallSkin(this.look.s, l, WH) }], { door: c });
          if (vert) box(grp, 0.26, 0.12, b - a, TRIM, line + out * 0.1, WH, (a + b) / 2); else box(grp, b - a, 0.12, 0.26, TRIM, (a + b) / 2, WH, line + out * 0.1);
          if (c != null) { if (vert) box(grp, 0.28, 0.12, 1.5, '#8B5E3C', line + out * 0.1, WH - 0.52, c); else box(grp, 1.5, 0.12, 0.28, '#8B5E3C', c, WH - 0.52, line + out * 0.1); }
          const wins = r.id === 'hall' || c != null ? [] : r.id === 'kitchen' && side === 'n' ? [r.x0 + 7] : len >= 8 ? [pc.a + len * 0.25, pc.a + len * 0.75] : len >= 3 ? [mid] : [];
          const gz = line - out * 0.02; // 창은 안쪽 면에 붙인다
          for (const x of wins) {
            if (vert) {
              box(grp, 0.05, 0.9, 1.2, '#BFE3F5', gz, 1.45, x);
              box(grp, 0.1, 0.08, 1.32, '#FFFDF7', line - out * 0.03, 0.98, x); box(grp, 0.08, 0.9, 0.06, '#FFFDF7', line - out * 0.04, 1.45, x);
            } else {
              box(grp, 1.2, 0.9, 0.05, '#BFE3F5', x, 1.45, gz);
              box(grp, 1.32, 0.08, 0.1, '#FFFDF7', x, 0.98, line - out * 0.03); box(grp, 0.06, 0.9, 0.08, '#FFFDF7', x, 1.45, line - out * 0.04);
            }
          }
          if (r.id === 'kitchen' && side === 'n') this.kitchenTiles(grp, r, line);
          wallGroup(grp, cx, cz, len / 2 + 0.2);
        }
      }
    }
    front.traverse((o) => { if (o.isMesh && o.position.y < 0.05) o.castShadow = false; });
    mergeColored(front, VC);
    G.add(front);
    // 주방 조리대와 화덕 (요리 놀이 자리)
    const ks = rects.find((r) => r.id === 'kitchen');
    if (ks) this.buildKitchen(G, ks, obs);
    // 공사 터: 아직 짓지 않은 자리 (복도도 아직 없으면 복도 자리까지)
    if (this.lotOn !== false && this.rooms.length < BUILD_IDS.length) this.buildLot(G);
    if (this.lotOn !== false && this.upLot && !this.upOn) this.buildUpSign(G);
    this.areaDoors = doors.map((d) => ({ a: d.a, b: d.b, pa: d.pa, pb: d.pb }));
    for (const r of rects) this.addLight(G, r, 0, doors, rects); // 방마다 벽 스위치와 벽등
    { const room = rects.find((r) => r.id === 'room'); if (room) this.addPhotoFrame(G, room, rects); } // 네컷 사진 액자 (2026-12-16)
    if (this.upOn) this.buildUp(G);
    this.buildShellFor(G, rects, doors);
    this.root.add(G);
  }
  // ---------- 2층 (2026-12-15) ----------
  // 내 방 위 2층 방(바닥판, 벽, 창, 낮은 앞벽)과 집 동쪽 바깥 나무 계단, 층계참. 2층 방은 upG에 두고 1층 방 안에 있을 때 감춘다.
  // 계단과 층계참은 늘 보인다. 1층에서는 계단 자리가 막히고, 2층에서는 2층 벽과 층계참 난간에 막힌다
  buildUp(G) {
    const v = this.v, st = styleOf(this.style, 'up'), U = UP, Y = UP_Y;
    const up = new THREE.Group();
    this.upG = up;
    // 바닥판: 1층 벽 위에 얹는다 (옆은 집 바깥 면, 위는 바닥재)
    const sk = wallSkin(this.look.s, U.x1 - U.x0 + 0.44, 0.3);
    box(up, U.x1 - U.x0 + 0.62, 0.28, U.z1 - U.z0 + 0.62, sk, (U.x0 + U.x1) / 2, Y - 0.14, (U.z0 + U.z1) / 2);
    const fl = m(new THREE.BoxGeometry(U.x1 - U.x0, 0.06, U.z1 - U.z0), floorMat(st.f), (U.x0 + U.x1) / 2, Y + 0.03, (U.z0 + U.z1) / 2);
    fl.castShadow = false;
    fl.userData.noMerge = true;
    up.add(fl);
    const uo = (x, z, hw, hd) => this.upObs.push({ x, z, hw, hd });
    // 벽: 뒤(북), 서, 동(층계참 문) 은 벽 높이, 앞(남)은 낮게 (안이 보이게)
    const walls = new THREE.Group();
    const wallSeg = (vert, line, a, b, out, h) => {
      const len = b - a, mid = (a + b) / 2;
      if (len < 0.05) return;
      if (vert) { box(walls, 0.2, h, len, wallMat(st.w, len), line + out * 0.1, Y + h / 2, mid); box(walls, 0.04, h, len, wallSkin(this.look.s, len, h), line + out * 0.22, Y + h / 2, mid); }
      else { box(walls, len, h, 0.2, wallMat(st.w, len), mid, Y + h / 2, line + out * 0.1); box(walls, len, h, 0.04, wallSkin(this.look.s, len, h), mid, Y + h / 2, line + out * 0.22); }
      box(walls, vert ? 0.26 : len + 0.2, 0.12, vert ? len + 0.2 : 0.26, TRIM, vert ? line + out * 0.1 : mid, Y + h, vert ? mid : line + out * 0.1);
    };
    wallSeg(false, U.z0, U.x0 - 0.2, U.x1 + 0.2, -1, WH); uo((U.x0 + U.x1) / 2, U.z0 - 0.1, (U.x1 - U.x0) / 2 + 0.2, 0.12);
    wallSeg(true, U.x0, U.z0, U.z1, -1, WH); uo(U.x0 - 0.1, (U.z0 + U.z1) / 2, 0.12, (U.z1 - U.z0) / 2);
    const dc = UP_DOOR.c;
    wallSeg(true, U.x1, U.z0, dc - 0.7, 1, WH); uo(U.x1 + 0.1, (U.z0 + dc - 0.7) / 2, 0.12, (dc - 0.7 - U.z0) / 2);
    wallSeg(true, U.x1, dc + 0.7, U.z1, 1, WH); uo(U.x1 + 0.1, (dc + 0.7 + U.z1) / 2, 0.12, (U.z1 - dc - 0.7) / 2);
    box(walls, 0.2, WH - 1.9, 1.4, wallMat(st.w, 1.4), U.x1 + 0.1, Y + 1.9 + (WH - 1.9) / 2, dc); // 문 위
    box(walls, 0.28, 0.12, 1.5, '#8B5E3C', U.x1 + 0.1, Y + 1.88, dc);
    // 창 (뒤 벽 둘, 서쪽 벽 하나)
    for (const x of [U.x0 + 2, U.x1 - 2]) { box(walls, 1.2, 0.9, 0.05, '#BFE3F5', x, Y + 1.45, U.z0 + 0.02); box(walls, 1.32, 0.08, 0.1, '#FFFDF7', x, Y + 0.98, U.z0 + 0.03); }
    box(walls, 0.05, 0.9, 1.2, '#BFE3F5', U.x0 + 0.02, Y + 1.45, (U.z0 + U.z1) / 2);
    // 앞벽 (낮게): 1층 앞벽처럼 난간 꽃
    const fc = wallSolid(st.w);
    box(walls, U.x1 - U.x0 + 0.2, 0.55, 0.2, fc, (U.x0 + U.x1) / 2, Y + 0.275, U.z1 + 0.1);
    box(walls, U.x1 - U.x0 + 0.2, 0.08, 0.28, TRIM, (U.x0 + U.x1) / 2, Y + 0.58, U.z1 + 0.1);
    for (let x = U.x0 + 0.6, k = 0; x < U.x1 - 0.3; x += 1.15, k++) ball(walls, 0.12, ['#EF6461', '#F6D55C', '#F6A2C4'][k % 3], x, Y + 0.7, U.z1 + 0.14, 8);
    uo((U.x0 + U.x1) / 2, U.z1 + 0.1, (U.x1 - U.x0) / 2 + 0.1, 0.12);
    mergeColored(walls, VC);
    mergeStatic(walls);
    up.add(walls);
    this.houseFades.push(v.makeFadeable(walls, HOME_O.x + (U.x0 + U.x1) / 2, HOME_O.z + U.z0, 4.2));
    G.add(up);
    this.addLight(up, { id: 'up', ...UP }, Y, [], []);
    // 바깥 계단: 남쪽(땅)에서 북쪽(층계참)으로 오른다. 디딤판 열둘, 양옆 옆판과 난간
    const S = STAIR, sg = new THREE.Group();
    const n = 12, L = S.z1 - S.z0, wood = '#B07F4E', dark = '#7A5233';
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, z = S.z1 - k * L, y = k * Y;
      box(sg, S.x1 - S.x0 - 0.1, 0.07, L / n + 0.04, i % 2 ? '#C99862' : wood, (S.x0 + S.x1) / 2, y, z);
    }
    const ang = Math.atan2(Y, L), len = Math.hypot(Y, L);
    for (const x of [S.x0 + 0.04, S.x1 - 0.04]) {
      const side = box(sg, 0.08, 0.26, len, dark, x, Y / 2 - 0.1, (S.z0 + S.z1) / 2); side.rotation.x = ang;
      const rail = box(sg, 0.07, 0.07, len, wood, x, Y / 2 + 0.85, (S.z0 + S.z1) / 2); rail.rotation.x = ang;
      for (let i = 1; i < 4; i++) { const k = i / 4; box(sg, 0.06, 0.9, 0.06, dark, x, k * Y + 0.42, S.z1 - k * L); }
    }
    // 층계참: 2층 문 앞 마루, 둘레 난간, 기둥
    const Lg = LANDING;
    box(sg, Lg.x1 - Lg.x0, 0.12, Lg.z1 - Lg.z0, '#C99862', (Lg.x0 + Lg.x1) / 2, Y - 0.04, (Lg.z0 + Lg.z1) / 2);
    for (const [x, z] of [[Lg.x1 - 0.06, Lg.z0 + 0.06], [Lg.x1 - 0.06, Lg.z1 - 0.06], [Lg.x0 + 0.5, Lg.z0 + 0.06]]) box(sg, 0.14, Y, 0.14, dark, x, Y / 2, z);
    box(sg, 0.07, 0.07, Lg.z1 - Lg.z0, wood, Lg.x1 - 0.04, Y + 0.9, (Lg.z0 + Lg.z1) / 2); // 동쪽 난간 (계단 쪽은 계단 난간이 잇는다)
    box(sg, Lg.x1 - Lg.x0, 0.07, 0.07, wood, (Lg.x0 + Lg.x1) / 2, Y + 0.9, Lg.z0 + 0.04); // 북쪽 난간
    for (let i = 0; i < 4; i++) box(sg, 0.06, 0.9, 0.06, dark, Lg.x0 + 0.4 + i * 0.75, Y + 0.45, Lg.z0 + 0.04);
    mergeColored(sg, VC);
    mergeStatic(sg);
    sg.userData.pick = { type: 'stairs' };
    G.add(sg);
    this.pickRoots.push(sg);
    this.housePicks.push(sg);
    // 계단 앞 알림 (아래에서는 올라가기, 층계참에서는 내려가기). floor: 그 층에 있을 때만
    v.doors.push({ id: 'home-up', name: '2층 계단', pos: this.toWorld(STAIR_BOTTOM.x, STAIR_BOTTOM.z), group: sg, floor: 0 });
    v.doors.push({ id: 'home-down', name: '1층으로 가는 계단', pos: this.toWorld(STAIR_TOP.x, STAIR_TOP.z), group: sg, floor: 1 });
    // 막는 곳: 1층에서는 계단 아래 (층계참 아래 1층 마당은 지나간다), 2층에서는 층계참 난간
    this.houseObs.push({ x: (S.x0 + S.x1) / 2, z: (S.z0 + S.z1 + 1.2) / 2, hw: (S.x1 - S.x0) / 2 + 0.05, hd: (S.z1 - S.z0 - 1.2) / 2 + 0.05 });
    uo(Lg.x1 + 0.05, (Lg.z0 + Lg.z1) / 2 - 0.4, 0.08, (Lg.z1 - Lg.z0) / 2 - 0.4);
    uo((Lg.x0 + Lg.x1) / 2, Lg.z0 - 0.05, (Lg.x1 - Lg.x0) / 2, 0.08);
  }
  // 2층 방이나 층계참 위인지 (집 안 좌표)
  onUp(x, z, m = 0) {
    const U = UP, L = LANDING;
    return (x >= U.x0 - m && x <= U.x1 + m && z >= U.z0 - m && z <= U.z1 + m) || (x >= L.x0 - m && x <= L.x1 + m && z >= L.z0 - m && z <= L.z1 + m);
  }
  // 2층을 보이게 할지: 2층에 있거나, 2층을 꾸미거나, 마당에서 집을 볼 때(지붕이 덮인다). 1층 방 안이면 감춘다
  upWant() {
    if (!this.upOn) return false;
    if (this.editFloor != null) return this.editFloor === 1;
    const v = this.v;
    if (!v.atHome) return true;
    if ((v.homeFloor || 0) === 1 || v.stairing) return true;
    return this.shellWant() === 1;
  }
  // 주방 조리대 뒤 벽의 타일과 걸이 (face: 주방 쪽 벽 면의 z)
  // ---------- 방 불 (2026-12-16) ----------
  // 방마다 뒤(북쪽) 벽 가운데 위에 벽등, 그 아래 스위치, 바닥에 번지는 빛. 다른 방이 뒤에 붙은 벽은 벽 두께만큼 띄운다.
  // 밝기는 world가 내가 선 방의 불(켬·끔, 켠 스탠드)과 시간(밤일수록 크게)에 따라 정한다 (homeLightTarget)
  addLight(parent, r, y0, doors, rects) {
    const id = r.id, cx = (r.x0 + r.x1) / 2;
    // 벽등: 문 위를 피해 뒤 벽 가운데 위 (주방은 타일 옆). 스위치는 그 바로 아래 (아이 손 높이)
    let lx = id === 'kitchen' ? r.x0 + 5.6 : cx;
    if (doors.some((d) => d.wall === 'z' && Math.abs(d.w - r.z0) < 0.01 && Math.abs(d.c - lx) < 1.1)) lx -= 2.4; // 내 방 뒤 화장실 문
    const sx = lx;
    const shared = y0 === 0 && rects.some((q) => q !== r && sx > q.x0 && sx < q.x1 && Math.abs(q.z1 - r.z0) < 0.01);
    const face = r.z0 + (shared ? 0.1 : 0) + 0.02;
    const g = new THREE.Group();
    // 스위치: 흰 판과 손잡이 (켜면 위, 끄면 아래)
    box(g, 0.36, 0.48, 0.03, '#FFFDF7', sx, y0 + 1.35, face);
    box(g, 0.42, 0.54, 0.02, '#C9B79A', sx, y0 + 1.35, face - 0.006);
    const nub = box(g, 0.14, 0.17, 0.06, '#F6A24C', sx, y0 + 1.43, face + 0.035);
    g.userData.pick = { type: 'lightsw', sp: id };
    parent.add(g);
    this.pickRoots.push(g);
    this.housePicks.push(g);
    const lamp = new THREE.Group();
    box(lamp, 0.34, 0.12, 0.08, '#C99862', lx, y0 + 2.12, face + 0.02);
    const mat = new THREE.MeshToonMaterial({ color: '#FFF4D6', gradientMap: toonGradient(), emissive: new THREE.Color('#FFD27A'), emissiveIntensity: 0 });
    const bulb = m(new THREE.SphereGeometry(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat, lx, y0 + 2.06, face + 0.12);
    bulb.rotation.x = Math.PI; // 아래로 향한 반구 갓
    bulb.castShadow = false;
    lamp.add(bulb);
    parent.add(lamp);
    // 바닥 빛: 방 크기만큼 (밤에 불을 켜면 보인다)
    const w = r.x1 - r.x0, d = r.z1 - r.z0;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.95, d * 0.95), new THREE.MeshBasicMaterial({ map: lightPoolTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(cx, y0 + 0.075, (r.z0 + r.z1) / 2 - d * 0.05);
    pool.renderOrder = 2;
    pool.userData.noPick = true;
    parent.add(pool);
    this.lightParts.push({ id, nub, mat, pool, ny: y0 + 1.43 });
    this.drawSwitch(this.lightParts[this.lightParts.length - 1]);
  }
  // ---------- 네컷 사진 액자 (2026-12-16) ----------
  // 내 방 뒤 벽 동쪽 끝(화장실 문과 벽등 사이를 피해)에 세로로 긴 액자. 사진관 사진첩에서 고른 사진이 걸린다 (setFramePhoto)
  addPhotoFrame(G, r, rects) {
    const x = r.x1 - 1.45, shared = rects.some((q) => q !== r && x > q.x0 && x < q.x1 && Math.abs(q.z1 - r.z0) < 0.01);
    const z = r.z0 + (shared ? 0.1 : 0) + 0.03, y = 1.36, pw = 0.42, ph = pw * (1100 / 355);
    const g = new THREE.Group();
    box(g, pw + 0.14, ph + 0.14, 0.04, '#B9875A', x, y, z);
    box(g, pw + 0.06, ph + 0.06, 0.02, '#FFFDF7', x, y, z + 0.025);
    if (!this.frameEmpty) {
      const c = document.createElement('canvas');
      c.width = 96; c.height = 296;
      const k = c.getContext('2d');
      k.fillStyle = '#FFF6EC'; k.fillRect(0, 0, 96, 296);
      k.fillStyle = '#F2E3D3';
      for (let i = 0; i < 4; i++) k.fillRect(6, 6 + i * 66, 84, 60);
      this.frameEmpty = new THREE.CanvasTexture(c);
      this.frameEmpty.colorSpace = THREE.SRGBColorSpace;
    }
    const mat = new THREE.MeshBasicMaterial({ map: this.frameTex || this.frameEmpty });
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
    pic.position.set(x, y, z + 0.04);
    g.add(pic);
    G.add(g);
    this.frameMat = mat;
  }
  // b64: 사진 JPEG (없으면 빈 액자)
  setFramePhoto(b64) {
    const key = b64 ? b64.length + ':' + b64.slice(-24) : '';
    if (this.frameKey === key) return;
    this.frameKey = key;
    const put = (t) => {
      if (this.frameTex && this.frameTex !== t) this.frameTex.dispose();
      this.frameTex = t;
      if (this.frameMat) { this.frameMat.map = t || this.frameEmpty; this.frameMat.needsUpdate = true; }
    };
    if (!b64) { put(null); return; }
    const img = new Image();
    img.onload = () => {
      if (this.frameKey !== key) return;
      const t = new THREE.Texture(img);
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      put(t);
    };
    img.src = `data:image/jpeg;base64,${b64}`;
  }
  lightOn(id) { return !this.lights.off.has(id); }
  // 등이 지금 빛나는지: 누른 적이 없으면 예전처럼 밤에만 저절로 빛난다
  lampOn(itemId) { const st = this.lights.lamp.get(itemId); return st === undefined ? (this.v.glowLevel || 0) > 0.3 : st; }
  paintLamp(it) {
    const a = it.anim, st = this.lights.lamp.get(it.e.id);
    if (a && a.lamp && a.lampAuto) a.lamp.material = st === undefined ? a.lampAuto : lampMat(st);
  }
  drawSwitch(L) { const on = this.lightOn(L.id); L.nub.position.y = L.ny + (on ? 0 : -0.16); L.nub.material = on ? SW_ON : SW_OFF; }
  // 스위치 누르기: 켜고 끈다. 바꾼 차례(lv)를 하나 올린다
  toggleLight(id) {
    const L = this.lights;
    if (L.off.has(id)) L.off.delete(id); else L.off.add(id);
    L.lv++;
    for (const P of this.lightParts) if (P.id === id) this.drawSwitch(P);
    if (this.onLights) this.onLights(this.lightState());
    return this.lightOn(id);
  }
  // 등 누르기: 지금 빛나 보이면 끄고, 아니면 켠다 (누른 뒤로는 낮밤과 상관없이 그대로)
  toggleLamp(itemId) {
    const L = this.lights, on = !this.lampOn(itemId);
    L.lamp.set(itemId, on);
    L.lv++;
    const it = this.items.get(itemId);
    if (it) this.paintLamp(it);
    if (this.onLights) this.onLights(this.lightState());
    return on;
  }
  // 주고받는 모양: lo 끈 방 비트(LIGHT_IDS 차례), lp 끈 등 id, ln 켠 등 id (둘 다 없는 등은 밤에만 저절로), lv 바꾼 차례
  lightState() {
    let lo = 0;
    LIGHT_IDS.forEach((id, i) => { if (this.lights.off.has(id)) lo |= 1 << i; });
    const lp = [], ln = [];
    for (const [id, on] of this.lights.lamp) (on ? ln : lp).push(id);
    return { lo, lp: lp.sort(), ln: ln.sort(), lv: this.lights.lv };
  }
  lightKey(lo, lp, ln) { return `${lo}|${(lp || []).join(',')}|${(ln || []).join(',')}`; }
  // 친구가 알려 준 불 상태: 더 나중 차례면 따르고, 같은 차례에 서로 다르면 모두가 같은 쪽을 고르도록 글자 차례로 정한다
  mergeLights(p) {
    if (!p || !Number.isFinite(p.lv)) return false;
    const me = this.lightState(), lp = Array.isArray(p.lp) ? [...p.lp].sort() : [], ln = Array.isArray(p.ln) ? [...p.ln].sort() : [];
    const theirs = this.lightKey(p.lo | 0, lp, ln), mine = this.lightKey(me.lo, me.lp, me.ln);
    if (!(p.lv > me.lv || (p.lv === me.lv && theirs !== mine && theirs > mine))) return false;
    this.setLightState({ lo: p.lo | 0, lp, ln, lv: p.lv });
    if (this.onLights) this.onLights(this.lightState());
    return true;
  }
  setLightState(st) {
    const L = this.lights, ok = (a) => (st && Array.isArray(a) ? a : []).filter((x) => typeof x === 'string');
    L.off = new Set(LIGHT_IDS.filter((id, i) => (st && st.lo) & (1 << i)));
    L.lamp = new Map([...ok(st && st.lp).map((id) => [id, false]), ...ok(st && st.ln).map((id) => [id, true])]);
    L.lv = st && Number.isFinite(st.lv) ? st.lv : 0;
    for (const P of this.lightParts) this.drawSwitch(P);
    for (const it of this.items.values()) this.paintLamp(it);
  }
  // 스위치 앞에 서는 곳 (스위치에서 방 안쪽으로 0.7)
  switchStand(id) {
    const P = this.lightParts.find((x) => x.id === id);
    if (!P) return null;
    const wp = P.nub.getWorldPosition(new THREE.Vector3());
    const pos = new THREE.Vector3(wp.x, id === 'up' ? UP_Y : 0, wp.z + 0.75);
    return { pos, face: new THREE.Vector3(wp.x, pos.y, wp.z) };
  }
  // 이 자리(세계 좌표)가 있는 방의 불: { id, on, lamps(켠 스탠드 수) }. 마당이면 null
  lightAt(p) {
    const r = this.roomAt(p);
    if (!r || !LIGHT_IDS.includes(r.id)) return null;
    let lamps = 0;
    for (const it of this.items.values()) {
      if (!it.anim || !it.anim.lamp || !this.lampOn(it.e.id)) continue;
      const c = centerOf(it.e);
      if ((it.e.f === 1) !== (r.id === 'up')) continue;
      if (c.x >= r.x0 - HOME_O.x && c.x <= r.x1 - HOME_O.x && c.z >= r.z0 - HOME_O.z && c.z <= r.z1 - HOME_O.z) lamps++;
    }
    return { id: r.id, on: this.lightOn(r.id), lamps };
  }
  // 벽등, 바닥 빛, 스탠드·정원등 둘레 빛: 켠 것만 빛난다. glow: 마을 밤빛, night: 밤 정도 (0 낮 ~ 1 밤). 등 전구 재료는 paintLamp가 바꾼다
  tickLights(glow, night) {
    for (const P of this.lightParts) {
      const on = this.lightOn(P.id);
      P.mat.emissiveIntensity = on ? Math.max(0.35, glow) : 0;
      P.pool.material.opacity = on ? 0.42 * night : 0;
      P.pool.visible = P.pool.material.opacity > 0.01;
    }
    for (const it of this.items.values()) {
      if (!it.anim || !it.anim.lamp) continue;
      const on = this.lampOn(it.e.id);
      (it.anim.lampFx || []).forEach((q, i) => { q.material.opacity = on ? (i ? 0.75 : 0.55) * Math.max(night, 0.15) : 0; q.visible = q.material.opacity > 0.01; });
    }
  }
  kitchenTiles(grp, s, face) {
    const kx = cookAt(s).x + 0.3;
    box(grp, 3.9, 0.95, 0.03, '#FFFDF7', kx, 1.45, face + 0.015);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) if ((r + k) % 2) box(grp, 0.28, 0.21, 0.02, '#BFDDEB', kx - 1.8 + k * 0.3, 1.08 + r * 0.24, face + 0.03);
    box(grp, 1.8, 0.05, 0.05, '#B7C3CB', kx - 0.6, 2.05, face + 0.05);
    for (let k = 0; k < 4; k++) { box(grp, 0.03, 0.32, 0.03, '#8A8F98', kx - 1.25 + k * 0.42, 1.86, face + 0.07); cyl(grp, 0.07, 0.07, 0.03, '#8A8F98', kx - 1.25 + k * 0.42, 1.7, face + 0.07, 10).rotation.x = Math.PI / 2; }
  }
  // 지붕과 앞벽 (집 모양). 마당에 있을 때만 덮이고, 방에 들어가거나 꾸미기를 하면 걷힌다
  buildShellFor(G, rects, doors) {
    // 복도는 앞줄과 뒷줄 토막으로 나눠서 (지붕이 방 줄마다 이어지게)
    const parts = rects.flatMap((r) => (r.id === 'hall' && r.z0 < HALL.mid && r.z1 > HALL.mid ? [{ ...r, z1: HALL.mid }, { ...r, z0: HALL.mid }] : [r]))
      .map((r) => (this.upOn && r.id === 'room' ? { ...r, noRoof: true } : r)); // 2층이 있으면 내 방 지붕은 2층 위에
    const sh = buildShell(this.look.s, roofColor(this.look, this.lookAuto), parts, { wh: WH, doors });
    if (this.upOn) {
      const s2 = buildShell(this.look.s, roofColor(this.look, this.lookAuto), [{ id: 'room', x0: UP.x0, x1: UP.x1, z0: UP.z0, z1: UP.z1 }], { wh: WH, doors: [] });
      s2.position.y = UP_Y;
      sh.add(s2);
    }
    sh.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
    mergeColored(sh, VC);
    mergeStatic(sh);
    const mats = [];
    sh.traverse((o) => {
      if (!o.isMesh) return;
      const one = (mt) => { const c = mt.clone(); mats.push(c); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
    this.shell = { g: sh, mats, op: -1 };
    G.add(sh);
    this.fadeShell(1); // 지금 자리에 맞게 바로
  }
  // 비·눈이 방 안에 내리는 것처럼 보이지 않게: 방에 들어가거나 꾸미기를 해서 지붕이 걷혔을 때 방 넓이(세계 좌표, 처마만큼 조금 넓게)를 알려 준다.
  // 지붕이 덮여 있으면(마당에 있을 때) null: 그때는 지붕이 빗줄기를 가린다 (js/weatherfx.js의 cover)
  rainCover() {
    if (!this.rects || !this.rects.length) return null;
    if (this.shell && this.shell.op >= 0.5) return null;
    if (this.coverOf !== this.rects) {
      this.coverOf = this.rects;
      this.coverW = this.rects.map((r) => ({ x0: r.x0 + HOME_O.x - 0.3, x1: r.x1 + HOME_O.x + 0.3, z0: r.z0 + HOME_O.z - 0.3, z1: r.z1 + HOME_O.z + 0.3 }));
    }
    return this.coverW;
  }
  // 방 안을 가까이 보기 (2026-12-06): 주민이 방(마당이 아닌 곳)에 있으면 그 방 네모(세계 좌표)를 알려 준다. 마당이면 null
  roomAt(p) {
    if (!this.rects || !this.rects.length) return null;
    const l = this.toLocal(p);
    if (this.upOn && p.y > 1.3) return l.x < UP.x1 ? { id: 'up', x0: UP.x0 + HOME_O.x, x1: UP.x1 + HOME_O.x, z0: UP.z0 + HOME_O.z, z1: UP.z1 + HOME_O.z } : null;
    const r = this.rects.find((q) => l.x >= q.x0 - 0.12 && l.x < q.x1 + 0.12 && l.z >= q.z0 - 0.12 && l.z < q.z1 + 0.08);
    return r ? { id: r.id, x0: r.x0 + HOME_O.x, x1: r.x1 + HOME_O.x, z0: r.z0 + HOME_O.z, z1: r.z1 + HOME_O.z } : null;
  }
  shellWant() {
    const v = this.v;
    if (this.forceShell) return 1;
    if (!v.atHome || v.mode !== 'play' || this.fx || !v.player) return 0;
    const l = this.toLocal(v.player.root.position);
    if (this.upOn && ((v.homeFloor || 0) === 1 || v.stairing)) return l.x < UP.x1 && !v.stairing ? 0 : 1; // 2층 방 안이면 걷고, 층계참과 계단이면 덮는다
    return this.areaAt(l.x, l.z) === 'yard' ? 1 : 0;
  }
  fadeShell(dt) {
    const f = this.shell;
    if (!f) return;
    const want = this.shellWant();
    if (f.op === want) return;
    // 방에 들어가면 지붕과 앞벽을 바로 감춘다 (반쯤 비치는 지붕이 남지 않게). 마당으로 나오면 빨리 다시 덮는다
    f.op = f.op < 0 || want === 0 ? want : f.op + (want - f.op) * Math.min(1, dt * 8);
    if (Math.abs(f.op - want) < 0.01) f.op = want;
    const tr = f.op < 0.999;
    for (const mt of f.mats) {
      if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
      mt.opacity = f.op;
      mt.depthWrite = !tr;
    }
    f.g.visible = f.op > 0.02;
  }
  // 주방 조리대: 숲속 부엌(요리 놀이)과 같은 크기와 자리 (조리대 윗면 0.98, 냄비는 오른쪽 앞)
  buildKitchen(G, s, obs) {
    const v = this.v, at = cookAt(s);
    const ks = new THREE.Group();
    box(ks, 2.6, 0.9, 0.8, '#FFFDF7', 0, 0.45, -0.35);
    for (const x of [-0.87, 0, 0.87]) { box(ks, 0.8, 0.7, 0.03, '#BFDDEB', x, 0.43, 0.06); ball(ks, 0.035, '#F6D55C', x, 0.66, 0.09, 6); }
    box(ks, 2.7, 0.08, 0.9, '#B7C3CB', 0, 0.94, -0.35);
    box(ks, 0.7, 0.05, 0.45, '#C99862', -0.7, 1.0, -0.3);
    cyl(ks, 0.09, 0.09, 0.2, '#F6D55C', -1.15, 1.08, -0.62, 10);
    cyl(ks, 0.07, 0.07, 0.16, '#EF6461', -0.95, 1.06, -0.66, 10);
    box(ks, 0.95, 0.27, 0.95, '#4A4A55', 1.85, 0.135, 0.5);
    const fire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 18), new THREE.MeshBasicMaterial({ color: '#F6A54C' }));
    fire.position.set(1.85, 0.28, 0.5);
    fire.userData.noMerge = true;
    ks.add(fire);
    cyl(ks, 0.38, 0.3, 0.42, '#4A4A55', 1.85, 0.48, 0.5, 14);
    cyl(ks, 0.36, 0.36, 0.02, '#C9733F', 1.85, 0.7, 0.5, 14);
    mergeColored(ks, VC);
    mergeStatic(ks);
    ks.position.set(at.x, 0, at.z);
    ks.userData.pick = { type: 'building', id: 'home-cook' };
    G.add(ks);
    this.pickRoots.push(ks);
    this.housePicks.push(ks);
    obs(at.x, at.z - 0.35, 1.3, 0.4);
    obs(at.x + 1.85, at.z + 0.5, 0.48, 0.48);
    this.kitchenSpot = { x: HOME_O.x + at.x, z: HOME_O.z + at.z, rot: 0, scene: this.scene, group: ks, home: true, onUse: () => this.cookHide(true) };
    v.doors.push({ id: 'home-cook', name: '부엌 조리대', pos: this.toWorld(at.x, at.z + 1.05), group: ks });
  }
  // 2층 짓기 팻말: 2층을 아직 짓지 않았으면 계단이 생길 자리 옆 (누르면 집 넓히기)
  buildUpSign(G) {
    const v = this.v;
    const sx = STAIR.x1 + 1.3, sz = STAIR_BOTTOM.z - 0.2;
    const sign = new THREE.Group();
    for (const x of [-0.75, 0.75]) box(sign, 0.1, 1.2, 0.1, '#8B5E3C', x, 0.6, 0);
    mergeColored(sign, VC);
    const sub = '눌러서 2층 방을 지어요';
    this.lotMats = this.lotMats || {};
    if (!this.lotMats[sub]) this.lotMats[sub] = new THREE.MeshToonMaterial({ map: signTex('2층 짓기', sub), gradientMap: toonGradient() });
    const bd = m(new THREE.BoxGeometry(1.9, 0.54, 0.06), [toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), this.lotMats[sub], toon('#6B4429')], 0, 1.25, 0.06);
    bd.userData.noMerge = true;
    sign.add(bd);
    sign.position.set(sx, 0, sz);
    sign.userData.pick = { type: 'building', id: 'home-build' };
    G.add(sign);
    this.pickRoots.push(sign);
    this.housePicks.push(sign);
    v.doors.push({ id: 'home-build', name: '2층 짓기', pos: this.toWorld(sx, sz + 0.95), group: sign });
  }
  // 공사 터: 아직 짓지 않은 방 자리마다 흙바닥, 말뚝과 줄. 팻말 하나 (누르면 집 넓히기)
  buildLot(G) {
    const v = this.v;
    const lot = new THREE.Group();
    const left = BUILD_IDS.filter((id) => !this.rooms.includes(id)).map((id) => ({ id, ...PLAN[id] }));
    const areas = [...left];
    if (!hallRect(this.rooms)) areas.push({ id: 'hall', x0: HALL.x0, x1: HALL.x1, z0: HALL.z0, z1: HALL.z1 }); // 복도가 아직 없으면 (화장실만 지었을 때도)
    for (const a of areas) {
      const w = a.x1 - a.x0, d = a.z1 - a.z0, cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2;
      box(lot, w - 0.1, 0.03, d - 0.1, '#D7C29B', cx, 0.015, cz).castShadow = false;
      if (a.id === 'hall') continue;
      const stakes = [];
      for (let x = a.x0 + 0.1; x <= a.x1 - 0.05; x += 2) stakes.push([x, a.z1 - 0.05], [x, a.z0 + 0.05]);
      for (let z = a.z0 + 2; z < a.z1 - 0.5; z += 2) stakes.push([a.x0 + 0.1, z], [a.x1 - 0.1, z]);
      for (const [x, z] of stakes) { box(lot, 0.1, 0.62, 0.1, '#B07F4E', x, 0.31, z); box(lot, 0.12, 0.08, 0.12, '#EF6461', x, 0.64, z); }
      for (const z of [a.z0 + 0.05, a.z1 - 0.05]) box(lot, w - 0.2, 0.03, 0.03, '#F6D55C', cx, 0.46, z);
      for (const x of [a.x0 + 0.1, a.x1 - 0.1]) box(lot, 0.03, 0.03, d - 0.1, '#F6D55C', x, 0.46, cz);
    }
    // 쌓아 둔 나무판과 고깔 (첫 공사 터 안쪽)
    const f0 = left[0];
    for (let k = 0; k < 3; k++) box(lot, 1.6, 0.1, 0.32, ['#C99862', '#B07F4E', '#D9A86C'][k], f0.x0 + 2.2, 0.08 + k * 0.1, f0.z0 + 1 + k * 0.05);
    cyl(lot, 0.04, 0.22, 0.5, '#F49A4C', f0.x0 + 4.4, 0.25, f0.z0 + 1.4, 10);
    box(lot, 0.46, 0.04, 0.46, '#F49A4C', f0.x0 + 4.4, 0.02, f0.z0 + 1.4);
    mergeColored(lot, VC);
    G.add(lot);
    // 팻말: 앞줄 자리가 비었으면 그 앞, 뒷줄 방 자리가 남았으면 현관 옆, 화장실 자리만 남았으면 내 방 앞 (마당에 들어오면 바로 보이게)
    const front = left.find((s) => s.z1 === HALL.z1);
    const bathOnly = !front && left.every((s) => s.id === 'bath');
    const sx = front ? (front.x0 + front.x1) / 2 : bathOnly ? PLAN.room.x0 + 4.2 : HALL.x0 - 1.45, sz = HALL.z1 + (front || bathOnly ? 0.55 : 1.0);
    const sign = new THREE.Group();
    for (const x of [-0.75, 0.75]) box(sign, 0.1, 1.2, 0.1, '#8B5E3C', x, 0.6, 0);
    mergeColored(sign, VC);
    const sub = front ? '눌러서 방을 지어요' : bathOnly ? '내 방 뒤에 화장실을 지어요' : '집 뒤쪽에 방을 지어요';
    this.lotMats = this.lotMats || {};
    if (!this.lotMats[sub]) this.lotMats[sub] = new THREE.MeshToonMaterial({ map: signTex('집 넓히기 공사 터', sub), gradientMap: toonGradient() });
    const bd = m(new THREE.BoxGeometry(1.9, 0.54, 0.06), [toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), this.lotMats[sub], toon('#6B4429')], 0, 1.25, 0.06);
    bd.userData.noMerge = true;
    sign.add(bd);
    sign.position.set(sx, 0, sz);
    sign.userData.pick = { type: 'building', id: 'home-build' };
    G.add(sign);
    this.pickRoots.push(sign);
    this.housePicks.push(sign);
    v.doors.push({ id: 'home-build', name: '집 넓히기 공사 터', pos: this.toWorld(sx, sz + 0.95), group: sign });
  }
  // 집 안 좌표 (x, z)가 어느 방(복도는 'hall')인지 (방 밖이면 'yard')
  areaAt(x, z) {
    for (const r of this.rects || []) if (x >= r.x0 - 0.12 && x < r.x1 + 0.12 && z >= r.z0 - 0.12 && z < r.z1 + 0.08) return r.id;
    return 'yard';
  }
  buildFx(rect, { onHit, onMid, onEnd } = {}) {
    this.endFx();
    const g = new THREE.Group();
    const cx = (rect.x0 + rect.x1) / 2;
    const pole = toon('#F6D55C'), plank = toon('#C99862');
    const zs = [rect.z0 - 0.3, rect.z1 + 0.3];
    for (const x of [rect.x0 + 0.2, cx, rect.x1 - 0.2]) for (const z of zs) g.add(m(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), pole, x, 1.4, z));
    for (const y of [0.9, 1.9, 2.75]) for (const z of zs) g.add(m(new THREE.BoxGeometry(rect.x1 - rect.x0 - 0.2, 0.08, 0.3), plank, cx, y, z));
    const net = new THREE.Mesh(new THREE.PlaneGeometry(rect.x1 - rect.x0 - 0.3, 2.6), new THREE.MeshBasicMaterial({ color: '#7FC97A', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    net.position.set(cx, 1.4, rect.z1 + 0.38);
    g.add(net);
    g.scale.y = 0.01;
    g.position.y = rect.y || 0; // 2층 공사는 2층 높이에서
    this.root.add(g);
    const puffMat = new THREE.MeshBasicMaterial({ color: '#F3E9D6', transparent: true, opacity: 0.8, depthWrite: false });
    this.fx = { t: 0, g, rect, puffs: [], puffMat, nextPuff: 0, nextHit: 0.3, mid: false, onHit, onMid, onEnd };
  }
  endFx() {
    const f = this.fx;
    if (!f) return;
    this.fx = null;
    f.g.removeFromParent();
    f.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    for (const p of f.puffs) { p.removeFromParent(); p.geometry.dispose(); }
    f.puffMat.dispose();
  }
  tickFx(dt) {
    const f = this.fx;
    if (!f) return;
    f.t += dt;
    const T_MID = 2.6, T_END = 3.8;
    f.g.scale.y = Math.min(1, Math.max(0.01, f.t < T_MID ? f.t / 0.6 : 1 - (f.t - T_MID - 0.5) / 0.6));
    if (f.t < T_MID) {
      f.nextPuff -= dt;
      if (f.nextPuff <= 0) {
        f.nextPuff = 0.12;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), f.puffMat);
        p.position.set(f.rect.x0 + 0.6 + Math.random() * (f.rect.x1 - f.rect.x0 - 1.2), (f.rect.y || 0) + 0.3 + Math.random() * 0.8, f.rect.z0 + 0.7 + Math.random() * (f.rect.z1 - f.rect.z0 - 1.4));
        p.userData.life = 0;
        this.root.add(p);
        f.puffs.push(p);
      }
      f.nextHit -= dt;
      if (f.nextHit <= 0) { f.nextHit = 0.32; if (f.onHit) f.onHit(); }
    }
    for (let i = f.puffs.length - 1; i >= 0; i--) {
      const p = f.puffs[i];
      p.userData.life += dt;
      const k = p.userData.life / 0.9;
      p.scale.setScalar(0.5 + k * 1.4);
      p.position.y += dt * 0.6;
      if (k >= 1) { p.removeFromParent(); p.geometry.dispose(); f.puffs.splice(i, 1); }
    }
    if (!f.mid && f.t >= T_MID) { f.mid = true; if (f.onMid) f.onMid(); }
    if (f.t >= T_END) { const end = f.onEnd; this.endFx(); if (end) end(); }
  }

  // ---------- 밭 가꾸는 순간 (2026-12-31 건의함: 심고 물 주고 거두는 과정을 더 자세하고 아름답게) ----------
  // plant: 씨앗 셋이 흙에 떨어지고 흙이 살짝 덮이며 초록 빛이 오른다.
  // water: 물뿌리개가 식물 곁에 나타나 기울고, 물방울이 떨어져 흙에 물무늬가 번진 뒤 식물이 기지개를 켜듯 흔들린다.
  // harvest: 식물이 조금씩 흔들리다 잎이 흩날리고, 거둔 것이 반짝이 고리와 함께 떠올랐다가 바구니로 가듯 작아진다.
  // onMid: 물이 흙에 닿을 때(1.4초), 거둘 때 식물이 뽑히는 때(1.1초) 부른다. 밭 모양은 그때 바꾼다 (자람 기록은 서버가 이미 적었다)
  gardenFx(kind, id, { crop = '', onMid = null } = {}) {
    const it = this.items.get(id);
    if (!it || !it.obj) return false;
    this.gfx = this.gfx || [];
    const parent = it.obj.parent || this.itemRoot;
    const g = new THREE.Group();
    g.position.copy(it.obj.position);
    g.userData.noPick = true;
    parent.add(g);
    const box3 = new THREE.Box3().setFromObject(it.obj);
    const tall = Math.max(0.3, box3.max.y - it.obj.getWorldPosition(new THREE.Vector3()).y);
    const glow = (c, op = 0.95) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false });
    const f = { kind, id, g, t: 0, parts: [], mats: [], onMid, mid: false, baseY: it.obj.position.y, tall, next: 0 };
    f.mat = (c, op) => { const mt = glow(c, op); f.mats.push(mt); return mt; };
    if (kind === 'plant') {
      f.T = 2.4;
      f.seeds = [[-0.08, 0.02], [0.07, -0.05], [0.02, 0.09]].map(([x, z], i) => { const s = m(new THREE.SphereGeometry(0.035, 6, 5), toon('#E9C88F'), x, 0.75 + i * 0.12, z); g.add(s); return s; });
    } else if (kind === 'water') {
      f.T = 3.3;
      const can = new THREE.Group();
      const body = toon('#7FC4EE'), rim = toon('#5AA6D6');
      can.add(m(new THREE.CylinderGeometry(0.11, 0.12, 0.2, 14), body, 0, 0, 0));
      can.add(m(new THREE.CylinderGeometry(0.115, 0.115, 0.025, 14), rim, 0, 0.1, 0));
      const spout = m(new THREE.CylinderGeometry(0.018, 0.026, 0.26, 6), body, -0.16, 0.04, 0); spout.rotation.z = 0.95; can.add(spout);
      const rose = m(new THREE.CylinderGeometry(0.04, 0.025, 0.05, 8), rim, -0.27, 0.12, 0); rose.rotation.z = 0.95; can.add(rose);
      const handle = m(new THREE.TorusGeometry(0.08, 0.014, 6, 12, Math.PI), rim, 0.05, 0.12, 0); can.add(handle);
      can.position.set(0.75, tall + 0.75, -0.05);
      can.scale.setScalar(0.01);
      g.add(can);
      f.can = can;
      f.dropMat = f.mat('#9FD8FF', 0.9);
      f.ringMat = f.mat('#CDEBFF', 0.7);
    } else {
      f.T = 2.9;
      const c = HARVEST[crop] || {};
      f.flower = c.kind === 'flower';
      f.leafMat = f.mat(f.flower ? (c.color || '#F59AC0') : '#6FC46A', 0.95);
      f.sparkMat = f.mat('#FFE48A', 0.95);
      f.sparkMat.blending = THREE.AdditiveBlending;
      if (HARVEST[crop]) {
        const pr = buildCrop(crop);
        pr.scale.setScalar(0.01);
        pr.position.y = 0.25;
        pr.visible = false;
        g.add(pr);
        f.prize = pr;
      }
      f.ring = new THREE.Group();
      for (let i = 0; i < 8; i++) { const s = m(new THREE.SphereGeometry(0.06, 6, 5), f.sparkMat); s.castShadow = false; f.ring.add(s); }
      f.ring.visible = false;
      g.add(f.ring);
    }
    this.gfx.push(f);
    return true;
  }
  // 식물이 선 자리 (세상 좌표, 식물 키만큼 위). 화면 위에 그림 글자를 띄울 때 쓴다
  plantWorld(id, up = 0) {
    const it = this.items.get(id);
    if (!it || !it.obj) return null;
    const p = it.obj.getWorldPosition(new THREE.Vector3());
    p.y += up;
    return p;
  }
  // 작은 알갱이 하나 (흙먼지, 물방울, 잎, 반짝이). life 동안 v로 날고 grav만큼 떨어진다
  gfxPart(f, geo, mat, pos, v, life, grav = 0, onLand = null) {
    const o = new THREE.Mesh(geo, mat);
    o.position.copy(pos);
    o.userData = { v: v.clone(), life, age: 0, grav, onLand };
    f.g.add(o);
    f.parts.push(o);
    return o;
  }
  tickGardenFx(dt) {
    if (!this.gfx || !this.gfx.length) return;
    for (let i = this.gfx.length - 1; i >= 0; i--) {
      const f = this.gfx[i];
      f.t += dt;
      const t = f.t, V = (x, y, z) => new THREE.Vector3(x, y, z);
      const obj = (this.items.get(f.id) || {}).obj;
      if (f.kind === 'plant') {
        f.seeds.forEach((s, j) => {
          if (!s.visible) return;
          const k = Math.min(1, Math.max(0, (t - j * 0.12) / 0.55));
          s.position.y = 0.11 + (0.75 - 0.11) * (1 - k * k);
          if (k >= 1) {
            s.visible = false;
            for (let q = 0; q < 4; q++) { const a = Math.random() * Math.PI * 2; this.gfxPart(f, new THREE.SphereGeometry(0.045, 5, 4), f.mat('#8A6240', 0.9), V(s.position.x, 0.1, s.position.z), V(Math.cos(a) * 0.35, 0.5, Math.sin(a) * 0.35), 0.45, 2.2); }
          }
        });
        if (t > 0.9 && t < 2.0) {
          f.next -= dt;
          if (f.next <= 0) { f.next = 0.07; const a = Math.random() * Math.PI * 2, r = Math.random() * 0.25; this.gfxPart(f, new THREE.SphereGeometry(0.05, 5, 4), f.mat('#B8F08A', 0.9), V(Math.cos(a) * r, 0.12, Math.sin(a) * r), V(0, 0.7 + Math.random() * 0.4, 0), 1.1); }
        }
      } else if (f.kind === 'water') {
        const can = f.can;
        const appear = Math.min(1, t / 0.35), leave = t > 2.7 ? Math.max(0.01, 1 - (t - 2.7) / 0.45) : 1;
        can.scale.setScalar(Math.max(0.01, 2.4 * appear * leave));
        can.rotation.z = t < 0.45 ? 0 : t < 0.85 ? (t - 0.45) / 0.4 * 0.65 : t < 2.3 ? 0.65 + Math.sin(t * 5) * 0.03 : Math.max(0, 0.65 - (t - 2.3) / 0.4 * 0.65);
        if (t > 0.8 && t < 2.3) {
          f.next -= dt;
          while (f.next <= 0) {
            f.next += 0.03;
            const tip = can.localToWorld(V(-0.29, 0.13, 0));
            f.g.worldToLocal(tip);
            const spread = V((Math.random() - 0.5) * 0.12, 0, (Math.random() - 0.5) * 0.14);
            this.gfxPart(f, new THREE.SphereGeometry(0.04, 5, 4), f.dropMat, tip.add(spread), V(-0.15 - Math.random() * 0.2, -0.2, (Math.random() - 0.5) * 0.2), 3, 3.2, (p) => {
              if (Math.random() < 0.35) {
                const ring = this.gfxPart(f, new THREE.RingGeometry(0.06, 0.09, 16), f.ringMat, V(p.position.x, 0.105, p.position.z), V(0, 0, 0), 0.6);
                ring.rotation.x = -Math.PI / 2;
                ring.userData.grow = 0.35;
              }
            });
          }
        }
        if (!f.mid && t >= 1.4) { f.mid = true; if (f.onMid) f.onMid(); }
        const o2 = (this.items.get(f.id) || {}).obj;
        if (o2 && t > 2.3 && t < 3.1) { const k = (t - 2.3) / 0.8; o2.scale.set(1, 1 + Math.sin(k * Math.PI * 2) * 0.07 * (1 - k), 1); }
        else if (o2 && t >= 3.1) o2.scale.set(1, 1, 1);
      } else {
        if (obj && !f.mid) { // 뽑기 전에 조금씩 흔들린다
          const k = Math.min(1, t / 1.1);
          obj.rotation.z = Math.sin(t * 20) * 0.1 * k;
          obj.position.y = f.baseY + Math.abs(Math.sin(t * 10)) * 0.03 * k;
        }
        if (!f.mid && t >= 1.1) {
          f.mid = true;
          if (obj) { obj.rotation.z = 0; obj.position.y = f.baseY; }
          for (let q = 0; q < 18; q++) {
            const a = Math.random() * Math.PI * 2;
            const leaf = this.gfxPart(f, new THREE.SphereGeometry(0.07, 6, 4), f.leafMat, V(0, 0.25 + Math.random() * f.tall * 0.6, 0), V(Math.cos(a) * 0.8, 1.0 + Math.random() * 0.8, Math.sin(a) * 0.8), 1.5, 0.9);
            leaf.scale.set(1.4, 0.3, 0.8);
            leaf.userData.spin = (Math.random() - 0.5) * 8;
          }
          if (f.onMid) f.onMid();
          if (f.prize) f.prize.visible = true;
          f.ring.visible = true;
        }
        if (f.mid && f.prize) {
          const k = Math.min(1, (t - 1.1) / 0.8);
          const out = t > 2.3 ? Math.max(0.01, 1 - (t - 2.3) / 0.55) : 1;
          const pop = k < 1 ? 3 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.4 : 3;
          f.prize.scale.setScalar(Math.max(0.01, pop * out));
          f.prize.position.x = k * 0.75; // 주민 머리와 말풍선에 가리지 않게 옆으로 떠오른다
          f.prize.position.y = 0.25 + k * (0.9 + f.tall * 0.4) + (t > 2.3 ? (t - 2.3) * 0.8 : 0);
          f.prize.rotation.y += dt * 2.2;
        }
        if (f.mid) {
          const y = f.prize ? f.prize.position.y + 0.2 : 1.2, cx = f.prize ? f.prize.position.x : 0.75;
          f.ring.children.forEach((s, j) => { const a = t * 3 + (j / 8) * Math.PI * 2; s.position.set(cx + Math.cos(a) * 0.6, y + Math.sin(t * 6 + j) * 0.08, Math.sin(a) * 0.6); });
          f.sparkMat.opacity = t > 2.4 ? Math.max(0, 0.95 - (t - 2.4) * 2) : 0.95;
        }
      }
      for (let j = f.parts.length - 1; j >= 0; j--) {
        const p = f.parts[j], u = p.userData;
        u.age += dt;
        u.v.y -= u.grav * dt;
        p.position.addScaledVector(u.v, dt);
        if (u.spin) p.rotation.y += u.spin * dt;
        if (u.grow) p.scale.setScalar(1 + (u.age / u.life) * u.grow * 10);
        const landed = u.grav > 0 && p.position.y <= 0.1 && u.v.y < 0;
        if (landed && u.onLand) u.onLand(p);
        if (u.age >= u.life || landed) { p.removeFromParent(); p.geometry.dispose(); f.parts.splice(j, 1); }
      }
      if (t >= f.T) this.endGardenFx(f);
    }
  }
  // f가 없으면 모두 끝낸다 (집을 다시 그리기 전에). 아직 부르지 않은 onMid는 먼저 불러서 밭 모양이 서버 기록과 같아지게 한다
  endGardenFx(f) {
    const list = f ? [f] : (this.gfx || []).slice();
    for (const x of list) {
      const i = this.gfx.indexOf(x);
      if (i >= 0) this.gfx.splice(i, 1);
      const obj = (this.items.get(x.id) || {}).obj;
      if (obj) { obj.rotation.z = 0; obj.scale.set(1, 1, 1); if (x.kind === 'harvest' && !x.mid) obj.position.y = x.baseY; }
      if (!x.mid) { x.mid = true; if (x.onMid) x.onMid(); }
      x.g.removeFromParent();
      x.g.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      for (const mt of x.mats) mt.dispose();
    }
  }

  // ---------- 놓은 물건 ----------
  setLayout(list) {
    this.endGardenFx();
    this.layout = list.map((e) => ({ ...e }));
    for (const it of this.items.values()) this.dropObj(it);
    this.items.clear();
    this.tableDishes = [];
    for (const e of this.layout) this.addObj(e);
    this.rebuildObs();
    this.refreshRest();
  }
  addObj(e) {
    const it = { e, obj: null, anim: {}, stage: -1 };
    this.items.set(e.id, it);
    this.refreshObj(it);
    return it;
  }
  refreshObj(it) {
    const e = it.e;
    const stage = isSeed(e.k) ? growStage(e) : -1;
    const wet = isSeed(e.k) && wetPlant(e);
    if (it.obj && it.stage === stage && it.n === (e.n || 0) && !!it.wet === wet) { this.placeObj(it); return; }
    if (it.obj) this.dropObj(it);
    // 밤에 켠 등은 지금 하늘빛에 맞춰 바로 빛나게
    const glow = (c) => { const mt = this.v.glow(c); mt.emissiveIntensity = (this.v.glowMats[0] || {}).emissiveIntensity || 0; return mt; };
    const made = isSeed(e.k) ? buildPlant(e.k, stage, e.id, e.n || 0, wet) : buildItem(e.k, glow);
    const g = made.g;
    mergeColored(g, VC);
    mergeStatic(g);
    g.userData.pick = { type: isSeed(e.k) ? 'plant' : 'homeitem', id: e.id };
    it.obj = g;
    it.anim = made.anim;
    if (it.anim && it.anim.lamp) { // 스탠드와 정원등: 켜고 끄기 (방 불과 함께 world가 tickLights로 칠한다)
      it.anim.lampAuto = it.anim.lamp.material; // 처음 모양: 밤에만 저절로 빛나는 전구 (마을 밤빛을 따른다)
      // 켜면 갓 둘레가 환하고 발밑 바닥에 빛이 번진다 (누르기에서는 빠진다: noPick)
      const tall = e.k === 'y_lamp';
      const fx = (size, y) => {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: lightPoolTex(), color: '#FFE3B0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
        q.rotation.x = -Math.PI / 2;
        q.position.y = y;
        q.renderOrder = 2;
        q.visible = false;
        q.userData.noPick = true;
        g.add(q);
        return q;
      };
      it.anim.lampFx = tall ? [fx(3.4, 0.08), fx(1.5, 1.74)] : [fx(2.8, 0.08), fx(1.25, 1.2)];
      this.paintLamp(it);
    }
    it.stage = stage;
    it.wet = wet;
    it.n = e.n || 0;
    (e.f === 1 ? this.itemRootUp : this.itemRoot).add(g);
    this.pickRoots.push(g);
    this.placeObj(it);
    if (DISH_SLOTS[e.k] && (this.tableDishes || []).some((d) => d.table === e.id)) this.drawTableDishes(); // 탁자를 다시 그리면 차린 요리도 다시 올린다
  }
  placeObj(it) {
    const c = centerOf(it.e);
    // 밭 식물은 흙 두둑(윗면 높이 0.16) 위에 심는다. 땅 높이에 두면 씨앗과 딸기, 당근 머리가 두둑 속에 묻혀 안 보인다
    const want = it.e.f === 1 ? this.itemRootUp : this.itemRoot; // 2층과 1층 사이를 옮기면 붙는 곳도 바꾼다
    if (it.obj.parent !== want) want.add(it.obj);
    it.obj.position.set(c.x, (isSeed(it.e.k) ? PLANT_Y : 0) + (it.e.f === 1 ? UP_Y : 0), c.z);
    it.obj.rotation.y = -(it.e.r || 0) * Math.PI / 2;
  }
  dropObj(it) {
    if (!it.obj) return;
    it.obj.removeFromParent();
    const i = this.pickRoots.indexOf(it.obj);
    if (i >= 0) this.pickRoots.splice(i, 1);
    it.obj.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
    it.obj = null;
  }
  // 걸을 때 부딪히는 물건 (깔개와 식물은 지나갈 수 있다)
  rebuildObs() {
    setBeds(this.layout); // 상자 텃밭 칸은 밭 (씨앗을 심는 곳)
    this.itemObs = [];
    for (const e of this.layout) {
      const it = HOME_ITEMS[e.k];
      if (!it || it.floor || isSeed(e.k) || it.bed) continue; // 상자 텃밭은 우리 밭처럼 밟고 지나간다 (낮은 테두리)
      const c = centerOf(e), f = footprint(e.k, e.r || 0);
      if (f.w * f.d === 1) this.itemObs.push({ c: true, x: c.x, z: c.z, r: 0.3, f: e.f === 1 ? 1 : 0 });
      else this.itemObs.push({ x: c.x, z: c.z, hw: f.w / 2 - 0.12, hd: f.d / 2 - 0.12, f: e.f === 1 ? 1 : 0 });
    }
  }
  // 놓기, 옮기기, 빼기
  put(e) {
    const ex = this.layout.find((o) => o.id === e.id);
    if (ex) { Object.assign(ex, e); const it = this.items.get(e.id); it.e = ex; this.refreshObj(it); }
    else { const n = { ...e }; this.layout.push(n); this.addObj(n); }
    this.rebuildObs();
    this.refreshRest();
  }
  take(id) {
    const i = this.layout.findIndex((o) => o.id === id);
    if (i < 0) return null;
    const [e] = this.layout.splice(i, 1);
    const it = this.items.get(id);
    if (it) { this.dropObj(it); this.items.delete(id); }
    this.rebuildObs();
    this.refreshRest();
    return e;
  }

  // ---------- 식탁에 차린 요리 (2026-12-09) ----------
  // list: [{ table, slot, name, kind, items }] (서버 kids_home_dishes). 요리는 탁자 물건의 자식으로 붙여서 탁자를 옮기거나 돌리면 함께 움직인다
  setTableDishes(list) { this.tableDishes = Array.isArray(list) ? list.filter((d) => d && d.table) : []; this.drawTableDishes(); }
  putTableDish(d) {
    this.tableDishes = (this.tableDishes || []).filter((x) => !(x.table === d.table && x.slot === d.slot));
    this.tableDishes.push({ ...d, at: d.at || Date.now() });
    this.drawTableDishes();
  }
  clearTableDish(table, slot) { this.tableDishes = (this.tableDishes || []).filter((x) => !(x.table === table && x.slot === slot)); this.drawTableDishes(); }
  tableDish(table, slot) { return (this.tableDishes || []).find((x) => x.table === table && x.slot === slot) || null; }
  drawTableDishes() {
    for (const m of this.dishObjs || []) {
      m.removeFromParent();
      m.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mt = o.material;
        if (mt && mt.userData && mt.userData.own) { if (mt.map) mt.map.dispose(); mt.dispose(); }
      });
    }
    this.dishObjs = [];
    for (const d of this.tableDishes || []) {
      const it = this.items.get(d.table), S = it && DISH_SLOTS[it.e.k];
      if (!it || !it.obj || !S || !S[d.slot]) continue;
      let seed = 7;
      for (const ch of `${d.table}${d.slot}${d.name || ''}`) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
      const m = d.kind === 'recipe' ? (this.v.buildRecipeDish ? this.v.buildRecipeDish(d.items && d.items[0]) : null)
        : this.v.buildDish ? this.v.buildDish(d.kind, d.items || [], seed + 1) : null;
      if (!m) continue;
      const [x, y, z, sc] = S[d.slot];
      m.scale.setScalar(sc);
      m.position.set(x, y, z);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.1;
      m.add(hit);
      m.userData.pick = { type: 'tabledish', table: d.table, slot: d.slot };
      it.obj.add(m);
      this.dishObjs.push(m);
    }
  }
  // 요리를 차릴 자리: 식탁, 피크닉 탁자, 동그란 탁자 차례로 빈자리. 다 차 있으면 가장 먼저 차린 요리 자리. 탁자가 없으면 null
  freeDishSlot() {
    const tables = this.layout.filter((e) => DISH_SLOTS[e.k]).sort((a, b) => DISH_ORDER.indexOf(a.k) - DISH_ORDER.indexOf(b.k));
    if (!tables.length) return null;
    for (const e of tables) for (let i = 0; i < DISH_SLOTS[e.k].length; i++) if (!this.tableDish(e.id, i)) return { table: e.id, slot: i, k: e.k };
    let old = null;
    for (const e of tables) for (let i = 0; i < DISH_SLOTS[e.k].length; i++) { const d = this.tableDish(e.id, i); if (!old || (d.at || 0) < old.at) old = { table: e.id, slot: i, k: e.k, at: d.at || 0 }; }
    return old;
  }
  hasDishTable() { return this.layout.some((e) => DISH_SLOTS[e.k]); }

  // ---------- 애완동물 집에서 쉬는 동물 ----------
  // list: [{ item, name }] 집에서 쉬는 동물. 동물마다 맞는 집(그 동물만 받는 집을 먼저, 그다음 동물 쿠션)에 한 마리씩 놓는다
  setRestPets(list) {
    this.restWant = (Array.isArray(list) ? list : []).filter((p) => p && PET_ITEMS[p.item]).slice(0, 40);
    this.refreshRest();
  }
  refreshRest() {
    const houses = this.layout.filter((e) => HOME_ITEMS[e.k] && HOME_ITEMS[e.k].pet).map((e) => ({ e, kinds: HOME_ITEMS[e.k].pet, used: false }));
    const want = [];
    for (const p of this.restWant) {
      const kind = PET_ITEMS[p.item].kind;
      const h = houses.filter((x) => !x.used && x.kinds.includes(kind)).sort((a, b) => a.kinds.length - b.kinds.length)[0];
      if (!h) continue;
      h.used = true;
      want.push({ item: p.item, name: p.name || '', wear: cleanWear(p.wear), e: h.e });
    }
    // 그대로인 동물은 자리만 고치고, 없어진 동물은 치운다
    const keep = [];
    for (const rp of this.restPets) {
      const w = want.find((x) => x.item === rp.item);
      if (!w) { this.dropRest(rp); continue; }
      rp.name = w.name;
      this.dressRest(rp, w.wear);
      rp.houseId = w.e.id;
      this.placeRest(rp, w.e);
      keep.push(rp);
      want.splice(want.indexOf(w), 1);
    }
    for (const w of want) {
      const def = PET_ITEMS[w.item];
      const parts = makeAnyPet(def);
      const root = parts.root;
      root.scale.setScalar(Math.min(1.3, (def.look && def.look.size) || 1)); // 커다란 특별한 친구는 집 안 쿠션에서 작게 웅크린다
      root.userData.pick = { type: 'restpet', item: w.item };
      root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      const rp = { item: w.item, name: w.name, houseId: w.e.id, root, parts, kind: def.kind, wake: 0, hop: 0, ph: Math.random() * 6, zz: null };
      this.dressRest(rp, w.wear);
      (w.e.f === 1 ? this.itemRootUp : this.itemRoot).add(root);
      this.pickRoots.push(root);
      this.placeRest(rp, w.e);
      keep.push(rp);
    }
    this.restPets = keep;
  }
  // 쉬는 동물도 입은 옷 그대로 (2026-12-24)
  dressRest(rp, wear) {
    const key = JSON.stringify(wear || {});
    if (rp.wearKey === key) return;
    rp.wearKey = key;
    undress(rp.dress);
    rp.dress = dressPet(rp.parts, PET_ITEMS[rp.item], wear || {});
  }
  placeRest(rp, e) {
    const R = HOME_ITEMS[e.k].rest || [0, 0, 0, 'sit'];
    const c = centerOf(e), a = -(e.r || 0) * Math.PI / 2;
    const [ox, oy, oz, pose] = R;
    rp.base = { x: c.x + ox * Math.cos(a) + oz * Math.sin(a), y: oy + (e.f === 1 ? UP_Y : 0), z: c.z - ox * Math.sin(a) + oz * Math.cos(a) };
    rp.root.position.set(rp.base.x, rp.base.y, rp.base.z);
    rp.root.rotation.y = a + (pose === 'lie' && e.k === 'h_petbed' ? 0.7 : 0);
    rp.pose = rp.kind === 'parrot' ? 'perch' : rp.kind === 'chick' ? 'sit' : pose;
  }
  dropRest(rp) {
    rp.root.removeFromParent();
    const i = this.pickRoots.indexOf(rp.root);
    if (i >= 0) this.pickRoots.splice(i, 1);
    if (rp.zz) rp.zz.removeFromParent();
  }
  // 쉬는 동물을 누르면 깨어나 깡충 뛴다 (몇 초 뒤 다시 쉰다). 돌려주는 값: { kind, name, item, house }
  pokeRest(item) {
    const rp = this.restPets.find((x) => x.item === item);
    if (!rp) return null;
    rp.wake = 3.2;
    rp.hop = 1;
    const e = this.layout.find((x) => x.id === rp.houseId);
    return { kind: rp.kind, name: rp.name, item, house: e ? HOME_ITEMS[e.k].name : '' };
  }
  tickRest(dt) {
    for (const rp of this.restPets) {
      const { body, head, legs, tail } = rp.parts;
      const t = this.t + rp.ph;
      flapWear(rp.dress, t, false);
      rp.wake = Math.max(0, rp.wake - dt);
      rp.hop = Math.max(0, rp.hop - dt * 2.2);
      const awake = rp.wake > 0;
      const H = rp.parts.H || 0.35;
      let by = 0, legS = 1, headX = 0;
      if (!awake && rp.pose === 'lie') { by = -H * 0.78; legS = 0.22; headX = 0.3; }
      else if (!awake && rp.pose === 'sit') { by = -H * 0.4; legS = 0.6; headX = 0.1; }
      body.position.y += (by - body.position.y) * Math.min(1, dt * 6);
      for (const l of legs) { l.scale.y += (legS - l.scale.y) * Math.min(1, dt * 6); l.rotation.x = 0; }
      if (head) head.rotation.x += (headX - head.rotation.x) * Math.min(1, dt * 5);
      // 숨쉬기와 꼬리
      body.scale.y = 1 + Math.sin(t * (awake ? 4 : 1.8)) * (awake ? 0.02 : 0.035);
      if (tail) {
        if (rp.kind === 'dog') tail.rotation.y = awake ? Math.sin(t * 16) * 0.6 : Math.sin(t * 0.8) * 0.08;
        else if (rp.kind === 'cat') tail.rotation.z = Math.sin(t * (awake ? 3 : 0.9)) * (awake ? 0.4 : 0.15);
      }
      rp.root.position.y = rp.base.y + Math.sin(Math.min(1, rp.hop) * Math.PI) * 0.35;
      // 잠자는 동물 머리 위 'Z'
      const sleeping = !awake && rp.pose === 'lie';
      if (sleeping && !rp.zz) { rp.zz = zzSprite(); this.itemRoot.add(rp.zz); }
      if (rp.zz) {
        rp.zz.visible = sleeping;
        if (sleeping) {
          const k = (t * 0.35) % 1, s = rp.root.scale.x;
          rp.zz.position.set(rp.base.x + 0.15 + k * 0.2, rp.base.y + 0.55 * s + k * 0.45, rp.base.z);
          rp.zz.material.opacity = Math.sin(k * Math.PI) * 0.9;
          rp.zz.scale.setScalar(0.22 + k * 0.12);
        }
      }
    }
  }
  entry(id) { return this.layout.find((o) => o.id === id) || null; }
  // 식물이 자랐으면 모양을 바꾼다
  refreshPlants() {
    for (const it of this.items.values()) if (isSeed(it.e.k) && (growStage(it.e) !== it.stage || wetPlant(it.e) !== !!it.wet)) this.refreshObj(it);
  }

  // ---------- 꾸미기: 놓을 자리 미리 보기 ----------
  showGhost(e, ok) {
    this.clearGhost();
    const made = isSeed(e.k) ? buildPlant(e.k, 3, e.id || 'g') : buildItem(e.k, (c) => toon(c));
    const g = made.g;
    const mat = new THREE.MeshBasicMaterial({ color: ok ? '#7CE07C' : '#FF7A7A', transparent: true, opacity: 0.55, depthWrite: false });
    g.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
    const f = footprint(e.k, e.r || 0);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(f.w - 0.08, f.d - 0.08), new THREE.MeshBasicMaterial({ color: ok ? '#4CC24C' : '#E04848', transparent: true, opacity: 0.45, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.09;
    const wrap = new THREE.Group();
    wrap.add(g);
    const padWrap = new THREE.Group();
    padWrap.add(pad);
    const c = centerOf(e), y = (isSeed(e.k) ? PLANT_Y : 0) + (e.f === 1 ? UP_Y : 0); // 씨앗은 두둑 위에, 2층은 2층 바닥에
    wrap.position.set(c.x, y, c.z);
    wrap.rotation.y = -(e.r || 0) * Math.PI / 2;
    padWrap.position.set(c.x, y, c.z);
    this.root.add(wrap, padWrap);
    this.ghost = { wrap, padWrap, mat };
  }
  clearGhost() {
    if (!this.ghost) return;
    for (const o of [this.ghost.wrap, this.ghost.padWrap]) { o.removeFromParent(); o.traverse((q) => { if (q.isMesh) q.geometry.dispose(); }); }
    this.ghost = null;
  }
  // 고른 물건 밑에 노란 테두리
  showSel(id) {
    this.clearSel();
    const e = this.entry(id);
    if (!e) return;
    const f = footprint(e.k, e.r || 0), c = centerOf(e);
    const shape = new THREE.Shape();
    const hw = f.w / 2, hd = f.d / 2;
    shape.moveTo(-hw, -hd); shape.lineTo(hw, -hd); shape.lineTo(hw, hd); shape.lineTo(-hw, hd); shape.lineTo(-hw, -hd);
    const hole = new THREE.Path();
    hole.moveTo(-hw + 0.1, -hd + 0.1); hole.lineTo(-hw + 0.1, hd - 0.1); hole.lineTo(hw - 0.1, hd - 0.1); hole.lineTo(hw - 0.1, -hd + 0.1); hole.lineTo(-hw + 0.1, -hd + 0.1);
    shape.holes.push(hole);
    const ring = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#FFD23F', depthWrite: false, transparent: true, opacity: 0.95 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(c.x, 0.1 + (e.f === 1 ? UP_Y : 0), c.z);
    this.root.add(ring);
    this.sel = ring;
  }
  clearSel() { if (this.sel) { this.sel.removeFromParent(); this.sel.geometry.dispose(); this.sel = null; } }

  // 화면을 누른 곳의 칸 (집 안 좌표, 정수)
  cellAt(ray, up = false) {
    const pt = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), up ? -UP_Y : 0), pt)) return null;
    const l = this.toLocal(pt);
    return { x: l.x, z: l.z, cx: Math.floor(l.x), cz: Math.floor(l.z) };
  }
  // 누른 곳의 놓은 물건
  pickAt(ray) {
    const roots = [...this.itemRoot.children, ...(this.itemRootUp.visible ? this.itemRootUp.children : [])];
    const hits = ray.intersectObjects(roots, true);
    for (const h of hits) {
      if (h.object.userData.noPick) continue; // 스탠드 빛
      let o = h.object;
      while (o && !o.userData.pick) o = o.parent;
      if (o) return o.userData.pick;
    }
    return null;
  }

  // ---------- 걷기 ----------
  inRoom(x, z) { return this.areaAt(x, z) !== 'yard'; }
  resolve(p) {
    const l = this.toLocal(p);
    let { x, z } = l;
    const up = this.upOn && p.y > 1.3; // 2층 (2층 방과 층계참)
    const list = up ? [...this.upObs, ...this.itemObs.filter((o) => o.f === 1)] : [...this.baseObs, ...this.houseObs, ...this.itemObs.filter((o) => o.f !== 1)];
    for (const o of list) {
      if (o.c) {
        const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), min = o.r + PR;
        if (d < min && d > 1e-5) { x = o.x + (dx / d) * min; z = o.z + (dz / d) * min; }
        continue;
      }
      const lx = x - o.x, lz = z - o.z;
      const cx = Math.max(-o.hw, Math.min(o.hw, lx)), cz = Math.max(-o.hd, Math.min(o.hd, lz));
      const dx = lx - cx, dz = lz - cz, d = Math.hypot(dx, dz);
      if (d < PR) {
        if (d > 1e-5) { x = o.x + cx + (dx / d) * PR; z = o.z + cz + (dz / d) * PR; }
        else if (o.hw - Math.abs(lx) < o.hd - Math.abs(lz)) x = o.x + Math.sign(lx || 1) * (o.hw + PR);
        else z = o.z + Math.sign(lz || 1) * (o.hd + PR);
      }
    }
    if (up) {
      // 2층 방이나 층계참 안으로 (둘 가운데 가까운 쪽)
      const U = UP, Lg = LANDING, mg = 0.32;
      const inU = [Math.max(U.x0 + mg, Math.min(U.x1 - mg, x)), Math.max(U.z0 + mg, Math.min(U.z1 - mg, z))];
      const inL = [Math.max(Lg.x0 - 0.3, Math.min(Lg.x1 - mg, x)), Math.max(Lg.z0 + mg, Math.min(Lg.z1 - 0.1, z))];
      const dU = Math.hypot(inU[0] - x, inU[1] - z), dL = Math.hypot(inL[0] - x, inL[1] - z);
      [x, z] = dU <= dL ? inU : inL;
    } else {
      x = Math.max(WALK.x0, Math.min(WALK.x1, x));
      z = Math.max(WALK.z0, Math.min(WALK.z1, z));
    }
    p.x = x + HOME_O.x;
    p.z = z + HOME_O.z;
    return p;
  }
  // 마당에서 집을 돌아가는 길: 곧게 가다 집(지은 방과 복도)에 막히면 집 귀퉁이 바깥을 지나간다
  yardPath(P, Q) {
    const rs = this.rects || [];
    const d = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
    const hit = (p, q) => rs.some((r) => segHitsRect(p, q, r.x0 - 0.55, r.x1 + 0.55, r.z0 - 0.55, r.z1 + 0.55));
    if (!hit(P, Q)) return { pts: [], len: d(P, Q) };
    const nodes = [];
    for (const r of rs) {
      for (const [x, z] of [[r.x0 - 0.95, r.z0 - 0.95], [r.x1 + 0.95, r.z0 - 0.95], [r.x0 - 0.95, r.z1 + 0.95], [r.x1 + 0.95, r.z1 + 0.95]]) {
        const p = { x: Math.max(WALK.x0, Math.min(WALK.x1, x)), z: Math.max(WALK.z0, Math.min(WALK.z1, z)) };
        if (!rs.some((o) => p.x > o.x0 - 0.6 && p.x < o.x1 + 0.6 && p.z > o.z0 - 0.6 && p.z < o.z1 + 0.6)) nodes.push(p);
      }
    }
    const all = [P, ...nodes, Q], n = all.length;
    const dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
    dist[0] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === n - 1) break;
      done[u] = true;
      for (let w = 0; w < n; w++) {
        if (done[w] || hit(all[u], all[w])) continue;
        const nd = dist[u] + d(all[u], all[w]);
        if (nd < dist[w]) { dist[w] = nd; prev[w] = u; }
      }
    }
    if (dist[n - 1] === Infinity) return { pts: [], len: d(P, Q) };
    const pts = [];
    for (let i = prev[n - 1]; i > 0; i = prev[i]) pts.unshift(all[i]);
    return { pts, len: dist[n - 1] };
  }
  // 다른 방이나 마당으로 갈 때는 방문을 지나간다 (방과 방 사이 문, 방과 복도 사이 문, 현관, 내 방 옆문을 이은 길 가운데 가장 짧은 길)
  // 마당에서 걷는 몫은 집을 돌아가는 길로 잰다
  planRoute(from, to) {
    const A = this.toLocal(from), B = this.toLocal(to);
    if (this.upOn && from.y > 1.3) {
      // 2층: 2층 방과 층계참 사이는 문으로
      const inRoom = (q) => q.x < UP.x1;
      if (inRoom(A) === inRoom(B)) return [];
      const a = { x: UP.x1 - 0.75, z: UP_DOOR.c }, b = { x: UP.x1 + 0.75, z: UP_DOOR.c };
      const pts = inRoom(A) ? [a, b] : [b, a];
      return pts.map((q) => ({ x: q.x + HOME_O.x, z: q.z + HOME_O.z }));
    }
    const a = this.areaAt(A.x, A.z), b = this.areaAt(B.x, B.z);
    const out = (pts) => pts.map((p) => ({ x: p.x + HOME_O.x, z: p.z + HOME_O.z }));
    const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
    const leg = (area, p, q) => (area === 'yard' ? this.yardPath(p, q) : { pts: [], len: dist(p, q) });
    if (a === b) return a === 'yard' ? out(this.yardPath(A, B).pts) : [];
    const open = [{ area: a, p: A, cost: 0, path: [] }];
    const seen = new Map();
    let done = null;
    while (open.length) {
      open.sort((x, y) => x.cost - y.cost);
      const cur = open.shift();
      if (done && cur.cost >= done.total) break;
      if (cur.area === b) {
        const lg = leg(b, cur.p, B);
        const total = cur.cost + lg.len;
        if (!done || total < done.total) done = { total, path: [...cur.path, ...lg.pts] };
        continue;
      }
      const key = `${cur.area}|${cur.p.x}|${cur.p.z}`;
      if (seen.has(key) && seen.get(key) <= cur.cost) continue;
      seen.set(key, cur.cost);
      for (const d of this.areaDoors) {
        let p1, p2, nx;
        if (d.a === cur.area) { p1 = d.pa; p2 = d.pb; nx = d.b; } else if (d.b === cur.area) { p1 = d.pb; p2 = d.pa; nx = d.a; } else continue;
        const lg = leg(cur.area, cur.p, p1);
        open.push({ area: nx, p: p2, cost: cur.cost + lg.len + dist(p1, p2), path: [...cur.path, ...lg.pts, p1, p2] });
      }
    }
    if (!done) return [];
    return out(done.path);
  }
  // 집 주방에서 요리할 때: 조리대 앞을 가리는 주방 가구를 잠깐 감춘다 (요리를 마치면 다시 보인다)
  cookHide(on) {
    const ks = spaces().find((s) => s.id === 'kitchen');
    for (const it of this.items.values()) {
      if (!it.obj) continue;
      if (!on) { if (it.cookHidden) { it.obj.visible = true; it.cookHidden = false; } continue; }
      if (!ks) continue;
      const c = centerOf(it.e), at = cookAt(ks);
      const front = c.z > at.z - 0.2 && Math.abs(c.x - (at.x + 0.6)) < 3.4; // 카메라와 조리대 사이
      const fridge = c.x < ks.x0 + 1.6 && c.z < at.z - 0.7; // 마음대로 요리할 때 냉장고가 나오는 왼쪽 뒤
      if (c.x > ks.x0 && c.x < ks.x1 && (front || fridge) && it.obj.visible) { it.obj.visible = false; it.cookHidden = true; }
    }
  }
  spawn() { return this.toWorld(0, 5.6); }
  // 물건 옆 설 자리 (앞쪽)
  standBy(id) {
    const e = this.entry(id);
    if (!e) return null;
    const c = centerOf(e), f = footprint(e.k, e.r || 0);
    const r = e.r || 0;
    const dir = [[0, 1], [1, 0], [0, -1], [-1, 0]][r];
    const reach = (r % 2 ? f.w : f.d) / 2 + 0.55;
    const p = this.toWorld(c.x + dir[0] * reach, c.z + dir[1] * reach);
    if (e.f === 1) p.y = UP_Y; // 2층 물건은 2층에서 다가간다
    return { pos: p, face: this.toWorld(c.x, c.z) };
  }
  // 자리 높이가 몇 가지인지 (2층 침대는 아래 칸과 위 칸 둘, 나머지는 하나, 앉을 수 없으면 0)
  restLevels(id) { const e = this.entry(id), R = REST[e && e.k]; return !R ? 0 : R.upper ? 2 : 1; }
  // 앉거나 눕는 가구: 침대(눕기), 소파·의자·마당 벤치(앉기). 물건 안 좌표(lx, y, lz)와 일어서는 자리들
  // level 1은 2층 침대 위 칸: 사다리 옆에 서서(out) 사다리 앞(climb.base)에서 발 높이 climb.top까지 오른 뒤 눕는다
  restSpot(id, from, level = 0) {
    const e = this.entry(id);
    const R = REST[e && e.k];
    if (!R) return null;
    const c = centerOf(e), rotY = -(e.r || 0) * Math.PI / 2;
    const co = Math.cos(rotY), sn = Math.sin(rotY);
    const at = (lx, lz) => { const w = this.toWorld(c.x + lx * co + lz * sn, c.z - lx * sn + lz * co); if (e.f === 1) w.y = UP_Y; return w; }; // 2층 가구는 2층 높이에서 막힘을 본다
    const near = (list) => {
      // 벽이나 다른 물건에 막히지 않은 곳 가운데 가까운 곳
      const ok = list.filter((p) => { const q = p.clone(); this.resolve(q); return q.distanceTo(p) < 0.05; });
      const pool = ok.length ? ok : list;
      if (from) pool.sort((a, q) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(q.x - from.x, q.z - from.z));
      return pool[0];
    };
    if (level === 1 && R.upper) {
      const U = R.upper, sx = R.seats[0][0], sz = R.seats[0][1], sp = at(sx, sz);
      // 사다리 옆이 벽이나 다른 물건에 막혔으면 침대 발치 쪽에서 오른다
      const sideOk = near([at(U.side[0], U.side[1])]);
      const q = sideOk.clone(); this.resolve(q);
      const fromSide = q.distanceTo(sideOk) < 0.05;
      const out = fromSide ? sideOk : at(U.ladder[0] - 0.27, R.front);
      const base = fromSide ? at(U.ladder[0], U.ladder[1]) : at(U.ladder[0] - 0.27, 1.5);
      const yaw = Math.atan2(base.x - out.x, base.z - out.z);
      const fy = e.f === 1 ? UP_Y : 0;
      if (fy) { out.y = fy; base.y = fy; }
      return { x: sp.x, y: U.y + fy, z: sp.z, rot: rotY, lie: true, out, level: 1, climb: { base, top: U.top + fy, yaw } };
    }
    const seats = R.seats.map(([lx, lz, tn, oz]) => ({ pos: at(lx, lz), lx, lz, tn, oz }));
    if (from) seats.sort((a, q) => Math.hypot(a.pos.x - from.x, a.pos.z - from.z) - Math.hypot(q.pos.x - from.x, q.pos.z - from.z));
    const seat = seats[0];
    // 식탁 의자처럼 일어설 곳을 따로 준 자리는 의자 뒤, 막혔으면 식탁 바깥 옆으로
    const outs = R.lie ? [at(R.side, seat.lz), at(-R.side, seat.lz), at(seat.lx, R.front)]
      : seat.oz != null ? [at(seat.lx, seat.oz), at(Math.sign(seat.lx || 1) * 1.4, seat.lz)] : [at(seat.lx, R.front)];
    const fy = e.f === 1 ? UP_Y : 0, outP = near(outs);
    if (fy) outP.y = fy;
    return { x: seat.pos.x, y: R.y + fy, z: seat.pos.z, rot: rotY + (seat.tn ?? R.turn ?? 0), lie: !!R.lie, out: outP, swing: R.swing ? id : null };
  }
  // 그네 타기: want는 흔들리는 크기(라디안, 0.25~1). null을 주면 내려서 다시 살랑살랑 흔들린다.
  // 지금 타는 상태({ amp, want, phase })를 돌려준다. 그네가 아니면 null
  ride(id, want) {
    const it = this.items.get(id);
    if (!it || !it.anim || !it.anim.swing) return null;
    if (want === null) { it.ride = null; return null; }
    if (want === undefined) return it.ride || null; // 지금 상태만 본다
    if (!it.ride) {
      const ang = it.anim.swing.rotation.x; // 지금 기운 데서 이어서 흔든다
      it.ride = { amp: Math.abs(ang), want: SWING_REST, phase: (Math.PI / 2) * (ang < 0 ? -1 : 1) };
    }
    it.ride.want = Math.max(SWING_REST, Math.min(SWING_MAX, want));
    return it.ride;
  }
  rider(id) { const it = this.items.get(id); return (it && it.anim && it.anim.rider) || null; }
  // 누르면 움직이는 가구: 냉장고 문, 싱크대 물, 텔레비전 켜고 끄기, 지구본 빨리 돌리기
  poke(id) {
    const it = this.items.get(id);
    if (!it || !it.anim) return null;
    const a = it.anim;
    if (a.lamp) return this.toggleLamp(id) ? 'lamp-on' : 'lamp-off'; // 스탠드와 정원등 켜고 끄기 (2026-12-16)
    if (a.door) { it.openT = 2.6; return 'fridge'; }
    if (a.water) { it.waterT = 2.2; return it.e.k === 'h_washbasin' ? 'basin' : 'sink'; }
    if (a.flush) { it.flushT = 2.4; return 'flush'; }
    if (a.tub) { it.tubT = 3; return 'tub'; }
    if (a.shower) { it.showerT = 3.5; return 'shower'; }
    if (a.drum) { it.drumT = 3.5; return 'laundry'; }
    if (a.tv) { it.tvOff = !it.tvOff; a.tv.material = tvMat(!it.tvOff); return it.tvOff ? 'tv-off' : 'tv-on'; }
    if (a.spin) { it.spinT = 2.5; return 'globe'; }
    return null;
  }
  // 미끄럼틀 타는 길 (집 장면 좌표): 사다리 아래(foot), 사다리 위(top), 미끄럼판 위·아래에 앉은 뿌리 자리(s0, s1), 내려서는 곳(exit), 보는 쪽(rot)
  slidePath(id) {
    const e = this.entry(id);
    if (!e || e.k !== 'y_slide') return null;
    const c = centerOf(e), rotY = -(e.r || 0) * Math.PI / 2;
    const co = Math.cos(rotY), sn = Math.sin(rotY);
    const at = (lx, y, lz) => { const w = this.toWorld(c.x + lx * co + lz * sn, c.z - lx * sn + lz * co); w.y = y; return w; };
    // 판 위에 앉은 자리: 판 가운데 + 판을 따라 s만큼 + 판 바깥쪽(n)으로 판 두께 반, 뿌리는 앉는 면에서 0.26 아래
    const th = SLIDE_TILT, chute = (sAlong) => at(0, SLIDE_C.y - Math.sin(th) * sAlong - Math.cos(th) * 0.23, SLIDE_C.z + Math.cos(th) * sAlong - Math.sin(th) * 0.23);
    return { foot: at(0, 0, -1.95), bottom: at(0, 0, -1.62), top: at(0, 1.46, -1.12), s0: chute(-0.95), s1: chute(1.12), exit: at(0, 0, 1.95), rot: rotY, tilt: th };
  }
  // 사다리 아래까지 가는 길 (마지막 사다리 아래는 빼고): 방 안에서 오면 방문을 지나고, 미끄럼틀 앞이나 옆에서 오면 옆으로 돌아간다
  slideRoute(id, from) {
    const e = this.entry(id), P = this.slidePath(id);
    if (!P) return [];
    const pts = this.planRoute(from, P.foot);
    const c = centerOf(e), rotY = -(e.r || 0) * Math.PI / 2, co = Math.cos(rotY), sn = Math.sin(rotY);
    const at = (lx, lz) => this.toWorld(c.x + lx * co + lz * sn, c.z - lx * sn + lz * co);
    const l = this.toLocal(pts.length ? pts[pts.length - 1] : from), dx = l.x - c.x, dz = l.z - c.z;
    const lx = dx * co - dz * sn, lz = dx * sn + dz * co; // 미끄럼틀 안 좌표
    if (lz > -1.75 && !(Math.abs(lx) > 1.0 && lz < -1.2)) {
      const sx = lx >= 0 ? 1 : -1;
      if (Math.abs(lx) < 1.0) pts.push(at(sx * 1.2, Math.min(2.3, Math.max(-1.6, lz))));
      pts.push(at(sx * 1.2, -1.95));
    }
    return pts;
  }
  slideNear(x, z) {
    let best = null, bd = 2.6;
    for (const it of this.items.values()) {
      if (it.e.k !== 'y_slide') continue;
      const c = centerOf(it.e), d = Math.hypot(c.x - x, c.z - z);
      if (d < bd) { bd = d; best = it.e.id; }
    }
    return best;
  }
  // 집 안 좌표 (x, z)에서 가장 가까운 그네 (2.5칸 안)
  swingNear(x, z) {
    let best = null, bd = 2.5;
    for (const it of this.items.values()) {
      if (!it.anim || !it.anim.swing) continue;
      const c = centerOf(it.e), d = Math.hypot(c.x - x, c.z - z);
      if (d < bd) { bd = d; best = it.e.id; }
    }
    return best;
  }
  plantStand(id) {
    const e = this.entry(id);
    if (!e) return null;
    const c = centerOf(e);
    // 밭 아래쪽(남쪽) 길에서 본다. 상자 텃밭에 심은 것은 그 텃밭 아래쪽에서
    const bed = bedAt(this.layout, e.x, e.z);
    const z1 = bed ? bed.z + footprint(bed.k, bed.r || 0).d : GARDEN.z1;
    return { pos: this.toWorld(c.x, z1 + 0.45), face: this.toWorld(c.x, c.z) };
  }

  // ---------- 움직임 ----------
  update(dt) {
    this.t += dt;
    const uw = this.upWant(); // 2층은 2층에 있거나 2층을 꾸밀 때, 마당에서 볼 때만
    if (this.upG) this.upG.visible = uw;
    this.itemRootUp.visible = uw;
    for (const it of this.items.values()) {
      const a = it.anim;
      if (!a) continue;
      if (a.swing) {
        const rd = it.ride;
        if (rd) {
          // 누가 타고 있으면: 구를수록(want) 높이 흔들리고, 가만히 있으면 조금씩 낮아진다
          rd.want = Math.max(SWING_REST, rd.want - dt * 0.035);
          rd.amp += (rd.want - rd.amp) * Math.min(1, dt * 0.9);
          rd.phase += dt * SWING_W;
          a.swing.rotation.x = rd.amp * Math.sin(rd.phase);
        } else a.swing.rotation.x = Math.sin(this.t * 1.6 + it.e.x) * 0.28;
      }
      if (a.drops) a.drops.children.forEach((d, i) => {
        const k = ((this.t * 0.9 + i / 6) % 1);
        const ang = (i / 6) * Math.PI * 2;
        d.position.set(Math.cos(ang) * k * 0.45, 1.15 + Math.sin(k * Math.PI) * 0.35 - k * 0.6, Math.sin(ang) * k * 0.45);
      });
      if (a.sway) a.sway.rotation.z = Math.sin(this.t * 1.2 + it.e.x) * 0.08;
      if (a.spin) a.spin.rotation.y += dt * (it.spinT > 0 ? 3.5 : 0.45);
      if (it.spinT > 0) it.spinT -= dt;
      if (a.clock) {
        // 이 기기의 지금 시각
        const d = new Date();
        const mins = d.getMinutes() + d.getSeconds() / 60;
        a.clock.minute.rotation.z = -(mins / 60) * Math.PI * 2;
        a.clock.hour.rotation.z = -(((d.getHours() % 12) + mins / 60) / 12) * Math.PI * 2;
        a.clock.pend.rotation.z = Math.sin(this.t * Math.PI) * 0.22; // 한 번 오가는 데 2초
      }
      if (a.fish) a.fish.forEach((f) => {
        const u = f.userData, k = Math.sin(this.t * u.sp + u.ph);
        f.position.x = k * 0.58;
        f.position.y = u.y + Math.sin(this.t * 1.7 + u.ph) * 0.04;
        f.rotation.y = Math.cos(this.t * u.sp + u.ph) >= 0 ? 0 : Math.PI;
      });
      if (a.bubbles) a.bubbles.children.forEach((b, i) => {
        const k = ((this.t * 0.45 + i / 5) % 1);
        b.position.set(Math.sin(k * 9 + i) * 0.03, 0.72 + k * 0.62, 0);
      });
      if (a.flame) a.flame.children.forEach((f, i) => { f.scale.set(1, 0.85 + Math.abs(Math.sin(this.t * (7 + i * 2.3) + i)) * 0.35, 1); });
      if (a.door) {
        if (it.openT > 0) it.openT -= dt;
        const want = it.openT > 0 ? 1.7 : 0;
        a.door.rotation.y += (want - a.door.rotation.y) * Math.min(1, dt * 7);
      }
      if (a.water) {
        if (it.waterT > 0) it.waterT -= dt;
        a.water.visible = it.waterT > 0;
        if (a.water.visible) a.water.scale.x = a.water.scale.z = 0.85 + Math.random() * 0.3;
      }
      // 화장실: 변기 물 내리기(소용돌이), 욕조(오리가 둥실, 누르면 거품이 올라온다), 샤워기 물줄기, 세탁기 빨래
      if (a.flush) {
        if (it.flushT > 0) it.flushT -= dt;
        const on = it.flushT > 0;
        a.flush.swirl.visible = on;
        if (on) {
          a.flush.swirl.rotation.y += dt * 9;
          const k = Math.max(0, it.flushT) / 2.4;
          a.flush.swirl.scale.setScalar(0.4 + k * 0.8);
          a.flush.water.position.y = 0.425 - Math.sin(k * Math.PI) * 0.03;
        } else a.flush.water.position.y = 0.425;
      }
      if (a.tub) {
        const d = a.tub.duck, busy = it.tubT > 0;
        d.position.y = 0.55 + Math.sin(this.t * (busy ? 5 : 1.6) + it.e.x) * (busy ? 0.035 : 0.015);
        d.rotation.y = Math.sin(this.t * 0.5 + it.e.z) * 0.6 + (busy ? Math.sin(this.t * 4) * 0.3 : 0);
        if (it.tubT > 0) it.tubT -= dt;
        a.tub.bub.visible = busy;
        if (busy) a.tub.bub.children.forEach((b, i) => {
          const k = ((this.t * 0.6 + i / 9) % 1);
          b.position.set(Math.sin(i * 2.3) * 0.5 + Math.sin(k * 6 + i) * 0.05, 0.55 + k * 1.1, Math.cos(i * 1.7) * 0.9);
          b.scale.setScalar(1 - k * 0.5);
        });
      }
      if (a.shower) {
        if (it.showerT > 0) it.showerT -= dt;
        a.shower.visible = it.showerT > 0;
        if (a.shower.visible) a.shower.children.forEach((d) => {
          const k = ((this.t * 1.8 + d.userData.ph) % 1);
          d.position.set(d.userData.dx * (1 + k * 2), 1.88 - k * 1.75, d.userData.dz * (1 + k * 2) + k * 0.1);
        });
      }
      if (a.drum) {
        if (it.drumT > 0) it.drumT -= dt;
        a.drum.rotation.z -= dt * (it.drumT > 0 ? 9 : 0);
      }
    }
    if (tvTex) tvTex.offset.x = (this.t * 0.02) % 1;
    this.tickRest(dt);
    this.tickFx(dt);
    this.tickGardenFx(dt);
    this.fadeShell(dt);
    this.plantTick = (this.plantTick || 0) - dt;
    if (this.plantTick <= 0) { this.plantTick = 20; this.refreshPlants(); }
    if (this.ghost) this.ghost.mat.opacity = 0.45 + Math.sin(this.t * 6) * 0.12;
  }
}
