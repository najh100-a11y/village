// 진숲 어린이 마을 — 파도 위 보드의 움직임 셈 (2026-12-27). 그림과 화면은 js/surf.js, 파도 모양은 js/surf-data.js
// 진짜 파도타기처럼 셈한다(놀이라서 조금 쉽게): 파도는 물가로 C만큼 오고, 보드는 기울어진 앞면을 미끄러져 내려가며 빨라진다.
// 물가 쪽으로 너무 가면 파도를 앞질러 평평한 물에서 느려지고, 너무 위로 오르면 물마루를 넘는다. 그래서 비스듬히 달려야 파도에 머문다.
// th: 보드가 보는 쪽. 0이면 물가, π/2면 파도를 따라 옆으로(dir 쪽), 그보다 크면 바다 쪽(위로 오르기), 0보다 작으면 부서지는 쪽으로 되돌기.
import { WAVE, BOARDS, TRICKS, crestD, brokeAt, ampOf, waveCtl, faceTable, faceAt } from './surf-data.js';

const C = WAVE.C, G = 9.8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 파도 w의 옆 자리 x, 물마루에서 s만큼 내려온 곳의 모습
export function look(w, x, s, t) {
  const d = crestD(w, t), b = brokeAt(w, x, t), c = waveCtl(b, w.B), tab = faceTable(c), A = ampOf(w, x, d), q = s / w.h;
  if (q < tab[tab.length - 1][0]) { // 물마루 뒤쪽 등
    const u = clamp(1 - (c.K[0] - q) / (c.K[0] + c.Lb), 0, 1);
    return { d, b, c, tab, A, y: c.K[1] * A * u * u * (3 - 2 * u), m: 0, over: true, top: tab[tab.length - 1][0] };
  }
  const f = faceAt(tab, q);
  return { d, b, c, tab, A, y: f.y * A, m: Math.min(2.4, (f.m * A) / w.h), over: false, top: tab[tab.length - 1][0] };
}
export function newRide(w, { board = 'sponge', easy = true, dir = 1, x, s, v }) {
  return { w, board, easy, dir, x, s, v, th: 0, t: 0, y: 0, m: 0, b: -1, yN: 0, tricks: [], cool: {}, hist: [], tube: 0, tubeRun: 0, inTube: false, foamT: 0, slowT: 0, upT: 0, far: 0, vmax: 0, om: 0, end: null, ev: [] };
}
const say = (R, k, o = {}) => R.ev.push({ k, ...o });
function trick(R, id, cool) { if (R.t < (R.cool[id] || 0)) return; R.cool[id] = R.t + cool; R.tricks.push(id); say(R, 'trick', { id }); }
// inp: { steer: -1(내려가기)~1(올라가기), crouch }
export function rideStep(R, inp, dt, t) {
  if (R.end) return;
  const w = R.w, h = w.h, B = BOARDS[R.board], L = look(w, R.x, R.s, t), { b, c } = L, crouch = !!inp.crouch;
  let steer = clamp(inp.steer || 0, -1, 1);
  R.t += dt; R.b = b; R.m = L.m; R.A = L.A;
  const calm = Math.abs(steer) < 0.15, cos = Math.cos(R.th), sin = Math.sin(R.th);
  // ---------- 돌기 ----------
  const th0 = R.th;
  if (!calm) R.th += steer * (1.7 + 1.5 * B.turn) * clamp(R.v / 5, 0.5, 1.15) * dt;
  // 손을 떼면 파도 중간쯤을 따라 비스듬히 달리게 돌아온다 (쉬운 서핑은 세게, 진짜 서핑은 약하게)
  const goal = (crouch ? 0.72 : 0.62) * h, tubeOk = w.B > 0.35;
  if (calm) {
    const want = clamp(C + (goal - R.s) * 1.3, 0.4, R.v), a = R.v > 0.5 ? Math.acos(clamp(want / R.v, -0.2, 1)) : 0;
    R.th += clamp(a - R.th, -1, 1) * (R.easy ? 2.6 : 0.9 + 0.8 * B.hold) * dt;
  }
  R.th = clamp(R.th, -2.2, 2.7);
  R.om = (R.th - th0) / Math.max(dt, 1e-3);
  // ---------- 빠르기 ----------
  const slope = (G * L.m) / (1 + L.m * L.m), pocket = Math.exp(-(((b + 0.35) / 0.85) ** 2));
  let acc = slope * cos + 2.1 * pocket - (0.055 - 0.012 * B.speed) * R.v * R.v - 0.25;
  if (!calm && R.th > -0.3 && L.m > 0.05) acc += Math.min(3, Math.abs(R.om)) * 0.5; // 위아래로 몸을 실어 오르내리면(펌핑) 빨라진다
  if (crouch && !tubeOk) acc += 0.7;
  // 부서지는 줄(포켓)과 발맞추기: 쉬운 서핑에서는 앞질러 가면 늦추고 뒤처지면 밀어 준다. 큰 파도에서 웅크리면 일부러 늦춰 통 속으로 들어간다
  const hold = crouch && tubeOk ? 0.38 + R.tubeRun * 0.13 : -0.62;
  if (R.easy && (calm || crouch) && R.th > 0) acc += clamp((b - hold) * (crouch ? 9 : 4), R.v > 4.35 ? -9 : 0, 6);
  else if (R.easy && R.th > 0.2) acc += clamp((b + 0.5) * 5, 0, 7) * (b > 1.3 ? 0.3 : 1);
  else if (crouch && tubeOk && b < hold && R.v > 4.6) acc -= 3;
  else if (!crouch && R.inTube) acc += 2.2;
  if (R.v > 8.2) acc -= (R.v - 8.2) * 3;
  R.v = clamp(R.v + acc * dt, 0, 11);
  // ---------- 자리 ----------
  const along = R.v * Math.sin(R.th), shore = R.v * Math.cos(R.th) + slope * Math.abs(sin) * 0.05 * (1.2 - B.hold);
  R.x += R.dir * along * dt; R.s += (shore - C) * dt; R.far += Math.abs(along) * dt;
  R.along = along; R.vmax = Math.max(R.vmax, R.v);
  const top = L.top * h;
  // ---------- 물마루 ----------
  if (R.s >= top + 0.1 * h || steer < 0.3) R.upT = 0;
  if (R.s < top + 0.1 * h) {
    R.upT += dt;
    if (b < -0.12) { // 아직 부서지지 않은 물마루: 넘어 나갈 수 있다
      const go = steer > 0.3 && R.t > 2 && R.upT > (R.easy ? 0.6 : 0.3); // 물마루에서 계속 위로 밀면 넘어 나간다
      if (go && R.s < top - 0.12 * h) { trick(R, 'kick', 9); R.end = 'kick'; }
      else if (!go) { R.s = Math.max(R.s, top + 0.04 * h); if (R.th > 0.75) R.th -= 3.2 * dt; }
    } else { // 부서지는 물마루에 부딪혔다
      R.s = top + 0.1 * h;
      if (!R.easy && R.v < 2.6) R.end = 'lip';
      else { if (R.th > 1.1 && R.v > 3.2) { R.th -= 7 * dt; } else if (R.th > 0.7) R.th -= 3.5 * dt; }
    }
  }
  if (R.s > 4.4 * h) R.s = 4.4 * h;
  // ---------- 통 ----------
  const under = tubeOk && b > 0.12 && b < c.open + 0.15 && R.s < c.T[0] * h && c.q > 0.25;
  if (under && !R.inTube) { R.inTube = true; R.tubeRun = 0; say(R, 'tubeIn'); }
  if (under) { R.tube += dt; R.tubeRun += dt; if (!R.easy && !crouch) R.end = 'lip'; }
  if (R.inTube && !under) { R.inTube = false; if (b < 0.2 && R.tubeRun > 0.35) { trick(R, 'tube', 1.5); say(R, 'tubeOut', { t: R.tubeRun }); } R.tubeRun = 0; }
  // ---------- 하얀 거품 ----------
  if (b > c.open + 0.1 && R.s < 2.5 * h) {
    if (tubeOk && R.tube > 0 && R.s < 1.1 * h && (crouch || !R.easy)) R.end = R.end || 'close';
    R.foamT += dt; R.inFoam = true;
    R.s = Math.max(R.s, Math.min(1.9 * h, R.s + 3 * dt)); R.v += (Math.max(C, R.v) - R.v) * dt * 2; // 거품이 뒤에서 민다
    if (R.foamT > (R.easy ? 4.5 : 1 + B.hold)) R.end = R.end || (R.easy ? 'foam' : 'white');
  } else { R.inFoam = false; R.foamT = Math.max(0, R.foamT - dt * 0.5); }
  R.slowT = R.v < 1.8 ? R.slowT + dt : 0;
  if (R.slowT > 0.9) R.end = R.end || 'sink';
  if (L.d < 14) R.end = R.end || 'beach';
  // ---------- 기술 알아채기 ----------
  const L2 = look(w, R.x, R.s, t);
  R.y = L2.y; R.m = L2.m; R.yN = L2.A > 0.05 ? L2.y / L2.A : 0;
  R.hist.push({ t: R.t, th: R.th, y: R.yN, b, v: R.v });
  while (R.hist.length && R.hist[0].t < R.t - 2.2) R.hist.shift();
  let lo = R.th, hi = R.th, hiY = 0, lowB = 0;
  for (const q of R.hist) { if (q.t > R.t - 1.2) { if (q.th < lo) lo = q.th; if (q.th > hi) { hi = q.th; } if (q.y > hiY) hiY = q.y; } if (q.th < -0.5) lowB = Math.min(lowB, q.b); }
  if (R.yN < 0.2 && R.v > 4.6 && lo < 0.35 && R.th - lo > 0.75 && R.t > 1) trick(R, 'bottom', 2.4);
  if (hiY > 0.58 && hi > 1.12 && hi - R.th > 1.0) { trick(R, 'top', 1.7); }
  if (lowB < -0.35 && R.th > 0.3) trick(R, 'cutback', 3);
}
// 점수 0.1~10: 탄 시간, 기술(같은 기술을 되풀이하면 점점 덜), 통 속 시간, 빠르기, 파도 크기
export function scoreOf(R) {
  const seen = {}; let tr = 0;
  for (const id of R.tricks) { const n = seen[id] || 0; tr += TRICKS[id].pt * Math.pow(0.62, n); seen[id] = n + 1; }
  const kinds = Object.keys(seen).length, time = 2.3 * (1 - Math.exp(-R.t / 7)), tube = Math.min(2.6, R.tube * 0.9), fast = clamp((R.vmax - 5.5) / 4, 0, 1) * 0.7;
  const raw = (time + tr + tube + fast + (kinds >= 3 ? 0.6 : 0)) * R.w.size.k, wiped = ['lip', 'close', 'white'].includes(R.end) ? 0.85 : 1;
  return Math.round(clamp(10 * (1 - Math.exp(-(raw * wiped) / 6.2)) * 1.12, 0.1, 10) * 10) / 10;
}
// ---------- 젓기 ----------
// 파도를 잡는 자리와 때: 피크에서 dir 쪽으로 3만큼 옆, 그 자리가 부서지기 0.9초 전. 그때까지 PADDLE초 동안 젓는다
export const PADDLE = 3.8, CATCH_S = 0.95;
export function takeoff(w, dir) {
  const x = w.xp + dir * 3, tc = w.tb + 3 / WAVE.VP - 0.9;
  return { x, tc, d: crestD(w, tc) - CATCH_S * w.h, at: (t) => crestD(w, tc) - CATCH_S * w.h + 1.5 * Math.max(0, tc - t) };
}
export const pull = (board, easy) => (easy ? 0.17 : 0.14) + 0.08 * BOARDS[board].paddle; // 한 번 저을 때 차는 힘
export const NEED = 0.75, LEAK = 0.1; // 파도를 잡는 데 드는 힘, 1초에 새는 힘
