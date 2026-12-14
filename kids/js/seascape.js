// 진숲 어린이 마을 — 아름다운 바닷속 풍경 (2026-12-10)
// 목사님: '바다 속에 들어가면 아름다운 바다 풍경이 펼쳐지면 좋겠어'.
// 바다거북을 타고 잠수하면 보이는 바닷속을 꾸민다. 그림 파일을 받아 쓰지 않고 모두 여기서 그린다.
// - 물빛: 얕은 곳은 밝은 옥빛, 깊을수록 짙은 바닷빛 (안개 색은 world.js underwater가 정하고, 둥근 물빛 하늘이 카메라를 따라온다)
// - 물결 빛무늬: 바닥, 바위, 산호 위에 일렁이는 빛 그물 (캔버스로 만든 보로노이 무늬 둘을 서로 다르게 흘려 겹친다)
// - 빛줄기: 물 면에서 해 쪽으로 비스듬히 내려오는 햇빛 줄기
// - 물 면: 아래에서 올려다보면 물결이 반짝이고, 바로 위는 하늘이 밝게 보인다(스넬의 창: 깊이의 약 1.13배 반지름)
// - 떠다니는 작은 알갱이, 공기 방울(거북 뒤, 바닷속 마을 바닥 틈)
// - 산호 정원: 둥근 산호, 가지 산호, 부채 산호, 탁자 산호, 관해면, 말미잘, 성게, 고둥 껍데기, 바위, 다시마 숲
// - 알록달록한 작은 물고기 무리, 말미잘 곁 흰동가리, 천천히 날갯짓하는 쥐가오리
// 같은 모양은 한 번에 그리고(InstancedMesh), 흔들림과 빛무늬는 그래픽 카드가 계산해서 휴대폰에서도 가볍게 한다.
import * as THREE from './three.module.min.js';
import { toonGradient } from './avatar.js';
import { mergeGeos } from './merge.js';

const U = { uTime: { value: 0 }, uCaus: { value: null }, uCausK: { value: 1 } }; // 바닷속 재질이 함께 쓰는 값
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- 물결 빛무늬 그림: 이어 붙여도 이음매가 없는 보로노이 무늬의 칸 경계가 밝다 ----------
function causticTexture() {
  const N = 256, C = 8, pts = [];
  let s = 77;
  const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) pts.push([(i + 0.12 + r() * 0.76) / C, (j + 0.12 + r() * 0.76) / C]);
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d'), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N, v = (y + 0.5) / N, ci = Math.floor(u * C), cj = Math.floor(v * C);
      let f1 = 9, f2 = 9;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const ii = (ci + di + C) % C, jj = (cj + dj + C) % C, p = pts[jj * C + ii];
          const dx = u - (p[0] + (ci + di - ii) / C), dy = v - (p[1] + (cj + dj - jj) / C), d = Math.sqrt(dx * dx + dy * dy);
          if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
        }
      }
      const e = (f2 - f1) * C; // 칸 경계에서 0
      const val = Math.pow(Math.max(0, 1 - e * 2.6), 2.2);
      const k = (y * N + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(val * 255);
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------- 바닷속 재질: 툰 재질에 물결 빛무늬(caus), 물살에 흔들림(sway: 높이의 제곱만큼), 꼬리 흔들기(wig), 날갯짓(flap)을 더한다 ----------
export function seaToon(color, { caus = true, sway = 0, wig = false, flap = 0, vertexColors = false, side = THREE.FrontSide } = {}) {
  if (!U.uCaus.value) U.uCaus.value = causticTexture();
  const m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), vertexColors, side });
  const defs = {};
  if (caus) defs.KV_CAUS = '';
  if (sway) defs.KV_SWAY = '';
  if (wig) defs.KV_WIG = '';
  if (flap) defs.KV_FLAP = '';
  m.defines = defs;
  const sw = { value: sway }, fp = { value: flap };
  m.userData.flapPh = fp;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.uniforms.uCaus = U.uCaus;
    sh.uniforms.uCausK = U.uCausK;
    sh.uniforms.uSway = sw;
    sh.uniforms.uFlap = fp;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uSway;\nuniform float uFlap;\nvarying vec3 vCwp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#if defined(KV_SWAY) || defined(KV_WIG)
{
  vec3 ip = vec3(0.0);
#ifdef USE_INSTANCING
  ip = instanceMatrix[3].xyz;
#endif
  float ph = ip.x * 0.37 + ip.z * 0.53;
#ifdef KV_SWAY
  float hh = max(transformed.y, 0.0) * max(transformed.y, 0.0);
  transformed.x += sin(uTime * 1.25 + ph) * uSway * hh;
  transformed.z += cos(uTime * 0.95 + ph * 1.3) * uSway * 0.6 * hh;
#endif
#ifdef KV_WIG
  float back = max(-transformed.z - 0.06, 0.0);
  transformed.x += sin(uTime * 10.0 + ph * 5.0) * back * 0.45;
#endif
}
#endif
#ifdef KV_FLAP
{
  float ax = abs(transformed.x);
  transformed.y += sin(uTime * 1.5 + uFlap - ax * 0.8) * ax * ax * 0.32;
}
#endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{
  vec4 cw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  cw = instanceMatrix * cw;
#endif
  vCwp = (modelMatrix * cw).xyz;
}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uCausK;\nuniform sampler2D uCaus;\nvarying vec3 vCwp;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
#ifdef KV_CAUS
{
  vec2 cp = vCwp.xz * 0.115;
  float c1 = texture2D(uCaus, cp + vec2(uTime * 0.021, uTime * 0.014)).r;
  float c2 = texture2D(uCaus, cp * 1.37 + vec2(0.41 - uTime * 0.016, 0.17 + uTime * 0.023)).r;
  float cz = min(c1, c2) * 1.25;
  float up = clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)), 0.0, 1.0);
  float sh = clamp((vCwp.y + 31.0) / 28.0, 0.22, 1.0); // 깊을수록 물결 빛무늬가 옅어진다 (바닥 -30)
  gl_FragColor.rgb += vec3(0.55, 0.9, 1.0) * cz * uCausK * sh * (0.25 + 0.75 * up);
}
#endif`);
  };
  m.customProgramCacheKey = () => 'kvsea' + Object.keys(defs).join('');
  return m;
}

// 색을 칠한 조각들을 한 모양으로 (꼭짓점 색)
function painted(parts) {
  const items = parts.map(([g, color, m]) => {
    const c = new THREE.Color(color), n = g.attributes.position.count, C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return { geo: g, m: m || new THREE.Matrix4() };
  });
  return mergeGeos(items);
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) =>
  new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(s, sy, sz));

// ---------- 모양들 (한 번 만들어 여러 곳에 그린다) ----------
function shapes() {
  const S = {};
  S.rock = new THREE.DodecahedronGeometry(1, 0);
  S.mound = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2); // 둥근(뇌) 산호
  { // 가지 산호: 굵은 가지 다섯에 잔가지
    const parts = [];
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2 + 0.3, L = 0.8 + (j % 3) * 0.25, tilt = 0.35 + (j % 2) * 0.2;
      const b = new THREE.CylinderGeometry(0.055, 0.09, L, 5, 1, true);
      b.translate(0, L / 2, 0);
      parts.push({ geo: b, m: M4(0, 0, 0, Math.cos(a) * tilt, 0, Math.sin(a) * tilt) });
      const tw = new THREE.CylinderGeometry(0.035, 0.05, L * 0.5, 4, 1, true);
      tw.translate(0, L * 0.25, 0);
      const tip = new THREE.Vector3(0, L * 0.6, 0).applyEuler(new THREE.Euler(Math.cos(a) * tilt, 0, Math.sin(a) * tilt));
      parts.push({ geo: tw, m: M4(tip.x, tip.y, tip.z, Math.cos(a + 1) * 0.7, 0, Math.sin(a + 1) * 0.7) });
    }
    S.branch = mergeGeos(parts);
  }
  S.fan = new THREE.CircleGeometry(1, 18, 0, Math.PI); // 부채 산호 (서 있는 반원)
  { // 탁자 산호: 넓고 얇은 판과 기둥
    S.table = mergeGeos([{ geo: new THREE.CylinderGeometry(1, 0.8, 0.12, 16), m: M4(0, 0.9, 0) }, { geo: new THREE.CylinderGeometry(0.12, 0.2, 0.9, 7), m: M4(0, 0.45, 0) }]);
  }
  { // 관해면: 속이 빈 대롱 셋
    const parts = [];
    for (const [x, z, hgt, r] of [[0, 0, 1, 0.24], [0.3, 0.12, 0.7, 0.18], [-0.22, 0.24, 0.55, 0.16]]) {
      const c = new THREE.CylinderGeometry(r, r * 1.25, hgt, 10, 1, true);
      c.translate(0, hgt / 2, 0);
      parts.push({ geo: c, m: M4(x, 0, z, (x) * 0.4, 0, -z * 0.4) });
    }
    S.sponge = mergeGeos(parts);
  }
  { // 말미잘: 바닥 원판에 촉수 열여섯
    const parts = [{ geo: new THREE.CylinderGeometry(0.32, 0.38, 0.16, 8), m: M4(0, 0.08, 0) }];
    for (let j = 0; j < 16; j++) {
      const a = (j / 16) * Math.PI * 2, rr = j % 2 ? 0.26 : 0.14, tl = new THREE.CylinderGeometry(0.025, 0.05, 0.55, 3, 1, true);
      tl.translate(0, 0.275, 0);
      parts.push({ geo: tl, m: M4(Math.cos(a) * rr, 0.12, Math.sin(a) * rr, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45) });
    }
    S.anemone = mergeGeos(parts);
  }
  { // 성게: 둥근 몸에 가시
    const parts = [{ geo: new THREE.IcosahedronGeometry(0.2, 0), m: M4() }];
    const ico = new THREE.IcosahedronGeometry(1, 0), p = ico.attributes.position, seen = new Set();
    for (let i = 0; i < p.count; i++) {
      const d = V3(p.getX(i), p.getY(i), p.getZ(i)).normalize(), key = d.toArray().map((x) => x.toFixed(2)).join();
      if (seen.has(key) || d.y < -0.6) continue;
      seen.add(key);
      const sp = new THREE.ConeGeometry(0.03, 0.42, 4);
      sp.translate(0, 0.21 + 0.15, 0);
      parts.push({ geo: sp, m: new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d)) });
    }
    S.urchin = mergeGeos(parts);
  }
  { // 고둥 껍데기
    const c = new THREE.ConeGeometry(0.14, 0.38, 8);
    c.rotateZ(Math.PI / 2);
    S.shell = c;
  }
  { // 다시마 잎: 아래에서 위로 마디 여섯, 위로 갈수록 좁아진다
    const k = new THREE.PlaneGeometry(0.46, 1, 1, 6);
    k.translate(0, 0.5, 0);
    const p = k.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - p.getY(i) * 0.6));
    k.computeVertexNormals();
    S.kelp = k;
  }
  return S;
}
// 물고기 모양: 몸, 꼬리, 등지느러미, 눈 (앞이 +z). stripes: 흰동가리 흰 띠
function fishGeo({ deep = 0.9, long = 1.2, color = '#ffffff', belly = '#ffffff', stripes = false } = {}) {
  const body = new THREE.SphereGeometry(0.2, 8, stripes ? 14 : 7); // 고리가 앞뒤로 늘어서게 눕힌다 (흰동가리 띠가 또렷하게)
  body.rotateX(Math.PI / 2);
  body.scale(0.45, deep, long);
  const p = body.attributes.position, C = new Float32Array(p.count * 3), a = new THREE.Color(color), b = new THREE.Color(belly), w = new THREE.Color('#ffffff'), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    k.copy(a).lerp(b, clamp(-y / 0.16, 0, 1) * 0.6);
    if (stripes && (Math.abs(z - 0.11) < 0.03 || Math.abs(z + 0.02) < 0.035 || Math.abs(z + 0.2) < 0.02)) k.copy(w);
    C[i * 3] = k.r; C[i * 3 + 1] = k.g; C[i * 3 + 2] = k.b;
  }
  body.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const tri = (pts, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pts.length) * 2).fill(0), 2));
    const c = new THREE.Color(col), n = pts.length, A = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { A[i * 3] = c.r; A[i * 3 + 1] = c.g; A[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(A, 3));
    return g;
  };
  const L = 0.2 * long;
  const tail = tri([[0, 0, -L + 0.02], [0, 0.17, -L - 0.2], [0, -0.17, -L - 0.2]], color);
  const fin = tri([[0, 0.2 * deep - 0.02, 0.06], [0, 0.2 * deep + 0.1, -0.1], [0, 0.2 * deep - 0.04, -0.16]], color);
  const eye = new THREE.SphereGeometry(0.03, 4, 3);
  const eyes = [-1, 1].map((s) => { const e = eye.clone(); const n = e.attributes.position.count; e.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.08), 3)); return { geo: e, m: M4(s * 0.075, 0.04, L * 0.62) }; });
  return mergeGeos([{ geo: body, m: new THREE.Matrix4() }, { geo: tail, m: new THREE.Matrix4() }, { geo: fin, m: new THREE.Matrix4() }, ...eyes]);
}
// 쥐가오리: 넓은 가슴지느러미(날개), 머리지느러미 둘, 가는 꼬리. 등은 짙고 배는 희다
function mantaGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.62);
  sh.quadraticCurveTo(0.35, 0.55, 0.62, 0.28);
  sh.quadraticCurveTo(1.0, 0.05, 1.35, -0.12);
  sh.quadraticCurveTo(0.8, -0.2, 0.28, -0.5);
  sh.lineTo(0, -0.46);
  sh.lineTo(-0.28, -0.5);
  sh.quadraticCurveTo(-0.8, -0.2, -1.35, -0.12);
  sh.quadraticCurveTo(-1.0, 0.05, -0.62, 0.28);
  sh.quadraticCurveTo(-0.35, 0.55, 0, 0.62);
  const top = new THREE.ShapeGeometry(sh, 10);
  top.rotateX(-Math.PI / 2); // 앞(+y였던 쪽)이 -z가 된다
  top.rotateY(Math.PI); // 앞을 +z로
  const bot = top.clone();
  bot.rotateZ(Math.PI); // 아래를 보는 면 (왼쪽 오른쪽은 같은 모양)
  bot.translate(0, -0.03, 0);
  const body = new THREE.SphereGeometry(0.3, 12, 8);
  body.scale(1, 0.32, 1.5);
  const tail = new THREE.CylinderGeometry(0.012, 0.03, 1.1, 4);
  tail.rotateX(Math.PI / 2);
  const horn = new THREE.BoxGeometry(0.07, 0.04, 0.22);
  return painted([[top, '#33465E'], [bot, '#EEF2F4'], [body, '#3D5169'], [tail, '#2C3B4E', M4(0, 0, -0.95)],
    [horn, '#33465E', M4(0.17, -0.02, 0.62, 0.3, 0.2, 0)], [horn.clone(), '#33465E', M4(-0.17, -0.02, 0.62, 0.3, -0.2, 0)]]);
}

// ---------- 빛줄기: 사각형 여럿을 한 모양에 담고, 카메라 둘레 상자 안에서 돌아가며 카메라를 보게 한다 ----------
function makeRays(n, rnd) {
  const corner = [], ray = [], idx = [];
  for (let i = 0; i < n; i++) {
    const r = [rnd() * 64, rnd() * 64, 2 + rnd() * 3.5, rnd()];
    for (const [cx, cy] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]]) { corner.push(cx, cy, 0); ray.push(...r); }
    const b = i * 4;
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corner, 3));
  g.setAttribute('aRay', new THREE.Float32BufferAttribute(ray, 4));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCam: { value: V3() }, uTime: U.uTime, uTop: { value: -1.2 }, uLen: { value: 15 }, uSlant: { value: new THREE.Vector2(-0.36, -0.3) }, uBox: { value: 64 }, uK: { value: 0 }, uColor: { value: new THREE.Color('#CFF6FF') } },
    vertexShader: `
      attribute vec4 aRay;
      uniform vec3 uCam; uniform float uTime, uTop, uLen, uBox; uniform vec2 uSlant;
      varying vec2 vC; varying float vA;
      void main() {
        vec2 rel = mod(aRay.xy - uCam.xz + 0.5 * uBox, uBox) - 0.5 * uBox;
        vec2 base = uCam.xz + rel;
        float t = position.y;
        vec2 xz = base + uSlant * t * uLen;
        vec2 toC = uCam.xz - xz; float dist = length(toC); toC /= max(dist, 0.001);
        vec2 side = vec2(-toC.y, toC.x);
        float w = aRay.z * (1.0 + t * 0.7);
        vec3 p = vec3(xz.x + side.x * position.x * w, uTop - t * uLen, xz.y + side.y * position.x * w);
        vC = vec2(position.x, t);
        float flick = 0.5 + 0.5 * sin(uTime * (0.3 + aRay.w * 0.35) + aRay.w * 6.2832);
        vA = flick * smoothstep(uBox * 0.5, uBox * 0.28, dist) * smoothstep(2.0, 6.0, dist);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uK;
      varying vec2 vC; varying float vA;
      void main() {
        float edge = 1.0 - smoothstep(0.05, 0.5, abs(vC.x));
        float a = edge * pow(1.0 - vC.y, 1.3) * smoothstep(0.0, 0.06, vC.y) * vA * uK * 0.7;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
}
// ---------- 떠다니는 작은 알갱이: 카메라 둘레 상자 안에서 천천히 가라앉으며 돌아간다 ----------
function makeSnow(n, rnd) {
  const pos = [], seed = [];
  for (let i = 0; i < n; i++) { pos.push(rnd() * 36, rnd() * 36, rnd() * 36); seed.push(rnd()); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCam: { value: V3() }, uTime: U.uTime, uBox: { value: 36 }, uPx: { value: 600 }, uTop: { value: -1.3 }, uBed: { value: -14 }, uK: { value: 0 }, uColor: { value: new THREE.Color('#E6FBFF') } },
    vertexShader: `
      attribute float aSeed;
      uniform vec3 uCam; uniform float uTime, uBox, uPx, uTop, uBed;
      varying float vA;
      void main() {
        vec3 p = position + vec3(sin(uTime * 0.21 + aSeed * 6.0) * 0.7, -uTime * 0.08 * (0.4 + fract(aSeed * 13.0)), cos(uTime * 0.17 + aSeed * 4.0) * 0.7);
        vec3 rel = mod(p - uCam + 0.5 * uBox, uBox) - 0.5 * uBox;
        vec3 w = uCam + rel;
        vec4 mv = viewMatrix * vec4(w, 1.0);
        float d = max(-mv.z, 0.5);
        vA = smoothstep(uBox * 0.5, uBox * 0.22, length(rel)) * smoothstep(0.8, 2.4, d) * step(w.y, uTop) * step(uBed, w.y) * (0.45 + 0.55 * fract(aSeed * 7.0));
        gl_PointSize = uPx * 0.045 * (0.5 + fract(aSeed * 31.0)) / d;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uK;
      varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.1, r) * vA * uK * 0.55;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, fog: false,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 4;
  return pts;
}
// ---------- 공기 방울 ----------
function makeBubbles(n) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 600 }, uK: { value: 0 } },
    vertexShader: `
      attribute float aSize; uniform float uPx; varying float vS;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vS = aSize;
        gl_PointSize = aSize > 0.0 ? uPx * aSize / max(-mv.z, 0.5) : 0.0;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uK; varying float vS;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c);
        if (r > 0.5) discard;
        float rim = smoothstep(0.22, 0.47, r) * (1.0 - smoothstep(0.47, 0.5, r));
        float hl = smoothstep(0.13, 0.0, length(c - vec2(-0.14, -0.14)));
        float a = (rim * 0.75 + hl * 0.9 + 0.08) * uK;
        gl_FragColor = vec4(mix(vec3(0.75, 0.95, 1.0), vec3(1.0), hl), a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, fog: false,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  return pts;
}
// ---------- 둥근 물빛 하늘: 카메라를 따라온다. 가로는 안개 색, 위는 밝게, 아래는 짙게 ----------
function makeDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uFog: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uFog, uTop, uBot; varying vec3 vD;
      void main() {
        float y = normalize(vD).y;
        vec3 c = y > 0.0 ? mix(uFog, uTop, pow(smoothstep(0.0, 1.0, y), 0.7)) : mix(uFog, uBot, smoothstep(0.0, 0.75, -y));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(62, 24, 16), mat); // 카메라가 그리는 거리(바닷속 75m) 안쪽, 안개(50m) 바깥
  m.frustumCulled = false;
  m.renderOrder = -20;
  return m;
}
// ---------- 물 면을 아래에서: 물결 반짝임과 바로 위의 밝은 하늘(스넬의 창) ----------
function makeCeil(center, y) {
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uCam: { value: V3() }, uWin: { value: 8 }, uBase: { value: new THREE.Color('#5FC0DC') }, uBright: { value: new THREE.Color('#E8FCFF') }, uL: { value: 1 } }]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 vW;
      void main() {
        vW = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 mvPosition = viewMatrix * vec4(vW, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform sampler2D uCaus; uniform float uTime, uWin, uL; uniform vec3 uCam, uBase, uBright;
      varying vec3 vW;
      void main() {
        vec2 p = vW.xz * 0.07;
        float w1 = texture2D(uCaus, p + vec2(uTime * 0.03, uTime * 0.018)).r;
        float w2 = texture2D(uCaus, p * 1.6 + vec2(0.3 - uTime * 0.022, uTime * 0.027)).r;
        float d = length(vW.xz - uCam.xz);
        float win = 1.0 - smoothstep(uWin * 0.55, uWin * 1.25, d);
        vec3 c = mix(uBase, uBright, win * 0.75) + uBright * (w1 * 0.3 + w2 * 0.22) * (0.35 + 0.65 * win);
        gl_FragColor = vec4(c * uL, 0.94);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
  });
  mat.uniforms.uCaus = U.uCaus;
  mat.uniforms.uTime = U.uTime;
  const m = new THREE.Mesh(new THREE.CircleGeometry(420, 72), mat);
  m.rotation.x = Math.PI / 2;
  m.position.set(center.x, y, center.z);
  m.visible = false;
  return m;
}

// ---------- 바닷속 풍경 짓기 ----------
// o: { reefs(바닷속 마을 가운데, null 있음), at(c, r), rnd, floorAt, landF, center(WORLD_CENTER), top(바다 면), bed(바닥), bound, kinds(곳마다 사는 바다 친구) }
export function buildSeascape(root, o) {
  if (!U.uCaus.value) U.uCaus.value = causticTexture();
  const { rnd, floorAt, landF, at } = o;
  const S = shapes();
  const reefs = o.reefs.filter(Boolean);
  // 바다 아무 데나 (바닷가 비탈부터 먼바다까지)
  const seaSpot = (minF = 8) => {
    for (let k = 0; k < 40; k++) {
      const a = rnd() * Math.PI * 2, d = 25 + rnd() * (o.bound - 30), x = o.center.x + Math.cos(a) * d, z = o.center.z + Math.sin(a) * d;
      if (landF(x, z) > minF) return { x, z };
    }
    return null;
  };
  const L = { rock: [], mound: [], branch: [], fan: [], table: [], sponge: [], anemone: [], urchin: [], shell: [], kelp: [] };
  const put = (kind, p, s, { sy = s, ry = rnd() * Math.PI * 2, rx = 0, rz = 0, color = null, lift = 0 } = {}) => {
    const y = floorAt(p.x, p.z) + lift;
    L[kind].push({ m: M4(p.x, y, p.z, rx, ry, rz, s, sy, s), c: new THREE.Color(color || '#ffffff'), x: p.x, z: p.z });
  };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const PAL = {
    rock: ['#8C8F86', '#7D8A8F', '#9A8F7C', '#6F7C80', '#A39B8B'],
    mound: ['#F28CA0', '#F4A259', '#B58AE8', '#7BD3C0', '#F6D365', '#EF6F6C', '#6FC3E8'],
    branch: ['#FF7A8A', '#FFB347', '#C77DFF', '#FF5E78', '#F9E07F', '#FF8FAB'],
    fan: ['#E45D8C', '#9B5DE5', '#F15BB5', '#FF8FAB', '#F9844A'],
    table: ['#C9A0DC', '#A3D9B1', '#F7C59F', '#9AD1D4'],
    sponge: ['#B565D9', '#FF9F43', '#FFD166', '#5BC0EB', '#EF476F'],
    anemone: ['#FF9EC7', '#C3F584', '#FFB5A7', '#B8A1FF', '#FFD6A5'],
    urchin: ['#3B2A4F', '#5A2D5E', '#2F2F4A'],
    shell: ['#F5E6CC', '#F7C8C8', '#E9D8A6', '#FFF1E0'],
    kelp: ['#8DB04A', '#7FA03F', '#A3B957', '#6E9238'],
  };
  const anemones = [];
  // 산호 정원 한 곳 (c: 가운데, R: 넓이, n: 얼마나 빽빽한지)
  const garden = (c, R, n) => {
    for (let i = 0; i < n; i++) {
      const p = at(c, R), r = rnd();
      if (r < 0.2) put('mound', p, 0.45 + rnd() * 0.7, { sy: 0.4 + rnd() * 0.5, color: pick(PAL.mound) });
      else if (r < 0.38) put('branch', p, 0.7 + rnd() * 0.7, { color: pick(PAL.branch) });
      else if (r < 0.5) put('fan', p, 0.8 + rnd() * 0.8, { color: pick(PAL.fan), lift: 0.05 });
      else if (r < 0.58) put('table', p, 0.6 + rnd() * 0.7, { color: pick(PAL.table) });
      else if (r < 0.7) put('sponge', p, 0.8 + rnd() * 0.7, { sy: 0.7 + rnd() * 0.7, color: pick(PAL.sponge) });
      else if (r < 0.8) { put('anemone', p, 0.9 + rnd() * 0.6, { color: pick(PAL.anemone) }); anemones.push({ x: p.x, y: floorAt(p.x, p.z) + 0.55, z: p.z }); }
      else if (r < 0.87) put('urchin', p, 0.7 + rnd() * 0.5, { color: pick(PAL.urchin), lift: 0.12 });
      else if (r < 0.94) put('shell', p, 0.7 + rnd() * 0.6, { color: pick(PAL.shell), lift: 0.05, rx: rnd() * 0.4 });
      else put('rock', p, 0.25 + rnd() * 0.35, { sy: 0.2 + rnd() * 0.2, color: pick(PAL.rock) });
    }
    for (let i = 0; i < Math.round(n / 8); i++) put('rock', at(c, R * 1.1), 0.8 + rnd() * 1.6, { sy: 0.5 + rnd() * 0.6, color: pick(PAL.rock), lift: 0.1 });
  };
  // 다시마 숲 한 곳: 깊은 곳일수록 키가 크다 (물 깊이의 0.35~0.7배, 물 면 2m 아래까지)
  const forest = (c, R, plants) => {
    for (let i = 0; i < plants; i++) {
      const p = at(c, R), water = o.top - floorAt(p.x, p.z), hgt = Math.min(water - 2, Math.max(3.5, water * (0.35 + rnd() * 0.35))), col = pick(PAL.kelp), blades = 5 + Math.floor(rnd() * 5);
      if (hgt < 3) continue; // 너무 얕은 곳
      for (let j = 0; j < blades; j++) {
        const q = { x: p.x + (rnd() - 0.5) * 0.5, z: p.z + (rnd() - 0.5) * 0.5 };
        put('kelp', q, 1, { sy: hgt * (0.65 + rnd() * 0.35), color: col, rx: (rnd() - 0.5) * 0.25, rz: (rnd() - 0.5) * 0.25 });
      }
    }
  };
  o.reefs.forEach((c, i) => {
    if (!c) return;
    garden(c, 11, 60);
    if ((o.kinds[i] || []).includes('seagrass')) forest({ x: c.x + 8, z: c.z - 6 }, 7, 16);
  });
  // 바닷속 마을 사이사이: 작은 산호 무리, 다시마 숲, 바위
  for (let i = 0; i < 34; i++) { const c = seaSpot(10); if (c) garden(c, 5, 10 + Math.floor(rnd() * 8)); }
  for (let i = 0; i < 7; i++) { const c = seaSpot(13); if (c) forest(c, 6, 10); }
  for (let i = 0; i < 70; i++) { const c = seaSpot(7); if (c) put('rock', c, 0.5 + rnd() * 2.2, { sy: 0.45 + rnd() * 0.5, color: pick(PAL.rock), lift: 0.15 }); }
  // 바다 절벽(바닷가에서 13~23m 나간 가파른 비탈, js/turtle.js bedY): 비탈에 박힌 바위와 거기 붙어 사는 해면, 부채산호
  for (let i = 0, made = 0; i < 4000 && made < 260; i++) {
    const a = rnd() * Math.PI * 2, d = 25 + rnd() * (o.bound - 30), p = { x: o.center.x + Math.cos(a) * d, z: o.center.z + Math.sin(a) * d }, f = landF(p.x, p.z);
    if (f < 13 || f > 23) continue;
    made++;
    const r = rnd();
    if (r < 0.68) put('rock', p, 0.9 + rnd() * 1.9, { sy: 0.55 + rnd() * 0.7, color: pick(PAL.rock), rx: (rnd() - 0.5) * 0.7, rz: (rnd() - 0.5) * 0.7 });
    else if (r < 0.84) put('sponge', p, 0.6 + rnd() * 0.6, { sy: 0.6 + rnd() * 0.6, color: pick(PAL.sponge), lift: 0.1 });
    else put('fan', p, 0.7 + rnd() * 0.7, { color: pick(PAL.fan), lift: 0.1 });
  }

  const mats = {
    rock: seaToon('#ffffff'),
    mound: seaToon('#ffffff'),
    branch: seaToon('#ffffff'),
    fan: seaToon('#ffffff', { sway: 0.1, side: THREE.DoubleSide }),
    table: seaToon('#ffffff'),
    sponge: seaToon('#ffffff', { side: THREE.DoubleSide }),
    anemone: seaToon('#ffffff', { sway: 0.5 }),
    urchin: seaToon('#ffffff', { caus: false }),
    shell: seaToon('#ffffff'),
    kelp: seaToon('#ffffff', { sway: 1.1, side: THREE.DoubleSide, caus: false }),
  };
  // 같은 모양은 한 번에 그린다. 안개 너머(카메라에서 NEAR 밖)는 그리지 않도록 가까운 것만 골라 채운다 (refresh)
  const inst = [];
  for (const k of Object.keys(L)) {
    const list = L[k];
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(S[k], mats[k], list.length);
    list.forEach((it, i) => { im.setMatrixAt(i, it.m); im.setColorAt(i, it.c); });
    im.frustumCulled = false;
    root.add(im);
    inst.push({ im, list });
  }

  // ---------- 알록달록한 물고기 무리 ----------
  const FISH_PAL = ['#FFD23F', '#FF8C42', '#3FA9F5', '#FF6FA0', '#9D7BEA', '#41D3BD', '#F7F7F2', '#5BE37D'];
  const groups = [];
  const addGroup = (c, near) => {
    const n = 4 + Math.floor(rnd() * 4), fl = floorAt(c.x, c.z);
    const g = {
      cx: c.x + (rnd() - 0.5) * (near ? 8 : 4), cz: c.z + (rnd() - 0.5) * (near ? 8 : 4), cy: Math.min(fl + 1.6 + rnd() * 2.8, o.top - 2.2),
      rx: 2.5 + rnd() * 4, rz: 2.5 + rnd() * 4, w: (0.22 + rnd() * 0.25) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * Math.PI * 2, color: pick(FISH_PAL), fish: [],
    };
    for (let i = 0; i < n; i++) g.fish.push({ x: (rnd() - 0.5) * 1.4, y: (rnd() - 0.5) * 0.8, z: (rnd() - 0.5) * 1.6, ph: rnd() * 6, s: 0.8 + rnd() * 0.5 });
    groups.push(g);
  };
  reefs.forEach((c) => { for (let k = 0; k < 4; k++) addGroup(c, true); });
  for (let i = 0; i < 14; i++) { const c = seaSpot(10); if (c) addGroup(c, false); }
  const nFish = groups.reduce((s, g) => s + g.fish.length, 0);
  const fishIm = new THREE.InstancedMesh(fishGeo({ deep: 0.95, long: 1.1, color: '#ffffff', belly: '#ffffff' }), seaToon('#ffffff', { caus: false, wig: true, vertexColors: true, side: THREE.DoubleSide }), nFish);
  for (const g of groups) g.col = new THREE.Color(g.color);
  fishIm.setColorAt(0, groups[0] ? groups[0].col : new THREE.Color());
  fishIm.frustumCulled = false;
  let active = groups;
  root.add(fishIm);
  // 흰동가리: 말미잘 곁에 둘씩
  const clowns = [];
  anemones.filter((_, i) => i % 2 === 0).slice(0, 18).forEach((a) => { for (let k = 0; k < 2; k++) clowns.push({ a, ph: rnd() * 6, r: 0.35 + rnd() * 0.35 }); });
  const clownIm = clowns.length ? new THREE.InstancedMesh(fishGeo({ deep: 0.8, long: 1.25, color: '#FF7F11', belly: '#FFA552', stripes: true }), seaToon('#ffffff', { caus: false, wig: true, vertexColors: true, side: THREE.DoubleSide }), clowns.length) : null;
  if (clownIm) { clownIm.frustumCulled = false; root.add(clownIm); }
  // 쥐가오리 둘: 바닷속 마을 둘레를 크게 돈다. 도는 길이 모두 깊은 바다 위에 있도록 가운데를 바다 쪽으로 옮긴다
  const deepRing = (c, R) => {
    for (const d of [0, 8, 16, 24, 32]) {
      for (let j = 0; j < (d ? 8 : 1); j++) {
        const a = (j / 8) * Math.PI * 2, cx = c.x + Math.cos(a) * d, cz = c.z + Math.sin(a) * d;
        let ok = true;
        for (let k = 0; k < 16 && ok; k++) { const b = (k / 16) * Math.PI * 2; ok = landF(cx + Math.cos(b) * R, cz + Math.sin(b) * R * 0.8) > 20; }
        if (ok) return { x: cx, z: cz };
      }
    }
    return null;
  };
  const mantas = [];
  [reefs[2], reefs[4] || reefs[0]].filter(Boolean).forEach((c0, i) => {
    const R = 15 + i * 4, c = deepRing(c0, R);
    if (!c) return;
    const mat = seaToon('#ffffff', { caus: false, flap: i * 2.1 + 0.1, vertexColors: true });
    const m = new THREE.Mesh(mantaGeo(), mat);
    m.scale.setScalar(1.7);
    root.add(m);
    mantas.push({ m, c, R, y: -15 + i * 3, w: 0.07 + i * 0.015, ph: i * 2.5 }); // 깊은 바다 가운데쯤
  });

  // 물에 뜨는 것들 (카메라가 바닷속에 있을 때만 보인다)
  const dome = makeDome(), rays = makeRays(16, rnd), snow = makeSnow(420, rnd), bub = makeBubbles(90);
  dome.visible = rays.visible = snow.visible = bub.visible = false;
  root.add(dome, rays, snow, bub);
  rays.material.uniforms.uTop.value = o.top - 0.05;
  rays.material.uniforms.uLen.value = Math.min(26, (o.top - o.bed) * 0.85); // 빛줄기는 깊은 바닥 가까이까지
  snow.material.uniforms.uTop.value = o.top - 0.1;
  snow.material.uniforms.uBed.value = o.bed;
  const ceil = makeCeil(o.center, o.top - 0.03);
  root.add(ceil);
  // 공기 방울: 거북 뒤와 바닷속 마을 바닥 틈에서
  const B = { list: [], pos: bub.geometry.attributes.position, size: bub.geometry.attributes.aSize, tTurtle: 0, tVent: 0 };
  const vents = reefs.map((c) => { const p = at(c, 3); return { x: p.x, y: floorAt(p.x, p.z) + 0.1, z: p.z }; });
  const spawn = (x, y, z, s) => {
    let b = B.list.find((q) => !q.on);
    if (!b) { if (B.list.length >= 90) return; b = {}; B.list.push(b); }
    Object.assign(b, { on: true, x, y, z, s, vy: 0.7 + rnd() * 0.8 + s * 2, ph: rnd() * 6, life: 0 });
  };

  // 가까운 것만 그리기: 카메라가 8m 넘게 움직였거나 0.6초가 지나면 다시 고른다
  const NEAR2 = 64 * 64;
  const R = { x: 1e9, z: 1e9, t: 0 };
  function refresh(cx, cz) {
    R.x = cx; R.z = cz; R.t = 0.6;
    for (const { im, list } of inst) {
      let n = 0;
      for (const e of list) {
        const dx = e.x - cx, dz = e.z - cz;
        if (dx * dx + dz * dz > NEAR2) continue;
        im.setMatrixAt(n, e.m);
        im.setColorAt(n, e.c);
        n++;
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    active = groups.filter((g) => { const dx = g.cx - cx, dz = g.cz - cz; return dx * dx + dz * dz < NEAR2 * 1.3; });
    let i = 0;
    for (const g of active) for (let j = 0; j < g.fish.length; j++) fishIm.setColorAt(i++, g.col);
    fishIm.count = i;
    if (fishIm.instanceColor) fishIm.instanceColor.needsUpdate = true;
  }

  // ---------- 움직임 ----------
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V3(), p = V3(), dir = V3(), up = V3(0, 1, 0), zero = V3(), side = V3();
  const face = (pos, d, s) => { m4.lookAt(d, zero, up); q.setFromRotationMatrix(m4); return m4.compose(pos, q, sc.set(s, s, s)); };
  const fogC = new THREE.Color(), topC = new THREE.Color(), botC = new THREE.Color();
  // info: { cam: 카메라 자리, under: 카메라가 물속, uw: 물속 정도(0~1), light: 낮 밝기(0~1), fog: 안개 색, turtle: 거북 자리, diving: 거북이 물속, speed: 빠르기(0~1), px: 화면 높이(픽셀) }
  function update(dt, t, info) {
    U.uTime.value = t;
    const k = info.under ? clamp(info.uw, 0, 1) : 0, Lt = info.light == null ? 1 : info.light;
    U.uCausK.value = (info.under ? 1 : 0.45) * (0.35 + 0.65 * Lt);
    dome.visible = rays.visible = snow.visible = bub.visible = k > 0.01;
    ceil.visible = info.under;
    if (info.cam && ((R.t -= dt) <= 0 || Math.hypot(info.cam.x - R.x, info.cam.z - R.z) > 8)) refresh(info.cam.x, info.cam.z);
    // 물고기 무리
    let i = 0;
    for (const g of active) {
      const a = g.ph + t * g.w, sg = Math.sign(g.w);
      const cx = g.cx + Math.cos(a) * g.rx, cz = g.cz + Math.sin(a) * g.rz;
      const cy = clamp(Math.max(g.cy, floorAt(cx, cz) + 1.3) + Math.sin(a * 2) * 0.45, o.bed + 0.8, o.top - 1.8); // 바닷가 비탈을 지날 때는 바닥 위로
      dir.set(-Math.sin(a) * g.rx * sg, Math.cos(a * 2) * 0.9 * sg * 0.3, Math.cos(a) * g.rz * sg).normalize();
      side.crossVectors(dir, up).normalize();
      for (const f of g.fish) {
        p.set(cx, cy, cz).addScaledVector(side, f.x).addScaledVector(dir, f.z);
        p.y += f.y + Math.sin(t * 1.3 + f.ph) * 0.12;
        fishIm.setMatrixAt(i++, face(p, dir, f.s));
      }
    }
    fishIm.instanceMatrix.needsUpdate = true;
    if (clownIm) {
      clowns.forEach((c, j) => {
        const a = t * 0.9 + c.ph;
        p.set(c.a.x + Math.cos(a) * c.r, c.a.y + 0.25 + Math.sin(t * 1.7 + c.ph) * 0.12, c.a.z + Math.sin(a) * c.r);
        dir.set(-Math.sin(a), 0, Math.cos(a));
        clownIm.setMatrixAt(j, face(p, dir, 0.85));
      });
      clownIm.instanceMatrix.needsUpdate = true;
    }
    for (const mt of mantas) {
      const a = mt.ph + t * mt.w, x = mt.c.x + Math.cos(a) * mt.R, z = mt.c.z + Math.sin(a) * mt.R * 0.8;
      mt.m.position.set(x, clamp(Math.max(mt.y, floorAt(x, z) + 3.5) + Math.sin(t * 0.4 + mt.ph) * 0.8, o.bed + 2, o.top - 2.8), z);
      mt.m.rotation.set(Math.sin(t * 0.4 + mt.ph) * -0.08, Math.atan2(-Math.sin(a), Math.cos(a) * 0.8), -0.22, 'YXZ');
    }
    if (k <= 0.01) return;
    // 물빛 하늘, 빛줄기, 알갱이
    fogC.copy(info.fog);
    topC.copy(fogC).lerp(new THREE.Color('#BFF0FF'), 0.55 * Lt);
    botC.copy(fogC).multiplyScalar(0.45);
    dome.material.uniforms.uFog.value.copy(fogC);
    dome.material.uniforms.uTop.value.copy(topC);
    dome.material.uniforms.uBot.value.copy(botC);
    dome.position.copy(info.cam);
    rays.material.uniforms.uCam.value.copy(info.cam);
    rays.material.uniforms.uK.value = k * Lt * (0.55 + 0.45 * clamp((info.cam.y - o.bed) / 10, 0, 1)) * (1 - 0.35 * clamp((o.top - info.cam.y - 12) / 16, 0, 1));
    snow.material.uniforms.uCam.value.copy(info.cam);
    snow.material.uniforms.uK.value = k * (0.5 + 0.5 * Lt);
    snow.material.uniforms.uPx.value = info.px || 600;
    bub.material.uniforms.uPx.value = info.px || 600;
    bub.material.uniforms.uK.value = k;
    const cu = ceil.material.uniforms;
    cu.uCam.value.copy(info.cam);
    cu.uWin.value = Math.max(3, (o.top - info.cam.y) * 1.13);
    cu.uL.value = 0.35 + 0.65 * Lt;
    // 공기 방울
    if (info.diving && info.turtle) {
      B.tTurtle -= dt;
      if (B.tTurtle <= 0) {
        B.tTurtle = 0.18 + rnd() * 0.3 - info.speed * 0.1;
        const n = 1 + Math.floor(rnd() * 2);
        for (let j = 0; j < n; j++) spawn(info.turtle.x + (rnd() - 0.5) * 0.8, info.turtle.y + 1.3 + rnd() * 0.4, info.turtle.z + (rnd() - 0.5) * 0.8, 0.05 + rnd() * 0.09);
      }
    }
    B.tVent -= dt;
    if (B.tVent <= 0) {
      B.tVent = 0.35;
      for (const vv of vents) if (Math.hypot(vv.x - info.cam.x, vv.z - info.cam.z) < 40) spawn(vv.x + (rnd() - 0.5) * 0.3, vv.y, vv.z + (rnd() - 0.5) * 0.3, 0.04 + rnd() * 0.1);
    }
    let n = 0;
    for (const b of B.list) {
      if (!b.on) continue;
      b.life += dt;
      b.y += b.vy * dt;
      b.x += Math.sin(b.life * 5 + b.ph) * 0.25 * dt;
      b.z += Math.cos(b.life * 4 + b.ph) * 0.25 * dt;
      if (b.y > o.top - 0.15 || b.life > 30) { b.on = false; continue; } // 깊은 바닥에서 올라오는 방울도 물 면까지
      B.pos.setXYZ(n, b.x, b.y, b.z);
      B.size.setX(n, b.s * (1 + b.life * 0.04));
      n++;
    }
    for (let j = n; j < B.size.count; j++) B.size.setX(j, 0);
    B.pos.needsUpdate = true;
    B.size.needsUpdate = true;
  }
  return { update, ceil, count: () => ({ decor: inst.reduce((s, x) => s + x.list.length, 0), drawn: inst.reduce((s, x) => s + x.im.count, 0), fish: nFish, fishDrawn: fishIm.count, clowns: clowns.length, mantas: mantas.length }) };
}
