// 진숲 어린이 마을 — 마을 동물들: 하늘을 나는 새, 길을 걷는 강아지와 고양이
// 동물도 기기 시각으로 움직여서 친구 화면에서도 거의 같은 자리를 걷는다. 누르면 쓰다듬을 수 있다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeStatic, mergeGeos, mergeColored } from './merge.js';
import { inPool } from './pool.js';
import { PET_ITEMS, PET_IDS } from './pets-data.js';
import { groundY } from './isles.js';
import { UP_Y } from './homeitems.js';
import { dressPet, undress, flapWear, Leash, collarPoint, fitOf } from './petwear.js';
import { cleanWear, TRICK } from './petwear-data.js';

const TAU = Math.PI * 2;
// 부품 색을 꼭짓점 색으로 합쳐 한 번에 그리는 재질 (그림·빛나는 재질은 따로 합친다)
const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
function merge(g) { mergeColored(g, VC); mergeStatic(g); }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
}
const ball = (r, mat, x, y, z, seg = 12, cast) => mesh(new THREE.SphereGeometry(r, seg, Math.max(8, (seg * 0.66) | 0)), mat, x, y, z, cast);
function rod(a, b, r, mat, seg = 6) {
  const d = V().subVectors(b, a);
  const o = mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), mat);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return o;
}
function turn(cur, want, k) {
  let d = want - cur;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return cur + d * Math.min(1, k);
}

// 걷는 길: 닫힌 꺾은선. at(d)는 길을 따라 d만큼 간 자리와 방향
class Route {
  constructor(pts) {
    this.pts = pts;
    this.cum = [0];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      this.cum.push(this.cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    this.total = this.cum[pts.length];
  }
  at(d, out) {
    d = ((d % this.total) + this.total) % this.total;
    let i = 0;
    while (i < this.pts.length - 1 && this.cum[i + 1] < d) i++;
    const a = this.pts[i], b = this.pts[(i + 1) % this.pts.length];
    const seg = this.cum[i + 1] - this.cum[i] || 1;
    const k = (d - this.cum[i]) / seg;
    out.x = a[0] + (b[0] - a[0]) * k;
    out.z = a[1] + (b[1] - a[1]) * k;
    out.h = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return out;
  }
}
const circle = (cx, cz, r, n = 28) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
const backAndForth = (pts) => [...pts, ...pts.slice(1, -1).reverse()];

const PETS = [
  { kind: 'dog', name: '누렁이', coat: '#E3B26B', ear: '#B9803D', collar: '#EF6461', route: circle(0, -2.5, 4.75, 32), speed: 1.0, ph: 0 },
  { kind: 'cat', name: '나비', coat: '#F4A65C', ear: '#E08A3C', route: backAndForth([[0.3, 3.5], [0.3, 10.3], [-3, 11.7], [-4.8, 12.5]]), speed: 0.8, ph: 7 },
  { kind: 'dog', name: '흰둥이', coat: '#FFF6E6', ear: '#C9A27A', collar: '#5FA9E0', route: circle(0, 52.5, 3.6, 30), speed: 1.15, ph: 3 },
  { kind: 'cat', name: '회색이', coat: '#A9AEB6', ear: '#8A8F98', route: backAndForth([[0.35, -7.4], [0.35, -17.0]]), speed: 0.75, ph: 11 },
];
const CYCLE = 15, WALK = 10; // 15초마다 10초 걷고 5초 쉰다

// 고양이 (2026년 12월 6일 새로 만듦: 예전에는 강아지와 같은 몸에 귀만 달라서 '더 고양이답게' 해 달라는 이야기를 들었다).
// 날씬한 몸과 엉덩이 근육, 가는 다리와 동그란 발, 볼이 통통한 넓적한 얼굴, 수염 패드 둘과 작은 분홍 세모 코, 수염,
// 아몬드 모양 눈과 세로로 길쭉한 눈동자, 안쪽이 분홍인 납작한 세모 귀, 물음표처럼 끝이 말린 긴 꼬리, 목걸이 방울.
// 품종 모양(d.look)은 예전과 같은 이름을 쓴다: stripes(태비 줄무늬)·mark(이마 M자)·chest(가슴과 배)·mitts(흰 발)·points(샴·랙돌의 진한 얼굴·귀·발·꼬리)
// ·fluff 'puff'(목둘레 긴 털과 통통한 볼)·tail 'fluffy'·eye(눈 색)·muzzle(수염 패드 색)·earS(귀 크기)·wide·leg·len·snout(짧으면 납작한 얼굴)
function makeCat(d) {
  const L = d.look || {};
  const H = 0.25 * (L.leg || 1); // 엉덩이 높이 (몸에 비해 다리가 짧은 편)
  const len = L.len || 1, wide = L.wide || 1, puff = L.fluff === 'puff';
  const coat = toon(d.coat), dark = toon('#231E1E');
  const pointC = L.points ? toon(L.points) : null;
  const legC = pointC || coat, pawC = L.mitts ? toon(L.mitts) : legC, tailC = pointC || coat;
  const earC = pointC || toon(d.ear || d.coat);
  const padC = toon(L.muzzle || '#FFF6E8');
  const lum = (hex) => { const c = new THREE.Color(hex); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; };
  const noseC = toon(L.nose || (L.points ? '#3A2A24' : lum(d.coat) < 0.25 ? '#3B3131' : lum(d.coat) < 0.5 ? '#7E6E72' : '#EE97A3'));
  const inEar = toon(lum(d.coat) < 0.25 ? '#C98F96' : '#F2AEB6');
  const whiskC = toon('#FBF8F2');
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const bw = 0.135 * wide, bh = 0.14 * wide, bl = 0.33 * len;
  const ty = H + 0.075;
  const torsoG = new THREE.Group();
  const shell = (c, sx, sy, sz, x, y, z, g = torsoG) => { const m = ball(1, c, x, y, z, 12); m.scale.set(sx, sy, sz); g.add(m); return m; };
  shell(coat, bw, bh, bl, 0, ty, 0);
  shell(coat, bw * 0.95, bh * 1.02, bl * 0.42, 0, ty + 0.02, bl * 0.55); // 가슴과 어깨 (조금 높다)
  for (const s of [-1, 1]) shell(coat, bw * 0.55, bh * 0.85, bl * 0.4, s * bw * 0.55, ty - 0.01, -bl * 0.55); // 엉덩이 근육
  if (L.chest) {
    shell(toon(L.chest), bw * 0.72, bh * 0.75, bl * 0.36, 0, ty - bh * 0.1, bl * 0.72);
    shell(toon(L.chest), bw * 0.8, bh * 0.55, bl * 0.72, 0, ty - bh * 0.48, bl * 0.06);
  }
  if (L.stripes) { // 태비 줄무늬: 등과 옆구리를 감싸는 가는 띠
    const sc = toon(L.stripes);
    for (const k of [-0.7, -0.48, -0.26, -0.04, 0.18, 0.4]) {
      const f = Math.sqrt(1 - k * k);
      shell(sc, bw * f * 1.05, bh * f * 0.9, 0.018, 0, ty + bh * f * 0.24, bl * k);
    }
    for (const s of [-1, 1]) shell(sc, bw * 0.5, bh * 0.75, 0.016, s * bw * 0.62, ty - 0.01, -bl * 0.55).rotation.y = s * 0.5; // 엉덩이 줄
  }
  if (puff) shell(coat, 0.15 * wide, 0.14, 0.11, 0, H + 0.17, bl * 0.78); // 목둘레 긴 털
  if (puff && L.chest) shell(toon(L.chest), 0.12 * wide, 0.11, 0.07, 0, H + 0.13, bl * 0.88);
  if (d.collar) {
    const c = mesh(new THREE.TorusGeometry(0.085 * wide, 0.018, 6, 18), toon(d.collar), 0, H + 0.19, bl * 0.86);
    c.rotation.x = Math.PI / 2 + 0.55;
    torsoG.add(c);
    torsoG.add(ball(0.022, toon('#F2C14E'), 0, H + 0.115, bl * 0.86 + 0.07, 8)); // 방울
  }
  merge(torsoG);
  body.add(torsoG);
  // 머리: 앞에서 보면 아래(볼)가 넓은 둥근 얼굴
  const head = new THREE.Group();
  head.position.set(0, H + 0.245, bl * 0.98);
  const hw = puff ? 1.12 : 1, flat = Math.max(0.45, L.snout || 1); // 페르시안은 얼굴이 납작하다
  shell(coat, 0.15 * hw, 0.13, 0.13, 0, 0, 0, head);
  for (const s of [-1, 1]) shell(coat, 0.075 * hw, 0.065, 0.07, s * 0.08 * hw, -0.045, 0.045, head); // 통통한 볼
  if (pointC) shell(pointC, 0.1, 0.085, 0.07, 0, -0.035, 0.07, head); // 샴·랙돌: 얼굴 가운데 진한 무늬
  const fz = 0.12 + 0.012 * flat; // 얼굴 앞면
  // 수염 패드 둘과 턱, 코, 입
  for (const s of [-1, 1]) shell(padC, 0.034, 0.028, 0.026 * flat + 0.01, s * 0.024, -0.05, fz - 0.006, head);
  shell(padC, 0.026, 0.02, 0.022, 0, -0.078, fz - 0.02, head);
  const nose = mesh(new THREE.ConeGeometry(0.017, 0.02, 3), noseC, 0, -0.026, fz + 0.012);
  nose.rotation.set(Math.PI / 2 + 0.4, Math.PI, 0); // 아래를 가리키는 세모
  nose.scale.set(1.1, 1, 0.7);
  head.add(nose);
  head.add(rod(V(0, -0.036, fz + 0.016), V(0, -0.05, fz + 0.019), 0.0035, dark));
  for (const s of [-1, 1]) {
    // 수염: 볼에서 양옆으로 세 가닥
    for (const k of [-1, 0, 1]) head.add(rod(V(s * 0.04, -0.048 + k * 0.009, fz), V(s * 0.16, -0.042 + k * 0.026, fz - 0.035), 0.0028, whiskC));
    // 눈: 아몬드 모양에 세로로 길쭉한 눈동자와 반짝이는 점
    const ex = s * 0.058, ey = 0.018, ez = fz - 0.012 - (puff ? 0 : 0.004);
    const eye = ball(1, toon(L.eye || '#C9B93C'), ex, ey, ez, 12, false);
    eye.scale.set(0.034 * (puff ? 1.1 : 1), 0.028 * (puff ? 1.15 : 1), 0.018);
    eye.rotation.set(0, s * 0.3, s * 0.22);
    head.add(eye);
    const pu = ball(1, dark, ex + s * 0.004, ey, ez + 0.012, 8, false);
    pu.scale.set(0.009, 0.024, 0.008);
    pu.rotation.y = s * 0.3;
    head.add(pu);
    head.add(ball(0.0075, toon('#FFFFFF'), ex + s * 0.012, ey + 0.012, ez + 0.016, 6, false));
    // 귀: 납작한 세모, 안쪽은 분홍
    const es = L.earS || 1;
    const ear = mesh(new THREE.ConeGeometry(0.072 * es, 0.135 * es, 12), earC, s * 0.078 * hw, 0.112 + 0.045 * (es - 1), -0.01);
    ear.scale.z = 0.5;
    ear.rotation.set(-0.08, s * 0.12, -s * 0.3);
    head.add(ear);
    const ein = mesh(new THREE.ConeGeometry(0.047 * es, 0.092 * es, 12), inEar, s * 0.077 * hw, 0.103 + 0.04 * (es - 1), 0.008);
    ein.scale.z = 0.32;
    ein.rotation.copy(ear.rotation);
    head.add(ein);
    if (L.stripes) shell(toon(L.stripes), 0.012, 0.03, 0.008, s * 0.115 * hw, -0.005, 0.06, head).rotation.set(0, s * 0.9, s * 0.9); // 볼의 줄
  }
  if (L.mark) for (const x of [-0.034, 0, 0.034]) shell(toon(L.stripes), 0.009, 0.035, 0.01, x, 0.085, 0.095, head).rotation.x = -0.7; // 이마 M자 무늬
  if (puff) shell(coat, 0.17 * hw, 0.08, 0.09, 0, -0.07, -0.02, head); // 얼굴 둘레 긴 털
  merge(head);
  head.scale.setScalar(1.24); // 몸에 비해 머리가 크다 (귀엽게. 2026-12-09에 1.12에서 키웠다)
  body.add(head);
  // 다리: 가늘고 곧다. 대각선 두 짝씩 함께 움직인다 (앞왼+뒤오, 앞오+뒤왼)
  const lr = puff ? 1.3 : 1;
  const legGeo = new THREE.CylinderGeometry(0.042 * lr, 0.037 * lr, H, 10); // 2026-12-09 조금 통통하게 (예전 0.035·0.03)
  const legs = [];
  for (const pair of [[[-1, 1], [1, -1]], [[1, 1], [-1, -1]]]) {
    const g = new THREE.Group();
    g.position.y = H;
    for (const [sx, sz] of pair) {
      const x = sx * 0.085 * wide, z = sz * 0.2 * len;
      g.add(mesh(legGeo, legC, x, -H / 2, z));
      const paw = ball(1, pawC, x, -H + 0.022, z + 0.015, 10);
      paw.scale.set(0.045 * lr, 0.028, 0.055 * lr);
      g.add(paw);
    }
    merge(g);
    body.add(g);
    legs.push(g);
  }
  // 꼬리: 엉덩이에서 뒤로 나와 위로 올라가 끝이 앞으로 살짝 말린다 (물음표 모양)
  const tail = new THREE.Group();
  tail.position.set(0, ty + 0.03, -bl * 0.95);
  const tr = L.tail === 'fluffy' ? 0.048 : 0.026;
  const pts = [V(0, 0, 0), V(0, 0.07, -0.11), V(0, 0.2, -0.17), V(0, 0.33, -0.15), V(0, 0.4, -0.08)];
  for (let i = 0; i < pts.length - 1; i++) {
    const r0 = tr * (1 - i * 0.08), r1 = tr * (1 - (i + 1) * 0.08);
    tail.add(rod(pts[i], pts[i + 1], (r0 + r1) / 2, tailC));
    tail.add(ball(r1 * 1.02, tailC, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z, 8));
  }
  if (L.stripes) for (const [a, b] of [[1, 2], [2, 3], [3, 4]]) {
    const m = pts[a].clone().lerp(pts[b], 0.5);
    tail.add(ball(tr * 0.86 + 0.004, toon(L.stripes), m.x, m.y, m.z, 8));
  }
  merge(tail);
  body.add(tail);
  return { root, body, head, legs, tail, H };
}

// 개(와 2026-12-06 전의 고양이). d.look이 있으면 품종 모양 (값은 js/pets-data.js 맨 위 설명). 없으면 처음 모양 그대로
function makePet(d) {
  if (d.kind === 'cat') return makeCat(d);
  const cat = d.kind === 'cat';
  const L = d.look || {};
  const H = (cat ? 0.32 : 0.38) * (L.leg || 1); // 엉덩이 높이
  const len = L.len || 1, wide = L.wide || 1;
  const coat = toon(d.coat), dark = toon('#2E2A2A'), cream = toon(L.muzzle || '#FFF3DA');
  const headC = L.head ? toon(L.head) : coat;
  const pointC = L.points ? toon(L.points) : null; // 샴, 랙돌: 귀·얼굴·다리·꼬리가 진하다
  const legC = pointC || (L.legC ? toon(L.legC) : coat);
  const pawC = L.mitts ? toon(L.mitts) : legC;
  const tailC = pointC || (L.tailC ? toon(L.tailC) : coat);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const bw = (cat ? 0.17 : 0.2) * wide, bh = (cat ? 0.16 : 0.19) * wide, bl = (cat ? 0.34 : 0.36) * len;
  const ty = H + 0.08;
  const torsoG = new THREE.Group();
  const torso = ball(1, coat, 0, ty, 0, 14);
  torso.scale.set(bw, bh, bl);
  torsoG.add(torso);
  const shell = (c, sx, sy, sz, x, y, z, g = torsoG) => { const m = ball(1, c, x, y, z, 12); m.scale.set(sx, sy, sz); g.add(m); return m; };
  if (L.saddle) shell(toon(L.saddle), bw * 1.04, bh * 0.72, bl * 0.82, 0, ty + bh * 0.32, -bl * 0.06); // 등 무늬
  if (L.chest) { // 가슴(과 고양이는 배) 무늬
    shell(toon(L.chest), bw * 0.8, bh * 0.78, bl * 0.42, 0, ty - bh * 0.15, bl * 0.62);
    if (cat) shell(toon(L.chest), bw * 0.86, bh * 0.6, bl * 0.72, 0, ty - bh * 0.45, bl * 0.08);
  }
  if (L.stripes) { // 태비 줄무늬: 등과 옆구리를 감싸는 띠
    const sc = toon(L.stripes);
    for (const k of [-0.62, -0.36, -0.1, 0.16, 0.42]) {
      const f = Math.sqrt(1 - k * k);
      shell(sc, bw * f * 1.04, bh * f * 0.88, 0.024, 0, ty + bh * f * 0.22, bl * k);
    }
  }
  if (L.fluff === 'skirt') { // 바닥까지 늘어진 긴 털 (말티즈, 요크셔테리어): 몸 가운데서 시작해 아래로 살짝 퍼진다
    const prof = [[0, 0], [0.86, 0], [1.02, 0.05], [1.07, 0.2], [1.0, 0.55], [0.93, 0.84], [0.62, 1], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y));
    const sk = mesh(new THREE.LatheGeometry(prof, 18), toon(L.skirt || d.coat), 0, 0.06, -bl * 0.04);
    sk.scale.set(bw * 1.02, ty - 0.06, bl * 0.93);
    torsoG.add(sk);
  }
  if (L.fluff === 'curly') { // 곱슬 털: 몸 위에 작은 털 뭉치
    const n = 18;
    for (let i = 0; i < n; i++) {
      const el = Math.asin(1 - (i + 0.5) / n * 1.55); // 위에서 옆구리 아래까지
      const az = i * 2.39996;
      const r = 0.07 * wide;
      shell(coat, r, r, r, Math.cos(el) * Math.sin(az) * bw * 0.92, ty + Math.sin(el) * bh * 0.92, Math.cos(el) * Math.cos(az) * bl * 0.92);
    }
  }
  if (L.fluff === 'mane') shell(coat, 0.23 * wide, 0.21, 0.17, 0, H + 0.2, bl * 0.62); // 목둘레 갈기 (포메라니안)
  if (L.fluff === 'puff') shell(coat, 0.16 * wide, 0.15, 0.12, 0, H + 0.18, bl * 0.66); // 목둘레 긴 털 (페르시안, 랙돌)
  if (L.fluff === 'puff' && L.chest) shell(toon(L.chest), 0.13 * wide, 0.12, 0.08, 0, H + 0.14, bl * 0.76);
  if (d.collar) {
    const c = mesh(new THREE.TorusGeometry(0.12 * wide, 0.024, 6, 18), toon(d.collar), 0, H + 0.2, 0.27 * len);
    c.rotation.x = Math.PI / 2 + 0.5;
    torsoG.add(c);
  }
  merge(torsoG);
  body.add(torsoG);
  // 머리
  const head = new THREE.Group();
  head.position.set(0, H + 0.3, bl * (cat ? 0.912 : 0.972));
  const hr = cat ? 0.17 : 0.19;
  const skull = ball(hr, headC, 0, 0, 0, 14);
  if (L.fluff === 'puff') skull.scale.set(1.14, 1, 1); // 볼이 통통
  head.add(skull);
  // 얼굴이 털에 묻히지 않게 눈·코를 앞으로 낸다 (비숑, 포메라니안)
  const fz = L.round ? 0.075 : L.fluff === 'mane' ? 0.02 : 0;
  if (L.round) shell(coat, 0.26, 0.25, 0.25, 0, 0.03, -0.02, head); // 솜뭉치 같은 둥근 머리
  if (L.fluff === 'mane') shell(coat, 0.22, 0.2, 0.17, 0, -0.03, -0.07, head);
  const earS = L.earS || 1;
  const earC = pointC || (cat ? headC : toon(d.ear));
  const ears = L.ears || (cat ? 'up' : 'drop');
  for (const s of [-1, 1]) {
    if (cat) {
      const e = mesh(new THREE.ConeGeometry(0.07 * earS, 0.15 * earS, 4), earC, s * 0.1, 0.17 + (earS - 1) * 0.05, -0.01);
      e.rotation.z = -s * 0.25;
      head.add(e);
    } else if (ears === 'up') { // 선 귀 (웰시코기, 진돗개, 요크셔테리어, 포메라니안)
      const e = mesh(new THREE.ConeGeometry(0.07 * earS, 0.16 * earS, 4), earC, s * 0.105, 0.15 + 0.07 * earS, -0.015);
      e.rotation.set(0.15, 0, -s * 0.3);
      head.add(e);
    } else if (ears === 'long') { // 길게 늘어진 귀 (비글, 닥스훈트, 골든 리트리버)
      shell(earC, 0.06, 0.19, 0.055, s * 0.178, -0.06, -0.01, head).rotation.z = s * 0.15;
    } else if (ears === 'fluff') { // 긴 털이 덮인 귀 (말티즈)
      shell(earC, 0.08, 0.2, 0.07, s * 0.17, -0.08, -0.02, head).rotation.z = s * 0.2;
    } else if (ears === 'curly') { // 곱슬 털 뭉치 귀 (푸들)
      for (const [x, y, z] of [[0.18, 0.0, -0.02], [0.2, -0.08, -0.01], [0.19, -0.16, 0]]) shell(earC, 0.065, 0.065, 0.065, s * x, y, z, head);
    } else if (ears !== 'hidden') {
      const e = ball(1, earC, s * 0.17, 0.0, -0.02, 10);
      e.scale.set(0.06, 0.13, 0.045);
      e.rotation.z = s * 0.35;
      head.add(e);
    }
    if (L.eye) { // 고양이 눈동자 색
      head.add(ball(0.036, toon(L.eye), s * 0.075, 0.05, 0.14 + fz, 8, false));
      shell(dark, 0.012, 0.024, 0.012, s * 0.075, 0.05, 0.172 + fz, head);
    } else {
      // 눈: 까만 눈에 반짝이는 흰 점 (2026-12-09)
      const ez = (cat ? 0.145 : 0.16) + fz;
      head.add(ball(0.034, dark, s * 0.075, 0.05, ez, 10, false));
      head.add(ball(0.011, toon('#FFFFFF'), s * 0.075 + 0.011, 0.064, ez + 0.026, 6, false));
    }
  }
  if (pointC) shell(pointC, 0.13, 0.12, 0.09, 0, -0.03, 0.09, head); // 얼굴 가운데 진한 무늬
  if (L.blaze) shell(toon(L.blaze), 0.03, 0.1, 0.03, 0, 0.07, hr - 0.02, head).rotation.x = -0.5; // 이마의 흰 줄
  if (L.mark) for (const x of [-0.042, 0, 0.042]) shell(toon(L.stripes), 0.011, 0.045, 0.012, x, 0.11, 0.122, head).rotation.x = -0.75; // 이마 M자 무늬
  const sk = L.snout || 1;
  const snout = ball(1, cream, 0, -0.05, Math.max(hr * 0.72, (cat ? 0.13 + (sk - 1) * 0.04 : 0.16 + (sk - 1) * 0.06)) + fz, 10);
  snout.scale.set(cat ? 0.075 : 0.095, cat ? 0.055 : 0.075, (cat ? 0.06 : 0.11) * Math.max(0.6, sk));
  head.add(snout);
  const noseZ = Math.max(snout.position.z + snout.scale.z * (cat ? 1 : 0.95), hr * 0.98 + fz);
  head.add(ball(0.032, dark, 0, -0.02, noseZ, 8, false));
  head.add(ball(0.009, toon('#FFFFFF'), 0.009, -0.006, noseZ + 0.024, 6, false)); // 코의 반짝임
  if (L.bow) { // 머리 위 리본 (말티즈, 요크셔테리어)
    shell(headC, 0.06, 0.05, 0.06, 0, hr - 0.02, -0.01, head);
    const bc = toon(L.bow);
    for (const s of [-1, 1]) shell(bc, 0.045, 0.03, 0.022, s * 0.042, hr + 0.035, 0, head).rotation.z = s * 0.45;
    shell(bc, 0.02, 0.02, 0.02, 0, hr + 0.035, 0.005, head);
  }
  if (L.fluff === 'curly' && !L.round) shell(coat, 0.1, 0.09, 0.1, 0, 0.15, -0.02, head); // 푸들 머리 위 털 뭉치
  merge(head);
  head.scale.setScalar(1.14); // 몸에 비해 머리를 조금 크게 (귀엽게. 2026-12-09)
  body.add(head);
  // 다리: 대각선 두 짝씩 함께 움직인다 (앞왼+뒤오, 앞오+뒤왼)
  const lr = L.fluff === 'curly' ? 1.35 : L.fluff === 'puff' ? 1.3 : 1;
  const legGeo = new THREE.CylinderGeometry(0.054 * lr, 0.048 * lr, H, 10); // 조금 통통한 다리 (2026-12-09. 예전 0.045·0.04)
  const pawGeo = new THREE.SphereGeometry(0.06 * lr, 10, 8);
  const legs = [];
  for (const pair of [[[-1, 1], [1, -1]], [[1, 1], [-1, -1]]]) {
    const g = new THREE.Group();
    g.position.y = H;
    for (const [sx, sz] of pair) {
      g.add(mesh(legGeo, legC, sx * 0.1 * wide, -H / 2, sz * 0.2 * len));
      g.add(mesh(pawGeo, pawC, sx * 0.1 * wide, -H + 0.04, sz * 0.2 * len + 0.02));
    }
    merge(g);
    body.add(g);
    legs.push(g);
  }
  // 꼬리
  const tail = new THREE.Group();
  tail.position.set(0, H + 0.12, -bl * (cat ? 0.97 : 0.917));
  const tt = L.tail || (cat ? 'cat' : 'dog');
  if (tt === 'cat' || tt === 'fluffy') {
    const r = tt === 'fluffy' ? 0.055 : 0.03;
    tail.add(rod(V(0, 0, 0), V(0, 0.32, -0.1), r, tailC));
    tail.add(ball(r + 0.01, tailC, 0, 0.33, -0.1, 8));
    if (L.stripes) for (const k of [0.3, 0.55, 0.8]) tail.add(ball(r + 0.006, toon(L.stripes), 0, 0.32 * k, -0.1 * k, 8));
  } else if (tt === 'stub') tail.add(ball(0.06, tailC, 0, 0.02, -0.03, 8));
  else if (tt === 'curl') { // 등 위로 말아 올린 꼬리 (진돗개)
    const c = mesh(new THREE.TorusGeometry(0.1, 0.042, 6, 14, Math.PI * 1.35), tailC, 0, 0.1, 0.0);
    c.rotation.set(0, Math.PI / 2, -0.35);
    tail.add(c);
  } else if (tt === 'plume') { // 등에 얹은 풍성한 꼬리 (포메라니안, 비숑)
    tail.add(rod(V(0, 0, 0), V(0, 0.08, 0.02), 0.04, tailC));
    shell(tailC, 0.1, 0.075, 0.15, 0, 0.13, 0.09, tail).rotation.x = -0.25;
  } else if (tt === 'pom') { // 끝이 동그란 꼬리 (푸들)
    tail.add(rod(V(0, 0, 0), V(0, 0.16, -0.06), 0.03, tailC));
    tail.add(ball(0.075, tailC, 0, 0.18, -0.07, 10));
  } else if (tt === 'feather') { // 아래로 술 같은 털이 난 꼬리 (골든 리트리버)
    tail.add(rod(V(0, 0, 0), V(0, 0.06, -0.3), 0.04, tailC));
    shell(tailC, 0.028, 0.06, 0.15, 0, -0.02, -0.17, tail);
  } else if (tt === 'long') { // 가늘고 긴 꼬리 (닥스훈트, 비글)
    tail.add(rod(V(0, 0, 0), V(0, 0.2, -0.2), 0.032, tailC));
    tail.add(ball(0.04, L.tip ? toon(L.tip) : tailC, 0, 0.21, -0.21, 8));
  } else { tail.add(rod(V(0, 0, 0), V(0, 0.15, -0.15), 0.04, tailC)); tail.add(ball(0.05, tailC, 0, 0.16, -0.16, 8)); }
  merge(tail);
  body.add(tail);
  return { root, body, head, legs, tail, H };
}

// ---------- 열매 상점에서 데려오는 애완동물 ----------
export { PET_ITEMS, PET_IDS };
// 눌렀을 때 하는 말
export const PET_SOUND = { dog: '멍멍!', cat: '야옹~', rabbit: '깡충!', chick: '삐약삐약!', parrot: '안녕! 안녕!', lion: '어흥!', tiger: '어흐흥!', bear: '으르렁~', trex: '크아앙!', giraffe: '킁킁!', turtle: '뽀글뽀글~' };
// 먹이 주기: 동물마다 주는 것 (그릇에 담아 바닥에 놓아 준다. 열매나 수확 바구니는 쓰지 않는다)
export const PET_FOOD = {
  dog: { icon: '🦴', name: '뼈다귀 간식', color: '#F3E2C4' },
  cat: { icon: '🐟', name: '생선 간식', color: '#8EC3E6' },
  rabbit: { icon: '🥕', name: '당근', color: '#F28C28' },
  chick: { icon: '🌾', name: '모이', color: '#E8C547' },
  parrot: { icon: '🌻', name: '해바라기씨', color: '#5B4632' },
  lion: { icon: '🍖', name: '고기 간식', color: '#C8553D' },
  tiger: { icon: '🍖', name: '고기 간식', color: '#C8553D' },
  bear: { icon: '🌰', name: '도토리', color: '#9C6B3C' },
  trex: { icon: '🍖', name: '고기 간식', color: '#C8553D' },
  giraffe: { icon: '🌿', name: '아카시아 잎', color: '#6DBE45' },
  turtle: { icon: '🌿', name: '잘피', color: '#4E9A5B' },
};
// 커다란 특별한 친구는 받침대 위 그릇에서 먹는다 (기린은 동물원처럼 높은 먹이통). 받침대 높이와 그릇까지 떨어져 서는 거리는 크기를 곱한다
const FEED_HIGH = { giraffe: 1.12, lion: 0.5, tiger: 0.5, bear: 0.42, trex: 0.48 };
const FEED_REACH = { giraffe: 0.68, lion: 0.55, tiger: 0.55, bear: 0.55, trex: 0.58, turtle: 0.62 }; // 티라노는 2026-12-04 주둥이가 길어져 0.52에서 늘렸다
// 안아 주기에서 주인 옆에 설 때 몸 너비의 반 (크기를 곱한다)
const HUG_SIDE = { giraffe: 0.16, lion: 0.21, tiger: 0.21, bear: 0.26, trex: 0.18, turtle: 0.34 };
const MEATY = ['dog', 'cat', 'lion', 'tiger', 'trex'];
const WILD_TAIL = ['lion', 'tiger', 'bear', 'trex', 'giraffe']; // 꼬리를 살랑이는 특별한 친구
// 돌보기 시간 (초)
export const CARE_SEC = { hug: 3.6, feed: 5.0 };
function petBowl(kind, size = 1) {
  const g = new THREE.Group();
  const high = (FEED_HIGH[kind] || 0) * size; // 받침대 높이
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.09, 16), toon(kind === 'cat' ? '#F6A2C4' : kind === 'dog' ? '#5FA9E0' : high ? '#B98A55' : '#FFFDF7'));
  bowl.position.y = 0.045 + high;
  g.add(bowl);
  if (high) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, high, 8), toon('#8A6038')); post.position.y = high / 2; g.add(post); }
  const food = new THREE.Group();
  const col = toon(PET_FOOD[kind].color);
  if (kind === 'rabbit') {
    for (const [x, z, r] of [[-0.05, 0.02, 0.5], [0.05, -0.03, -0.4]]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 8), col);
      c.rotation.set(Math.PI / 2, 0, r);
      c.position.set(x, 0.1, z);
      food.add(c);
    }
  } else {
    const big = kind === 'dog' || kind === 'lion' || kind === 'tiger' || kind === 'trex';
    const n = big ? 3 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.05 : 0.035, 8, 6), col);
      m.position.set(Math.cos(a) * 0.07, 0.1 + high, Math.sin(a) * 0.07);
      if (MEATY.includes(kind)) m.scale.set(1.5, 0.8, 0.9);
      if (kind === 'giraffe') { m.scale.set(1.6, 0.45, 1.1); m.rotation.y = a; } // 잎
      food.add(m);
    }
  }
  g.add(food);
  g.userData.food = food;
  return g;
}
function disposeTree(o) { o.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); o.removeFromParent(); }

function makeRabbit(d) {
  const H = 0.2;
  const coat = toon(d.coat), dark = toon('#2E2A2A'), pink = toon(d.ear);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const torsoG = new THREE.Group();
  const torso = ball(1, coat, 0, H + 0.1, -0.02, 14);
  torso.scale.set(0.17, 0.17, 0.24);
  torsoG.add(torso);
  merge(torsoG);
  body.add(torsoG);
  const head = new THREE.Group();
  head.position.set(0, H + 0.27, 0.2);
  head.add(ball(0.14, coat, 0, 0, 0, 14));
  for (const s of [-1, 1]) {
    const ear = ball(1, coat, s * 0.055, 0.2, -0.03, 10);
    ear.scale.set(0.045, 0.17, 0.035);
    ear.rotation.z = -s * 0.12;
    ear.rotation.x = -0.15;
    head.add(ear);
    const inner = ball(1, pink, s * 0.055, 0.2, -0.0, 8, false);
    inner.scale.set(0.025, 0.13, 0.012);
    inner.rotation.z = -s * 0.12;
    inner.rotation.x = -0.15;
    head.add(inner);
    head.add(ball(0.025, dark, s * 0.065, 0.03, 0.115, 8, false));
  }
  head.add(ball(0.022, pink, 0, -0.02, 0.14, 8, false));
  merge(head);
  body.add(head);
  const legGeo = new THREE.CylinderGeometry(0.04, 0.035, H, 6);
  const pawGeo = new THREE.SphereGeometry(0.05, 8, 6);
  const legs = [];
  for (const pair of [[[-1, 1], [1, 1]], [[-1, -1], [1, -1]]]) {
    const g = new THREE.Group();
    g.position.y = H;
    for (const [sx, sz] of pair) {
      g.add(mesh(legGeo, coat, sx * 0.08, -H / 2, sz * 0.13));
      const paw = mesh(pawGeo, coat, sx * 0.08, -H + 0.04, sz * 0.13 + 0.03);
      paw.scale.set(1, 0.7, sz < 0 ? 1.6 : 1);
      g.add(paw);
    }
    merge(g);
    body.add(g);
    legs.push(g);
  }
  const tail = new THREE.Group();
  tail.position.set(0, H + 0.12, -0.26);
  tail.add(ball(0.07, coat, 0, 0, 0, 10));
  merge(tail);
  body.add(tail);
  return { root, body, head, legs, tail, H };
}

function makeChick(d) {
  const H = 0.13;
  const coat = toon(d.coat), dark = toon('#2E2A2A'), orange = toon('#F49A4C');
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const torsoG = new THREE.Group();
  const torso = ball(0.16, coat, 0, H + 0.1, 0, 14);
  torso.scale.set(1, 0.95, 1.08);
  torsoG.add(torso);
  for (const s of [-1, 1]) {
    const w = ball(1, coat, s * 0.15, H + 0.12, -0.01, 8);
    w.scale.set(0.035, 0.08, 0.1);
    w.rotation.z = s * 0.3;
    torsoG.add(w);
  }
  merge(torsoG);
  body.add(torsoG);
  const head = new THREE.Group();
  head.position.set(0, H + 0.3, 0.06);
  head.add(ball(0.11, coat, 0, 0, 0, 12));
  const beak = mesh(new THREE.ConeGeometry(0.035, 0.08, 6), orange, 0, -0.01, 0.12);
  beak.rotation.x = Math.PI / 2;
  head.add(beak);
  for (const s of [-1, 1]) head.add(ball(0.02, dark, s * 0.05, 0.03, 0.085, 8, false));
  head.add(ball(0.03, coat, 0, 0.11, -0.01, 8)); // 머리 위 솜털
  merge(head);
  body.add(head);
  const legGeo = new THREE.CylinderGeometry(0.014, 0.014, H, 5);
  const footGeo = new THREE.BoxGeometry(0.06, 0.015, 0.07);
  const legs = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.y = H;
    g.add(mesh(legGeo, orange, s * 0.06, -H / 2, 0));
    g.add(mesh(footGeo, orange, s * 0.06, -H + 0.008, 0.02));
    merge(g);
    body.add(g);
    legs.push(g);
  }
  const tail = new THREE.Group();
  tail.position.set(0, H + 0.14, -0.16);
  const t = mesh(new THREE.ConeGeometry(0.04, 0.08, 6), coat, 0, 0, 0);
  t.rotation.x = -2.2;
  tail.add(t);
  merge(tail);
  body.add(tail);
  return { root, body, head, legs, tail, H };
}

// 앵무새. 처음 앵무새: 초록 몸, 노란 얼굴, 파란 날개 끝, 빨간 꼬리. 품종은 d.look (js/pets-data.js)
// 날개(wings)는 따로 움직이고, 볏(crest)이 있으면 쓰다듬거나 날 때 선다
function makeParrot(d) {
  const H = 0.1;
  const L = d.look || {};
  const breed = !!d.look;
  const coat = toon(d.coat), face = toon(d.ear), red = toon(d.tail);
  const wingC = breed ? toon(d.wing) : coat, tipC = breed ? toon(L.wingTip || d.wing) : toon(d.wing);
  const tail2 = toon(L.tail2 || (breed ? d.tail : d.wing));
  const bellyC = toon(L.belly || d.ear);
  const dark = toon('#2E2A2A'), white = toon(L.ring || '#FFFFFF'), beakC = toon(L.beak || '#F3E6C8'), grey = toon('#8D8A86');
  const jawC = toon(L.jaw || (breed ? L.beak || '#8D8A86' : '#8D8A86'));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const shell = (g, c, sx, sy, sz, x, y, z) => { const m = ball(1, c, x, y, z, 10); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const torsoG = new THREE.Group();
  const cw = L.chubby ? 1.12 : 1;
  const torso = ball(1, coat, 0, H + 0.17, 0, 14);
  torso.scale.set(0.12 * cw, 0.17, 0.13 * cw);
  torso.rotation.x = 0.25;
  torsoG.add(torso);
  const belly = ball(1, bellyC, 0, H + 0.13, 0.06, 12);
  belly.scale.set(0.085 * cw, 0.12, 0.08 * cw);
  belly.rotation.x = 0.25;
  torsoG.add(belly);
  if (L.rump) shell(torsoG, toon(L.rump), 0.07, 0.06, 0.05, 0, H + 0.08, -0.1); // 허리 쪽 파란 깃털
  // 꼬리: 길고 가늘게 아래 뒤로 (길면 거의 바닥과 나란히)
  const tl0 = L.tailLen || 1;
  const tEnd = (k) => V(0, Math.max(0.03, H + 0.08 - 0.12 * tl0 * k), -0.08 - 0.26 * tl0 * k);
  const tl = rod(V(0, H + 0.08, -0.08), tEnd(1), 0.035, red);
  tl.scale.set(1.5, 1, 0.45);
  torsoG.add(tl);
  const t2 = tEnd(0.8);
  torsoG.add(rod(V(0.02, H + 0.08, -0.07), breed ? V(0.03, t2.y + 0.02, t2.z) : V(0.03, H - 0.02, -0.28), 0.022, tail2));
  merge(torsoG);
  body.add(torsoG);
  const head = new THREE.Group();
  head.position.set(0, H + 0.36, 0.05);
  head.add(ball(0.1, coat, 0, 0, 0, 14));
  const cheek = ball(1, face, 0, -0.02, 0.05, 12);
  cheek.scale.set(0.085, 0.07, 0.06);
  head.add(cheek);
  // 굽은 부리: 위는 아래로 굽은 원뿔, 아래는 작은 공
  const beak = mesh(new THREE.ConeGeometry(0.035, 0.09, 8), beakC, 0, -0.02, 0.12);
  beak.rotation.x = Math.PI / 2 + 0.7;
  head.add(beak);
  head.add(ball(0.022, jawC, 0, -0.05, 0.095, 8, false));
  for (const s of [-1, 1]) {
    if (L.bare) { const b = L.bareS || 1; shell(head, toon(L.bare), 0.045 * b, 0.042 * b, 0.03, s * 0.058, 0.005 - (b - 1) * 0.03, 0.06); } // 눈 둘레 맨살 (홍금강앵무, 회색앵무)
    head.add(ball(0.03, white, s * 0.06, 0.025, 0.065, 8, false));
    head.add(ball(0.016, dark, s * 0.066, 0.027, 0.085, 8, false));
    if (L.cheek) shell(head, toon(L.cheek), 0.022, 0.022, 0.012, s * 0.068, -0.032, 0.078).rotation.y = s * 0.7; // 볼 무늬
  }
  if (L.bars) { // 사랑앵무: 뒷머리 물결무늬와 목의 점
    const bc = toon(L.bars);
    for (let i = 0; i < 3; i++) shell(head, bc, 0.07 - i * 0.008, 0.008, 0.03, 0, 0.05 - i * 0.032, -0.082 + i * 0.006);
    for (const x of [-0.035, 0, 0.035]) shell(head, bc, 0.01, 0.01, 0.008, x, -0.075, 0.075);
  }
  if (!breed) head.add(rod(V(0, 0.08, -0.01), V(0, 0.15, -0.06), 0.018, coat)); // 머리 깃
  merge(head);
  body.add(head);
  // 볏: 머리 위에서 따로 움직인다 (왕관앵무, 큰유황앵무)
  let crest = null;
  if (L.crest) {
    crest = new THREE.Group();
    crest.position.set(0, 0.07, 0.0);
    const cc = toon(L.crest), ctip = toon(L.crestTip || L.crest);
    if (L.crestType === 'fan') {
      for (const [a, x] of [[-0.55, 0], [-0.25, -0.02], [-0.25, 0.02], [0.05, -0.03], [0.05, 0.03], [0.3, 0]]) {
        const f = shell(crest, cc, 0.022, 0.085, 0.012, x, Math.cos(a) * 0.075, -Math.sin(a) * 0.075);
        f.rotation.x = -a;
      }
    } else {
      for (const x of [-0.02, 0, 0.02]) {
        crest.add(rod(V(x, 0, 0.03), V(x * 1.3, 0.13, -0.02), 0.013, cc));
        crest.add(rod(V(x * 1.3, 0.13, -0.02), V(x * 1.5, 0.19, -0.08), 0.01, ctip));
      }
    }
    merge(crest);
    crest.rotation.x = L.crestType === 'fan' ? -1.3 : -0.35;
    head.add(crest);
  }
  // 날개: 어깨에서 돌아간다
  const wings = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * 0.11 * cw, H + 0.27, -0.01);
    const w = ball(1, wingC, s * 0.02, -0.1, -0.02, 10);
    w.scale.set(0.035, 0.13, 0.09);
    g.add(w);
    if (L.wingMid) shell(g, toon(L.wingMid), 0.033, 0.06, 0.07, s * 0.024, -0.16, -0.04);
    const tip = ball(1, tipC, s * 0.025, -0.2, -0.05, 8);
    tip.scale.set(0.03, 0.07, 0.06);
    g.add(tip);
    if (L.patch) shell(g, toon(L.patch), 0.02, 0.05, 0.055, s * 0.045, -0.07, 0.0); // 왕관앵무 날개의 흰 무늬
    if (L.bars) for (const y of [-0.04, -0.08, -0.12, -0.16]) { // 사랑앵무 날개의 검은 물결무늬
      const k = Math.sqrt(Math.max(0.05, 1 - ((y + 0.1) / 0.13) ** 2));
      shell(g, toon(L.bars), 0.017, 0.006, 0.075 * k, s * 0.041, y, -0.02);
    }
    merge(g);
    body.add(g);
    wings.push(g);
  }
  const legGeo = new THREE.CylinderGeometry(0.014, 0.014, H, 5);
  const footGeo = new THREE.BoxGeometry(0.05, 0.015, 0.06);
  const legs = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.y = H;
    g.add(mesh(legGeo, grey, s * 0.045, -H / 2, 0.01));
    g.add(mesh(footGeo, grey, s * 0.045, -H + 0.008, 0.025));
    merge(g);
    body.add(g);
    legs.push(g);
  }
  return { root, body, head, legs, tail: wings[0], wings, crest, H };
}

// ---------- 특별한 친구: 사자, 호랑이, 반달가슴곰, 티라노사우루스, 기린 (크게 키워 따라다니고 등에 탄다. js/vehicles.js의 makeMount) ----------
// 모두 { root, body, head, legs(두 짝), tail, H, top }을 돌려준다. top은 머리 꼭대기 높이(이름표, 말풍선 자리)
const oval = (g, c, sx, sy, sz, x, y, z, seg = 12) => { const m = ball(1, c, x, y, z, seg); m.scale.set(sx, sy, sz); g.add(m); return m; };
// 굵기가 바뀌는 막대 (a 쪽 r1, b 쪽 r2)
function taper(a, b, r1, r2, mat, seg = 8) {
  const d = V().subVectors(b, a);
  const o = mesh(new THREE.CylinderGeometry(r2, r1, d.length(), seg), mat);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return o;
}
// 네발 동물 다리: 대각선 두 짝씩 (앞왼+뒤오, 앞오+뒤왼). sx 옆, sz 앞뒤 간격, r 굵기
// 대각선 두 다리를 한 값으로 움직이는 묶음: rotation.x를 바꾸면 두 다리가 저마다 어깨·엉덩이에서 돈다
// (묶음째 몸 가운데에서 돌면 긴 다리가 위아래로 들썩여 보인다). 걷기 코드는 다른 동물처럼 legs[i].rotation.x만 바꾼다
const NO_TURN = new THREE.Quaternion();
class LegPair extends THREE.Group {
  updateMatrix() {
    for (const c of this.children) c.rotation.x = this.rotation.x;
    this.matrix.compose(this.position, NO_TURN, this.scale);
    this.matrixWorldNeedsUpdate = true;
  }
}
function fourLegs(body, H, sx, sz, r, legC, pawC, hoof = false) {
  const legGeo = new THREE.CylinderGeometry(r, r * 0.9, H, 7);
  const pawGeo = hoof ? new THREE.CylinderGeometry(r * 0.95, r * 1.05, 0.06, 8) : new THREE.SphereGeometry(r * 1.2, 8, 6);
  const legs = [];
  for (const pair of [[[-1, 1], [1, -1]], [[1, 1], [-1, -1]]]) {
    const g = new LegPair();
    g.position.y = H;
    for (const [x, z] of pair) {
      const hip = new THREE.Group();
      hip.position.set(x * sx, 0, z * sz);
      hip.add(mesh(legGeo, legC, 0, -H / 2, 0));
      const p = mesh(pawGeo, pawC, 0, hoof ? -H + 0.03 : -H + r * 0.9, hoof ? 0 : 0.02);
      if (!hoof) p.scale.set(1, 0.75, 1.25);
      hip.add(p);
      merge(hip);
      g.add(hip);
    }
    body.add(g);
    legs.push(g);
  }
  return legs;
}
// 특별한 친구(큰 동물)의 걸음: 다리 길이(엉덩이 높이 × 크기)에 맞춰 한 걸음을 길게 디딘다.
// rate: 1m 갈 때 다리가 도는 각(라디안), amp: 다리를 앞뒤로 내미는 각, cap: 아무리 빨라도 1초에 도는 각 (빨리 달려도 다리가 바들바들 떨지 않게)
// 작은 동물은 예전처럼 1m에 8 (강아지 다리 길이 0.36m쯤에 맞는 값)이다
const WILD_HIP = { lion: 0.36, tiger: 0.36, bear: 0.29, trex: 0.34, giraffe: 0.62, turtle: 0.2 };
export function strideOf(kind, size = 1) {
  const hip = WILD_HIP[kind];
  if (!hip) return null;
  return { rate: 2.9 / (hip * size), amp: kind === 'giraffe' ? 0.4 : 0.5, cap: kind === 'giraffe' ? 11 : 12.5 };
}
// 눈: 흰자 위에 까만 눈동자 (털이 까만 곰도 눈이 보이게)
function petEyes(head, x, y, z, r, white = false) {
  const dark = toon('#211C1C'), wh = toon('#FFFFFF');
  for (const s of [-1, 1]) {
    const pz = white ? z + r * 0.5 : z; // 흰자보다 앞으로 내야 눈동자가 보인다
    if (white) head.add(ball(r * 1.35, wh, s * x, y, z - r * 0.25, 10, false));
    head.add(ball(r, dark, s * x, y, pz, 10, false));
    head.add(ball(r * 0.32, wh, s * x + r * 0.3, y + r * 0.35, pz + r * 0.75, 6, false)); // 반짝
  }
}
// 사자와 호랑이
function makeBigCat(d) {
  const L = d.look || {};
  const tiger = d.kind === 'tiger';
  const H = 0.36, bw = 0.2, bh = 0.19, bl = 0.38, ty = H + 0.08;
  const coat = toon(d.coat), cream = toon(L.muzzle), belly = toon(L.belly), stripe = tiger ? toon(L.stripes) : null;
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const torsoG = new THREE.Group();
  oval(torsoG, coat, bw, bh, bl, 0, ty, 0, 16);
  oval(torsoG, belly, bw * 0.8, bh * 0.62, bl * 0.8, 0, ty - bh * 0.42, 0.02);
  if (tiger) for (const k of [-0.7, -0.45, -0.2, 0.05, 0.3, 0.55]) { // 등과 옆구리를 감싸는 줄무늬
    const f = Math.sqrt(1 - k * k);
    oval(torsoG, stripe, bw * f * 1.04, bh * f * 0.86, 0.022, 0, ty + bh * f * 0.25, bl * k);
  }
  if (d.collar) {
    const c = mesh(new THREE.TorusGeometry(0.13, 0.024, 6, 18), toon(d.collar), 0, H + 0.2, 0.29);
    c.rotation.x = Math.PI / 2 + 0.5;
    torsoG.add(c);
  }
  merge(torsoG);
  body.add(torsoG);
  const head = new THREE.Group();
  head.position.set(0, H + 0.31, bl * 0.97);
  if (!tiger) { // 갈기: 얼굴 둘레에 털 뭉치
    const mc = toon(L.mane);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      oval(head, mc, 0.085, 0.085, 0.07, Math.cos(a) * 0.19, Math.sin(a) * 0.18 - 0.01, -0.07);
    }
    oval(head, mc, 0.2, 0.19, 0.12, 0, -0.01, -0.12);
  }
  oval(head, coat, 0.19, 0.18, 0.18, 0, 0, 0, 16);
  // 귀: 동그란 귀 (호랑이는 귀 뒤가 까맣다)
  for (const s of [-1, 1]) {
    oval(head, tiger ? stripe : coat, 0.06, 0.06, 0.03, s * 0.13, 0.15, -0.04);
    oval(head, cream, 0.035, 0.035, 0.02, s * 0.13, 0.145, -0.015);
  }
  // 주둥이와 볼
  for (const s of [-1, 1]) oval(head, cream, 0.065, 0.055, 0.06, s * 0.045, -0.07, 0.14);
  oval(head, cream, 0.05, 0.035, 0.05, 0, -0.115, 0.12);
  head.add(ball(0.028, toon('#C9776B'), 0, -0.035, 0.195, 8, false)); // 코
  petEyes(head, 0.075, 0.04, 0.155, 0.03);
  if (tiger) {
    for (const s of [-1, 1]) {
      oval(head, cream, 0.03, 0.02, 0.02, s * 0.075, 0.095, 0.14); // 눈 위 흰 무늬
      for (const y of [-0.02, -0.065]) oval(head, stripe, 0.05, 0.012, 0.03, s * 0.165, y, 0.06).rotation.z = s * 0.35; // 볼 줄무늬
    }
    for (const x of [-0.04, 0, 0.04]) oval(head, stripe, 0.012, 0.045, 0.015, x, 0.125, 0.115).rotation.x = -0.7; // 이마 줄무늬
  }
  merge(head);
  body.add(head);
  const legs = fourLegs(body, H, 0.105, 0.21, 0.052, coat, belly);
  const tail = new THREE.Group();
  tail.position.set(0, H + 0.1, -bl * 0.93);
  tail.add(rod(V(0, 0, 0), V(0, 0.02, -0.18), 0.026, coat));
  tail.add(rod(V(0, 0.02, -0.18), V(0, 0.16, -0.3), 0.024, coat));
  if (tiger) {
    for (const k of [0.25, 0.55, 0.8]) tail.add(ball(0.03, stripe, 0, 0.02 + (k > 0.5 ? (k - 0.5) * 0.28 : 0), -0.3 * Math.min(1, k * 1.1), 8));
    tail.add(ball(0.034, stripe, 0, 0.165, -0.305, 8));
  } else tail.add(ball(0.05, toon(L.tuft), 0, 0.17, -0.31, 10)); // 꼬리 끝 털 뭉치
  merge(tail);
  body.add(tail);
  return { root, body, head, legs, tail, H, top: H + 0.55 };
}
// 반달가슴곰: 까만 털, 가슴의 흰 반달 무늬, 연한 갈색 주둥이, 큰 동그란 귀
function makeBear(d) {
  const L = d.look || {};
  const H = 0.29, bw = 0.25, bh = 0.23, bl = 0.36, ty = H + 0.1;
  const coat = toon(d.coat), tan = toon(L.muzzle), moon = toon(L.moon);
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const torsoG = new THREE.Group();
  oval(torsoG, coat, bw, bh, bl, 0, ty, 0, 16);
  oval(torsoG, coat, 0.18, 0.17, 0.14, 0, ty + 0.07, bl * 0.62); // 어깨
  const m = mesh(new THREE.TorusGeometry(0.105, 0.026, 6, 20, Math.PI * 0.82), moon, 0, ty + 0.03, bl * 0.93);
  m.rotation.set(-0.35, 0, Math.PI + Math.PI * 0.09); // 아래로 둥근 반달
  m.scale.z = 0.6;
  torsoG.add(m);
  if (d.collar) {
    const c = mesh(new THREE.TorusGeometry(0.15, 0.024, 6, 18), toon(d.collar), 0, ty + 0.12, bl * 0.8);
    c.rotation.x = Math.PI / 2 + 0.55;
    torsoG.add(c);
  }
  merge(torsoG);
  body.add(torsoG);
  const head = new THREE.Group();
  head.position.set(0, H + 0.3, bl * 0.98);
  oval(head, coat, 0.2, 0.185, 0.18, 0, 0, 0, 16);
  for (const s of [-1, 1]) {
    oval(head, coat, 0.08, 0.08, 0.045, s * 0.16, 0.15, -0.04); // 큰 동그란 귀
    oval(head, toon('#5A5050'), 0.045, 0.045, 0.02, s * 0.16, 0.145, -0.012);
  }
  oval(head, tan, 0.09, 0.075, 0.09, 0, -0.055, 0.15);
  head.add(ball(0.035, toon('#1C1818'), 0, -0.03, 0.235, 8, false)); // 코
  petEyes(head, 0.08, 0.045, 0.15, 0.026, true);
  merge(head);
  body.add(head);
  const legs = fourLegs(body, H, 0.135, 0.2, 0.065, coat, coat);
  const tail = new THREE.Group();
  tail.position.set(0, H + 0.12, -bl * 0.95);
  tail.add(ball(0.045, coat, 0, 0, 0, 8));
  merge(tail);
  body.add(tail);
  return { root, body, head, legs, tail, H, top: H + 0.55 };
}
// 앞으로 갈수록 좁아지는 각진 상자 (티라노 주둥이와 아래턱). w·h: 뒤쪽과 앞쪽의 너비·높이, len: 길이, dy: 앞쪽을 내리는 만큼
function wedge(mat, w1, w2, h1, h2, len, dy = 0, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const f = p.getZ(i) > 0;
    p.setXYZ(i, p.getX(i) * (f ? w2 : w1), p.getY(i) * (f ? h2 : h1) + (f ? dy : 0), p.getZ(i) * len);
  }
  g.computeVertexNormals();
  return mesh(g, mat, x, y, z);
}
// 티라노사우루스 (2026년 12월 4일 다시 만듦: 처음의 둥근 머리와 큰 흰 눈이 너무 귀엽다는 이야기에 사납게 바꿨다).
// 화석 복원처럼 몸을 앞뒤로 눕혀 머리와 꼬리가 시소처럼 균형을 잡고, 길고 깊은 머리에 눈 위 뼈 돌기와 눈앞 돌기,
// 작고 노란 눈(세로 눈동자), 조금 벌린 입과 위아래 이빨, 아주 짧은 앞발(발가락 둘), 굵은 허벅지와 세 발가락, 굵고 긴 꼬리
function makeTrex(d) {
  const L = d.look || {};
  const H = 0.34, ty = H + 0.15, tilt = 0.15; // 엉덩이 높이, 몸통 가운데 높이, 몸통 기울기(가슴이 조금 높다)
  const coat = toon(d.coat), belly = toon(L.belly), back = toon(L.back);
  const tooth = toon('#F3EBD3'), claw = toon('#2A2420'), mouthC = toon('#6E2626'), eyeC = toon('#F2B21F'), pupil = toon('#120E0B');
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const torsoG = new THREE.Group();
  const bw = 0.175, bh = 0.185, bl = 0.3;
  const torso = oval(torsoG, coat, bw, bh, bl, 0, ty, 0, 16);
  torso.rotation.x = -tilt;
  const bel = oval(torsoG, belly, bw * 0.76, bh * 0.66, bl * 0.82, 0, ty - 0.07, 0.04);
  bel.rotation.x = -tilt;
  const neck = oval(torsoG, coat, 0.11, 0.13, 0.15, 0, ty + 0.08, 0.25, 12); // 굵은 목이 머리 쪽으로 올라간다
  neck.rotation.x = -0.65;
  oval(torsoG, belly, 0.075, 0.08, 0.11, 0, ty + 0.0, 0.28); // 목 아래
  // 등을 가로지르는 어두운 줄무늬와 등뼈를 따라 난 작은 돌기
  for (const k of [-0.62, -0.36, -0.1, 0.16, 0.42]) {
    const f = Math.sqrt(1 - k * k);
    oval(torsoG, back, bw * f * 1.05, bh * f * 0.82, 0.03, 0, ty + bh * f * 0.3 + bl * k * tilt, bl * k);
  }
  for (const k of [-0.85, -0.6, -0.35, 0.3, 0.55, 0.8]) { // 가운데(타는 자리)는 비운다
    const f = Math.sqrt(1 - k * k);
    const c = mesh(new THREE.ConeGeometry(0.02, 0.05, 5), back, 0, ty + bh * f + bl * k * tilt - 0.008, bl * k);
    c.rotation.x = -0.35;
    torsoG.add(c);
  }
  for (const s of [-1, 1]) { // 아주 짧은 앞발과 까만 발톱 두 개
    torsoG.add(taper(V(s * 0.1, ty - 0.02, 0.25), V(s * 0.125, ty - 0.1, 0.31), 0.026, 0.018, coat));
    for (const dx of [-0.012, 0.012]) {
      const c = mesh(new THREE.ConeGeometry(0.01, 0.04, 5), claw, s * 0.125 + dx, ty - 0.12, 0.325);
      c.rotation.x = Math.PI - 0.5;
      torsoG.add(c);
    }
  }
  merge(torsoG);
  body.add(torsoG);
  // 머리: 길고 깊은 머리뼈와 주둥이, 조금 벌린 아래턱 (먹을 때 head째 숙인다)
  const head = new THREE.Group();
  head.position.set(0, ty + 0.2, 0.36);
  oval(head, coat, 0.11, 0.1, 0.12, 0, 0, 0, 16); // 머리뼈
  for (const s of [-1, 1]) oval(head, coat, 0.05, 0.065, 0.075, s * 0.085, -0.03, -0.02); // 턱 근육
  const up = { w1: 0.17, w2: 0.1, h1: 0.1, h2: 0.07, len: 0.24, dy: -0.012, y: -0.01, z: 0.15 }; // 위턱(주둥이)
  head.add(wedge(coat, up.w1, up.w2, up.h1, up.h2, up.len, up.dy, 0, up.y, up.z));
  oval(head, coat, 0.075, 0.045, 0.14, 0, 0.03, 0.14); // 주둥이 위 둥근 등
  for (const s of [-1, 1]) {
    const nose = ball(1, back, s * 0.038, 0.022, 0.266, 6, false); // 콧구멍 (앞에서 볼 때 눈처럼 보이지 않게 작고 어둡게)
    nose.scale.set(0.012, 0.007, 0.006);
    head.add(nose);
    // 위 이빨: 주둥이 아래 가장자리를 따라 아래로
    for (let i = 0; i < 6; i++) {
      const z = 0.07 + i * 0.037, t = (z - (up.z - up.len / 2)) / up.len;
      const hw = (up.w1 + (up.w2 - up.w1) * t) / 2, hh = (up.h1 + (up.h2 - up.h1) * t) / 2;
      const c = mesh(new THREE.ConeGeometry(0.011, 0.042 - i * 0.002, 5), tooth, s * (hw - 0.012), up.y + up.dy * t - hh - 0.016, z);
      c.rotation.x = Math.PI;
      head.add(c);
    }
    // 눈: 작은 노란 눈에 세로 까만 눈동자, 위로 튀어나온 눈썹뼈가 눈을 덮어 노려본다
    const ex = s * 0.088, ey = 0.022, ez = 0.06;
    head.add(ball(0.023, eyeC, ex, ey, ez, 10, false));
    const pu = ball(1, pupil, ex + s * 0.017, ey, ez + 0.014, 8, false);
    pu.scale.set(0.006, 0.019, 0.007);
    head.add(pu);
    const brow = oval(head, back, 0.035, 0.022, 0.07, s * 0.083, ey + 0.033, ez + 0.005);
    brow.rotation.set(0.32, 0, s * -0.45); // 앞쪽과 안쪽이 내려간 성난 눈썹
    oval(head, coat, 0.02, 0.026, 0.035, s * 0.056, 0.066, 0.125); // 눈앞 돌기
    oval(head, coat, 0.026, 0.024, 0.03, s * 0.084, 0.05, -0.03); // 눈 뒤 돌기
  }
  for (const s of [-1, 1]) { // 앞니 (주둥이 끝)
    const c = mesh(new THREE.ConeGeometry(0.008, 0.03, 5), tooth, s * 0.018, up.y + up.dy - up.h2 / 2 - 0.012, 0.262);
    c.rotation.x = Math.PI;
    head.add(c);
  }
  // 아래턱: 뒤끝에서 0.3 라디안 벌렸다. 입 안은 어두운 빨강
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.055, 0.0);
  jaw.rotation.x = 0.3;
  const lo = { w1: 0.15, w2: 0.09, h1: 0.06, h2: 0.04, len: 0.24, y: -0.02, z: 0.12 };
  jaw.add(wedge(coat, lo.w1, lo.w2, lo.h1, lo.h2, lo.len, 0, 0, lo.y, lo.z));
  jaw.add(wedge(belly, lo.w1 * 0.8, lo.w2 * 0.8, 0.02, 0.015, lo.len * 0.9, 0, 0, lo.y - lo.h1 / 2 + 0.006, lo.z)); // 턱 밑
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { // 아래 이빨: 위로
    const z = 0.05 + i * 0.04, t = (z - (lo.z - lo.len / 2)) / lo.len;
    const hw = (lo.w1 + (lo.w2 - lo.w1) * t) / 2, hh = (lo.h1 + (lo.h2 - lo.h1) * t) / 2;
    jaw.add(mesh(new THREE.ConeGeometry(0.01, 0.034, 5), tooth, s * (hw - 0.014), lo.y + hh + 0.014, z));
  }
  head.add(jaw);
  head.add(wedge(mouthC, 0.13, 0.075, 0.012, 0.08, 0.23, -0.025, 0, -0.06, 0.135)); // 벌린 입 안
  oval(head, belly, 0.07, 0.05, 0.1, 0, -0.085, -0.01); // 목 아래로 이어지는 턱 밑
  merge(head);
  head.scale.setScalar(1.1); // 몸에 비해 머리가 크다
  body.add(head);
  // 다리: 굵은 허벅지, 뒤로 꺾인 정강이, 발등, 앞으로 뻗은 발가락 셋과 까만 발톱
  const legs = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.y = H;
    oval(g, coat, 0.08, 0.13, 0.12, s * 0.125, 0.0, 0.01);
    oval(g, back, 0.081, 0.04, 0.1, s * 0.125, 0.07, 0.0); // 허벅지 위 어두운 무늬
    g.add(taper(V(s * 0.125, -0.09, 0.0), V(s * 0.125, -H + 0.09, -0.06), 0.055, 0.034, coat));
    g.add(taper(V(s * 0.125, -H + 0.09, -0.06), V(s * 0.125, -H + 0.03, 0.0), 0.034, 0.03, coat));
    oval(g, coat, 0.045, 0.026, 0.06, s * 0.125, -H + 0.026, 0.03); // 발등 (발가락이 붙는 곳)
    for (const a of [-0.35, 0, 0.35]) {
      const tx = s * 0.125 + Math.sin(a) * 0.05, tz = 0.02 + Math.cos(a) * 0.06;
      const toe = oval(g, coat, 0.018, 0.018, 0.045, tx, -H + 0.02, tz);
      toe.rotation.y = a;
      const c = mesh(new THREE.ConeGeometry(0.011, 0.035, 5), claw, tx + Math.sin(a) * 0.045, -H + 0.018, tz + Math.cos(a) * 0.045);
      c.rotation.set(Math.PI / 2, 0, -a);
      g.add(c);
    }
    merge(g);
    body.add(g);
    legs.push(g);
  }
  // 꼬리: 엉덩이에서 뒤로 곧게 뻗는다 (머리와 균형). 어두운 띠와 등 돌기
  const tail = new THREE.Group();
  tail.position.set(0, ty + 0.02, -0.24);
  const tl = 0.66;
  const tc = mesh(new THREE.ConeGeometry(0.12, tl, 12), coat, 0, -0.01, -tl / 2);
  tc.rotation.x = -Math.PI / 2 + 0.03;
  tc.scale.set(1, 1, 0.85);
  tail.add(tc);
  for (const f of [0.18, 0.38, 0.58]) { // 어두운 띠 (꼬리 굵기에 맞춰 점점 작게)
    const r = 0.12 * (1 - f) * 1.04;
    oval(tail, back, r, r * 0.85, 0.028, 0, -0.01 + 0.03 * f * 0, -tl * f);
  }
  for (const f of [0.08, 0.28, 0.48, 0.68]) {
    const c = mesh(new THREE.ConeGeometry(0.016, 0.04, 5), back, 0, -0.01 + 0.12 * (1 - f) * 0.85 - 0.004, -tl * f);
    c.rotation.x = -0.5;
    tail.add(c);
  }
  merge(tail);
  body.add(tail);
  return { root, body, head, legs, tail, H, top: H + 0.5 };
}
// 기린: 긴 다리, 긴 목(head 무리가 어깨에서 목째 움직인다), 갈색 얼룩, 끝이 까만 뿔 둘
function makeGiraffe(d) {
  const L = d.look || {};
  const H = 0.62, bw = 0.15, bh = 0.16, bl = 0.29, ty = H + 0.1;
  const coat = toon(d.coat), patch = toon(L.patch), pale = toon(L.muzzle), knob = toon(L.knob);
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const torsoG = new THREE.Group();
  const torso = oval(torsoG, coat, bw, bh, bl, 0, ty, 0, 16);
  torso.rotation.x = -0.12; // 어깨가 엉덩이보다 높다
  // 얼룩: 몸 겉에 납작한 갈색 무늬
  const spot = (g, c, a, b, cc, cx, cy, cz, az, el, sz) => {
    const n = V(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    const p = V(n.x * a, n.y * b, n.z * cc);
    const nn = V(p.x / (a * a), p.y / (b * b), p.z / (cc * cc)).normalize();
    const m = ball(1, c, cx + p.x, cy + p.y, cz + p.z, 8);
    m.scale.set(sz, sz * 0.85, 0.008);
    m.lookAt(V(cx + p.x + nn.x, cy + p.y + nn.y, cz + p.z + nn.z));
    g.add(m);
  };
  const spots = [[0.5, 0.35], [1.1, 0.25], [1.7, 0.4], [2.3, 0.3], [0.8, -0.15], [1.45, -0.1], [2.05, -0.2], [0.2, 0.8], [1.6, 0.95], [2.8, 0.6]];
  for (const s of [-1, 1]) for (const [az, el] of spots) spot(torsoG, patch, bw, bh, bl, 0, ty, 0, s * az, el, 0.045);
  oval(torsoG, coat, 0.1, 0.11, 0.09, 0, ty + 0.06, bl * 0.72); // 어깨
  merge(torsoG);
  body.add(torsoG);
  // 목과 머리: 어깨에서 돌아간다 (먹을 때 목을 숙인다)
  const head = new THREE.Group();
  head.position.set(0, ty + 0.06, bl * 0.75);
  const top = V(0, 0.56, 0.14);
  head.add(taper(V(0, 0, 0), top, 0.07, 0.042, coat, 10));
  for (let i = 0; i < 6; i++) { // 목 얼룩
    const k = 0.12 + i * 0.13, s = i % 2 ? 1 : -1;
    const p = V(0, 0.56 * k, 0.14 * k);
    const r = 0.07 - (0.07 - 0.042) * k;
    const m = ball(1, patch, s * r * 0.93, p.y, p.z, 8);
    m.scale.set(0.006, 0.03, 0.026);
    head.add(m);
  }
  for (let i = 0; i < 7; i++) { const k = 0.08 + i * 0.13; oval(head, patch, 0.012, 0.035, 0.02, 0, 0.56 * k + 0.01, 0.14 * k - (0.07 - 0.028 * k)); } // 목 뒤 갈기
  const hd = new THREE.Group();
  hd.position.copy(top);
  oval(hd, coat, 0.075, 0.075, 0.085, 0, 0.02, 0, 14);
  oval(hd, pale, 0.06, 0.055, 0.1, 0, -0.01, 0.1);
  for (const s of [-1, 1]) {
    hd.add(rod(V(s * 0.03, 0.07, -0.02), V(s * 0.04, 0.15, -0.04), 0.013, coat));
    hd.add(ball(0.022, knob, s * 0.04, 0.155, -0.04, 8)); // 뿔(오시콘) 끝의 까만 털
    const e = oval(hd, coat, 0.05, 0.02, 0.026, s * 0.085, 0.045, -0.035);
    e.rotation.z = s * 0.4;
    hd.add(ball(0.01, toon('#7A5A3E'), s * 0.022, 0.0, 0.195, 6, false)); // 콧구멍
  }
  petEyes(hd, 0.06, 0.035, 0.045, 0.02);
  head.add(hd);
  merge(head);
  body.add(head);
  const legs = fourLegs(body, H, 0.08, 0.2, 0.032, coat, knob, true);
  const tail = new THREE.Group();
  tail.position.set(0, ty + 0.03, -bl * 0.95);
  tail.add(rod(V(0, 0, 0), V(0, -0.22, -0.05), 0.012, coat));
  oval(tail, knob, 0.025, 0.05, 0.025, 0, -0.25, -0.055);
  merge(tail);
  body.add(tail);
  return { root, body, head, legs, tail, H, top: ty + 0.06 + top.y + 0.17 };
}

// 푸른바다거북 (2026-12-08): 낮고 둥근 등딱지(무늬 판), 노르스름한 배딱지, 둥근 머리와 짧은 부리, 긴 앞지느러미발과 짧은 뒷지느러미발.
// 지느러미발 둘을 한 묶음(FlipPair)으로 움직인다: rotation.x는 앞뒤로 젓기(땅에서 걸을 때, 걷기 코드가 바꾼다), rotation.z는 위아래로 날갯짓(헤엄칠 때).
// 묶음 자체는 돌지 않고 지느러미발마다 어깨에서 돈다
class FlipPair extends THREE.Group {
  updateMatrix() {
    for (const c of this.children) {
      const s = c.userData.side || 1;
      c.rotation.set(0, c.userData.y0 + this.rotation.x * s * 0.85, c.userData.z0 + this.rotation.z * s);
    }
    this.matrix.compose(this.position, NO_TURN, this.scale);
    this.matrixWorldNeedsUpdate = true;
  }
}
function makeTurtle(d) {
  const L = d.look || {};
  const H = 0.1, bl = 0.42, bw = 0.34, bh = 0.17, ty = H + 0.05;
  const shellC = toon(d.coat), skin = toon(L.skin || '#93A97C'), belly = toon(L.belly || '#EEDFAE'), plate = toon(L.plate || '#4F6B3B'), dark = toon('#3F3A2E');
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const torso = new THREE.Group();
  oval(torso, belly, bw * 0.9, 0.055, bl * 0.9, 0, ty - 0.01, 0, 16); // 배딱지
  const dome = mesh(new THREE.SphereGeometry(1, 22, 12, 0, TAU, 0, Math.PI / 2), shellC, 0, ty, 0);
  dome.scale.set(bw, bh, bl);
  torso.add(dome);
  // 등딱지 무늬 판: 가운데 다섯, 양옆 넷씩 (조금 어두운 판에 밝은 테)
  const onDome = (x, z) => { const k = 1 - (x * x) / (bw * bw) - (z * z) / (bl * bl); return ty + bh * Math.sqrt(Math.max(0, k)); };
  for (let i = 0; i < 5; i++) {
    const z = bl * (0.62 - i * 0.31), y = onDome(0, z);
    const m = oval(torso, plate, 0.085, 0.012, 0.075, 0, y + 0.004, z, 8);
    m.rotation.x = -Math.atan2(z / (bl * bl), (y - ty) / (bh * bh)) * 0.9;
  }
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = bl * (0.45 - i * 0.3), x = sd * bw * 0.55, y = onDome(x, z);
    const m = oval(torso, plate, 0.07, 0.012, 0.075, x, y + 0.002, z, 8);
    m.rotation.z = sd * 0.55;
  }
  // 등딱지 가장자리
  const rim = mesh(new THREE.TorusGeometry(1, 0.035, 6, 30), shellC, 0, ty + 0.005, 0);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(bw * 0.98, bl * 0.98, 1);
  torso.add(rim);
  merge(torso);
  body.add(torso);
  // 머리와 목
  const head = new THREE.Group();
  head.position.set(0, ty + 0.03, bl + 0.06);
  oval(head, skin, 0.075, 0.06, 0.1, 0, 0, -0.04, 12); // 목
  oval(head, skin, 0.095, 0.085, 0.11, 0, 0.02, 0.07, 14);
  oval(head, toon(L.plate || '#6E8552'), 0.07, 0.03, 0.07, 0, 0.085, 0.07, 10); // 머리 위 비늘
  oval(head, dark, 0.05, 0.022, 0.03, 0, -0.02, 0.165, 8); // 짧은 부리
  petEyes(head, 0.068, 0.035, 0.11, 0.019, true);
  merge(head);
  body.add(head);
  // 지느러미발: 앞은 길고 뒤는 짧다
  const flipGeo = new THREE.SphereGeometry(1, 12, 8);
  const pair = (z, len, wid, y0, z0) => {
    const g = new FlipPair();
    g.position.set(0, ty - 0.01, z);
    for (const sd of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(sd * bw * 0.82, 0, 0);
      sh.userData = { side: sd, y0: sd * y0, z0: -sd * z0 };
      const f = mesh(flipGeo, skin, sd * len * 0.9, 0, -len * 0.18);
      f.scale.set(len, 0.022, wid);
      f.rotation.y = sd * 0.25;
      sh.add(f);
      g.add(sh);
    }
    body.add(g);
    return g;
  };
  const front = pair(bl * 0.42, 0.3, 0.1, -0.5, 0.12);
  const rear = pair(-bl * 0.72, 0.15, 0.08, 0.55, 0.08);
  const tail = new THREE.Group();
  tail.position.set(0, ty, -bl * 0.98);
  const tc = mesh(new THREE.ConeGeometry(0.03, 0.08, 6), skin, 0, 0, -0.03);
  tc.rotation.x = -Math.PI / 2;
  tail.add(tc);
  merge(tail);
  body.add(tail);
  return { root, body, head, legs: [front, rear], tail, H, top: ty + bh + 0.12 };
}

export function makeAnyPet(d) {
  if (d.kind === 'parrot') return makeParrot(d);
  if (d.kind === 'rabbit') return makeRabbit(d);
  if (d.kind === 'chick') return makeChick(d);
  if (d.kind === 'lion' || d.kind === 'tiger') return makeBigCat(d);
  if (d.kind === 'bear') return makeBear(d);
  if (d.kind === 'trex') return makeTrex(d);
  if (d.kind === 'giraffe') return makeGiraffe(d);
  if (d.kind === 'turtle') return makeTurtle(d);
  return makePet(d);
}

// 탈것에 앉았을 때 차지하는 길이와 너비 (서 있을 때 모형 크기에 곱한다. 강아지·고양이는 앉아서 짧아지고, 꼬리는 밖으로 나와도 된다.
// 바다거북은 지느러미발을 접는다). 자리 고르기는 js/vehicles.js planSeats
const SEAT_FOOT = { dog: [0.72, 0.9], cat: [0.72, 1], rabbit: [0.9, 1], chick: [1, 1], parrot: [0.7, 0.9], lion: [0.75, 0.9], tiger: [0.75, 0.9],
  bear: [0.9, 0.9], trex: [0.68, 1], giraffe: [0.9, 1], turtle: [0.9, 0.6] };
const HOP_SEC = 0.42; // 탈것에 뛰어오르는 시간
const ZERO = new THREE.Vector3(), TMP_V = new THREE.Vector3(), TMP_Q = new THREE.Quaternion(), TMP_E = new THREE.Euler();
const worldYaw = (o) => { o.getWorldQuaternion(TMP_Q); return TMP_E.setFromQuaternion(TMP_Q, 'YXZ').y; };
const wrapAng = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// 주인을 졸졸 따라다니는 애완동물 (내 것과 친구 것 모두)
export class Follower {
  constructor(v, item, ownerId) {
    this.v = v;
    this.item = item;
    this.def = PET_ITEMS[item];
    this.ownerId = ownerId;
    const p = makeAnyPet(this.def);
    Object.assign(this, p);
    this.root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    this.body.children[0].traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.size = (this.def.look && this.def.look.size) || 1; // 품종마다 크기가 다르다 (골든 리트리버는 크고 포메라니안은 작다)
    this.top = p.top || 0; // 머리 꼭대기 높이 (특별한 친구. 이름표와 말풍선 자리)
    this.baseSize = this.size;
    // 탈것에 앉을 때 차지하는 크기 (크기 1일 때)
    const bb = new THREE.Box3().setFromObject(this.root), sf = SEAT_FOOT[this.def.kind] || [0.8, 1];
    this.foot1 = { L: (bb.max.z - bb.min.z) * sf[0], W: (bb.max.x - bb.min.x) * sf[1] };
    this.seat = null; // 탈것에 함께 탔으면 { veh, def 자리, holder, k 줄인 비율, ... }
    this.applyScale(); // 앵무새는 날아다니니 조금 크게
    this.root.userData.pick = { type: 'mypet', owner: ownerId, item };
    v.scene.add(this.root);
    v.pickRoots.push(this.root);
    this.walk = 0;
    this.idle = 0;
    this.hop = 0;
    this.react = 0;
    this.placed = false;
    this.setSlot(0);
    this.fly = 0; // 앵무새가 나는 정도 (0 앉음 ~ 1 날기)
    this.echoQ = null;
    this.tag = null;
    this.nameT = 0; // 이름표를 잠깐 보여 줄 남은 시간 (이름표 '만질 때만'일 때, 2026-12-21)
  }
  dispose() {
    this.leaveSeat();
    if (this.leash) { this.leash.dispose(); this.leash = null; }
    undress(this.dress);
    this.root.removeFromParent();
    const i = this.v.pickRoots.indexOf(this.root);
    if (i >= 0) this.v.pickRoots.splice(i, 1);
    if (this.bubble) this.bubble.el.remove();
    if (this.tag) this.tag.remove();
    if (this.hearts) for (const hh of this.hearts) hh.el.remove();
    if (this.care && this.care.bowl) disposeTree(this.care.bowl);
    this.care = null;
  }
  // 따라다니는 자리: 0 주인 왼쪽 뒤, 1 오른쪽 뒤, 2 가운데 조금 더 뒤 (세 마리가 겹치지 않게)
  // 따라오는 자리 i (0 왼쪽 뒤, 1 오른쪽 뒤, 2 가운데 조금 더 뒤). 넷째부터는 world.layoutPets가 자리(at: back, lat)를 정해 준다
  setSlot(i, at = null) {
    this.slot = i;
    this.side = (at ? at.lat > 0 : i === 1) ? 1 : -1; // 먹이 먹을 때 그릇 옆쪽
    const big = Math.max(1, (this.size || 1) * 0.85); // 커다란 동물은 조금 더 떨어져 따라온다
    this.back = at ? at.back : (i === 2 ? 1.75 : 1.0) * big;
    this.lat = at ? at.lat : i === 2 ? 0 : 0.7 * this.side * big;
    // 따라잡는 빠르기를 셈할 때 뺄 거리: 첫 줄은 예전과 같이 1.2, 뒷줄은 자기 자리까지 거리만큼 (멀리 선 동물이 멈춘 주인 쪽으로 내달리지 않게)
    this.far = Math.max(1.2, Math.hypot(this.back, this.lat) - 1.0);
  }
  // 집 안에서는 커다란 특별한 친구도 1.3배까지만 (방에 맞게)
  setIndoor(on) {
    if (!!on === !!this.indoor) return;
    this.indoor = !!on;
    this.size = on ? Math.min(this.baseSize, 1.3) : this.baseSize;
    this.applyScale();
    if (this.v.layoutPets && this.v.petsOf(this.ownerId).includes(this)) this.v.layoutPets(this.ownerId);
    else this.setSlot(this.slot);
  }
  // 아이가 지어 준 이름 (머리 위 작은 이름표)
  setName(name) {
    this.name = name || '';
    if (!this.name) { if (this.tag) { this.tag.remove(); this.tag = null; } return; }
    if (!this.tag) this.tag = this.v.makeLabel('', 'kv-tag kv-pet' + (this.ownerId === 'me' ? ' home-ok' : ''));
    this.tag.textContent = this.name;
    this.tag._w = 0; // 이름표 너비를 다시 잰다 (겹침 막기)
  }
  // 입은 옷 { n 목, h 머리, b 등 } (2026-12-24, js/petwear.js)
  setWear(w) {
    const c = cleanWear(w), key = JSON.stringify(c);
    if (key === (this.wearKey || '{}')) return;
    this.wearKey = key;
    this.wear = c;
    undress(this.dress);
    this.dress = dressPet(this, this.def, c);
    this.wearSeen = null; // 타고 다니는 모습에도 다시 입힌다 (world.updateFollowers)
  }
  // ---------- 산책 목줄 (2026-12-24) ----------
  // 주인 손 옆 조금 앞에서 나란히 걷는다. 줄은 world.tickLeashes가 화면마다 손과 목 사이에 그린다
  setLeash(on) {
    if (!!on === !!this.leashed) return;
    this.leashed = !!on;
    this.trail = [];
    this.react = 0; // 반기던 몸짓을 멈추고 바로 나선다
    this.ov = 0;
    this.lastO = null;
    if (!on && this.leash) { this.leash.dispose(); this.leash = null; }
  }
  tickLeash(av) {
    if (!this.leashed) return;
    const show = !!av && this.root.visible && !this.care && !this.seat && !this.trick;
    if (!show) { if (this.leash) this.leash.show(false); return; }
    if (!this.leash) this.leash = new Leash(this.root.parent || this.v.scene);
    const hand = av.arms[av.umbShow ? 0 : 1];
    av.root.updateMatrixWorld(true);
    this.root.updateMatrixWorld(true);
    hand.localToWorld(this.leash.a.set(0, -0.46, 0.03));
    collarPoint(this, this.def, this.leash.b);
    const far = this.leash.a.distanceTo(this.leash.b);
    this.leash.show(far < 6);
    if (far < 6) this.leash.set(this.leash.a, this.leash.b, Math.max(far * 1.05, Math.min(1.2 + (this.size || 1) * 0.35, far * 1.22)), groundY(this.root.position.x, this.root.position.z));
  }
  // ---------- 재주 (2026-12-24) ----------
  // k: js/petwear-data.js TRICKS. 화면 쪽을 보고 제자리에서 한다. 돌봄을 받거나 탈것에 타 있으면 하지 않는다
  startTrick(k) {
    if (!TRICK[k] || this.care || this.seat || this.trick) return false;
    this.resetPose();
    this.trick = { k, t: 0, sec: TRICK[k].sec, note: 0 };
    this.react = 0;
    this.hop = 0;
    this.fly = 0;
    return true;
  }
  endTrick(quiet = false) {
    if (!this.trick) return;
    this.trick = null;
    this.resetPose();
    this.body.rotation.y = 0;
    this.body.position.x = 0;
    this.head.rotation.set(0, 0, 0);
    if (!quiet) { this.react = 1.2; this.addHeart(); }
  }
  tickTrick(dt) {
    const c = this.trick, b = this.body, k = this.def.kind, t = (c.t += dt), f = Math.min(1, t / c.sec), bird = k === 'parrot' || k === 'chick';
    const cam = this.v.camera.position, p = this.root.position;
    this.root.rotation.y = turn(this.root.rotation.y, Math.atan2(cam.x - p.x, cam.z - p.z) + (c.k === 'roll' ? 0.5 : 0.25), dt * 9);
    const F = fitOf(this.def).back, rad = Math.max(0.1, F.h * 0.95), hc = F.up ? F.y : F.y - F.h; // 몸통 가운데 높이와 반지름
    const e = (x) => x * x * (3 - 2 * x);
    b.position.set(0, 0, 0);
    b.rotation.set(0, 0, 0);
    let lift = 0;
    if (c.k === 'sit') {
      const s = e(Math.min(1, t * 4)) * e(Math.min(1, (c.sec - t) * 4));
      if (bird || k === 'turtle') b.position.y = -0.05 * s;
      else { b.rotation.x = -0.42 * s; b.position.y = -0.1 * s; for (const l of this.legs) l.rotation.x = 0.36 * s; }
      this.head.rotation.x = (bird ? 0 : 0.3) * s;
      this.head.rotation.z = Math.sin(t * 2.6) * 0.16 * s;
    } else if (c.k === 'spin') {
      b.rotation.y = e(f) * TAU * 2;
      b.position.y = lift = Math.abs(Math.sin(f * Math.PI * 4)) * 0.08;
      for (const [i, l] of this.legs.entries()) l.rotation.x = Math.sin(t * 22) * 0.35 * (i ? -1 : 1);
    } else if (c.k === 'jump') {
      const s = Math.sin(f * Math.PI * 3), up = Math.abs(s);
      b.position.y = lift = up * (0.42 + 0.1 * Math.floor(f * 3));
      b.rotation.x = -Math.cos(f * Math.PI * 3) * (Math.floor(f * 3) % 2 ? -1 : 1) * 0.18 * (k === 'parrot' ? 0 : 1);
      this.legs[0].rotation.x = -0.5 * up; this.legs[1].rotation.x = 0.5 * up;
    } else if (c.k === 'roll') { // 옆으로 한 바퀴 데굴: 몸통 가운데를 축으로 돌고, 누우면 몸통 굵기만큼 낮아진다
      const a = e(f) * TAU, fly = k === 'parrot' ? Math.sin(f * Math.PI) * 0.9 : 0, mid = hc + (rad - hc) * (1 - Math.cos(a)) / 2 * (k === 'giraffe' ? 0.75 : 1);
      b.rotation.z = -a;
      b.position.set(-Math.sin(a) * hc, mid - Math.cos(a) * hc + fly, 0);
      lift = fly;
      const s = Math.sin(f * Math.PI);
      this.legs[0].rotation.x = -0.35 * s; this.legs[1].rotation.x = 0.35 * s;
    } else { // 춤: 좌우로 흔들흔들, 사이사이 음표
      const w = t * 7.2, s = Math.min(1, t * 3, (c.sec - t) * 3);
      b.rotation.z = Math.sin(w) * 0.17 * s;
      b.rotation.y = Math.sin(w / 2) * 0.55 * s;
      b.position.y = lift = Math.abs(Math.sin(w)) * 0.09 * s;
      this.head.rotation.z = -Math.sin(w) * 0.22 * s;
      this.legs[0].rotation.x = Math.sin(w) * 0.4 * s; this.legs[1].rotation.x = -Math.sin(w) * 0.4 * s;
      if ((c.note -= dt) <= 0) { c.note = 0.75; this.addHeart(Math.random() < 0.5 ? '🎵' : '🎶'); }
    }
    if (this.wings) { const w = c.k === 'sit' ? 0 : Math.abs(Math.sin(t * (c.k === 'dance' ? 7.2 : 20))) * 0.9; this.wings[0].rotation.z = -0.1 - w; this.wings[1].rotation.z = 0.1 + w; }
    else if (k === 'dog') this.tail.rotation.y = Math.sin(t * 18) * 0.6;
    else if (k === 'cat') this.tail.rotation.z = Math.sin(t * 5) * 0.4;
    else if (WILD_TAIL.includes(k)) this.tail.rotation.y = Math.sin(t * 5) * 0.3;
    if (t >= c.sec) this.endTrick();
    return lift * this.root.scale.y;
  }
  // 앵무새는 주인이 한 말을 조금 뒤에 따라 한다
  echo(text) {
    if (this.def.kind !== 'parrot') return;
    const t = String(text || '').trim();
    if (!/[가-힣A-Za-z]/.test(t)) return;
    const chars = [...t];
    const short = chars.length > 12 ? chars.slice(0, 12).join('') + '…' : t;
    this.echoQ = { text: chars.length <= 4 ? `${short} ${short}` : short, at: 1.1 };
  }
  say(text) {
    if (this.bubble) this.bubble.el.remove();
    this.bubble = { el: this.v.makeLabel(text, 'kv-bubble pet-say' + (this.ownerId === 'me' ? ' home-ok' : '')), life: 1.8 };
  }
  // 눌렀을 때: 깡충 뛰고 하트
  pet() {
    this.react = 2.2;
    this.hop = 1;
    this.nameT = 4.5; // 말풍선(1.8초)이 사라진 뒤 이름표가 잠깐 보인다
    this.say(PET_SOUND[this.def.kind]);
    const el = this.v.makeLabel('💕', 'kv-heart' + (this.ownerId === 'me' ? ' home-ok' : ''));
    (this.hearts || (this.hearts = [])).push({ el, pos: this.wpos(), life: 1.3 });
    return this.def.kind;
  }
  // 세상에서의 자리 (탈것에 타 있으면 탈것을 따라 움직인다)
  wpos() { return this.seat ? this.root.getWorldPosition(new THREE.Vector3()) : this.root.position.clone(); }
  // 크기: 품종 크기(앵무새는 1.3배)에, 탈것에 탔으면 자리에 맞춰 줄인 비율을 곱한다
  applyScale() {
    const b = this.size * (this.def.kind === 'parrot' ? 1.3 : 1), s = this.seat;
    this.root.scale.setScalar(s ? (b * s.k) / (s.ws || 1) : b);
  }
  // 탈것 자리 고르기에 쓰는 크기 (js/vehicles.js planSeats). wild: 커다란 특별한 친구는 덜 줄어든다
  foot() {
    const b = this.size * (this.def.kind === 'parrot' ? 1.3 : 1);
    return { L: this.foot1.L * b, W: this.foot1.W * b, wild: !!(this.def.ride || this.def.swim) };
  }
  // ---------- 탈것에 함께 타기 (world.seatPets가 자리를 정해 부른다) ----------
  // veh: 주인이 탄 탈것 모형, seat: 그 자리 (vehicles.js petSeats), k: 줄이는 비율, order: 뛰어오르는 차례.
  // 주인 곁(5m 안)에 오면 뛰어오르고, 멀리 있으면 1.2초 기다렸다가 큰 걸음으로 뛰어오른다
  board(veh, seat, k, order, dt) {
    const s = this.seat;
    if (s && s.veh === veh && s.def === seat) { if (Math.abs(s.k - k) > 0.005) { s.k = k; this.applyScale(); } return; }
    if (s) this.getOff(true);
    if (!this.placed) { this.sitOn(veh, seat, k, order, true); return; }
    this.boardWait = (this.boardWait || 0) + dt;
    const at = (seat.parent || veh).localToWorld(TMP_V.set(seat.p[0], seat.p[1], seat.p[2]));
    const pos = this.root.position;
    if (Math.hypot(at.x - pos.x, at.z - pos.z) > 5 && this.boardWait < 1.2) return;
    this.sitOn(veh, seat, k, order, false);
  }
  sitOn(veh, seat, k, order, snap) {
    const r = this.root, par = seat.parent || veh;
    this.endTrick(true);
    if (this.care) this.endCare(true);
    const from = r.getWorldPosition(new THREE.Vector3()), yaw0 = worldYaw(r);
    const holder = new THREE.Group();
    holder.position.set(seat.p[0], seat.p[1], seat.p[2]);
    holder.rotation.y = seat.yaw || 0;
    par.add(holder);
    holder.updateWorldMatrix(true, false);
    const local = holder.worldToLocal(from);
    if (local.length() > 3) local.setLength(3); // 너무 멀면 3m 앞에서 뛰어오른다
    holder.add(r);
    if (seat.show) seat.show.visible = true;
    (veh.userData.riders || (veh.userData.riders = new Set())).add(this);
    this.seat = { veh, def: seat, holder, k, t: snap ? HOP_SEC : -order * 0.12, from: local, yaw0: wrapAng(yaw0 - worldYaw(holder)),
      ws: holder.getWorldScale(new THREE.Vector3()).x, last: null, sp: 0, side: seat.p[0] > 0.05 ? 1 : seat.p[0] < -0.05 ? -1 : order % 2 ? 1 : -1, ph: order * 1.7 };
    this.boardWait = 0;
    this.trail = [];
    this.react = 0;
    this.fly = 0;
    this.drop = null;
    r.position.copy(snap ? ZERO : local);
    r.rotation.set(0, snap ? 0 : this.seat.yaw0, 0);
    this.applyScale();
  }
  // 탈것에서 내린다 (quiet: 뛰어내리는 모습 없이 그 자리에). 탈것 곁 땅에 내려와 다시 따라다닌다
  getOff(quiet = false) {
    const s = this.seat;
    if (!s) return;
    const r = this.root;
    const wp = r.getWorldPosition(new THREE.Vector3()), yaw = worldYaw(r);
    let top = s.veh;
    while (top.parent) top = top.parent;
    this.leaveSeat();
    (top.isScene ? top : this.v.scene).add(r);
    r.position.set(wp.x, 0, wp.z);
    this.v.resolve(r.position);
    r.position.y = 0;
    r.rotation.set(0, yaw, 0);
    this.applyScale();
    this.resetPose();
    this.placed = true;
    this.trail = [];
    this.boardWait = 0;
    this.drop = quiet || wp.y < 0.15 ? null : { y: wp.y, t: 0 };
  }
  // 자리에서 떼어 내기만 한다 (dispose, getOff)
  leaveSeat() {
    const s = this.seat;
    if (!s) return;
    this.seat = null;
    if (s.def.show) s.def.show.visible = false;
    if (s.veh.userData.riders) s.veh.userData.riders.delete(this);
    s.holder.removeFromParent();
    this.root.removeFromParent();
  }
  resetPose() {
    this.legs[0].rotation.x = this.legs[1].rotation.x = 0;
    this.head.rotation.set(0, 0, 0);
    this.body.position.y = 0;
    this.body.rotation.x = 0;
    this.body.rotation.z = 0;
    if (this.wings && this.def.kind === 'parrot') { this.wings[0].rotation.z = -0.1; this.wings[1].rotation.z = 0.1; }
  }
  // 탈것에 앉아 있는 모습: 강아지·고양이는 엉덩이를 대고 앉고, 달리면 바람을 맞으며 바깥을 내다보고 꼬리를 흔든다.
  // 앵무새는 날개를 접고 앉아 있다가 빨리 달리면 날개를 살짝 편다. 멈추면 두리번두리번
  tickSeat(dt) {
    const s = this.seat, r = this.root, k = this.def.kind, t = this.v.time;
    s.t += dt;
    const wp = r.getWorldPosition(TMP_V);
    if (s.last) s.sp += (Math.hypot(wp.x - s.last.x, wp.z - s.last.z) / Math.max(dt, 1e-3) - s.sp) * Math.min(1, dt * 4);
    else s.last = new THREE.Vector3();
    s.last.copy(wp);
    const go = s.sp > 1.2, fast = s.sp > 7;
    let y = 0, air = false;
    if (s.t < 0) { r.position.copy(s.from); }
    else if (s.t < HOP_SEC) { // 뛰어오른다
      const f = s.t / HOP_SEC, e = f * f * (3 - 2 * f);
      r.position.lerpVectors(s.from, ZERO, e);
      r.position.y += Math.sin(f * Math.PI) * (0.45 + s.from.length() * 0.18);
      r.rotation.y = s.yaw0 * (1 - e);
      air = true;
    } else { r.position.set(0, 0, 0); r.rotation.y = 0; }
    if (this.react > 0) this.react -= dt;
    if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt * 2.4); y += Math.sin((1 - this.hop) * Math.PI) * 0.22; }
    const look = go ? s.side * 0.4 + Math.sin(t * 1.3 + s.ph) * 0.15 : Math.sin(t * 0.7 + s.ph) * 0.65;
    if (k === 'parrot') {
      this.fly = 0;
      const flap = air ? Math.sin(t * 24) * 0.8 : fast ? 0.25 + Math.abs(Math.sin(t * 9 + s.ph)) * 0.25 : 0;
      this.wings[0].rotation.z = -0.1 - flap;
      this.wings[1].rotation.z = 0.1 + flap;
      this.legs[0].rotation.x = this.legs[1].rotation.x = 0;
      this.body.rotation.x = 0;
      this.head.rotation.y = look * 0.8;
      this.head.rotation.x = 0;
      if (this.crest) { const want = go || this.react > 0 ? (this.def.look.crestType === 'fan' ? 0.05 : 0.15) : (this.def.look.crestType === 'fan' ? -1.3 : -0.35); this.crest.rotation.x += (want - this.crest.rotation.x) * Math.min(1, dt * 7); }
    } else {
      const sit = !air && (k === 'dog' || k === 'cat');
      this.body.rotation.x += ((sit ? -0.32 : 0) - this.body.rotation.x) * Math.min(1, dt * 8);
      this.body.rotation.z = 0;
      if (air) { this.legs[0].rotation.x = -0.5; this.legs[1].rotation.x = 0.5; }
      else if (k === 'cat') this.legs[0].rotation.x = this.legs[1].rotation.x = -this.body.rotation.x;
      else if (k === 'turtle') { this.legs[0].rotation.x = 0.9; this.legs[1].rotation.x = 0.5; } // 지느러미발을 뒤로 접는다
      else this.legs[0].rotation.x = this.legs[1].rotation.x = 0;
      if (sit) y -= 0.09;
      if (k === 'rabbit' && !air) y += Math.abs(Math.sin(t * 3.1 + s.ph)) > 0.97 ? 0.03 : 0; // 가끔 코를 씰룩
      this.head.rotation.y = look;
      this.head.rotation.x = k === 'dog' && go ? -0.14 : k === 'chick' && !go && Math.sin(t * 1.3 + s.ph) > 0.85 ? 0.4 : 0; // 강아지는 코를 들고 바람을 맞는다
      if (k === 'giraffe') this.head.rotation.z = Math.sin(t * 0.9 + s.ph) * 0.12;
      if (k === 'dog') this.tail.rotation.y = Math.sin(t * (go || this.react > 0 ? 18 : 7)) * 0.6;
      else if (k === 'cat') this.tail.rotation.z = Math.sin(t * 1.8) * 0.35;
      else if (WILD_TAIL.includes(k)) this.tail.rotation.y = Math.sin(t * (go ? 4 : 1.8)) * (k === 'trex' ? 0.18 : 0.3);
    }
    this.body.position.y = y;
    this.tickLabels(dt, 0);
  }
  // ---------- 돌보기: 안아 주기(hug), 먹이 주기(feed) ----------
  // owner: 주인 root. 안아 주기는 주인 가슴 앞에 안기고, 먹이 주기는 주인 앞 바닥에 그릇을 놓으면 다가가서 먹는다
  startCare(what, owner) {
    if (!owner || !CARE_SEC[what]) return false;
    this.getOff(true); // 탈것에 타 있었으면 내려서 돌봄을 받는다
    this.endTrick(true);
    this.endCare(true);
    const k = this.def.kind, o = owner.position, yaw = owner.rotation.y;
    const c = { what, t: 0, dur: CARE_SEC[what], heartT: 0.2, said: false };
    if (what === 'feed') {
      const bowl = petBowl(k, this.size);
      const bx = o.x + Math.sin(yaw) * 0.85, bz = o.z + Math.cos(yaw) * 0.85;
      bowl.position.set(bx, 0, bz);
      bowl.visible = false; // 주인이 내려놓는 순간에 보인다
      (this.root.parent || this.v.scene).add(bowl);
      c.bowl = bowl;
      // 그릇 옆(주인이 보는 쪽에서 오른쪽)에서 그릇을 보고 먹는다. 옆모습이 보이게
      const reach = FEED_REACH[k] ? FEED_REACH[k] * this.size : 0.42;
      c.eatAt = { x: bx + Math.cos(yaw) * reach * this.side, z: bz - Math.sin(yaw) * reach * this.side };
    }
    this.care = c;
    this.react = 0;
    this.trail = [];
    return true;
  }
  // 그만 (quiet: 하트 없이). 안겨 있었으면 주인 옆에 내려온다
  endCare(quiet = false) {
    const c = this.care;
    if (!c) return;
    this.care = null;
    if (c.bowl) disposeTree(c.bowl);
    if (c.what === 'hug') this.nameT = Math.max(this.nameT, 3.5); // 안아 주고 나면 이름표가 잠깐 보인다
    const r = this.root;
    if (c.what === 'hug') { const fy = this.v.floorY ? this.v.floorY() : 0; r.position.y = fy; this.v.resolve(r.position); r.position.y = fy; } // 주인 앞에 내려온다
    this.legs[0].rotation.x = this.legs[1].rotation.x = 0;
    this.head.rotation.x = 0;
    this.head.rotation.y = 0;
    this.head.rotation.z = 0;
    this.body.position.y = 0;
    this.body.rotation.x = 0;
    if (!quiet) { this.hop = 1; this.react = 1.2; this.addHeart(); }
  }
  addHeart(sign = '💕') {
    const el = this.v.makeLabel(sign, 'kv-heart' + (this.ownerId === 'me' ? ' home-ok' : ''));
    (this.hearts || (this.hearts = [])).push({ el, pos: this.wpos(), life: 1.3 });
  }
  tickCare(dt, owner, wait) {
    const c = this.care, r = this.root, pos = r.position, k = this.def.kind, t = this.v.time;
    c.t += dt;
    const cb = this.v.on && this.v.on.onPetCare;
    const tell = (phase) => { if (cb) cb({ phase, what: c.what, kind: k, item: this.item, name: this.name || '', mine: this.ownerId === 'me' }); };
    if (wait && c.what === 'hug') { this.endCare(); return 0; } // 주인이 놀이를 시작하면 내려온다
    if (c.what === 'hug' && HUG_SIDE[k]) {
      // 커다란 특별한 친구는 안기지 않고 주인 옆에 서서 머리를 비빈다 (기린은 긴 목을 주인 쪽으로 숙인다)
      const o = owner.position, yaw = owner.rotation.y, s = this.side, lat = 0.45 + HUG_SIDE[k] * this.size;
      pos.set(o.x + Math.cos(yaw) * lat * s + Math.sin(yaw) * 0.1, 0, o.z - Math.sin(yaw) * lat * s + Math.cos(yaw) * 0.1);
      r.rotation.y = yaw;
      this.body.position.y = 0;
      this.body.rotation.x = 0;
      this.legs[0].rotation.x = this.legs[1].rotation.x = 0;
      if (k === 'giraffe') {
        this.head.rotation.x = 0.25 + Math.sin(t * 2.2) * 0.06;
        this.head.rotation.z = s * (0.42 + Math.sin(t * 2.2) * 0.05); // 주인 쪽으로 목을 기울인다
      } else {
        this.head.rotation.y = -s * (0.55 + Math.sin(t * 2.2) * 0.08); // 주인 쪽을 보고
        this.head.rotation.z = s * (0.25 + Math.sin(t * 2.6) * 0.08); // 머리를 기울여 비빈다
      }
      if (WILD_TAIL.includes(k)) this.tail.rotation.y = Math.sin(t * 3) * 0.35;
      c.heartT -= dt;
      if (c.heartT <= 0) { c.heartT = 1.1; this.addHeart(); }
      if (!c.said && c.t > 0.5) { c.said = true; tell('hug'); }
    } else if (c.what === 'hug') {
      // 주인 가슴 앞, 주인과 같은 쪽을 본다 (화면 쪽으로 얼굴이 보이게)
      const o = owner.position, yaw = owner.rotation.y;
      pos.set(o.x + Math.sin(yaw) * 0.42, o.y + (k === 'parrot' ? 0.98 : k === 'chick' ? 0.95 : 0.82), o.z + Math.cos(yaw) * 0.42);
      r.rotation.y = yaw;
      this.body.position.y = 0;
      this.body.rotation.x = k === 'parrot' ? 0 : -0.25; // 살짝 기대어 안긴다
      this.legs[0].rotation.x = this.legs[1].rotation.x = k === 'parrot' ? 0 : 0.7; // 다리는 아래로
      this.head.rotation.x = Math.sin(t * 2.2) * 0.12;
      if (k === 'parrot') { this.fly = 0; this.wings[0].rotation.z = -0.1; this.wings[1].rotation.z = 0.1; }
      if (k === 'dog') this.tail.rotation.y = Math.sin(t * 18) * 0.6;
      else if (k === 'cat') this.tail.rotation.z = Math.sin(t * 2.5) * 0.4;
      else if (WILD_TAIL.includes(k)) this.tail.rotation.y = Math.sin(t * 3) * 0.35;
      c.heartT -= dt;
      if (c.heartT <= 0) { c.heartT = 1.1; this.addHeart(); }
      if (!c.said && c.t > 0.5) { c.said = true; tell('hug'); } // 말풍선 없이 소리만 (얼굴을 가리지 않게)
    } else {
      // 먹이: 주인이 그릇을 놓으면(0.6초) 그릇 옆으로 가서 먹는다
      if (c.t > 0.6 && c.bowl && !c.bowl.visible) c.bowl.visible = true;
      pos.y = this.v.floorY ? this.v.floorY() : 0; // 내 집 2층에서 먹이를 주면 2층에서
      this.body.position.y = 0;
      if (k === 'parrot') { this.fly = 0; this.wings[0].rotation.z = -0.1; this.wings[1].rotation.z = 0.1; }
      const dx = c.eatAt.x - pos.x, dz = c.eatAt.z - pos.z, d = Math.hypot(dx, dz);
      if (c.t > 0.6 && d > 0.05) {
        const step = Math.min(d, 2.6 * dt);
        pos.x += (dx / d) * step; pos.z += (dz / d) * step;
        r.rotation.y = turn(r.rotation.y, Math.atan2(dx, dz), dt * 10);
        const st = strideOf(k, r.scale.x);
        this.walk += st ? Math.min(2.6 * st.rate, st.cap) * dt : dt * 16;
        const sw = Math.sin(this.walk) * (st ? st.amp : 0.5);
        this.legs[0].rotation.x = sw; this.legs[1].rotation.x = -sw;
      } else if (c.t > 0.6) {
        // 그릇을 보고 콕콕 (먹는 만큼 그릇이 빈다)
        const b = c.bowl.position;
        r.rotation.y = turn(r.rotation.y, Math.atan2(b.x - pos.x, b.z - pos.z), dt * 8);
        this.legs[0].rotation.x = this.legs[1].rotation.x = 0;
        this.head.rotation.x = k === 'giraffe' ? 0.3 + Math.max(0, Math.sin(t * 6)) * 0.1 : 0.45 + Math.max(0, Math.sin(t * 11)) * 0.3;
        if (k === 'dog') this.tail.rotation.y = Math.sin(t * 16) * 0.6;
        else if (WILD_TAIL.includes(k)) this.tail.rotation.y = Math.sin(t * 4) * 0.3;
        if (!c.eatStart) { c.eatStart = c.t; tell('eat'); }
        const f = Math.min(1, (c.t - c.eatStart) / Math.max(0.5, c.dur - c.eatStart - 0.4));
        const food = c.bowl.userData.food;
        food.scale.setScalar(Math.max(0.05, 1 - f));
        if (!c.said && c.t - c.eatStart > 0.8) { c.said = true; this.say('냠냠!'); tell('bite'); }
      }
    }
    if (c.t >= c.dur) { const what = c.what; this.endCare(); if (cb) cb({ phase: 'done', what, kind: k, item: this.item, name: this.name || '', mine: this.ownerId === 'me' }); return 0; }
    return c.what === 'hug' ? 0.5 : 0; // 안겨 있으면 하트와 이름표를 주인 머리 위쪽에서 띄운다
  }

  // owner: 주인 root, wait: 주인이 놀이 중이면 그 자리에서 기다린다
  update(dt, owner, wait) {
    const v = this.v, r = this.root, pos = r.position;
    if (!owner) return;
    if (this.care) { const lift = this.tickCare(dt, owner, wait); this.tickLabels(dt, lift); return; }
    if (this.seat) { this.tickSeat(dt); return; }
    const o = owner.position;
    if (this.trick) {
      if (wait || Math.hypot(o.x - pos.x, o.z - pos.z) > 5 + this.size) this.endTrick(true); // 주인이 멀리 가면 그만하고 따라간다
      else { const lift = this.tickTrick(dt); this.tickLabels(dt, lift); return; }
    }
    const yaw = owner.rotation.y;
    // 주인 뒤쪽 자리 (setSlot)
    const bx = -Math.sin(yaw) * this.back + Math.cos(yaw) * this.lat;
    const bz = -Math.cos(yaw) * this.back - Math.sin(yaw) * this.lat;
    let tx = o.x + bx, tz = o.z + bz;
    const led = this.leashed && !wait;
    if (led) { // 산책: 주인 손 옆, 반 걸음 앞. 큰 동물은 몸 너비만큼 더 떨어져서
      const sd = this.handSide || 1, big = Math.max(1, this.size || 1), out = (0.5 + fitOf(this.def).back.w * big) * sd, ahead = 0.95 + 0.12 * big;
      tx = o.x + Math.sin(yaw) * ahead + Math.cos(yaw) * out;
      tz = o.z + Math.cos(yaw) * ahead - Math.sin(yaw) * out;
      const go = this.lastO ? Math.hypot(o.x - this.lastO.x, o.z - this.lastO.z) / Math.max(dt, 1e-3) : 0;
      this.ov = (this.ov || 0) + (Math.min(16, go) - (this.ov || 0)) * Math.min(1, dt * 10);
      (this.lastO || (this.lastO = new THREE.Vector3())).copy(o);
    }
    const fy = v.atHome ? (o.y > 1.3 ? UP_Y : 0) : null; // 내 집 2층에서는 주인을 따라 2층에
    if (!this.placed || (!wait && Math.hypot(tx - pos.x, tz - pos.z) > 14)) {
      // 처음이거나 너무 멀어지면(다른 섬, 놀이기구에서 내림) 주인 곁으로 바로 온다
      pos.set(tx, fy ?? 0, tz);
      v.resolve(pos);
      pos.y = fy ?? groundY(pos.x, pos.z); // 갯벌 펄 위에서는 펄 높이에
      this.placed = true;
      this.trail = [];
    }
    // 주인이 걸어간 발자국을 따라간다 (나무, 다리 난간에 걸리지 않게)
    const tr = this.trail || (this.trail = []);
    const last = tr[tr.length - 1];
    if (!wait && (!last || Math.hypot(o.x - last.x, o.z - last.z) > 0.6)) { tr.push({ x: o.x, z: o.z }); if (tr.length > 40) tr.shift(); }
    let near = -1, nd = Infinity;
    tr.forEach((q, i) => { const dd = Math.hypot(q.x - pos.x, q.z - pos.z); if (dd < nd) { nd = dd; near = i; } });
    if (near > 0) tr.splice(0, near);
    while (tr.length && Math.hypot(tr[0].x - pos.x, tr[0].z - pos.z) < 0.5) tr.shift();
    const od = Math.hypot(o.x - pos.x, o.z - pos.z);
    // 주인에게서 제자리(setSlot)보다 꽤 멀어졌을 때만 발자국을 따라간다. 커다란 특별한 친구는 제자리가 주인에게서 2.2보다 멀어서,
    // 예전처럼 2.2로 정해 두면 멈춘 주인 곁에서 제자리와 발자국 사이를 번갈아 가며 부들부들 떨었다 (2026-12-04 고침)
    const trailAt = Math.max(2.2, Math.hypot(this.back, this.lat) + 0.6);
    if (od > (led ? Math.max(3.4, 2.4 + this.size * 0.5) : trailAt) && tr.length) { tx = tr[0].x; tz = tr[0].z; }
    let moving = false;
    if (this.react > 0) this.react -= dt;
    const d = Math.hypot(tx - pos.x, tz - pos.z);
    if (!wait && d > (led && this.ov > 0.6 ? 0.06 : 0.45) && this.react <= 0) {
      const sp = led ? Math.min(16, this.ov + d * 4.5 + 0.4) : Math.min(16, Math.max(1.6, d * 2.4, (od - (this.far || 1.2)) * 3.4)) /* 탈것을 탄 주인도 따라간다 */ * (this.def.kind === 'chick' ? 0.9 : this.def.kind === 'parrot' ? 1.15 : 1);
      const step = Math.min(d, sp * dt);
      const nx = pos.x + ((tx - pos.x) / d) * step, nz = pos.z + ((tz - pos.z) / d) * step;
      if (!inPool(nx, nz)) {
        const before = pos.clone();
        pos.x = nx; pos.z = nz;
        if (fy != null) pos.y = fy;
        v.resolve(pos);
        pos.y = fy ?? groundY(pos.x, pos.z);
        moving = before.distanceTo(pos) > step * 0.3;
        if (moving) r.rotation.y = turn(r.rotation.y, Math.atan2(tx - before.x, tz - before.z), dt * 10);
      }
      const st = strideOf(this.def.kind, this.root.scale.x);
      this.walk += st ? Math.min(sp * st.rate, st.cap) * dt : dt * sp * (this.def.kind === 'chick' ? 14 : 8);
    }
    if (!moving) r.rotation.y = turn(r.rotation.y, led ? yaw : Math.atan2(o.x - pos.x, o.z - pos.z), dt * 3);
    this.idle = moving ? 0 : this.idle + dt;
    const k = this.def.kind;
    const t = v.time;
    let lift = 0; // 앵무새가 날고 있는 높이 (말풍선, 이름표도 함께 올린다)
    if (k === 'parrot') {
      // 주인이 움직이면 날아올라 머리 위쪽을 따라오고, 멈추면 곁에 내려앉는다
      const want = moving || this.react > 0 || this.idle < 1.2 ? 1 : 0;
      this.fly += (want - this.fly) * Math.min(1, dt * (want ? 3 : 1.6));
      lift = this.fly * (1.4 + Math.sin(t * 3.1) * 0.06);
      const flap = this.fly > 0.05 ? Math.sin(t * 24) * 0.9 * Math.min(1, this.fly * 2) : 0;
      this.wings[0].rotation.z = -0.1 - flap;
      this.wings[1].rotation.z = 0.1 + flap;
      this.body.rotation.x = this.fly * 0.35;
      const hopW = !moving && this.fly < 0.1 ? Math.abs(Math.sin(t * 1.7)) > 0.97 : false;
      this.legs[0].rotation.x = this.legs[1].rotation.x = this.fly * -0.6;
      let y = lift + (hopW ? 0.04 : 0);
      if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt * 2.4); y += Math.sin((1 - this.hop) * Math.PI) * 0.3; }
      this.body.position.y = y;
      lift *= this.root.scale.y; // 말풍선·이름표는 세상 높이로
      this.head.rotation.y = !moving && this.fly < 0.2 ? Math.sin(t * 0.9) * 0.5 : 0;
      this.head.rotation.x = 0;
      if (this.crest) { // 볏은 쓰다듬거나 날아오르면 서고, 쉴 때는 눕는다
        const fan = this.def.look.crestType === 'fan';
        const up = this.react > 0 || this.fly > 0.6 || (this.echoQ && this.echoQ.at < 0.6);
        const want = up ? (fan ? 0.05 : 0.15) : (fan ? -1.3 : -0.35);
        this.crest.rotation.x += (want - this.crest.rotation.x) * Math.min(1, dt * 7);
      }
    } else {
      const st = strideOf(k, r.scale.x);
      const sw = moving ? Math.sin(this.walk) * (k === 'rabbit' ? 0.25 : st ? st.amp : 0.55) : 0;
      this.legs[0].rotation.x = sw;
      this.legs[1].rotation.x = -sw;
      let y = 0;
      if (moving) y = k === 'rabbit' ? Math.abs(Math.sin(this.walk * 0.5)) * 0.16 : Math.abs(Math.sin(this.walk)) * 0.03;
      if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt * 2.4); y += Math.sin((1 - this.hop) * Math.PI) * 0.3; }
      const sit = !moving && this.idle > 1.5 && (k === 'dog' || k === 'cat');
      this.body.rotation.x += ((sit ? -0.32 : 0) - this.body.rotation.x) * Math.min(1, dt * 6);
      if (k === 'cat' && !moving) { this.legs[0].rotation.x = -this.body.rotation.x; this.legs[1].rotation.x = -this.body.rotation.x; } // 고양이는 다리를 곧게 세운 채 엉덩이를 땅에 대고 앉는다
      this.body.rotation.z = k === 'chick' && moving ? Math.sin(this.walk) * 0.12 : 0;
      this.body.position.y = y - (sit ? 0.09 : 0);
      if (k === 'dog') this.tail.rotation.y = Math.sin(t * (this.react > 0 || d < 1.6 ? 18 : 7)) * 0.6;
      else if (k === 'cat') this.tail.rotation.z = Math.sin(t * 1.8) * 0.35;
      else if (WILD_TAIL.includes(k)) this.tail.rotation.y = Math.sin(t * (moving ? 5 : 1.8)) * (k === 'trex' ? 0.18 : 0.3);
      // 병아리는 가끔 땅을 콕콕
      this.head.rotation.x = k === 'chick' && !moving && Math.sin(t * 1.3) > 0.85 ? 0.5 : (k === 'dog' && sit ? 0.15 : 0);
    }
    if (this.drop) { // 탈것에서 뛰어내린다 (자리 높이에서 땅까지 포물선)
      const dr = this.drop;
      dr.t += dt;
      const f = Math.min(1, dr.t / 0.38);
      r.position.y = dr.y * (1 - f * f) + Math.sin(f * Math.PI) * 0.3;
      if (f >= 1) { this.drop = null; r.position.y = 0; }
    }
    this.tickLabels(dt, lift);
  }
  // 따라 하는 말, 말풍선, 이름표, 하트
  tickLabels(dt, lift) {
    if (this.dress && this.dress.wings) flapWear(this.dress, this.v.time, this.walk !== this.walk0 || this.fly > 0.4);
    this.walk0 = this.walk;
    const v = this.v, pos = this.seat ? this.root.getWorldPosition(new THREE.Vector3()) : this.root.position, k = this.def.kind;
    const sz = (this.size || 1) * (this.seat ? this.seat.k : 1); // 탈것에서 작아졌으면 이름표도 그만큼 낮게
    if (this.echoQ) {
      this.echoQ.at -= dt;
      if (this.echoQ.at <= 0) { this.say(this.echoQ.text); this.echoQ = null; this.hop = Math.max(this.hop, 0.6); }
    }
    if (this.bubble) {
      this.bubble.life -= dt;
      if (this.bubble.life <= 0) { this.bubble.el.remove(); this.bubble = null; }
      else { this.bubble.el.style.opacity = String(Math.min(1, this.bubble.life / 0.4)); v.placeLabel(this.bubble.el, pos, (this.top ? this.top + 0.12 : 1.0) * sz + lift); }
    }
    if (this.nameT > 0) this.nameT = Math.max(0, this.nameT - dt);
    if (this.tag) {
      // 이름표 (말풍선이 떠 있을 때와 1인칭으로 볼 때는 감춘다).
      // 보는 사람이 고른 이름표 보기(v.petTagMode, 가방의 '우리 집 친구'): 'touch' 누르거나 안아 줄 때만(처음 값), 'always' 늘, 'off' 안 보기
      const mode = v.petTagMode || 'touch';
      const want = mode === 'always' || (mode === 'touch' && this.nameT > 0);
      const show = want && this.root.visible && !this.bubble && !v.fp && !(this.care && this.care.what === 'hug');
      if (show) {
        v.placeLabel(this.tag, pos, (this.top || (k === 'parrot' ? 0.8 : k === 'chick' ? 0.62 : k === 'rabbit' ? 0.82 : 0.95)) * sz + lift);
        this.tag.style.opacity = mode === 'always' ? '' : String(Math.min(1, this.nameT / 0.5));
      } else this.tag.style.display = 'none';
    }
    if (this.hearts) {
      this.hearts = this.hearts.filter((hh) => {
        hh.life -= dt;
        if (hh.life <= 0) { hh.el.remove(); return false; }
        hh.el.style.opacity = String(Math.min(1, hh.life / 0.5));
        v.placeLabel(hh.el, pos, (this.top ? this.top * sz - 0.15 : 0.8) + lift + (1.3 - hh.life) * 0.9);
        return true;
      });
    }
  }
}

// ---------- 새 ----------
const FLOCKS = [
  { cx: 0, cz: 2, r: 15, y: 10.5, w: 0.13, col: '#7EC8F2', n: 4, ph: 0 },
  { cx: -4, cz: -6, r: 21, y: 13, w: -0.1, col: '#FFFDF7', n: 4, ph: 2 },
  { cx: 3, cz: 16, r: 12, y: 8.8, w: 0.16, col: '#F6D55C', n: 4, ph: 4 },
];

export class Critters {
  constructor(v) {
    this.v = v;
    this.pets = [];
    this.buildPets();
    this.buildBirds();
  }

  buildPets() {
    PETS.forEach((d, i) => {
      const p = makePet(d);
      p.def = d;
      p.route = new Route(d.route);
      p.delay = 0; // 쓰다듬는 동안 멈춘 시간
      p.react = 0;
      p.walk = 0;
      p.near = false;
      p.saidAt = -99;
      p.hop = 0;
      // 그림자는 몸통만 (그리기 횟수 줄이기)
      p.root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      p.body.children[0].traverse((o) => { if (o.isMesh) o.castShadow = true; });
      p.root.userData.pick = { type: 'pet', i };
      this.v.scene.add(p.root);
      this.v.pickRoots.push(p.root);
      this.pets.push(p);
    });
  }

  buildBirds() {
    const n = FLOCKS.reduce((a, f) => a + f.n, 0);
    const m4 = new THREE.Matrix4();
    const bodyGeo = mergeGeos([
      { geo: new THREE.SphereGeometry(1, 12, 8), m: m4.clone().makeScale(0.11, 0.1, 0.22) },
      { geo: new THREE.SphereGeometry(0.085, 10, 8), m: m4.clone().makeTranslation(0, 0.07, 0.17) },
      { geo: new THREE.ConeGeometry(0.07, 0.18, 6), m: new THREE.Matrix4().makeTranslation(0, 0.02, -0.26).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)) },
    ]);
    const beakGeo = new THREE.ConeGeometry(0.028, 0.09, 6);
    beakGeo.rotateX(Math.PI / 2);
    beakGeo.translate(0, 0.06, 0.29);
    const wingGeo = new THREE.SphereGeometry(1, 10, 6);
    wingGeo.scale(0.2, 0.02, 0.09);
    wingGeo.translate(0.2, 0, 0);
    const white = new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: toonGradient() });
    const wingMat = new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: toonGradient(), side: THREE.DoubleSide });
    this.birdBody = new THREE.InstancedMesh(bodyGeo, white, n);
    this.birdBeak = new THREE.InstancedMesh(beakGeo, toon('#F49A4C'), n);
    this.birdWing = new THREE.InstancedMesh(wingGeo, wingMat, n * 2);
    const col = new THREE.Color();
    let k = 0;
    this.birds = [];
    FLOCKS.forEach((f, fi) => {
      for (let j = 0; j < f.n; j++) {
        col.set(f.col);
        this.birdBody.setColorAt(k, col);
        this.birdWing.setColorAt(k * 2, col);
        this.birdWing.setColorAt(k * 2 + 1, col);
        this.birds.push({ f: fi, j, k });
        k++;
      }
    });
    for (const im of [this.birdBody, this.birdBeak, this.birdWing]) {
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.v.scene.add(im);
    }
    this.birdBody.castShadow = true;
    this.birdWing.castShadow = false;
    this.tmp = { m: new THREE.Matrix4(), w: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ'), p: V(), s: V(1, 1, 1), mirror: new THREE.Matrix4().makeScale(-1, 1, 1), rz: new THREE.Matrix4(), out: new THREE.Matrix4() };
    this.chirpAt = 8 + Math.random() * 10;
  }

  // 누른 동물: 잠깐 멈춰서 나를 보고, 하트와 소리
  pet(i) {
    const p = this.pets[i];
    if (!p) return null;
    p.react = 3;
    p.hop = 1;
    this.bubble(p, p.def.kind === 'cat' ? '야옹~' : '멍멍!');
    this.heart(p);
    return { kind: p.def.kind, name: p.def.name, pos: p.root.position.clone() };
  }
  bubble(p, text) {
    if (p.bubble) p.bubble.el.remove();
    const el = this.v.makeLabel(text, 'kv-bubble pet-say');
    p.bubble = { el, life: 1.8 };
  }
  heart(p) {
    const el = this.v.makeLabel('💕', 'kv-heart' + (this.ownerId === 'me' ? ' home-ok' : ''));
    (this.hearts || (this.hearts = [])).push({ el, pos: p.root.position.clone(), life: 1.3 });
  }

  update(T, dt) {
    const v = this.v;
    const pl = v.player && (v.mode === 'play' || v.mode === 'game') ? v.player.root.position : null;
    const at = { x: 0, z: 0, h: 0 };
    for (const p of this.pets) {
      if (p.react > 0) { p.react -= dt; p.delay += dt; }
      const Tl = T + p.def.ph - p.delay;
      const cyc = Math.floor(Tl / CYCLE), c = Tl - cyc * CYCLE;
      const walking = c < WALK && p.react <= 0;
      const d = p.def.speed * (cyc * WALK + Math.min(c, WALK));
      p.route.at(d, at);
      const r = p.root;
      r.position.x = at.x; r.position.z = at.z;
      let want = at.h;
      const near = pl && Math.hypot(pl.x - at.x, pl.z - at.z) < 3.2;
      if ((p.react > 0 || (!walking && near)) && pl) want = Math.atan2(pl.x - at.x, pl.z - at.z);
      r.rotation.y = turn(r.rotation.y, want, dt * (walking ? 10 : 4));
      // 가까이 가면 한 번 인사
      if (near && !p.near && v.time - p.saidAt > 25) { p.saidAt = v.time; this.bubble(p, p.def.kind === 'cat' ? '야옹' : '멍!'); if (this.onSound) this.onSound(p.def.kind, true); }
      p.near = !!near;
      // 걷기와 앉기
      if (walking) p.walk += dt * p.def.speed * 9;
      const sw = walking ? Math.sin(p.walk) * 0.55 : 0;
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      const sit = !walking && p.react <= 0 && p.def.kind === 'cat';
      p.body.rotation.x += ((sit ? -0.32 : 0) - p.body.rotation.x) * Math.min(1, dt * 6);
      if (p.def.kind === 'cat' && !walking) { p.legs[0].rotation.x = -p.body.rotation.x; p.legs[1].rotation.x = -p.body.rotation.x; } // 다리는 곧게 세운 채 앉는다
      let y = walking ? Math.abs(Math.sin(p.walk)) * 0.03 : 0;
      if (p.hop > 0) { p.hop = Math.max(0, p.hop - dt * 2.4); y += Math.sin((1 - p.hop) * Math.PI) * 0.3; }
      p.body.position.y = y - (sit ? 0.09 : 0); // 앉으면 엉덩이를 낮춘다
      // 꼬리: 강아지는 반가우면 빨리 흔든다
      const happy = p.react > 0 || near;
      if (p.def.kind === 'dog') p.tail.rotation.y = Math.sin(v.time * (happy ? 20 : 7)) * (happy ? 0.7 : 0.35);
      else p.tail.rotation.z = Math.sin(v.time * 1.8 + p.def.ph) * 0.35;
      p.head.rotation.x = walking ? Math.sin(p.walk * 2) * 0.04 : (p.def.kind === 'dog' && !happy ? 0.25 : 0);
      if (p.bubble) {
        p.bubble.life -= dt;
        if (p.bubble.life <= 0) { p.bubble.el.remove(); p.bubble = null; }
        else { p.bubble.el.style.opacity = String(Math.min(1, p.bubble.life / 0.4)); v.placeLabel(p.bubble.el, r.position, 1.25); }
      }
    }
    if (this.hearts) {
      this.hearts = this.hearts.filter((hh) => {
        hh.life -= dt;
        if (hh.life <= 0) { hh.el.remove(); return false; }
        hh.el.style.opacity = String(Math.min(1, hh.life / 0.5));
        v.placeLabel(hh.el, hh.pos, 0.9 + (1.3 - hh.life) * 0.9);
        return true;
      });
    }
    this.updateBirds(T, pl, dt);
  }

  updateBirds(T, pl, dt) {
    const { m, w, q, e, p, s, mirror, rz, out } = this.tmp;
    let near = false;
    for (const b of this.birds) {
      const f = FLOCKS[b.f];
      const a = f.ph + f.w * T;
      const dir = Math.sign(f.w);
      const cx = f.cx + Math.cos(a) * f.r, cz = f.cz + Math.sin(a) * f.r;
      const hx = -Math.sin(a) * dir, hz = Math.cos(a) * dir;
      const h = Math.atan2(hx, hz);
      const rank = Math.ceil(b.j / 2), side = b.j === 0 ? 0 : (b.j % 2 ? 1 : -1);
      // 옆으로 벌어지고 뒤로 처지는 V자 모양
      const ox = side * rank * 0.75, oz = -rank * 0.8;
      const c = Math.cos(h), sn = Math.sin(h);
      p.set(cx + ox * c + oz * sn, f.y + Math.sin(T * 0.35 + b.f) * 0.8 + Math.sin(T * 1.7 + b.j) * 0.15, cz - ox * sn + oz * c);
      if (pl && Math.hypot(p.x - pl.x, p.z - pl.z) < 10) near = true;
      e.set(0, h, -dir * 0.3);
      q.setFromEuler(e);
      m.compose(p, q, s);
      this.birdBody.setMatrixAt(b.k, m);
      this.birdBeak.setMatrixAt(b.k, m);
      const glide = Math.sin(T * 0.6 + b.j * 1.3 + b.f) > 0.35;
      const ang = glide ? 0.12 + Math.sin(T * 3 + b.j) * 0.05 : Math.sin(T * 12 + b.j * 1.1) * 0.75;
      w.makeTranslation(0.07, 0.05, 0).multiply(rz.makeRotationZ(ang));
      this.birdWing.setMatrixAt(b.k * 2, out.multiplyMatrices(m, w));
      w.makeTranslation(-0.07, 0.05, 0).multiply(rz.makeRotationZ(-ang)).multiply(mirror);
      this.birdWing.setMatrixAt(b.k * 2 + 1, out.multiplyMatrices(m, w));
    }
    this.birdBody.instanceMatrix.needsUpdate = true;
    this.birdBeak.instanceMatrix.needsUpdate = true;
    this.birdWing.instanceMatrix.needsUpdate = true;
    // 가끔 짹짹
    this.chirpAt -= dt;
    if (near && this.chirpAt <= 0 && this.onSound) { this.chirpAt = 25 + Math.random() * 20; this.onSound('bird', true); }
  }
}
