// 진숲 어린이 마을 — 직업마다 그 직업만 하는 일의 이름과 차례 (2026-12-27)
// 규칙과 숫자(하루 하나, 며칠, 자리 수, 등급)는 서버(sql/2026-12-27-jobwork.sql)가 정한다. 제빵사는 js/baker.js에 따로 있다.
// 직업 하나: { door 문 id, icon, title 창 제목, what 만드는 것, unit 세는 말, verse [말씀, 자리, 풀이], lead, invite(그 직업이 아닌 아이에게), pick(고르기 전 말),
//   items { id: { name, lv, about } }, sample 고르기 그림의 모양(글자나 함수), svg(item, look, w), view 작은 그림에서 보일 곳, steps(id) 만드는 차례, full(item, look) 이름, state(w) 지금 모습, extra(w) 덧붙이는 이야기,
//   word { did, start, end, stuff } 만들다 대신 쓰는 말, cheer { label, done, ok(w), toast(w, 이름), sound 소리 }, ready(made 창 글), note(conf), mission, news(이름, 만든 것), log }
import { josa } from './ui.js';
import { HOUSES, houseSvg, houseName, ageText, birdOf } from './birdhouse-data.js';
import { LIGHTS, lightSvg, lightName } from './lights-data.js';
import { BALLOONS, balloonSvg, balloonName } from './balloon-data.js';
import { BOATS, boatSvg, boatName } from './boats-data.js';
import { PATHS9, pathSvg, pathName } from './path-data.js';
import { CARS, FIRST, carSvg, carName } from './garage-data.js';

const T = (o) => ({ engine: 'timing', n: 5, zone: 0.22, shrink: 0.015, speed: 0.8, miss: 2, ...o });

// 창에 한 줄씩 덧붙이는 차 이야기 (출처는 js/garage-data.js 머리말)
const CAR_TIPS = ['타이어 홈은 빗길에서 물을 빼 줘요.', '100원 동전을 거꾸로 꽂아 장군님 모자가 다 보이면 타이어를 갈 때예요.', '와이퍼로 닦아도 물 줄이 남으면 고무가 닳았다는 뜻이에요.', '멈출 때 끼익 소리가 나면 브레이크부터 살펴요.', '바퀴 너트 다섯 개는 별을 그리듯 건너편으로 옮겨 가며 조여요.'];

export const JOBWORK = {
  wood: {
    door: 'bird_tree', icon: '🐦', title: '새들의 나무', what: '새집', unit: '채', who: '목수', sample: '0-0', items: HOUSES, svg: houseSvg, full: houseName,
    verse: ['이는 모든 씨보다 작은 것이로되 자란 후에는 나물보다 커서 나무가 되매 공중의 새들이 와서 그 가지에 깃들이느니라', '마태복음 13장 32절', '예수님은 하나님 나라를 겨자씨에 빗대어 말씀하셨어요. 작은 씨가 자라 나무가 되고, 새들이 와서 가지에 쉬어요.'],
    lead: '목수가 만든 새집이 가지마다 걸려 있어요. 날마다 와서 어떤 새가 찾아왔는지 살펴봐요.',
    invite: '진숲 직업학교에서 목수 자격증을 따면 날마다 새집을 하나씩 지어 이 나무에 달 수 있어요.',
    pick: '오늘은 어떤 새집을 지을까요? 하루에 한 채를 지어요.', doneToday: '오늘 새집은 다 지었어요. 내일 또 지어요!', empty: '아직 새집이 없어요.', verb: '새집 짓기',
    steps: (id) => [
      { engine: 'ruler', name: '재고 자르기', items: HOUSES[id].cut, lead: '연필을 끌어 자의 눈금에 맞추고 금을 그어요.' },
      { engine: 'joint', name: '홈 맞추기', n: 3, cells: 4 + Math.min(1, HOUSES[id].lv), picks: HOUSES[id].lv > 1 ? 4 : 3, lead: '홈에 빈틈없이 들어갈 조각을 골라요.' },
      T({ name: '못 박기', art: 'nails', n: 6, zone: 0.2, speed: 0.85, btn: '🔨 쾅!', lead: '지붕이 날아가지 않게 못을 박아요. 바늘이 초록 칸에 올 때 눌러요.' }),
      { engine: 'paint', name: '색칠하기', item: id },
    ],
    state: ageText,
    extra: (w) => (w.age > 0 ? `${birdOf(w.id).name}: ${birdOf(w.id).fact}` : ''),
    cheer: { label: '🌾 모이 주기', done: '모이 줬어요', ok: () => true, toast: (w) => (w.age > 0 ? `${birdOf(w.id).name}가 짹짹 노래해요!` : '새가 찾아오라고 씨앗을 놓아두었어요.') },
    ready: '새들의 나무에 내 이름으로 걸었어요. 내일 다시 와서 어떤 새가 찾아왔는지 봐요.',
    note: (c, J) => `새집은 ${J.days}일 동안 걸려 있어요. 친구가 모이를 주면 지은 친구가 열매 ${c.pay}개를 받아요(한 채에 ${c.paymax}개까지). 마을에서는 하루하루가 빨리 가지만, 진짜 박새는 알을 12일에서 13일 품고 새끼를 16일에서 20일 길러요.`,
    fresh: (n) => `친구들이 내 새집에 모이를 주어서 열매 ${n}개를 받았어요!`,
    mission: ['마을 새집 짓기', '새들의 나무에 새집을 하나 달아요', '오늘 새집을 달았어요', '짓기'],
    news: (who, item) => `${who} 목수가 ${HOUSES[item].name}을 지었어요! 새들의 나무에 걸려 있어요.`,
    log: (item) => `🐦 ${HOUSES[item].name}을 지어 나무에 걸었어요`,
    more: '지을 수 있는 새집이 셋 늘었어요.',
  },
  car: {
    door: 'car_lot', icon: '🔧', title: '고친 차 마당', what: '고친 차', unit: '대', who: '정비사', sample: (id) => FIRST[id], items: CARS, view: '24 12 252 152', svg: carSvg, full: carName,
    word: { did: '고쳤어요', start: '고치기 시작', end: '다 고치면', stuff: '부품은' },
    verse: ['너희가 짐을 서로 지라 그리하여 그리스도의 법을 성취하라', '갈라디아서 6장 2절', '이웃이 힘들어하는 일을 함께 맡아 주라는 말씀이에요. 고장 난 차를 고쳐 주는 일도 이웃의 짐을 나누어 지는 일이에요.'],
    lead: '정비사가 고장을 찾아 고친 차가 줄지어 서 있어요. 다시 씽씽 달릴 차를 구경하고 빵빵 인사해요.',
    invite: '진숲 직업학교에서 자동차 정비사 자격증을 따면 날마다 차를 한 대씩 고쳐 이 마당에 세울 수 있어요.',
    pick: '오늘은 어떤 차를 고칠까요? 하루에 한 대를 고쳐요.', doneToday: '오늘 맡은 차는 다 고쳤어요. 내일 또 고쳐요!', empty: '아직 고친 차가 없어요.', verb: '차 고치기',
    steps: (id) => [
      { engine: 'clinic', name: '고장 찾기', item: id, n: CARS[id].lv > 1 ? 3 : 2 },
      { engine: 'nuts', name: '바퀴 끼우기' },
      { engine: 'wash', name: '세차하기', item: id },
      { engine: 'carpaint', name: '색칠하기', item: id },
    ],
    state: (w) => (w.age > 0 ? `고친 지 ${w.age}일 됐어요. 씽씽 잘 달려요.` : '오늘 고쳤어요. 반짝반짝해요.'),
    extra: (w) => CAR_TIPS[(Number(w.id) || 0) % CAR_TIPS.length],
    cheer: { label: '📣 빵빵 인사하기', done: '인사했어요', ok: () => true, sound: 'honk', toast: (w) => `${josa(CARS[w.item].name, '이', '가')} 불을 번쩍이며 빵빵 대답해요!` },
    ready: '고친 차 마당에 내 이름으로 세워 두었어요.',
    note: (c, J) => `고친 차는 ${J.days}일 동안 마당에 서 있어요. 친구가 빵빵 인사하면 고친 친구가 열매 ${c.pay}개를 받아요(한 대에 ${c.paymax}개까지). 진짜 차는 정비사 어른이 고쳐요. 엔진이나 브레이크를 혼자 만지면 안 돼요.`,
    fresh: (n) => `친구들이 내가 고친 차에 빵빵 인사해서 열매 ${n}개를 받았어요!`,
    mission: ['고장 난 차 고치기', '고장을 찾아 고치고 마당에 세워요', '오늘 차를 고쳤어요', '고치기'],
    news: (who, item) => `${who} 정비사가 ${josa(CARS[item].name, '을', '를')} 고쳤어요! 고친 차 마당에 서 있어요.`,
    log: (item) => `🔧 ${josa(CARS[item].name, '을', '를')} 고쳐 마당에 세웠어요`,
    more: '고칠 수 있는 차가 셋 늘었어요.',
  },
  power: {
    door: 'light_yard', icon: '💡', title: '별빛 마당', what: '별빛 장식', unit: '개', who: '전기 기술자', sample: '0-0', items: LIGHTS, view: '72 0 166 178', svg: lightSvg, full: lightName,
    word: { stuff: '전구와 전선은' },
    verse: ['이같이 너희 빛을 사람 앞에 비취게 하여 저희로 너희 착한 행실을 보고 하늘에 계신 너희 아버지께 영광을 돌리게 하라', '마태복음 5장 16절', '예수님은 제자를 세상의 빛이라고 부르셨어요. 우리가 착하게 살면 사람들이 그 빛을 보고 하나님을 찬양해요.'],
    lead: '전기 기술자가 전선을 잇고 전구를 달아 만든 불빛이 서 있어요. 밤에 오면 더 환해요.',
    invite: '진숲 직업학교에서 전기 기술자 자격증을 따면 날마다 불빛 장식을 하나씩 만들어 이 마당에 세울 수 있어요.',
    pick: '오늘은 어떤 불빛을 만들까요? 하루에 하나를 만들어요.', doneToday: '오늘 불빛은 다 만들었어요. 내일 또 만들어요!', empty: '아직 불빛 장식이 없어요.', verb: '불빛 만들기',
    steps: (id) => [
      { engine: 'conduct', name: '끊어진 곳 잇기', n: 2 },
      { engine: 'circuit', name: '전깃줄 잇기', cols: 4, rows: 3 + Math.min(1, LIGHTS[id].lv) + (LIGHTS[id].lv > 1 ? 1 : 0) },
      { engine: 'bulbs', name: '전구 달기', n: 1 + Math.min(1, LIGHTS[id].lv), easy: LIGHTS[id].lv < 1 },
      { engine: 'lightpaint', name: '불빛 고르기', item: id },
    ],
    state: (w) => (w.age > 0 ? `${w.age}일째 마당을 비추고 있어요.` : '오늘 불을 켰어요.'),
    cheer: { label: '✨ 불빛 춤추게 하기', done: '춤췄어요', ok: () => true, toast: (w) => `${LIGHTS[w.item].name}이 반짝반짝 춤을 춰요!` },
    ready: '별빛 마당에 내 이름으로 세웠어요. 밤에 다시 와서 보면 더 환해요.',
    note: (c, J) => `불빛은 ${J.days}일 동안 서 있어요. 친구가 불빛을 춤추게 하면 만든 친구가 열매 ${c.pay}개를 받아요(하나에 ${c.paymax}개까지). 마을 불빛은 집 콘센트와 달라요. 진짜 전기 일은 어른 기술자가 해요.`,
    fresh: (n) => `친구들이 내 불빛을 춤추게 해서 열매 ${n}개를 받았어요!`,
    mission: ['별빛 장식 만들기', '별빛 마당에 불빛을 하나 세워요', '오늘 불빛을 세웠어요', '만들기'],
    news: (who, item) => `${who} 전기 기술자가 ${LIGHTS[item].name}을 켰어요! 별빛 마당에서 반짝여요.`,
    log: (item) => `💡 ${LIGHTS[item].name}을 만들어 별빛 마당에 세웠어요`,
    more: '만들 수 있는 불빛이 셋 늘었어요.',
  },
  build: {
    door: 'pattern_road', icon: '🧱', title: '무늬 길', what: '무늬 길', unit: '칸', who: '길 닦는 사람', sample: (id) => PATHS9[id].look, items: PATHS9, view: '66 2 178 178', svg: pathSvg, full: pathName,
    word: { did: '깔았어요', start: '길 깔기', end: '다 깔면', stuff: '모래와 돌은' },
    verse: ['외치는 자의 소리여 가로되 너희는 광야에서 여호와의 길을 예비하라 사막에서 우리 하나님의 대로를 평탄케 하라', '이사야 40장 3절', '하나님이 오시는 길을 곧고 판판하게 닦으라는 말씀이에요. 마태복음은 세례 요한이 바로 이 소리였다고 알려 줘요. 요한은 예수님이 오시기 전에 사람들 마음을 준비시켰어요.'],
    lead: '길 닦는 사람이 돌을 맞추어 깐 길이에요. 한 칸마다 무늬가 달라요.',
    invite: '진숲 직업학교에서 길 닦는 사람 자격증을 따면 날마다 내가 그린 무늬로 길을 한 칸씩 깔 수 있어요.',
    pick: '오늘은 어떤 돌로 길을 깔까요? 하루에 한 칸을 깔아요.', doneToday: '오늘 깔 길은 다 깔았어요. 내일 또 깔아요!', empty: '아직 깔아 놓은 길이 없어요.', verb: '길 깔기',
    steps: (id) => { const lv = PATHS9[id].lv; return [
      { engine: 'level', name: '수평 맞추기', n: 2 + (lv > 1 ? 1 : 0) },
      { engine: 'lay', name: '돌 끼워 맞추기', cols: lv > 1 ? 6 : 5, rows: lv ? 4 : 3 },
      { engine: 'pathpaint', name: '무늬 놓기', item: id },
      { engine: 'tamp', name: '다지기', item: id },
    ]; },
    state: (w) => (w.age > 0 ? `${w.age}일째 친구들이 밟고 다녀요.` : '오늘 막 다진 새 길이에요.'),
    cheer: { label: '👣 무늬 밟으며 뛰기', done: '뛰어 봤어요', ok: () => true, toast: (w) => `통통통! ${PATHS9[w.item].name} 위를 신나게 뛰었어요!` },
    ready: '진숲 건설 앞 길에 내 이름으로 놓았어요. 이제 누구나 밟고 지나가요.',
    note: (c, J) => `깐 길은 ${J.days}일 동안 놓여 있어요. 친구가 무늬를 밟으며 뛰면 길을 깐 친구가 열매 ${c.pay}개를 받아요(한 칸에 ${c.paymax}개까지).`,
    fresh: (n) => `친구들이 내가 깐 길에서 뛰어놀아 열매 ${n}개를 받았어요!`,
    mission: ['무늬 길 깔기', '진숲 건설 앞에 길을 한 칸 깔아요', '오늘 길을 한 칸 깔았어요', '깔기'],
    news: (who, item) => `${who} 길 닦는 사람이 ${josa(PATHS9[item].name, '을', '를')} 깔았어요! 진숲 건설 앞에서 밟아 봐요.`,
    log: (item) => `🧱 ${josa(PATHS9[item].name, '을', '를')} 한 칸 깔았어요`,
    more: '깔 수 있는 길이 셋 늘었어요.',
  },
  ship: {
    door: 'boat_dock', icon: '⛵', title: '새 배 나루', what: '새 배', unit: '척', who: '배 만드는 사람', sample: (id) => BOATS[id].look, items: BOATS, view: '50 0 210 170', svg: boatSvg, full: boatName,
    word: { did: '띄웠어요', start: '배 짓기', end: '다 지으면', stuff: '나무와 돛은' },
    verse: ['저희가 평온함을 인하여 기뻐하는 중에 여호와께서 저희를 소원의 항구로 인도하시는도다', '시편 107편 30절', '큰 물결을 만난 뱃사람들이 하나님께 부르짖자 바다가 잔잔해졌어요. 하나님은 그 사람들을 가고 싶던 항구까지 데려다주셨어요.'],
    lead: '배 만드는 사람이 지은 배가 물에 떠 있어요. 물결을 따라 흔들려요.',
    invite: '진숲 직업학교에서 배 만드는 사람 자격증을 따면 날마다 새 배를 한 척씩 지어 이 나루에 띄울 수 있어요.',
    pick: '오늘은 어떤 배를 지을까요? 하루에 한 척을 지어요.', doneToday: '오늘 배는 다 지었어요. 내일 또 지어요!', empty: '아직 떠 있는 배가 없어요.', verb: '배 짓기',
    steps: (id) => { const lv = BOATS[id].lv; return [
      { engine: 'leak', name: '틈 메우기', n: 6 + lv * 2 },
      { engine: 'trim', name: '짐 균형 맞추기', n: 1 + Math.min(1, lv), hard: lv > 1 },
      { engine: 'loadline', name: '알맞게 싣기', n: 1 + (lv > 1 ? 1 : 0) },
      { engine: 'boatpaint', name: '색 고르기', item: id },
    ]; },
    state: (w) => (w.age > 0 ? `${w.age}일째 나루에 떠 있어요.` : '오늘 물에 띄웠어요.'),
    cheer: { label: '👋 손 흔들어 주기', done: '손 흔들었어요', ok: () => true, sound: 'toot', toast: (w) => `뿌우! ${josa(BOATS[w.item].name, '이', '가')} 물결을 일으키며 대답했어요!` },
    ready: '새 배 나루에 내 이름을 달고 떠 있어요. 조선소 마당 끝 널길에서 볼 수 있어요.',
    note: (c, J) => `새 배는 ${J.days}일 동안 떠 있어요. 친구가 손을 흔들면 배를 지은 친구가 열매 ${c.pay}개를 받아요(한 척에 ${c.paymax}개까지).`,
    fresh: (n) => `친구들이 내 배에 손을 흔들어 주어 열매 ${n}개를 받았어요!`,
    mission: ['새 배 짓기', '새 배 나루에 배를 한 척 띄워요', '오늘 배를 한 척 띄웠어요', '짓기'],
    news: (who, item) => `${who} 배 만드는 사람이 ${josa(BOATS[item].name, '을', '를')} 띄웠어요! 새 배 나루에서 손을 흔들어 줘요.`,
    log: (item) => `⛵ ${josa(BOATS[item].name, '을', '를')} 지어 나루에 띄웠어요`,
    more: '지을 수 있는 배가 셋 늘었어요.',
  },
  oil: {
    door: 'balloon_field', icon: '🎈', title: '열기구 들판', what: '열기구', unit: '개', who: '정유 기술자', sample: (id) => BALLOONS[id].look, items: BALLOONS, view: '50 0 210 170', svg: balloonSvg, full: balloonName,
    word: { did: '띄웠어요', start: '열기구 띄우기', end: '다 띄우면', stuff: '가스와 천은' },
    verse: ['하늘이 하나님의 영광을 선포하고 궁창이 그 손으로 하신 일을 나타내는도다', '시편 19편 1절', "'궁창'은 넓고 넓은 하늘이에요. 하늘을 올려다보면 그 하늘을 지으신 하나님이 얼마나 크신지 알 수 있어요."],
    lead: '정유 기술자가 띄운 열기구가 줄에 매여 둥실둥실 떠 있어요.',
    invite: '진숲 직업학교에서 정유 기술자 자격증을 따면 날마다 열기구를 하나씩 띄울 수 있어요.',
    pick: '오늘은 어떤 열기구를 띄울까요? 하루에 하나를 띄워요.', doneToday: '오늘 열기구는 다 띄웠어요. 내일 또 띄워요!', empty: '아직 떠 있는 열기구가 없어요.', verb: '열기구 띄우기',
    steps: (id) => { const lv = BALLOONS[id].lv; return [
      { engine: 'gasfill', name: '가스통 채우기', n: 2 + (lv > 1 ? 1 : 0) },
      { engine: 'inflate', name: '바람 넣고 세우기', item: id, n: 5 },
      { engine: 'windfly', name: '바람 타고 별 모으기', item: id, n: 3 + lv, easy: lv < 1 },
      { engine: 'balloonpaint', name: '색 고르기', item: id },
    ]; },
    state: (w) => (w.age > 0 ? `${w.age}일째 들판 위에 떠 있어요.` : '오늘 하늘로 띄웠어요.'),
    cheer: { label: '🔥 불 켜 주기', done: '불을 켜 줬어요', ok: () => true, sound: 'whoosh', toast: (w) => `화르륵! ${josa(BALLOONS[w.item].name, '이', '가')} 하늘 높이 올랐어요!` },
    ready: '열기구 들판에 내 이름을 달고 떠 있어요. 숨바꼭질 숲 큰길 옆 풀밭에서 볼 수 있어요.',
    note: (c, J) => `열기구는 ${J.days}일 동안 떠 있어요. 친구가 불을 켜 주면 열기구를 띄운 친구가 열매 ${c.pay}개를 받아요(하나에 ${c.paymax}개까지). 진짜 버너와 가스통은 어른만 다뤄요.`,
    fresh: (n) => `친구들이 내 열기구에 불을 켜 주어 열매 ${n}개를 받았어요!`,
    mission: ['열기구 띄우기', '열기구 들판에 하나를 띄워요', '오늘 열기구를 띄웠어요', '띄우기'],
    news: (who, item) => `${who} 정유 기술자가 ${josa(BALLOONS[item].name, '을', '를')} 띄웠어요! 열기구 들판에서 올려다봐요.`,
    log: (item) => `🎈 ${josa(BALLOONS[item].name, '을', '를')} 하늘에 띄웠어요`,
    more: '띄울 수 있는 열기구가 셋 늘었어요.',
  },
};
export const JOBWORK_IDS = Object.keys(JOBWORK);
export const jobworkDoor = (id) => JOBWORK_IDS.find((k) => JOBWORK[k].door === id) || null;
