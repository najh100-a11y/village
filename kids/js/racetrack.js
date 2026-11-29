// 진숲 어린이 마을 — 레이싱 섬 경주로 모양 (섬 기준 좌표만 다룬다. 마을 좌표로 바꾸기와 짓기는 js/raceisle.js)
// 섬 기준 좌표: a는 출발선에서 달리는 쪽(다리에서 들어와 경주로를 보고 서면 오른쪽 +), b는 다리 반대쪽(+).
// 경주로는 곧은 길과 둥근 길(반지름이 정해진 활)을 이어 붙인 한 바퀴 약 220.6이다 (먼저 경주로 99.7의 두 배가 넘는다).
// 다리 쪽 곧은 길에서 출발해 크게 왼쪽으로 돌고, 오른쪽 벽을 따라 올라가며 S자(오른쪽·왼쪽)를 지나고,
// 위쪽에서 섬 가운데로 깊이 파고드는 U자 머리핀(오른쪽으로 반 바퀴)을 돈 뒤, 왼쪽 긴 곧은 길을 내려와 출발선으로 돌아온다.
// 길 너비는 6.8(반너비 HW 3.4), 길 밖 흙길까지 합쳐 가운데 줄에서 BAR 5.4에 벽이 있다. 서로 다른 구간의 가운데 줄은 14 넘게 떨어져 벽끼리 겹치지 않는다.
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
export const TRACK = { HW: 3.4, BAR: 5.4, LAPS: 3, P: 0 };

// 출발선 자리와 구간들: ['S', 길이] 곧은 길, ['L', 반지름, 도] 왼쪽으로 도는 길, ['R', 반지름, 도] 오른쪽으로 도는 길
// 길이가 null인 곧은 길 둘은 한 바퀴가 출발선에서 꼭 닫히도록 계산한다 (서쪽 곧은 길과 출발선으로 들어오는 곧은 길)
const START = { a: 0, b: -19 };
const PLAN = [
  ['S', 10], ['L', 12, 90], ['S', 3], ['R', 8, 45], ['L', 8, 45], ['S', 6], ['L', 11, 90], ['S', 2],
  ['L', 7.5, 90], ['S', 14], ['R', 7.5, 180], ['S', 14], ['L', 7.5, 90], ['S', 2], ['L', 11, 90],
  ['S', null], ['L', 12, 90], ['S', null],
];

// 구간을 차례로 이어 놓는다. 곧은 길 길이를 주면 끝 자리와 방향을 돌려준다
function lay(plan) {
  let a = START.a, b = START.b, hd = 0, s = 0;
  const segs = [];
  for (const [k, x, deg] of plan) {
    if (k === 'S') {
      const len = x;
      segs.push({ k, len, s0: s, a0: a, b0: b, h0: hd, sg: 0, R: 0 });
      a += Math.cos(hd) * len; b += Math.sin(hd) * len; s += len;
    } else {
      const R = x, ph = deg * D2R, sg = k === 'L' ? 1 : -1;
      const ca = a - sg * R * Math.sin(hd), cb = b + sg * R * Math.cos(hd);
      segs.push({ k, len: R * ph, s0: s, a0: a, b0: b, h0: hd, sg, R, ph, ca, cb });
      hd += sg * ph;
      a = ca + sg * R * Math.sin(hd); b = cb - sg * R * Math.cos(hd); s += R * ph;
    }
  }
  return { segs, a, b, hd, s };
}
// 비어 있는 곧은 길 둘 (서쪽은 -b로, 마지막은 +a로 간다): 둘 다 0일 때 끝 자리가 (ea, eb)면 마지막은 -ea, 서쪽은 eb - START.b만큼
const SEGS = (() => {
  const free = PLAN.map((p, i) => (p[1] === null ? i : -1)).filter((i) => i >= 0);
  const zero = lay(PLAN.map((p) => (p[1] === null ? ['S', 0] : p)));
  const west = zero.b - START.b, last = START.a - zero.a;
  const plan = PLAN.map((p, i) => (i === free[0] ? ['S', west] : i === free[1] ? ['S', last] : p));
  return lay(plan).segs;
})();
TRACK.P = SEGS.reduce((t, g) => t + g.len, 0);
export const TRACK_SEGS = SEGS;

function segAt(s) {
  let lo = 0, hi = SEGS.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SEGS[m].s0 <= s) lo = m; else hi = m - 1; }
  return SEGS[lo];
}
// 가운데 줄 s(0~P, 넘어도 돈다), 옆 c(달리는 쪽에서 오른쪽 +)의 섬 기준 자리와 앞 방향(ta, tb), 그 자리 굽은 정도(k: 왼쪽으로 굽으면 +, 1/반지름)
export function trackLocal(s, c = 0) {
  const P = TRACK.P;
  s = ((s % P) + P) % P;
  const g = segAt(s), d = s - g.s0;
  let a, b, hd;
  if (g.k === 'S') { hd = g.h0; a = g.a0 + Math.cos(hd) * d; b = g.b0 + Math.sin(hd) * d; }
  else { hd = g.h0 + g.sg * (d / g.R); a = g.ca + g.sg * g.R * Math.sin(hd); b = g.cb - g.sg * g.R * Math.cos(hd); }
  const ta = Math.cos(hd), tb = Math.sin(hd);
  return { a: a + c * tb, b: b - c * ta, ta, tb, k: g.sg / (g.R || Infinity) };
}
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
// 섬 기준 자리 → 가장 가까운 가운데 줄 s와 옆 c, 가운데 줄까지 거리 d
// (벽 안쪽이면 늘 제 구간을 찾는다: 서로 다른 구간은 14 넘게 떨어져 있고 벽은 가운데 줄에서 5.4)
export function trackProject(a, b) {
  let best = null;
  for (const g of SEGS) {
    let s, c, d;
    if (g.k === 'S') {
      const ta = Math.cos(g.h0), tb = Math.sin(g.h0), da = a - g.a0, db = b - g.b0;
      const u = Math.max(0, Math.min(g.len, da * ta + db * tb));
      const pa = g.a0 + ta * u, pb = g.b0 + tb * u;
      d = Math.hypot(a - pa, b - pb);
      s = g.s0 + u; c = da * tb - db * ta;
    } else {
      const va = a - g.ca, vb = b - g.cb, r = Math.hypot(va, vb) || 1e-6;
      // 활 위 방향: 왼쪽으로 도는 길은 (sin h, -cos h), 오른쪽으로 도는 길은 그 반대 쪽이 가운데에서 바깥이다
      const hd = g.sg > 0 ? Math.atan2(va, -vb) : Math.atan2(-va, vb);
      let f = wrap(g.sg * (hd - g.h0));
      if (f < 0 && f < -(TAU - g.ph) / 2) f += TAU;
      f = Math.max(0, Math.min(g.ph, f));
      const h2 = g.h0 + g.sg * f;
      const pa = g.ca + g.sg * g.R * Math.sin(h2), pb = g.cb - g.sg * g.R * Math.cos(h2);
      d = Math.hypot(a - pa, b - pb);
      s = g.s0 + f * g.R; c = g.sg * (r - g.R);
    }
    if (!best || d < best.d) best = { s, c, d };
  }
  if (best.s >= TRACK.P) best.s -= TRACK.P;
  return best;
}
// 출발 자리 넷: 출발선 뒤에 둘씩 엇갈려 선다 (s는 출발선에서 거꾸로 간 거리, 음수)
export const GRID = [{ s: -2.2, c: -1.5 }, { s: -4.2, c: 1.5 }, { s: -6.6, c: -1.5 }, { s: -8.6, c: 1.5 }];
// 둥근 길 구간 (연석, 타이어 벽): [s0, s1, 왼쪽으로 돌면 1 오른쪽이면 -1]
export const TRACK_BENDS = SEGS.filter((g) => g.k !== 'S').map((g) => [g.s0, g.s0 + g.len, g.sg]);
// 마당 물건 자리 (섬 기준). 다리는 b -44쯤에서 들어온다
export const BOOTH = { a: -5, b: -29.6 }; // 출발선 부스 ('race')
export const BOARD = { a: 5, b: -29.6 }; // 기록판 ('race_board')
export const RENT_AT = { a: -13, b: -30.2 }; // 빌리는 자전거 자리
export const GATE_B = -38.6; // 섬 들어오는 문
export const STAND = { a: 15.5, b: -29.8, hw: 6.4, hd: 1.9 }; // 관람석 (출발선 옆 마당, 경주로를 본다)
export const PODIUM = { a: -17.5, b: 1 }; // 시상대 (왼쪽 잔디밭)
export const PLAZA = [[-21, -25.4], [24, -25.4], [24.5, -33], [15, -39.2], [5, -41.8], [-5, -41.8], [-16, -38.6], [-21, -33]]; // 마당 돌바닥
