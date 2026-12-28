// 진숲 어린이 마을 — 진숲 스키장과 썰매장: 산 모양, 슬로프, 종목, 탈것 (2026-12-28)
// 목사님: "스키장과 썰매장 만들어서 썰매, 스키, 스노보드 등을 다채로운 방식으로 탈 수 있게 해줘. 겨울 스포츠모드!!"
// 산은 수식 하나(hgt)로 정하고, 화면(js/snowhill.js)과 미끄러지는 셈(js/snowride.js)이 함께 쓴다. 그래서 눈에 보이는 땅과 타는 땅이 똑같다.
// 자리: x는 동서(동쪽이 +), u는 산 밑에서 산 위(북쪽)로 잰 거리. 세상 자리는 toS가 바꾼다.
export const SNOW_O = { x: -330, z: -285 }; // js/isles.js OUT_ISLES snow와 같은 자리
export const FOOT = 13; // 섬 가운데에서 산 밑까지
export const TOP_U = 318, END_U = 352; // 산마루, 산 뒤쪽 끝
export const toS = (x, u) => ({ x: SNOW_O.x + x, z: SNOW_O.z - FOOT - u });

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- 산비탈 옆모습 ----------
// [거리 u, 기울기] 점을 이어 높이를 셈해 둔다 (0.5m 칸). top부터는 산마루 높이(peak)까지 부드럽게 오른다
const STEP = 0.5, U0 = -14, NU = Math.round((END_U + 20 - U0) / STEP) + 1;
function profile(knots, peak) {
  const h = new Float32Array(NU), top = knots[knots.length - 1][0];
  const slope = (u) => { if (u <= knots[0][0]) return knots[0][1]; for (let i = 1; i < knots.length; i++) if (u <= knots[i][0]) { const [a, p] = knots[i - 1], [b, q] = knots[i], t = (u - a) / (b - a); return p + (q - p) * t * t * (3 - 2 * t); } return 0; };
  let y = 0, hTop = 0;
  for (let i = 0; i < NU; i++) {
    const u = U0 + i * STEP;
    if (u <= 0) { h[i] = 0; continue; }
    if (u <= top) { y += slope(u - STEP / 2) * STEP; hTop = y; h[i] = y; } else h[i] = hTop + (peak - hTop) * smooth(top, TOP_U + 26, u) * 1.02;
  }
  return h;
}
const at = (h, u) => { const f = clamp((u - U0) / STEP, 1, NU - 2.001), i = Math.round(f), t = f - i; return 0.5 * h[i - 1] * (0.5 - t) * (0.5 - t) + h[i] * (0.75 - t * t) + 0.5 * h[i + 1] * (0.5 + t) * (0.5 + t); }; // 모난 데 없이 잇는다

// ---------- 슬로프 ----------
// 서쪽부터 차례대로. cx: 가운데 줄, hw: 눈을 다진 너비의 반, h: 높이, start·fin: 출발과 도착 자리
const lane = (o) => ({ ...o, prof: profile(o.knots, o.peak), h(u) { return at(this.prof, u); } });
export const LANES = [
  lane({ id: 'jump', name: '스키점프대', cx: () => -186, hw: 9, peak: 60, knots: [[0, 0.01], [30, 0.02], [58, 0.62], [88, 0.62], [116, 0.16], [126, 0.1], [176, 0.12]] }),
  lane({ id: 'pipe', name: '하프파이프', cx: () => -153, hw: 9, peak: 72, knots: [[0, 0.02], [28, 0.06], [52, 0.24], [62, 0.28], [186, 0.28], [198, 0.1], [212, 0.06]] }),
  lane({ id: 'steep', name: '독수리 슬로프', cx: (u) => -110 + 8 * Math.sin(u / 44) * smooth(10, 60, u) * smooth(312, 262, u), hw: 9.5, peak: 92, level: '상급', col: '#3C3C46', start: 300, fin: 16, knots: [[0, 0.02], [20, 0.07], [48, 0.25], [104, 0.27], [140, 0.4], [190, 0.29], [236, 0.4], [282, 0.34], [299, 0.17], [308, 0.03]] }),
  lane({ id: 'mid', name: '사슴 슬로프', cx: (u) => -62 + 5 * Math.sin(u / 36 + 0.5) * smooth(10, 50, u) * smooth(280, 230, u), hw: 11, peak: 84, level: '중급', col: '#3D7FD0', start: 272, fin: 16, knots: [[0, 0.02], [20, 0.07], [44, 0.2], [120, 0.25], [196, 0.24], [254, 0.23], [271, 0.15], [280, 0.03]] }),
  lane({ id: 'park', name: '점프 놀이터', cx: () => -26, hw: 9, peak: 74, start: 240, fin: 14, knots: [[0, 0.02], [18, 0.06], [38, 0.2], [60, 0.22], [226, 0.22], [239, 0.14], [248, 0.03]] }),
  lane({ id: 'easy', name: '토끼 슬로프', cx: (u) => 22 + 7 * Math.sin(u / 33 + 0.4) * smooth(8, 50, u) * smooth(236, 196, u), hw: 12, peak: 66, level: '초급', col: '#3FA45B', start: 226, fin: 14, knots: [[0, 0.02], [18, 0.06], [50, 0.14], [110, 0.17], [150, 0.14], [212, 0.16], [225, 0.12], [234, 0.03]] }),
  lane({ id: 'sled', name: '눈썰매장', cx: (u) => 66 + 3 * Math.sin(u / 40) * smooth(20, 60, u) * smooth(190, 150, u), hw: 10, peak: 56, start: 190, fin: 15, knots: [[0, 0.01], [16, 0.03], [44, 0.17], [100, 0.2], [176, 0.19], [189, 0.13], [199, 0.02]] }),
  lane({ id: 'tube', name: '튜브 썰매길', cx: (u) => 97 + 6 * Math.sin(u / 17) * smooth(22, 50, u) * smooth(190, 164, u), hw: 4.6, peak: 52, start: 188, fin: 13, knots: [[0, 0.01], [14, 0.03], [40, 0.16], [100, 0.18], [174, 0.18], [187, 0.12], [197, 0.02]] }),
  lane({ id: 'bob', name: '얼음 썰매길', cx: () => 146, hw: 26, peak: 48, knots: [[0, 0.01], [10, 0.03], [36, 0.15], [120, 0.17], [214, 0.17], [228, 0.06], [240, 0.03]] }),
];
export const laneOf = Object.fromEntries(LANES.map((l) => [l.id, l]));
const EDGE_W = 46; // 산 양옆이 바다까지 내려가는 너비

// 다지지 않은 눈의 결 (숲 쪽만)
const lump = (x, u) => 0.42 * Math.sin(x * 0.31 + u * 0.13) * Math.sin(u * 0.27 - x * 0.09) + 0.25 * Math.sin(x * 0.71 + 1.3) * Math.sin(u * 0.63);

// ---------- 놀이터 점프대, 썰매장 물결, 튜브 길 비탈 ----------
// 점프대: lip에서 뛰어 table만큼 평평한 위를 지나 land만큼 이어진 내리막에 내려선다 (u는 산 위쪽이 크다)
export const KICKERS = [
  { u: 196, w: 3.6, run: 7, h: 1.25, table: 5, land: 13, name: '작은 점프대' },
  { u: 142, w: 4, run: 8, h: 1.75, table: 7, land: 16, name: '가운데 점프대' },
  { u: 76, w: 4.4, run: 9.5, h: 2.3, table: 9, land: 19, name: '큰 점프대' },
];
// 레일과 상자: 위에서 아래로 미끄러져 건넌다
export const RAILS = [
  { x: -31.6, u: 172, len: 7, h: 0.42, w: 0.62, kind: 'box', col: '#EF6461' }, { x: -20.4, u: 172, len: 8, h: 0.5, w: 0.3, kind: 'rail', col: '#F6C945' },
  { x: -31.8, u: 112, len: 8, h: 0.5, w: 0.3, kind: 'rail', col: '#5DA9E9' }, { x: -20.2, u: 112, len: 8, h: 0.46, w: 0.62, kind: 'box', col: '#7CC46F' },
];
function kicker(x, u) {
  const cx = -26;
  for (const k of KICKERS) {
    const d = k.u - u; // 도약하는 끝을 지난 거리 (위쪽이 음수)
    if (d < -k.run || d > k.table + k.land) continue;
    const e = 1 - smooth(k.w - 0.25, k.w + 1.5, Math.abs(x - cx)); // 옆 비탈
    if (e <= 0) return 0;
    let y;
    if (d <= 0) { const t = 1 + d / k.run; y = k.h * Math.pow(t, 1.75); } else if (d < k.table) y = k.h * 0.72; else { const t = (d - k.table) / k.land; y = k.h * 0.72 * (1 - t * t * (3 - 2 * t)); }
    return y * e;
  }
  return 0;
}
export const SLED_WAVES = [[148, 0.55, 5], [137, 0.6, 5], [104, 0.75, 6], [72, 0.6, 5], [61, 0.65, 5]]; // [자리, 높이, 반너비]
export const EASY_WAVES = [[168, 0.35, 6], [96, 0.4, 7]], STEEP_WAVES = [[212, 0.9, 8], [122, 1.1, 9]];
const waves = (L, u) => { let y = 0; for (const [c, h, w] of L) { const d = Math.abs(u - c); if (d < w) y += h * 0.5 * (1 + Math.cos((d / w) * Math.PI)); } return y; };
function feature(id, x, u, q) { // q: 가운데 줄에서 옆으로 잰 거리
  if (id === 'park') return kicker(x, u);
  if (id === 'sled') return waves(SLED_WAVES, u);
  if (id === 'easy') return waves(EASY_WAVES, u);
  if (id === 'steep') return waves(STEEP_WAVES, u) * smooth(9.5, 6, Math.abs(q));
  if (id === 'tube') return 0.062 * q * q * smooth(16, 40, u) * smooth(188, 172, u);
  return 0;
}
// 하프파이프: 갑판 높이에서 아래로 판 홈. 옆모습은 pipeY(가운데에서 잰 면 길이)
export const PIPE = { cx: -153, u1: 184, u0: 58, flat: 2.6, R: 4.2, slope: 0.28 };
PIPE.arc = PIPE.R * 1.36; PIPE.L = PIPE.flat + PIPE.arc; // 바닥 가운데에서 벽 끝까지 면을 따라 잰 길이
PIPE.half = PIPE.flat + PIPE.R * Math.sin(1.36); PIPE.deep = PIPE.R * (1 - Math.cos(1.36));
// 면을 따라 a만큼 간 곳: 옆 자리 x, 바닥에서 높이 y, 벽의 기울기 각 t
export function pipeAt(a) { const s = Math.sign(a), b = Math.abs(a); if (b <= PIPE.flat) return { x: a, y: 0, t: 0 }; const t = Math.min((b - PIPE.flat) / PIPE.R, 1.36); return { x: s * (PIPE.flat + PIPE.R * Math.sin(t)), y: PIPE.R * (1 - Math.cos(t)), t: s * t }; }
export const pipeDeck = (u) => laneOf.pipe.h(u) + 0.1; // 갑판(벽 끝) 높이
export const pipeFloor = (u) => pipeDeck(u) - PIPE.deep;

// ---------- 산 높이 ----------
const F = { i: 0, q: 0, on: 0 };
export function hgt(x, u, raw = false) {
  const n = LANES.length;
  let y, k = -1, a = 0, b = 0;
  // 어느 슬로프 위이거나 두 슬로프 사이인지 찾는다
  let pc = LANES[0].cx(u);
  if (x < pc - LANES[0].hw) { y = LANES[0].h(u); y = -3 + (y + 3) * smooth(LANES[0].hw + EDGE_W, LANES[0].hw, pc - x); F.i = -1; F.on = 0; if (u > 0) y += lump(x, u); } else {
    let done = false;
    for (let i = 0; i < n && !done; i++) {
      const L = LANES[i], c = i ? L.cx(u) : pc;
      if (x <= c + L.hw) { // 이 슬로프 위 (왼쪽 사이는 앞에서 걸렀다)
        if (x >= c - L.hw) { F.i = i; F.q = x - c; F.on = 1; y = L.h(u) + (raw ? 0 : feature(L.id, x, u, x - c)); done = true; break; }
        const P = LANES[i - 1]; a = pc + P.hw; b = c - L.hw;
        const t = clamp((x - a) / (b - a), 0, 1), s = t * t * (3 - 2 * t), w = Math.sin(t * Math.PI);
        let ha = P.h(u), hb = L.h(u);
        if (!raw && P.id === 'tube') ha += feature('tube', x, u, P.hw); if (!raw && L.id === 'tube') hb += feature('tube', x, u, L.hw);
        y = ha + (hb - ha) * s + (u > 4 ? w * (Math.min(1.5, (b - a) * 0.07) + lump(x, u)) * smooth(4, 24, u) : 0);
        F.i = -1; F.on = 0; k = i; done = true; break;
      }
      pc = c;
    }
    if (!done) { const L = LANES[n - 1], c = L.cx(u); y = L.h(u); y = -3 + (y + 3) * smooth(L.hw + EDGE_W, L.hw, x - c); F.i = -1; F.on = 0; if (u > 0) y += lump(x, u); }
  }
  void k;
  if (u > TOP_U) y = -3 + (y + 3) * smooth(END_U, TOP_U, u);
  if (u < 0) y -= 3 * smooth(0, -9, u) * smooth(41, 47, Math.abs(x)); // 산 밑 양쪽 끝은 바닷가
  return y;
}
// 기울기 [x쪽, u쪽]
export function grad(x, u, e = 0.22) { return [(hgt(x + e, u) - hgt(x - e, u)) / (2 * e), (hgt(x, u + e) - hgt(x, u - e)) / (2 * e)]; }

// ---------- 스키점프대 ----------
// 땅(js 위의 jump)은 내려서는 언덕이고, 도움닫기 길은 따로 세운 구조물이다. 길이는 도약대 끝에서 비탈을 따라 잰다
export const JUMP = { cx: -186, lip: 118, rise: 2.3, table: 5, bend: 17, steep: 0.66, topU: 157, K: 45 };
const jumpRise = (() => { const h = new Float32Array(241); let y = JUMP.rise; for (let i = 0; i <= 240; i++) { h[i] = y; const d = i * 0.25; const s = d < JUMP.table ? 0.17 : 0.17 + (JUMP.steep - 0.17) * smooth(JUMP.table, JUMP.table + JUMP.bend, d); y += s * 0.25; } return h; })();
export const jumpIn = (u) => { const f = clamp((u - JUMP.lip) / 0.25, 0, 239.99), i = Math.floor(f), t = f - i; return laneOf.jump.h(JUMP.lip) + jumpRise[i] * (1 - t) + jumpRise[i + 1] * t; }; // 도움닫기 길 높이
const hillLen = (() => { const a = []; let s = 0, py = laneOf.jump.h(JUMP.lip); for (let i = 0; i <= 230; i++) { const u = JUMP.lip - i * 0.5, y = laneOf.jump.h(u); if (i) s += Math.hypot(0.5, y - py); py = y; a.push(s); } return a; })();
export const jumpDist = (u) => { const f = clamp((JUMP.lip - u) / 0.5, 0, 229.99), i = Math.floor(f); return hillLen[i] + (hillLen[i + 1] - hillLen[i]) * (f - i); };

// ---------- 얼음 썰매길 (봅슬레이, 루지, 스켈레톤) ----------
// 굽이마다 [도는 각(도), 반지름]. 곧은 길을 사이에 두고 이어 붙인다. 가운데 줄을 0.5m마다 점으로 적어 둔다
export const BOB = (() => {
  const R0 = 1.45, pts = [], seg = [['s', 26], ['a', 54, 19], ['s', 12], ['a', -112, 15], ['s', 16], ['a', 120, 14], ['s', 14], ['a', -122, 13.5], ['s', 17], ['a', 116, 15], ['s', 12], ['a', -56, 18], ['s', 34]];
  let x = 146, u = 226, th = 0; const d = 0.5; // th: 산 아래로 곧게가 0, +면 동쪽(+x)
  const K = [];
  for (const g of seg) { const L = g[0] === 's' ? g[1] : (Math.abs(g[1]) * Math.PI / 180) * g[2], k = g[0] === 's' ? 0 : (Math.sign(g[1]) / g[2]); for (let s = 0; s < L; s += d) K.push(k); }
  // 굽이에 들고 날 때 천천히 휘게 고른다
  const S = K.map((_, i) => { let a = 0, n = 0; for (let j = -9; j <= 9; j++) { const q = K[clamp(i + j, 0, K.length - 1)], w = 10 - Math.abs(j); a += q * w; n += w; } return a / n; });
  const xs = [], us = [];
  for (let i = 0; i < S.length; i++) { pts.push({ x, u, th, k: S[i] }); xs.push(x); us.push(u); th += S[i] * d; x += Math.sin(th) * d; u -= Math.cos(th) * d; }
  const mid = (Math.max(...xs) + Math.min(...xs)) / 2; // 길을 가운데로 옮기고, 길이를 산 밑에 맞춘다
  const uEnd = us[us.length - 1], q = (226 - 14) / (226 - uEnd);
  for (const p of pts) { p.x += 146 - mid; p.u = 226 - (226 - p.u) * q; p.y = laneOf.bob.h(p.u) + 0.75; }
  // 줄인 만큼 길이와 굽이를 다시 잰다
  let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.u - pts[i - 1].u, p.y - pts[i - 1].y); p.s = s; });
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = b.s - a.s || 1; p2(pts[i], a, b, L); }
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)]; pts[i].kk = Math.atan2(Math.sin(b.th - a.th), Math.cos(b.th - a.th)) / (b.s - a.s || 1); }
  for (const p of pts) p.k = p.kk;
  return { pts, q, len: s, R: R0, push: 20, fin: s - 24, curves: seg.filter((g) => g[0] === 'a').length };
  function p2(p, a, b, L) { p.th = Math.atan2(b.x - a.x, a.u - b.u); p.m = (a.y - b.y) / L; } // m: 내려가는 기울기
})();
export function bobAt(s) {
  const P = BOB.pts, f = clamp(s, 0, BOB.len - 0.01); let a = Math.min(P.length - 2, Math.floor((f / BOB.len) * (P.length - 1)));
  while (a > 0 && P[a].s > f) a--; while (a < P.length - 2 && P[a + 1].s <= f) a++;
  const p = P[a], q = P[a + 1], t = clamp((f - p.s) / (q.s - p.s || 1), 0, 1), l = (m, n) => m + (n - m) * t;
  return { x: l(p.x, q.x), u: l(p.u, q.u), y: l(p.y, q.y), th: p.th + Math.atan2(Math.sin(q.th - p.th), Math.cos(q.th - p.th)) * t, k: l(p.k, q.k), m: l(p.m, q.m) };
}

// ---------- 회전 경기 깃발 ----------
export const GATE_W = 2.5; // 깃발 사이 반너비
export const GATES = (() => { const L = laneOf.mid, out = []; for (let i = 0, u = 252; u > 34; i++, u -= i < 5 ? 12.5 : i % 7 === 0 ? 9.5 : 13) out.push({ u, x: L.cx(u) + (i % 2 ? 1 : -1) * (3.4 + ((i * 37) % 10) * 0.18), red: i % 2 === 0 }); return out; })();
export const DOWN_GATES = [268, 226, 184, 146, 104, 62].map((u, i) => ({ u, x: laneOf.steep.cx(u) + (i % 2 ? 1.6 : -1.6), red: i % 2 === 0, wide: 4.2 }));
export const GATE_PEN = 2; // 놓친 깃발마다 더하는 시간(초)
// ---------- 썰매장 얼음판과 눈더미, 튜브 길과 토끼 슬로프의 눈꽃 ----------
export const ICE = [[-5, 160, 5], [4, 126, 6], [-2, 90, 6], [6.5, 84, 5], [-6.5, 52, 5]]; // [가운데에서 옆으로, u, 길이]
export const PILES = [[2.5, 158], [-5.5, 124], [7, 116], [1.2, 112], [-7, 88], [3, 64], [-1.5, 54], [6, 44]];
export const FLAKES = {
  tube: Array.from({ length: 24 }, (_, i) => { const u = 172 - i * 6.2; return { u, q: [0, 2, 3.4, 2, 0, -2, -3.4, -2][i % 8] }; }),
  easy: Array.from({ length: 20 }, (_, i) => { const u = 212 - i * 9.6; return { u, q: 6.5 * Math.sin(i * 0.9) }; }),
};

// ---------- 탈것 ----------
// turn: 도는 빠르기, grip: 눈을 무는 힘(m/s²), cd·tuck: 바람 저항, mu: 눈과 스치는 힘, brake: 멈추는 힘
export const GEAR = {
  sled: { icon: '🛷', name: '눈썰매', about: '앉아서 몸을 기울여 도는 썰매. 발로 눈을 눌러 멈춰요.', turn: 1.15, grip: 7.5, lag: 5, cd: 0.0068, tuck: 0.0052, mu: 0.035, brake: 3.6, buy: 40 },
  tube: { icon: '🛟', name: '튜브', about: '둥근 튜브에 폭 누워 빙글빙글 돌며 내려가요.', turn: 0, grip: 0, lag: 5, cd: 0.0075, tuck: 0.0075, mu: 0.03, brake: 0, buy: 40 },
  ski: { icon: '⛷️', name: '스키', about: '두 발에 하나씩. 날을 세워 휙휙 돌고 몸을 낮추면 빨라져요.', turn: 2.3, grip: 15, lag: 9, cd: 0.0094, tuck: 0.0044, mu: 0.03, brake: 6, buy: 90 },
  board: { icon: '🏂', name: '스노보드', about: '두 발을 판 하나에 묶고 옆으로 서서 타요. 공중 묘기를 부리기 좋아요.', turn: 2.0, grip: 13.5, lag: 7, cd: 0.0098, tuck: 0.0052, mu: 0.032, brake: 6.5, buy: 110 },
  bob: { icon: '🚀', name: '봅슬레이', about: '달려가며 밀고 올라타는 큰 썰매. 무거워서 흔들려도 쉽게 느려지지 않아요.', buy: 130 },
  luge: { icon: '🦶', name: '루지', about: '발을 앞으로 뻗고 하늘을 보며 누워서 타요. 손으로 얼음을 밀어 출발해요.' },
  skel: { icon: '🪖', name: '스켈레톤', about: '달려가다 엎드려 머리를 앞으로 두고 타요. 얼음이 코앞으로 지나가요.' },
};
export const GEAR_IDS = Object.keys(GEAR), BUY_IDS = GEAR_IDS.filter((id) => GEAR[id].buy);
// 색 [이름, 바탕, 무늬]
export const COLORS = [['빨강', '#E5484D', '#FFF3E0'], ['주황', '#F28C38', '#FFF1C9'], ['노랑', '#F6C945', '#C4562E'], ['초록', '#43A35A', '#F4F7C5'], ['하늘', '#4FB3DE', '#FFFFFF'], ['남색', '#3A4FA0', '#F6D55C'], ['보라', '#8E63C7', '#F7D9FF'], ['분홍', '#F08BB0', '#FFFFFF']];
export const PATTERNS = [['민무늬', 'plain'], ['줄무늬', 'stripe'], ['눈꽃', 'flake'], ['번개', 'bolt'], ['별', 'star'], ['산', 'peak']];

// ---------- 종목 ----------
// by: 'time'이면 빠를수록, 'score'이면 높을수록 좋다. val은 서버에 적는 수 (시간은 1000분의 1초, 점수는 열 배)
export const EVENTS = {
  sled: { icon: '🛷', name: '눈썰매 경주', lane: 'sled', gears: ['sled'], by: 'time', sub: '숲 친구 셋과 나란히 미끄러져 내려가요', zone: 'sled' },
  tube: { icon: '🛟', name: '튜브 눈꽃 모으기', lane: 'tube', gears: ['tube'], by: 'score', sub: '구불구불한 길에서 빙글빙글 돌며 눈꽃을 모아요', zone: 'sled' },
  bob: { icon: '🧊', name: '얼음 썰매길', gears: ['bob', 'luge', 'skel'], by: 'time', sub: '봅슬레이, 루지, 스켈레톤으로 얼음길을 달려요', zone: 'sled' },
  free: { icon: '🏔️', name: '자유롭게 타기', lane: 'easy', gears: ['ski', 'board', 'sled'], by: null, sub: '토끼, 사슴, 독수리 슬로프를 마음대로 내려가요', zone: 'ski' },
  slalom: { icon: '🚩', name: '깃발 회전', lane: 'mid', gears: ['ski', 'board'], by: 'time', sub: '빨강과 파랑 깃발 사이를 번갈아 지나가요', zone: 'ski' },
  down: { icon: '⚡', name: '독수리 활강', lane: 'steep', gears: ['ski', 'board'], by: 'time', sub: '가장 가파른 슬로프를 가장 빠르게 내려가요', zone: 'ski' },
  park: { icon: '🤸', name: '점프 놀이터', lane: 'park', gears: ['board', 'ski'], by: 'score', sub: '점프대에서 돌고 뒤집고, 레일을 미끄러져요', zone: 'ski' },
  pipe: { icon: '🌙', name: '하프파이프', gears: ['board', 'ski'], by: 'score', sub: '반달 모양 눈길 양쪽 벽을 오가며 날아올라요', zone: 'ski' },
  jump: { icon: '🦅', name: '스키점프', gears: ['ski'], by: 'score', sub: '도약대에서 뛰어 새처럼 멀리 날아요', zone: 'ski' },
};
export const EVENT_IDS = Object.keys(EVENTS);
export const SLOPES = ['easy', 'mid', 'steep'];
export const showVal = (ev, val) => (EVENTS[ev].by === 'time' ? `${(val / 1000).toFixed(2)}초` : `${(val / 10).toFixed(1)}점`);
// ---------- 배지 ----------
export const BADGES = {
  all: { icon: '❄️', name: '겨울 운동회', how: '아홉 종목을 모두 한 번씩 해 보기' }, sled: { icon: '🛷', name: '썰매왕', how: '눈썰매 경주에서 숲 친구 셋을 모두 앞지르기' },
  flake: { icon: '🌨️', name: '눈꽃 부자', how: '튜브 눈꽃 모으기에서 90점 받기' }, gates: { icon: '🚩', name: '깃발 사이로', how: '깃발 회전에서 깃발을 하나도 놓치지 않기' },
  fast: { icon: '💨', name: '바람처럼', how: '활강이나 자유롭게 타기에서 시속 80킬로미터로 달리기' }, spin: { icon: '🌀', name: '한 바퀴 반', how: '공중에서 540도를 돌고 바로 서기' },
  flip: { icon: '🤸', name: '공중제비', how: '한 바퀴 뒤집고 바로 서기' }, bird: { icon: '🦅', name: '새처럼 날기', how: '스키점프에서 50미터 넘게 날기' }, ice: { icon: '🧊', name: '얼음길 셋', how: '봅슬레이, 루지, 스켈레톤을 모두 끝까지 타기' },
};
export const BADGE_IDS = Object.keys(BADGES);
export { F as LAST };
