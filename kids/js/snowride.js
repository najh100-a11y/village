// 진숲 어린이 마을 — 눈과 얼음 위에서 미끄러지는 셈 (2026-12-28). 화면 없이 셈만 한다 (자리와 땅 모양은 js/snow-data.js)
// 슬로프(스키, 스노보드, 눈썰매, 튜브), 하프파이프, 스키점프, 얼음 썰매길 네 가지로 나뉜다.
// 비탈이 끌어내리는 힘, 눈과 스치는 힘, 바람 저항으로 빠르기를 셈하고, 날(에지)이 눈을 무는 힘만큼만 돌 수 있다. 땅이 발밑에서 꺼지면 날아오른다.
import { hgt, grad, laneOf, KICKERS, RAILS, ICE, PILES, FLAKES, GATES, DOWN_GATES, GATE_W, GATE_PEN, GEAR, PIPE, pipeAt, pipeDeck, JUMP, jumpIn, jumpDist, BOB, bobAt, smooth } from './snow-data.js';

export const G = 9.8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;
const near = (a, unit) => Math.round(a / unit) * unit;

// ---------- 슬로프 ----------
// th: 보는 쪽 (0이면 산 아래, +면 동쪽). 산 아래를 보고 서면 오른손이 서쪽(-x)이다
export function newSlope(o) {
  const L = laneOf[o.lane], u = o.u ?? L.start, x = o.x ?? L.cx(u);
  return { kind: 'slope', ev: o.ev, lane: o.lane, gear: o.gear, easy: !!o.easy, x, u, y: hgt(x, u), vx: 0, vu: 0, vy: 0, th: 0, om: 0, v: o.v || 0, t: 0, air: false, airT: 0, airMax: 0, y0: 0, spin: 0, flip: 0, spinV: 0, flipV: 0, face: 0, grab: 0, charge: 0, held: false, down: 0, safe: 0,
    slip: 0, tilt: 0, rail: null, k: 1, vmax: 0, far: 0, off: 0, done: false, ev_: [], pts: [], items: new Set(), gi: 0, miss: 0, rot: 0, rotV: 0, ice: 0, push: o.push || 0 };
}
export const gatesOf = (ev) => (ev === 'slalom' ? GATES : ev === 'down' ? DOWN_GATES : null);
const say = (R, k, o = {}) => R.ev_.push({ k, ...o });

export function slopeStep(R, inp, dt) {
  const P = GEAR[R.gear], L = laneOf[R.lane], tube = R.gear === 'tube', sled = R.gear === 'sled';
  R.t += dt;
  const btn = !!inp.btn, sx = clamp(inp.x || 0, -1, 1), sy = clamp(inp.y || 0, -1, 1);
  let v = Math.hypot(R.vx, R.vu);
  if (R.down > 0) { // 넘어져 구르는 동안
    R.down -= dt; const k = Math.exp(-dt * 1.5); R.vx *= k; R.vu *= k;
    if (R.down <= 0) { R.safe = 0.8; R.th = wrap(Math.atan2(R.vx, -R.vu)) * 0.3; R.face = 0; say(R, 'up'); if (Math.hypot(R.vx, R.vu) < 2) { R.vx = 0; R.vu = -2; } }
    move(R, dt, L, false); return R;
  }
  R.safe = Math.max(0, R.safe - dt);
  if (R.air) airStep(R, { sx, sy, btn }, dt, P); else if (R.rail) railStep(R, sx, dt);
  else {
    const [gx, gu] = grad(R.x, R.u), q = 1 + gx * gx + gu * gu;
    let ax = (-G * gx) / q * R.k, au = (-G * gu) / q * R.k;
    R.vx += ax * dt; R.vu += au * dt; v = Math.hypot(R.vx, R.vu);
    if (tube) { // 튜브: 돌리는 대로 빙글빙글, 옆으로는 조금만 밀린다
      R.vx += -sx * 5.2 * dt; if (btn && !R.held) { R.rotV += (R.rotV < 0 ? -1 : 1) * 5.5; say(R, 'whirl'); }
      R.rotV += (-sx * 1.6 - R.rotV * 0.55) * dt; R.rotV = clamp(R.rotV, -11, 11); R.rot += R.rotV * dt; R.th = Math.atan2(R.vx, -R.vu);
      if (inp.y < -0.3) { const b = 1.6 * dt; R.vx *= 1 - b / Math.max(v, 1); R.vu *= 1 - b / Math.max(v, 1); }
    } else {
      // 날을 세워 돈다: 빠를수록 크게 돈다. 무는 힘보다 급하게 틀면 옆으로 밀리며 눈을 뿌린다
      const lim = Math.min(P.turn, (P.grip * 1.3) / Math.max(v, 3));
      let want = -sx * lim;
      if (R.easy && Math.abs(sx) < 0.15) { const c = L.cx(R.u - 9), aim = clamp(Math.atan2(c - R.x, 14), -0.7, 0.7); want = clamp((aim - R.th) * 1.5, -lim * 0.6, lim * 0.6); } // 쉬운 타기: 손을 떼면 슬로프를 따라간다
      R.om += (want - R.om) * Math.min(1, dt * P.lag);
      R.th = clamp(R.th + R.om * dt, -1.62, 1.62);
      const va = Math.atan2(R.vx, -R.vu), sl = wrap(R.th - va), hold = (P.grip / Math.max(v, 1.5)) * dt, r = v > 0.4 ? clamp(sl, -hold, hold) : sl;
      const na = va + r; let nv = v * (1 - Math.abs(r) * 0.03);
      R.slip = wrap(R.th - na);
      nv -= Math.abs(Math.sin(R.slip)) * 0.42 * G * dt; // 옆으로 밀리면 느려진다
      if (sy < -0.2) nv -= P.brake * -sy * dt;
      if (nv < 0) nv = 0;
      R.vx = Math.sin(na) * nv; R.vu = -Math.cos(na) * nv;
      R.tilt += (clamp((R.om * v) / P.grip, -1, 1) - R.tilt) * Math.min(1, dt * 9);
    }
    // 스치는 힘과 바람
    v = Math.hypot(R.vx, R.vu);
    R.tuck = !tube && (sled ? btn || sy > 0.3 : sy > 0.3) && sy > -0.2;
    R.ice = Math.max(0, R.ice - dt);
    const cd = R.tuck ? P.tuck : P.cd, drag = (R.ice > 0 ? 0.004 : P.mu) * G + cd * v * v, nv = Math.max(0, v - drag * dt);
    if (v > 0.01) { R.vx *= nv / v; R.vu *= nv / v; }
    if (v < 4.6 && R.u > L.fin && sy > -0.2 && !tube) { const k = 2.6 * (1 - v / 4.6) * dt, h = clamp(R.th, -1.1, 1.1); R.vx += Math.sin(h) * k; R.vu -= Math.cos(h) * k; } // 느리면 폴이나 발로 눈을 밀어 나아간다
    // 무릎을 굽혔다 펴며 뛴다 (스키, 스노보드)
    if (!tube && !sled) { if (btn) R.charge = Math.min(1, R.charge + dt * 2.6); else if (R.held && R.charge > 0) { hop(R, 1.7 + 2.3 * R.charge); R.charge = 0; } else R.charge = 0; }
  }
  R.held = btn;
  v = Math.hypot(R.vx, R.vu); if (v > 27) { R.vx *= 27 / v; R.vu *= 27 / v; }
  move(R, dt, L, true);
  extras(R, L, dt);
  return R;
}
function hop(R, vy) { R.air = true; R.vy = Math.max(0, R.vy) + vy; R.y += 0.02; launch(R); say(R, 'hop', { p: vy }); }
function launch(R) { R.airT = 0; R.spin = 0; R.flip = 0; R.spinV = 0; R.flipV = 0; R.grab = 0; R.airMax = 0; R.y0 = R.y; R.x0 = R.x; R.u0 = R.u; }
// 자리를 옮기고 땅에 붙거나 떠오른다
function move(R, dt, L, live) {
  const ox = R.x, ou = R.u, oy = R.y;
  R.x += R.vx * dt; R.u += R.vu * dt;
  // 다진 눈 밖은 깊은 눈이라 느려지고, 더 나가면 그물에 닿는다
  if (!R.rail) {
    const c = L.cx(R.u), d = R.x - c, over = Math.abs(d) - (R.lane === 'tube' ? L.hw + 1.4 : L.hw), s = Math.sign(d); R.off = Math.max(0, over);
    if (over > 0 && !R.air) { const k = Math.exp(-dt * (0.7 + over * 0.5)); R.vx = R.vx * k - s * (2.4 + over * 3) * dt; R.vu *= Math.exp(-dt * 0.35); }
    const lim = L.hw + (R.lane === 'tube' ? 1.6 : 2.6);
    if (Math.abs(d) > lim) { R.x = c + s * lim; if (R.vx * s > 0) { if (Math.abs(R.vx) > 3 && live) say(R, 'net', { v: Math.abs(R.vx) }); R.vx *= -0.25; if (R.gear !== 'tube') R.th *= 0.4; R.vu *= 0.86; } }
  }
  R.far += Math.hypot(R.x - ox, R.u - ou);
  const y = hgt(R.x, R.u);
  if (R.rail) { R.y = hgt(R.x, R.u) + R.rail.h; return; }
  if (R.air) {
    R.vy -= G * dt; R.y += R.vy * dt; R.airT += dt; R.airMax = Math.max(R.airMax, R.y - y);
    if (R.y <= y) { const vt = (y - hgt(ox, ou)) / dt; land(R, y, vt, live); }
    return;
  }
  // 땅이 떨어지는 것보다 빨리 꺼지면 발이 뜬다 (점프대 끝, 물결 마루)
  const fall = oy + R.vy * dt - 0.5 * G * dt * dt, v = Math.hypot(R.vx, R.vu), vt = (y - oy) / dt;
  R.az = (R.az || 0) + ((vt - R.vy) / dt - (R.az || 0)) * Math.min(1, dt * 40);
  if (v > 3.5 && (fall > y + 0.035 || (R.az < -G * 1.06 && v > 6 && live && R.down <= 0))) { R.air = true; R.y = Math.max(y, fall); R.vy -= G * dt; R.az = 0; launch(R); say(R, 'air', { v }); return; }
  R.vy = vt; R.y = y;
}
function airStep(R, { sx, sy, btn }, dt, P) {
  void P;
  const free = R.gear === 'ski' || R.gear === 'board', left = timeLeft(R);
  if (R.gear === 'tube') { R.rot += R.rotV * dt; return; }
  if (!free) return;
  const go = R.airT + left > 0.55; // 폴짝 뛴 것으로는 돌지 않는다
  const zs = -sx * 7.2, zf = sy * 7.4;
  // 돌다가 손을 떼거나 내려앉을 때가 되면 몸을 펴서 가장 가까운 쪽으로 맞춘다
  const spinTo = near(R.spin, Math.PI), flipTo = near(R.flip, TAU), tidy = (R.easy ? 0.42 : 0.24);
  const aim = (to, now) => clamp((to - now) / Math.max(0.09, Math.min(left, 0.3)), -9.5, 9.5);
  if (go && Math.abs(sx) > 0.25 && left > tidy) R.spinV += (zs - R.spinV) * Math.min(1, dt * 9); else R.spinV += (aim(spinTo, R.spin) - R.spinV) * Math.min(1, dt * 14);
  if (go && R.airT + left > 0.85 && Math.abs(sy) > 0.45 && Math.abs(sy) > Math.abs(sx) && left > tidy) R.flipV += (zf - R.flipV) * Math.min(1, dt * 9); else R.flipV += ((left < tidy + 0.15 || Math.abs(wrap(R.flip)) < 1.1 || R.easy ? aim(R.easy && Math.abs(R.flip) > 1.6 && Math.abs(R.flip) < TAU ? Math.sign(R.flip) * TAU : flipTo, R.flip) : R.flipV) - R.flipV) * Math.min(1, dt * 12);
  R.spin += R.spinV * dt; R.flip += R.flipV * dt;
  if (btn && R.airT > 0.12 && left > 0.12) R.grab += dt;
  R.grabbing = btn && R.airT > 0.12;
}
// 땅에 닿기까지 남은 시간 (어림)
export function timeLeft(R) {
  let y = R.y, vy = R.vy, x = R.x, u = R.u;
  for (let t = 0; t < 3; t += 0.06) { if (y <= hgt(x, u)) return t; vy -= G * 0.06; y += vy * 0.06; x += R.vx * 0.06; u += R.vu * 0.06; }
  return 3;
}
function land(R, y, vt, live) {
  const hit = vt - R.vy; // 땅과 부딪는 빠르기 (비탈을 따라 내려서면 작다)
  R.air = false; R.y = y; R.grabbing = false;
  const es = Math.abs(R.spin - near(R.spin, Math.PI)), ef = Math.abs(R.flip - near(R.flip, TAU)), n = Math.round(Math.abs(R.spin) / Math.PI), f = Math.round(Math.abs(R.flip) / TAU);
  const ok = ef < (R.easy ? 1.25 : 0.6) && es < (R.easy ? 1.2 : 0.62) && hit < (R.easy ? 15 : 10.5);
  R.vy = vt;
  const T = { spin: n * 180, flip: f, back: R.flip < 0, grab: Math.round(R.grab * 10) / 10, air: Math.round(R.airT * 100) / 100, h: Math.round(R.airMax * 10) / 10, hit, d: Math.round(Math.hypot(R.x - R.x0, R.u - R.u0) * 10) / 10 };
  if (R.gear === 'sled' || R.gear === 'tube') { if (R.airT > 0.3) say(R, 'land', T); const k = clamp(1 - hit * 0.012, 0.8, 1); R.vx *= k; R.vu *= k; return; }
  if (!ok && live) { fall(R, 'land'); return; }
  if (n % 2) R.face = R.face ? 0 : Math.PI; // 반 바퀴면 뒤로 탄다
  R.spin = R.flip = 0;
  if (R.airT > 0.35) { R.pts.push(T); say(R, 'land', T); const k = clamp(1 - Math.max(0, hit - 4) * 0.02, 0.75, 1); R.vx *= k; R.vu *= k; }
}
export function fall(R, why) { if (R.safe > 0 || R.down > 0) return; R.down = R.easy ? 1.1 : 1.5; R.falls = (R.falls || 0) + 1; R.air = false; R.rail = null; R.spin = R.flip = 0; R.y = hgt(R.x, R.u); say(R, 'fall', { why }); }
// 레일: 위에 올라서면 가운데로 붙어 미끄러진다. 조종간을 옆으로 두면 옆으로 서서 탄다
function railStep(R, sx, dt) {
  const r = R.rail; R.x += (r.x - R.x) * Math.min(1, dt * 12); R.vx = 0; R.vu = -Math.max(5, Math.hypot(R.vx, R.vu)); R.th *= 1 - Math.min(1, dt * 8);
  R.railT += dt; R.board = (R.board || 0) + ((Math.abs(sx) > 0.3 ? Math.sign(-sx) * 1.5 : 0) - (R.board || 0)) * Math.min(1, dt * 9);
  if (Math.abs(R.board) > 1) R.railS += dt;
  if (R.u < r.u - r.len) { R.rail = null; R.pts.push({ rail: r.kind, t: R.railT, side: R.railS > 0.25 }); say(R, 'rail', { kind: r.kind, t: R.railT, side: R.railS > 0.25 }); R.board = 0; R.air = true; R.vy = (hgt(R.x, R.u - 0.2) - hgt(R.x, R.u + 0.2)) / 0.4 * -R.vu + 1.4; launch(R); }
}
// 종목마다 있는 것: 레일, 얼음판, 눈더미, 눈꽃, 깃발, 도착
function extras(R, L, dt) {
  const v = Math.hypot(R.vx, R.vu); R.v = Math.hypot(v, R.air ? R.vy : (R.vy || 0)); R.vmax = Math.max(R.vmax, v);
  if (R.lane === 'park' && !R.rail && R.down <= 0 && v > 3) for (const r of RAILS) {
    if (R.u < r.u && R.u > r.u - r.len * 0.6 && Math.abs(R.x - r.x) < (R.easy ? 1 : 0.62)) { const h = R.y - hgt(R.x, R.u); if (h > r.h - (R.easy ? 0.6 : 0.2) && (!R.air || R.vy < 1.5)) { R.rail = r; R.air = false; R.railT = 0; R.railS = 0; R.spin = R.flip = 0; say(R, 'railOn', { kind: r.kind }); break; } }
  }
  if (R.lane === 'sled' && !R.air) {
    const q = R.x - L.cx(R.u);
    for (const [a, u, l] of ICE) if (Math.abs(q - a) < 1.5 && Math.abs(R.u - u) < l / 2) { if (R.ice <= 0) say(R, 'ice'); R.ice = Math.max(R.ice, 0.5); const w = v || 1; R.vx += (R.vx / w) * 9 * dt; R.vu += (R.vu / w) * 9 * dt; }
    for (let i = 0; i < PILES.length; i++) { const [a, u] = PILES[i]; if (!R.items.has(i) && Math.abs(q - a) < 1.15 && Math.abs(R.u - u) < 1) { R.items.add(i); R.vx *= 0.55; R.vu *= 0.55; say(R, 'pile', { x: L.cx(u) + a, u }); } }
  }
  const fl = R.ev === 'tube' || (R.ev === 'free' && R.lane === 'easy') ? FLAKES[R.lane] : null;
  if (fl) fl.forEach((f, i) => { if (!R.items.has(i) && Math.abs(R.u - f.u) < 1 && Math.abs(R.x - L.cx(f.u) - f.q) < 1.35) { R.items.add(i); say(R, 'flake', { i }); } });
  const gs = gatesOf(R.ev);
  if (gs) while (R.gi < gs.length && R.u <= gs[R.gi].u) { const g = gs[R.gi], d = Math.abs(R.x - g.x), ok = d < (g.wide || GATE_W) + 0.25; if (!ok) R.miss++; say(R, ok ? 'gate' : 'miss', { i: R.gi, brush: ok && d > (g.wide || GATE_W) - 0.5 }); R.gi++; }
  if (!R.done && R.u <= L.fin) { R.done = true; R.time = R.t + R.miss * GATE_PEN; say(R, 'finish'); }
}
// 도착한 뒤에는 저절로 멈춘다
export function coast(R, dt) { const L = laneOf[R.lane], v = Math.hypot(R.vx, R.vu); R.t += dt; if (R.air) { move(R, dt, L, false); return v; } const nv = Math.max(0, v - (R.u < 5 ? 14 : 6.5) * dt), k = v > 0.01 ? nv / v : 0; R.vx *= k; R.vu *= k; if (R.gear !== 'tube') R.slip += ((v > 2 ? 1.1 : 0.2) - R.slip) * Math.min(1, dt * 4); R.om *= 0.9; R.tilt += ((v > 2 ? 0.7 : 0) - R.tilt) * Math.min(1, dt * 5); move(R, dt, L, false); R.v = nv; return nv; }

// ---------- 묘기 점수 ----------
export const spinName = (t) => [t.flip ? `${t.flip > 1 ? `${t.flip}번 ` : ''}${t.back ? '뒤로' : '앞으로'} 공중제비` : '', t.spin ? `${t.spin}도 돌기` : '', t.grab > 0.25 ? '잡기' : ''].filter(Boolean).join(' + ');
export const trickPts = (t) => (t.rail ? 5 + Math.min(4, t.t * 3) + (t.side ? 4 : 0) : Math.min(9, t.h * 1.6 + t.air * 2) + t.spin / 180 * 3.6 + t.flip * 11 + (t.grab > 0.25 ? 3 + Math.min(3, t.grab * 3) : 0));
export function parkScore(R) { // 100점 만점. 같은 묘기를 되풀이하면 절반만 친다
  const seen = {}; let s = 0; for (const t of R.pts) { const k = t.rail ? `r${t.rail}${t.side ? 1 : 0}` : `${t.spin}/${t.flip}/${t.back ? 1 : 0}/${t.grab > 0.25 ? 1 : 0}`; seen[k] = (seen[k] || 0) + 1; s += trickPts(t) * (seen[k] > 1 ? 0.5 : 1); }
  return Math.round(clamp(12 + s * 0.95 - (R.falls || 0) * 6, 1, 100) * 10) / 10;
}
export function tubeScore(R) { return Math.round(clamp(R.items.size * 3.5 + Math.min(10, Math.abs(R.rot) / TAU) + clamp((26 - R.time) * 1.2, 0, 8), 1, 100) * 10) / 10; }

// ---------- 하프파이프 ----------
// 면을 따라 옆으로 잰 자리 a와 아래로 간 거리 s로 셈한다. 벽 끝(L)을 넘으면 똑바로 솟았다가 같은 벽으로 내려온다
export function newPipe(o) { return { kind: 'pipe', gear: o.gear, easy: !!o.easy, a: -PIPE.L + 0.4, s: 0, va: 1.2, vs: 3.4, amp: 1, w: -1, h: 0, vh: 0, air: false, airT: 0, spin: 0, flip: 0, spinV: 0, flipV: 0, face: 0, grab: 0, charge: 0, held: false, down: 0, t: 0, hits: 0, pts: [], ev_: [], top: 0, pump: 0, done: false, vmax: 0 }; }
export const PIPE_LEN = (PIPE.u1 - PIPE.u0) * Math.hypot(1, PIPE.slope);
export function pipeStep(R, inp, dt) {
  const sl = Math.atan(PIPE.slope), gs = G * Math.sin(sl), gc = G * Math.cos(sl), btn = !!inp.btn, sx = clamp(inp.x || 0, -1, 1), sy = clamp(inp.y || 0, -1, 1);
  R.t += dt;
  if (R.down > 0) { R.down -= dt; R.vs += (3.2 - R.vs) * dt * 2; R.a += (0 - R.a) * Math.min(1, dt * 2.4); R.va = 0; if (R.down <= 0) { R.va = -R.w; R.amp = 0.8; R.face = 0; R.ev_.push({ k: 'up' }); } } else if (R.air) {
    R.airT += dt; R.vh -= gc * dt; R.h += R.vh * dt; R.top = Math.max(R.top, R.h);
    const left = (R.vh + Math.sqrt(Math.max(0, R.vh * R.vh + 2 * gc * R.h))) / gc, tidy = R.easy ? 0.4 : 0.22;
    // 벽에서는 반 바퀴를 돌아야 앞을 보고 내려온다: 가만히 있어도 반 바퀴는 저절로 돈다
    const base = R.w, to = base * (Math.PI + Math.max(0, near(Math.abs(R.spin) - Math.PI, TAU))), aim = (t, n) => clamp((t - n) / Math.max(0.09, Math.min(left, 0.32)), -10, 10);
    if (Math.abs(sx) > 0.25 && left > tidy) R.spinV += (base * 9 - R.spinV) * Math.min(1, dt * 9); else R.spinV += (clamp((to - R.spin) / Math.max(0.09, left), -10, 10) - R.spinV) * Math.min(1, dt * 14);
    const fTo = near(R.flip, TAU); if (Math.abs(sy) > 0.45 && Math.abs(sy) > Math.abs(sx) && left > tidy && R.airT + left > 0.8) R.flipV += (sy * 7.6 - R.flipV) * Math.min(1, dt * 9); else R.flipV += (aim(R.easy && Math.abs(R.flip) > 1.4 && Math.abs(R.flip) < TAU ? Math.sign(R.flip) * TAU : fTo, R.flip) - R.flipV) * Math.min(1, dt * 12);
    R.spin += R.spinV * dt; R.flip += R.flipV * dt; R.grabbing = btn && R.airT > 0.12; if (R.grabbing) R.grab += dt;
    if (R.h <= 0) {
      const es = Math.abs(R.spin - to), ef = Math.abs(R.flip - near(R.flip, TAU)), n = Math.max(1, Math.round(Math.abs(R.spin) / Math.PI)), f = Math.round(Math.abs(R.flip) / TAU);
      R.air = false; R.h = 0; R.grabbing = false; const T = { spin: n * 180, flip: f, back: R.flip < 0, grab: Math.round(R.grab * 10) / 10, h: Math.round(R.top * 10) / 10, air: Math.round(R.airT * 100) / 100, half: true };
      if (es > (R.easy ? 1.3 : 0.75) || ef > (R.easy ? 1.3 : 0.65)) { R.down = R.easy ? 1.2 : 1.6; R.falls = (R.falls || 0) + 1; R.ev_.push({ k: 'fall' }); } else { R.pts.push(T); R.ev_.push({ k: 'land', ...T }); R.va = -R.w; R.a = R.w * PIPE.L * 0.999; if (f % 2 && !(n % 2)) R.face = 0; }
      R.spin = R.flip = 0;
    }
  } else {
    // 벽을 오르내리는 빠르기는 높이로 셈한다: 벽 끝을 넘어 amp만큼 솟을 힘을 가지고 미끄러진다
    const p = pipeAt(R.a), dir = Math.sign(R.va) || 1; R.vs += ((5.4 + sy * 0.9) - R.vs) * Math.min(1, dt * 0.9);
    const up = R.a * dir > 0, on = Math.abs(R.a) / PIPE.L;
    // 무릎 펴기: 벽을 오를 때 단추를 누르고 있다가 벽 끝 바로 앞에서 놓으면 더 높이 솟는다
    if (btn) R.charge = Math.min(1, R.charge + dt * 2.6);
    if (!btn && R.held && up && R.charge > 0.3 && on > 0.4 && !R.pumped) { const q = clamp(1 - Math.abs(on - 0.86) / (R.easy ? 0.45 : 0.27), 0, 1); R.pumped = true; R.amp = clamp(R.amp + (q > 0.2 ? 0.95 * q : -0.2), 0.7, R.easy ? 3.3 : 3.8); R.ev_.push({ k: 'pump', q }); }
    if (!btn) R.charge = 0;
    R.va = dir * Math.sqrt(2 * gc * (R.amp + PIPE.deep - p.y)); R.a += R.va * dt;
    if (Math.abs(R.a) >= PIPE.L) {
      R.w = Math.sign(R.a); R.a = R.w * PIPE.L; if (!R.pumped) R.amp = Math.max(0.8, R.amp - 0.3); R.pumped = false; R.charge = 0;
      R.air = true; R.hits++; R.vh = Math.sqrt(2 * gc * R.amp); R.h = 0.01; R.airT = 0; R.top = 0; R.spin = 0; R.flip = 0; R.spinV = 0; R.flipV = 0; R.grab = 0; R.ev_.push({ k: 'air' });
    }
  }
  R.held = btn; R.s += R.vs * dt; R.v = Math.hypot(R.vs, R.air ? R.vh : R.va); R.vmax = Math.max(R.vmax, R.v);
  if (!R.done && R.s >= PIPE_LEN - 7 && !R.air) { R.done = true; R.ev_.push({ k: 'finish' }); }
  return R;
}
// 세상 자리 (x, u, y)와 서는 면의 기울기 각
export function pipePos(R) { const p = pipeAt(R.a), u = PIPE.u1 - R.s / Math.hypot(1, PIPE.slope); return { x: PIPE.cx + p.x + (R.air ? -R.w * Math.min(0.35, R.h * 0.12) : 0), u, y: pipeDeck(u) - PIPE.deep + p.y + (R.air ? R.h : 0), t: p.t }; }
export function pipeScore(R) { const n = R.pts.length || 1, top = Math.max(0, ...R.pts.map((t) => t.h)), avg = R.pts.reduce((a, t) => a + t.h, 0) / n, kinds = new Set(R.pts.map((t) => `${t.spin}/${t.flip}/${t.grab > 0.25}`)).size, tr = R.pts.reduce((a, t) => a + (t.spin - 180) / 180 * 2.1 + t.flip * 6.5 + (t.grab > 0.25 ? 2.4 : 0), 0); return Math.round(clamp(8 + avg * 9 + top * 3.2 + tr + kinds * 2.6 - (R.falls || 0) * 9, 1, 100) * 10) / 10; }

// ---------- 스키점프 ----------
export function newJump(o) { return { kind: 'jump', gear: 'ski', easy: !!o.easy, ph: 'in', u: JUMP.topU - 2, y: jumpIn(JUMP.topU - 2), v: 1.5, vu: 0, vy: 0, t: 0, lean: 0, leanV: 0, bal: 0, off: null, air: 0, eff: 0, effN: 0, wind: 0, gust: Math.random() * 9, ev_: [], done: false, tele: 0, style: 0, dist: 0, vmax: 0 }; }
export function jumpStep(R, inp, dt) {
  const btn = !!inp.btn, tap = btn && !R.held, sy = clamp((inp.y || 0), -1, 1); R.held = btn; R.t += dt;
  if (R.ph === 'in') {
    const d = 0.3, m = (jumpIn(R.u + d) - jumpIn(R.u - d)) / (2 * d), c = Math.cos(Math.atan(m));
    R.v += (G * Math.sin(Math.atan(m)) - 0.02 * G - 0.0026 * R.v * R.v) * dt; R.u -= R.v * c * dt; R.y = jumpIn(R.u); R.m = m;
    if (tap && R.u < JUMP.lip + 14 && R.off == null) { R.off = R.u - JUMP.lip; R.ev_.push({ k: 'leap', d: R.off }); }
    if (R.u <= JUMP.lip) {
      const q = R.off == null ? (R.easy ? 0.35 : 0) : clamp(1 - Math.abs(R.off - 0.9) / (R.easy ? 7 : 4.5), 0, 1); R.lift = q; R.ph = 'fly'; R.vmax = R.v; R.u = JUMP.lip; R.y = jumpIn(JUMP.lip);
      R.vu = -R.v * Math.cos(0.168); R.vy = -R.v * Math.sin(0.168) + 2.3 + 1.5 * q; R.lean = 0.2 - q * 0.2; R.ev_.push({ k: 'fly', q });
    }
    R.vmax = Math.max(R.vmax, R.v); return R;
  }
  if (R.ph === 'fly') {
    R.air += dt; R.gust += dt; R.wind = 0.55 * Math.sin(R.gust * 1.7) + 0.35 * Math.sin(R.gust * 3.1 + 1);
    // 앞으로 기운 몸을 바람 속에서 지킨다: 위로 끌면 앞으로 숙이고 아래로 끌면 몸을 든다. 0이 가장 멀리 나는 자세
    const auto = R.easy ? -R.lean * 1.7 : 0; R.leanV += (R.wind * (R.easy ? 0.8 : 1.5) + R.lean * (R.easy ? 0 : 0.7) + auto + sy * 3.4 - R.leanV * 2.2) * dt; R.lean = clamp(R.lean + R.leanV * dt, -1.2, 1.2);
    const eff = clamp(1 - R.lean * R.lean * 1.15, 0, 1), sp = Math.hypot(R.vu, R.vy), k = 0.0098 * (0.5 + 0.5 * eff) * smooth(0, 0.5, R.air), dr = 0.0028 + 0.0034 * (1 - eff);
    R.eff += eff * dt; R.effN += dt; const ux = R.vu / sp, uy = R.vy / sp; // 떠받치는 힘은 나는 쪽에 직각으로, 저항은 거꾸로
    R.vu += (uy * k * sp * sp * 1 - dr * sp * R.vu) * dt; R.vy += (-ux * k * sp * sp - dr * sp * R.vy - G) * dt; R.u += R.vu * dt; R.y += R.vy * dt; R.v = sp;
    const g = laneOf.jump.h(R.u); R.hgt = R.y - g;
    if (tap && R.tele === 0 && R.hgt < 9) { R.tele = R.air; R.ev_.push({ k: 'tele', h: R.hgt }); }
    if (R.y <= g) {
      const lead = R.tele ? R.air - R.tele : 9, tq = clamp(1 - Math.abs(lead - 0.42) / (R.easy ? 0.75 : 0.5), 0, 1); R.ph = 'out'; R.out = 0; R.y = g; R.dist = Math.round(jumpDist(R.u) * 2) / 2;
      const calm = R.eff / (R.effN || 1); R.style = Math.round((8 + 7 * calm + 5 * tq - (Math.abs(R.lean) > 0.9 ? 4 : 0)) * 2) / 2; R.teleQ = tq; R.v = Math.hypot(R.vu, R.vy) * 0.93; R.fell = !R.easy && Math.abs(R.lean) > 1.05; R.ev_.push({ k: 'touch', q: tq, dist: R.dist, fell: R.fell });
    }
    return R;
  }
  // 멈추기: 산 밑 평평한 눈에서 느려진다
  const m = (laneOf.jump.h(R.u + 0.3) - laneOf.jump.h(R.u - 0.3)) / 0.6; R.m = m; R.out = (R.out || 0) + dt;
  R.v = Math.max(0, R.v + (G * Math.sin(Math.atan(m)) - (R.u < 44 ? 14 : R.fell ? 8 : 3)) * dt); R.u -= R.v * Math.cos(Math.atan(m)) * dt; R.y = laneOf.jump.h(R.u);
  if (!R.done && (R.v < 1 || R.u < 6)) { R.done = true; R.ev_.push({ k: 'finish' }); }
  return R;
}
// 거리 점수(기준점 K에 닿으면 60점)와 자세 점수(20점 만점의 두 배)를 더한다
export function jumpScore(R) { return Math.round(clamp(60 + (R.dist - JUMP.K) * 2 , 0, 80) * 0.75 * 10 + R.style * 2 * 10) / 10; }

// ---------- 얼음 썰매길 ----------
// s: 길을 따라 간 거리, a: 홈 바닥에서 벽으로 오른 각. 굽이에서는 밖으로 밀려 벽을 타고, 넘치거나 모자라면 속도를 잃는다
const ICE_G = { bob: { cd: 0.0016, steer: 5.6, damp: 1.5, lose: 0.55, push: 1.0 }, luge: { cd: 0.0011, steer: 7.6, damp: 0.75, lose: 0.95, push: 0.8 }, skel: { cd: 0.0013, steer: 6.6, damp: 1.05, lose: 0.75, push: 0.92 } };
export function newBob(o) { return { kind: 'bob', gear: o.gear, easy: !!o.easy, ph: 'push', s: 1, v: 0, a: 0, av: 0, t: 0, taps: 0, ev_: [], done: false, vmax: 0, hit: 0, best: 0, bestN: 0 }; }
export const bobBest = (k, v, m = 0.15) => clamp(-Math.atan2(v * v * k, G * Math.cos(Math.atan(m))) * 0.84, -1.3, 1.3); // 가장 빠른 줄: 저절로 밀려 오르는 높이보다 조금 안쪽. 동쪽(+)으로 휘면 서쪽(-) 벽을 탄다
export function bobStep(R, inp, dt) {
  const P = ICE_G[R.gear], btn = !!inp.btn, tap = btn && !R.held, sx = clamp(inp.x || 0, -1, 1), q = bobAt(R.s); R.held = btn; R.t += dt;
  if (R.ph === 'push') {
    if (tap) { R.taps++; R.v += (R.gear === 'luge' ? 0.62 : 0.78) * P.push * (R.easy ? 1.15 : 1) * clamp(1 - R.v / 13, 0.12, 1) * 1.6; R.ev_.push({ k: 'push' }); }
    R.v += (G * Math.sin(Math.atan(q.m)) * 0.8 - 0.25) * dt; R.v = Math.max(R.t > 0.5 ? 1.2 : 0, R.v); R.s += R.v * dt;
    if (R.s >= BOB.push) { R.ph = 'run'; R.ev_.push({ k: 'on', v: R.v }); }
    R.vmax = Math.max(R.vmax, R.v); return R;
  }
  const want = bobBest(q.k, R.v, q.m), ge = Math.hypot(G * Math.cos(Math.atan(q.m)), R.v * R.v * q.k);
  // 벽을 오르내리는 흔들림: 옆으로 미는 힘과 무게가 겨룬다. 오른쪽으로 끌면 서쪽(-)으로 간다
  R.av += (-(ge / 2.6) * Math.sin(R.a - want / 0.84) - R.av * P.damp * (btn ? 2.6 : 1) - sx * P.steer + (R.easy ? (want - R.a) * 2.4 : 0)) * dt; R.a += R.av * dt;
  if (Math.abs(R.a) > 1.5) { const s = Math.sign(R.a); R.a = s * 1.5; if (R.av * s > 0) { if (R.av * s > 1.2) { R.v *= R.easy ? 0.95 : 0.88; R.hit++; R.ev_.push({ k: 'wall', s }); } R.av *= -0.3; } }
  if (Math.abs(q.k) < 0.012 && Math.abs(R.a) > 0.62) { const s = Math.sign(R.a); R.a += -s * Math.min(Math.abs(R.a) - 0.62, dt * 3); if (R.av * s > 0.8) { R.ev_.push({ k: 'wall', s }); R.hit++; R.v *= 0.975; R.av *= -0.35; } }
  const miss = R.a - want; R.want = want; R.miss = miss; R.best += Math.exp(-miss * miss * 6) * dt; R.bestN += dt;
  R.v += (G * Math.sin(Math.atan(q.m)) - 0.012 * G - P.cd * R.v * R.v - P.lose * miss * miss * 6 - Math.abs(sx) * 0.35 - (btn ? 0.3 : 0)) * dt; R.v = Math.max(3, R.v);
  R.s += R.v * dt; R.vmax = Math.max(R.vmax, R.v); R.g = ge / G;
  if (R.s >= BOB.fin && !R.done) { R.done = true; R.time = R.t; R.ph = 'out'; R.ev_.push({ k: 'finish' }); }
  if (R.done) R.v = Math.max(0, R.v - 16 * dt);
  return R;
}
export { KICKERS };
