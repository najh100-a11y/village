// 진숲 어린이 마을 — 화면 빛깔 다듬기 (2026-12-09)
// 목사님: "지금은 너무 투박한 디자인이라... 좀 더 세련되고, 더 귀엽고 예쁘면 좋겠어."
// 모든 장면이 함께 쓰는 셰이더 조각을 한 번 고쳐서 온 마을의 빛과 색을 한꺼번에 바꾼다 (그리기 횟수는 늘지 않는다).
// 1) 색 보정(CustomToneMapping): 채도를 조금 낮춰 파스텔 쪽으로, 어두운 곳을 살짝 들어 부드럽게, 빛을 조금 따뜻하게.
// 2) 테두리 빛(림 라이트): 둥근 것의 가장자리에 햇빛이 살짝 감겨 말랑해 보이게. 그늘 속에서는 생기지 않는다.
// 3) 툰 그늘을 계단 넷에서 부드러운 세 톤으로 바꾸는 것은 avatar.js toonGradient에서 한다.
import * as THREE from './three.module.min.js';

export const LOOK = { sat: 0.9, warm: [1.03, 1.0, 0.965], lift: 0.012, gain: 0.95, rim: 0.3, rimPow: 3.0 };

let patched = false;
function patch() {
  if (patched) return;
  patched = true;
  const C = THREE.ShaderChunk;
  const f = (n) => n.toFixed(4);
  const tm = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  if (C.tonemapping_pars_fragment.includes(tm)) {
    C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(tm, `vec3 CustomToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	float L = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
	color = mix( vec3( L ), color, ${f(LOOK.sat)} );
	color *= vec3( ${LOOK.warm.map(f).join(', ')} );
	return color * ${f(LOOK.gain)} + ${f(LOOK.lift)};
}`);
  } else console.warn('look: tone mapping chunk not found');
  const rd = 'vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;';
  if (C.lights_toon_pars_fragment.includes(rd)) {
    C.lights_toon_pars_fragment = C.lights_toon_pars_fragment.replace(rd, `${rd}
	float rimK = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
	irradiance += directLight.color * ( ${f(LOOK.rim)} * pow( rimK, ${f(LOOK.rimPow)} ) );`);
  } else console.warn('look: toon light chunk not found');
}

// 마을 화면을 그리는 렌더러에 색 보정을 켠다. 셰이더를 처음 만들기 전에 불러야 한다
export function applyLook(renderer) {
  patch();
  renderer.toneMapping = THREE.CustomToneMapping;
  renderer.toneMappingExposure = 1;
}
