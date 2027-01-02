// 진숲 어린이 마을 — 아이 화면 흐름 (로그인 → 꾸미기 → 마을)
import { Village } from './world.js';
import { rpc, message, DEMO, store } from './api.js';
import { Maker } from './maker.js';
import { createMemory } from './memory.js';
import { createQt } from './qt.js';
import { createCopy } from './copy.js';
import { createTongdok } from './tongdok.js';
import { TD_ON, TD_FROM, tdSync, WORD_ACTS } from './tddate.js';
import { createNet, PHRASES, EMOTES, SHOUTS, clean, TRADE_TOWNS } from './net.js';
import { cleanChat, CHAT_MAX } from './chatfilter.js';
import { createPlayHub } from './play.js';
import { createArt } from './art.js';
import { createPlay3D } from './play3d.js';
import { ACT_ICON, ACT_TEXT, fishById, recipeById, RECIPES, FISH } from './play-data.js';
import { BUGS, bugById, bugIcon, catchChance, RARITY_TEXT } from './bugs.js';
import { TREASURES, treasureById, treasureIcon, treasureShadow, TREASURE_RARITY, BOTTLE_NOTES } from './beach-data.js';
import { GB_KINDS, gbKind, gbIcon, GB_RARITY, inSeason, tideAt, GB_SAFETY, TIDE_P } from './getbol-data.js';
import { PRAY_COLORS, PRAY_SPARKS } from './pray.js';
import { DRINKS, drinkById, REST_VERSE, BREATH } from './cafe-data.js';
import { LADDER_VERSES } from './hill-data.js';
import { makeKaraoke } from './karaoke.js';
import { createPhoto } from './photo.js';
import { FIREWORKS, FW_IDS, fireworkIcon } from './fireworks.js';
import { PET_ITEMS, PET_IDS, PET_FOOD, makeAnyPet } from './critters.js';
import { createPetUI } from './petui.js';
import { PETWEAR } from './petwear-data.js';
import { PET_GROUPS, petGroup, shopPets, RIDE_PETS, RIDE_ICON, WILD_KINDS } from './pets-data.js';
import { HOME_ITEMS, HOME_IDS, ZONE_NAMES, HARVEST, CROP_IDS, VEG_IDS, GRAIN_IDS, CROPS, growStage, canWater, setServerNow, GROUP_NAMES, setBathOn, XMAS_SET, XMAS_IDS, BED_MAX } from './homeitems.js';
import { itemThumb, avatarThumb, objThumb, renderObj } from './home.js';
import { WARDROBE, WARDROBE_IDS, WEAR_OFF, STORY_SETS } from './wardrobe.js';
import { ZONES, PLACES } from './portals.js';
import { COVER_HATS } from './avatar.js';
import { GIFT, GIFT_MSGS, GIFT_MSG_TEXT, seoulWhen } from './economy.js';
import { fishCanvas } from './fishing.js';
import { createHomeUI, houseThumb } from './homeui.js';
import { createHideGame } from './hide.js';
import { HOUSE_STYLES, HOUSE_IDS, HOUSE_ITEMS, houseItem, isFreeHouse } from './houses-data.js';
import { REWARD, setRewards } from './economy.js';
import { initSound, startMusic, stopMusic, setScene, sfx, setSoundMode, soundMode, TRACKS, trackPicked, pickTrack, setRain, pianoKey, engine } from './sound.js';
import { XMAS_ON } from './xmas.js';
import { TUBES } from './pool.js';
import { createWeather, KINDS as WX_KINDS, KIND_IDS as WX_IDS, iconOf as wxIcon, WEATHER_CREDIT } from './weather.js';
import { h, modal, toast, confetti, josa } from './ui.js';
import { drawFaceIcon, normalizeAvatar, defaultAvatar } from './face.js';
import { BG_IDS, BG_INFO, bgIdOf, bgKind } from './boardgames.js';
import { VILLAGERS, TALK } from './villagers.js';
import { createGuide } from './guide.js';
import { createBank, NANUM_GOALS } from './bank.js';
import { createTrade, cropIcon } from './trade.js';
import { createTithe } from './tithe.js';
import { createField } from './field.js';
import { createWorks } from './works.js';
import { createAir } from './air.js';
import { createTurtleUI } from './turtleui.js';
import { createSurfUI } from './surfui.js';
import { createSnowUI } from './snowui.js';
import { SEA_KINDS } from './turtle-data.js';
import { fmtRing } from './flight.js';
import { spotInfo as workSpot, KIND as WORK_KIND } from './works-data.js';
import { createNoticeBoard } from './notice.js';
import { createEcon } from './econ.js';
import { createQuick } from './quick.js';
import { createFood } from './food.js';
import { createBaker } from './baker.js';
import { breadName } from './baker-data.js';
import { createJobwork } from './jobwork.js';
import { JOBWORK, jobworkDoor } from './jobwork-data.js';
import { createOil } from './oil.js';
import { isEngine } from './oil-data.js';
import { createStore } from './store.js';
import { createCareer } from './career.js';
import { CAREERS } from './career-data.js';
import { createNbrUI } from './nbrui.js';
import { ROPES, ROPE_IDS, isRope, ropeSvg } from './ropes.js';
import { VEHICLES, VEH_IDS, vehicleModel, makeVehicle, PARTS, PART_IDS, SLOTS, SLOT_NAME, SLOT_ITEMS, VEH_COLORS, defaultLook, lookCode, parseLook, lookBonus, lookOwned, lookToSaved, lookFromSaved, hornOf, PET_SEATS } from './vehicles.js';

const $ = (s) => document.querySelector(s);
const state = { token: store.get('token'), me: null, people: new Map(), today: null, features: {}, dms: new Map(), unread: 0 };
// 선생님 주민 이름 옆 작은 표시
const tBadge = (p) => (p && p.teacher ? h('span', { class: 't-badge' }, '선생님') : null);
const observes = new Map(); // 오목 구경: 친구 id → 가장 최근 판
let village = null;
let maker = null;
let memory = null;
let qt = null;
let copy = null;
let tongdok = null; // 통독 등대 창 (2027-01-01부터 필사 대신)
let net = null;
let photo = null; // 진숲 네컷 사진관 (2026-12-16)
let hub = null, art = null, play3d = null, homeUI = null, guide = null, hide = null, nbr = null, bank = null, trade = null, notice = null, tithe = null, field = null, works = null, air = null, turtleUI = null, surfUI = null, snowUI = null, econ = null, quick = null, food = null, oil = null, store_ = null, career = null, baker = null, jobwork = null;
const online = new Set();
let hintShown = false;

const token = () => state.token;

const SOON = {
  shop: ['열매 상점', '모은 열매로 옷과 모자, 꾸미기 도구를 사는 곳이에요.'],
  sea: ['바다 낚시 나루터', '배를 타고 바다에 나가 바다 물고기를 낚는 곳이에요.'],
  bank: ['열매 은행', '모은 열매를 맡기면 이자가 붙고, 적금으로 꾸준히 모으고, 나눔 통장으로 친구들과 함께 나누는 곳이에요.'],
  bell: ['나눔 종탑 지을 곳', '마을 친구들이 열매 은행의 나눔 통장에 열매를 함께 모으면 여기에 종탑이 생겨요.'],
  nanum: ['나눔 분수 지을 곳', '마을 친구들이 열매 은행의 나눔 통장에 열매를 함께 모으면 여기에 분수가 생겨요.'],
  harbor: ['무역 항구', '다른 마을 배가 와서 우리 마을 밭에서 거둔 채소와 꽃을 사 가는 곳이에요.'],
  offering: ['감사 헌금함', '번 열매의 십분의 일을 하나님께 감사하며 드리고, 하나님 나라의 일을 알고 함께 기도하는 곳이에요.'],
  harbor_market: ['오늘 시세판', '작물과 꽃의 오늘 값을 보는 곳이에요.'],
  harbor_orders: ['주문 게시판', '다른 마을 배의 주문을 보는 곳이에요.'],
  field_tools: ['농기구 가게', '괭이, 물뿌리개, 낫을 사거나 빌리고, 경운기와 콤바인 같은 농기계를 하루씩 빌리는 곳이에요.'],
  field_office: ['들판 관리소', '마을 들판의 땅을 사거나 빌리는 곳이에요.'],
};
const DONE_TEXT = {
  memory: '이번 주 말씀을 연습했어요',
  qt: '오늘 묵상을 마쳤어요',
  copy: '이번 주 필사를 마쳤어요',
  tongdok: '통독 이야기를 읽고 등대에 불을 켰어요',
};

async function boot() {
  // 크리스마스 기간(대림절 첫째 주일~12월 31일, js/xmas.js)에는 성탄 배경음악. 아이가 '소리' 창에서 고른 곡이 있으면 그 곡을 튼다(js/sound.js TRACKS)
  initSound({ track: XMAS_ON ? 'morning' : 'village' });
  drawSoundBtn();
  if (DEMO) {
    $('#demoNote').hidden = false;
    $('#demoGo').hidden = false;
    document.documentElement.classList.add('is-demo');
  }
  village = new Village($('#world'), $('#labels'), {
    onEnter, onNpc, onBoard: openBoard, onXmas,
    onBrokenBench: (spot) => { if (works && (state.features || {}).works) works.onBrokenBench(spot); }, // 고장 난 벤치 (마을 일터)
    onNearDoor: (d) => {
      const p = $('#prompt');
      if (!d) { p.hidden = true; return; }
      $('#promptName').textContent = d.name;
      $('#promptAct').textContent = d.id.startsWith('hs_') && hide ? hide.promptAct(d.id) : d.id.startsWith('fp_') && field ? field.promptAct(d.id) : d.id.startsWith('job_') && works ? works.promptAct(d.id) : d.id.startsWith('st_') && store_ ? store_.promptAct(d.id) : d.id.startsWith('air_') && air ? air.promptAct(d.id) : d.id === 'turtle_beach' ? '바다로' : d.id.startsWith('sand_') ? '모래놀이' : d.id.startsWith('surf_') && surfUI ? surfUI.promptAct(d.id) : d.id.startsWith('snow_') && snowUI ? snowUI.promptAct(d.id) : d.id.startsWith('bg_') ? '하기' : (d.id.startsWith('nb_') || d.id.startsWith('nbm_')) && nbr ? nbr.promptAct(d.id) : { board: '보기', fish: '낚시하기', skip: '던지기', ark: '놀기', omok: '두기', cook: '요리하기', art: '그리기', ferris: '타기', viking: '타기', carousel: '타기', bumper: '타기', coaster: '타기', 'home-exit': '나가기', 'home-closet': '옷 갈아입기', 'home-build': '집 넓히기', 'home-cook': '요리하기', 'home-up': '올라가기', 'home-down': '내려가기', suggest: '건의하기', bell: village.bellOn ? '종 치기' : '보기', jrlong: '같이 뛰기', race: '경주하기', gas: '기름 넣기', race_board: '보기', xmas_nativity: '보기', getbol: '물때 보기', cafe: '주문하기', sing: '노래하기', photo: '사진 찍기', ladder: '보기', pray: '이야기 드리기', swimbeach: '안내 보기', step_gen: '말씀 쓰며 오르기', step_beat: '말씀 쓰며 오르기', step_psalm: '말씀 쓰며 오르기', step_prov: '말씀 쓰며 오르기', gym_run: '달리기', gym_bar: '들기', gym_dumb: '들기', gym_hang: '매달리기', gym_box: '치기', bread_stand: '구경하기' }[d.id] || (jobworkDoor(d.id) ? '구경하기' : '들어가기');
      p.dataset.id = d.id;
      p.hidden = false;
    },
    placePrompt: (x, y) => { $('#prompt').style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; },
    onMove: () => hideHint(),
    onLocalMove: (p) => { lastMove = ['mv', p]; if (net) net.send('mv', p); },
    onViewChange: (changed, canMap, isMap) => {
      document.body.classList.toggle('roam', !!village && village.roaming());
      $('#btnView').hidden = !changed;
      $('#btnMap').hidden = !canMap;
      $('#btnMap').setAttribute('aria-pressed', isMap ? 'true' : 'false');
      // 지도 보기에서는 방향 단추를 접고, 단추들이 가리지 않는 칸에 섬을 맞춘다
      document.body.classList.toggle('map-view', !!isMap);
      if (isMap) village.setSafe(measureSafe());
    },
    // 점프: 소리, 친구 화면에서도 폴짝 (너무 자주 보내지 않게)
    onJump: () => {
      sfx.jump();
      setTimeout(() => sfx.land(), 560); // 폴짝 뛴 뒤 내려앉는 소리 (점프는 0.62초)
      hideHint();
      const now = performance.now();
      if (net && now - jumpSent > 800) { jumpSent = now; net.send('jp', {}); }
    },
    onLocalStop: (p) => { lastMove = ['st', p]; if (net) net.send('st', p); },
    onStep: (surface, run) => sfx.step(surface, run), // 내 주민 발소리 (2026-12-09)
    onHouseMove: (p) => net && net.send('hm', p), // 집 안 움직임 (같은 집에 있는 친구만 본다)
    // 벤치에 앉기 (seat: 자리 번호, 일어나면 null)
    onSit: (seat, lie) => {
      setActivity(seat == null ? '' : 'bench', seat == null ? -1 : seat);
      if (seat != null && lie && !lieTold) { lieTold = true; toast('선베드에 누웠어요. 다른 곳을 누르면 일어나요.', 2600); }
      else if (seat != null && !lie && !benchTold) { benchTold = true; toast('벤치에 앉았어요. 다른 곳을 누르면 일어나요.', 2600); }
    },
    onBenchFull: (lie) => toast(lie ? '다른 친구가 누워 있어요. 옆 선베드에 누워 볼까요?' : '벤치에 자리가 없어요. 다른 벤치에 앉아 볼까요?', 2400),
    // 열매 따 먹기 (상점에서 쓰는 열매와는 따로예요)
    onFruit: (what, name, kind) => {
      if (what === 'start') { setActivity('eat'); sfx.pop(); }
      else if (what === 'bite') { sfx.munch(); if (!munchSaid) { munchSaid = true; village.say('me', SHOUTS.yum); } }
      else if (what === 'done' && kind === 'dish') { setActivity(''); munchSaid = false; sfx.success(); toast(`${josa(name, '을', '를')} 맛있게 먹었어요! 만든 친구에게 고맙다고 말해 볼까요?`, 3200); }
      else if (what === 'done' && kind === 'npc') { setActivity(''); munchSaid = false; sfx.success(); toast(`${josa(npcSnackFrom || '마을 친구', '이', '가')} 준 ${josa(name, '을', '를')} 맛있게 먹었어요! 고맙다고 말해 볼까요?`, 3400); }
      else if (what === 'done' && kind === 'share') { setActivity(''); munchSaid = false; sfx.success(); toast(`친구가 키운 ${josa(name, '을', '를')} 맛있게 먹었어요! 나눠 준 친구에게 고맙다고 말해 볼까요?`, 3400); }
      else if (what === 'done') { setActivity(''); munchSaid = false; sfx.fruit(); treeSnack(name); }
      else if (what === 'stop') { setActivity(''); munchSaid = false; }
      else if (what === 'empty') toast('이 나무 열매는 다 땄어요. 조금 있으면 다시 열려요!', 2600);
    },
    onPet: (r) => { if (r.busy) return; petSound(r.kind, r.item); if (r.mine) showPetBar(r.item); },
    onRestPet: (info) => homeUI && homeUI.onRestPet(info),
    onTableDish: (table, slot) => homeUI && homeUI.onTableDish(table, slot), // 식탁에 차린 요리 (2026-12-09)
    onPetCare: (e) => onPetCare(e),
    onLeash: (it, was, why) => { if (petUI) petUI.onLeash(it, was, why); },
    onWalked: (it) => { if (petUI) petUI.onWalked(it); },
    onThunder: (v) => sfx.thunder(v),
    onBug: (i, kind) => onBug(i, kind),
    onNet: (on) => setActivity(on ? 'bug' : ''),
    onDig: (i) => onDig(i),
    onGbDig: (i) => onGbDig(i), // 진숲 갯벌 거품 구멍
    onCupDone: (id) => { const d = drinkById(id); if (d) toast(`${josa(d.name, '을', '를')} 다 마셨어요. 맛있었어요!`, 2400); }, // 진숲 쉼터 잔
    onDigging: (on) => setActivity(on ? 'dig' : ''),
    onDish: (i, d) => openDish(d),
    onVillager: (i) => openVillager(i),
    onShare: (i, d) => openShare(d),
    onBoom: (kind, c) => sfx.firework(kind, fwVol(c)),
    onFwLaunch: (item, x, z) => sfx.fwLaunch(fwVol({ x, z })),
    onSplash: () => sfx.splash(),
    onTubeBump: () => sfx.boing(),
    onSwim: (on) => onSwim(on),
    onRide: (n, why) => onRide(n, why),
    onStick: (k, x, y, dx, dy, run) => drawStick(k, x, y, dx, dy, run), // 걷기 손잡이
    stickHome: () => { const r = $('#stick').getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, // 바로 앞 판(9bf453f)의 world.js와 섞여 받은 기기에서도 손잡이가 움직이게 남겨 둔다. 며칠 뒤에 지워도 된다
    onTilt: (i) => { store.set('tilt', String(i)); drawTilt(i); },
    onWarp: (zone, go) => { if (zone === 'market' && store_) store_.load().catch(() => {}); if (zone === 'surf' && surfUI) surfUI.load().catch(() => {}); if (zone === 'snow' && snowUI) snowUI.load().catch(() => {}); warpCurtain(zone, go); }, // 구역 문: 화면을 덮고 옮긴 뒤 걷는다
    onWarpIn: (zone) => { if (zone === 'market' && store_) store_.load().catch(() => {}); if (zone === 'surf' && surfUI) surfUI.load().catch(() => {}); if (zone === 'snow' && snowUI) snowUI.load().catch(() => {}); warpCurtain(zone, null); }, // 함께 탄 관광버스가 구역 문을 지났다
    onBus: (on, why) => onBus(on, why), // 친구 관광버스에서 내렸다(on false) 또는 탄 채로 걸으려고 했다(on true, 'walk')
    onDrive: (m) => { if (oil) oil.drive(m); }, // 기름 (2026-12-25)
    onRideMove: (n, k) => { rideEngine(n); if (rideEng) rideEng.set(Math.min(1, k)); },
    onPlant: (id) => homeUI && homeUI.onPlant(id),
    onHomeItem: (id) => homeUI && homeUI.onHomeItem(id),
    onLightSwitch: (id, on) => { sfx.tap(); village.say('me', on ? '불을 켰어요' : '불을 껐어요'); }, // 방 벽 스위치 (2026-12-16)
    onSlide: (k) => homeUI && homeUI.onSlide(k), // 미끄럼틀: 'go' 미끄러지기 시작, 'done' 다 탔다
    onCritterSound: (kind, soft) => { if (kind === 'bird') sfx.tweet(); else if (kind === 'cat') sfx.meow(soft); else sfx.bark(soft); },
  });
  try {
    await village.init();
  } catch (e) {
    console.error('village.init', e); // 왜 못 열었는지 개발자 도구에서 볼 수 있게
    $('#loading').replaceChildren(h('p', {}, '이 기기에서는 3D 마을을 열 수 없어요.'), h('p', { class: 'small' }, '다른 태블릿이나 컴퓨터로 들어와 주세요.'));
    return;
  }
  $('#loading').hidden = true;
  window.kvInfo = () => ({ ...village.renderer.info.render, programs: village.renderer.info.programs.length });
  if (village.hillIsle) village.hillIsle.onTop = () => { sfx.success(); village.say('me', SHOUTS.yay); if (net) net.send('say', { p: 'yay' }); toast('진숲 언덕 꼭대기에 올랐어요!', 2400); };
  if (village.getbol) village.getbol.onTide = (k) => { if (state.features.getbol) onGbTide(k); }; // 진숲 갯벌 물때 알림
  if (DEMO) { window.kvEnter = (id) => village.enter(id); window.kvVillage = village; window.kvGames = () => ({ play3d, homeUI, openShop, modal, hide }); }
  maker = new Maker();
  const common = {
    rpc, getToken: token,
    onFruits: setFruits,
    onCelebrate: () => village.celebrate(),
    onSessionLost: sessionLost,
    onDone: (k) => { if (net) net.send('done', { k }); refreshToday(); },
  };
  memory = createMemory({
    ...common,
    onBoard: (cur) => { const ref = cur ? cur.ref : ''; if (ref !== boardRef) { boardRef = ref; village.setBoard(ref); } },
    onLoaded: (vs) => checkStamps(vs),
    onStamped: (id) => markStamped(id), // 연습 결과 화면에서 축하한 도장 (2026-12-21)
  });
  // 통독 등대와 묵상의 숲은 한 창에서 이어진다 (2026-12-26)
  qt = createQt({ ...common, features: () => state.features || {}, openStory: (day) => { setActivity('tongdok'); tongdok.open(day); } });
  tongdok = createTongdok({ ...common, onLit: (n) => village.setTdLit(n), openQt: (day) => { setActivity('qt'); qt.open(day); },
    openOld: () => { setActivity('copy'); copy.open(); } });
  copy = createCopy({ ...common, features: () => state.features || {} });
  const onlineFriends = () => [...online].map((id) => state.people.get(id)).filter(Boolean);
  hub = createPlayHub({
    getNet: () => net,
    getPerson: (id) => state.people.get(id),
    getMe: () => state.me && state.me.id,
    // 긴 줄넘기는 혼자 하는 줄넘기처럼 그날 말씀 활동을 하지 않아도 할 수 있다
    isBusy: (kind) => (!$('#maker').hidden || $('#hud').hidden || (hide && hide.active) || (photo && photo.active) ? true : kind !== 'jrteam' && kind !== 'photo' && !playOpen() ? 'locked' : false), // 네컷 사진관도 말씀 활동 없이
    onLockedInvite: (from, kind) => {
      const p = state.people.get(from);
      const bid = bgIdOf(kind);
      const what = bid ? BG_INFO[bid].name : { omok: '오목', ark: '방주 짝 맞추기', cook: '요리', hide: '숨바꼭질', dgn: '새벽 동굴 탐험', race: '레이싱 경주' }[kind] || '놀이';
      if (p) toast(`${josa(p.name, '이가', '가')} ${josa(what, '을', '를')} 같이 하재요. ${unlockHint()} 놀 수 있어요!`, 3800);
    },
    onAccept: (kind, session) => openGameWith(kind, session),
  });
  photo = createPhoto({
    v: village, hub, rpc, getToken: token, getMe: () => state.me, getPerson: (id) => state.people.get(id), onlineFriends,
    sendNet: (ev, p) => { if (net) net.send(ev, p); }, setActivity, onSessionLost: sessionLost, setFruits,
    getFruits: () => (state.me && Number.isFinite(state.me.fruits) ? state.me.fruits : null),
    onFramed: () => { if (homeUI) homeUI.reloadFrame(); },
    onPrinted: () => { if (net) net.send('art', { k: 'photo' }); },
    onWall: (list) => { if (village.photoStudio) village.photoStudio.setWall(list); },
  });
  art = createArt({ ...common, onShared: () => { if (net) net.send('art', {}); refreshWall(); }, onSaved: (b64) => { if (play3d) play3d.artSaved(b64); }, features: () => state.features });
  // 놀이는 창을 띄우지 않고 마을 안 그 자리에서 3D로 한다
  play3d = createPlay3D({
    village, rpc, getToken: token, onSessionLost: sessionLost, onCelebrate: () => village.celebrate(),
    setActivity, setScene, hub, onlineFriends, shout,
    onRare: (f) => { if (net) net.send('fish', { f }); },
    openArt: (start, onClose) => art.open(start, { onClose }),
    onDishShared: () => { if (net) net.send('dish', {}); dishAt = 0; refreshDishes(); },
    myId: () => state.me && state.me.id,
    features: () => state.features || {},
    personName: (id) => { const p = state.people.get(id); return p ? p.name : ''; },
    onOmokState: (st) => { if (net) net.send('ob', st); },
    getObserve: (id) => { const o = observes.get(id); return o && Date.now() - o.at < 30000 ? o.st : null; },
    watchable: () => watchableGames(),
    getMe: () => state.me,
    getPerson: (id) => state.people.get(id),
    sendNet: (ev, p) => { if (net) net.send(ev, p); },
    myRope: () => myRope(), pickRope: (cb) => openRopes(cb),
    // 레이싱 섬 경주: 산 탈것 번호들, 경주를 마치면 산 탈것으로 달렸으면 그 탈것을 다시 탄다
    myVehicles: () => { const last = ridingId() || (lastRide() || {}).id; return ownedVehicles().sort((a, b) => (b.id === last) - (a.id === last)); }, // 같은 칸이면 마지막에 탄 것부터
    afterRace: (c) => { const o = c && ownedVehicles().find((x) => x.id === c.id); if (o && village.canRide()) { village.setRide(o.n, '', o.code); drawRideBtn(); } },
    setFruits: (n) => setFruits(n),
  });
  // 숨바꼭질 섬: 술래 나무에서 시작한다 (놀이 마당처럼 그날 말씀 활동을 해야 열린다)
  hide = createHideGame({
    village, hub, rpc, getToken: token, getMe: () => state.me, getPerson: (id) => state.people.get(id), onlineFriends,
    setActivity, setScene, modal, playOpen, refreshToday, showLocked, onSessionLost: sessionLost, message, setFruits,
    send: (ev, p) => { if (net) net.send(ev, p); },
    features: () => state.features || {},
    beforeStart: () => { if (play3d && play3d.active) play3d.stop(); hideHint(); $('#sayPanel').hidden = true; },
  });
  village.decorateRemote = (r, act, hint) => play3d.decorateRemote(r, act, hint);
  makePetUI();
  homeUI = createHomeUI({
    village, rpc, getToken: token, getMe: () => state.me, features: () => state.features || {}, sfx, setActivity, message,
    openShop: (t, g) => openShop(t, g), openMaker: (first) => openMaker(first), openSheet, modal, onSessionLost: sessionLost, setFruits,
    cover: coverScreen, onlineFriends, sendHouseInvite: (id) => net && net.send('hinv', { to: id }), sendPiano: (p) => net && net.send('pn', p),
    openMail: () => (mailOk() ? openMail() : null),
    onCrops: (c) => setCrops(c), openBasket: () => openBasket(),
    onFed: (r) => food && food.fed(r), // 집 식탁 요리를 먹었을 때 배부름 표시 (2026-12-09)
    getFruits: () => (state.me && Number.isFinite(state.me.fruits) ? state.me.fruits : null),
    openCook: () => openGame('cook'),
    onShopData: (r) => { shopData = r; },
    nbr: { unseen: () => (nbr ? nbr.unseen() : 0), myNotes: () => nbr && nbr.myNotes(), leaveNote: (g) => nbr && nbr.leaveNote(g), refresh: () => nbr && nbr.load(true) },
    onlineIds: () => [...online], getPerson: (id) => state.people.get(id),
    myPets: () => myPets(), petName: (id) => petName(id), petWear: (id) => (petUI ? petUI.wearOf(id) : null), petSound: (k) => petSound(k),
  });
  // 이웃 마을: 아이들 집이 모두 모인 섬 (주인이 없어도 놀러 가고, 다녀간 인사를 남긴다)
  nbr = createNbrUI({
    village, rpc, getToken: token, getMe: () => state.me, features: () => state.features || {}, homeUI: () => homeUI,
    modal, openSheet, message, onSessionLost: sessionLost, sfx, onlineIds: () => [...online],
  });
  // 열매 은행: 보통 예금, 적금, 나눔 통장 (숫자와 규칙은 모두 서버가 정한다)
  bank = createBank({
    rpc, getToken: token, onFruits: setFruits, onSessionLost: sessionLost, openSheet,
    hasStocks: () => !!(state.features || {}).stocks, demo: DEMO, // 주식 창구 (2026-12-09)
    onGive: (n) => { if (net) net.send('nanum', { n }); logLine(state.me.village_name, `💝 나눔 통장에 열매 ${n}개`, true); },
    onReached: (g) => { const F = state.features; F.nanum = [...new Set([...(Array.isArray(F.nanum) ? F.nanum : []), g])]; village.setNanum(F.nanum); if (net) net.send('nanum', { r: 1 }); },
  });
  // 무역 항구: 다른 마을 배 주문, 오늘 시세 (숫자와 규칙은 모두 서버가 정한다)
  trade = createTrade({
    rpc, getToken: token, onFruits: setFruits, onCrops: (c) => setCrops(c), onSessionLost: sessionLost, openSheet,
    onDone: (o) => { if (net) net.send('trade', { t: o.town }); logLine(state.me.village_name, `⚓ ${o.town}의 주문을 다 채웠어요!`, true); },
  });
  // 청지기 헌금: 이번 주 번 열매의 십일조와 하나님 나라의 일 (드리면 빛이 나를 감싼다. 친구들에게는 알리지 않는다)
  tithe = createTithe({ rpc, getToken: token, onFruits: setFruits, onSessionLost: sessionLost, openSheet, onBless: () => { village.blessLight(); sfx.fruit(); } });
  // 마을 들판: 땅 사고 빌리기, 농사일, 농기구 가게 (숫자와 규칙은 모두 서버가 정한다)
  field = createField({ village, rpc, getToken: token, onFruits: setFruits, onCrops: (c) => setCrops(c), onSessionLost: sessionLost, openSheet, demo: DEMO, goPlace: (id) => goPlace(id) });
  // 마을 일터: 진숲 목공소, 진숲 전력, 마을 살림 장부, 고장 난 곳 고치기 (숫자와 규칙은 모두 서버가 정한다)
  works = createWorks({
    village, rpc, getToken: token, onFruits: setFruits, onSessionLost: sessionLost, openSheet, demo: DEMO, goPlace: (id) => goPlace(id),
    onAvatar: (av) => career && career.showAvatar(av), // 등급이 오르면 이름표를 새로 그린다
    enabled: () => !!(state.features || {}).works,
    jobSec: (id) => (jobwork ? jobwork.jobSec(id) : null),
    hasAir: () => !!(state.features || {}).air,
    hasFirms: () => !!(state.features || {}).firms, // 진숲 자동차, 진숲 건설, 진숲 조선소 (2026-12-08)
    hasBakery: () => !!(state.features || {}).bakery, // 진숲 빵집 통장
    goBakeryExport: () => { if (food) food.nextTab('export'); goPlace('bakery'); }, // 수출 빵 상자: 빵집에 가면 '수출' 칸을 먼저 연다
    onJobDone: (j, t) => { if (net) net.send('job', { s: j.spot }); logLine(state.me.village_name, t || `${WORK_KIND[j.kind].icon} ${j.kind === 'snow' ? `${workSpot(j.spot).name}의` : josa(workSpot(j.spot).name, '을', '를')} ${WORK_KIND[j.kind].done}`, true); },
  });
  // 진숲 비행장: 격납고(빌려 타기, 사기, 색), 관제탑(고리 코스 기록, 배지). 나는 것은 play3d.flight (숫자와 규칙은 서버가 정한다)
  air = createAir({
    village, rpc, getToken: token, onFruits: setFruits, onSessionLost: sessionLost, openSheet,
    enabled: () => !!(state.features || {}).air,
    flight: () => (play3d ? play3d.flight : null),
    ensureOpen: async () => { if (!playOpen()) await refreshToday(); if (!playOpen()) { showLocked(); return false; } return true; },
    beforeFly: () => { hideHint(); $('#sayPanel').hidden = true; },
    onRingDone: (ms, rec) => logLine(state.me.village_name, `⭕ 고리 코스를 ${fmtRing(ms)}에 다 지났어요${rec ? ' (내 새 기록)' : ''}`, true),
    openBank: () => { if (works && (state.features || {}).works) works.openCompany('air'); },
    meName: () => (state.me && state.me.village_name) || '',
  });
  // 바다거북 나루: 푸른바다거북 등에 타고 바다 헤엄치기, 바다 친구 도감, 바다 쓰레기 (숫자는 서버가 정한다)
  turtleUI = createTurtleUI({
    rpc, getToken: token, onSessionLost: sessionLost, openSheet,
    enabled: () => !!(state.features || {}).turtle,
    swim: () => (play3d ? play3d.swim : null),
    ensureOpen: async () => { if (!playOpen()) await refreshToday(); if (!playOpen()) { showLocked(); return false; } return true; },
    beforeSwim: () => { hideHint(); $('#sayPanel').hidden = true; },
    ownsTurtle: () => !!(shopData && shopData.items && shopData.items.pet_turtle > 0),
    turtleName: () => petName('pet_turtle'),
    openShopPets: () => { petTab = 'wild'; openShop('pet'); },
    onFound: (k) => logLine(state.me.village_name, `🐢 바닷속에서 ${SEA_KINDS[k].icon} ${josa(SEA_KINDS[k].name, '을', '를')} 만났어요!`, true),
  });
  // 진숲 서핑 해변: 파도타기, 서핑보드 가게, 파도 기록판 (2026-12-27). 파도를 타는 것은 play3d.surf (값과 기록은 서버가 정한다)
  surfUI = createSurfUI({
    village, rpc, getToken: token, onFruits: setFruits, onSessionLost: sessionLost, openSheet,
    enabled: () => !!(state.features || {}).surf,
    surf: () => (play3d ? play3d.surf : null),
    ensureOpen: async () => { if (!playOpen()) await refreshToday(); if (!playOpen()) { showLocked(); return false; } return true; },
    before: () => { hideHint(); $('#sayPanel').hidden = true; },
    onNews: (name) => { village.celebrate(); logLine(state.me.village_name, `🏄 새 서핑보드가 생겼어요: ${name}`, true); },
    openBank: () => { if (works && (state.features || {}).works) works.openCompany('ship'); },
    meName: () => (state.me && state.me.village_name) || '',
  });
  // 진숲 스키장: 종목 고르기, 장비 가게, 겨울 기록판 (2026-12-28). 눈 위를 달리는 것은 play3d.snow (값과 기록은 서버가 정한다)
  snowUI = createSnowUI({
    village, rpc, getToken: token, onFruits: setFruits, onSessionLost: sessionLost, openSheet,
    enabled: () => !!(state.features || {}).snow,
    snow: () => (play3d ? play3d.snow : null),
    ensureOpen: async () => { if (!playOpen()) await refreshToday(); if (!playOpen()) { showLocked(); return false; } return true; },
    before: () => { hideHint(); $('#sayPanel').hidden = true; },
    onNews: (name) => { village.celebrate(); logLine(state.me.village_name, `⛷️ 새 겨울 장비가 생겼어요: ${name}`, true); },
    openBank: () => { if (works && (state.features || {}).works) works.openCompany('wood'); },
    meName: () => (state.me && state.me.village_name) || '',
  });
  // 🥐 제빵사만 하는 일: 오늘의 빵 (2026-12-27)
  baker = createBaker({
    village, rpc, getToken: token, onFruits: setFruits, onFood: (r) => food && food.apply(r), onAvatar: (av) => career && career.showAvatar(av), onSessionLost: sessionLost, demo: DEMO,
    enabled: () => !!((state.features || {}).baker && (state.features || {}).bakery), goPlace: (id) => goPlace(id), close: () => modal.close(), say: (t) => village.say('me', t),
    onNews: (p) => { if (net) net.send('bk', p); },
    onBaked: (id, deco) => { village.celebrate(); logLine(state.me.village_name, `🥐 ${josa(breadName(id, deco), '을', '를')} 구워 진열대에 올렸어요`, true); },
  });
  // 🐦 직업마다 그 직업만 하는 일 (목수의 새집부터, 2026-12-27)
  jobwork = createJobwork({
    rpc, getToken: token, openSheet, onFruits: setFruits, onAvatar: (av) => career && career.showAvatar(av), onSessionLost: sessionLost, demo: DEMO,
    enabled: () => (state.features || {}).jobwork || [], goPlace: (id) => goPlace(id), say: (t) => village.say('me', t),
    shows: () => ({ wood: village.birdTree, car: village.carLot, power: village.lightYard, build: village.pathYard, ship: village.boatPier, oil: village.balloonField }),
    onNews: (p) => { if (net) net.send('jw', p); },
    onMade: (job, id) => { village.celebrate(); logLine(state.me.village_name, JOBWORK[job].log(id), true); },
  });
  // 🍞 배고픔과 먹기, 진숲 방앗간, 진숲 빵집 (숫자와 규칙은 서버가 정한다)
  food = createFood({
    baker,
    village, rpc, getToken: token, onFruits: setFruits, onCrops: (c) => setCrops(c), onSessionLost: sessionLost, openSheet,
    enabled: () => !!(state.features || {}).bakery, goPlace: (id) => goPlace(id), msgs: GIFT_MSGS,
    people: () => { const me = state.me && state.me.id; return [...state.people.values()].filter((q) => q.id !== me && q.name).map((q) => ({ ...q, online: online.has(q.id) }))
      .sort((a, b) => (b.online - a.online) || a.name.localeCompare(b.name, 'ko')); },
    drawFace: (cv, q) => drawFaceIcon(cv, normalizeAvatar(q.avatar)),
    onGave: (id, n, m) => { if (net) net.send('gift', { to: id, n, m }); logLine(state.me.village_name, `🍞 친구에게 빵 ${n}개를 나눠 주었어요`, true); },
    say: (t) => village.say('me', t),
    // 다른 나라 수출 빵 주문 (마을 일터의 빵 상자 일감)
    exportJobs: () => (works && (state.features || {}).export ? works.bakeJobs() : []), loadWorks: () => (works ? works.load().catch(() => {}) : Promise.resolve()),
    openExportJob: (spot) => works && works.openJob(spot), exportCard: (e) => (works ? works.exportCard(e) : null),
  });
  // ⛽ 기름통과 진숲 주유소 (2026-12-25)
  oil = createOil({
    village, rpc, getToken: token, onFruits: setFruits, onSessionLost: sessionLost, openSheet, enabled: () => !!(state.features || {}).oil, goPlace: (id) => goPlace(id),
    hasEngine: () => isEngine(village.ride) || ownedVehicles().some((x) => isEngine(x.n)), say: (t) => village.say('me', t), openShop: () => openShop('veh'),
  });
  // 🏪 진숲 장터와 내 가게 (2026-12-25)
  store_ = createStore({
    village, rpc, getToken: token, me: () => state.me && state.me.id, onFruits: setFruits, onCrops: (c) => setCrops(c), onSessionLost: sessionLost, openSheet,
    enabled: () => !!(state.features || {}).store, goPlace: (id) => goPlace(id), onFull: (r) => food && food.fed(r), say: (t) => village.say('me', t),
    onChange: (p) => { if (net) net.send('mkt', p || {}); },
  });
  // 🏫 진숲 직업학교 (2026-12-25): 직업과 작업복은 서버가 아바타에 적어 주므로, 바뀐 아바타를 받아 내 모습과 친구 화면을 새로 그린다
  career = createCareer({
    rpc, getToken: token, onFruits: setFruits, onSessionLost: sessionLost, openSheet, demo: DEMO, enabled: () => !!(state.features || {}).career, goPlace: (id) => goPlace(id),
    onAvatar: (av) => { if (!state.me) return; const was = (state.me.avatar || {}).job, now = (av || {}).job; if (was !== now) setTimeout(() => { if (jobwork) jobwork.load(); if (baker) baker.load(); }, 0); /* 직업이 바뀌면 그 직업만 하는 일도 바뀐다 */ state.me.avatar = av; village.setPlayer(av); village.setMyName(state.me.village_name, state.me.teacher); if (net) net.send('av', {}); updateHud(); },
    msgs: GIFT_MSGS,
    friends: () => [...state.people.values()].filter((q) => q.id !== (state.me && state.me.id) && q.name).map((q) => ({ id: q.id, name: q.name, avatar: q.avatar, online: online.has(q.id) })).sort((a, b) => (b.online - a.online) || a.name.localeCompare(b.name, 'ko')),
    onCraft: (id) => { village.celebrate(); logLine(state.me.village_name, `🧰 ${josa(HOME_ITEMS[id].name, '을', '를')} 만들었어요`, true); },
    onGift: (to, id, msg) => { if (net) net.send('gift', { to, n: 0, m: msg, p: id }); village.celebrate(); },
    onCert: (id) => { village.celebrate(); logLine(state.me.village_name, `📜 ${CAREERS[id].name} 자격증을 받았어요`, true); if (works) works.load().catch(() => {}); },
  });
  // 📈 마을 물가판: 회사들의 오늘 장사와 지난 7일 이익, 마을 세금, 오늘 작물 시세 (숫자는 서버가 셈한 것 그대로)
  econ = createEcon({
    rpc, getToken: token, openSheet, close: () => modal.close(), works, features: () => state.features || {}, onSessionLost: sessionLost,
    openMarket: () => goPlace('harbor_market'),
    openCompany: (id) => { if (works) works.openCompany(id); },
  });
  // 🎯 오늘 미션(예전 이름 바로가기): 오늘 할 일과 자주 쓰는 창을 한곳에 (은행·헌금·가방·상점·일자리·물가판은 그 자리에서 열고, 놀이하는 곳은 걸어간다)
  quick = createQuick({
    openSheet, close: () => modal.close(), missions: todayMissions,
    fruits: () => (state.me && Number.isInteger(state.me.fruits) ? state.me.fruits : null),
    groups: () => quickGroups(),
  });
  // 🔔 알림판: 오늘 할 일, 새 소식, 선생님 공지
  notice = createNoticeBoard({ openSheet, close: () => modal.close(), rpc, getToken: token, features: () => state.features || {}, missions: todayMissions, onSessionLost: sessionLost });
  // 마을 지도: 어디에 무엇이 있고 무엇을 할 수 있는지 (누르면 그곳으로 걸어간다)
  guide = createGuide({
    village, openSheet, toast,
    ctx: () => ({ features: state.features || {}, today: state.today || {}, verse: memory ? memory.current() : null, open: playOpen(), hint: unlockHint(), opens: opensNow(), people: state.people, me: state.me, fieldPlots: field && field.data ? field.data.plots : null, worksJobs: works && works.data && (state.features || {}).works ? works.data.jobs : null }),
    close: () => modal.close(),
    isGuest: () => !!(homeUI && homeUI.guest),
    before: async () => { modal.close(); if (village.atHome) await homeUI.exit(); },
    findFriend: (id) => findFriend(id),
  });
  bindUi();
  if (state.token) {
    try {
      await loadMe();
      return afterLogin();
    } catch (e) {
      if (e.code !== 'SESSION') toast(message(e));
      state.token = null;
      store.del('token');
    }
  }
  showLogin();
}

function bindUi() {
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await login($('#loginId').value, $('#loginPin').value);
  });
  $('#demoGo').addEventListener('click', () => login('체험', '1234'));
  $('#joinOpen').addEventListener('click', () => showJoin(true));
  $('#joinBack').addEventListener('click', () => showJoin(false));
  $('#tvOpen').addEventListener('click', () => showTeacherLogin(true));
  $('#tvBack').addEventListener('click', () => showTeacherLogin(false));
  $('#tvForm').addEventListener('submit', (e) => { e.preventDefault(); teacherEnter(); });
  $('#joinForm').addEventListener('submit', (e) => { e.preventDefault(); join(); });
  $('#promptBtn').addEventListener('click', () => {
    const id = $('#prompt').dataset.id;
    if (id) village.enter(id);
  });
  $('#btnStamps').addEventListener('click', () => openHouse(() => memory.open(), 'memory'));
  $('#btnDress').addEventListener('click', () => openMaker(false));
  $('#btnBag').addEventListener('click', () => openBag());
  $('#btnOut').addEventListener('click', askLogout);
  $('#btnSay').addEventListener('click', toggleSay);
  $('#btnView').addEventListener('click', () => village.resetView());
  $('#btnZoomIn').addEventListener('click', () => village.zoomStep(-1));
  $('#btnZoomOut').addEventListener('click', () => village.zoomStep(1));
  $('#btnMap').addEventListener('click', () => village.toggleMap());
  $('#btnTilt').addEventListener('click', () => { sfx.pop(); village.nextTilt(); toast(['낮은 시점이에요. 하늘과 지평선이 보여요.', '보통 시점이에요.', '위에서 내려다보는 시점이에요.'][village.tilt], 1500); });
  $('#btnGuide').addEventListener('click', () => {
    $('#btnGuide').classList.remove('fresh');
    try { localStorage.setItem('kv.guideSeen', '1'); } catch (e) { /* 그대로 */ }
    $('#sayPanel').hidden = true;
    guide.open();
  });
  try { if (!localStorage.getItem('kv.guideSeen')) $('#btnGuide').classList.add('fresh'); } catch (e) { /* 그대로 */ }
  setupPad();
  setupFold();
  $('#onlineCount').addEventListener('click', () => openFriends());
  $('#btnSound').addEventListener('click', () => openSoundSheet());
  $('#modalClose').addEventListener('click', () => modal.close());
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') modal.close(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (modal.isOpen) modal.close(); else $('#sayPanel').hidden = true; }
    // Q: 오늘 미션 (글을 쓰는 중이거나 놀이 중이면 열지 않는다)
    if ((e.key === 'q' || e.key === 'Q' || e.code === 'KeyQ') && !e.ctrlKey && !e.metaKey && !e.altKey && quick && state.me && !modal.isOpen && !$('#btnQuick').hidden
      && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && !document.body.classList.contains('in-game') && $('#hud') && !$('#hud').hidden) { e.preventDefault(); quick.open(); }
  });
  // 말하기 판: 글 쓰기(선생님이 켰을 때)와 정해진 말, 이모티콘
  const panel = $('#sayPanel');
  const input = h('input', { id: 'chatInput', type: 'text', maxlength: CHAT_MAX, autocomplete: 'off', enterkeyhint: 'send', placeholder: '친구들에게 할 말 (선생님도 볼 수 있어요)', 'aria-label': '친구들에게 할 말' });
  const form = h('form', { id: 'chatForm', class: 'say-write', hidden: true },
    input, h('button', { class: 'btn btn-go btn-small', type: 'submit', 'data-quiet': '' }, '보내기'));
  form.addEventListener('submit', (e) => { e.preventDefault(); sendChat(); });
  panel.replaceChildren(
    form,
    h('div', { class: 'say-phrases' }, Object.entries(PHRASES).map(([id, t]) => h('button', { class: 'say-btn', type: 'button', 'data-quiet': '', onclick: () => say(id) }, t))),
    h('div', { class: 'say-emotes' }, Object.entries(EMOTES).map(([id, t]) => h('button', { class: 'say-emo', type: 'button', 'data-quiet': '', 'aria-label': id, onclick: () => say(id) }, t))));
}

// 글 대화: 서버가 다듬은 글(거친 말, 전화번호, 주소를 가린 글)만 친구들에게 보낸다
let chatSending = false;
function showChatInput(on) {
  state.chatOpen = !!on;
  $('#chatForm').hidden = !on;
}
async function sendChat() {
  const input = $('#chatInput');
  const text = cleanChat(input.value);
  if (!text || chatSending) return;
  chatSending = true;
  try {
    const r = await rpc('kids_chat_send', { p_token: token(), p_text: input.value });
    const t = cleanChat(r && r.text);
    if (!t) return;
    input.value = '';
    input.blur();
    $('#sayPanel').hidden = true; // 보내면 말하기 판을 닫는다
    village.say('me', t);
    sfx.pop();
    logLine(state.me.village_name, t, true);
    if (net) net.send('chat', { m: t });
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    if (e.code === 'CHAT_OFF') showChatInput(false);
    toast(message(e));
  } finally { chatSending = false; }
}

function toggleSay() {
  const p = $('#sayPanel');
  p.hidden = !p.hidden;
  if (!p.hidden) {
    rpc('kids_chat_open').then(showChatInput).catch(() => {});
    if (state.chatOpen && matchMedia('(pointer: fine)').matches) setTimeout(() => $('#chatInput').focus({ preventScroll: true }), 50);
  }
}

// 놀이기구에서 외치기: 내 머리 위 말풍선과 친구들에게만 (대화 기록에는 남기지 않는다)
function shout(id) {
  const text = SHOUTS[id] || EMOTES[id];
  if (!text) return;
  village.say('me', text);
  sfx.pop();
  if (net) net.send('say', { p: id });
}

function say(id) {
  const text = PHRASES[id] || EMOTES[id];
  if (!text) return;
  $('#sayPanel').hidden = true;
  village.say('me', text);
  sfx.pop();
  logLine(state.me.village_name, text, true);
  if (net) net.send('say', { p: id });
}

const SOUND_LABEL = { all: '소리', sfx: '음악 끔', off: '소리 끔' };
function drawSoundBtn() {
  const b = $('#btnSound');
  if (!b) return;
  const m = soundMode();
  b.classList.toggle('muted', m !== 'all');
  b.setAttribute('aria-label', `소리 설정: ${SOUND_LABEL[m]}`);
  b.lastChild.textContent = SOUND_LABEL[m];
}

// 소리 창: 음악과 효과음 켜고 끄기, 배경음악 고르기 (2027-01-02 건의 192번)
function openSoundSheet() {
  const body = h('div', { class: 'talk snd' });
  const draw = () => {
    const m = soundMode(), now = trackPicked();
    const opt = (on, name, desc, run) => h('button', { class: 'snd-opt', type: 'button', 'aria-pressed': String(on), onclick: () => { run(); drawSoundBtn(); draw(); } },
      h('b', {}, name), desc ? h('small', {}, desc) : null);
    body.replaceChildren(
      h('section', { class: 'bank-sec' }, h('h3', {}, '소리 켜고 끄기'), h('div', { class: 'snd-modes' },
        opt(m === 'all', '모두 켜기', '', () => setSoundMode('all')),
        opt(m === 'sfx', '음악만 끄기', '', () => setSoundMode('sfx')),
        opt(m === 'off', '모두 끄기', '', () => setSoundMode('off')))),
      h('section', { class: 'bank-sec' }, h('h3', {}, '배경음악 고르기'), h('div', { class: 'snd-list' },
        opt(now === 'auto', '철 따라 저절로', '성탄절 무렵에는 ‘마을 길의 아침’, 다른 때에는 ‘늘 듣던 마을 음악’이 나와요.', () => pickTrack('auto')),
        ...TRACKS.map((t) => opt(now === t.id, t.name, t.desc, () => pickTrack(t.id))))),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '다 골랐어요')));
  };
  draw();
  openSheet('🎵 소리', body, 'talk-sheet');
}

function logLine(name, text, mine) {
  const log = $('#chatLog');
  const line = h('p', { class: mine ? 'me' : '' }, h('b', {}, name), ' ', text);
  log.append(line);
  while (log.children.length > 6) log.firstChild.remove();
  setTimeout(() => line.classList.add('old'), 14000);
}

async function login(id, pin) {
  const err = $('#loginErr');
  err.textContent = '';
  if (!id.trim() || !pin) { err.textContent = '아이디와 비밀번호를 써 주세요.'; return; }
  const btn = $('#loginGo');
  btn.disabled = true;
  btn.textContent = '들어가는 중…';
  try {
    const res = await rpc('kids_login', { p_login_id: id, p_pin: pin });
    if (!res || !res.ok) { err.textContent = message({ code: res && res.error }); return; }
    state.token = res.token;
    store.set('token', res.token);
    await loadMe();
    $('#loginPin').value = '';
    afterLogin();
  } catch (e) {
    err.textContent = message(e);
  } finally {
    btn.disabled = false;
    btn.textContent = '마을로 들어가기';
  }
}

async function loadMe() {
  state.me = await rpc('kids_me', { p_token: token() });
  takeMyPets(state.me);
}

function afterLogin() {
  $('#login').hidden = true;
  if (!state.me.avatar || !state.me.village_name) openMaker(true);
  else enterVillage(true);
}

// ---------- 선생님으로 들어가기 ----------
// 선생님 아이디와 비밀번호로 확인한 뒤, 그 선생님의 마을 주민으로 들어간다 (처음이면 서버가 주민을 만들고 열매 100개를 준다).
// 선생님 화면 로그인은 이 기기에 남기지 않는다 (마을 주민으로만 들어온다).
function showTeacherLogin(on) {
  $('#loginForm').hidden = on;
  $('#joinForm').hidden = true;
  $('#tvForm').hidden = !on;
  $('#tvErr').textContent = '';
  $('#tvDemoNote').hidden = !DEMO;
  setTimeout(() => $(on ? '#tvId' : '#loginId').focus({ preventScroll: true }), 50);
}

async function teacherEnter() {
  const err = $('#tvErr');
  err.textContent = '';
  const id = $('#tvId').value.trim(), pw = $('#tvPw').value;
  if (!id || !pw) { err.textContent = '선생님 아이디와 비밀번호를 써 주세요.'; return; }
  const btn = $('#tvGo');
  btn.disabled = true;
  btn.textContent = '들어가는 중…';
  try {
    const r = await rpc('kids_teacher_login', { p_login_id: id, p_password: pw });
    if (!r || !r.ok) {
      err.textContent = r && r.error === 'LOCKED' ? '여러 번 틀려서 15분 동안 잠겼어요.' : message({ code: r && r.error });
      return;
    }
    let res;
    try { res = await rpc('kids_t_village_enter', { p_token: r.token }); }
    finally { rpc('kids_logout', { p_token: r.token }).catch(() => { /* 저절로 끝난다 */ }); }
    state.token = res.token;
    store.set('token', res.token);
    await loadMe();
    $('#tvPw').value = '';
    showTeacherLogin(false);
    state.welcomeFruits = !!res.new;
    afterLogin();
  } catch (e) {
    err.textContent = message(e);
  } finally {
    btn.disabled = false;
    btn.textContent = '마을로 들어가기';
  }
}

// ---------- 직접 가입 ----------
function showJoin(on) {
  $('#loginForm').hidden = on;
  $('#joinForm').hidden = !on;
  $('#joinErr').textContent = '';
  $('#joinDemoNote').hidden = !DEMO;
  if (on) setTimeout(() => $('#joinCode').focus({ preventScroll: true }), 50);
  else setTimeout(() => $('#loginId').focus({ preventScroll: true }), 50);
}

async function join() {
  const err = $('#joinErr');
  err.textContent = '';
  const v = (id) => $(id).value.trim();
  if (!v('#joinCode')) { err.textContent = '가입 코드를 써 주세요.'; return; }
  if (!v('#joinName')) { err.textContent = '이름을 써 주세요.'; return; }
  if (!$('#joinBirth').value) { err.textContent = '생년월일을 골라 주세요.'; return; }
  if (!/^[가-힣A-Za-z0-9_]{2,12}$/.test(v('#joinId'))) { err.textContent = message({ code: 'BAD_LOGIN_ID' }); return; }
  if (!/^[0-9]{4,6}$/.test($('#joinPin').value)) { err.textContent = message({ code: 'BAD_PIN' }); return; }
  if ($('#joinPin').value !== $('#joinPin2').value) { err.textContent = '비밀번호 두 개가 서로 달라요.'; return; }
  if (!$('#joinAgree').checked) { err.textContent = message({ code: 'NO_AGREE' }); return; }
  const btn = $('#joinGo');
  btn.disabled = true;
  btn.textContent = '가입하는 중…';
  try {
    const res = await rpc('kids_signup', { p_code: v('#joinCode'), p_login_id: v('#joinId'), p_pin: $('#joinPin').value,
      p_name: v('#joinName'), p_birthdate: $('#joinBirth').value, p_agree: true });
    if (!res || !res.ok) { err.textContent = message({ code: res && res.error }); return; }
    state.token = res.token;
    store.set('token', res.token);
    await loadMe();
    for (const id of ['#joinCode', '#joinName', '#joinBirth', '#joinId', '#joinPin', '#joinPin2']) $(id).value = '';
    $('#joinAgree').checked = false;
    showJoin(false);
    toast(`가입했어요! 아이디는 ${josa(state.me.login_id, '이에요', '예요')}. 잊지 않게 적어 두세요.`, 4200);
    afterLogin();
  } catch (e) {
    err.textContent = message(e);
  } finally {
    btn.disabled = false;
    btn.textContent = '가입하고 마을로!';
  }
}

function showLogin() {
  stopHere();
  if (play3d) play3d.stop();
  if (hide) hide.quit(true);
  if (homeUI) homeUI.reset();
  $('#btnView').hidden = true;
  stopNet();
  stopMusic();
  rpc('kids_signup_open').then((open) => { $('#joinOpen').hidden = !open; }).catch(() => { $('#joinOpen').hidden = true; });
  village.setMode('idle');
  $('#hud').hidden = true;
  $('#prompt').hidden = true;
  $('#hint').hidden = true;
  $('#sayPanel').hidden = true;
  $('#chatLog').replaceChildren();
  $('#login').hidden = false;
  setTimeout(() => $('#loginId').focus({ preventScroll: true }), 50);
}

async function refreshToday() {
  const was = playOpen();
  try { state.today = await rpc('kids_today', { p_token: token() }); } catch (e) { return; }
  if (tdSync(state.today)) return; // 켜 둔 채 2027년 1월 1일이 되었으면 통독 등대가 있는 마을로 새로 연다
  if (TD_ON && state.today) {
    const t = state.today;
    village.setTdLit(t.tongdok ? t.tongdok.lit : 0, !t.tongdok);
    if (t.today < '2027-01-03') t.theme = null; // 새해 첫 주의 주제는 필사 이야기 제목이라 통독을 시작한 뒤에는 보이지 않게
  }
  if (!was && playOpen() && state.todayChecked) {
    toast('놀이 마당이 열렸어요! 남쪽 놀이 마당에서 친구들과 놀아요', 3800);
    setTimeout(() => sfx.fruit(), 600);
  }
  if (!state.todayChecked) setTimeout(showQtNudge, 4500);
  state.todayChecked = true;
  if (quick) setTimeout(() => quick.refresh(true), 1500); // 오늘 미션 단추의 남은 수
}

// ---------- 마을에 있다고 알리기 (집 잠그기) ----------
// 잠가 둔 집은 주인이 마을에 있을 때만 친구가 들어올 수 있다. 서버는 이 알림을 2분 30초까지 '마을에 있다'로 본다 (kids_here)
let hereTimer = 0;
function startHere() {
  stopHere();
  const ping = () => {
    if (!state.me || !state.token || $('#hud').hidden) return;
    rpc('kids_here', { p_token: token() }).catch((e) => { if (e.code === 'SESSION') sessionLost(); });
  };
  ping();
  hereTimer = setInterval(ping, 60000);
}
function stopHere() { clearInterval(hereTimer); hereTimer = 0; }

// ---------- 선생님 도장 알림 ----------
// 선생님이 선생님 화면에서 도장을 찍으면, 마을에 있는 아이 화면에 1분 안에 알린다 (40초마다 도장판을 다시 읽는다)
let boardRef = null, stampTimer = 0;
function startStampWatch() {
  clearInterval(stampTimer);
  stampTimer = setInterval(() => {
    if (!state.me || document.hidden || $('#hud').hidden) return;
    memory.load().catch(() => { /* 다음에 */ });
  }, 40000);
}
// 연습 결과 화면에서 이미 축하한 도장은 마을 알림에서 뺀다
function markStamped(id) {
  const me = state.me && state.me.id;
  if (!me) return;
  const key = `kv.stamped.${me}`;
  try {
    const before = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(before) && !before.includes(id)) localStorage.setItem(key, JSON.stringify([...before, id]));
  } catch (e) { /* 이 기기에 남기지 못하면 알림이 한 번 더 뜰 뿐이다 */ }
}
function checkStamps(vs) {
  const me = state.me && state.me.id;
  if (!me || !Array.isArray(vs)) return;
  const key = `kv.stamped.${me}`;
  const now = vs.filter((v) => v.passed).map((v) => v.id);
  let before = null;
  try { before = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { before = null; }
  try { localStorage.setItem(key, JSON.stringify(now)); } catch (e) { /* 이 기기에 남기지 못해도 괜찮다 */ }
  if (!Array.isArray(before)) return; // 이 기기에서 처음 읽은 것: 기억만 해 둔다
  const fresh = vs.filter((v) => v.passed && !before.includes(v.id));
  if (!fresh.length) return;
  confetti();
  sfx.success();
  village.celebrate();
  const got = fresh.reduce((a, v) => a + (Number.isInteger(v.stamp_fruits) ? v.stamp_fruits : REWARD.stamp), 0); // 도장마다 그때 받은 열매
  // 세 번 연습했거나 90점 이상이라 저절로 찍힌 도장(auto, 2026-12-21)과 선생님이 찍어 준 도장은 알림 글이 다르다
  const auto = fresh.every((v) => v.auto), teacher = fresh.every((v) => !v.auto);
  toast(fresh.length === 1
    ? (auto ? `열심히 연습해서 ${fresh[0].ref} 말씀에 빨간 도장이 찍혔어요! 열매 ${got}개를 받았어요.` : `선생님이 ${fresh[0].ref} 말씀에 도장을 찍어 주셨어요! 열매 ${got}개를 받았어요.`)
    : auto ? `열심히 연습해서 말씀 ${fresh.length}개에 빨간 도장이 찍혔어요! 열매 ${got}개를 받았어요.`
      : teacher ? `선생님이 말씀 ${fresh.length}개에 도장을 찍어 주셨어요! 열매 ${got}개를 받았어요.`
        : `말씀 ${fresh.length}개에 빨간 도장이 찍혔어요! 열매 ${got}개를 받았어요.`, 5200);
  refreshFruits();
}

// 놀이 마당: 그날 암송·묵상·필사 가운데 하나라도 마쳐야 열린다
const playOpen = () => !!(state.today && state.today.cleared);
const GAMES = {
  fish: () => play3d.fishing(), sea: () => play3d.seaFishing(), omok: () => play3d.omokMenu(), cook: () => play3d.cookMenu(), art: () => play3d.easel(),
  skip: () => play3d.skipping(), ark: () => play3d.arkMenu(),
  ferris: () => play3d.ride('ferris'), viking: () => play3d.ride('viking'), carousel: () => play3d.ride('carousel'), bumper: () => play3d.ride('bumper'), coaster: () => play3d.ride('coaster'),
  // 보드게임 섬 탁자 여섯 (문 이름 bg_fruit 등)
  ...Object.fromEntries(BG_IDS.map((id) => [bgKind(id), () => play3d.boardOpen(id)])),
};
let benchTold = false, munchSaid = false, jumpSent = 0;
// 불꽃 소리 크기: 내 주민에게서 멀수록 작게 (가까우면 1, 45m쯤이면 0.3)
function fwVol(c) {
  const p = village && village.playerPos();
  if (!c || !p) return 0.9;
  return Math.max(0.3, Math.min(1, 1.15 - Math.hypot(p.x - c.x, p.z - c.z) / 45));
}

// 화면 가장자리에서 단추들이 차지한 너비 (지도 보기에서 섬을 그 안쪽에 맞춘다)
function measureSafe() {
  const W = innerWidth, H = innerHeight;
  const s = { top: 12, bottom: 12, left: 12, right: 12 };
  const seen = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? r : null; };
  for (const sel of ['#hud .plate', '#hud .hud-btns', '#gameUi .g-top', '#gameUi .g-bottom']) {
    for (const el of document.querySelectorAll(sel)) {
      const r = seen(el);
      if (!r) continue;
      if (r.bottom < H * 0.45) s.top = Math.max(s.top, r.bottom + 8);
      else if (r.top > H * 0.55) s.bottom = Math.max(s.bottom, H - r.top + 8);
    }
  }
  const ctl = seen($('#viewCtl'));
  // 오른쪽 단추 줄: 세로면 오른쪽을, 낮은 가로 화면에서 가로로 놓였으면 위쪽을 비운다
  if (ctl && ctl.width > ctl.height) s.top = Math.max(s.top, ctl.bottom + 8);
  else if (ctl) s.right = Math.max(s.right, W - ctl.left + 8);
  return s;
}

// ---------- 오른쪽 단추 줄 숨기기 (2026-12-25, 목사님) ----------
// 손잡이를 누르면 오늘 미션·알림·마을 지도·시점·가까이와 멀리·마을 전체 단추(컴퓨터와 태블릿은 우산·줄넘기도)가 숨고 손잡이만 가장자리에 남는다.
// 달리기와 점프는 걷는 데 쓰니 그대로 둔다. 고른 것은 이 기기에 남는다. 숨긴 동안 새 미션이나 알림이 있으면 손잡이에 빨간 점이 뜬다.
function setupFold() {
  const box = $('#viewCtl'), b = $('#btnFold');
  const set = (off) => {
    document.body.classList.toggle('vc-off', off);
    b.setAttribute('aria-expanded', off ? 'false' : 'true');
    b.title = off ? '오른쪽 단추 꺼내기' : '오른쪽 단추 숨기기';
    b.setAttribute('aria-label', b.title);
    b.querySelector('span').textContent = off ? '단추' : '숨기기';
  };
  const dot = () => {
    const has = [...box.querySelectorAll('.nb-badge')].some((n) => !n.hidden && !n.classList.contains('all') && !n.closest('.zc').hidden);
    if (has !== b.classList.contains('has')) b.classList.toggle('has', has);
  };
  set(store.get('vc_off') === '1');
  dot();
  new MutationObserver(dot).observe(box, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  b.addEventListener('click', () => {
    const off = !document.body.classList.contains('vc-off');
    sfx.pop();
    set(off);
    store.set('vc_off', off ? '1' : '0');
    if (off) toast("오른쪽 단추를 숨겼어요. 가장자리의 '단추'를 누르면 다시 나와요.", 2600);
  });
}

// ---------- 휴대폰 정돈 ----------
// 손가락 기기의 좁은 세로 화면(560px 이하)이나 낮은 가로 화면(500px 이하)에서는 body.tidy를 켠다:
// 메뉴 단추 여섯(도장판, 가방, 꾸미기, 소리, 나가기)과 우산·줄넘기는 오른쪽 위 '메뉴' 안으로 접고, 말하기만 밖에 둔다(index.html).
function setupTidy() {
  const menuBtn = $('#btnMenu');
  const apply = () => {
    const on = document.documentElement.classList.contains('touch') && (innerWidth <= 560 || innerHeight <= 500);
    document.body.classList.toggle('tidy', on);
    if (!on) setMenu(false);
  };
  apply();
  addEventListener('resize', apply);
  menuBtn.addEventListener('click', () => { sfx.pop(); setMenu(!document.body.classList.contains('menu-open')); });
  // 메뉴 안 우산·줄넘기는 원래 단추를 대신 누른다 (원래 단추는 정돈된 화면에서 숨어 있다)
  $('#btnMUmb').addEventListener('click', () => { $('#btnUmb').click(); setMenu(false); });
  $('#btnMRope').addEventListener('click', () => { setMenu(false); $('#btnRope').click(); });
  for (const id of ['btnSay', 'btnStamps', 'btnBag', 'btnDress', 'btnOut']) $('#' + id).addEventListener('click', () => setMenu(false));
  // 메뉴 밖을 누르면 접는다
  document.addEventListener('pointerdown', (e) => {
    if (document.body.classList.contains('menu-open') && !e.target.closest('.hud-btns')) setMenu(false);
  }, true);
}
function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  const b = $('#btnMenu');
  b.setAttribute('aria-expanded', open ? 'true' : 'false');
  b.setAttribute('aria-label', open ? '메뉴 접기' : '메뉴 펴기');
  b.querySelector('.m-lab').textContent = open ? '접기' : '메뉴';
  if (!open) return;
  // 지금 쓸 수 있는 것만 보인다 (수영 중, 집 안, 놀이 중에는 원래 단추처럼 감춘다)
  const can = (el) => getComputedStyle(el).display !== 'none';
  $('#btnMUmb').hidden = !can($('#btnUmb'));
  $('#btnMUmb').setAttribute('aria-pressed', $('#btnUmb').getAttribute('aria-pressed') || 'false');
  $('#btnMRope').hidden = !can($('#btnRope'));
}

// ---------- 휴대폰·태블릿: 방향 단추(8방향)와 점프 ----------
// 방향 단추는 화살표 자판을 누른 것처럼 알린다. 그래서 마을 걷기와 범퍼카가 같은 단추로 움직인다.
function setupPad() {
  const touch = matchMedia('(pointer: coarse)').matches;
  document.documentElement.classList.toggle('touch', touch);
  const pad = $('#pad');
  const CODE = { u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight' };
  const OCT = { 0: 'r', 1: 'rd', 2: 'd', 3: 'dl', 4: 'l', '-4': 'l', '-3': 'lu', '-2': 'u', '-1': 'ur' };
  let held = new Set(), pid = null;
  const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
  const setDirs = (next) => {
    for (const k of held) if (!next.has(k)) send('keyup', CODE[k]);
    for (const k of next) if (!held.has(k)) send('keydown', CODE[k]);
    held = next;
    for (const b of pad.querySelectorAll('[data-d]')) b.classList.toggle('on', held.has(b.dataset.d));
  };
  const dirsAt = (e) => {
    const r = pad.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    if (Math.hypot(x, y) < 0.2) return new Set(); // 가운데는 멈춤
    return new Set(OCT[Math.round(Math.atan2(y, x) / (Math.PI / 4))]);
  };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pid = e.pointerId;
    try { pad.setPointerCapture(pid); } catch (err) { /* 그대로 */ }
    setDirs(dirsAt(e));
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === pid) setDirs(dirsAt(e)); });
  const release = (e) => { if (!e || e.pointerId === pid) { pid = null; setDirs(new Set()); } };
  pad.addEventListener('pointerup', release);
  pad.addEventListener('pointercancel', release);
  pad.addEventListener('lostpointercapture', release);
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => release());
  window.addEventListener('resize', () => { if (document.body.classList.contains('map-view')) village.setSafe(measureSafe()); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  // 달리기 단추: 누르면 켜지고 다시 누르면 꺼진다 (기기에 기억)
  const runBtn = $('#btnRun');
  const setRun = (on, say = false) => {
    village.setRunning(on);
    runBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    store.set('run', on ? '1' : '0');
    if (say) toast(on ? '달리기! 이제 빨리 달려요. 다시 누르면 걸어요.' : '이제 천천히 걸어요.', 1800);
  };
  setRun(store.get('run') === '1');
  runBtn.addEventListener('click', () => {
    if (document.body.classList.contains('hungry')) { sfx.bonk(); toast('배가 고파서 달릴 힘이 없어요. 빵을 먹으면 다시 달려요! (위쪽 배 그림을 눌러요)', 2600); return; }
    setRun(!village.running, true); sfx.pop();
  });
  runBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  // 우산 단추: 누르면 펴고 다시 누르면 접는다. 무늬와 색은 옷장의 '우산' 칸에서 고른다
  $('#btnUmb').addEventListener('click', () => {
    const on = !village.umbrellaOn;
    setUmbrella(on);
    sfx.pop();
    toast(on ? '☂️ 우산을 폈어요! 다시 누르면 접어요. 무늬는 옷장(꾸미기)의 \'우산\' 칸에서 바꿔요.' : '우산을 접었어요.', on ? 3000 : 1600);
  });
  $('#btnUmb').addEventListener('contextmenu', (e) => e.preventDefault());
  // 줄넘기 단추: 마을 길 어디서나 그 자리에서 줄넘기를 한다 (기록 세우기)
  $('#btnRope').addEventListener('click', () => {
    sfx.pop();
    const r = play3d.jumpRope();
    if (r && !r.ok && r.why) toast(r.why, 2200);
  });
  $('#btnRope').addEventListener('contextmenu', (e) => e.preventDefault());
  setupTidy();
  setupSecondTap();
  const jump = $('#btnJump');
  jump.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    jump.classList.add('on');
    village.jump();
  });
  const up = () => jump.classList.remove('on');
  jump.addEventListener('pointerup', up);
  jump.addEventListener('pointercancel', up);
  jump.addEventListener('pointerleave', up);
  jump.addEventListener('contextmenu', (e) => e.preventDefault());
}
// 걷기 손잡이를 잡은 채 다른 손가락으로 단추를 누를 때: 브라우저는 두 번째 손가락에 click을 만들어 주지 않아서 대신 누른다
function setupSecondTap() {
  const held = new Map();
  let last = null;
  const btnAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest('button'); };
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !e.isPrimary && village && village.stick) { const b = e.target.closest('button'); if (b) held.set(e.pointerId, b); } }, true);
  document.addEventListener('pointerup', (e) => {
    const b = held.get(e.pointerId);
    if (!held.delete(e.pointerId) || b.disabled || btnAt(e) !== b) return;
    b.click();
    last = { b, t: performance.now() };
  }, true);
  document.addEventListener('pointercancel', (e) => held.delete(e.pointerId), true);
  // 어떤 브라우저가 click도 따로 만들어 주면 두 번 눌리지 않게 그것은 버린다
  document.addEventListener('click', (e) => { if (e.isTrusted && last && last.b.contains(e.target) && performance.now() - last.t < 500) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
// 새벽 동굴: 하나님의 전신갑주를 입고 들어가는 동굴 (놀이 마당처럼 그날 말씀 활동을 해야 열린다)
async function openDungeon() {
  if (!state.features.dungeon) { toast('새벽 동굴은 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  if (!playOpen()) await refreshToday();
  if (!playOpen()) return showLocked();
  hideHint();
  $('#sayPanel').hidden = true;
  play3d.dungeon.enter();
}
// 레이싱 섬 경주 (놀이 마당처럼 그날 말씀 활동을 해야 열린다. 탈것을 타고 다니는 것은 언제나 된다)
async function openRace() {
  if (!state.features.race) { toast('레이싱 경주는 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  if (!playOpen()) await refreshToday();
  if (!playOpen()) return showLocked();
  hideHint();
  $('#sayPanel').hidden = true;
  play3d.race.enter();
}
async function openGame(id) {
  if (!playOpen()) await refreshToday();
  if (!playOpen()) return showLocked();
  hideHint();
  $('#sayPanel').hidden = true;
  GAMES[id]();
}
// 놀이 마당을 여는 활동 (서버 kids_today의 opens). 통독을 시작한 2027년 1월 1일부터는 그날 통독 이야기와 묵상을 마쳐야 열리고,
// 통독이 없는 주일에는 암송 연습으로 열린다. 묵상은 날마다, 암송과 필사는 한 주에 한 번이라
// 이번 주 암송·필사를 이미 했으면 그날 묵상을 해야 열린다. 옛 서버에는 opens가 없다.
function opensNow() {
  const t = state.today || {};
  return Array.isArray(t.opens) ? t.opens : null;
}
// '오늘 묵상을 마치면' 처럼 짧게 (알림 글에 붙인다)
function unlockHint() {
  const o = opensNow();
  if (!o) return '오늘 말씀 활동을 하나 마치면';
  if (o.includes('tongdok')) return '오늘 통독 이야기를 읽고 묵상을 마치면';
  if (o.includes('qt')) return '오늘 묵상을 마치면';
  return TD_ON ? '오늘 암송 연습을 하면' : '오늘 암송 연습이나 필사를 하면';
}
function showLocked() {
  const go = (where) => { modal.close(); village.walkTo(where); };
  const o = opensNow();
  const btn = (label, where, primary) => h('button', { class: `btn ${primary ? 'btn-go' : 'btn-soft'}`, type: 'button', onclick: () => go(where) }, label);
  let big, lines, buttons;
  if (!o) {
    big = '말씀 활동을 하나 마치면 열려요!';
    lines = ['오늘 암송 연습, 오늘 묵상, 이번 주 필사 가운데 하나만 해도 돼요. 마치고 오면 낚시, 오목, 그림, 요리를 하고 놀이동산 놀이기구도 탈 수 있어요.'];
    buttons = [btn('암송의 집', 'memory'), btn('묵상의 숲', 'qt'), btn('필사 도서관', 'library')];
  } else if (o.includes('tongdok')) {
    big = '통독 이야기를 읽고 묵상하면 열려요!';
    lines = [`오늘 온 교회가 읽는 말씀은 ${state.today.tongdok ? state.today.tongdok.ref : '통독 본문'}이에요. 통독 등대에서 이야기를 읽고 이어서 묵상하면 놀이 마당과 놀이동산이 열려요.`,
      `이야기를 읽으면 열매 ${REWARD.tongdok}개, 묵상을 마치면 ${REWARD.qt}개를 받아요.`];
    buttons = [btn('통독 등대로', 'library', true)];
  } else if (o.includes('qt') && state.today.tongdok) {
    big = '이제 묵상만 하면 열려요!';
    lines = [`통독 이야기는 벌써 읽었어요. 그 가운데 한 대목으로 묵상을 마치면 열매 ${REWARD.qt}개를 받고 놀이가 열려요.`];
    buttons = [btn('묵상의 숲으로', 'qt', true)];
  } else if (o.includes('qt')) {
    big = '오늘 묵상을 하면 열려요!';
    lines = [`묵상은 날마다 하는 거예요. 오늘 묵상을 마치면 열매 ${REWARD.qt}개를 받고, 낚시, 오목, 그림, 요리와 놀이동산 놀이기구가 열려요.`];
    if (o.includes('memory') || o.includes('copy')) lines.push(`이번 주 ${o.includes('memory') && o.includes('copy') ? '암송이나 필사' : o.includes('memory') ? '암송' : '필사'}를 아직 안 했다면, 그걸 처음 하는 날에도 열려요.`);
    buttons = [btn('묵상의 숲으로', 'qt', true), o.includes('memory') ? btn('암송의 집', 'memory') : null, o.includes('copy') ? btn('필사 도서관', 'library') : null];
  } else {
    big = '오늘 말씀 활동을 하면 열려요!';
    lines = [TD_ON ? '주일에는 통독과 묵상을 쉬어요. 이번 주 말씀으로 암송을 연습하면 놀이 마당이 열려요.' : '오늘은 묵상이 없는 날이에요. 암송 연습이나 필사를 하면 놀이 마당이 열려요.'];
    buttons = [o.includes('memory') ? btn('암송의 집', 'memory', true) : null, o.includes('copy') ? btn('필사 도서관', 'library') : null];
  }
  openSheet('놀이 마당', h('div', { class: 'talk' },
    h('p', { class: 'result-big' }, big),
    ...lines.map((l) => h('p', {}, l)),
    h('div', { class: 'row' }, ...buttons.filter(Boolean))), 'talk-sheet');
}

// 마을에 들어오면 오늘 묵상을 하자고 알려 준다 (오늘 묵상을 마칠 때까지, 들어올 때마다 한 번)
let qtCard = null;
function showQtNudge() {
  const t = state.today;
  if (!t || !t.qt || t.qt.done || qtCard || (state.me && state.me.teacher)) return;
  const streak = t.qt_streak || 0;
  const close = () => { if (qtCard === card) { card.remove(); qtCard = null; } };
  const td = t.tongdok && !t.tongdok.done ? t.tongdok : null; // 아직 통독 이야기를 읽지 않았으면 등대로 먼저
  const lead = td ? `오늘은 온 교회가 ${josa(td.ref, '을', '를')} 읽는 날이에요.` : streak >= 2 ? `묵상 ${streak}일째 이어 가고 있어요! 오늘도 이어 가요.` : '오늘의 묵상이 기다리고 있어요.';
  const gate = opensNow() && !playOpen() ? (td ? ' 이어서 묵상까지 마치면 놀이 마당이 열려요.' : ' 묵상을 마치면 놀이 마당이 열려요.') : '';
  const card = h('div', { class: 'invite-card dm-card qt-nudge', role: 'status' },
    h('div', { class: 'dm-ic', 'aria-hidden': 'true' }, td ? '💡' : '🌿'),
    h('div', { class: 'inv-main' },
      h('p', {}, h('b', {}, lead), td ? ` '${td.title}' 이야기를 읽으면 등대에 불이 켜지고 열매 ${REWARD.tongdok}개를 받아요.${gate}` : ` '${t.qt.title}' 묵상을 하면 열매 ${REWARD.qt}개를 받아요.${gate}`),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: close }, '나중에'),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { close(); modal.close(); village.walkTo(td ? 'library' : 'qt'); } }, td ? '이야기 읽으러 가기' : '묵상하러 가기'))));
  qtCard = card;
  document.body.append(card);
  setTimeout(close, 12000);
}

async function enterVillage(greet) {
  const me = state.me;
  // 이 아이의 쪽지와 오늘 할 일을 새로 (다른 아이로 다시 들어온 경우)
  state.dms = new Map();
  state.unread = 0;
  state.mailBox = [];
  state.todayChecked = false;
  village.setPlayer(me.avatar);
  village.homeLookV = null; // 집 모양은 서버에서 받아 온 뒤에 (다른 아이로 다시 들어와도 앞 아이 집 모양이 남지 않게)
  village.setHome(me.village_name, normalizeAvatar(me.avatar));
  village.setMyName(me.village_name, me.teacher);
  village.petTagMode = petTagMode();
  village.setRideSkip(rideSkipList());
  showMyPets();
  village.setMode('play');
  village.viewChanged();
  rpc('kids_chat_open').then(showChatInput).catch(() => showChatInput(false));
  rpc('kids_features').then((f) => {
    state.features = f || {};
    setBathOn(!!state.features.bath); // 집 넓히기에 화장실 (서버에 있을 때만)
    if (state.features.hlock) startHere(); // 집 잠그기: 마을에 있다고 1분마다 알린다
    setRewards(state.features.rewards); // 말씀 활동 열매 (선생님이 정한 숫자)
    village.setNanum(state.features.nanum); // 나눔 통장 목표를 채웠으면 열매 은행 옆에 나눔 분수, 광장 북쪽에 나눔 종탑
    showNews(); checkFeedbackReply(); checkGifts(); loadMail(true); checkNotices(); rainCheck();
    if (petUI) petUI.load().catch(() => {}); // 동물 옷, 친한 정도
    if (state.features.field && field) field.load().catch(() => {}); // 마을 들판 땅 모습
    if (state.features.works && works) works.load().catch(() => {}); // 마을 일터: 고장 난 곳 표시
    if (food) { if (state.features.bakery) food.start(); else food.stop(); } // 배고픔: 마을에서 노는 동안 1분마다
    if (oil) oil.load(); // 기름통
    if (baker) baker.load(); // 오늘의 빵 진열대
    if (jobwork) jobwork.load(); // 직업마다 하는 일: 새들의 나무 같은 것
    if (state.features.store && store_) store_.load().catch(() => {}); // 장터 가게들
    if (state.features.air && air) air.load().catch(() => {}); // 진숲 비행장: 격납고에 내 비행기
    if (state.features.surf && surfUI) surfUI.load().catch(() => {}); // 서핑 해변: 파도 기록판
    if (state.features.snow && snowUI) snowUI.load().catch(() => {}); // 스키장: 겨울 기록판
    if (state.features.race && state.features.shop) loadShop().then(() => { if (state.me === me) drawRideBtn(); }); // 산 탈것 ('타기' 단추)
    // 마을의 '○○의 집'을 고른 집 모양으로
    if (state.features.houses) rpc('kids_home_look', { p_token: token() }).then((r) => { if (state.me === me && r) village.setHomeLook(r.look); }).catch(() => {});
    // 이웃 마을 집 짓기, 우리 집에 다녀간 인사가 있으면 알려 준다
    if (state.features.nbr && nbr) nbr.load(true).then(() => {
      if (state.me === me && nbr.unseen()) setTimeout(() => { if (state.me === me && nbr.unseen() && !village.atHome) toast(`💌 우리 집에 친구가 다녀갔어요(인사 ${nbr.unseen()}개)! 내 집에 들어가서 '다녀간 친구'를 눌러 보세요.`, 4600); }, 7000);
    });
  }).catch(() => { state.features = {}; setBathOn(false); });
  village.setPaused(false);
  updateHud();
  $('#hud').hidden = false;
  $('#btnQuick').hidden = false;
  drawClock();
  village.setTilt(/^[012]$/.test(String(store.get('tilt'))) ? +store.get('tilt') : 1);
  if (greet) {
    if (document.documentElement.classList.contains('touch')) $('#hint').textContent = document.body.classList.contains('tidy') ? '왼쪽 아래 손잡이로 걸어요 · 화면을 밀면 둘러봐요' : '왼쪽 아래 손잡이로 걸어요 · 화면을 밀면 둘러봐요 · 가고 싶은 곳을 눌러도 가요';
    $('#hint').hidden = false;
    $('#hint').classList.remove('gone');
    hintShown = true;
    if (document.body.classList.contains('tidy')) setTimeout(hideHint, 8000); // 휴대폰에서는 잠깐만 보인다
  }
  memory.load().catch((e) => { if (e.code === 'SESSION') sessionLost(); });
  startStampWatch();
  refreshToday();
  refreshWall();
  refreshDishes();
  refreshShares();
  startNet();
  startMusic();
  setScene('village');
  startWeather();
  if (greet && me.is_birthday) {
    setTimeout(() => {
      confetti();
      village.celebrate();
      openSheet('생일 축하해요!', h('div', { class: 'talk' },
        h('p', { class: 'result-big' }, `${josa(me.village_name, '아', '야')}, 생일 축하해!`),
        h('p', {}, '하나님이 너를 이 세상에 보내 주셔서 정말 기뻐. 오늘 하루도 사랑 듬뿍 받으렴.'),
        h('p', { class: 'note' }, '— 숲지기 솔과 진숲 마을 친구들'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '고마워요!'))), 'talk-sheet');
    }, 700);
  } else if (greet && me.teacher) {
    if (store.get('tv.new')) { state.welcomeFruits = true; store.del('tv.new'); }
    const call = /님$/.test(me.village_name) ? me.village_name : `${me.village_name} 선생님`; // '목사님'이면 그대로
    toast(state.welcomeFruits ? `숲지기 솔: ${call}, 어서 오세요! 선생님 열매 ${me.fruits}개를 드렸어요.`
      : `숲지기 솔: 어서 오세요, ${call}!`, state.welcomeFruits ? 4600 : 3200);
    state.welcomeFruits = false;
  } else if (greet) {
    toast(`숲지기 솔: 어서 와, ${josa(me.village_name, '아', '야')}!`, 3200);
  }
}

// ---------- 함께 접속 ----------
let peopleFetchedAt = 0;
async function fetchPeople(force) {
  if (!force && Date.now() - peopleFetchedAt < 8000) return null;
  peopleFetchedAt = Date.now();
  const v = await rpc('kids_village', { p_token: token() });
  state.people = new Map(v.people.map((p) => [p.id, p]));
  return v;
}

async function ensurePerson(id) {
  if (!state.people.has(id)) { try { await fetchPeople(); } catch (e) { return null; } }
  return state.people.get(id) || null;
}

async function startNet() {
  stopNet();
  let v;
  try { v = await fetchPeople(true); } catch (e) { if (e.code === 'SESSION') sessionLost(); return; }
  if (!v || !state.me) return;
  {
    // 내 애완동물 이름 (마을 사람 목록에 함께 온다)
    const mine = state.people.get(state.me.id);
    if (mine) {
      const names = { ...(state.petNames || {}) };
      for (const q of personPets(mine)) if (myPets().includes(q.item)) names[q.item] = q.name || '';
      state.petNames = names;
      showMyPets();
    }
  }
  online.clear();
  const showCount = () => {
    const el = $('#onlineCount');
    el.textContent = online.size ? `친구 ${online.size}명` : '혼자 있어요';
    el.classList.toggle('alone', !online.size);
  };
  showCount();
  const n = createNet(DEMO, {
    posNow: () => village && village.playerPos(),
    onStatus: (s) => $('#onlineCount').classList.toggle('off', s !== 'on'),
    onJoin: async (id) => {
      const p = await ensurePerson(id);
      if (!p || net !== n) return;
      online.add(id);
      showCount();
      village.addRemote(id, p.avatar, p.name, p.teacher);
      village.setPets(id, personPets(p));
      n.announce();
    },
    onLeave: (id) => {
      online.delete(id);
      showCount();
      village.removeRemote(id);
      hub.onLeave(id);
      if (hide) hide.peerLeft(id);
      if (play3d && play3d.longRope) play3d.longRope.peerLeft(id);
      if (play3d && play3d.race) play3d.race.peerLeft(id);
      if (photo) photo.peerLeft(id);
      if (homeUI) homeUI.ownerLeft(id); // 놀러 간 잠긴 집의 주인이 나갔으면
      busLeft(id);
    },
    onMsg: async (type, id, raw) => {
      const p = clean(type, raw);
      if (!p) return;
      if ((type === 'inv' || type === 'invr' || type === 'hinv' || type === 'hj' || type === 'hjr' || type === 'lj' || type === 'ljr' || type === 'rj' || type === 'rjr' || type === 'pbj' || type === 'pbjr' || type === 'bi' || type === 'bj' || type === 'bjr') && p.to !== (state.me && state.me.id)) return;
      const person = await ensurePerson(id);
      if (!person || net !== n) return;
      if (!online.has(id)) { online.add(id); showCount(); village.addRemote(id, person.avatar, person.name, person.teacher); village.setPets(id, personPets(person)); }
      if (type === 'mv') village.remoteMove(id, p);
      else if (type === 'st') village.remoteStop(id, p);
      else if (type === 'say') {
        const text = PHRASES[p.p] || EMOTES[p.p] || SHOUTS[p.p];
        village.say(id, text);
        sfx.pop(true);
        if (!SHOUTS[p.p]) logLine(person.name, text, false);
      } else if (type === 'chat') {
        village.say(id, p.m);
        sfx.pop(true);
        logLine(person.name, p.m, false);
      } else if (type === 'done') {
        if (p.k === 'tongdok' && state.today && state.today.tongdok) village.setTdLit(++state.today.tongdok.lit); // 친구가 읽으면 등대에 등불 하나 더
        village.remoteCelebrate(id);
        sfx.ding();
        toast(`${josa(person.name, '이가', '가')} ${DONE_TEXT[p.k]}!`, 3200);
      } else if (type === 'inv' || type === 'invr') {
        hub.onMsg(type, id, p);
      } else if (type === 'hroom' || type === 'hj' || type === 'hjr') {
        if (hide) hide.onNet(type, id, p);
      } else if (type === 'lrope' || type === 'lj' || type === 'ljr') {
        if (play3d && play3d.longRope) play3d.longRope.onNet(type, id, p);
      } else if (type === 'rroom' || type === 'rj' || type === 'rjr') {
        if (play3d && play3d.race) play3d.race.onNet(type, id, p);
      } else if (type === 'pbo' || type === 'pbj' || type === 'pbjr') {
        if (photo) photo.onNet(type, id, p);
      } else if (type === 'bi' || type === 'bj' || type === 'bjr' || type === 'bus') {
        busNet(type, id, p, person.name);
      } else if (type === 'act') {
        village.setRemoteActivity(id, ACT_ICON[p.a] || '', p.a || '', p.s);
      } else if (type === 'fish') {
        const f = fishById(p.f);
        if (f && f.rarity >= 2) {
          toast(`${josa(person.name, '이가', '가')} ${josa(f.name, '을', '를')} 낚았어요!`, 3200);
          logLine(person.name, `🎣 ${f.name}!`, false);
        }
      } else if (type === 'dm') {
        // 둘이 이야기는 서버에 기록된 뒤에만 오가야 하므로, 기능이 켜져 있을 때만 받는다
        if (p.to !== (state.me && state.me.id) || !state.features.dm || !state.chatOpen) return;
        addDm(id, p.m, false);
      } else if (type === 'ob') {
        observes.set(id, { st: p, at: Date.now() });
        if (play3d) play3d.observe(id, p);
      } else if (type === 'fw') {
        if (village.fireworks) village.fireworks.launch(p.k, p.x, p.z);
        const me = village.playerPos();
        if (me && village.mode === 'play' && Math.hypot(me.x - p.x, me.z - p.z) < 22) village.lookUp(p.k === 'fw_volley' ? 9 : 4.5);
        const fw = FIREWORKS[p.k];
        if (fw) logLine(person.name, `🎆 ${fw.name}을 터트렸어요`, false);
      } else if (type === 'nanum') {
        if (p.r) {
          // 목표를 채웠다는 알림은 서버에서 다시 확인한 뒤에 분수를 세운다
          rpc('kids_features').then((f) => {
            if (!f || !Array.isArray(f.nanum) || !village.setNanum(f.nanum)) return;
            state.features.nanum = f.nanum;
            const G = NANUM_GOALS[f.nanum[f.nanum.length - 1]];
            if (G) { sfx.success(); toast(`🎉 마을 친구들이 나눔 통장을 다 채웠어요! ${G.done}`, 4600); }
          }).catch(() => {});
        } else if (p.b) { // 친구가 나눔 종을 울렸다. 놀이를 하는 동안에는 소리를 내지 않는다
          if (village.ringBell(4)) { if (village.mode === 'play') sfx.church(village.bellVol()); logLine(person.name, '🔔 나눔 종을 울렸어요', false); }
        } else logLine(person.name, `💝 나눔 통장에 열매 ${p.n}개`, false);
      } else if (type === 'fl') {
        if (play3d && play3d.flight) play3d.flight.remote(id, p); // 친구 비행기
      } else if (type === 'sw') {
        if (play3d && play3d.swim) play3d.swim.remote(id, p); // 친구 바다거북
      } else if (type === 'sf') {
        if (play3d && play3d.surf) play3d.surf.remote(id, p); // 파도 타는 친구
      } else if (type === 'sn') {
        if (play3d && play3d.snow) play3d.snow.remote(id, p); // 눈 위를 달리는 친구
      } else if (type === 'job') {
        const sp = workSpot(p.s);
        logLine(person.name, `🔨 ${sp.name} 일을 마쳤어요`, false);
        if (works && (state.features || {}).works) setTimeout(() => works.load().catch(() => {}), 800); // 고장 표시를 서버에서 다시 받는다
      } else if (type === 'bk') {
        if (baker) baker.onNet(p, person.name); // 오늘의 빵이 새로 나왔거나 팔렸다
      } else if (type === 'jw') {
        if (jobwork) jobwork.onNet(p, person.name); // 친구가 새집 같은 것을 만들었거나 반겨 주었다
      } else if (type === 'mkt') {
        if (store_ && (state.features || {}).store) store_.onNet(p, person.name); // 장터 가게가 바뀌었거나 내 물건을 샀다
      } else if (type === 'trade') {
        logLine(person.name, `⚓ ${p.t}의 주문을 다 채웠어요!`, false);
        refreshFruits(); // 함께 보낸 친구는 보너스 열매를 받았다
      } else if (type === 'ate') {
        const mine = (village.dishList || []).find((d) => d.id === p.d && d.me);
        if (mine) { sfx.ding(); toast(`${josa(person.name, '이가', '가')} 내 ${josa(mine.name, '을', '를')} 먹었어요! 맛있대요.`, 3600); }
        dishAt = 0;
        refreshDishes();
      } else if (type === 'bug') {
        if (village.bugs) village.bugs.markCaught(p.s, p.w);
        const b = bugById(p.b);
        if (b && b.rarity >= 1) { toast(`${josa(person.name, '이가', '가')} ${josa(b.name, '을', '를')} 잡았어요!`, 3000); logLine(person.name, `🦋 ${b.name}`, false); }
      } else if (type === 'hm') {
        // 친구가 어느 집에 들어가고 나갔는지, 집 안 어디에 있는지
        const res = village.remoteHouse(id, p);
        const me = state.me && state.me.id;
        if (res && p.a && p.h && p.h === me && res.was !== p.h) {
          sfx.pop(true);
          toast(village.atHome && village.house === me ? `${josa(person.name, '이가', '가')} 우리 집에 놀러 왔어요!` : `${josa(person.name, '이가', '가')} 우리 집에 놀러 갔어요. '내 집'에 들어가면 만날 수 있어요!`, 3600);
        }
        if (p.u && homeUI.guest && homeUI.guest.id === id) homeUI.refreshGuest();
      } else if (type === 'pn') {
        if (homeUI) homeUI.remotePiano(id, p); // 같은 집에 있으면 친구가 치는 피아노 소리를 듣는다
      } else if (type === 'hinv') {
        if (state.features.visit) showHomeInvite(id, person.name);
      } else if (type === 'gift') {
        // 친구가 선물을 보냈다는 신호: 실제 선물은 서버에서 확인해 받는다
        if (p.to === (state.me && state.me.id)) checkGifts(true);
      } else if (type === 'jp') {
        village.remoteJump(id);
      } else if (type === 'pc') {
        if (p.k.startsWith('t_')) village.remoteTrick(id, p.i, p.k.slice(2)); else village.remotePetCare(id, p.k, p.i);
      } else if (type === 'lsh') {
        village.remoteLeash(id, p.i);
      } else if (type === 'dish') {
        dishAt = 0;
        refreshDishes();
        logLine(person.name, '🍽️ 마을 식탁에 요리를 올렸어요', false);
      } else if (type === 'share') {
        const mine = (village.shareList || []).find((d) => d.id === p.s && d.me);
        if (p.e && mine) { sfx.ding(); toast(`${josa(person.name, '이가', '가')} 내가 나눈 ${josa(HARVEST[mine.crop].name, '을', '를')} 먹었어요! 맛있대요.`, 3600); }
        if (!p.e) logLine(person.name, '🧺 나눔 수레에 밭에서 거둔 것을 올렸어요', false);
        shareAt = 0;
        refreshShares();
      } else if (type === 'art') {
        if (p.k === 'photo') { if (photo) photo.loadWall(true); logLine(person.name, '📸 네컷 사진관에서 사진을 인화했어요', false); }
        else { refreshWall(); logLine(person.name, '🎨 전시관에 그림을 걸었어요', false); }
      } else if (type === 'av') {
        try { await fetchPeople(true); } catch (e) { return; }
        const np = state.people.get(id);
        if (np) { village.addRemote(id, np.avatar, np.name, np.teacher); village.setPets(id, personPets(np)); }
      }
    },
  });
  net = n;
  const bots = DEMO ? [...state.people.values()].filter((p) => ['c2', 'c3'].includes(p.id) && p.id !== state.me.id) : [];
  n.start(v.room, state.me.id, bots);
}

function stopNet() {
  if (hub && hub.session) hub.session.close();
  if (net) { const n = net; net = null; n.stop(); }
  online.clear();
  if (village) village.clearRemotes();
}

let dishAt = 0;
async function refreshDishes() {
  if (Date.now() - dishAt < 3000) return;
  dishAt = Date.now();
  try { village.setDishTable(await rpc('kids_dish_table', { p_token: token() })); } catch (e) { /* 서버가 아직이면 빈 식탁 */ }
}

let shareAt = 0;
async function refreshShares() {
  if (!state.features.farm || Date.now() - shareAt < 3000) return;
  shareAt = Date.now();
  try { village.setShareCart(await rpc('kids_share_table', { p_token: token() })); } catch (e) { /* 다음에 */ }
}

let wallAt = 0;
async function refreshWall() {
  if (Date.now() - wallAt < 3000) return;
  wallAt = Date.now();
  try { village.setArtWall(await rpc('kids_art_wall', { p_token: token() })); } catch (e) { /* 다음에 */ }
  if (play3d && play3d.steps) play3d.steps.sync(); // 말씀 계단에 내가 켠 등불
  if (photo && state.features && state.features.booth) photo.loadWall(); // 네컷 사진관 벽 (1분에 한 번까지)
}

// ---------- 수영: 물에 들어가면 영법(자유형·배영·접영)이나 튜브를 고른다 ----------
// 튜브는 공짜이고 모양(줄무늬, 도넛, 오리, 수박)을 고를 수 있다. '튜브'를 한 번 더 누르면 다음 모양으로 바뀐다
const STROKE_LIST = [['free', '🏊', '자유형'], ['back', '🙃', '배영'], ['fly', '🦋', '접영'], ['tube', '🛟', '튜브']];
let stroke = 'free', tubeD = 0, swimming = false, strokeTold = false, lieTold = false;
try { const s0 = store.get('stroke'); if (STROKE_LIST.some(([k]) => k === s0)) stroke = s0; } catch (e) { /* 기본 자유형 */ }
try { const t0 = Number(store.get('tube')); if (Number.isInteger(t0) && t0 >= 0 && t0 < TUBES.length) tubeD = t0; } catch (e) { /* 첫 모양 */ }
let swimBtn = null, swimMenu = null;
function strokeIdx() { return stroke === 'tube' ? 3 + tubeD : STROKE_LIST.findIndex(([k]) => k === stroke); } // 친구에게 보내는 자리 번호
// 화면을 가리지 않게 오른쪽 아래에 작은 단추 하나만 두고, 누르면 영법과 튜브 모양을 고르는 작은 창이 열린다 (고르면 닫힌다)
function swimFace() {
  if (stroke === 'tube') return [TUBES[tubeD].icon, '튜브'];
  const [, ic, name] = STROKE_LIST[strokeIdx()];
  return [ic, name];
}
function openSwimMenu(on) {
  if (!swimMenu) return;
  swimMenu.hidden = !on;
  swimBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  if (on) sfx.pop();
}
function drawSwimBar() {
  if (!swimBtn) {
    swimBtn = h('button', { class: 'swim-btn', type: 'button', hidden: true, 'aria-haspopup': 'true', 'aria-expanded': 'false', onclick: () => openSwimMenu(swimMenu.hidden) },
      h('span', { class: 'ic', 'aria-hidden': 'true' }), h('span', { class: 'nm' }));
    const opt = (k, d, ic, name) => h('button', { type: 'button', 'data-k': k, 'data-d': d, onclick: () => pickStroke(k, d) }, h('span', { 'aria-hidden': 'true' }, ic), h('span', {}, name));
    swimMenu = h('div', { class: 'swim-menu', hidden: true, role: 'group', 'aria-label': '헤엄치는 방법 고르기' },
      h('div', { class: 'sm-h' }, '헤엄치기'),
      h('div', { class: 'sm-row' }, ...STROKE_LIST.slice(0, 3).map(([k, ic, name]) => opt(k, 0, ic, name))),
      h('div', { class: 'sm-h' }, '튜브 타기'),
      h('div', { class: 'sm-row' }, ...TUBES.map((t, i) => opt('tube', i, t.icon, t.name.replace(' 튜브', '')))));
    document.body.append(swimMenu, swimBtn);
    // 창 바깥을 누르면 닫는다
    document.addEventListener('pointerdown', (e) => { if (!swimMenu.hidden && !swimMenu.contains(e.target) && !swimBtn.contains(e.target)) openSwimMenu(false); }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !swimMenu.hidden) openSwimMenu(false); });
  }
  const [ic, nm] = swimFace();
  swimBtn.querySelector('.ic').textContent = ic;
  swimBtn.querySelector('.nm').textContent = nm;
  swimBtn.setAttribute('aria-label', `헤엄치는 방법 바꾸기 (지금 ${stroke === 'tube' ? TUBES[tubeD].name : nm})`);
  for (const b of swimMenu.querySelectorAll('button')) {
    const on = b.dataset.k === stroke && (stroke !== 'tube' || Number(b.dataset.d) === tubeD);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  swimBtn.hidden = !swimming;
  if (!swimming) openSwimMenu(false);
  document.body.classList.toggle('swimming', swimming);
}
function pickStroke(k, d = 0) {
  openSwimMenu(false);
  if (k === stroke && (k !== 'tube' || d === tubeD)) return;
  if (k === 'tube') tubeD = d;
  stroke = k;
  try { store.set('stroke', k); store.set('tube', tubeD); } catch (e) { /* 저장 못 해도 이번에는 된다 */ }
  village.setStroke(k, tubeD);
  sfx.pop();
  drawSwimBar();
  if (swimming) setActivity('swim', strokeIdx());
  if (k === 'tube') {
    toast(`${TUBES[tubeD].icon} ${josa(TUBES[tubeD].name, '을', '를')} 탔어요!`, 2000);
    return;
  }
  const [, , name] = STROKE_LIST[strokeIdx()];
  toast(`${josa(name, '으로', '로')} 헤엄쳐요!`, 1800);
}
function onSwim(on) {
  swimming = on;
  village.setStroke(stroke, tubeD);
  drawSwimBar();
  if (on) {
    setActivity('swim', strokeIdx());
    if (!strokeTold) { strokeTold = true; toast(`${swimFace()[0]} 단추로 헤엄치는 방법을 바꾸거나 튜브를 타요!`, 2800); }
  } else if (myAct === 'swim') setActivity('');
}

// ---------- 탈것: 열매 상점에서 산 자전거, 오토바이, 자동차를 타고 다닌다 ----------
// 오른쪽 아래 '타기' 단추 (산 탈것이 있을 때만). 하나면 바로 타고, 여럿이면 고르는 작은 창이 열린다. 탄 채로 누르면 내린다.
// 마을을 다닐 때만 탄다 (집 안, 헤엄칠 때, 놀이 중에는 내린다). 탄 모습(종류, 색, 부품)과 빠르기는 친구 화면에도 같다
let rideBtn = null, rideMenu = null, rideTold = false;
let hornBtn = null, hornAt = 0;
const HORN_LABEL = { ring: ['🔔', '따르릉'], beep: ['📢', '빵빵'], toot: ['📯', '뿌우'], siren: ['🚨', '삐뽀'], quack: ['🦆', '꽥꽥'], tune: ['🎵', '랄랄라'] };
// 등에 타는 동물은 경적 대신 울음소리 (단추 그림, 이름, 말풍선)
const MOUNT_HORN = { lion: ['🦁', '어흥', 'roar'], tiger: ['🐯', '어흥', 'roar'], bear: ['🐻', '으르렁', 'growl'], trex: ['🦖', '크아앙', 'rawr'], giraffe: ['🦒', '킁킁', 'snort'] };
// 가진 탈것: { id 종류, n 칸 번호, code 모양 글자 }. 모양은 서버에 남긴 것(shopData.looks), 부품이 없어졌으면 처음 모양으로
function savedLook(id) {
  const items = (shopData && shopData.items) || {}, looks = (shopData && shopData.looks) || {};
  const L = lookFromSaved(id, looks[id]);
  if (L && !lookOwned(L, items)) for (const k of SLOTS) { const pid = SLOT_ITEMS[k][L[k]]; if (pid && !(items[pid] > 0)) L[k] = 0; }
  return L;
}
function ownedVehicles() {
  const items = (shopData && shopData.items) || {};
  return VEH_IDS.filter((id) => items[id] > 0).map((id) => ({ id, n: VEHICLES[id].n, code: lookCode(savedLook(id)) }));
}
// 탈 수 있는 것: 산 탈것과 등에 타는 동물(애완동물 '특별한 친구', 칸 번호 5, 모양 글자 자리에 동물 id)
function ownedRides() {
  const items = (shopData && shopData.items) || {};
  return [...ownedVehicles(), ...RIDE_PETS.filter((id) => items[id] > 0).map((id) => ({ id, n: 5, code: id }))];
}
// 탈것이나 동물의 그림 글자와 이름
function rideInfo(id) {
  if (VEHICLES[id]) return { icon: VEHICLES[id].icon, name: VEHICLES[id].name };
  const p = PET_ITEMS[id];
  return p ? { icon: RIDE_ICON[p.kind] || '🐾', name: petCall(id) } : { icon: VEHICLES.vh_bike.icon, name: VEHICLES.vh_bike.name };
}
// 마지막에 탄 것 (예전에는 칸 번호 1~3을 남겼다)
function lastRide() {
  let v = store.get('ride');
  if (/^[123]$/.test(String(v))) v = { 1: 'vh_bike', 2: 'vh_moto', 3: 'vh_car' }[v];
  return ownedRides().find((x) => x.id === v) || null;
}
function ridingId() {
  if (village.ride === 5) return village.rideLook || null;
  const L = village.ride ? parseLook(village.rideLook) : null;
  return L ? L.t : null;
}
function openRideMenu(on) {
  if (!rideMenu) return;
  rideMenu.hidden = !on;
  rideBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  if (on) sfx.pop();
}
function drawRideBtn() {
  if (!rideBtn) {
    rideBtn = h('button', { class: 'ride-btn', type: 'button', hidden: true, 'aria-haspopup': 'true', 'aria-expanded': 'false', 'data-quiet': '', onclick: () => onRideBtn() },
      h('span', { class: 'ic', 'aria-hidden': 'true' }), h('span', { class: 'nm' }));
    rideBtn.addEventListener('contextmenu', (e) => e.preventDefault());
    rideMenu = h('div', { class: 'swim-menu ride-menu', hidden: true, role: 'group', 'aria-label': '탈것 고르기' });
    document.body.append(rideMenu, rideBtn);
    document.addEventListener('pointerdown', (e) => { if (!rideMenu.hidden && !rideMenu.contains(e.target) && !rideBtn.contains(e.target)) openRideMenu(false); }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !rideMenu.hidden) openRideMenu(false); });
  }
  const own = ownedRides();
  const n = village.ride || 0;
  const id = ridingId() || (lastRide() || own[0] || { id: 'vh_bike' }).id;
  const d = rideInfo(id);
  // 친구 관광버스에 탔으면 '내리기', 가까이 친구 관광버스가 있으면 '버스 타기' (탈것이 없는 아이도 탄다)
  const bus = village.aboard ? 'off' : busNear && village.busOf(busNear) ? 'on' : '';
  rideBtn.querySelector('.ic').textContent = bus ? '🚌' : d.icon;
  rideBtn.querySelector('.nm').textContent = bus === 'on' ? '버스 타기' : n || bus ? '내리기' : '타기';
  rideBtn.setAttribute('aria-pressed', n || bus === 'off' ? 'true' : 'false');
  rideBtn.setAttribute('aria-label', bus === 'off' ? '관광버스에서 내리기' : bus === 'on' ? `${nameOf(busNear)}의 관광버스에 타기` : n ? `${d.name}에서 내리기` : '탈것 타기');
  rideBtn.hidden = !state.features.race || (!own.length && !bus);
  if (rideBtn.hidden) openRideMenu(false);
  document.body.classList.toggle('riding', !!n);
  // 타는 동안 달리기 자리(휴대폰은 점프 자리)에 경적 단추. 경적 부품을 달면 그 소리
  if (!hornBtn) {
    hornBtn = h('button', { class: 'horn-btn', type: 'button', 'data-quiet': '', onclick: () => onHornBtn() }, h('span', { class: 'ic', 'aria-hidden': 'true' }), h('span', { class: 'nm' }));
    hornBtn.addEventListener('contextmenu', (e) => e.preventDefault());
    document.body.append(hornBtn);
  }
  const [hi, hl] = n === 5 ? MOUNT_HORN[(PET_ITEMS[village.rideLook] || {}).kind] || MOUNT_HORN.lion : HORN_LABEL[hornOf(n, n ? parseLook(village.rideLook) : null).shout] || HORN_LABEL.beep;
  hornBtn.querySelector('.ic').textContent = hi;
  hornBtn.querySelector('.nm').textContent = hl;
  hornBtn.setAttribute('aria-label', `경적 ${hl}`);
}
function onHornBtn() {
  const n = village.ride || 0;
  if (!n || performance.now() - hornAt < 900) return; // 너무 자주 누르면 한 번만
  hornAt = performance.now();
  playHorn(n, parseLook(village.rideLook), true);
}
function onRideBtn() {
  if (village.aboard) { village.leaveBus('me'); sfx.pop(); return; }
  if (!village.ride && busNear && village.busOf(busNear)) { askBus(busNear); return; }
  if (village.ride) { village.setRide(0); sfx.pop(); return; }
  const own = ownedRides();
  if (!own.length) return;
  if (own.length === 1) { rideOn(own[0].id); return; }
  const last = lastRide();
  rideMenu.replaceChildren(...[h('div', { class: 'sm-h' }, '무엇을 탈까요?'),
    h('div', { class: 'sm-row' }, own.map((c) => { const v = rideInfo(c.id); return h('button', { type: 'button', 'aria-pressed': String(!!last && c.id === last.id), onclick: () => { openRideMenu(false); rideOn(c.id); } }, h('span', { 'aria-hidden': 'true' }, v.icon), h('span', {}, v.name)); })),
    ownedVehicles().length ? h('button', { type: 'button', class: 'sm-wide', onclick: () => { openRideMenu(false); openGarage(); } }, h('span', { 'aria-hidden': 'true' }, '🎨'), h('span', {}, '탈것 꾸미기')) : null].filter(Boolean));
  openRideMenu(rideMenu.hidden);
}
let mountTold = false;
function rideOn(id) {
  const c = ownedRides().find((x) => x.id === id);
  if (!c) return;
  if (!village.canRide()) {
    toast(village.atHome ? '탈것은 집 밖 마을에서 탈 수 있어요.' : village.swim ? '물속에서는 탈 수 없어요. 물 밖으로 나와요!' : '하던 놀이를 마치고 타 봐요.', 2400);
    return;
  }
  if (!village.setRide(c.n, '', c.code)) return;
  try { store.set('ride', id); } catch (e) { /* 저장 못 해도 탄다 */ }
  const d = rideInfo(id);
  playHorn(c.n, c.n === 5 ? null : parseLook(c.code), false);
  hideHint();
  if (c.n === 5) { if (!mountTold) { mountTold = true; toast(`${d.icon} ${d.name}의 등에 올라탔어요! 걷기보다 훨씬 빨라요. 단추를 다시 누르면 내려요. 동물은 레이싱 경주에는 나가지 않아요.`, 3800); } }
  else if (!rideTold) { rideTold = true; toast(`${d.icon} ${josa(d.name, '을', '를')} 탔어요! 걷기보다 훨씬 빨라요. 단추를 다시 누르면 내려요. 레이싱 경주도 이 탈것으로 달려요.`, 3800); }
}
// 경적 소리 (경적 부품이 있으면 그 소리). say면 머리 위 말풍선과 친구들에게도
function playHorn(n, L, say) {
  if (n === 5) { // 등에 탄 동물: 울음소리
    const k = (PET_ITEMS[village.rideLook] || {}).kind;
    petSound(k);
    if (say && MOUNT_HORN[k]) shout(MOUNT_HORN[k][2]);
    return;
  }
  const hn = hornOf(n, L);
  if (sfx[hn.sound]) sfx[hn.sound]();
  if (say) shout(hn.shout);
}
// 길가 나무 열매를 다 먹었을 때 (2026-12-09): 배가 아주 살짝 찬다 (하루 열 번까지, 서버 kids_food_snack)
async function treeSnack(name) {
  const r = food && state.features.bakery ? await food.snack() : null;
  if (r && r.filled) toast(`${josa(name, '을', '를')} 냠냠 먹었어요. 배가 아주 살짝 찼어요!${r.left === 0 ? ' 간식(나무 열매, 집 식탁 요리)으로 배를 채우는 건 오늘 여기까지예요.' : ''}`, 2800);
  else if (r && r.left === 0) toast(`${josa(name, '을', '를')} 냠냠 먹었어요. 간식으로는 오늘 배를 더 채울 수 없어요. 배가 고프면 빵을 먹어요.`, 3200);
  else toast(`${josa(name, '을', '를')} 냠냠 먹었어요. 정말 맛있어요!`, 2400);
}
// 탈것 엔진 소리 (2026-12-09): 오토바이 칸(2)과 자동차 칸(3)만 낸다. 자전거와 등에 타는 동물(5)은 엔진이 없다
let rideEng = null, rideEngN = 0;
function rideEngine(n) {
  const k = n === 3 ? 'car' : n === 2 ? 'moto' : '';
  if ((k ? n : 0) === rideEngN) return;
  if (rideEng) rideEng.stop();
  rideEng = k ? engine(k) : null;
  rideEngN = k ? n : 0;
}
function onRide(n, why) {
  if (oil) oil.onRide(n);
  rideEngine(n);
  if (!myBus()) for (const r of village.busRiders('me')) dropBus(r.id); // 관광버스에서 내리면 함께 탄 친구도 내린다
  drawRideBtn();
  if (!n && why === 'pool') toast('물에 들어가서 탈것에서 내렸어요.', 2000);
}

let myAct = '', mySeat = -1;
// a: 하는 일, s: 앉은 자리 번호 (놀이기구 의자, 벤치)
function setActivity(a, s = -1) {
  if (a === myAct && s === mySeat) return;
  myAct = a;
  mySeat = s;
  if (net) net.send('act', s >= 0 ? { a, s } : { a });
}

// ---------- 화면이 바뀌며 옮겨 가기 (2026-12-24): 둥근 창이 닫혔다가 새 곳에서 열린다 ----------
// go: 다 덮였을 때 부르는 옮기기 (없으면 이미 옮겨졌으니 덮인 채로 시작해 걷기만 한다). 움직임 줄이기를 켠 기기에서는 흐려졌다 밝아진다
let warpEl = null, warpRun = 0;
function warpCurtain(zone, go, name = '') {
  const Z = { ...(ZONES[zone] || PLACES[zone] || ZONES.main) }, run = ++warpRun;
  if (name) Z.name = name;
  if (!warpEl) { warpEl = h('div', { class: 'warp', 'aria-live': 'polite' }, h('div', { class: 'warp-in' }, h('span', { class: 'warp-ic', 'aria-hidden': 'true' }), h('b', {}))); document.body.append(warpEl); }
  warpEl.querySelector('.warp-ic').textContent = Z.icon;
  warpEl.querySelector('b').textContent = Z.name;
  warpEl.style.setProperty('--z', Z.col);
  warpEl.hidden = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = Math.hypot(innerWidth, innerHeight) * 0.62;
  const paint = (k) => { // k: 0 다 열림, 1 다 덮임
    if (calm) { warpEl.style.opacity = String(k); return; }
    const m = k >= 1 ? 'none' : `radial-gradient(circle at 50% 54%, transparent ${(1 - k) * R}px, #000 ${(1 - k) * R + 1.5}px)`;
    warpEl.style.webkitMaskImage = m; warpEl.style.maskImage = m;
    warpEl.classList.toggle('full', k >= 0.96);
  };
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2);
  const glide = (ms, from, to, end) => {
    const t0 = performance.now();
    const step = () => { if (run !== warpRun) return; const x = Math.min(1, (performance.now() - t0) / ms); paint(from + (to - from) * ease(x)); if (x < 1) setTimeout(step, 15); else end(); };
    step();
  };
  const open = () => { sfx.pop(true); glide(420, 1, 0, () => { warpEl.hidden = true; }); };
  if (!go) { paint(1); setTimeout(open, 260); return; }
  hidePetBar();
  sfx.whoosh();
  paint(0);
  glide(320, 0, 1, () => { try { go(); } finally { setTimeout(open, 340); } }); // 새 곳을 그리고 이름을 읽을 짬
}

// 덮일 때까지 기다린다 (집에 들어가고 나올 때). 부른 쪽이 곧바로 장면을 바꾸면 그 뒤에 저절로 걷힌다
function coverScreen(zone, name = '') { return new Promise((ok) => warpCurtain(zone, ok, name)); }

// ---------- 걷기 손잡이, 시점 단추, 시계 (2026-12-24) ----------
function drawStick(k, x, y, dx = 0, dy = 0, run = false) {
  const el = $('#stick');
  if (k === 'end') { el.classList.remove('on', 'run'); el.style.left = el.style.top = ''; el.firstElementChild.style.transform = ''; return; }
  el.classList.add('on');
  el.classList.toggle('run', run);
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  el.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
}
function drawTilt(i) {
  const b = $('#btnTilt');
  b.dataset.t = String(i);
  b.setAttribute('aria-label', `보는 높이 바꾸기 (지금 ${['낮게', '보통', '위에서'][i]})`);
}
// 나눔 종탑: 내가 울리면 마을에 있는 친구 모두에게 들린다 (소식 nanum b:1). 종소리가 잦아든 뒤에 다시 울린다
function ringBell() {
  if (!village.ringBell()) { toast('종소리가 잦아들면 또 울릴 수 있어요.', 1600); return; }
  village.faceBell();
  const pr = $('#prompt'); // 종이 흔들리는 동안 말풍선을 잠깐 치운다
  pr.classList.add('hush'); clearTimeout(ringBell.t); ringBell.t = setTimeout(() => pr.classList.remove('hush'), 4500);
  sfx.church(1);
  if (net) net.send('nanum', { b: 1 });
  logLine(state.me.village_name, '🔔 나눔 종을 울렸어요', true);
}
function drawClock() {
  const el = $('#clock');
  if (!el || document.hidden) return;
  const d = new Date(), H = d.getHours();
  el.querySelector('i').textContent = H < 12 ? '오전' : '오후';
  el.querySelector('b').textContent = `${H % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
  el.querySelector('span').textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`;
}
setInterval(drawClock, 5000);

// ---------- 관광버스 함께 타기 (2026-12-24, 목사님 결정. 건의함: 관광버스에 친구도 같이 타기) ----------
// 관광버스를 운전하는 아이의 버스에 마을 친구가 넷까지 함께 탄다. 두 아이가 모두 좋다고 해야 탄다:
// 타고 싶은 아이가 묻고(bj) 운전하는 아이가 '태워 주기'를 누르거나, 운전하는 아이가 부르고(bi) 친구가 '탈래요'를 누른다.
// 함께 탄 아이는 언제든 '내리기'로 내리고, 운전하는 아이는 친구 목록에서 '내려 주기'를 누르거나 버스에서 내리면 모두 내린다.
// 버스 자리와 움직임은 js/world.js(boardBus, syncBus), 소식 모양은 js/net.js(bi, bj, bjr, bus)
const busCalled = new Map(); // 내가 운전할 때 부른 친구 id → 부른 때 (1분 안에 '탈래요'로 대답하면 바로 태운다)
const busHold = new Map(); // 내가 운전할 때 막 자리를 내준 친구 id → { s, at } (그 친구가 탔다고 알리기 전까지 자리를 잡아 둔다)
const BUS_SEATS = 4; // js/vehicles.js 관광버스 paxSeats 수, js/net.js의 자리 번호(0~3)와 같다
let busWant = null, busNear = '', busWalkAt = 0;
const myBus = () => !!(village && village.busOf('me'));
function busSeat() {
  const now = Date.now();
  for (const [id, x] of busHold) if (now - x.at > 8000) busHold.delete(id);
  const used = new Set(village.busRiders('me').map((r) => r.s));
  for (const x of busHold.values()) used.add(x.s);
  return Array.from({ length: BUS_SEATS }, (_, i) => i).find((s) => !used.has(s));
}
const nameOf = (id) => (state.people.get(id) || {}).name || '친구';
// 운전하는 아이의 대답 (ok면 자리 번호)
function busAnswer(id, ok, b = 3) {
  if (!net) return;
  if (ok) {
    const s = busSeat();
    if (!myBus() || s === undefined) { net.send('bjr', { to: id, ok: false, b: myBus() ? 1 : 2 }); return; }
    busHold.set(id, { s, at: Date.now() });
    net.send('bjr', { to: id, ok: true, s });
  } else net.send('bjr', { to: id, ok: false, b });
}
// 태워 달라는 카드와 태워 준다는 카드. 여럿이 한꺼번에 물으면 온 차례대로 하나씩 띄운다 (늦게 온 카드가 앞 카드를 덮지 않게).
// 온 지 20초가 지나면 '다음에'로 답한다 (물어본 아이는 30초까지 기다린다). key: 친구 id (같은 친구의 카드는 하나만)
const busCards = [];
function showBusCard(key, text, yes, onYes, onNo) {
  if (busCards.some((c) => c.key === key)) return;
  const item = { key, onYes, onNo };
  const more = h('small', { class: 'note', hidden: true });
  item.more = more;
  item.el = h('div', { class: 'invite-card dm-card', role: 'status' },
    h('div', { class: 'dm-ic', 'aria-hidden': 'true' }, '🚌'),
    h('div', { class: 'inv-main' },
      h('p', {}, text), more,
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => endBusCard(item, false) }, '다음에'),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => endBusCard(item, true) }, yes))));
  item.timer = setTimeout(() => endBusCard(item, false), 20000);
  busCards.push(item);
  drawBusCards();
}
function endBusCard(item, ans, quiet) {
  const i = busCards.indexOf(item);
  if (i < 0) return;
  busCards.splice(i, 1);
  clearTimeout(item.timer);
  item.el.remove();
  if (!quiet) { if (ans) item.onYes(); else if (item.onNo) item.onNo(); }
  drawBusCards();
}
function drawBusCards() {
  const c = busCards[0];
  if (!c) return;
  if (!c.el.isConnected) { sfx.invite(); document.body.append(c.el); }
  c.more.hidden = busCards.length < 2;
  c.more.textContent = `기다리는 친구가 ${busCards.length - 1}명 더 있어요.`;
}
function busNet(type, id, p, name) {
  const me = state.me && state.me.id;
  if (!state.features.race) return;
  if (type === 'bus') {
    const was = village.remotes.get(id) && village.remotes.get(id).busOn;
    village.setRemoteBus(id, p.h === me ? 'me' : p.h, p.s);
    if (p.h === me) {
      busHold.delete(id);
      if (!myBus()) { busAnswer(id, false, 4); return; } // 내 버스가 없는데 탔다고 하면 내리라고 알린다
      if (!was || was.h !== 'me') { sfx.ding(); toast(`🚌 ${josa(name, '이가', '가')} 내 관광버스에 탔어요!`, 2600); }
    } else if (!p.h && was && was.h === 'me') toast(`🚏 ${josa(name, '이가', '가')} 관광버스에서 내렸어요.`, 2400);
    drawRideBtn();
    return;
  }
  if (type === 'bi') { // 운전하는 친구가 나를 불렀다
    if (village.aboard || village.ride || village.mode !== 'play' || village.atHome) return;
    showBusCard(id, [h('b', {}, name), `${josa(name, '이가', '가').slice(name.length)} 관광버스에 태워 준대요!`], '탈래요', () => {
      busWant = { id, at: Date.now() };
      if (net) net.send('bj', { to: id, y: 1 });
    });
    return;
  }
  if (type === 'bj') { // 친구가 내 버스에 타고 싶어 한다
    if (!myBus()) { busAnswer(id, false, 2); return; }
    if (busSeat() === undefined) { busAnswer(id, false, 1); return; }
    const called = busCalled.get(id);
    if (p.y && called && Date.now() - called < 60000) { busCalled.delete(id); busAnswer(id, true); return; }
    showBusCard(id, [h('b', {}, name), `${josa(name, '이가', '가').slice(name.length)} 내 관광버스에 타고 싶대요!`], '태워 주기', () => busAnswer(id, true), () => busAnswer(id, false, 3));
    return;
  }
  if (type === 'bjr') { // 운전하는 친구의 대답
    if (!p.ok && p.b === 4) { if (village.aboard && village.aboard.h === id) village.leaveBus('host'); return; }
    if (!busWant || busWant.id !== id || Date.now() - busWant.at > 30000) return;
    busWant = null;
    if (!p.ok) { toast(p.b === 1 ? `${josa(name, '의', '의')} 관광버스 자리가 꽉 찼어요. 다음에 타요!` : p.b === 2 ? `${josa(name, '은', '는')} 지금 관광버스를 타고 있지 않아요.` : `${josa(name, '이가', '가')} 다음에 태워 준대요.`, 2800); return; }
    if (!village.busOf(id)) { toast(`${josa(name, '의', '의')} 관광버스가 보이지 않아요. 가까이 가서 다시 해 봐요.`, 2800); return; }
    if (!village.boardBus(id, p.s)) { toast('하던 놀이를 마치고 타 봐요.', 2400); return; }
    net.send('bus', { h: id, s: p.s });
    setActivity('bus');
    sfx.pop();
    toast(`🚌 ${josa(name, '의', '의')} 관광버스에 탔어요! 내리고 싶으면 '내리기'를 눌러요.`, 3200);
    drawRideBtn();
  }
}
// 타고 싶다고 묻기 (가까이 있는 친구 버스, 또는 친구 목록에서)
function askBus(id) {
  if (!net || !village.busOf(id)) { toast('친구가 관광버스를 타고 있을 때 함께 탈 수 있어요.', 2400); return; }
  if (village.busRiders(id).length >= BUS_SEATS) { toast(`${josa(nameOf(id), '의', '의')} 관광버스 자리가 꽉 찼어요.`, 2400); return; }
  busWant = { id, at: Date.now() };
  net.send('bj', { to: id, y: 0 });
  sfx.pop();
  toast(`${josa(nameOf(id), '에게', '에게')} 타도 되는지 물어봤어요. 조금 기다려요!`, 2600);
}
// 운전하는 아이: 친구 부르기와 내려 주기
function callBus(id) {
  if (!net || !myBus()) return;
  if (busSeat() === undefined) { toast('관광버스 자리가 꽉 찼어요. 친구는 넷까지 탈 수 있어요.', 2600); return; }
  busCalled.set(id, Date.now());
  net.send('bi', { to: id });
  sfx.pop();
  toast(`${josa(nameOf(id), '에게', '에게')} 같이 타자고 했어요!`, 2400);
}
function dropBus(id) { busAnswer(id, false, 4); village.setRemoteBus(id, '', 0); drawRideBtn(); }
function onBus(on, why) {
  if (on) { // 탄 채로 걸으려고 했다
    if (why === 'walk' && performance.now() - busWalkAt > 4000) { busWalkAt = performance.now(); toast("관광버스에서 내리려면 '내리기'를 눌러요.", 2200); }
    return;
  }
  if (net) net.send('bus', { h: '' });
  if (myAct === 'bus') setActivity('');
  if (why === 'host') toast('운전하는 친구가 관광버스에서 내려 줬어요.', 2400);
  else if (why === 'gone') toast('관광버스가 떠나서 내렸어요.', 2400);
  drawRideBtn();
}
function busLeft(id) {
  busCalled.delete(id); busHold.delete(id);
  if (busWant && busWant.id === id) busWant = null;
  const c = busCards.find((x) => x.key === id);
  if (c) endBusCard(c, false, true); // 나간 친구의 카드는 치운다
}
// 가까이(5m 안) 있는 친구 관광버스: '타기' 단추가 '버스 타기'로 바뀐다
setInterval(() => {
  if (!village || !village.player) return;
  let near = '';
  if (state.features && state.features.race && !village.aboard && !village.ride && village.mode === 'play' && !village.atHome) {
    const q = village.player.root.position;
    let best = 5;
    for (const r of village.remotes.values()) {
      if (!village.busOf(r.id) || village.busRiders(r.id).length >= BUS_SEATS) continue;
      const d = Math.hypot(r.av.root.position.x - q.x, r.av.root.position.z - q.z);
      if (d < best) { best = d; near = r.id; }
    }
  }
  if (near !== busNear) { busNear = near; drawRideBtn(); }
}, 400);

// ---------- 곤충 채집 ----------
let bugBook = null;
async function loadBugBook() {
  try { bugBook = await rpc('kids_bug_book', { p_token: token() }); } catch (e) { if (e.code === 'SESSION') sessionLost(); bugBook = bugBook || { mine: {} }; }
  return bugBook;
}
function onBug(i, kind) {
  if (!state.features.bugs) { toast('곤충 채집은 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  if (!playOpen()) { toast(`${unlockHint()} 곤충을 잡을 수 있어요!`, 3000); return; }
  village.startNet(i, catchChance(kind), async (hit, k, w) => {
    sfx.whoosh();
    if (!hit) { toast(`앗, ${josa(k.name, '이', '가')} 날아갔어요! 다른 곤충을 찾아봐요.`, 2400); return; }
    try {
      const r = await rpc('kids_bug_catch', { p_token: token(), p_bug: k.id });
      sfx.success();
      if (net) net.send('bug', { s: i, w, b: k.id });
      if (bugBook) bugBook.mine[k.id] = { ...(bugBook.mine[k.id] || {}), count: r.count };
      showCatchCard(k, r.count, r.kinds);
    } catch (e) {
      if (e.code === 'SESSION') { sessionLost(); return; }
      toast(message(e), 2800);
    }
  });
}
let catchCard = null;
function showCatchCard(k, count, kinds) {
  if (catchCard) catchCard.remove();
  const close = () => { if (catchCard === card) { card.remove(); catchCard = null; } };
  const ic = h('div', { class: 'bug-ic', 'aria-hidden': 'true' });
  ic.innerHTML = bugIcon(k.id);
  const card = h('div', { class: 'invite-card catch-card', role: 'status' }, ic,
    h('div', { class: 'inv-main' },
      h('p', {}, h('b', {}, `${josa(k.name, '을', '를')} 잡았어요!`), ' ',
        count === 1 ? `처음 잡았어요. 곤충 도감에 올랐어요! (${kinds}/${BUGS.length}가지)` : `지금까지 ${count}마리 잡았어요.`),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: close }, '닫기'),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { close(); openBag(k.id); } }, '도감 보기'))));
  catchCard = card;
  document.body.append(card);
  setTimeout(close, 6500);
}

// ---------- 모래사장 보물 캐기 ----------
let treasureBook = null;
async function loadTreasureBook() {
  try { treasureBook = await rpc('kids_treasure_book', { p_token: token() }); } catch (e) { if (e.code === 'SESSION') sessionLost(); treasureBook = treasureBook || { mine: {} }; }
  return treasureBook;
}
function onDig(i) {
  if (!state.features.beach) { toast('보물 캐기는 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  if (!playOpen()) { toast(`${unlockHint()} 보물을 캘 수 있어요!`, 3000); return; }
  village.startDig(i, async () => {
    try {
      const r = await rpc('kids_dig', { p_token: token() });
      village.digResult(r.item);
      if (treasureBook) treasureBook.mine[r.item] = r.count;
      setTimeout(() => showTreasureCard(r), 1500);
    } catch (e) {
      village.digResult(null);
      if (e.code === 'SESSION') { sessionLost(); return; }
      toast(message(e), 2800);
    }
  });
}
let treasureCard = null;
function showTreasureCard(r) {
  const t = treasureById(r.item) || { name: r.name, rarity: r.rarity, desc: '' };
  if (treasureCard) treasureCard.remove();
  const close = () => { if (treasureCard === card) { card.remove(); treasureCard = null; } };
  const ic = h('div', { class: 'bug-ic', 'aria-hidden': 'true' });
  ic.innerHTML = treasureIcon(r.item, 56);
  const kinds = TREASURES.filter((x) => x.rarity >= 0).length;
  let line;
  if (t.rarity < 0) line = '주워서 모래사장이 깨끗해졌어요!';
  else if (r.first) line = `처음 캤어요. 보물 도감에 올랐어요! (${r.kinds}/${kinds}가지)`;
  else line = `지금까지 ${r.count}개 캤어요.`;
  const note = r.item === 'bottle' ? h('p', { class: 'bottle-note' }, `편지를 펼쳐 봤어요. “${BOTTLE_NOTES[Math.floor(Math.random() * BOTTLE_NOTES.length)]}”`) : null;
  const card = h('div', { class: 'invite-card catch-card', role: 'status' }, ic,
    h('div', { class: 'inv-main' },
      h('p', {}, h('b', {}, `${josa(t.name, '을', '를')} ${t.rarity < 0 ? '주웠어요' : '캤어요'}!`), ' ', line),
      note,
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: close }, '닫기'),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { close(); openBag(null, r.item); } }, '도감 보기'))));
  treasureCard = card;
  document.body.append(card);
  if (t.rarity >= 2) { confetti(); sfx.success(); } else if (t.rarity < 0) sfx.blub(); else sfx.fruit();
  setTimeout(close, note ? 9000 : 6500);
}

// ---------- 진숲 갯벌 (2026-12-15) ----------
// 물이 빠졌을 때 거품이 오르는 구멍을 호미로 살살 파서 갯벌 친구를 만나고, 살펴본 뒤 갯벌에 돌려보낸다 (서버 kids_getbol_find)
let gbBook = null;
async function loadGbBook() {
  try { gbBook = await rpc('kids_getbol_book', { p_token: token() }); } catch (e) { if (e.code === 'SESSION') sessionLost(); gbBook = gbBook || { mine: {} }; }
  return gbBook;
}
async function onGbDig(i) {
  if (!state.features.getbol) { toast('진숲 갯벌은 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  if (!playOpen()) await refreshToday();
  if (!playOpen()) { toast(`${unlockHint()} 갯벌 친구를 만날 수 있어요!`, 3000); return; }
  if (!tideAt().open) { toast('물이 들어와서 지금은 갯벌에 들어갈 수 없어요. 물때판에서 물이 빠지는 때를 봐요.', 3200); return; }
  village.startDig(i, async () => {
    try {
      const r = await rpc('kids_getbol_find', { p_token: token() });
      village.digResult(r.item);
      if (gbBook) gbBook.mine[r.item] = r.count;
      setTimeout(() => showGbCard(r), 1500);
    } catch (e) {
      village.digResult(null);
      if (e.code === 'SESSION') { sessionLost(); return; }
      toast(message(e), 2800);
    }
  }, village.getbol);
}
let gbCard = null;
function showGbCard(r) {
  const k = gbKind(r.item) || { name: r.name, rarity: r.rarity, say: '' };
  if (gbCard) gbCard.remove();
  const close = () => { if (gbCard === card) { card.remove(); gbCard = null; } };
  const ic = h('div', { class: 'bug-ic', 'aria-hidden': 'true' });
  ic.innerHTML = gbIcon(r.item, 56);
  const line = r.first ? `처음 만났어요. 갯벌 도감에 올랐어요! (${r.kinds}/${GB_KINDS.length}가지)` : `지금까지 ${r.count}번 만났어요.`;
  const card = h('div', { class: 'invite-card catch-card', role: 'status' }, ic,
    h('div', { class: 'inv-main' },
      h('p', {}, h('b', {}, `${josa(k.name, '을', '를')} 만났어요!`), ' ', k.say || '', ' ', line),
      h('p', { class: 'note' }, '살펴보고 살던 갯벌에 살며시 돌려보냈어요.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: close }, '닫기'),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { close(); openBag(null, null, r.item); } }, '도감 보기'))));
  gbCard = card;
  document.body.append(card);
  if (k.rarity >= 2) { confetti(); sfx.success(); } else sfx.fruit();
  setTimeout(close, 7000);
}
// 물때 알림 (js/getbol.js가 부른다)
function onGbTide(kind) {
  if (kind === 'warn') toast('곧 밀물이 들어와요! 바닷가 풀밭 쪽으로 나갈 준비를 해요.', 3600);
  else if (kind === 'flood') toast('밀물이 들어와요! 바닷가 풀밭으로 걸어 나가요. 진짜 갯벌에서도 물때를 꼭 지켜요.', 4200);
  else if (kind === 'open') toast('물이 빠졌어요! 진숲 갯벌에 들어갈 수 있어요.', 2800);
}
// 남은 초를 '3분 20초'처럼
const minSec = (sec) => { const t = Math.max(0, Math.round(sec)), m = Math.floor(t / 60), s2 = t % 60; return m ? (s2 ? `${m}분 ${s2}초` : `${m}분`) : `${s2}초`; };
// 물때판: 지금 물때, 다음 물때까지, 갯벌 안전 수칙, 도감
function openGetbolBoard() {
  if (!state.features.getbol) { toast('진숲 갯벌은 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  const now = h('p', { class: 'result-big' }), when = h('p', {});
  const draw = () => {
    const t = tideAt();
    now.textContent = t.open ? (t.warn ? '🌊 곧 밀물이 들어와요' : '🦀 물이 빠졌어요 (간조)') : t.name === '썰물' ? '⬇️ 물이 빠지는 중 (썰물)' : t.name === '밀물' ? '⬆️ 물이 들어오는 중 (밀물)' : '🌊 물이 가득 찼어요 (만조)';
    when.textContent = t.open ? `갯벌에 들어갈 수 있어요. 밀물까지 ${minSec(t.left)} 남았어요.` : `갯벌에 들어갈 수 없어요. ${minSec(t.left)} 뒤에 물이 빠져요.`;
  };
  draw();
  const timer = setInterval(() => { if (!document.body.contains(now)) { clearInterval(timer); return; } draw(); }, 1000);
  const body = h('div', { class: 'talk' }, now, when,
    h('p', {}, '물이 빠지면 펄 위를 걸어 다닐 수 있어요. 거품이 보글보글 오르는 구멍을 누르면 호미로 살살 파서 갯벌 친구를 만나요. 만난 친구는 살펴보고 갯벌에 돌려보내요.'),
    h('p', { class: 'note' }, `진짜 바다는 밀물과 썰물이 하루에 두 번씩 바뀌어요(높은 물과 다음 높은 물 사이가 약 12시간 25분). 진숲 갯벌은 놀이라서 ${TIDE_P / 60}분마다 한 바퀴 돌아요.`),
    h('p', { class: 'note' }, "우리나라 서해안과 남해안의 갯벌 네 곳(서천, 고창, 신안, 보성-순천)이 2021년에 유네스코 세계유산 '한국의 갯벌'이 되었어요. 갯벌은 수많은 생물이 사는 집이에요."),
    h('h3', {}, '갯벌에 갈 때 지켜요'),
    h('ul', { class: 'gb-safe' }, GB_SAFETY.map((x) => h('li', {}, x))),
    h('p', { class: 'note' }, '해양경찰청 갯벌 안전 수칙에서 골랐어요.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '닫기'),
      h('button', { class: 'btn btn-go', type: 'button', onclick: () => { modal.close(); openBag(null, null, 'getbol'); } }, '🦀 갯벌 도감')));
  openSheet('진숲 갯벌 물때판', body, 'talk-sheet');
}

// ---------- 진숲 쉼터 (2026-12-15) ----------
// 주문 창에서 마실 것을 고르면 잔을 들고(열매는 들지 않는다), 바다가 보이는 의자에 앉아 쉰다. 숨 고르기와 쉼 말씀
// 진숲 노래방 (2026-12-15): 저작권이 끝난 찬송가를 반주에 맞춰 부른다. 부르는 동안 배경음악을 멈춘다
function openSing() {
  hideHint();
  $('#sayPanel').hidden = true;
  village.setPaused(true);
  const k = makeKaraoke({ sfx, confetti });
  setActivity('sing');
  setScene('piano');
  modal.open('🎤 진숲 노래방', k.el, { cls: 'sing-sheet', onClose: () => { k.stop(); village.setPaused(false); setActivity(''); setScene('village'); } });
}
// 진숲 해수욕장 안내판 (2026-12-22): 노는 법과 물놀이 안전 수칙 (행정안전부 어린이 안전교육 물놀이 자료의 내용을 쉬운 말로 풀었다)
function openSwimBeach() {
  openSheet('진숲 해수욕장', h('div', { class: 'talk' },
    h('p', { class: 'result-big' }, '🏖️ 바다에서 헤엄쳐요!'),
    h('p', {}, '모래밭을 지나 물로 걸어 들어가면 점점 깊어지고, 깊은 곳에서는 저절로 헤엄쳐요. 자유형, 배영, 접영과 튜브를 고를 수 있어요. 노란 부표 줄 안에서만 놀아요.'),
    h('h3', {}, '진짜 바다에 가면 지켜요'),
    h('ul', { class: 'gb-safe' }, ['물에 들어가기 전에 준비 운동을 해요.', '보호자가 지켜보거나 안전요원이 있는 곳에서만 놀아요.', '몸에 맞는 구명조끼를 입고 끈을 꼭 채워요.', '튜브만 믿고 깊은 곳이나 먼 곳으로 나가지 않아요.', '비가 오거나 천둥 번개가 치면 바로 물에서 나와요.', '몸이 떨리거나 입술이 파래지면 나와서 몸을 따뜻하게 하고 쉬어요.', '물에 빠진 사람을 보면 직접 뛰어들지 말고 안전요원과 어른을 불러요.'].map((x) => h('li', {}, x))),
    h('p', { class: 'note' }, '행정안전부 어린이 물놀이 안전 자료를 쉬운 말로 풀었어요.'),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '알겠어요'))), 'talk-sheet');
}
// 야곱의 사닥다리 (2026-12-22): 창세기 28장 말씀. 본문은 개역한글판을 고치지 않고 넣었다
function openLadder() {
  openSheet('야곱의 사닥다리', h('div', { class: 'talk xmas-card' },
    h('p', { class: 'result-big' }, '야곱이 꿈에서 본 사닥다리예요'),
    h('p', {}, '야곱은 집을 떠나 먼 길을 가다가 해가 져서, 돌을 베개로 삼고 누워 잠이 들었어요. (창세기 28장 10~11절)'),
    LADDER_VERSES.map(([ref, t]) => h('blockquote', { class: 'xmas-verse' }, `“${t}”`, h('cite', {}, `${ref} · 성경전서 개역한글판 · 대한성서공회`))),
    h('p', {}, "아침에 일어난 야곱은 베개로 삼았던 돌을 기둥으로 세우고, 그곳 이름을 '벧엘'이라고 불렀어요. (창세기 28장 18~19절)"),
    h('p', { class: 'note' }, "'하나님의 사자'는 하나님이 보내신 천사를 말해요. 이 이야기에는 천사가 어떻게 생겼는지 적혀 있지 않아서, 마을에서는 흰옷을 입고 빛나는 모습으로 꾸몄어요."),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '알겠어요'))), 'talk-sheet');
}
// 마음을 올려 드리는 곳 (2026-12-29, 건의함 181번, 목사님): 하나님께 드리고 싶은 이야기를 적으면 고른 색 연기를 입고 하늘로 올라간다.
// 글은 어디에도 남기지 않는다(목사님이 고름). 서버로 보내지 않고 기기에도 적지 않으며, 이 화면에서 그림으로만 그렸다가 지운다.
// 시편 141편 2절은 성경전서 개역한글판 본문을 고치지 않고 넣었다
const PRAY_VERSE = ['시편 141편 2절', '나의 기도가 주의 앞에 분향함과 같이 되며 나의 손 드는 것이 저녁 제사 같이 되게 하소서'];
let prayColor = PRAY_COLORS[0][0], praySparks = []; // 꽃가루와 반짝이 (2026-12-30, 건의함 184번)
function openPray() {
  if (village.praying) { toast('이야기가 올라가고 있어요. 조금만 기다려요.', 2200); return; }
  const text = h('textarea', { class: 'sg-text', maxlength: 300, rows: 5, placeholder: '하나님께 드리고 싶은 말, 오늘 기분, 고마운 일, 걱정되는 일… 어떤 이야기든 좋아요.', 'aria-label': '하나님께 드리는 이야기' });
  const chips = h('div', { class: 'gift-msgs', role: 'group', 'aria-label': '연기 색' });
  const left = h('small', { class: 'note' }, '0 / 300');
  const send = h('button', { class: 'btn btn-go', type: 'button', disabled: true, onclick: () => {
    const t = text.value.trim();
    if (!t) return;
    text.value = ''; // 창을 닫으면 글이 남지 않게
    modal.close();
    village.praying = true;
    sfx.pop();
    village.sendPrayer(t, prayColor, () => { village.praying = false; toast('이야기가 하나님께 올라갔어요.', 3000); }, praySparks.slice());
  } }, '하나님께 올려 드리기');
  const drawChips = () => chips.replaceChildren(...PRAY_COLORS.map(([c, name]) => h('button', { class: 'chip pray-chip', type: 'button', 'aria-pressed': String(prayColor === c), onclick: () => { prayColor = c; drawChips(); } }, h('i', { style: `background:${c}`, 'aria-hidden': 'true' }), name)));
  drawChips();
  const sparkChips = h('div', { class: 'gift-msgs', role: 'group', 'aria-label': '함께 날릴 꽃가루와 반짝이' });
  const drawSparks = () => sparkChips.replaceChildren(...PRAY_SPARKS.map(([c, name, kind]) => h('button', { class: 'chip pray-chip', type: 'button', 'aria-pressed': String(praySparks.includes(c)), onclick: () => { praySparks = praySparks.includes(c) ? praySparks.filter((x) => x !== c) : [...praySparks, c]; drawSparks(); } }, h('i', { class: kind === 'dust' ? 'spark' : 'petal', style: `background:${c}`, 'aria-hidden': 'true' }), name)));
  drawSparks();
  text.addEventListener('input', () => { left.textContent = `${text.value.length} / 300`; send.disabled = !text.value.trim(); });
  openSheet('마음을 올려 드리는 곳', h('div', { class: 'talk' },
    h('p', { class: 'result-big' }, '🙏 하나님께 이야기를 드려요'),
    h('p', {}, '하고 싶은 말을 적고 연기 색을 고른 뒤 올려 드려요. 내 이야기가 고운 색 연기를 입고 하늘로 올라가요.'),
    h('blockquote', { class: 'xmas-verse' }, `“${PRAY_VERSE[1]}”`, h('cite', {}, `${PRAY_VERSE[0]} · 성경전서 개역한글판 · 대한성서공회`)),
    text, left,
    h('h4', {}, '연기 색'), chips,
    h('h4', {}, '함께 날릴 꽃가루와 반짝이'), h('small', { class: 'note' }, '여러 개 골라도 돼요. 안 골라도 돼요.'), sparkChips,
    h('p', { class: 'note' }, '여기 쓴 글은 어디에도 남지 않아요. 선생님도 친구도 볼 수 없고, 하늘로 올라가면 화면에서도 사라져요.'),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { text.value = ''; modal.close(); } }, '다음에'), send)), 'talk-sheet');
  setTimeout(() => { try { text.focus(); } catch (e) { /* 괜찮다 */ } }, 200);
}
// 진숲 네컷 사진관 (2026-12-16): 창 안에서 친구들과 네 컷을 찍는다 (js/photo.js)
function openPhoto() {
  if (!state.features.booth) { toast('네컷 사진관은 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  hideHint();
  $('#sayPanel').hidden = true;
  photo.open();
}
function openCafe() {
  const pick = (d) => {
    modal.close();
    if (village.holdCup(d.id)) { sfx.pop(); toast(`${josa(d.name, '을', '를')} 받았어요! ${d.hot ? '따뜻할 때 ' : ''}바다가 보이는 의자에 앉아 천천히 마셔요.`, 3400); }
  };
  const body = h('div', { class: 'talk cafe' },
    h('p', {}, '바다와 갯벌이 보이는 쉼터예요. 마실 것을 고르면 잔을 받아요. 열매는 들지 않아요.'),
    h('div', { class: 'cafe-menu' }, DRINKS.map((d) => h('button', { class: 'cafe-drink', type: 'button', onclick: () => pick(d) },
      h('span', { class: 'cafe-ic', 'aria-hidden': 'true' }, d.icon), h('b', {}, d.name), h('small', {}, d.hot ? '따뜻해요' : '시원해요')))),
    h('p', { class: 'note' }, '탁자 의자나 서쪽 난간 앞 긴 의자를 누르면 앉아요. 잔을 들고 앉으면 홀짝홀짝 마셔요.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-soft', type: 'button', onclick: () => openBreath() }, '🌬️ 숨 고르기'),
      h('button', { class: 'btn btn-soft', type: 'button', onclick: () => openRestVerse() }, '📖 쉼 말씀'),
      h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '닫기')));
  openSheet('☕ 진숲 쉼터', body, 'talk-sheet');
}
function openRestVerse() {
  openSheet('📖 쉼 말씀', h('div', { class: 'talk' },
    h('blockquote', { class: 'xg-verse' }, ...REST_VERSE.text.map((t) => h('p', {}, t)), h('cite', {}, `${REST_VERSE.ref} (개역한글)`)),
    h('p', {}, '예수님은 지치고 힘든 사람을 부르시고 쉬게 하신다고 말씀하셨어요. 오늘 마음이 무거운 일이 있으면 예수님께 이야기해 봐요.'),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '아멘'))), 'talk-sheet');
}
// 숨 고르기: 동그라미가 커질 때 들이쉬고(4초), 작아질 때 내쉰다(6초). 세 번
function openBreath() {
  const ball = h('div', { class: 'breath-ball' });
  const say = h('p', { class: 'result-big' }, '준비해요');
  const left = h('p', { class: 'note' }, '');
  const body = h('div', { class: 'talk breath' }, h('div', { class: 'breath-wrap' }, ball), say, left,
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '그만하기')));
  openSheet('🌬️ 숨 고르기', body, 'talk-sheet');
  let round = 0, alive = true;
  const step = (phase) => {
    if (!alive || !document.body.contains(ball)) { alive = false; return; }
    if (phase === 'in') {
      if (round >= BREATH.rounds) { say.textContent = '잘했어요!'; left.textContent = '천천히 숨을 쉬며 잠깐 쉬어 갔어요.'; ball.style.transitionDuration = '1.2s'; ball.classList.remove('in'); return; }
      round++;
      say.textContent = '코로 천천히 들이쉬어요';
      left.textContent = `${round} / ${BREATH.rounds}`;
      ball.style.transitionDuration = `${BREATH.inSec}s`;
      ball.classList.add('in');
      setTimeout(() => step('out'), BREATH.inSec * 1000);
    } else {
      say.textContent = '입으로 길게 내쉬어요';
      ball.style.transitionDuration = `${BREATH.outSec}s`;
      ball.classList.remove('in');
      setTimeout(() => step('in'), BREATH.outSec * 1000);
    }
  };
  setTimeout(() => step('in'), 900);
}

// ---------- 가방: 곤충 도감과 내 불꽃 ----------
let shopData = null;
async function loadShop() {
  try { shopData = await rpc('kids_shop', { p_token: token() }); if (shopData && Number.isFinite(shopData.fruits)) setFruits(shopData.fruits); if (shopData) setPetNames(shopData.pet_names); } catch (e) { if (e.code === 'SESSION') sessionLost(); }
  if (rideBtn) drawRideBtn();
  return shopData;
}
async function openBag(focusBug, focusTreasure, focusGb) {
  const body = h('div', { class: 'talk bag' }, h('p', { class: 'fb-empty' }, '가방을 여는 중…'));
  openSheet('내 가방', body, 'bag-sheet');
  const [book, shop, tbook, gb] = await Promise.all([state.features.bugs ? loadBugBook() : null, state.features.shop ? loadShop() : null,
    state.features.beach ? loadTreasureBook() : null, state.features.getbol ? loadGbBook() : null]);
  if (!modal.isOpen) return;
  const secs = [];
  // 불꽃
  const fw = h('section', { class: 'bag-sec' }, h('h3', {}, '🎆 내 불꽃'));
  if (!state.features.shop) fw.append(h('p', { class: 'note' }, '열매 상점은 곧 문을 열어요.'));
  else {
    const items = (shop && shop.items) || {};
    const owned = FW_IDS.filter((id) => items[id] > 0);
    if (!owned.length) fw.append(h('p', { class: 'note' }, '아직 불꽃이 없어요. 열매 상점에서 열매로 살 수 있어요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); village.walkTo('shop'); } }, '열매 상점으로 가기')));
    else fw.append(h('div', { class: 'shop-list' }, owned.map((id) => fwRow(id, items[id], { launch: true }))));
  }
  secs.push(fw);
  // 애완동물
  if (state.features.pets) {
    const items = (shop && shop.items) || {};
    const owned = PET_IDS.filter((id) => items[id] > 0);
    const pets = h('section', { class: 'bag-sec' }, h('h3', {}, '🐾 우리 집 친구'));
    // 이름표 보기 고르기 (친구 동물 이름표에도 쓰이므로 동물이 없어도 보인다)
    const tagPick = () => { const el = petTagPicker(() => el.replaceWith(tagPick())); return el; };
    pets.append(tagPick());
    if (!owned.length) pets.append(h('p', { class: 'note' }, '아직 애완동물이 없어요. 열매 상점에서 열매 30개로 데려올 수 있어요.'));
    else {
      if (state.features.petsall) {
        const n = myPets().length;
        pets.append(h('p', { class: 'note' }, `함께 다니는 친구 ${n}마리 · 우리 집 친구는 모두 데리고 다닐 수 있어요.`));
        // 한꺼번에: 쉬고 있는 동물이 둘 이상이면 '모두 데리고 다니기', 함께 다니는 동물이 둘 이상이면 '모두 집에서 쉬게 하기'
        const all = h('div', { class: 'row' },
          owned.length - n >= 2 ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => setAllPets(owned) }, '🐾 모두 데리고 다니기') : null,
          n >= 2 ? h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => setAllPets([]) }, '모두 집에서 쉬게 하기') : null);
        if (all.childElementCount) pets.append(all);
      } else if (state.features.pets3) pets.append(h('p', { class: 'note' }, `함께 다니는 친구 ${myPets().length}/3마리 · 세 마리까지 데리고 다닐 수 있어요.`));
      if (state.features.race && myPets().length >= 2) pets.append(ridePetPicker());
      pets.append(h('div', { class: 'shop-list' }, owned.map((id) => petRow(id, { owned: true, back: 'bag' }))));
    }
    secs.push(pets);
  }
  // 꾸미기 물건 (모자, 안경, 날개, 특별한 옷)
  if (state.features.wardrobe) {
    const items = (shop && shop.items) || {};
    const owned = WARDROBE_IDS.filter((id) => items[id] > 0);
    const sec = h('section', { class: 'bag-sec' }, h('h3', {}, '👗 꾸미기 물건'));
    if (!owned.length) sec.append(h('p', { class: 'note' }, `아직 없어요. 열매 상점의 꾸미기 칸에서 날개, 망토, 안경 같은 물건을${state.features.hair ? ', 머리 칸에서 여러 머리 모양을' : ''} 살 수 있어요.`));
    else sec.append(h('div', { class: 'bag-chips' }, owned.map((id) => h('span', { class: 'bag-chip' }, WARDROBE[id].name))));
    sec.append(h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); openMaker(false); } }, '옷장 열기')));
    secs.push(sec);
  }
  // 줄넘기 줄
  if (state.features.ropes) {
    const items = (shop && shop.items) || {};
    const owned = ROPE_IDS.filter((id) => id === 'basic' || items[id] > 0);
    const sec = h('section', { class: 'bag-sec' }, h('h3', {}, '🪢 내 줄넘기'),
      h('div', { class: 'bag-chips' }, owned.map((id) => h('span', { class: 'bag-chip' }, ROPES[id].name, myRope() === id ? ' ✓' : ''))),
      h('p', { class: 'note' }, owned.length > 1 ? "줄넘기를 하다가 '줄 고르기'를 누르면 바꿔 쓸 수 있어요." : '열매 상점의 줄넘기 칸에서 여러 가지 줄을 살 수 있어요.'));
    secs.push(sec);
  }
  // 탈것
  if (state.features.race) {
    const own = ownedVehicles();
    const parts = PART_IDS.filter((id) => (shop && shop.items || {})[id] > 0);
    const sec = h('section', { class: 'bag-sec' }, h('h3', {}, '🚗 내 탈것'));
    if (!own.length) sec.append(h('p', { class: 'note' }, '아직 없어요. 열매 상점의 탈것 칸에서 자전거, 오토바이, 자동차를 살 수 있어요.'));
    else sec.append(h('div', { class: 'bag-chips' }, own.map((c) => { const d = VEHICLES[c.id]; return h('button', { class: 'bag-chip', type: 'button', onclick: () => { modal.close(); rideOn(c.id); } }, `${d.icon} ${d.name} 타기`); })),
      parts.length ? h('p', { class: 'note' }, `부품 ${parts.length}개: ${parts.map((id) => `${PARTS[id].icon} ${PARTS[id].name}`).join(', ')}`) : null,
      h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => openGarage() }, '🎨 탈것 꾸미기 (색, 부품)')),
      h('p', { class: 'note' }, "오른쪽 아래 '타기' 단추로도 타고 내려요. 색은 언제든 공짜로 바꾸고, 부품은 열매 상점 탈것 칸에서 사요."));
    secs.push(sec);
  }
  // 수확 바구니 (밭에서 거둔 것)
  if (state.features.farm) {
    if (shop && shop.sell) setCrops(shop.sell.crops);
    const crops = state.crops || {};
    const have = CROP_IDS.filter((id) => crops[id] > 0);
    const sec = h('section', { class: 'bag-sec' }, h('h3', {}, '🥕 수확 바구니'));
    if (!have.length) sec.append(h('p', { class: 'note' }, '아직 거둔 것이 없어요. 내 집 밭에 씨앗을 심으면 며칠 뒤에 거둘 수 있어요.'));
    else sec.append(h('div', { class: 'bag-chips' }, have.map((id) => cropChip(id, crops[id]))),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); openBasket(); } }, '나누기·팔기')));
    secs.push(sec);
  }
  // 팔 수 있는 물고기와 곤충
  if (state.features.sell && shop && shop.sell) {
    const nf = Object.values(shop.sell.fish || {}).reduce((a, n) => a + n, 0);
    const nb = Object.values(shop.sell.bugs || {}).reduce((a, n) => a + n, 0);
    const nt = Object.values(shop.sell.treasures || {}).reduce((a, n) => a + n, 0);
    const nc = Object.values(shop.sell.crops || {}).reduce((a, n) => a + n, 0);
    const what = [nf && `물고기 ${nf}마리`, nb && `곤충 ${nb}마리`, nt && `보물 ${nt}개`, nc && `거둔 채소·꽃 ${nc}개`].filter(Boolean).join(', ');
    const sec = h('section', { class: 'bag-sec' }, h('h3', {}, '🧺 팔 수 있는 것'),
      h('p', { class: 'note' }, what ? `${what}가 가방에 있어요. 열매 상점에서 팔면 열매를 받아요. 흔한 물고기와 곤충은 10마리에 1개, 거둔 채소와 꽃은 오늘 시세대로 받아요 (오늘 ${shop.sell.today || 0}/${shop.sell.cap || 0}개 받음).` : '팔 것이 없어요. 낚시하고, 곤충을 잡고, 보물을 캐고, 밭에서 거두면 열매 상점에서 팔 수 있어요.'));
    if (nf || nb || nt || nc) sec.append(h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { shopTab = 'sell'; modal.close(); village.walkTo('shop'); } }, '열매 상점으로 가기')));
    secs.push(sec);
  }
  // 집 꾸미기 물건
  if (state.features.home) {
    const items = (shop && shop.items) || {};
    const owned = HOME_IDS.filter((id) => items[id] > 0);
    const sec = h('section', { class: 'bag-sec' }, h('h3', {}, '🏠 집 꾸미기 물건'));
    if (!owned.length) sec.append(h('p', { class: 'note' }, '아직 없어요. 열매 상점에서 가구와 씨앗을 사면 내 집을 꾸밀 수 있어요.'));
    else {
      sec.append(h('div', { class: 'bag-chips' }, owned.map((id) => h('span', { class: 'bag-chip' }, homeIcon(id), `${HOME_ITEMS[id].name} ${items[id]}개`))),
        h('p', { class: 'note' }, "내 집에 들어가서 '집 꾸미기'를 누르면 놓을 수 있어요."));
      if (!village.atHome) sec.append(h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); village.walkTo('home'); } }, '내 집으로 가기')));
    }
    secs.push(sec);
  }
  // 곤충 도감
  const bugs = h('section', { class: 'bag-sec' });
  if (!state.features.bugs) bugs.append(h('h3', {}, '🦋 곤충 도감'), h('p', { class: 'note' }, '곤충 채집은 곧 열려요.'));
  else {
    const mine = (book && book.mine) || {};
    const got = BUGS.filter((b) => mine[b.id]).length;
    const detail = h('div', { class: 'bug-detail', hidden: true });
    const show = (b) => {
      const m = mine[b.id];
      detail.hidden = false;
      const ic = h('div', {});
      ic.innerHTML = bugIcon(b.id, !!m);
      detail.replaceChildren(ic, h('div', {},
        h('b', {}, m ? b.name : '아직 못 잡은 곤충'),
        h('p', { class: 'note' }, `${{ flower: '꽃밭', grass: '풀밭', tree: '나무줄기', water: '물가' }[b.habitat]} · ${RARITY_TEXT[b.rarity]}${b.night ? ' · 밤에만' : ''}${m ? ` · ${m.count}마리 잡음` : ''}`),
        h('p', {}, m ? b.desc : `${{ flower: '꽃밭', grass: '풀밭', tree: '나무줄기', water: '물가' }[b.habitat]}에서 찾아봐요.`)));
    };
    const grid = h('div', { class: 'bug-grid' }, BUGS.map((b) => {
      const m = mine[b.id];
      const cell = h('button', { class: 'bug-cell' + (b.id === focusBug ? ' new' : ''), type: 'button', onclick: () => show(b) });
      cell.innerHTML = bugIcon(b.id, !!m);
      cell.append(h('b', {}, m ? b.name : '???'), h('small', {}, m ? `${m.count}마리` : RARITY_TEXT[b.rarity]));
      return cell;
    }));
    bugs.append(h('h3', {}, `🦋 곤충 도감 (${got}/${BUGS.length})`),
      h('p', { class: 'note' }, '꽃밭, 풀밭, 나무줄기, 물가에서 반짝이는 곤충을 눌러 그물로 잡아요. 반딧불이는 밤에만 나와요.'), grid, detail);
    if (focusBug) { const b = bugById(focusBug); if (b) show(b); }
  }
  secs.push(bugs);
  // 보물 도감
  if (state.features.beach) {
    const mine = (tbook && tbook.mine) || {};
    const list = TREASURES.filter((t) => t.rarity >= 0);
    const got = list.filter((t) => mine[t.id]).length;
    const detail = h('div', { class: 'bug-detail', hidden: true });
    const show = (t) => {
      const n = mine[t.id];
      detail.hidden = false;
      const ic = h('div', {});
      ic.innerHTML = n ? treasureIcon(t.id, 56) : treasureShadow(t.id, 56);
      detail.replaceChildren(ic, h('div', {},
        h('b', {}, n ? t.name : '아직 못 찾은 보물'),
        h('p', { class: 'note' }, `${TREASURE_RARITY[t.rarity]}${n ? ` · ${n}개 캠` : ''}`),
        h('p', {}, n ? t.desc : '바닷가 마을 모래밭에서 반짝이는 곳을 파 봐요.')));
    };
    const grid = h('div', { class: 'bug-grid' }, list.map((t) => {
      const n = mine[t.id];
      const cell = h('button', { class: 'bug-cell' + (t.id === focusTreasure ? ' new' : ''), type: 'button', onclick: () => show(t) });
      cell.innerHTML = n ? treasureIcon(t.id, 48) : treasureShadow(t.id, 48);
      cell.append(h('b', {}, n ? t.name : '???'), h('small', {}, n ? `${n}개` : TREASURE_RARITY[t.rarity]));
      return cell;
    }));
    const tr = h('section', { class: 'bag-sec' }, h('h3', {}, `🏝️ 보물 도감 (${got}/${list.length})`),
      h('p', { class: 'note' }, `바닷가 마을 모래밭에서 반짝이는 곳을 눌러 삽으로 파요. 반짝이는 곳은 40초마다 바뀌어요. 오늘 ${(tbook && tbook.today) || 0}번 팠어요 (하루 60번까지).`), grid, detail);
    if (focusTreasure) { const t = treasureById(focusTreasure); if (t && t.rarity >= 0) show(t); }
    if (focusTreasure) secs.unshift(tr); else secs.push(tr);
  }
  // 갯벌 도감 (2026-12-15)
  if (state.features.getbol) {
    const mine = (gb && gb.mine) || {};
    const got = GB_KINDS.filter((k) => mine[k.id]).length;
    const detail = h('div', { class: 'bug-detail', hidden: true });
    const shade = (id, size) => `<span style="filter:brightness(0) opacity(.28);display:inline-block">${gbIcon(id, size)}</span>`;
    const show = (k) => {
      const n = mine[k.id];
      detail.hidden = false;
      const ic = h('div', {});
      ic.innerHTML = n ? gbIcon(k.id, 56) : shade(k.id, 56);
      detail.replaceChildren(ic, h('div', {},
        h('b', {}, n ? k.name : '아직 못 만난 친구'),
        h('p', { class: 'note' }, `${GB_RARITY[k.rarity]}${n ? ` · ${n}번 만남` : ''}`),
        h('p', {}, n ? k.desc : '물이 빠진 진숲 갯벌에서 거품이 오르는 구멍을 파 봐요.'),
        !inSeason(k) && k.off ? h('p', { class: 'note' }, k.off) : null));
    };
    const grid = h('div', { class: 'bug-grid' }, GB_KINDS.map((k) => {
      const n = mine[k.id];
      const cell = h('button', { class: 'bug-cell' + (k.id === focusGb ? ' new' : ''), type: 'button', onclick: () => show(k) });
      cell.innerHTML = n ? gbIcon(k.id, 48) : shade(k.id, 48);
      cell.append(h('b', {}, n ? k.name : '???'), h('small', {}, n ? `${n}번` : GB_RARITY[k.rarity]));
      return cell;
    }));
    const sec = h('section', { class: 'bag-sec' }, h('h3', {}, `🦀 갯벌 도감 (${got}/${GB_KINDS.length})`),
      h('p', { class: 'note' }, `보드게임 공원 서쪽 바닷가의 진숲 갯벌에서 물이 빠졌을 때 거품이 오르는 구멍을 호미로 파요. 오늘 ${(gb && gb.today) || 0}번 팠어요 (하루 60번까지). 만난 친구는 살펴보고 갯벌에 돌려보내요.`), grid, detail);
    const fk = gbKind(focusGb);
    if (fk) show(fk);
    if (focusGb) secs.unshift(sec); else secs.push(sec);
  }
  body.replaceChildren(...secs);
}
// 불꽃 한 줄 (상점과 가방에서 같이 쓴다)
function fwRow(id, count, { buy = false, launch = false, shop = null } = {}) {
  const f = FIREWORKS[id];
  const ic = h('div', { class: 'fw-ic', 'aria-hidden': 'true' });
  ic.innerHTML = fireworkIcon(id);
  const acts = h('div', { class: 'acts' });
  if (buy) acts.append(buyBtn(id, shop, '사기', () => buyFirework(id)));
  if (launch && count > 0) acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); launchFirework(id); } }, '펑! 터트리기'));
  return h('div', { class: 'shop-item' }, ic,
    h('div', {}, h('b', {}, f.name), h('p', {}, f.desc), h('p', {}, count ? `가방에 ${count}개` : '')), acts);
}

// ---------- 애완동물 ----------
// 상점과 가방에 쓰는 작은 그림: 마을에서 따라다니는 3D 모습 그대로 (그리지 못하면 아래 그림)
function petIcon(id) {
  const d = PET_ITEMS[id];
  const src = d ? objThumb('pet:' + id, () => { const p = makeAnyPet(d); p.root.rotation.y = 0.55; return p.root; }) : '';
  if (src) return `<img src="${src}" alt="">`;
  const c = (d || {}).coat || '#ccc';
  const eye = '<circle cx="19" cy="25" r="2.2" fill="#2E2A2A"/><circle cx="29" cy="25" r="2.2" fill="#2E2A2A"/>';
  const face = `<circle cx="24" cy="27" r="13" fill="${c}" stroke="#5A3D2B" stroke-width="1.5"/>${eye}`;
  if (id === 'pet_dog') return `<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="11" cy="22" rx="5" ry="10" fill="#8A5A33"/><ellipse cx="37" cy="22" rx="5" ry="10" fill="#8A5A33"/>${face}<ellipse cx="24" cy="32" rx="6" ry="4.5" fill="#FFF3DA"/><circle cx="24" cy="30" r="2.2" fill="#2E2A2A"/></svg>`;
  if (id === 'pet_cat') return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 20 14 6 23 15zM36 20 34 6 25 15z" fill="${c}" stroke="#5A3D2B" stroke-width="1.5"/>${face}<path d="M22 31h4l-2 2z" fill="#EF8FA0"/><path d="M14 30h-6M14 33h-6M34 30h6M34 33h6" stroke="#5A3D2B" stroke-width="1"/></svg>`;
  if (id === 'pet_rabbit') return `<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="18" cy="12" rx="4.5" ry="11" fill="${c}" stroke="#5A3D2B" stroke-width="1.5"/><ellipse cx="30" cy="12" rx="4.5" ry="11" fill="${c}" stroke="#5A3D2B" stroke-width="1.5"/><ellipse cx="18" cy="12" rx="2" ry="7" fill="#F6B8C8"/><ellipse cx="30" cy="12" rx="2" ry="7" fill="#F6B8C8"/>${face}<circle cx="24" cy="31" r="2" fill="#F6B8C8"/></svg>`;
  if (id === 'pet_parrot') return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6c-3 2-4 5-3 8" stroke="#3DBB5C" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="24" cy="26" r="15" fill="${c}" stroke="#5A3D2B" stroke-width="1.5"/><ellipse cx="24" cy="30" rx="10" ry="8" fill="#F6D55C"/><circle cx="17" cy="23" r="4" fill="#fff"/><circle cx="31" cy="23" r="4" fill="#fff"/><circle cx="17.5" cy="23.5" r="2" fill="#2E2A2A"/><circle cx="30.5" cy="23.5" r="2" fill="#2E2A2A"/><path d="M20 28q4-4 8 0q-1 7-4 8q-3-1-4-8z" fill="#F3E6C8" stroke="#5A3D2B" stroke-width="1.2"/></svg>`;
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="28" r="14" fill="${c}" stroke="#5A3D2B" stroke-width="1.5"/><path d="M22 13c1-3 3-4 5-3" stroke="#5A3D2B" stroke-width="1.5" fill="none"/>${eye}<path d="M20 30h8l-4 4z" fill="#F49A4C"/></svg>`;
}
// item: 품종 (강아지는 크기에 따라 짖는 소리 높낮이가 다르다)
function petSound(kind, item) {
  if (kind === 'cat') sfx.meow(); else if (kind === 'rabbit') sfx.sniff(); else if (kind === 'chick') sfx.peep(); else if (kind === 'parrot') sfx.squawk();
  else if (kind === 'lion' || kind === 'tiger') sfx.cubRoar(); else if (kind === 'bear') sfx.grumble(); else if (kind === 'trex') sfx.dinoRoar(); else if (kind === 'giraffe') sfx.snort(); else if (kind === 'turtle') sfx.blub();
  else sfx.bark(false, ((PET_ITEMS[item] || {}).look || {}).size || 1);
}
// ---------- 내 애완동물: 가진 동물은 모두 데리고 다닌다 (서버에 petsall이 없으면 예전처럼 세 마리까지) ----------
// 2026-12-05 '애완동물 제한 없이 데리고 다니게 해 줘'에 따라 세 마리 제한을 풀었다 (sql/2026-12-05-pets-all.sql)
const petMax = () => (state.features.petsall ? Infinity : 3);
const PET_GIFT_DAY = 3;
// state.me.pets: 데리고 다니는 동물 id 목록 (순서대로 내 왼쪽 뒤, 오른쪽 뒤, 가운데 뒤, 넷째부터는 그 뒤에 세 마리씩 줄지어)
function myPets() {
  const m = state.me;
  if (!m) return [];
  if (Array.isArray(m.pets)) return m.pets.map((q) => (typeof q === 'string' ? q : q && q.item)).filter((it) => it && PET_ITEMS[it]);
  return m.pet && PET_ITEMS[m.pet] ? [m.pet] : [];
}
// 서버가 준 목록(from.pets: [{item, name}])을 state.me에 (예전 서버는 pet 한 마리만 준다)
function takeMyPets(m, from = m) {
  if (!m || !from) return;
  if (Array.isArray(from.pets)) {
    const names = { ...(state.petNames || {}) };
    const list = [];
    for (const q of from.pets) {
      const it = q && (typeof q === 'string' ? q : q.item);
      if (!it || !PET_ITEMS[it] || list.includes(it)) continue;
      list.push(it);
      if (typeof q === 'object' && 'name' in q) names[it] = q.name || '';
    }
    state.petNames = names;
    m.pets = list;
  } else m.pets = from.pet && PET_ITEMS[from.pet] ? [from.pet] : [];
  m.pet = m.pets[0] || null;
}
function showMyPets() { village.setPets('me', myPets().map((item) => ({ item, name: petName(item), wear: petUI ? petUI.wearOf(item) : null }))); }
// 동물 돌보기 화면: 산책, 재주, 옷 (js/petui.js, 2026-12-24)
let petUI = null;
function makePetUI() {
  petUI = createPetUI({ h, rpc, token, state, toast, josa, sfx, message, village, modal, openSheet, sessionLost, petSound, petCall, myPets, loadShop, buyBtn,
    net: () => net, shop: () => shopData, setShop: (r) => { shopData = r; setFruits(r.fruits); }, priceOf: (id) => priceOf(id, shopData), showPets: () => { if (state.me) showMyPets(); },
    refreshRest: () => { if (homeUI && homeUI.refreshRest) homeUI.refreshRest(); }, openWearShop: () => { petTab = 'pw'; openShop('pet'); },
    hideBar: () => hidePetBar(), drawBar: (els) => drawPetBar(els), keepBar: (sec) => { clearTimeout(petBarTimer); petBarTimer = setTimeout(hidePetBar, sec * 1000); } });
}
// 친구가 데리고 다니는 동물 [{item, name}] (예전 서버는 pet, pet_name 한 마리)
function personPets(p) {
  if (!p) return [];
  if (Array.isArray(p.pets)) return p.pets.filter((q) => q && PET_ITEMS[q.item]);
  return p.pet && PET_ITEMS[p.pet] ? [{ item: p.pet, name: p.pet_name || '' }] : [];
}
function petCall(it) { return petName(it) || (PET_ITEMS[it] ? PET_ITEMS[it].name : '애완동물'); }
function petSellPrice(id) { return Math.floor(((PET_ITEMS[id] && PET_ITEMS[id].price) || 30) / 2); }

// ---------- 내 애완동물 돌보기: 누르면 아래에 '안아 주기', '먹이 주기' 단추가 잠깐 나온다 ----------
let petBar = null, petBarTimer = 0;
function showPetBar(item) {
  const list = myPets();
  const it = item && list.includes(item) ? item : list[0];
  if (!it || !PET_ITEMS[it]) return;
  const food = PET_FOOD[PET_ITEMS[it].kind];
  if (!petBar) {
    petBar = h('div', { class: 'pet-bar', hidden: true, role: 'group', 'aria-label': '애완동물 돌보기' });
    document.body.append(petBar);
  }
  // 자전거·오토바이·자동차를 타고 있으면 먹이 주기 대신 '태우기'와 '내려서 걷기'를 바꾸는 단추 (2026-12-21)
  const riding = village.ride >= 1 && village.ride <= 4 && myPets().length >= 2;
  const skipped = riding && rideSkipped(it);
  const more = petUI && petUI.on();
  const btns = [
    riding ? h('button', { type: 'button', onclick: () => { hidePetBar(); setRidePet(it, skipped); } }, h('span', { 'aria-hidden': 'true' }, skipped ? '🚌' : '🚶'), skipped ? ' 태우기' : ' 내려서 걷기') : null,
    h('button', { type: 'button', onclick: () => doPetCare('hug', it) }, h('span', { 'aria-hidden': 'true' }, '🤗'), ' 안아 주기'),
    riding ? null : h('button', { type: 'button', onclick: () => doPetCare('feed', it) }, h('span', { 'aria-hidden': 'true' }, food.icon), ' 먹이 주기'),
    ...(more ? petUI.barButtons(it, () => showPetBar(it)) : [])].filter(Boolean);
  const name = h('span', { class: 'pb-name' }, petCall(it)), x = h('button', { type: 'button', class: 'pb-x', 'aria-label': '닫기', onclick: hidePetBar }, '×');
  drawPetBar(more ? [name, petUI.barHead(it), x, h('div', { class: 'pb-btns' }, btns)] : [name, ...btns, x]);
}
function drawPetBar(els) {
  petBar.classList.toggle('v2', !!(petUI && petUI.on()));
  petBar.replaceChildren(...els);
  petBar.hidden = false;
  document.body.classList.add('pet-bar-on');
  clearTimeout(petBarTimer);
  petBarTimer = setTimeout(hidePetBar, petUI && petUI.on() ? 10000 : 7000);
}
function hidePetBar() {
  clearTimeout(petBarTimer);
  if (petBar) petBar.hidden = true;
  document.body.classList.remove('pet-bar-on');
}
function doPetCare(what, item) {
  hidePetBar();
  const r = village.careForPet(what, item);
  if (r === 'ok') { if (net) net.send('pc', { k: what, i: item }); return; }
  if (r === 'pool') toast('물 밖으로 나와서 돌봐 줄 수 있어요.', 2400);
  else if (r === 'busy') toast('지금 하던 일을 마치고 다시 해 봐요.', 2400);
  else toast("데리고 다니는 애완동물이 없어요. 가방의 '우리 집 친구'에서 데리고 다닐 수 있어요.", 3200);
}
// 돌보는 동안 소리와 알림 (내 애완동물만)
function onPetCare(e) {
  if (!e.mine) return;
  if (e.phase === 'hug') { if (e.kind === 'cat') sfx.purr(); else petSound(e.kind, e.item); }
  else if (e.phase === 'eat') sfx.pop();
  else if (e.phase === 'bite') sfx.munch();
  else if (e.phase === 'done') {
    sfx.success();
    if (petUI) petUI.bond(e.what, e.item);
    const name = petCall(e.item);
    if (e.what === 'hug') toast(e.kind === 'giraffe' ? `${josa(name, '이', '가')} 긴 목을 숙여 얼굴을 비볐어요! 무척 좋아해요.` : WILD_KINDS.includes(e.kind) ? `${josa(name, '을', '를')} 꼭 안아 줬어요! 커다란 머리를 비비며 좋아해요.` : `${josa(name, '을', '를')} 꼭 안아 줬어요! ${e.kind === 'dog' ? '좋아서 꼬리를 흔들어요.' : '무척 좋아해요.'}`, 2600);
    else toast(`${josa(name, '이', '가')} ${josa(PET_FOOD[e.kind].name, '을', '를')} 맛있게 먹었어요!`, 2600);
  }
}

// 애완동물 이름표 보기 (2026-12-21 건의함: '이름표 때문에 동물이 안 보여요'). 이 기기에서 아이마다 따로 남긴다.
// touch: 누르거나 안아 줄 때만 잠깐(처음 값), always: 늘, off: 안 보기. 친구 동물 이름표에도 똑같이 쓴다 (js/critters.js tickLabels)
const PET_TAG_MODES = [['touch', '만질 때만'], ['always', '늘 보기'], ['off', '안 보기']];
function petTagKey() { return `kv.petTags.${(state.me && state.me.id) || ''}`; }
function petTagMode() {
  try { const m = localStorage.getItem(petTagKey()); if (PET_TAG_MODES.some(([k]) => k === m)) return m; } catch (e) { /* 처음 값 */ }
  return 'touch';
}
function setPetTagMode(m) {
  try { localStorage.setItem(petTagKey(), m); } catch (e) { /* 이번만 */ }
  village.petTagMode = m;
  toast({ touch: '이제 동물을 누르거나 안아 줄 때만 이름표가 잠깐 보여요.', always: '이제 동물 이름표가 늘 보여요.', off: '이제 동물 이름표가 보이지 않아요.' }[m], 2800);
}
function petTagPicker(onPick) {
  const cur = petTagMode();
  return h('div', { class: 'pet-tag-pick' }, h('span', { class: 'ptp-label' }, '🏷️ 이름표'),
    h('div', { class: 'pet-groups', role: 'radiogroup', 'aria-label': '애완동물 이름표 보기' }, PET_TAG_MODES.map(([k, label]) =>
      h('button', { class: 'pet-group', type: 'button', role: 'radio', 'aria-checked': String(cur === k), 'aria-selected': String(cur === k),
        onclick: () => { if (k !== petTagMode()) { setPetTagMode(k); if (onPick) onPick(); } } }, label))));
}
// 탈것에 함께 탈 애완동물 고르기 (2026-12-21 건의함: 동물을 집에 보내지 않고 관광버스에 태울 동물 고르기).
// 이 기기에 아이마다 '태우지 않을 동물' 목록을 남긴다. 새로 데려온 동물은 처음에 탄다. 고르지 않은 동물은 탈것 곁에서 따라 달린다
function rideSkipKey() { return `kv.rideSkip.${(state.me && state.me.id) || ''}`; }
function rideSkipList() {
  try { const a = JSON.parse(localStorage.getItem(rideSkipKey()) || '[]'); return Array.isArray(a) ? a.filter((it) => PET_ITEMS[it]) : []; } catch (e) { return []; }
}
function rideSkipped(it) { return rideSkipList().includes(it); }
function setRidePet(it, on, quiet = false) {
  const now = rideSkipList().filter((x) => x !== it);
  if (!on) now.push(it);
  try { localStorage.setItem(rideSkipKey(), JSON.stringify(now)); } catch (e) { /* 이번만 */ }
  village.setRideSkip(now);
  if (!quiet) toast(on ? `${josa(petCall(it), '이', '가')} 탈것에 함께 타요.` : `${josa(petCall(it), '은', '는')} 탈것에 타지 않고 곁에서 따라 달려요.`, 2600);
}
// 가방 '우리 집 친구'의 '탈것에 함께 탈 친구': 데리고 다니는 동물마다 누르면 태우기와 안 태우기가 바뀐다
function ridePetPicker() {
  const list = myPets();
  const box = h('div', { class: 'ride-pick' });
  const draw = () => {
    const skip = rideSkipList();
    const n = list.filter((it) => !skip.includes(it)).length;
    box.replaceChildren(h('div', { class: 'rp-head' }, h('span', { class: 'ptp-label' }, '🚌 탈것에 함께 탈 친구'), h('span', { class: 'rp-n' }, `${n}/${list.length}마리`)),
      h('div', { class: 'pet-groups', role: 'group', 'aria-label': '탈것에 함께 탈 친구' }, list.map((it) => {
        const on = !skip.includes(it);
        const ic = h('span', { class: 'rp-ic', 'aria-hidden': 'true' });
        ic.innerHTML = petIcon(it);
        return h('button', { class: 'pet-group rp-pet', type: 'button', 'aria-pressed': String(on), 'aria-selected': String(on),
          onclick: () => { setRidePet(it, !on, true); draw(); } }, ic, h('span', {}, petCall(it)), h('small', {}, on ? ' 타요' : ' 걸어요'));
      })),
      h('p', { class: 'pet-group-note' }, '누르면 바뀌어요. 고르지 않은 친구는 탈것 곁에서 따라 달려요. 자리가 모자라면 데리고 다니는 차례대로 타요. 탈것을 타고 있을 때 동물을 눌러서 바꿀 수도 있어요.'));
  };
  draw();
  return box;
}
// 아이가 지어 준 애완동물 이름
function petName(id) { return (id && state.petNames && state.petNames[id]) || ''; }
function setPetNames(names) {
  if (names && typeof names === 'object') state.petNames = { ...names };
}
const PET_NAME_IDEAS = {
  dog: ['초코', '보리', '콩이', '뭉치', '두부', '복실이'],
  cat: ['나비', '치즈', '구름이', '까망이', '모모', '루루'],
  rabbit: ['솜이', '하양이', '당근이', '토리', '방울이', '꼬미'],
  chick: ['삐약이', '노랑이', '병돌이', '콩알이', '햇살이', '꼬꼬'],
  parrot: ['초록이', '알록이', '깃털이', '말랑이', '피코', '수다쟁이'],
  lion: ['용감이', '갈기', '레오', '노을이', '사랑이', '라온'],
  tiger: ['범이', '어흥이', '줄무늬', '호순이', '산이', '용맹이'],
  bear: ['반달이', '곰돌이', '도토리', '뭉실이', '도담이', '포근이'],
  trex: ['티라노', '쿵쿵이', '렉스', '공룡이', '아기공룡', '크앙이'],
  giraffe: ['키다리', '목길이', '얼룩이', '구름이', '쭈욱이', '잎새'],
  turtle: ['꼬북이', '초록이', '파도', '느릿이', '바다', '진주'],
};
const PET_NAME_OK = /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 ]{1,8}$/;
// 이름 짓기 (데려온 뒤 바로, 또는 가방·상점의 '이름 짓기')
function openPetName(id, fresh = false) {
  const p = PET_ITEMS[id];
  if (!p) return;
  const cur = petName(id);
  const input = h('input', { class: 'pn-input', type: 'text', maxlength: 8, value: cur, placeholder: `예: ${PET_NAME_IDEAS[p.kind][0]}`, 'aria-label': `${p.name} 이름`, autocomplete: 'off' });
  const err = h('p', { class: 'pn-err', role: 'alert' });
  const ic = h('div', { class: 'fw-ic pet big', 'aria-hidden': 'true' });
  ic.innerHTML = petIcon(id);
  let busy = false;
  const save = async (name) => {
    if (busy) return;
    const v = String(name).replace(/\s+/g, ' ').trim();
    if (v && !PET_NAME_OK.test(v)) { err.textContent = message({ code: 'BAD_PET_NAME' }); return; }
    busy = true;
    try {
      const r = await rpc('kids_pet_name', { p_token: token(), p_pet: id, p_name: v });
      setPetNames(r.pet_names);
      if (shopData) shopData.pet_names = r.pet_names;
      if (myPets().includes(id)) { showMyPets(); if (net) net.send('av', {}); }
      modal.close();
      petSound(p.kind);
      if (v) {
        const call = /[가-힣]$/.test(v) ? josa(v, '아', '야') : v;
        village.say('me', `${call}, 안녕!`);
        toast(`${p.name} 이름은 이제 '${josa(v, "'이에요", "'예요")}!`, 3000);
      }
      else toast('이름을 지웠어요. 다음에 다시 지어 줘요.', 2400);
    } catch (e) {
      if (e.code === 'SESSION') { sessionLost(); return; }
      err.textContent = message(e);
    } finally { busy = false; }
  };
  const ideas = h('div', { class: 'pn-ideas' }, PET_NAME_IDEAS[p.kind].map((n) => h('button', { class: 'pn-idea', type: 'button', onclick: () => { input.value = n; err.textContent = ''; input.focus(); } }, n)));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(input.value); });
  input.addEventListener('input', () => { err.textContent = ''; });
  openSheet(fresh ? '새 친구 이름 짓기' : `${p.name} 이름 짓기`, h('div', { class: 'talk pet-name' },
    h('div', { class: 'pn-head' }, ic, h('p', {}, fresh ? `${josa(p.name, '이가', '가')} 우리 집 친구가 되었어요! 이름을 지어 줄까요?` : '새 이름을 지어 줘요. 친구들에게도 이름표가 보여요.')),
    input, err,
    h('p', { class: 'note' }, '한글, 영어, 숫자로 8글자까지 지을 수 있어요. 아래 이름을 눌러 골라도 돼요.'),
    ideas,
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, fresh ? '나중에 지을게요' : '닫기'),
      h('button', { class: 'btn btn-go', type: 'button', onclick: () => save(input.value) }, '이 이름으로 하기'))), 'talk-sheet');
  setTimeout(() => { try { input.focus(); } catch (e) { /* 괜찮다 */ } }, 250);
}
// back: 입양 보내기·선물 뒤에 돌아갈 곳 ('bag' 가방, 'shop' 상점 동물 칸)
function petRow(id, { owned, buy = false, shop = null, back = null }) {
  const p = PET_ITEMS[id];
  const ic = h('div', { class: 'fw-ic pet', 'aria-hidden': 'true' });
  ic.innerHTML = petIcon(id);
  const acts = h('div', { class: 'acts' });
  const multi = !!state.features.pets3;
  const withMe = myPets().includes(id);
  if (!owned && buy) acts.append(buyBtn(id, shop, '데려오기', () => buyPet(id)));
  if (owned) acts.append(withMe
    ? h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => togglePet(id, false) }, '집에서 쉬게 하기')
    : h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => togglePet(id, true) }, '데리고 다니기'));
  if (owned && p.swim && state.features.turtle) acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); goPlace('turtle_beach'); } }, '🐢 바다 헤엄'));
  if (owned && p.ride && state.features.race) acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); rideOn(id); } }, `${RIDE_ICON[p.kind] || '🐾'} 타기`));
  if (owned && state.features.petname) acts.append(h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => openPetName(id) }, petName(id) ? '이름 바꾸기' : '이름 짓기'));
  if (owned && petUI && petUI.on()) acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => petUI.openWear(id) }, '👕 옷 입히기'));
  if (owned && multi) acts.append(
    h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => openPetGift(id, back) }, '🎁 선물하기'),
    h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => askAdopt(id, back) }, '🏡 입양 보내기'));
  if (acts.childElementCount >= 3) acts.classList.add('many');
  const nm = owned ? petName(id) : '';
  return h('div', { class: 'shop-item' + (withMe ? ' with-me' : '') }, ic,
    h('div', {}, h('b', {}, nm ? `${nm} ` : '', nm ? h('small', { class: 'pet-kind' }, p.name) : p.name), h('p', {}, p.desc),
      h('p', {}, owned ? (withMe ? '지금 나와 함께 다녀요' : multi ? '우리 집에서 쉬고 있어요' : '우리 집 친구예요') : '')), acts);
}
// 팔기·선물을 마친 뒤 (또는 그만두면) 원래 보던 창으로
function petBack(back) {
  if (back === 'bag') openBag();
  else if (back === 'shop' || back === 'sell') openShop(back === 'sell' ? 'sell' : 'pet');
  else modal.close();
}
function redrawPetViews() {
  if (homeUI && homeUI.refreshRest) homeUI.refreshRest(myPets()); // 우리 집 애완동물 집에서 쉬는 동물도 바뀐다
  const body = document.querySelector('#modalBody .talk.shop');
  if (body && shopData) drawShop(body, shopData);
  const bag = document.querySelector('#modalBody .talk.bag');
  if (bag) openBag();
}
let petBusy = false;
async function buyPet(id) {
  if (petBusy) return;
  petBusy = true;
  try {
    const r = await rpc('kids_shop_buy', { p_token: token(), p_item: id, p_n: 1 });
    shopData = r;
    setFruits(r.fruits);
    setPetNames(r.pet_names);
    sfx.success();
    petBusy = false;
    drawRideBtn(); // 등에 타는 동물이면 '타기' 단추에 나온다
    if (homeUI && homeUI.refreshRest) homeUI.refreshRest([id]); // 새 동물도 우리 집 동물 (집에서 쉬면 애완동물 집에 온다)
    let home = false;
    if (state.features.pets3) {
      // 바로 따라다닌다 (예전 서버는 함께 다니는 동물이 세 마리보다 적을 때만)
      if (myPets().length < petMax()) await togglePet(id, true, true);
      else { home = true; redrawPetViews(); }
    } else await choosePet(id, true);
    const homeNote = home ? ` 지금은 세 마리가 함께 다녀서 새 친구는 집에서 기다려요.` : '';
    // 데려오자마자 이름을 지어 준다
    if (state.features.petname) { openPetName(id, true); if (home) toast(homeNote.trim(), 3600); }
    else toast(`${josa(PET_ITEMS[id].name, '이가', '가')} 우리 집 친구가 되었어요!${home ? homeNote : ' 이제 졸졸 따라다녀요.'}`, 3400);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { petBusy = false; }
}
// 한꺼번에 데리고 다니기 / 모두 집에서 쉬게 하기 (가방의 '우리 집 친구'. 이미 함께 다니는 동물은 앞 순서를 그대로 둔다)
async function setAllPets(owned) {
  if (petBusy || !state.features.petsall) return;
  const cur = myPets();
  const list = owned.length ? [...cur, ...owned.filter((id) => !cur.includes(id))] : [];
  petBusy = true;
  try {
    const r = await rpc('kids_pets_set', { p_token: token(), p_pets: list });
    takeMyPets(state.me, r);
    if (shopData) { shopData.pet = state.me.pet; shopData.pets = r.pets; }
    showMyPets();
    if (net) net.send('av', {});
    if (list.length) { const last = list[list.length - 1]; petSound(PET_ITEMS[last].kind); toast(`우리 집 친구 ${list.length}마리가 모두 함께 다녀요!`, 3000); }
    else toast('애완동물이 모두 집에서 쉬고 있어요.', 2400);
    redrawPetViews();
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { petBusy = false; }
}
// 데리고 다니기 켜고 끄기 (제한 없음. petsall이 없는 서버는 세 마리까지, 더 예전 서버는 한 마리만)
async function togglePet(id, on, fresh = false) {
  if (!state.features.pets3) return choosePet(on ? id : null, fresh);
  if (petBusy) return;
  const cur = myPets();
  if (on && cur.includes(id)) return;
  if (on && cur.length >= petMax()) { toast(`애완동물은 세 마리까지 함께 다녀요. 한 마리를 집에서 쉬게 하고 데려가요.`, 3400); return; }
  const list = on ? [...cur, id] : cur.filter((x) => x !== id);
  petBusy = true;
  try {
    const r = await rpc('kids_pets_set', { p_token: token(), p_pets: list });
    takeMyPets(state.me, r);
    if (shopData) { shopData.pet = state.me.pet; shopData.pets = r.pets; }
    showMyPets();
    if (net) net.send('av', {});
    const p = PET_ITEMS[id], nm = petCall(id);
    if (on) { petSound(p.kind); if (!fresh) toast(`${josa(nm, '이랑', '랑')} 함께 다녀요! (함께 다니는 친구 ${myPets().length}${state.features.petsall ? '마리' : '/3'})`, 3000); }
    else toast(`${josa(nm, '이', '가')} 집에서 쉬고 있어요.`, 2400);
    redrawPetViews();
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { petBusy = false; }
}
async function choosePet(id, fresh = false) {
  if (petBusy) return;
  petBusy = true;
  try {
    await rpc('kids_pet_set', { p_token: token(), p_pet: id });
    state.me.pet = id;
    state.me.pets = id ? [id] : [];
    showMyPets();
    if (net) net.send('av', {});
    if (id) {
      const p = PET_ITEMS[id];
      petSound(p.kind);
      const nm = petName(id);
      if (!fresh) toast(nm ? `${josa(nm, '이랑', '랑')} 함께 다녀요!` : `${josa(p.name, '이랑', '랑')} 함께 다녀요!`, 3000);
    } else toast('애완동물이 집에서 쉬고 있어요.', 2400);
    redrawPetViews();
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { petBusy = false; }
}
// 다른 마을로 입양 보내기 (2026-12-22 목사님: '되팔기는 다른 마을로 입양시키기라는 개념으로 가자'. 건의함: '반려동물은 팔지 않았으면 좋겠어요').
// 새 식구가 될 마을을 고르고, 새 식구가 고마운 마음으로 보낸 열매(데려올 때 값의 반)를 받는다. 서버는 예전 되팔기 함수(kids_pet_sell)를 그대로 쓴다
function askAdopt(id, back) {
  const p = PET_ITEMS[id];
  if (!p || !state.features.pets3) return;
  const nm = petCall(id), got = petSellPrice(id);
  const ic = h('div', { class: 'fw-ic pet big', 'aria-hidden': 'true' });
  ic.innerHTML = petIcon(id);
  let town = TRADE_TOWNS[Math.floor(Math.random() * TRADE_TOWNS.length)];
  const towns = h('div', { class: 'gift-msgs', role: 'group', 'aria-label': '새 식구가 사는 마을' });
  const go = h('button', { class: 'btn btn-plain', type: 'button', onclick: () => adoptPet(id, back, town) }, '');
  const draw = () => {
    towns.replaceChildren(...TRADE_TOWNS.map((t) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(t === town), onclick: () => { town = t; draw(); } }, t)));
    go.textContent = `${town}로 보내기`;
  };
  draw();
  openSheet('다른 마을로 입양 보내기', h('div', { class: 'talk pet-name pet-gift' },
    h('div', { class: 'pn-head' }, ic, h('p', {}, `${josa(nm, '을', '를')} 다른 마을의 새 식구에게 보낼까요? 한번 가면 그 마을에서 새 식구와 살아요.`)),
    h('p', {}, '동물 친구는 물건이 아니라 한 식구예요. 끝까지 함께 지낼 수 있는지 먼저 한 번 더 생각해 봐요.'),
    h('p', { class: 'pg-h' }, '어느 마을로 보낼까요?'), towns,
    h('p', { class: 'note' }, `새 식구가 고마운 마음으로 열매 ${got}개를 보내 줘요. 나중에 같은 종류를 데려와도 이 친구가 아니라 새 친구예요.`),
    h('div', { class: 'row' }, go,
      h('button', { class: 'btn btn-go', type: 'button', onclick: () => petBack(back) }, '계속 함께 지낼래요'))), 'talk-sheet');
}
async function adoptPet(id, back, town) {
  if (petBusy) return;
  petBusy = true;
  const nm = petCall(id);
  try {
    const r = await rpc('kids_pet_sell', { p_token: token(), p_pet: id });
    shopData = r;
    setFruits(r.fruits);
    setPetNames(r.pet_names);
    takeMyPets(state.me, r);
    showMyPets();
    if (net) net.send('av', {});
    sfx.fruit();
    toast(`${josa(nm, '이', '가')} ${town} 새 식구에게 갔어요. 고맙다며 열매 ${Number.isFinite(r.got) ? r.got : petSellPrice(id)}개를 보내 줬어요.`, 4200);
    petBusy = false;
    petBack(back);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { petBusy = false; }
}
// 친구에게 애완동물 선물하기: 친구 고르기, 한마디
function openPetGift(id, back) {
  const pt = PET_ITEMS[id];
  if (!pt || !state.features.pets3) return;
  const nm = petCall(id);
  const shop = shopData || {};
  const left = Number.isFinite(shop.pet_gift_left) ? shop.pet_gift_left : PET_GIFT_DAY;
  const me = state.me && state.me.id;
  const people = [...state.people.values()].filter((q) => q.id !== me && q.name)
    .sort((a, b) => (online.has(b.id) - online.has(a.id)) || a.name.localeCompare(b.name, 'ko'));
  let to = null, msg = 'best';
  const sum = h('p', { class: 'gift-sum' });
  const send = h('button', { class: 'btn btn-go', type: 'button', onclick: () => sendPetGift(id, to, msg, back) });
  const msgs = h('div', { class: 'gift-msgs', role: 'group', 'aria-label': '함께 보낼 말' });
  const btns = people.map((q) => {
    const has = personPets(q).some((x) => x.item === id); // 친구가 데리고 다니는 동물만 미리 안다 (나머지는 서버가 확인)
    const cv = h('canvas', { width: 80, height: 80, class: 'fl-face', 'aria-hidden': 'true' });
    drawFaceIcon(cv, normalizeAvatar(q.avatar));
    const b = h('button', { class: 'gift-person', type: 'button', 'aria-pressed': 'false', disabled: has || !left, onclick: () => { to = q.id; draw(); } },
      cv, h('b', {}, q.name, tBadge(q)), has ? h('small', {}, `${josa(pt.name, '이', '가')} 벌써 있어요`) : online.has(q.id) ? h('small', {}, '지금 마을에 있어요') : null);
    b.dataset.id = q.id;
    return b;
  });
  const draw = () => {
    for (const b of btns) b.setAttribute('aria-pressed', String(b.dataset.id === to));
    msgs.replaceChildren(...Object.entries(GIFT_MSGS).map(([k, t]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(msg === k),
      onclick: () => { msg = k; draw(); } }, t)));
    const tp = to && state.people.get(to);
    sum.textContent = tp ? `${tp.name}에게 ${josa(nm, '과', '와')} "${GIFT_MSGS[msg]}"를 보내요.` : '선물할 친구를 골라요.';
    send.textContent = `🎁 ${josa(nm, '을', '를')} 선물하기`;
    send.disabled = !tp || !left;
  };
  draw();
  const ic = h('div', { class: 'fw-ic pet big', 'aria-hidden': 'true' });
  ic.innerHTML = petIcon(id);
  openSheet('애완동물 선물하기', h('div', { class: 'talk gift pet-gift' },
    h('div', { class: 'pn-head' }, ic, h('p', {}, `${josa(nm, '을', '를')} 친구에게 보내요. 보내면 친구네 집 친구가 돼요.${petName(id) ? ' 지어 준 이름도 함께 가요.' : ''}`)),
    h('p', { class: 'note' }, left ? `동물 선물은 하루에 세 번까지 할 수 있어요. 오늘은 ${left}번 더 할 수 있어요.` : '오늘은 동물 선물을 다 했어요. 내일 또 할 수 있어요.'),
    h('h4', {}, '누구에게 보낼까요?'),
    people.length ? h('div', { class: 'gift-people' }, btns) : h('p', { class: 'fb-empty' }, '아직 마을 친구가 없어요.'),
    h('h4', {}, '함께 보낼 말'), msgs, sum,
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => petBack(back) }, '다음에'), send)), 'talk-sheet');
}
async function sendPetGift(id, to, msg, back) {
  if (gifting || !to) return;
  gifting = true;
  const nm = petCall(id);
  const tp = state.people.get(to) || { name: '친구' };
  try {
    const r = await rpc('kids_pet_gift', { p_token: token(), p_to: to, p_pet: id, p_msg: msg });
    shopData = r;
    setFruits(r.fruits);
    setPetNames(r.pet_names);
    takeMyPets(state.me, r);
    showMyPets();
    if (net) { net.send('av', {}); net.send('gift', { to, n: 0, m: msg, p: id }); }
    sfx.success();
    confetti();
    village.celebrate();
    toast(`${tp.name}에게 ${josa(nm, '을', '를')} 선물했어요! "${GIFT_MSGS[msg]}"`, 3400);
    gifting = false;
    petBack(back);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3400);
  } finally { gifting = false; }
}

// 새로 생긴 일을 한 번씩 알려 준다 (기기마다 한 번)
function showNews() {
  const news = [];
  if (state.features.photo10) news.push(['photo10', `새 소식! 필사 이야기를 공책에 손으로 써서 사진을 올리면 열매 ${REWARD.photo}개를 받아요.`]);
  if (state.features.pets) news.push(['pets', '새 소식! 열매 상점에 애완동물이 왔어요. 열매 30개로 데려오면 졸졸 따라다녀요.']);
  if (state.features.home) news.push(['home', "새 소식! 이제 내 집을 꾸밀 수 있어요. 열매 상점에서 가구와 씨앗을 사서 '내 집'에 들어가 방과 마당, 밭을 꾸며 봐요."]);
  if (state.features.feedback) news.push(['feedback', '새 소식! 숲지기 솔 옆에 마을 건의함이 생겼어요. 마을에 바라는 것을 적어 주세요.']);
  news.push(['run', "새 소식! '달리기' 단추를 누르면 빨리 달려요(컴퓨터는 Shift 키). 내 집 침대에 누울 수도 있어요."]);
  if (state.features.wardrobe) news.push(['wardrobe', "새 소식! 열매 상점에 천사 날개, 망토, 안경 같은 꾸미기 물건이 왔어요. '꾸미기'(옷장)에는 잠옷도 생겼어요."]);
  if (state.features.gift) news.push(['gift', '새 소식! 친구에게 열매를 선물할 수 있어요. 열매 상점의 선물 칸이나 친구 목록에서 보내요.']);
  if (state.features.sell) news.push(['sell2', '새 소식! 잡은 물고기와 곤충을 열매 상점에서 팔 수 있어요. 흔한 것은 10마리에 열매 1개예요.']);
  if (state.features.mail) news.push(['mail', "새 소식! 마을에 없는 친구에게도 쪽지를 보낼 수 있어요. 위쪽 친구 단추를 눌러 '쪽지함'을 열어요."]);
  if (state.features.qtgate) news.push(['qtgate', `새 소식! 묵상은 날마다 하는 거예요. 오늘 묵상을 마치면 열매 ${REWARD.qt}개를 받고 놀이 마당이 열려요(이번 주 암송·필사를 처음 하는 날에도 열려요). 필사는 열매 ${REWARD.copy}개, 공책 사진을 올리면 모두 ${REWARD.photo}개예요.`]);
  if (state.features.visit) news.push(['visit', "새 소식! 친구 집에 놀러 갈 수 있어요. 친구 목록에서 '집에 놀러 가기'를 누르거나, 내 집에서 '친구 부르기'로 친구를 불러요."]);
  if (state.features.sea) news.push(['sea', '새 소식! 바닷가 마을 남동쪽 바닷가에 바다 낚시 나루터가 있어요. 배를 타고 나가 바다 물고기를 낚아 봐요.']);
  if (state.features.sea) news.push(['searow', '새 소식! 바다 낚시 배를 마음대로 저어 갈 수 있어요. 갈매기가 맴도는 물고기 떼 가까이에서 낚시하면 물고기가 금방 모여요.']);
  if (state.features.beach) news.push(['beach', '새 소식! 바닷가 마을 모래밭이 반짝이면 눌러 보세요. 삽으로 파서 조개, 진주, 보물 상자를 찾아요.']);
  if (state.features.skip) news.push(['skip', '새 소식! 바닷가 마을 동쪽에 물수제비 터가 생겼어요. 오늘의 물수제비 왕에 도전해 봐요.']);
  if (state.features.ark) news.push(['ark', '새 소식! 바닷가 마을 북쪽 노아의 방주에서 동물 짝 맞추기를 해요. 혼자 해도 되고, 친구와 겨뤄도 돼요.']);
  if (state.features.sea) news.push(['seafight', '새 소식! 바다 낚시가 1인칭이 되었어요. 물고기가 물면 바늘이 초록 칸에 올 때 ‘감기!’를 눌러 끌어와요. 줄이 팽팽하면 ‘줄 풀기’를 눌러요.']);
  if (state.features.farm) news.push(['farm2', "새 소식! 밭의 채소와 열매는 며칠에 걸쳐 자라요. 거둔 것은 수확 바구니에 모였다가, 마을 식탁 옆 '나눔 수레'에서 친구들과 나눠 먹거나 열매 상점에서 팔 수 있어요."]);
  news.push(['npc', '새 소식! 구역마다 마을 친구가 살아요(시내 봄이, 놀이동산 튼튼이, 바닷가 마을 노을이). 눌러서 하이파이브, 가위바위보를 하고 간식도 나눠 먹어 봐요.']);
  if (state.features.arkboard) news.push(['arkboard', '새 소식! 노아의 방주 짝 맞추기에 이번 주 기록판이 생겼어요. 혼자 하기를 빨리 마치면 난이도마다 10위까지 이름이 올라가요.']);
  if (state.features.pets) news.push(['petcare', '새 소식! 데리고 다니는 애완동물을 누르면 안아 주거나 먹이를 줄 수 있어요.']);
  if (state.features.pets3) news.push(['pets3', "새 소식! 애완동물을 세 마리까지 데리고 다닐 수 있어요. 가방의 '우리 집 친구'에서 친구에게 선물할 수도 있어요."]);
  if (state.features.petsall) news.push(['petsall', "새 소식! 이제 우리 집 애완동물을 몇 마리든 모두 데리고 다닐 수 있어요. 가방의 '우리 집 친구'에서 '모두 데리고 다니기'를 누르면 한꺼번에 함께 다녀요."]);
  if (state.features.petname) news.push(['petname', '새 소식! 애완동물에게 이름을 지어 줄 수 있어요(가방에서). 내 말을 따라 하는 앵무새도 열매 상점에 왔어요.']);
  news.push(['weather', "새 소식! 마을 날씨가 대구의 지금 날씨를 따라 바뀌어요. 대구에 비가 오면 마을에도 비가, 눈이 오면 눈이 내려요. 위쪽 열매 옆의 날씨를 누르면 자세히 볼 수 있어요."]);
  news.push(['boardisle', '새 소식! 시내 서쪽 큰길 끝에 보드게임 공원이 있어요. 과일 종 치기, 77 피하기, 숫자 암호, 만칼라, 윷놀이, 땅따먹기를 컴퓨터 친구나 마을 친구와 해 봐요.']);
  news.push(['boardisle4', '새 소식! 보드게임 공원에서 방을 만들면 친구 넷까지 함께 놀 수 있어요(만칼라는 둘). 빈자리에는 컴퓨터 친구를 앉히고, 윷놀이는 2:2 편을 먹고 할 수도 있어요.']);
  if (state.features.home) news.push(['swing', "새 소식! 내 집 마당 그네를 탈 수 있어요. 그네에 앉아 '힘껏 구르기'를 누를수록 높이 올라가요. 놀러 온 친구에게도 그네 타는 모습이 보여요."]);
  if (state.features.home) news.push(['slide', '새 소식! 내 집 마당 미끄럼틀도 탈 수 있어요. 미끄럼틀을 누르면 사다리를 올라가서 쭉 미끄러져 내려와요. 같은 집에 있는 친구에게도 타는 모습이 보여요.']);
  if (state.features.hide) news.push(['hide', "새 소식! 시내 북쪽, 내 집 뒤 큰길 끝에 숨바꼭질 숲이 있어요. 가운데 술래 나무를 누르면 컴퓨터 친구나 마을 친구와 숨바꼭질을 해요. 술래는 혼자 찾고, 이기면 열매 1개(하루 3개까지)를 받아요."]);
  if (state.features.rewards) {
    const up = REWARD.qt >= 2 && REWARD.memory >= 1 && REWARD.copy >= 3 && REWARD.photo >= 10 && REWARD.stamp >= 10; // 예전(묵상 2, 암송 1, 필사 3, 사진 10, 도장 10)보다 줄어든 것이 없으면
    news.push(['rewards1116', `새 소식! 말씀 활동 열매가 ${up ? '늘었어요' : '바뀌었어요'}. 묵상은 하루 ${REWARD.qt}개, 암송 연습은 구절마다 ${REWARD.memory}개(하루 ${REWARD.verses}구절까지), 필사는 ${REWARD.copy}개이고 공책 사진을 올리면 그 주 필사 열매가 모두 ${REWARD.photo}개예요. 선생님 도장은 ${REWARD.stamp}개예요.`]);
    // 2026-11-30: 공책 사진 열매 20개, 암송 100점 보너스 (선생님이 바꾼 숫자로 알린다)
    const bits = [];
    if (REWARD.photo > 15) bits.push(`필사 공책 사진 열매가 늘었어요. 공책에 손으로 써서 사진을 올리면 그 주 필사 열매가 모두 ${REWARD.photo}개예요.`);
    if (REWARD.perfect > 0) bits.push(`암송 외우기 연습을 한 번도 안 틀리고 마치면(100점) 열매 ${REWARD.perfect}개를 더 받아요(구절마다 하루 한 번, 하루 ${REWARD.verses}구절까지).`);
    if (bits.length) news.push(['rewards1130', `새 소식! ${bits.join(' ')}`]);
  }
  if (state.features.bank) news.push(['bank', '새 소식! 열매 상점 옆에 열매 은행이 생겼어요. 열매를 맡기면 매주 일요일 이자가 붙고, 적금으로 꾸준히 모으면 보너스를 받아요. 나눔 통장에 친구들과 함께 열매를 모으면 은행 옆 마당에 나눔 분수가 생겨요!']);
  if (state.features.bugs) news.push(['bugs25', '새 소식! 마을에 곤충이 14가지 더 왔어요. 노랑나비, 네발나비, 꽃등에, 꼬리박각시, 방아깨비, 귀뚜라미(밤), 홍줄노린재, 길앞잡이, 풍뎅이, 알락하늘소, 흰점박이꽃무지, 밀잠자리, 실잠자리, 소금쟁이(연못)를 잡아 곤충 도감을 채워 봐요.']);
  if (state.features.race) news.push(['race', "새 소식! 열매 상점에 '탈것' 칸이 생겼어요. 자전거(열매 50개), 오토바이(100개), 자동차(150개)를 사면 오른쪽 아래 '타기' 단추로 타고 다녀요. 시내 북동쪽 큰길 끝에 레이싱 경기장이 있어요. 출발선 부스를 누르면 친구와 함께(넷까지) 또는 혼자 세 바퀴 경주를 해요. 탈것이 없으면 자전거를 빌려 타요!"]);
  if (state.features.race) news.push(['race2', "새 소식! 레이싱 경기장이 커지고 경주로가 두 배 넘게 길어졌어요. S자 길과 U자 머리핀도 있어요. 왼쪽 핸들로 방향을 잡고 오른쪽 ‘가속’을 누르고 있으면 달려요. 8초마다 차는 🔥 부스터도 눌러 봐요! 새 경주로라 기록판도 새로 시작해요."]);
  if (state.features.race) news.push(['vparts', "새 소식! 열매 상점 탈것 칸에 스포츠카, 지프, 경찰차, 소방차, 꼬마 트럭, 경주용 자동차, 산악자전거, 세발자전거, 경주용 오토바이, 산악 오토바이가 왔어요. 색은 '탈것 꾸미기'에서 공짜로 바꾸고, 바퀴, 무늬, 꾸미개, 부스터 불꽃, 경적 부품도 사서 달아요. 바퀴와 날개를 달면 경주에서 조금 더 빨라요!"]);
  if (state.features.pets) news.push(['wildride', "새 소식! 열매 상점 동물 칸에 '🦁 특별한 친구'가 생겼어요. 커다란 사자, 호랑이, 반달가슴곰, 티라노사우루스, 기린을 데려와(열매 100개) 함께 다니고, 등에 올라타서 마을을 달릴 수도 있어요. 오른쪽 아래 '타기' 단추를 눌러 봐요!"]);
  news.push(['tube', '새 소식! 수영장에서 튜브를 타요. 물에 들어가 오른쪽 아래 🏊 단추를 누르면 줄무늬, 도넛, 오리, 수박 튜브를 고를 수 있어요. 친구 튜브와 부딪히면 통 튀어요!']);
  if (state.features.arcade) news.push(['arclevel', state.features.arclevel ? '새 소식! 도전 모드에서 🌱 쉬움, ⭐ 보통, 🔥 어려움을 고를 수 있어요. 쓰러진 친구는 ‘친구 기도’를 3초 동안 꾹 눌러야 일어나요(그동안 움직이면 안 돼요).' : '새 소식! 쓰러진 친구는 ‘친구 기도’를 3초 동안 꾹 눌러야 일어나요(그동안 움직이면 안 돼요).']);
  if (state.features.arcade) news.push(['arcstrong', '새 소식! 도전 모드에서는 움직일 때만 말씀의 빛이 나가요. 물결 20부터는 미움, 걱정, 교만 그림자가 나와요. 붉은 선과 붉은 동그라미를 조심해요!']);
  if (state.features.arcade) news.push(['arcoop', state.features.arcoop ? '새 소식! 새벽 동굴 오락실을 친구와 한 판에서 함께 싸워요(넷까지). 도전 모드도 함께 할 수 있고 팀 점수가 기록판에 남아요. 큰 그림자는 훨씬 세졌어요. 힘을 모아요!' : '새 소식! 동굴 오락실 방을 친구와 한 판에서 함께 싸워요(넷까지). 큰 그림자는 훨씬 세졌어요. 힘을 모아요!']);
  if (state.features.arcade) news.push(['arcade2', "새 소식! 새벽 동굴 오락실에서 물결을 이길 때마다 갑주 기술(빛 칼, 도는 방패, 진리의 빛줄기 등)을 하나씩 골라요. 의심 구름, 거짓 가면, 두려움 거인, 참소하는 그림자도 새로 나타났어요."]);
  if (state.features.pethouse) news.push(['pethouse', "새 소식! 열매 상점에 애완동물 집(강아지 집, 캣타워, 토끼장, 새장, 병아리 둥지, 동물 쿠션)이 생겼어요. 집에 놓으면 데리고 다니지 않는 동물이 와서 쉬어요."]);
  if (state.features.arcade) news.push(['arcade', "새 소식! 새벽 동굴에 오락실 방이 생겼어요. '그림자 떼 굴'에서는 화면을 누른 채 밀며 뛰어다니고, 말씀의 빛으로 그림자 떼와 큰 그림자를 물리쳐요. 그림자 떼 굴을 깨면 갑주의 방에서 '도전 모드'(하루 10번까지)로 끝없는 물결에 도전하고 이번 주 기록판에 오를 수 있어요."]);
  if (state.features.dungeon) news.push(['dungeon', "새 소식! 시내 북서쪽 새벽 언덕에 '새벽 동굴'이 있어요. 갑주의 방에서 하나님의 전신갑주를 입고 기도한 뒤 들어가요. 거짓말, 참소, 불화살, 의심 같은 어둠을 말씀과 믿음으로 이기고 끝까지 서면 새벽이 와요. 친구와 넷까지 함께 갈 수 있고, 동굴을 깨면 열매를 받아요(하루 5개까지)."]);
  if (state.features.bath && state.features.expand) news.push(['bath', "새 소식! 집 넓히기에서 화장실을 지을 수 있어요(내 방 뒤). 열매 상점 '집 안' 칸의 화장실에서 변기, 세면대, 욕조, 샤워기, 세탁기를 사서 꾸며 봐요. 욕조에 들어가 앉을 수도 있어요."]);
  if (state.features.hlock) news.push(['hlock', "새 소식! 내 집 문을 잠글 수 있어요. 내 집 아래 '🔓 열림'을 눌러 '비울 때 잠그기'를 고르면, 내가 마을에 없을 때 친구들이 들어오지 못해요."]);
  if (state.features.ropes) news.push(['ropes', "새 소식! 열매 상점에 '줄넘기' 칸이 생겼어요. 하늘·연두·포도색 줄, 사탕 줄, 구슬 줄, 무지개 줄, 야광 줄, 별빛 줄을 사서 줄넘기의 '줄 고르기'로 바꿔 가며 뛰어요."]);
  if (state.features.jr2) news.push(['jr2',`새 소식! ${TD_ON ? '통독 등대' : '필사 도서관'} 옆 잔디밭에서 친구들과 긴 줄넘기를 함께 할 수 있어요. 마을 친구 하랑이와 다온이가 줄을 돌려요. 혼자 하는 줄넘기에는 ‘2단!’ 단추가 생겼어요.`]);
  news.push(['jrope', "새 소식! 이제 마을 길 어디서나 줄넘기를 할 수 있어요. 오른쪽 아래 '줄넘기' 단추를 누르고, 줄이 발밑에 올 때 뛰어서 기록을 세워 봐요."]);
  if (state.features.nbr) news.push(['nbr', "새 소식! 시내 남서쪽 큰길 끝에 '이웃 마을'이 있어요. 마을 친구들 집이 모두 모여 있어요. 친구가 마을에 없어도 그 집에 놀러 갈 수 있고, 집 앞 우체통에 인사 스티커를 남길 수 있어요."]);
  if (state.features.hide) news.push(['hide2', "새 소식! 숨바꼭질 숲이 시내만큼 넓어졌어요. 헛간, 뒤집힌 배, 나무 구멍, 옥수수밭처럼 숨을 곳이 47군데나 돼요. 친구가 방을 열면 초대가 없어도 술래 나무를 눌러 바로 들어갈 수 있어요(8명까지)."]);
  if (state.features.houses) news.push(['houses', "새 소식! 우리 집 모양을 고를 수 있어요. 내 집 '집 꾸미기'에서 '🏡 집 모양'을 누르면 나무 오두막, 빨간 벽돌집은 바로 고르고, 한옥, 통나무집, 버섯집, 작은 성은 열매 15개로 사요. 사기 전에 미리 볼 수 있고, 지붕 색은 열매 없이 바꿔요."]);
  if (state.features.expand) news.push(['expand', "새 소식! 내 집을 넓힐 수 있어요. 내 집 '집 넓히기 공사 터' 팻말을 누르면 열매로 거실, 주방, 방 2, 방 3을 지어요. 열매 상점 '집 안' 칸에 새 가구 19가지가 왔고, 방마다 벽지와 바닥도 고를 수 있어요. 주방 조리대에서는 요리 놀이도 해요."]);
  if (state.features.volley) news.push(['volley', '새 소식! 열매 상점 불꽃 칸에 \'10연발 불꽃\'(열매 7개)이 새로 왔어요. 불꽃 열 발이 차례로 솟아 저마다 다른 모양으로 터지고, 마지막엔 커다란 금빛 버들 불꽃이 쏟아져요.']);
  if (state.features.skip2) news.push(['skip2', '새 소식! 물수제비가 바뀌었어요. 힘 막대를 오른쪽 끝까지 채우고, 도는 스핀 바늘을 위쪽 빨간 점에 맞춰요. 운 없이 잘 맞힐수록 많이 튀어서 둘 다 딱 맞으면 24번까지 튀어요.']);
  if (state.features.breeds) news.push(['petbreeds', '새 소식! 열매 상점 동물 칸에 강아지 10종, 고양이 7종, 앵무새 8종이 새로 왔어요. 말티즈, 요크셔테리어, 진돗개, 샴, 사랑앵무, 모란앵무 같은 친구를 만나 보세요.']);
  news.push(['umbrella', "새 소식! 이제 우산을 쓸 수 있어요. 오른쪽 아래 '우산' 단추를 누르면 펴지고, 비나 눈이 오면 저절로 펴져요. 우산 무늬는 옷장(꾸미기)의 '우산' 칸에서 골라요."]);
  if (state.features.home) news.push(['piano', '새 소식! 내 집 피아노 의자에 앉으면 건반이 나와서 직접 연주할 수 있어요. 반짝반짝 작은 별과 찬송가 세 곡은 다음 건반이 빛나서 따라 칠 수 있어요.']);
  if (state.features.hair) news.push(['hairshop', "새 소식! 열매 상점에 '머리' 칸이 생겼어요. 뭉게구름 머리, 공룡 머리, 댕기 머리, 상투 머리처럼 여러 머리 모양을 사서 옷장의 머리 칸에서 바꿔 가며 해요."]);
  news.push(['bghouses', '새 소식! 보드게임 공원 놀이 탁자마다 그 놀이를 닮은 작은 집이 생겼어요. 줄무늬 과일 가게, 윷놀이 정자, 카드 집, 해와 달 지붕, 만칼라 돌 정원, 연필 공방을 찾아가 봐요.']);
  news.push(['clothes2', "새 소식! 옷장('꾸미기')에 옷이 많이 늘었어요. 이제 상의와 하의를 따로 골라 입어요. 치마, 반바지, 청바지, 한복 저고리와 한복 치마, 패딩, 야구 점퍼도 있어요."]);
  if (XMAS_ON && state.features.xmashome) news.unshift(['xmashome', `새 소식! 열매 상점에 '🎄 성탄' 칸이 생겼어요. 크리스마스 트리, 대림절 초, 성탄 구유, 눈사람 같은 성탄 꾸미기 물건을 열매 1~3개에 팔아요. 여덟 가지를 한꺼번에 받는 세트는 열매 ${XMAS_SET.price}개예요.`]);
  if (XMAS_ON) {
    const d = new Date(), y = d.getFullYear();
    const before = d.getMonth() === 10 || (d.getMonth() === 11 && d.getDate() < 25);
    news.unshift([`xmas${y}`, `새 소식! ${before ? '성탄을 기다리는 대림절이에요.' : '기쁜 성탄절이에요.'} 구역마다 크리스마스 꾸미기를 했어요. 광장의 큰 트리를 눌러 불빛을 반짝여 보고, 광장 남쪽 길가의 성탄 구유에도 들러 봐요!`]);
  }
  // 2026-12-08: 청지기 헌금 (가장 먼저)
  if (state.features.tithe) news.unshift(['tithe', "새 소식! 광장 큰 나무 서쪽에 감사 헌금함과 '하나님 나라의 일' 게시판이 생겼어요. 이번 주 번 열매의 십분의 일을 하나님께 감사하며 드리고, 세상 곳곳의 하나님 나라 일을 알고 함께 기도해요."]);
  if (state.features.turtle) news.unshift(['turtle', "새 소식! 열매 상점 '특별한 친구' 칸에 푸른바다거북이 왔어요. 바다거북 친구가 있으면 바닷가 마을 동쪽 '바다거북 나루'에서 등에 타고 마을 둘레 바다를 헤엄쳐요. 잠수하면 산호, 잘피, 해파리, 문어, 해마를 만나고, 물 위에서는 돌고래를 만나요. 떠다니는 바다 쓰레기도 주워요."]);
  if (state.features.air) news.unshift(['air', "새 소식! 시내 북서쪽 큰길 끝에 '진숲 비행장'이 생겼어요. 격납고에서 비행기를 빌려 섬 하늘을 마음껏 날고, 공중제비와 옆으로 한 바퀴 같은 곡예도 해 봐요. 열매를 모아 내 비행기를 살 수도 있어요. 관제탑에는 고리 코스 기록판이 있어요."]);
  if (state.features.works) news.unshift(['steps', "새 소식! 이제 마을 일은 모두 세 단계예요. 한 친구는 한 일에서 한 단계만 할 수 있어서, 세 친구가 하나씩 이어서 해야 끝나요. 단계마다 놀이가 더 어려워졌어요. 실수가 많거나 시간이 다 되면 그 단계를 처음부터 다시 해요. 단계를 마칠 때마다 품삯을 받아요. 친구에게 '다음 단계 해 줘!' 하고 알려 줘요."]);
  if (state.features.export && state.features.works) news.unshift(['export', "새 소식! 이제 다른 나라에서도 주문이 와요. 해바라기 나라, 눈꽃 나라 같은 나라들이 하루 한두 번 자동차, 배, 가구, 빵을 주문해요. 공장 조립 칸, 조선소 비탈길, 목공소, 빵집에서 하나씩 만들면 회사가 품삯 열매를 주고, 회사 통장에는 수출 대금이 들어와요. 정해진 날 밤 11시까지 다 만들어 보내요! 오른쪽 위 '오늘 미션'의 '마을 일자리'에서 주문을 봐요."]);
  if (state.features.stocks && state.features.bank) news.unshift(['stocks', "새 소식! 열매 은행에 '📈 주식 창구'가 생겼어요. 진숲 목공소, 전력, 비행장, 자동차, 건설, 조선소, 빵집의 주식을 열매로 사면 그 회사의 주주가 돼요. 회사가 열매를 잘 벌면 값이 오르고, 이익을 낸 날 밤에는 배당을 받아요. 산 주식은 사흘이 지나야 팔 수 있어요. 오른쪽 위 '오늘 미션'의 '주식 창구'로 가 봐요."]);
  if (state.features.bakery) news.unshift(['bakery', "새 소식! 이제 마을에서 놀면 배가 고파져요. 배가 고프면 천천히 걷고 달리기를 못 해요. 광장 남동쪽 '진숲 빵집'에서 빵을 사 먹거나, 들판에서 거둔 밀을 들판 북동쪽 풍차 '진숲 방앗간'에서 빻아 빵집에서 구워요. 빵은 친구에게 나눠 주고, 무역 항구에 오는 다른 마을 배에도 팔아요. 마을 식탁에서 친구 요리를 먹어도 배가 차요."]);
  if (state.features.firms) news.unshift(['quick', "새 소식! 오른쪽 맨 위 초록 '🎯 오늘 미션' 단추를 누르면 오늘 할 일, 열매 은행, 헌금함, 가방, 상점, 마을 일자리, 마을 물가판을 걸어가지 않고 바로 열어요. 컴퓨터에서는 Q 키를 눌러도 돼요."]);
  if (state.features.firms) news.unshift(['firms', "새 소식! 회사 셋이 새로 생겼어요. 비행장 가는 큰길 가에 '진숲 자동차' 공장, 이웃 마을과 놀이동산 사이 숲에 '진숲 건설', 무역 항구 잔교 끝에 '진숲 조선소'가 있어요. 탈것이 팔리면 자동차를 조립하고, 큰비가 오면 패인 길을 메우고, 센 바람이 불면 배를 고쳐요. 열매 은행 북쪽 길가의 '마을 물가판'에서는 회사들의 오늘 장사를 한눈에 봐요."]);
  if (state.features.works) news.unshift(['works', "새 소식! 마을 들판 가는 큰길에 '진숲 목공소'와 '진숲 전력'이 생겼어요. 대구에 진짜로 센 바람이 불면 큰길 벤치가 부서지고, 태양광 판에는 먼지와 눈이 앉아요. 가서 고치고 닦으면 회사가 품삯 열매를 줘요. 회사마다 통장이 있고, 마을 살림 통장도 있어요."]);
  if (state.features.field) news.unshift(['field', "새 소식! 시내 서북서쪽 큰길 끝에 '마을 들판'이 생겼어요. 들판 관리소에서 땅을 사거나 빌리고, 농기구 가게에서 도구를 사거나 빌려 밭과 논에 농사를 지어요. 쌀과 밀도 거둘 수 있어요."]);
  // 2026-12-08: 밭의 꽃과 작물, 무역 항구, 오늘 시세, 비가 주는 물, 알림판
  if (state.features.notice) news.unshift(['notice', "새 소식! 오른쪽 '🔔 알림' 단추를 누르면 오늘 할 일, 새 소식, 선생님 공지를 언제든 다시 볼 수 있어요. 안 읽은 소식이 있으면 빨간 숫자가 붙어요."]);
  if (state.features.farm) news.unshift(['rainfarm', '새 소식! 대구에 비가 오면 비가 우리 밭에 물을 줘요. 물을 줄 수 있는 식물 모두가 6시간만큼 더 자라요.']);
  if (state.features.trade) news.unshift(['market', "새 소식! 작물과 꽃의 값이 날마다 달라져요. 그날 마을에서 많이 팔린 것은 값이 내려가고, 다음 날이면 처음 값으로 돌아가요. 무역 항구의 '오늘 시세판'에서 봐요."]);
  if (state.features.trade) news.unshift(['trade', '새 소식! 시내 동쪽 바닷가에 무역 항구가 생겼어요. 다른 마을 배가 와서 밭에서 거둔 채소와 꽃을 사 가요. 마을 친구들과 함께 배 주문을 다 채우면 함께 보낸 친구 모두가 열매를 더 받아요.']);
  if (state.features.farm && state.features.trade) news.unshift(['farm3', "새 소식! 열매 상점 '밭' 칸에 씨앗과 모종 열두 가지가 왔어요. 감자, 옥수수, 호박, 수박과 장미, 국화, 코스모스, 수국, 라벤더, 백합, 데이지, 카네이션을 길러 봐요. 이제 꽃도 따서 수확 바구니에 담고, 딴 꽃은 며칠 뒤에 또 피어요."]);
  // 2026-12 새 지도: 한 섬 도시 (가장 먼저 알린다)
  news.unshift(['city', "새 소식! 마을이 하나의 큰 섬 도시가 되었어요. 다리 대신 말씀 광장 둘레의 둘레 길에서 큰길 여섯 개가 놀이동산, 바닷가 마을, 이웃 마을, 보드게임 공원, 숨바꼭질 숲, 레이싱 경기장으로 이어져요. 수영장과 바다 낚시 나루터는 남동쪽 바닷가 마을로, 새벽 동굴은 북서쪽 새벽 언덕으로 옮겼어요. 오른쪽 '마을 지도'에서 새 길을 찾아봐요!"]);
  // 2026-12-09: 녹음한 효과음 (README '녹음한 효과음')
  news.unshift(['sfx1209', '새 소식! 소리가 진짜처럼 바뀌었어요. 폴짝 뛰면 통통 튀는 소리, 걸으면 발소리, 모래밭에서는 사각사각 모래 소리가 나요. 강아지는 멍멍, 고양이는 야옹, 안아 주면 그르릉, 병아리는 삐약삐약 울어요. 소리는 \'소리\' 단추(휴대폰은 \'메뉴\' 안)로 끄고 켤 수 있어요.']);
  // 2026-12-09: 디자인 다듬기 (README '디자인 다듬기와 Kenney 모델')
  news.unshift(['look1209', '새 소식! 마을이 한결 예뻐졌어요. 빛과 그늘이 부드러워지고, 시내 길에 동글동글한 돌을 깔았어요. 열매 상점, 빵집, 목공소, 들판의 헛간과 관리소, 열매 은행을 새로 단장했어요. 강아지 눈은 반짝반짝, 고양이는 머리가 조금 커져서 더 귀엽고, 신발에는 흰 밑창이 생겼어요. 내가 고른 모습과 산 물건은 그대로예요.']);
  // 2026-12-09: 우리 집 식탁 요리, 길가 나무 열매, 마을 일 횟수, 빵 배 값 (README의 같은 날짜 글들)
  if (state.features.expand) news.unshift(['homedish1209', "새 소식! 우리 집 주방에서 요리를 마치면 '우리 식탁에 차리기'로 우리 집 식탁에 요리를 차릴 수 있어요. 식탁, 마당 피크닉 탁자, 동그란 탁자에 놓이고, 친구가 놀러 오면 볼 수 있어요. 요리를 누르면 치울 수도 있어요."]);
  if (state.features.bakery) news.unshift(['snack1209', '새 소식! 길가 나무의 사과, 감, 복숭아를 따 먹으면 배가 아주 살짝 차요(하루 열 번까지). 배가 많이 고플 때는 빵을 먹어요.']);
  if (state.features.works) news.unshift(['work1209', '새 소식! 마을 일은 이제 하루 몇 번 제한이 없어요. 한 일에서는 한 단계만 할 수 있지만, 다른 일은 얼마든지 할 수 있어요.']);
  if (state.features.trade && state.features.bakery) news.unshift(['bread1209', '새 소식! 무역 항구 빵 배가 빵 하나에 빵집에서 사는 값보다 1개 많은 열매를 줘요. 대신 빵 배는 빵을 조금만(4개쯤) 주문해요.']);
  if (state.features.expand && state.features.bakery) news.unshift(['homeeat1209', '새 소식! 우리 집 식탁에 차린 요리를 누르고 ‘먹기’를 하면 길가 나무 열매처럼 배가 아주 살짝 차요. 나무 열매와 합쳐 하루 열 번까지예요.']);
  if (state.features.race) news.unshift(['ride1214', `새 소식! 탈것 여섯 가지가 새로 나왔어요. 사이드카, 슈퍼카, SUV, 큰 트럭, 몬스터 트럭, 관광버스예요.${state.features.pets ? ' 이제 탈것을 타면 데리고 다니는 애완동물이 빈자리에 함께 타요. 사자, 기린 같은 커다란 친구는 큰 트럭 짐칸에 타요.' : ''}`]);
  news.unshift(['cafe1215', '새 소식! 갯벌 북쪽 바닷가에 진숲 쉼터가 생겼어요. 주문 창에서 코코아, 유자차, 딸기 우유 같은 마실 것을 받아(열매는 들지 않아요) 바다가 보이는 의자에 앉아 쉬어 가요. 숨 고르기와 쉼 말씀도 있어요.']);
  if (state.features.getbol) news.unshift(['getbol1215', '새 소식! 보드게임 공원 서쪽 바닷가에 진숲 갯벌이 생겼어요. 10분마다 물이 빠지고 들어와요. 물이 빠지면 펄 위를 걸으며 거품이 오르는 구멍을 호미로 파서 칠게, 농게, 바지락, 개불, 낙지 같은 갯벌 친구를 만나요. 밀물이 오기 전에 꼭 나와요!']);
  if (state.features.home) news.unshift(['gbed1215', "새 소식! 열매 상점 '밭' 칸에서 상자 텃밭(열매 10개)을 사서 우리 집 마당에 놓을 수 있어요. 텃밭 하나에 씨앗을 여섯 칸씩 심어 우리 밭처럼 가꿔요. 여섯 개까지 가질 수 있어요."]);
  if (state.features.up2 && state.features.expand) news.unshift(['up1215', "새 소식! '집 넓히기'에서 2층 방(열매 25개)을 지을 수 있어요. 내 방 위에 2층 방이 생기고, 집 동쪽 바깥 나무 계단으로 올라가요. 2층에도 침대, 책상 같은 방 가구를 놓아 꾸미고, 놀러 온 친구도 함께 올라갈 수 있어요."]);
  if (state.features.home) news.unshift(['light1216', '새 소식! 우리 집 방마다 벽에 전등 스위치가 생겼어요. 스위치를 누르면 방 불을 켜고 끄고, 밤에 불을 끄면 방이 어두워져요. 스탠드도 누르면 따로 켜고 꺼요.']);
  if (state.features.booth) news.unshift(['booth1216', '새 소식! 진숲 노래방 동쪽에 진숲 네컷 사진관이 생겼어요. 친구들과 함께 들어가 한 컷마다 자세를 골라 네 컷을 찍고, 테두리와 글, 스티커로 꾸며 인화해요(열매 2개). 사진은 사진관 벽과 내 사진첩에 걸리고, 우리 집 내 방 액자에도 걸 수 있어요.']);
  news.unshift(['sing1215', "새 소식! 진숲 쉼터 북동쪽에 진숲 노래방이 생겼어요. '예수 사랑하심을', '나 같은 죄인 살리신', '고요한 밤 거룩한 밤' 같은 찬송가 일곱 곡을 피아노 반주에 맞춰 불러요. 영어 원래 가사로도 부를 수 있어요."]);
  if (XMAS_ON && state.features.home && state.features.xmashome) news.unshift(['santa1216', "새 소식! 열매 상점 '🎄 성탄' 칸에 산타 할아버지(열매 2개)가 생겼어요. 선물 자루를 메고 손을 흔드는 인형이에요. 우리 집 마당에 놓아 봐요."]);
  if (state.features.home) news.unshift(['lamp1216', '새 소식! 우리 집 스탠드와 마당 정원등을 누르면 불을 켜고 끌 수 있어요. 켠 등은 낮에도 환하게 빛나요.']);
  if (state.features.home) news.unshift(['shelf1216', '새 소식! 우리 집 책장을 누르면 필사 도서관에서 읽은 하나님 나라 이야기를 다시 꺼내 읽을 수 있어요. 이전, 다음을 눌러 지난 이야기도 읽어 봐요.']);
  if (state.features.home) news.unshift(['wet1217', '새 소식! 우리 밭에서 물을 준 식물은 발밑 흙이 짙게 젖어 보여요. 물을 다시 줄 수 있을 때(12시간 뒤)가 되면 흙빛이 돌아와요.']);
  news.unshift(['umb1217', '새 소식! 이제 자전거와 오토바이를 탄 채로 우산을 쓸 수 있어요. 한 손으로 핸들을 잡고 한 손으로 우산을 들어요. 지붕이 있는 자동차를 타면 우산을 접어요.']);
  news.unshift(['teun1217', '새 소식! 놀이동산의 마을 친구 튼튼이가 얼굴을 바꿨어요. 반짝이는 눈에 활짝 웃는 얼굴이 됐어요. 놀이동산에 가서 인사해 봐요!']);
  if (state.features.turtle || state.features.sea) news.unshift(['octo1218', '새 소식! 바닷속 문어와 낚시로 잡는 문어가 순한 얼굴이 됐어요. 반짝이는 큰 눈에 웃는 입, 분홍 볼이 생겼어요. 바닷속 문어는 다리도 끝이 동글동글해졌어요.']);
  news.unshift(['arccol1218', '새 소식! 새벽 동굴 도전 모드에서 내 주인공 옷 색을 고를 수 있어요. 갑주의 방에서 도전 모드를 고르면 난이도 아래에서 노랑, 하늘, 초록, 분홍, 보라, 빨강, 하양 가운데 골라요. 친구와 함께 할 때는 서로 알아보게 자리마다 색이 정해져 있어요.']);
  // 2026-12-21: 암송 도장 저절로 찍기 (README '암송 도장 저절로 찍기')
  news.unshift(['stamp1221', `새 소식! 같은 말씀을 세 번 연습하거나 90점 이상 받으면 빨간 도장이 저절로 찍혀요. 도장을 받으면 열매 ${REWARD.stamp}개도 들어와요. 선생님 앞에서 외워도 도장을 받아요.`]);
  // 2026-12-21: 애완동물 이름표 보기 (README '건의함 반영 (2026년 12월 21일)')
  if (state.features.pets && state.features.race) news.unshift(['ridepet1221', "새 소식! 데리고 다니는 애완동물 가운데 탈것에 함께 탈 친구를 고를 수 있어요. 가방의 '우리 집 친구' 아래 '탈것에 함께 탈 친구'에서 누르거나, 탈것을 탄 채로 동물을 눌러 '내려서 걷기'와 '태우기'를 골라요. 고르지 않은 친구는 곁에서 따라 달려요."]);
  if (state.features.pets) news.unshift(['pettag1221', "새 소식! 애완동물 이름표가 동물을 가리지 않게, 이제 동물을 누르거나 안아 줄 때만 이름표가 잠깐 보여요. 늘 보고 싶으면 가방의 '우리 집 친구'에서 이름표를 '늘 보기'로 바꿔요. '안 보기'도 있어요."]);
  if (state.features.wardrobe) news.unshift(['hood1216', '새 소식! 비옷을 입으면 이제 비옷 모자를 머리에 써요. 다른 모자를 쓰면 비옷 모자는 등 뒤로 넘어가요.']);
  if (state.features.field) news.unshift(['farm1214', '새 소식! 마을 들판에서 잘 가꾸면 훨씬 많이 거둬요(당근 48개, 감자 60개, 밀 80단, 쌀 78봉지). 논은 실제 벼농사처럼 중간 물떼기, 다시 물 대기, 거두기 전 물 빼기를 해야 해요. 땅 창에서 언제 하면 되는지 알려 줘요.']);
  if (state.features.turtle) news.unshift(['sea1210', '새 소식! 바다거북을 타고 잠수하면 바닷속이 훨씬 예뻐졌어요. 햇빛 줄기와 일렁이는 물결 빛, 알록달록한 산호 정원과 다시마 숲, 물고기 무리, 말미잘 곁 흰동가리, 커다란 쥐가오리를 만나요.']);
  // 2026-12-09: 엔진 소리 (README '엔진 소리')
  news.unshift(['engine1209', '새 소식! 오토바이와 자동차를 타면 부릉부릉 엔진 소리가 나요. 빨리 달릴수록 소리가 높아져요. 비행기도 엔진을 올리면 붕붕 소리가 커지고, 하늘을 날면 바람 소리가 들려요.']);
  // 2026-12-09: 바로가기를 '오늘 미션'으로 (js/quick.js)
  if (state.features.firms) news.unshift(['mission1209', "새 소식! 오른쪽 맨 위 초록 단추가 '🎯 오늘 미션'이 되었어요. 빨간 숫자는 오늘 남은 미션 수예요. 하나씩 하면 단추 아래 노란 막대가 차오르고, 다 하면 노란 별이 떠요. 묵상, 암송, 필사 미션에는 받을 열매 수도 적혀 있어요."]);
  // 2026-12-09: 점토 인형 아이들 (README '점토 인형 아이들')
  news.unshift(['clay1209', '새 소식! 마을 아이들이 말랑말랑한 점토 인형처럼 바뀌었어요. 눈이 더 커지고 몸이 동글동글해졌고, 머리카락에는 손으로 빚은 결이 생겼어요. 내가 고른 머리, 옷, 모자와 산 물건은 그대로예요.']);
  news.unshift(['guide', "새 소식! 오른쪽 '마을 지도' 단추를 누르면 어디에 무엇이 있고 무엇을 할 수 있는지 볼 수 있어요. 가고 싶은 곳을 고르면 그곳까지 걸어가요."]);
  news.unshift(['gym1222', "새 소식! 진숲 언덕 옆에 진숲 체육관이 생겼어요. 러닝머신, 역기, 아령, 오래 매달리기, 권투 연습을 해 봐요. 비 오는 날에도 달릴 수 있어요!"]);
  if (state.features.bakery) news.unshift(['menu1222', "새 소식! 진숲 빵집에 빵 말고 다른 먹을거리가 생겼어요. 주먹밥, 호박죽, 과일 샌드위치를 골라 먹어요. 주먹밥은 열매 1개예요!"]);
  news.unshift(['beach1222', "새 소식! 놀이동산과 바닷가 마을 사이에 진숲 해수욕장이 생겼어요. 모래밭을 지나 바다로 걸어 들어가 헤엄치고 튜브도 타요."]);
  news.unshift(['walk1224', '새 소식! 마을을 다니는 방법이 새로워졌어요. 왼쪽 아래 손잡이를 밀면 그쪽으로 걷고, 멀리 밀면 달려요. 오른쪽 \'시점\' 단추로 보는 높이를 바꿔요. 큰길 앞 반짝이는 문을 지나면 화면이 바뀌며 놀이동산이나 바닷가 마을에 바로 닿아요. 마을 지도에서도 \'바로 가기\'를 누를 수 있어요!']);
  if (state.features.story) news.unshift(['story1224', "새 소식! 열매 상점 꾸미기 칸에 '성경 이야기 옷'이 왔어요. 시편 23편 1절을 암송해 도장을 받으면 다윗의 목동 옷과 두건, 수금을 살 수 있고, 여호수아 1장 9절 도장을 받으면 에스더의 예복과 면류관, 긴 겉옷을 살 수 있어요!"]);
  if (state.features.oil) news.unshift(['oil1225', "새 소식! 진숲 정유 회사가 생겼어요. 무역 항구 옆 문을 지나면 작은 섬에 정유소가 있어요. 배로 온 원유를 데워 휘발유와 경유로 나누는 일을 해 봐요. 이제 오토바이와 자동차는 달린 만큼 기름이 줄어요. 둘레 길 가 진숲 주유소에서 열매 1개로 반 통을 넣어요. 처음에는 모두 가득 차 있어요!"]);
  if (state.features.bank && Array.isArray(state.features.nanum) && state.features.nanum.includes('fountain') && !state.features.nanum.includes('belltower')) news.unshift(['bell1225', "새 소식! 함께 모은 열매로 나눔 분수를 다 지었어요. 모두 고마워요! 나눔 통장의 새 목표는 나눔 종탑이에요. 열매 은행의 나눔 통장에 함께 모으면 내 집 앞 잔디밭에 종탑이 서고, 줄을 당기면 마을에 있는 친구 모두에게 종소리가 들려요."]);
  news.unshift(['look1225', "새 소식! 둘러보기가 쉬워졌어요. 화면을 손가락으로 밀면 그쪽으로 돌아가요. 걷기 손잡이는 왼쪽 아래에 가만히 있어서, 한 손으로 걸으면서 다른 손으로 둘러볼 수 있어요. 크게 보려면 '가까이' 단추를 눌러요. 건의함에 보내 준 바람이에요!"]);
  if (state.features.store) news.unshift(['store1225', "새 소식! 진숲 장터가 문을 열었어요. 둘레 길 남동쪽 문을 지나면 빈터가 스물네 곳 있어요. 장터 사무소에서 빈터를 고르고 열매 30개를 투자하면 내 가게를 차릴 수 있어요. 거둔 채소와 꽃으로 물건을 만들어 진열하고, 벽지와 진열장으로 꾸미고, 더 투자해 넓혀요. 손님이 사 가면 하루에 열매 10개까지 벌어요!"]);
  // 2026-12-25: 손님맞이, 장터 도감, 가게 되팔기
  if (state.features.store) news.unshift(['guest1225', '새 소식! 이제 내 가게에서 손님을 직접 맞을 수 있어요. 손님이 달라는 물건을 골라 드리고 거스름돈을 챙겨 주면 금고에 열매가 들어와요. 친구 가게에서 산 물건은 장터 도감에 모여요. 가게를 접고 싶으면 넓히기 칸에서 되팔 수 있어요.']);
  if (state.features.career) news.unshift(['career1225', '새 소식! 진숲 직업학교가 문을 열었어요. 목수, 제빵사, 전기 기술자처럼 배우고 싶은 직업을 골라 사흘 동안 배우고 시험을 마치면 자격증을 받아요. 작업복도 입고, 그 회사에서 일하면 숙련될수록 열매를 더 받아요!']);
  news.unshift(['ctl1225', `새 소식! 오른쪽 단추 줄을 숨길 수 있어요. '오늘 미션' 단추 옆의 '숨기기'를 누르면 화면이 넓어지고, 가장자리의 '단추'를 누르면 다시 나와요.${state.features.air ? " 비행기를 타기 전에는 조종간을 아래로 당기면 올라갈지, 위로 밀면 올라갈지 고를 수 있어요." : ''}`]);
  if (state.features.career) news.unshift(['craft1225', '새 소식! 직업학교 옆에 작업실이 생겼어요. 자격증이 있는 일꾼은 일주일에 하나씩 흔들목마, 딸기 케이크, 모형 자동차 같은 직업 작품을 만들어요. 우리 집에 놓거나 친구에게 선물해요!']);
  if (state.features.store) news.unshift(['npcbuy1225', '새 소식! 봄이와 튼튼이, 노을이, 하랑이와 다온이, 이웃 마을 사람들이 진숲 장터에 와서 가게 물건을 사 가요. 가게 앞에서 기다리면 손님이 걸어와 물건을 사는 모습을 볼 수 있어요. 친구네 꽃집과 소품 가게에서 산 꽃과 소품은 이제 우리 집에 놓을 수 있어요!']);
  if (state.features.petcare2) news.unshift(['petcare1224', "새 소식! 이제 동물 친구와 산책해요. 열매 상점 동물 칸의 '동물 옷'에서 목줄을 사고, 함께 다니는 동물을 눌러 '산책'을 골라요. 손수건, 모자, 망토, 날개도 입혀 봐요. 날마다 안아 주고 먹이 주고 산책하면 더 친해져서 앉아, 빙글, 폴짝, 데굴, 춤을 차례로 배워요!"]);
  if (state.features.race) news.unshift(['busfour1224', "새 소식! 관광버스에 마을 친구도 함께 탈 수 있어요. 친구 관광버스 가까이에서 '버스 타기'를 누르고 친구가 태워 주면 타요. 버스를 운전할 때는 '친구' 목록에서 '태워 주기'로 부를 수 있어요. 친구는 넷까지 타고, 버스가 더 넓어졌어요."]);
  news.unshift(['shadow1224', "새 소식! 이제 마을을 멀리 바라볼 때도 먼 나무와 집에 그림자가 생겨요."]);
  if (state.features.race) news.unshift(['bus1223', "새 소식! 관광버스가 조금 넓어졌어요. 이제 운전석에 앉아도 몸이 버스 밖으로 삐져나오지 않아요."]);
  if (state.features.race) news.unshift(['vsell1222', "새 소식! 안 타는 탈것을 되팔 수 있어요. 열매 상점 탈것 칸에서 '되팔기'를 누르면 살 때 낸 열매의 절반을 돌려받아요."]);
  news.unshift(['adopt1222', "새 소식! 이제 동물 친구는 팔지 않아요. 끝까지 함께 지내기 어려우면 가방의 '우리 집 친구'에서 다른 마을 새 식구에게 입양 보낼 수 있어요. 한 식구가 된 친구를 오래오래 아껴 줘요!"]);
  if (state.features.steps) news.unshift(['steps1222', `새 소식! 진숲 언덕 말씀 계단 한 줄을 다 쓰고 꼭대기에 오르면 하루에 한 번 열매 ${state.features.steps}개를 받아요.`]);
  news.unshift(['hill1222', "새 소식! 숨바꼭질 숲과 레이싱 경기장 사이에 진숲 언덕이 생겼어요. 등산로로 걸어 오르거나, 족보·산상수훈·시편·잠언 말씀 계단에서 말씀을 쓰며 올라가요. 꼭대기에는 야곱의 사닥다리가 있어요!"]);
  if (state.features.works) news.unshift(['sunopen1227', "새 소식! 이제 주일에도 마을 일을 하고, 장터 가게에서 물건을 만들고 손님을 맞을 수 있어요. 직업학교와 작업실, 주식 창구도 주일에 열어요."]);
  if ((state.features.jobwork || []).includes('wood')) news.unshift(['bird1227', "새 소식! 목공소 옆에 '새들의 나무'가 생겼어요. 직업이 목수인 친구는 하루에 한 채씩 새집을 지어요. 자의 눈금을 읽어 나무를 자르고, 홈에 꼭 맞는 조각을 끼우고, 색도 골라 칠해요. 나무에 단 새집에는 이튿날부터 박새나 곤줄박이가 찾아와 알을 품고 새끼를 길러요. 누구나 모이를 줄 수 있어요."]);
  if ((state.features.jobwork || []).includes('car')) news.unshift(['car1227', "새 소식! 자동차 공장 앞 큰길 건너편에 '고친 차 마당'이 생겼어요. 직업이 자동차 정비사인 친구는 하루에 한 대씩 고장 난 차를 고쳐요. 차 주인 말을 듣고 시동과 전조등, 브레이크를 살펴 까닭을 찾고, 바퀴를 끼우고, 흙을 닦고, 색과 무늬를 골라요. 다 고친 차에는 이름표가 붙어요. 누구나 빵빵 인사할 수 있어요."]);
  if ((state.features.jobwork || []).includes('power')) news.unshift(['light1227', "새 소식! 태양광판 뒤 풀밭에 '별빛 마당'이 생겼어요. 직업이 전기 기술자인 친구는 하루에 하나씩 불빛 장식을 만들어요. 끊어진 곳에 무엇을 이으면 불이 켜질지 알아보고, 전깃줄을 돌려 전구까지 잇고, 전구를 차례대로 달아요. 밤에 가면 더 환해요. 누구나 불빛을 춤추게 할 수 있어요."]);
  if ((state.features.jobwork || []).includes('build')) news.unshift(['road1227', "새 소식! 진숲 건설 앞 풀밭에 '무늬 길'이 생겼어요. 직업이 길 닦는 사람인 친구는 하루에 한 칸씩 길을 깔아요. 수평기 방울을 보며 모래를 고르고, 크기가 다른 돌을 빈틈없이 끼우고, 거울처럼 닮은 무늬를 그려 다짐기로 다져요. 누구나 그 길을 밟으며 뛰어놀 수 있어요."]);
  if ((state.features.jobwork || []).includes('ship')) news.unshift(['boat1227', "새 소식! 진숲 조선소 마당 끝에 '새 배 나루'가 생겼어요. 직업이 배 만드는 사람인 친구는 하루에 한 척씩 배를 지어요. 물이 새는 틈을 뱃밥으로 메우고, 짐을 양쪽에 고르게 놓고, 배 옆에 그은 줄까지만 잠기게 실어요. 나루에 뜬 배에 손을 흔들면 배가 뿌우 하고 대답해요."]);
  if ((state.features.jobwork || []).includes('oil')) news.unshift(['balloon1227', "새 소식! 진숲 주유소 서쪽 풀밭에 '열기구 들판'이 생겼어요. 직업이 정유 기술자인 친구는 하루에 하나씩 열기구를 띄워요. 원유에서 나온 가스를 통에 담고, 바람을 넣어 풍선을 세우고, 높이마다 다른 바람을 타며 별을 모아요. 떠 있는 열기구에 불을 켜 주면 하늘 높이 올라가요. 이제 일곱 직업마다 그 직업만 하는 일이 다 생겼어요!"]);
  news.unshift(['beach1228', "새 소식! 진숲 해수욕장 노란 부표 줄이 바다 쪽으로 더 멀리 늘어났어요. 깊은 바다에서 전보다 훨씬 멀리 헤엄쳐 나가 봐요."]);
  if (state.features.career) news.unshift(['craftsell1229', "새 소식! 작업실에서 만든 직업 작품을 마을에 팔 수 있어요. 견습생 작품은 열매 5개, 숙련공 작품은 10개, 장인 작품은 20개예요. 작업실 '내가 만든 작품'에서 '팔기'를 눌러요."]);
  news.unshift(['sand1229', "새 소식! 진숲 해수욕장 모래밭에 모래 마당 넷이 생겼어요. 모래를 파고 쌓고, 틀로 탑과 성벽을 찍고, 조개와 깃발로 꾸며 나만의 모래상을 만들어요. 다 만들면 친구들도 볼 수 있고, 하루가 지나면 밀물에 씻겨요."]);
  news.unshift(['pray1229', "새 소식! 진숲 언덕 꼭대기에 '마음을 올려 드리는 곳'이 생겼어요. 하나님께 드리고 싶은 말을 적으면 고른 색 연기를 입고 하늘로 올라가요. 쓴 글은 어디에도 남지 않아요."]);
  news.unshift(['praysparks1230', "새 소식! 언덕 꼭대기 '마음을 올려 드리는 곳'에서 핫핑크, 민트, 주황 꽃가루와 금가루, 은가루를 골라 연기와 함께 날릴 수 있어요. 여러 개를 함께 골라도 돼요."]);
  if (state.features.farm && state.features.home) news.unshift(['garden1231', "새 소식! 우리 밭을 가꾸는 순간이 더 예뻐졌어요. 씨앗을 심으면 씨앗이 흙에 쏙 들어가고, 물을 주면 물뿌리개에서 물방울이 똑똑 떨어지고, 거두면 식물이 흔들리다 거둔 것이 반짝이며 떠올라요. 식물을 누르면 씨앗부터 열매까지 어디쯤 자랐는지와 심은 지 며칠째인지도 볼 수 있어요."]);
  if (state.features.field) news.unshift(['farmslow0103', "새 소식! 마을 들판에서 일하는 모습을 천천히 볼 수 있어요. 갈기, 씨 뿌리기, 물 주기, 김매기, 비료, 모내기, 논물 대기, 거두기 단추를 누르면 괭이와 물뿌리개, 낫, 기계가 한 자리씩 일하는 모습이 보이고, 끝나면 땅 창이 다시 열려요. 땅 창 아래 단추로 '바로 끝내기'로 바꿀 수도 있어요."]);
  news.unshift(['music0102', "새 소식! 배경음악을 고를 수 있어요. '소리' 단추를 누르면 나오는 창에서 듣고 싶은 음악을 골라 봐요. 소리를 켜고 끄는 것도 그 창에서 해요."]);
  news.unshift(['timing0102', "새 소식! 마을 일과 직업학교 시험에서 바늘이 초록 칸 안에 들어오면 초록 칸이 밝아지고 '지금!'이 떠요. 그때 단추를 누르면 돼요."]);
  if (state.features.field) news.unshift(['field0102', "새 소식! 마을 들판에서 내 땅에 빨간 깃발이 꽂혀요. 내 땅 창 아래 '내 다른 땅 둘러보기'에서 관리소에 가지 않고 바로 다른 내 땅으로 갈 수 있어요."]);
  if (state.features.home) news.unshift(['homebar0101', "새 소식! 내 집 화면 아래 단추 줄을 숨길 수 있어요. 맨 끝의 '숨기기'를 누르면 '단추' 하나만 작게 남고, 그 단추를 누르면 다시 나와요. 마당의 '2층 짓기' 팻말은 치웠어요. 2층 방은 '집 꾸미기'의 '집 넓히기'에서 지어요."]);
  news.unshift(['lounge1229', "새 소식! 진숲 해수욕장 파라솔 옆에 선베드 셋을 놓았어요. 선베드를 누르면 누워서 쉬고, 다른 곳을 누르면 일어나요."]);
  if (state.features.snow) news.unshift(['snow1228', "새 소식! 문으로 가는 새 섬 '진숲 스키장'이 생겼어요. 눈 덮인 산을 리프트로 올라가 스키나 스노보드를 타고 내려와요. 깃발 사이를 돌고, 점프대에서 빙글 돌고, 하프파이프 벽을 오르내리고, 스키점프로 새처럼 날아 봐요. 썰매장에서는 토끼, 곰, 고양이와 눈썰매 경주를 하고, 봅슬레이로 얼음길을 달려요. 장비는 모두 그냥 빌려 타요. 둘레 길 서쪽 문으로 가요."]);
  if (state.features.surf) news.unshift(['surf1227', "새 소식! 문으로 가는 새 섬 '진숲 서핑 해변'이 생겼어요. 바다에 앉아 다가오는 파도를 고르고, 힘껏 저어 파도를 잡은 뒤 벌떡 일어서요. 큰 파도는 끝이 말려 통이 되는데, 웅크리면 그 속을 지나갈 수도 있어요. 스펀지 보드는 그냥 빌려 타고, 서핑 가게에서는 보드를 사서 좋아하는 색과 무늬로 꾸며요. 둘레 길 남쪽, 장터 옆 문으로 가요."]);
  if (state.features.baker) news.unshift(['baker1227', "새 소식! 제빵사만 하는 일이 생겼어요. 직업이 제빵사인 친구는 하루에 한 판씩 '오늘의 빵'을 구워요. 저울로 재료를 재고, 손으로 빚고, 케이크는 크림과 올릴 것을 골라 꾸며요. 구운 빵은 내 이름과 함께 빵집 옆 진열대에 놓이고, 하나 팔릴 때마다 열매 1개를 벌어요. 다른 친구가 구운 빵도 맛보세요!"]);
  // 2026-12-26: 온 교회 통독 (README '통독 등대'). 새해 첫날부터는 필사 소식을 빼고 등대 소식을 맨 앞에
  if (state.features.tongdok) {
    if (TD_ON) {
      const old = ['photo10', 'qtgate', 'rewards1116', 'rewards1130'];
      for (let i = news.length - 1; i >= 0; i--) if (old.includes(news[i][0])) news.splice(i, 1);
      news.unshift(['td0101', `새해 새 소식! 필사 도서관이 있던 자리에 통독 등대가 섰어요. 올해는 온 교회가 날마다 같은 말씀을 함께 읽어요. 등대에서 그날 이야기를 읽고 물음에 답하면 등대에 불이 켜지고 열매 ${REWARD.tongdok}개를 받아요. 이어서 묵상까지 마치면 놀이가 열려요. 필사는 쉬어요.`]);
    } else news.unshift(['td1226', '새 소식! 1월 1일부터 온 교회가 날마다 같은 말씀을 함께 읽어요. 필사 도서관 자리에는 통독 등대가 새로 서고, 거기서 그날 말씀을 이야기로 읽게 돼요. 이번 주 필사는 12월 31일까지 할 수 있어요.']);
  }
  // 이 기기로 처음 들어왔으면 지난 소식을 한꺼번에 띄우지 않고 마을 지도만 알려 준다
  let firstHere = false;
  try { firstHere = !Object.keys(localStorage).some((k) => k.startsWith('kv.news.')); } catch (e) { firstHere = false; }
  // 소식마다 처음 생긴 날 (배포 기록에서 찾은 날, 서울 시각). 2026-11-03 첫 기록 전부터 있던 소식은 날짜 없이 '지난 소식'으로 둔다
  const list = news.map(([key, text]) => ({ key, text, date: NEWS_DATES[key] || (key.startsWith('xmas') && key !== 'xmashome' ? '2026-11-30' : null), ...(NEWS_GO[key] || {}) }));
  if (notice) {
    const fresh = notice.setNews(list, firstHere);
    if (firstHere) {
      notice_("어서 와요! 오른쪽 '마을 지도'를 누르면 어디에 무엇이 있고 무엇을 할 수 있는지 볼 수 있어요. '🔔 알림'에서는 오늘 할 일을 봐요.", 6500);
      return;
    }
    // 새 소식을 하나씩 띄우지 않고, 몇 개 있는지 한 번만 알려 준다 (알림판에서 읽는다)
    if (fresh) notice_(`🔔 새 소식이 ${fresh}개 있어요! 오른쪽 '알림' 단추를 눌러 무엇이 새로 생겼는지 봐요.`, 5600);
    return;
  }
  if (firstHere) {
    notice_("어서 와요! 오른쪽 '마을 지도'를 누르면 어디에 무엇이 있고 무엇을 할 수 있는지 볼 수 있어요.", 6000, () => {
      try { for (const [k] of news) localStorage.setItem(`kv.news.${k}`, '1'); } catch (e) { /* 다음에 또 */ }
    });
    return;
  }
  const fresh = news.filter(([k]) => { try { return !localStorage.getItem(`kv.news.${k}`); } catch (e) { return false; } });
  fresh.forEach(([k, text]) => notice_(text, 5200, () => { try { localStorage.setItem(`kv.news.${k}`, '1'); } catch (e) { /* 다음에 또 */ } }));
}
// 소식이 처음 생긴 날 (github 배포 기록에서 찾았다. 서울 시각)
const NEWS_DATES = {
  garden1231: '2026-12-31',
  homebar0101: '2027-01-01',
  field0102: '2027-01-02', timing0102: '2027-01-02', music0102: '2027-01-02', farmslow0103: '2027-01-03',
  praysparks1230: '2026-12-30',
  lounge1229: '2026-12-29', craftsell1229: '2026-12-29', pray1229: '2026-12-29', sand1229: '2026-12-29',
  snow1228: '2026-12-28',
  surf1227: '2026-12-28', beach1228: '2026-12-28', sunopen1227: '2026-12-27', baker1227: '2026-12-27', bird1227: '2026-12-27', car1227: '2026-12-27', light1227: '2026-12-27', road1227: '2026-12-27', boat1227: '2026-12-27', balloon1227: '2026-12-27', td1226: '2026-12-26', td0101: TD_FROM,
  hill1222: '2026-12-22', gym1222: '2026-12-22', steps1222: '2026-12-22', adopt1222: '2026-12-22', beach1222: '2026-12-22', menu1222: '2026-12-22', vsell1222: '2026-12-22', bus1223: '2026-12-23',
  weather: '2026-11-03', clothes2: '2026-11-03', boardisle: '2026-11-03', boardisle4: '2026-11-03', bghouses: '2026-11-03', hairshop: '2026-11-04',
  piano: '2026-11-05', swing: '2026-11-05', slide: '2026-11-05', skip2: '2026-11-07', petbreeds: '2026-11-07', umbrella: '2026-11-07', volley: '2026-11-09',
  expand: '2026-11-11', hide: '2026-11-15', hide2: '2026-11-15', houses: '2026-11-15', rewards1116: '2026-11-16', jrope: '2026-11-16', nbr: '2026-11-16',
  bugs25: '2026-11-19', jr2: '2026-11-20', dungeon: '2026-11-21', bath: '2026-11-21', hlock: '2026-11-21', ropes: '2026-11-21', tube: '2026-11-22',
  arcstrong: '2026-11-22', arcoop: '2026-11-22', arcade2: '2026-11-22', pethouse: '2026-11-22', arcade: '2026-11-22', arclevel: '2026-11-25',
  race: '2026-11-29', race2: '2026-11-29', vparts: '2026-11-29', wildride: '2026-11-29', rewards1130: '2026-11-30', xmashome: '2026-11-30',
  petsall: '2026-12-05', bank: '2026-12-06', city: '2026-12-06',
  farm3: '2026-12-08', trade: '2026-12-08', market: '2026-12-08', rainfarm: '2026-12-08', notice: '2026-12-08', tithe: '2026-12-08', field: '2026-12-08', works: '2026-12-08', air: '2026-12-08', turtle: '2026-12-08', firms: '2026-12-08', quick: '2026-12-08', bakery: '2026-12-08', export: '2026-12-08', steps: '2026-12-08',
  look1209: '2026-12-09', sfx1209: '2026-12-09', clay1209: '2026-12-09', mission1209: '2026-12-09', engine1209: '2026-12-09', homedish1209: '2026-12-09', snack1209: '2026-12-09', work1209: '2026-12-09', bread1209: '2026-12-09', homeeat1209: '2026-12-09', sea1210: '2026-12-10', farm1214: '2026-12-14', ride1214: '2026-12-14', gbed1215: '2026-12-15', getbol1215: '2026-12-15', cafe1215: '2026-12-15', up1215: '2026-12-15', sing1215: '2026-12-15', santa1216: '2026-12-16', shelf1216: '2026-12-16', lamp1216: '2026-12-16', hood1216: '2026-12-16', light1216: '2026-12-16', booth1216: '2026-12-16', wet1217: '2026-12-17', umb1217: '2026-12-17', teun1217: '2026-12-17', octo1218: '2026-12-18', arccol1218: '2026-12-18', stamp1221: '2026-12-21', pettag1221: '2026-12-21', ridepet1221: '2026-12-21',
  walk1224: '2026-12-24', story1224: '2026-12-24', petcare1224: '2026-12-24', busfour1224: '2026-12-24', shadow1224: '2026-12-24', oil1225: '2026-12-25', store1225: '2026-12-25', look1225: '2026-12-25', bell1225: '2026-12-25', career1225: '2026-12-25', craft1225: '2026-12-25', ctl1225: '2026-12-25', guest1225: '2026-12-25', npcbuy1225: '2026-12-25',
};
// 그곳으로 걸어간다 (집 안이나 친구 집에 있으면 먼저 나온다)
async function goPlace(id) {
  if (homeUI && (homeUI.guest || village.atHome)) await homeUI.exit();
  village.walkTo(id);
}
// 소식에서 '가 보기'를 누르면 할 일
const NEWS_GO = {
  snow1228: { go: () => goPlace('snow_go'), goText: '⛷️ 진숲 스키장으로 가기' },
  td0101: { go: () => goPlace('library'), goText: '💡 통독 등대로 가기' },
  bell1225: { go: () => bank.open('nanum'), goText: '💝 나눔 통장 보기' },
  store1225: { go: () => goPlace('mk_office'), goText: '🏪 진숲 장터로 가기' },
  guest1225: { go: () => goPlace('mk_office'), goText: '🏪 진숲 장터로 가기' },
  npcbuy1225: { go: () => goPlace('mk_office'), goText: '🏪 진숲 장터로 가기' },
  balloon1227: { go: () => goPlace('balloon_field'), goText: '🎈 열기구 보러 가기' },
  surf1227: { go: () => goPlace('surf_go'), goText: '🏄 진숲 서핑 해변으로 가기' },
  boat1227: { go: () => goPlace('boat_dock'), goText: '⛵ 새 배 나루 보러 가기' },
  road1227: { go: () => goPlace('pattern_road'), goText: '🧱 무늬 길 밟으러 가기' },
  light1227: { go: () => goPlace('light_yard'), goText: '💡 별빛 마당 보러 가기' },
  car1227: { go: () => goPlace('car_lot'), goText: '🔧 고친 차 마당 보러 가기' },
  bird1227: { go: () => goPlace('bird_tree'), goText: '🐦 새들의 나무 보러 가기' },
  baker1227: { go: () => goPlace('bread_stand'), goText: '🥐 오늘의 빵 보러 가기' },
  craft1225: { go: () => goPlace('craft'), goText: '🧰 작업실로 가기' },
  career1225: { go: () => goPlace('school'), goText: '🏫 직업학교로 가기' },
  oil1225: { go: () => goPlace('co_oil'), goText: '🛢️ 진숲 정유소로 가기' },
  trade: { go: () => goPlace('harbor'), goText: '⚓ 무역 항구로 가기' },
  tithe: { go: () => goPlace('offering'), goText: '💝 감사 헌금함으로 가기' },
  field: { go: () => goPlace('field_office'), goText: '🌾 들판 관리소로 가기' },
  works: { go: () => goPlace('co_wood'), goText: '🪚 진숲 목공소로 가기' },
  air: { go: () => goPlace('air_hangar'), goText: '🛩️ 진숲 비행장 격납고로 가기' },
  turtle: { go: () => goPlace('turtle_beach'), goText: '🐢 바다거북 나루로 가기' },
  market: { go: () => goPlace('harbor_market'), goText: '📈 시세판으로 가기' },
  farm3: { go: () => openShop('garden'), goText: '🌱 열매 상점 밭 칸 보기' },
  gbed1215: { go: () => openShop('garden'), goText: '📦 상자 텃밭 보러 가기' },
  getbol1215: { go: () => goPlace('getbol'), goText: '🦀 진숲 갯벌로 가기' },
  cafe1215: { go: () => goPlace('cafe'), goText: '☕ 진숲 쉼터로 가기' },
  sing1215: { go: () => goPlace('sing'), goText: '🎤 진숲 노래방으로 가기' },
  beach1222: { go: () => goPlace('swimbeach'), goText: '🏖️ 해수욕장으로 가기' },
  beach1228: { go: () => goPlace('swimbeach'), goText: '🏖️ 해수욕장으로 가기' },
  lounge1229: { go: () => goPlace('swimbeach'), goText: '🏖️ 해수욕장으로 가기' },
  craftsell1229: { go: () => goPlace('craft'), goText: '🧰 작업실로 가기' },
  pray1229: { go: () => goPlace('pray'), goText: '🙏 언덕 꼭대기로 가기' },
  praysparks1230: { go: () => goPlace('pray'), goText: '🙏 언덕 꼭대기로 가기' },
  music0102: { go: () => openSoundSheet(), goText: '🎵 음악 고르기' },
  field0102: { go: () => goPlace('field_office'), goText: '🚩 마을 들판으로 가기' },
  farmslow0103: { go: () => goPlace('field_office'), goText: '🌾 마을 들판으로 가기' },
  homebar0101: { go: () => { if (homeUI && !(village.atHome && !homeUI.guest)) homeUI.enter(); }, goText: '🏠 내 집으로 가기' },
  garden1231: { go: () => { if (homeUI && !(village.atHome && !homeUI.guest)) homeUI.enter(); }, goText: '🥕 우리 밭으로 가기' },
  sand1229: { go: () => goPlace('sand_1'), goText: '🏰 모래 마당으로 가기' },
  vsell1222: { go: () => openShop('veh'), goText: '🚗 열매 상점 탈것 칸 보기' },
  menu1222: { go: () => goPlace('bakery'), goText: '🍙 진숲 빵집으로 가기' },
  steps1222: { go: () => goPlace('step_psalm'), goText: '📜 말씀 계단으로 가기' },
  hill1222: { go: () => goPlace('step_psalm'), goText: '⛰️ 진숲 언덕으로 가기' },
  gym1222: { go: () => goPlace('gym_run'), goText: '🏋️ 진숲 체육관으로 가기' },
  booth1216: { go: () => goPlace('photo'), goText: '📸 네컷 사진관으로 가기' },
  up1215: { go: () => { if (homeUI && !(village.atHome && !homeUI.guest)) homeUI.enter(); }, goText: '🏠 우리 집으로 가기' },
  light1216: { go: () => { if (homeUI && !(village.atHome && !homeUI.guest)) homeUI.enter(); }, goText: '🏠 우리 집으로 가기' },
  bank: { go: () => goPlace('bank'), goText: '🏦 열매 은행으로 가기' },
  firms: { go: () => works && works.openJobs(), goText: '🔨 마을 일자리 보기' },
  quick: { go: () => quick && quick.open(), goText: '🎯 오늘 미션 열기' },
  bakery: { go: () => goPlace('bakery'), goText: '🥖 진숲 빵집으로 가기' },
  export: { go: () => works && works.openJobs(), goText: '🌏 수출 주문 보기' },
  steps: { go: () => works && works.openJobs(), goText: '🔨 마을 일자리 보기' },
  city: { go: () => guide && guide.open(), goText: '🗺️ 마을 지도 보기' },
  guide: { go: () => guide && guide.open(), goText: '🗺️ 마을 지도 보기' },
};
// 알림을 하나씩 차례로 띄운다 (마을에 들어오고 조금 뒤부터)
const notices = [];
let noticeOn = false;
function notice_(text, ms = 5200, done = null) {
  notices.push([text, ms, done]);
  if (!noticeOn) { noticeOn = true; setTimeout(nextNotice, 2500); }
}
function nextNotice() {
  const n = notices.shift();
  if (!n || !state.me) { noticeOn = false; notices.length = 0; return; }
  toast(n[0], n[1]);
  if (n[2]) n[2]();
  setTimeout(nextNotice, n[1] + 600);
}

// ---------- 열매 상점 ----------
let shopTab = 'fw';
let homeGrp = 'bed'; // 집 안 칸의 작은 칸 (방, 거실, 주방)
async function openShop(t, grp) {
  if (t && SHOP_TABS.includes(t)) shopTab = t;
  if (grp && GROUP_NAMES[grp]) homeGrp = grp;
  const body = h('div', { class: 'talk shop' }, h('p', { class: 'fb-empty' }, '상점을 여는 중…'));
  openSheet('열매 상점', body, 'shop-sheet');
  const shop = await loadShop();
  if (!modal.isOpen) return;
  drawShop(body, shop);
}
const SHOP_TABS = ['fw', 'xmas', 'pet', 'wear', 'room', 'yard', 'garden', 'house', 'veh', 'rope', 'sell', 'gift'];
const SHOP_NOTE = {
  fw: '산 불꽃은 가방에 들어가고, 마을 어디서나 터트릴 수 있어요. 친구들 하늘에도 같이 터져요.',
  pet: '애완동물은 한 번 데려오면 계속 우리 집 친구예요. 한 번에 한 마리가 나를 따라다녀요.',
  wear: "한 번 사면 계속 내 것이에요. 여기서 바로 써 보거나, 화면 아래 '꾸미기'(옷장)에서 다른 옷과 함께 골라요. 옷장에서는 사기 전에 입어 볼 수도 있어요.",
  hair: "머리 모양은 한 번 사면 계속 내 것이에요. 머리 색은 옷장에서 고른 색으로 물들어요. 옷장(꾸미기)의 '머리' 칸에서 산 머리와 원래 머리 모양을 언제든 바꿔 가며 해요. 사기 전에 옷장에서 미리 해 볼 수도 있어요.",
  room: "방에 놓는 가구예요. 내 집에 들어가서 '집 꾸미기'를 누르면 놓을 수 있어요. 산 가구는 없어지지 않아요.",
  room2: "집 안에 놓는 가구예요. 내 집에 들어가서 '집 꾸미기'를 누르면 내 방, 거실, 주방, 새로 지은 방 어디에나 놓을 수 있어요. 냉장고, 싱크대, 그릇장, 오븐은 주방에만 놓아요. 산 가구는 없어지지 않아요.",
  yard: "마당에 놓는 물건이에요. 내 집에 들어가서 '집 꾸미기'를 누르면 놓을 수 있어요. 산 물건은 없어지지 않아요.",
  house: "집 모양은 한 번 사면 계속 내 것이에요. 나무 오두막과 빨간 벽돌집은 누구나 골라요. 내 집 '집 꾸미기'의 '🏡 집 모양'에서 사기 전에 미리 볼 수 있고, 지붕 색도 열매 없이 바꿔요.",
  garden: '씨앗과 모종은 밭 한 칸에 하나씩 심어요. 다 자란 채소를 거두면 그 씨앗은 없어져요(토마토, 딸기, 호박은 몇 번 더 열려요). 꽃은 따도 밭에 남아서 며칠 뒤에 또 피어요.',
  veh: "탈것은 한 번 사면 계속 내 것이에요. 안 타는 탈것은 '되팔기'를 누르면 살 때 낸 열매의 절반을 돌려받아요. 화면 오른쪽 아래 '타기' 단추로 타고 마을 곳곳을 빨리 다녀요. 레이싱 경주에서도 산 탈것으로 달려요. 자동차가 가장 빠르고 오토바이, 자전거 차례예요. 같은 칸 안의 종류는 모양만 달라요. 색은 '탈것 꾸미기'에서 공짜로 바꿔요.",
  vpart: "부품은 한 번 사면 계속 내 것이고, 산 탈것 어디에나 달아요. '탈것 꾸미기'에서 바꿔 달아요. 바퀴와 날개는 레이싱 경주에서 조금 더 빨라져요(합쳐서 8%까지). 그래도 자전거는 오토바이보다, 오토바이는 자동차보다 느려요.",
  rope: "줄넘기는 한 번 사면 계속 내 것이에요. 여기서 '이 줄로 하기'를 누르거나, 줄넘기를 하다가 '줄 고르기'를 눌러 바꿔요. 친구 화면에도 내가 고른 줄로 보여요.",
  sell: '잡은 물고기와 곤충은 같은 것끼리 모아서 팔아요. 흔한 것은 10마리, 가끔 보이는 것은 5마리, 드문 것은 2마리, 아주 드문 것은 1마리에 열매 1개예요. 팔아도 도감 기록은 그대로 남아요. 쓰레기(낡은 장화, 빈 깡통 같은 것)는 팔 수 없어요.',
  gift: '모은 열매를 친구에게 선물해요. 한 번에 1~10개, 하루에 모두 열매 10개까지 보낼 수 있어요. 선생님도 선물 기록을 볼 수 있어요.',
  xmas: "성탄 꾸미기 물건은 대림절 첫째 주일부터 12월 31일까지 팔아요. 산 물건은 그 뒤에도 계속 내 것이고, 내 집 '집 꾸미기'에서 언제든 놓고 치울 수 있어요.",
};
const PET_NOTE3 = (all) => `애완동물은 한 번 데려오면 계속 우리 집 친구예요. ${all ? '데려온 친구는 모두 함께 다닐 수 있어요.' : '세 마리까지 함께 다닐 수 있어요.'} 동물 친구는 팔지 않아요. 끝까지 함께 지내기 어려우면 친구에게 선물하거나 다른 마을 새 식구에게 입양 보낼 수 있어요.`;
// 원래 값과 지금 값 (선생님이 할인을 켜면 지금 값이 싸다)
function basePrice(id) { if (id === XMAS_SET.id) return XMAS_SET.price; return (FIREWORKS[id] || PET_ITEMS[id] || HOME_ITEMS[id] || WARDROBE[id] || PETWEAR[id] || HOUSE_ITEMS[id] || VEHICLES[id] || PARTS[id] || (String(id).startsWith('jr_') && ROPES[id]) || {}).price || 0; }
function priceOf(id, shop) { const p = shop && shop.prices && shop.prices[id]; return Number.isFinite(p) ? p : basePrice(id); }
function buyBtn(id, shop, verb, onclick) {
  const p = priceOf(id, shop), b = basePrice(id);
  return h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: (shop ? shop.fruits : 0) < p, onclick },
    p < b ? h('s', { class: 'was' }, String(b)) : null, `열매 ${p}개로 ${verb}`);
}
// 동물 칸: 서버에 품종이 있으면 강아지·고양이·앵무새·토끼와 병아리 작은 칸으로 나눈다
let petTab = 'dog';
const PET_GROUP_NOTE = {
  dog: '강아지는 꼬리를 흔들며 졸졸 따라와요.',
  cat: '고양이는 살금살금 곁을 따라와요.',
  parrot: '앵무새는 모두 머리 위를 훨훨 날아 따라오고, 내가 한 말을 따라 해요.',
  small: '토끼는 깡충깡충, 병아리는 종종걸음으로 따라와요.',
  pw: '한 번 사면 우리 집 동물 모두가 함께 써요. 목줄을 사면 동물 친구를 눌러 산책할 수 있고, 옷은 목, 머리, 등에 하나씩 입혀요.',
  wild: "커다란 사자, 호랑이, 반달가슴곰, 티라노사우루스, 기린과 푸른바다거북이에요(열매 100개, 팔면 50개). 함께 다니고, 바다거북 말고는 오른쪽 아래 '타기' 단추나 여기 '타기'로 등에 올라타 마을을 달려요(자전거보다 빠르고 오토바이보다 조금 느려요). 푸른바다거북은 바닷가 마을 '바다거북 나루'에서 등에 타고 바다를 헤엄쳐요. 안아 주면 옆에 서서 머리를 비비고, 먹이는 그릇에서 먹어요.",
};
function petShopRows(shop, items, body) {
  const ids = shopPets(!!state.features.breeds);
  if (!state.features.breeds) return ids.map((id) => petRow(id, { owned: items[id] > 0, buy: true, shop, back: 'shop' }));
  const chips = h('div', { class: 'pet-groups', role: 'tablist', 'aria-label': '동물 종류' }, PET_GROUPS.filter(([k]) => k !== 'pw' || (petUI && petUI.on())).map(([k, label]) => {
    const n = k === 'pw' ? Object.keys(PETWEAR).filter((id) => items[id] > 0).length : ids.filter((id) => petGroup(id) === k && items[id] > 0).length;
    return h('button', { class: 'pet-group', type: 'button', role: 'tab', 'aria-selected': String(petTab === k), onclick: () => { petTab = k; drawShop(body, shop); } },
      label, n ? h('small', {}, ` ${n}`) : null);
  }));
  return [chips, h('p', { class: 'pet-group-note' }, PET_GROUP_NOTE[petTab]),
    ...petTab === 'pw' ? petUI.shopRows(shop, () => redrawShop()) : ids.filter((id) => petGroup(id) === petTab).map((id) => petRow(id, { owned: items[id] > 0, buy: true, shop, back: 'shop' }))];
}
// 집 안 칸: 서버에 집 넓히기가 있으면 방·거실·주방 작은 칸으로 나눈다 (없으면 예전 방 가구만)
function homeShopRows(shop, items, body) {
  const bathOn = !!state.features.bath;
  const petOn = !!state.features.pethouse;
  const indoor = HOME_IDS.filter((id) => ['room', 'kitchen', 'bath'].includes(HOME_ITEMS[id].zone) && !HOME_ITEMS[id].xmas && !HOME_ITEMS[id].market && (bathOn || !HOME_ITEMS[id].bath) && (petOn || !HOME_ITEMS[id].pethouse));
  if (!state.features.expand) return indoor.filter((id) => !HOME_ITEMS[id].v2 && !HOME_ITEMS[id].bath).map((id) => homeRow(id, items[id] || 0, shop));
  if ((homeGrp === 'bath' && !bathOn) || (homeGrp === 'pet' && !petOn)) homeGrp = 'bed';
  const chips = h('div', { class: 'pet-groups', role: 'tablist', 'aria-label': '가구 종류' }, Object.entries(GROUP_NAMES).filter(([k]) => (k !== 'bath' || bathOn) && (k !== 'pet' || petOn)).map(([k, label]) => {
    const n = indoor.filter((id) => HOME_ITEMS[id].grp === k && items[id] > 0).length;
    return h('button', { class: 'pet-group', type: 'button', role: 'tab', 'aria-selected': String(homeGrp === k), onclick: () => { homeGrp = k; drawShop(body, shop); } },
      label, n ? h('small', {}, ` ${n}`) : null);
  }));
  const note = homeGrp === 'kitchen' ? '식탁은 어느 방에나 놓을 수 있고, 냉장고·싱크대·그릇장·오븐은 주방에만 놓아요. 주방은 내 집 공사 터에서 지어요.'
    : homeGrp === 'bath' ? '변기, 세면대, 욕조, 샤워기, 세탁기, 수건걸이는 화장실에만 놓고, 발 매트는 어느 방에나 깔 수 있어요. 화장실은 내 집 공사 터에서 지어요(내 방 뒤).'
      : homeGrp === 'living' ? `거실 가구는 거실이 아니어도 집 안 어느 방에나 놓을 수 있어요.${(state.features || {}).store ? ' 꽃병과 리스 같은 소품은 진숲 장터의 친구 가게에서 사요.' : ''}`
        : homeGrp === 'pet' ? '데리고 다니지 않는(집에서 쉬는) 애완동물이 맞는 집에 와서 쉬어요. 캣타워는 고양이, 새장은 앵무새, 동물 쿠션은 앵무새 말고 누구나(사자, 호랑이, 곰, 티라노, 기린도). 강아지 집, 토끼장, 병아리 둥지는 마당 칸에 있어요.'
          : '방 가구는 내 방과 새로 지은 방, 거실, 주방 어디에나 놓을 수 있어요.';
  return [chips, h('p', { class: 'pet-group-note' }, note), ...indoor.filter((id) => HOME_ITEMS[id].grp === homeGrp).map((id) => homeRow(id, items[id] || 0, shop))];
}
// 성탄 칸 (크리스마스 기간): 맨 위에 세트, 그 아래 집 안 물건과 마당 물건
function xmasShopRows(shop, items) {
  const inside = XMAS_IDS.filter((id) => HOME_ITEMS[id].zone !== 'yard'), yard = XMAS_IDS.filter((id) => HOME_ITEMS[id].zone === 'yard' && (!HOME_ITEMS[id].noSet || (shop.prices && shop.prices[id] != null)));
  const sum = XMAS_SET.items.reduce((s, id) => s + HOME_ITEMS[id].price, 0);
  const names = XMAS_SET.items.map((id) => HOME_ITEMS[id].name).join(', ');
  const set = h('div', { class: 'shop-item xmas-set' }, homeIcon('y_xtree'),
    h('div', {}, h('b', {}, `${XMAS_SET.name} (${XMAS_SET.items.length}가지)`), h('p', {}, `${josa(names, '을', '를')} 하나씩 한꺼번에 받아요. 따로 사면 열매 ${sum}개예요.`)),
    h('div', { class: 'acts' }, buyBtn(XMAS_SET.id, shop, '세트 사기', () => buyXmasSet())));
  return [set,
    h('p', { class: 'pet-group-note' }, '🏠 집 안 어느 방에나 놓아요'), ...inside.map((id) => homeRow(id, items[id] || 0, shop)),
    h('p', { class: 'pet-group-note' }, '🌳 마당에 놓아요'), ...yard.map((id) => homeRow(id, items[id] || 0, shop))];
}
async function buyXmasSet() {
  if (buying) return;
  buying = true;
  try {
    const r = await rpc('kids_shop_buy', { p_token: token(), p_item: XMAS_SET.id, p_n: 1 });
    shopData = r;
    setFruits(r.fruits);
    sfx.success();
    toast(`🎄 ${XMAS_SET.name}를 샀어요! ${XMAS_SET.items.length}가지가 하나씩 들어왔어요. ${village.atHome ? "'집 꾸미기'에서 놓아 봐요." : "내 집에 들어가서 '집 꾸미기'를 누르면 놓을 수 있어요."}`, 3600);
    if (homeUI) homeUI.onShopChanged(r.items);
    const body = document.querySelector('#modalBody .talk.shop');
    if (body) drawShop(body, r);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(e.code === 'BAG_FULL' ? '가방에 99개 있는 물건이 있어서 세트를 더 받을 수 없어요.' : message(e), 3000);
  } finally { buying = false; }
}
// 집 모양 칸: 오두막·벽돌집은 누구나, 나머지는 산다. 고르기는 내 집에서 (사기 전에 미리 보기)
function houseShopRows(shop, items) {
  const rows = HOUSE_IDS.map((s) => {
    const it = HOUSE_STYLES[s], id = houseItem(s), free = isFreeHouse(s), mine = free || (items[id] || 0) > 0;
    const ic = h('div', { class: 'fw-ic home', 'aria-hidden': 'true' });
    const src = houseThumb(s);
    if (src) ic.append(h('img', { src, alt: '' }));
    return h('div', { class: 'shop-item' }, ic,
      h('div', {}, h('b', {}, it.name), h('p', {}, it.desc), h('p', {}, free ? '누구나 고를 수 있어요' : mine ? '내 것이에요' : '')),
      h('div', { class: 'acts' }, mine ? null : buyBtn(id, shop, '사기', () => buyHouseShop(s))));
  });
  return [h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => goLook() }, '🏡 우리 집에서 모양 고르기 (미리 보기)')), ...rows];
}
// 탈것 칸: 자전거·오토바이·자동차 종류와 부품 (한 가지는 한 번만 산다). 산 탈것은 여기서 바로 타고 꾸민다
let vehTab = 'car';
const VEH_TABS = [['bike', '🚲 자전거', 1], ['moto', '🛵 오토바이', 2], ['car', '🚗 자동차', 3], ['w', '🛞 바퀴'], ['s', '🎨 무늬'], ['d', '✨ 꾸미개'], ['f', '🔥 부스터'], ['h', '📯 경적']];
function vehIcon(id) {
  const src = objThumb('veh:' + id, () => { const g = vehicleModel(id); g.rotation.y = -0.65; return g; }, [0.35, 0.42, 1]);
  return src ? h('img', { src, alt: '' }) : VEHICLES[id].icon;
}
// 부품 그림: 바퀴·무늬·꾸미개는 그 부품을 단 꼬마 자동차, 불꽃·경적은 그림 글자
function partIcon(id) {
  const P = PARTS[id];
  if (!['w', 's', 'd'].includes(P.slot)) return P.icon;
  const L = defaultLook('vh_car');
  L[P.slot] = SLOT_ITEMS[P.slot].indexOf(id);
  const src = objThumb('vp:' + id, () => { const g = makeVehicle(3, L); g.rotation.y = P.slot === 'd' ? -2.3 : -1.15; return g; }, [0.35, 0.42, 1]);
  return src ? h('img', { src, alt: '' }) : P.icon;
}
// 함께 타는 애완동물 (js/vehicles-data.js PET_SEATS)
function vehPetLine(d) {
  const n = PET_SEATS[d.model] || 0;
  if (!n) return '🐾 자리가 하나뿐이라 애완동물은 곁에서 따라 달려요';
  return `🐾 애완동물 ${n}마리까지 함께 타요${d.model === 'cargo' ? ' (사자, 기린 같은 커다란 친구는 짐칸에 한 마리)' : ''}`;
}
function vehRow(id, shop) {
  const d = VEHICLES[id], mine = ((shop && shop.items) || {})[id] > 0;
  const ic = h('div', { class: 'fw-ic home', 'aria-hidden': 'true' }, vehIcon(id));
  return h('div', { class: 'shop-item' }, ic,
    h('div', {}, h('b', {}, `${d.icon} ${d.name}`), h('p', {}, d.desc), h('p', {}, `마을 빠르기 ${d.speed} (걷기 5.2) · 경주 빠르기 ${d.rs}${mine ? ' · 내 것이에요' : ''}`), h('p', {}, vehPetLine(d))),
    h('div', { class: 'acts' }, mine ? [h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); rideOn(id); } }, '타기'),
      h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => openGarage(id) }, '꾸미기'),
      vehBack(id) ? h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => askSellVeh(id, 'veh') }, '되팔기') : null] : buyBtn(id, shop, '사기', () => buyVehicle(id))));
}
function partRow(id, shop) {
  const P = PARTS[id], mine = ((shop && shop.items) || {})[id] > 0;
  const ic = h('div', { class: 'fw-ic home', 'aria-hidden': 'true' }, partIcon(id));
  const acts = h('div', { class: 'acts' });
  if (P.slot === 'h') acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => playHorn(3, { h: SLOT_ITEMS.h.indexOf(id) }, false) }, '▶ 들어 보기'));
  if (mine) acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => openGarage() }, '달기'));
  else acts.append(buyBtn(id, shop, '사기', () => buyVehicle(id)));
  return h('div', { class: 'shop-item' }, ic,
    h('div', {}, h('b', {}, `${P.icon} ${P.name}`), h('p', {}, P.desc), h('p', {}, `${P.bonus ? `경주 빠르기 +${Math.round(P.bonus * 100)}%` : '모양만 바뀌어요'}${mine ? ' · 내 것이에요' : ''}`)), acts);
}
function vehShopRows(shop, body) {
  const items = shop.items || {};
  const chips = h('div', { class: 'pet-groups', role: 'tablist', 'aria-label': '탈것 종류와 부품' }, VEH_TABS.map(([k, label, n]) => {
    const c = n ? VEH_IDS.filter((id) => VEHICLES[id].n === n && items[id] > 0).length : SLOT_ITEMS[k].filter((id) => id && items[id] > 0).length;
    return h('button', { class: 'pet-group', type: 'button', role: 'tab', 'aria-selected': String(vehTab === k), onclick: () => { vehTab = k; drawShop(body, shop); } }, label, c ? h('small', {}, ` ${c}`) : null);
  }));
  const tab = VEH_TABS.find(([k]) => k === vehTab) || VEH_TABS[2];
  const own = VEH_IDS.some((id) => items[id] > 0);
  const top = own ? h('div', { class: 'row' }, h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => openGarage() }, '🎨 내 탈것 꾸미기 (색은 공짜)')) : null;
  const rows = tab[2] ? VEH_IDS.filter((id) => VEHICLES[id].n === tab[2]).map((id) => vehRow(id, shop)) : SLOT_ITEMS[tab[0]].filter(Boolean).map((id) => partRow(id, shop));
  const note = tab[2] ? (tab[2] === 3 ? '자동차는 종류가 달라도 빠르기가 같아요 (경주 빠르기 16).' : tab[2] === 2 ? '오토바이는 종류가 달라도 빠르기가 같아요 (경주 빠르기 12).' : '자전거는 종류가 달라도 빠르기가 같아요 (경주 빠르기 9).')
    : `${SLOT_NAME[tab[0]]} 부품은 한 번 사면 산 탈것 어디에나 달아요.`;
  return [chips, h('p', { class: 'pet-group-note' }, note), top, ...rows];
}
// 탈것 되팔기 (2026-12-22 목사님: '탈 것은 되팔기 가능하게 해주고'). 살 때 실제로 낸 값의 절반을 돌려받는다.
// 받을 열매는 서버가 상점 자료의 resale { 탈것 id: 열매 }로 알려 준다. 꾸민 모양과 산 부품은 남는다
function vehBack(id) { return ((shopData && shopData.resale) || {})[id] || 0; }
async function askSellVeh(id, back) {
  const d = VEHICLES[id];
  await flushLook(); // 방금 바꾼 색이 저장되기 전에 팔리지 않게
  if (!d || !vehBack(id)) return;
  const got = vehBack(id);
  openSheet('탈것 되팔기', h('div', { class: 'talk pet-name pet-gift' },
    h('div', { class: 'pn-head' }, h('div', { class: 'fw-ic home big', 'aria-hidden': 'true' }, vehIcon(id)), h('p', {}, `${josa(d.name, '을', '를')} 진숲 자동차 회사에 되팔까요? 열매 ${got}개를 돌려받아요.`)),
    h('p', { class: 'note' }, '살 때 낸 열매의 절반이에요. 다시 타고 싶으면 제값을 내고 새로 사야 해요. 달았던 부품은 그대로 내 것이고, 같은 탈것을 다시 사면 꾸민 모양도 돌아와요.'),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => sellVehicle(id, back) }, `열매 ${got}개 받고 되팔기`),
      h('button', { class: 'btn btn-go', type: 'button', onclick: () => vehSellBack(back) }, '계속 탈래요'))), 'talk-sheet');
}
function vehSellBack(back) {
  if (back === 'garage' && ownedVehicles().length) openGarage(); else if (back === 'veh') openShop('veh'); else modal.close();
}
async function sellVehicle(id, back) {
  if (buying) return;
  buying = true;
  try {
    const r = await rpc('kids_vehicle_sell', { p_token: token(), p_item: id });
    if (ridingId() === id) village.setRide(0); // 타고 있던 탈것이면 내린다
    garage = null;
    shopData = r;
    setFruits(r.fruits);
    if (store.get('ride') === id) store.set('ride', '');
    drawRideBtn();
    sfx.fruit();
    toast(`${VEHICLES[id].icon} ${josa(VEHICLES[id].name, '을', '를')} 되팔고 열매 ${r.got}개를 받았어요.`, 3600);
    vehSellBack(back);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { buying = false; }
}
async function buyVehicle(id) {
  if (buying) return;
  buying = true;
  try {
    const r = await rpc('kids_shop_buy', { p_token: token(), p_item: id, p_n: 1 });
    shopData = r;
    setFruits(r.fruits);
    sfx.success();
    confetti();
    if (VEHICLES[id]) {
      const d = VEHICLES[id];
      toast(`${d.icon} ${josa(d.name, '을', '를')} 샀어요! 오른쪽 아래 '타기' 단추를 누르면 타고 다녀요. '꾸미기'에서 색도 바꿔요.`, 3600);
    } else toast(`${PARTS[id].icon} ${josa(PARTS[id].name, '을', '를')} 샀어요! '탈것 꾸미기'에서 내 탈것에 달아요.`, 3400);
    drawRideBtn();
    const body = document.querySelector('#modalBody .talk.shop');
    if (body) drawShop(body, r);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { buying = false; }
}

// ---------- 탈것 꾸미기 (색은 공짜, 부품은 산 것만 단다. 서버 kids_vehicle_look_set에 남긴다) ----------
let garage = null; // { id, look, saveT }
function openGarage(id) {
  const own = ownedVehicles();
  if (!own.length) { toast('탈것을 먼저 사요. 열매 상점의 탈것 칸에 있어요.', 2600); return; }
  const cur = own.find((x) => x.id === id) || own.find((x) => x.id === ridingId()) || lastRide() || own[0];
  garage = { id: cur.id, look: parseLook(cur.code) || defaultLook(cur.id) };
  const body = h('div', { class: 'talk garage' });
  openSheet('🎨 탈것 꾸미기', body, 'garage-sheet');
  drawGarage(body);
}
const DEFAULT_PART = { w: '⚫ 기본 바퀴', s: '⬜ 무늬 없음', d: '⬜ 없음', f: '🧡 주황 불꽃' };
function drawGarage(body) {
  if (!garage) return;
  const items = (shopData && shopData.items) || {};
  const own = ownedVehicles(), L = garage.look, d = VEHICLES[L.t];
  const picks = h('div', { class: 'pet-groups gar-veh', role: 'tablist', 'aria-label': '꾸밀 탈것' }, own.map((c) => h('button', {
    class: 'pet-group', type: 'button', role: 'tab', 'aria-selected': String(c.id === garage.id),
    onclick: () => { flushLook(); garage = { id: c.id, look: parseLook(c.code) || defaultLook(c.id) }; drawGarage(body); },
  }, `${VEHICLES[c.id].icon} ${VEHICLES[c.id].name}`)));
  const src = renderObj(() => { const g = makeVehicle(d.n, L); g.rotation.y = -0.7; return g; }, [0.35, 0.4, 1], 320);
  const b = lookBonus(L);
  const info = h('p', { class: 'gar-info' }, `경주 빠르기 ${d.rs}`, b > 0 ? ` → ${Math.round(d.rs * (1 + b) * 10) / 10} (부품 +${Math.round(b * 100)}%)` : '', ` · 마을 빠르기 ${d.speed}`);
  const colors = h('div', { class: 'gar-colors', role: 'group', 'aria-label': '색' }, VEH_COLORS.map(([c, name], i) => h('button', {
    class: 'gar-col', type: 'button', style: `--c:${c}`, 'aria-label': name, title: name, 'aria-pressed': String(L.c === i), onclick: () => setLook(body, { c: i }),
  })));
  const slots = SLOTS.map((k) => {
    const opts = SLOT_ITEMS[k].map((pid, i) => [pid, i]).filter(([pid]) => !pid || items[pid] > 0);
    const base = k === 'h' ? (d.n === 1 ? '🔔 따르릉' : '📢 빵빵') : DEFAULT_PART[k];
    const row = h('div', { class: 'gar-opts' }, opts.map(([pid, i]) => h('button', {
      class: 'gar-opt', type: 'button', 'aria-pressed': String(L[k] === i), onclick: () => setLook(body, { [k]: i }),
    }, pid ? `${PARTS[pid].icon} ${PARTS[pid].name}` : base, pid && PARTS[pid].bonus ? h('small', {}, ` +${Math.round(PARTS[pid].bonus * 100)}%`) : null)));
    const more = SLOT_ITEMS[k].some((pid) => pid && !(items[pid] > 0))
      ? h('button', { class: 'gar-more', type: 'button', onclick: () => goPartShop(k) }, '+ 열매 상점에서 더 사기') : null;
    return h('div', { class: 'gar-slot' }, h('b', {}, SLOT_NAME[k]), row, more);
  });
  body.replaceChildren(picks,
    h('div', { class: 'gar-stage' }, src ? h('img', { class: 'gar-prev', src, alt: `${d.name} 미리 보기` }) : h('div', { class: 'gar-prev' }, d.icon), info),
    h('div', { class: 'gar-slot' }, h('b', {}, '색 (공짜)'), colors),
    ...slots,
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => { flushLook(); modal.close(); rideOn(garage ? garage.id : d.id); } }, `${d.icon} 이 탈것 타기`),
      vehBack(garage.id) ? h('button', { class: 'btn btn-plain', type: 'button', onclick: () => askSellVeh(garage.id, 'garage') }, '되팔기') : null),
    h('p', { class: 'note' }, '바꾸면 바로 저장돼요. 친구 화면에도 이 모양으로 보이고, 레이싱 경주에서도 이 모양으로 달려요.'));
}
// 부품 사러 열매 상점으로 걸어간다 (상점에 들어가면 탈것 칸의 그 부품 칸이 열린다)
function goPartShop(k) {
  flushLook();
  vehTab = k; shopTab = 'veh';
  modal.close();
  if (homeUI && (homeUI.guest || village.atHome)) homeUI.exit().then(() => village.walkTo('shop')); else village.walkTo('shop');
}
function setLook(body, ch) {
  if (!garage) return;
  garage.look = { ...garage.look, ...ch };
  if (ch.h != null) playHorn(VEHICLES[garage.look.t].n, garage.look, false); else sfx.pop();
  // 바로 내 것에 넣고(타고 있으면 바로 바뀐다), 서버에는 조금 기다렸다가 한 번에
  const id = garage.id;
  shopData.looks = { ...(shopData.looks || {}), [id]: lookToSaved(garage.look) };
  if (ridingId() === id) village.setRide(VEHICLES[id].n, '', lookCode(garage.look));
  clearTimeout(garage.saveT);
  garage.saveT = setTimeout(() => flushLook(), 700);
  drawGarage(body);
}
async function flushLook() {
  if (!garage || !garage.saveT) return;
  clearTimeout(garage.saveT);
  garage.saveT = 0;
  const id = garage.id, look = lookToSaved(garage.look);
  try {
    const r = await rpc('kids_vehicle_look_set', { p_token: token(), p_item: id, p_look: look });
    if (r && r.looks && shopData) shopData.looks = r.looks;
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(e.code === 'BAD_LOOK' ? '탈것 모양을 저장하지 못했어요. 다시 골라 봐요.' : message(e), 3000); // BAD_LOOK은 집 모양에도 쓰는 이름이라 여기서 따로
  }
}
async function goLook() {
  modal.close();
  if (!homeUI) return;
  if (!village.atHome || homeUI.guest) await homeUI.enter();
  if (village.atHome && !homeUI.guest) homeUI.openLook();
}
async function buyHouseShop(s) {
  if (buying) return;
  buying = true;
  try {
    const r = await rpc('kids_shop_buy', { p_token: token(), p_item: houseItem(s), p_n: 1 });
    shopData = r;
    setFruits(r.fruits);
    sfx.success();
    toast(`${josa(HOUSE_STYLES[s].name, '을', '를')} 샀어요! 내 집 '집 꾸미기'의 '🏡 집 모양'에서 우리 집을 이 모양으로 바꿔요.`, 3600);
    if (homeUI) homeUI.onShopChanged(r.items);
    const body = document.querySelector('#modalBody .talk.shop');
    if (body) drawShop(body, r);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { buying = false; }
}
function drawShop(body, shop) {
  if (!shop) { body.replaceChildren(h('p', { class: 'note' }, '상점을 열지 못했어요. 잠시 뒤에 다시 와 주세요.')); return; }
  const items = shop.items || {};
  const f = state.features;
  const tabsDef = [['fw', '🎆 불꽃'], XMAS_ON && f.home && f.xmashome && ['xmas', '🎄 성탄'], f.pets && ['pet', '🐾 동물'], f.wardrobe && ['wear', '👗 꾸미기'], f.wardrobe && f.hair && ['hair', '💇 머리'],
    f.home && ['room', f.expand ? '🏠 집 안' : '🛏️ 방'], f.home && ['yard', '🌳 마당'], f.home && ['garden', '🥕 밭'], f.home && f.houses && ['house', '🏡 집 모양'],
    f.race && ['veh', '🚗 탈것'], f.ropes && ['rope', '🪢 줄넘기'],
    f.sell && shop.sell && ['sell', '🧺 팔기'], f.gift && ['gift', '🎁 선물']].filter(Boolean);
  if (!tabsDef.some(([k]) => k === shopTab)) shopTab = 'fw';
  const tabs = tabsDef.length > 1 ? h('div', { class: 'shop-tabs', role: 'tablist' }, tabsDef.map(([k, label]) => h('button', {
    class: 'shop-tab', role: 'tab', type: 'button', 'aria-selected': String(shopTab === k), onclick: () => { shopTab = k; drawShop(body, shop); },
  }, label))) : null;
  let rows;
  if (shopTab === 'fw') rows = FW_IDS.filter((id) => id !== 'fw_volley' || f.volley).map((id) => fwRow(id, items[id] || 0, { buy: true, launch: true, shop })); // 10연발은 서버에 있을 때만
  else if (shopTab === 'pet') rows = petShopRows(shop, items, body);
  else if (shopTab === 'wear') rows = [...(f.story ? storyRows(shop) : []), ...WARDROBE_IDS.filter((id) => WARDROBE[id].slot !== 'hair' && !WARDROBE[id].set).map((id) => wearRow(id, shop))];
  else if (shopTab === 'hair') rows = WARDROBE_IDS.filter((id) => WARDROBE[id].slot === 'hair').map((id) => wearRow(id, shop));
  else if (shopTab === 'sell') rows = sellRows(shop);
  else if (shopTab === 'gift') rows = giftRows(shop);
  else if (shopTab === 'room') rows = homeShopRows(shop, items, body);
  else if (shopTab === 'house') rows = houseShopRows(shop, items);
  else if (shopTab === 'rope') rows = ROPE_IDS.map((id) => ropeRow(id, shop, 'shop'));
  else if (shopTab === 'veh') rows = vehShopRows(shop, body);
  else if (shopTab === 'xmas') rows = xmasShopRows(shop, items);
  else rows = HOME_IDS.filter((id) => (HOME_ITEMS[id].shop || HOME_ITEMS[id].zone) === shopTab && !HOME_ITEMS[id].xmas && !HOME_ITEMS[id].market && (f.pethouse || !HOME_ITEMS[id].pethouse) && (!HOME_ITEMS[id].shop || (shop.prices && shop.prices[id])))
    .map((id) => homeRow(id, items[id] || 0, shop)); // 상자 텃밭(shop: 'garden')은 서버가 팔 때만 밭 칸 맨 앞에
  // 할인 이벤트(서버 kids__sale_event, 2026-12-10 크리스마스)가 걸려 있으면 이벤트 이름과 끝나는 때를 보인다
  const ev = shop.sale_event && shop.sale_event.pct >= shop.sale ? shop.sale_event : null;
  const sale = shop.sale > 0 && !['sell', 'gift'].includes(shopTab) ? h('p', { class: 'shop-sale' + (ev ? ' event' : '') }, ev
    ? `🎄 ${ev.name ? `${ev.name} 이벤트` : '할인 이벤트'}! ${seoulWhen(ev.to)}까지 모든 물건을 ${shop.sale}% 할인해요!`
    : `🎉 지금 선생님이 모든 물건을 ${shop.sale}% 할인해 주고 있어요!`) : null;
  body.replaceChildren(...[
    h('p', { class: 'shop-fruit' }, `내 열매 🍎 ${shop.fruits}개`),
    tabs, sale,
    h('div', { class: 'shop-list' }, rows),
    h('p', { class: 'note' }, `${['sell', 'gift'].includes(shopTab) ? '' : TD_ON ? '열매는 통독 이야기, 묵상, 암송 연습을 하면 모여요. ' : '열매는 암송 연습, 묵상, 필사를 하면 모여요. '}${shopTab === 'pet' && f.pets3 ? PET_NOTE3(f.petsall) : shopTab === 'room' && f.expand ? SHOP_NOTE.room2 + (f.bath ? ' 변기, 세면대, 욕조 같은 화장실 물건은 화장실에만 놓아요.' : '') : shopTab === 'veh' && ['w', 's', 'd', 'f', 'h'].includes(vehTab) ? SHOP_NOTE.vpart : SHOP_NOTE[shopTab]}`)].filter(Boolean));
}
function redrawShop(r) {
  if (r) shopData = r;
  const body = document.querySelector('#modalBody .talk.shop');
  if (body && shopData) drawShop(body, shopData);
}

// ---------- 줄넘기 줄: 상점에서 사고, 상점이나 줄넘기 화면에서 고른다 (서버 kids_jr_rope) ----------
const myRope = () => (state.features.ropes && state.me && isRope(state.me.rope) ? state.me.rope : 'basic');
const ownsRope = (id, shop) => id === 'basic' || ((shop && shop.items) || {})[id] > 0;
let ropePicked = null; // 줄넘기 화면에서 연 고르기 창: 고르면 줄넘기 화면의 줄을 바로 바꾼다
function ropeIcon(id) {
  const ic = h('div', { class: 'fw-ic rope', 'aria-hidden': 'true' });
  ic.innerHTML = ropeSvg(id);
  return ic;
}
// where: 'shop' 상점 칸, 'pick' 줄넘기 화면의 고르기 창
function ropeRow(id, shop, where) {
  const R = ROPES[id], mine = ownsRope(id, shop), using = myRope() === id;
  const acts = h('div', { class: 'acts' });
  if (!mine) acts.append(buyBtn(id, shop, '사기', () => buyRope(id, where)));
  else if (using) acts.append(h('span', { class: 'build-done' }, '쓰고 있어요 ✓'));
  else acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => chooseRope(id, where) }, '이 줄로 하기'));
  return h('div', { class: 'shop-item' + (using ? ' with-me' : '') }, ropeIcon(id),
    h('div', {}, h('b', {}, R.name), h('p', {}, R.desc), h('p', {}, id === 'basic' ? '누구나 가진 줄이에요' : mine ? '내 것이에요' : '')), acts);
}
async function openRopes(onPick) {
  ropePicked = onPick || null;
  const body = h('div', { class: 'talk shop rope-pick' }, h('p', { class: 'fb-empty' }, '줄넘기를 꺼내는 중…'));
  openSheet('줄 고르기', body, 'shop-sheet');
  const shop = await loadShop();
  if (!modal.isOpen || !body.isConnected) return;
  drawRopes(body, shop);
}
function drawRopes(body, shop) {
  if (!shop) { body.replaceChildren(h('p', { class: 'note' }, '줄넘기를 꺼내지 못했어요. 잠시 뒤에 다시 해 주세요.')); return; }
  body.replaceChildren(
    h('p', { class: 'shop-fruit' }, `내 열매 🍎 ${shop.fruits}개`),
    h('div', { class: 'shop-list' }, ROPE_IDS.map((id) => ropeRow(id, shop, 'pick'))),
    h('p', { class: 'note' }, '산 줄은 계속 내 것이라 언제든 바꿔 쓸 수 있어요. 친구 화면에도 내가 고른 줄로 보여요.'));
}
let ropeBusy = false;
async function chooseRope(id, where, quiet = false) {
  if (ropeBusy || !state.me) return;
  ropeBusy = true;
  try {
    const r = await rpc('kids_jr_rope', { p_token: token(), p_rope: id });
    state.me.rope = isRope(r.rope) ? r.rope : 'basic';
    if (!quiet) sfx.tick();
    if (where === 'pick') {
      const cb = ropePicked;
      ropePicked = null;
      modal.close();
      if (cb) cb(state.me.rope);
    } else {
      redrawShop();
      if (!quiet) toast(`${ROPES[state.me.rope].name}로 바꿨어요! 줄넘기를 하면 이 줄로 뛰어요.`, 2800);
    }
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { ropeBusy = false; }
}
async function buyRope(id, where) {
  if (buying) return;
  buying = true;
  let r;
  try { r = await rpc('kids_shop_buy', { p_token: token(), p_item: id, p_n: 1 }); } catch (e) {
    buying = false;
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
    return;
  }
  buying = false;
  shopData = r;
  setFruits(r.fruits);
  sfx.success();
  toast(`${ROPES[id].name}를 샀어요! 이 줄로 바꿨어요.`, 2800);
  await chooseRope(id, where, true); // 산 줄로 바로 바꾼다 (줄넘기 화면에서 샀으면 창을 닫고 그 줄로)
}

// ---------- 꾸미기 물건 (모자, 안경, 날개, 특별한 옷) ----------
const WEAR_VERB = { hat: '쓰기', face: '쓰기', back: '메기', outfit: '입기', hair: '이 머리로 하기' };
// 성경 이야기 옷 (2026-12-24): 한 벌씩 묶어 보인다. 정해진 구절의 도장을 받으면 살 수 있다 (서버 kids__verse_locks)
function storyRows(shop) {
  const items = shop.items || {}, locks = shop.locks || {}, me = normalizeAvatar(state.me && state.me.avatar);
  const out = [h('p', { class: 'pet-group-note' }, '📖 성경 이야기 옷 · 말씀을 암송해서 도장을 받으면 살 수 있어요')];
  for (const S of STORY_SETS) {
    const look = { ...me }, own = S.items.filter((id) => items[id] > 0), locked = S.items.some((id) => locks[id]);
    for (const id of S.items) look[WARDROBE[id].slot] = WARDROBE[id].v;
    const pic = h('div', { class: 'story-pic', 'aria-hidden': 'true' });
    for (const view of ['body', 'back']) { const src = avatarThumb(look, view); if (src) pic.append(h('img', { src, alt: '' })); }
    const wearing = S.items.every((id) => me[WARDROBE[id].slot] === WARDROBE[id].v);
    const act = locked ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); goPlace('memory'); } }, '📖 암송하러 가기')
      : own.length === S.items.length && !wearing ? h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => wearSet(S) }, '한 벌 모두 입기') : null;
    out.push(h('div', { class: 'story-set' + (locked ? ' locked' : '') }, pic,
      h('div', { class: 'story-txt' }, h('b', {}, S.name), h('p', {}, S.who),
        h('p', { class: 'story-lock' }, locked ? `🔒 ${S.ref} 도장을 받으면 열려요` : `✅ ${S.ref} 도장으로 열었어요 · ${own.length}/${S.items.length}가지`), act)),
      ...S.items.map((id) => wearRow(id, shop, locks[id])));
  }
  out.push(h('p', { class: 'pet-group-note' }, '옷 모양은 성경에 자세히 나오지 않아서 상상해서 만들었어요. 한 가지씩 다른 옷과 섞어 입어도 돼요.'), h('p', { class: 'pet-group-note' }, '👗 다른 꾸미기'));
  return out;
}
async function wearSet(S) {
  if (wearBusy || !state.me) return;
  wearBusy = true;
  try {
    const av = normalizeAvatar({ ...state.me.avatar, work: 0 });
    for (const id of S.items) av[WARDROBE[id].slot] = WARDROBE[id].v;
    await saveLook(av);
    village.celebrate();
    toast(`${josa(S.name, '을', '를')} 모두 입었어요! 정말 멋져요.`, 3000);
    redrawShop();
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { wearBusy = false; }
}
// 모습을 저장하고 내 주민과 친구들 화면에 바꾼다
async function saveLook(av) {
  const pet = state.me.pet, pets = state.me.pets;
  state.me = await rpc('kids_save_avatar', { p_token: token(), p_avatar: av, p_village_name: state.me.village_name });
  if (state.me && !('pet' in state.me)) { state.me.pet = pet; state.me.pets = pets; } else takeMyPets(state.me);
  village.setPlayer(state.me.avatar);
  village.setHome(state.me.village_name, normalizeAvatar(state.me.avatar));
  if (net) net.send('av', {});
  updateHud();
}
function wearRow(id, shop, lock = null) {
  const it = WARDROBE[id];
  const owned = (shop.items || {})[id] > 0;
  const me = normalizeAvatar(state.me && state.me.avatar);
  const wearing = me[it.slot] === it.v;
  const ic = h('div', { class: 'fw-ic home wear', 'aria-hidden': 'true' });
  const look = it.slot === 'hair' ? { ...me, hair: it.v, hat: 'none' } : { ...me, [it.slot]: it.v }; // 머리 모양은 모자를 벗고 보여 준다
  const src = avatarThumb(look, it.slot === 'back' ? 'back' : it.slot === 'outfit' ? 'body' : it.slot === 'hair' ? 'hair' : 'head');
  if (src) ic.append(h('img', { src, alt: '' }));
  const acts = h('div', { class: 'acts' });
  if (!owned && lock) acts.append(h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => toast(`${lock} 말씀을 암송해서 도장을 받으면 살 수 있어요.`, 3000) }, `🔒 열매 ${priceOf(id, shop)}개`));
  else if (!owned) acts.append(buyBtn(id, shop, '사기', () => buyWear(id)));
  else if (!wearing) acts.append(h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => wearNow(id, true) }, WEAR_VERB[it.slot]));
  else if (it.slot === 'outfit') acts.append(h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { modal.close(); openMaker(false); } }, '옷장에서 갈아입기'));
  else if (it.slot === 'hair') acts.append(h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { modal.close(); openMaker(false, 'hair'); } }, '옷장에서 머리 바꾸기'));
  else acts.append(h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => wearNow(id, false) }, '벗기'));
  return h('div', { class: 'shop-item' + (wearing ? ' with-me' : '') }, ic,
    h('div', {}, h('b', {}, it.name), h('p', {}, it.desc), h('p', {}, owned ? (wearing ? '지금 하고 있어요' : '내 옷장에 있어요') : '')), acts);
}
async function buyWear(id) {
  if (buying) return;
  buying = true;
  try {
    const r = await rpc('kids_shop_buy', { p_token: token(), p_item: id, p_n: 1 });
    setFruits(r.fruits);
    sfx.success();
    buying = false;
    redrawShop(r);
    await wearNow(id, true, true);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { buying = false; }
}
// 산 꾸미기 물건을 바로 하기 / 벗기 (모습을 저장하고 친구들에게 알린다)
let wearBusy = false;
async function wearNow(id, on, fresh = false) {
  if (wearBusy || !state.me) return;
  wearBusy = true;
  const it = WARDROBE[id];
  try {
    const av = { ...normalizeAvatar({ ...state.me.avatar, work: 0 }), [it.slot]: on ? it.v : WEAR_OFF[it.slot] }; // 새로 고른 꾸미기가 보이게 작업복은 벗는다
    await saveLook(av);
    const hatNote = on && it.slot === 'hair' && COVER_HATS.has(av.hat) ? ' 지금 쓴 모자가 머리를 덮어요. 옷장에서 모자를 벗으면 더 잘 보여요.' : '';
    if (on) { village.celebrate(); toast((fresh ? `${josa(it.name, '을', '를')} 샀어요! 정말 잘 어울려요.` : `${josa(it.name, '으로', '로')} 바꿨어요! 정말 잘 어울려요.`) + hatNote, 3200); }
    else toast(`${josa(it.name, '을', '를')} 벗었어요. 옷장에 잘 넣어 둘게요.`, 2400);
    redrawShop();
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { wearBusy = false; }
}

// ---------- 팔기: 잡은 물고기와 곤충 ----------
function sellRows(shop) {
  const sell = shop.sell || {};
  const cap = sell.cap || 0, today = sell.today || 0, left = Math.max(0, cap - today);
  const head = h('div', { class: 'sell-head' },
    cap > 0 ? h('b', {}, `오늘 팔아서 받은 열매 ${today} / ${cap}개`) : h('b', {}, '지금은 팔기를 쉬고 있어요.'),
    h('p', {}, cap > 0 ? (left ? `흔한 물고기, 곤충, 보물은 10개를 모으면 열매 1개, 거둔 채소와 꽃은 오늘 시세대로예요. 오늘은 열매 ${left}개 더 받을 수 있어요.` : '오늘은 다 팔았어요. 내일 또 팔아요!') : '선생님이 다시 열어 주면 팔 수 있어요.'));
  const out = [head];
  // size마리를 모으면 열매 1개
  const row = (kind, id, name, count, size, icon, u = '마리') => {
    const can = Math.min(Math.floor(count / size), left);
    const acts = h('div', { class: 'acts' },
      h('button', { class: 'btn btn-go btn-small', type: 'button', disabled: count < size || left < 1, onclick: () => sellNow(kind, id, 1, size) }, `${size}${u} 팔기 (열매 1개)`),
      can > 1 ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => sellNow(kind, id, can, size) }, `${can * size}${u} 팔기 (열매 ${can}개)`) : null);
    const need = count < size ? ` · 열매 1개까지 ${size - count}${u} 더 모아요` : '';
    return h('div', { class: 'shop-item sell' }, icon, h('div', {}, h('b', {}, name), h('p', {}, `가방에 ${count}${u} · ${size}${u}에 열매 1개${need}`)), acts);
  };
  const bundle = sell.bundle || {};
  const fishes = FISH.filter((f) => (sell.fish || {})[f.id] > 0 && (bundle.fish || {})[f.id]);
  const bugs = BUGS.filter((b) => (sell.bugs || {})[b.id] > 0 && (bundle.bug || {})[b.id]);
  for (const f of fishes) {
    const ic = h('div', { class: 'fw-ic fish', 'aria-hidden': 'true' }, fishCanvas(f, 60, 40));
    out.push(row('fish', f.id, f.name, sell.fish[f.id], bundle.fish[f.id], ic));
  }
  for (const b of bugs) {
    const ic = h('div', { class: 'fw-ic bug', 'aria-hidden': 'true' });
    ic.innerHTML = bugIcon(b.id, true);
    out.push(row('bug', b.id, b.name, sell.bugs[b.id], bundle.bug[b.id], ic));
  }
  const trs = TREASURES.filter((t) => (sell.treasures || {})[t.id] > 0 && (bundle.treasure || {})[t.id]);
  for (const t of trs) {
    const ic = h('div', { class: 'fw-ic bug', 'aria-hidden': 'true' });
    ic.innerHTML = treasureIcon(t.id, 44);
    out.push(row('treasure', t.id, t.name, sell.treasures[t.id], bundle.treasure[t.id], ic, '개'));
  }
  const crops = CROP_IDS.filter((id) => (sell.crops || {})[id] > 0 && (bundle.crop || {})[id]);
  if (crops.length && sell.market) out.push(h('p', { class: 'note' }, "거둔 채소와 꽃은 오늘 시세대로 팔아요. 그날 마을에서 많이 팔린 것은 값이 내려가요(↓). 무역 항구의 배 주문에 보내면 처음 값을 받아요."));
  for (const id of crops) {
    const hv = HARVEST[id], mk = (sell.market || {})[id];
    const ic = h('div', { class: 'fw-ic crop', 'aria-hidden': 'true' }, cropIcon(id, 'crop-thumb'));
    out.push(row('crop', id, mk && mk.now > mk.base ? `${hv.name} ↓` : hv.name, sell.crops[id], bundle.crop[id], ic, hv.unit));
  }
  if (!fishes.length && !bugs.length && !trs.length && !crops.length) out.push(h('p', { class: 'fb-empty' }, '팔 물고기나 곤충, 보물이 없어요. 반짝 연못과 바다에서 낚시하고, 반짝이는 곤충을 잡고, 모래밭에서 보물을 캐 와요!'));
  // 애완동물은 팔기 칸에 두지 않는다 (2026-12-22). 가방과 동물 칸의 '입양 보내기'에서 다른 마을 새 식구에게 보낸다
  return out;
}
let selling = false;
// k: 받을 열매 수(묶음 수), size: 묶음 하나의 마릿수
async function sellNow(kind, id, k, size) {
  if (selling) return;
  selling = true;
  try {
    // 작물과 꽃은 본 시세(size)대로만 판다 (그사이 바뀌면 서버가 PRICE_CHANGED로 멈춘다)
    const r = kind === 'crop' ? await rpc('kids_market_sell', { p_token: token(), p_item: id, p_bundles: k, p_size: size })
      : await rpc('kids_sell_bundle', { p_token: token(), p_kind: kind, p_item: id, p_bundles: k });
    setFruits(r.fruits);
    sfx.success();
    const name = kind === 'fish' ? (fishById(id) || {}).name : kind === 'bug' ? (bugById(id) || {}).name : kind === 'crop' ? (HARVEST[id] || {}).name : (treasureById(id) || {}).name;
    const unit = kind === 'treasure' ? '개' : kind === 'crop' ? (HARVEST[id] || {}).unit : '마리';
    if (kind === 'crop' && r.sell) setCrops(r.sell.crops);
    toast(`${name} ${k * size}${unit}를 팔고 열매 ${k}개를 받았어요!`, 2600);
    redrawShop(r);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
    if (e.code === 'PRICE_CHANGED') loadShop().then((r) => { if (r) redrawShop(r); }).catch(() => {});
  } finally { selling = false; }
}

// ---------- 선물: 친구에게 열매 주기 ----------
function giftRows(shop) {
  const left = Number.isFinite(shop.gift_left) ? shop.gift_left : GIFT.day;
  const me = state.me && state.me.id;
  const people = [...state.people.values()].filter((p) => p.id !== me && p.name)
    .sort((a, b) => (online.has(b.id) - online.has(a.id)) || a.name.localeCompare(b.name, 'ko'));
  const out = [h('div', { class: 'sell-head' }, h('b', {}, `오늘 더 보낼 수 있는 열매 ${left}개`),
    h('p', {}, left ? '선물할 친구를 골라요. 지금 마을에 있는 친구가 먼저 나와요.' : '오늘은 선물을 다 보냈어요. 내일 또 보내요!'),
    state.features.pets3 ? h('p', {}, "애완동물은 '🐾 동물' 칸이나 가방에서 '선물하기'를 눌러 보내요.") : null)];
  if (!people.length) out.push(h('p', { class: 'fb-empty' }, '아직 마을 친구가 없어요.'));
  const grid = h('div', { class: 'gift-people' }, people.map((p) => {
    const cv = h('canvas', { width: 80, height: 80, class: 'fl-face', 'aria-hidden': 'true' });
    drawFaceIcon(cv, normalizeAvatar(p.avatar));
    return h('button', { class: 'gift-person', type: 'button', disabled: !left || !shop.fruits, onclick: () => openGift(p.id) },
      cv, h('b', {}, p.name, tBadge(p)), online.has(p.id) ? h('small', {}, '지금 마을에 있어요') : null);
  }));
  if (people.length) out.push(grid);
  return out;
}
// 선물 고르기 창: 몇 개, 한마디
function openGift(id) {
  const p = state.people.get(id);
  if (!p || !state.features.gift) return;
  const shop = shopData || {};
  const left = Math.min(Number.isFinite(shop.gift_left) ? shop.gift_left : GIFT.day, state.me ? state.me.fruits : 0);
  let n = Math.min(1, left), msg = 'thanks';
  const face = h('canvas', { width: 96, height: 96, class: 'fl-face big', 'aria-hidden': 'true' });
  drawFaceIcon(face, normalizeAvatar(p.avatar));
  const nums = h('div', { class: 'gift-nums', role: 'group', 'aria-label': '몇 개 보낼까요' });
  const msgs = h('div', { class: 'gift-msgs', role: 'group', 'aria-label': '함께 보낼 말' });
  const sum = h('p', { class: 'gift-sum' });
  const send = h('button', { class: 'btn btn-go', type: 'button', onclick: () => sendGift(id, n, msg) });
  const draw = () => {
    nums.replaceChildren(...GIFT.choices.map((k) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(n === k), disabled: k > left,
      onclick: () => { n = k; draw(); } }, `🍎 ${k}`)));
    msgs.replaceChildren(...Object.entries(GIFT_MSGS).map(([k, t]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(msg === k),
      onclick: () => { msg = k; draw(); } }, t)));
    sum.textContent = `${p.name}에게 열매 ${n}개와 "${GIFT_MSGS[msg]}"를 보내요. (내 열매 ${state.me ? state.me.fruits : 0}개)`;
    send.textContent = `🎁 열매 ${n}개 선물하기`;
    send.disabled = n < 1;
  };
  draw();
  openSheet('열매 선물하기', h('div', { class: 'talk gift' },
    h('div', { class: 'gift-to' }, face, h('div', {}, h('b', {}, p.name, tBadge(p)), h('p', { class: 'note' }, left ? `오늘은 열매 ${left}개까지 보낼 수 있어요.` : '오늘은 더 보낼 수 없어요.'))),
    h('h4', {}, '몇 개 보낼까요?'), nums, h('h4', {}, '함께 보낼 말'), msgs, sum,
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '다음에'), send)), 'talk-sheet');
}
let gifting = false;
async function sendGift(id, n, msg) {
  if (gifting) return;
  gifting = true;
  try {
    const r = await rpc('kids_gift_send', { p_token: token(), p_to: id, p_n: n, p_msg: msg });
    setFruits(r.fruits);
    if (shopData) { shopData.fruits = r.fruits; shopData.gift_left = r.gift_left; }
    if (net) net.send('gift', { to: id, n, m: msg });
    sfx.success();
    confetti();
    village.celebrate();
    const p = state.people.get(id) || { name: '친구' };
    modal.close();
    toast(`${p.name}에게 열매 ${n}개를 선물했어요! "${GIFT_MSGS[msg]}"`, 3200);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { gifting = false; }
}
// 받은 선물: 서버에서 아직 못 본 선물을 가져와 알린다 (친구가 보냈다는 신호를 받았을 때와 마을에 들어올 때)
let giftChecking = false;
async function checkGifts(live = false) {
  if (!state.features.gift || giftChecking || !state.me) return;
  giftChecking = true;
  try {
    const r = await rpc('kids_gift_inbox', { p_token: token() });
    if (Number.isFinite(r.fruits)) setFruits(r.fruits);
    const pets = (r.gifts || []).filter((g) => g.item && PET_ITEMS[g.item]);
    if (pets.length) {
      // 받은 동물은 서버에서 바로 나를 따라다니게 되어 있다 (세 마리보다 적을 때). 이름과 목록을 새로 받는다
      const shop = await loadShop();
      if (shop) { takeMyPets(state.me, shop); showMyPets(); if (net) net.send('av', {}); redrawPetViews(); }
    }
    // 친구가 손수 만든 직업 작품 (2026-12-25)
    for (const g of r.crafts || []) {
      const nm = (HOME_ITEMS[g.item] || {}).name;
      if (!nm) continue;
      const text = `🎁 ${josa(g.name, '이가', '가')} 손수 만든 ${josa(nm, '을', '를')} 선물했어요! "${GIFT_MSG_TEXT[g.msg] || ''}" 집 꾸미기에서 꺼내 놓을 수 있어요.`;
      if (live) { sfx.success(); confetti(); toast(text, 5000); logLine(g.name, `🎁 ${nm} 선물`, false); } else notice_(text, 5600);
    }
    for (const g of r.gifts || []) {
      let text, line;
      if (g.msg === 'xmas') { xmasGift(g); continue; }
      if (g.item === 'bread') {
        text = `🎁 ${josa(g.name, '이가', '가')} 빵 ${g.n}개를 나눠 주었어요! "${GIFT_MSG_TEXT[g.msg] || ''}" 배가 고플 때 먹어요.`;
        line = `🍞 빵 ${g.n}개 선물`;
        if (food) food.load();
      } else if (g.item && PET_ITEMS[g.item]) {
        const kind = PET_ITEMS[g.item].name, nm = petName(g.item);
        const call = nm ? `${kind} ${nm}` : kind;
        const follow = myPets().includes(g.item);
        text = `🎁 ${josa(g.name, '이가', '가')} ${josa(call, '을', '를')} 선물했어요! "${GIFT_MSG_TEXT[g.msg] || ''}" ${follow ? '지금 나를 따라다녀요.' : "가방의 '우리 집 친구'에서 데리고 다닐 수 있어요."}`;
        line = `🎁 ${kind} 선물`;
      } else {
        text = `🎁 ${josa(g.name, '이가', '가')} 열매 ${g.n}개를 선물했어요! "${GIFT_MSG_TEXT[g.msg] || ''}"`;
        line = `🎁 열매 ${g.n}개 선물`;
      }
      if (live) { sfx.success(); confetti(); toast(text, 4600); logLine(g.name, line, false); }
      else notice_(text, 5200);
    }
  } catch (e) { if (e.code === 'SESSION') sessionLost(); } finally { giftChecking = false; }
}
// 크리스마스 선물 (서버가 정한 때에 모든 아이에게 보낸다, sql/2026-12-10-xmas-gift-sale.sql): 작은 알림 대신 큰 창으로 알린다.
// 다른 창을 보고 있으면 가리지 않고 알림 글로만 알린다. 할인 이벤트가 걸려 있으면 끝나는 때도 함께 보인다
function xmasGift(g) {
  sfx.success();
  confetti();
  village.celebrate();
  const text = `🎄 메리 크리스마스! ${josa(g.name, '이', '가')} 크리스마스 선물로 열매 ${g.n}개를 보냈어요.`;
  setTimeout(async () => {
    if (!state.me) return;
    if (modal.isOpen) { notice_(text, 6000); return; }
    const shop = state.features.shop ? await loadShop() : null;
    if (modal.isOpen) { notice_(text, 6000); return; }
    const ev = shop && shop.sale_event;
    openSheet('🎄 메리 크리스마스!', h('div', { class: 'talk xmas-gift' },
      h('p', { class: 'xg-big' }, `🎁 열매 ${g.n}개`),
      h('p', {}, `${josa(g.name, '이', '가')} 크리스마스 선물로 열매 ${g.n}개를 보냈어요. 예수님이 우리에게 오신 날을 함께 기뻐해요!`),
      h('blockquote', { class: 'xg-verse' }, h('p', {}, '오늘날 다윗의 동네에 너희를 위하여 구주가 나셨으니 곧 그리스도 주시니라'), h('cite', {}, '누가복음 2:11')),
      ev ? h('p', { class: 'shop-sale event' }, `${seoulWhen(ev.to)}까지 열매 상점 물건이 모두 ${ev.pct}% 할인이에요!`) : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '고마워요!'),
        state.features.shop ? h('button', { class: 'btn', type: 'button', onclick: () => { modal.close(); openShop(); } }, '🛍️ 열매 상점 가기') : null)), 'talk-sheet');
  }, 1800);
}
function homeIcon(id) {
  const ic = h('div', { class: 'fw-ic home', 'aria-hidden': 'true' });
  const src = itemThumb(id);
  if (src) ic.append(h('img', { src, alt: '' }));
  return ic;
}
function homeRow(id, count, shop) {
  const it = HOME_ITEMS[id];
  const full = it.bed && count >= BED_MAX; // 상자 텃밭은 여섯 개까지
  return h('div', { class: 'shop-item' + (it.bed ? ' gbed' : '') }, homeIcon(id),
    h('div', {}, h('b', {}, it.name), h('p', {}, it.desc),
      it.bed ? h('p', {}, `마당 어디에나 놓고 '집 꾸미기'의 밭 칸에서 심어요. ${BED_MAX}개까지 가질 수 있어요.`) : null,
      h('p', {}, count ? `가진 것 ${count}개${it.bed ? ` / ${BED_MAX}` : ''}` : '')),
    h('div', { class: 'acts' }, full ? h('span', { class: 'build-done' }, '다 샀어요') : buyBtn(id, shop, '사기', () => buyHome(id))));
}
async function buyHome(id) {
  if (buying) return;
  buying = true;
  try {
    const r = await rpc('kids_shop_buy', { p_token: token(), p_item: id, p_n: 1 });
    shopData = r;
    setFruits(r.fruits);
    sfx.success();
    const it = HOME_ITEMS[id];
    const where = it.zone === 'kitchen' ? ' 주방에만 놓을 수 있어요.' : it.zone === 'bath' ? ' 화장실에만 놓을 수 있어요.' : it.bed ? ' 마당에 놓고 밭 칸에서 씨앗을 심어요.' : '';
    toast(village.atHome ? `${josa(it.name, '을', '를')} 샀어요! '집 꾸미기'에서 놓아 봐요.${where}` : `${josa(it.name, '을', '를')} 샀어요! 내 집에 들어가서 '집 꾸미기'를 누르면 놓을 수 있어요.${where}`, 3200);
    if (homeUI) homeUI.onShopChanged(r.items);
    const body = document.querySelector('#modalBody .talk.shop');
    if (body) drawShop(body, r);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { buying = false; }
}
let buying = false;
async function buyFirework(id) {
  if (buying) return;
  buying = true;
  try {
    const r = await rpc('kids_shop_buy', { p_token: token(), p_item: id, p_n: 1 });
    shopData = r;
    setFruits(r.fruits);
    sfx.success();
    toast(`${josa(FIREWORKS[id].name, '을', '를')} 샀어요! 가방에서 언제든 터트릴 수 있어요.`, 2800);
    const body = document.querySelector('#modalBody .talk.shop');
    if (body) drawShop(body, r);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { buying = false; }
}
let launching = false;
async function launchFirework(id) {
  if (launching || !village.player) return;
  launching = true;
  try {
    const r = await rpc('kids_item_use', { p_token: token(), p_item: id });
    if (shopData && shopData.items) shopData.items[id] = r.left;
    // 보는 쪽으로 조금 앞에서 쏘아 올리고, 잠깐 하늘을 올려다본다
    const a = village.aheadOf(4);
    const x = +a.x.toFixed(2), z = +a.z.toFixed(2);
    village.fireworks.launch(id, x, z);
    village.lookUp(id === 'fw_volley' ? 9.5 : 4.8); // 10연발은 다 터질 때까지 올려다본다
    village.celebrate();
    if (net) {
      const at = village.atHome ? village.playerPos() : { x, z }; // 내 집에서 쏘면 친구들에게는 마을 내 집 위에서 터진다
      net.send('fw', { k: id, x: +(at.x).toFixed(2), z: +(at.z - (village.atHome ? 2 : 0)).toFixed(2) });
    }
    toast(`${FIREWORKS[id].name}! 하늘을 봐요${r.left ? ` (가방에 ${r.left}개 남았어요)` : ''}`, 2600);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 2600);
  } finally { setTimeout(() => { launching = false; }, 600); }
}

// ---------- 마을 식탁: 누가 먹었는지 보고, 친구 요리를 먹는다 ----------
function openDish(d) {
  const eaters = Array.isArray(d.eaters) ? d.eaters : [];
  const canEat = !!state.features.eat && !d.me && !d.ate;
  const body = h('div', { class: 'talk dish-eat' },
    h('p', { class: 'result-big' }, d.name || '요리'),
    h('p', {}, d.me ? '내가 만든 요리예요.' : `${d.cook || '친구'}${hasB(d.cook) ? '이가' : '가'} 만든 요리예요.`),
    state.features.eat ? h('div', { class: 'eaters' }, eaters.length
      ? [h('b', {}, `냠냠 먹은 친구 ${d.eaten || eaters.length}명`), h('p', {}, eaters.join(', ') + ((d.eaten || 0) > eaters.length ? ' …' : ''))]
      : h('p', {}, '아직 아무도 안 먹었어요.')) : null,
    d.ate ? h('p', { class: 'note' }, '나도 벌써 맛있게 먹었어요!') : null,
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '닫기'),
      canEat ? h('button', { class: 'btn btn-go', type: 'button', onclick: () => eatDish(d) }, '냠냠 먹기') : null));
  openSheet('마을 식탁', body, 'talk-sheet');
}
const hasB = (w) => { const c = String(w || '').slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
let eatingDish = false;
async function eatDish(d) {
  if (eatingDish) return;
  eatingDish = true;
  try {
    const r = await rpc('kids_dish_eat', { p_token: token(), p_dish: d.id });
    modal.close();
    village.eatDish(d);
    if (food && state.features.bakery) food.dishAte(r); // 친구 요리를 처음 먹으면 배가 찬다
    if (net) net.send('ate', { d: d.id });
    dishAt = 0;
    setTimeout(refreshDishes, 2600);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 2800);
  } finally { eatingDish = false; }
}

// ---------- 수확 바구니와 나눔 수레 ----------
// 밭에서 거둔 채소와 열매는 수확 바구니에 모인다. 나눔 수레에 올려 친구들과 나눠 먹거나 열매 상점에서 판다
function setCrops(c) { if (c && typeof c === 'object') state.crops = { ...c }; }
function cropCount() { return Object.values(state.crops || {}).reduce((a, n) => a + (n || 0), 0); }
function cropChip(id, n) {
  const hv = HARVEST[id];
  return h('span', { class: 'bag-chip crop' }, h('span', { 'aria-hidden': 'true' }, hv.icon), `${hv.name} ${n}${hv.unit}`);
}
async function openBasket() {
  const body = h('div', { class: 'talk basket' }, h('p', { class: 'fb-empty' }, '수확 바구니를 여는 중…'));
  openSheet('🧺 수확 바구니', body, 'talk-sheet');
  const shop = await loadShop();
  if (!modal.isOpen || !body.isConnected) return;
  if (shop && shop.sell) setCrops(shop.sell.crops);
  drawBasket(body);
}
function drawBasket(body) {
  const crops = state.crops || {};
  const have = CROP_IDS.filter((id) => crops[id] > 0);
  if (!have.length) {
    body.replaceChildren(h('p', { class: 'fb-empty' }, '수확 바구니가 비어 있어요.'),
      h('p', { class: 'note' }, '열매 상점에서 씨앗을 사서 내 집 밭에 심어 봐요. 며칠 지나 다 자라면 거둘 수 있어요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '알겠어요')));
    return;
  }
  const want = {};
  const market = (shopData && shopData.sell && shopData.sell.market) || {};
  const rows = have.map((id) => {
    const hv = HARVEST[id], mk = market[id], size = mk ? mk.now : hv.sell;
    const veg = VEG_IDS.includes(id); // 먹는 것만 나눔 수레에 올린다 (꽃은 팔거나 항구 주문에 보낸다)
    const max = Math.min(10, crops[id]);
    want[id] = Math.min(3, max);
    const num = h('b', { class: 'share-n' }, String(want[id]));
    const step = (d) => { want[id] = Math.max(1, Math.min(max, want[id] + d)); num.textContent = String(want[id]); };
    return h('div', { class: 'shop-item basket-row' },
      h('div', { class: 'fw-ic crop', 'aria-hidden': 'true' }, cropIcon(id, 'crop-thumb')),
      h('div', {}, h('b', {}, `${hv.name} ${crops[id]}${hv.unit}`), h('p', {}, `오늘 시세: ${size}${hv.unit}에 열매 1개${mk && mk.now > mk.base ? ` (처음 ${mk.base}${hv.unit}) ↓` : ''}`)),
      veg ? h('div', { class: 'acts' },
        h('div', { class: 'stepper' },
          h('button', { class: 'btn btn-plain btn-small', type: 'button', 'aria-label': '하나 빼기', onclick: () => step(-1) }, '−'), num,
          h('button', { class: 'btn btn-plain btn-small', type: 'button', 'aria-label': '하나 더', onclick: () => step(1) }, '+')),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => shareCrop(id, want[id], body) }, '나눔 수레에 올리기')) : h('p', { class: 'note' }, HARVEST[id].kind === 'grain' ? '곡식은 팔거나 항구 주문에 보내요' : '꽃은 팔거나 항구 주문에 보내요'));
  });
  body.replaceChildren(
    h('p', {}, `밭에서 거둔 채소와 꽃${GRAIN_IDS.some((g) => crops[g] > 0) ? ', 들판에서 거둔 곡식' : ''}이에요. 채소는 마을 식탁 옆 나눔 수레에 올리면 친구들이 하나씩 먹을 수 있어요.`),
    h('div', { class: 'shop-list' }, rows),
    h('p', { class: 'note' }, `나눔 수레에는 한 번에 10개까지 올릴 수 있어요. 열매 상점의 팔기 칸에서 팔 수도 있고${state.features.trade ? ', 무역 항구에 온 배의 주문에 보낼 수도 있어요' : ''}.`),
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '닫기'),
      state.features.trade ? h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { modal.close(); goPlace('harbor'); } }, '⚓ 무역 항구로') : null,
      state.features.sell ? h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { shopTab = 'sell'; modal.close(); goPlace('shop'); } }, '🍎 열매 상점에서 팔기') : null));
}
let sharing = false;
async function shareCrop(id, n, body) {
  if (sharing) return;
  sharing = true;
  try {
    const r = await rpc('kids_crop_share', { p_token: token(), p_crop: id, p_n: n });
    setCrops(r.crops);
    sfx.success();
    village.celebrate();
    const hv = HARVEST[id];
    toast(`나눔 수레에 ${hv.name} ${n}${hv.unit}를 올렸어요! 친구들이 하나씩 먹을 수 있어요.`, 3400);
    if (net) net.send('share', { s: r.id, e: 0 });
    shareAt = 0;
    refreshShares();
    if (body && body.isConnected) drawBasket(body);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 3000);
  } finally { sharing = false; }
}
function openShare(d) {
  const hv = HARVEST[d.crop] || { name: '채소', unit: '개', icon: '🧺' };
  const eaters = Array.isArray(d.eaters) ? d.eaters : [];
  const left = Math.max(0, (d.n || 0) - (d.eaten || 0));
  const canEat = !d.me && !d.ate && left > 0;
  openSheet('나눔 수레', h('div', { class: 'talk dish-eat' },
    h('p', { class: 'result-big' }, `${hv.icon} ${hv.name}`),
    h('p', {}, d.me ? `내가 밭에서 거둬 나눈 ${josa(hv.name, '이에요', '예요')}.` : `${d.by || '친구'}${hasB(d.by) ? '이가' : '가'} 밭에서 길러 나눈 ${josa(hv.name, '이에요', '예요')}.`),
    h('p', {}, `${d.n}${hv.unit} 가운데 ${left}${hv.unit} 남았어요.`),
    h('div', { class: 'eaters' }, eaters.length
      ? [h('b', {}, `냠냠 먹은 친구 ${d.eaten || eaters.length}명`), h('p', {}, eaters.join(', ') + ((d.eaten || 0) > eaters.length ? ' …' : ''))]
      : h('p', {}, '아직 아무도 안 먹었어요.')),
    d.ate ? h('p', { class: 'note' }, '나도 벌써 하나 먹었어요! 다른 친구들 몫이에요.') : null,
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-plain', type: 'button', onclick: () => modal.close() }, '닫기'),
      canEat ? h('button', { class: 'btn btn-go', type: 'button', onclick: () => eatShare(d) }, '하나 먹기') : null)), 'talk-sheet');
}
let eatingShare = false;
async function eatShare(d) {
  if (eatingShare) return;
  eatingShare = true;
  try {
    await rpc('kids_share_eat', { p_token: token(), p_share: d.id });
    modal.close();
    village.eatShare(d);
    if (net) net.send('share', { s: d.id, e: 1 });
    shareAt = 0;
    setTimeout(refreshShares, 2600);
  } catch (e) {
    if (e.code === 'SESSION') { sessionLost(); return; }
    toast(message(e), 2800);
    shareAt = 0;
    refreshShares();
  } finally { eatingShare = false; }
}

// ---------- 마을 친구 NPC: 눌러서 다가가면 하이파이브, 가위바위보, 간식 나눠 먹기 ----------
let npcSnackFrom = null;
const RPS = [['scissors', '✌️', '가위'], ['rock', '✊', '바위'], ['paper', '🖐️', '보']];
function npcSnackKey(d) { return `kv.npcSnack.${(state.me && state.me.id) || 'me'}.${d.id}`; }
function todayStr() { const t = new Date(); return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`; }
function openVillager(i) {
  const d = VILLAGERS[i];
  const vg = village.villagers;
  if (!d || !vg) return;
  let after = null; // 창을 닫은 뒤 할 일
  hideHint();
  $('#sayPanel').hidden = true;
  village.setPaused(true);
  const body = h('div', { class: 'talk npc-talk' });
  modal.open('마을 친구', body, { cls: 'talk-sheet', onClose: () => {
    village.setPaused(false);
    vg.hold(i, 2.5); // 잠깐 더 마주 보다가 하던 일로 돌아간다
    if (after) { const f = after; after = null; f(); }
  } });
  const face = h('canvas', { width: 80, height: 80, class: 'fl-face', 'aria-hidden': 'true' });
  drawFaceIcon(face, normalizeAvatar(d.av));
  const head = h('div', { class: 'npc-head' }, face, h('div', {}, h('b', {}, d.name), h('p', {}, `마을 친구 · ${d.about}`)));
  const btn = (label, fn, cls = 'btn-soft') => h('button', { class: `btn ${cls}`, type: 'button', onclick: fn }, label);
  let snackDone = false;
  try { snackDone = localStorage.getItem(npcSnackKey(d)) === todayStr(); } catch (e) { /* 그대로 */ }
  const hv = HARVEST[d.snack];
  function home() {
    body.replaceChildren(...[head,
      h('p', { class: 'npc-line' }, `“${vg.talkOf ? vg.talkOf(i) : TALK.walk}”`),
      h('div', { class: 'npc-acts' },
        btn('👋 하이파이브', () => { after = () => highFive(); modal.close(); }),
        btn('✌️ 가위바위보', () => rps()),
        !snackDone && hv ? btn(`${hv.icon} 간식 나눠 먹기`, () => { after = () => snack(); modal.close(); }) : null),
      snackDone ? h('p', { class: 'note' }, `오늘은 ${josa(d.name, '이', '가')} 간식을 벌써 나눠 줬어요. 내일 또 줄 거예요!`) : null,
      h('p', { class: 'note' }, '마을 친구는 우리 마을에 사는 친구예요. 진짜 친구처럼 쪽지나 선물은 주고받을 수 없어요.'),
      h('div', { class: 'row' }, btn('안녕, 또 봐!', () => { after = () => vg.say(i, '또 놀자!'); modal.close(); }, 'btn-plain'))].filter(Boolean));
  }
  let score = { me: 0, npc: 0 };
  function rps(last) {
    const pick = (k) => {
      const mine = RPS.findIndex((r) => r[0] === k);
      const theirs = Math.floor(Math.random() * 3);
      // 가위(0)는 보(2)를, 바위(1)는 가위(0)를, 보(2)는 바위(1)를 이긴다
      const res = mine === theirs ? 'draw' : (mine + 2) % 3 === theirs ? 'win' : 'lose';
      if (res === 'win') { score.me++; sfx.success(); } else if (res === 'lose') { score.npc++; sfx.fail(); } else sfx.pop();
      rps({ mine, theirs, res });
    };
    const lines = { win: [`내가 이겼다!`, `${d.name}: 와, 너 정말 잘한다!`], lose: [`${josa(d.name, '이', '가')} 이겼어요.`, `${d.name}: 헤헤, 한 판 더 할래?`], draw: ['비겼어요!', `${d.name}: 우리 마음이 똑같네!`] };
    body.replaceChildren(...[head,
      h('p', { class: 'npc-line' }, last ? lines[last.res][1] : `${d.name}: 가위, 바위, 보! 하나 골라!`),
      last ? h('div', { class: 'rps-show' },
        h('div', {}, h('span', { class: 'rps-big', 'aria-hidden': 'true' }, RPS[last.mine][1]), h('small', {}, `나 · ${RPS[last.mine][2]}`)),
        h('b', { class: 'rps-res ' + last.res }, lines[last.res][0]),
        h('div', {}, h('span', { class: 'rps-big', 'aria-hidden': 'true' }, RPS[last.theirs][1]), h('small', {}, `${d.name} · ${RPS[last.theirs][2]}`))) : null,
      h('p', { class: 'note' }, `나 ${score.me} : ${score.npc} ${d.name}`),
      h('div', { class: 'rps-pick' }, RPS.map(([k, ic, name]) => h('button', { class: 'rps-btn', type: 'button', onclick: () => pick(k) }, h('span', { 'aria-hidden': 'true' }, ic), name))),
      h('div', { class: 'row' }, btn('그만할래', () => {
        const won = score.me > score.npc, lost = score.me < score.npc;
        after = () => { vg.say(i, won ? '다음엔 내가 이길 거야!' : lost ? '재밌었다! 또 하자!' : '재밌었다!'); if (lost) vg.cheer(i); else vg.jump(i); };
        modal.close();
      }, 'btn-plain'))].filter(Boolean));
  }
  function highFive() {
    if (village.player) village.player.jump();
    vg.jump(i);
    sfx.pop();
    village.say('me', '짝!');
    vg.say(i, '하이파이브! 짝!');
    setActivity('');
  }
  function snack() {
    try { localStorage.setItem(npcSnackKey(d), todayStr()); } catch (e) { /* 이번만 */ }
    npcSnackFrom = d.name;
    vg.say(i, `이거 먹어 봐! 내가 좋아하는 ${josa(hv.name, '이야', '야')}.`, 2.8);
    vg.cheer(i);
    setTimeout(() => village.eatShare({ crop: d.snack }, 'npc'), 900);
  }
  home();
}

// ---------- 친구 목록, 둘이 대화, 오목 구경 ----------
function watchableGames() {
  const out = [];
  for (const [id, o] of observes) {
    if (Date.now() - o.at > 30000 || !online.has(id)) continue;
    const other = o.st.k === id ? o.st.w : o.st.k;
    out.push({ id, name: (state.people.get(id) || {}).name || '친구', vs: other === 'g' ? '숲지기 솔' : (state.people.get(other) || {}).name || '' });
  }
  return out;
}

function friendsBadge() {
  const el = $('#onlineCount');
  el.dataset.unread = state.unread ? String(state.unread) : '';
}

// 친구가 어느 집에 있는지 (친구 목록에 보인다)
function houseText(r) {
  if (!r || !r.house) return '';
  const me = state.me && state.me.id;
  if (r.house === r.id) return '🏠 자기 집에 있어요';
  if (r.house === me) return '🏡 우리 집에 놀러 와 있어요';
  const owner = state.people.get(r.house);
  return `🏡 ${owner ? `${owner.name}네` : '친구'} 집에 놀러 갔어요`;
}

// 친구 찾아가기: 친구가 어느 집 안에 있으면 그 집으로, 아니면 마을에서 친구 옆으로
async function findFriend(id) {
  const r = village.remotes.get(id);
  if (r && village.hsHidden(r)) { toast(`${josa((state.people.get(id) || {}).name || '친구', '은', '는')} 숨바꼭질을 하며 숨어 있어요. 쉿!`, 2600); return; }
  if (state.features.visit && state.features.home && r && r.house) { goVisit(r.house); return; }
  modal.close(); if (play3d.active) play3d.stop(); if (village.atHome) await homeUI.exit(); village.walkToFriend(id);
}

// 친구 목록의 관광버스 단추: 내가 운전하면 '태워 주기'·'내려 주기', 친구가 운전하면 '버스 타기'
function busBtn(id) {
  if (!state.features.race || !village) return null;
  const r = village.remotes.get(id);
  const close = (f) => () => { modal.close(); f(id); };
  if (r && r.busOn && r.busOn.h === 'me') return h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: close(dropBus) }, '🚏 내려 주기');
  if (myBus() && !(r && r.busOn)) return h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: close(callBus) }, '🚌 태워 주기');
  if (!village.aboard && !village.ride && village.busOf(id)) return h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: close(askBus) }, '🚌 버스 타기');
  return null;
}
function openFriends() {
  const list = [...online].map((id) => state.people.get(id)).filter(Boolean);
  const visitOk = !!(state.features.visit && state.features.home);
  const games = new Set(watchableGames().map((g) => g.id));
  const dmOk = !!(state.features.dm && state.chatOpen);
  const rows = list.map((p) => {
    const face = h('canvas', { width: 80, height: 80, class: 'fl-face', 'aria-hidden': 'true' });
    drawFaceIcon(face, normalizeAvatar(p.avatar));
    const r = village.remotes.get(p.id);
    const act = r && r.actName;
    const swimRow = act === 'swim' ? STROKE_LIST[Math.min(3, r.actSeat)] : null; // 자리 3부터는 튜브 모양
    const swimAs = swimRow ? `${josa(swimRow[2], '으로', '로')} ` : ''; // 배영으로 수영하는 중, 튜브로 수영하는 중
    const unread = (state.dms.get(p.id) || []).filter((m) => !m.mine && !m.read).length;
    return h('div', { class: 'fl-row' }, face,
      h('div', { class: 'fl-main' }, h('b', {}, p.name, tBadge(p)), h('span', {}, houseText(r) || (act ? `${ACT_ICON[act] || ''} ${swimAs}${ACT_TEXT[act] || ''}` : r && village.busOf(p.id) ? '🚌 관광버스를 운전하는 중' : '마을을 걷고 있어요'))),
      h('div', { class: 'fl-acts' },
        dmOk ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => openDm(p.id) }, unread ? `💌 쪽지 (${unread})` : '💌 쪽지') : null,
        state.features.gift ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: async () => { if (!shopData) await loadShop(); openGift(p.id); } }, '🎁 선물') : null,
        games.has(p.id) ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { modal.close(); play3d.omokWatch(p.id); } }, '👀 구경하기') : null,
        visitOk ? h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => goVisit(p.id) }, '🏠 집에 놀러 가기') : null,
        busBtn(p.id),
        act === 'hsh' ? null : h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => findFriend(p.id) }, '찾아가기')));
  });
  openSheet(`지금 마을에 있는 친구 ${list.length}명`, h('div', { class: 'talk friends' },
    mailOk() ? h('div', { class: 'row' }, h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => openMail() },
      state.unread ? `💌 쪽지함 (새 쪽지 ${state.unread})` : '💌 쪽지함 · 마을에 없는 친구에게도')) : null,
    rows.length ? h('div', { class: 'fl-list' }, rows) : h('p', { class: 'fb-empty' }, '지금은 혼자 있어요. 친구가 들어오면 여기에 보여요.'),
    dmOk ? h('p', { class: 'note' }, '쪽지는 둘만 보이지만, 안전을 위해 선생님은 볼 수 있어요.') : null), 'talk-sheet');
}

function addDm(id, text, mine) {
  const list = state.dms.get(id) || [];
  list.push({ mine, text, at: Date.now(), read: mine || dmOpenWith === id });
  while (list.length > 60) list.shift();
  state.dms.set(id, list);
  if (dmOpenWith === id) {
    drawDm();
    if (!mine) { sfx.pop(true); if (mailOk()) rpc('kids_dm_thread', { p_token: token(), p_with: id }).catch(() => { /* 다음에 */ }); } // 보고 있으니 읽은 것으로
    return;
  }
  if (!mine) {
    state.unread += 1;
    friendsBadge();
    sfx.invite();
    const p = state.people.get(id) || { name: '친구' };
    showDmCard(id, p.name, text);
  }
}

// 친구가 자기 집에 놀러 오라고 불렀다
let homeCard = null;
function showHomeInvite(id, name) {
  if (homeCard) homeCard.remove();
  const close = () => { if (homeCard === card) { card.remove(); homeCard = null; } };
  const card = h('div', { class: 'invite-card dm-card', role: 'status' },
    h('div', { class: 'dm-ic', 'aria-hidden': 'true' }, '🏠'),
    h('div', { class: 'inv-main' },
      h('p', {}, h('b', {}, name), `${josa(name, '이가', '가').slice(name.length)} 자기 집에 놀러 오래요!`),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: close }, '다음에'),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { close(); goVisit(id); } }, '놀러 가기'))));
  homeCard = card;
  sfx.invite();
  document.body.append(card);
  setTimeout(close, 12000);
}
// 친구 집에 놀러 가기 (하던 놀이는 그만둔다)
async function goVisit(id) {
  if (!state.features.visit) return;
  modal.close();
  if (play3d.active) play3d.stop();
  if (homeUI.editing) homeUI.stopEdit();
  await homeUI.visit(id);
}

let dmCard = null;
function showDmCard(id, name, text) {
  if (dmCard) dmCard.remove();
  const close = () => { if (dmCard === card) { card.remove(); dmCard = null; } };
  const card = h('div', { class: 'invite-card dm-card', role: 'status' },
    h('div', { class: 'dm-ic', 'aria-hidden': 'true' }, '💌'),
    h('div', { class: 'inv-main' },
      h('p', {}, h('b', {}, name), ' ', text),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: close }, '나중에'),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { close(); openDm(id); } }, '대답하기'))));
  dmCard = card;
  document.body.append(card);
  setTimeout(close, 7000);
}

let dmOpenWith = null, dmBody = null;
function drawDm() {
  if (!dmBody) return;
  const list = state.dms.get(dmOpenWith) || [];
  for (const m of list) if (!m.mine && !m.read) { m.read = true; state.unread = Math.max(0, state.unread - 1); }
  friendsBadge();
  dmBody.replaceChildren(...(list.length ? list.map((m) => h('p', { class: 'dm-msg' + (m.mine ? ' me' : '') }, m.text)) : [h('p', { class: 'fb-empty' }, '먼저 인사해 볼까요?')]));
  dmBody.scrollTop = dmBody.scrollHeight;
}
// 둘이 쪽지: 서버에 남겨 두고, 받는 친구가 마을에 있으면 바로 보낸다 (없으면 다음에 들어와서 쪽지함에서 읽는다)
const mailOk = () => !!(state.features.mail && state.features.dm);
let dmOfflineTold = false;
async function openDm(id) {
  const p = state.people.get(id);
  if (!p) return;
  const canSend = !!(state.features.dm && state.chatOpen);
  if (mailOk()) {
    try {
      const th = await rpc('kids_dm_thread', { p_token: token(), p_with: id });
      state.dms.set(id, (Array.isArray(th) ? th : []).map((m) => ({ mine: !!m.mine, text: m.text, at: Date.parse(m.at) || Date.now(), read: true })));
    } catch (e) { if (e.code === 'SESSION') { sessionLost(); return; } }
    loadMail();
  }
  dmOpenWith = id;
  dmBody = h('div', { class: 'dm-list', 'aria-live': 'polite' });
  const input = h('input', { type: 'text', maxlength: CHAT_MAX, autocomplete: 'off', enterkeyhint: 'send', placeholder: `${p.name}에게 할 말`, 'aria-label': `${p.name}에게 할 말`, disabled: !canSend });
  let sending = false;
  const form = h('form', { class: 'say-write' }, input, h('button', { class: 'btn btn-go btn-small', type: 'submit', 'data-quiet': '', disabled: !canSend }, '보내기'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const t0 = cleanChat(input.value);
    if (!t0 || sending || !canSend) return;
    if (!mailOk() && !online.has(id)) { toast(`${josa(p.name, '이', '가')} 지금 마을에 없어요.`); return; }
    sending = true;
    try {
      const r = await rpc('kids_dm_send', { p_token: token(), p_to: id, p_text: input.value });
      const t = cleanChat(r && r.text);
      if (t) {
        input.value = '';
        addDm(id, t, true);
        sfx.pop();
        if (online.has(id)) { if (net) net.send('dm', { to: id, m: t }); }
        else if (!dmOfflineTold) { dmOfflineTold = true; toast(`쪽지를 남겼어요! ${josa(p.name, '이', '가')} 마을에 들어오면 읽을 수 있어요.`, 3200); }
      }
    } catch (err) {
      if (err.code === 'SESSION') { sessionLost(); return; }
      toast(message(err));
    } finally { sending = false; }
  });
  const here = online.has(id);
  openSheet(`💌 ${josa(p.name, '과', '와')} 쪽지`, h('div', { class: 'talk dm' },
    mailOk() && !here ? h('p', { class: 'note' }, `${josa(p.name, '은', '는')} 지금 마을에 없어요. 쪽지를 남기면 다음에 들어와서 읽어요.`) : null,
    dmBody, form,
    canSend ? null : h('p', { class: 'note' }, '지금은 선생님이 글 대화를 쉬게 해 두어서 쪽지를 보낼 수 없어요.'),
    h('p', { class: 'note' }, '둘만 보이는 쪽지예요. 안전을 위해 선생님은 볼 수 있어요.'),
    mailOk() ? h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => openMail() }, '쪽지함으로')) : null), 'talk-sheet');
  const m = document.getElementById('modal');
  const obs = new MutationObserver(() => { if (m.hidden || !document.body.contains(dmBody)) { dmOpenWith = null; dmBody = null; obs.disconnect(); } });
  obs.observe(m, { attributes: true, attributeFilter: ['hidden'] });
  drawDm();
  if (canSend && matchMedia('(pointer: fine)').matches) setTimeout(() => input.focus({ preventScroll: true }), 60);
}

// ---------- 쪽지함 ----------
async function loadMail(notify = false) {
  if (!mailOk() || !state.me) return;
  let box;
  try { box = await rpc('kids_dm_box', { p_token: token() }); } catch (e) { if (e.code === 'SESSION') sessionLost(); return; }
  state.mailBox = Array.isArray(box) ? box : [];
  state.unread = state.mailBox.reduce((a, t) => a + (t.unread || 0), 0);
  friendsBadge();
  if (notify && state.unread) showMailCard();
}
// 마을에 들어왔을 때 안 읽은 쪽지가 있으면
function showMailCard() {
  const from = state.mailBox.filter((t) => t.unread).map((t) => t.name);
  if (!from.length) return;
  if (dmCard) dmCard.remove();
  const close = () => { if (dmCard === card) { card.remove(); dmCard = null; } };
  const who = from.length > 2 ? `${from.slice(0, 2).join(', ')} 외 ${from.length - 2}명` : from.join(', ');
  const card = h('div', { class: 'invite-card dm-card', role: 'status' },
    h('div', { class: 'dm-ic', 'aria-hidden': 'true' }, '💌'),
    h('div', { class: 'inv-main' },
      h('p', {}, h('b', {}, who), `에게서 쪽지가 ${state.unread}통 왔어요!`),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: close }, '나중에'),
        h('button', { class: 'btn btn-go btn-small', type: 'button', onclick: () => { close(); openMail(); } }, '쪽지함 열기'))));
  dmCard = card;
  sfx.invite();
  document.body.append(card);
  setTimeout(close, 10000);
}
function mailAgo(iso) {
  const t = Date.parse(iso);
  if (!t) return '';
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  if (m < 1440) return `${Math.floor(m / 60)}시간 전`;
  return `${Math.floor(m / 1440)}일 전`;
}
function openMail() {
  if (!mailOk()) return;
  const me = state.me && state.me.id;
  const body = h('div', { class: 'talk friends mail' }, h('p', { class: 'fb-empty' }, '쪽지함을 여는 중…'));
  openSheet('💌 쪽지함', body, 'talk-sheet');
  loadMail().then(() => {
    if (!document.body.contains(body)) return;
    const canSend = !!(state.features.dm && state.chatOpen);
    const face = (av) => { const cv = h('canvas', { width: 80, height: 80, class: 'fl-face', 'aria-hidden': 'true' }); drawFaceIcon(cv, normalizeAvatar(av)); return cv; };
    const threads = state.mailBox.map((t) => h('button', { class: 'fl-row mail-row' + (t.unread ? ' unread' : ''), type: 'button', onclick: () => openDm(t.id) },
      face(t.avatar),
      h('div', { class: 'fl-main' },
        h('b', {}, t.name, t.unread ? h('span', { class: 'mail-new' }, `새 쪽지 ${t.unread}`) : null),
        h('span', {}, `${t.mine ? '나: ' : ''}${t.text}`)),
      h('small', { class: 'mail-at' }, mailAgo(t.at))));
    const people = [...state.people.values()].filter((p) => p.id !== me && p.name).sort((a, b) => (online.has(b.id) - online.has(a.id)) || a.name.localeCompare(b.name, 'ko'));
    body.replaceChildren(
      h('div', { class: 'sub-head' }, h('h3', {}, '주고받은 쪽지'), h('p', {}, '최근 30일')),
      threads.length ? h('div', { class: 'fl-list' }, threads) : h('p', { class: 'fb-empty' }, '아직 주고받은 쪽지가 없어요.'),
      canSend ? h('div', { class: 'sub-head' }, h('h3', {}, '쪽지 쓰기'), h('p', {}, '마을에 없는 친구에게도 보낼 수 있어요')) : null,
      canSend ? (people.length ? h('div', { class: 'gift-people' }, people.map((p) => h('button', { class: 'gift-person', type: 'button', onclick: () => openDm(p.id) },
        face(p.avatar), h('b', {}, p.name, tBadge(p)), online.has(p.id) ? h('small', {}, '지금 마을에 있어요') : null))) : h('p', { class: 'fb-empty' }, '아직 마을 친구가 없어요.'))
        : h('p', { class: 'note' }, '지금은 선생님이 글 대화를 쉬게 해 두어서 쪽지를 보낼 수 없어요. 받은 쪽지는 읽을 수 있어요.'),
      h('p', { class: 'note' }, '쪽지는 둘만 보이지만, 안전을 위해 선생님은 볼 수 있어요. 쪽지는 30일 동안 남아요.'));
  });
}

// ---------- 우산 ----------
// 친구에게는 움직임 소식(mv, st)에 u를 실어 알린다. 비나 눈이 오기 시작하면 저절로 펴고(auto), 그치면 저절로 접는다.
// 아이가 직접 접거나 편 것은 날씨가 바뀌어도 그대로 둔다.
let lastMove = null, umbAuto = false;
const WET_KINDS = ['drizzle', 'rain', 'storm', 'snow'];
function setUmbrella(on, auto = false) {
  if (!village) return;
  village.setUmbrella(on);
  umbAuto = !!on && auto;
  $('#btnUmb').setAttribute('aria-pressed', on ? 'true' : 'false');
  const pp = village.playerPos();
  if (net && pp) net.send(lastMove ? lastMove[0] : 'st', lastMove ? lastMove[1] : pp); // 친구 화면에도 바로 (자리는 보낼 때 새로 잰다)
}
function umbrellaForWeather(prev, w) {
  const was = !!(prev && WET_KINDS.includes(prev.kind)), wet = !!(w && WET_KINDS.includes(w.kind));
  const inVillage = state.me && !$('#hud').hidden;
  if (wet && !was && !village.umbrellaOn) {
    setUmbrella(true, true);
    if (inVillage) toast(`☂️ ${w.kind === 'snow' ? '눈이' : '비가'} 와서 우산을 폈어요. '우산' 단추를 누르면 접어요.`, 3600);
  } else if (!wet && was && umbAuto) {
    setUmbrella(false);
    if (inVillage) toast(`${w && w.kind === 'clear' ? '☀️' : '🌥️'} ${prev.kind === 'snow' ? '눈이' : '비가'} 그쳐서 우산을 접었어요.`, 2600);
  }
}

// ---------- 화면 ----------
// ---------- 대구 지금 날씨: 마을 하늘, 비·눈, 빗소리 (js/weather.js, Open-Meteo.com) ----------
let weather = null;
function startWeather() {
  if (weather) { weather.start(); return; }
  weather = createWeather({ onChange: applyWeather });
  $('#hudWeather').addEventListener('click', openWeather);
  if (DEMO) applyWeather(null); // 체험판은 날씨를 못 받아도 날씨 단추를 보여서 미리 보기를 할 수 있게
  weather.start();
}
function applyWeather(w) {
  const chip = $('#hudWeather');
  const prev = state.weather;
  state.weather = w;
  if (village) umbrellaForWeather(prev, w);
  if (!w) {
    chip.hidden = !DEMO;
    chip.textContent = '🌤️ 날씨';
    village.setWeather('clear');
    setRain(0);
    return;
  }
  village.setWeather(w.kind, w.level, w.wind || 0, Number.isFinite(w.dir) ? w.dir : null);
  const wet = ['drizzle', 'rain', 'storm'].includes(w.kind);
  setRain(wet ? (w.kind === 'drizzle' ? 0.35 : 0.5 + w.level * 0.5) : 0);
  if (wet && state.features) rainCheck();
  chip.hidden = false;
  chip.textContent = `${wxIcon(w)} ${Number.isFinite(w.temp) ? `${Math.round(w.temp)}°` : WX_KINDS[w.kind].name}`;
  chip.setAttribute('aria-label', `대구 지금 날씨: ${w.label || WX_KINDS[w.kind].name}${Number.isFinite(w.temp) ? `, ${Math.round(w.temp)}도` : ''}. 눌러서 자세히 보기`);
  // 마을에 있는 동안 날씨가 바뀌면 한 번 알려 준다 (체험판 미리 보기는 빼고)
  if (prev && !w.preview && !prev.preview && prev.kind !== w.kind && state.me && !$('#hud').hidden) {
    toast(`${wxIcon(w)} 대구 날씨가 '${w.label || WX_KINDS[w.kind].name}'(으)로 바뀌었어요. ${WX_KINDS[w.kind].line}`, 4200);
  }
}
function fmtClock(ms) {
  const d = new Date(ms);
  return `${d.getHours() < 12 ? '오전' : '오후'} ${((d.getHours() + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function openWeather() {
  const w = weather && weather.now();
  const body = h('div', { class: 'talk wx-sheet' });
  if (!w) {
    body.append(h('p', {}, '아직 대구 날씨를 받지 못했어요. 인터넷이 연결되면 15분 안에 다시 받아요.'));
    if (DEMO) body.append(h('p', { class: 'note' }, '체험판을 여는 곳에 따라 날씨를 받지 못할 수 있어요. 아래에서 날씨를 골라 미리 볼 수 있어요.'));
  }
  else {
    const k = WX_KINDS[w.kind];
    body.append(
      h('div', { class: 'wx-head' }, h('span', { class: 'wx-big', 'aria-hidden': 'true' }, wxIcon(w)),
        h('div', {}, h('b', {}, `대구 지금 날씨: ${w.label || k.name}`),
          h('p', {}, [Number.isFinite(w.temp) ? `기온 ${w.temp.toFixed(1)}°C` : null, Number.isFinite(w.wind) && !w.preview ? `바람 초속 ${w.wind.toFixed(1)}m` : null].filter(Boolean).join(' · ')))),
      h('p', { class: 'talk-line' }, k.line),
      w.preview ? h('p', { class: 'note' }, '체험판에서 고른 날씨를 보여 주고 있어요.')
        : h('p', { class: 'note' }, `${fmtClock(w.fetchedAt)}에 받은 날씨예요. 15분마다 새로 받아요. 기상 모델로 계산한 값이라 실제 하늘과 조금 다를 수 있어요.`),
      h('p', { class: 'wx-credit' }, '날씨 정보: ', h('a', { href: WEATHER_CREDIT.url, target: '_blank', rel: 'noopener' }, WEATHER_CREDIT.text),
        ' (', h('a', { href: WEATHER_CREDIT.licenseUrl, target: '_blank', rel: 'noopener' }, WEATHER_CREDIT.license), ')'));
  }
  if (DEMO) {
    // 체험판: 여러 날씨를 미리 볼 수 있다
    const now = w && w.preview ? w.kind : null;
    body.append(h('h4', {}, '날씨 바꿔 보기 (체험판)'),
      h('div', { class: 'wx-pick' }, ...WX_IDS.map((id) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(now === id),
        onclick: () => { weather.preview(id); openWeather(); } }, `${WX_KINDS[id].icon} ${WX_KINDS[id].name}`)),
        h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!now), onclick: () => { weather.preview(null); openWeather(); } }, '진짜 대구 날씨')));
  }
  body.append(h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '알겠어요')));
  openSheet('마을 날씨', body, 'talk-sheet');
}

function updateHud() {
  const me = state.me;
  $('#hudName').textContent = me.village_name || '';
  drawFaceIcon($('#hudFace'), normalizeAvatar(me.avatar));
  setFruits(me.fruits);
}

// 서버의 열매 수로 화면을 맞춘다 (선생님이 도장을 찍어 준 뒤 등)
// 다른 탭(선생님 화면 등)에 다녀오면 열매 수를 다시 읽는다 (선생님이 주민 열매를 바꿨을 수 있다)
document.addEventListener('visibilitychange', () => { if (!document.hidden && state.me && state.token && !$('#hud').hidden) { refreshFruits(); checkGifts(true); } });
// 마을에 있는 동안 3분마다 받은 선물과 선생님 공지를 살핀다 (2026-12-10).
// 예약해 둔 크리스마스 선물처럼 서버가 보낸 선물과 공지는 친구가 보내는 신호가 없어서, 마을에 있던 아이도 알 수 있게 한다
setInterval(() => {
  if (document.hidden || !state.me || !state.token || $('#hud').hidden) return;
  checkGifts(true);
  checkNotices(true);
}, 180000);
// 해수욕장 모래 마당 (2026-12-29): 해수욕장 가까이(35m 안) 있을 때 20초마다 친구들이 만든 모래상을 받아 다시 그린다
setInterval(() => {
  if (document.hidden || !state.me || !state.token || $('#hud').hidden || !village || !village.player || !village.sandPlots || village.atHome || !play3d || !play3d.sand) return;
  const q = village.player.root.position;
  if (Math.hypot(q.x - 34, q.z - 41) > 35) return;
  play3d.sand.refresh();
}, 5000);
function refreshFruits() {
  rpc('kids_me', { p_token: token() }).then((m) => { if (m && Number.isFinite(m.fruits)) setFruits(m.fruits); }).catch(() => { /* 다음에 */ });
}
function setFruits(n) {
  if (state.me) state.me.fruits = n;
  const el = $('#hudFruit');
  if (Number(el.textContent) < n && !$('#hud').hidden) sfx.fruit();
  if (el.textContent !== String(n)) {
    el.textContent = String(n);
    el.parentElement.classList.remove('bump');
    void el.offsetWidth;
    el.parentElement.classList.add('bump');
  }
}

function hideHint() {
  if (hintShown) { $('#hint').classList.add('gone'); hintShown = false; }
}

function openSheet(title, body, cls = '') {
  hideHint();
  $('#sayPanel').hidden = true;
  village.setPaused(true);
  modal.open(title, body, { cls, onClose: () => village.setPaused(false) });
}

// 집 안 창을 열고, 닫히면 마을을 다시 움직인다
function openHouse(fn, act = '') {
  hideHint();
  if (village.standUp) village.standUp(); // 새로 고칠 때 예전 파일이 섞여 있어도 집은 열리게
  $('#sayPanel').hidden = true;
  village.setPaused(true);
  fn();
  setActivity(act);
  setScene(GAMES[act] ? 'game' : 'quiet');
  const m = document.getElementById('modal');
  const obs = new MutationObserver(() => {
    if (m.hidden) { village.setPaused(false); obs.disconnect(); refreshToday(); setActivity(''); setScene('village'); }
  });
  obs.observe(m, { attributes: true, attributeFilter: ['hidden'] });
}

// 친구의 놀이 초대를 받았을 때
async function openGameWith(kind, session) {
  if (modal.isOpen) modal.close();
  if (village.atHome) await homeUI.exit();
  hideHint();
  $('#sayPanel').hidden = true;
  if (kind === 'hide') { if (play3d.active) play3d.stop(); hide.join(session); return; } // 숨바꼭질 방에 들어가 방장이 시작하기를 기다린다
  if (kind === 'jrteam') { play3d.longRope.join(session); return; } // 긴 줄넘기 방에 들어가 방장이 시작하기를 기다린다
  if (kind === 'dgn') { play3d.dungeon.join(session); return; } // 새벽 동굴 갑주의 방에 들어가 갑주를 입고 방장을 기다린다
  if (kind === 'race') { play3d.race.join(session); return; } // 레이싱 섬 출발선에 서서 방장이 출발하기를 기다린다
  if (kind === 'photo') { photo.join(session); return; } // 네컷 사진관 방에 들어가 방장이 찍기를 기다린다
  const bid = bgIdOf(kind);
  if (bid) play3d.boardJoin(bid, session); // 친구 방에 들어가 방장이 시작하기를 기다린다
  else if (kind === 'omok') play3d.omok({ session });
  else if (kind === 'ark') play3d.ark({ session });
  else play3d.cook({ recipe: recipeById(session.extra) || RECIPES[0], session });
}

function onEnter(id) {
  if (homeUI && homeUI.onDoor(id)) return;
  // 숨바꼭질 섬: 술래 나무와 숨을 곳 47군데 (놀이 중에는 다른 곳에 들어가지 않는다)
  if (id === 'hs_tree') { if (!state.features.hide) { toast('숨바꼭질은 곧 열려요! 조금만 기다려 줘요.', 2600); return; } hide.open(); return; }
  if (id.startsWith('hs_')) { hide.onSpot(Number(id.slice(3))); return; }
  if (hide && hide.active) { toast("숨바꼭질 중이에요! 그만하려면 아래 '그만하기'를 눌러요.", 2600); return; }
  if (nbr && nbr.onDoor(id)) return; // 이웃 마을: 안내판, 집, 우체통
  if (id === 'xmas_nativity') { openNativity(); return; } // 크리스마스 기간: 광장 남쪽 성탄 구유
  if (id === 'jrlong') { play3d.longRope.enter(); return; } // 도서관 옆 잔디밭 긴 줄넘기
  if (id === 'dungeon') { openDungeon(); return; } // 새벽 동굴 (놀이 마당처럼 그날 말씀 활동을 해야 열린다)
  if (id === 'race') { openRace(); return; } // 레이싱 섬 출발선 (놀이 마당처럼 그날 말씀 활동을 해야 열린다)
  if (id === 'race_board') { play3d.race.board(); return; }
  if (id === 'home') return homeUI.enter();
  if (id === 'suggest') return openSuggest();
  if (id === 'memory') return openHouse(() => memory.open(), 'memory');
  if (id === 'qt') return openHouse(() => qt.open(), 'qt');
  if (id === 'library') return TD_ON ? openHouse(() => tongdok.open(), 'tongdok') : openHouse(() => copy.open(), 'copy');
  // 서버에 아직 없는 놀이는 곧 열린다고만 알린다
  const NEED = { sea: 'sea', skip: 'skip', ark: 'ark' };
  if (GAMES[id] && NEED[id] && !state.features[NEED[id]]) { toast('곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  if (GAMES[id]) return openGame(id);
  if (id === 'shop' && state.features.shop) return openShop();
  if (id === 'bell' && village.bellOn) { ringBell(); return; } // 나눔 종탑: 줄을 당긴다
  if (id === 'bell' && state.features.bank) return bank.open('nanum');
  if ((id === 'bank' || id === 'nanum') && state.features.bank) return bank.open(id === 'nanum' ? 'nanum' : null); // 열매 은행, 나눔 분수 (터)
  if (String(id).startsWith('harbor') && state.features.trade) return trade.open(id === 'harbor_market' ? 'market' : 'orders'); // 무역 항구, 시세판, 주문 게시판
  if (id === 'offering' && state.features.tithe) return tithe.open(); // 감사 헌금함 (청지기 헌금)
  if (state.features.field && field && field.onDoor(id)) return; // 마을 들판: 땅, 농기구 가게, 들판 관리소
  if (jobworkDoor(id)) { if (jobwork) jobwork.open(jobworkDoor(id)); return; } // 직업마다 하는 일: 새들의 나무 같은 것
  if (id === 'mill' || id === 'bakery' || id === 'bread_stand') { if (state.features.bakery && food) food.onDoor(id); else toast('진숲 방앗간과 빵집은 곧 열려요! 조금만 기다려 줘요.', 2600); return; } // 진숲 방앗간(풍차), 진숲 빵집
  if (/^(mk_|st_\d)/.test(String(id))) { if (state.features.store && store_) store_.onDoor(id); else toast('진숲 장터는 곧 열려요! 조금만 기다려 줘요.', 2600); return; } // 진숲 장터와 내 가게
  if (id === 'gas') { if (state.features.oil && oil) oil.open(); else toast('진숲 주유소는 곧 열려요! 조금만 기다려 줘요.', 2600); return; } // 진숲 주유소 (둘레 길 북동쪽)
  if (id === 'school') { if (state.features.career && career) career.open(); else toast('진숲 직업학교는 곧 열려요! 조금만 기다려 줘요.', 2600); return; } // 진숲 직업학교
  if (id === 'craft') { if (state.features.career && career) career.openShop(); return; } // 직업학교 옆 작업실
  if (id === 'econ_board') { if (state.features.works || state.features.trade) econ.open(); else toast('마을 물가판은 곧 열려요! 조금만 기다려 줘요.', 2600); return; } // 마을 물가판 (열매 은행 북쪽)
  if (state.features.works && works && works.onDoor(id)) return; // 마을 일터: 목공소, 전력 관리소, 자동차 공장, 건설 사무실, 조선소, 고칠 곳
  if (/^(co_|job_)/.test(String(id))) { toast('마을 일터는 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  if (state.features.air && air && air.onDoor(id)) return; // 진숲 비행장: 격납고, 관제탑, 빌려주는 비행기
  if (id === 'getbol') { openGetbolBoard(); return; } // 진숲 갯벌 물때판
  if (id === 'cafe') { openCafe(); return; } // 진숲 쉼터 주문 창
  if (id === 'sing') { openSing(); return; } // 진숲 노래방
  if (id === 'photo') { openPhoto(); return; } // 진숲 네컷 사진관
  if (id === 'swimbeach') { openSwimBeach(); return; } // 진숲 해수욕장 안내판
  if (id === 'ladder') { openLadder(); return; } // 진숲 언덕 꼭대기 야곱의 사닥다리
  if (id === 'pray') { openPray(); return; } // 마음을 올려 드리는 곳 (언덕 꼭대기, 2026-12-29)
  if (String(id).startsWith('step_')) { hideHint(); $('#sayPanel').hidden = true; play3d.steps.open(id); return; } // 말씀 계단
  if (String(id).startsWith('gym_')) { hideHint(); $('#sayPanel').hidden = true; play3d.gym.open(id); return; } // 진숲 체육관
  if (/^sand_\d$/.test(String(id))) { hideHint(); $('#sayPanel').hidden = true; play3d.sand.open(id); return; } // 해수욕장 모래 마당 (2026-12-29)
  if (id === 'turtle_beach') { if (!state.features.turtle) { toast('바다거북 나루는 곧 열려요! 조금만 기다려 줘요.', 2600); return; } loadShop().then(() => turtleUI.open()); return; } // 바다거북 나루 (가진 동물을 새로 받아 본다)
  if (String(id).startsWith('snow_')) { if (state.features.snow && snowUI) snowUI.onDoor(id); else toast('진숲 스키장은 곧 열려요! 조금만 기다려 줘요.', 2600); return; } // 진숲 스키장
  if (String(id).startsWith('surf_')) { if (state.features.surf && surfUI) surfUI.onDoor(id); else toast('진숲 서핑 해변은 곧 열려요! 조금만 기다려 줘요.', 2600); return; } // 진숲 서핑 해변
  if (String(id).startsWith('air_')) { toast('비행장은 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  if (String(id).startsWith('fp_')) { toast('들판은 곧 열려요! 조금만 기다려 줘요.', 2600); return; }
  const s = SOON[id];
  if (s) {
    openSheet(s[0], h('div', { class: 'talk' },
      h('p', { class: 'result-big' }, '곧 문을 열어요!'),
      h('p', {}, s[1]),
      h('p', { class: 'note' }, `열매는 ${josa(WORD_ACTS, '을', '를')} 하면 모을 수 있어요.`),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '알겠어요'))), 'talk-sheet');
  }
}

// ---------- 크리스마스 (xmas.js: 대림절 첫째 주일부터 12월 31일까지) ----------
// 성탄 구유: 누가복음 2장 이야기. 말씀은 앱의 다른 곳과 같은 개역한글판 본문을 고치지 않고 넣었다
function openNativity() {
  openSheet('성탄 구유', h('div', { class: 'talk xmas-card' },
    h('p', { class: 'result-big' }, '아기 예수님이 태어나셨어요!'),
    h('blockquote', { class: 'xmas-verse' }, '“오늘날 다윗의 동네에 너희를 위하여 구주가 나셨으니 곧 그리스도 주시니라”',
      h('cite', {}, '누가복음 2장 11절 · 성경전서 개역한글판 · 대한성서공회')),
    h('p', {}, '마리아는 아기를 강보로 싸서 구유에 뉘었어요. 여관에 머물 곳이 없었거든요. (누가복음 2장 7절)'),
    h('p', {}, '들에서 양 떼를 지키던 목자들은 천사의 말을 듣고 서둘러 가서, 구유에 누운 아기를 찾았어요. (누가복음 2장 8~16절)'),
    h('p', { class: 'note' }, '구유는 말이나 소 같은 가축에게 먹이를 담아 주는 그릇이에요.'),
    h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => modal.close() }, '알겠어요'))), 'talk-sheet');
}
// 광장 큰 트리를 누르면: 불빛이 무지개로 흐르고(world.js) '기쁘다 구주 오셨네 만백성 맞으라'(ANTIOCH, 라장조) 두 소절을 피아노 소리로 친다.
// 음은 hymnary.org ANTIOCH 선율 첫머리(1 7 6 5 4 3 2 1 / 5 6 6 7 7 1)를 따르고, 박자는 4분음표를 1로 적었다
// (2/4박자 악보 'd2 c>B | A3 G | F2 E2 | D3 A | B3 B | c3 c | d4'와 같다). 마지막 음은 3.5박인데 끝음이라 2로 줄여 적었다.
const CAROL = [[74, 1], [73, 0.75], [71, 0.25], [69, 1.5], [67, 0.5], [66, 1], [64, 1], [62, 1.5], // 기쁘다 구주 오셨네
  [69, 0.5], [71, 1.5], [71, 0.5], [73, 1.5], [73, 0.5], [74, 2]]; // 만백성 맞으라
let carolAt = 0;
function onXmas(what) {
  if (what !== 'tree') return;
  const now = Date.now();
  if (now - carolAt < 6500) return; // 노래(약 5초, 끝음 울림까지 6초쯤)가 끝나기 전에는 다시 치지 않는다
  carolAt = now;
  let at = 0;
  for (const [m, d] of CAROL) { pianoKey(m, { delay: at, vel: 0.9 }); at += d * 0.42; }
  toast('🎄 메리 크리스마스! 트리 불빛이 반짝반짝', 2200);
}

// 숲지기 솔의 날씨 이야기 (대구 지금 날씨)
const SOL_WX = {
  drizzle: '지금 대구에 이슬비가 와서 마을에도 보슬보슬 내리고 있어. 밖에 나갈 때는 우산 챙기렴!',
  rain: '지금 대구에 비가 와서 마을에도 비가 내려. 비 오는 날엔 우산 꼭 챙기고, 미끄러운 길 조심해!',
  snow: '대구에 눈이 와서 마을에도 하얀 눈이 내려! 나가서 놀 땐 따뜻하게 입으렴.',
  storm: '지금 대구에 천둥번개가 쳐서 마을에도 번쩍번쩍해. 진짜로 천둥이 치면 밖에 나가지 말고 안전한 집 안에 있어야 해.',
  fog: '대구에 안개가 껴서 마을도 뿌옇네. 길을 건널 때는 더 조심하렴!',
  clear: null, partly: null, cloudy: null,
};
function onNpc() {
  const me = state.me;
  const t = state.today || {};
  const cur = memory.current();
  const name = josa(me.village_name, '아', '야');
  const lines = [];
  if (me.is_birthday) lines.push(`${name}, 생일 축하해! 오늘은 마을이 더 반짝이는 것 같아.`);
  else lines.push(`안녕, ${name}!${t.theme ? ` 이번 주 이야기는 '${t.theme}'이야.` : ''}`);
  const wx = state.weather;
  if (wx && SOL_WX[wx.kind]) lines.push(SOL_WX[wx.kind]);
  let go = null;
  if (!playOpen()) {
    const o = opensNow();
    if (o && t.tongdok) lines.push(t.tongdok.done ? '통독 이야기는 벌써 읽었구나! 이제 묵상까지 마치면 놀이 마당과 놀이동산이 열려.' : '통독 등대에서 오늘 이야기를 읽고 묵상까지 마치면 놀이 마당과 놀이동산이 열려.');
    else if (o && o.includes('qt')) lines.push(`묵상은 날마다 하는 거야. 오늘 묵상을 마치면 놀이 마당과 놀이동산이 열려.${o.includes('memory') || o.includes('copy') ? ' 이번 주 암송이나 필사를 처음 하는 날에도 열리고!' : ''}`);
    else lines.push(`${unlockHint()} 놀이 마당과 놀이동산이 열려. 낚시도 하고 바이킹도 탈 수 있어!`);
  }
  if (t.tongdok && !t.tongdok.done) { lines.push(`오늘은 온 교회가 ${josa(t.tongdok.ref, '을', '를')} 함께 읽어. 통독 등대에 가면 '${t.tongdok.title}' 이야기를 들려줄 거야.${t.tongdok.lit ? ` 벌써 ${t.tongdok.lit}명이 등대에 불을 켰어!` : ''}`); go = ['통독 등대로', 'library']; }
  else if (t.qt && !t.qt.done) { lines.push(`오늘 묵상은 '${t.qt.title}'이야. 묵상의 숲에 가 볼래?`); go = ['묵상의 숲으로', 'qt']; }
  else if (cur && !cur.practiced_today && !cur.passed) { lines.push(`이번 주 말씀은 ${cur.ref}이야. 암송의 집에서 연습해 볼까?`); go = ['암송의 집으로', 'memory']; }
  else if (t.copy && !t.copy.done) { if (state.features.photo10) lines.push('이번 주 이야기를 공책에 손으로 써서 사진을 올리면 열매를 10개나 받을 수 있어!'); lines.push(t.theme ? `이번 주 필사는 '${t.theme}' 이야기야(${t.copy.ref}). 필사 도서관에서 읽고 따라 써 볼래?` : `이번 주 필사는 ${t.copy.ref}이야. 필사 도서관에서 따라 써 볼래?`); go = ['필사 도서관으로', 'library']; }
  else if (t.qt || cur) { lines.push('오늘 할 일을 벌써 다 했구나. 정말 멋지다! 친구들 글에 응원도 보내 봐.'); lines.push('남쪽 큰길을 따라가면 놀이동산이야. 친구랑 회전목마나 바이킹을 타도 좋아. 남동쪽 큰길 끝 바닷가 마을에서 헤엄쳐도 좋고!'); if (state.features.sea) lines.push('바닷가 마을 나루터에서 배를 타고 바다 낚시를 할 수도 있어! 갈매기가 맴도는 곳에 물고기 떼가 있대.'); if (state.features.beach) lines.push('바닷가 마을 모래밭에서 반짝이는 곳을 파면 보물이 나와. 물수제비 터와 노아의 방주도 거기 있어!'); }
  else lines.push('마을을 천천히 둘러보렴. 광장에서 큰길을 따라가면 어디든 갈 수 있어. 남쪽은 놀이동산, 남동쪽은 바닷가 마을이야. 열매가 달린 나무를 누르면 열매를 따 먹을 수 있어.');
  if (state.features.feedback) lines.push('마을에 바라는 게 있거나 이상한 곳을 찾았니? 내 옆 건의함에 적어 주면 선생님께 꼭 전할게.');
  lines.push("마을 어디에 무엇이 있는지 궁금하면 '마을 지도'를 열어 봐. 가고 싶은 곳을 고르면 거기까지 데려다줄게.");
  openSheet('숲지기 솔', h('div', { class: 'talk' },
    lines.map((l) => h('p', { class: 'talk-line' }, l)),
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-soft', type: 'button', onclick: () => modal.close() }, '고마워요'),
      h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { modal.close(); guide.open(); } }, '🗺️ 마을 지도'),
      state.features.feedback ? h('button', { class: 'btn btn-soft', type: 'button', onclick: () => { modal.close(); openSuggest(); } }, '건의함에 쓰기') : null,
      go ? h('button', { class: 'btn btn-go', type: 'button', onclick: () => { modal.close(); village.walkTo(go[1]); } }, go[0]) : null)), 'talk-sheet');
}

// ---------- 마을 건의함: 앱에 바라는 것, 고칠 곳 (선생님만 읽는다) ----------
const FB_KIND = { idea: ['💡', '이런 게 있으면 좋겠어요'], bug: ['🐞', '이상한 곳이 있어요'], like: ['💛', '이게 좋아요'], etc: ['✉️', '그 밖의 이야기'] };
const FB_STATUS = { new: '보냈어요', seen: '선생님이 읽었어요', done: '고쳤어요!' };
async function openSuggest() {
  if (!state.features.feedback) { toast('마을 건의함은 곧 열려요!', 2400); return; }
  let kind = 'idea', sending = false;
  const text = h('textarea', { class: 'sg-text', maxlength: 300, rows: 4, placeholder: '예: 낚시터에 물고기가 더 많았으면 좋겠어요. / 범퍼카에서 차가 벽에 끼었어요.', 'aria-label': '건의할 내용' });
  const count = h('small', { class: 'sg-count' }, '0/300');
  text.addEventListener('input', () => { count.textContent = `${[...text.value].length}/300`; });
  const kinds = h('div', { class: 'sg-kinds', role: 'radiogroup', 'aria-label': '건의 종류' });
  const drawKinds = () => kinds.replaceChildren(...Object.entries(FB_KIND).map(([k, [ic, label]]) => h('button', {
    class: 'sg-kind', type: 'button', role: 'radio', 'aria-checked': String(kind === k), onclick: () => { kind = k; drawKinds(); },
  }, h('span', { 'aria-hidden': 'true' }, ic), label)));
  drawKinds();
  const mine = h('div', { class: 'sg-mine' }, h('p', { class: 'note' }, '내가 쓴 건의를 불러오는 중…'));
  const send = h('button', { class: 'btn btn-go', type: 'button', onclick: async () => {
    if (sending) return;
    const body = text.value.trim();
    if ([...body].length < 2) { toast('두 글자 넘게 써 주세요.', 2200); return; }
    sending = true;
    send.disabled = true;
    try {
      await rpc('kids_feedback_send', { p_token: token(), p_kind: kind, p_body: body });
      sfx.success();
      toast('건의함에 넣었어요! 들려줘서 고마워요.', 2800);
      text.value = '';
      count.textContent = '0/300';
      loadMine();
    } catch (e) {
      if (e.code === 'SESSION') { sessionLost(); return; }
      toast(message(e), 3000);
    } finally { sending = false; send.disabled = false; }
  } }, '건의함에 넣기');
  const loadMine = async () => {
    let list = [];
    try { list = await rpc('kids_feedback_mine', { p_token: token() }); } catch (e) { mine.replaceChildren(h('p', { class: 'note' }, '내가 쓴 건의를 불러오지 못했어요.')); return; }
    if (!list.length) { mine.replaceChildren(); return; }
    mine.replaceChildren(h('h3', {}, '내가 쓴 건의'), ...list.map((f) => h('div', { class: 'sg-item' + (f.new_reply ? ' new' : '') },
      h('div', { class: 'sg-head' }, h('span', {}, (FB_KIND[f.kind] || FB_KIND.etc).join(' ')), h('span', { class: 'sg-status ' + f.status }, FB_STATUS[f.status] || ''), h('small', {}, dayText(f.at))),
      h('p', {}, f.body),
      f.reply ? h('p', { class: 'sg-reply' }, h('b', {}, '선생님: '), f.reply) : null)));
  };
  openSheet('마을 건의함', h('div', { class: 'talk sg' },
    h('p', {}, '진숲 마을을 더 좋게 만들 생각이 있나요? 바라는 것이나 고쳐야 할 곳을 적어 주세요.'),
    h('p', { class: 'note' }, `건의함에 넣은 글은 선생님만 읽어요. 친구들에게는 보이지 않아요. 하루에 ${state.features.gift ? '열' : '다섯'} 번까지 넣을 수 있어요.`),
    kinds, text, h('div', { class: 'row end' }, count, send), mine), 'talk-sheet');
  loadMine();
}
function dayText(iso) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
// ---------- 🔔 알림판: 오늘 할 일과 선생님 공지 ----------
// 선생님이 새 공지를 올렸으면 마을에 들어올 때 한 번 알려 준다 (공지는 알림판에서 읽는다)
// again: 마을에 있는 동안 다시 살필 때. 안 읽은 공지가 늘었을 때만 알린다
let notesTold = 0;
async function checkNotices(again = false) {
  if (!notice || !state.features.notice) return;
  const n = await notice.refreshNotes();
  if (n && state.me && (!again || n > notesTold)) notice_(`📢 선생님 공지가 ${n}개 있어요! 오른쪽 '🔔 알림'을 눌러 읽어 봐요.`, 5600);
  notesTold = n;
}
// 오늘 할 일: 말씀 활동, 밭, 항구 주문. 누르면 그곳으로 간다
// 🎯 오늘 미션 창의 칸 (기능이 켜진 것만)
function quickGroups() {
  const F = state.features || {};
  const money = [], work = [], go = [];
  if (F.bakery && food) money.push({ icon: '🍞', name: '먹을 것', sub: '빵 먹기·나눠 주기', run: () => food.openEat() });
  if (F.bank) money.push({ icon: '🏦', name: '열매 은행', sub: '맡기기·찾기·적금·나눔', run: () => bank.open() });
  if (F.bank && F.stocks) money.push({ icon: '📈', name: '주식 창구', sub: '마을 회사 주식', run: () => bank.open('stocks') });
  if (F.tithe) money.push({ icon: '💝', name: '감사 헌금함', sub: '십일조와 하나님 나라의 일', run: () => tithe.open() });
  money.push({ icon: '🎒', name: '가방', sub: '가진 물건과 도감', run: () => openBag() });
  if (F.shop) money.push({ icon: '🛒', name: '열매 상점', sub: '사고팔기', run: () => openShop() });
  if (F.works && works) work.push({ icon: '🔨', name: '마을 일자리', sub: '일하고 품삯 받기', run: () => works.openJobs() });
  if ((F.works || F.trade) && econ) work.push({ icon: '📈', name: '마을 물가판', sub: '회사 장사와 작물 시세', run: () => econ.open() });
  if (F.works && works) work.push({ icon: '🏛️', name: '마을 살림 통장', sub: '세금과 마을 돈', run: () => works.openCompany('village') });
  if (F.bakery) go.push({ icon: '🥖', name: '진숲 빵집', sub: '빵 사기·굽기', walk: true, run: () => goPlace('bakery') });
  if (F.bakery) go.push({ icon: '🌾', name: '진숲 방앗간', sub: '밀 빻기', walk: true, run: () => goPlace('mill') });
  if (F.store && store_) money.push({ icon: '🏪', name: '내 가게', sub: '금고·물건 만들기', run: () => store_.openMine() });
  if (F.career && career) work.push({ icon: '🏫', name: '내 직업', sub: '직업학교·자격증', run: () => career.open() });
  if (F.career && career) work.push({ icon: '🧰', name: '내 작업실', sub: '직업 작품 만들기', run: () => career.openShop() });
  if (F.career) go.push({ icon: '🏫', name: '진숲 직업학교', sub: '직업 배우기', walk: true, run: () => goPlace('school') });
  if (F.store) go.push({ icon: '🏪', name: '진숲 장터', sub: '가게 차리기·구경', walk: true, run: () => goPlace('mk_office') });
  if (F.oil) go.push({ icon: '⛽', name: '진숲 주유소', sub: '차에 기름 넣기', walk: true, run: () => goPlace('gas') });
  if (F.oil) go.push({ icon: '🛢️', name: '진숲 정유소', sub: '원유 나누기', walk: true, run: () => goPlace('co_oil') });
  if (F.trade) go.push({ icon: '⚓', name: '무역 항구', sub: '배 주문 채우기', walk: true, run: () => goPlace('harbor') });
  if (F.field) go.push({ icon: '🌾', name: '마을 들판', sub: '땅과 농사', walk: true, run: () => goPlace('field_office') });
  if (F.air) go.push({ icon: '🛩️', name: '진숲 비행장', sub: '비행기 타기', walk: true, run: () => goPlace('air_hangar') });
  if (F.snow) go.push({ icon: '⛷️', name: '진숲 스키장', sub: '스키·스노보드·썰매', walk: true, run: () => goPlace('snow_go') });
  if (F.surf) go.push({ icon: '🏄', name: '진숲 서핑 해변', sub: '파도타기·보드 가게', walk: true, run: () => goPlace('surf_go') });
  if (F.turtle) go.push({ icon: '🐢', name: '바다거북 나루', sub: '바다 헤엄치기', walk: true, run: () => goPlace('turtle_beach') });
  if (F.home && homeUI) go.push({ icon: '🏠', name: '내 집', sub: '꾸미기와 밭', run: () => { if (!village.atHome || homeUI.guest) homeUI.enter(); } });
  if (guide) go.push({ icon: '🗺️', name: '마을 지도', sub: '어디에 무엇이 있나', run: () => guide.open() });
  return [
    { title: '🍎 열매와 은행', items: money },
    { title: '🏢 마을 일과 회사', items: work },
    { title: '🚶 가 보기', note: "'걸어가요' 칸은 누르면 그곳까지 걸어가요.", items: go },
  ];
}
async function todayMissions() {
  const t = state.today || {}, cur = memory ? memory.current() : null, F = state.features || {};
  const out = [];
  // 말씀 활동에는 받을 열매 수를 붙인다 (선생님이 정한 숫자, js/economy.js REWARD)
  if (t.tongdok) out.push({ icon: '💡', title: '오늘 통독', sub: `${t.tongdok.ref} · ${t.tongdok.title}`, done: !!t.tongdok.done, reward: `🍎 ${REWARD.tongdok}개`, go: () => goPlace('library') });
  if (t.qt) out.push({ icon: '🌿', title: '오늘 묵상', sub: t.qt.title, done: !!t.qt.done, reward: `🍎 ${REWARD.qt}개`, go: () => goPlace('qt') });
  if (cur) out.push({ icon: '📖', title: '이번 주 암송', sub: cur.ref, done: !!cur.passed, state: cur.passed ? '도장' : cur.practice_count ? '연습 중' : '아직', reward: REWARD.memory ? `🍎 구절마다 ${REWARD.memory}개` : '', go: () => goPlace('memory') });
  if (t.copy) out.push({ icon: '✏️', title: '이번 주 필사', sub: t.theme || t.copy.ref, done: !!t.copy.done, reward: `🍎 ${REWARD.copy}개`, go: () => goPlace('library') });
  const jobs = [];
  if (F.farm && F.home) jobs.push(rpc('kids_home', { p_token: token() }).then((r) => {
    setServerNow(r.now);
    const plants = (r.layout || []).filter((e) => CROPS[e.k]);
    const ripe = plants.filter((e) => growStage(e) === 3).length, dry = plants.filter((e) => canWater(e)).length;
    const sub = !plants.length ? '밭에 씨앗을 심어 봐요' : [ripe ? `거둘 것 ${ripe}개` : null, dry ? `물 줄 식물 ${dry}개` : null].filter(Boolean).join(', ') || '잘 자라고 있어요';
    return { icon: '🌱', title: '밭 돌보기', sub, done: plants.length > 0 && !ripe && !dry, state: !plants.length ? '심기' : ripe || dry ? '할 일 있음' : '잘 자람', go: () => homeUI.enter() };
  }).catch(() => null));
  if (F.tithe) jobs.push(rpc('kids_tithe', { p_token: token() }).then((r) => {
    const c = r.cur || {};
    const sub = r.can > 0 ? `드릴 십일조 ${r.can}개 (이번 주 번 열매 ${c.earned || 0}개)` : c.given ? `이번 주 ${c.given}개를 드렸어요` : `이번 주 번 열매 ${c.earned || 0}개 · 10개마다 1개`;
    return { icon: '💝', title: '십일조', sub, done: r.can === 0, state: r.can > 0 ? '드리기' : c.given ? '드림' : '모으는 중', go: () => goPlace('offering') };
  }).catch(() => null));
  if (F.trade) jobs.push(rpc('kids_trade', { p_token: token() }).then((r) => {
    const os = r.orders || [], done = os.filter((o) => o.done).length, mine = os.some((o) => o.mine > 0);
    return { icon: '⚓', title: '항구 배 주문', sub: `오늘 주문 ${os.length}개 가운데 ${done}개를 마을이 채웠어요${mine ? ' · 나도 보냈어요' : ''}`, done: mine || (os.length > 0 && done === os.length), state: mine ? '보냄' : done === os.length && os.length ? '다 채움' : '함께 채워요', go: () => goPlace('harbor') };
  }).catch(() => null));
  if (F.field && field) jobs.push(field.mission().catch(() => null));
  if (F.works && works) jobs.push(works.mission().catch(() => null));
  if (F.store && store_) jobs.push(store_.mission().catch(() => null));
  if (F.career && career) jobs.push(career.mission().catch(() => null));
  if (F.baker && baker) jobs.push(baker.mission().catch(() => null));
  if (F.jobwork && jobwork) jobs.push(jobwork.mission().catch(() => null));
  for (const m of await Promise.all(jobs)) if (m) out.push(m);
  if (F.bakery && food) { const hm = food.mission(); if (hm) out.unshift(hm); } // 배고프면 맨 위에
  return out;
}
// 비가 밭에 물을 준다: 대구에 비가 오면 (진짜 날씨일 때, 30분에 한 번) 물을 줄 수 있는 식물 모두에 물을 준다
let rainAt = 0;
async function rainCheck() {
  const w = state.weather;
  if (!w || !['drizzle', 'rain', 'storm'].includes(w.kind) || (w.preview && !DEMO)) return;
  if (!state.me || !homeUI || !(state.features || {}).farm || Date.now() - rainAt < 30 * 60000) return;
  rainAt = Date.now();
  const n = await homeUI.rainWater();
  const nf = (state.features || {}).field && field ? await field.rain() : 0;
  if (n > 0 || nf > 0) toast(`🌧️ 오늘은 비가 ${n > 0 ? `우리 밭 식물 ${n}개` : ''}${n > 0 && nf > 0 ? '와 ' : ''}${nf > 0 ? `들판 밭 ${nf}칸` : ''}에 물을 주었어요. 비도 하나님이 주신 선물이에요.`, 5200);
}
// 선생님이 내 건의에 답을 달았으면 마을에 들어올 때 알려 준다
async function checkFeedbackReply() {
  if (!state.features.feedback) return;
  try {
    const list = await rpc('kids_feedback_mine', { p_token: token(), p_peek: true });
    if (list.some((f) => f.new_reply)) {
      notices.unshift(['숲지기 솔: 네 건의에 선생님이 답해 주셨어! 내 옆 마을 건의함에서 볼 수 있어.', 5600, null]);
      if (!noticeOn) { noticeOn = true; setTimeout(nextNotice, 2500); }
    }
  } catch (e) { /* 다음에 */ }
}

function openBoard() {
  const cur = memory.current();
  const t = state.today || {};
  openSheet('마을 게시판', h('div', { class: 'mem' },
    t.theme ? h('p', { class: 'board-theme' }, h('span', { class: 'tag' }, '이번 주 이야기'), ' ', t.theme) : null,
    cur ? memory.verseCard(cur) : h('div', { class: 'empty' }, h('p', { class: 'empty-big' }, '이번 주 말씀이 곧 올라와요.')),
    h('div', { class: 'board-todo' },
      t.tongdok ? h('button', { class: 'todo', type: 'button', onclick: () => { modal.close(); openHouse(() => tongdok.open(), 'tongdok'); } },
        h('b', {}, '오늘 통독'), h('span', {}, `${t.tongdok.ref} · ${t.tongdok.title}`), h('em', {}, t.tongdok.done ? '읽음' : '아직')) : null,
      t.qt ? h('button', { class: 'todo', type: 'button', onclick: () => { modal.close(); openHouse(() => qt.open()); } },
        h('b', {}, '오늘 묵상'), h('span', {}, `${t.qt.title}${t.qt_streak >= 2 ? ` · ${t.qt_streak}일째` : ''}`), h('em', {}, t.qt.done ? '마침' : '아직')) : null,
      t.copy ? h('button', { class: 'todo', type: 'button', onclick: () => { modal.close(); openHouse(() => copy.open()); } },
        h('b', {}, '이번 주 필사'), h('span', {}, t.theme || t.copy.ref), h('em', {}, t.copy.done ? '마침' : '아직')) : null,
      cur ? h('button', { class: 'todo', type: 'button', onclick: () => { modal.close(); openHouse(() => memory.open('practice', cur.id)); } },
        h('b', {}, '이번 주 암송'), h('span', {}, cur.ref), h('em', {}, cur.passed ? '도장' : cur.practice_count ? '연습 중' : '아직')) : null)));
}

async function openMaker(first, tab = null) {
  village.setPaused(true);
  $('#hud').hidden = true;
  $('#prompt').hidden = true;
  $('#sayPanel').hidden = true;
  const me = state.me;
  const wardrobe = !!state.features.wardrobe;
  const shop = wardrobe ? await loadShop() : null;
  // 작업복을 입고 있으면 벗고 꾸민다 (고른 옷이 보이게). 저장하면 내 옷 차림이 된다
  let result = await maker.open({ avatar: me.avatar ? { ...me.avatar, work: 0 } : defaultAvatar(), name: me.village_name || '', first,
    shop: { on: wardrobe, hair: !!state.features.hair, owned: (shop && shop.items) || {}, prices: (shop && shop.prices) || {}, story: !!state.features.story, locks: (shop && shop.locks) || {} }, tab });
  while (result) {
    try {
      const pet = state.me && state.me.pet, pets = state.me && state.me.pets;
      state.me = await rpc('kids_save_avatar', { p_token: token(), p_avatar: result.avatar, p_village_name: result.name });
      if (state.me && !('pet' in state.me)) { state.me.pet = pet; state.me.pets = pets; } else takeMyPets(state.me);
      break;
    } catch (e) {
      if (e.code === 'SESSION') { maker.close(); return sessionLost(); }
      maker.setError(message(e));
      result = await new Promise((resolve) => { maker.resolve = resolve; });
    }
  }
  maker.close();
  if (result) {
    village.setPlayer(state.me.avatar);
    village.setHome(state.me.village_name, normalizeAvatar(state.me.avatar));
    village.setMyName(state.me.village_name, state.me.teacher);
    if (net) net.send('av', {});
  }
  if (first && !result) return;
  if (first) return enterVillage(true);
  village.setPaused(false);
  updateHud();
  $('#hud').hidden = false;
  if (result) { village.celebrate(); toast('새 모습이 정말 잘 어울려요!'); }
}

function askLogout() {
  openSheet('마을에서 나가기', h('div', { class: 'talk' },
    h('p', {}, '다음에 또 놀러 와요! 함께 쓰는 태블릿이라면 꼭 나가기를 눌러 주세요.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-soft', type: 'button', onclick: () => modal.close() }, '더 있을래요'),
      h('button', { class: 'btn btn-red', type: 'button', onclick: logout }, '나가기'))), 'talk-sheet');
}

async function logout() {
  if (petUI) petUI.reset();
  modal.close();
  if (food) food.stop();
  if (oil) oil.reset();
  if (store_) store_.reset();
  if (career) career.reset();
  if (homeUI && village.atHome) { try { await homeUI.exit(); } catch (e) { /* 그대로 나간다 */ } }
  try { await rpc('kids_logout', { p_token: token() }); } catch (e) { /* 이미 끊겼어도 괜찮다 */ }
  state.token = null;
  state.me = null;
  store.del('token');
  setRain(0);
  showLogin();
}

function sessionLost() {
  modal.close();
  if (food) food.stop();
  state.token = null;
  store.del('token');
  showLogin();
  $('#loginErr').textContent = message({ code: 'SESSION' });
}

window.addEventListener('pagehide', () => stopNet());
boot();
