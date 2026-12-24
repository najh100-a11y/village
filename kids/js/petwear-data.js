// 진숲 어린이 마을 — 동물 옷과 산책 목줄, 재주 (그림 없이 쓰는 부분: 상점, 체험판 서버, 선생님 화면이 함께 쓴다)
// 2026-12-24 목사님: '동물 돌보기도 진행해 보자'. 건의함 156번(강아지 산책과 목줄).
// 한 번 사면 우리 집 모든 동물이 함께 쓴다. slot: n 목, h 머리, b 등 (칸마다 하나씩). 목줄은 산책할 때만 쓰고 칸이 없다.
// 값은 서버(sql/2026-12-24-pet-care.sql)와 같다. 모양은 js/petwear.js.
export const PETWEAR = {
  pw_leash: { slot: '', name: '산책 목줄', price: 10, icon: '🦮', desc: '동물 친구를 누르고 산책을 고르면, 목줄을 잡고 나란히 마을을 걸어요.' },
  pw_bandana: { slot: 'n', name: '빨간 손수건', price: 5, desc: '목에 두르는 빨간 손수건이에요. 하얀 점이 콕콕 박혀 있어요.' },
  pw_bandsky: { slot: 'n', name: '하늘 손수건', price: 5, desc: '맑은 하늘빛 손수건이에요. 산책길에 시원해 보여요.' },
  pw_bow: { slot: 'n', name: '목 리본', price: 6, desc: '목 앞에 커다란 분홍 리본을 달아요.' },
  pw_bell: { slot: 'n', name: '금방울 목걸이', price: 6, desc: '동그란 금방울이 달린 목걸이예요.' },
  pw_scarf: { slot: 'n', name: '줄무늬 목도리', price: 8, desc: '겨울 산책에 두르는 도톰한 목도리예요.' },
  pw_flower: { slot: 'h', name: '꽃 머리핀', price: 6, desc: '귀 옆에 꽃 한 송이를 꽂아요.' },
  pw_party: { slot: 'h', name: '고깔모자', price: 6, desc: '생일잔치에 가는 날 쓰는 알록달록 고깔이에요.' },
  pw_straw: { slot: 'h', name: '밀짚모자', price: 7, desc: '마을 들판에 갈 때 쓰면 좋은 챙 넓은 모자예요.' },
  pw_santa: { slot: 'h', name: '빨간 털모자', price: 8, desc: '하얀 방울이 달린 겨울 털모자예요.' },
  pw_crown: { slot: 'h', name: '꼬마 왕관', price: 12, desc: '작은 보석이 박힌 금빛 왕관이에요.' },
  pw_bag: { slot: 'b', name: '꼬마 가방', price: 8, desc: '간식을 넣고 다니는 작은 가방이에요.' },
  pw_cape: { slot: 'b', name: '영웅 망토', price: 10, desc: '등을 덮는 빨간 망토예요. 가장자리가 노래요.' },
  pw_bee: { slot: 'b', name: '꿀벌 날개', price: 12, desc: '얇고 투명한 날개가 파르르 떨려요.' },
  pw_angel: { slot: 'b', name: '하얀 날개', price: 14, desc: '깃털이 겹겹이 난 하얀 날개예요.' },
};
export const PETWEAR_IDS = Object.keys(PETWEAR);
export const PW_SLOTS = { n: '목', h: '머리', b: '등' };
// 서버나 친구에게서 받은 옷 차림을 믿을 수 있는 모양으로
export function cleanWear(w) {
  const out = {};
  if (w && typeof w === 'object') for (const s of Object.keys(PW_SLOTS)) if (PETWEAR[w[s]] && PETWEAR[w[s]].slot === s) out[s] = w[s];
  return out;
}

// ---------- 친해지기와 재주 ----------
// 하루에 한 번씩: 안아 주기 1, 먹이 주기 2, 산책 3 (동물마다 하루 6까지). 열매는 주지 않는다
export const BOND_POINTS = { hug: 1, feed: 2, walk: 3 };
export const BOND_LEVELS = [0, 6, 18, 36, 60]; // 이만큼 모이면 1~5단계 (날마다 다 돌보면 다음 날, 3일, 6일, 10일째)
export const WALK_GOAL = 120; // 산책으로 세는 거리 (m)
export function bondLevel(pts) { let n = 0; for (const q of BOND_LEVELS) if ((pts || 0) >= q) n++; return n; }
// 재주는 단계마다 하나씩 배운다. sec 걸리는 시간
export const TRICKS = [
  { k: 'sit', name: '앉아', icon: '🐾', level: 1, sec: 2.6 },
  { k: 'spin', name: '빙글', icon: '🌀', level: 2, sec: 1.7 },
  { k: 'jump', name: '폴짝', icon: '🦘', level: 3, sec: 1.8 },
  { k: 'roll', name: '데굴', icon: '🤸', level: 4, sec: 2.2 },
  { k: 'dance', name: '춤', icon: '🎵', level: 5, sec: 4.2 },
];
export const TRICK = Object.fromEntries(TRICKS.map((t) => [t.k, t]));
