// 진숲 어린이 마을 — 먼 곳은 흐리게 (2026-12-24, 목사님: 원근감이 더 잘 느껴지도록 먼 곳은 흐리게 보이고 가까운 곳에 시야가 모이게)
// 아주 먼 곳, 지평선 언저리만 흐리게 덮는다. 처음에는 주민 앞 8m쯤부터 흐렸는데 가까운 건물까지 뿌옇다는 말씀을 듣고 같은 날 25m 너머로 밀어냈다.
// 1. 마을을 평소처럼 그린 뒤, 흐려지기 시작하는 거리보다 먼 곳에만 투명도 0으로 표시를 남긴다 (색은 그대로).
// 2. 그 그림을 베껴 2분의 1, 4분의 1 크기로 줄이며 흐린 그림 둘을 만든다. 표시가 없는 가까운 것(주민, 앞 나무)은 섞지 않아 테두리가 번지지 않는다.
// 3. 거리마다 화면을 덮는 판을 한 장씩 세워 흐린 그림을 조금씩 겹친다. 판도 깊이를 견주므로 판보다 가까운 것 위에는 그려지지 않는다.
// 깊이 그림을 따로 만들지 않아 가장자리 다듬기(antialias)와 빛깔 보정이 예전 그대로다.
import * as THREE from './three.module.min.js';

// 주민보다 몇 m 더 먼 곳부터 덮나, 어느 그림을(0 조금 흐린 것, 1 많이 흐린 것), 얼마나 진하게
const LAYERS = [
  [21, 0, 0.35],
  [24, 0, 0.5],
  [28, 1, 0.3],
  [33, 1, 0.4],
  [40, 1, 0.55],
];
const VERT = 'uniform float z; varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, z, 1.0 ); }';
const shader = (uniforms, frag, more) => new THREE.ShaderMaterial({ uniforms: { z: { value: 0 }, ...uniforms }, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false, ...more });
// 색은 두고 투명도만 a로 바꾸는 판
const alphaOnly = (a) => shader({}, `void main() { gl_FragColor = vec4( 0.0, 0.0, 0.0, ${a.toFixed(1)} ); }`, {
  transparent: true, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor,
});

export class Focus {
  constructor(renderer) {
    this.r = renderer;
    this.w = this.h = 0;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);
    const plane = (mat, order = 0) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; return m; };
    const stage = (...ms) => { const s = new THREE.Scene(); s.matrixAutoUpdate = false; s.add(...ms); return s; };
    this.mark = alphaOnly(0);
    this.clear = alphaOnly(1);
    // 줄이며 흐리게: 둘레 여덟 곳과 가운데를 섞는다. 먼 곳(투명도 0)만 센다
    this.down = shader({ t: { value: null }, d: { value: new THREE.Vector2() } }, `
      uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
      vec4 tap( vec2 o, float k ) { vec4 c = texture2D( t, vUv + o * d ); float w = ( 1.0 - c.a ) * k; return vec4( c.rgb * w, w ); }
      void main() {
        vec4 s = tap( vec2( 0.0 ), 0.2 );
        s += tap( vec2( 1.0, 0.0 ), 0.11 ) + tap( vec2( -1.0, 0.0 ), 0.11 ) + tap( vec2( 0.0, 1.0 ), 0.11 ) + tap( vec2( 0.0, -1.0 ), 0.11 );
        s += tap( vec2( 0.9, 0.9 ), 0.09 ) + tap( vec2( -0.9, 0.9 ), 0.09 ) + tap( vec2( 0.9, -0.9 ), 0.09 ) + tap( vec2( -0.9, -0.9 ), 0.09 );
        gl_FragColor = s;
      }`);
    // 가로, 세로로 한 번씩 더 흐리게 (이미 무게를 곱해 둔 그림)
    this.blur = shader({ t: { value: null }, d: { value: new THREE.Vector2() } }, `
      uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
      void main() {
        vec4 s = texture2D( t, vUv ) * 0.227;
        s += ( texture2D( t, vUv + d * 1.385 ) + texture2D( t, vUv - d * 1.385 ) ) * 0.316;
        s += ( texture2D( t, vUv + d * 3.231 ) + texture2D( t, vUv - d * 3.231 ) ) * 0.0705;
        gl_FragColor = s;
      }`);
    this.quad = plane(this.down);
    this.one = stage(this.quad);
    this.markStage = stage(plane(this.mark));
    this.layers = LAYERS.map(([off, tex, k], i) => {
      const m = shader({ t: { value: null }, k: { value: 0 } }, `
        uniform sampler2D t; uniform float k; varying vec2 vUv;
        void main() { vec4 c = texture2D( t, vUv ); if ( c.a < 0.004 ) discard; gl_FragColor = vec4( c.rgb / c.a, k ); }`, { transparent: true, depthTest: true });
      return { m, off, tex, k, mesh: plane(m, i + 1) };
    });
    this.cover = stage(plane(this.clear, 0), ...this.layers.map((l) => l.mesh));
  }
  fit() {
    const el = this.r.domElement, w = el.width, h = el.height;
    if (w === this.w && h === this.h) return;
    this.drop();
    this.w = w; this.h = h;
    this.shot = new THREE.FramebufferTexture(w, h);
    this.shot.minFilter = this.shot.magFilter = THREE.LinearFilter;
    this.shot.generateMipmaps = false;
    const rt = (k) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k)), { depthBuffer: false, generateMipmaps: false });
    this.a = rt(2); this.b = rt(4); this.c = rt(4);
  }
  drop() {
    if (this.shot) this.shot.dispose();
    for (const k of ['a', 'b', 'c']) if (this[k]) this[k].dispose();
    this.shot = this.a = this.b = this.c = null;
    this.w = this.h = 0;
  }
  pass(mat, tex, dx, dy, to) {
    mat.uniforms.t.value = tex;
    mat.uniforms.d.value.set(dx, dy);
    this.quad.material = mat;
    this.r.setRenderTarget(to);
    this.r.render(this.one, this.cam);
  }
  // 마을을 막 그린 화면 위에 덧그린다. at 또렷하게 볼 자리(주민), k 세기 0~1
  draw(camera, at, k) {
    const r = this.r, P = camera.projectionMatrix.elements, V = camera.matrixWorldInverse.elements;
    const d0 = -(V[2] * at.x + V[6] * at.y + V[10] * at.z + V[14]); // 카메라에서 주민까지 (보는 방향으로)
    if (!(d0 > 1) || k < 0.02) return;
    this.fit();
    const far = Math.max(1, d0 / 24); // 크게 물러나 볼 때는 또렷한 곳도 넓게
    const depth = (d) => (P[14] - P[10] * d) / d;
    const clear = r.autoClear;
    r.autoClear = false;
    this.mark.uniforms.z.value = this.clear.uniforms.z.value = depth(d0 + LAYERS[0][0] * far);
    r.render(this.markStage, this.cam);
    r.copyFramebufferToTexture(new THREE.Vector2(0, 0), this.shot);
    const u = this.h / 844; // 화면 높이에 견준 흐림 크기 (작은 휴대폰과 큰 화면에서 같은 느낌)
    this.pass(this.down, this.shot, (1.5 * u) / this.w, (1.5 * u) / this.h, this.a);
    this.pass(this.blur, this.a.texture, (2.1 * u) / this.w, 0, this.b);
    this.pass(this.blur, this.b.texture, 0, (2.1 * u) / this.h, this.c);
    r.setRenderTarget(null);
    for (const l of this.layers) {
      l.m.uniforms.z.value = depth(d0 + l.off * far);
      l.m.uniforms.t.value = l.tex ? this.c.texture : this.a.texture;
      l.m.uniforms.k.value = l.k * k;
    }
    r.render(this.cover, this.cam);
    r.autoClear = clear;
  }
}
