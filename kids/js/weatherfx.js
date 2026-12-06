// 진숲 어린이 마을 — 날씨 모습: 비, 눈, 구름, 번개 (천둥번개 때, 그리고 2026-12-06부터 비가 올 때도 가끔 번쩍하고 번개 줄기가 보인다)
// 빗줄기와 눈송이는 카메라가 보는 곳 둘레의 상자 안에서만 내리고, 상자 밖으로 나가면 반대쪽으로 다시 들어온다.
// (마을이든 내 집이든 지금 보이는 장면에 root를 넣는다)
import * as THREE from './three.module.min.js';
import { toonGradient } from './avatar.js';
import { mergeGeos } from './merge.js';

const BOX = 34, TOP = 20; // 상자 가로·세로, 높이
const TAU = Math.PI * 2;

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.55, 'rgba(255,255,255,.9)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 구름 한 덩이: 공 몇 개를 합친 것 (한 번에 그린다)
function cloudGeo(rand) {
  const parts = [];
  const n = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const g = new THREE.SphereGeometry(1, 12, 8);
    const r = 2.2 + rand() * 1.8;
    g.scale(r * 1.25, r * 0.72, r);
    g.translate((i - (n - 1) / 2) * 2.6 + (rand() - 0.5) * 1.2, (rand() - 0.3) * 1.1, (rand() - 0.5) * 2.2);
    parts.push(g);
  }
  const I = new THREE.Matrix4();
  return mergeGeos(parts.map((geo) => ({ geo, m: I })));
}

export class WeatherFx {
  constructor({ coarse = false } = {}) {
    this.root = new THREE.Group();
    this.root.name = 'weather';
    this.coarse = coarse;
    this.kind = 'clear';
    this.level = 0;
    this.wind = 0;
    this.seed = 7;
    const rand = () => { this.seed = (this.seed * 16807) % 2147483647; return (this.seed - 1) / 2147483646; };
    // 비: 짧은 선분
    this.rainN = coarse ? 900 : 1600;
    this.rainPos = new Float32Array(this.rainN * 6);
    this.rainSp = new Float32Array(this.rainN);
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: '#E2EAF2', transparent: true, opacity: 0.6, depthWrite: false });
    this.rain = new THREE.LineSegments(rg, this.rainMat);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.root.add(this.rain);
    // 눈: 둥근 점
    this.snowN = coarse ? 700 : 1200;
    this.snowPos = new Float32Array(this.snowN * 3);
    this.snowPh = new Float32Array(this.snowN);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(this.snowPos, 3));
    this.snowMat = new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.32, map: dotTexture(), transparent: true, depthWrite: false, sizeAttenuation: true });
    this.snow = new THREE.Points(sg, this.snowMat);
    this.snow.frustumCulled = false;
    this.snow.visible = false;
    this.root.add(this.snow);
    this.placed = false;
    // 구름: 섬 위 높은 하늘에 천천히 흘러간다
    // 구름은 조금 비친다 (섬 전체를 볼 때 섬을 다 가리지 않게)
    const cm = (c) => new THREE.MeshToonMaterial({ color: c, gradientMap: toonGradient(), transparent: true, opacity: 0.82, depthWrite: false });
    this.cloudMatW = cm('#FFFFFF');
    this.cloudMatG = cm('#B9C2CC');
    this.cloudMatD = cm('#8792A0');
    this.clouds = [];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(cloudGeo(rand), this.cloudMatW);
      const a = rand() * TAU, d = 20 + rand() * 64;
      m.position.set(Math.cos(a) * d, 30 + rand() * 8, Math.sin(a) * d + 30); // 섬 넷의 가운데 둘레
      m.userData.sp = 0.5 + rand() * 0.6;
      m.castShadow = false;
      m.receiveShadow = false;
      m.visible = false;
      this.root.add(m);
      this.clouds.push(m);
    }
    // 지붕이 걷힌 집의 방 넓이 (세계 좌표 {x0, x1, z0, z1} 목록). 카메라에서 볼 때 방 위에 겹쳐 보이는 빗줄기와 눈송이는 그리지 않는다 (2026-12-06)
    this.cover = null;
    this.flash = 0;     // 번개 밝기 (0~1)
    this.nextBolt = 6;  // 다음 번개까지 초
    this.onThunder = null;
    // 번개 줄기: 번쩍할 때 먼 하늘에서 땅으로 지그재그로 내려오는 빛 (0.2초쯤 보인다). 2026-12-06 더함
    this.boltMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false, toneMapped: false, fog: false });
    this.glowMat = new THREE.MeshBasicMaterial({ color: '#7FA6FF', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending });
    this.bolt = new THREE.Group();
    this.bolt.visible = false;
    this.root.add(this.bolt);
    this.boltShow = 0;
    // 기기에서 '동작 줄이기'를 켜 두었으면 번쩍임을 약하게 (빛에 예민한 아이를 위해)
    this.calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  // 번개 줄기 모양을 새로 만든다: S(하늘)에서 G(땅)까지 지그재그 한 줄기와 짧은 가지 둘. side: 지그재그가 흔들리는 방향,
  // r: 줄기 굵기. 마을 카메라는 땅을 내려다보므로 줄기를 카메라를 마주 보는 면에 그려서 화면 위 끝에서 땅까지 길게 보이게 한다
  makeBolt(S, G, side, r) {
    for (const m of this.bolt.children) m.geometry.dispose();
    this.bolt.clear();
    const segs = [];
    const span = S.distanceTo(G), n = 10;
    const main = [S.clone()];
    for (let i = 1; i < n; i++) main.push(S.clone().lerp(G, i / n).addScaledVector(side, (Math.random() - 0.5) * span * 0.14));
    main.push(G.clone());
    for (let i = 0; i < n; i++) segs.push([main[i], main[i + 1], r]);
    for (const k of [3, 6]) { // 가지: 줄기 중간에서 옆으로 비스듬히 아래로
      const dir = Math.random() < 0.5 ? -1 : 1, down = G.clone().sub(S).normalize();
      let p = main[k];
      for (let i = 0; i < 3; i++) {
        const q = p.clone().addScaledVector(down, span * (0.05 + Math.random() * 0.04)).addScaledVector(side, dir * span * (0.04 + Math.random() * 0.04));
        segs.push([p, q, r * 0.55]);
        p = q;
      }
    }
    const items = (scale) => segs.map(([a, b, rr]) => {
      const geo = new THREE.CylinderGeometry(rr * scale, rr * scale, a.distanceTo(b) + rr * scale, 5, 1, true);
      const m = new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1));
      return { geo, m };
    });
    const core = new THREE.Mesh(mergeGeos(items(1)), this.boltMat);
    const glow = new THREE.Mesh(mergeGeos(items(3.2)), this.glowMat);
    for (const m of [glow, core]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; this.bolt.add(m); }
  }
  // 번개 줄기를 놓는다: 화면 가운데보다 조금 위, 왼쪽이나 오른쪽에 보이는 땅 G에 떨어지고(가운데의 내 아바타에는 떨어지지 않는다),
  // 위쪽은 화면 위 끝 밖에서 시작한다. 카메라가 없으면 G 위 하늘에서 곧게 내려온다
  placeBolt(focus, camera) {
    const V = THREE.Vector3;
    let G = null, S = null, side = new V(1, 0, 0), r = 0.16;
    if (camera) {
      this.ray = this.ray || new THREE.Raycaster();
      const sx = (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.4);
      this.ray.setFromCamera(new THREE.Vector2(sx, 0.12 + Math.random() * 0.28), camera);
      G = this.ray.ray.intersectPlane(new THREE.Plane(new V(0, 1, 0), 0), new V());
      if (G && G.distanceTo(focus) < 70) {
        const fwd = camera.getWorldDirection(new V());
        const depth = G.clone().sub(camera.position).dot(fwd);
        this.ray.setFromCamera(new THREE.Vector2(sx + (Math.random() - 0.5) * 0.35, 1.15), camera);
        const k = depth / this.ray.ray.direction.dot(fwd);
        S = this.ray.ray.origin.clone().addScaledVector(this.ray.ray.direction, k);
        side = new V().crossVectors(fwd, G.clone().sub(S)).normalize();
        r = Math.max(0.06, depth * 0.0045); // 화면에서 굵기가 비슷하게
      } else G = null;
    }
    if (!G) {
      const a = Math.random() * TAU;
      G = new V(focus.x + Math.sin(a) * 18, 0, focus.z + Math.cos(a) * 18);
      S = G.clone().setY(31);
    }
    this.makeBolt(S, G, side, r);
  }
  // 번개 한 번: flashes 번쩍이는 때(초), power 밝기, far 천둥까지 걸리는 시간이 길고 소리가 작다
  strike(flashes, power, far) {
    this.boltAt = flashes.slice();
    this.boltClock = 0;
    this.boltPower = power * (this.calm ? 0.4 : 1);
    this.boltPlace = true; // 다음 update에서 카메라를 보고 놓는다 (placeBolt)
    if (this.onThunder) setTimeout(() => this.onThunder(far ? 0.6 : 1), (far ? 1400 : 500) + Math.random() * 1400);
  }
  // kind: clear, partly, cloudy, fog, drizzle, rain, snow, storm. level: 비·눈 세기 (0~1)
  set(kind, level = 0.6, wind = 0) {
    this.kind = kind;
    this.level = Math.max(0, Math.min(1, level));
    this.wind = Math.max(-1, Math.min(1, wind / 10));
    const wet = kind === 'drizzle' || kind === 'rain' || kind === 'storm';
    this.wantRain = wet;
    this.wantSnow = kind === 'snow';
    this.rain.visible = wet && !this.far;
    this.snow.visible = this.wantSnow && !this.far;
    this.rainMat.opacity = kind === 'drizzle' ? 0.45 : kind === 'storm' ? 0.72 : 0.62;
    const nClouds = kind === 'clear' ? 0 : kind === 'partly' ? 6 : kind === 'fog' ? 0 : 14;
    const mat = kind === 'storm' ? this.cloudMatD : wet || kind === 'cloudy' || kind === 'snow' ? this.cloudMatG : this.cloudMatW;
    this.clouds.forEach((c, i) => { c.visible = i < nClouds; c.material = mat; });
    this.placed = false;
    if (kind !== 'storm' && kind !== 'rain') { this.flash = 0; this.boltShow = 0; this.boltAt = null; }
    if (kind === 'rain') this.nextBolt = Math.max(this.nextBolt, 8 + Math.random() * 10); // 비가 오기 시작하고 조금 뒤부터
  }
  // 상자 안에 다시 뿌린다 (처음, 또는 장면이 바뀌었을 때)
  scatter(f) {
    for (let i = 0; i < this.rainN; i++) {
      const x = f.x + (Math.random() - 0.5) * BOX, z = f.z + (Math.random() - 0.5) * BOX, y = Math.random() * TOP;
      this.setDrop(i, x, y, z);
      this.rainSp[i] = 0.85 + Math.random() * 0.3;
    }
    for (let i = 0; i < this.snowN; i++) {
      this.snowPos[i * 3] = f.x + (Math.random() - 0.5) * BOX;
      this.snowPos[i * 3 + 1] = Math.random() * TOP;
      this.snowPos[i * 3 + 2] = f.z + (Math.random() - 0.5) * BOX;
      this.snowPh[i] = Math.random() * TAU;
    }
    this.placed = true;
  }
  setDrop(i, x, y, z) {
    const p = this.rainPos, k = i * 6;
    const len = this.kind === 'drizzle' ? 0.32 : 0.62;
    p[k] = x; p[k + 1] = y; p[k + 2] = z;
    p[k + 3] = x - this.wind * len * 0.5; p[k + 4] = y + len; p[k + 5] = z;
  }
  // focus: 카메라가 보는 곳 (Vector3), t: 시간, far: 섬 전체처럼 멀리서 볼 때 (빗줄기·눈송이는 감추고 구름만)
  // camera: 장면 카메라 (번개 줄기가 화면 위쪽에 보이도록 놓는다)
  update(dt, focus, t, far = false, camera = null) {
    if (!focus) return;
    if (far !== this.far) {
      this.far = far;
      this.rain.visible = !!this.wantRain && !far;
      this.snow.visible = !!this.wantSnow && !far;
      if (!far) this.placed = false;
    }
    if (!this.placed) this.scatter(focus);
    const half = BOX / 2;
    // 카메라에서 (x, y, z)를 지나 땅까지 이은 곳이 방 안이면 true: 화면에서 방 위에 겹쳐 보인다
    const cover = this.cover && this.cover.length && camera ? this.cover : null;
    const cp = camera ? camera.position : null;
    const hides = (x, y, z) => {
      if (y >= cp.y) return false;
      const k = cp.y / (cp.y - y), gx = cp.x + (x - cp.x) * k, gz = cp.z + (z - cp.z) * k;
      for (const r of cover) if (gx >= r.x0 && gx <= r.x1 && gz >= r.z0 && gz <= r.z1) return true;
      return false;
    };
    const wrap = (v, c) => (v - c > half ? v - BOX : v - c < -half ? v + BOX : v);
    if (this.rain.visible) {
      // 세기에 따라 보이는 빗줄기 수를 줄인다
      const n = Math.max(80, Math.round(this.rainN * (0.25 + 0.75 * this.level)));
      this.rain.geometry.setDrawRange(0, n * 2);
      const fall = (this.kind === 'drizzle' ? 9 : 19) * dt;
      const p = this.rainPos;
      for (let i = 0; i < n; i++) {
        const k = i * 6;
        let x = p[k], y = p[k + 1] - fall * this.rainSp[i], z = p[k + 2];
        x += this.wind * fall * 0.35;
        if (y < 0) { y += TOP; x = focus.x + (Math.random() - 0.5) * BOX; z = focus.z + (Math.random() - 0.5) * BOX; }
        x = wrap(x, focus.x); z = wrap(z, focus.z);
        if (cover && hides(x, y, z)) y = -2; // 땅 밑에 두면 다음 화면에서 하늘 위에서 다시 떨어진다
        this.setDrop(i, x, y, z);
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    if (this.snow.visible) {
      const n = Math.max(80, Math.round(this.snowN * (0.3 + 0.7 * this.level)));
      this.snow.geometry.setDrawRange(0, n);
      const p = this.snowPos;
      for (let i = 0; i < n; i++) {
        const k = i * 3, ph = this.snowPh[i];
        let x = p[k] + (Math.sin(t * 0.9 + ph) * 0.5 + this.wind * 0.8) * dt;
        let y = p[k + 1] - (1.1 + (ph % 1) * 0.5) * dt;
        let z = p[k + 2] + Math.cos(t * 0.7 + ph) * 0.4 * dt;
        if (y < 0) { y += TOP; x = focus.x + (Math.random() - 0.5) * BOX; z = focus.z + (Math.random() - 0.5) * BOX; }
        p[k] = wrap(x, focus.x); p[k + 1] = y; p[k + 2] = wrap(z, focus.z);
        if (cover && hides(p[k], y, p[k + 2])) p[k + 1] = -1;
      }
      this.snow.geometry.attributes.position.needsUpdate = true;
    }
    for (const c of this.clouds) {
      if (!c.visible) continue;
      c.position.x += c.userData.sp * (0.6 + Math.abs(this.wind) * 2) * dt;
      if (c.position.x > 96) c.position.x -= 192;
    }
    // 번개: 천둥번개일 때 6~16초마다 두 번 번쩍, 조금 뒤에 우르릉.
    // 비가 올 때도(2026-12-06부터) 가끔 친다: 비가 셀수록 자주(약 20~45초마다), 한 번(가끔 두 번) 번쩍, 천둥은 조금 멀리서 작게
    if (this.kind === 'storm' || this.kind === 'rain') {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) {
        if (this.kind === 'storm') { this.nextBolt = 6 + Math.random() * 10; this.strike([0, 0.22], 1, false); }
        else { this.nextBolt = 32 - 12 * this.level + Math.random() * 13; this.strike(Math.random() < 0.35 ? [0, 0.2] : [0], 0.75, true); }
      }
    }
    if (this.boltPlace && focus) { this.boltPlace = false; this.placeBolt(focus, camera); }
    if (this.boltAt) {
      this.boltClock += dt;
      while (this.boltAt.length && this.boltClock >= this.boltAt[0]) { this.flash = this.boltPower || 1; this.boltShow = 0.18; this.boltAt.shift(); }
      if (!this.boltAt.length) this.boltAt = null;
    }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 7);
    if (this.boltShow > 0) {
      this.boltShow = Math.max(0, this.boltShow - dt);
      const o = Math.min(1, this.boltShow / 0.06);
      this.boltMat.opacity = o;
      this.glowMat.opacity = 0.6 * o;
    }
    this.bolt.visible = this.boltShow > 0;
  }
}
