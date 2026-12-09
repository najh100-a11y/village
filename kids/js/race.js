// 진숲 어린이 마을 — 레이싱 섬 경주
// 레이싱 섬 마당의 '출발선' 부스를 누르면 경주 방이 열린다 (둘에서 넷까지, 혼자도 된다). 섬에 있는 친구는 출발선을 눌러 들어오고,
// 방장은 '친구 부르기'로 다른 곳에 있는 친구도 부른다. 저마다 산 탈것이나 빌린 자전거를 탄다.
// 가장 빠른 빠르기는 자전거(빌린 자전거도) 9, 오토바이 12, 자동차 16이고, 가속도 같은 비율이라 늘 자동차 > 오토바이 > 자전거다.
// 같은 칸 안의 종류(경찰차, 스포츠카 등)는 모양만 다르고, 바퀴와 날개 부품을 달면 가장 빠른 빠르기가 8%까지 오른다 (js/vehicles-data.js).
// 방장이 '출발!'을 누르면 3.6초 뒤 신호등이 초록이 되고, 경주로(한 바퀴 약 220.6)를 세 바퀴 먼저 도는 아이가 1등이다.
// 화면 왼쪽 핸들을 오른쪽·왼쪽으로 밀어 방향을 잡고(자판 ← →), 오른쪽 '가속'을 누르고 있으면 달리고(↑), '브레이크'로 멈춘다(↓, 멈춘 뒤에는 천천히 뒤로).
// 부스터는 출발하고 8초마다 다 차고, 누르면 3초 동안 가장 빠른 빠르기가 1.2배가 된다(스페이스). 부품을 다 달고 부스터를 써도 한 단계 빠른 탈것보다는 느리다.
// 핸들에서 손을 떼면 경주로를 따라가는 쪽으로 천천히 돌아온다. 경주로 밖 흙길은 느리고, 벽에 부딪히면 속도가 줄어든다. 거꾸로 가면 바퀴 수가 줄어든다.
// 아이마다 자기 화면에서 자기 탈것을 몰고, 방 채널로 자리(~P: 간 거리 p, 옆 c, 빠르기 v, 방향 y, 부스터 b)를 알린다. 친구 화면은 그 사이를 이어 그린다.
// 방 명단(L, S)에는 자리마다 탈것 칸(vk)과 모양 글자(vl)가 있어서 친구 탈것도 같은 모양으로 보인다.
// 도착한 아이는 시간을 방장에게 알리고(F), 방장은 모두 도착하거나 첫 도착 뒤 45초가 지나면 등수를 알린다(E). 시간은 그 아이 화면이 실제로 움직인 시간이다.
// 기록(세 바퀴 시간)은 저마다 서버(kids_race_end)에 남기고, 기록판(kids_race_book)은 자전거·오토바이·자동차 칸마다 이번 주와 지금까지 가장 빠른 열 명이다.
// 방 알림(rroom)과 들어가기(rj, rjr)는 마을 채널로, 방 안 이야기(L 자리, V 탈것, S 출발, F 도착, E 끝, ~P 자리)는 방 채널로 한다.
import * as THREE from './three.module.min.js';
import { h, modal, josa, confetti } from './ui.js';
import { message } from './api.js';
import { sfx, engine } from './sound.js';
import { normalizeAvatar, drawFaceIcon } from './face.js';
import { friendPicker } from './play.js';
import { TRACK, GRID, trackPoint, trackProject, toLocal, gridPoint, BOOTH, toWorld, FACE_BRIDGE } from './raceisle.js';
import { vehByN, vehClass, attachRide, detachRide, spinRide, vehiclePose, boostFx, RACE_BOOST, RACE_BOOST_SEC, VEHICLES, parseLook, lookBonus, hornOf } from './vehicles.js';

// charge: 부스터가 다 차는 초, boost: 부스터가 가는 초
export const RC = { max: 4, delay: 3.6, endWait: 45, laps: TRACK.LAPS, charge: 8, boost: RACE_BOOST_SEC };
// 움직임: 핸들을 끝까지 꺾으면 6만큼 반지름으로 돈다(kappa), 도는 빠르기 끝(yawMax), 손을 뗐을 때 경주로 쪽으로 돌아오는 빠르기(assist),
// 브레이크(brake), 뒤로 가는 가장 빠른 빠르기(rev)
const PH = { kappa: 1 / 6, yawMax: 3.2, assist: 0.55, brake: 15, rev: 3.2 };
const P = TRACK.P;
const nowS = () => performance.now() / 1000;
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const turnTo = (cur, want, k) => cur + Math.max(-k, Math.min(k, wrapA(want - cur)));
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
export const fmtMs = (ms) => { const s = ms / 1000, m = Math.floor(s / 60), rest = s - m * 60; return m ? `${m}분 ${rest.toFixed(1)}초` : `${rest.toFixed(1)}초`; };
const CLS_NAME = ['🚲 자전거', '🛵 오토바이', '🚗 자동차'];
const STARS = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const LAP_SAY = ['', '첫 바퀴예요!', '두 번째 바퀴!', '마지막 바퀴!'];

export function createRace({ v, ui, begin, stopAll, portrait, rpc, getToken, lost, onCelebrate, features, hub, myId, getMe, getPerson, onlineFriends, sendNet, toast,
  setActivity, myVehicles, afterRace, canPlay, shout }) {
  let R = null; // 내가 든 방
  let ad = null; // 다른 아이가 연 방 알림 { g, host, n, m, s, e, at }
  let joining = null;
  let adTimer = 0;
  let game = null;
  const rem = new Map(); // 방 친구 탈것 { obj, p, c, v, y, at, dp, dc, dy, done, n }
  const me = () => (myId ? myId() : null);
  const nameOf = (id) => (id === me() ? '나' : ((getPerson && getPerson(id)) || {}).name || '친구');
  const mySlot = () => (R ? R.slots.indexOf(me()) : -1);
  const players = () => (R ? R.slots.filter(Boolean) : []);
  const vehOf = (n) => vehByN(n) || vehByN(4);
  // 모양 글자(code)가 그 칸(n)의 모양이면 모양, 아니면 null
  const lookOf = (n, code) => { const L = code ? parseLook(code) : null; return L && VEHICLES[L.t].n === n ? L : null; };
  // 모양까지 본 탈것 이름과 그림 (산 종류면 그 종류, 아니면 칸의 처음 종류)
  const typeOf = (n, code) => { const L = lookOf(n, code); return L ? VEHICLES[L.t] : vehOf(n); };
  // 부품까지 더한 경주 빠르기
  const topOf = (n, code) => vehOf(n).rs * (1 + lookBonus(lookOf(n, code)));
  const LOOK_RE = /^\d{1,2}(\.\d{1,2}){6}$/;
  // 탈 수 있는 것: 산 탈것(빠른 칸부터, 같은 칸은 산 차례)과 빌린 자전거. { id, n, code }
  function choices() {
    const own = (myVehicles ? myVehicles() : []).filter((x) => x && x.n >= 1 && x.n <= 3).sort((a, b) => b.n - a.n);
    return [...own, { id: 'rent', n: 4, code: '' }];
  }
  const bestChoice = () => choices()[0];

  // ---------- 신호등 (방 친구와 구경하는 친구 모두) ----------
  // e: 초록불이 켜진 뒤 지난 초 (음수면 아직 기다리는 중)
  function lightsFor(e) { if (e == null) return ''; if (e < -1) return 'r'; if (e < 0) return 'y'; if (e < 3) return 'g'; return ''; }
  let lastLights = null;
  v.tickers = v.tickers || [];
  v.tickers.push(() => {
    let e = null;
    if (R && (R.phase === 'count' || R.phase === 'run')) e = nowS() - R.t0;
    else if (ad && ad.s === 1 && nowS() - ad.at < 12) e = ad.e + (nowS() - ad.at);
    const k = lightsFor(e);
    if (k !== lastLights && v.raceIsle) { v.raceIsle.setLights(k); lastLights = k; }
  });

  // ---------- 화면 ----------
  let panel = null, lapEl = null, timeEl = null, rankEl = null, spdEl = null, roster = null, ctl = null, resBox = null;
  // 손 조작: 핸들(touchW: -1 왼쪽 ~ 1 오른쪽, 핸들을 잡은 손가락 wheelId), 가속, 브레이크
  const inp = { touchW: 0, wheelId: null, gas: false, brake: false };
  function buildPanel() {
    lapEl = h('b', {}, `1/${RC.laps}`);
    timeEl = h('b', {}, '0.0초');
    rankEl = h('b', {}, '-');
    spdEl = h('b', {}, '0');
    roster = h('div', { class: 'rc-roster' });
    resBox = h('div', { class: 'rc-result', hidden: true });
    const stat = (k, el, cls = '') => h('span', { class: 'rc-stat' + cls }, h('small', {}, k), el);
    panel = h('div', { class: 'rc-panel' },
      h('div', { class: 'rc-stats' }, stat('바퀴', lapEl), stat('시간', timeEl), stat('등수', rankEl), stat('빠르기', spdEl, ' rc-spd')),
      roster, resBox);
    ui.setPanel(panel);
    buildControls();
  }
  // ---------- 핸들, 가속, 브레이크, 부스터 ----------
  // 핸들: 누른 자리가 가운데에서 오른쪽이면 오른쪽으로, 왼쪽이면 왼쪽으로 꺾는다 (가장자리 쪽일수록 많이). 누른 채 밀어도 되고, 손을 떼면 가운데로 돌아온다.
  function buildControls() {
    const wheel = h('div', { class: 'rc-wheel', role: 'slider', 'aria-label': '핸들. 오른쪽이나 왼쪽을 눌러 방향을 바꿔요', 'aria-valuemin': '-100', 'aria-valuemax': '100', 'aria-valuenow': '0' });
    wheel.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true"><g class="rc-wheel-g">
      <circle r="44" fill="rgba(255,255,255,.18)"/>
      <path d="M-14 3 H-41 M14 3 H41 M0 16 V42" stroke="#3A3640" stroke-width="10" stroke-linecap="round"/>
      <circle r="44" fill="none" stroke="#2F2C2C" stroke-width="12"/>
      <circle r="44" fill="none" stroke="#55505E" stroke-width="6"/>
      <path d="M-31 -31 A44 44 0 0 1 -12 -42.3 M31 -31 A44 44 0 0 0 12 -42.3" stroke="#E5484D" stroke-width="12" fill="none" stroke-linecap="round"/>
      <rect x="-5" y="-55" width="10" height="16" rx="4" fill="#F7C948" stroke="#fff" stroke-width="2"/>
      <circle r="16" fill="#E5484D" stroke="#fff" stroke-width="4"/>
      <circle r="5" fill="#fff"/></g></svg>`;
    const wg = wheel.querySelector('.rc-wheel-g');
    const at = (e) => {
      const r = wheel.getBoundingClientRect(), half = r.width / 2 || 1;
      let x = (e.clientX - (r.left + half)) / (half * 0.78);
      const ax = Math.abs(x);
      x = ax < 0.1 ? 0 : (Math.sign(x) * (ax - 0.1)) / 0.9;
      inp.touchW = Math.max(-1, Math.min(1, x));
    };
    wheel.addEventListener('pointerdown', (e) => { e.preventDefault(); inp.wheelId = e.pointerId; wheel.classList.add('on'); try { wheel.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } at(e); });
    wheel.addEventListener('pointermove', (e) => { if (e.pointerId === inp.wheelId) at(e); });
    const wheelOff = (e) => { if (e.pointerId !== inp.wheelId) return; inp.wheelId = null; inp.touchW = 0; wheel.classList.remove('on'); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) wheel.addEventListener(ev, wheelOff);
    // 가속·브레이크: 누르고 있는 동안 (손가락이 단추 밖으로 미끄러져도 뗄 때까지)
    const pedal = (k, cls, label, sub) => {
      const b = h('button', { class: `rc-pedal ${cls}`, type: 'button', 'aria-label': label, 'data-quiet': '' }, h('b', {}, label), h('small', {}, sub));
      let id = null;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; inp[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } });
      const off = (e) => { if (e.pointerId !== id) return; id = null; inp[k] = false; b.classList.remove('on'); };
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      return b;
    };
    const gas = pedal('gas', 'rc-gas', '가속', '▲'), brake = pedal('brake', 'rc-brake', '브레이크', '■');
    const boost = h('button', { class: 'rc-boost', type: 'button', 'aria-label': '부스터', 'data-quiet': '' }, h('span', { class: 'rc-boost-in' }, h('b', {}, '🔥'), h('small', {}, '부스터')));
    boost.addEventListener('pointerdown', (e) => { e.preventDefault(); useBoost(); });
    boost.addEventListener('contextmenu', (e) => e.preventDefault());
    boost.addEventListener('keydown', (e) => { if (e.key === 'Enter') useBoost(); });
    const box = h('div', { class: 'rc-ctl', hidden: true }, wheel, h('div', { class: 'rc-pedals' }, brake, gas), boost);
    ui.root.append(box);
    ctl = { box, wheel, wg, boost, gas, brake, rot: null, p: -1, st: '' };
  }
  // 화면의 핸들 돌아간 정도와 부스터 눈금을 맞춘다 (바뀐 만큼만)
  function drawControls() {
    if (!ctl || ctl.box.hidden || !R || !R.my) return;
    const m = R.my;
    const rot = Math.round(m.w * 110);
    if (rot !== ctl.rot) { ctl.rot = rot; ctl.wg.setAttribute('transform', `rotate(${rot})`); ctl.wheel.setAttribute('aria-valuenow', String(Math.round(m.w * 100))); }
    const st = m.boostT > 0 ? 'on' : m.charge >= 1 ? 'ready' : '';
    const p = m.boostT > 0 ? m.boostT / RC.boost : m.charge;
    if (Math.abs(p - ctl.p) > 0.01 || st !== ctl.st) {
      ctl.p = p;
      ctl.boost.style.setProperty('--p', p.toFixed(3));
      if (st !== ctl.st) { ctl.st = st; ctl.boost.classList.toggle('ready', st === 'ready'); ctl.boost.classList.toggle('on', st === 'on'); ctl.boost.setAttribute('aria-label', st === 'ready' ? '부스터 (다 찼어요!)' : st === 'on' ? '부스터 쓰는 중' : '부스터 (차는 중)'); }
    }
    ctl.gas.classList.toggle('on', inp.gas || keys.has('u'));
    ctl.brake.classList.toggle('on', inp.brake || keys.has('b'));
  }
  function useBoost() {
    if (!R || !R.my || R.phase !== 'run' || R.my.done) return;
    const m = R.my;
    if (m.boostT > 0 || m.charge < 1) { if (m.boostT <= 0) sfx.tap(); return; }
    m.charge = 0;
    m.boostT = RC.boost;
    sfx.boost();
    ui.banner('부스터!', '', 700);
    sendState(true);
  }
  function drawRoster() {
    if (!roster || !R) return;
    const fin = R.finishes || new Map();
    roster.replaceChildren(...R.slots.map((id, i) => {
      if (!id) return null;
      const cv = h('canvas', { width: 40, height: 40, class: 'lr-face', 'aria-hidden': 'true' });
      const p = id === me() ? getMe && getMe() : getPerson && getPerson(id);
      drawFaceIcon(cv, normalizeAvatar(p && p.avatar));
      const d = typeOf(R.vk[i], R.vl[i]);
      return h('span', { class: 'lr-chip' + (id === me() ? ' me' : '') }, cv, `${d.icon} ${id === me() ? '나' : nameOf(id)}${i === 0 ? ' 👑' : ''}${fin.has(id) ? ' 🏁' : ''}`);
    }).filter(Boolean));
  }
  function drawMain() {
    if (!game || !R) return;
    if (R.phase === 'count' || R.phase === 'run') {
      const hn = hornOf(R.myN, lookOf(R.myN, R.myCode));
      ui.setMain(HORN_TEXT[hn.shout] || '빵빵!', { onClick: () => horn() });
    } else if (R.host) {
      ui.setMain(R.phase === 'end' ? '다시 하기' : '출발!', { pulse: true, onClick: () => startRace() });
    } else ui.setMain('기다리는 중', { disabled: true });
    if (ctl) ctl.box.hidden = !(R.phase === 'count' || R.phase === 'run');
    document.body.classList.toggle('rc-run', R.phase === 'count' || R.phase === 'run'); // 달리는 동안 말 상자를 감추고 바퀴·시간·등수를 위로, 빵빵과 그만은 핸들 위로
  }
  function sayLobby() {
    if (!R) return;
    const d = typeOf(R.myN, R.myCode);
    if (R.host) ui.say(players().length > 1 ? `모두 ${players().length}명이에요. ‘출발!’을 누르면 신호등이 켜져요. 세 바퀴를 먼저 돌면 1등!` : `${d.icon} ${josa(d.name, '을', '를')} 탔어요. ‘친구 부르기’로 친구를 부르거나 혼자 달려 봐요. 왼쪽 핸들로 방향을, 오른쪽 가속으로 달려요.`);
    else ui.say(`${nameOf(R.slots[0])} 방장이 ‘출발!’을 누르면 시작해요. ${d.icon} ${josa(d.name, '을', '를')} 탔어요.`);
  }
  // 빵빵: 경적 부품이 있으면 그 소리 (친구 화면에는 말풍선)
  const HORN_TEXT = { ring: '따르릉!', beep: '빵빵!', toot: '뿌우!', siren: '삐뽀!', quack: '꽥꽥!', tune: '랄랄라!' };
  function horn() {
    if (!R) return;
    const hn = hornOf(R.myN, lookOf(R.myN, R.myCode));
    if (sfx[hn.sound]) sfx[hn.sound]();
    if (shout) shout(hn.shout);
  }

  // ---------- 방 열기, 들어가기 ----------
  function newRoom(room, host, slots, vk) { const b = bestChoice(); return { room, host, slots, vk, vl: ['', '', '', ''], phase: 'lobby', t0: 0, my: null, round: [], finishes: new Map(), results: null, played: false, myN: b.n, myCode: b.code, myId: b.id, firstAt: 0, sendT: 0, repT: 0 }; }
  function enterGame() {
    stopAll();
    const pl = v.player;
    if (pl) pl.drop();
    game = { cam: { pos: new THREE.Vector3(), look: new THREE.Vector3() }, camSpeed: 7 };
    game.update = (dt) => tick(dt);
    game.onExit = () => stopAll();
    game.stop = () => leave();
    game.debug = () => debug();
    const side = [['swap', '탈것 바꾸기', () => pickVehicle()]];
    if (R.host) side.push(['leaf', '친구 부르기', () => pickFriend()]);
    begin('race', '레이싱 경주', game, side, Math.max(0, mySlot()), [['star', '기록판', () => board()]]);
    R.vk[Math.max(0, mySlot())] = R.myN;
    R.vl[Math.max(0, mySlot())] = R.myCode;
    if (pl) attachRide(pl, R.myN, R.myCode);
    buildPanel();
    document.body.classList.add('rc-on');
    placeGrid();
    camFollow(true);
    drawRoster(); drawMain(); sayLobby();
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', blurKeys);
  }
  function bind(room) {
    room.on('msg', (m, from) => onRoomMsg(m, from));
    room.on('left', (id) => onLeft(id));
  }
  function open() {
    if (!hub) return;
    const room = hub.openRoom('race', null);
    R = newRoom(room, true, [me(), '', '', ''], [0, 0, 0, 0]);
    bind(room);
    enterGame();
    advertise();
    clearInterval(adTimer);
    adTimer = setInterval(() => advertise(), 4000);
  }
  // 친구가 부른 경주에 들어간다 (초대 카드에서 '좋아!')
  function join(session) {
    if (R) leave();
    R = newRoom(session, false, [session.hostId, me(), '', ''], [0, 0, 0, 0]);
    bind(session);
    enterGame();
    session.send('V', { k: R.myN, l: R.myCode });
  }
  function freshAd() { return ad && nowS() - ad.at < 40 && getPerson && getPerson(ad.host) && ad.s !== 2 ? ad : null; }
  function enter() {
    if (R) { sayLobby(); return; }
    if (!features().race) { toast('레이싱 경주는 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
    if (canPlay && !canPlay()) return;
    const a = freshAd();
    if (a && a.host !== me()) {
      if (a.s === 1) { toast(`${josa(nameOf(a.host), '이가', '가')} 연 경주가 한창이에요. 경주가 끝나면 출발선을 다시 눌러요!`, 3000); return; }
      requestJoin(a);
      return;
    }
    open();
  }
  function requestJoin(a) {
    if (joining || !sendNet) return;
    joining = { g: a.g, host: a.host, timer: setTimeout(() => { if (joining && joining.g === a.g) { joining = null; toast('방장이 대답이 없어요. 조금 뒤에 다시 눌러요.', 2600); } }, 9000) };
    sendNet('rj', { to: a.host, g: a.g });
    toast(`${josa(nameOf(a.host), '이가', '가')} 연 경주에 들어가도 되는지 물어보는 중이에요…`, 2400);
  }
  function onJoinAsk(from, g) {
    const reply = (ok, b = 0) => sendNet && sendNet('rjr', { to: from, g, ok, b });
    if (!R || !R.host || R.room.gid !== g) { reply(false, 2); return; }
    if (R.slots.includes(from)) { reply(true); return; }
    if (R.phase === 'count' || R.phase === 'run') { reply(false, 3); return; }
    const i = R.slots.indexOf('');
    if (i < 0) { reply(false, 1); return; }
    R.slots[i] = from;
    R.vk[i] = 4; R.vl[i] = '';
    R.room.members.add(from);
    reply(true);
    sfx.ding();
    toast(`${josa(nameOf(from), '이가', '가')} 경주에 들어왔어요!`, 2400);
    sendRoster();
  }
  function onJoinReply(from, p) {
    if (!joining || joining.g !== p.g || joining.host !== from) return;
    clearTimeout(joining.timer);
    joining = null;
    if (!p.ok) {
      if (p.b === 2) ad = null;
      toast(p.b === 1 ? `경주 자리가 꽉 찼어요 (${RC.max}명까지).` : p.b === 3 ? '지금 달리는 중이에요. 경주가 끝나면 다시 눌러요.' : '그 경주는 벌써 끝났어요. 다시 누르면 새로 열어요.', 2800);
      return;
    }
    if (R || !hub) return;
    const room = hub.joinRoom(p.g, 'race', from);
    R = newRoom(room, false, [from, me(), '', ''], [0, 0, 0, 0]);
    bind(room);
    enterGame();
    room.send('V', { k: R.myN, l: R.myCode });
  }
  function pickFriend() {
    if (!R || !R.host) return;
    if (R.phase === 'count' || R.phase === 'run') { toast('경주가 끝나면 친구를 부를 수 있어요.', 2200); return; }
    const inRoom = new Set(players());
    const list = (onlineFriends ? onlineFriends() : []).filter((f) => f && !inRoom.has(f.id));
    modal.open('경주에 친구 부르기', h('div', { class: 'talk' }, h('p', {}, '누구를 부를까요? (넷까지 함께 달려요)'), friendPicker(list, (f) => { modal.close(); invite(f); })), { cls: 'game-sheet' });
  }
  async function invite(f) {
    if (!R || !R.host) return;
    if (!R.slots.includes('')) { toast(`${RC.max}명까지 함께 달릴 수 있어요.`, 2400); return; }
    toast(`${josa(f.name, '을', '를')} 부르는 중이에요…`, 2000);
    const r = await R.room.invite(f.id);
    if (!R || !R.host) return;
    if (r.ok) {
      if (!R.slots.includes(f.id)) { const i = R.slots.indexOf(''); if (i >= 0) { R.slots[i] = f.id; R.vk[i] = 4; R.vl[i] = ''; } }
      sfx.ding();
      toast(`${josa(f.name, '이가', '가')} 왔어요!`, 2000);
      sendRoster();
    } else {
      const why = { busy: `${josa(f.name, '은', '는')} 지금 다른 놀이를 하고 있어요.`, no: `${josa(f.name, '이', '가')} 다음에 하재요.`, timeout: `${josa(f.name, '이', '가')} 대답이 없어요.`, off: '지금은 친구와 연결되지 않아요.', locked: `${josa(f.name, '은', '는')} 아직 놀이 마당이 안 열렸대요.` }[r.reason];
      if (why) toast(why, 2600);
    }
  }
  function sendRoster() {
    if (!R || !R.host) return;
    R.room.send('L', { sl: R.slots, vk: R.vk, vl: R.vl });
    placeGrid();
    drawRoster(); sayLobby();
    advertise();
  }
  function advertise() {
    if (!R || !R.host || !sendNet) return;
    const s = R.phase === 'count' || R.phase === 'run' ? 1 : 0;
    const e = s === 1 ? r2(nowS() - R.t0) : 0;
    sendNet('rroom', { g: R.room.gid, n: players().length, m: RC.max, s, e });
  }
  // 탈것 바꾸기 (출발 전이나 경주가 끝난 뒤)
  function pickVehicle() {
    if (!R) return;
    if (R.phase === 'count' || R.phase === 'run') { toast('경주가 끝나면 탈것을 바꿀 수 있어요.', 2200); return; }
    const list = choices();
    const body = h('div', { class: 'talk' }, h('p', {}, '무엇을 타고 달릴까요? 자동차가 가장 빠르고, 오토바이, 자전거 차례예요. 바퀴와 날개 부품을 달면 조금 더 빨라져요. 기록판은 자동차·오토바이·자전거마다 따로예요.'),
      h('div', { class: 'rc-pick' }, list.map((c) => {
        const d = typeOf(c.n, c.code), b = lookBonus(lookOf(c.n, c.code));
        return h('button', { class: 'btn ' + (c.id === R.myId ? 'btn-go' : 'btn-soft'), type: 'button', onclick: () => { modal.close(); setVehicle(c.id); } },
          `${d.icon} ${d.name}`, h('small', {}, ` ${STARS(vehClass(c.n) + 1)} 빠르기 ${Math.round(topOf(c.n, c.code) * 10) / 10}${b > 0 ? ` (부품 +${Math.round(b * 100)}%)` : ''}`));
      })),
      list.length === 1 ? h('p', { class: 'note' }, '열매 상점의 탈것 칸에서 자전거, 오토바이, 자동차를 사면 그 탈것으로 달릴 수 있어요.') : null);
    modal.open('탈것 고르기', body, { cls: 'game-sheet' });
  }
  function setVehicle(id) {
    const c = choices().find((x) => x.id === id);
    if (!R || (R.phase !== 'lobby' && R.phase !== 'end') || !c) return;
    R.myN = c.n; R.myCode = c.code; R.myId = c.id;
    const i = mySlot();
    if (i >= 0) { R.vk[i] = c.n; R.vl[i] = c.code; }
    if (v.player) attachRide(v.player, c.n, c.code);
    sfx.pop();
    if (R.host) sendRoster(); else { R.room.send('V', { k: c.n, l: c.code }); drawRoster(); sayLobby(); }
    drawMain();
  }

  // ---------- 출발 자리 ----------
  function placeGrid() {
    if (!R) return;
    const i = Math.max(0, mySlot());
    const g = gridPoint(i);
    if (v.player && (R.phase === 'lobby' || R.phase === 'end' || R.phase === 'count')) {
      if (R.phase !== 'end') v.placePlayer(g.x, g.z, g.yaw);
      v.player.root.rotation.z = 0;
    }
    // 방 친구들
    const keep = new Set();
    R.slots.forEach((id, k) => {
      if (!id || id === me()) return;
      keep.add(id);
      const gp = GRID[k];
      let st = rem.get(id);
      if (!st) { st = { obj: new THREE.Object3D(), p: gp.s, c: gp.c, v: 0, y: null, at: nowS(), dp: gp.s, dc: gp.c, done: false, n: R.vk[k] || 4, l: R.vl[k] || '' }; rem.set(id, st); }
      st.n = R.vk[k] || 4; st.l = R.vl[k] || '';
      if (R.phase !== 'run' && R.phase !== 'end') { st.p = st.dp = gp.s; st.c = st.dc = gp.c; st.v = 0; st.y = null; st.done = false; }
      pinFriend(id, st);
    });
    for (const id of [...rem.keys()]) if (!keep.has(id)) unpinFriend(id);
  }
  function pinFriend(id, st) {
    const r = v.remotes.get(id);
    if (!r) return;
    if (!r.pin || r.pin.obj !== st.obj) v.pinRemote(id, { kind: 'race', obj: st.obj, pose: vehiclePose });
    if (!r.av.ride || r.av.ride.n !== st.n || r.av.ride.code !== (st.l || '')) attachRide(r.av, st.n, st.l || '');
    const tp = trackPoint(st.dp, st.dc);
    st.obj.position.set(tp.x, 0, tp.z);
    st.obj.rotation.y = st.y != null ? st.y : tp.yaw;
    st.obj.updateMatrixWorld(true);
  }
  function unpinFriend(id) {
    rem.delete(id);
    const r = v.remotes.get(id);
    if (r && r.pin && r.pin.kind === 'race') { detachRide(r.av); v.unpinRemote(id); }
  }

  // ---------- 한 판 ----------
  function startRace() {
    if (!R || !R.host || (R.phase !== 'lobby' && R.phase !== 'end')) return;
    R.room.send('S', { d: RC.delay, sl: R.slots, vk: R.vk, vl: R.vl });
    beginRace(RC.delay);
    advertise();
  }
  function beginRace(d) {
    R.phase = 'count';
    R.t0 = nowS() + d;
    R.round = players();
    R.finishes = new Map();
    R.results = null;
    R.played = true;
    R.firstAt = 0;
    R.cd = 4;
    R.lapSaid = 0;
    const g = gridPoint(Math.max(0, mySlot()));
    R.my = { x: g.x, z: g.z, yaw: g.yaw, v: 0, prog: g.s, s: (g.s + P) % P, c: g.c, done: false, ms: 0, simT: 0, bumpT: 0, wrongT: 0, wrongSaid: 0, w: 0, charge: 0, boostT: 0, readySaid: false, fxK: 0 };
    inp.touchW = 0;
    if (resBox) resBox.hidden = true;
    for (const st of rem.values()) st.done = false;
    placeGrid();
    drawRoster(); drawMain();
    ui.say('신호등을 봐요! 초록불이 켜지면 오른쪽 ‘가속’을 누르고 있어요. 왼쪽 핸들로 방향을 잡아요.');
    ui.banner('준비!', R.round.length > 1 ? `${R.round.length}명이 함께 달려요` : '혼자 달려요', 1200);
    sfx.pop(true);
    if (setActivity) setActivity('race', Math.max(0, mySlot()));
  }
  function tick(dt) {
    if (!R) return;
    const t = nowS();
    if (R.phase === 'count') {
      const left = R.t0 - t;
      const n = Math.ceil(left);
      if (n < R.cd && n >= 1 && n <= 3) { R.cd = n; ui.banner(String(n), '', 800); sfx.tick(); sfx.pop(true); }
      if (left <= 0) {
        R.phase = 'run';
        ui.banner('출발!', '', 1000);
        sfx.success();
        ui.say('달려요! 가속을 누르고 핸들로 방향을 잡아요. 부스터가 다 차면 눌러 봐요.');
        drawMain();
        advertise();
      }
    }
    if (R.phase === 'run' || R.phase === 'end') { if (R.my) drive(dt); }
    else if (v.player) { const g = gridPoint(Math.max(0, mySlot())); v.player.root.position.set(g.x, 0, g.z); v.player.root.rotation.y = g.yaw; }
    tickFriends(dt);
    if (R.phase === 'run' || R.phase === 'count') {
      const ms = !R.my ? 0 : R.my.done ? R.my.ms : R.phase === 'run' ? R.my.simT * 1000 : 0;
      timeEl.textContent = fmtMs(ms);
      if (R.my) lapEl.textContent = `${Math.max(1, Math.min(RC.laps, Math.floor(R.my.prog / P) + 1))}/${RC.laps}`;
      rankEl.textContent = `${liveRank()}등`;
      if (R.my) { const sp = String(Math.round(Math.abs(R.my.v))); if (spdEl.textContent !== sp) spdEl.textContent = sp; }
      // 방장: 모두 도착했거나, 첫 도착 뒤 45초가 지나면 끝
      if (R.host && R.phase === 'run' && R.firstAt && t - R.firstAt > RC.endWait) finalize();
    }
    drawControls();
    camFollow(false);
    netTick(dt);
  }
  // 지금 몇 등인지 (도착한 차례, 그다음은 간 거리)
  function liveRank() {
    if (!R || !R.my) return 1;
    const myId0 = me();
    const fin = [...R.finishes.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => id);
    if (R.my.done) { const k = fin.indexOf(myId0); return k >= 0 ? k + 1 : R.my.rankAt || fin.length + 1; }
    let rank = 1 + fin.length;
    for (const id of R.round) {
      if (id === myId0 || R.finishes.has(id)) continue;
      const st = rem.get(id);
      if (st && st.dp > R.my.prog) rank++;
    }
    return rank;
  }
  function drive(dt) {
    const m = R.my, d = vehOf(R.myN), pl = v.player;
    const go = R.phase === 'run' && !m.done;
    if (go) m.simT += dt; // 경주 시간은 화면이 실제로 움직인 시간으로 잰다 (느린 기기에서 화면이 덜 움직여도 공평하게)
    // 핸들: 손으로 잡았으면 그 자리대로, 자판이면 천천히 끝까지 (손을 떼면 가운데로)
    const kbW = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
    const wantW = !go ? 0 : inp.wheelId != null ? inp.touchW : kbW;
    m.w += (wantW - m.w) * Math.min(1, dt * (inp.wheelId == null && kbW ? 5 : 14));
    // 부스터: 달리는 동안 RC.charge초에 다 차고, 쓰면 RC.boost초 동안 간다
    if (go) {
      if (m.boostT > 0) m.boostT = Math.max(0, m.boostT - dt);
      else if (m.charge < 1) {
        m.charge = Math.min(1, m.charge + dt / RC.charge);
        if (m.charge >= 1) { sfx.ding(); if (!m.readySaid) { m.readySaid = true; ui.banner('부스터 가득!', '🔥 눌러 봐요', 1400); } }
      }
    } else m.boostT = 0;
    const boosting = m.boostT > 0;
    // 빠르기: 가속을 누르면 1.4초쯤에 가장 빠른 빠르기(rs)에 닿는다 (탈것마다 같은 비율이라 빠른 탈것이 늘 앞선다)
    const rs = topOf(R.myN, R.myCode); // 바퀴·날개 부품으로 조금 더 빠르다
    let top = rs * (boosting ? RACE_BOOST : 1);
    if (Math.abs(m.c) > TRACK.HW) top *= 0.55; // 흙길은 느리다
    const gas = go && (inp.gas || keys.has('u'));
    const brk = go && (inp.brake || keys.has('b'));
    if (!go) m.v += (0 - m.v) * Math.min(1, dt * (m.done ? 1.2 : 3));
    else if (brk && m.v > 0.3) m.v = Math.max(0, m.v - PH.brake * dt);
    else if (brk) m.v = Math.max(-PH.rev, m.v - 4.5 * dt); // 멈춘 뒤에도 누르고 있으면 천천히 뒤로
    else if (gas || boosting) {
      if (m.v < 0) m.v = Math.min(0, m.v + 12 * dt);
      else if (m.v < top) m.v = Math.min(top, m.v + rs * (0.35 + 0.9 * Math.max(0, 1 - m.v / top)) * (boosting ? 1.8 : 1) * dt);
    } else m.v = m.v > 0 ? Math.max(0, m.v - (1.4 + 0.06 * m.v) * dt) : Math.min(0, m.v + 3 * dt); // 손을 떼면 천천히 선다
    if (m.v > top) m.v = Math.max(top, m.v - (m.v - top) * 3 * dt);
    // 출발하고 3초가 지나도 서 있으면 가속을 알려 준다 (한 번)
    if (go && !m.gasSaid && m.simT > 3 && m.prog < 1 && !gas) { m.gasSaid = true; ui.banner('‘가속’을 눌러요!', '오른쪽 아래 초록 단추를 누르고 있어요', 1800); }
    // 방향: 핸들을 꺾은 만큼 돌고, 빠를수록 빨리 돈다 (뒤로 갈 때는 반대로)
    m.yaw += Math.max(-PH.yawMax, Math.min(PH.yawMax, -m.w * m.v * PH.kappa)) * dt;
    // 핸들 도움: 손을 떼면 경주로를 따라가는 쪽으로 천천히 돌아온다 (도착한 뒤에는 저절로)
    if (go && Math.abs(m.w) < 0.04 && m.v > 1) m.yaw = turnTo(m.yaw, trackPoint(m.s, 0).yaw, PH.assist * dt);
    if (!go && m.done) m.yaw = turnTo(m.yaw, trackPoint(m.s + 2, Math.max(-1.5, Math.min(1.5, m.c)) * 0.6).yaw, 2 * dt);
    m.x += Math.sin(m.yaw) * m.v * dt;
    m.z += Math.cos(m.yaw) * m.v * dt;
    let lc = toLocal(m.x, m.z), pr = trackProject(lc.a, lc.b);
    const lim = TRACK.BAR - 0.45;
    m.bumpT -= dt;
    if (Math.abs(pr.c) > lim) {
      // 벽: 경주로 쪽으로 밀어 넣고, 비스듬히 박을수록 많이 느려진다
      pr = { s: pr.s, c: Math.sign(pr.c) * lim };
      const tp = trackPoint(pr.s, pr.c);
      m.x = tp.x; m.z = tp.z;
      const hit = Math.abs(Math.sin(wrapA(m.yaw - tp.yaw)));
      if (m.bumpT <= 0 && Math.abs(m.v) > 2) { m.v *= 1 - 0.6 * Math.min(1, hit * 2.2); m.bumpT = 0.5; if (hit > 0.2) sfx.crash(hit < 0.5); }
      if (m.v > 0) m.yaw = turnTo(m.yaw, tp.yaw, 2.2 * dt);
    }
    // 친구 탈것과 부딪히면 살짝 밀린다 (옆으로만. 뒤에서 민다고 앞으로 더 가지는 않는다)
    for (const fs of rem.values()) {
      const q = fs.obj.position, dx = m.x - q.x, dz = m.z - q.z, dd = Math.hypot(dx, dz);
      if (dd > 0.01 && dd < 1.05) {
        let px = (dx / dd) * (1.05 - dd), pz = (dz / dd) * (1.05 - dd);
        const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), al = px * fx + pz * fz;
        if (al > 0) { px -= fx * al; pz -= fz * al; }
        m.x += px; m.z += pz; m.v *= 0.985;
      }
    }
    lc = toLocal(m.x, m.z); pr = trackProject(lc.a, lc.b);
    let ds = pr.s - m.s;
    if (ds > P / 2) ds -= P;
    if (ds < -P / 2) ds += P;
    m.prog += ds; m.s = pr.s; m.c = pr.c;
    // 거꾸로 가면 알려 준다 (뒤로 가는 것은 빼고)
    if (go && ds < -0.005 && m.v > 2) m.wrongT += dt; else m.wrongT = Math.max(0, m.wrongT - dt * 2);
    if (m.wrongT > 1.2 && nowS() - m.wrongSaid > 4) { m.wrongSaid = nowS(); ui.banner('거꾸로 가요!', '핸들을 꺾어 반대로 돌아요', 1800); sfx.fail(); }
    // 바퀴
    const lap = Math.floor(m.prog / P) + 1;
    if (go && lap > R.lapSaid && lap <= RC.laps) {
      if (R.lapSaid > 0) { ui.banner(LAP_SAY[lap] || `${lap}바퀴`, lap === RC.laps ? '조금만 더!' : '', 1400); sfx.ding(); }
      R.lapSaid = lap;
    }
    if (go && m.prog >= RC.laps * P) finish();
    // 내 주민
    if (pl) {
      pl.root.position.set(m.x, 0, m.z);
      pl.root.rotation.y = m.yaw;
      const two = d.kind !== 'car';
      pl.root.rotation.z = two ? m.w * 0.24 * Math.max(0, Math.min(1, m.v / d.rs)) : 0; // 두발 탈것은 도는 쪽으로 기운다
      spinRide(pl, m.v * dt, -m.w, dt);
      // 엔진 소리 (2026-12-09): 오토바이와 자동차만. 부스터를 쓰면 가장 빠를 때보다 조금 더 높아진다
      const ek = d.kind === 'car' ? 'car' : d.kind === 'moto' ? 'moto' : '';
      if (ek !== (R.engK || '')) { if (R.eng) R.eng.stop(); R.eng = ek ? engine(ek) : null; R.engK = ek; }
      if (R.eng) R.eng.set(Math.max(0, m.v) / rs, gas || boosting ? 1 : 0);
      m.fxK += ((boosting ? 1 : 0) - m.fxK) * Math.min(1, dt * 8);
      boostFx(pl, m.fxK, nowS());
    }
  }
  function finish() {
    const m = R.my;
    m.done = true;
    m.ms = Math.max(1000, Math.round(m.simT * 1000));
    m.rankAt = 1 + [...rem.values()].filter((st) => st.done).length; // 방장이 등수를 알리기 전까지 보여 줄 등수 (먼저 들어온 친구 수)
    sfx.success();
    ui.banner('도착!', fmtMs(m.ms), 2000);
    ui.say('잘했어요! 다른 친구들이 들어오기를 기다려요.');
    if (R.host) recordFinish(me(), m.ms);
    else R.room.send('F', { ms: m.ms });
    sendState(true);
  }
  // 방장: 도착한 시간을 모은다
  function recordFinish(id, ms) {
    if (!R || !R.host || R.phase !== 'run' || R.finishes.has(id) || !R.round.includes(id)) return;
    R.finishes.set(id, ms);
    if (!R.firstAt) R.firstAt = nowS();
    drawRoster();
    if (R.round.every((x) => R.finishes.has(x) || !R.slots.includes(x))) finalize();
  }
  function finalize() {
    if (!R || !R.host || R.phase !== 'run') return;
    const r = R.round.filter((id) => R.slots.includes(id) || R.finishes.has(id)).map((id) => [id, R.finishes.has(id) ? R.finishes.get(id) : -1]);
    r.sort((a, b) => (a[1] < 0) - (b[1] < 0) || a[1] - b[1]);
    R.room.send('E', { r });
    onEnd(r);
  }
  async function onEnd(r) {
    if (!R || R.phase === 'end') return;
    R.phase = 'end';
    R.results = r;
    for (const [id, ms] of r) if (ms > 0) R.finishes.set(id, ms);
    advertise();
    drawRoster(); drawMain();
    const myRow = r.findIndex(([id]) => id === me());
    const place = myRow >= 0 && r[myRow][1] > 0 ? myRow + 1 : 0;
    if (rankEl) rankEl.textContent = place ? `${place}등` : '-';
    if (timeEl && R.my && R.my.done && R.my.ms) timeEl.textContent = fmtMs(R.my.ms);
    if (lapEl && place) lapEl.textContent = `${RC.laps}/${RC.laps}`;
    const many = R.round.length > 1;
    const medal = ['🥇', '🥈', '🥉', '4️⃣'];
    resBox.hidden = false;
    resBox.replaceChildren(h('b', { class: 'rc-res-h' }, many ? '🏁 경주 결과' : '🏁 도착!'),
      h('ol', {}, r.map(([id, ms], i) => { const k = R.slots.indexOf(id); return h('li', { class: id === me() ? 'me' : '' }, `${ms > 0 ? medal[i] || '' : '😅'} ${id === me() ? '나' : nameOf(id)} ${typeOf(R.vk[k] || 4, R.vl[k]).icon} `, h('span', {}, ms > 0 ? fmtMs(ms) : '시간이 다 됐어요')); })));
    if (many) ui.banner(place === 1 ? '1등!' : place ? `${place}등!` : '시간이 다 됐어요', place === 1 ? '가장 먼저 들어왔어요' : '', 2600);
    if (place === 1 && many) { confetti(); onCelebrate(); }
    ui.say(R.host ? '‘다시 하기’를 누르면 한 번 더 달려요. 탈것도 바꿀 수 있어요.' : '방장이 다시 시작하기를 기다려요. 탈것도 바꿀 수 있어요.');
    if (setActivity) setActivity('race', Math.max(0, mySlot()));
    // 내 기록 남기기
    if (place && R.my && R.my.ms > 0 && features().race) {
      const n = R.myN, ms = R.my.ms;
      try {
        const res = await rpc('kids_race_end', { p_token: getToken(), p_veh: n, p_ms: ms, p_party: Math.max(1, R.round.length), p_place: place });
        if (!R || !res) return;
        const cls = CLS_NAME[vehClass(n)];
        const line = res.new_best ? `🎉 ${cls} 내 최고 기록이에요!` : res.new_week ? `🎉 ${cls} 이번 주 내 최고 기록이에요!` : `${cls} 내 최고 기록 ${fmtMs(res.best)}`;
        resBox.append(h('p', { class: 'rc-best' }, line, res.rank ? ` · 이번 주 ${res.rank}등` : ''));
        if (res.new_best && !(place === 1 && many)) { confetti(); onCelebrate(); }
      } catch (e) { if (!lost(e) && R) resBox.append(h('p', { class: 'rc-best' }, message(e))); }
    }
  }

  // ---------- 보내기, 친구 탈것 그리기 ----------
  function sendState(force = false) {
    if (!R || !R.my || !R.room.blast) return;
    const m = R.my;
    R.room.blast('~P', { p: r2(m.prog), c: r2(m.c), v: r1(m.v), y: r2(m.yaw), f: m.done ? 1 : 0, b: m.boostT > 0 ? 1 : 0, ...(force ? { k: 1 } : {}) });
  }
  function netTick(dt) {
    if (!R || !R.my || (R.phase !== 'run' && R.phase !== 'end')) return;
    const n = R.round.length;
    R.sendT -= dt;
    if (n > 1 && R.sendT <= 0) {
      R.sendT = n >= 4 ? 0.4 : n === 3 ? 0.3 : 0.2;
      if (R.phase === 'run' || Math.abs(R.my.v) > 0.3) sendState();
    }
    // 마을 채널 (방에 없는 친구 화면): 조금 앞을 목표로 가끔
    R.repT -= dt;
    if (R.repT <= 0) {
      R.repT = 0.6;
      const m = R.my;
      if (Math.abs(m.v) > 0.5) v.reportMove(m.x + Math.sin(m.yaw) * m.v * 0.9, m.z + Math.cos(m.yaw) * m.v * 0.9);
      else if (v.net && v.net.moving) v.reportStop();
    }
  }
  function tickFriends(dt) {
    const t = nowS();
    for (const [id, st] of rem) {
      const r = v.remotes.get(id);
      if (!r) continue;
      if (!r.pin || r.pin.obj !== st.obj) pinFriend(id, st);
      const racing = R.phase === 'run' || R.phase === 'end';
      const want = racing ? st.p + (st.done && st.v < 0.5 ? 0 : st.v * Math.min(1.2, t - st.at)) : st.p; // 뒤로 가면(v < 0) 뒤쪽을 그린다
      const k = Math.min(1, dt * 6);
      if (Math.abs(want - st.dp) > 15) st.dp = want; else st.dp += (want - st.dp) * k;
      st.dc += (st.c - st.dc) * k;
      const tp = trackPoint(st.dp, st.dc);
      const q = st.obj.position, moved = Math.hypot(tp.x - q.x, tp.z - q.z);
      q.set(tp.x, 0, tp.z);
      const y = st.y != null && racing ? st.y : tp.yaw;
      st.obj.rotation.y = turnTo(st.obj.rotation.y, y, dt * 8);
      st.obj.updateMatrixWorld(true);
      spinRide(r.av, moved, 0, dt);
      st.fxK = (st.fxK || 0) + (((st.b && racing) ? 1 : 0) - (st.fxK || 0)) * Math.min(1, dt * 8);
      boostFx(r.av, st.fxK, t);
    }
  }
  function camFollow(snap) {
    if (!game || !v.player) return;
    const p = v.player.root.position, yaw = v.player.root.rotation.y;
    const lobby = !R || R.phase === 'lobby' || R.phase === 'count';
    const far = portrait() ? 1.25 : 1;
    const zoom = R && R.my && R.my.boostT > 0 ? 1.12 : 1; // 부스터를 쓰면 카메라가 조금 물러나 더 빨라 보인다
    const back = (lobby ? 7.2 : 6.0) * far * zoom, up = (lobby ? 4.6 : 3.5) * far;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    game.cam.pos.set(p.x - fx * back, up, p.z - fz * back);
    game.cam.look.set(p.x + fx * 3.6, 0.9, p.z + fz * 3.6);
    if (snap && v.camPos) { v.camPos.copy(game.cam.pos); if (v.camLook) v.camLook.copy(game.cam.look); }
  }

  // ---------- 방 이야기 ----------
  function onRoomMsg(m, from) {
    if (!R) return;
    if (m.t === '~P') {
      const st = rem.get(from);
      if (!st || !(R.phase === 'run' || R.phase === 'end')) return;
      if (![m.p, m.c, m.v, m.y].every((x) => typeof x === 'number' && Number.isFinite(x))) return;
      st.p = Math.max(-20, Math.min(RC.laps * P + 60, m.p)); st.c = Math.max(-TRACK.BAR, Math.min(TRACK.BAR, m.c)); st.v = Math.max(-PH.rev, Math.min(25, m.v)); st.y = m.y; st.at = nowS(); st.done = m.f === 1; st.b = m.b === 1;
      return;
    }
    if (m.t === 'L' && !R.host && from === R.room.hostId && Array.isArray(m.sl)) {
      takeRoster(m.sl, m.vk, m.vl);
      if (!R.slots.includes(me())) { toast('방장이 자리를 정리했어요.', 2000); stopAll(); return; }
      if (setActivity && mySlot() >= 0) setActivity('race', mySlot());
      placeGrid(); drawRoster(); sayLobby();
    } else if (m.t === 'V' && R.host) {
      const i = R.slots.indexOf(from);
      if (i > 0 && [1, 2, 3, 4].includes(m.k) && (R.phase === 'lobby' || R.phase === 'end')) { R.vk[i] = m.k; R.vl[i] = m.k <= 3 && typeof m.l === 'string' && LOOK_RE.test(m.l) ? m.l : ''; sendRoster(); }
    } else if (m.t === 'S' && !R.host && from === R.room.hostId && (R.phase === 'lobby' || R.phase === 'end')) {
      if (Array.isArray(m.sl)) takeRoster(m.sl, m.vk, m.vl);
      beginRace(Math.max(0.6, Math.min(5, Number(m.d) || RC.delay)));
    } else if (m.t === 'F' && R.host && Number.isInteger(m.ms) && m.ms > 0) {
      recordFinish(from, m.ms);
      const st = rem.get(from);
      if (st) st.done = true;
    } else if (m.t === 'E' && !R.host && from === R.room.hostId && Array.isArray(m.r)) {
      const r = m.r.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && Number.isInteger(x[1])).slice(0, RC.max);
      if (R.phase === 'run' && R.my && !R.my.done) R.my.done = true; // 시간이 다 됐다
      onEnd(r);
    }
  }
  function takeRoster(sl, vk, vl) {
    R.slots = sl.slice(0, RC.max).map((x) => (typeof x === 'string' ? x : ''));
    while (R.slots.length < RC.max) R.slots.push('');
    R.vk = (Array.isArray(vk) ? vk : []).slice(0, RC.max).map((x) => ([1, 2, 3, 4].includes(x) ? x : 4));
    while (R.vk.length < RC.max) R.vk.push(4);
    R.vl = R.vk.map((k, j) => { const x = Array.isArray(vl) ? vl[j] : ''; return k <= 3 && typeof x === 'string' && LOOK_RE.test(x) ? x : ''; });
    const i = mySlot();
    if (i >= 0 && (R.vk[i] !== R.myN || R.vl[i] !== R.myCode) && R.phase !== 'run') R.room.send('V', { k: R.myN, l: R.myCode }); // 방장이 아직 내 탈것을 모르면 다시 알린다
    if (i >= 0) { R.vk[i] = R.myN; R.vl[i] = R.myCode; }
  }
  function onLeft(id) {
    if (!R) return;
    if (!R.host && id === R.room.hostId) { toast('방장이 나가서 경주가 끝났어요.', 2600); stopAll(); return; }
    if (R.host) {
      const i = R.slots.indexOf(id);
      if (i > 0) {
        R.slots[i] = ''; R.vk[i] = 0; R.vl[i] = '';
        toast(`${josa(nameOf(id), '이가', '가')} 나갔어요.`, 2000);
        unpinFriend(id);
        sendRoster();
        if (R.phase === 'run' && R.round.every((x) => R.finishes.has(x) || !R.slots.includes(x))) finalize();
      }
    }
  }

  // ---------- 나가기 ----------
  function leave() {
    if (!R) return;
    const r = R;
    R = null;
    if (r.eng) { r.eng.stop(); r.eng = null; }
    clearInterval(adTimer); adTimer = 0;
    if (r.host && sendNet) sendNet('rroom', { g: r.room.gid, n: 0, m: RC.max, s: 2, e: 0 });
    try { r.room.close(); } catch (e) { /* 무시 */ }
    window.removeEventListener('keydown', kd);
    window.removeEventListener('keyup', ku);
    window.removeEventListener('blur', blurKeys);
    blurKeys();
    for (const id of [...rem.keys()]) unpinFriend(id);
    const pl = v.player;
    if (pl) { detachRide(pl); pl.root.rotation.z = 0; }
    // 출발선 부스 앞 마당으로 나와 선다
    const p = toWorld(BOOTH.a + (Math.random() - 0.5) * 2, BOOTH.b - 2.4);
    if (pl) v.placePlayer(p.x, p.z, FACE_BRIDGE);
    game = null; panel = null; ctl = null; resBox = null; spdEl = null;
    document.body.classList.remove('rc-run', 'rc-on');
    if (lastLights) { lastLights = null; if (v.raceIsle) v.raceIsle.setLights(''); }
    const c = { id: r.myId, n: r.myN, code: r.myCode };
    if (afterRace) setTimeout(() => afterRace(c), 60); // 산 탈것으로 달렸으면 다시 타고 다닌다
  }

  // ---------- 자판 ----------
  const keys = new Set();
  // ← → 핸들, ↑ 가속, ↓ 브레이크, 스페이스 부스터(출발 전에는 방장이 출발), H 빵빵
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'b', KeyS: 'b' };
  const kd = (e) => {
    if (!R || e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = KEYS[e.code];
    if (k) { e.preventDefault(); keys.add(k); return; }
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      if (R.phase === 'run') useBoost();
      else if (R.host && e.code === 'Space' && (R.phase === 'lobby' || R.phase === 'end')) startRace();
    } else if (e.code === 'KeyH' && (R.phase === 'count' || R.phase === 'run')) horn();
  };
  const ku = (e) => { const k = KEYS[e.code]; if (k) keys.delete(k); };
  const blurKeys = () => { keys.clear(); inp.gas = inp.brake = false; inp.wheelId = null; inp.touchW = 0; };

  // ---------- 기록판 ----------
  let boardCls = 2, boardData = null;
  function board(cls) {
    if (Number.isInteger(cls)) boardCls = cls;
    const box = h('div', { class: 'mem' }, h('p', { class: 'empty-big' }, '기록을 꺼내고 있어요…'));
    modal.open('레이싱 기록판', box, { cls: 'game-sheet' });
    if (!features().race) { box.replaceChildren(h('p', { class: 'fb-empty' }, '기록판은 곧 열려요.')); return; }
    rpc('kids_race_book', { p_token: getToken() }).then((b) => { boardData = b; drawBoard(box); }).catch((e) => {
      if (lost(e)) return;
      box.replaceChildren(h('p', { class: 'fb-empty' }, message(e)));
    });
  }
  function rows(list) {
    return (list || []).map((t, i) => {
      const cv = h('canvas', { width: 64, height: 64, class: 'fl-face', 'aria-hidden': 'true' });
      drawFaceIcon(cv, normalizeAvatar(t.avatar));
      const d = vehOf(t.veh);
      return h('div', { class: 'fl-row' + (t.me ? ' me' : '') }, h('b', { class: 'rank' }, `${i + 1}`), cv,
        h('div', { class: 'fl-main' }, h('b', {}, t.name, t.teacher ? h('span', { class: 't-badge' }, '선생님') : null, t.me ? ' (나)' : ''),
          h('span', {}, `${fmtMs(t.ms)} · ${d.icon} ${d.name}${t.party > 1 ? ` · ${t.party}명이 함께` : ''}`)));
    });
  }
  function drawBoard(box) {
    const b = boardData || {};
    const c = boardCls;
    const tabs = h('div', { class: 'pet-groups', role: 'tablist', 'aria-label': '탈것' }, CLS_NAME.map((label, k) =>
      h('button', { class: 'pet-group', type: 'button', role: 'tab', 'aria-selected': String(k === c), onclick: () => { boardCls = k; drawBoard(box); } }, label)));
    const wk = rows(b.week && b.week[c]), al = rows(b.all && b.all[c]);
    const mine = (b.mine && b.mine[c]) || {};
    box.replaceChildren(tabs,
      h('div', { class: 'sub-head' }, h('h3', {}, '이번 주 가장 빠른 기록'), h('p', {}, '일요일마다 새로 세요')),
      wk.length ? h('div', { class: 'fl-list' }, wk) : h('p', { class: 'fb-empty' }, '이번 주에는 아직 기록이 없어요. 첫 기록을 세워 봐요!'),
      h('div', { class: 'sub-head' }, h('h3', {}, '지금까지 가장 빠른 기록')),
      al.length ? h('div', { class: 'fl-list' }, al) : h('p', { class: 'fb-empty' }, '아직 기록이 없어요.'),
      h('p', { class: 'note' }, `${CLS_NAME[c]} 내 최고 기록 ${mine.best ? fmtMs(mine.best) : '없음'} · 이번 주 ${mine.week_best ? fmtMs(mine.week_best) : '없음'}. 경주로를 세 바퀴 도는 시간이에요. 빌린 자전거는 자전거 칸에 들어가요.`));
  }

  // ---------- 마을 채널 ----------
  function onNet(type, from, p) {
    if (type === 'rroom') {
      if (p.s === 2) { if (ad && ad.g === p.g) ad = null; return; }
      const fresh = !ad || ad.g !== p.g;
      ad = { g: p.g, host: from, n: p.n, m: p.m, s: p.s, e: p.e, at: nowS() };
      // 레이싱 섬에 있으면 새로 열린 경주를 알려 준다
      if (fresh && p.s === 0 && !R && v.player && v.mode === 'play' && isOnIsle(v.player.root.position)) {
        toast(`🏁 ${josa(nameOf(from), '이가', '가')} 경주를 열었어요! 출발선 부스를 누르면 같이 달려요.`, 3600);
      }
    } else if (type === 'rj') onJoinAsk(from, p.g);
    else if (type === 'rjr') onJoinReply(from, p);
  }
  const isOnIsle = (q) => { const l = toLocal(q.x, q.z); return Math.hypot(l.a, l.b) < 43; };
  function peerLeft(id) {
    if (ad && ad.host === id) ad = null;
    if (joining && joining.host === id) { clearTimeout(joining.timer); joining = null; }
  }
  // 친구 화면: 경주하는 친구 (같은 방이면 이 파일이 자리를 정하고, 아니면 마을 움직임 소식대로 탈것을 타고 달린다)
  function decorate(r) {
    if (rem.has(r.id)) return;
    if (r.pin && r.pin.auto) v.unpinRemote(r.id);
  }

  function debug() {
    return {
      phase: R && R.phase, host: R && R.host, slots: R && R.slots, vk: R && R.vk, myN: R && R.myN, myCode: R && R.myCode, vl: R && R.vl,
      my: R && R.my && { prog: r2(R.my.prog), s: r2(R.my.s), c: r2(R.my.c), v: r2(R.my.v), done: R.my.done, ms: R.my.ms, lap: Math.floor(R.my.prog / P) + 1, w: r2(R.my.w), charge: r2(R.my.charge), boostT: r2(R.my.boostT), simT: r2(R.my.simT), x: r2(R.my.x), z: r2(R.my.z), yaw: r2(R.my.yaw) },
      finishes: R && [...R.finishes.entries()], results: R && R.results, friends: [...rem.entries()].map(([id, st]) => ({ id, dp: r2(st.dp), c: r2(st.dc), n: st.n, done: st.done, b: !!st.b })),
      rank: R && R.my ? liveRank() : null, ad, lights: lastLights,
    };
  }
  // 시험용: 내 탈것을 바로 어느 거리까지 보내기
  function debugWarp(prog) { if (!R || !R.my) return false; const m = R.my; m.prog = prog; m.s = ((prog % P) + P) % P; const tp = trackPoint(m.s, 0); m.x = tp.x; m.z = tp.z; m.yaw = tp.yaw; m.c = 0; return true; }

  // 시험용: 손 조작을 바로 넣기 ({ w: -1~1 핸들, gas, brake } 가운데 준 것만), 부스터 쓰기
  function debugInput(o = {}) {
    if ('w' in o) { if (o.w == null) { inp.wheelId = null; inp.touchW = 0; } else { inp.wheelId = -1; inp.touchW = Math.max(-1, Math.min(1, o.w)); } }
    if ('gas' in o) inp.gas = !!o.gas;
    if ('brake' in o) inp.brake = !!o.brake;
    if (o.boost) useBoost();
    return true;
  }

  return {
    enter, join, onNet, peerLeft, decorate, board, debugWarp, debugInput,
    setKey: (k, on) => { if (on) keys.add(k); else keys.delete(k); },
    get active() { return !!R; },
    debug,
  };
}
