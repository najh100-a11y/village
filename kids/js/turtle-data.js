// 진숲 어린이 마을 — 바다거북 타고 바다 헤엄치기: 자리, 바다 친구 도감, 바다 쓰레기 (2026-12-08)
// 바다 친구 설명은 확인한 내용만 짧게 쓴다 (README '바다거북과 바다 친구' 참고. 출처는 미국 해양대기청(NOAA), 스미스소니언, 우즈홀 해양연구소).
// 마을 좌표 한 칸을 1m로 본다. 바다 면은 SEA_Y(-1.15), 바닷속 바닥은 SEABED (2026-12-14에 14m에서 30m로 깊게 했다. 바닥 모양은 js/turtle.js bedY).
import { POOL_ISLE } from './isles.js';

export const SEABED = -30; // 바닷속 깊은 바닥 높이 (바다 면에서 약 29m)
// 헤엄: 빠르기, 도는 빠르기, 오르내리는 빠르기(vert, 거북 단추를 누르면 1.35배), 물 위 높이, 숨(바닷속에서 버티는 초), 숨이 다시 차는 초, 바다 끝
export const SWIM = { cruise: 4.2, fast: 7.6, turn: 1.45, vert: 4.2, surf: -1.55, breath: 60, refill: 4, bound: 205 };
// 바닷가 마을 동쪽 바닷가(가운데에서 30도, 10.8 떨어진 풀밭 끝): 바다거북 나루. 헤엄은 바다 쪽 21에서 시작한다
const TA = Math.PI / 6;
export const TURTLE_SPOT = { x: POOL_ISLE.x + Math.cos(TA) * 10.8, z: POOL_ISLE.z + Math.sin(TA) * 10.8, ux: Math.cos(TA), uz: Math.sin(TA) };
export const TURTLE_WATER = { x: POOL_ISLE.x + Math.cos(TA) * 21, z: POOL_ISLE.z + Math.sin(TA) * 21 };

// 바다 친구 여덟 (사는 곳 차례대로). near: 이만큼 가까이 가면 만난다, deep: 바닷속에 들어가야 보인다
export const SEA_KINDS = {
  coral: { icon: '🪸', name: '산호', near: 8, deep: true,
    fact: '산호는 식물처럼 보이지만 동물이에요. 아주 작은 산호충(폴립) 수백에서 수천 마리가 모여 살며 단단한 석회 뼈대를 만들어요.' },
  seagrass: { icon: '🌿', name: '잘피', near: 8, deep: true,
    fact: '잘피는 바닷속에서 꽃을 피우는 식물이에요. 바닷말과 달리 뿌리와 잎이 있고 씨도 맺어요. 푸른바다거북이 즐겨 먹어요.' },
  jelly: { icon: '🪼', name: '해파리', near: 6, deep: true,
    fact: '해파리는 뇌도 심장도 피도 없는 단순한 동물이에요. 장수거북은 주로 해파리를 먹어요.' },
  school: { icon: '🐟', name: '물고기 떼', near: 9, deep: true,
    fact: '작은 물고기는 떼를 지어 헤엄쳐요. 함께 다니면 배고픈 큰 물고기를 피하고, 먹이를 찾고, 힘도 덜 들어요.' },
  star: { icon: '⭐', name: '불가사리', near: 6, deep: true,
    fact: '불가사리는 물속에 살지만 물고기가 아니에요. 아가미도 비늘도 지느러미도 없어요. 팔 하나를 잃으면 다시 자라나요.' },
  octopus: { icon: '🐙', name: '문어', near: 6, deep: true,
    fact: '문어는 심장이 셋이에요. 피에 구리가 들어 있어서 피가 파란빛이에요.' },
  seahorse: { icon: '🐴', name: '해마', near: 5, deep: true,
    fact: '해마는 수컷이 새끼를 배요. 암컷이 수컷의 배 주머니에 알을 넣어 주면 수컷이 품었다가 새끼를 낳아요.' },
  dolphin: { icon: '🐬', name: '돌고래', near: 14, deep: false,
    fact: '돌고래는 바다에 살지만 물고기가 아니라 젖먹이동물(포유류)이에요. 허파로 숨을 쉬어서 머리 위 숨구멍으로 물 위에서 숨을 쉬어요.' },
};
export const SEA_IDS = Object.keys(SEA_KINDS);
// 바닷속 마을 여섯 곳: 마을 지도 가운데(WORLD_CENTER)에서 이 각도(동쪽 0도, 남쪽 90도)로 나가 바닷가에서 조금 더 간 곳. 곳마다 사는 친구
export const REEFS = [
  { deg: 32, kinds: ['coral', 'school', 'star'], near: TURTLE_WATER }, // 바다거북 나루 앞
  { deg: 85, kinds: ['seagrass', 'seahorse', 'jelly', 'dolphin'] },
  { deg: 150, kinds: ['coral', 'octopus', 'school'] },
  { deg: 205, kinds: ['seagrass', 'star', 'jelly'] },
  { deg: 270, kinds: ['dolphin', 'school', 'coral'] },
  { deg: 330, kinds: ['coral', 'octopus', 'seahorse'] },
];
export const TRASH = { n: 22, near: 2.2, respawn: 240, dayCap: 40 }; // 바다 쓰레기: 수, 줍는 거리, 다시 생기는 초, 하루에 셈하는 수
export const TRASH_KINDS = [{ id: 'bag', name: '비닐봉지' }, { id: 'bottle', name: '페트병' }, { id: 'can', name: '깡통' }];
