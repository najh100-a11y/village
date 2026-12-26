// 진숲 어린이 마을 — 직업마다 그 직업만 하는 일의 이름과 차례 (2026-12-27)
// 규칙과 숫자(하루 하나, 며칠, 자리 수, 등급)는 서버(sql/2026-12-27-jobwork.sql)가 정한다. 제빵사는 js/baker.js에 따로 있다.
// 직업 하나: { door 문 id, icon, title 창 제목, what 만드는 것, unit 세는 말, verse [말씀, 자리, 풀이], lead, invite(그 직업이 아닌 아이에게), pick(고르기 전 말),
//   items { id: { name, lv, about } }, sample 고르기 그림의 모양, svg(item, look, w), steps(id) 만드는 차례, full(item, look) 이름, state(w) 지금 모습, extra(w) 덧붙이는 이야기,
//   cheer { label, done, ok(w), toast(w, 이름) }, ready(made 창 글), note(conf), mission, news(이름, 만든 것), log }
import { HOUSES, houseSvg, houseName, ageText, birdOf } from './birdhouse-data.js';

const T = (o) => ({ engine: 'timing', n: 5, zone: 0.22, shrink: 0.015, speed: 0.8, miss: 2, ...o });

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
};
export const JOBWORK_IDS = Object.keys(JOBWORK);
export const jobworkDoor = (id) => JOBWORK_IDS.find((k) => JOBWORK[k].door === id) || null;
