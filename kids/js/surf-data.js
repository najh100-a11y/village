// 진숲 어린이 마을 — 파도타기: 자리, 파도 차례, 보드, 배지 (2026-12-27)
// 목사님: "파도타기, 서핑을 구현하면 좋겠네. 서핑보드를 살 수도 있고, 실감나게." 문으로만 가는 섬 '진숲 서핑 해변'(js/isles.js OUT_ISLES surf)의 북쪽 바다에서 탄다.
// 파도는 모든 기기가 같은 시계로 셈해서 친구 화면에서도 같은 파도가 온다. 마을 좌표 한 칸을 1m로 본다.
// 자리: x는 바닷가를 따라 가는 옆 자리(섬 가운데가 0), d는 물가에서 바다 쪽으로 떨어진 거리, s는 물마루에서 바닷가 쪽으로 내려온 거리.
import { OUT_ISLES } from './isles.js';

const I = OUT_ISLES.find((o) => o.id === 'surf');
export const SURF_X = I ? I.x : 190, SHORE_Z = I ? I.z - I.box[1] - 4.4 : -279.4; // 섬 가운데 x, 물가 z
export const SURF_Y = -1.07; // 놀이 바다의 물 높이 (바다 면 -1.15와 얕은 물 -1.1보다 조금 위)
export const toW = (x, d) => ({ x: SURF_X + x, z: SHORE_Z - d });
export const toS = (wx, wz) => ({ x: wx - SURF_X, d: SHORE_Z - wz });

// ---------- 파도 ----------
// C 물가로 오는 빠르기, VP 부서지는 자리가 옆으로 퍼지는 빠르기, P 파도 사이 시간, D0 파도가 처음 보이는 곳
export const WAVE = { C: 4, VP: 4.7, P: 13, D0: 122 };
// 크기 넷. 큰 파도일수록 더 깊은 곳(brk, 물가에서 먼 곳)에서 부서진다. tube: 물마루가 말려 통이 생기는 정도
export const SIZES = [
  { id: 's', name: '작은 파도', short: '작음', h: 1.15, brk: 62, k: 0.8, col: '#7FD3EF' },
  { id: 'm', name: '보통 파도', short: '보통', h: 1.75, brk: 70, k: 0.95, col: '#5DA9E9' },
  { id: 'l', name: '큰 파도', short: '큼', h: 2.5, brk: 78, k: 1.05, col: '#3E78C9' },
  { id: 'xl', name: '아주 큰 파도', short: '아주 큼', h: 3.05, brk: 82, k: 1.12, col: '#7A55C7' },
];
const SET = [0, 1, 0, 2, 0, 1, 1, 3, 0, 1, 2, 0]; // 작은 파도 사이로 큰 파도가 가끔 온다
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cache = new Map();
// k번째 파도: t0 태어난 때(초), h 높이, xp 가장 먼저 부서지는 꼭짓점(피크), B 말리는 정도(0~1), tb 피크가 부서지는 때
export function waveOf(k) {
  let w = cache.get(k);
  if (!w) {
    const z = SIZES[SET[((k % SET.length) + SET.length) % SET.length]], h = z.h * (0.95 + rnd(k) * 0.1), t0 = k * WAVE.P;
    w = { k, size: z, h, xp: Math.round((rnd(k + 0.5) - 0.5) * 300) / 10, B: smooth(1.9, 2.5, h), t0, tb: t0 + (WAVE.D0 - z.brk) / WAVE.C };
    if (cache.size > 60) cache.clear();
    cache.set(k, w);
  }
  return w;
}
export const LIFE = (WAVE.D0 + 5) / WAVE.C;
export const crestD = (w, t) => WAVE.D0 - WAVE.C * (t - w.t0); // 물마루가 물가에서 얼마나 먼지
export const brokeAt = (w, x, t) => t - w.tb - Math.abs(x - w.xp) / WAVE.VP; // x에서 부서진 지 몇 초 (아직이면 0보다 작다)
export function wavesAt(t) { const out = [], k1 = Math.floor(t / WAVE.P); for (let k = k1; t - k * WAVE.P < LIFE; k--) out.push(waveOf(k)); return out; }
// 파도 키: 먼바다에서 낮다가 얕은 곳으로 올수록 높아지고, 물가에 닿으면 사라진다. 옆 끝(105 너머)으로 갈수록 낮아진다
export function ampOf(w, x, d) {
  return w.h * (0.3 + 0.7 * smooth(WAVE.D0, w.size.brk + 4, d)) * smooth(-3, 13, d) * (1 - smooth(92, 118, Math.abs(x)));
}

// 물마루를 자른 옆모습 (키를 1로 본 [s, y]). b: 부서진 지 몇 초, B: 말리는 정도. js/surfwave.js 셰이더(waveCtl)와 같은 셈이다.
// 앞 F0~F3(바닥에서 물마루까지), 통 천장 F3~T, 입술 겉 T~K, 등 K~(-Lb)
const mix = (a, b, k) => a + (b - a) * k;
export function waveCtl(b, B) {
  const pre = smooth(-3.4, 0, b), cave = B * smooth(-0.3, 0.3, b), q = Math.max(0, Math.min(1, b / 0.9)) * mix(0.3, 1, B), open = mix(0.25, 1.25, B), col = smooth(open, open + 0.8, b);
  const hb = 0.34 + 0.4 * Math.exp(-Math.max(0, b - open) / 5);
  const P = (sw, st, ca, bo) => mix(mix(mix(sw, st, pre), ca, cave), bo, col);
  const F0 = [P(4.4, 3.4, 3.1, 2.3), 0], F1 = [P(2.3, 1.15, 0.25, 1.75), 0], F2 = [P(2.0, 0.42, -1.15, 1.95), P(1, 0.3, 0.34, hb)], F3 = [P(0, 0, -0.05, 0.95), P(1, 1, 1, hb)];
  const k = 1 - col, T = [F3[0] + 1.35 * q * k, F3[1] - (0.98 * q * q - 0.1 * q) * k];
  return { pre, cave, q, open, col, hb, F0, F1, F2, F3, T, K: [F3[0] - 0.22 * q * k, F3[1] + 0.03 * q * k], Lb: P(5.6, 5.2, 5.2, 7) };
}
const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
// 파도 앞면의 표: 바닥에서 위로 가며 [s, y] (s가 줄어드는 곳까지만). 보드는 이 위를 미끄러진다
export function faceTable(c, n = 22) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = bez(c.F0[0], c.F1[0], c.F2[0], c.F3[0], t), y = bez(0, 0, c.F2[1], c.F3[1], t); if (out.length && s > out[out.length - 1][0] - 1e-4) break; out.push([s, y]); }
  return out;
}
// s에서의 높이와 기울기(바닷가 쪽으로 내려가는 정도). s가 표보다 앞이면 평평한 물, 뒤면 물마루를 넘었다(over)
export function faceAt(tab, s) {
  if (s >= tab[0][0]) return { y: 0, m: 0, over: false };
  for (let i = 1; i < tab.length; i++) if (s >= tab[i][0]) { const [s0, y0] = tab[i - 1], [s1, y1] = tab[i], k = (s0 - s) / (s0 - s1); return { y: y0 + (y1 - y0) * k, m: (y1 - y0) / (s0 - s1), over: false }; }
  const e = tab[tab.length - 1];
  return { y: e[1], m: 0, over: true };
}

// ---------- 서핑보드 ----------
// 성질(0~1): paddle 젓기, hold 버티기, turn 돌기, speed 빠르기. 보드마다 잘하는 일은 Rapture Surfcamps 'Surfboard Types'에서 확인한 대로 견주어 정했다 (README '진숲 서핑 해변')
export const BOARDS = {
  sponge: { name: '스펀지 보드', price: 0, len: 2.2, w: 0.6, nose: 0.75, tail: 'square', fins: 3, paddle: 0.85, hold: 1, turn: 0.35, speed: 0.4, about: '겉이 말랑말랑하고 물에 잘 떠서 처음 배우는 아이에게 맞아요. 서핑 가게에서 그냥 빌려줘요.' },
  fun: { name: '펀보드', price: 60, len: 2.25, w: 0.56, nose: 0.62, tail: 'round', fins: 3, paddle: 0.75, hold: 0.75, turn: 0.6, speed: 0.6, about: '긴 보드처럼 파도를 일찍 잡고, 짧은 보드처럼 잘 돌아요. 스펀지 보드 다음으로 타기 좋아요.' },
  long: { name: '롱보드', price: 90, len: 2.85, w: 0.6, nose: 0.8, tail: 'square', fins: 1, paddle: 1, hold: 0.9, turn: 0.3, speed: 0.65, about: '아주 길어서 젓기가 쉽고 파도를 가장 먼저 잡아요. 크고 둥글게 돌고, 작은 파도에서도 쭉 미끄러져요.' },
  fish: { name: '피시 보드', price: 110, len: 1.75, w: 0.56, nose: 0.5, tail: 'swallow', fins: 2, paddle: 0.6, hold: 0.55, turn: 0.75, speed: 0.9, about: '꼬리가 물고기 꼬리처럼 갈라졌어요. 짧고 넓적해서 작은 파도에서 빨라요.' },
  short: { name: '숏보드', price: 140, len: 1.9, w: 0.48, nose: 0.22, tail: 'round', fins: 3, paddle: 0.4, hold: 0.35, turn: 1, speed: 1, about: '짧고 뾰족해요. 발끝만 움직여도 홱 돌아서 기술을 부리기 좋지만, 젓기와 서 있기가 가장 어려워요.' },
};
export const BOARD_IDS = Object.keys(BOARDS);
export const BOARD_COLORS = [['하늘', '#7CC9EE', '#FFFDF7'], ['노랑', '#F9D35B', '#FFFDF7'], ['산호', '#F47E6B', '#FFF1D6'], ['연두', '#A9D86E', '#FFFDF7'], ['분홍', '#F6A2C4', '#FFF7FA'], ['보라', '#A58BE0', '#FBF7FF'], ['바다', '#2F7FB8', '#CFEAF7'], ['나무', '#D9A566', '#8B5E3C']];
export const DECKS = [['민무늬', 'plain'], ['가운데 줄', 'stripe'], ['물결', 'wave'], ['해돋이', 'sun'], ['꽃', 'flower'], ['물고기', 'fish']];
export const STATS = [['paddle', '젓기'], ['hold', '버티기'], ['turn', '돌기'], ['speed', '빠르기']];

// ---------- 기술과 배지 ----------
export const TRICKS = {
  bottom: { icon: '⤵️', name: '아래 돌기', pt: 0.6 },
  top: { icon: '💦', name: '위 돌기', pt: 1.0 },
  cutback: { icon: '↩️', name: '되돌아 돌기', pt: 1.1 },
  tube: { icon: '🌀', name: '통 타기', pt: 1.4 },
  kick: { icon: '👋', name: '파도 넘어 나오기', pt: 0.4 },
};
export const BADGES = {
  first: { icon: '🏄', name: '첫 파도', how: '보드에 서서 5초 넘게 탔어요.' },
  long: { icon: '⏱️', name: '긴 파도', how: '파도 하나를 12초 넘게 탔어요.' },
  top: { icon: '💦', name: '물보라', how: '물마루에서 위 돌기를 했어요.' },
  cutback: { icon: '↩️', name: '되돌아 돌기', how: '달아나던 파도 쪽으로 되돌아왔어요.' },
  tube: { icon: '🌀', name: '통 타기', how: '말린 파도 안을 지나왔어요.' },
  big: { icon: '🌊', name: '큰 파도', how: '큰 파도나 아주 큰 파도를 5초 넘게 탔어요.' },
  eight: { icon: '⭐', name: '8점 파도', how: '파도 하나에서 8점을 넘겼어요.' },
  ten: { icon: '🔟', name: '열 번째 파도', how: '파도 열 개를 탔어요.' },
};
export const BADGE_IDS = Object.keys(BADGES);
