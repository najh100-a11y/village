// 진숲 어린이 마을 — 해수욕장 모래놀이 자료 (2026-12-29)
// 건의함 179번 '해변가에서 모래놀이 할 수 있게 해 주세요'를 받아 목사님이 '모래 파기, 꾸미기, 친구도 보는 모래상'으로 만들라고 했다.
// 모래 마당 네 칸 가운데 하나를 골라 모래를 파고 쌓고, 틀로 찍고, 조개와 깃발로 꾸민다. 다 만들면 서버(kids_sand)에 남아 친구 화면에도 보이고,
// 마지막으로 고친 때부터 하루(24시간)가 지나면 밀물에 씻겨 빈 마당이 된다. 한 아이는 한 마당만 가진다.

// 모래 마당 자리 (해수욕장 서쪽 마른 모래밭. 파라솔, 선베드, 모래성, 안전요원 의자, 들어가는 길을 피했다).
// 마당은 바닷가를 따라 놓아 가로(x)가 물가와 나란하고 앞(+z)이 바다 쪽이다
export const SAND_PLOTS = [
  { x: 28.4, z: 41.0 },
  { x: 30.45, z: 39.25 },
  { x: 32.6, z: 37.65 },
  { x: 39.5, z: 42.9 },
];
export const SAND_RY = Math.atan2(0.342, 0.94); // 마당 가로가 물가를 따라가게 (isles.js SWIMBEACH의 바다 쪽 ux, uz와 직각)
export const SAND_N = 8; // 칸 수 (가로세로)
export const SAND_CELL = 0.27; // 한 칸 크기 (m)
export const SAND_U = 0.07; // 모래 높이 한 단 (m)
export const SAND_BASE = 0.2; // 마당 모래 바닥 높이 (둘레 나무판 안쪽이 땅보다 이만큼 높다)
export const SAND_MIN = -2, SAND_MAX = 3; // 파는 깊이와 쌓는 높이 (단)
export const SAND_ITEMS_MAX = 24;
export const SAND_HOURS = 24;

// 틀로 찍는 것 (0~5)과 꾸미는 것 (6~11). turn: 돌려 놓을 수 있는 것
export const SAND_KINDS = [
  { id: 'tower', name: '양동이 탑', icon: '🏰', mold: true },
  { id: 'round', name: '둥근 탑', icon: '🕌', mold: true },
  { id: 'wall', name: '성벽', icon: '🧱', mold: true, turn: true },
  { id: 'gate', name: '성문', icon: '⛩️', mold: true, turn: true },
  { id: 'peak', name: '뾰족 탑', icon: '🔺', mold: true },
  { id: 'turtle', name: '모래 거북', icon: '🐢', mold: true, turn: true },
  { id: 'shell', name: '조개', icon: '🐚' },
  { id: 'conch', name: '소라', icon: '🐌' },
  { id: 'star', name: '불가사리', icon: '⭐' },
  { id: 'flag', name: '깃발', icon: '🚩', turn: true },
  { id: 'pebble', name: '조약돌', icon: '🪨' },
  { id: 'weed', name: '미역', icon: '🌿' },
];

export const flatSand = () => '2'.repeat(SAND_N * SAND_N); // '0'~'5'가 -2~3단
export function sandOk(d) {
  if (!d || typeof d.h !== 'string' || !/^[0-5]{64}$/.test(d.h) || !Array.isArray(d.it) || d.it.length > SAND_ITEMS_MAX) return false;
  const used = new Set();
  for (const q of d.it) {
    if (!Array.isArray(q) || q.length !== 3 || !q.every(Number.isInteger)) return false;
    const [k, c, r] = q;
    if (k < 0 || k >= SAND_KINDS.length || c < 0 || c >= 64 || r < 0 || r > 3 || used.has(c)) return false;
    used.add(c);
  }
  return true;
}
export const cellH = (d, c) => Number(d.h[c]) - 2;
