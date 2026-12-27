// 진숲 어린이 마을 — 파도타기 바다 그림: 솟아올라 말리고 부서지는 파도와 거품 (2026-12-27)
// 파도 하나는 물마루를 따라 길게 뻗은 그물이다. 자리마다 '부서진 지 몇 초(b)'를 셈해 옆모습을 바꾼다 (surf-data.js waveCtl과 같은 셈):
// 둥근 너울 → 가파른 벽 → 물마루가 앞으로 던져져 통이 됨 → 무너져 하얀 거품 물결. 부서진 자리 뒤에는 거품 자국이 남았다가 옅어진다.
// 빛, 안개, 그림자, 휘는 땅은 마을 재질(MeshToonMaterial)을 그대로 쓰고 점 자리와 색만 바꾼다.
import * as THREE from './three.module.min.js';
import { toonGradient } from './avatar.js';
import { WAVE, SURF_X, SHORE_Z, SURF_Y, wavesAt, crestD } from './surf-data.js';

const HALF = 118, NW = 4; // 파도 그물의 옆 반 길이, 한꺼번에 보이는 파도 수
// 되풀이되는 잡음 그림: R 뭉게뭉게, G 그물 거품, B 잔 알갱이
let noiseTex = null;
function noise() {
  if (noiseTex) return noiseTex;
  const S = 128, d = new Uint8Array(S * S * 4);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lat = (n) => { const g = Array.from({ length: n * n }, r); return (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, f = (t) => t * t * (3 - 2 * t), at = (a, b) => g[((b + n) % n) * n + ((a + n) % n)]; return (at(i, j) * (1 - f(u)) + at(i + 1, j) * f(u)) * (1 - f(v)) + (at(i, j + 1) * (1 - f(u)) + at(i + 1, j + 1) * f(u)) * f(v); }; };
  const A = [lat(6), lat(13), lat(29), lat(61)], C = 9, pts = Array.from({ length: C * C }, (_, i) => [(i % C) + r(), Math.floor(i / C) + r()]);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i / S, y = j / S, o = (j * S + i) * 4, X = x * C, Y = y * C;
    let a = 9, b = 9;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      const cx = Math.floor(X) + p, cy = Math.floor(Y) + q, P = pts[((cy + C) % C) * C + ((cx + C) % C)], e = Math.hypot(P[0] + (cx - ((cx + C) % C)) - X, P[1] + (cy - ((cy + C) % C)) - Y);
      if (e < a) { b = a; a = e; } else if (e < b) b = e;
    }
    d[o] = 255 * (A[0](x, y) * 0.5 + A[1](x, y) * 0.3 + A[2](x, y) * 0.2);
    d[o + 1] = 255 * Math.max(0, 1 - (b - a) * 2.6); // 이웃한 두 점 사이의 줄: 거품 그물
    d[o + 2] = 255 * (A[2](x, y) * 0.5 + A[3](x, y) * 0.5);
    d[o + 3] = 255;
  }
  noiseTex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.magFilter = THREE.LinearFilter; noiseTex.generateMipmaps = true; noiseTex.anisotropy = 4;
  noiseTex.needsUpdate = true;
  return noiseTex;
}
const COMMON = `
#define VP ${WAVE.VP.toFixed(2)}
#define WC ${WAVE.C.toFixed(2)}
uniform float uT;
uniform vec4 uW[${NW}]; // 파도마다 물마루까지 거리, 피크가 부서진 지 몇 초, 피크 자리, 키
uniform sampler2D uNoise;
// 물빛: 물가로 갈수록 옅은 하늘빛, 먼바다는 마을 바다빛. 파도가 지나가며 부서진 자리에는 거품 자국
vec3 seaCol( vec2 q, float steep, out float foam ) {
  vec3 far = vec3( 0.115, 0.545, 0.791 ), mid = vec3( 0.076, 0.527, 0.7 ), near = vec3( 0.274, 0.723, 0.871 );
  vec3 n1 = texture2D( uNoise, q * 0.021 + vec2( uT * 0.006, uT * 0.011 ) ).rgb, n2 = texture2D( uNoise, q * 0.055 + vec2( - uT * 0.012, uT * 0.02 ) ).rgb;
  vec3 c = mix( near, mid, smoothstep( 2.0, 26.0, q.y + ( n1.r - 0.5 ) * 14.0 ) );
  c = mix( c, far, smoothstep( 80.0, 118.0, q.y ) );
  float edge = max( smoothstep( 104.0, 138.0, abs( q.x ) ), smoothstep( 112.0, 136.0, q.y ) );
  c = mix( c, far, edge );
  float r = n1.r * 0.6 + n2.r * 0.4;
  c *= 0.93 + 0.14 * smoothstep( 0.42, 0.62, r ) * ( 1.0 - edge );
  float gl = texture2D( uNoise, vec2( q.x * 0.034 + n1.r * 0.2, q.y * 0.15 - uT * 0.05 ) ).r;
  c = mix( c, vec3( 0.55, 0.88, 0.95 ), smoothstep( 0.66, 0.74, gl ) * 0.4 * ( 1.0 - edge ) ); // 잔물결 반짝임
  foam = 0.0;
  for ( int i = 0; i < ${NW}; i ++ ) {
    float age = ( q.y - uW[ i ].x ) / WC, was = uW[ i ].y - age - abs( q.x - uW[ i ].z ) / VP; // 물마루가 여기를 지난 지 몇 초, 지날 때 부서진 지 몇 초였는지
    if ( age > -0.6 && was > 0.0 && uW[ i ].w > 0.0 ) foam = max( foam, smoothstep( 0.0, 0.9, was ) * exp( - max( age, 0.0 ) / 5.5 ) * smoothstep( -0.6, 0.1, age ) * min( 1.0, uW[ i ].w * 0.55 ) );
  }
  vec2 wq = q + ( vec2( n2.r, n1.r ) - 0.5 ) * 5.0; // 거품 그물이 벌집처럼 고르지 않게 비튼다
  vec3 f1 = texture2D( uNoise, wq * 0.13 + vec2( 0.0, uT * 0.004 ) ).rgb, f2 = texture2D( uNoise, wq * 0.31 ).rgb;
  float web = f1.g * 0.5 + f2.g * 0.28 + n2.r * 0.42;
  foam = smoothstep( 1.0 - foam * 0.92, 1.36 - foam * 0.95, web ) * smoothstep( 0.0, 0.12, foam );
  return c;
}
`;
const WAVE_V = `
uniform vec4 uM; // 물마루까지 거리, 피크가 부서진 지 몇 초, 피크 자리, 키(다 자란)
uniform vec3 uN; // 말리는 정도, 부서지는 곳(물가에서), 부서지는 줄까지 옆 거리
varying vec4 vA; // 옆 자리, 물가에서 거리, 키로 나눈 높이, 부서진 지 몇 초
varying vec3 vQ; // 거품, 자른 줄(0 앞 1 천장 2 입술 3 등), 옆모습을 따라 잰 길이
float wss( float a, float b, float x ) { return smoothstep( a, b, x ); }
vec2 bz( vec2 a, vec2 b, vec2 c, vec2 d, float t ) { float u = 1.0 - t; return u * u * u * a + 3.0 * u * u * t * b + 3.0 * u * t * t * c + t * t * t * d; }
float sideX( float p ) { // 부서지는 줄 가까이에 그물을 촘촘히
  float g = p < 0.0 ? -1.0 : 1.0, a = abs( p ), R = clamp( uN.z, 0.0, 100.0 ), M = ${HALF.toFixed(1)} + 16.0;
  float r = a < 0.4 ? R * ( 1.0 - ( 1.0 - a / 0.4 ) * ( 1.0 - a / 0.4 ) ) : R + ( M - R ) * ( ( a - 0.4 ) / 0.6 ) * ( ( a - 0.4 ) / 0.6 );
  return clamp( uM.z + g * r, - ${HALF.toFixed(1)}, ${HALF.toFixed(1)} );
}
vec3 wavePt( float x, float seg, float t, out float foam, out float b ) {
  b = uM.y - abs( x - uM.z ) / VP;
  float B = uN.x, pre = wss( -3.4, 0.0, b ), cave = B * wss( -0.3, 0.3, b ), q = clamp( b / 0.9, 0.0, 1.0 ) * mix( 0.3, 1.0, B ), open = mix( 0.25, 1.25, B ), col = wss( open, open + 0.8, b );
  float hb = 0.34 + 0.4 * exp( - max( 0.0, b - open ) / 5.0 ), k = 1.0 - col;
  #define PM( sw, st, ca, bo ) mix( mix( mix( sw, st, pre ), ca, cave ), bo, col )
  vec2 F0 = vec2( PM( 4.4, 3.4, 3.1, 2.3 ), 0.0 ), F1 = vec2( PM( 2.3, 1.15, 0.25, 1.75 ), 0.0 ), F2 = vec2( PM( 2.0, 0.42, -1.15, 1.95 ), PM( 1.0, 0.3, 0.34, hb ) ), F3 = vec2( PM( 0.0, 0.0, -0.05, 0.95 ), PM( 1.0, 1.0, 1.0, hb ) );
  vec2 T = vec2( F3.x + 1.35 * q * k, F3.y - ( 0.98 * q * q - 0.1 * q ) * k ), K = vec2( F3.x - 0.22 * q * k, F3.y + 0.03 * q * k );
  float Lb = PM( 5.6, 5.2, 5.2, 7.0 ), qk = q * k;
  vec2 p;
  if ( seg < 0.5 ) p = bz( F0, F1, F2, F3, t );
  else if ( seg < 1.5 ) p = bz( F3, F3 + vec2( 0.45, 0.12 ) * qk, T + vec2( -0.1, 0.55 ) * qk, T, t );
  else if ( seg < 2.5 ) p = bz( T, T + vec2( 0.09, 0.6 ) * qk, K + vec2( 0.8, 0.12 ) * qk, K, t );
  else p = bz( K, K - vec2( mix( 2.0, 1.0, pre * k ), 0.0 ), vec2( - Lb * 0.55, 0.0 ), vec2( - Lb, 0.0 ), t );
  float d = uM.x, A = uM.w * ( 0.3 + 0.7 * wss( ${WAVE.D0.toFixed(1)}, uN.y + 4.0, d ) ) * wss( -3.0, 13.0, d ) * ( 1.0 - wss( 92.0, 118.0, abs( x ) ) );
  float body = clamp( p.y * 1.6, 0.0, 1.0 );
  foam = col;
  if ( seg > 1.5 && seg < 2.5 ) foam = max( foam, wss( 0.35, 0.95, b ) * ( 1.0 - t * 0.75 ) );
  if ( seg > 0.5 && seg < 1.5 ) foam = max( foam, wss( 0.55, 1.0, t ) * wss( 0.2, 0.7, q ) * 0.9 );
  vec3 P = vec3( x, p.y * A, p.x * uM.w );
  // 거품 물결은 울퉁불퉁 들끓는다
  float L = sin( x * 2.1 + uT * 3.1 + sin( P.z * 1.7 - uT * 2.0 ) * 1.4 ) * sin( P.z * 2.6 + uT * 4.3 + x * 0.7 ) + 0.45 * sin( x * 3.1 - uT * 4.0 + P.z * 3.9 );
  P.z += ( sin( x * 0.37 + uM.z ) + 0.6 * sin( x * 0.91 + uT * 0.5 ) ) * 0.3 * A * col;
  P.yz += vec2( 1.0, 0.7 ) * L * 0.15 * A * col * body * ( seg > 2.5 ? 1.0 - t * 0.85 : 1.0 );
  return P;
}
`;
const patch = (m, U, { wave }) => {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    if (wave) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n#define VP ${WAVE.VP.toFixed(2)}\nuniform float uT;\n${WAVE_V}`)
        .replace('#include <beginnormal_vertex>', `
  float wx = sideX( position.x ), wf, wb, zf, zb;
  vec3 wp = wavePt( wx, position.y, position.z, wf, wb );
  float e1 = position.z > 0.5 ? -0.03 : 0.03, e2 = 0.18;
  vec3 dt = ( wavePt( wx, position.y, position.z + e1, zf, zb ) - wp ) / e1, dx = ( wavePt( wx + e2, position.y, position.z, zf, zb ) - wp ) / e2;
  vec3 objectNormal = cross( dx, dt );
  objectNormal = length( objectNormal ) < 1e-5 ? vec3( 0.0, 1.0, 0.0 ) : normalize( objectNormal );
  if ( position.y < 1.5 ) objectNormal.y = abs( objectNormal.y ); // 통 안쪽 벽과 천장은 땅빛(풀빛) 대신 하늘빛을 받는다
`)
        .replace('#include <begin_vertex>', `vec3 transformed = wp;
  vA = vec4( wx, uM.x - wp.z, wp.y / max( 0.2, uM.w ), wb );
  vQ = vec3( wf, position.y, position.z );`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}\nuniform vec3 uN;\nuniform vec4 uM;\nvarying vec4 vA;\nvarying vec3 vQ;`)
        .replace('#include <color_fragment>', `
  float tr; vec3 wc = seaCol( vA.xy, 0.0, tr );
  float hh = clamp( vA.z, 0.0, 1.05 ), front = vQ.y < 0.5 ? 1.0 : 0.0, inside = vQ.y > 0.5 && vQ.y < 1.5 ? 1.0 : 0.0;
  float ripe = smoothstep( -4.0, 0.0, vA.w );
  // 벽: 아래는 짙고 물마루는 빛이 비쳐 옥빛으로 밝다
  vec3 wall = mix( vec3( 0.02, 0.27, 0.42 ), vec3( 0.03, 0.47, 0.56 ), smoothstep( 0.04, 0.5, hh ) );
  wall = mix( wall, vec3( 0.2, 0.8, 0.72 ), smoothstep( 0.45, 1.0, hh ) * ( 0.45 + 0.55 * ripe ) );
  // 벽을 타고 빨려 올라가는 물결 줄무늬
  float up = vQ.z * uM.w * 0.13 - uT * 0.42;
  vec3 st = texture2D( uNoise, vec2( vA.x * 0.19, up * 0.42 ) ).rgb, s2 = texture2D( uNoise, vec2( vA.x * 0.4 + st.r * 0.12, up ) ).rgb;
  wall += ( st.r - 0.5 ) * 0.17 * vec3( 0.6, 1.0, 1.0 ) * smoothstep( 0.02, 0.2, hh ) + ( s2.r - 0.5 ) * 0.07;
  float lace = smoothstep( 0.8, 1.02, st.g * 0.42 + s2.g * 0.5 + st.r * 0.28 ) * smoothstep( -1.8, 0.4, vA.w ) * smoothstep( 0.05, 0.3, hh ) * 0.8;
  float k = ( front + inside ) * smoothstep( 0.015, 0.16, hh );
  wc = mix( wc, wall, k );
  if ( vQ.y > 1.5 ) wc = mix( wc, vec3( 0.13, 0.66, 0.68 ), smoothstep( 0.35, 1.0, hh ) * 0.7 * ripe );
  wc = mix( wc, wc * 0.62, inside * 0.75 ); // 통 천장은 그늘
  float fo = max( tr * ( 1.0 - k ), lace * front );
  vec3 bl = texture2D( uNoise, vec2( vA.x * 0.13, vA.y * 0.16 + uT * 0.35 ) ).rgb, b2 = texture2D( uNoise, vec2( vA.x * 0.31 + uT * 0.1, vA.y * 0.33 - uT * 0.42 ) ).rgb;
  float body = smoothstep( 0.0, 0.2, hh + ( b2.r - 0.5 ) * 0.3 );
  float solid = smoothstep( 0.3 , 0.78, vQ.x + ( bl.r - 0.5 ) * 0.9 ) * body;
  fo = max( fo, solid );
  float crest = smoothstep( 0.9, 1.0, hh ) * smoothstep( -0.9, 0.0, vA.w ) * ( 1.0 - vQ.x ) * smoothstep( 0.42, 0.6, bl.r + 0.12 ); // 부서지기 직전 물마루의 흰 깃
  fo = max( fo, crest );
  vec3 white = mix( vec3( 0.42, 0.68, 0.78 ), vec3( 0.86, 0.94, 0.96 ), smoothstep( 0.3, 0.66, bl.r * 0.5 + b2.r * 0.5 + ( hh - 0.45 ) * 0.3 ) );
  diffuseColor.rgb = mix( wc, white, clamp( fo, 0.0, 1.0 ) );
`);
    } else {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vXD;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n  { vec4 w = modelMatrix * vec4( transformed, 1.0 ); vXD = vec2( w.x - ${SURF_X.toFixed(2)}, ${SHORE_Z.toFixed(2)} - w.z ); }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}\nvarying vec2 vXD;`)
        .replace('#include <color_fragment>', `
  float tr; vec3 wc = seaCol( vXD, 0.0, tr );
  diffuseColor.rgb = mix( wc, vec3( 0.97, 1.0, 1.0 ), tr * 0.92 );
`);
    }
  };
  m.customProgramCacheKey = () => (wave ? 'kv-surf-wave' : 'kv-surf-sea');
  return m;
};
const lin = (c) => c;

// 파도 그물: position = (옆 -1~1, 자른 줄, 줄 안에서 0~1)
function waveGeo(q) {
  const NX = Math.round(150 * q), segs = [Math.round(22 * q), Math.round(10 * q), Math.round(8 * q), Math.round(14 * q)], P = [], I = [];
  let base = 0;
  segs.forEach((n, seg) => {
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= n; j++) P.push((i / NX) * 2 - 1, seg, j / n);
    for (let i = 0; i < NX; i++) for (let j = 0; j < n; j++) { const a = base + i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    base += (NX + 1) * (n + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3));
  g.setIndex(I);
  return g;
}
export function createSurfSea(scene, { quality = 1 } = {}) {
  const root = new THREE.Group(), T = { value: 0 }, W = { value: Array.from({ length: NW }, () => new THREE.Vector4(999, -99, 0, 0)) }, N = { value: noise() };
  root.position.set(0, SURF_Y, 0);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 142, 44, 24), patch(new THREE.MeshToonMaterial({ gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), { uT: T, uW: W, uNoise: N }, { wave: false }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(SURF_X, -0.012, SHORE_Z - 70); sea.receiveShadow = true; sea.userData.noTess = true;
  root.add(sea);
  const geo = waveGeo(quality), waves = [];
  for (let i = 0; i < NW; i++) {
    const uM = { value: new THREE.Vector4() }, uN = { value: new THREE.Vector3() };
    const m = new THREE.Mesh(geo, patch(new THREE.MeshToonMaterial({ gradientMap: toonGradient(), side: THREE.DoubleSide }), { uT: T, uW: W, uNoise: N, uM, uN }, { wave: true }));
    m.frustumCulled = false; m.receiveShadow = true; m.visible = false; m.userData.noTess = true;
    root.add(m);
    waves.push({ m, uM, uN });
  }
  scene.add(root);
  return {
    root, sea, waves,
    set(t) { // t: 파도 시계(초)
      T.value = t % 3600;
      const list = wavesAt(t);
      waves.forEach((q, i) => {
        const w = list[i];
        q.m.visible = !!w;
        if (!w) { W.value[i].set(999, -99, 0, 0); return; }
        const d = crestD(w, t), tb = t - w.tb;
        W.value[i].set(d, tb, w.xp, w.h);
        q.uM.value.set(d, tb, w.xp, w.h);
        q.uN.value.set(w.B, w.size.brk, Math.max(0, tb) * WAVE.VP);
        q.m.position.set(SURF_X, 0, SHORE_Z - d); // 그물의 z는 물마루에서 바닷가 쪽
      });
    },
  };
}
