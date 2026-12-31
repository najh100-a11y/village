// 진숲 어린이 마을 — 3D 마을
import * as THREE from './three.module.min.js';
import { Avatar, toon, toonGradient } from './avatar.js';
import { randomAvatar, colorOf, shade } from './face.js';
import { mergeStatic, Instancer } from './merge.js';
import { Park, RIDE_IDS, resetLimbs } from './park.js';
import { Critters, Follower, PET_ITEMS, CARE_SEC } from './critters.js';
import { WeatherFx } from './weatherfx.js';
import { Pool, inPool, waterDY, SWIM_Y, swimPose, STROKES, LOUNGER, TUBES, TUBE_Y, tubePose, setTube } from './pool.js';
import { regionOf, clampWalk, WORLD_CENTER, WORLD_HALF, route, PARK_ISLE, pierPoint, landF, landOldF, landLoop, LAND_BOX, RING_ROAD, AVENUES, DISTRICTS, CAVE_HILL, TOWN_R, onRoad, segDist, walkable, WALK_IN, JETTY, HARBOR, onHarbor, NEW_DISTRICTS, POOL_ISLE, groundY, onFlat, onCafe, onSing, onPhoto, onSchool, onGym, MAP_CENTER, HILL, hillY, OUT_ISLES, outById } from './isles.js';
import { Portals, crossed, arrival, FAR } from './portals.js';
import { installBend, setBend, bendOff, keepBend, bendDrop, bendHit, tessellate, BEND_K } from './bend.js';
import { dressPet, undress } from './petwear.js';
import { WALK_GOAL } from './petwear-data.js';
import { Focus } from './focus.js';
import { POOL } from './pool.js';
// 줌: 1이 처음 시점. 마을은 1.6, 놀이기구는 2.0을 넘으면 지도 보기로 바뀌기 시작해 MAP_ZOOM에서 섬 전체가 보인다
const MAP_ZOOM = 4;
const mapFrom = (mode) => (mode === 'game' ? 2.0 : 1.6);
import { Bugs, makeBug } from './bugs.js';
import { Fireworks } from './fireworks.js';
import { HomeSpace, HOME_O, buildCrop } from './home.js';
import { buildCottage, HOUSE_STYLES, lookOf, roofColor } from './houses.js';
import { centerOf, UP_Y, STAIR, STAIR_BOTTOM, STAIR_TOP } from './homeitems.js';
import { Villagers } from './villagers.js';
import { Sea } from './sea.js';
import { Beach, makeShovel, digPoseAt, remoteDigPose, DIG_SPOTS } from './beach.js';
import { buildBoardIsle, BG_TABLES, BG_GAPS } from './boardisle.js';
import { buildHideIsle, HS_SPOTS } from './hideisle.js';
import { buildNbrIsle, nbRoadPoints } from './nbrisle.js';
import { buildRaceIsle, raceRoadPoints } from './raceisle.js';
import { buildFieldIsle, fieldRoadPoints } from './fieldisle.js';
import { buildWorksIsle } from './worksisle.js';
import { buildFirmsIsle } from './firmsisle.js';
import { buildLabels } from './labels.js';
import { applyLook } from './look.js';
import { loadPacks, hasPack, put as putModel } from './models.js';
import { townHouse, palette } from './townkit.js';
import { buildFoodIsle } from './foodisle.js';
import { Getbol, makeHomi } from './getbol.js';
import { buildCafe, makeCup } from './cafeisle.js';
import { buildSingRoom } from './singroom.js';
import { buildPhotoStudio } from './photoisle.js';
import { buildSchool } from './schoolisle.js';
import { buildTdHouse, buildTdNotice } from './tdhouse.js';
import { TD_ON } from './tddate.js';
import { JOB_ICON } from './career-data.js';
import { buildHillIsle, hillRoadPoints } from './hillisle.js';
import { buildGym } from './gymisle.js';
import { buildSwimBeach, swimBeachPoints, LOUNGE_RY } from './swimbeach.js';
import { leanTexture } from './lean.js';
import { buildPraySpot, sendPrayer } from './pray.js';
import { buildSandPlots } from './sandbox.js';
import { buildSurfBeach, surfRoadPoints } from './surfbeach.js';
import { buildSnowPark, snowRoadPoints } from './snowpark.js';
import { CUP_SEC } from './cafe-data.js';
import { onBakery, HUNGRY_SPEED } from './food-data.js';
import { buildAirIsle } from './airisle.js';
import { buildTurtleSpot } from './turtle.js';
import { airRoadPoints } from './air-data.js';
import { onWorks } from './works-data.js';
import { onFirms, onRoad9 } from './firms-data.js';
import { createBirdTree } from './birdtree.js';
import { createCarLot } from './carlot.js';
import { createLightYard } from './lightyard.js';
import { createPathYard } from './pathyard.js';
import { createBoatPier } from './boatpier.js';
import { createBalloonField } from './balloonfield.js';
import { onOil, isEngine } from './oil-data.js';
import { buildOilIsle, oilRoadPoints } from './oilisle.js';
import { buildOutIsles } from './outisles.js';
import { buildStoreIsle, storeRoadPoints } from './storeisle.js';
import { BOARD_ISLE, HIDE_ISLE, NBR_ISLE } from './isles.js';
import { attachRide, detachRide, spinRide, vehSpeed, isMountId, planSeats } from './vehicles.js';
import { Xmas, XMAS_ON, xmasTick } from './xmas.js';
// 내 집(따로 된 장면) 근처 좌표인지: 마을 친구와 동물은 늘 마을 좌표라서 좌표로 가른다
const EMPTY_SPEED = 5.2; // 기름이 떨어진 차 (걷는 빠르기)
// 문으로만 가는 섬의 시내 쪽 문 앞 (나무와 꽃을 심지 않는다)
const nearOutDoor = (x, z, pad = 0) => OUT_ISLES.some((o) => { const a = (o.town * Math.PI) / 180; return segDist(x, z, Math.cos(a) * 33, Math.sin(a) * 33, Math.cos(a) * 38.6, Math.sin(a) * 38.6) < 3.6 + pad; });
const nearHome = (p) => Math.abs(p.x - HOME_O.x) < 200 && Math.abs(p.z - HOME_O.z) < 200;

const PR = 0.42; // 사람 충돌 반지름
const NO_OBS = [];
const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

function rng(seed) {
  let s = seed % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const FRUIT_NAMES = ['사과', '감', '복숭아'];
const FRUIT_COLS = ['#EF6461', '#F49A4C', '#F6A2C4'];
// 벤치에 앉은 자세
const benchPose = (av) => {
  av.legs[0].rotation.x = av.legs[1].rotation.x = -1.45;
  av.arms[0].rotation.x = av.arms[1].rotation.x = -0.4;
};
// 진숲 쉼터: 잔을 들고 앉아 있으면 7초에 한 번 홀짝 마신다
const sipPose = (av, dt, t) => {
  benchPose(av);
  const k = t % 7;
  if (k < 1.3) av.arms[1].rotation.x = -0.4 - Math.sin((k / 1.3) * Math.PI) * 1.75;
};
sipPose.sip = true;
// 미끄럼틀: 사다리를 오르고(climb) 꼭대기에 앉았다가(sit) 미끄러져 내려와(slide) 앞에 폴짝 내려선다(hop). 초 단위
const SLIDE_T = { climb: 1.15, sit: 0.4, slide: 1.05, hop: 0.35 };
const climbPose = (av) => {
  const s = Math.sin(av.time * 10);
  av.arms[0].rotation.x = -2.5 + s * 0.45; av.arms[1].rotation.x = -2.5 - s * 0.45;
  av.legs[0].rotation.x = -0.55 - s * 0.45; av.legs[1].rotation.x = -0.55 + s * 0.45;
};
const slidePose = (av) => { av.legs[0].rotation.x = av.legs[1].rotation.x = -1.45; av.arms[0].rotation.x = av.arms[1].rotation.x = -2.75; };
// 걷기와 달리기 빠르기 (초당)
const WALK_SPEED = 5.2, RUN_SPEED = 8.6;
// 밖에서 보는 시점 세 단계 (2026-12-24): e 처음 각도(40도)에 더할 각도, d 거리 배율, a 주민 앞을 더 보는 거리, k 땅이 휘는 세기 배율.
// 0 낮게(27도, 하늘과 지평선이 크게 보인다), 1 보통(37도), 2 위에서(63도, 땅이 거의 평평하다)
const TILTS = [{ e: -0.23, d: 0.86, a: 2.2, k: 1 }, { e: -0.055, d: 0.94, a: 3.0, k: 1 }, { e: 0.4, d: 1.0, a: 1.2, k: 0.35 }];
const CALM = matchMedia('(prefers-reduced-motion: reduce)'); // 기기에서 '동작 줄이기'를 켜면 화면이 저절로 돌지 않는다
const STICK_R = 56; // 걷기 손잡이 반지름 (px). 누르는 자리는 둘레로 40px 더 넓다 (index.html .stick::before)
const SKY_WHITE = new THREE.Color('#FFFFFF');
const TILT_HOME = { e: 0, d: 1, a: 3.2, k: 0 };
// 선베드에 누운 자세: 낮은 등받이에 기대 다리를 뻗고 두 손은 배 위에 모은다.
// 뿌리(root)를 엉덩이 자리에 두고, 몸(발이 원점)을 lean만큼 뒤로 눕힌 뒤 엉덩이가 뿌리에 오도록 당긴다
const LIE = { lean: Math.PI / 2 - LOUNGER.back, legs: 0.36, y: 0.73, z: 0.08 };
const HIP_Y = 0.36;
// 애완동물 안아 주기: 두 팔을 앞으로 모아 가슴에 안는다
const hugPose = (av) => {
  av.arms[0].rotation.x = av.arms[1].rotation.x = -1.15;
  av.arms[0].rotation.z = 0.6; av.arms[1].rotation.z = -0.6;
  if (av.head) av.head.rotation.x = 0.18;
};
// 먹이 주기: 앞에 그릇을 내려놓는다 (st.t: 지난 시간)
const feedPose = (st) => (av) => {
  const down = st.t < 0.9 ? Math.sin(Math.min(1, st.t / 0.9) * Math.PI) : 0;
  av.arms[1].rotation.x = -0.4 - down * 0.9;
  av.arms[0].rotation.x = -0.2 - down * 0.5;
  if (av.head) av.head.rotation.x = 0.15 + down * 0.35;
};
const CARE_POSE_SEC = { hug: CARE_SEC.hug, feed: 1.0 }; // 내 주민이 그 자세로 있는 시간 (먹이는 그릇만 놓으면 끝)
const liePose = (av) => {
  const th = LIE.lean, b = av.body;
  b.rotation.set(-th, 0, 0);
  b.position.set(0, -HIP_Y * Math.cos(th), HIP_Y * Math.sin(th));
  av.legs[0].rotation.x = av.legs[1].rotation.x = -Math.PI / 2 + th + LIE.legs;
  av.legs[0].rotation.z = av.legs[1].rotation.z = 0;
  av.arms[0].rotation.x = av.arms[1].rotation.x = -0.62; // 두 손을 배 위에 모은다
  av.arms[0].rotation.z = 0.5; av.arms[1].rotation.z = -0.5;
  if (av.head) { av.head.rotation.x = 0.25; av.head.rotation.y = -0.7; } // 얼굴을 왼쪽(남쪽, 카메라 쪽)으로 돌린다
};
liePose.lie = true;
// 내 집 침대에 누운 자세: 베개를 베고 얼굴은 위를 본다
const bedPose = (av) => {
  liePose(av);
  if (av.head) { av.head.rotation.x = 0.3; av.head.rotation.y = 0; }
  av.arms[0].rotation.x = av.arms[1].rotation.x = -0.5;
};
bedPose.lie = true;
// 손에 든 열매 (모양은 같이 쓴다)
let handFruitGeo = null;
function handFruit(c) {
  if (!handFruitGeo) handFruitGeo = { f: new THREE.SphereGeometry(0.13, 12, 10), stem: new THREE.CylinderGeometry(0.012, 0.012, 0.07, 5), leaf: new THREE.SphereGeometry(0.05, 8, 6) };
  const g = new THREE.Group();
  const fm = new THREE.Mesh(handFruitGeo.f, toon(FRUIT_COLS[c] || FRUIT_COLS[0]));
  fm.position.y = -0.06;
  g.add(fm);
  const st = new THREE.Mesh(handFruitGeo.stem, toon('#6B4429'));
  st.position.y = 0.03;
  g.add(st);
  const lf = new THREE.Mesh(handFruitGeo.leaf, toon('#6CC24A'));
  lf.scale.set(1.4, 0.4, 0.8);
  lf.position.set(0.04, 0.05, 0);
  g.add(lf);
  g.userData.isFruit = true;
  return g;
}
// 열매 먹는 자세: 위로 손을 뻗어 따고, 입 앞으로 가져와 냠냠 (e.t: 먹기 시작한 뒤 지난 시간)
function eatPose(e) {
  const f = (av) => {
    const k = e.t || 0;
    if (k < 0.45) { av.arms[1].rotation.x = -2.6; av.arms[1].rotation.z = 0.1; return; }
    const bite = Math.max(0, Math.sin(k * 11)) * 0.18;
    av.arms[1].rotation.x = -1.5 + bite;
    av.arms[1].rotation.z = -0.25;
    av.arms[0].rotation.x = -0.3;
    av.head.rotation.x = bite * 0.6;
  };
  f.eat = true;
  return f;
}
// 친구가 열매를 먹을 때 (내 화면에서는 같은 동작을 되풀이)
function remoteEatPose() {
  const e = { t: 0.5 };
  const pose = eatPose(e);
  const f = (av, dt) => { e.t += dt; if (e.t > 2.3) e.t = 0.5; pose(av); };
  f.eat = true;
  return f;
}
// 곤충 그물 (손에 든다). hoop에 잡은 곤충을 넣어 보여 준다
function makeNet() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.3, 6), toon('#C99862'));
  pole.position.y = 0.65;
  g.add(pole);
  const hoop = new THREE.Group();
  hoop.position.y = 1.48;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 6, 20), toon('#5FA9E0'));
  hoop.add(ring);
  const bagMat = new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: toonGradient(), transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  bagMat.userData.own = true;
  const bag = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 14, 1, true), bagMat);
  bag.rotation.x = Math.PI / 2;
  bag.position.z = -0.17;
  hoop.add(bag);
  g.add(hoop);
  g.rotation.x = 1.9;
  g.userData.isNet = true;
  g.userData.hoop = hoop;
  return g;
}
function disposeObj(o) {
  o.traverse((x) => {
    if (x.geometry) x.geometry.dispose();
    const mt = x.material;
    if (mt && mt.userData && mt.userData.own) mt.dispose();
  });
}
// 그물질: 들었다가 휙 내리고, 잡으면 그물을 번쩍 든다
function netPose(n) {
  const f = (av, dt, t) => {
    const k = n.t || 0;
    let a;
    if (k < 0.2) a = -1.2 - (k / 0.2) * 1.5;
    else if (k < 0.4) a = -2.7 + ((k - 0.2) / 0.2) * 1.9;
    else if (n.hit) a = -2.8 + Math.sin(t * 9) * 0.12;
    else a = -0.9;
    av.arms[1].rotation.x = a;
    av.arms[1].rotation.z = 0.05;
    av.arms[0].rotation.x = n.hit && k > 0.4 ? -2.6 : -0.4;
    av.arms[0].rotation.z = n.hit && k > 0.4 ? -0.3 : -0.2;
  };
  f.net = true;
  return f;
}
const netIdlePose = (av) => { av.arms[1].rotation.x = -1.2; av.arms[1].rotation.z = 0.05; };
// 관광버스에 함께 탄 친구: 의자에 앉아 다리를 앞으로 뻗고, 두 손은 무릎 위에 (높이는 버스 모형의 paxLift)
const busSitPose = (av) => {
  av.body.position.set(0, BUS_LIFT, 0.04);
  av.body.rotation.x = 0;
  av.legs[0].rotation.x = av.legs[1].rotation.x = -1.45;
  av.arms[0].rotation.x = av.arms[1].rotation.x = -0.55;
  av.arms[0].rotation.z = 0.12; av.arms[1].rotation.z = -0.12;
};
const BUS_LIFT = 0.78;
netIdlePose.net = true;
function m(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, mat, x, y, z) => m(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 20) => m(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const ball = (r, mat, x, y, z, seg = 18) => m(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.66 | 0)), mat, x, y, z);

function prism(width, height, depth, mat) {
  const s = new THREE.Shape();
  s.moveTo(-width / 2, 0);
  s.lineTo(width / 2, 0);
  s.lineTo(0, height);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return m(g, mat);
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function signTexture(text, { bg = '#8B5E3C', fg = '#FFF6E0', border = '#6B4429', sub = '', w = 512, h = 144 } = {}) {
  const draw = (ctx) => {
    ctx.fillStyle = border;
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, 34); ctx.fill();
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(9, 9, w - 18, h - 18, 28); ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = sub ? 58 : 66;
    ctx.font = `${size}px ${FONT}`;
    while (ctx.measureText(text).width > w - 60 && size > 30) { size -= 2; ctx.font = `${size}px ${FONT}`; }
    ctx.fillText(text, w / 2, sub ? h * 0.4 : h / 2 + 3);
    if (sub) {
      ctx.font = `30px ${FONT}`;
      ctx.globalAlpha = 0.85;
      ctx.fillText(sub, w / 2, h * 0.78);
    }
  };
  return leanTexture(canvasTexture(w, h, draw), draw); // 올린 뒤 그림판 메모리를 돌려준다 (2026-12-29, js/lean.js)
}

function signMesh(text, width, opts) {
  const tex = signTexture(text, opts);
  const h = width * ((opts?.h || 144) / (opts?.w || 512));
  const mat = new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() });
  const o = m(new THREE.BoxGeometry(width, h, 0.08), [toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), toon('#6B4429'), mat, toon('#6B4429')]);
  o.userData.signMat = mat;
  return o;
}

// 시내 길: 꺾은선 목록 (x, z). 2026-12 새 지도: 예전 섬 다리로 가던 길은 둘레 길(반지름 31) 안쪽 가장자리에서 끝나고,
// 둘레 길에서 큰길(isles.js AVENUES)이 구역 문으로 간다
export const PATHS = [
  [[0, 28.6], [0, 6], [0, 1]], // 남쪽: 놀이동산 큰길로
  [[-2.5, -5.5], [-6.5, -7.8], [-9.3, -9.4]],
  [[2.5, -5.5], [6.5, -7.8], [9.3, -9.4]],
  [[0, -7], [0, -12], [0, -17.4]],
  [[-4.5, -1.2], [-9, 1.2], [-13.6, 4.2]],
  [[4.5, -1.2], [9, 1.0], [13.7, 4.1]],
  [[0, 10.5], [-3, 11.7], [-5.4, 12.7]], // 연못 낚시터로
  [[0, 11], [5, 12.9], [9.4, 14.4]], // 놀이 마당으로
  [[9, 1.0], [14, -4.5], [22, -5.5]], // 열매 은행 앞
  [[-9, 1.2], [-14, -4.5], [-22, -5.5], [-28.6, -2.6]], // 서쪽: 보드게임 공원 큰길로
  [[-13.6, 4.2], [-16.35, 14.72], [-21.2, 19.1]], // 남서쪽: 이웃 마을 큰길로
  [[-20.6, -5.4], [-21, -8.5], [-21.3, -11.4], [-21.2, -19.2]], // 북서쪽: 새벽 언덕 길로
  [[22, -5.5], [24.37, -7.8], [26.0, -11.5]], // 북동쪽: 레이싱 경기장 큰길로
  [[13.7, 4.1], [18.5, 10.5], [22.4, 17.4]], // 남동쪽: 바닷가 마을 큰길로
  [[0, -17.4], [-4.4, -18.4], [-4.6, -24.5], [-4.2, -28.4]], // 북쪽: 내 집 옆으로 숨바꼭질 숲 큰길로
];
// 예전(2026-12 전) 길 목록: 시내 나무·덤불·돌·꽃은 이 길을 피해 심은 자리 그대로 두고, 새 길과 둘레 길에 걸린 것만 뺀다 (시내 숲 모습이 바뀌지 않게)
const ORIG_PATHS = [
  [[0, 32.5], [0, 6], [0, 1]], PATHS[1], PATHS[2], PATHS[3], PATHS[4], PATHS[5], PATHS[6], PATHS[7],
  [[9, 1.0], [14, -4.5], [22, -5.5], [34, -4.0]],
];
const OLD_PATHS = ORIG_PATHS;
const NEW_PATHS = [
  [[-9, 1.2], [-14, -4.5], [-22, -5.5], [-28.6, -2.6]], [[-13.6, 4.2], [-16.35, 14.72], [-21.2, 19.1]], [[-20.6, -5.4], [-21, -8.5], [-21.3, -11.4], [-21.2, -19.2]], [[22, -5.5], [24.37, -7.8], [26.0, -11.5]],
  [[13.7, 4.1], [18.5, 10.5], [22.4, 17.4]], [[0, -17.4], [-4.4, -18.4], [-4.6, -24.5], [-4.2, -28.4]],
];
// 새벽 동굴 (하나님의 전신갑주): 시내 북서쪽 둘레 길 바깥 '새벽 언덕'(isles.js CAVE_HILL). 입구는 시내 쪽(새벽 언덕 길)을 본다
export const CAVE = { x: CAVE_HILL.x, z: CAVE_HILL.z, r: 3.6, rot: Math.atan2(-CAVE_HILL.x, -CAVE_HILL.z), door: 4.3 };
// 열매 은행 (2026-12-06): 열매 상점 동쪽, 동쪽 길 남쪽에서 길을 보고 선다(문이 북쪽). 나눔 분수 터는 상점과 은행 사이 작은 마당.
// 나무를 심은 뒤에 짓고, 그 자리에 있던 나무·덤불·돌·꽃만 뺀다 (마을 숲 모습이 바뀌지 않게)
export const BANK = { x: 23.4, z: -1.2, rot: Math.PI, hw: 2.5, hd: 2.2, door: 2.9 };
export const FOUNTAIN = { x: 19.2, z: -2.4, r: 1.05 };
// 나눔 종탑 (2026-12-25): 나눔 통장의 두 번째 목표. 광장 북쪽, 내 집 앞 오른쪽 잔디밭(필사 도서관 옆). 왼쪽 앞에 서서 줄을 당긴다(말풍선이 종을 가리지 않게)
export const BELL = { x: 5.0, z: -15.2, r: 1.25, door: { x: 3.5, z: -13.4 } };
// 감사 헌금함과 하나님 나라 게시판 (2026-12-08): 광장 큰 나무 서쪽, 마을 게시판과 마주 본다
export const OFFERING = { x: -4.6, z: -6.2, rot: 0.35 };
export const PLAZA = { x: 0, z: -2.5, r: 5.4 };
export const YARD = { x: 11.2, z: 16.4, r: 3.4 }; // 놀이 마당

function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
function nearPath(x, z, pad, paths = PATHS, places = true) {
  if (places && Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + pad) return true;
  if (places && Math.hypot(x - YARD.x, z - YARD.z) < YARD.r + pad) return true;
  for (const p of paths) for (let i = 0; i < p.length - 1; i++) {
    if (distToSeg(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]) < 1.2 + pad) return true;
  }
  return false;
}

// 예전 마을 섬 둘레 (지도는 이제 땅 모양 landLoop를 쓴다)
export function islandRadius(a) {
  return 32.6 + 1.1 * Math.sin(3 * a + 0.4) + 0.7 * Math.sin(7 * a + 1.3) + 0.4 * Math.sin(11 * a);
}

const SKY = {
  dawn: { sky: '#F7CFAE', hemiSky: '#FFE9D2', hemiGround: '#9CC772', hemi: 1.5, sun: '#FFD8B0', sunI: 1.8, glow: 0.3 },
  day: { sky: '#A6DDF6', hemiSky: '#E3E9FF', hemiGround: '#A9CF8A', hemi: 1.45, sun: '#FFE8C4', sunI: 2.75, glow: 0 }, // 그늘은 살짝 푸르게, 햇빛은 따뜻하게 (2026-12-09)
  dusk: { sky: '#F3A98C', hemiSky: '#FFD6C2', hemiGround: '#8DB46A', hemi: 1.35, sun: '#FFB98A', sunI: 1.6, glow: 0.6 },
  night: { sky: '#2E3E6E', hemiSky: '#9DB2F0', hemiGround: '#3E5A48', hemi: 0.95, sun: '#BFD0FF', sunI: 0.7, glow: 1 },
};
// 바닷속 물빛과 빛 (underwater): 얕은 곳, 깊은 곳(바닥 14m), 하늘빛, 땅빛, 햇빛
// 내 집 방 불 기억 (이 기기에만. 집 주인 id마다)
function loadLights(house) {
  try { const v = JSON.parse(localStorage.getItem(`kv-lights-${house}`) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; }
}
function saveLights(house, st) {
  try { if (house) localStorage.setItem(`kv-lights-${house}`, JSON.stringify(st)); } catch (e) { /* 기억하지 못해도 된다 */ }
}
const HOME_WARM = new THREE.Color('#FFE2B8'); // 밤에 방 불을 켜면 이 빛깔 쪽으로
const UW = { shallow: new THREE.Color('#38B4D2'), deep: new THREE.Color('#0F5D84'), abyss: new THREE.Color('#0A3F68'), hemi: new THREE.Color('#C9F4FF'), ground: new THREE.Color('#3E8EA6'), sun: new THREE.Color('#CDEFFF'), tmp: new THREE.Color() };
// 날씨에 따라 하늘과 빛을 바꾼다. k: 하늘이 회색으로 바뀌는 정도, g: 회색의 밝기, sun·hemi: 햇빛·하늘빛 배율, fog: 안개 거리 배율
const WEATHER_LOOK = {
  clear: { k: 0, g: 1, sun: 1, hemi: 1, near: 1, far: 1, glow: 0 },
  partly: { k: 0.14, g: 0.95, sun: 0.88, hemi: 0.98, near: 1, far: 1, glow: 0 },
  cloudy: { k: 0.52, g: 0.86, sun: 0.42, hemi: 0.86, near: 0.9, far: 0.9, glow: 0.2 },
  fog: { k: 0.62, g: 1.04, sun: 0.38, hemi: 0.9, near: 0.12, far: 0.42, glow: 0.3 },
  drizzle: { k: 0.56, g: 0.84, sun: 0.36, hemi: 0.8, near: 0.75, far: 0.8, glow: 0.35 },
  rain: { k: 0.7, g: 0.76, sun: 0.26, hemi: 0.68, near: 0.6, far: 0.72, glow: 0.45, wet: 0.25 },
  snow: { k: 0.55, g: 1.0, sun: 0.42, hemi: 0.95, near: 0.6, far: 0.72, glow: 0.3, ground: '#EEF3F6' },
  storm: { k: 0.84, g: 0.6, sun: 0.18, hemi: 0.56, near: 0.5, far: 0.65, glow: 0.55, wet: 0.35 },
};
function phaseFor(h) {
  if (h >= 6 && h < 7.5) return 'dawn';
  if (h >= 7.5 && h < 17.5) return 'day';
  if (h >= 17.5 && h < 19.3) return 'dusk';
  return 'night';
}

// 등에 탄 동물(js/vehicles.js makeMount)에게도 같은 옷을 입힌다. 사람이 앉으니 등에는 망토만
function dressMount(obj, def, wear) {
  const u = obj && obj.userData;
  if (!u || !u.mount) return;
  undress(u.dress);
  u.dress = dressPet(u.mount, def, wear || {}, { mount: true });
}

export class Village {
  constructor(canvas, labelLayer, handlers = {}) {
    this.canvas = canvas;
    this.labels = labelLayer;
    this.on = handlers;
    this.mode = 'idle';
    this.paused = false;
    this.clock = new THREE.Clock();
    this.obstacles = [];
    this.doors = [];
    this.pickRoots = [];
    this.fadeables = [];
    this.glowMats = [];
    this.keys = new Set();
    this.umbrellaOn = false; // 내 우산을 폈는지 (마을 밖, 내 집 안에서는 접혀 보인다)
    this.target = null;
    // 시점: 마을(play)과 놀이(game) 따로. yaw는 옆으로 돈 각도, elev는 위아래로 더한 각도, zoom은 거리 배율
    this.view = { play: { yaw: 0, elev: 0, zoom: 1 }, game: { yaw: 0, elev: 0, zoom: 1 } };
    this.rotating = false;
    this.camPos = new THREE.Vector3(0, 30, 40);
    this.camLook = new THREE.Vector3(0, 0, -4);
    this.time = 0;
    this.remotes = new Map();
    this.net = { moving: false, sent: 0 };
    this.butterflies = [];
    this.benches = [];
    this.fruitTrees = [];
    this.fruits = [];
    this.noTree = [];
    this.noFade = null;
    this.sitting = null;
    this.stroke = 'free';
    this.running = false; // 달리기 단추 (켜 두면 계속 달린다)
    this.shiftRun = false; // Shift를 누르는 동안
    this.eating = null;
    this.netting = null;
    this.treeSpots = [];
    this.flowerSpots = [];
    this.grassSpots = [];
    this.atHome = false;
    this.homeSpace = null;
    this.house = null; // 지금 있는 집의 주인 id (친구 집에 놀러 가기)
    this.visiting = false;
    this.lampSpots = []; // 가로등 자리 [x, z, 등불 높이, 기둥 굵기] (크리스마스 꾸미기)
    this.pineSpots = []; // 마을 섬 소나무 [x, z, 크기]
    this.glowLevel = 0; // 밤 불빛 세기 (낮 0 ~ 밤 1)
  }

  async init() {
    try {
      await Promise.race([
        Promise.all([document.fonts.load(`60px "Maplestory Bold"`), document.fonts.load(`30px "Maplestory"`)]),
        new Promise((r) => setTimeout(r, 6000)),
      ]);
    } catch (e) { /* 글꼴이 없어도 기본 글꼴로 그린다 */ }
    // Kenney 모델 꾸러미 (2026-12-09). 못 받으면 예전 모양으로 짓는다
    try { await loadPacks(['town', 'food', 'ind']); } catch (e) { console.warn('models', e); }
    const coarse = matchMedia('(pointer: coarse)').matches;
    const r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 1.75));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    applyLook(r); // 빛깔 다듬기: 색 보정과 테두리 빛 (2026-12-09)
    installBend(); // 둥글게 넘어가는 땅 (2026-12-24). 재질을 처음 만들기 전에
    this.renderer = r;
    const scene = new THREE.Scene();
    this.scene = scene;
    this.overScene = new THREE.Scene(); // 맨 나중에 겹쳐 그리는 것 (큰 이름표)
    r.info.autoReset = false; // 한 장을 여러 번에 나눠 그리므로 셈은 loop에서 한 번만 비운다
    scene.fog = new THREE.Fog('#A6DDF6', 55, 120);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 300);

    this.hemi = new THREE.HemisphereLight('#ffffff', '#9CD07A', 1.75);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#FFF4E0', 2.3);
    this.sun.castShadow = true;
    const sz = coarse ? 1024 : 2048;
    this.sun.shadow.mapSize.set(sz, sz);
    const sc = this.sun.shadow.camera;
    sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun, this.sun.target);
    // 날씨 (대구 지금 날씨를 setWeather로 받는다. 받기 전에는 맑음)
    this.wx = { kind: 'clear', level: 0, wind: 0 };
    this.weatherFx = new WeatherFx({ coarse });
    this.weatherFx.onThunder = (v) => { if (this.on.onThunder) this.on.onThunder(v); };
    scene.add(this.weatherFx.root);

    this.buildGround();
    this.buildWater();
    this.buildStreets(); // 둘레 길과 큰길 (2026-12 새 지도)
    this.buildBuildings();
    this.buildPlaza();
    this.buildPlayground();
    this.buildBenches();
    this.park = new Park(this, { signMesh });
    this.pool = new Pool(this);
    this.buildNature();
    this.buildCave(); // 나무를 심은 뒤에 짓는다 (나무 자리가 바뀌지 않게)
    this.buildBank(); // 열매 은행과 나눔 분수 터 (나무를 심은 뒤에 짓는다)
    this.buildHarbor(); // 무역 항구 (시내 동쪽 만)
    this.buildOffering(); // 감사 헌금함과 하나님 나라 게시판 (광장)
    this.sea = new Sea(this, { signMesh }); // 나무를 심은 뒤에 짓는다 (나무 자리가 바뀌지 않게)
    this.beach = new Beach(this); // 바닷가 마을 보물 캐기 자리와 물수제비 터
    this.getbol = new Getbol(this, { signMesh }); // 진숲 갯벌 (보드게임 공원 서쪽 만, 2026-12-15)
    buildBoardIsle(this, { signMesh }); // 보드게임 공원 (서쪽 큰길)
    this.hideIsle = buildHideIsle(this, { signMesh }); // 숨바꼭질 숲 (북쪽 큰길, 내 집 뒤)
    this.nbrIsle = buildNbrIsle(this, { signMesh }); // 이웃 마을 (남서쪽 큰길, 아이들 집이 모두 모여 있다)
    this.raceIsle = buildRaceIsle(this, { signMesh }); // 레이싱 경기장 (북동쪽 큰길, 경주로와 관람석)
    this.fieldIsle = buildFieldIsle(this, { signMesh }); // 마을 들판 (서북서쪽 큰길, 밭과 논, 농기구 가게)
    this.worksIsle = buildWorksIsle(this, { signMesh }); // 마을 일터: 진숲 목공소, 진숲 전력 (들판 큰길 양쪽), 큰길 벤치 (벤치 목록 맨 뒤)
    this.firmsIsle = buildFirmsIsle(this, { signMesh }); // 진숲 자동차 공장(비행장 가는 큰길 가), 진숲 건설(이웃 마을과 놀이동산 사이), 진숲 조선소(무역 항구 끝), 마을 물가판
    this.balloonField = createBalloonField(this, { signMesh }); // 열기구 들판: 정유 기술자가 띄운 열기구 (주유소 서쪽 풀밭, 2026-12-27)
    this.boatPier = createBoatPier(this, { signMesh }); // 새 배 나루: 배 만드는 사람이 지은 배 (조선소 마당 남쪽 널길, 2026-12-27)
    this.pathYard = createPathYard(this, { signMesh }); // 무늬 길: 길 닦는 사람이 깐 길 (진숲 건설 앞 풀밭, 2026-12-27)
    this.lightYard = createLightYard(this, { signMesh }); // 별빛 마당: 전기 기술자가 만든 불빛 (태양광판 뒤 풀밭, 2026-12-27)
    this.carLot = createCarLot(this, { signMesh }); // 고친 차 마당: 정비사가 고친 차 (자동차 공장 앞 큰길 건너편, 2026-12-27)
    this.birdTree = createBirdTree(this, { signMesh }); // 새들의 나무: 목수가 지은 새집 (목공소 동쪽, 2026-12-27)
    this.foodIsle = buildFoodIsle(this, { signMesh }); // 진숲 방앗간(들판 북동쪽 풍차)과 진숲 빵집(광장 남동쪽)
    this.airIsle = buildAirIsle(this, { signMesh }); // 진숲 비행장 (북서쪽 큰길 끝, 활주로·격납고·관제탑)
    buildOutIsles(this); // 문으로만 가는 섬의 땅과 바다 (북쪽 먼바다, 2026-12-25)
    this.oilIsle = buildOilIsle(this, { signMesh }); // 진숲 정유소 섬과 둘레 길 가 진숲 주유소 (2026-12-25)
    this.storeIsle = buildStoreIsle(this, { signMesh }); // 진숲 장터 섬: 아이들이 투자해 차리는 가게 (2026-12-25)
    this.surfBeach = buildSurfBeach(this, { signMesh }); // 진숲 서핑 해변 섬: 서핑 가게, 파도 기록판, 파도 타러 가는 곳 (2026-12-27)
    this.snowPark = buildSnowPark(this, { signMesh }); // 진숲 스키장 섬: 스키 하우스, 겨울 운동회 기록판, 리프트, 썰매장 (2026-12-28)
    this.turtleSpot = buildTurtleSpot(this, { signMesh }); // 바다거북 나루 (바닷가 마을 동쪽 바닷가)
    buildSingRoom(this, { signMesh }); // 진숲 노래방 (쉼터 북동쪽 풀밭, 2026-12-15)
    this.photoStudio = buildPhotoStudio(this, { signMesh }); // 진숲 네컷 사진관 (노래방 동쪽, 2026-12-16)
    this.school = buildSchool(this, { signMesh }); // 진숲 직업학교 (주유소 북쪽, 2026-12-25)
    this.hillIsle = buildHillIsle(this, { signMesh }); // 진숲 언덕, 말씀 계단, 야곱의 사닥다리 (북북동쪽 큰길 끝, 2026-12-22)
    this.praySpot = buildPraySpot(this, { signMesh }); // 마음을 올려 드리는 곳 (언덕 꼭대기, 2026-12-29)
    buildSwimBeach(this, { signMesh }); // 진숲 해수욕장 (놀이동산과 바닷가 마을 사이, 2026-12-22)
    this.sandPlots = buildSandPlots(this, { signMesh }); // 해수욕장 모래 마당 넷 (2026-12-29, js/sandbox.js)
    this.gym = buildGym(this, { signMesh }); // 진숲 체육관 (언덕 서쪽 옆, 2026-12-22)
    this.cafe = buildCafe(this, { signMesh }); // 진숲 쉼터 (갯벌 북쪽 바닷가 데크, 2026-12-15). 의자를 벤치 목록 맨 뒤에 붙이므로 다른 벤치를 다 지은 뒤에
    for (const q of this.swimLoungers || []) this.addLounger(q.x, q.z, LOUNGE_RY, 0.36, LOUNGER.len / 2, q.y); // 해수욕장 선베드 셋 (2026-12-29). 쉼터 의자 다음, 벤치 목록 맨 뒤
    this.bigLabels = buildLabels(this); // 특수 건물 지붕 위 큰 이름표 (2026-12-09)
    this.buildGates(); // 구역 둘레 꽃길과 입구 문, 큰길 이정표
    this.portals = new Portals(this, { signMesh }); // 구역 문: 지나면 화면이 바뀌며 옮겨 간다 (2026-12-24)
    this.buildCountry(); // 시내와 구역 밖 빈 땅: 숲, 꽃밭, 풀
    // 크리스마스 꾸미기 (대림절 첫째 주일부터 12월 31일까지): 길 그물을 짓기 전에 놓아서 길 찾기가 트리와 구유를 돌아가게 한다
    if (XMAS_ON) {
      try { this.xmas = new Xmas(this, { signMesh }); } catch (e) { console.warn('xmas', e); this.xmas = null; }
    }
    this.critters = new Critters(this);
    this.critters.onSound = (kind, soft) => this.on.onCritterSound && this.on.onCritterSound(kind, soft);
    this.bugs = new Bugs(this);
    this.fireworks = new Fireworks(this);
    this.fireworks.onBoom = (kind, c) => this.on.onBoom && this.on.onBoom(kind, c);
    this.fireworks.onLaunch = (item, x, z) => this.on.onFwLaunch && this.on.onFwLaunch(item, x, z);
    this.buildNpcs();
    this.buildRoads();
    // 마을 친구 NPC: 섬마다 한 명 (자기 섬을 돌아다니며 논다)
    this.villagers = new Villagers(this, {
      paths: PATHS,
      poses: { lie: liePose },
      onTalk: (i) => this.on.onVillager && this.on.onVillager(i),
    });
    this.villagers.weather = this.wx.kind;
    this.applyTimeOfDay();
    this.buildSky();
    this.tessInfo = tessellate(this.scene); // 큰 땅과 길이 둥글게 휘도록 잘게 나눈다
    this.sun.shadow.getFrustum().flat = true; // 그림자는 평평한 땅에서 셈한다
    this.bindInput();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    // 아이패드·휴대폰을 돌리면 resize 알림이 새 화면 크기보다 먼저 오는 때가 있다 (화면이 납작하게 눌려 보인다).
    // 돌린 뒤 조금씩 기다렸다가 resize를 다시 보내서, 마을 화면과 다른 창들이 바뀐 크기로 다시 맞추게 한다
    const settle = () => { for (const ms of [150, 450, 1000]) setTimeout(() => window.dispatchEvent(new Event('resize')), ms); };
    window.addEventListener('orientationchange', settle);
    if (window.screen && screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', settle);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.clock.getDelta(); });
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  // ---------- 하늘 (2026-12-24) ----------
  // 낮은 시점에서 지평선 위로 보이는 하늘: 지평선 쪽은 밝고 위로 갈수록 하늘빛, 뭉게구름 몇 점. 카메라를 따라다니는 큰 그림 한 장이다
  buildSky() {
    const tex = canvasTexture(1024, 512, (x) => {
      x.clearRect(0, 0, 1024, 512);
      const g = x.createLinearGradient(0, 512, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.16)'); g.addColorStop(0.8, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
      const r = rng(77);
      for (const [cx, cy, s] of [[90, 425, 0.5], [250, 396, 0.34], [400, 432, 0.42], [560, 402, 0.52], [700, 428, 0.3], [850, 392, 0.4], [975, 430, 0.46]]) {
        x.fillStyle = 'rgba(255,255,255,.95)';
        for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2; x.beginPath(); x.ellipse(cx + a * 62 * s, cy - (1 - a * a) * 20 * s * (0.6 + r() * 0.7), 27 * s, 21 * s, 0, 0, Math.PI * 2); x.fill(); }
        x.beginPath(); x.ellipse(cx, cy + 4 * s, 82 * s, 15 * s, 0, 0, Math.PI * 2); x.fill();
      }
    });
    tex.wrapS = THREE.RepeatWrapping;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, fog: false, depthWrite: false, depthTest: false, toneMapped: false }) /* 맨 먼저 그려야 해서 불투명 차례에 넣는다 */);
    m.renderOrder = -50;
    m.frustumCulled = false;
    m.userData.noTess = true;
    m.visible = false;
    this.scene.add(m);
    this.sky = m;
  }
  tickSky(dt) {
    const m = this.sky;
    if (!m) return;
    const k = this.bendK || 0, on = k > BEND_K * 0.4 && this.mode === 'play' && !this.atHome;
    m.visible = on;
    if (!on) return;
    // 지평선 각도: 카메라에서 휜 땅에 닿는 선 (tan²θ + 4kD·tanθ - 4kH = 0)
    const c = this.camPos, f = this.skyF || (this.skyF = new THREE.Vector3());
    f.set(this.camLook.x - c.x, 0, this.camLook.z - c.z).normalize();
    const P = this.player.root.position, D = (P.x - c.x) * f.x + (P.z - c.z) * f.z, b = 4 * k * D;
    const tan = (-b + Math.sqrt(b * b + 16 * k * Math.max(1, c.y))) / 2, R = 220, h = 190, w = 380;
    const d = R - D; // 이 그림도 같은 셰이더로 내려가므로 그만큼 올려 둔다
    m.position.set(c.x + f.x * R, c.y - tan * R + h * 0.46 + k * d * d, c.z + f.z * R);
    m.rotation.set(0, Math.atan2(-f.x, -f.z), 0);
    m.scale.set(w, h, 1);
    m.material.map.offset.x = (c.x * 0.0006 + this.time * 0.0012) % 1; // 걸으면 구름이 천천히 밀린다
    m.material.color.copy(this.scene.background).lerp(SKY_WHITE, this.phase === 'day' ? 0.92 : this.phase === 'night' ? 0.16 : 0.5);
    m.material.opacity = (this.wx && ['cloudy', 'rain', 'storm', 'snow', 'fog'].includes(this.wx.kind) ? 0.55 : 1) * Math.min(1, k / (BEND_K * 0.8));
  }

  // ---------- 땅과 바다 ----------
  buildGround() {
    const S = 2048, SPAN = 80;
    const px = (x) => ((x + SPAN / 2) / SPAN) * S;
    const drawGround = (ctx) => {
      ctx.fillStyle = '#8DCC5F';
      ctx.fillRect(0, 0, S, S);
      const rnd = rng(11);
      const greens = ['#97D468', '#83C457', '#9BD971', '#7CBD52'];
      for (let i = 0; i < 1600; i++) {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = greens[i % 4];
        ctx.beginPath();
        ctx.ellipse(rnd() * S, rnd() * S, 10 + rnd() * 40, 8 + rnd() * 26, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // 잔디 무늬 (작은 v 모양)
      ctx.strokeStyle = 'rgba(70,140,60,.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 900; i++) {
        const x = rnd() * S, y = rnd() * S;
        ctx.beginPath(); ctx.moveTo(x - 4, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + 4, y - 5); ctx.stroke();
      }
      const u = S / SPAN;
      const drawPaths = (width, color) => {
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = width * u;
        for (const p of PATHS) {
          ctx.beginPath();
          p.forEach(([x, z], i) => (i ? ctx.lineTo(px(x), px(z)) : ctx.moveTo(px(x), px(z))));
          ctx.stroke();
        }
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px(PLAZA.x), px(PLAZA.z), (PLAZA.r + (width - 2.3) / 2) * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px(YARD.x), px(YARD.z), (YARD.r + (width - 2.3) / 2) * u, 0, Math.PI * 2);
        ctx.fill();
      };
      drawPaths(2.7, '#CDB27C');
      drawPaths(2.3, '#EAD7A8');
      // 길과 광장에 둥근 돌을 깐다 (2026-12-09 빛깔 다듬기: 맨 흙길보다 아기자기하게). 돌 무늬를 따로 그린 뒤 길 모양으로만 오려 붙인다
      {
        const stones = document.createElement('canvas'); stones.width = S; stones.height = S;
        const sc = stones.getContext('2d'), sr = rng(37), cell = 0.62 * u, tones = ['#F2E2BA', '#EEDCB0', '#F6E8C6', '#E9D5A6', '#F4E4C0'];
        sc.fillStyle = '#D9C28F'; sc.fillRect(0, 0, S, S);
        for (let row = 0, y = 0; y < S + cell; row++, y += cell * 0.86) {
          for (let x = (row % 2) * cell * 0.5 - cell; x < S + cell; x += cell) {
            const w = cell * (0.78 + sr() * 0.12), h = cell * (0.66 + sr() * 0.1), cx = x + (sr() - 0.5) * cell * 0.12, cy = y + (sr() - 0.5) * cell * 0.1;
            sc.fillStyle = tones[(sr() * tones.length) | 0];
            sc.beginPath(); if (sc.roundRect) sc.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(w, h) * 0.42); else sc.ellipse(cx, cy, w / 2, h / 2, 0, 0, 7); sc.fill(); // 오래된 사파리는 roundRect가 없다
            sc.fillStyle = 'rgba(255,255,255,.35)';
            sc.beginPath(); sc.ellipse(cx - w * 0.12, cy - h * 0.16, w * 0.22, h * 0.13, -0.3, 0, 7); sc.fill();
          }
        }
        const mask = document.createElement('canvas'); mask.width = S; mask.height = S;
        const mc = mask.getContext('2d');
        const saveCtx = ctx;
        // drawPaths는 바깥 ctx에 그리므로 잠시 mask에 그리게 바꾼다
        const draw = (c, width) => {
          c.strokeStyle = '#000'; c.fillStyle = '#000'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = width * u;
          for (const p of PATHS) { c.beginPath(); p.forEach(([x, z], i) => (i ? c.lineTo(px(x), px(z)) : c.moveTo(px(x), px(z)))); c.stroke(); }
          for (const [o, rr] of [[PLAZA, PLAZA.r], [YARD, YARD.r]]) { c.beginPath(); c.arc(px(o.x), px(o.z), (rr + (width - 2.3) / 2) * u, 0, Math.PI * 2); c.fill(); }
        };
        draw(mc, 2.05);
        sc.globalCompositeOperation = 'destination-in';
        sc.drawImage(mask, 0, 0);
        saveCtx.drawImage(stones, 0, 0);
      }
      // 풀밭 작은 꽃과 클로버 점 (길 위는 빼고)
      for (let i = 0; i < 900; i++) {
        const x = (rnd() - 0.5) * 64, z = (rnd() - 0.5) * 64;
        if (nearPath(x, z, 0.6)) continue;
        const c = rnd();
        ctx.fillStyle = c < 0.45 ? 'rgba(255,255,255,.75)' : c < 0.7 ? 'rgba(255,226,120,.8)' : c < 0.85 ? 'rgba(255,182,206,.8)' : 'rgba(112,178,82,.55)';
        const r0 = c < 0.85 ? 2.2 + rnd() * 1.6 : 4 + rnd() * 3;
        ctx.beginPath(); ctx.arc(px(x), px(z), r0, 0, 7); ctx.fill();
      }
      // 광장 무늬
      ctx.strokeStyle = 'rgba(190,160,110,.6)';
      ctx.lineWidth = 5;
      for (const rr of [2.2, 4.0]) {
        ctx.beginPath(); ctx.arc(px(PLAZA.x), px(PLAZA.z), rr * u, 0, Math.PI * 2); ctx.stroke();
      }
      // 연못 둘레
      ctx.fillStyle = '#7DB85A';
      ctx.beginPath(); ctx.ellipse(px(-9.5), px(13), 4.6 * u, 3.9 * u, 0, 0, 7); ctx.fill();
    };
    const tex = leanTexture(canvasTexture(S, S, drawGround), drawGround); // 올린 뒤 그림판 메모리를 돌려준다 (js/lean.js)
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(1 / SPAN, 1 / SPAN);
    tex.offset.set(0.5, 0.5);
    // 시내 바닥 그림(길, 광장, 연못 둘레)은 둘레 길 안쪽 둥근 판에 붙인다 (2026-12 새 지도)
    const disk = new THREE.Shape();
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2, r = RING_ROAD.r - RING_ROAD.hw + 0.15;
      i ? disk.lineTo(Math.cos(a) * r, Math.sin(a) * r) : disk.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const town = new THREE.Mesh(new THREE.ShapeGeometry(disk, 1), new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    town.rotation.x = -Math.PI / 2;
    town.position.y = 0.002;
    town.receiveShadow = true;
    this.scene.add(town);
    // 땅: 바닷가 높이선(landLoop)으로 만든 한 섬. 풀밭 그림은 14마다 되풀이한다
    const grass = canvasTexture(512, 512, (ctx) => {
      ctx.fillStyle = '#8DCC5F';
      ctx.fillRect(0, 0, 512, 512);
      const rr = rng(23), greens = ['#97D468', '#83C457', '#9BD971', '#7CBD52'];
      for (let i = 0; i < 150; i++) {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = greens[i % 4];
        const x = rr() * 512, y = rr() * 512, w = 10 + rr() * 40, h = 8 + rr() * 26, an = rr() * 3;
        for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { ctx.beginPath(); ctx.ellipse(x + ox, y + oy, w, h, an, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(70,140,60,.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 90; i++) {
        const x = 6 + rr() * 500, y = 6 + rr() * 500;
        ctx.beginPath(); ctx.moveTo(x - 4, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + 4, y - 5); ctx.stroke();
      }
      for (let i = 0; i < 26; i++) {
        const x = 8 + rr() * 496, y = 8 + rr() * 496, c = rr();
        ctx.fillStyle = c < 0.5 ? 'rgba(255,255,255,.75)' : c < 0.8 ? 'rgba(255,226,120,.8)' : 'rgba(255,182,206,.8)';
        ctx.beginPath(); ctx.arc(x, y, 2.2 + rr() * 1.4, 0, 7); ctx.fill();
      }
    });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
    grass.repeat.set(1 / 14, 1 / 14);
    const loop = landLoop(0, 1);
    this.coast = loop;
    const shape = new THREE.Shape();
    loop.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.35, bevelSegments: 2, curveSegments: 1 });
    const top = new THREE.MeshToonMaterial({ map: grass, gradientMap: toonGradient() });
    const side = toon('#B88A5C');
    const island = new THREE.Mesh(geo, [top, side]);
    island.rotation.x = -Math.PI / 2;
    island.position.y = -0.9 - 0.25;
    island.receiveShadow = true;
    this.scene.add(island);
    this.ground = island;
  }

  buildWater() {
    // 땅 모양 높이선으로 모래(바닷가에서 5까지), 얕은 물(12까지), 물거품(5 언저리)을 짓는다
    const flat = (pts, holes = []) => {
      const sh = new THREE.Shape();
      pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
      for (const h of holes) { const p = new THREE.Path(); h.forEach(([x, z], i) => (i ? p.lineTo(x, -z) : p.moveTo(x, -z))); sh.holes.push(p); }
      const g = new THREE.ShapeGeometry(sh, 1);
      g.rotateX(-Math.PI / 2);
      return g;
    };
    const sand = new THREE.Mesh(flat(landLoop(5, 1)), toon('#F3E2B4'));
    sand.position.y = -0.95;
    sand.receiveShadow = true;
    this.scene.add(sand);
    const sea = new THREE.Mesh(new THREE.CircleGeometry(560, 84), toon("#5FC3E6"));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(WORLD_CENTER.x, -1.15, WORLD_CENTER.z);
    this.scene.add(sea);
    const shallow = new THREE.Mesh(flat(landLoop(12, 1.5)), toon('#8FDDF0', { transparent: true, opacity: 0.85 }));
    shallow.position.y = -1.1;
    this.scene.add(shallow);
    this.foam = new THREE.Mesh(flat(landLoop(5.6, 1), [landLoop(4.9, 1)]), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7 }));
    this.foam.position.y = -1.0;
    this.scene.add(this.foam);
  }

  // ---------- 둘레 길과 큰길 (2026-12 새 지도) ----------
  // 둘레 길: 시내를 도는 아스팔트 길(차로 두 줄, 가운데 흰 점선, 양쪽 연석). 큰길: 둘레 길에서 구역 문까지.
  // 큰길과 시내 길이 만나는 곳에는 둘레 길을 가로지르는 건널목이 있다. 바깥 둘레에는 가로수, 안쪽에는 가로등.
  buildStreets() {
    const R = RING_ROAD, asph = toon('#B4B0C0'), curb = toon('#FFF4E2'), white = new THREE.MeshBasicMaterial({ color: '#FFF1BE' }); // 길은 연한 보랏빛 회색, 선은 크림색 (2026-12-09)
    const lift = (mat, k) => { mat.polygonOffset = true; mat.polygonOffsetFactor = -2 - k; mat.polygonOffsetUnits = -4 - k * 2; return mat; };
    lift(asph, 0); lift(curb, 1); lift(white, 2);
    const flat = (geo, mat, y) => { const o = new THREE.Mesh(geo, mat); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; return o; };
    const g = new THREE.Group();
    g.add(flat(new THREE.RingGeometry(R.r - R.hw, R.r + R.hw, 200), asph, 0.012));
    for (const r of [R.r - R.hw, R.r + R.hw]) g.add(flat(new THREE.RingGeometry(r - 0.12, r + 0.12, 200), curb, 0.016));
    // 가운데 점선 (건널목은 비운다)
    const cross = AVENUES.map((a) => (a.deg * Math.PI) / 180);
    const nearCross = (an, w) => cross.some((c) => Math.abs(Math.atan2(Math.sin(an - c), Math.cos(an - c))) < w);
    const dash = new THREE.PlaneGeometry(0.9, 0.12);
    const dashes = [];
    for (let k = 0; k < 120; k++) {
      const an = (k / 120) * Math.PI * 2;
      if (nearCross(an, 0.09)) continue;
      dashes.push([Math.cos(an) * R.r, Math.sin(an) * R.r, -an + Math.PI / 2]);
    }
    const dm = new THREE.InstancedMesh(dash, white, dashes.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
    dashes.forEach(([x, z, yaw], i) => { dm.setMatrixAt(i, M.compose(P.set(x, 0.02, z), Q.setFromEuler(E.set(-Math.PI / 2, 0, 0, 'YXZ').set(-Math.PI / 2, 0, yaw)), S1)); });
    g.add(dm);
    // 큰길: 둘레 길 바깥 가장자리에서 구역 문까지 (끝은 둥글게)
    const zebra = [];
    for (const a of AVENUES) {
      const dx = a.x1 - a.x0, dz = a.z1 - a.z0, L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(a.hw * 2, L + 0.6), asph);
      strip.rotation.set(-Math.PI / 2, 0, yaw, 'YXZ');
      strip.rotation.order = 'YXZ'; strip.rotation.set(-Math.PI / 2, yaw, 0);
      strip.position.set(a.x0 + dx / 2, 0.011, a.z0 + dz / 2);
      strip.receiveShadow = true;
      g.add(strip);
      for (const sd of [-1, 1]) {
        const c = new THREE.Mesh(new THREE.PlaneGeometry(0.24, L + 0.2), curb);
        c.rotation.order = 'YXZ'; c.rotation.set(-Math.PI / 2, yaw, 0);
        const ox = (dz / L) * sd * a.hw, oz = (-dx / L) * sd * a.hw;
        c.position.set(a.x0 + dx / 2 + ox, 0.016, a.z0 + dz / 2 + oz);
        g.add(c);
      }
      const end = flat(new THREE.CircleGeometry(a.hw, 24), asph, 0.0115);
      end.position.set(a.x1, 0.0115, a.z1);
      g.add(end);
      for (let d = 1.2; d < L - 0.6; d += 1.8) zebra.push([a.x0 + (dx / L) * d, a.z0 + (dz / L) * d, yaw, 0.12, 0.9]); // 큰길 가운데 점선
      // 건널목: 둘레 길을 가로질러 시내 길과 큰길을 잇는다 (흰 띠 여러 줄)
      const an = (a.deg * Math.PI) / 180, ux = Math.cos(an), uz = Math.sin(an), tx = -uz, tz = ux;
      for (let k = -3; k <= 3; k++) {
        const w = k * 0.5;
        zebra.push([ux * R.r + tx * w, uz * R.r + tz * w, Math.atan2(ux, uz), 0.3, R.hw * 2 - 0.5]);
      }
    }
    const zm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), white, zebra.length);
    zebra.forEach(([x, z, yaw, w, l], i) => { E.set(-Math.PI / 2, yaw, 0, 'YXZ'); zm.setMatrixAt(i, M.compose(P.set(x, 0.021, z), Q.setFromEuler(E), new THREE.Vector3(w, l, 1))); });
    g.add(zm);
    this.scene.add(g);
    // 가로수(바깥 둘레, 반지름 34.6)와 가로등(안쪽 둘레, 반지름 27.9): 건널목과 큰길 둘레는 비운다
    const inst = new Instancer(this.scene);
    const trunk = toon('#8A5A3B'), leaf = [toon('#5FAE4E'), toon('#6DBE5A')];
    const tGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.3, 8), cGeo = new THREE.SphereGeometry(0.95, 14, 10);
    for (let k = 0; k < 30; k++) {
      const an = ((k + 0.5) / 30) * Math.PI * 2;
      if (nearCross(an, 0.16)) continue;
      const x = Math.cos(an) * 34.6, z = Math.sin(an) * 34.6;
      if (landF(x, z) > -3.2 || onOil(x, z, 0.8) || nearOutDoor(x, z)) continue;
      const t = new THREE.Group();
      t.add(m(tGeo, trunk, 0, 0.65, 0));
      const c = m(cGeo, leaf[k % 2], 0, 1.95, 0);
      c.scale.set(1, 1.1, 1);
      t.add(c);
      t.position.set(x, 0, z);
      inst.addGroup(t);
      this.addObstacleCircle(x, z, 0.3);
    }
    inst.build();
    const pole = toon('#5B6470'), lampTop = this.glow('#FFF1B8');
    const lamps = new THREE.Group();
    for (let k = 0; k < 18; k++) {
      const an = ((k + 0.5) / 18) * Math.PI * 2;
      if (nearCross(an, 0.14)) continue;
      const x = Math.cos(an) * 28.05, z = Math.sin(an) * 28.05;
      const l = new THREE.Group();
      if (hasPack('town')) this.lanternAt(l, 0, 0, lampTop); // 2026-12-09: Kenney 동화 마을 가로등
      else {
        l.add(m(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 8), pole, 0, 1.3, 0));
        l.add(m(new THREE.BoxGeometry(0.5, 0.08, 0.08), pole, 0.22, 2.55, 0));
        l.add(m(new THREE.SphereGeometry(0.17, 12, 8), lampTop, 0.45, 2.45, 0));
      }
      l.position.set(x, 0, z);
      l.rotation.y = Math.atan2(-Math.cos(an), -Math.sin(an)) - Math.PI / 2;
      lamps.add(l);
      this.addObstacleCircle(x, z, 0.15);
    }
    mergeStatic(lamps);
    this.scene.add(lamps);
  }

  // ---------- 구역 둘레와 입구 문 (2026-12 새 지도) ----------
  // 구역 바닥 둘레에 낮은 돌 연석과 꽃을 두르고(입구 쪽은 비운다), 바닷가 마을·이웃 마을·보드게임 공원·숨바꼭질 숲 입구에 이름 문을 세운다
  // (놀이동산과 레이싱 경기장은 안에 제 문이 있다). 둘레 길에서 큰길이 갈라지는 곳마다 이정표를 둔다
  buildGates() {
    const curb = toon('#E6DCC6');
    curb.polygonOffset = true; curb.polygonOffsetFactor = -3; curb.polygonOffsetUnits = -6;
    const COL = { pool: '#7FD3EF', park: '#F6B9CF', nbr: '#F7D58A', board: '#C9B6F2', hide: '#7CC46F', race: '#F0A46C', field: '#E2B64A', air: '#8FB8F0', hill: '#8CCB7A' };
    const flowers = [], fr = rng(515), cols = ['#EF6461', '#F6D55C', '#F6A2C4', '#FFFDF7', '#A07FE3', '#7EC8F2'];
    for (const d of DISTRICTS) {
      const I = d.I, ga = Math.atan2(d.gate.z - I.z, d.gate.x - I.x), gap = 3.4 / I.r;
      const ring = new THREE.Mesh(new THREE.RingGeometry(I.r - 0.1, I.r + 0.25, 140, 1, -(ga + Math.PI * 2 - gap), Math.PI * 2 - gap * 2), curb);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(I.x, 0.03, I.z);
      ring.receiveShadow = true;
      this.scene.add(ring);
      // 꽃: 둘레 바깥 0.9에 2.4마다 한 무더기 (바다와 길 위는 빼고)
      const n = Math.floor((Math.PI * 2 * I.r) / 3.0);
      for (let k = 0; k < n; k++) {
        const an = ga + gap + 0.15 + (k / n) * (Math.PI * 2 - gap * 2 - 0.3);
        const x = I.x + Math.cos(an) * (I.r + 0.95), z = I.z + Math.sin(an) * (I.r + 0.95);
        if (landF(x, z) > -2.6 || onRoad(x, z, 0.6) || onGym(x, z, 0.6)) continue;
        if (DISTRICTS.some((o) => o !== d && Math.hypot(x - o.I.x, z - o.I.z) < o.I.r + 0.8)) continue;
        const col = cols[Math.floor(fr() * cols.length)];
        for (let j = 0; j < 2; j++) { const fx = x + (fr() - 0.5) * 0.9, fz = z + (fr() - 0.5) * 0.9; if (!onRoad9(fx, fz, 0.2)) flowers.push([fx, fz, col]); }
      }
      // 이름 문: 큰길 끝에서 큰길을 가로질러 (기둥 둘, 들보, 간판)
      if (d.id !== 'park' && d.id !== 'race') {
        const L = Math.hypot(d.gate.x, d.gate.z), ux = d.gate.x / L, uz = d.gate.z / L, yaw = Math.atan2(ux, uz);
        const g = new THREE.Group(), post = toon('#FFFDF7'), top = toon(COL[d.id]);
        for (const sx of [-1, 1]) {
          g.add(cyl(0.2, 0.24, 2.9, post, sx * 2.55, 1.45, 0, 12));
          g.add(ball(0.26, top, sx * 2.55, 3.0, 0, 12));
        }
        g.add(box(5.6, 0.32, 0.34, top, 0, 2.75, 0));
        const sg = signMesh(d.name, 3.0, { bg: '#FFFDF7', fg: '#4E3626', border: COL[d.id] });
        sg.position.set(0, 3.25, 0.05);
        g.add(sg);
        const back = signMesh(d.name, 3.0, { bg: '#FFFDF7', fg: '#4E3626', border: COL[d.id] });
        back.position.set(0, 3.25, -0.05);
        back.rotation.y = Math.PI;
        g.add(back);
        g.position.set(d.gate.x - ux * 0.6, 0, d.gate.z - uz * 0.6);
        g.rotation.y = yaw + Math.PI; // 간판 앞면이 시내 쪽을 본다
        mergeStatic(g);
        this.scene.add(g);
        for (const sx of [-1, 1]) this.addObstacleCircle(g.position.x + Math.cos(yaw) * sx * 2.55, g.position.z - Math.sin(yaw) * sx * 2.55, 0.28);
      }
    }
    // 이정표: 큰길이 둘레 길에서 갈라지는 곳 오른쪽(시내에서 보아)
    for (const a of AVENUES) {
      const d = DISTRICTS.find((o) => o.id === a.id);
      const name = d ? d.name : '새벽 언덕';
      const an = (a.deg * Math.PI) / 180, ux = Math.cos(an), uz = Math.sin(an);
      const x = ux * 36.0 - uz * (a.hw + 1.2), z = uz * 36.0 + ux * (a.hw + 1.2);
      if (landF(x, z) > -2.4) continue;
      const sg = this.postSign(name, 1.8);
      sg.position.set(x, 0, z);
      sg.rotation.y = Math.atan2(-ux, -uz);
      mergeStatic(sg);
      this.scene.add(sg);
      this.addObstacleCircle(x, z, 0.15);
    }
    this.addFlowers(flowers);
  }
  // 꽃 무더기 (인스턴스): [x, z, 색] 목록. 시내 가운데 기준 부채꼴 여덟 조각으로 나눠 그린다 (화면 밖 조각은 그리지 않게)
  addFlowers(spots) {
    if (!spots.length) return;
    const petalGeo = this.flowerGeo || (this.flowerGeo = [new THREE.IcosahedronGeometry(0.09, 0), new THREE.IcosahedronGeometry(0.07, 0), new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4)]);
    const mats = this.flowerMats || (this.flowerMats = [toon('#FFFFFF'), toon('#F4C542'), toon('#4E9A45')]);
    const buckets = Array.from({ length: 8 }, () => []);
    for (const sp of spots) buckets[Math.floor(((Math.atan2(sp[1], sp[0]) + Math.PI) / (Math.PI * 2)) * 8) % 8].push(sp);
    const mat4 = new THREE.Matrix4(), col = new THREE.Color();
    for (const list of buckets) {
      if (!list.length) continue;
      const petals = new THREE.InstancedMesh(petalGeo[0], mats[0], list.length * 5);
      const centers = new THREE.InstancedMesh(petalGeo[1], mats[1], list.length);
      const stems = new THREE.InstancedMesh(petalGeo[2], mats[2], list.length);
      list.forEach(([x, z, c], i) => {
        const h = 0.28 + (i % 3) * 0.04;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          mat4.makeTranslation(x + Math.cos(a) * 0.1, h, z + Math.sin(a) * 0.1);
          petals.setMatrixAt(i * 5 + k, mat4);
          petals.setColorAt(i * 5 + k, col.set(c));
        }
        mat4.makeTranslation(x, h + 0.02, z);
        centers.setMatrixAt(i, mat4);
        mat4.makeTranslation(x, h / 2, z);
        stems.setMatrixAt(i, mat4);
      });
      petals.castShadow = false;
      for (const o of [petals, centers, stems]) { o.computeBoundingSphere(); this.scene.add(o); }
    }
  }
  // ---------- 시내와 구역 밖 빈 땅 (2026-12 새 지도) ----------
  // 숲(북쪽은 바늘잎나무가 많다), 덤불, 돌, 꽃밭, 풀포기. 숲은 크게 모였다가 빈터가 있게 한다. 둘레 길, 큰길, 구역, 바닷가는 비운다
  buildCountry() {
    const r = rng(901);
    const trunk = toon('#8A5A3B');
    const leaves = [toon('#5FAE4E'), toon('#6DBE5A'), toon('#7ACB66'), toon('#57A148')];
    const pine = [toon('#3F8F55'), toon('#4A9C5F')];
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.5, 8);
    const crownGeo = new THREE.SphereGeometry(1.15, 11, 8), crownGeo2 = new THREE.SphereGeometry(0.75, 9, 6);
    const coneGeo = [new THREE.ConeGeometry(1.3, 1.6, 9), new THREE.ConeGeometry(1.05, 1.4, 9), new THREE.ConeGeometry(0.75, 1.2, 9)];
    // 마을 들판(2026-12-08)을 짓기 전 땅과 구역, 큰길로 자리를 고른다 (숲과 꽃 자리가 예전 그대로 남게).
    // 고른 자리가 들판이나 들판 큰길에 걸리면 그것만 심지 않는다 (뽑는 수는 똑같이 써서 뒤의 자리가 밀리지 않게)
    // 진숲 비행장(2026-12-08)도 같다: 예전 땅과 구역으로 고르고, 비행장과 비행장 큰길에 걸린 것만 심지 않는다
    const OLD_D = DISTRICTS.filter((d) => !NEW_DISTRICTS.includes(d.id)), OLD_A = AVENUES.filter((a) => !NEW_DISTRICTS.includes(a.id));
    const ND = DISTRICTS.filter((d) => NEW_DISTRICTS.includes(d.id)), NA = AVENUES.filter((a) => NEW_DISTRICTS.includes(a.id));
    // 마을 일터(2026-12-08)와 새 회사 셋(자동차 공장, 건설 사무실과 공사 마당) 자리도 같은 방법으로 비운다
    // 진숲 쉼터(2026-12-15) 데크와 둘레, 진숲 노래방과 네컷 사진관(2026-12-16) 자리도 같은 방법으로 비운다
    const onField = (x, z, pad) => ND.some((d) => Math.hypot(x - d.I.x, z - d.I.z) < d.I.r + 1.9 + pad) || NA.some((a) => segDist(x, z, a.x0, a.z0, a.x1, a.z1) < a.hw + 2.2 + pad) || onWorks(x, z, 0.6 + pad) || onFirms(x, z, 0.6 + pad) || onCafe(x, z, 1.6 + pad) || onSing(x, z, 1.4 + pad) || onPhoto(x, z, 1.4 + pad) || onSchool(x, z, 1.4 + pad) || onGym(x, z, 1.4 + pad) || onOil(x, z, 0.8 + pad) || nearOutDoor(x, z, pad);
    const free = (x, z, pad) => {
      if (landOldF(x, z) > -3.0 - pad * 0.5) return false;
      if (Math.hypot(x, z) < RING_ROAD.r + RING_ROAD.hw + 2.4 + pad) return false;
      for (const d of OLD_D) if (Math.hypot(x - d.I.x, z - d.I.z) < d.I.r + 1.9 + pad) return false;
      for (const a of OLD_A) if (segDist(x, z, a.x0, a.z0, a.x1, a.z1) < a.hw + 2.2 + pad) return false;
      if (Math.hypot(x - CAVE.x, z - CAVE.z) < 7.5 + pad) return false;
      if (Math.hypot(x - pierPoint(0).x, z - pierPoint(0).z) < 4 + pad) return false;
      if (onHarbor(x, z, 2.5 + pad)) return false;
      return true;
    };
    // 숲이 모이는 정도 (0~1): 느린 물결 둘을 곱한다
    const dense = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.085 + 1.3) * Math.sin(z * 0.07 - 0.4);
    // 부채꼴 여덟 조각(시내 가운데 기준)마다 따로 모아 그린다: 화면 밖 조각은 그리지 않는다
    const insts = Array.from({ length: 8 }, () => new Instancer(this.scene));
    const instAt = (x, z) => insts[Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8) % 8];
    const cell = new Map(), C = 3.2, ck = (x, z) => `${Math.floor(x / C)},${Math.floor(z / C)}`;
    const tooClose = (x, z, d) => {
      const i = Math.floor(x / C), j = Math.floor(z / C);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz] of cell.get(`${i + a},${j + b}`) || []) if (Math.hypot(px - x, pz - z) < d) return true;
      return false;
    };
    const W = LAND_BOX.x1 - LAND_BOX.x0, H = LAND_BOX.z1 - LAND_BOX.z0;
    let made = 0;
    for (let tries = 0; tries < 26000 && made < 340; tries++) {
      const x = LAND_BOX.x0 + r() * W, z = LAND_BOX.z0 + r() * H;
      if (r() > 0.18 + dense(x, z) * 0.82) continue;
      if (!free(x, z, 0) || tooClose(x, z, 2.9)) continue;
      const k = ck(x, z);
      if (!cell.has(k)) cell.set(k, []);
      cell.get(k).push([x, z]);
      made++;
      const t = new THREE.Group(), s = 0.85 + r() * 0.45;
      const isPine = r() < (z < -35 ? 0.65 : 0.25);
      t.add(m(trunkGeo, trunk, 0, 0.75, 0));
      if (isPine) { const pm = pine[made % 2]; coneGeo.forEach((g, i) => t.add(m(g, pm, 0, 1.9 + i * 0.85, 0))); }
      else {
        const lm = leaves[made % 4], c1 = m(crownGeo, lm, 0, 2.35, 0);
        c1.scale.set(1, 0.9, 1);
        t.add(c1, m(crownGeo2, lm, 0.55, 2.9, 0.2), m(crownGeo2, lm, -0.5, 2.75, -0.25));
      }
      t.position.set(x, 0, z);
      t.scale.setScalar(s);
      t.rotation.y = r() * Math.PI * 2;
      if (onField(x, z, 0)) continue;
      instAt(x, z).addGroup(t);
      this.addObstacleCircle(x, z, 0.38 * s);
    }
    // 덤불과 돌
    const bushGeo = new THREE.SphereGeometry(0.55, 12, 9), rockGeo = new THREE.DodecahedronGeometry(0.5, 0), rockM = toon('#B7B4AC');
    for (let i = 0, n = 0; i < 4000 && n < 70; i++) {
      const x = LAND_BOX.x0 + r() * W, z = LAND_BOX.z0 + r() * H;
      if (!free(x, z, 0.2) || tooClose(x, z, 1.6)) continue;
      n++;
      const b = new THREE.Group(), lm = leaves[n % 4];
      b.add(m(bushGeo, lm, 0, 0.35, 0));
      const b2 = m(bushGeo, lm, 0.5, 0.28, 0.1);
      b2.scale.setScalar(0.75);
      b.add(b2);
      b.position.set(x, 0, z);
      if (onField(x, z, 0.2)) continue;
      instAt(x, z).addGroup(b);
      this.addObstacleCircle(x, z, 0.6);
    }
    for (let i = 0, n = 0; i < 3000 && n < 26; i++) {
      const x = LAND_BOX.x0 + r() * W, z = LAND_BOX.z0 + r() * H;
      if (!free(x, z, 0) || tooClose(x, z, 1.4)) continue;
      n++;
      const rk = m(rockGeo, rockM, x, 0.2, z);
      rk.scale.set(1 + r() * 0.6, 0.6 + r() * 0.4, 1 + r() * 0.5);
      rk.rotation.y = r() * 3;
      if (onField(x, z, 0)) continue;
      instAt(x, z).addGroup(rk);
      this.addObstacleCircle(x, z, 0.55);
    }
    for (const it of insts) it.build();
    this.countryTrees = made;
    // 꽃밭: 빈터에 둥근 꽃 무더기 (한 가지 색씩), 큰길 가에 한 줄
    const flowers = [], cols = ['#EF6461', '#F6D55C', '#F6A2C4', '#FFFDF7', '#A07FE3', '#7EC8F2'];
    for (let i = 0, n = 0; i < 6000 && n < 46; i++) {
      const cx = LAND_BOX.x0 + r() * W, cz = LAND_BOX.z0 + r() * H;
      if (dense(cx, cz) > 0.45 || !free(cx, cz, 1.2) || tooClose(cx, cz, 2.4)) continue;
      n++;
      const col = cols[n % cols.length];
      for (let k = 0; k < 10; k++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 1.6; const fx = cx + Math.cos(a) * d, fz = cz + Math.sin(a) * d; if (free(fx, fz, 0) && !onField(fx, fz, 0)) flowers.push([fx, fz, col]); }
    }
    for (const a of AVENUES) {
      const dx = a.x1 - a.x0, dz = a.z1 - a.z0, L = Math.hypot(dx, dz), nx = dz / L, nz = -dx / L;
      for (let d = 1.5; d < L - 1; d += 1.3) for (const sd of [-1, 1]) {
        const x = a.x0 + (dx / L) * d + nx * sd * (a.hw + 0.7), z = a.z0 + (dz / L) * d + nz * sd * (a.hw + 0.7);
        if (landF(x, z) < -2.6 && !DISTRICTS.some((o) => Math.hypot(x - o.I.x, z - o.I.z) < o.I.r + 0.6)) flowers.push([x, z, cols[(Math.round(d) + (sd > 0 ? 2 : 0)) % cols.length]]);
      }
    }
    this.addFlowers(flowers);
    // 풀포기
    const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 0.32, 4), toon('#5FA64A'), 1500);
    const mat4 = new THREE.Matrix4();
    let ti = 0;
    for (let i = 0; i < 9000 && ti < 1500; i++) {
      const x = LAND_BOX.x0 + r() * W, z = LAND_BOX.z0 + r() * H;
      if (!free(x, z, -1.2) || onField(x, z, -1.2)) continue;
      for (let k = 0; k < 3 && ti < 1500; k++) { mat4.makeRotationZ((k - 1) * 0.35); mat4.setPosition(x + (k - 1) * 0.1, 0.12, z); tufts.setMatrixAt(ti++, mat4); }
    }
    tufts.count = ti;
    tufts.computeBoundingSphere();
    this.scene.add(tufts);
  }

  // ---------- 건물 ----------
  addObstacleBox(x, z, hw, hd, rot = 0) {
    this.obstacles.push({ t: 'b', x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot) });
    this.obsGrid = null;
  }
  // hard: 길 그물을 이을 때도 비켜 간다 (작은 기둥·소품. 나무처럼 작은 것은 길 그물에서 눈감아 준다)
  addObstacleCircle(x, z, r, hard = false) { this.obstacles.push({ t: 'c', x, z, r, hard }); this.obsGrid = null; }
  // 길 찾기를 빠르게: 장애물을 4×4 칸에 나눠 둔다
  obsNear(x, z) {
    const C = 4;
    if (!this.obsGrid) {
      this.obsGrid = new Map();
      for (const o of this.obstacles) {
        const R = (o.t === 'c' ? o.r : Math.hypot(o.hw, o.hd)) + 1.0;
        for (let cx = Math.floor((o.x - R) / C); cx <= Math.floor((o.x + R) / C); cx++) {
          for (let cz = Math.floor((o.z - R) / C); cz <= Math.floor((o.z + R) / C); cz++) {
            const k = (cx + 500) * 1000 + cz + 500;
            if (!this.obsGrid.has(k)) this.obsGrid.set(k, []);
            this.obsGrid.get(k).push(o);
          }
        }
      }
    }
    return this.obsGrid.get((Math.floor(x / C) + 500) * 1000 + Math.floor(z / C) + 500) || NO_OBS;
  }

  placeBuilding(id, group, { x, z, rot, hw, hd, doorZ, name, fade = 4.2 }) {
    group.position.set(x, 0, z);
    group.rotation.y = rot;
    group.userData.pick = { type: 'building', id };
    mergeStatic(group);
    this.scene.add(group);
    this.pickRoots.push(group);
    this.addObstacleBox(x, z, hw, hd, rot);
    const dz = doorZ;
    const door = new THREE.Vector3(x + Math.sin(rot) * dz, 0, z + Math.cos(rot) * dz);
    this.doors.push({ id, name, pos: door, group });
    this.makeFadeable(group, x, z, fade);
    return door;
  }

  makeFadeable(group, x, z, r) {
    const mats = [];
    group.traverse((o) => {
      if (!o.isMesh) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = list.map((mt) => {
        const c = mt.clone();
        c.userData.base = mt.opacity;
        if (this.glowMats.includes(mt)) this.glowMats.push(c);
        mats.push(c);
        return c;
      });
      o.material = Array.isArray(o.material) ? cloned : cloned[0];
    });
    const f = { x, z, r, mats, op: 1 };
    this.fadeables.push(f);
    group.userData.fade = f;
    return f;
  }

  glow(color) {
    const mt = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), emissive: new THREE.Color('#FFD27A'), emissiveIntensity: 0 });
    this.glowMats.push(mt);
    return mt;
  }

  windowMesh(w, h, x, y, z, frame = '#FFFDF7') {
    const g = new THREE.Group();
    g.add(box(w + 0.18, h + 0.18, 0.1, toon(frame), 0, 0, -0.01));
    g.add(box(w, h, 0.12, this.glow('#9FD8F0'), 0, 0, 0.01));
    g.add(box(w, 0.07, 0.14, toon(frame), 0, 0, 0.03));
    g.add(box(0.07, h, 0.14, toon(frame), 0, 0, 0.03));
    g.position.set(x, y, z);
    return g;
  }

  buildBuildings() {
    // 말씀 활동을 하는 세 곳(암송의 집, 통독 등대, 묵상의 숲)은 마을에서 가장 크고 멀리서도 보이는 건물로 짓는다
    const pageTex = (lines, sub) => canvasTexture(256, 320, (ctx, w, hh) => {
      ctx.fillStyle = '#FFFBEF'; ctx.fillRect(0, 0, w, hh);
      ctx.strokeStyle = '#E8D7B5'; ctx.lineWidth = 3;
      for (let y = 70; y < hh - 20; y += 34) { ctx.beginPath(); ctx.moveTo(26, y); ctx.lineTo(w - 26, y); ctx.stroke(); }
      ctx.fillStyle = '#8B4A2E'; ctx.textAlign = 'center';
      ctx.font = `46px ${FONT}`;
      lines.forEach((t, i) => ctx.fillText(t, w / 2, 120 + i * 64));
      if (sub) { ctx.font = `26px ${FONT}`; ctx.fillStyle = '#B07A4F'; ctx.fillText(sub, w / 2, hh - 40); }
    });
    // 펼친 큰 책 (cover: 표지 색, left·right: 두 쪽 그림)
    const openBook = (wd, dp, cover, left, right) => {
      const bk = new THREE.Group();
      const pm = (tex) => new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() });
      const paper = toon('#FFF6E0');
      for (const [sx, tex] of [[-1, left], [1, right]]) {
        const half = new THREE.Group();
        half.add(box(wd / 2, 0.08, dp, toon(cover), sx * wd / 4, 0, 0));
        half.add(m(new THREE.BoxGeometry(wd / 2 - 0.08, 0.1, dp - 0.1), [paper, paper, pm(tex), paper, paper, paper], sx * wd / 4, 0.08, 0));
        half.rotation.z = -sx * 0.16;
        bk.add(half);
      }
      bk.add(box(0.05, 0.02, dp * 1.05, toon('#E5484D'), 0.06, 0.15, 0.08)); // 책갈피 끈
      return bk;
    };

    // 암송의 집: 종탑이 있는 큰 집과 앞마당의 펼친 말씀 책
    {
      const g = new THREE.Group();
      const cream = toon('#FFF3D9'), coral = toon('#EC7A5C'), wood = toon('#A06E45'), gold = toon('#F4C542');
      g.add(box(8.4, 0.4, 6.8, toon('#D9C8A8'), 0, 0.2, 0));
      for (let i = 0; i < 3; i++) g.add(box(2.6 - i * 0.2, 0.14, 0.5, toon('#E3D3B5'), 0, 0.07 + i * 0.14, 3.6 - i * 0.28)); // 계단
      g.add(box(7.2, 3.8, 5.6, cream, 0, 2.3, 0));
      g.add(box(7.34, 0.4, 5.74, toon('#E9C99E'), 0, 0.6, 0));
      g.add(box(7.34, 0.16, 5.74, toon('#E9C99E'), 0, 4.15, 0));
      const roof = prism(8.8, 3.1, 7.0, coral);
      roof.position.y = 4.2;
      g.add(roof);
      const gable = prism(7.0, 2.5, 0.12, cream);
      gable.position.set(0, 4.22, 2.76);
      g.add(gable);
      const round = cyl(0.55, 0.55, 0.12, this.glow('#9FD8F0'), 0, 5.2, 2.88, 28);
      round.rotation.x = Math.PI / 2;
      g.add(round);
      g.add(m(new THREE.TorusGeometry(0.58, 0.09, 8, 28), toon('#FFFDF7'), 0, 5.2, 2.9));
      // 큰 아치 문
      g.add(box(2.1, 2.8, 0.12, toon('#E9C99E'), 0, 1.8, 2.82));
      g.add(box(1.7, 2.2, 0.16, wood, 0, 1.5, 2.85));
      const arch = cyl(0.85, 0.85, 0.16, wood, 0, 2.6, 2.85, 28);
      arch.rotation.x = Math.PI / 2;
      g.add(arch);
      g.add(box(0.04, 2.9, 0.18, toon('#7A5233'), 0, 1.85, 2.87));
      g.add(ball(0.1, gold, 0.5, 1.5, 2.98));
      g.add(ball(0.1, gold, -0.5, 1.5, 2.98));
      for (const sx of [-1, 1]) {
        g.add(this.windowMesh(1.2, 1.3, sx * 2.45, 2.4, 2.84));
        g.add(box(1.4, 0.3, 0.42, wood, sx * 2.45, 1.55, 3.02));
        for (let i = 0; i < 4; i++) g.add(ball(0.12, toon(['#EF6461', '#F6D55C', '#F6A2C4', '#FAF6EC'][i]), sx * 2.45 - 0.48 + i * 0.32, 1.76, 3.05, 10));
        // 옆벽 창
        const sw = this.windowMesh(1.0, 1.2, sx * 3.62, 2.4, 0);
        sw.rotation.y = sx * Math.PI / 2;
        g.add(sw);
      }
      const sign = signMesh('암송의 집', 3.2, { bg: '#FFF6E0', fg: '#8B4A2E', border: '#EC7A5C' });
      sign.position.set(0, 3.82, 2.92);
      g.add(sign);
      // 종탑: 뒤 왼쪽 모서리에 높이 솟은 탑, 열린 종루에 금빛 종, 뾰족 지붕 위 십자가
      {
        const tw = new THREE.Group();
        tw.add(box(2.0, 7.4, 2.0, cream, 0, 3.7, 0));
        tw.add(box(2.12, 0.2, 2.12, toon('#E9C99E'), 0, 4.4, 0));
        tw.add(box(2.16, 0.24, 2.16, toon('#E9C99E'), 0, 7.4, 0));
        for (const [px, pz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) tw.add(box(0.3, 1.7, 0.3, cream, px, 8.35, pz));
        tw.add(box(2.24, 0.26, 2.24, toon('#E9C99E'), 0, 9.3, 0));
        tw.add(cyl(0.05, 0.05, 0.4, toon('#7A5233'), 0, 9.0, 0, 6));
        tw.add(cyl(0.18, 0.55, 0.75, gold, 0, 8.45, 0, 18)); // 종
        tw.add(ball(0.12, toon('#C99A2E'), 0, 8.02, 0, 10));
        const spire = cyl(0, 1.55, 2.4, coral, 0, 10.6, 0, 4);
        spire.rotation.y = Math.PI / 4;
        tw.add(spire);
        tw.add(box(0.12, 0.85, 0.12, gold, 0, 12.2, 0));
        tw.add(box(0.5, 0.12, 0.12, gold, 0, 12.35, 0));
        const tr = this.windowMesh(0.6, 0.9, 0, 5.6, 1.02);
        tw.add(tr);
        tw.position.set(-2.6, 0, -1.5);
        g.add(tw);
      }
      // 앞마당: 받침 위에 펼친 큰 말씀 책
      {
        const mon = new THREE.Group();
        mon.add(box(1.5, 0.75, 1.1, toon('#D9CBB4'), 0, 0.38, 0));
        mon.add(box(1.7, 0.12, 1.3, toon('#C9B99E'), 0, 0.78, 0));
        const bk = openBook(2.2, 1.5, '#C2453A', pageTex(['말씀을', '마음에'], '외우고'), pageTex(['새겨요'], '또 외워요'));
        bk.position.set(0, 0.95, 0);
        bk.rotation.x = -0.35;
        mon.add(bk);
        mon.position.set(3.6, 0, 4.1);
        mon.rotation.y = -0.45;
        g.add(mon);
      }
      // 칠판
      const easel = new THREE.Group();
      easel.add(box(0.08, 1.5, 0.08, wood, -0.55, 0.75, 0));
      easel.add(box(0.08, 1.5, 0.08, wood, 0.55, 0.75, 0));
      const board = m(new THREE.BoxGeometry(1.4, 0.95, 0.06), [wood, wood, wood, wood,
        new THREE.MeshToonMaterial({ gradientMap: toonGradient(), map: canvasTexture(256, 176, (ctx, w, h) => {
          ctx.fillStyle = '#3F6B4E'; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#A06E45'; ctx.lineWidth = 12; ctx.strokeRect(0, 0, w, h);
          ctx.fillStyle = '#FFFDF2'; ctx.textAlign = 'center'; ctx.font = `40px ${FONT}`;
          ctx.fillText('말씀', w / 2, 74); ctx.fillText('외워요!', w / 2, 126);
        }) }), wood], 0, 1.25, 0.04);
      easel.add(board);
      easel.position.set(-3.7, 0, 3.9);
      easel.rotation.y = 0.45;
      g.add(easel);
      this.placeBuilding('memory', g, { x: -11.0, z: -13.4, rot: 0.32, hw: 4.2, hd: 3.4, doorZ: 4.6, name: '암송의 집', fade: 5.6 });
      this.addObstacleBox(-11.0 + Math.cos(0.32) * 3.6 + Math.sin(0.32) * 4.1, -13.4 - Math.sin(0.32) * 3.6 + Math.cos(0.32) * 4.1, 0.85, 0.65, 0.32 - 0.45);
    }

    // 통독 등대 (2027-01-01부터, js/tdhouse.js): 필사 도서관을 허문 자리에 선다. 문 id는 그대로 'library'
    if (TD_ON) this.tdHouse = buildTdHouse(this, { signMesh, prism, openBook, pageTex });
    // 필사 도서관: 기둥과 박공이 있는 2층 도서관, 파란 둥근 지붕 위 금빛 깃펜, 큰 연필 탑, 책 계단 (2026-12-31까지)
    else {
      const g = new THREE.Group();
      const wall = toon('#EAF2FF'), blue = toon('#5B8BD9'), white = toon('#FFFDF7'), gold = toon('#F4C542');
      g.add(box(9.0, 0.4, 7.0, toon('#D9D2C2'), 0, 0.2, 0));
      g.add(box(8.0, 4.6, 5.6, wall, 0, 2.7, 0));
      g.add(box(8.14, 0.22, 5.74, white, 0, 2.55, 0)); // 층 띠
      g.add(box(8.3, 0.3, 5.9, white, 0, 5.1, 0));
      const roof = prism(8.6, 1.6, 6.2, blue);
      roof.position.y = 5.2;
      g.add(roof);
      // 둥근 지붕과 깃펜
      g.add(cyl(1.85, 1.85, 1.1, white, 0, 6.6, -0.2, 28));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const win = box(0.28, 0.6, 0.06, this.glow('#9FD8F0'), Math.sin(a) * 1.86, 6.62, -0.2 + Math.cos(a) * 1.86);
        win.rotation.y = a; // add()는 부모를 돌려주므로 만든 다음 돌린다
        g.add(win);
      }
      const dome = m(new THREE.SphereGeometry(1.95, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), blue, 0, 7.15, -0.2);
      g.add(dome);
      g.add(ball(0.22, gold, 0, 9.15, -0.2, 12));
      {
        const quill = new THREE.Group();
        const fe = ball(1, white, 0, 0.9, 0, 14);
        fe.scale.set(0.12, 0.85, 0.32);
        quill.add(fe);
        quill.add(cyl(0.025, 0.035, 1.9, toon('#E3D3B5'), 0, 0.85, 0, 6));
        const nib = cyl(0.0, 0.07, 0.3, gold, 0, -0.18, 0, 8);
        nib.rotation.x = Math.PI;
        quill.add(nib);
        quill.position.set(0, 9.55, -0.2);
        quill.rotation.z = -0.35;
        g.add(quill);
      }
      // 앞 기둥 넷과 박공
      g.add(box(6.2, 0.3, 1.6, white, 0, 0.55, 3.55));
      for (const px of [-2.6, -0.9, 0.9, 2.6]) {
        g.add(cyl(0.24, 0.28, 4.2, white, px, 2.75, 3.75, 16));
        g.add(box(0.7, 0.2, 0.7, white, px, 4.9, 3.75));
      }
      g.add(box(6.4, 0.36, 1.7, white, 0, 5.1, 3.55));
      const ped = prism(6.6, 1.5, 1.7, white);
      ped.position.set(0, 5.28, 3.55);
      g.add(ped);
      const sign = signMesh('필사 도서관', 3.4, { bg: '#FFFDF7', fg: '#2F4A8A', border: '#5B8BD9' });
      sign.position.set(0, 5.75, 4.46);
      g.add(sign);
      // 문과 창 (1층 둘, 2층 넷)
      // 문 위 반달 창은 문보다 뒤에 두어 두 앞면이 겹쳐 깜빡이지 않게 한다 (문 앞면 2.98, 창 앞면 2.86, 가운데 줄 3.04)
      g.add(box(2.0, 2.6, 0.16, toon('#7C5235'), 0, 1.7, 2.9));
      g.add(box(0.05, 2.5, 0.1, toon('#5E3D27'), 0, 1.7, 2.99));
      const fan = cyl(1.0, 1.0, 0.1, this.glow('#BFE6F2'), 0, 3.0, 2.81, 24);
      fan.rotation.x = Math.PI / 2;
      g.add(fan);
      for (const sx of [-1, 1]) g.add(this.windowMesh(1.0, 1.5, sx * 2.9, 1.6, 2.84));
      for (const wx of [-3.0, -1.6, 1.6, 3.0]) g.add(this.windowMesh(0.8, 1.2, wx, 3.75, 2.84));
      // 책 계단: 큰 책 세 권을 쌓아 문 앞 계단으로
      ['#EF6461', '#4FA36C', '#4D7DDB'].forEach((col, i) => {
        g.add(box(3.0 - i * 0.5, 0.2, 1.4 - i * 0.35, toon(col), 0, 0.5 + i * 0.2, 4.45 - i * 0.2));
        g.add(box(2.9 - i * 0.5, 0.14, 0.06, white, 0, 0.5 + i * 0.2, 5.16 - i * 0.37));
      });
      // 연필 탑
      const pencil = new THREE.Group();
      pencil.add(cyl(0.75, 0.75, 7.0, toon('#F6D55C'), 0, 3.5, 0, 6));
      // 쇠 띠와 지우개는 높이가 겹치지 않게 (겹치면 같은 자리 두 면이 번갈아 보여 깜빡인다)
      pencil.add(cyl(0.78, 0.78, 0.45, toon('#C9C9CF'), 0, 0.725, 0, 6));
      pencil.add(cyl(0.76, 0.76, 0.5, toon('#F6A2C4'), 0, 0.25, 0, 6));
      pencil.add(cyl(0.22, 0.75, 1.35, toon('#F3D2A2'), 0, 7.68, 0, 6));
      pencil.add(cyl(0.0, 0.22, 0.42, toon('#3B3B42'), 0, 8.56, 0, 6));
      pencil.position.set(4.9, 0, -1.4);
      g.add(pencil);
      // 책 더미
      ['#EF6461', '#4FA36C', '#4D7DDB', '#F49A4C', '#A07FE3'].forEach((col, i) => g.add(box(1.1 - i * 0.07, 0.26, 0.76, toon(col), -4.2 + (i % 2) * 0.08, 0.53 + i * 0.27, 3.4)));
      this.placeBuilding('library', g, { x: 11.2, z: -13.4, rot: -0.32, hw: 4.5, hd: 3.6, doorZ: 5.1, name: '필사 도서관', fade: 5.8 });
      buildTdNotice(this, { canvasTexture, font: FONT });
    }

    // 열매 상점 (2026-12-09: Kenney 동화 마을 조각으로 다시 지었다. 꾸러미가 없으면 아래 예전 모양)
    if (hasPack('town')) {
      const g = new THREE.Group();
      g.add(box(6.0, 0.36, 4.8, toon('#E6D6B8'), 0, 0.18, 0));
      const R = (dx, dz) => Math.atan2(-dz, dx);
      const v = palette({ plaster: '#FFEBCB', timber: '#D99A62', roofLow: '#D2694B', plank: '#C98552' });
      const body = townHouse({ W: 3, D: 2, cw: 1.8, cd: 2.0, roof: 'low', ridge: 'x', roofH: 1.7, eave: 0.35, variant: v, floors: [
        { h: 2.7, front: ['wall-window-shutters', 'wall-door', 'wall-window-shutters'], left: ['wall-window-round', 'wall'], right: ['wall', 'wall-window-round'], back: ['wall', 'wall-window-small', 'wall'] },
      ], extras: (h, { hw, hd, top, o }) => {
        putModel(h, 'town', 'chimney', hw - 0.9, top - 0.2, -0.7, 0, [1.6, 2.0, 1.6], o);
        // 문 위 차양과 양쪽 과일 좌판(빨간 차양)
        putModel(h, 'town', 'overhang', 0, 2.2, hd + 0.02, R(0, 1), [2.2, 1.6, 2.0], o);
        for (const sx of [-1, 1]) putModel(h, 'town', 'stall-red', sx * 2.05, 0, hd + 0.75, 0, [1.25, 1.2, 1.05], o);
        for (const sx of [-1, 1]) putModel(h, 'town', 'lantern', sx * (hw + 0.35), 0, hd + 0.35, 0, 1.15, o);
      } });
      body.position.y = 0.36;
      g.add(body);
      // 좌판 위 과일 (Kenney Food Kit)
      const fruits = [['apple', 'orange', 'pear', 'apple', 'lemon', 'grapes'], ['banana', 'strawberry', 'watermelon', 'cherries', 'pineapple', 'apple']];
      [-1, 1].forEach((sx, k) => fruits[k].forEach((f, i) => putModel(g, 'food', f, sx * 2.05 - 0.38 + (i % 3) * 0.38, 0.36 + 0.78, 2.0 + 0.55 + Math.floor(i / 3) * 0.36, i * 0.9, f === 'watermelon' ? 0.9 : f === 'pineapple' ? 1.1 : 1.6)));
      const apple = ball(0.85, toon('#EF6461'), 0, 5.6, 0, 24);
      g.add(apple);
      g.add(cyl(0.06, 0.08, 0.4, toon('#6B4429'), 0, 6.55, 0, 8));
      const leaf = ball(0.25, toon('#6CC24A'), 0.25, 6.55, 0, 12);
      leaf.scale.set(1, 0.4, 0.6);
      g.add(leaf);
      const sign = signMesh('열매 상점', 2.2, { bg: '#FFFDF7', fg: '#C2453A', border: '#B5774B' });
      sign.position.set(0, 3.45, 2.42);
      g.add(sign);
      const soon = signMesh('곧 열려요', 1.2, { bg: '#F6D55C', fg: '#6B4429', border: '#E2A93B', w: 320, h: 120 });
      soon.position.set(0, 1.55, 2.48);
      g.add(soon);
      this.placeBuilding('shop', g, { x: 16.6, z: 1.6, rot: -0.75, hw: 3.0, hd: 2.4, doorZ: 3.9, name: '열매 상점' });
    } else {
      const g = new THREE.Group();
      g.add(box(6.0, 0.36, 4.8, toon('#D9C8A8'), 0, 0.18, 0));
      g.add(box(5.4, 2.8, 4.2, toon('#FFE9C7'), 0, 1.76, 0));
      const roof = prism(6.2, 1.8, 5.0, toon('#B5774B'));
      roof.position.y = 3.14;
      g.add(roof);
      const gable = prism(5.2, 1.4, 0.12, toon('#FFE9C7'));
      gable.position.set(0, 3.16, 2.06);
      g.add(gable);
      const stripes = canvasTexture(256, 64, (ctx, w, h) => {
        for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#FFFDF7' : '#EF6461'; ctx.fillRect(i * 32, 0, 32, h); }
      });
      const awning = m(new THREE.BoxGeometry(5.6, 0.1, 1.7), new THREE.MeshToonMaterial({ map: stripes, gradientMap: toonGradient() }), 0, 2.85, 2.75);
      awning.rotation.x = 0.38;
      g.add(awning);
      for (let i = 0; i < 9; i++) g.add(ball(0.32, toon(i % 2 ? '#FFFDF7' : '#EF6461'), -2.5 + i * 0.625, 2.5, 3.5, 12));
      g.add(box(1.4, 2.0, 0.16, this.glow('#BFE6F2'), 0, 1.36, 2.15));
      g.add(box(1.5, 0.08, 0.2, toon('#A06E45'), 0, 2.38, 2.18));
      const apple = ball(0.85, toon('#EF6461'), 0, 5.35, 0, 24);
      g.add(apple);
      g.add(cyl(0.06, 0.08, 0.4, toon('#6B4429'), 0, 6.3, 0, 8));
      const leaf = ball(0.25, toon('#6CC24A'), 0.25, 6.3, 0, 12);
      leaf.scale.set(1, 0.4, 0.6);
      g.add(leaf);
      const fruitCols = [['#EF6461', '#F49A4C'], ['#F6D55C', '#A2D86E']];
      for (const [s, cols] of [[-1, fruitCols[0]], [1, fruitCols[1]]]) {
        g.add(box(1.2, 0.7, 0.9, toon('#C99B6A'), s * 2.0, 0.71, 3.0));
        for (let i = 0; i < 6; i++) g.add(ball(0.2, toon(cols[i % 2]), s * 2.0 - 0.4 + (i % 3) * 0.4, 1.16, 2.8 + Math.floor(i / 3) * 0.4, 12));
      }
      const sign = signMesh('열매 상점', 2.4, { bg: '#FFFDF7', fg: '#C2453A', border: '#B5774B' });
      sign.position.set(0, 3.55, 2.15);
      g.add(sign);
      const soon = signMesh('곧 열려요', 1.2, { bg: '#F6D55C', fg: '#6B4429', border: '#E2A93B', w: 320, h: 120 });
      soon.position.set(0, 1.55, 2.3);
      g.add(soon);
      this.placeBuilding('shop', g, { x: 16.6, z: 1.6, rot: -0.75, hw: 3.0, hd: 2.4, doorZ: 3.9, name: '열매 상점' });
    }

    // 묵상의 숲: 큰 팔각 정자(지붕 두 겹, 처마 등불)와 그 뒤의 커다란 묵상 나무
    {
      const g = new THREE.Group();
      const wood = toon('#A06E45');
      g.add(cyl(3.8, 3.95, 0.45, toon('#C99B6A'), 0, 0.22, 0, 8));
      g.add(cyl(3.95, 4.1, 0.12, toon('#B88A5C'), 0, 0.06, 0, 8));
      for (let i = 0; i < 2; i++) g.add(box(2.0 - i * 0.3, 0.14, 0.5, toon('#B88A5C'), 0, 0.08 + i * 0.16, 4.05 - i * 0.3));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.sin(a) * 3.3, pz = Math.cos(a) * 3.3;
        g.add(cyl(0.16, 0.19, 3.3, wood, px, 2.05, pz, 10));
        // 난간 (앞 입구는 비운다)
        if (i !== 0 && i !== 7) {
          const b = (((i + 0.5) / 8) * Math.PI * 2) + Math.PI / 8;
          const rail = box(2.4, 0.12, 0.12, wood, Math.sin(b) * 3.05, 1.05, Math.cos(b) * 3.05);
          rail.rotation.y = b + Math.PI / 2;
          g.add(rail);
        }
      }
      // 지붕 두 겹
      g.add(cyl(0.3, 4.6, 1.5, toon('#6FAE5A'), 0, 4.45, 0, 8));
      g.add(cyl(4.62, 4.62, 0.18, toon('#5A9A49'), 0, 3.72, 0, 8));
      g.add(cyl(0.3, 2.9, 1.3, toon('#82C46A'), 0, 5.65, 0, 8));
      g.add(cyl(2.92, 2.92, 0.14, toon('#6FAE5A'), 0, 5.02, 0, 8));
      g.add(cyl(0.1, 0.12, 0.6, toon('#C99A2E'), 0, 6.55, 0, 8));
      g.add(ball(0.34, toon('#F6D55C'), 0, 6.95, 0, 12));
      // 처마 끝마다 등불
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const lx = Math.sin(a) * 4.25, lz = Math.cos(a) * 4.25;
        g.add(cyl(0.02, 0.02, 0.4, toon('#6B4429'), lx, 3.45, lz, 4));
        g.add(cyl(0.16, 0.16, 0.36, this.glow('#FFE7A8'), lx, 3.08, lz, 8));
        g.add(cyl(0.2, 0.2, 0.06, toon('#C2453A'), lx, 3.28, lz, 8));
      }
      const lantern = ball(0.32, this.glow('#FFE7A8'), 0, 3.2, 0, 14);
      g.add(lantern);
      g.add(cyl(0.02, 0.02, 0.7, toon('#6B4429'), 0, 3.75, 0, 4));
      // 가운데 낮은 상과 펼친 책, 둘레 의자
      g.add(cyl(0.9, 0.9, 0.12, wood, 0, 0.95, 0, 16));
      g.add(cyl(0.2, 0.25, 0.5, wood, 0, 0.68, 0, 10));
      const bk = openBook(1.1, 0.75, '#4FA36C', pageTex(['조용히'], '말씀 듣기'), pageTex(['묵상'], '날마다'));
      bk.position.set(0, 1.05, 0.05);
      bk.rotation.x = -0.25;
      g.add(bk);
      for (const a of [Math.PI * 0.75, Math.PI, Math.PI * 1.25]) {
        const bench = box(1.9, 0.14, 0.55, wood, Math.sin(a) * 2.3, 0.9, Math.cos(a) * 2.3);
        bench.rotation.y = a;
        g.add(bench);
      }
      const post = new THREE.Group();
      post.add(box(0.14, 1.7, 0.14, wood, 0, 0.85, 0));
      const sign = signMesh('묵상의 숲', 2.4, { bg: '#FFFDF7', fg: '#3F7A4A', border: '#6FAE5A', sub: '날마다 새 말씀' });
      sign.position.set(0, 1.9, 0.1);
      post.add(sign);
      post.position.set(2.3, 0, 4.6);
      post.rotation.y = -0.2;
      g.add(post);
      // 둥근 꽃덤불 (입구 쪽은 비운다)
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * 0.32 + (i / 9) * Math.PI * 1.36;
        g.add(ball(0.45, toon(i % 2 ? '#5FAE4E' : '#6DBE5A'), Math.sin(a + Math.PI) * 4.6, 0.32, Math.cos(a + Math.PI) * 4.6, 10));
        g.add(ball(0.11, toon(['#F6A2C4', '#FFFDF7', '#F6D55C'][i % 3]), Math.sin(a + Math.PI) * 4.6, 0.72, Math.cos(a + Math.PI) * 4.6 + 0.1, 8));
      }
      // 묵상 나무: 정자 뒤에 크고 둥근 나무, 반딧불처럼 빛나는 열매
      {
        const tr = new THREE.Group();
        tr.add(cyl(0.45, 0.75, 4.6, toon('#8A5A3B'), 0, 2.3, 0, 10));
        for (const [bx, by, bz, br] of [[-0.9, 4.6, 0.6, 0.18], [1.0, 4.4, -0.4, 0.16]]) {
          const br2 = cyl(br, br * 1.4, 2.2, toon('#8A5A3B'), bx * 0.6, by - 0.5, bz * 0.6, 8);
          br2.rotation.z = -bx * 0.5;
          tr.add(br2);
        }
        for (const [cx, cy, cz, r, col] of [[0, 7.0, 0, 3.0, '#7ACB66'], [-1.9, 6.1, 0.6, 2.2, '#6DBE5A'], [1.9, 6.2, -0.4, 2.2, '#8BD46A'], [0.3, 8.3, -0.3, 2.0, '#A2D86E'], [0, 6.2, 1.6, 1.8, '#6DBE5A']]) tr.add(ball(r, toon(col), cx, cy, cz, 16));
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4, rr = 2.2 + (i % 3) * 0.5;
          tr.add(ball(0.13, this.glow('#FFE27A'), Math.cos(a) * rr, 5.6 + (i % 5) * 0.65, Math.sin(a) * rr * 0.8 + 0.4, 8));
        }
        tr.position.set(0, 0, -6.4);
        g.add(tr);
      }
      this.placeBuilding('qt', g, { x: -17.8, z: 1.1, rot: 0.85, hw: 3.9, hd: 3.9, doorZ: 5.2, name: '묵상의 숲', fade: 4.6 });
      this.addObstacleCircle(-17.8 - Math.sin(0.85) * 6.4, 1.1 - Math.cos(0.85) * 6.4, 1.0);
      // 묵상 나무는 크고 잎이 겹쳐서, 뒤(보드게임 섬 가는 길)에 선 아이가 보이게 더 흐리게 한다
      const qf = this.fadeables[this.fadeables.length - 1];
      qf.pts = [[-17.8, 1.1, 4.6], [-17.8 - Math.sin(0.85) * 6.4, 1.1 - Math.cos(0.85) * 6.4, 3.4]];
      qf.lo = 0.14;
    }

    // 내 집
    {
      const g = new THREE.Group();
      this.home = g;
      // 집 몸체는 집 모양(houses.js)에 따라 다시 짓는다. 우체통, 울타리, 이름판은 그대로
      this.homeBody = this.makeHomeBody('cabin', HOUSE_STYLES.cabin.roof);
      g.add(this.homeBody);
      // 우체통
      g.add(box(0.1, 1.0, 0.1, toon('#8B5E3C'), -2.6, 0.5, 2.4));
      g.add(box(0.45, 0.35, 0.6, toon('#EF6461'), -2.6, 1.15, 2.4));
      // 울타리
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) g.add(box(0.12, 0.7, 0.12, toon('#FFFDF7'), s * (1.6 + i * 0.5), 0.35, 2.9));
        g.add(box(1.7, 0.1, 0.08, toon('#FFFDF7'), s * 2.35, 0.5, 2.9));
      }
      this.homeSign = signMesh('내 집', 2.2, { bg: '#FFFDF7', fg: '#6B4429', border: '#8B5E3C' });
      this.homeSign.position.set(0, 4.15, 2.0);
      g.add(this.homeSign);
      this.placeBuilding('home', g, { x: 0, z: -21, rot: 0, hw: 2.6, hd: 2.3, doorZ: 3.2, name: '내 집' });
      this.homeFade = this.fadeables[this.fadeables.length - 1];
      this.homeBodyMats = [];
      this.homeBody.traverse((o) => { if (o.isMesh) this.homeBodyMats.push(...(Array.isArray(o.material) ? o.material : [o.material])); });
      this.homeKey = `cabin|${HOUSE_STYLES.cabin.roof}`;
    }
  }

  // 마을 '○○의 집' 몸체 (합쳐 두고, 둘레 건물 합치기에서는 빼 둔다)
  makeHomeBody(style, roofC) {
    const b = buildCottage(style, roofC);
    mergeStatic(b);
    b.traverse((o) => { if (o.isMesh) o.userData.noMerge = true; });
    return b;
  }
  // 지붕 색 '옷 색깔': 주민의 옷 색을 조금 어둡게
  autoRoofOf(avatar) { return shade(colorOf(avatar, 'outfitColor'), 0.05); }
  // 집 모양 바꾸기: look { s, c }. 지붕 색이 '옷 색깔'이면 내 옷 색을 쓴다
  setHomeLook(look) {
    this.homeLookV = look;
    this.applyHomeLook();
  }
  applyHomeLook() {
    if (!this.home || !this.homeFade) return;
    const l = lookOf(this.homeLookV), c = roofColor(l, this.homeAutoRoof);
    const key = `${l.s}|${c}`;
    if (key === this.homeKey) return;
    this.homeKey = key;
    const f = this.homeFade;
    const old = this.homeBody;
    const body = this.makeHomeBody(l.s, c);
    const mats = [];
    body.traverse((o) => {
      if (!o.isMesh) return;
      const one = (mt) => { const cl = mt.clone(); cl.userData.base = mt.opacity; cl.transparent = f.op < 0.99; cl.opacity = f.op * mt.opacity; cl.depthWrite = f.op > 0.99; mats.push(cl); return cl; };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
    f.mats = f.mats.filter((mt) => !this.homeBodyMats.includes(mt)).concat(mats);
    for (const mt of this.homeBodyMats) mt.dispose();
    this.homeBodyMats = mats;
    if (old) { old.removeFromParent(); old.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
    this.home.add(body);
    this.homeBody = body;
  }

  setHome(name, avatar) {
    const tex = signTexture(`${name}의 집`, { bg: '#FFFDF7', fg: '#6B4429', border: '#8B5E3C' });
    const mats = Array.isArray(this.homeSign.material) ? this.homeSign.material : [this.homeSign.material];
    for (const mt of mats) if (mt.map) { mt.map.dispose(); mt.map = tex; mt.needsUpdate = true; }
    this.homeAutoRoof = this.autoRoofOf(avatar); // 지붕 색 '옷 색깔'
    this.applyHomeLook();
    // 내 집 안에 있으면 내 집 섬의 지붕도 새 옷 색으로
    const H = this.homeSpace;
    if (this.atHome && !this.visiting && H && H.look.c === 'auto' && H.lookAuto !== this.homeAutoRoof) H.setLook(H.look, this.homeAutoRoof);
    const d = this.doors.find((dd) => dd.id === 'home');
    if (d) d.name = `${name}의 집`;
  }

  // ---------- 광장 ----------
  buildPlaza() {
    const tree = new THREE.Group();
    tree.add(cyl(0.5, 0.75, 3.2, toon('#8A5A3B'), 0, 1.6, 0, 14));
    const leaf = [toon('#5FAE4E'), toon('#6DBE5A'), toon('#57A148')];
    tree.add(ball(2.4, leaf[0], 0, 4.6, 0, 22));
    tree.add(ball(1.8, leaf[1], -1.6, 4.0, 0.4, 18));
    tree.add(ball(1.8, leaf[2], 1.6, 4.1, -0.2, 18));
    tree.add(ball(1.6, leaf[1], 0.2, 6.0, -0.4, 18));
    const lights = ['#FFF2B3', '#FFD6E0', '#D8F0FF'];
    const r = rng(5);
    for (let i = 0; i < 16; i++) {
      const a = r() * Math.PI * 2, y = 3.4 + r() * 3;
      const rr = 2.0 + r() * 0.5;
      tree.add(ball(0.12, this.glow(lights[i % 3]), Math.cos(a) * rr, y, Math.sin(a) * rr + 0.3, 8));
    }
    tree.position.set(0, 0, -4.4);
    mergeStatic(tree);
    this.scene.add(tree);
    this.plazaTree = tree; // 크리스마스에는 큰 트리로 바뀐다
    this.addObstacleCircle(0, -4.4, 0.95);
    this.makeFadeable(tree, 0, -4.4, 3.2);
    // 둘레 의자 (앉을 수 있다)
    this.addBench(-3.6, -2.0, 1.2);
    this.addBench(3.6, -2.0, -1.2);
    // 게시판
    const board = new THREE.Group();
    board.add(box(0.16, 2.3, 0.16, toon('#8B5E3C'), -1.3, 1.15, 0));
    board.add(box(0.16, 2.3, 0.16, toon('#8B5E3C'), 1.3, 1.15, 0));
    board.add(box(2.9, 1.7, 0.14, toon('#A06E45'), 0, 1.75, 0));
    const roof = prism(3.3, 0.5, 0.6, toon('#EC7A5C'));
    roof.position.set(0, 2.65, 0);
    board.add(roof);
    this.boardMat = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), map: this.boardTexture('') });
    const paper = m(new THREE.PlaneGeometry(2.5, 1.38), this.boardMat, 0, 1.75, 0.08);
    paper.rotation.z = 0.015;
    board.add(paper);
    board.position.set(4.6, 0, -6.2);
    board.rotation.y = -0.35;
    board.userData.pick = { type: 'board' };
    this.scene.add(board);
    this.pickRoots.push(board);
    this.addObstacleBox(4.6, -6.2, 1.5, 0.3, -0.35);
    this.doors.push({ id: 'board', name: '마을 게시판', pos: new THREE.Vector3(4.6 + Math.sin(-0.35) * 1.4, 0, -6.2 + Math.cos(-0.35) * 1.4), group: board });
    // 가로등 (2026-12-09: Kenney 동화 마을 등불, 꾸러미가 없으면 예전 모양)
    const plazaLamps = new THREE.Group();
    for (const [x, z] of [[-2.2, 9], [2.2, 4], [-6.4, -9], [6.4, -9], [-9, -1.6], [9, -1.6], [2, -14]]) {
      if (hasPack('town')) this.lanternAt(plazaLamps, x, z, this.glow('#FFF4CF'));
      else {
        plazaLamps.add(cyl(0.09, 0.12, 2.6, toon('#4A4A55'), x, 1.3, z, 8));
        plazaLamps.add(ball(0.26, this.glow('#FFF4CF'), x, 2.75, z, 12));
      }
      this.addObstacleCircle(x, z, 0.25);
      this.lampSpots.push([x, z, 2.75, 0.12]);
    }
    mergeStatic(plazaLamps);
    this.scene.add(plazaLamps);
  }

  // Kenney 동화 마을 등불 하나 (높이 약 2.7). 유리 안에 밤에 빛나는 공을 넣는다 (2026-12-09)
  lanternAt(group, x, z, glowMat) {
    const s = 1.75;
    putModel(group, 'town', 'lantern', x, 0, z, 0, s, { variant: palette({ stone: '#5E6472' }) });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glowMat);
    b.position.set(x, 1.36 * s, z);
    group.add(b);
    return group;
  }

  boardTexture(ref) {
    return canvasTexture(512, 284, (ctx, w, h) => {
      ctx.fillStyle = '#FFFBEF';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#EF6461';
      ctx.beginPath(); ctx.arc(w / 2, 22, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#6B4429';
      ctx.textAlign = 'center';
      ctx.font = `40px ${FONT}`;
      ctx.fillText('이번 주 말씀', w / 2, 92);
      ctx.fillStyle = '#3F7A4A';
      let size = 54;
      ctx.font = `${size}px ${FONT}`;
      const t = ref || '곧 올라와요';
      while (ctx.measureText(t).width > w - 50 && size > 28) { size -= 2; ctx.font = `${size}px ${FONT}`; }
      ctx.fillText(t, w / 2, 176);
      ctx.font = `26px ${FONT}`;
      ctx.fillStyle = '#9A7B5E';
      ctx.fillText('눌러서 읽어 보세요', w / 2, 238);
    });
  }

  setBoard(ref) {
    const t = this.boardTexture(ref);
    const old = this.boardMat.map;
    this.boardMat.map = t;
    this.boardMat.needsUpdate = true;
    if (old) old.dispose();
  }

  // ---------- 놀이 마당: 낚시터, 오목 탁자, 숲속 부엌, 그림 공방 ----------
  spot(id, name, group, { x, z, rot = 0, door, hw = 0, hd = 0 }) {
    this.spots = this.spots || {};
    this.spots[id] = { x, z, rot, group };
    group.position.set(x, 0, z);
    group.rotation.y = rot;
    group.userData.pick = { type: 'building', id };
    mergeStatic(group);
    this.scene.add(group);
    this.pickRoots.push(group);
    if (hw) this.addObstacleBox(x, z, hw, hd, rot);
    this.doors.push({ id, name, pos: new THREE.Vector3(x + Math.sin(rot) * door, 0, z + Math.cos(rot) * door), group });
  }
  postSign(text, w = 1.6) {
    const g = new THREE.Group();
    g.add(box(0.12, 1.25, 0.12, toon('#8B5E3C'), 0, 0.62, 0));
    const sg = signMesh(text, w, { bg: '#FFFDF7', fg: '#6B4429', border: '#8B5E3C' });
    sg.position.set(0, 1.4, 0.07);
    g.add(sg);
    return g;
  }
  buildPlayground() {
    const wood = toon('#A06E45'), dark = toon('#7A5233'), cream = toon('#FFFDF7');
    // 낚시터: 연못 동쪽 나무 데크 (앞쪽이 +z, 돌려서 연못 쪽으로)
    {
      const g = new THREE.Group();
      g.add(box(1.4, 0.12, 2.6, wood, 0, 0.14, -1.0));
      for (let i = 0; i < 6; i++) g.add(box(1.42, 0.02, 0.05, dark, 0, 0.21, -2.2 + i * 0.45));
      for (const [dx, dz] of [[-0.6, -2.2], [0.6, -2.2], [-0.6, 0.1], [0.6, 0.1]]) g.add(cyl(0.08, 0.08, 0.55, dark, dx, -0.05, dz, 6));
      g.add(cyl(0.22, 0.17, 0.36, toon('#7EC8F2'), 0.85, 0.18, 0.55, 12));
      g.add(cyl(0.2, 0.2, 0.02, toon('#5FB0D8'), 0.85, 0.37, 0.55, 12));
      const sign = this.postSign('낚시터', 1.4);
      sign.position.set(-1.1, 0, 0.5);
      sign.rotation.y = -Math.PI / 2;
      g.add(sign);
      this.spot('fish', '반짝 연못 낚시터', g, { x: -5.6, z: 12.9, rot: Math.PI / 2, door: 1.3 });
    }
    // 오목 탁자
    {
      const g = new THREE.Group();
      g.add(box(1.9, 0.12, 1.15, wood, 0, 0.8, 0));
      for (const sx of [-0.8, 0.8]) for (const sz of [-0.42, 0.42]) g.add(box(0.12, 0.8, 0.12, dark, sx, 0.4, sz));
      for (const sz of [-1.0, 1.0]) {
        g.add(box(1.9, 0.1, 0.36, wood, 0, 0.46, sz));
        for (const sx of [-0.8, 0.8]) g.add(box(0.1, 0.45, 0.3, dark, sx, 0.22, sz));
      }
      const bmat = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), map: canvasTexture(256, 256, (ctx, w) => {
        ctx.fillStyle = '#E9C27D'; ctx.fillRect(0, 0, w, w);
        ctx.strokeStyle = '#7A5233'; ctx.lineWidth = 2;
        for (let i = 0; i < 13; i++) { const v = 18 + i * 18.4; ctx.beginPath(); ctx.moveTo(18, v); ctx.lineTo(238, v); ctx.stroke(); ctx.beginPath(); ctx.moveTo(v, 18); ctx.lineTo(v, 238); ctx.stroke(); }
        const st = [[6, 6, 1], [7, 6, 0], [7, 7, 1], [5, 7, 0], [8, 8, 1], [6, 8, 0]];
        for (const [i, j, b] of st) { ctx.fillStyle = b ? '#2E2A2A' : '#FFFDF7'; ctx.beginPath(); ctx.arc(18 + i * 18.4, 18 + j * 18.4, 7.5, 0, 7); ctx.fill(); }
      }) });
      const top = m(new THREE.PlaneGeometry(0.9, 0.9), bmat, 0, 0.865, 0, false);
      top.rotation.x = -Math.PI / 2;
      top.userData.noMerge = true;
      g.add(top);
      g.add(box(0.98, 0.04, 0.98, toon('#C99862'), 0, 0.85, 0));
      for (const [bx, c] of [[-0.75, '#2E2A2A'], [0.75, '#FFFDF7']]) g.add(cyl(0.16, 0.14, 0.12, toon(c === '#2E2A2A' ? '#5A4636' : '#E8D9BF'), bx, 0.92, 0, 12));
      const sign = this.postSign('오목 놀이터', 1.7);
      sign.position.set(-1.45, 0, 0.9);
      g.add(sign);
      this.spot('omok', '오목 놀이터', g, { x: 8.0, z: 17.6, rot: 0.15, door: 1.8, hw: 1.05, hd: 1.25 });
    }
    // 숲속 부엌
    {
      const g = new THREE.Group();
      g.add(box(2.6, 0.9, 0.8, toon('#E2B47F'), 0, 0.45, -0.35));
      g.add(box(2.7, 0.08, 0.9, cream, 0, 0.94, -0.35));
      for (const sx of [-1.25, 1.25]) g.add(box(0.12, 2.3, 0.12, dark, sx, 1.15, -0.75));
      for (let i = 0; i < 6; i++) g.add(box(0.46, 0.1, 1.1, toon(i % 2 ? '#FFFDF7' : '#EF6461'), -1.15 + i * 0.46, 2.35, -0.35));
      g.add(box(0.7, 0.05, 0.45, toon('#C99862'), -0.7, 1.0, -0.3));
      g.add(ball(0.18, toon('#D9A35C'), -0.85, 1.12, -0.32, 10));
      const fish = ball(0.13, toon('#9FC9E6'), -0.5, 1.08, -0.3, 10);
      fish.scale.set(2, 0.6, 0.8);
      g.add(fish);
      // 화덕과 냄비
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const st = ball(0.13, toon('#B7B4AC'), 1.85 + Math.cos(a) * 0.45, 0.1, 0.5 + Math.sin(a) * 0.45, 8);
        st.scale.y = 0.7;
        g.add(st);
      }
      g.add(cyl(0.38, 0.3, 0.42, toon('#4A4A55'), 1.85, 0.48, 0.5, 14));
      g.add(cyl(0.36, 0.36, 0.02, toon('#C9733F'), 1.85, 0.7, 0.5, 14));
      g.add(ball(0.16, this.glow('#F6A54C'), 1.85, 0.16, 0.5, 8));
      const sign = this.postSign('숲속 부엌', 1.6);
      sign.position.set(-1.75, 0, 0.6);
      g.add(sign);
      this.spot('cook', '숲속 부엌', g, { x: 14.7, z: 16.4, rot: -0.4, door: 1.9, hw: 1.5, hd: 0.9 });
    }
    // 그림 공방: 전시 벽과 이젤
    {
      // 전시 벽: 두 줄에 세 장씩, 여섯 작품
      const g = new THREE.Group();
      g.add(box(6.5, 3.7, 0.24, toon('#FFF3DA'), 0, 2.1, 0));
      g.add(box(6.7, 0.2, 0.34, wood, 0, 4.0, 0));
      g.add(box(6.7, 0.2, 0.34, wood, 0, 0.2, 0));
      g.add(box(6.5, 0.08, 0.3, wood, 0, 2.1, 0.06));
      for (const sx of [-3.3, 3.3]) g.add(box(0.2, 4.0, 0.34, wood, sx, 2.0, 0));
      const roof = prism(7.1, 0.75, 0.85, toon('#EC7A5C'));
      roof.position.set(0, 4.1, 0);
      g.add(roof);
      const pics = [];
      for (const fy of [2.98, 1.22]) for (const fx of [-2.12, 0, 2.12]) {
        g.add(box(1.86, 1.62, 0.06, toon('#8B5E3C'), fx, fy, 0.14));
        const mat = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), map: this.artTexture(null) });
        const pic = m(new THREE.PlaneGeometry(1.7, 1.46), mat, fx, fy, 0.18, false);
        pic.userData.noMerge = true;
        g.add(pic);
        pics.push(pic);
      }
      // 이젤
      const e = new THREE.Group();
      for (const [lx, rz] of [[-0.35, 0.12], [0.35, -0.12]]) { const leg = box(0.08, 1.9, 0.08, dark, lx, 0.95, 0.15); leg.rotation.z = rz; e.add(leg); }
      e.add(box(0.08, 1.8, 0.08, dark, 0, 0.9, -0.3));
      e.add(box(1.0, 0.75, 0.05, cream, 0, 1.35, 0.2));
      this.easelMat = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), map: canvasTexture(64, 48, (ctx, w, hh) => { ctx.fillStyle = '#FFFDF7'; ctx.fillRect(0, 0, w, hh); }) });
      const pic = m(new THREE.PlaneGeometry(0.9, 0.66), this.easelMat, 0, 1.35, 0.23, false);
      pic.userData.noMerge = true;
      e.add(pic);
      e.add(box(0.9, 0.06, 0.12, dark, 0, 0.95, 0.24));
      // 받침대 위 물감 통 (그림판은 아이 그림이 걸리도록 비워 둔다)
      for (let i = 0; i < 4; i++) e.add(cyl(0.045, 0.04, 0.06, toon(['#EF6461', '#F6D55C', '#5DB760', '#7EC8F2'][i]), -0.3 + i * 0.2, 1.01, 0.26, 10));
      e.position.set(4.05, 0, 0.6);
      e.rotation.y = -0.4;
      g.add(e);
      const sign = this.postSign('그림 공방', 1.6);
      sign.position.set(-3.95, 0, 0.6);
      g.add(sign);
      this.spot('art', '그림 공방', g, { x: 11.2, z: 11.5, rot: 0, door: 1.7, hw: 3.4, hd: 0.3 });
      // 벽이 높으니 뒤에 있을 때는 흐리게 (흐리게 하려고 복사한 재료를 그림 칸으로 쓴다)
      this.makeFadeable(g, 11.2, 11.5, 3.4);
      this.artFrames = pics.map((pic) => pic.material);
    }
    // 마을 식탁: 아이들이 마음대로 만든 요리 네 접시를 올려 둔다
    {
      const g = new THREE.Group();
      g.add(box(2.8, 0.08, 1.05, wood, 0, 0.76, 0));
      g.add(box(2.86, 0.02, 1.11, cream, 0, 0.81, 0));
      for (const sx of [-1.43, 1.43]) g.add(box(0.03, 0.12, 1.11, toon('#EF6461'), sx, 0.77, 0));
      for (const sx of [-1.25, 1.25]) for (const sz of [-0.4, 0.4]) g.add(box(0.1, 0.76, 0.1, dark, sx, 0.38, sz));
      const sign = this.postSign('마을 식탁', 1.5);
      sign.position.set(-1.9, 0, 0.3);
      g.add(sign);
      g.position.set(11.2, 0, 20.6);
      mergeStatic(g);
      this.scene.add(g);
      this.addObstacleBox(11.2, 20.6, 1.5, 0.62, 0);
      this.addObstacleBox(9.3, 20.9, 0.15, 0.15, 0);
      this.dishTable = new THREE.Group();
      this.dishTable.position.set(11.2, 0, 20.6);
      this.scene.add(this.dishTable);
    }
    // 나눔 수레: 아이들이 밭에서 거둔 채소와 열매를 바구니에 담아 올려 두면 친구들이 하나씩 먹는다
    {
      const SX = 14.7, SZ = 20.4, ROT = -0.35;
      const g = new THREE.Group();
      const leaf = toon('#5DB760');
      g.add(box(2.3, 0.1, 0.95, wood, 0, 0.74, 0));
      for (const sz of [-0.47, 0.47]) g.add(box(2.3, 0.2, 0.06, wood, 0, 0.88, sz));
      for (const sx of [-1.15, 1.15]) g.add(box(0.06, 0.2, 0.95, wood, sx, 0.88, 0));
      // 바퀴 두 개와 받침 다리, 손잡이
      for (const sz of [-0.55, 0.55]) {
        const w = cyl(0.36, 0.36, 0.07, dark, 0.45, 0.36, sz, 18);
        w.rotation.x = Math.PI / 2;
        g.add(w);
        const hub = cyl(0.09, 0.09, 0.09, cream, 0.45, 0.36, sz, 10);
        hub.rotation.x = Math.PI / 2;
        g.add(hub);
      }
      for (const sz of [-0.38, 0.38]) g.add(box(0.08, 0.7, 0.08, dark, -0.95, 0.35, sz));
      for (const sz of [-0.32, 0.32]) g.add(box(0.75, 0.06, 0.06, wood, -1.5, 0.8, sz));
      // 초록 흰 줄무늬 차양
      for (const sx of [-1.05, 1.05]) for (const sz of [-0.42, 0.42]) g.add(box(0.06, 1.2, 0.06, wood, sx, 1.4, sz));
      for (let i = 0; i < 6; i++) g.add(box(0.4, 0.06, 1.15, i % 2 ? cream : leaf, -1.0 + i * 0.4, 2.02, 0));
      const sign = this.postSign('나눔 수레', 1.5);
      sign.position.set(1.65, 0, 0.35);
      g.add(sign);
      g.position.set(SX, 0, SZ);
      g.rotation.y = ROT;
      mergeStatic(g);
      this.scene.add(g);
      this.addObstacleBox(SX, SZ, 1.3, 0.62, ROT);
      this.shareCart = new THREE.Group();
      this.shareCart.position.set(SX, 0, SZ);
      this.shareCart.rotation.y = ROT;
      this.scene.add(this.shareCart);
    }
  }

  // 나눔 수레 바구니 (list: [{id, crop, n, eaten, by, me, ate, eaters}] 최근 4개)
  setShareCart(list) {
    if (!this.shareCart) return;
    this.pickRoots = this.pickRoots.filter((o) => !(o.userData.pick && o.userData.pick.type === 'share'));
    for (const c of [...this.shareCart.children]) {
      c.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mt = o.material;
        if (mt && mt.userData && mt.userData.own) { if (mt.map) mt.map.dispose(); mt.dispose(); }
      });
      c.removeFromParent();
    }
    this.shareList = (list || []).slice(0, 4);
    const basketMat = toon('#C9935A'), rimMat = toon('#A06E45');
    this.shareList.forEach((d, i) => {
      const x = -0.78 + i * 0.52;
      const g = new THREE.Group();
      const bk = new THREE.Group();
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.16, 14, 1, true), basketMat);
      bowl.position.y = 0.08;
      bk.add(bowl);
      const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), basketMat);
      bottom.rotation.x = -Math.PI / 2;
      bottom.position.y = 0.01;
      bk.add(bottom);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 18), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.16;
      bk.add(rim);
      // 남은 만큼 담긴다 (최대 여섯 개 보인다)
      const left = Math.max(0, (d.n || 0) - (d.eaten || 0));
      const spots = [[0, 0.06, 0], [0.09, 0.07, 0.05], [-0.09, 0.07, 0.05], [0.06, 0.08, -0.08], [-0.07, 0.08, -0.07], [0, 0.15, 0]];
      for (let k = 0; k < Math.min(6, left); k++) {
        const c = buildCrop(d.crop);
        const [cx, cy, cz] = spots[k];
        c.position.set(cx, cy, cz);
        c.rotation.y = k * 1.7;
        if (d.crop === 'cabbage') c.scale.setScalar(k ? 0.75 : 1);
        bk.add(c);
      }
      g.add(bk);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.12;
      g.add(hit);
      g.position.set(x, 0.79, 0);
      g.userData.pick = { type: 'share', i };
      this.pickRoots.push(g);
      this.shareCart.add(g);
      // 이름표: 누가 나눴는지, 몇 개 남았는지
      const names = { carrot: '당근', tomato: '토마토', cabbage: '배추', strawberry: '딸기' };
      const unit = d.crop === 'cabbage' ? '포기' : '개';
      const tex = canvasTexture(256, 112, (ctx, w, hh) => {
        ctx.fillStyle = '#FFFDF7'; ctx.fillRect(0, 0, w, hh);
        ctx.strokeStyle = '#5DB760'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, hh - 6);
        ctx.fillStyle = '#6B4429'; ctx.textAlign = 'center';
        const fit = (text, size, min, y) => {
          ctx.font = `${size}px ${FONT}`;
          while (ctx.measureText(text).width > w - 20 && size > min) { size -= 1; ctx.font = `${size}px ${FONT}`; }
          ctx.fillText(text, w / 2, y);
        };
        fit(`${d.by || '친구'}의 ${names[d.crop] || ''}`, 28, 14, 46);
        ctx.fillStyle = '#3E8F4A';
        fit(`${left}${unit} 남았어요`, 24, 14, 86);
      });
      const mt = new THREE.MeshBasicMaterial({ map: tex, transparent: false });
      mt.userData.own = true;
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.21), mt);
      lab.position.set(x, 1.0, 0.52);
      lab.rotation.x = -0.35;
      this.shareCart.add(lab);
    });
  }
  // 나눔 수레 앞으로 걸어가서 바구니를 연다
  walkToShare(i) {
    const d = this.shareList && this.shareList[i];
    if (!d || !this.player || this.mode !== 'play') return;
    const c = this.shareCart;
    const local = new THREE.Vector3(-0.78 + i * 0.52, 0, 1.15);
    const pos = local.applyAxisAngle(new THREE.Vector3(0, 1, 0), c.rotation.y).add(c.position);
    this.resolve(pos);
    this.target = { pos, action: () => { this.player.root.rotation.y = c.rotation.y + Math.PI; if (this.on.onShare) this.on.onShare(i, d); } };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  // 친구가 나눈 채소·열매를 하나 집어 먹는다 (서버에 기록한 뒤 부른다)
  // what: 'share'(나눔 수레) 또는 'npc'(마을 친구가 준 간식)
  eatShare(d, what = 'share') {
    if (this.mode !== 'play' || this.eating || !this.player) return;
    const c = buildCrop(d.crop);
    c.scale.setScalar(1.3);
    c.position.set(0, -0.5, 0.06);
    const held = new THREE.Group();
    held.add(c);
    this.player.hold(held, 1);
    const names = { carrot: '당근', tomato: '토마토', cabbage: '배추', strawberry: '딸기' };
    this.eating = { t: 0.45, f: null, held, bites: 0, c: 0, name: names[d.crop] || '채소', what };
    this.player.pose = eatPose(this.eating);
    if (this.on.onFruit) this.on.onFruit('start', this.eating.name, what);
  }
  // 마을 식탁 접시 (items: [{id, name, kind, items, cook}] 최근 4개)
  setDishTable(list) {
    if (!this.dishTable || !this.buildDish) return;
    this.pickRoots = this.pickRoots.filter((o) => !(o.userData.pick && o.userData.pick.type === 'dish'));
    for (const c of [...this.dishTable.children]) {
      c.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mt = o.material;
        if (mt && mt.userData && mt.userData.own) { if (mt.map) mt.map.dispose(); mt.dispose(); }
      });
      c.removeFromParent();
    }
    this.dishList = (list || []).slice(0, 4);
    this.dishList.forEach((d, i) => {
      const x = -1.0 + i * 0.67;
      const dish = this.buildDish(d.kind, d.items || [], d.id || i + 1);
      dish.scale.setScalar(1.25);
      dish.position.set(x, 0.84, -0.05);
      // 접시를 누르면 먹으러 간다 (손가락으로 누르기 쉽게 보이지 않는 공을 씌운다)
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.08;
      dish.add(hit);
      dish.userData.pick = { type: 'dish', i };
      this.pickRoots.push(dish);
      this.dishTable.add(dish);
      // 이름표: 요리 이름, 만든 친구, 먹은 친구
      const eaters = Array.isArray(d.eaters) ? d.eaters : null;
      const tex = canvasTexture(256, eaters ? 132 : 96, (ctx, w, hh) => {
        ctx.fillStyle = '#FFFDF7'; ctx.fillRect(0, 0, w, hh);
        ctx.strokeStyle = '#E8B04A'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, hh - 6);
        ctx.fillStyle = '#6B4429'; ctx.textAlign = 'center';
        const fit = (text, size, min, y) => {
          ctx.font = `${size}px ${FONT}`;
          while (ctx.measureText(text).width > w - 20 && size > min) { size -= 1; ctx.font = `${size}px ${FONT}`; }
          ctx.fillText(text, w / 2, y);
        };
        fit(String(d.name || ''), 30, 16, 44);
        ctx.globalAlpha = 0.8;
        fit(`${d.cook || '친구'}의 요리`, 20, 14, 76);
        if (eaters) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = eaters.length ? '#3E8F4A' : '#9A7B5E';
          const n = Number(d.eaten) || eaters.length;
          const names = eaters.slice(0, 3).join(', ');
          fit(n ? `냠냠: ${names}${n > 3 ? ` 외 ${n - 3}명` : ''}` : '아직 아무도 안 먹었어요', 19, 12, 112);
        }
      });
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      mat.userData.own = true;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.58, eaters ? 0.3 : 0.22), mat);
      card.position.set(x, 0.95, 0.42);
      card.rotation.x = -0.55;
      this.dishTable.add(card);
    });
  }

  artTexture(item) {
    return canvasTexture(320, 276, (ctx, w, hh) => {
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, w, hh);
      if (item && item.img) {
        ctx.drawImage(item.img, 0, 0, w, 240);
      } else {
        ctx.fillStyle = '#E9DCC6';
        ctx.font = `30px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('그림을 기다려요', w / 2, 130);
      }
      ctx.fillStyle = '#6B4429';
      ctx.fillRect(0, 240, w, 36);
      if (item) {
        ctx.fillStyle = '#FFF6E0';
        ctx.textAlign = 'center';
        let size = 22;
        const label = item.title ? `${item.name} · ${item.title}` : item.name;
        ctx.font = `${size}px ${FONT}`;
        while (ctx.measureText(label).width > w - 20 && size > 13) { size -= 1; ctx.font = `${size}px ${FONT}`; }
        ctx.fillText(label, w / 2, 266);
      }
    });
  }

  // 이젤에 방금 그린 그림을 올려 둔다
  async setEasel(b64) {
    if (!this.easelMat || !b64) return;
    try {
      const img = new Image();
      img.src = `data:image/jpeg;base64,${b64}`;
      await img.decode();
      const t = canvasTexture(320, 240, (ctx, w, hh) => ctx.drawImage(img, 0, 0, w, hh));
      const old = this.easelMat.map;
      this.easelMat.map = t;
      this.easelMat.needsUpdate = true;
      if (old) old.dispose();
    } catch (e) { /* 그대로 둔다 */ }
  }

  // items: [{name, title, thumb(base64 jpeg)}] 최근 6장
  async setArtWall(items) {
    if (!this.artFrames) return;
    const loaded = await Promise.all(this.artFrames.map(async (mat, i) => {
      const it = items && items[i];
      if (!it || !it.thumb) return null;
      try {
        const img = new Image();
        img.src = `data:image/jpeg;base64,${it.thumb}`;
        await img.decode();
        return { ...it, img };
      } catch (e) { return { ...it, img: null }; }
    }));
    this.artFrames.forEach((mat, i) => {
      const old = mat.map;
      mat.map = this.artTexture(loaded[i]);
      mat.needsUpdate = true;
      if (old) old.dispose();
    });
  }

  // ---------- 벤치: 눌러서 앉는다 (한 벤치에 둘) ----------
  // look(): 모양만 바꾼 벤치 (진숲 쉼터 의자). 앉는 자리와 높이는 벤치와 같다
  addBench(x, z, ry, look = null) {
    const b = look ? look() : new THREE.Group();
    if (!look) {
      b.add(box(1.8, 0.14, 0.55, toon('#A06E45'), 0, 0.55, 0));
      b.add(box(1.8, 0.5, 0.1, toon('#A06E45'), 0, 0.9, -0.25));
      b.add(box(0.12, 0.5, 0.5, toon('#6B4429'), -0.75, 0.28, 0));
      b.add(box(0.12, 0.5, 0.5, toon('#6B4429'), 0.75, 0.28, 0));
    }
    b.position.set(x, 0, z);
    b.rotation.y = ry;
    mergeStatic(b);
    const i = this.benches.length;
    b.userData.pick = { type: 'bench', i };
    this.scene.add(b);
    this.pickRoots.push(b);
    this.addObstacleBox(x, z, 0.95, 0.35, ry);
    this.benches.push({ x, z, ry });
  }
  buildBenches() {
    this.addBench(-6.9, 17.0, -2.565); // 연못을 보는 벤치
    this.addBench(-5.0, 50.0, 1.107); // 놀이동산 섬: 회전목마를 본다
    this.addBench(5.0, 50.0, -1.107);
    this.addBench(-11.6, 69.5, Math.PI / 2); // 범퍼카를 본다
    this.addBench(11.6, 69.5, -Math.PI / 2);
    this.addBench(-2.7, -14.6, Math.PI / 2); // 내 집 가는 길
  }
  // 선베드: 눌러서 눕는다 (한 사람). 모양은 수영장이 그리고, 여기서는 누르는 상자와 장애물과 자리를 만든다.
  // ry는 발 쪽이 보는 방향, hw·hd는 선베드 반폭·반길이. 벤치 목록에 이어 붙이므로 자리 번호는 i*2
  // y0: 선베드가 놓인 땅 높이 (해수욕장 모래 비탈, 2026-12-29)
  addLounger(x, z, ry, hw, hd, y0 = 0) {
    const i = this.benches.length;
    const pick = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.2, 1.1, hd * 2 + 0.2), new THREE.MeshBasicMaterial({ visible: false }));
    pick.position.set(x, 0.55 + y0, z);
    pick.rotation.y = ry;
    pick.userData.pick = { type: 'bench', i };
    this.scene.add(pick);
    this.pickRoots.push(pick);
    this.addObstacleBox(x, z, hw + 0.04, hd + 0.04, ry);
    this.benches.push({ x, z, ry, lie: true, y0 });
  }
  // 벤치 i의 왼쪽(0)·오른쪽(1) 자리: 앉았을 때 발밑 위치와 방향 (선베드는 한 자리, 엉덩이 위치)
  benchSeat(i, side) {
    const b = this.benches[i];
    const lx = b.lie ? 0 : side ? 0.45 : -0.45, lz = b.lie ? LIE.z : 0.02;
    const c = Math.cos(b.ry), sn = Math.sin(b.ry);
    return { x: b.x + lx * c + lz * sn, y: (b.y0 || 0) + (b.lie ? LIE.y : 0.36), z: b.z - lx * sn + lz * c, rot: b.ry, lie: !!b.lie };
  }
  // 앉기 전에 서는 곳이자 일어나서 서는 곳: 벤치는 앞, 선베드는 옆 (from에서 가까운 쪽)
  benchOut(i, side, from) {
    const b = this.benches[i], st = this.benchSeat(i, side);
    if (!b.lie) return new THREE.Vector3(st.x + Math.sin(st.rot) * 0.8, 0, st.z + Math.cos(st.rot) * 0.8);
    const c = Math.cos(b.ry), sn = Math.sin(b.ry);
    const pts = [1, -1].map((k) => new THREE.Vector3(st.x + k * 0.8 * c, 0, st.z - k * 0.8 * sn));
    if (from) pts.sort((a, q) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(q.x - from.x, q.z - from.z));
    return pts[0];
  }
  // noNpc: 마을 친구 NPC가 앉은 자리는 세지 않는다 (NPC가 스스로 물어볼 때)
  benchTaken(seat, noNpc = false) {
    for (const r of this.remotes.values()) if (r.pin && r.pin.kind === 'bench' && r.pin.seat === seat) return true;
    if (!noNpc && this.villagers && this.villagers.seatTaken(seat)) return true;
    return false;
  }
  walkToBench(i) {
    const b = this.benches[i];
    if (!b || !this.player) return;
    // 고장 난 벤치에는 앉지 않고 고치는 곳으로 간다 (마을 일터)
    if (this.brokenBench && this.brokenBench.has(i)) { if (this.on.onBrokenBench) this.on.onBrokenBench(this.brokenBench.get(i)); return; }
    const p = this.player.root.position;
    // 비어 있는 자리 가운데 가까운 쪽
    const sides = (b.lie ? [0] : [0, 1]).filter((s) => !this.benchTaken(i * 2 + s));
    if (!sides.length) { if (this.on.onBenchFull) this.on.onBenchFull(!!b.lie); return; }
    sides.sort((a, c) => { const sa = this.benchSeat(i, a), sc = this.benchSeat(i, c); return Math.hypot(sa.x - p.x, sa.z - p.z) - Math.hypot(sc.x - p.x, sc.z - p.z); });
    const side = sides[0];
    const pos = this.benchOut(i, side, p);
    this.resolve(pos);
    const out = pos.clone();
    this.target = { pos, action: () => this.sit(i, side, out) };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  sit(i, side, out) {
    if (this.mode !== 'play' || !this.player) return;
    this.cancelEat();
    const st = this.benchSeat(i, side);
    const pl = this.player;
    pl.root.position.set(st.x, st.y, st.z);
    pl.root.rotation.y = st.rot;
    pl.pose = st.lie ? liePose : benchPose;
    this.sitting = { i, side, seat: i * 2 + side, lie: st.lie, out: out || this.benchOut(i, side) };
    this.target = null;
    if (this.on.onLocalStop) this.on.onLocalStop({ x: +st.x.toFixed(2), z: +st.z.toFixed(2) });
    if (this.on.onSit) this.on.onSit(this.sitting.seat, st.lie);
  }
  // 내 집 가구에 앉거나 눕기 (spot: { x, y, z, rot, lie }). 같은 집에 있는 친구에게도 앉은 모습을 알린다.
  // 2층 침대 위 칸(spot.climb)은 사다리를 다 오른 뒤에 눕고, 그때 done을 부른다
  restAt(spot, out, done) {
    if (this.mode !== 'play' || !this.player || !this.atHome) return;
    this.cancelEat();
    if (spot.climb && !this.climbing) {
      if (this.sitting) this.standUp(true);
      this.target = null;
      this.climbing = { u: 0, up: true, spot, out: out || this.player.root.position.clone().setY(0), done };
      return;
    }
    this.restNow(spot, out);
    if (done) done();
  }
  restNow(spot, out) {
    const pl = this.player;
    pl.root.position.set(spot.x, spot.y, spot.z);
    pl.root.rotation.y = spot.rot;
    pl.pose = spot.lie ? bedPose : benchPose;
    this.sitting = { home: true, lie: spot.lie, out: out || pl.root.position.clone().setY(0), spot, climb: spot.climb || null };
    // 그네: 발판에 붙어서 함께 흔들린다 (updatePlayer가 매번 발판 자리를 따라간다)
    if (spot.swing && this.homeSpace && this.homeSpace.ride(spot.swing, 0.45)) {
      const H = this.homeSpace, e = H.entry(spot.swing), c = centerOf(e);
      // 카메라는 그네 가운데를 보고, 흔들리는 모습이 잘 보이게 비스듬히 옆으로 돈다 (내리면 원래대로)
      const v0 = this.view.play, yaw = spot.rot + 0.95;
      this.sitting.swing = { id: spot.swing, yaw: spot.rot, focus: H.toWorld(c.x, c.z), prevYaw: v0.yaw, setYaw: yaw };
      v0.yaw = yaw;
      this.viewChanged();
    }
    this.target = null;
    this.sendHouse(); // 같은 집 친구에게도 앉은 모습이 보이게
  }
  // anim: 2층 침대 위 칸이면 사다리로 내려온 뒤에 선다 (그동안 가려던 곳은 그대로 두었다가 내려오면 간다)
  standUp(quiet = false, anim = false) {
    if (!this.sitting || !this.player) return;
    if (anim && this.sitting.climb && this.sitting.spot) {
      const st = this.sitting;
      this.sitting = null;
      this.climbing = { u: 1, up: false, spot: st.spot, out: st.out };
      return;
    }
    const out = this.sitting.out, sw = this.sitting.swing;
    if (this.sitting.home) quiet = true; // 내 집에서는 하는 일(🏠)을 그대로 둔다
    this.sitting = null;
    const pl = this.player;
    pl.pose = null;
    resetLimbs(pl);
    if (sw) { // 그네에서 내리면 몸을 바로 세우고, 카메라를 돌리지 않았으면 원래 보던 쪽으로
      if (this.homeSpace) this.homeSpace.ride(sw.id, null);
      pl.root.rotation.set(0, sw.yaw, 0);
      if (Math.abs(this.view.play.yaw - sw.setYaw) < 0.01) { this.view.play.yaw = sw.prevYaw; this.viewChanged(); }
    }
    pl.root.position.set(out.x, this.floorY(), out.z);
    this.resolve(pl.root.position);
    if (!quiet && this.on.onSit) this.on.onSit(null);
    if (this.atHome) this.sendHouse();
  }
  pinBench(r, seat) {
    if (!Number.isInteger(seat) || seat < 0 || seat >= this.benches.length * 2) return;
    if (r.pin && r.pin.kind === 'bench' && r.pin.seat === seat) return;
    const b = this.benches[seat >> 1];
    if (b.lie && (seat & 1)) return; // 선베드는 한 자리
    this.unpinRemote(r.id);
    const st = this.benchSeat(seat >> 1, seat & 1);
    this.pinRemote(r.id, { kind: 'bench', seat, x: st.x, y: st.y, z: st.z, rot: st.rot, pose: st.lie ? liePose : benchPose, auto: true });
  }

  // ---------- 열매 나무: 눌러서 열매를 따 먹는다 (상점 열매와는 따로) ----------
  buildFruit(fruitGeo, fruitC) {
    const lists = [[], [], []];
    this.fruitTrees.forEach((t, ti) => {
      t.fruits = [];
      for (const p of t.pts) {
        const f = { tree: ti, c: t.c, pos: p, s: t.s, alive: true, grow: 1, idx: lists[t.c].length, regrowAt: 0 };
        lists[t.c].push(f);
        t.fruits.push(this.fruits.length);
        this.fruits.push(f);
      }
      // 나무 윗부분을 누르면 그 나무로 간다 (보이지 않는 공)
      const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
      const proxy = new THREE.Mesh(new THREE.SphereGeometry(1.35 * t.s, 10, 8), proxyMat);
      proxy.position.set(t.x, 2.45 * t.s, t.z);
      proxy.userData.pick = { type: 'fruit', i: ti };
      this.scene.add(proxy);
      this.pickRoots.push(proxy);
    });
    this.fruitMeshes = lists.map((list, c) => {
      const im = new THREE.InstancedMesh(fruitGeo, fruitC[c], Math.max(1, list.length));
      im.count = list.length;
      im.castShadow = false;
      this.scene.add(im);
      return im;
    });
    for (const f of this.fruits) this.setFruit(f);
    for (const im of this.fruitMeshes) im.computeBoundingSphere();
  }
  setFruit(f) {
    const m4 = new THREE.Matrix4();
    const k = f.alive ? 1 : Math.max(0.0001, f.grow);
    m4.makeScale(f.s * k, f.s * k, f.s * k);
    m4.setPosition(f.pos);
    const im = this.fruitMeshes[f.c];
    im.setMatrixAt(f.idx, m4);
    im.instanceMatrix.needsUpdate = true;
  }
  walkToFruit(i) {
    const t = this.fruitTrees[i];
    if (!t || !this.player) return;
    const p = this.player.root.position;
    const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz) || 1;
    const pos = new THREE.Vector3(t.x + (dx / d) * (0.85 + 0.38 * t.s), 0, t.z + (dz / d) * (0.85 + 0.38 * t.s));
    this.resolve(pos);
    this.target = { pos, action: () => this.eatFrom(i) };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  eatFrom(i) {
    if (this.mode !== 'play' || this.eating || !this.player) return;
    const t = this.fruitTrees[i];
    const p = this.player.root.position;
    let best = null, bd = Infinity;
    for (const fi of t.fruits) {
      const f = this.fruits[fi];
      if (!f.alive) continue;
      const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z) + f.pos.y * 0.3;
      if (d < bd) { bd = d; best = f; }
    }
    this.player.root.rotation.y = Math.atan2(t.x - p.x, t.z - p.z);
    if (!best) { if (this.on.onFruit) this.on.onFruit('empty', FRUIT_NAMES[t.c]); return; }
    best.alive = false;
    best.grow = 0;
    best.regrowAt = this.time + 75;
    this.setFruit(best);
    const held = handFruit(best.c);
    this.player.hold(held, 1);
    this.eating = { t: 0, f: best, held, bites: 0, c: best.c, name: FRUIT_NAMES[best.c], what: 'fruit' };
    this.player.pose = eatPose(this.eating);
    if (this.on.onFruit) this.on.onFruit('start', this.eating.name, 'fruit');
  }
  tickEat(dt) {
    const e = this.eating;
    e.t += dt;
    const bites = [0.85, 1.35, 1.85];
    while (e.bites < 3 && e.t >= bites[e.bites]) {
      e.bites++;
      if (e.what === 'fruit' || e.what === 'share' || e.what === 'npc') e.held.scale.setScalar(1 - e.bites * 0.3);
      if (this.on.onFruit) this.on.onFruit('bite', e.name, e.what);
    }
    if (e.t >= 2.3) this.finishEat();
  }
  finishEat() {
    const e = this.eating;
    if (!e) return;
    this.eating = null;
    this.player.drop();
    this.player.pose = null;
    resetLimbs(this.player);
    this.player.celebrate();
    if (e.what === 'dish' || e.what === 'share' || e.what === 'npc') disposeObj(e.held);
    if (this.on.onFruit) this.on.onFruit('done', e.name, e.what);
  }
  cancelEat() {
    if (!this.eating) return;
    const e = this.eating;
    this.eating = null;
    if (this.player) { this.player.drop(); if (this.player.pose && this.player.pose.eat) this.player.pose = null; resetLimbs(this.player); }
    // 다 못 먹은 열매는 나무로 돌아간다
    if (e.bites === 0 && e.f) { e.f.alive = true; e.f.grow = 1; this.setFruit(e.f); }
    if (e.what === 'dish' || e.what === 'share' || e.what === 'npc') disposeObj(e.held);
    if (this.on.onFruit) this.on.onFruit('stop', e.name, e.what);
  }
  tickFruit(dt) {
    this.fruitClock = (this.fruitClock || 0) + dt;
    if (this.fruitClock < 0.1) return;
    this.fruitClock = 0;
    for (const f of this.fruits) {
      if (f.alive || this.time < f.regrowAt) continue;
      f.grow = Math.min(1, f.grow + 0.08);
      if (f.grow >= 1) f.alive = true;
      this.setFruit(f);
    }
  }

  // ---------- 곤충 채집: 다가가서 그물을 휘두른다 ----------
  walkToBug(i) {
    const sl = this.bugs && this.bugs.slots[i];
    if (!sl || !sl.kind || !this.player || this.mode !== 'play') return;
    const p = this.player.root.position, gp = sl.ground;
    const dx = p.x - gp.x, dz = p.z - gp.z, d = Math.hypot(dx, dz) || 1;
    const pos = sl.kind.habitat === 'tree' ? gp.clone() : new THREE.Vector3(gp.x + (dx / d) * 0.95, 0, gp.z + (dz / d) * 0.95);
    this.resolve(pos);
    const kind = sl.kind;
    this.target = { pos, action: () => this.on.onBug && this.on.onBug(i, kind) };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  // chance: 잡힐 확률, cb(hit, kind, window): 그물이 내려간 순간 알려 준다
  startNet(i, chance, cb) {
    const sl = this.bugs && this.bugs.slots[i];
    if (this.mode !== 'play' || this.netting || !this.player || !sl || !sl.kind) return false;
    this.cancelEat();
    const p = this.player.root.position;
    this.player.root.rotation.y = Math.atan2(sl.pos.x - p.x, sl.pos.z - p.z);
    const net = makeNet();
    this.player.hold(net, 1);
    this.netting = { t: 0, i, w: sl.w, kind: sl.kind, chance, cb, net, hit: null };
    this.player.pose = netPose(this.netting);
    if (this.on.onNet) this.on.onNet(true);
    return true;
  }
  tickNet(dt) {
    const n = this.netting;
    n.t += dt;
    if (n.hit === null && n.t >= 0.36) {
      const sl = this.bugs.slots[n.i];
      const still = !!sl.kind && sl.w === n.w && sl.kind.id === n.kind.id;
      n.hit = still && Math.random() < n.chance;
      this.bugs.markCaught(n.i, n.w); // 잡았거나 날아갔다
      if (n.hit) {
        const mb = makeBug(n.kind);
        mb.g.position.z = -0.12;
        mb.g.scale.multiplyScalar(0.8);
        n.net.userData.hoop.add(mb.g);
      }
      try { n.cb(n.hit, n.kind, n.w); } catch (e) { console.error(e); }
    }
    if (n.t >= (n.hit ? 2.4 : 1.1)) this.endNet();
  }
  endNet() {
    const n = this.netting;
    if (!n) return;
    this.netting = null;
    if (this.player) {
      if (this.player.held && this.player.held.obj === n.net) this.player.drop();
      if (this.player.pose && this.player.pose.net) this.player.pose = null;
      resetLimbs(this.player);
    }
    disposeObj(n.net);
    if (this.on.onNet) this.on.onNet(false);
  }

  // ---------- 모래사장 보물 캐기: 반짝이는 곳 옆에 서서 삽으로 판다 ----------
  walkToDig(i) {
    const sp = DIG_SPOTS[i];
    if (!sp || !this.player || this.mode !== 'play' || !this.beach || !this.beach.isActive(i)) return;
    const p = this.player.root.position;
    const dx = p.x - sp.x, dz = p.z - sp.z, d = Math.hypot(dx, dz) || 1;
    const pos = new THREE.Vector3(sp.x + (dx / d) * 0.75, 0, sp.z + (dz / d) * 0.75);
    this.resolve(pos);
    this.target = { pos, action: () => this.on.onDig && this.on.onDig(i) };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  // ---------- 진숲 쉼터: 손에 든 잔 (2026-12-15, 내 화면에서만) ----------
  holdCup(id) {
    if (!this.player) return false;
    this.dropCup();
    this.cancelEat();
    const obj = makeCup(id);
    this.player.hold(obj, 1);
    this.cup = { id, obj, left: CUP_SEC };
    return true;
  }
  dropCup() {
    const c = this.cup, pl = this.player;
    if (!c) return;
    this.cup = null;
    if (pl && pl.held && pl.held.obj === c.obj) pl.drop();
    if (pl && pl.pose && pl.pose.sip) { pl.pose = this.sitting ? benchPose : null; if (!this.sitting) resetLimbs(pl); }
    disposeObj(c.obj);
  }
  tickCup(dt) {
    const c = this.cup, pl = this.player;
    if (!c) return;
    if (!pl || !pl.held || pl.held.obj !== c.obj) { this.cup = null; disposeObj(c.obj); if (pl && pl.pose && pl.pose.sip) pl.pose = this.sitting ? benchPose : null; return; } // 다른 것을 들면 잔은 내려놓는다
    c.left -= dt;
    if (c.left <= 0) { this.dropCup(); if (this.on.onCupDone) this.on.onCupDone(c.id); return; }
    const st = c.obj.userData.steam;
    if (st) st.children.forEach((o, i) => { const k = ((this.time * 0.6 + i / 3) % 1); o.position.y = 0.02 + k * 0.22; o.material.opacity = 0.5 * (1 - k); });
    if (this.sitting && !this.sitting.lie && pl.pose === benchPose) pl.pose = sipPose; // 앉으면 홀짝홀짝
  }
  // 진숲 갯벌 거품 구멍으로 걸어간다 (도착하면 onGbDig)
  walkToGb(i) {
    const G = this.getbol, sp = G && G.spot(i);
    if (!sp || !this.player || this.mode !== 'play' || !G.isActive(i)) return;
    const p = this.player.root.position;
    const dx = p.x - sp.x, dz = p.z - sp.z, d = Math.hypot(dx, dz) || 1;
    const pos = new THREE.Vector3(sp.x + (dx / d) * 0.7, 0, sp.z + (dz / d) * 0.7);
    this.resolve(pos);
    this.target = { pos, action: () => this.on.onGbDig && this.on.onGbDig(i) };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  // 그 자리로 걸어간다 (밀물에 갯벌에서 나올 때)
  walkToPoint(x, z) {
    if (!this.player || this.mode !== 'play') return;
    const pos = new THREE.Vector3(x, 0, z);
    this.resolve(pos);
    this.target = { pos, action: null };
    this.reportMove(pos.x, pos.z);
  }
  // cb(): 삽을 처음 넣는 순간 부른다 (서버에 물어본다). 1.5초 동안 세 번 퍼낸 뒤 끝난다. done(item)으로 캔 것을 띄운다
  // src: 모래사장이 아닌 곳(진숲 갯벌)에서 팔 때 { spot(i), sand(i), markDug(i), popItem(i, item) }. 갯벌에서는 호미로 판다
  startDig(i, cb, src = null) {
    const sp = src ? src.spot(i) : DIG_SPOTS[i];
    if (this.mode !== 'play' || this.digging || this.netting || !this.player || !sp) return false;
    this.cancelEat();
    const p = this.player.root.position;
    this.player.root.rotation.y = Math.atan2(sp.x - p.x, sp.z - p.z);
    const shovel = src ? makeHomi() : makeShovel();
    this.player.hold(shovel, 1);
    const dig = { t: 0, i, cb, shovel, asked: false, item: null, failed: false, shown: false, src };
    this.digging = dig;
    const f = (av) => digPoseAt(av, dig.t);
    f.dig = true;
    this.player.pose = f;
    if (this.on.onDigging) this.on.onDigging(true);
    return true;
  }
  // 서버가 알려 준 보물 (id) 또는 실패(null)
  digResult(item) {
    const d = this.digging;
    if (!d) return;
    if (item) d.item = item; else d.failed = true;
  }
  tickDig(dt) {
    const d = this.digging;
    d.t += dt;
    if (!d.asked && d.t >= 0.2) { d.asked = true; try { d.cb(); } catch (e) { console.error(e); } }
    // 퍼낼 때마다 모래가 튄다
    const ph = Math.floor(d.t / 0.5);
    const B = d.src || this.beach;
    if (ph !== d.ph && d.t < 1.5) { d.ph = ph; if (B) B.sand(d.i); }
    if (d.failed) { this.endDig(); return; }
    if (d.t >= 1.5 && d.item && !d.shown) {
      d.shown = true;
      if (B) { B.markDug(d.i); B.popItem(d.i, d.item); }
      this.player.celebrate();
    }
    if (d.shown && d.t >= 2.3) this.endDig();
    if (d.t > 9) this.endDig(); // 서버 대답이 너무 늦으면 그만
  }
  endDig() {
    const d = this.digging;
    if (!d) return;
    this.digging = null;
    if (this.player) {
      if (this.player.held && this.player.held.obj === d.shovel) this.player.drop();
      if (this.player.pose && this.player.pose.dig) this.player.pose = null;
      resetLimbs(this.player);
    }
    disposeObj(d.shovel);
    if (this.on.onDigging) this.on.onDigging(false);
  }

  // ---------- 마을 식탁: 친구 요리를 먹는다 ----------
  walkToDish(i) {
    const d = this.dishList && this.dishList[i];
    if (!d || !this.player || this.mode !== 'play') return;
    const pos = new THREE.Vector3(11.2 - 1.0 + i * 0.67, 0, 20.6 + 1.05);
    this.resolve(pos);
    this.target = { pos, action: () => { this.player.root.rotation.y = Math.PI; if (this.on.onDish) this.on.onDish(i, d); } };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  // 요리를 한 그릇 떠서 냠냠 (서버에 기록한 뒤 부른다)
  eatDish(d) {
    if (this.mode !== 'play' || this.eating || !this.player || !this.buildDish) return;
    const bowl = this.buildDish(d.kind, d.items || [], d.id || 1);
    bowl.scale.setScalar(0.5);
    bowl.position.set(0, -0.5, 0.06);
    const held = new THREE.Group();
    held.add(bowl);
    this.player.hold(held, 1);
    this.eating = { t: 0.45, f: null, held, bites: 0, c: 0, name: d.name || '요리', what: 'dish' };
    this.player.pose = eatPose(this.eating);
    if (this.on.onFruit) this.on.onFruit('start', this.eating.name, 'dish');
  }

  // ---------- 나무, 꽃, 돌 ----------
  buildNature() {
    const r = rng(42);
    const trunk = toon('#8A5A3B');
    const leaves = [toon('#5FAE4E'), toon('#6DBE5A'), toon('#7ACB66'), toon('#57A148')];
    const pine = [toon('#3F8F55'), toon('#4A9C5F')];
    const fruitC = [toon('#EF6461'), toon('#F49A4C'), toon('#F6A2C4')];
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.5, 8);
    const crownGeo = new THREE.SphereGeometry(1.15, 16, 12);
    const crownGeo2 = new THREE.SphereGeometry(0.75, 14, 10);
    const coneGeo = [new THREE.ConeGeometry(1.3, 1.6, 10), new THREE.ConeGeometry(1.05, 1.4, 10), new THREE.ConeGeometry(0.75, 1.2, 10)];
    const fruitGeo = new THREE.SphereGeometry(0.15, 10, 8);
    const ghosts = []; // 새 길 때문에 뺀 것들 (자리 계산에는 있는 것처럼 둔다)
    const onNew = (x, z, pad) => nearPath(x, z, pad, NEW_PATHS, false) || Math.hypot(x, z) > TOWN_R + 0.3
      || (Math.abs(x - BANK.x) < BANK.hw + 0.6 + pad && Math.abs(z - BANK.z) < BANK.hd + 0.8 + pad) || Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < FOUNTAIN.r + 0.5 + pad || Math.hypot(x - BELL.x, z - BELL.z) < BELL.r + 0.4 + pad
      || Math.hypot(x - OFFERING.x, z - OFFERING.z) < 2.0 + pad || onBakery(x, z, pad);
    const blocked = (x, z, pad) => {
      if (Math.hypot(x, z) > 29.5) return true;
      if (nearPath(x, z, pad, OLD_PATHS)) return true;
      for (const c of ghosts) if (Math.hypot(x - c.x, z - c.z) < c.r + 1.4 + pad) return true;
      for (const c of this.noTree) if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return true;
      if (Math.hypot(x + 9.5, z - 13) < 5.5) return true;
      if (Math.hypot(x, z - 9) < 4) return true;
      for (const o of this.obstacles) {
        if (o.t === 'b' && Math.hypot(x - o.x, z - o.z) < Math.max(o.hw, o.hd) + 2.6 + pad) return true;
        if (o.t === 'c' && Math.hypot(x - o.x, z - o.z) < o.r + 1.4 + pad) return true;
      }
      return false;
    };
    const inst = new Instancer(this.scene);
    const placed = [];
    const tooClose = (x, z, d) => placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < d);
    let made = 0, tries = 0;
    while (made < 78 && tries < 4000) {
      tries++;
      const a = r() * Math.PI * 2;
      const rad = 6 + Math.sqrt(r()) * 23.5;
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      if (blocked(x, z, 1.2) || tooClose(x, z, 2.7)) continue;
      placed.push([x, z]);
      made++;
      const t = new THREE.Group();
      const s = 0.85 + r() * 0.4;
      const isPine = rad > 20 && r() < 0.45;
      let fruitLocal = null;
      if (isPine) {
        t.add(m(trunkGeo, trunk, 0, 0.75, 0));
        const pm = pine[made % 2];
        coneGeo.forEach((g, i) => t.add(m(g, pm, 0, 1.9 + i * 0.85, 0)));
      } else {
        t.add(m(trunkGeo, trunk, 0, 0.75, 0));
        const lm = leaves[made % 4];
        const c1 = m(crownGeo, lm, 0, 2.35, 0);
        c1.scale.set(1, 0.9, 1);
        t.add(c1);
        t.add(m(crownGeo2, lm, 0.55, 2.9, 0.2));
        t.add(m(crownGeo2, lm, -0.5, 2.75, -0.25));
        if (r() < 0.32) {
          // 열매는 따로 모아 그린다 (따 먹으면 사라졌다가 다시 열린다)
          fruitLocal = { c: made % 3, pts: [] };
          for (let i = 0; i < 6; i++) {
            const fa = r() * Math.PI * 2, fy = 1.9 + r() * 0.9;
            fruitLocal.pts.push([Math.cos(fa) * 1.08, fy, Math.sin(fa) * 1.08]);
          }
        }
      }
      t.position.set(x, 0, z);
      t.scale.setScalar(s);
      t.rotation.y = r() * Math.PI * 2;
      // 새 길에서 2.4 안쪽, 또는 카메라 쪽(남쪽)으로 3.6 안쪽 나무는 뺀다 (길을 걷는 아이를 가리지 않게)
      if (onNew(x, z, 1.2) || onNew(x, z - 1.2, 1.2)) { ghosts.push({ x, z, r: 0.38 * s }); continue; }
      inst.addGroup(t);
      this.addObstacleCircle(x, z, 0.38 * s);
      if (!isPine) this.treeSpots.push([x, z, s]); else this.pineSpots.push([x, z, s]);
      if (fruitLocal) {
        t.updateMatrixWorld(true);
        this.fruitTrees.push({ x, z, s, c: fruitLocal.c, pts: fruitLocal.pts.map(([lx, ly, lz]) => new THREE.Vector3(lx, ly, lz).applyMatrix4(t.matrixWorld)) });
      }
    }
    // 덤불
    const bushGeo = new THREE.SphereGeometry(0.55, 12, 10);
    for (let i = 0, n = 0; i < 600 && n < 28; i++) {
      const x = (r() - 0.5) * 56, z = (r() - 0.5) * 56;
      if (blocked(x, z, 0.3)) continue;
      n++;
      const b = new THREE.Group();
      const lm = leaves[n % 4];
      b.add(m(bushGeo, lm, 0, 0.35, 0));
      b.add(m(bushGeo, lm, 0.5, 0.28, 0.1));
      b.children[1].scale.setScalar(0.75);
      if (n % 3 === 0) for (let k = 0; k < 4; k++) b.add(m(fruitGeo, toon('#F6A2C4'), Math.cos(k * 1.6) * 0.5, 0.55, Math.sin(k * 1.6) * 0.45));
      b.position.set(x, 0, z);
      if (onNew(x, z, 0.6)) { ghosts.push({ x, z, r: 0.6 }); continue; }
      inst.addGroup(b);
      this.addObstacleCircle(x, z, 0.6);
    }
    // 돌
    const rockGeo = new THREE.DodecahedronGeometry(0.5, 0);
    const rockM = toon('#B7B4AC');
    for (let i = 0, n = 0; i < 400 && n < 12; i++) {
      const x = (r() - 0.5) * 56, z = (r() - 0.5) * 56;
      if (blocked(x, z, 0.2)) continue;
      n++;
      const rk = m(rockGeo, rockM, x, 0.2, z);
      rk.scale.set(1 + r() * 0.6, 0.6 + r() * 0.4, 1 + r() * 0.5);
      rk.rotation.y = r() * 3;
      if (onNew(x, z, 0.6)) { ghosts.push({ x, z, r: 0.55 }); continue; }
      inst.addGroup(rk);
      this.addObstacleCircle(x, z, 0.55);
    }
    // 연못
    const pond = m(new THREE.CircleGeometry(3.6, 40), toon('#6FC9E9'), -9.5, 0.03, 13, false);
    pond.rotation.x = -Math.PI / 2;
    pond.scale.set(1, 0.85, 1);
    this.scene.add(pond);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const st = m(rockGeo, toon(i % 2 ? '#C8C3B8' : '#B7B4AC'), -9.5 + Math.cos(a) * 3.75, 0.08, 13 + Math.sin(a) * 3.2);
      st.scale.set(0.55, 0.35, 0.5);
      inst.addGroup(st);
    }
    inst.build();
    this.buildFruit(fruitGeo, fruitC);
    for (const [x, z] of [[-10.6, 12.2], [-8.3, 13.8], [-9.6, 14.4]]) {
      const pad = m(new THREE.CircleGeometry(0.45, 16, 0.3, Math.PI * 2 - 0.6), toon('#5FAE4E'), x, 0.06, z, false);
      pad.rotation.x = -Math.PI / 2;
      this.scene.add(pad);
    }
    this.scene.add(ball(0.12, toon('#F6A2C4'), -8.3, 0.14, 13.8, 10));
    this.addObstacleCircle(-9.5, 13, 3.3);
    // 꽃 (인스턴스)
    const petalGeo = new THREE.IcosahedronGeometry(0.09, 0); // 꽃잎 (2026-12: 8×6 구에서 20면체로, 삼각형이 약 1/5)
    const centerGeo = new THREE.IcosahedronGeometry(0.07, 0);
    const flowerCols = ['#EF6461', '#F6D55C', '#F6A2C4', '#FFFDF7', '#A07FE3', '#7EC8F2'];
    const spots = [];
    for (let i = 0; i < 4000 && spots.length < 190; i++) {
      const cx = (r() - 0.5) * 58, cz = (r() - 0.5) * 58;
      if (Math.hypot(cx, cz) > 28.5 || nearPath(cx, cz, 0.15, OLD_PATHS) || Math.hypot(cx + 9.5, cz - 13) < 4.3) continue;
      if (Math.hypot(cx, cz) > TOWN_R + 1.2) continue; // 둘레 길에 걸린 꽃 (2026-12)
      if (this.obstacles.some((o) => Math.hypot(cx - o.x, cz - o.z) < (o.t === 'b' ? Math.max(o.hw, o.hd) + 0.6 : o.r + 0.3))) continue;
      if (ghosts.some((o) => Math.hypot(cx - o.x, cz - o.z) < o.r + 0.3)) continue;
      const near = nearPath(cx, cz, 1.6, OLD_PATHS);
      if (!near && r() < 0.65) continue;
      const col = flowerCols[Math.floor(r() * flowerCols.length)];
      const cut = onNew(cx, cz, 0.6);
      if (!cut) this.flowerSpots.push([cx, cz]);
      const n = 2 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) { const fx = cx + (r() - 0.5) * 1.2, fz = cz + (r() - 0.5) * 1.2; if (!cut) spots.push([fx, fz, col]); }
    }
    const petals = new THREE.InstancedMesh(petalGeo, toon('#FFFFFF'), spots.length * 5);
    const centers = new THREE.InstancedMesh(centerGeo, toon('#F4C542'), spots.length);
    const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 5), toon('#4E9A45'), spots.length);
    const mat4 = new THREE.Matrix4();
    const col = new THREE.Color();
    spots.forEach(([x, z, c], i) => {
      const h = 0.28 + (i % 3) * 0.04;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        mat4.makeTranslation(x + Math.cos(a) * 0.1, h, z + Math.sin(a) * 0.1);
        petals.setMatrixAt(i * 5 + k, mat4);
        petals.setColorAt(i * 5 + k, col.set(c));
      }
      mat4.makeTranslation(x, h + 0.02, z);
      centers.setMatrixAt(i, mat4);
      mat4.makeTranslation(x, h / 2, z);
      stems.setMatrixAt(i, mat4);
    });
    petals.castShadow = false;
    this.scene.add(petals, centers, stems);
    // 풀포기
    const tuftGeo = new THREE.ConeGeometry(0.09, 0.32, 4);
    const tufts = new THREE.InstancedMesh(tuftGeo, toon('#5FA64A'), 500);
    let ti = 0;
    for (let i = 0; i < 3000 && ti < 500; i++) {
      const x = (r() - 0.5) * 58, z = (r() - 0.5) * 58;
      if (Math.hypot(x, z) > 29 || nearPath(x, z, 0.1, OLD_PATHS)) continue;
      if (onNew(x, z, 0.1) || Math.hypot(x, z) > TOWN_R + 1.5) continue;
      if (i % 5 === 0) this.grassSpots.push([x, z]);
      for (let k = 0; k < 3 && ti < 500; k++) {
        mat4.makeRotationZ((k - 1) * 0.35);
        mat4.setPosition(x + (k - 1) * 0.1, 0.12, z);
        tufts.setMatrixAt(ti++, mat4);
      }
    }
    tufts.count = ti;
    this.scene.add(tufts);
    // 나비
    const wingGeo = new THREE.CircleGeometry(0.16, 10);
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Group();
      const wm = new THREE.MeshBasicMaterial({ color: ['#F6D55C', '#FFFDF7', '#F6A2C4', '#7EC8F2', '#F49A4C'][i], side: THREE.DoubleSide });
      const lw = new THREE.Mesh(wingGeo, wm); lw.position.x = -0.14;
      const rw = new THREE.Mesh(wingGeo, wm); rw.position.x = 0.14;
      const lp = new THREE.Group(); lp.add(lw);
      const rp = new THREE.Group(); rp.add(rw);
      b.add(lp, rp);
      b.rotation.x = -Math.PI / 2.4;
      this.scene.add(b);
      this.butterflies.push({ g: b, l: lp, r: rp, cx: (r() - 0.5) * 30, cz: (r() - 0.5) * 30, ph: r() * 10, sp: 0.3 + r() * 0.3 });
    }
  }

  // ---------- 사람들 ----------
  // ---------- 새벽 동굴 입구 (동굴 안은 dungeon.js의 따로 된 장면) ----------
  // ---------- 열매 은행 (2026-12-06) ----------
  // 크림색 돌벽, 앞에 흰 기둥 넷, 초록빛 세모 지붕에 금빛 사과 동전 표지, '열매 은행' 간판, 계단 옆 금화 더미
  buildBank() {
    const B = BANK, g = new THREE.Group();
    const stone = toon('#E9DDC6'), wall = toon('#F8EEDC'), white = toon('#FFFDF7'), roof = toon('#3E8E7E'), gold = toon('#F2C14E'), wood = toon('#8B5E3C');
    g.add(box(5.0, 0.3, 4.4, stone, 0, 0.15, 0)); // 바닥돌
    g.add(box(3.0, 0.15, 0.5, stone, 0, 0.08, 2.45)); // 계단
    const kit = hasPack('town');
    if (kit) {
      // 벽: 크림색 회벽에 흰 기둥 띠와 창 (Kenney Fantasy Town Kit 조각. 2026-12-09. 뒤와 옆에서도 은행답게)
      const h = townHouse({ W: 3, D: 2, cw: 4.4 / 3, cd: 1.6, roof: 'none',
        variant: palette({ plaster: '#F8EEDC', timber: '#FFFDF7', stone: '#C9B48E' }),
        floors: [{ h: 2.6, front: ['wall-window-glass', 'wall-door', 'wall-window-glass'], back: ['wall-window-round', 'wall-window-glass', 'wall-window-round'], left: ['wall-window-glass', 'wall-window-glass'], right: ['wall-window-glass', 'wall-window-glass'] }] });
      h.position.set(0, 0.3, -0.3);
      g.add(h);
      g.add(box(4.36, 0.2, 3.16, wall, 0, 2.95, -0.3)); // 벽 위 (가로대 아래 틈 메우기)
      for (const sx of [-1, 1]) putModel(g, 'town', 'banner-green', sx * 2.21, 1.4, -0.3, sx < 0 ? Math.PI : 0, [1, 1.25, 1], { variant: palette({ roofLow: '#3E8E7E', timber: '#C9A24E' }) });
      for (const sx of [-1, 1]) {
        this.lanternAt(g, sx * 1.75, 2.75, this.glow('#FFE7A8'));
        const lx = sx * 1.75, lz = 2.75, c = Math.cos(B.rot), sn = Math.sin(B.rot);
        this.addObstacleCircle(B.x + lx * c + lz * sn, B.z - lx * sn + lz * c, 0.22);
      }
    } else g.add(box(4.4, 2.6, 3.2, wall, 0, 1.6, -0.3)); // 벽 (앞은 기둥이 선 복도)
    for (const x of [-1.8, -0.65, 0.65, 1.8]) { // 흰 기둥
      g.add(cyl(0.17, 0.19, 2.5, white, x, 1.55, 1.75, 14));
      g.add(box(0.48, 0.12, 0.48, white, x, 2.86, 1.75));
      g.add(box(0.46, 0.12, 0.46, white, x, 0.36, 1.75));
    }
    g.add(box(4.9, 0.6, 4.0, white, 0, 3.22, 0.05)); // 기둥 위 가로대 (간판 자리)
    const ped = prism(5.2, 1.1, 4.3, roof); // 세모 지붕
    ped.position.set(0, 3.52, 0.05);
    g.add(ped);
    const tym = prism(4.3, 0.82, 0.12, white); // 앞 세모 벽
    tym.position.set(0, 3.58, 2.2);
    g.add(tym);
    const coin = cyl(0.34, 0.34, 0.08, gold, 0, 3.92, 2.3, 24); // 금빛 동전 표지와 사과
    coin.rotation.x = Math.PI / 2;
    g.add(coin);
    const ap = ball(0.15, toon('#EF6461'), 0, 3.9, 2.36, 14);
    ap.scale.z = 0.55;
    g.add(ap);
    g.add(box(0.03, 0.09, 0.03, wood, 0, 4.06, 2.36));
    if (!kit) {
      g.add(box(1.1, 1.85, 0.1, wood, 0, 1.22, 1.32)); // 문
      g.add(ball(0.05, gold, 0.38, 1.2, 1.4, 8));
      g.add(this.windowMesh(0.8, 1.0, -1.45, 1.75, 1.33), this.windowMesh(0.8, 1.0, 1.45, 1.75, 1.33));
    }
    const sign = signMesh('열매 은행', 2.7, { bg: '#FFFDF7', fg: '#2F6F62', border: '#3E8E7E' });
    sign.position.set(0, 3.22, 2.1);
    g.add(sign);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(cyl(0.17, 0.17, 0.06, gold, s * 2.05 + (i % 2) * 0.03, 0.34 + i * 0.065, 2.0, 14)); // 금화 더미
    this.placeBuilding('bank', g, { x: B.x, z: B.z, rot: B.rot, hw: B.hw, hd: B.hd, doorZ: B.door, name: '열매 은행', fade: 4.4 });
    this.buildNanumSite();
  }
  // ---------- 감사 헌금함과 하나님 나라 게시판 (2026-12-08) ----------
  // 광장 큰 나무 서쪽. 뒤에 초록 지붕 게시판('하나님 나라의 일' 그림 여섯 칸), 앞에 금빛 십자가를 단 나무 헌금함. 누르면 청지기 헌금 창
  buildOffering() {
    const O = OFFERING, g = new THREE.Group();
    const wood = toon('#8B5E3C'), light = toon('#C99862'), gold = toon('#F2C14E'), roofC = toon('#3E8E7E');
    g.add(box(0.16, 2.3, 0.16, wood, -1.3, 1.15, -0.35));
    g.add(box(0.16, 2.3, 0.16, wood, 1.3, 1.15, -0.35));
    const tex = canvasTexture(512, 288, (ctx, w, hh) => {
      ctx.fillStyle = '#FFFBEF'; ctx.fillRect(0, 0, w, hh);
      ctx.fillStyle = '#2F6F62'; ctx.textAlign = 'center';
      ctx.font = `44px ${FONT}`;
      ctx.fillText('하나님 나라의 일', w / 2, 58);
      const cols = ['#7EC8F2', '#F6D55C', '#F49A4C', '#9BD971', '#F6A2C4', '#A98BE0'];
      cols.forEach((c, i) => {
        const x = 34 + (i % 3) * 152, y = 86 + Math.floor(i / 3) * 96;
        ctx.fillStyle = c; ctx.beginPath(); // 둥근 네모 (예전 기기에도 되게 roundRect 없이)
        ctx.moveTo(x + 14, y); ctx.arcTo(x + 140, y, x + 140, y + 84, 14); ctx.arcTo(x + 140, y + 84, x, y + 84, 14); ctx.arcTo(x, y + 84, x, y, 14); ctx.arcTo(x, y, x + 140, y, 14); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x + 70, y + 42, 22, 0, Math.PI * 2); ctx.fill();
      });
    });
    g.add(box(2.9, 1.65, 0.14, wood, 0, 1.72, -0.37));
    g.add(m(new THREE.PlaneGeometry(2.7, 1.5), new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() }), 0, 1.72, -0.29));
    const rf = prism(3.3, 0.5, 0.6, roofC);
    rf.position.set(0, 2.68, -0.35);
    g.add(rf);
    // 헌금함: 돌 받침 위 나무 상자, 위에 금빛 넣는 곳, 앞에 금빛 십자가
    g.add(box(1.2, 0.16, 0.9, toon('#D8CCB6'), 0, 0.08, 0.5));
    g.add(box(0.86, 0.8, 0.62, light, 0, 0.56, 0.5));
    g.add(box(0.92, 0.08, 0.68, wood, 0, 0.99, 0.5));
    g.add(box(0.42, 0.04, 0.08, toon('#3A2A1C'), 0, 1.04, 0.5));
    g.add(box(0.08, 0.42, 0.04, gold, 0, 0.6, 0.83));
    g.add(box(0.28, 0.08, 0.04, gold, 0, 0.68, 0.83));
    g.position.set(O.x, 0, O.z);
    g.rotation.y = O.rot;
    g.userData.pick = { type: 'building', id: 'offering' };
    mergeStatic(g);
    this.scene.add(g);
    this.pickRoots.push(g);
    this.addObstacleBox(O.x, O.z, 1.5, 0.75, O.rot);
    this.doors.push({ id: 'offering', name: '감사 헌금함', pos: new THREE.Vector3(O.x + Math.sin(O.rot) * 1.7, 0, O.z + Math.cos(O.rot) * 1.7), group: g });
  }
  // 십일조를 드리면: 따뜻한 빛이 하늘에서 내려와 나를 감싸고, 마을 전체로 둥글게 퍼진다 (나에게만 보인다. 누가 드렸는지는 친구들에게 알리지 않는다)
  blessLight() {
    const root = this.player && this.player.root;
    if (!root || this.blessing) return;
    const P = root.position.clone();
    const add = THREE.AdditiveBlending;
    const domeMat = new THREE.MeshBasicMaterial({ color: '#FFE3A0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: add });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    dome.position.set(P.x, 0.05, P.z);
    const beamMat = new THREE.MeshBasicMaterial({ color: '#FFF1C4', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: add });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.6, 34, 24, 1, true), beamMat);
    beam.position.set(P.x, 17, P.z);
    const N = 90, pos = new Float32Array(N * 3), seeds = [];
    for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * 3.2; seeds.push({ a, r, y: Math.random() * 2, v: 0.6 + Math.random() * 1.2 }); }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sparkMat = new THREE.PointsMaterial({ color: '#FFD96A', size: 0.22, transparent: true, opacity: 0, depthWrite: false, blending: add });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    for (const o of [dome, beam, sparks]) { o.renderOrder = 10; this.scene.add(o); }
    let t = 0;
    const T = 7.5;
    this.blessing = true;
    this.tickers = this.tickers || [];
    const tick = (dt) => {
      t += Math.min(dt || 0.016, 0.1);
      const k = t / T;
      // 빛기둥: 처음 1초에 내려오고 천천히 사라진다
      beamMat.opacity = Math.min(1, t / 1) * Math.max(0, 1 - Math.max(0, t - 3) / 3) * 0.4;
      beam.rotation.y = t * 0.3;
      // 둥근 빛: 나를 감싼 뒤 마을 전체로 퍼진다
      const r = t < 1.5 ? 1.5 + t * 2 : 4.5 + Math.pow((t - 1.5) / (T - 1.5), 1.4) * 70;
      dome.scale.set(r, r * 0.75, r);
      domeMat.opacity = (t < 1.2 ? t / 1.2 : 1) * Math.max(0, 1 - Math.max(0, k - 0.45) / 0.55) * 0.32;
      // 금빛 반짝이가 나를 둘러 올라간다
      const arr = sparkGeo.attributes.position.array;
      seeds.forEach((sd, i) => {
        const y = (sd.y + t * sd.v) % 5, a = sd.a + t * 0.8;
        arr[i * 3] = P.x + Math.cos(a) * sd.r; arr[i * 3 + 1] = 0.2 + y; arr[i * 3 + 2] = P.z + Math.sin(a) * sd.r;
      });
      sparkGeo.attributes.position.needsUpdate = true;
      sparkMat.opacity = Math.min(1, t / 0.8) * Math.max(0, 1 - Math.max(0, t - 5) / 2.5);
      if (t >= T) {
        setTimeout(() => {
          const i = this.tickers.indexOf(tick);
          if (i >= 0) this.tickers.splice(i, 1);
          for (const o of [dome, beam, sparks]) { this.scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
          this.blessing = false;
        }, 0);
      }
    };
    this.tickers.push(tick);
  }
  // 마음을 올려 드리는 곳 (js/pray.js): 글을 이 화면에서만 연기에 실어 올려 보낸다
  sendPrayer(text, color, done, sparks) { return sendPrayer(this, text, color, done, sparks); }
  // 통독 등대: 오늘 통독 이야기를 읽은 아이 수만큼 난간 등불을 켠다 (js/tdhouse.js)
  setTdLit(n, rest = false) { if (this.tdHouse) this.tdHouse.setLit(n, rest); }
  // ---------- 무역 항구 (2026-12-08) ----------
  // 둘레 길 동쪽 바로 바깥의 나무 부두 마당: 항구 가게(누르면 무역 항구 창), 오늘 시세판, 주문 게시판, 상자와 통.
  // 마당 동쪽 끝에서 잔교가 바다로 뻗고, 잔교 끝 남쪽에 다른 마을 배가 댄다. 먼바다에는 다른 배가 천천히 오간다.
  buildHarbor() {
    const H = HARBOR, Q = H.quay, P = H.pier, Hd = H.head;
    const wood = toon('#B07F4E'), light = toon('#C99862'), dark = toon('#7A5233'), pile = toon('#6B4A33'), rope = toon('#D9C29A');
    const deck = new THREE.Group();
    const TOP = 0.1;
    // 널빤지 마당: 마당은 남북으로 긴 널, 잔교와 끝 마당은 가로 널
    const boards = (x0, x1, z0, z1, alongX) => {
      const L = alongX ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(L / 0.5));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        if (alongX) deck.add(box(x1 - x0, 0.08, L / n - 0.05, i % 2 ? wood : light, (x0 + x1) / 2, TOP - 0.04, z0 + t * L));
        else deck.add(box(L / n - 0.05, 0.08, z1 - z0, i % 2 ? wood : light, x0 + t * L, TOP - 0.04, (z0 + z1) / 2));
      }
      deck.add(box(x1 - x0 - 0.1, 0.22, z1 - z0 - 0.1, dark, (x0 + x1) / 2, TOP - 0.2, (z0 + z1) / 2));
    };
    boards(Q.x0, Q.x1, Q.z0, Q.z1, true);
    boards(P.x0, P.x1, P.z - P.hw, P.z + P.hw, false);
    boards(Hd.x0, Hd.x1, Hd.z0, Hd.z1, false);
    // 바다에 박은 말뚝
    const piles = [];
    for (let x = 37.5; x <= Q.x1; x += 1.8) piles.push([x, Q.z0 + 0.1], [x, Q.z1 - 0.1]);
    for (let x = P.x0 + 1.5; x < P.x1; x += 2.2) piles.push([x, P.z - P.hw + 0.08], [x, P.z + P.hw - 0.08]);
    for (const x of [Hd.x0 + 0.1, (Hd.x0 + Hd.x1) / 2, Hd.x1 - 0.1]) piles.push([x, Hd.z0 + 0.1], [x, Hd.z1 - 0.1]);
    for (const [x, z] of piles) deck.add(cyl(0.13, 0.15, 2.2, pile, x, TOP - 1.1, z, 8));
    // 잔교 난간 (북쪽 전체, 남쪽은 배를 대는 끝 마당 앞까지)
    const rail = (x0, x1, z) => {
      deck.add(box(x1 - x0, 0.08, 0.08, wood, (x0 + x1) / 2, TOP + 0.8, z));
      deck.add(box(x1 - x0, 0.06, 0.06, wood, (x0 + x1) / 2, TOP + 0.42, z));
      const n = Math.max(1, Math.round((x1 - x0) / 1.6));
      for (let i = 0; i <= n; i++) deck.add(box(0.12, 0.9, 0.12, dark, x0 + ((x1 - x0) * i) / n, TOP + 0.42, z));
    };
    rail(P.x0 + 0.3, P.x1, P.z - P.hw + 0.06);
    rail(P.x0 + 0.3, P.x1, P.z + P.hw - 0.06);
    rail(Hd.x0, Hd.x1, Hd.z0 + 0.06);
    // 배를 묶는 말뚝(계선주)과 밧줄
    for (const x of [Hd.x0 + 0.7, Hd.x1 - 0.7]) {
      deck.add(cyl(0.12, 0.14, 0.38, toon('#4A4F57'), x, TOP + 0.19, Hd.z1 - 0.3, 10));
      deck.add(cyl(0.17, 0.17, 0.06, toon('#4A4F57'), x, TOP + 0.4, Hd.z1 - 0.3, 10));
      const rp = cyl(0.025, 0.025, 2.0, rope, x, TOP + 0.55, Hd.z1 + 0.6, 5);
      rp.rotation.x = Math.PI / 2 - 0.25;
      deck.add(rp);
    }
    // 배에 오르는 널판 (끝 마당 남쪽에서 배 갑판으로)
    const plank = box(0.9, 0.06, 2.1, light, H.ship.plank, TOP + 0.42, Hd.z1 + 0.95);
    plank.rotation.x = -0.42;
    deck.add(plank);
    // 상자, 통, 자루 (마당 둘레)
    const crate = (x, z, s = 0.6, c = '#C99862') => { deck.add(box(s, s, s, toon(c), x, TOP + s / 2, z)); deck.add(box(s + 0.02, 0.06, s + 0.02, dark, x, TOP + s * 0.7, z)); };
    const barrel = (x, z) => { deck.add(cyl(0.28, 0.28, 0.7, toon('#9C6B3F'), x, TOP + 0.35, z, 12)); for (const y of [0.15, 0.55]) deck.add(cyl(0.29, 0.29, 0.05, toon('#5B5E63'), x, TOP + y, z, 12)); };
    const sack = (x, z, c) => { const b = ball(0.3, toon(c), x, TOP + 0.25, z, 10); b.scale.set(1, 0.85, 0.8); deck.add(b); };
    crate(40.3, 1.3); crate(40.3, 1.3 + 0.62, 0.5, '#D9B27A'); crate(39.6, 1.25, 0.55);
    barrel(34.3, 1.3); barrel(34.9, 1.25); barrel(34.6, 1.9);
    sack(40.6, 2.4, '#E9DDC6'); sack(40.0, 2.6, '#E3D2B0');
    crate(Hd.x1 - 0.6, Hd.z0 + 0.6); crate(Hd.x1 - 1.25, Hd.z0 + 0.55, 0.5, '#D9B27A');
    for (const [x, z, hw, hd] of [[39.95, 1.45, 0.75, 0.45], [34.6, 1.55, 0.65, 0.6], [40.3, 2.5, 0.6, 0.4], [Hd.x1 - 0.9, Hd.z0 + 0.6, 0.7, 0.4]]) this.addObstacleBox(x, z, hw, hd);
    // 가로등
    for (const [x, z] of [[Q.x1 - 0.3, P.z - P.hw - 0.4], [Q.x1 - 0.3, P.z + P.hw + 0.4], [Hd.x1 - 0.3, Hd.z0 + 0.2]]) {
      deck.add(cyl(0.06, 0.08, 2.4, toon('#3E4A52'), x, TOP + 1.2, z, 8));
      deck.add(box(0.3, 0.3, 0.3, this.glow('#FFE7A8'), x, TOP + 2.5, z));
      deck.add(box(0.36, 0.06, 0.36, toon('#3E4A52'), x, TOP + 2.68, z));
      this.addObstacleCircle(x, z, 0.15);
    }
    // 잔교 끝 등대 기둥 (빨강·하양)
    for (let i = 0; i < 4; i++) deck.add(cyl(0.22, 0.24, 0.5, toon(i % 2 ? '#FFFDF7' : '#E0533D'), Hd.x1 - 0.45, TOP + 0.25 + i * 0.5, Hd.z0 + 0.5, 12));
    deck.add(cyl(0.18, 0.18, 0.3, this.glow('#FFE7A8'), Hd.x1 - 0.45, TOP + 2.2, Hd.z0 + 0.5, 12));
    deck.add(m(new THREE.ConeGeometry(0.3, 0.3, 12), toon('#E0533D'), Hd.x1 - 0.45, TOP + 2.5, Hd.z0 + 0.5));
    this.addObstacleCircle(Hd.x1 - 0.45, Hd.z0 + 0.5, 0.3);
    // 들머리 아치: '무역 항구' (둘레 길 쪽을 본다)
    for (const z of [Q.z0 + 3.4, Q.z1 - 3.4]) { deck.add(box(0.22, 3.0, 0.22, dark, Q.x0 + 0.25, TOP + 1.5, z)); this.addObstacleCircle(Q.x0 + 0.25, z, 0.16); }
    for (const side of [-1, 1]) { // 둘레 길 쪽과 부두 쪽 양면
      const arch = signMesh('무역 항구', 2.9, { bg: '#FFFDF7', fg: '#2F5F8A', border: '#7A5233' });
      arch.position.set(Q.x0 + 0.25 + side * 0.05, TOP + 3.0, (Q.z0 + Q.z1) / 2);
      arch.rotation.y = side * Math.PI / 2;
      deck.add(arch);
    }
    mergeStatic(deck);
    this.scene.add(deck);

    // 항구 가게: 파란 줄무늬 차양, 판매대, 채소·꽃 상자 (누르면 무역 항구 창)
    {
      const g = new THREE.Group();
      const wall = toon('#F3E6CC'), roof = toon('#2F5F8A'), white = toon('#FFFDF7');
      g.add(box(3.4, 2.1, 2.0, wall, 0, TOP + 1.05, -0.2));
      const rf = prism(3.8, 0.9, 2.5, roof);
      rf.position.set(0, TOP + 2.1, -0.2);
      g.add(rf);
      for (let i = 0; i < 7; i++) { const a = box(3.6 / 7, 0.06, 1.0, i % 2 ? white : roof, -1.8 + (i + 0.5) * (3.6 / 7), TOP + 1.95, 1.2); a.rotation.x = 0.28; g.add(a); } // 차양
      for (const x of [-1.6, 1.6]) g.add(box(0.1, 1.95, 0.1, dark, x, TOP + 0.98, 1.6));
      g.add(box(2.6, 0.9, 0.6, wood, 0, TOP + 0.45, 1.05)); // 판매대
      g.add(box(2.7, 0.06, 0.7, light, 0, TOP + 0.92, 1.05));
      const veg = [['#F49A4C', '#E3722A'], ['#EF4A3E', '#C93A30'], ['#F6D55C', '#E2B93A'], ['#F59AC0', '#D6457A']];
      veg.forEach(([a, b], i) => { // 판매대 위 바구니
        const x = -0.95 + i * 0.63;
        g.add(cyl(0.24, 0.2, 0.16, toon('#B98A55'), x, TOP + 1.03, 1.05, 10));
        for (let k = 0; k < 4; k++) g.add(ball(0.08, toon(k % 2 ? a : b), x + Math.cos(k * 1.6) * 0.09, TOP + 1.14, 1.05 + Math.sin(k * 1.6) * 0.09, 8));
      });
      g.add(this.windowMesh(0.7, 0.6, -1.0, TOP + 1.5, 0.81), this.windowMesh(0.7, 0.6, 1.0, TOP + 1.5, 0.81));
      const sg = signMesh('항구 가게', 1.9, { bg: '#FFFDF7', fg: '#2F5F8A', border: '#2F5F8A' });
      sg.position.set(0, TOP + 2.45, 1.0);
      g.add(sg);
      this.placeBuilding('harbor', g, { x: 37.2, z: 2.0, rot: 0, hw: 1.75, hd: 1.4, doorZ: 2.4, name: '무역 항구', fade: 3.6 });
    }
    // 오늘 시세판과 주문 게시판 (누르면 같은 창의 그 칸)
    const board = (id, name, title, x, z, rot, color) => {
      const g = new THREE.Group();
      for (const sx of [-1, 1]) g.add(box(0.12, 1.9, 0.12, dark, sx * 0.85, 0.95, 0));
      g.add(box(1.9, 1.15, 0.08, toon('#FFFDF7'), 0, 1.35, 0.02));
      g.add(box(2.0, 0.12, 0.14, dark, 0, 1.98, 0.02));
      const sg = signMesh(title, 1.6, { bg: color, fg: '#FFFDF7', border: '#6B4429' });
      sg.position.set(0, 1.75, 0.08);
      g.add(sg);
      for (let i = 0; i < 4; i++) g.add(box(1.2 - (i % 2) * 0.3, 0.06, 0.02, toon('#C9B79A'), -0.1, 1.5 - i * 0.18, 0.07)); // 글줄
      g.position.set(x, TOP, z);
      g.rotation.y = rot;
      g.userData.pick = { type: 'building', id };
      mergeStatic(g);
      this.scene.add(g);
      this.pickRoots.push(g);
      this.addObstacleBox(x, z, 1.0, 0.2, rot);
      this.doors.push({ id, name, pos: new THREE.Vector3(x + Math.sin(rot) * 1.0, 0, z + Math.cos(rot) * 1.0), group: g });
    };
    // 마당 남쪽 끝에 남쪽(카메라 쪽)을 보고 선다. 아이는 그 앞(바다 쪽)에 서서 읽는다
    board('harbor_market', '오늘 시세판', '오늘 시세', 35.3, Q.z1 - 1.6, 0, '#3E8E7E');
    board('harbor_orders', '주문 게시판', '배 주문', 39.5, Q.z1 - 1.6, 0, '#C0603A');

    // 다른 마을 배: 잔교 끝 남쪽에 댄 배 하나, 먼바다를 오가는 배 하나
    const docked = this.tradeShip('#B5452F', '#FFF6E0');
    docked.position.set(H.ship.x, 0, H.ship.z);
    this.scene.add(docked);
    this.addObstacleBox(H.ship.x, H.ship.z, H.ship.len / 2, H.ship.beam / 2);
    const far = this.tradeShip('#2F6F9A', '#FFFDF7');
    far.scale.setScalar(0.9);
    this.scene.add(far);
    this.tickers = this.tickers || [];
    this.tickers.push(() => {
      const t = this.time;
      docked.position.y = Math.sin(t * 1.1) * 0.05;
      docked.rotation.x = Math.sin(t * 0.9) * 0.025;
      const a = t * 0.035, cx = 96, cz = 12, rx = 12, rz = 7;
      far.position.set(cx + Math.cos(a) * rx, Math.sin(t * 1.3) * 0.05, cz + Math.sin(a) * rz);
      far.rotation.y = -Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx); // 가는 쪽으로 뱃머리(+x)
      far.rotation.z = Math.sin(t * 0.8) * 0.03;
    });
  }
  // 돛배 (뱃머리가 +x). hull: 배 색, sail: 돛 색
  tradeShip(hull, sail) {
    const g = new THREE.Group(), L = HARBOR.ship.len, B = HARBOR.ship.beam;
    const sh = new THREE.Shape();
    sh.moveTo(-L / 2, 0.95); sh.lineTo(L / 2 + 0.3, 1.15);
    sh.quadraticCurveTo(L / 2 - 0.2, -0.2, L / 2 - 1.3, -0.5);
    sh.lineTo(-L / 2 + 0.5, -0.5);
    sh.quadraticCurveTo(-L / 2 - 0.1, -0.2, -L / 2, 0.95);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: B, bevelEnabled: false });
    geo.translate(0, 0, -B / 2);
    g.add(m(geo, toon(hull)));
    g.add(box(L - 0.6, 0.12, B + 0.04, toon('#FFFDF7'), 0, 0.72, 0)); // 흰 띠
    g.add(box(L - 0.8, 0.08, B - 0.2, toon('#C99862'), -0.1, 0.92, 0)); // 갑판
    g.add(box(1.7, 1.0, B - 0.5, toon('#F3E6CC'), -L / 2 + 1.3, 1.45, 0)); // 선실
    g.add(box(1.9, 0.12, B - 0.3, toon('#7A5233'), -L / 2 + 1.3, 2.0, 0));
    for (const [x, h, w] of [[-0.3, 4.2, 2.2], [1.9, 3.6, 1.9]]) {
      g.add(cyl(0.07, 0.09, h, toon('#7A5233'), x, 0.9 + h / 2, 0, 8));
      const s1 = box(0.05, h * 0.42, w, toon(sail), x + 0.12, 0.9 + h * 0.62, 0);
      g.add(s1);
      g.add(box(0.05, h * 0.25, w * 0.8, toon(sail), x + 0.12, 0.9 + h * 0.3, 0));
      g.add(box(0.08, 0.08, w + 0.3, toon('#7A5233'), x + 0.08, 0.9 + h * 0.84, 0));
    }
    g.add(box(0.02, 0.35, 0.6, toon('#F2C14E'), -0.3, 5.25, 0.3)); // 깃발
    for (const [x, z, c] of [[0.8, 0.5, '#C99862'], [1.3, -0.4, '#D9B27A'], [0.4, -0.5, '#B98A55']]) g.add(box(0.5, 0.5, 0.5, toon(c), x, 1.21, z)); // 짐 상자
    mergeStatic(g);
    return g;
  }
  // 나눔 분수 터: 나눔 통장 목표를 채우기 전에는 둥근 돌테두리와 흙, '나눔 분수 지을 곳' 팻말 (누르면 은행의 나눔 통장)
  buildNanumSite() {
    const F = FOUNTAIN, g = new THREE.Group();
    g.add(cyl(F.r, F.r + 0.05, 0.16, toon('#D8CCB6'), 0, 0.08, 0, 28));
    g.add(cyl(F.r - 0.14, F.r - 0.14, 0.17, toon('#C9A26B'), 0, 0.09, 0, 28));
    for (const [x, z] of [[-0.45, 0.2], [0.4, -0.3]]) g.add(m(new THREE.ConeGeometry(0.14, 0.38, 10), toon('#F49A4C'), x, 0.35, z));
    const sg = this.postSign('나눔 분수 지을 곳', 1.9);
    sg.position.set(0, 0, -F.r - 0.25);
    sg.rotation.y = Math.PI; // 길(북쪽)을 본다
    g.add(sg);
    this.nanumPlace(g, false);
  }
  nanumPlace(g, built) {
    const F = FOUNTAIN;
    g.position.set(F.x, 0, F.z);
    g.userData.pick = { type: 'building', id: 'nanum' };
    if (this.nanumG) { this.scene.remove(this.nanumG); this.pickRoots = this.pickRoots.filter((o) => o !== this.nanumG); }
    mergeStatic(g);
    this.scene.add(g);
    this.pickRoots.push(g);
    this.nanumG = g;
    if (!this.nanumDoor) {
      this.addObstacleCircle(F.x, F.z, F.r + 0.05);
      this.nanumDoor = { id: 'nanum', name: '나눔 분수', pos: new THREE.Vector3(F.x, 0, F.z - F.r - 0.9), group: g };
      this.doors.push(this.nanumDoor);
    }
    this.nanumDoor.group = g;
    this.nanumDoor.name = built ? '나눔 분수' : '나눔 분수 지을 곳';
  }
  // 나눔 통장 목표를 채웠다 (서버 kids_features의 nanum 목록): 분수를 세우고, 그다음 목표인 종탑 터를 보인다 (2026-12-25)
  setNanum(done) {
    if (!Array.isArray(done)) return false;
    let fresh = false;
    if (done.includes('fountain') && !this.fountainOn) { this.buildFountain(); fresh = true; }
    if (this.fountainOn && !this.bellG) this.buildBellSite();
    if (this.fountainOn && done.includes('belltower') && !this.bellOn) { this.buildBellTower(); fresh = true; }
    return fresh;
  }
  // ---------- 나눔 종탑 (2026-12-25) ----------
  bellPlace(g, built) {
    const B = BELL;
    g.position.set(B.x, 0, B.z);
    g.userData.pick = { type: 'building', id: 'bell' };
    if (this.bellG) { this.scene.remove(this.bellG); this.pickRoots = this.pickRoots.filter((o) => o !== this.bellG); }
    this.scene.add(g);
    this.pickRoots.push(g);
    this.bellG = g;
    if (!this.bellDoor) {
      this.addObstacleCircle(B.x, B.z, B.r + 0.05);
      this.bellDoor = { id: 'bell', name: '', pos: new THREE.Vector3(B.door.x, 0, B.door.z), group: g };
      this.doors.push(this.bellDoor);
    }
    this.bellDoor.group = g;
    this.bellDoor.name = built ? '나눔 종탑' : '나눔 종탑 지을 곳';
    if (this.nearDoor === this.bellDoor) { this.nearDoor = null; if (this.on.onNearDoor) this.on.onNearDoor(null); } // 앞에 서 있으면 말풍선을 새 이름으로
  }
  buildBellSite() {
    const B = BELL, g = new THREE.Group();
    g.add(cyl(B.r, B.r + 0.05, 0.16, toon('#D8CCB6'), 0, 0.08, 0, 28));
    g.add(cyl(B.r - 0.14, B.r - 0.14, 0.17, toon('#C9A26B'), 0, 0.09, 0, 28));
    for (const [x, z] of [[-0.62, 0.45], [0.66, -0.3]]) g.add(m(new THREE.ConeGeometry(0.14, 0.38, 10), toon('#F49A4C'), x, 0.35, z));
    for (const [x, z, y, r] of [[0.1, -0.5, 0.26, 0.2], [0.1, -0.24, 0.26, -0.15], [0.1, -0.37, 0.42, 0.05]]) { const l = box(1.3, 0.14, 0.22, toon('#B9855A'), x, y, z); l.rotation.y = r; g.add(l); } // 쌓아 둔 나무
    const sg = this.postSign('나눔 종탑 지을 곳', 1.9);
    sg.position.set(0, 0, B.r + 0.25);
    g.add(sg);
    mergeStatic(g);
    this.bellPlace(g, false);
  }
  buildBellTower() {
    this.bellOn = true;
    const B = BELL, g = new THREE.Group(), stone = toon('#D8CCB6'), stone2 = toon('#E6DCC8'), wood = toon('#9A6B45'), wood2 = toon('#7A5233'), roof = toon('#EF6461'), gold = toon('#F2C14E');
    g.add(cyl(B.r, B.r + 0.06, 0.18, stone, 0, 0.09, 0, 28), cyl(B.r - 0.22, B.r - 0.18, 0.16, stone2, 0, 0.26, 0, 28));
    const w = 0.66, H = 2.9; // 기둥 넷과 들보
    for (const x of [-w, w]) for (const z of [-w, w]) g.add(box(0.2, 0.2, 0.2, stone, x, 0.42, z), box(0.15, H, 0.15, wood, x, 0.34 + H / 2, z));
    const top = 0.34 + H;
    for (const s of [-w, w]) g.add(box(w * 2 + 0.3, 0.15, 0.13, wood2, 0, top - 0.08, s), box(0.13, 0.15, w * 2 + 0.3, wood2, s, top - 0.08, 0), box(w * 2, 0.09, 0.09, wood2, 0, 0.98, s), box(0.09, 0.09, w * 2, wood2, s, 0.98, 0));
    for (const s of [-w, w]) for (const k of [-1, 1]) { const b = box(0.08, 0.62, 0.08, wood2, k * (w - 0.2), top - 0.36, s); b.rotation.z = k * -0.75; g.add(b); } // 버팀목
    g.add(box(w * 2 + 0.1, 0.16, 0.16, wood2, 0, top - 0.24, 0)); // 종을 건 들보
    const r1 = m(new THREE.ConeGeometry(1.3, 0.92, 4), roof, 0, top + 0.46, 0); r1.rotation.y = Math.PI / 4;
    const r2 = m(new THREE.CylinderGeometry(1.3, 1.34, 0.09, 4), toon('#FFF3DC'), 0, top + 0.02, 0); r2.rotation.y = Math.PI / 4;
    g.add(r1, r2, box(0.07, 0.5, 0.07, stone2, 0, top + 1.12, 0), box(0.3, 0.07, 0.07, stone2, 0, top + 1.2, 0)); // 지붕과 십자가
    const heart = new THREE.Shape();
    heart.moveTo(0, -0.12); heart.bezierCurveTo(-0.2, 0.02, -0.12, 0.16, 0, 0.07); heart.bezierCurveTo(0.12, 0.16, 0.2, 0.02, 0, -0.12);
    g.add(m(new THREE.ExtrudeGeometry(heart, { depth: 0.04, bevelEnabled: false }), roof, 0, 0.99, w + 0.05));
    const sg = this.postSign('나눔 종탑', 1.5);
    sg.position.set(0.55, 0, B.r + 0.3);
    g.add(sg);
    mergeStatic(g);
    // 흔들리는 종: 들보에 매달려 좌우로 흔들리고, 줄은 종과 함께 오르내린다
    const swing = new THREE.Group(), y0 = top - 0.62;
    swing.position.set(0, y0, 0);
    swing.scale.setScalar(1.2);
    swing.add(box(0.05, 0.34, 0.05, gold, 0, 0.18, 0)); // 들보에 거는 고리쇠
    const prof = [[0, 0], [0.14, -0.02], [0.22, -0.1], [0.26, -0.3], [0.32, -0.52], [0.43, -0.68], [0.45, -0.74], [0.4, -0.74], [0.29, -0.54], [0.22, -0.3], [0.1, -0.12]].map(([x, y]) => new THREE.Vector2(x, y));
    const bm = toon('#F2C14E'); bm.side = THREE.DoubleSide;
    swing.add(m(new THREE.LatheGeometry(prof, 28), bm), cyl(0.035, 0.035, 0.5, wood2, 0, -0.42, 0, 8), m(new THREE.SphereGeometry(0.085, 14, 10), wood2, 0, -0.72, 0), m(new THREE.TorusGeometry(0.07, 0.025, 8, 16), gold, 0, 0.04, 0));
    const rope = new THREE.Group();
    rope.add(cyl(0.018, 0.018, 0.62, toon('#EADBC0'), 0, -0.31, 0, 6), m(new THREE.SphereGeometry(0.06, 10, 8), roof, 0, -0.64, 0));
    rope.position.set(0, y0 - 0.88, 0.1);
    g.add(swing, rope);
    this.makeFadeable(g, B.x, B.z, 1.6);
    this.bellPlace(g, true);
    // 소리 물결: 종 둘레로 번지는 고리 셋
    const waves = [0, 1, 2].map(() => { const q = m(new THREE.RingGeometry(0.5, 0.58, 40), new THREE.MeshBasicMaterial({ color: '#FFE9A8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), B.x, y0 - 0.5, B.z, false); q.rotation.x = -Math.PI / 2; q.visible = false; this.scene.add(q); return q; });
    this.bell = { swing, rope, waves, ropeY: rope.position.y, t0: -99, on: false };
    this.tickers = this.tickers || [];
    this.tickers.push(() => {
      const b = this.bell, t = this.time - b.t0;
      if (t > 7) { if (b.on) { b.on = false; swing.rotation.z = 0; rope.position.y = b.ropeY; for (const q of waves) q.visible = false; } return; }
      b.on = true;
      const e = Math.min(1, t * 3) * Math.exp(-t * 0.5), sw = Math.sin((t * Math.PI * 2) / 1.6);
      swing.rotation.z = 0.5 * e * sw;
      rope.position.y = b.ropeY - 0.16 * e * Math.abs(sw);
      waves.forEach((q, i) => { const u = (t - 0.15 - i * 0.8) / 1.5; q.visible = u > 0 && u < 1; if (q.visible) { q.scale.setScalar(1 + u * 6); q.material.opacity = 0.75 * (1 - u); } });
    });
  }
  // 종을 울린다. 방금 울렸으면(쉬는 때가 덜 지났으면) false
  ringBell(rest = 6) {
    if (!this.bellOn || this.time - this.bell.t0 < rest) return false;
    this.bell.t0 = this.time;
    return true;
  }
  faceBell() { const p = this.player; if (p && !this.ride && !this.sitting) p.root.rotation.y = Math.atan2(BELL.x - p.root.position.x, BELL.z - p.root.position.z); }
  // 종소리가 얼마나 크게 들리는지 (가까우면 1, 멀면 0.3, 집 안에서는 0.35)
  bellVol() {
    if (this.atHome || !this.player) return 0.35;
    const p = this.player.root.position;
    return Math.max(0.3, 1 - Math.hypot(p.x - BELL.x, p.z - BELL.z) / 90);
  }
  buildFountain() {
    this.fountainOn = true;
    const F = FOUNTAIN, g = new THREE.Group();
    const stone = toon('#D8CCB6'), water = new THREE.MeshToonMaterial({ color: '#7EC8F2', gradientMap: toonGradient(), transparent: true, opacity: 0.88 });
    // 물받이와 위 그릇은 테두리가 물보다 높게 (돌림판 모양), 물은 그림자를 드리우지 않는다 (물결 줄무늬가 생기지 않게)
    const bowl = (pts, seg) => m(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), stoneIn);
    const stoneIn = toon('#D8CCB6');
    stoneIn.side = THREE.DoubleSide;
    g.add(bowl([[0, 0.3], [F.r - 0.12, 0.3], [F.r - 0.12, 0.5], [F.r, 0.5], [F.r + 0.08, 0]], 32)); // 아래 물받이
    g.add(m(new THREE.CylinderGeometry(F.r - 0.12, F.r - 0.12, 0.04, 32), water, 0, 0.4, 0, false));
    g.add(cyl(0.16, 0.22, 1.1, stone, 0, 0.85, 0, 16)); // 가운데 기둥
    g.add(bowl([[0, 1.46], [0.42, 1.46], [0.42, 1.58], [0.5, 1.58], [0.3, 1.38], [0, 1.38]], 24)); // 위 그릇
    g.add(m(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), water, 0, 1.52, 0, false));
    const heart = new THREE.Shape(); // 물받이 앞(길 쪽)의 하트
    heart.moveTo(0, -0.12); heart.bezierCurveTo(-0.2, 0.02, -0.12, 0.16, 0, 0.07); heart.bezierCurveTo(0.12, 0.16, 0.2, 0.02, 0, -0.12);
    const hm = m(new THREE.ExtrudeGeometry(heart, { depth: 0.04, bevelEnabled: false }), toon('#EF6461'), 0, 0.27, -F.r - 0.06);
    hm.rotation.y = Math.PI;
    g.add(hm);
    const sg = this.postSign('나눔 분수', 1.5);
    sg.position.set(-F.r - 0.55, 0, -0.35);
    sg.rotation.y = Math.PI;
    g.add(sg);
    this.nanumPlace(g, true);
    // 물줄기: 위 그릇 가운데에서 솟아 둥글게 떨어지는 물방울
    const spout = m(new THREE.ConeGeometry(0.07, 0.42, 10), new THREE.MeshBasicMaterial({ color: '#CFEFFF', transparent: true, opacity: 0.8 }), F.x, 1.78, F.z, false);
    this.scene.add(spout);
    const dropGeo = new THREE.SphereGeometry(0.045, 6, 5), dropMat = new THREE.MeshBasicMaterial({ color: '#BFE6FA' });
    const drops = Array.from({ length: 18 }, (_, i) => { const d = m(dropGeo, dropMat, F.x, 1.6, F.z, false); this.scene.add(d); return { d, a: (i / 18) * Math.PI * 2, ph: i / 18 }; });
    this.tickers = this.tickers || [];
    this.tickers.push(() => {
      const t = this.time;
      spout.scale.y = 1 + Math.sin(t * 9) * 0.08;
      for (const q of drops) {
        const p = (t * 0.8 + q.ph) % 1, rr = 0.42 + p * 0.45;
        q.d.position.set(F.x + Math.cos(q.a) * rr, 1.6 + p * 0.3 - p * p * 1.45, F.z + Math.sin(q.a) * rr);
      }
    });
  }

  buildCave() {
    const C = CAVE;
    const g = new THREE.Group();
    const rocks = [toon('#857D98'), toon('#958EAA'), toon('#766E8A')];
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const r = rng(77);
    // 말굽 모양 바위 언덕 (입구 쪽 +z가 열려 있다)
    for (let i = 0; i < 15; i++) {
      const a = 0.9 + (i / 14) * (Math.PI * 2 - 1.8); // 입구 쪽(+z) 양옆 0.9 라디안은 비운다
      const d = 1.3 + r() * 1.1;
      const s = 1.0 + r() * 0.8;
      const rk = m(rockGeo, rocks[i % 3], Math.sin(a) * d, s * 0.7, Math.cos(a) * d);
      rk.scale.set(s * (1 + r() * 0.4), s * (1.2 + r() * 0.7), s);
      rk.rotation.set(r() * 3, r() * 3, r() * 3);
      g.add(rk);
    }
    const top = m(rockGeo, rocks[1], 0, 3.1, -0.6);
    top.scale.set(2.2, 1.5, 2.0);
    g.add(top);
    // 입구: 양옆 작은 바위와 위 돌, 안은 어둡고 가장자리가 금빛으로 빛난다
    for (const sx of [-1, 1]) {
      const p = m(rockGeo, rocks[2], sx * 1.6, 0.6, 2.45);
      p.scale.set(0.5, 0.85, 0.5);
      g.add(p);
    }
    const lintel = m(rockGeo, rocks[0], 0, 2.2, 2.35);
    lintel.scale.set(1.75, 0.45, 0.6);
    g.add(lintel);
    const hole = m(new THREE.CircleGeometry(1.25, 28, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#1C1630' }), 0, 0.02, 2.62, false);
    hole.scale.set(1, 1.45, 1);
    g.add(hole);
    const rim = m(new THREE.TorusGeometry(1.27, 0.07, 6, 28, Math.PI), new THREE.MeshBasicMaterial({ color: '#FFD98A' }), 0, 0.02, 2.64, false);
    rim.scale.set(1, 1.45, 1);
    g.add(rim);
    // 입구 앞 돌판
    for (let i = 0; i < 4; i++) {
      const st = m(new THREE.CylinderGeometry(0.42, 0.45, 0.06, 7), toon('#B7B0C4'), (i % 2 ? 0.25 : -0.25), 0.03, 3.0 + i * 0.6, false);
      st.rotation.y = i;
      g.add(st);
    }
    // 빛나는 수정
    for (const [x, z, c] of [[-1.9, 1.5, '#8FD8FF'], [2.0, 1.3, '#C9A6FF'], [-2.4, 0.2, '#C9A6FF']]) {
      for (let k = 0; k < 3; k++) {
        const cr = m(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: c }), x + (k - 1) * 0.18, 0.25 + k * 0.05, z + (k % 2) * 0.1, false);
        cr.scale.set(0.6, 1.5 + k * 0.3, 0.6);
        cr.rotation.z = (k - 1) * 0.3;
        g.add(cr);
      }
    }
    // 이름판: 입구 오른쪽 (길에서 잘 보이게)
    const sign = signMesh('새벽 동굴', 2.0, { bg: '#FFFDF7', fg: '#4A3B78', border: '#8E7BC4', sub: '하나님의 전신갑주' });
    const post = new THREE.Group();
    post.add(box(0.12, 1.25, 0.12, toon('#8B5E3C'), 0, 0.62, 0));
    sign.position.set(0, 1.45, 0.07);
    post.add(sign);
    post.position.set(2.15, 0, 2.9);
    post.rotation.y = -0.25;
    g.add(post);
    this.spot('dungeon', '새벽 동굴', g, { x: C.x, z: C.z, rot: C.rot, door: C.door });
    this.addObstacleCircle(C.x, C.z, 3.0);
    const sp = (lx, lz) => { const c = Math.cos(C.rot), s = Math.sin(C.rot); return { x: C.x + lx * c + lz * s, z: C.z - lx * s + lz * c }; };
    { const q = sp(2.15, 2.9); this.addObstacleCircle(q.x, q.z, 0.15); }
    // 횃불 둘 (불꽃은 흔들린다)
    const flames = [];
    for (const sx of [-1, 1]) {
      const q = sp(sx * 1.75, 2.75);
      const t = new THREE.Group();
      t.add(cyl(0.06, 0.09, 1.6, toon('#6B4429'), 0, 0.8, 0, 6));
      t.add(cyl(0.17, 0.1, 0.18, toon('#4A3B2E'), 0, 1.65, 0, 8));
      t.position.set(q.x, 0, q.z);
      mergeStatic(t);
      this.scene.add(t);
      const fl = m(new THREE.ConeGeometry(0.14, 0.42, 8), new THREE.MeshBasicMaterial({ color: '#FF9A3C' }), q.x, 1.95, q.z, false);
      const core = m(new THREE.ConeGeometry(0.07, 0.24, 8), new THREE.MeshBasicMaterial({ color: '#FFF3B0' }), q.x, 1.88, q.z, false);
      this.scene.add(fl, core);
      flames.push({ fl, core, ph: sx * 1.7 });
      this.addObstacleCircle(q.x, q.z, 0.15);
    }
    this.tickers = this.tickers || [];
    this.tickers.push(() => {
      const t = this.time;
      for (const f of flames) { const k = 1 + Math.sin(t * 13 + f.ph) * 0.09 + Math.sin(t * 7.1 + f.ph * 2) * 0.06; f.fl.scale.set(1, k, 1); f.core.scale.set(1, 2 - k, 1); }
    });
  }

  buildNpcs() {
    const guide = new Avatar({
      skin: 2, eyes: 'smile', eyeColor: 1, brows: 'soft', nose: 'round', mouth: 'grin', cheek: 'pink',
      hair: 'short', hairColor: 2, outfit: 'overall', outfitColor: 4, bottomColor: 3, shoeColor: 5, hat: 'straw', hatColor: 4,
    });
    guide.root.position.set(2.2, 0, -3.6);
    guide.root.rotation.y = 0.2;
    this.scene.add(guide.root);
    guide.root.traverse((o) => { if (o.isMesh) o.userData.pick = null; });
    guide.root.userData.pick = { type: 'npc' };
    this.pickRoots.push(guide.root);
    this.guide = guide;
    this.addObstacleCircle(2.2, -3.6, 0.45);
    this.guideTag = this.makeLabel('숲지기 솔', 'kv-tag');
    // 마을 건의함 (숲지기 솔 옆): 앱에 바라는 것, 고칠 곳을 적어 넣는다
    const sb = new THREE.Group();
    sb.add(box(0.12, 1.15, 0.12, toon('#8B5E3C'), 0, 0.57, 0));
    sb.add(box(0.66, 0.52, 0.44, toon('#5DB760'), 0, 1.36, 0));
    const lid = prism(0.76, 0.26, 0.52, toon('#3F8F4A'));
    lid.position.y = 1.62;
    sb.add(lid);
    sb.add(box(0.36, 0.05, 0.03, toon('#2E2A2A'), 0, 1.5, 0.225));
    sb.add(box(0.2, 0.2, 0.03, toon('#FFE08A'), 0, 1.28, 0.225));
    const sg = signMesh('마을 건의함', 1.3, { bg: '#FFFDF7', fg: '#3F7A4A', border: '#5DB760', sub: '생각을 들려줘요' });
    sg.position.set(0, 2.25, 0);
    sb.add(sg);
    sb.position.set(3.6, 0, -4.9);
    sb.rotation.y = -0.5;
    sb.userData.pick = { type: 'building', id: 'suggest' };
    mergeStatic(sb);
    this.scene.add(sb);
    this.pickRoots.push(sb);
    this.addObstacleCircle(3.6, -4.9, 0.32);
    this.doors.push({ id: 'suggest', name: '마을 건의함', pos: new THREE.Vector3(3.6 + Math.sin(-0.5) * 0.95, 0, -4.9 + Math.cos(-0.5) * 0.95), group: sb });

  }

  setPlayer(data) {
    if (!this.player) {
      this.player = new Avatar(data);
      this.player.root.position.set(0, 0, 4.5); // 말씀 광장 남쪽 (2026-12 새 지도)
      this.player.root.rotation.y = 0;
      this.scene.add(this.player.root);
    } else {
      this.player.setData(data);
      this.drawMyTag(); // 직업이 바뀌면 이름표의 그림도
    }
  }

  // ---------- 함께 접속한 친구들 ----------
  // teacher: 선생님 주민이면 이름표 앞에 '선생님' 표시가 붙는다
  addRemote(id, data, name, teacher = false) {
    let r = this.remotes.get(id);
    if (r) { r.av.setData(data); r.name = name; r.tag.classList.toggle('kv-teacher', !!teacher); this.drawRemoteTag(r); return r; }
    const av = new Avatar(data);
    const start = new THREE.Vector3(0, 0, 11);
    av.root.position.copy(start);
    this.scene.add(av.root);
    r = { id, av, name, act: '', tag: this.makeLabel(name, 'kv-tag kv-friend' + (teacher ? ' kv-teacher' : '')), target: null, stuck: 0 };
    this.remotes.set(id, r);
    return r;
  }
  drawRemoteTag(r) { const jb = r.av && r.av.data && JOB_ICON[r.av.data.job]; r.tag.classList.toggle('kv-master', !!jb && r.av.data.jl === 2); r.tag.textContent = r.act ? `${r.act} ${r.name}` : r.swim ? `🏊 ${r.name}` : jb ? `${jb} ${r.name}` : r.name; } // 직업이 있으면 이름 앞에 직업 그림
  setRemoteActivity(id, icon, act = '', seat = -1) {
    const r = this.remotes.get(id);
    if (!r) return;
    r.act = icon || '';
    r.actName = act || '';
    r.actSeat = Number.isInteger(seat) ? seat : -1;
    this.drawRemoteTag(r);
    this.applyAct(r);
  }
  // 친구가 하는 일에 맞게 내 화면의 친구 모습을 꾸민다 (놀이기구, 벤치, 열매 먹기는 마을이, 나머지는 놀이 쪽에서)
  applyAct(r, hint) {
    const act = r.actName || '';
    const av = r.av;
    if (act !== 'eat' && av.held && av.held.obj.userData.isFruit) { av.drop(); if (av.pose && av.pose.eat) { av.pose = null; resetLimbs(av); } }
    if (act === 'bus') return; // 관광버스에 함께 탄 친구 (자리는 syncBus가 붙인다)
    if (this.park && RIDE_IDS.includes(act)) {
      if (r.pin && r.pin.kind === act && (act === 'bumper' || r.pin.seat === r.actSeat)) return;
      if (this.decorateRemote) this.decorateRemote(r, '');
      this.park.decorate(r, act, r.actSeat);
      return;
    }
    // 친구가 고른 영법 (자리 번호 3부터는 튜브와 그 모양)
    if (act === 'swim') { if (r.actSeat >= 3 && r.actSeat < 3 + TUBES.length) { av.stroke = 'tube'; av.tubeD = r.actSeat - 3; } else av.stroke = STROKES[r.actSeat] || 'free'; }
    if (act === 'bench') {
      if (r.pin && r.pin.kind === 'bench' && r.pin.seat === r.actSeat) return;
      if (this.decorateRemote) this.decorateRemote(r, '');
      this.pinBench(r, r.actSeat);
      return;
    }
    if (act !== 'dig' && av.held && av.held.obj.userData.isShovel) { const o = av.held.obj; av.drop(); disposeObj(o); if (av.pose === remoteDigPose) { av.pose = null; resetLimbs(av); } }
    if (act === 'dig') {
      if (this.decorateRemote) this.decorateRemote(r, '');
      if (!av.held || !av.held.obj.userData.isShovel) av.hold(makeShovel(), 1);
      av.pose = remoteDigPose;
      return;
    }
    if (act !== 'bug' && av.held && av.held.obj.userData.isNet) { const o = av.held.obj; av.drop(); disposeObj(o); if (av.pose && av.pose.net) { av.pose = null; resetLimbs(av); } }
    if (act === 'bug') {
      if (this.decorateRemote) this.decorateRemote(r, '');
      if (!av.held || !av.held.obj.userData.isNet) av.hold(makeNet(), 1);
      av.pose = netIdlePose;
      return;
    }
    if (act === 'eat') {
      if (this.decorateRemote) this.decorateRemote(r, '');
      if (!av.held || !av.held.obj.userData.isFruit) av.hold(handFruit(0), 1);
      if (!av.pose || !av.pose.eat) av.pose = remoteEatPose();
      return;
    }
    if (this.decorateRemote) this.decorateRemote(r, act, hint);
    else if (r.pin && r.pin.auto) this.unpinRemote(r.id);
  }
  pinRemote(id, pin) {
    const r = this.remotes.get(id);
    if (!r) return null;
    r.pin = pin;
    if (r.swim) { r.swim = false; if (r.av.pose === swimPose) r.av.pose = null; } // 헤엄치다 바로 놀이기구에 올라도 몸이 바로 서게
    if (r.av.ride && !(pin && pin.kind === 'race')) detachRide(r.av); // 놀이기구, 벤치에 앉으면 탈것에서 내린 모습 (경주는 경주가 탈것을 붙인다)
    if (pin && pin.pose !== undefined) { resetLimbs(r.av); r.av.pose = pin.pose; }
    return r.av;
  }
  unpinRemote(id) {
    const r = this.remotes.get(id);
    if (!r || !r.pin) return;
    const pin = r.pin;
    r.pin = null;
    if (pin.car) pin.car.removeFromParent();
    r.av.pose = null;
    r.av.drop();
    resetLimbs(r.av);
    r.av.root.rotation.set(0, r.av.root.rotation.y, 0);
    r.av.root.position.y = 0;
    this.resolve(r.av.root.position);
  }
  removeRemote(id) {
    const r = this.remotes.get(id);
    if (!r) return;
    this.setPet(id, null);
    if (r.pin && r.pin.car && r.pin.kind === 'sea') r.pin.car.removeFromParent(); // 친구 배
    r.av.root.removeFromParent(); // 마을이나 집 안
    
    r.av.dispose();
    r.tag.remove();
    if (r.bubble) r.bubble.el.remove();
    this.remotes.delete(id);
  }
  clearRemotes() { for (const id of [...this.remotes.keys()]) this.removeRemote(id); }
  remoteMove(id, p) {
    const r = this.remotes.get(id);
    if (!r) return;
    r.villageP = { x: p.tx != null ? p.tx : p.x, z: p.tz != null ? p.tz : p.z };
    r.umb = p.u === 1;
    r.veh = p.v || 0; // 탄 탈것 (없으면 0)
    r.vl = (r.veh && p.vl) || ''; // 탈것 모양 (종류, 색, 부품)
    this.setRemoteSkip(r, p);
    if (r.inHouse) return; // 내가 있는 집 안에 있는 친구 (마을 자리는 기억만 해 둔다)
    const pos = r.av.root.position;
    const d = Math.hypot(pos.x - p.x, pos.z - p.z);
    if (d > 2.5 || !r.seen) { pos.set(p.x, 0, p.z); r.seen = true; }
    r.target = (p.tx != null && Math.hypot(p.tx - pos.x, p.tz - pos.z) > 0.15) ? new THREE.Vector3(p.tx, 0, p.tz) : null;
    r.run = p.r === 1;
    if (!r.target && !r.pin) this.resolve(pos);
    r.stuck = 0;
  }
  remoteStop(id, p) {
    const r = this.remotes.get(id);
    if (!r) return;
    r.villageP = { x: p.x, z: p.z };
    r.umb = p.u === 1;
    r.veh = p.v || 0;
    r.vl = (r.veh && p.vl) || '';
    this.setRemoteSkip(r, p);
    if (r.inHouse) return;
    const pos = r.av.root.position;
    if (p.w === 1 && !r.pin) { pos.set(p.x, 0, p.z); this.resolve(pos); r.target = null; for (const f of this.petsOf(id)) f.placed = false; } // 구역 문을 지났다
    else if (Math.hypot(pos.x - p.x, pos.z - p.z) > 0.6) r.target = new THREE.Vector3(p.x, 0, p.z);
    else r.target = null;
    r.seen = true;
    // 놀이 중인 친구가 자리를 옮기면 그 자리(의자, 낚시터)에 다시 앉힌다
    if (r.actName) this.applyAct(r, { x: p.x, z: p.z });
  }
  remoteCelebrate(id) { const r = this.remotes.get(id); if (r) r.av.celebrate(); }
  // 숨바꼭질: 숨어 있는 사람은 화면에서 보이지 않는다 (몸, 이름표, 말풍선, 애완동물).
  // 같이 하는 친구는 놀이 소식(setHsHidden)으로, 같이 하지 않는 친구는 그 아이가 알린 하는 일('hsh')로 안다
  setHsHidden(id, on) { const r = this.remotes.get(id); if (r) r.hsHid = !!on; }
  hsHidden(r) { return !!(r && (r.hsHid || r.actName === 'hsh')); }
  // 같은 집 2층에 있는 친구: 내 화면에서 2층을 걷어 두었으면(1층 방 안) 친구와 동물도 감춘다
  upHidden(r) { const H = this.homeSpace; return !!(r && r.inHouse && r.hf === 1 && H && H.upG && !H.upG.visible); }
  // 내가 숨었을 때: 내 몸과 애완동물을 감춘다 (내 화면에서도 숨은 곳이 보이도록)
  setMeHidden(on) {
    this.hsMe = !!on;
    if (this.player) this.player.root.visible = !on;
    if (on && this.player && this.player.bubble) { this.player.bubble.el.remove(); this.player.bubble = null; }
  }
  remoteJump(id) {
    const r = this.remotes.get(id);
    if (!r || r.pin) return;
    r.av.jump();
    if (r.swim && this.pool) { const q = r.av.root.position; this.pool.splash(q.x, q.z); }
  }
  // 탈것 타기: n 1 자전거 칸, 2 오토바이 칸, 3 자동차 칸, 0 내리기. why: 내린 까닭 ('pool' 물에 들어감, 'busy' 다른 일, 'game' 놀이)
  // look: 모양 글자 (종류, 색, 부품. js/vehicles-data.js). 같은 칸에서 모양만 바꿔도 다시 붙인다
  // 마을을 다닐 때만 탄다 (집 안, 헤엄칠 때, 놀이 중에는 못 탄다). 친구들에게도 바로 알린다
  canRide() { return !!this.player && !this.aboard && this.mode === 'play' && !this.atHome && !this.swim && !this.sliding && !this.hsMe && !inPool(this.player.root.position.x, this.player.root.position.z); }
  setRide(n, why = '', look = '') {
    n = Number.isInteger(n) && ((n >= 1 && n <= 3) || (n === 5 && isMountId(look))) ? n : 0; // 5: 등에 타는 동물 (look은 동물 id)
    look = n ? look || '' : '';
    if (!this.player || ((this.ride || 0) === n && (this.rideLook || '') === look)) return (this.ride || 0) === n;
    if (n && !this.canRide()) return false;
    if (n) {
      if (this.sitting) this.standUp(true);
      if (this.eating) this.cancelEat();
      attachRide(this.player, n, look);
    } else { detachRide(this.player); resetLimbs(this.player); }
    this.ride = n;
    this.rideLook = look;
    if (this.on.onRide) this.on.onRide(n, why);
    if (this.net.moving) this.reportMove(this.net.tx, this.net.tz); else this.reportStop();
    return true;
  }
  // ---------- 관광버스 함께 타기 (2026-12-24, 목사님 결정) ----------
  // 관광버스를 운전하는 주민(운전하는 아이)의 버스에 마을 친구가 넷까지 함께 탄다. 타고 내리는 약속은 js/app.js가 주고받고,
  // 여기서는 함께 탄 사람을 버스 자리(버스 모형의 paxSeats)에 붙여 둔다. 버스가 주민 몸에 붙어 움직이므로 자리도 함께 간다.
  // 내 화면의 친구(r.busOn = { h: 운전하는 아이 id, 내 화면이면 'me', s: 자리 번호 })와 나(this.aboard)를 똑같이 다룬다.
  busOf(id) {
    const av = id === 'me' ? this.player : (this.remotes.get(id) || {}).av;
    const rd = av && av.ride;
    return rd && rd.n === 3 && rd.obj.userData.paxSeats ? rd.obj : null;
  }
  busAnchor(veh, s) {
    const u = veh.userData, seat = u.paxSeats && u.paxSeats[s];
    if (!seat) return null;
    if (!u.paxAnchors) u.paxAnchors = [];
    if (!u.paxAnchors[s]) { const a = new THREE.Group(); a.position.set(...seat.p); veh.add(a); u.paxAnchors[s] = a; }
    return u.paxAnchors[s];
  }
  // 친구가 누구 버스 몇째 자리에 탔는지 (h가 빈 글자면 내렸다)
  setRemoteBus(id, h, s) {
    const r = this.remotes.get(id);
    if (!r) return;
    r.busOn = h ? { h, s } : null;
    if (!h && r.pin && r.pin.kind === 'bus') this.unpinRemote(id);
  }
  // 운전하는 아이 기준: 내 버스에 탄 친구 id와 자리
  busRiders(host = 'me') {
    const out = [];
    for (const r of this.remotes.values()) if (r.busOn && r.busOn.h === host) out.push({ id: r.id, s: r.busOn.s });
    if (host !== 'me' && this.aboard && this.aboard.h === host) out.push({ id: 'me', s: this.aboard.s });
    return out;
  }
  // 친구 버스에 타기 (h: 운전하는 아이 id, s: 자리). 내 탈것에서는 내린다
  boardBus(h, s) {
    if (!this.player || this.mode !== 'play' || this.atHome) return false;
    if (this.ride) this.setRide(0, 'busy');
    if (this.sitting) this.standUp(true);
    if (this.eating) this.cancelEat();
    this.target = null;
    this.aboard = { h, s, miss: 0 };
    resetLimbs(this.player);
    this.player.pose = busSitPose;
    this.reportStop();
    return true;
  }
  // 버스에서 내리기: 앉은 쪽 버스 곁에 선다. why: 'me' 내가 내림, 'host' 운전하는 아이가 내려 줌, 'gone' 버스가 없어짐, 'busy' 다른 일
  leaveBus(why = 'me') {
    const ab = this.aboard;
    if (!ab) return;
    this.aboard = null;
    const pl = this.player, p = pl.root.position;
    if (pl.pose === busSitPose) { pl.pose = null; resetLimbs(pl); }
    // 놀이를 시작했거나 집에 들어갔으면 그쪽이 자리를 정하므로 건드리지 않는다
    if (why !== 'busy' && !this.atHome) {
      const veh = this.busOf(ab.h);
      if (veh) {
        const seat = veh.userData.paxSeats[ab.s];
        const out = new THREE.Vector3(seat && seat.p[0] < 0 ? -2.2 : 2.2, 0, seat ? seat.p[2] : 0);
        veh.localToWorld(out);
        p.set(out.x, 0, out.z);
      }
      const yaw = new THREE.Euler().setFromQuaternion(pl.root.quaternion, 'YXZ').y;
      pl.root.rotation.set(0, yaw, 0);
      p.y = this.floorY();
      this.resolve(p);
    }
    if (this.on.onBus) this.on.onBus(false, why);
    this.reportStop();
  }
  // 매번: 함께 탄 친구를 버스 자리에 붙이고, 버스마다 친구가 앉은 줄의 동물 자리를 비운다
  syncBus() {
    const used = new Map();
    const mark = (veh, s) => { if (!used.has(veh)) used.set(veh, new Set()); used.get(veh).add(s); };
    for (const r of this.remotes.values()) {
      const veh = r.busOn && !r.inHouse && !this.atHome ? this.busOf(r.busOn.h) : null;
      const a = veh && this.busAnchor(veh, r.busOn.s);
      if (a) {
        mark(veh, r.busOn.s);
        if (!(r.pin && r.pin.kind === 'bus' && r.pin.obj === a)) { if (r.pin) this.unpinRemote(r.id); this.pinRemote(r.id, { kind: 'bus', obj: a, pose: busSitPose }); }
      } else if (r.pin && r.pin.kind === 'bus') this.unpinRemote(r.id);
    }
    if (this.aboard) { const veh = this.busOf(this.aboard.h); if (veh) mark(veh, this.aboard.s); }
    const buses = [this.player, ...[...this.remotes.values()].map((r) => r.av)].map((av) => av && av.ride && av.ride.obj).filter((o) => o && o.userData.paxSeats);
    for (const veh of buses) {
      const u = veh.userData, on = used.get(veh) || new Set();
      const key = [...on].sort().join('.');
      if (u.paxKey === key) continue;
      u.paxKey = key;
      const blocked = new Set();
      for (const s of on) for (const b of (u.paxSeats[s] || {}).blocks || []) blocked.add(b);
      u.petSeats.forEach((ps, i) => { ps.paxOff = blocked.has(i); });
    }
  }
  // 점프 단추: 앉아 있거나 먹고 있으면 먼저 일어난다. 뛰었으면 true
  jump() {
    if (this.mode !== 'play' || !this.player || this.paused || this.sliding || this.climbing || this.ride) return false;
    if (this.netting) return false;
    if (this.sitting) { this.standUp(); return false; }
    if (this.eating) this.cancelEat();
    if (this.player.jumpT > 0.25) return false;
    this.player.jump();
    if (this.swim && this.pool) {
      const q = this.player.root.position;
      this.pool.splash(q.x, q.z);
      if (this.on.onSplash) this.on.onSplash();
    }
    if (this.on.onJump) this.on.onJump();
    return true;
  }
  say(id, text) {
    const holder = id === 'me' ? this.player : this.remotes.get(id);
    if (!holder) return;
    if (id === 'me' ? this.hsMe : this.hsHidden(holder)) return; // 숨바꼭질로 숨어 있으면 말풍선을 띄우지 않는다
    const av = id === 'me' ? this.player : holder.av;
    if (holder.bubble) holder.bubble.el.remove();
    const el = document.createElement('div');
    const inHouse = id !== 'me' && this.remotes.get(id) && this.remotes.get(id).inHouse;
    el.className = 'kv-bubble' + ([...text].length <= 2 ? ' emoji' : '') + (id === 'me' || inHouse ? ' home-ok' : '');
    el.textContent = text;
    el.style.display = 'none';
    this.labels.appendChild(el);
    holder.bubble = { el, life: Math.min(9, 3.8 + [...text].length * 0.14) };
    av.celebrate();
    // 앵무새를 데리고 다니면 주인 말을 따라 한다
    for (const f of this.petsOf(id)) f.echo(text);
  }
  // 내 머리 위 이름표
  setMyName(name, teacher = false) {
    if (!this.myTag) this.myTag = this.makeLabel(name || '', 'kv-tag kv-me home-ok');
    this.myName = name || '';
    this.drawMyTag();
    this.myTag.classList.toggle('kv-teacher', !!teacher);
  }
  drawMyTag() {
    if (!this.myTag) return;
    const jb = this.player && this.player.data && JOB_ICON[this.player.data.job];
    this.myTag.textContent = this.myName ? `${jb ? jb + ' ' : ''}${this.myName}` : '';
    this.myTag.classList.toggle('kv-master', !!jb && this.player.data.jl === 2); // 장인은 금빛 이름표
  }
  // 내 집 안에 있을 때 친구들에게는 마을 '내 집' 문 앞(이웃 마을에서 들어갔으면 그 집 앞)에 있는 것으로 보인다
  homeSpot() { return this.homeBack || this.homeDoor; }
  // u: 우산을 폈으면 1 (움직임 소식에 같이 실어 친구 화면에서도 우산이 보인다)
  // v: 탄 탈것 칸 번호 (1 자전거, 2 오토바이, 3 자동차, 4 빌린 자전거. 경주 중에도 친구들에게 탈것이 보이게), vl: 탈것 모양 글자
  playerPos() {
    const u = this.umbrellaOn ? 1 : 0;
    if (this.atHome && this.homeSpot()) return { x: this.homeSpot().x, z: this.homeSpot().z, u };
    const v = this.rideNow(), vl = v ? this.rideLookNow() : '', vx = this.rideSkipNow();
    return this.player ? { x: this.player.root.position.x, z: this.player.root.position.z, u, ...(v ? { v } : {}), ...(vl ? { vl } : {}), ...(vx ? { vx } : {}) } : null;
  }
  // 탈것에 태우지 않을 내 애완동물 (2026-12-21 건의함: 데리고 다니는 동물 가운데 탈것에 태울 동물 고르기).
  // 이 기기에 아이마다 남기고(js/app.js), 탄 동안에는 움직임 소식에 vx('dog.cat', pet_ 뺀 id)로 실어 친구 화면에서도 똑같이 앉는다
  setRideSkip(items) {
    this.rideSkip = new Set((items || []).filter((it) => typeof it === 'string'));
    if (this.player && this.rideNow() >= 1 && this.rideNow() <= 4 && this.net && !this.net.moving) this.reportStop();
  }
  rideSkipNow() {
    const v = this.rideNow();
    if (!(v >= 1 && v <= 4) || !this.rideSkip || !this.rideSkip.size) return '';
    return this.petsOf('me').map((f) => f.item).filter((it) => this.rideSkip.has(it)).sort().map((it) => it.slice(4)).join('.');
  }
  setRemoteSkip(r, p) {
    const vx = (r.veh >= 1 && r.veh <= 4 && p.vx) || '';
    if (vx === (r.vx || '')) return;
    r.vx = vx;
    r.vxSet = vx ? new Set(vx.split('.').map((k) => 'pet_' + k)) : null;
  }
  rideNow() { return this.atHome ? 0 : this.ride || (this.player && this.player.ride ? this.player.ride.n : 0); }
  rideLookNow() { return this.atHome ? '' : this.ride ? this.rideLook || '' : this.player && this.player.ride ? this.player.ride.code || '' : ''; }
  setUmbrella(on) { this.umbrellaOn = !!on; }

  // 내 움직임을 친구들에게 알리기
  reportMove(tx, tz) {
    if (!this.on.onLocalMove || !this.player) return;
    if (this.atHome) { this.houseMove(tx, tz); return; }
    const p = this.player.root.position;
    const run = this.isRunning();
    const msg = { x: +p.x.toFixed(2), z: +p.z.toFixed(2), tx: +tx.toFixed(2), tz: +tz.toFixed(2) };
    if (run) msg.r = 1;
    const v = this.rideNow(), vl = v ? this.rideLookNow() : '', vx = this.rideSkipNow();
    if (v) msg.v = v;
    if (vl) msg.vl = vl;
    if (vx) msg.vx = vx;
    this.on.onLocalMove(msg);
    this.net = { moving: true, sent: this.time, tx, tz, run, v, vl, vx };
  }
  isRunning() { return !this.hungry && !!(this.running || this.shiftRun || (this.stick && this.stick.run)); } // 배고프면 달리지 못한다 (2026-12-08)
  setHungry(on) { this.hungry = !!on; }
  setFuelOut(on) { this.fuelOut = !!on; } // 기름이 떨어지면 오토바이와 자동차가 걷는 빠르기로 간다 (2026-12-25)
  setRunning(on) { this.running = !!on; }
  // jump: 구역 문으로 옮겨 왔다. 친구 화면에서도 미끄러지지 않고 바로 옮겨 선다
  reportStop(jump) {
    if (!this.on.onLocalStop || !this.player) return;
    const p = this.atHome && this.homeSpot() ? this.homeSpot() : this.player.root.position;
    const v = this.rideNow(), vl = v ? this.rideLookNow() : '', vx = this.rideSkipNow();
    this.on.onLocalStop({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), ...(v ? { v } : {}), ...(vl ? { vl } : {}), ...(vx ? { vx } : {}), ...(jump ? { w: 1 } : {}) });
    this.net = { moving: false, sent: this.time };
    if (this.atHome) this.sendHouse();
  }

  // ---------- 친구 집에 놀러 가기 ----------
  // house: 지금 있는 집의 주인 id (내 집이면 내 id). 같은 집에 있는 친구만 집 안에 보이고,
  // 다른 친구들에게는 마을 '내 집' 문 앞에 있는 것으로 보인다. 집 안 자리는 집 기준 좌표로 주고받는다.
  houseCompany() {
    if (!this.atHome || !this.house) return false;
    for (const r of this.remotes.values()) if (r.house === this.house) return true;
    return false;
  }
  houseMove(tx, tz) {
    this.net = { moving: true, sent: this.time, tx, tz };
    if (!this.on.onHouseMove || !this.houseCompany()) return;
    const H = this.homeSpace, p = H.toLocal(this.player.root.position), t = H.toLocal({ x: tx, z: tz });
    this.on.onHouseMove({ h: this.house, x: +p.x.toFixed(2), z: +p.z.toFixed(2), tx: +t.x.toFixed(2), tz: +t.z.toFixed(2), ...(this.homeFloor === 1 ? { f: 1 } : {}) });
  }
  // 지금 자리(서 있거나 앉은 곳)를 같은 집 친구들에게. extra.a: 막 들어옴, extra.u: 집을 새로 꾸몄음
  sendHouse(extra = {}) {
    if (!this.atHome || !this.house || !this.on.onHouseMove || !this.player) return;
    if (!extra.a && !extra.u && !this.houseCompany()) return;
    const H = this.homeSpace, pr = this.player.root, p = H.toLocal(pr.position);
    const m = { h: this.house, x: +p.x.toFixed(2), z: +p.z.toFixed(2), ...(this.homeFloor === 1 ? { f: 1 } : {}), ...H.lightState(), ...extra }; // 방 불 상태도 함께 (lo, lp, lv)
    if (this.sitting && this.sitting.home) {
      m.y = +pr.position.y.toFixed(2); m.ro = +pr.rotation.y.toFixed(2); if (this.sitting.lie) m.l = 1;
      if (this.sitting.swing) { // 그네: 앉은 자리 대신 그네 가운데와 흔들리는 크기를 알린다
        const rd = H.ride(this.sitting.swing.id), e = H.entry(this.sitting.swing.id);
        if (e) { const c = centerOf(e); m.x = +c.x.toFixed(2); m.z = +c.z.toFixed(2); }
        m.ro = +this.sitting.swing.yaw.toFixed(2);
        m.w = rd ? Math.round(rd.want * 20) / 20 : 0.3;
      }
    }
    this.on.onHouseMove(m);
  }
  inMyHouse(r) { return !!(this.atHome && this.house && r.house === this.house && this.homeSpace); }
  // 친구가 어느 집에 들어가고 나갔는지, 집 안 어디에 있는지 (p: 'hm' 메시지)
  remoteHouse(id, p) {
    const r = this.remotes.get(id);
    if (!r) return null;
    const was = r.house || null;
    r.house = p.h || null;
    r.houseP = r.house ? p : null;
    const f0 = r.hf || 0;
    r.hf = r.house && p.f === 1 ? 1 : 0; // 친구가 있는 층 (2층 집)
    if (r.inHouse && f0 !== r.hf && this.inMyHouse(r) && Number.isFinite(p.x)) { // 계단을 오르내렸으면 그 층 자리로 바로
      const at = this.homeSpace.toWorld(p.x, p.z);
      r.av.root.position.set(at.x, r.hf ? UP_Y : 0, at.z);
      r.target = null;
      r.via = [];
    }
    this.syncHouse(r);
    if (this.inMyHouse(r) && Number.isFinite(p.lv)) this.homeSpace.mergeLights(p); // 친구가 켜고 끈 방 불
    // 내가 있는 집에 친구가 막 들어오면 내 자리를 알려 준다
    if (p.a && r.house && this.inMyHouse(r) && was !== r.house) this.sendHouse();
    return { was, now: r.house };
  }
  // 친구를 알맞은 장면(내가 있는 집 안, 또는 마을)에 둔다
  syncHouse(r) {
    const H = this.homeSpace, av = r.av;
    const pets = this.petsOf(r.id);
    if (this.inMyHouse(r)) {
      const q = r.houseP;
      const at = H.toWorld(q.x, q.z);
      if (!r.inHouse) {
        r.inHouse = true;
        if (r.pin && r.pin.auto) this.unpinRemote(r.id);
        H.scene.add(av.root);
        av.root.position.copy(at);
        r.target = null;
        r.via = [];
        r.tag.classList.add('home-ok');
        for (const pet of pets) { H.scene.add(pet.root); pet.placed = false; }
      }
      // 미끄럼틀을 탄 친구 (다 탈 때까지는 다른 자리 소식을 미뤄 둔다)
      if (q.sl && !r.sliding) {
        const sid = H.slideNear(q.x, q.z), path = sid && H.slidePath(sid);
        if (path) {
          if (r.pin) this.unpinRemote(r.id);
          r.target = null; r.via = [];
          r.sliding = { id: sid, t: 0, path };
          q.sl = 0; // 한 번만 탄다 (다 타고 나서 이 소식을 다시 보지 않게)
          // 다 타면 내려선 자리에 있다 (그사이 새 소식이 없어도 타기 전 자리로 돌아가지 않게)
          const ex = H.toLocal(path.exit);
          q.x = ex.x; q.z = ex.z; q.tx = q.tz = null;
          return;
        }
      }
      if (r.sliding) return;
      // 그네를 탄 친구: 내 화면의 그 그네 발판에 붙여 함께 흔든다
      const sw = q.w != null && q.y != null ? H.swingNear(q.x, q.z) : null;
      if (r.swingId && r.swingId !== sw) { H.ride(r.swingId, null); r.swingId = null; }
      if (sw && H.rider(sw)) {
        H.ride(sw, q.w);
        r.swingId = sw;
        this.pinRemote(r.id, { kind: 'hrest', obj: H.rider(sw), pose: benchPose, auto: false });
        return;
      }
      if (q.y != null) {
        this.pinRemote(r.id, { kind: 'hrest', x: at.x, y: q.y, z: at.z, rot: q.ro, pose: q.l ? bedPose : benchPose, auto: false });
        return;
      }
      if (r.pin && r.pin.kind === 'hrest') this.unpinRemote(r.id);
      if (av.root.position.distanceTo(at) > 2.5) av.root.position.copy(at);
      r.target = q.tx != null ? H.toWorld(q.tx, q.tz) : av.root.position.distanceTo(at) > 0.3 ? at : null;
      r.stuck = 0;
      return;
    }
    if (r.swingId) { if (H) H.ride(r.swingId, null); r.swingId = null; }
    if (!r.inHouse) return;
    r.inHouse = false;
    if (r.pin && r.pin.kind === 'hrest') this.unpinRemote(r.id);
    this.scene.add(av.root);
    const v0 = r.villageP || this.homeDoor || { x: 0, z: -17.8 };
    av.root.position.set(v0.x, 0, v0.z);
    r.target = null;
    r.via = [];
    r.tag.classList.remove('home-ok');
    for (const pet of pets) { this.scene.add(pet.root); pet.placed = false; }
  }
  syncAllHouses() { for (const r of this.remotes.values()) this.syncHouse(r); }

  updateRemotes(dt) {
    this.syncBus();
    for (const r of this.remotes.values()) {
      const pos = r.av.root.position;
      let moving = false;
      if (r.pin && r.pin.kind === 'bus') {
        // 관광버스에 탄 친구: 운전하는 친구가 먼저 움직인 뒤에 붙도록 아래(busFollow)에서 자리를 맞춘다
      } else if (r.sliding) {
        // 같은 집 친구가 미끄럼틀을 탄다: 내 화면의 그 미끄럼틀에서 똑같이 오르고 미끄러진다
        if (this.slideStep(r.sliding, r.av, dt)) { r.sliding = null; this.syncHouse(r); }
      } else if (r.pin && r.pin.obj) {
        // 놀이기구에 탄 친구: 그 자리(곤돌라, 배, 말)를 따라 움직인다
        r.pin.obj.getWorldPosition(pos);
        r.pin.obj.getWorldQuaternion(r.av.root.quaternion);
      } else if (r.pin && r.pin.free) {
        // 범퍼카: 친구가 보낸 자리로 미끄러지듯 따라간다
        if (r.target) {
          const dx = r.target.x - pos.x, dz = r.target.z - pos.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.08) r.target = null; else {
            const step = Math.min(d, Math.max(3.2, d * 2.5) * dt);
            pos.x += (dx / d) * step;
            pos.z += (dz / d) * step;
            r.av.root.rotation.y = turn(r.av.root.rotation.y, Math.atan2(dx, dz), dt * 8);
          }
        }
        if (this.park) this.park.clampArena(pos);
        pos.y = r.pin.y;
      } else if (r.pin) {
        // 놀이 중인 친구는 내 화면에서 정해진 자리(맞은편 의자, 벤치 등)에 둔다
        pos.set(r.pin.x, r.pin.y || 0, r.pin.z);
        r.av.root.rotation.y = r.pin.rot;
      } else if (r.target) {
        if (r.viaFor !== r.target) { r.viaFor = r.target; r.via = this.planRoute(pos, r.target); }
        while (r.via.length && Math.hypot(r.via[0].x - pos.x, r.via[0].z - pos.z) < 0.6) r.via.shift();
        const goal = r.via.length ? r.via[0] : r.target;
        const dx = goal.x - pos.x, dz = goal.z - pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.2 && !r.via.length) r.target = null; else {
          const before = pos.clone();
          const sp = inPool(pos.x, pos.z) ? (r.run ? 4.6 : 3.2) : r.veh ? vehSpeed(r.veh) : (r.run ? RUN_SPEED : WALK_SPEED);
          const step = Math.min(d, sp * dt);
          pos.x += (dx / d) * step;
          pos.z += (dz / d) * step;
          this.resolve(pos);
          const y0 = r.av.root.rotation.y;
          r.av.root.rotation.y = turn(y0, Math.atan2(dx, dz), dt * (r.veh ? 7 : 12));
          const moved = before.distanceTo(pos);
          moving = moved > step * 0.25;
          if (r.av.ride) spinRide(r.av, moved, Math.max(-1, Math.min(1, wrapAng(r.av.root.rotation.y - y0) / Math.max(dt, 1e-3) / 3)), dt);
          r.stuck = moving ? 0 : r.stuck + dt;
          if (r.stuck > 0.6) r.target = null;
        }
      }
      if (!r.pin && !r.sliding) this.swimTick(r.av, pos, moving, dt, r);
      // 친구가 탄 탈것 (놀이 중이거나 헤엄치거나 집 안이면 내린 모습)
      if (!r.pin && !r.sliding) {
        const want = r.veh && !r.swim && !r.inHouse && !this.atHome ? r.veh : 0, wl = want ? r.vl || '' : '';
        if ((r.av.ride ? r.av.ride.n : 0) !== want || (want && r.av.ride.code !== wl)) { if (want) attachRide(r.av, want, wl); else { detachRide(r.av); resetLimbs(r.av); } }
        if (r.av.ride && !moving) spinRide(r.av, 0, 0, dt); // 서 있으면 동물 다리가 모인다
      }
      r.av.setUmbrella(!!r.umb && !r.inHouse && !this.atHome); // 친구가 우산을 폈다 (mv·st 소식의 u)
      r.av.update(dt, moving && !r.av.ride, r.run && moving ? 2.0 : 1.2);
      if (r.care) {
        // 애완동물 돌보기 자세 (걸어가면 그만, 안고 있던 동물은 내려온다)
        r.care.t += dt;
        if (r.care.t >= r.care.dur || moving) {
          const what = r.care.what, f = r.care.pet;
          r.care = null;
          resetLimbs(r.av);
          if (moving && what === 'hug' && f && f.care && f.care.what === 'hug') f.endCare();
        } else (r.care.what === 'hug' ? hugPose : feedPose(r.care))(r.av);
      }
      const hid = this.hsHidden(r) || this.upHidden(r);
      if (r.av.root.visible === hid) r.av.root.visible = !hid;
      if (hid) {
        r.tag.style.display = 'none';
        if (r.bubble) { r.bubble.el.remove(); r.bubble = null; }
        continue;
      }
      if (r.pin && r.pin.kind === 'bus') continue; // 관광버스에 탄 친구는 busFollow가 단다
      const tp = this.tagAt(r.av);
      this.placeLabel(r.tag, tp, 2.45);
      if (r.bubble) this.tickBubble(r, tp, 3.05, dt);
    }
    if (this.player && this.player.bubble) this.tickBubble(this.player, this.tagAt(this.player), 3.05, dt);
  }
  // 이름표와 말풍선을 달 자리: 탈것을 탔으면 실제로 앉은 자리 위 (관광버스 운전석은 버스 앞쪽이라 발 자리와 1m쯤 떨어진다, 2026-12-24)
  tagAt(av) {
    if (!av.ride && av.pose !== busSitPose) return av.root.position;
    const v = this.tagV || (this.tagV = new THREE.Vector3());
    av.body.getWorldPosition(v);
    v.y = av.root.position.y + (av.ride ? av.ride.obj.userData.lift || 0 : BUS_LIFT);
    return v;
  }
  // 관광버스에 탄 친구를 버스 자리에 맞춘다 (모든 친구와 내가 움직인 뒤에 한 번 더. 이름표도 다시 단다)
  busFollow(dt) {
    for (const r of this.remotes.values()) {
      if (!(r.pin && r.pin.kind === 'bus')) continue;
      r.pin.obj.getWorldPosition(r.av.root.position);
      r.pin.obj.getWorldQuaternion(r.av.root.quaternion);
      if (this.hsHidden(r) || this.upHidden(r)) continue;
      const tp = this.tagAt(r.av);
      this.placeLabel(r.tag, tp, 2.45);
      if (r.bubble) this.tickBubble(r, tp, 3.05, dt);
    }
  }
  tickBubble(owner, pos, y, dt) {
    const b = owner.bubble;
    b.life -= dt;
    if (b.life <= 0) { b.el.remove(); owner.bubble = null; return; }
    b.el.style.opacity = String(Math.min(1, b.life / 0.5));
    this.placeLabel(b.el, pos, y);
  }

  // ---------- 라벨 (HTML) ----------
  makeLabel(text, cls) {
    const el = document.createElement('div');
    el.className = cls;
    el.textContent = text;
    el.style.display = 'none';
    this.labels.appendChild(el);
    return el;
  }
  placeLabel(el, pos, yOff) {
    const v = pos.clone();
    v.y += yOff - bendDrop(v.x, v.z);
    v.project(this.camera);
    if (v.z > 1) { el.style.display = 'none'; return; }
    el.style.display = '';
    const x = (v.x * 0.5 + 0.5) * this.w;
    const y = (-v.y * 0.5 + 0.5) * this.h;
    el._lx = x; el._ly = y;
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }

  // ---------- 입력 ----------
  bindInput() {
    const el = this.canvas;
    // 손가락마다 하는 일이 정해져 있어서, 한 손으로 걸으면서 다른 손으로 둘러볼 수 있다 (2026-12-25, 목사님과 건의함 161~163번)
    //   손잡이(#stick)를 누른 손가락: 걷는다. 화면(캔버스)이 아니라 손잡이가 직접 받는다
    //   화면을 누른 손가락: 밀면 둘러보고(하나든 둘이든, 둘을 비틀어도), 짧게 누르면 그곳으로 가거나 고른다
    // 두 손가락을 벌리거나 오므려 크게 보는 것은 놀이 안에서만 된다. 마을과 집에서는 돌리다가 자꾸 커져서 뺐고, 대신 '가까이', '멀리' 단추를 쓴다
    const pointers = new Map();
    let pair = null, axis = '', pull = { x: 0, y: 0 };
    const looks = () => [...pointers.values()];
    const gameOwnsDrag = () => this.mode === 'game' && this.game && this.game.ownsDrag && this.game.ownsDrag();
    const toGame = (type, e) => { if (this.mode === 'game' && this.game && this.game.onPointer) this.game.onPointer(type, e.clientX, e.clientY, e); };
    // 밀어서 둘러보기. 밖에서는 처음 민 쪽(옆이나 위아래)만 따라서, 옆으로 돌리다가 보는 높이가 바뀌지 않는다
    const lookBy = (dx, dy, turn = 0) => {
      if (this.isMapView()) return; // 지도 보기는 늘 북쪽이 위
      this.rotating = true;
      if (!this.roaming()) { this.spin(-dx * 0.0085 - turn); this.addElev(dy * 0.006); return; }
      pull.x += Math.abs(dx) + Math.abs(turn) * 120; pull.y += Math.abs(dy);
      if (!axis && pull.x + pull.y > 10) axis = pull.y > pull.x * 1.5 ? 'y' : 'x';
      if (axis === 'y') this.addElev(dy * 0.0025); else if (axis === 'x') this.spin(-dx * 0.0085 - turn);
    };
    const knob = document.getElementById('stick');
    let hand = null; // 손잡이를 잡은 손가락
    if (knob) {
      knob.style.pointerEvents = 'auto'; knob.style.touchAction = 'none'; // 옛 index.html과 섞여 받아도 손잡이가 눌리게 여기서 정한다
      const free = (e) => { if (e.pointerId === hand) { hand = null; this.endStick(); } };
      knob.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.endStick();
        const r = knob.getBoundingClientRect();
        this.startStick(r.left + r.width / 2, r.top + r.height / 2);
        if (!this.stick) return;
        hand = e.pointerId;
        try { knob.setPointerCapture(hand); } catch (err) { /* 그대로 */ }
        this.moveStick(e.clientX, e.clientY);
      });
      knob.addEventListener('pointermove', (e) => { if (e.pointerId === hand) this.moveStick(e.clientX, e.clientY); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) knob.addEventListener(t, free);
      knob.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    el.addEventListener('pointerdown', (e) => {
      toGame('down', e);
      if (this.mode === 'game') el.setPointerCapture(e.pointerId);
      const q = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: e.button > 0 };
      pointers.set(e.pointerId, q);
      const L = looks();
      pair = null;
      if (L.length === 2) { const [a, b] = L, v = this.viewNow(); pair = { d: Math.hypot(a.x - b.x, a.y - b.y), z: v ? v.zoom : 1, a: Math.atan2(b.y - a.y, b.x - a.x) }; a.moved = b.moved = true; }
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault()); // 오른쪽 단추로 끌어도 둘러본다
    el.addEventListener('pointermove', (e) => {
      const q = pointers.get(e.pointerId);
      if (!q) return;
      toGame('move', e);
      if (!q.moved) { // 조금 떨린 것은 누른 것으로 본다
        if (Math.hypot(e.clientX - q.x0, e.clientY - q.y0) <= 12 || gameOwnsDrag()) return;
        q.moved = true; q.x = e.clientX; q.y = e.clientY;
        return;
      }
      const dx = e.clientX - q.x, dy = e.clientY - q.y;
      q.x = e.clientX; q.y = e.clientY;
      const L = looks(), v = this.viewNow();
      if (!v || L.length > 2) return;
      if (L.length === 1) { if (!gameOwnsDrag()) lookBy(dx, dy); return; }
      if (!pair) return;
      const [a, b] = L, ang = Math.atan2(b.y - a.y, b.x - a.x), da = wrapAng(ang - pair.a);
      pair.a = ang;
      if (this.mode === 'game') { this.setZoom(pair.z * (pair.d / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)))); this.rotating = true; this.spin(-da); } else lookBy(dx / 2, dy / 2, da);
    });
    const up = (e) => {
      toGame('up', e);
      const q = pointers.get(e.pointerId);
      if (!pointers.delete(e.pointerId)) return;
      pair = null;
      if (!looks().length) { this.rotating = false; axis = ''; pull = { x: 0, y: 0 }; this.tiltPull = 0; }
      if (e.type === 'pointerup' && !q.moved && !this.stick && performance.now() - q.t < 600) this.tap(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const v = this.viewNow();
      if (v) this.setZoom(v.zoom * (e.deltaY > 0 ? 1.08 : 0.93));
    }, { passive: false });
    const map = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      // Z, X: 밖에서 옆으로 돌리기 / Q, E: 집과 놀이에서 돌리기 / R, F: 위아래 / +, -: 가까이·멀리
      const v = this.viewNow();
      if (v && !this.paused) {
        if (this.roaming()) { // 밖에서는 시점 단추처럼 한 칸씩 (Q는 오늘 미션 단추가 쓴다)
          if (e.code === 'KeyZ' && !e.repeat) this.turnView(-1);
          if (e.code === 'KeyX' && !e.repeat) this.turnView(1);
        } else {
          if (e.code === 'KeyQ') { v.yaw += 0.12; this.viewChanged(); }
          if (e.code === 'KeyE') { v.yaw -= 0.12; this.viewChanged(); }
        }
        if (e.code === 'KeyR') this.addElev(0.08);
        if (e.code === 'KeyF') this.addElev(-0.08);
        if (e.code === 'Equal' || e.code === 'NumpadAdd') this.setZoom(v.zoom * 0.9);
        if (e.code === 'Minus' || e.code === 'NumpadSubtract') this.setZoom(v.zoom * 1.1);
        if (e.code === 'KeyM') this.toggleMap();
      }
      if (this.mode !== 'play' || this.paused) return;
      if (map[e.code]) { this.keys.add(map[e.code]); this.target = null; e.preventDefault(); }
      if ((e.code === 'Enter' || e.code === 'Space') && this.nearDoor) { e.preventDefault(); this.enter(this.nearDoor.id); }
      else if (e.code === 'Space' && this.mode === 'play' && !e.repeat) { e.preventDefault(); this.jump(); }
    });
    window.addEventListener('keyup', (e) => { if (map[e.code]) this.keys.delete(map[e.code]); if (e.key === 'Shift') this.shiftRun = false; });
    window.addEventListener('blur', () => { this.endStick(); this.keys.clear(); this.shiftRun = false; });
    // Shift를 누르고 있으면 달린다
    window.addEventListener('keydown', (e) => { if (e.key === 'Shift') this.shiftRun = true; });
  }

  // ---------- 걷기 손잡이 ----------
  // 손가락 기기의 왼쪽 아래에 붙박이로 있다. 누른 채 민 쪽으로 걷는다. 조금 밀면 천천히, 테두리 밖까지 밀면 달린다. 멀리 밀어도 손잡이는 따라오지 않는다.
  // 12월 24일에는 화면 아무 데나 끌면 그 자리에 손잡이가 생겼는데, 둘러보기가 두 손가락으로 밀려나 불편해서 12월 25일에 고정했다
  stickOk() { return this.mode === 'play' && !this.paused && !!this.player && !document.body.classList.contains('home-editing') && !document.body.classList.contains('home-looking') && !(this.mapT > 0.05); }
  startStick(x, y) {
    if (!this.stickOk()) return;
    this.stick = { x0: x, y0: y, x: 0, y: 0, m: 0, run: false };
    this.target = null;
    if (this.on.onStick) this.on.onStick('start', x, y);
  }
  moveStick(x, y) {
    const st = this.stick;
    if (!st) return;
    if (!this.stickOk()) { this.endStick(); return; }
    const dx = x - st.x0, dy = y - st.y0, d = Math.hypot(dx, dy) || 1, R = STICK_R;
    st.m = d < 9 ? 0 : Math.min(1, 0.35 + (0.65 * (d - 9)) / (R - 9));
    st.x = dx / d; st.y = dy / d;
    st.run = d > R * 1.45;
    if (st.m > 0) { this.keys.add('stick'); this.target = null; } else this.keys.delete('stick');
    if (this.on.onStick) this.on.onStick('move', st.x0, st.y0, st.x * Math.min(d, R), st.y * Math.min(d, R), st.run && !this.hungry);
  }
  endStick() {
    if (!this.stick) return;
    this.stick = null;
    this.keys.delete('stick');
    if (this.on.onStick) this.on.onStick('end');
  }

  // ---------- 시점 ----------
  viewNow() { return this.mode === 'play' ? this.view.play : this.mode === 'game' ? this.view.game : null; }
  // 지도 보기: 줌이 MAP_FROM을 넘으면 점점 섬 전체를 내려다보고, MAP_ZOOM에서 섬 넷이 다 들어온다
  canMap() { return this.atHome ? false : this.mode === 'play' || (this.mode === 'game' && !!(this.game && this.game.cam && this.game.cam.map)); }
  setZoom(z) {
    const v = this.viewNow();
    if (!v) return;
    const hi = this.canMap() ? MAP_ZOOM : this.mode === 'game' ? 2.4 : 1.6;
    v.zoom = THREE.MathUtils.clamp(z, this.mode === 'game' ? 0.45 : 0.35, hi);
    this.viewChanged();
  }
  // '가까이', '멀리' 단추. 마을에서 '멀리'는 걸을 수 있는 데까지만 가고(그 너머는 지도 보기라 손잡이가 사라진다), 지도 보기에서 '가까이'를 누르면 걷던 화면으로 돌아온다
  zoomStep(dir) {
    const v = this.viewNow();
    if (!v) return;
    if (this.mode !== 'play') { this.setZoom(v.zoom * (dir > 0 ? 1.25 : 0.8)); return; }
    this.setZoom(this.isMapView() ? (dir > 0 ? MAP_ZOOM : 1) : Math.min(mapFrom(this.mode), v.zoom * (dir > 0 ? 1.25 : 0.8)));
  }
  // 섬 전체 보기 ↔ 처음 시점
  toggleMap() {
    const v = this.viewNow();
    if (!v || !this.canMap()) return;
    if (v.zoom >= MAP_ZOOM - 0.05) { v.zoom = 1; v.elev = 0; } else v.zoom = MAP_ZOOM;
    this.viewChanged();
  }
  isMapView() { const v = this.viewNow(); return !!v && this.canMap() && v.zoom > mapFrom(this.mode) + 0.2; }
  // 섬 넷이 화면에 다 들어오는 거리 (화면 비율, 돌린 방향, 높이각에 따라)
  // 화면 가장자리 단추들이 가리는 너비 (px). 지도 보기는 그 안쪽 칸에 섬 넷을 맞춘다
  setSafe(s) { this.safe = s; }
  safeRect() {
    const el = this.renderer.domElement;
    const W = el.clientWidth || 1, H = el.clientHeight || 1;
    const s = this.safe || { top: 0, bottom: 0, left: 0, right: 0 };
    const top = Math.min(s.top, H * 0.3), bottom = Math.min(s.bottom, H * 0.3), left = Math.min(s.left, W * 0.3), right = Math.min(s.right, W * 0.3);
    return { W, H, top, bottom, left, right, w: W - left - right, h: H - top - bottom };
  }
  // 마을 전체 보기가 담을 곳: 문으로만 가는 섬에 있으면 그 섬만 (2026-12-25)
  mapArea() {
    const p = this.player && !this.atHome ? this.player.root.position : null, o = p && p.z < -200 ? OUT_ISLES.find((q) => q.id === regionOf(p.x, p.z)) : null;
    return o ? { x: o.x, z: o.z - 1, half: { w: o.r + 6, h: o.r + 8 } } : { x: MAP_CENTER.x, z: MAP_CENTER.z, half: WORLD_HALF };
  }
  mapFit(yaw, el) {
    const r = this.safeRect();
    const tv0 = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 0.95;
    const tv = tv0 * (r.h / r.H);
    const th = tv0 * this.camera.aspect * (r.w / r.W);
    const c = Math.abs(Math.cos(yaw)), sn = Math.abs(Math.sin(yaw));
    const HF = this.mapArea().half;
    const hw = HF.w * c + HF.h * sn; // 화면 가로 방향 반 너비
    const hh = HF.w * sn + HF.h * c; // 화면 안쪽 방향 반 길이
    return Math.max(hh * (Math.sin(el) / tv + Math.cos(el)), hw / th + hh * Math.cos(el));
  }
  // 위아래 각도: 실제 높이각이 8도~84도 안에 있도록 더한다
  addElev(d) {
    const v = this.viewNow();
    if (!v) return;
    const base = this.baseElev == null ? 0.7 : this.baseElev;
    if (this.roaming()) { // 밖에서는 한 단계씩
      this.tiltPull = (this.tiltPull || 0) + d;
      if (Math.abs(this.tiltPull) > 0.15) { this.setTilt((this.tilt == null ? 1 : this.tilt) + Math.sign(this.tiltPull)); this.tiltPull = 0; }
      return;
    }
    v.elev = THREE.MathUtils.clamp(v.elev + d, 0.14 - base, 1.47 - base);
    this.viewChanged();
  }
  // ---------- 밖에서 보는 시점 (2026-12-24) ----------
  // 동물 마을 게임처럼 밖에서는 남쪽에서 북쪽을 보고, 위아래는 세 단계로 고른다 (TILTS).
  // 옆으로는 화면을 밀어서 마음대로 돌린다(자판 Z·X는 45도씩). 돌린 방향(turnBase)은 걸어도, 문을 지나도 그대로고 '처음 시점'으로 되돌린다 (2026-12-25)
  roaming() { return this.mode === 'play' && !this.atHome; }
  // 화면을 밀어서 돌린다
  spin(d) {
    const v = this.viewNow();
    if (!v || !d) return;
    v.yaw += d;
    if (this.roaming()) { v.yaw = this.turnBase = wrapAng(v.yaw); this.turnGoal = null; }
    this.viewChanged();
  }
  // 걸으면 화면이 주민이 가는 쪽으로 부드럽게 따라 돈다 (2026-12-25, 목사님 생각). 옆으로 갈수록 빨리 돌고, 앞으로 갈 때와 화면 쪽으로 걸어 나올 때는 거의 돌지 않는다.
  // 손으로 둘러보는 동안과 그 뒤 2초는 따라 돌지 않는다. 조금 걷다 마는 것에는 움직이지 않게 천천히 시작한다
  followTick(dt, moving, head) {
    this.followHold = this.rotating ? 2 : Math.max(0, (this.followHold || 0) - dt);
    const on = moving && this.roaming() && !this.followHold && this.turnGoal == null && !(this.mapT > 0.05) && !CALM.matches;
    this.followK = on ? Math.min(1, (this.followK || 0) + dt * 1.2) : 0;
    if (!on) return;
    const v = this.view.play, d = wrapAng(head - v.yaw - Math.PI), was = this.isDefaultView();
    if (Math.abs(d) < 0.05) return;
    v.yaw = this.turnBase = wrapAng(v.yaw + Math.sin(d) * dt * this.followK * (this.ride ? 1.3 : this.keys.size ? 0.6 : 1.1)); // 손잡이를 옆으로만 밀면 빙 돌게 되므로 천천히, 누른 곳으로 걸어갈 때는 조금 빨리
    if (was !== this.isDefaultView()) this.viewChanged();
  }
  // 자판으로 돌리기: dir 1이면 오른쪽을, -1이면 왼쪽을 본다. 밀어서 돌려 둔 화면이면 가장 가까운 눈금에서 한 칸
  turnView(dir) {
    if (!this.roaming() || !this.player) return;
    const s = Math.PI / 4, v = this.view.play, from = this.turnGoal != null ? this.turnGoal : v.yaw;
    this.turnGoal = (Math.round(from / s) - Math.sign(dir)) * s;
    this.turnBase = Math.abs(wrapAng(this.turnGoal)) < 0.01 ? 0 : wrapAng(this.turnGoal);
    this.viewChanged();
  }
  // 돌리는 동안 화면이 부드럽게 따라간다 (updateCamera에서 프레임마다)
  turnTick(dt) {
    const v = this.view.play;
    if (this.rotating) this.turnGoal = null; // 손으로 비틀면 그쪽이 먼저다
    if (this.turnGoal == null) return;
    const d = this.turnGoal - v.yaw;
    if (Math.abs(d) < 0.004) { v.yaw = this.turnBase; this.turnGoal = null; this.viewChanged(); } else v.yaw += d * (1 - Math.exp(-dt * 9));
  }
  // 단추 없이 방향을 정한다 (가게 꾸미기가 잠깐 앞을 보게 할 때). 지금까지 보던 방향을 돌려준다
  faceView(yaw) { const old = this.turnBase || 0; this.turnBase = yaw; this.turnGoal = this.view.play.yaw + wrapAng(yaw - this.view.play.yaw); return old; }
  setTilt(i) {
    this.tilt = Math.max(0, Math.min(TILTS.length - 1, i | 0));
    this.view.play.elev = 0;
    if (this.on.onTilt) this.on.onTilt(this.tilt);
    this.viewChanged();
  }
  nextTilt() { this.setTilt(((this.tilt == null ? 1 : this.tilt) + 1) % TILTS.length); }
  isDefaultView(v = this.viewNow()) {
    return !v || (Math.abs(v.yaw) < 0.02 && !(this.roaming() && this.turnBase) && Math.abs(v.elev) < 0.02 && Math.abs(v.zoom - 1) < 0.02);
  }
  viewChanged() { if (this.on.onViewChange) this.on.onViewChange(!this.isDefaultView(), this.canMap(), this.isMapView()); }
  resetView() {
    const v = this.viewNow();
    if (!v) return;
    // 같은 방향으로 가장 가깝게 돌아오도록 yaw를 -π~π로 맞춘 뒤 0으로
    if (this.roaming() && Math.abs(wrapAng(v.yaw)) > 0.02) { v.yaw = wrapAng(v.yaw); this.turnGoal = 0; } else { v.yaw = 0; this.turnGoal = null; }
    this.turnBase = 0;
    v.elev = 0; v.zoom = 1;
    this.viewChanged();
  }
  // look을 중심으로 base 위치를 시점(v)만큼 돌리고 당긴 카메라 위치.
  // lookOut을 주면 지도 보기가 된다: 많이 줄이면 바라보는 곳이 섬 가운데로 옮겨 가고 더 위에서 내려다본다.
  orbit(look, base, v, out, lookOut = null) {
    let lx = look.x, ly = look.y, lz = look.z;
    const ox = base.x - lx, oy = base.y - ly, oz = base.z - lz;
    const len = Math.hypot(ox, oy, oz) || 1;
    const el0 = Math.atan2(oy, Math.hypot(ox, oz));
    this.baseElev = el0;
    let yaw = Math.atan2(ox, oz) + v.yaw;
    let el = THREE.MathUtils.clamp(el0 + v.elev, 0.14, 1.47);
    let d = len * v.zoom;
    const from = mapFrom(this.mode);
    let m = 0;
    if (lookOut && v.zoom > from) {
      m = THREE.MathUtils.smoothstep(v.zoom, from, MAP_ZOOM);
      if (v === this.view.play || this.mode === 'play') yaw -= wrapAng(this.turnBase || 0) * m; // 지도 보기는 늘 북쪽이 위
      el += (Math.max(el, 1.2) - el) * m;
      d = len * from + (Math.max(len * from, this.mapFit(yaw, el)) - len * from) * m;
      const MA = this.mapArea();
      lx += (MA.x - lx) * m;
      ly += (0 - ly) * m;
      lz += (MA.z - lz) * m;
    }
    if (lookOut) { lookOut.set(lx, ly, lz); this.mapT = m; }
    return out.set(lx + Math.sin(yaw) * Math.cos(el) * d, ly + Math.sin(el) * d, lz + Math.cos(yaw) * Math.cos(el) * d);
  }

  // 진숲 언덕 둘레에서 더할 위아래 각도. 카메라가 언덕 앞쪽(주민이 언덕과 카메라 사이)이면 눕히고, 뒤쪽이면 세운다
  hillView(p, yaw) {
    if (this.atHome) return 0;
    const dx = p.x - HILL.x, dz = p.z - HILL.z, d = Math.hypot(dx, dz);
    if (d > 30) return 0;
    const near = 1 - THREE.MathUtils.smoothstep(d, 20, 30);
    const f = d < 0.5 ? 1 : (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / Math.max(d, 4.5);
    const k = THREE.MathUtils.smoothstep(f, -0.55, 0.15), up = THREE.MathUtils.clamp(hillY(p.x, p.z) / HILL.H, 0, 1);
    return near * (-(0.3 + (this.camera.aspect < 1 ? 0.17 : 0.24) * up * up) * k + 0.16 * (1 - k) * (1 - up));
  }

  // 바닷속 (바다거북 헤엄): 카메라가 바다 면 아래로 내려가면 하늘과 안개를 바닷빛으로 바꾼다.
  // 얕은 곳은 밝은 옥빛, 깊을수록 짙은 바닷빛이고, 밤에는 바닷속도 어둡다. 빛도 물빛으로 물든다 (2026-12-10 바닷속 풍경).
  // 2026-12-14 바다를 30m로 깊게 하며: 12m까지 옥빛에서 바닷빛, 그 아래 28m까지 더 짙은 바닷빛으로 바뀌고 빛도 조금 어두워진다
  underwater(dt) {
    const want = this.mode === 'game' && this.game && this.game.sea && this.camPos.y < -1.2 ? 1 : 0;
    this.uwK = (this.uwK || 0) + (want - (this.uwK || 0)) * Math.min(1, (dt || 0.016) * 6);
    if (this.uwK < 0.002) {
      if (this.uwSave) { this.uwSave = null; this.uwK = 0; this.applyAtmos(); }
      return;
    }
    if (!this.uwSave) this.uwSave = { bg: this.scene.background.clone(), fog: this.scene.fog.color.clone(), hemi: this.hemi.color.clone(), ground: this.hemi.groundColor.clone(), sun: this.sun.color.clone() };
    const k = this.uwK, fog = this.scene.fog;
    const L = THREE.MathUtils.clamp((SKY[this.phase || 'day'].sunI || 0) / SKY.day.sunI, 0.3, 1);
    this.uwLight = L;
    const dm = -1.2 - this.camPos.y, dk = THREE.MathUtils.clamp(dm / 12, 0, 1), ak = THREE.MathUtils.clamp((dm - 12) / 16, 0, 1);
    const sea = UW.tmp.copy(UW.shallow).lerp(UW.deep, dk).lerp(UW.abyss, ak).multiplyScalar(0.4 + 0.6 * L);
    this.scene.background.copy(this.uwSave.bg).lerp(sea, k);
    fog.color.copy(this.uwSave.fog).lerp(sea, k);
    fog.near += (4 - fog.near) * k;
    fog.far += (50 - fog.far) * k;
    this.hemi.color.copy(this.uwSave.hemi).lerp(UW.hemi, k * 0.6);
    this.hemi.groundColor.copy(this.uwSave.ground).lerp(UW.ground, k * 0.7);
    this.sun.color.copy(this.uwSave.sun).lerp(UW.sun, k * 0.5);
    if (ak > 0) { this.hemi.color.multiplyScalar(1 - 0.25 * ak * k); this.sun.color.multiplyScalar(1 - 0.35 * ak * k); }
  }
  // 멀리서 볼수록 안개, 그림자, 보이는 거리를 넓힌다
  fitFar() {
    const cd = this.camPos.distanceTo(this.camLook);
    // 높이 나는 놀이(비행)는 멀리까지 보이게 더한다
    const extra = Math.max(0, cd - 30) + (this.mode === 'game' && this.game && this.game.skyExtra ? this.game.skyExtra : 0);
    const fog = this.scene.fog;
    // 안개·비 오는 날은 가까이까지 뿌옇다 (멀리서 볼수록 덜)
    const away = Math.min(1, extra / 60);
    const kn = (this.fogNear || 1) + (1 - (this.fogNear || 1)) * away, kf = (this.fogFar || 1) + (1 - (this.fogFar || 1)) * away;
    // 진숲 스키장 광장에서는 북쪽 산이 멀리까지 보이게 안개를 물린다 (2026-12-28)
    this.snowK = (this.snowK || 0) + ((this.snowNear && this.mode === 'play' && !this.atHome ? 1 : 0) - (this.snowK || 0)) * 0.05;
    const fx = extra + 105 * this.snowK;
    fog.near = (55 + fx * 1.15) * kn;
    fog.far = (120 + fx * 1.7) * kf;
    // 바닷속에서는 안개(50m) 너머가 보이지 않으므로 75m까지만 그린다 (바닷가 마을 쪽을 볼 때 마을 전체를 그리지 않게)
    const far = (this.uwK || 0) > 0.5 ? 75 : Math.max(300 + 90 * this.snowK, cd * 2.2 + 120, this.mode === 'game' && this.game && this.game.viewFar ? this.game.viewFar : 0);
    if (Math.abs(this.camera.far - far) > 10) { this.camera.far = far; this.camera.updateProjectionMatrix(); }
    // 마을을 걸을 때는 그림자 칸을 32m로 넓힌다 (2026-12-24 건의함: 그림자 보이는 거리가 마을 보이는 거리보다 짧음)
    const roam = this.mode === 'play' && !this.atHome;
    const ext = this.mode === 'game' && this.game && this.game.shadowExt ? this.game.shadowExt : Math.min(roam ? 80 : 72, (roam ? 32 : 24) + extra * 0.42);
    const sc = this.sun.shadow.camera;
    if (Math.abs(sc.right - ext) > 0.5) {
      this.shadowK = Math.min(3.2, 1 + extra / 50);
      sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext;
      sc.far = 90 * this.shadowK + ext;
      sc.updateProjectionMatrix();
    }
  }

  rayAt(cx, cy) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    return ray;
  }

  tap(cx, cy) {
    if (this.mode === 'game' && !this.paused) {
      if (this.game && this.game.onTap) this.game.onTap(this.rayAt(cx, cy), cx, cy);
      return;
    }
    if (this.mode !== 'play' || this.paused || !this.player) return;
    const ray = this.rayAt(cx, cy);
    if (this.atHome && this.tapHome(ray)) return;
    // 휜 땅에서 누르기: 눌러서 닿는 곳이 화면에서 내려간 만큼 줄을 올려서 평평한 땅의 물건과 견준다 (두 번 고쳐 맞춘다)
    const bent = !this.atHome && (this.bendK || 0) > 1e-4, y0 = ray.ray.origin.y;
    const lift = (q) => { ray.ray.origin.y = y0 + bendDrop(q.x, q.z); };
    let hits = [];
    if (bent) {
      const t = bendHit(ray.ray), q = new THREE.Vector3();
      if (t > 0) lift(ray.ray.at(t, q)); else ray.ray.at(40, q);
      hits = ray.intersectObjects(this.pickRoots, true);
      if (hits.length) { lift(hits[0].point); const h2 = ray.intersectObjects(this.pickRoots, true); if (h2.length) hits = h2; }
      if (t > 0) { ray.ray.origin.y = y0; lift(ray.ray.at(t, q)); } else if (!hits.length) return; // 하늘을 눌렀다
    } else if (!this.atHome) hits = ray.intersectObjects(this.pickRoots, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.pick) o = o.parent;
      if (!o) continue;
      const p = o.userData.pick;
      if (p.type === 'building') { this.walkTo(p.id); return; }
      if (p.type === 'board') { this.walkTo('board'); return; }
      if (p.type === 'npc') { this.walkToNpc(); return; }
      if (p.type === 'villager') { if (this.villagers) this.villagers.walkTo(p.i); return; }
      if (p.type === 'bench') { this.walkToBench(p.i); return; }
      if (p.type === 'fruit') { this.walkToFruit(p.i); return; }
      if (p.type === 'pet') { this.petAnimal(p.i); return; }
      if (p.type === 'mypet') { let q = o; while (q && q.visible) q = q.parent; if (q) continue; this.petFollower(p.owner, p.item); return; }
      if (p.type === 'bug') { this.walkToBug(p.i); return; }
      if (p.type === 'dig') { this.walkToDig(p.i); return; }
      if (p.type === 'gbdig') { this.walkToGb(p.i); return; }
      if (p.type === 'dish') { this.walkToDish(p.i); return; }
      if (p.type === 'share') { this.walkToShare(p.i); return; }
      if (p.type === 'xmas') { if (this.xmas) this.xmas.tap(p.what); if (this.on.onXmas) this.on.onXmas(p.what); return; }
    }
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const pt = new THREE.Vector3();
    const onHill = !this.atHome && this.hillHit(ray.ray, pt); // 진숲 언덕을 눌렀으면 그 비탈 자리
    if (onHill || ray.ray.intersectPlane(plane, pt)) {
      // 갯벌 펄은 땅보다 낮다: 누른 곳의 펄 높이로 두 번 고쳐 맞춘다
      for (let k = 0; k < 4 && !onHill; k++) { const gy = groundY(pt.x, pt.z); if (gy > -0.01) break; plane.constant = -gy; if (!ray.ray.intersectPlane(plane, pt)) break; }
      if (this.atHome && this.homeFloor === 1) { plane.constant = -UP_Y; ray.ray.intersectPlane(plane, pt); } // 내 집 2층: 2층 바닥에서
      this.target = { pos: pt.setY(this.floorY()), action: null, tap: !(this.mapT > 0.05) }; // tap: 땅을 눌러 걷는다 (지도 보기에서 누른 먼 곳은 화면을 바꿔 옮겨 간다)
      this.showTapMark(pt);
      this.reportMove(pt.x, pt.z);
    }
  }

  // 화면에서 누른 줄이 진숲 언덕 비탈에 닿는 자리를 out에 적는다 (언덕에 닿지 않으면 false)
  hillHit(r, out) {
    const o = r.origin, d = r.direction;
    if (d.y > -0.02 && o.y > HILL.H) return false;
    // 언덕을 감싼 높이 칸(0~H)에 들어가는 거리부터 나오는 거리까지 조금씩 나아간다
    const t0 = Math.max(0, d.y < 0 ? (HILL.H - o.y) / d.y : 0), t1 = d.y < 0 ? -o.y / d.y : 90;
    for (let t = t0; t <= t1; t += 0.12) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, h = hillY(x, z);
      if (h > 0.02 && y <= h) { out.set(x, h, z); return true; }
    }
    return false;
  }

  // 내 집에서 누른 것: 대문·옷장은 걸어가서 들어가고, 식물과 물건은 옆으로 걸어간다
  tapHome(ray) {
    const H = this.homeSpace;
    const roots = [...H.pickRoots];
    for (const f of this.petsOf('me')) roots.push(f.root);
    const fl = this.homeFloor === 1 ? 1 : 0; // 2층 집: 지금 있는 층의 것만 누른다
    for (const h of ray.intersectObjects(roots, true)) {
      if (h.object.userData.noPick) continue; // 스탠드 빛, 방 바닥 빛
      let hidden = false;
      for (let q = h.object; q; q = q.parent) if (!q.visible) { hidden = true; break; } // 감춘 것(1층에 있을 때의 2층 물건)은 지나친다
      if (hidden) continue;
      let o = h.object;
      while (o && !o.userData.pick) o = o.parent;
      if (!o) continue;
      const p = o.userData.pick;
      if (fl === 1 && h.point.y < UP_Y - 0.15 && p.type !== 'stairs' && p.type !== 'mypet') continue; // 2층에서는 2층 바닥 아래(1층, 마당)를 누르지 않는다
      const eid = p.type === 'tabledish' ? p.table : p.type === 'homeitem' || p.type === 'plant' ? p.id : null;
      const ent = eid ? H.entry(eid) : null;
      if (ent && (ent.f === 1 ? 1 : 0) !== fl) continue; // 다른 층 물건
      if (p.type === 'building') { this.walkTo(p.id); return true; }
      if (p.type === 'stairs') { this.walkStairs(); return true; } // 2층 바깥 계단
      if (p.type === 'mypet') { this.petFollower(p.owner, p.item); return true; }
      if (p.type === 'tabledish') { if (this.on.onTableDish) this.on.onTableDish(p.table, p.slot); return true; } // 식탁에 차린 요리 (2026-12-09)
      if (p.type === 'lightsw') { this.pressLight(p.sp); return true; } // 방 불 스위치 (2026-12-16)
      // 애완동물 집에서 쉬는 동물: 누르면 깨어나 깡충 (걸어가지 않는다)
      if (p.type === 'restpet') { const info = H.pokeRest(p.item); if (info && this.on.onRestPet) this.on.onRestPet(info); return true; }
      if (p.type === 'homeitem' && H.slidePath && H.slidePath(p.id)) {
        const foot = H.slidePath(p.id).foot.setY(0);
        this.target = { pos: foot, action: () => { this.startSlide(p.id); if (this.on.onHomeItem) this.on.onHomeItem(p.id); } };
        this.viaFor = this.target;
        this.via = this.player ? H.slideRoute(p.id, this.player.root.position) : []; // 앞에서 오면 옆으로 돌아 사다리로
        this.showTapMark(foot);
        return true;
      }
      if (p.type === 'homeitem' && H.restSpot) {
        const from = this.player && this.player.root.position;
        // 2층 침대: 위 칸(높이 1.22 위)을 누르면 위 칸, 아래를 누르면 아래 칸. 그 칸에 친구가 누워 있으면 다른 칸으로
        const two = H.restLevels && H.restLevels(p.id) > 1;
        let rest = H.restSpot(p.id, from, two && h.point.y - (ent && ent.f === 1 ? UP_Y : 0) > 1.22 ? 1 : 0);
        if (rest && two && this.homeSeatTaken(rest)) { const o = H.restSpot(p.id, from, rest.level ? 0 : 1); if (o && !this.homeSeatTaken(o)) rest = o; }
        if (rest) {
          const s0 = this.sitting;
          if (s0 && s0.home && s0.spot && Math.hypot(s0.spot.x - rest.x, s0.spot.z - rest.z) < 0.1 && Math.abs(s0.spot.y - rest.y) < 0.1) { if (this.on.onHomeItem) this.on.onHomeItem(p.id); return true; } // 이미 그 자리에 있다
          const out = rest.out.clone();
          this.target = { pos: out, action: () => this.restAt(rest, out, () => { if (this.on.onHomeItem) this.on.onHomeItem(p.id); }) };
          this.showTapMark(out);
          return true;
        }
      }
      if (p.type === 'plant' || p.type === 'homeitem') {
        const st = p.type === 'plant' ? H.plantStand(p.id) : H.standBy(p.id);
        if (!st) return true;
        const cb = p.type === 'plant' ? this.on.onPlant : this.on.onHomeItem;
        this.target = { pos: st.pos, action: () => { this.faceTo(st.face); if (cb) cb(p.id); } };
        this.showTapMark(st.pos);
        return true;
      }
    }
    return false;
  }
  // ---------- 방 불 (2026-12-16) ----------
  // 내가 선 방의 불에 따라 하늘빛(hemi)과 햇빛(sun)을 줄이거나 따뜻하게 한다. 낮에는 조금, 밤에는 크게.
  // 켬: 밤일수록 따뜻하고 조금 밝게 / 끔: 어둡게 (켠 스탠드가 있으면 덜 어둡고 따뜻하게) / 꾸미는 중이나 마당은 그대로
  homeLightTarget() {
    const H = this.homeSpace;
    const night = { night: 1, dusk: 0.55, dawn: 0.45 }[this.phase] || 0;
    if (!this.atHome || !H || this.mode !== 'play' || !this.player) return { k: 1, ks: 1, warm: 0, night };
    const L = H.lightAt(this.player.root.position);
    if (!L) return { k: 1, ks: 1, warm: 0, night };
    if (L.on) return { k: 1 + 0.15 * night, ks: 1, warm: 0.5 * night, night };
    const dk = 0.25 + 0.42 * night; // 끈 방이 어두워지는 정도 (낮 0.25, 밤 0.67)
    if (L.lamps) return { k: 1 - dk * 0.5, ks: 1 - dk * 0.6, warm: 0.38 * night, night };
    return { k: 1 - dk, ks: 1 - dk * 0.8, warm: 0, night };
  }
  homeLightTick(dt) {
    const hl = this.hl || (this.hl = { k: 1, ks: 1, warm: 0, dirty: true });
    const t = this.homeLightTarget();
    if (this.atHome && this.homeSpace) this.homeSpace.tickLights(this.glowLevel || 0, t.night);
    const near = Math.abs(hl.k - t.k) < 0.002 && Math.abs(hl.ks - t.ks) < 0.002 && Math.abs(hl.warm - t.warm) < 0.002;
    if (near && !hl.dirty) return;
    const a = near ? 1 : Math.min(1, dt * 5); // 0.2초쯤에 거의 다 바뀐다
    hl.k += (t.k - hl.k) * a; hl.ks += (t.ks - hl.ks) * a; hl.warm += (t.warm - hl.warm) * a;
    hl.dirty = false;
    if (this.hemiBase == null || !this.hemiColBase || this.uwSave) return; // 바닷속에서는 바닷속 빛이 정한다
    if (!this.flashOn) this.hemi.intensity = this.hemiBase * hl.k;
    this.sun.intensity = this.sunBase * hl.ks;
    this.hemi.color.copy(this.hemiColBase).lerp(HOME_WARM, hl.warm);
  }
  // 벽 스위치를 누르면: 스위치 앞으로 걸어가서 켜고 끈다 (같은 집 친구에게도 알린다)
  pressLight(id) {
    const H = this.homeSpace;
    const st = H && H.switchStand(id);
    if (!st) return;
    this.target = { pos: st.pos, reach: 6, action: () => {
      this.faceTo(st.face);
      const on = H.toggleLight(id);
      this.sendHouse();
      if (this.on.onLightSwitch) this.on.onLightSwitch(id, on);
    } };
    this.showTapMark(st.pos);
  }
  // ---------- 2층 집 계단 (2026-12-15) ----------
  // 내 집 바깥 계단: 1층이면 계단 아래로 걸어가서 오르고, 2층이면 층계참으로 가서 내려온다
  // 내 주민이 선 바닥 높이: 내 집 2층, 진숲 언덕 (그 밖은 0)
  floorY() { return this.atHome ? (this.homeFloor === 1 ? UP_Y : 0) : this.player ? hillY(this.player.root.position.x, this.player.root.position.z) : 0; }
  walkStairs() {
    const H = this.homeSpace;
    if (!H || !H.upOn || !this.player || this.stairing || this.mode !== 'play') return;
    const up = this.homeFloor !== 1;
    const at = up ? STAIR_BOTTOM : STAIR_TOP;
    const pos = H.toWorld(at.x, at.z);
    pos.y = this.floorY();
    this.target = { pos, action: () => this.startStairs(up) };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  startStairs(up) {
    const H = this.homeSpace;
    if (!H || !this.player || this.stairing) return;
    if (this.sitting) this.standUp(true);
    this.target = null;
    this.stairing = { u: up ? 0 : 1, up };
  }
  // 계단 길: u 0 계단 아래(땅) → 0.15 첫 디딤판 → 0.85 마지막 디딤판(2층 높이) → 1 층계참. 오를 때 2.4초, 내려올 때 2초
  stairStep(st, dt) {
    const H = this.homeSpace, pl = this.player, pos = pl.root.position;
    st.u = Math.max(0, Math.min(1, st.u + (st.up ? dt / 2.4 : -dt / 2.0)));
    const u = st.u, S = STAIR;
    let z, y;
    if (u < 0.15) { const k = u / 0.15; z = STAIR_BOTTOM.z + (S.z1 - STAIR_BOTTOM.z) * k; y = 0; }
    else if (u < 0.85) { const k = (u - 0.15) / 0.7; z = S.z1 - (S.z1 - S.z0) * k; y = UP_Y * k; }
    else { const k = (u - 0.85) / 0.15; z = S.z0 + (STAIR_TOP.z - S.z0) * k; y = UP_Y; }
    const w = H.toWorld(STAIR_BOTTOM.x, z);
    pos.set(w.x, y, w.z);
    pl.root.rotation.set(0, st.up ? Math.PI : 0, 0); // 오를 때는 북쪽(-z)을, 내려올 때는 남쪽을 본다
    pl.update(dt, true, 0.8);
    return st.up ? u >= 1 : u <= 0;
  }
  // ---------- 2층 침대 위 칸 (내 집) ----------
  // 사다리 길: u 0~0.15 사다리 옆에서 사다리 앞으로, 0.15~0.8 사다리를 오른다, 0.8~1 위 칸에 눕는다. 오를 때 1.5초, 내려올 때 1.1초
  climbStep(c, av, dt) {
    const sp = c.spot, C = sp.climb, root = av.root, pos = root.position;
    c.u = Math.max(0, Math.min(1, c.u + (c.up ? dt / 1.5 : -dt / 1.1)));
    const u = c.u;
    const by = C.base.y || 0; // 2층에 놓은 2층 침대는 2층 바닥에서 오른다
    if (u < 0.15) {
      const k = u / 0.15;
      pos.set(c.out.x + (C.base.x - c.out.x) * k, by, c.out.z + (C.base.z - c.out.z) * k);
      root.rotation.set(0, C.yaw, 0);
      if (av.pose !== climbPose) { resetLimbs(av); av.pose = climbPose; }
    } else if (u < 0.8) {
      const k = (u - 0.15) / 0.65;
      pos.set(C.base.x, by + (C.top - by) * k, C.base.z);
      root.rotation.set(0, C.yaw, 0);
      if (av.pose !== climbPose) { resetLimbs(av); av.pose = climbPose; }
    } else {
      const k = (u - 0.8) / 0.2, e = k * k * (3 - 2 * k);
      pos.set(C.base.x + (sp.x - C.base.x) * e, C.top + (sp.y - C.top) * e, C.base.z + (sp.z - C.base.z) * e);
      root.rotation.set(0, C.yaw + wrapAng(sp.rot - C.yaw) * e, 0);
      if (av.pose !== bedPose) { resetLimbs(av); av.pose = bedPose; }
    }
    return c.up ? u >= 1 : u <= 0;
  }
  // 같은 집 친구가 이미 그 자리에 누워(앉아) 있는지
  homeSeatTaken(spot) {
    const H = this.homeSpace;
    if (!H) return false;
    for (const r of this.remotes.values()) {
      const q = r.houseP;
      if (!this.inMyHouse(r) || !q || q.y == null) continue;
      const at = H.toWorld(q.x, q.z);
      if (Math.hypot(at.x - spot.x, at.z - spot.z) < 0.6 && Math.abs(q.y - spot.y) < 0.3) return true;
    }
    return false;
  }
  // ---------- 미끄럼틀 타기 (내 집 마당) ----------
  // 내가 탄다: 같은 집 친구에게도 알리고(sl), 다 타면 내려선 자리를 알린다
  startSlide(id) {
    const H = this.homeSpace;
    if (!this.atHome || !H || !this.player || this.sliding || this.climbing || this.mode !== 'play') return false;
    const path = H.slidePath(id);
    if (!path) return false;
    if (this.sitting) this.standUp(true);
    this.target = null;
    // 카메라는 미끄럼틀 가운데를 비스듬히 옆에서 본다 (다 타면 원래 보던 쪽으로. 그동안 직접 돌렸으면 그대로)
    const v0 = this.view.play, yaw = path.rot + 1.05;
    this.sliding = { id, t: 0, path, me: true, focus: path.s0.clone().lerp(path.s1, 0.5).setY(0), prevYaw: v0.yaw, setYaw: yaw };
    v0.yaw = yaw;
    this.viewChanged();
    this.sendHouse({ sl: 1 });
    return true;
  }
  // 미끄럼틀 한 걸음: av 주민을 길(path)을 따라 옮기고 자세를 정한다. 다 탔으면 true
  slideStep(st, av, dt) {
    const P = st.path, T = SLIDE_T, root = av.root;
    st.t += dt;
    let t = st.t;
    const pos = root.position;
    root.rotation.order = 'YXZ';
    if (t < T.climb) { // 사다리 오르기
      const k = t / T.climb;
      pos.lerpVectors(P.bottom, P.top, k);
      if (k < 0.12) pos.lerpVectors(P.foot, P.bottom, k / 0.12).y = 0;
      root.rotation.set(0, P.rot, 0);
      if (av.pose !== climbPose) { resetLimbs(av); av.pose = climbPose; }
      return false;
    }
    t -= T.climb;
    if (t < T.sit) { // 꼭대기에서 미끄럼판에 앉는다
      const k = t / T.sit;
      pos.lerpVectors(P.top, P.s0, k);
      root.rotation.set(P.tilt * k, P.rot, 0);
      if (av.pose !== slidePose) { resetLimbs(av); av.pose = slidePose; if (st.me && this.on.onSlide) this.on.onSlide('go'); }
      return false;
    }
    t -= T.sit;
    if (t < T.slide) { // 점점 빠르게 미끄러진다
      const k = t / T.slide;
      pos.lerpVectors(P.s0, P.s1, k * k);
      root.rotation.set(P.tilt, P.rot, 0);
      return false;
    }
    t -= T.slide;
    if (t < T.hop) { // 앞으로 폴짝 내려선다
      const k = t / T.hop;
      pos.lerpVectors(P.s1, P.exit, k);
      pos.y = Math.max(0, P.s1.y * (1 - k)) + Math.sin(k * Math.PI) * 0.35;
      root.rotation.set(P.tilt * (1 - k), P.rot, 0);
      if (k > 0.3 && av.pose === slidePose) { av.pose = null; resetLimbs(av); }
      return false;
    }
    pos.copy(P.exit).setY(0);
    root.rotation.set(0, P.rot, 0);
    root.rotation.order = 'XYZ';
    av.pose = null;
    resetLimbs(av);
    return true;
  }
  // 화면 아래쪽 px만큼을 판이 가린다 (0이면 없음)
  setBottomCover(px) { this.coverB = Math.max(0, px || 0); }
  faceTo(q) {
    if (!this.player) return;
    const p = this.player.root.position;
    this.player.root.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
  }

  // ---------- 내 집 ----------
  // 내 집은 따로 된 장면이다. 들어가면 내 주민, 애완동물, 해와 하늘빛을 그 장면으로 옮긴다.
  activeScene() { return this.atHome && this.homeSpace ? this.homeSpace.scene : this.scene; }
  // 요리 놀이 자리: 내 집 주방에 있으면 주방 조리대, 아니면 놀이 마당 숲속 부엌
  cookSpot() { return this.atHome && this.homeSpace && this.homeSpace.kitchenSpot ? this.homeSpace.kitchenSpot : this.spots.cook; }
  sceneFor(x, z) { return this.homeSpace && nearHome({ x, z }) ? this.homeSpace.scene : this.scene; }
  // house: 집 주인 id, visiting: 친구 집에 놀러 왔으면 true (꾸미기와 밭 돌보기는 주인만)
  // plan: { rooms(지은 방 차례), style(방마다 벽지·바닥), look(집 모양 { s, c }), auto(지붕 '옷 색깔'에 쓸 주인 옷 색) }
  // back: 나올 때 설 자리 { x, z, rot } (이웃 마을 집 앞). 없으면 마을 섬 '내 집' 문 앞
  enterHome(layout, ownerName, house = null, visiting = false, plan = null, back = null) {
    if (!this.homeSpace) this.homeSpace = new HomeSpace(this);
    const H = this.homeSpace;
    this.leashPet(null, 'home');
    if (this.mode === 'game') this.exitGame();
    if (this.sitting) this.standUp(true);
    if (this.eating) this.cancelEat();
    if (this.netting) this.endNet();
    if (this.digging) this.endDig();
    H.setOwner(ownerName);
    H.endFx();
    this.homeFloor = 0; // 2층 집 (2026-12-15): 들어올 때는 1층
    this.stairing = null;
    H.upOn = !!(plan && plan.up);
    H.upLot = !!(plan && plan.upLot);
    H.lotOn = !plan || plan.lot !== false; // 집 넓히기 공사 터 (서버에 집 넓히기가 있을 때)
    H.forceShell = false;
    H.look = lookOf(plan && plan.look); // 집 모양과 지붕 색 (setPlan이 이 모양으로 짓는다)
    H.lookAuto = (plan && plan.auto) || null;
    H.setLightState(visiting ? null : loadLights(house)); // 방 불: 내 집은 지난번 그대로, 친구 집은 모두 켠 채로 시작해 친구들 것을 따른다
    H.onLights = visiting ? null : (st) => saveLights(house, st);
    H.setPlan((plan && plan.rooms) || [], (plan && plan.style) || {});
    H.setLayout(layout || []);
    const door = this.doors.find((d) => d.id === 'home');
    this.homeDoor = door ? door.pos.clone() : new THREE.Vector3(0, 0, -17.8);
    this.homeBack = back && Number.isFinite(back.x) && Number.isFinite(back.z) ? { x: back.x, z: back.z, rot: back.rot || 0 } : null;
    this.atHome = true;
    this.reportStop(); // 마을 친구들에게는 '내 집' 문 앞에 있는 것으로 (친구 목록에서 바로 놀러 가도)
    this.moveInto(H.scene);
    const sp = H.spawn();
    if (visiting) sp.x += Math.random() < 0.5 ? -0.9 : 0.9; // 놀러 온 친구는 문 옆에 (먼저 온 친구와 겹치지 않게)
    if (this.player) { this.player.root.position.copy(sp); this.player.root.rotation.y = Math.PI; }
    this.afterSwitch();
    this.house = house;
    this.visiting = !!visiting;
    this.syncAllHouses();
    this.sendHouse({ a: 1 });
  }
  exitHome() {
    if (!this.atHome) return;
    if (this.sitting) this.standUp(true);
    this.homeFloor = 0; // 2층에서 나가도 마을에서는 땅 위에
    this.stairing = null;
    if (this.player) this.player.root.position.y = 0;
    if (this.climbing && this.player) { const c = this.climbing; this.climbing = null; this.player.pose = null; resetLimbs(this.player); this.player.root.position.set(c.out.x, 0, c.out.z); }
    if (this.sliding && this.player) {
      if (Math.abs(this.view.play.yaw - this.sliding.setYaw) < 0.01) this.view.play.yaw = this.sliding.prevYaw;
      this.sliding = null; this.player.pose = null; resetLimbs(this.player); this.player.root.rotation.set(0, 0, 0, 'XYZ');
    }
    for (const r of this.remotes.values()) if (r.sliding) { r.sliding = null; r.av.pose = null; resetLimbs(r.av); r.av.root.rotation.set(0, r.av.root.rotation.y, 0, 'XYZ'); }
    const H = this.homeSpace;
    if (this.mode === 'game') this.exitGame();
    H.clearGhost();
    H.clearSel();
    H.endFx();
    const was = this.house;
    this.house = null;
    this.visiting = false;
    this.atHome = false;
    this.syncAllHouses();
    if (was && this.on.onHouseMove) this.on.onHouseMove({ h: '' });
    this.moveInto(this.scene);
    const d = this.homeDoor || new THREE.Vector3(0, 0, -17.8), b = this.homeBack;
    if (this.player) {
      if (b) { this.player.root.position.set(b.x, 0, b.z); this.player.root.rotation.y = b.rot; } else { this.player.root.position.set(d.x, 0, d.z + 0.4); this.player.root.rotation.y = 0; }
    }
    this.homeBack = null;
    this.afterSwitch();
    this.reportStop();
  }
  moveInto(scene) {
    scene.add(this.hemi, this.sun, this.sun.target, this.weatherFx.root);
    this.weatherFx.placed = false;
    if (this.player) scene.add(this.player.root);
    for (const f of this.petsOf('me')) { if (f.seat) continue; scene.add(f.root); f.placed = false; } // 탈것에 탄 동물은 탈것과 함께 간다
    if (this.tapMark) { scene.add(this.tapMark); this.tapMark.visible = false; }
  }
  afterSwitch() {
    this.target = null;
    this.via = [];
    this.viaFor = null;
    this.keys.clear();
    const yw = this.atHome ? 0 : this.turnBase || 0; // 돌려 둔 방향은 집에 다녀와도 그대로
    this.turnGoal = null;
    this.view.play = { yaw: yw, elev: 0, zoom: 1 };
    if (this.player) {
      const p = this.player.root.position, s = Math.sin(yw), c = Math.cos(yw);
      this.camLook.set(p.x - s * 3.2, 0.6, p.z - c * 3.2);
      this.camPos.set(p.x + s * 15, 16, p.z + c * 15);
    }
    this.nearDoor = null;
    if (this.on.onNearDoor) this.on.onNearDoor(null);
    this.labels.classList.toggle('at-home', this.atHome);
    this.viewChanged();
  }

  showTapMark(pt) {
    if (!this.tapMark) {
      this.tapMark = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 24), new THREE.MeshBasicMaterial({ color: '#FFFDF7', transparent: true, opacity: 0.9, depthWrite: false }));
      this.tapMark.rotation.x = -Math.PI / 2;
      this.activeScene().add(this.tapMark);
    }
    this.tapMark.position.set(pt.x, (this.atHome ? 0 : groundY(pt.x, pt.z)) + 0.05, pt.z); // 갯벌 펄 위에서는 펄 높이에
    this.tapMark.userData.life = 0.6;
    this.tapMark.visible = true;
  }

  walkTo(id) {
    const d = this.doors.find((dd) => dd.id === id);
    if (!d || !this.player) return;
    this.target = { pos: d.pos.clone(), action: () => this.enter(id) };
    this.reportMove(d.pos.x, d.pos.z);
  }
  // 마을 지도에서 고른 곳으로 걸어간다 (face: 닿으면 바라볼 방향, after: 닿으면 부를 것)
  walkToPoint(x, z, face = null, after = null) {
    if (!this.player || this.mode !== 'play' || this.atHome) return false;
    const pos = new THREE.Vector3(x, 0, z);
    this.resolve(pos);
    this.target = { pos, action: () => { if (face != null) this.player.root.rotation.y = face; if (after) after(); } };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
    return true;
  }
  // ---------- 화면을 바꿔 옮겨 가기 (2026-12-24) ----------
  // 지도, 목록, 미션에서 고른 곳이 멀면(FAR) 그 앞 3.4m쯤에 서서 마저 걸어간다. 땅을 눌러 걷는 것은 그대로 걷는다
  farTarget(p) {
    const tg = this.target;
    if (!tg || tg.tap || tg.warped || this.atHome || this.warping || this.aboard) return false;
    if (Math.hypot(tg.pos.x - p.x, tg.pos.z - p.z) < FAR) return false;
    tg.warped = true;
    const base = Math.atan2(p.z - tg.pos.z, p.x - tg.pos.x), goal = { x: tg.pos.x, z: tg.pos.z };
    this.resolve(goal);
    let at = null;
    for (const r of this.ride ? [5, 4, 3, 2] : [3.4, 2.6, 1.8]) {
      for (let k = 0; k < 12 && !at; k++) {
        const a = base + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 6), q = { x: goal.x + Math.cos(a) * r, z: goal.z + Math.sin(a) * r };
        if (this.standable(q.x, q.z) && this.clearLine(q, goal)) at = q;
      }
      if (at) break;
    }
    if (!at) at = goal;
    this.startWarp({ x: at.x, z: at.z, yaw: Math.atan2(goal.x - at.x, goal.z - at.z) }, regionOf(goal.x, goal.z), tg);
    return true;
  }
  passDoor(door) { this.startWarp(arrival(door.to, door.id), door.to, null); }
  // 구역으로 바로 가기 (마을 지도의 '○○로 가기'). 지금 그 구역이면 입구로 간다
  goZone(id) {
    const at = arrival(id);
    if (!at || !this.player || this.mode !== 'play' || this.atHome || this.warping) return false;
    if (this.aboard) { if (this.on.onBus) this.on.onBus(true, 'walk'); return false; }
    if (this.sitting) this.standUp(true);
    if (this.eating) this.cancelEat();
    this.startWarp(at, id, null);
    return true;
  }
  // 화면을 덮고(on.onWarp) 그사이 at으로 옮긴다. keep: 옮긴 뒤 마저 걸어갈 목적지
  startWarp(at, zone, keep) {
    if (this.warping || !at) return;
    this.warping = true;
    this.target = keep;
    this.stuck = 0;
    const go = () => {
      this.warping = false;
      if (!this.player || this.mode !== 'play' || this.atHome) return; // 그사이 놀이나 집으로 들어갔다
      const p = this.player.root.position, x0 = p.x, z0 = p.z;
      p.set(at.x, 0, at.z);
      this.resolve(p);
      p.y = this.floorY();
      this.player.root.rotation.set(0, at.yaw, 0);
      this.shiftCam(p.x - x0, p.z - z0);
      for (const f of this.petsOf('me')) f.placed = false; // 동물도 바로 곁에
      this.via = [];
      this.viaFor = null;
      this.nearDoor = null;
      if (this.on.onNearDoor) this.on.onNearDoor(null);
      if (this.target === keep && keep) this.reportMove(keep.pos.x, keep.pos.z); else this.reportStop(true);
    };
    if (this.on.onWarp) this.on.onWarp(zone, go); else go();
  }
  shiftCam(dx, dz) { for (const c of [this.camPos, this.camLook, this.wantPos, this.wantLook]) if (c) { c.x += dx; c.z += dz; } }
  // 친구 옆으로 걸어가기
  walkToFriend(id) {
    const r = this.remotes.get(id);
    if (!r || !this.player || this.mode !== 'play') return;
    const q = r.av.root.position, p = this.player.root.position;
    const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1;
    const pos = new THREE.Vector3(q.x + (dx / d) * 1.3, 0, q.z + (dz / d) * 1.3);
    this.resolve(pos);
    this.target = { pos, action: () => { if (this.remotes.has(id)) this.player.root.rotation.y = Math.atan2(q.x - this.player.root.position.x, q.z - this.player.root.position.z); } };
    this.showTapMark(pos);
    this.reportMove(pos.x, pos.z);
  }
  // ---------- 애완동물: 주인('me' 또는 친구 id)을 따라다닌다 (수 제한 없음. 2026-12-05 전에는 세 마리까지) ----------
  // 순서대로 주인 왼쪽 뒤, 오른쪽 뒤, 가운데 조금 더 뒤에서 따라오고, 넷째부터는 그 뒤에 세 마리씩 줄지어 따라온다 (layoutPets)
  petsOf(owner) { return (this.followers && this.followers.get(owner)) || []; }
  petOf(owner, item) {
    const list = this.petsOf(owner);
    return (item && list.find((f) => f.item === item)) || (item ? null : list[0] || null);
  }
  // pets: [{ item, name }] (아이가 지어 준 이름, 없으면 이름표 없이). 같은 동물은 그대로 두고 자리만 바꾼다
  setPets(owner, pets) {
    this.followers = this.followers || new Map();
    const want = [];
    for (const p of pets || []) {
      if (!p || !PET_ITEMS[p.item] || want.some((w) => w.item === p.item)) continue;
      want.push(p);
      if (want.length >= 100) break; // 서버와 같은 울타리 (애완동물은 35가지라 사실상 제한 없음)
    }
    const cur = this.followers.get(owner) || [];
    for (const f of cur) {
      if (want.some((w) => w.item === f.item)) continue;
      if (owner === 'me' && this.petCare && this.petCare.pet === f) this.stopPetCare(false);
      const r = owner !== 'me' && this.remotes.get(owner);
      if (r && r.care && r.care.pet === f) { r.care = null; resetLimbs(r.av); }
      f.dispose();
    }
    const out = want.map((w, i) => {
      let f = cur.find((c) => c.item === w.item);
      if (!f) {
        f = new Follower(this, w.item, owner);
        if (owner === 'me' && this.atHome && this.homeSpace) this.homeSpace.scene.add(f.root);
        else if (owner !== 'me') { const r = this.remotes.get(owner); if (r && r.inHouse && this.homeSpace) this.homeSpace.scene.add(f.root); }
      }
      f.setName(w.name || '');
      f.setWear(w.wear);
      return f;
    });
    if (out.length) this.followers.set(owner, out);
    else this.followers.delete(owner);
    this.layoutPets(owner);
  }
  // 예전처럼 한 마리만 (item이 없으면 모두 집에서 쉰다)
  setPet(owner, item, name = '') { this.setPets(owner, item ? [{ item, name }] : []); }
  // 따라오는 자리: 첫 줄(셋)은 예전 그대로 동물마다 크기에 맞춰 왼쪽 뒤, 오른쪽 뒤, 가운데 조금 더 뒤.
  // 넷째부터는 세 마리씩 한 줄로 나란히(왼쪽, 가운데, 오른쪽) 앞줄 뒤에 선다. 줄 사이는 그 줄과 앞줄의 가장 큰 동물 몸 크기만큼 띄운다
  // (집 안에서는 커다란 동물도 작아지므로 setIndoor가 다시 부른다)
  layoutPets(owner) {
    const list = this.petsOf(owner);
    const bigOf = (f) => Math.max(1, (f.size || 1) * 0.85);
    let rowEnd = 0;
    for (let r = 0; r * 3 < list.length; r++) {
      const row = list.slice(r * 3, r * 3 + 3);
      if (r === 0) row.forEach((f, i) => f.setSlot(i));
      else {
        const bg = Math.max(...row.map(bigOf));
        const back = rowEnd + 0.5 * bg;
        row.forEach((f, i) => f.setSlot(r * 3 + i, { back, lat: (i === 0 ? -1 : i === 1 ? 1 : 0) * 0.8 * bg }));
      }
      rowEnd = Math.max(rowEnd, ...row.map((f) => f.back + 0.5 * bigOf(f)));
    }
  }
  updateFollowers(dt) {
    if (!this.followers) return;
    for (const [owner, list] of this.followers) {
      let hid = false;
      if (owner === 'me') {
        if (!this.player) continue;
        // 놀이 중이면(놀이기구, 낚시 등) 그 자리에서 기다린다. 벤치에 앉거나 열매를 먹을 때는 곁에 있는다
        hid = !!this.hsMe;
        this.seatPets(this.player, list, this.mode === 'play' && !hid && !this.atHome, dt, this.rideSkip);
        for (const f of list) { f.setLeash(f.item === this.leashItem); f.handSide = this.player.umbShow ? -1 : 1; f.update(dt, this.player.root, this.mode !== 'play' && !hid); }
      } else {
        const r = this.remotes.get(owner);
        if (!r) continue;
        hid = this.hsHidden(r) || this.upHidden(r);
        const waits = !!(r.pin && r.pin.kind !== 'bench' && r.pin.kind !== 'bus'); // 관광버스에 탄 친구의 동물은 버스를 따라 달린다
        this.seatPets(r.av, list, !hid && !r.inHouse && !waits, dt, r.vxSet);
        for (const f of list) { f.setLeash(f.item === r.leash && !r.inHouse && !waits && !(r.av.ride)); f.handSide = r.av.umbShow ? -1 : 1; f.update(dt, r.av.root, waits); }
        r.av.leading = list.some((f) => f.leashed);
      }
      // 숨바꼭질로 숨은 주인의 애완동물은 같이 숨는다 (곁에서 기다리면 숨은 곳이 들킨다).
      // 주인이 등에 타고 있는 동물(탈것 5번)은 따라다니는 모습을 감추고, 내리면 곁에 다시 나타난다
      for (const f of list) f.setIndoor(!!this.atHome); // 집 안에서는 커다란 동물도 방에 맞게
      const av = owner === 'me' ? this.player : (this.remotes.get(owner) || {}).av;
      const rid = av && av.ride && av.ride.n === 5 ? av.ride.code : '';
      for (const f of list) {
        const vis = !hid && f.item !== rid;
        if (f.root.visible !== vis) f.root.visible = vis;
        if (!vis && f.tag) f.tag.style.display = 'none';
        if (f.item === rid) {
          f.placed = false;
          if (f.bubble) { f.bubble.el.remove(); f.bubble = null; }
          if (f.wearSeen !== av.ride.obj) { f.wearSeen = av.ride.obj; dressMount(av.ride.obj, f.def, f.wear); } // 등에 타도 입은 옷 그대로
        }
      }
      if (hid) continue;
      if (list.length > 1) this.spreadPetTags(list);
    }
  }
  // 주인(av)이 자전거·오토바이·자동차를 타면 데리고 다니는 애완동물이 빈자리에 함께 탄다 (2026-12-14).
  // 자리는 동물 목록과 탈것 모양으로만 정하므로 친구 화면에서도 똑같이 앉는다 (새 소식을 주고받지 않는다).
  // 돌봄을 받는 동물은 내려 있고, 자리가 없거나 너무 큰 동물은 지금처럼 곁에서 따라 달린다. can: 탈 수 있는 때 (놀이 중, 집 안, 숨바꼭질은 아니다)
  // skip: 주인이 태우지 않기로 고른 동물 (곁에서 따라 달린다, 2026-12-21)
  seatPets(av, list, can, dt, skip) {
    const rd = can && av && av.ride && av.ride.n >= 1 && av.ride.n <= 4 ? av.ride : null;
    const veh = rd && rd.obj, seats = veh && veh.userData.petSeats;
    if (!seats || !seats.length) { for (const f of list) if (f.seat) f.getOff(); return; }
    const off = (f) => !!(skip && skip.size && skip.has(f.item));
    const cand = list.filter((f) => !f.care && !off(f));
    const key = (veh.userData.paxKey || '') + '|' + cand.map((f) => f.item + ':' + f.size).join(','); // 함께 탄 친구 자리가 바뀌어도 다시 고른다
    if (veh.userData.seatKey !== key) { veh.userData.seatKey = key; veh.userData.seatPlan = planSeats(seats, cand.map((f) => f.foot())); }
    const plan = veh.userData.seatPlan;
    cand.forEach((f, i) => { const a = plan[i]; if (a) f.board(veh, seats[a.i], a.k, i, dt); else if (f.seat) f.getOff(); });
    for (const f of list) if (f.care && f.seat) f.getOff(true); else if (f.seat && off(f)) f.getOff();
  }
  // 한 주인의 애완동물 이름표가 화면에서 겹치면 뒤쪽(위쪽) 것을 조금 올린다
  spreadPetTags(list) {
    const tags = list.map((f) => f.tag).filter((t) => t && t.style.display !== 'none' && t._lx != null);
    if (tags.length < 2) return;
    tags.sort((a, b) => b._ly - a._ly);
    const placed = [];
    for (const t of tags) {
      const w = t._w || (t._w = t.offsetWidth || 40), hh = t._h || (t._h = t.offsetHeight || 18);
      let y = t._ly;
      for (let k = 0; k < 3; k++) {
        const hit = placed.find((q) => Math.abs(q.x - t._lx) < (q.w + w) / 2 + 2 && Math.abs(q.y - y) < (q.h + hh) / 2 + 1);
        if (!hit) break;
        y = hit.y - (hit.h + hh) / 2 - 2;
      }
      if (y !== t._ly) t.style.transform = `translate(${t._lx}px, ${y}px) translate(-50%, -100%)`;
      placed.push({ x: t._lx, y, w, h: hh });
    }
  }
  // ---------- 산책 (2026-12-24, 건의함 156번) ----------
  // item 동물과 목줄을 잡고 걷는다 (null이면 그만). why: 그만둔 까닭 ('ride' 탈것, 'pool' 물, 'home' 집, 'game' 놀이)
  leashPet(item, why = '') {
    const cur = this.leashItem || null, want = item && this.petOf('me', item) ? item : null;
    if (item && !want) return 'none';
    if (want) {
      const p = this.player && this.player.root.position;
      if (!p || this.mode !== 'play' || this.atHome) return 'home';
      if (this.ride || this.aboard) return 'ride';
      if (inPool(p.x, p.z)) return 'pool';
      if (this.petCare) return 'busy';
    }
    if (cur === want) return 'ok';
    this.leashItem = want;
    this.leashM = 0;
    this.leashDone = false;
    if (this.player) this.player.leading = !!want;
    if (this.on.onLeash) this.on.onLeash(want, cur, why);
    return 'ok';
  }
  // 친구가 산책을 시작했거나 마쳤다
  remoteLeash(id, item) { const r = this.remotes.get(id); if (r) r.leash = item || null; }
  tickLeashes() {
    if (!this.followers || this.atHome) return;
    for (const [owner, list] of this.followers) for (const f of list) if (f.leashed) f.tickLeash(owner === 'me' ? this.player : (this.remotes.get(owner) || {}).av);
  }
  // 재주 부리기 ('ok', 'none', 'busy')
  petTrick(item, k) {
    const f = this.petOf('me', item);
    if (!f || this.mode !== 'play') return 'none';
    if (this.petCare || f.care || f.seat || f.trick) return 'busy';
    return f.startTrick(k) ? 'ok' : 'busy';
  }
  remoteTrick(id, item, k) { const f = this.petOf(id, item); if (f) f.startTrick(k); }
  // ---------- 내 애완동물 돌보기: 안아 주기(hug), 먹이 주기(feed) ----------
  // item: 돌볼 동물 (없으면 첫 동물). 돌려주는 값: 'ok', 'none'(애완동물 없음), 'busy'(다른 일 중), 'pool'(물속)
  careForPet(what, item) {
    const f = this.petOf('me', item);
    const pl = this.player;
    if (!f || !pl || this.mode !== 'play' || !CARE_SEC[what]) return 'none';
    if (this.petCare || this.petsOf('me').some((x) => x.care) || this.eating || this.digging || this.netting) return 'busy';
    const p = pl.root.position;
    if (!this.atHome && inPool(p.x, p.z)) return 'pool';
    if (this.sitting) this.standUp();
    this.target = null;
    this.keys.clear();
    // 화면 쪽을 보고 돌본다 (안긴 동물과 내 얼굴, 내려놓은 그릇이 보이게)
    const c = this.camera.position;
    pl.root.rotation.y = Math.atan2(c.x - p.x, c.z - p.z);
    if (!f.startCare(what, pl.root)) return 'none';
    this.petCare = { what, t: 0, dur: CARE_POSE_SEC[what], pet: f };
    pl.pose = what === 'hug' ? hugPose : feedPose(this.petCare);
    return 'ok';
  }
  // done: 다 했으면 true. 안아 주다가 움직이면 동물이 내려온다 (먹이는 그릇을 놓았으니 다 먹을 때까지 먹는다)
  stopPetCare(done) {
    const c = this.petCare;
    if (!c) return;
    this.petCare = null;
    if (this.player) { this.player.pose = null; resetLimbs(this.player); }
    if (!done && c.what === 'hug' && c.pet && c.pet.care) c.pet.endCare();
  }
  // 친구가 애완동물을 돌볼 때: 친구 주민과 그 애완동물이 같은 모습을 보인다
  remotePetCare(id, what, item) {
    const r = this.remotes.get(id);
    const f = this.petOf(id, item);
    if (!r || !f || !CARE_SEC[what] || f.care || r.care) return;
    if (!f.startCare(what, r.av.root)) return;
    r.care = { what, t: 0, dur: CARE_POSE_SEC[what], pet: f };
  }
  petFollower(owner, item) {
    const f = this.petOf(owner, item);
    if (!f) return;
    const info = { kind: f.def.kind, item: f.item, name: f.name || '', mine: owner === 'me' };
    if (f.care) { if (this.on.onPet) this.on.onPet({ ...info, busy: true }); return; }
    f.pet();
    if (this.on.onPet) this.on.onPet(info);
  }

  // 강아지·고양이를 누르면 멈춰서 반기고, 나는 그 옆으로 간다
  petAnimal(i) {
    if (!this.critters || !this.player) return;
    const r = this.critters.pet(i);
    if (!r) return;
    if (this.on.onPet) this.on.onPet(r);
    const p = this.player.root.position;
    const dx = p.x - r.pos.x, dz = p.z - r.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d < 1.4) return;
    const pos = new THREE.Vector3(r.pos.x + (dx / d) * 1.0, 0, r.pos.z + (dz / d) * 1.0);
    this.resolve(pos);
    this.target = { pos, action: () => { this.player.root.rotation.y = Math.atan2(r.pos.x - this.player.root.position.x, r.pos.z - this.player.root.position.z); } };
    this.reportMove(pos.x, pos.z);
  }
  walkToNpc() {
    const g = this.guide.root.position;
    const p = this.player.root.position;
    const dir = new THREE.Vector3(p.x - g.x, 0, p.z - g.z).normalize();
    this.target = { pos: g.clone().addScaledVector(dir, 1.3), action: () => this.on.onNpc && this.on.onNpc() };
    this.reportMove(this.target.pos.x, this.target.pos.z);
  }
  enter(id) {
    this.target = null;
    this.keys.clear();
    if (id === 'board') return this.on.onBoard && this.on.onBoard();
    this.on.onEnter && this.on.onEnter(id);
  }

  // ---------- 충돌 ----------
  // ---------- 길 찾기: 멀리 누른 곳까지 집과 놀이기구를 돌아서 간다 ----------
  // (x, z)에 사람이 설 수 있는지 (장애물과 물을 피해서)
  // soft: 나무·가로등처럼 작은 동그라미는 걸으면서 비켜 갈 수 있으니 보지 않는다
  standable(x, z, pad = PR + 0.03, soft = false) {
    for (const o of this.obsNear(x, z)) {
      if (o.t === 'c') { if ((!soft || o.r > 0.7 || o.hard) && Math.hypot(x - o.x, z - o.z) < o.r + pad) return false; continue; }
      const wx = x - o.x, wz = z - o.z;
      const lx = wx * o.c - wz * o.s, lz = wx * o.s + wz * o.c;
      if (Math.abs(lx) < o.hw + pad && Math.abs(lz) < o.hd + pad) return false;
    }
    const q = { x, z };
    clampWalk(q);
    return Math.hypot(q.x - x, q.z - z) < 0.01;
  }
  // a에서 b까지 곧게 걸어갈 수 있는지 (두 끝 바로 옆은 보지 않는다: 벽에 붙어 서 있어도 떠날 수 있게)
  clearLine(a, b, soft = false) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.ceil(d / 0.3));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (t * d < 0.45 || (1 - t) * d < 0.45) continue;
      if (!this.standable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, PR + 0.03, soft)) return false;
    }
    return true;
  }
  // 길 그물: 마을 길의 점, 다리 끝, 작은 섬 둘레의 점 가운데 설 수 있는 곳을 잇는다
  buildRoads() {
    const nodes = [];
    const add = (x, z) => {
      for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i].x - x, nodes[i].z - z) < 0.7) return i;
      if (!this.standable(x, z, PR * 0.6)) return -1;
      nodes.push({ x, z, nb: [] });
      return nodes.length - 1;
    };
    for (const path of PATHS) for (let k = 0; k < path.length; k++) {
      add(path[k][0], path[k][1]);
      if (k < path.length - 1) { // 긴 길은 중간 점도
        const [x0, z0] = path[k], [x1, z1] = path[k + 1];
        const m = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 6);
        for (let j = 1; j <= m; j++) add(x0 + ((x1 - x0) * j) / (m + 1), z0 + ((z1 - z0) * j) / (m + 1));
      }
    }
    // 둘레 길 (가운데 줄 6마다)과 큰길 (5마다, 구역 문까지)
    for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; add(Math.cos(a) * RING_ROAD.r, Math.sin(a) * RING_ROAD.r); }
    for (const a of AVENUES) {
      const L = Math.hypot(a.x1 - a.x0, a.z1 - a.z0), n = Math.max(1, Math.round(L / 5));
      for (let k = 0; k <= n; k++) add(a.x0 + ((a.x1 - a.x0) * k) / n, a.z0 + ((a.z1 - a.z0) * k) / n);
      const an = (a.deg * Math.PI) / 180;
      add(Math.cos(an) * (RING_ROAD.r - RING_ROAD.hw - 0.4), Math.sin(an) * (RING_ROAD.r - RING_ROAD.hw - 0.4));
    }
    // 시내와 구역 밖 빈 땅: 8마다 한 점 (숲 사이로도 갈 수 있게)
    for (let x = LAND_BOX.x0; x <= LAND_BOX.x1; x += 8) for (let z = LAND_BOX.z0; z <= LAND_BOX.z1; z += 8) {
      if (Math.hypot(x, z) < RING_ROAD.r + RING_ROAD.hw + 1 || landF(x, z) > -WALK_IN - 0.6) continue;
      if (DISTRICTS.some((d) => Math.hypot(x - d.I.x, z - d.I.z) < d.I.r - 1)) continue;
      add(x, z);
    }
    // 이웃 마을: 분수 마당 둘레, 둥근 골목, 집 앞과 우체통 앞
    for (const [x, z] of nbRoadPoints()) add(x, z);
    // 레이싱 경기장: 마당, 경주로, 잔디밭, 둘레
    for (const [x, z] of raceRoadPoints()) add(x, z);
    // 마을 들판: 가운데 길, 줄 사이 길, 땅 문 앞, 마당
    for (const [x, z] of fieldRoadPoints()) add(x, z);
    // 진숲 비행장: 입구 길, 계류장 둘레, 격납고와 관제탑 앞
    for (const [x, z] of airRoadPoints()) add(x, z);
    // 진숲 언덕과 체육관: 기슭 둘레, 계단 네 줄, 등산로, 꼭대기, 체육관 앞마당
    for (const [x, z] of hillRoadPoints()) add(x, z);
    for (const [x, z] of swimBeachPoints()) add(x, z); // 진숲 해수욕장
    for (const [x, z] of oilRoadPoints()) add(x, z); // 진숲 정유소 섬과 주유소 (2026-12-25)
    for (const [x, z] of storeRoadPoints()) add(x, z); // 진숲 장터 섬
    for (const [x, z] of surfRoadPoints()) add(x, z); // 진숲 서핑 해변 섬
    for (const [x, z] of snowRoadPoints()) add(x, z); // 진숲 스키장 섬
    // 숨바꼭질 섬: 나무 둘레, 둘레 길 둘, 숨을 곳 앞
    for (const [r, n] of [[4.9, 10], [13.5, 22], [21.5, 30]]) for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      add(HIDE_ISLE.x + Math.cos(a) * r, HIDE_ISLE.z + Math.sin(a) * r);
    }
    for (const sp of HS_SPOTS) add(sp.door2.x, sp.door2.z);
    // 보드게임 섬: 가운데 마당 둘레와 탁자 바깥 둘레
    for (const [r, n] of [[3.6, 8], [10.4, 14]]) for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      add(BOARD_ISLE.x + Math.cos(a) * r, BOARD_ISLE.z + Math.sin(a) * r);
    }
    // 탁자마다 문 앞과 조금 더 바깥, 이웃한 두 집 사이 (집 옆을 가로지르지 않고 돌아가게)
    for (const t of BG_TABLES) { add(t.x + t.dx * 1.35, t.z + t.dz * 1.35); add(t.x + t.dx * 2.9, t.z + t.dz * 2.9); }
    for (const deg of BG_GAPS) { const a = (deg * Math.PI) / 180; add(BOARD_ISLE.x + Math.cos(a) * 7.4, BOARD_ISLE.z + Math.sin(a) * 7.4); }
    for (const u of [-1.0, 3.5, 8.0, 12.5]) { const q = pierPoint(u, 0); add(q.x, q.z); } // 바다 낚시 나루터
    add(CAVE.x + Math.sin(CAVE.rot) * (CAVE.door + 0.6), CAVE.z + Math.cos(CAVE.rot) * (CAVE.door + 0.6)); // 새벽 동굴 앞
    for (const x of [JETTY.x0 - 1.2, JETTY.x0 + 2.5, JETTY.x1 - 2.2]) add(x, JETTY.z); // 물수제비 다리
    { // 무역 항구: 부두 마당, 잔교, 잔교 끝 마당
      const Q = HARBOR.quay, P = HARBOR.pier, Hd = HARBOR.head;
      for (const [x, z] of [[Q.x0 + 0.8, (Q.z0 + Q.z1) / 2], [(Q.x0 + Q.x1) / 2, Q.z1 - 1.2], [Q.x1 - 0.8, P.z], [(Q.x0 + Q.x1) / 2, 5.0], [HARBOR.door.x, HARBOR.door.z + 0.4]]) add(x, z);
      for (const x of [P.x0 + 2, (P.x0 + P.x1) / 2, P.x1 - 0.5]) add(x, P.z);
      add((Hd.x0 + Hd.x1) / 2, (Hd.z0 + Hd.z1) / 2);
    }
    // 큰 네모(집, 놀이기구) 모서리 바깥: 이 점들로 집 뒤를 돌아간다
    for (const o of this.obstacles) {
      if (o.t !== 'b' || Math.max(o.hw, o.hd) < 1.2) continue;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const lx = sx * (o.hw + PR + 0.25), lz = sz * (o.hd + PR + 0.25);
        add(o.x + lx * o.c + lz * o.s, o.z - lx * o.s + lz * o.c);
      }
    }
    // 놀이동산 섬: 세 겹 둘레
    for (const [r, n] of [[6.5, 10], [12.5, 16], [16.8, 22]]) for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      add(PARK_ISLE.x + Math.cos(a) * r, PARK_ISLE.z - 1.5 + Math.sin(a) * r);
    }
    // 수영장 섬: 수영장 둘레
    const ox = POOL.hw + POOL.deck + 1.0, oz = POOL.hd + POOL.deck + 1.0;
    for (const [fx, fz] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) add(POOL.x + fx * ox, POOL.z + fz * oz);
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < 13 && this.clearLine(a, b, true)) { a.nb.push([j, d]); b.nb.push([i, d]); }
    }
    this.roads = nodes;
  }
  // a에서 b까지 거쳐 갈 점들 (b는 빼고). 곧게 갈 수 있으면 빈 목록
  planLeg(a, b) {
    if (this.clearLine(a, b)) return [];
    const N = this.roads || [];
    // 곧게 보이는 점 → 나무만 비켜 가면 되는 점 → 그래도 없으면 가까운 점 셋
    const see = (p) => {
      const near = N.map((q, i) => [i, Math.hypot(q.x - p.x, q.z - p.z)]).filter(([, d]) => d < 20).sort((x, y) => x[1] - y[1]);
      let v = near.filter(([i]) => this.clearLine(p, N[i]));
      if (!v.length) v = near.filter(([i]) => this.clearLine(p, N[i], true));
      if (!v.length) v = near.slice(0, 3);
      return v;
    };
    const sa = see(a), sb = new Map(see(b));
    if (!sa.length || !sb.size) return [];
    const dist = new Array(N.length).fill(Infinity), prev = new Array(N.length).fill(-1), done = new Array(N.length).fill(false);
    for (const [i, d] of sa) dist[i] = d;
    let best = Infinity, bestI = -1;
    for (;;) {
      let u = -1;
      for (let i = 0; i < N.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] >= best) break;
      done[u] = true;
      if (sb.has(u) && dist[u] + sb.get(u) < best) { best = dist[u] + sb.get(u); bestI = u; }
      for (const [w, d] of N[u].nb) if (dist[u] + d < dist[w]) { dist[w] = dist[u] + d; prev[w] = u; }
    }
    if (bestI < 0) return [];
    const out = [];
    for (let i = bestI; i >= 0; i = prev[i]) out.unshift({ x: N[i].x, z: N[i].z });
    // 건너뛸 수 있는 점은 건너뛴다 (곧게 볼 수 있으면)
    const pts = [a, ...out, b];
    const slim = [];
    let k = 0;
    while (k < pts.length - 1) {
      let j = pts.length - 1;
      while (j > k + 1 && !this.clearLine(pts[k], pts[j])) j--;
      if (j < pts.length - 1) slim.push(pts[j]);
      k = j;
    }
    return slim;
  }
  // 다른 섬으로 갈 때는 다리 끝을 거쳐서, 섬 안에서는 길 그물로 돌아서
  planRoute(from, to) {
    if (this.homeSpace && nearHome(from)) return this.homeSpace.planRoute(from, to);
    const goal = { x: to.x, z: to.z };
    this.resolve(goal); // 집이나 놀이기구 위를 눌렀으면 그 바로 앞까지
    if (route(from.x, from.z, goal.x, goal.z).length === 0 && this.clearLine(from, goal)) return []; // 곧게 갈 수 있으면 바로
    const pts = [{ x: from.x, z: from.z }, ...route(from.x, from.z, goal.x, goal.z), goal];
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      out.push(...this.planLeg(pts[i], pts[i + 1]));
      if (i < pts.length - 2) out.push(pts[i + 1]);
    }
    return out;
  }

  resolve(p) {
    if (this.homeSpace && nearHome(p)) return this.homeSpace.resolve(p);
    for (const o of this.obstacles) {
      if (o.t === 'c') {
        const dx = p.x - o.x, dz = p.z - o.z;
        const d = Math.hypot(dx, dz), min = o.r + PR;
        if (d < min && d > 1e-5) { p.x = o.x + (dx / d) * min; p.z = o.z + (dz / d) * min; }
      } else {
        const wx = p.x - o.x, wz = p.z - o.z;
        let lx = wx * o.c - wz * o.s;
        let lz = wx * o.s + wz * o.c;
        const cx = Math.max(-o.hw, Math.min(o.hw, lx));
        const cz = Math.max(-o.hd, Math.min(o.hd, lz));
        let dx = lx - cx, dz = lz - cz;
        const d = Math.hypot(dx, dz);
        if (d < PR) {
          if (d > 1e-5) { lx = cx + (dx / d) * PR; lz = cz + (dz / d) * PR; } else {
            const ex = o.hw - Math.abs(lx), ez = o.hd - Math.abs(lz);
            if (ex < ez) lx = Math.sign(lx || 1) * (o.hw + PR); else lz = Math.sign(lz || 1) * (o.hd + PR);
          }
          p.x = o.x + lx * o.c + lz * o.s;
          p.z = o.z - lx * o.s + lz * o.c;
        }
      }
    }
    clampWalk(p); // 섬과 다리 위에서만 걷는다
  }

  // ---------- 시간 ----------
  applyTimeOfDay(force) {
    const now = new Date();
    const h = now.getHours() + now.getMinutes() / 60;
    const ph = force || phaseFor(h);
    if (ph === this.phase) return;
    this.phase = ph;
    this.applyAtmos();
  }
  // 시간(새벽·낮·저녁·밤)과 날씨를 합쳐 하늘색, 안개, 빛을 정한다
  applyAtmos() {
    const s = SKY[this.phase || 'day'];
    const w = WEATHER_LOOK[this.wx.kind] || WEATHER_LOOK.clear;
    const sky = new THREE.Color(s.sky);
    if (w.k > 0) {
      const L = sky.r * 0.3 + sky.g * 0.59 + sky.b * 0.11;
      const g = Math.min(1, L * w.g);
      sky.lerp(new THREE.Color(g * 0.95, g * 0.98, Math.min(1, g * 1.05)), w.k);
    }
    this.skyBase = sky.clone();
    this.scene.background = sky;
    this.scene.fog.color.copy(sky);
    // 흐린 날은 하늘빛도 회색빛으로, 비 오는 날은 땅이 젖어 조금 어둡게, 눈 오는 날은 땅이 하얗게 비친다
    this.hemi.color.set(s.hemiSky).lerp(new THREE.Color('#C3CBD4'), w.k * 0.6);
    const ground = new THREE.Color(s.hemiGround);
    if (w.ground) ground.lerp(new THREE.Color(w.ground), 0.45);
    if (w.wet) ground.multiplyScalar(1 - w.wet);
    this.hemi.groundColor.copy(ground);
    this.hemiBase = s.hemi * w.hemi;
    this.hemi.intensity = this.hemiBase;
    this.sun.color.set(s.sun);
    this.sun.intensity = s.sunI * w.sun;
    this.sunBase = this.sun.intensity;
    this.hemiColBase = this.hemi.color.clone();
    if (this.hl) this.hl.dirty = true; // 방 불 밝기를 새 바탕 위에 다시 얹는다
    this.fogNear = w.near;
    this.fogFar = w.far;
    // 비·눈이 오면 나비는 쉰다
    const still = ['drizzle', 'rain', 'snow', 'storm'].includes(this.wx.kind);
    for (const b of this.butterflies) b.g.visible = !still;
    this.glowLevel = Math.max(s.glow, w.glow);
    for (const mt of this.glowMats) mt.emissiveIntensity = this.glowLevel;
  }
  // 날씨 바꾸기: kind clear·partly·cloudy·fog·drizzle·rain·snow·storm, level 비·눈 세기(0~1), wind 바람(m/s)
  // dir: 바람이 불어오는 쪽 (북쪽 0도, 시계 방향. 모르면 null)
  setWeather(kind, level = 0.6, wind = 0, dir = null) {
    if (!WEATHER_LOOK[kind]) kind = 'clear';
    const same = this.wx.kind === kind && Math.abs(this.wx.level - level) < 0.01 && this.wx.wind === wind;
    this.wx = { kind, level, wind, dir };
    if (this.villagers) this.villagers.weather = kind;
    if (same) return;
    this.weatherFx.set(kind, level, wind);
    this.applyAtmos();
  }

  // ---------- 화면 ----------
  // 화면 크기가 그리는 크기와 다르면 다시 맞춘다 (매 화면 확인: 돌린 뒤 늦게 바뀐 크기도 바로 따라간다)
  fitSize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (w && h && (w !== this.w || h !== this.h)) this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 48 : 38;
    this.camera.updateProjectionMatrix();
  }
  // 화면 그림을 k(높이의 몇 배)만큼 위로 민다: 아래쪽을 판이 가릴 때 (가게 꾸미기 js/store.js, 2026-12-25). 0이면 제자리
  // 화면 어긋남은 tick이 프레임마다 정하므로 여기서는 값만 적어 둔다
  shiftView(k) { this.vshift = k || 0; }

  // ---------- 3D 놀이 ----------
  // ctrl: { cam: {pos: Vector3, look: Vector3}, update(dt, t), onTap(ray, x, y), stop() }
  // 1인칭: 놀이기구를 탈 때 내 눈높이에서 본다 (내 몸은 숨기고, 끌면 둘러본다)
  setFirstPerson(on) {
    on = !!on && !!this.player;
    if (!!this.fp === on) return;
    this.fp = on;
    this.camera.near = on ? 0.05 : 0.5;
    this.camera.updateProjectionMatrix();
    if (this.player) this.player.body.visible = !on;
    this.view.game = { yaw: 0, elev: 0, zoom: 1 };
    if (!on) this.camera.up.set(0, 1, 0);
    this.viewChanged();
  }
  enterGame(ctrl) {
    this.leashPet(null, 'game'); // 놀이를 하면 목줄을 놓는다
    if (this.fp) this.setFirstPerson(false);
    if (this.ride) { this.ride = 0; if (this.player) { detachRide(this.player); resetLimbs(this.player); } if (this.on.onRide) this.on.onRide(0, 'game'); } // 놀이를 하면 탈것에서 내린다
    if (this.game && this.game !== ctrl && this.game.stop) this.game.stop();
    if (this.sitting) this.standUp(true);
    if (this.eating) this.cancelEat();
    if (this.netting) this.endNet();
    if (this.digging) this.endDig();
    if (this.swim) {
      // 헤엄치다 바로 놀이로 가면 (초대 받기 등) 헤엄 자세를 풀고 영법 단추를 감춘다
      this.swim = false;
      const pl = this.player;
      if (pl) { if (pl.pose === swimPose) pl.pose = null; resetLimbs(pl); }
      if (this.on.onSwim) this.on.onSwim(false);
    }
    this.game = ctrl;
    this.mode = 'game';
    this.endStick();
    this.spd = 0; this.headYaw = null; this.lean = 0;
    if (this.player) this.player.root.rotation.z = 0;
    this.view.game = { yaw: 0, elev: 0, zoom: 1 };
    this.viewChanged();
    this.target = null;
    this.keys.clear();
    this.nearDoor = null;
    if (this.on.onNearDoor) this.on.onNearDoor(null);
    if (this.net.moving) this.reportStop();
  }
  exitGame() {
    if (this.fp) this.setFirstPerson(false);
    if (this.homeSpace) this.homeSpace.cookHide(false); // 집 주방에서 요리하며 감춘 가구를 다시 보인다
    const g = this.game;
    this.game = null;
    if (this.mode === 'game') this.mode = 'play';
    this.viewChanged();
    if (this.player) {
      this.player.pose = null;
      this.player.drop();
      resetLimbs(this.player);
      this.player.root.rotation.set(0, this.player.root.rotation.y, 0);
      this.player.root.position.y = this.floorY();
      this.resolve(this.player.root.position);
      this.reportStop();
    }
    return g;
  }
  // 놀이 중 내 주민을 정해진 자리에 세운다 (친구들에게도 알린다)
  placePlayer(x, z, rotY, y = 0) {
    const p = this.player.root.position;
    p.set(x, y, z);
    this.player.root.rotation.y = rotY;
    if (this.on.onLocalStop) this.on.onLocalStop({ x: +x.toFixed(2), z: +z.toFixed(2) });
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'play' && this.player) {
      const p = this.player.root.position;
      this.camPos.set(p.x, 30, p.z + 34);
    }
  }

  setPaused(p) {
    this.paused = p;
    if (p) this.endStick(); // 손잡이를 잡은 채 창을 열면 걸음을 멈춘다
    else this.clock.getDelta();
  }

  loop() {
    requestAnimationFrame(this.loop);
    if (this.paused || document.hidden) return;
    this.fitSize();
    const raw = this.clock.getDelta(), dt = Math.min(0.05, raw);
    this.easeLoad(raw);
    this.time += dt;
    this.update(dt);
    this.tickLeashes();
    // 섬 전체를 볼 때는 그림자가 아주 작으니 네 번에 한 번만 다시 그린다 (휴대폰에서 덜 버겁게)
    const sm = this.renderer.shadowMap;
    if ((this.mapS || 0) > 0.9) { this.shadowTick = ((this.shadowTick || 0) + 1) % 4; sm.autoUpdate = false; sm.needsUpdate = this.shadowTick === 0; }
    else sm.autoUpdate = true;
    // 따로 된 장면이 있는 놀이(새벽 동굴)는 그 장면을 그린다. 화면을 다 덮는 2D 놀이(동굴 오락실)를 하는 동안에는 그리지 않는다
    if (this.mode === 'game' && this.game && this.game.skipRender) return;
    this.camera.updateMatrixWorld();
    setBend(this.bendK || 0, this.camera, this.player ? this.player.root.position : this.camLook);
    keepBend();
    this.renderer.info.reset();
    this.renderer.render(this.mode === 'game' && this.game && this.game.scene ? this.game.scene : this.activeScene(), this.camera);
    this.drawFocus(dt);
    if (this.mode === 'play' && !this.atHome) { this.renderer.autoClear = false; this.renderer.render(this.overScene, this.camera); this.renderer.autoClear = true; }
    bendOff(); // 옷장, 사진관처럼 따로 그리는 그림은 평평하게
  }

  // 먼 곳은 흐리게 (2026-12-24, js/focus.js). 마을을 돌아다닐 때만: 놀이, 집 안, 마을 전체 보기에서는 또렷하게
  drawFocus(dt) {
    const on = !this.noFocus && !this.focusHold && this.mode === 'play' && this.player && !this.atHome && !((this.mapS || 0) > 0.02);
    this.focusK = (this.focusK || 0) + ((on ? 1 : 0) - (this.focusK || 0)) * Math.min(1, dt * 5);
    if (!this.player || this.atHome || this.mode !== 'play' || this.noFocus || this.focusK < 0.02) return;
    this.focus = this.focus || new Focus(this.renderer);
    this.focus.draw(this.camera, this.player.root.position, this.focusK);
  }

  // 느린 기기에서 화면이 끊기지 않게 (2026-12-24): 한 장 그리는 데 38ms(초당 26장)보다 오래 걸리기를 4초쯤 이어 가면 먼저 먼 곳 흐리기를 끄고, 그래도 느리면 그림 선명도를 한 단계씩 낮춘다 (가장 낮아도 1)
  easeLoad(raw) {
    if (raw > 0.4) return; // 창을 옮겼다가 돌아온 때
    this.slowT = raw > 0.038 ? (this.slowT || 0) + raw : Math.max(0, (this.slowT || 0) - raw * 2);
    const pr = this.renderer.getPixelRatio();
    if (this.slowT < 4) return;
    this.slowT = 0;
    if (!this.noFocus) { this.noFocus = true; if (this.focus) this.focus.drop(); return; }
    if (pr <= 1) return;
    this.renderer.setPixelRatio(Math.max(1, pr - 0.25));
    this.resize();
  }

  update(dt) {
    if (this.bigLabels) this.bigLabels.update(dt);
    const t = this.time;
    if (Math.floor(t) % 30 === 0 && Math.floor(t - dt) % 30 !== 0) this.applyTimeOfDay();
    this.foam.material.opacity = 0.45 + Math.sin(t * 1.4) * 0.25;

    // 나비
    for (const b of this.butterflies) {
      const k = t * b.sp + b.ph;
      b.g.position.set(b.cx + Math.sin(k) * 4, 1.1 + Math.sin(k * 3) * 0.3, b.cz + Math.sin(k * 1.7) * 3);
      b.g.rotation.z = Math.atan2(Math.cos(k * 1.7) * 1.7 * 3, Math.cos(k) * 4) - Math.PI / 2;
      const f = Math.sin(t * 18 + b.ph) * 0.9;
      b.l.rotation.y = f; b.r.rotation.y = -f;
    }

    // 놀이동산과 동물 (모든 기기가 같은 시계로 움직인다). 친구 자리보다 먼저 움직여야 탄 친구가 제자리에 붙는다
    if (this.park) {
      const T = this.park.now();
      this.park.update(T, dt);
      if (this.critters) this.critters.update(T, dt);
      if (this.villagers) this.villagers.update(T, dt);
      this.updateFollowers(dt);
      if (this.pool) this.pool.update(T, dt);
      if (this.bugs) this.bugs.update(T, dt);
    }
    this.tickFruit(dt);
    xmasTick(t); // 전구 반짝임 (마을과 내 집의 성탄 물건이 함께 쓴다)
    if (this.xmas && !this.atHome) this.xmas.update(dt, t);
    // 불꽃놀이: 터질 때 마을이 잠깐 환해진다 (밤에 더)
    // 번개가 치면 하늘과 마을이 번쩍
    const wf = this.weatherFx;
    wf.cover = this.atHome && this.homeSpace && this.homeSpace.rainCover ? this.homeSpace.rainCover() : !this.atHome && this.gym && this.player && Math.hypot(this.player.root.position.x - this.gym.cover[0].cx, this.player.root.position.z - this.gym.cover[0].cz) < 9 ? this.gym.cover : null; // 진숲 체육관 지붕 아래에서도 // 지붕이 걷힌 내 집 방에는 비가 안 보이게
    wf.update(dt, this.camLook, t, this.camPos.distanceTo(this.camLook) > 58, this.camera);
    let fwF = 0;
    if (this.fireworks) { this.fireworks.update(dt); fwF = this.fireworks.flash; }
    const bolt = wf.flash;
    if (fwF > 0 || bolt > 0 || this.flashOn) {
      const base = this.hemiBase != null ? this.hemiBase : SKY[this.phase || 'day'].hemi;
      this.hemi.intensity = base * (this.hl ? this.hl.k : 1) + fwF * (this.phase === 'night' || this.phase === 'dusk' ? 0.8 : 0.25) + bolt * 1.6;
      if (this.skyBase) {
        this.scene.background.copy(this.skyBase).lerp(new THREE.Color('#F4F6FF'), bolt * 0.45);
        this.scene.fog.color.copy(this.scene.background);
      }
      this.flashOn = fwF > 0 || bolt > 0;
    }

    if (this.sea) this.sea.update(dt, t); // 배가 먼저 움직여야 배에 탄 친구가 제자리에 붙는다
    if (this.beach) this.beach.update(dt);
    if (this.portals && !this.atHome) this.portals.update(dt, t, this.camLook);
    if (this.getbol) this.getbol.update(dt);
    this.tickCup(dt);
    if (this.hideIsle) this.hideIsle.update(dt, this.time);
    if (this.tickers) for (const f of this.tickers) f(dt); // 숨바꼭질처럼 장면마다 움직이는 놀이
    this.updateRemotes(dt);
    if (this.atHome && this.homeSpace) {
      const H = this.homeSpace;
      H.scene.background = this.scene.background;
      H.scene.fog.color.copy(this.scene.fog.color);
      H.update(dt);
    }
    this.homeLightTick(dt);

    // 숲지기
    const g = this.guide;
    g.setUmbrella(['drizzle', 'rain', 'storm', 'snow'].includes(this.wx && this.wx.kind)); // 비나 눈이 오면 숲지기도 우산을 쓴다
    g.update(dt, false);
    if (this.player && this.mode === 'play') {
      const p = this.player.root.position;
      const gp = g.root.position;
      if (Math.hypot(p.x - gp.x, p.z - gp.z) < 7) g.root.rotation.y = turn(g.root.rotation.y, Math.atan2(p.x - gp.x, p.z - gp.z), dt * 5);
    }
    this.placeLabel(this.guideTag, g.root.position, 2.45);
    if (this.myTag) {
      if (this.player && (this.mode === 'play' || this.mode === 'game') && this.myTag.textContent && !this.fp && !this.hsMe && !(this.game && this.game.hideTag)) this.placeLabel(this.myTag, this.tagAt(this.player), 2.45);
      else this.myTag.style.display = 'none';
    }

    // 내 주민 (우산은 마을을 다닐 때만 편다. 놀이 중 자세나 손에 든 물건이 있으면 아바타가 잠깐 접는다)
    if (this.player) this.player.setUmbrella(this.umbrellaOn && this.mode === 'play' && !this.atHome);
    if (this.aboard && (this.mode !== 'play' || this.atHome)) this.leaveBus('busy'); // 놀이를 하거나 집에 들어가면 버스에서 내린다
    if (this.player && this.mode === 'play') this.updatePlayer(dt);
    else if (this.player) this.player.update(dt, false);
    this.busFollow(dt);
    if (this.mode === 'game' && this.game && this.game.update) this.game.update(dt, t);

    // 카메라
    if (!this.wantPos) { this.wantPos = new THREE.Vector3(); this.wantLook = new THREE.Vector3(); }
    if (this.fp && this.mode === 'game' && this.player) {
      // 1인칭: 눈 자리에서 앞을 본다. 놀이기구가 기울면(루프) 화면도 같이 기운다
      const root = this.player.root;
      const q = root.getWorldQuaternion(this.fpQ || (this.fpQ = new THREE.Quaternion()));
      const eye = (this.fpE || (this.fpE = new THREE.Vector3())).set(0, 1.5, 0.18).applyQuaternion(q).add(root.getWorldPosition(this.fpP || (this.fpP = new THREE.Vector3())));
      const fwd = (this.fpF || (this.fpF = new THREE.Vector3())).set(0, 0, 1).applyQuaternion(q);
      const up = (this.fpU || (this.fpU = new THREE.Vector3())).set(0, 1, 0).applyQuaternion(q);
      const vw = this.view.game;
      fwd.applyAxisAngle(up, vw.yaw);
      const side = (this.fpS || (this.fpS = new THREE.Vector3())).crossVectors(fwd, up).normalize();
      fwd.applyAxisAngle(side, -Math.max(-1.2, Math.min(1.2, vw.elev)) - 0.12);
      this.camPos.copy(eye);
      this.camLook.copy(eye).addScaledVector(fwd, 10);
      this.camera.up.copy(up);
      this.mapT = 0;
    } else if (this.mode === 'game' && this.game && this.game.cam) {
      const k = 1 - Math.exp(-dt * (this.rotating ? 14 : this.game.camSpeed || 3));
      const map = !!this.game.cam.map;
      this.orbit(this.game.cam.look, this.game.cam.pos, this.view.game, this.wantPos, map ? this.wantLook : null);
      if (!map) this.mapT = 0;
      this.camPos.lerp(this.wantPos, k);
      this.camLook.lerp(map ? this.wantLook : this.game.cam.look, k);
    } else if (this.mode === 'play' && this.player) {
      // 기본: 주민 뒤쪽 위(남쪽)에서 앞을 조금 넓게 내려다본다. 끌어서 돌리면 그 방향에서 본다.
      // 그네를 타면 흔들리는 주민 대신 그네 가운데를 본다 (화면이 같이 흔들리지 않게)
      const p = (this.sitting && this.sitting.swing && this.sitting.swing.focus) || (this.sliding && this.sliding.focus) || this.player.root.position;
      const v0 = this.view.play;
      this.turnTick(dt);
      // 불꽃놀이를 할 때는 잠깐 하늘을 올려다본다
      this.lookUpT = Math.max(0, (this.lookUpT || 0) - dt);
      this.skyLook = (this.skyLook || 0) + ((this.lookUpT > 0 ? 1 : 0) - (this.skyLook || 0)) * Math.min(1, dt * 2.5);
      const sky = this.skyLook;
      // 진숲 언덕(2026-12-22) 앞에서는 화면을 조금 눕혀 언덕과 사닥다리가 보이게 하고, 언덕 뒤에서는 언덕에 가리지 않게 더 내려다본다
      const hv = this.hillView(p, v0.yaw);
      this.hillE = (this.hillE || 0) + (hv - (this.hillE || 0)) * Math.min(1, dt * 1.8);
      const he = Math.abs(this.hillE) > 0.002 ? this.hillE * Math.max(0, 1 - Math.max(0, v0.zoom - 1.2) / 0.8) : 0;
      const T = this.atHome ? TILT_HOME : TILTS[this.tilt == null ? 1 : this.tilt], tk = Math.min(1, dt * 5);
      if (!this.tiltS || this.tiltHome !== this.atHome) { this.tiltS = { ...T }; this.tiltHome = this.atHome; }
      for (const q of ['e', 'd', 'a', 'k']) this.tiltS[q] += (T[q] - this.tiltS[q]) * tk;
      const TS = this.tiltS;
      const v = { yaw: v0.yaw, zoom: v0.zoom, elev: v0.elev - sky * 0.45 + he + TS.e };
      const near = Math.min(1, v.zoom);
      // 땅이 휘는 세기: 멀리서 볼수록 약하게, 지도 보기에서는 평평하게. 어느 쪽을 보아도 같다 (땅을 동서로도 잘게 나누어서. 2026-12-25)
      this.bendWant = this.atHome ? 0 : BEND_K * TS.k * (1 - (this.mapT || 0)) / Math.max(1, v.zoom) ** 1.6;
      // 내 집 방 안 (2026-12-06): 방에 들어가면 그 방을 가까이, 조금 더 위에서 본다 (방 가운데 쪽으로 반쯤 옮겨 방 하나가 화면에 차게)
      const room = this.atHome && this.homeSpace && this.mode === 'play' && !this.homeSpace.fx && !this.sitting && !this.sliding ? this.homeSpace.roomAt(p) : null;
      this.roomK = (this.roomK || 0) + ((room ? 1 : 0) - (this.roomK || 0)) * Math.min(1, dt * 3);
      if (room) this.roomFocus = { x: (room.x0 + room.x1) / 2, z: (room.z0 + room.z1) / 2, w: room.x1 - room.x0, d: room.z1 - room.z0 };
      const rk = this.roomK, rf = this.roomFocus;
      const ahead = TS.a * near * (1 - rk);
      const fx = rf ? p.x + (rf.x - p.x) * 0.5 * rk : p.x, fz = rf ? p.z + (rf.z - p.z) * 0.5 * rk : p.z;
      // 내 집 2층(2026-12-15): 2층에 있거나 계단을 오르내리면 그 높이만큼 올려 본다
      const liftWant = this.atHome ? Math.max(0, Math.min(UP_Y, this.player.root.position.y > 1 || this.stairing ? this.player.root.position.y : 0)) : 0;
      this.homeLift = (this.homeLift || 0) + (liftWant - (this.homeLift || 0)) * Math.min(1, dt * 5);
      const hUp = Math.max(0, Math.min(1, (-this.hillE - 0.36) / 0.11)); // 진숲 언덕 꼭대기: 가로 화면에서는 조금 물러나 사닥다리 위 구름까지 보이게
      this.wantLook.set(fx - Math.sin(v.yaw) * ahead, 0.6 + (1 - near) * 0.9 + sky * 4.5 - 0.2 * rk + this.homeLift + (this.atHome ? 0 : hillY(p.x, p.z)) + hUp * (this.camera.aspect < 1 ? 4.8 : 5.6), fz - Math.cos(v.yaw) * ahead);
      // 방 크기에 맞춘 거리: 작은 방(8×6)은 처음 거리의 0.5배쯤, 넓은 방은 조금 더 멀리
      const fit = rf ? Math.min(0.72, Math.max(0.46, Math.max(rf.w / 16, rf.d / 11))) : 1;
      const dist = 23.83 * TS.d * (this.camera.aspect < 1 ? 1.25 : 1 + 0.32 * hUp) * (1 + (fit - 1) * rk);
      const up = 15.4 / 23.83 + 0.16 * rk, back = 18.2 / 23.83 - 0.1 * rk; // 방 안에서는 조금 더 내려다본다 (벽에 덜 가리게)
      const base = this.wantPos.set(this.wantLook.x, this.wantLook.y + up * dist, this.wantLook.z + back * dist);
      this.orbit(this.wantLook.clone(), base.clone(), v, this.wantPos, this.wantLook);
      const k = this.rotating || this.turnGoal != null ? 14 : 4;
      this.camPos.lerp(this.wantPos, 1 - Math.exp(-dt * k));
      this.camLook.lerp(this.wantLook, 1 - Math.exp(-dt * Math.max(6, k)));
    } else {
      const a = t * 0.05;
      this.mapT = 0;
      this.camPos.set(Math.sin(a) * 30, 20, Math.cos(a) * 30 + 2);
      this.camLook.set(0, 0, -4);
    }
    if (this.mode !== 'play' || !this.player) this.bendWant = 0; // 놀이는 저마다 카메라가 달라서 평평하게
    this.bendK = this.atHome ? 0 : (this.bendK || 0) + ((this.bendWant || 0) - (this.bendK || 0)) * Math.min(1, dt * 4);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.tickSky(dt);
    // 지도 보기: 바라보는 가운데가 단추에 가리지 않는 칸의 가운데에 오도록 화면을 옮긴다
    this.mapS = (this.mapS || 0) + ((this.mapT || 0) - (this.mapS || 0)) * Math.min(1, dt * 4);
    // 화면 아래를 가리는 판(집 피아노 건반)이 있으면 내 주민이 그 위 빈 곳 가운데에 보이게 화면을 올린다
    this.coverS = (this.coverS || 0) + ((this.coverB || 0) - (this.coverS || 0)) * Math.min(1, dt * 5);
    if (this.mapS > 0.002) {
      const r = this.safeRect();
      const dx = (r.W / 2 - (r.left + r.w / 2)) * this.mapS, dy = (r.H / 2 - (r.top + r.h / 2)) * this.mapS;
      this.camera.setViewOffset(r.W, r.H, dx, dy, r.W, r.H);
    } else if (this.coverS > 1) {
      const el = this.renderer.domElement, W = el.clientWidth || 1, H = el.clientHeight || 1;
      const dy = Math.max(0, Math.min(H * 0.38, (this.coverS - 90) / 2));
      this.camera.setViewOffset(W, H, 0, dy, W, H);
    } else if (this.mode === 'play' && (this.vshift || this.vsS > 0.002)) {
      const el = this.renderer.domElement, W = el.clientWidth || 1, H = el.clientHeight || 1;
      this.vsS = (this.vsS || 0) + ((this.vshift || 0) - (this.vsS || 0)) * Math.min(1, dt * 6);
      this.camera.setViewOffset(W, H, 0, H * this.vsS, W, H);
    } else if (this.mode === 'game' && this.game && this.game.cover) {
      // 놀이 화면의 판과 단추가 가리는 곳(위·아래·왼쪽 px)을 빼고 남은 칸 가운데에 놀이가 보이게 화면을 옮긴다 (새벽 동굴)
      const c = this.game.cover, el = this.renderer.domElement, W = el.clientWidth || 1, H = el.clientHeight || 1;
      const k = Math.min(1, dt * 5);
      this.gcx = (this.gcx || 0) + (-(c.left || 0) / 2 - (this.gcx || 0)) * k;
      this.gcy = (this.gcy || 0) + (Math.max(-H * 0.3, Math.min(H * 0.38, ((c.bottom || 0) - (c.top || 0)) / 2)) - (this.gcy || 0)) * k;
      this.camera.setViewOffset(W, H, this.gcx, this.gcy, W, H);
    } else if (this.camera.view && this.camera.view.enabled) { this.camera.clearViewOffset(); this.gcx = this.gcy = 0; }
    this.fitFar();
    this.underwater(dt);
    const focus = this.mode === 'game' && this.game && this.game.focus ? this.game.focus : (this.mode === 'play' || this.mode === 'game') && this.player && !(this.mapT > 0.05) ? this.player.root.position : this.camLook;
    const sk = this.shadowK || 1;
    const fy = this.atHome ? 0 : this.mode === 'game' && this.game && this.game.focusY ? this.game.focusY : hillY(focus.x, focus.z); // 언덕 위에서는 그림자 칸도 함께 올린다
    // 마을을 걸을 때는 그림자 칸 가운데를 카메라가 바라보는 쪽으로 옮긴다 (화면 안쪽 먼 곳까지 그림자가 닿게, 2026-12-24).
    // 내려다볼수록 덜 옮기고, 멀리서 볼 때도 16m 넘게는 옮기지 않는다 (가까운 곳 그림자가 빠지지 않게)
    let sx = 0, sz = 0;
    if (this.mode === 'play' && !this.atHome) {
      const fx = this.camLook.x - this.camPos.x, fz = this.camLook.z - this.camPos.z, h = Math.hypot(fx, fz), all = Math.hypot(h, this.camLook.y - this.camPos.y) || 1;
      if (h > 0.01) { const k = Math.min(this.sun.shadow.camera.right, 36) * 0.45 * (h / all) / h; sx = fx * k; sz = fz * k; }
    }
    this.sun.position.set(focus.x + sx + 14 * sk, 28 * sk + fy, focus.z + sz + 12 * sk);
    this.sun.target.position.set(focus.x + sx, fy, focus.z + sz);

    // 가리는 물체 흐리게
    // 카메라와 내 주민 사이에 있는 나무·집을 흐리게 (카메라를 어느 쪽으로 돌려도)
    const pp = this.fadeFocus || ((this.mode === 'play' || this.mode === 'game') && this.player ? this.player.root.position : null); // fadeFocus: 내 집 꾸미기에서 보는 방
    let cdx = 0, cdz = 1, cdist = 20;
    if (pp) {
      cdx = this.camPos.x - pp.x; cdz = this.camPos.z - pp.z;
      cdist = Math.hypot(cdx, cdz) || 1;
      cdx /= cdist; cdz /= cdist;
    }
    for (const f of this.fadeables) {
      let want = 1;
      if (pp && f !== this.noFade) {
        for (const [fx, fz, fr] of f.pts || [[f.x, f.z, f.r]]) {
          const rx = fx - pp.x, rz = fz - pp.z;
          const along = rx * cdx + rz * cdz;
          const across = Math.abs(rx * cdz - rz * cdx);
          if (along > -0.5 && along < Math.min(cdist, fr + 7) && across < fr + 0.6) want = f.lo || 0.32;
        }
        // 지붕만 있는 작은 집(보드게임 섬)은 내가 그 안에 들어가도 흐리게
        if (f.near && Math.hypot(f.x - pp.x, f.z - pp.z) < f.near) want = f.lo || 0.32;
      }
      if (Math.abs(f.op - want) > 0.01) {
        f.op += (want - f.op) * Math.min(1, dt * 8);
        for (const mt of f.mats) {
          // 불투명으로 만든 셰이더는 알파를 1로 고정하므로(three.js OPAQUE), 투명으로 바꿀 때는 다시 만들게 한다
          const tr = f.op < 0.99 || mt.userData.base < 1;
          if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
          mt.opacity = f.op * (mt.userData.base ?? 1);
          mt.depthWrite = f.op > 0.99;
        }
      }
    }

    if (this.tapMark && this.tapMark.visible) {
      this.tapMark.userData.life -= dt;
      const l = Math.max(0, this.tapMark.userData.life);
      this.tapMark.material.opacity = l / 0.6;
      this.tapMark.scale.setScalar(1 + (0.6 - l));
      if (l <= 0) this.tapMark.visible = false;
    }
  }

  updatePlayer(dt) {
    const pl = this.player;
    const p = pl.root.position;
    // 친구 관광버스에 탄 동안: 버스 자리에 붙어 간다. 걸어가려고 하면(누르거나 화살표) 내리기 단추를 알려 준다.
    // 버스가 2초 넘게 보이지 않으면(친구가 내렸거나 나갔으면) 그 자리에서 내린다
    if (this.aboard) {
      const veh = this.atHome ? null : this.busOf(this.aboard.h);
      const a = veh && this.busAnchor(veh, this.aboard.s);
      if (a) {
        this.aboard.miss = 0;
        const ax = p.x, az = p.z;
        a.getWorldPosition(p);
        if (this.aboard.on && Math.hypot(p.x - ax, p.z - az) > 8) { this.shiftCam(p.x - ax, p.z - az); if (this.on.onWarpIn) this.on.onWarpIn(regionOf(p.x, p.z)); } // 운전하는 친구가 구역 문을 지났다
        this.aboard.on = true;
        a.getWorldQuaternion(pl.root.quaternion);
        if (pl.pose !== busSitPose) { resetLimbs(pl); pl.pose = busSitPose; }
      } else if ((this.aboard.miss += dt) > 2 || this.atHome) this.leaveBus('gone');
      if (this.aboard) {
        if (this.target || this.keys.size) { this.target = null; if (this.on.onBus) this.on.onBus(true, 'walk'); }
        pl.update(dt, false);
        return;
      }
    }
    // 벤치에 앉거나, 열매를 먹거나, 곤충을 잡거나, 보물을 캐거나, 동물을 돌보거나, 미끄럼틀을 타면 탈것에서 내린다
    if (this.ride && (this.atHome || this.sitting || this.eating || this.netting || this.digging || this.petCare || this.sliding)) this.setRide(0, 'busy');
    if (this.sliding) {
      this.target = null;
      if (this.slideStep(this.sliding, pl, dt)) {
        const sl = this.sliding;
        this.sliding = null;
        if (Math.abs(this.view.play.yaw - sl.setYaw) < 0.01) { this.view.play.yaw = sl.prevYaw; this.viewChanged(); }
        this.say('me', '야호!');
        if (this.on.onSlide) this.on.onSlide('done');
        this.sendHouse(); // 내려선 자리
      } else { pl.update(dt, false); return; }
    }
    if (this.warping) { pl.update(dt, false); return; } // 화면이 바뀌는 동안
    // 2층 집 바깥 계단을 오르내리는 중
    if (this.stairing) {
      const st = this.stairing;
      if (this.stairStep(st, dt)) {
        this.stairing = null;
        this.homeFloor = st.up ? 1 : 0;
        this.resolve(pl.root.position);
        this.sendHouse();
        if (this.on.onFloor) this.on.onFloor(this.homeFloor);
      } else return;
    }
    // 2층 침대 사다리를 오르거나 내려오는 중 (오르다가 움직이려고 하면 되돌아 내려온다)
    if (this.climbing) {
      const c = this.climbing;
      if (c.up && (this.keys.size || (this.target && this.target.pos !== c.out))) c.up = false;
      if (this.climbStep(c, pl, dt)) {
        this.climbing = null;
        if (c.up) { this.restNow(c.spot, c.out); if (c.done) c.done(); }
        else {
          pl.pose = null; resetLimbs(pl);
          pl.root.position.set(c.out.x, this.floorY(), c.out.z);
          pl.root.rotation.set(0, c.spot.climb.yaw + Math.PI, 0);
          this.resolve(pl.root.position);
          this.sendHouse();
        }
      } else { pl.update(dt, false); return; }
    }
    // 벤치에 앉아 있거나 열매를 먹는 중: 움직이려고 하면 일어나서(그만 먹고) 간다
    if (this.sitting) {
      if (this.keys.size || this.target) this.standUp(false, true);
      else {
        if (this.sitting.swing && this.homeSpace) {
          const a = this.homeSpace.rider(this.sitting.swing.id); // 그네 발판을 따라 흔들린다
          if (a) { a.updateWorldMatrix(true, false); a.getWorldPosition(p); a.getWorldQuaternion(pl.root.quaternion); }
        }
        pl.update(dt, false);
        return;
      }
    }
    if (this.eating) {
      if (this.keys.size || this.target) this.cancelEat();
      else { this.tickEat(dt); pl.update(dt, false); return; }
    }
    if (this.petCare) {
      if (this.keys.size || this.target) this.stopPetCare(false);
      else {
        this.petCare.t += dt;
        if (this.petCare.t >= this.petCare.dur) this.stopPetCare(true);
        else { pl.update(dt, false); return; }
      }
    }
    if (this.netting) {
      if (this.netting.hit === null || !(this.keys.size || this.target)) { this.tickNet(dt); pl.update(dt, false); if (this.netting) return; }
      else this.endNet();
    }
    if (this.digging) {
      // 서버에 묻기 전이면 걸어가며 그만둘 수 있다. 물어본 뒤에는 끝까지 판다
      if (this.digging.asked || !(this.keys.size || this.target)) { this.tickDig(dt); pl.update(dt, false); if (this.digging) return; }
      else this.endDig();
    }
    let dx = 0, dz = 0;
    if (this.keys.size) {
      let kx = 0, kz = 0;
      if (this.keys.has('u')) kz -= 1;
      if (this.keys.has('d')) kz += 1;
      if (this.keys.has('l')) kx -= 1;
      if (this.keys.has('r')) kx += 1;
      // 화살표는 지금 보는 방향 기준으로 움직인다
      if (this.keys.has('stick') && this.stick) { kx = this.stick.x; kz = this.stick.y; }
      const yw = this.view.play.yaw, c = Math.cos(yw), sn = Math.sin(yw);
      dx = kx * c + kz * sn;
      dz = -kx * sn + kz * c;
    } else if (this.target) {
      // 다른 섬으로 갈 때는 다리 끝을 차례로 거쳐 간다
      if (this.viaFor !== this.target) {
        if (this.farTarget(p)) { pl.update(dt, false); return; }
        this.viaFor = this.target; this.via = this.planRoute(p, this.target.pos);
      }
      while (this.via.length && Math.hypot(this.via[0].x - p.x, this.via[0].z - p.z) < 0.6) this.via.shift();
      const goal = this.via.length ? this.via[0] : this.target.pos;
      dx = goal.x - p.x;
      dz = goal.z - p.z;
      const d = this.via.length ? 1 : Math.hypot(dx, dz);
      if (d < 0.25) {
        const act = this.target.action;
        this.target = null;
        dx = dz = 0;
        if (act) act();
      }
    }
    const len = Math.hypot(dx, dz);
    let moving = false, moved = 0, yaw0 = pl.root.rotation.y;
    if (len > 0.001) {
      const run = this.isRunning();
      // 물속에서는 천천히 (튜브는 더 천천히), 탈것을 타면 탈것 빠르기
      const top = (inPool(p.x, p.z) ? (this.stroke === 'tube' ? (run ? 3.6 : 2.6) : run ? 4.6 : 3.2) : this.ride ? (this.fuelOut && isEngine(this.ride) ? Math.min(vehSpeed(this.ride), EMPTY_SPEED) : vehSpeed(this.ride)) : (run ? RUN_SPEED : WALK_SPEED)) * (this.hungry && !this.ride ? HUNGRY_SPEED : 1);
      // 발을 떼며 부드럽게 빨라지고, 돌 때는 몸이 먼저 돌며 둥글게 돈다 (2026-12-24). 길 찾아 걷는 때는 길을 벗어나지 않게 곧게 간다
      const free = !!this.keys.size, want = top * (this.keys.has('stick') && this.stick && !run ? this.stick.m : 1);
      if (free) {
        const yawTo = Math.atan2(dx, dz), diff = wrapAng(yawTo - (this.headYaw == null || !(this.spd > 0.4) ? yawTo : this.headYaw));
        this.headYaw = yawTo - diff + Math.sign(diff) * Math.min(Math.abs(diff), dt * (this.ride ? 4.6 : 15));
        const back = Math.abs(diff) > 1.9 ? 0.4 : 1; // 뒤로 홱 돌면 잠깐 늦춘다
        this.spd = (this.spd || 0) + (want * back - (this.spd || 0)) * Math.min(1, dt * (this.ride ? 3.4 : 11));
        dx = Math.sin(this.headYaw) * len; dz = Math.cos(this.headYaw) * len;
      } else { this.spd = (this.spd || 0) + (want - (this.spd || 0)) * Math.min(1, dt * (this.ride ? 4 : 11)); this.headYaw = null; }
      const speed = Math.max(0.6, this.spd);
      const before = p.clone();
      // 눌러서 가는 마지막 목적지는 지나치지 않게 (탈것처럼 빠르면 한 번에 가는 거리가 도착 범위보다 길어 앞뒤로 흔들린다)
      const stepLen = !this.keys.size && this.target && !(this.via && this.via.length) ? Math.min(speed * dt, len) : speed * dt;
      p.x += (dx / len) * stepLen;
      p.z += (dz / len) * stepLen;
      this.resolve(p);
      moved = before.distanceTo(p);
      if (!this.atHome && (this.keys.size || (this.target && this.target.tap))) { const door = crossed(before, p); if (door) { this.passDoor(door); pl.update(dt, false); return; } }
      pl.root.rotation.y = turn(pl.root.rotation.y, Math.atan2(dx, dz), dt * (this.ride ? 7 : 12));
      moving = moved > stepLen * 0.25;
      if (this.target) {
        this.stuck = moving ? 0 : (this.stuck || 0) + dt;
        if (this.stuck > 0.5) {
          const act = this.target.action;
          const close = this.target.pos.distanceTo(p) < (this.target.reach || 2.2); // 방 스위치는 가구에 막혀도 같은 방이면 누른다
          this.target = null;
          this.stuck = 0;
          if (act && close) act();
        }
      }
      if (moving && this.on.onMove) this.on.onMove();
    } else if (this.spd > 0.5 && this.headYaw != null) {
      // 손을 떼면 한 걸음 미끄러지듯 멈춘다 (탈것은 조금 더)
      this.spd *= Math.exp(-dt * (this.ride ? 4.2 : 13));
      p.x += Math.sin(this.headYaw) * this.spd * dt;
      p.z += Math.cos(this.headYaw) * this.spd * dt;
      const b4 = this.spd * dt;
      this.resolve(p);
      moved = this.ride ? b4 : 0;
    } else { this.spd = 0; this.headYaw = null; }
    this.followTick(dt, moving, pl.root.rotation.y);
    this.strideTick(dt, moving, pl, p, yaw0);
    // 도착해서 앉거나 누웠으면 그 자리 높이를 그대로 둔다 (물 높이 맞추기를 건너뛴다)
    if (this.sitting) { pl.update(dt, false); return; }
    // 탈것을 탄 채 수영장 물에 들어가면 내린다
    if (this.ride && inPool(p.x, p.z)) this.setRide(0, 'pool');
    if (this.leashItem) { // 산책: 걸은 거리를 재고, 탈것이나 물에서는 목줄을 놓는다
      if (this.ride || this.aboard) this.leashPet(null, 'ride');
      else if (inPool(p.x, p.z)) this.leashPet(null, 'pool');
      else if (!this.petOf('me', this.leashItem)) this.leashPet(null, 'gone');
      else if (moving && moved < 1) {
        this.leashM += moved;
        if (!this.leashDone && this.leashM >= WALK_GOAL) { this.leashDone = true; if (this.on.onWalked) this.on.onWalked(this.leashItem); }
      }
    }
    this.swimTick(pl, p, moving, dt, this);
    const run = this.isRunning();
    if (this.ride) {
      const steer = Math.max(-1, Math.min(1, wrapAng(pl.root.rotation.y - yaw0) / Math.max(dt, 1e-3) / 3));
      spinRide(pl, moved, steer, dt);
      if (this.on.onRideMove) this.on.onRideMove(this.ride, moved / Math.max(dt, 1e-3) / vehSpeed(this.ride)); // 엔진 소리 (2026-12-09)
      if (moved > 0 && moved < 2 && !this.atHome && isEngine(this.ride) && this.on.onDrive) this.on.onDrive(moved); // 기름: 달린 거리 (2026-12-25)
    }
    pl.update(dt, moving && !this.ride, run && moving ? 2.0 : 1.2);
    // 발소리 (2026-12-09): 한 걸음마다 한 번. 탈것을 탔거나 헤엄치거나 뛰어오른 동안에는 없다
    if (moving && !this.ride && !(pl.jumpT > 0) && this.on.onStep) {
      const k = Math.floor(pl.walk / (this.swim ? Math.PI * 2 : Math.PI)); // 헤엄칠 때는 팔을 한 번 저을 때마다 첨벙
      if (k !== this.stepK) { this.stepK = k; this.on.onStep(this.swim ? 'water' : this.surfaceAt(p.x, p.z), run); }
    }
    // 달리기를 켜고 끄면 친구들에게 다시 알린다 (친구 화면에서도 같은 빠르기로)
    if (this.net.moving && (!!this.net.run !== run || (this.net.v || 0) !== this.rideNow() || (this.net.vl || '') !== (this.rideNow() ? this.rideLookNow() : '') || (this.net.vx || '') !== this.rideSkipNow())) this.reportMove(this.net.tx, this.net.tz);
    // 친구들에게 알리기: 자판으로 걸을 때는 조금 앞을 목표로 자주, 멈추면 한 번
    if (this.keys.size && len > 0.001) {
      const ahead = this.ride ? vehSpeed(this.ride) * 0.45 : run ? 3.8 : 2.4;
      const far = ahead * (this.stick && !run && !this.ride ? this.stick.m : 1);
      if (!this.net.moving || this.time - this.net.sent > 0.4) this.reportMove(p.x + (dx / len) * far, p.z + (dz / len) * far);
    } else if (this.net.moving && !this.target) {
      this.reportStop();
    }

    // 가까운 문
    let best = null, bd = 2.6;
    const fl = this.atHome && this.homeFloor === 1 ? 1 : 0; // 내 집 2층에서는 2층 것(계단 내려가기)만
    for (const d of this.doors) {
      if ((d.floor || 0) !== fl) continue;
      const dist = Math.hypot(d.pos.x - p.x, d.pos.z - p.z);
      if (dist < bd) { bd = dist; best = d; }
    }
    if (best !== this.nearDoor) {
      this.nearDoor = best;
      this.on.onNearDoor && this.on.onNearDoor(best);
    }
    if (best && this.on.placePrompt) {
      const v = best.pos.clone();
      v.y = 3.0 + (best.floor === 1 ? UP_Y : best.pos.y || 0) - bendDrop(v.x, v.z); // 2층 계단 알림은 2층 높이에
      v.project(this.camera);
      this.on.placePrompt((v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h);
    }
  }

  // 걷는 모습 다듬기 (2026-12-24): 돌 때 몸이 안쪽으로 살짝 기울고, 달리면 발밑에 흙먼지가 폴폴 난다.
  strideTick(dt, moving, pl, p, yaw0) {
    const turnV = wrapAng(pl.root.rotation.y - yaw0) / Math.max(dt, 1e-3);
    const lean = moving && !this.swim && !this.atHome ? Math.max(-0.13, Math.min(0.13, -turnV * (this.ride ? 0.05 : 0.022) * Math.min(1, (this.spd || 0) / 6))) : 0;
    this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * Math.min(1, dt * 9);
    pl.root.rotation.z = Math.abs(this.lean) < 0.002 ? 0 : this.lean;
    // 흙먼지
    if (moving && !this.ride && !this.swim && !this.atHome && this.isRunning() && groundY(p.x, p.z) > -0.05) {
      this.dustT = (this.dustT || 0) - dt;
      if (this.dustT <= 0) { this.dustT = 0.13; this.puff(p); }
    }
    if (this.dust) for (const d of this.dust) {
      if (d.life <= 0) continue;
      d.life -= dt;
      const k = 1 - Math.max(0, d.life) / 0.5;
      d.m.scale.setScalar(0.16 + k * 0.26);
      d.m.position.y = d.y + 0.08 + k * 0.22;
      d.m.material.opacity = 0.55 * (1 - k);
      if (d.life <= 0) d.m.visible = false;
    }
  }
  puff(p) {
    if (!this.dust) {
      const g = new THREE.IcosahedronGeometry(1, 1);
      this.dust = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#FFF6E2', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; this.scene.add(m); return { m, life: 0, y: 0 }; });
    }
    const d = this.dust.find((q) => q.life <= 0);
    if (!d) return;
    this.dustS = -(this.dustS || 1);
    const yaw = this.player.root.rotation.y;
    d.y = groundY(p.x, p.z);
    d.m.position.set(p.x - Math.sin(yaw) * 0.32 + Math.cos(yaw) * 0.16 * this.dustS, d.y + 0.08, p.z - Math.cos(yaw) * 0.32 - Math.sin(yaw) * 0.16 * this.dustS);
    d.life = 0.5;
    d.m.visible = true;
  }

  // 발밑이 무엇인지 (발소리): 'sand' 바닷가 마을 모래밭, 'wood' 무역 항구 나무 부두, '' 그 밖 (풀, 흙, 돌길, 집 안)
  surfaceAt(x, z) {
    if (this.atHome) return '';
    if (onHarbor(x, z)) return 'wood';
    if (groundY(x, z) < -0.05) return 'sand'; // 갯벌 펄 (발소리는 모래밭과 같은 사각사각)
    const I = POOL_ISLE;
    if (Math.hypot(x - I.x, z - I.z) < I.r && !(Math.abs(x - POOL.x) < POOL.hw + POOL.deck + 0.3 && Math.abs(z - POOL.z) < POOL.hd + POOL.deck + 0.3)) return 'sand';
    return '';
  }
  celebrate() { if (this.player) this.player.celebrate(); }
  // 잠깐 하늘을 올려다보기 (불꽃놀이)
  lookUp(sec = 4.5) { this.lookUpT = Math.max(this.lookUpT || 0, sec); }
  // 지금 보는 쪽으로 d만큼 앞 (땅 위)
  aheadOf(d) {
    const p = this.player.root.position, yw = this.view.play.yaw;
    return { x: p.x - Math.sin(yw) * d, z: p.z - Math.cos(yw) * d };
  }

  // 영법 고르기: 'free' 자유형, 'back' 배영, 'fly' 접영, 'tube' 튜브 (d: 튜브 모양 번호)
  setStroke(s, d = 0) {
    this.stroke = STROKES.includes(s) || s === 'tube' ? s : 'free';
    this.tubeD = Number.isInteger(d) && d >= 0 && d < TUBES.length ? d : 0;
  }
  // 수영장: 물에 들어가면 머리와 어깨만 나오게 낮추고 헤엄친다 (나와 친구 모두). st에 swim, rip을 기억한다
  swimTick(av, pos, moving, dt, st) {
    if (!this.pool) return;
    const sw = inPool(pos.x, pos.z);
    if (sw !== !!st.swim) {
      st.swim = sw;
      if (sw) {
        this.pool.splash(pos.x, pos.z);
        if (st === this && this.on.onSplash) this.on.onSplash();
        if (!av.pose) av.pose = swimPose;
      } else if (av.pose === swimPose || av.pose === tubePose) { av.pose = null; resetLimbs(av); setTube(av, null); }
      if (st !== this) this.drawRemoteTag(st);
      else if (this.on.onSwim) this.on.onSwim(sw);
    }
    if (st === this) { av.stroke = this.stroke; av.tubeD = this.tubeD; }
    av.swimMoving = moving;
    // 튜브: 물에 있을 때만 붙이고, 자세도 튜브에 앉은 모습으로 바꾼다
    const tube = sw && av.stroke === 'tube';
    setTube(av, tube ? av.tubeD | 0 : null);
    if (sw && (av.pose === swimPose || av.pose === tubePose)) {
      const want = tube ? tubePose : swimPose;
      if (av.pose !== want) { av.pose = want; resetLimbs(av); }
    }
    const sea = sw ? waterDY(pos.x, pos.z) : 0; // 바다는 물이 비쳐 보이지 않아서 몸을 조금 더 띄운다
    const wy = sw ? sea + (sea && !tube ? 0.28 : 0) + (tube ? TUBE_Y + Math.sin(this.time * 2.1 + (st === this ? 0 : 1.7)) * 0.03 : SWIM_Y)
      : st === this && this.atHome ? this.floorY() : st !== this && st.inHouse ? (st.hf === 1 ? UP_Y : 0) : groundY(pos.x, pos.z); // 갯벌 펄 위에서는 펄 높이에, 내 집 2층에서는 2층 높이에
    // 진숲 언덕에서는 땅 높이를 바로 따라간다 (비탈을 달려도 발이 땅에 묻히지 않게)
    if (!sw && !(st === this ? this.atHome : st.inHouse) && hillY(pos.x, pos.z) > 0) pos.y = wy;
    else pos.y += (wy - pos.y) * Math.min(1, dt * 6);
    if (Math.abs(pos.y) < 0.002) pos.y = 0;
    if (tube && st === this) this.tubeBump(pos, dt);
    if (sw) {
      st.rip = (st.rip || 0) - dt;
      if (st.rip <= 0) { this.pool.ripple(pos.x, pos.z, moving ? 1 : 0.7); st.rip = moving ? 0.35 : 1.2; }
    }
  }
  // 튜브끼리 부딪히기: 친구 튜브에 닿으면 서로 밀려나며 통 튄다 (내 화면에서는 내가 밀려난다)
  tubeBump(pos, dt) {
    this.bumpCd = Math.max(0, (this.bumpCd || 0) - dt);
    if (!this.remotes) return;
    for (const r of this.remotes.values()) {
      const av = r.av;
      if (!av || !av._tube || r.inHouse || this.atHome) continue;
      const q = av.root.position, dx = pos.x - q.x, dz = pos.z - q.z, d = Math.hypot(dx, dz), m = 1.2;
      if (d < 0.01 || d >= m) continue;
      const k = (m - d) / d;
      pos.x += dx * k * 0.8;
      pos.z += dz * k * 0.8;
      if (!inPool(pos.x, pos.z, 0.3)) { pos.x -= dx * k * 0.8; pos.z -= dz * k * 0.8; }
      if (this.bumpCd <= 0) {
        this.bumpCd = 0.7;
        const me = this.player && this.player._tube;
        if (me) me.bump = 1;
        av._tube.bump = 1;
        if (this.pool) this.pool.splash((pos.x + q.x) / 2, (pos.z + q.z) / 2);
        if (this.on.onTubeBump) this.on.onTubeBump();
      }
    }
  }
}

function turn(cur, want, k) {
  let d = want - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return cur + d * Math.min(1, k);
}
const wrapAng = (a) => Math.atan2(Math.sin(a), Math.cos(a));
