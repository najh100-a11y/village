// 진숲 어린이 마을 — 집마다 쓰는 "먼저 해낸 친구들" 판, 반응 단추, 가이드
import { h, toast, josa } from './ui.js';
import { message } from './api.js';
import { drawFaceIcon, normalizeAvatar } from './face.js';
import { REWARD } from './economy.js';

export const REACTIONS = [
  ['clap', '👏', '박수'],
  ['heart', '❤️', '좋아요'],
  ['pray', '🙏', '기도할게'],
  ['metoo', '💪', '나도 할래'],
];

export const GUIDES = {
  memory: {
    title: '말씀 외우기는 이렇게 해요',
    lead: '이번 주 말씀을 일주일 동안 마음에 담아요.',
    steps: [
      ['소리 내어 세 번', '말씀을 천천히, 소리 내어 세 번 읽어요. 장과 절도 같이 읽어요.'],
      ['빈칸 채우기', '빠진 낱말을 찾아 넣으면서 말씀을 떠올려요.'],
      ['순서대로 놓기', '낱말을 처음부터 차례대로 놓아 보면 거의 다 외운 거예요.'],
      ['날마다 한 번', '하루에 한 번씩 연습하면 일주일 뒤에는 술술 나와요.'],
      ['빨간 도장 받기', '같은 말씀을 세 번 연습하거나 90점 이상 받으면 빨간 도장이 찍혀요. 선생님 앞에서 외워도 도장을 받아요!'],
    ],
  },
  qt: {
    title: '묵상은 이렇게 해요',
    lead: '묵상은 하나님 말씀을 천천히 읽고, 그 말씀에 머물고, 하나님께 이야기하는 시간이에요. 교회는 아주 오래전부터 이렇게 말씀을 읽어 왔어요. 이것을 렉시오 디비나(거룩한 읽기)라고 불러요.',
    steps: [
      ['읽어요', '"하나님, 말씀해 주세요." 하고 짧게 기도한 뒤, 오늘 말씀을 천천히 두 번 읽어요. 한 번은 소리 내어 읽어도 좋아요.'],
      ['머물러요', '마음에 닿은 낱말이나 말 하나를 눌러 골라요. 그 말을 마음속으로 몇 번 되뇌어 봐요.'],
      ['생각해요', '짧은 해설을 읽고, 질문에 내 생각을 한두 줄 써요. 정답이 하나만 있는 건 아니에요.'],
      ['기도해요', '고른 말을 넣어 하나님께 내 마음을 이야기해요.'],
      ['쉬어요', '잠깐 조용히 하나님과 함께 있어요. 그리고 오늘 해 볼 일 하나를 정해요.'],
    ],
  },
  // 통독 (2026-12-26): 2027년 1월 1일부터 필사 대신
  tongdok: {
    title: '통독은 이렇게 해요',
    lead: '통독은 성경을 처음부터 끝까지 이어서 읽는 거예요. 올해는 온 교회가 날마다 같은 말씀을 함께 읽어요.',
    steps: [
      ['이야기를 읽어요', '오늘 온 교회가 읽는 말씀을 이야기로 간추렸어요. 귀로 듣고 싶으면 들어 보기를 눌러요.'],
      ['하나님 나라를 찾아요', '돋보기에는 오늘 말씀이 하나님 나라 이야기와 어떻게 이어지는지 적어 두었어요.'],
      ['물음에 답해요', '쉬운 물음 하나에 답하면 등대에 불이 켜져요. 틀려도 다시 고를 수 있어요.'],
      ['이어서 묵상해요', '오늘 말씀 가운데 한두 절에 머물러요. 묵상까지 마치면 놀이가 열려요.'],
      ['성경책도 펴 봐요', '가족과 함께 성경책으로 다 읽었다면 알려 주세요. 하루를 빠뜨려도 괜찮아요. 다음 날부터 다시 읽으면 돼요.'],
    ],
  },
  copy: {
    title: '필사는 이렇게 해요',
    lead: '주마다 하나님 나라 이야기 한 편을 읽고 한 글자씩 따라 쓰며 마음에 새겨요. 성경의 이야기들은 모두 하나의 큰 이야기로 이어져 있어요.',
    steps: [
      ['먼저 읽어요', '이번 주 이야기를 처음부터 끝까지 한 번 읽어요. 지난 이야기와 어떻게 이어지는지도 떠올려 봐요.'],
      ['한 문단씩 천천히', '화면에 손가락으로 따라 쓰거나, 공책에 연필로 한 문단씩 써요. 공책에 썼다면 사진을 찍어 올려도 돼요.'],
      ['예쁘게보다 정성껏', '글씨가 삐뚤어도 괜찮아요. 천천히 마음을 담아 써요.'],
      ['나눠 써도 돼요', '하루에 다 못 써도 괜찮아요. 일주일 동안 나눠 써요.'],
      ['한 줄 느낌', '다 쓰고 나면 마음에 남은 말을 한 줄로 적어요.'],
    ],
  },
  // 열매 은행 (2026-12-06). 숫자(이율, 적금 보너스)는 선생님이 바꿀 수 있어서 안내에는 적지 않고 은행 화면에 보여 준다
  bank: {
    title: '열매 은행은 이렇게 써요',
    lead: '말씀 활동으로 모은 열매를 맡기고, 꾸준히 모으고, 친구들과 함께 나눠요.',
    steps: [
      ['보통 예금', '열매를 넣고 빼는 건 언제든 돼요. 한 주 내내 맡겨 둔 열매에 매주 일요일 이자가 붙고, 다음 주에는 이자에도 이자가 붙어요.'],
      ['적금', '매주 같은 수의 열매를 넣어요. 정해진 주만큼 다 넣으면 넣은 열매에 보너스를 더해 찾아요.'],
      ['나눔 통장', '마을 친구들과 함께 열매를 모아요. 목표를 채우면 마을에 모두를 위한 것이 생겨요.'],
      ['맡겨 주신 것을 잘 돌봐요', '마태복음 25장 달란트 비유(27절)에서 주인은 맡긴 돈을 은행에 두었다가 이자라도 받게 했어야 한다고 말해요. 하나님이 주신 것을 잘 돌보고 나누는 사람을 청지기라고 해요.'],
      ['진짜 은행은 달라요', '진짜 은행의 이자는 마을 은행보다 훨씬 작아요. 마을 은행은 모으고 나누는 연습을 하는 곳이에요.'],
    ],
  },
  // 주식 창구 (2026-12-09). 배당 몫과 한 친구가 가질 주식 수는 선생님이 바꿀 수 있어서 창구 화면에 보여 준다
  stocks: {
    title: '주식 창구는 이렇게 써요',
    lead: '마을 회사 일곱 곳의 주식을 열매로 사고팔아요. 주식을 가지면 그 회사의 주주가 돼요.',
    steps: [
      ['주식 값', '회사가 열매를 잘 벌면 오르고, 손해를 보면 내려요. 사려는 쪽이 많으면 오르고, 팔려는 쪽이 많으면 내려요. 다른 마을도 사고팔아요.'],
      ['배당', '회사가 이익을 낸 날 밤에 이익의 일부를 주식 수대로 나눠 받아요. 조금씩 쌓였다가 1개가 되면 열매로 들어와요.'],
      ['사흘 기다리기', '산 주식은 사흘(72시간)이 지나야 팔 수 있어요. 서두르지 않고 회사를 지켜봐요.'],
      ['여는 시간', '날마다 아침 7시부터 밤 10시까지 열어요.'],
      ['손해도 날 수 있어요', '산 값보다 내려서 열매를 덜 받을 수도 있어요. 한 회사에만 몰아 두지 말고 나눠 둬요.'],
    ],
  },
  tithe: {
    title: '청지기 헌금은 이렇게 해요',
    lead: '우리가 가진 모든 것은 하나님이 주셨어요. 그 가운데 십분의 일을 감사하며 하나님께 드려요.',
    steps: [
      ['십일조', '이번 주(주일부터 토요일까지) 번 열매의 10분의 1을 단추 하나로 드려요. 10개를 벌면 1개, 25개를 벌면 2개예요. 지난주 몫이 남아 있으면 함께 드려요.'],
      ['번 열매', '말씀 활동, 팔기, 항구 주문, 놀이에서 받은 열매예요. 은행에서 꺼낸 열매와 친구가 준 선물은 빼요.'],
      ['은밀하게', '누가 얼마를 드렸는지는 친구들에게 보이지 않아요. 하나님은 다 아세요.'],
      ['하나님 나라의 일', '하나님 나라는 정의로운 일을 이루어 가고, 사랑을 나누는 일을 넓혀 가는 거예요. 그 일에 삶을 드린 사람들의 삶과 사역을 돕는 것도 하나님 나라의 일이에요. 게시판에서 이런 일들을 알고 함께 기도해요. 마을 열매는 진짜 돈이 아니라서 그곳에 보내지지는 않아요.'],
      ['청지기', '"각각 은사를 받은대로 하나님의 각양 은혜를 맡은 선한 청지기 같이 서로 봉사하라" (베드로전서 4장 10절). 청지기는 주인이 맡긴 것을 잘 돌보는 사람이에요.'],
    ],
  },
  field: {
    title: '마을 들판은 이렇게 써요',
    lead: '들판의 땅을 사거나 빌려서 농사를 지어요. 거둔 것은 수확 바구니에 담겨요.',
    steps: [
      ['땅', '들판 관리소에서 땅을 사거나 빌려요. 산 땅은 계속 내 땅이고, 빌린 땅은 7일마다 빌리는 값을 내요. 값은 관리소에 적혀 있어요.'],
      ['농사 차례', '밭은 땅 갈기, 씨 뿌리기, 물 주기, 김매기, 거두기. 논은 땅 갈기, 물 대기, 모내기, 논물 관리(중간 물떼기, 다시 물 대기), 김매기, 거두기 전 물 빼기, 거두기예요.'],
      ['도구', '괭이, 물뿌리개, 낫은 한 줄씩 일하고 경운기, 스프링클러, 콤바인은 한 칸을 한 번에 해요. 농기구 가게에서 사거나 하루씩 빌려요.'],
      ['잘 가꾸면', '물을 넉넉히 주고, 비료를 주고, 잡초를 뽑으면 더 많이 거둬요.'],
      ['자라게 하시는 분', '"그런즉 심는 이나 물주는 이는 아무 것도 아니로되 오직 자라나게 하시는 하나님 뿐이니라" (고린도전서 3장 7절)'],
    ],
  },
  works: {
    title: '마을 일터는 이렇게 일해요',
    lead: '마을에는 진숲 목공소, 진숲 전력, 진숲 자동차, 진숲 건설, 진숲 조선소, 진숲 정유가 있어요. 마을에 일이 생기면 가서 일하고 품삯을 받아요.',
    steps: [
      ['일감', '대구에 진짜로 센 바람이 불면 큰길 벤치와 나무 다리, 배가 다치고, 큰비가 오면 길이 패요. 아침마다 낡은 곳도 생기고, 탈것이 팔리면 자동차 조립 주문이 들어와요. \'오늘 미션\'의 마을 일자리, 지도, 알림판에서 어디인지 봐요.'],
      ['세 단계', '일은 모두 세 단계예요. 한 친구는 한 일에서 한 단계만 할 수 있어서, 세 친구가 하나씩 이어서 해야 끝나요. 다른 나라 수출 주문도 있어요.'],
      ['일하기', '표시가 있는 곳에 가서 단계마다 놀이로 일해요. 바늘이 초록 칸에 올 때 누르기, 차례대로 시간 안에 하기, 꾹 눌러 알맞게 채우기, 시간 안에 닦기, 재빨리 누르기가 있어요. 실수가 많거나 시간이 다 되면 그 단계를 처음부터 다시 해요.'],
      ['품삯', '한 단계를 마칠 때마다 그 회사가 품삯 열매를 줘요. 한 일에서는 한 단계만 하지만, 다른 일은 하루에 얼마든지 할 수 있어요.'],
      ['회사 통장', '회사마다 통장이 있어요. 물건과 전기를 팔아 번 열매로 품삯과 전기 값을 내고, 이익이 남으면 나눔 통장에 내요. 마을 물가판에서 회사들의 장사를 한눈에 봐요.'],
    ],
  },
  turtle: {
    title: '바다거북 나루는 이렇게 써요',
    lead: "푸른바다거북 친구가 있으면 여기서 거북 등에 타고 마을 둘레 바다를 헤엄쳐요. 바다거북은 열매 상점 '특별한 친구' 칸에 있어요.",
    steps: [
      ['헤엄치기', '조종간을 옆으로 끌면 돌고, 아래로 끌면 잠수, 위로 끌면 떠올라요. 거북 단추를 누르고 있으면 빨리 헤엄쳐요.'],
      ['숨', '사람은 물속에서 숨을 쉴 수 없어서 바닷속에서는 숨 막대가 줄어요. 다 줄면 저절로 물 위로 올라가고, 물 위에서 금방 다시 차요.'],
      ['바다 친구 도감', '바닷속에서 산호, 잘피, 해파리, 물고기 떼, 불가사리, 문어, 해마를 만나고, 물 위에서는 돌고래를 만나요. 만난 친구는 도감에 남아요.'],
      ['바다 쓰레기', '떠다니는 비닐봉지, 페트병, 깡통에 가까이 가면 주워요. 마을 친구들이 함께 주운 수도 볼 수 있어요.'],
      ['놀이 마당처럼', '그날 말씀 활동을 해야 바다에 나갈 수 있어요.'],
    ],
  },
  snow: {
    title: '진숲 스키장은 이렇게 놀아요',
    lead: '문으로 가는 섬에 눈 덮인 산이 솟아 있어요. 리프트를 타고 올라가 스키와 스노보드를 타고, 썰매장에서는 숲 친구들과 경주해요.',
    steps: [
      ['스키 산', '토끼, 사슴, 독수리 슬로프를 내려가요. 깃발 회전, 활강, 점프 놀이터, 하프파이프, 스키점프에도 도전해요.'],
      ['썰매장', '눈썰매 경주를 하고, 튜브를 타며 눈꽃을 모으고, 봅슬레이와 루지, 스켈레톤으로 얼음길을 달려요.'],
      ['장비', '모든 장비를 그냥 빌려 타요. 스키 하우스에서 내 장비를 사면 색과 무늬를 골라 꾸밀 수 있어요.'],
      ['기록과 배지', '종목마다 이번 주 으뜸이 기록판에 올라가요. 겨울 배지 아홉 개도 모아 봐요.'],
      ['놀이 마당처럼', '그날 말씀 활동을 해야 탈 수 있어요.'],
    ],
  },
  surf: {
    title: '진숲 서핑 해변은 이렇게 놀아요',
    lead: '문으로 가는 섬에 파도가 끊임없이 밀려와요. 보드를 빌리거나 사서 파도를 골라 타고, 통 속도 지나가 봐요.',
    steps: [
      ['보드', '스펀지 보드는 그냥 빌려 타요. 서핑 가게에서 보드를 사면 내 보드가 되고, 색과 무늬도 골라요.'],
      ['파도 고르기', '바다에 앉아 다가오는 파도를 보고 골라요. 작은 파도부터 타 보고 큰 파도에 도전해요.'],
      ['타기', '빠르게 저어 파도를 잡고, 파도가 밀면 벌떡 일어서요. 조종간을 위아래로 끌며 달려요.'],
      ['점수와 배지', '파도 하나마다 10점 만점으로 점수를 받아요. 친구마다 가장 높은 파도가 기록판에 올라가요.'],
      ['놀이 마당처럼', '그날 말씀 활동을 해야 바다에 나갈 수 있어요.'],
    ],
  },
  air: {
    title: '진숲 비행장은 이렇게 써요',
    lead: '시내에서 북서쪽 큰길을 따라가면 비행장이 있어요. 비행기를 타고 섬 하늘을 마음껏 날고, 곡예도 하고, 고리 코스 기록에 도전해요.',
    steps: [
      ['빌려 타기', '격납고에서 비행기를 골라 열매를 조금 내고 정해진 시간 동안 날아요. 놀이 마당처럼 그날 말씀 활동을 해야 날 수 있어요.'],
      ['사기', '비행기를 사면 내 비행기가 되어 격납고에 세워져요. 값은 비싸지만 언제든 공짜로 마음껏 날 수 있고, 좋아하는 색으로 칠할 수 있어요.'],
      ['쉬운 비행과 진짜 비행', '처음에는 쉬운 비행으로 날아 봐요. 손을 떼면 날개가 수평으로 돌아오고 땅에 부딪히기 전에 기수를 들어 줘요.'],
      ['조종간 고르기', '날기 전에 격납고에서 골라요. 진짜 비행기처럼 아래로 당기면 올라가게 할 수도 있고, 위로 밀면 올라가게 할 수도 있어요.'],
      ['곡예와 배지', '공중제비(루프), 옆으로 한 바퀴(롤), 거꾸로 날기를 해 보고, 글라이더로 상승 기류를 타고, 수상비행기로 바다에 내려 봐요. 할 때마다 배지를 받아요.'],
      ['관제탑', '고리 코스 기록판과 내 배지는 관제탑에서 봐요.'],
    ],
  },
  trade: {
    title: '무역 항구는 이렇게 써요',
    lead: '다른 마을에서 배가 와서 우리 마을 밭에서 거둔 채소와 꽃, 우리가 구운 빵을 사 가요.',
    steps: [
      ['배 주문', '날마다 다른 마을 배 네 척이 주문을 내요(넷째 배는 빵을 사요. 빵 하나에 빵집 값보다 1개 많은 열매를 줘요). 마을 친구들이 함께 채워요. 보낼 때마다 처음 값으로 열매를 받고, 다 채우면 함께 보낸 친구 모두가 열매를 더 받아요.'],
      ['오늘 시세', '같은 것을 그날 마을에서 많이 팔수록 열매 1개에 더 많이 내야 해요. 팔려는 것이 많아지면 값이 내려가는 거예요. 다음 날이면 처음 값으로 돌아가요.'],
      ['하루 한도', '열매 상점과 항구에서 팔아 받는 열매를 합쳐 하루에 받을 수 있는 수가 정해져 있어요. 주문을 다 채워 받는 열매는 따로예요.'],
      ['기억해요', '"네 하나님 여호와를 기억하라 그가 네게 재물 얻을 능을 주셨음이라" (신명기 8장 18절 앞부분). 땀 흘려 일하는 힘도 하나님이 주셨어요.'],
    ],
  },
};

export function guideCard(kind, { compact = false, extra = null } = {}) {
  const g = GUIDES[kind];
  const steps = extra ? [...g.steps, extra] : g.steps;
  return h('section', { class: 'guide' + (compact ? ' compact' : '') },
    h('h3', {}, g.title),
    h('p', { class: 'guide-lead' }, g.lead),
    h('ol', { class: 'guide-steps' }, steps.map(([t, d]) => h('li', {}, h('b', {}, t), h('span', {}, d)))));
}
// 필사 공책 사진 열매 안내 (서버가 준비되었을 때만 보여 준다)
export const copyPhotoStep = () => [`공책 사진은 열매 ${REWARD.photo}개`, `공책에 손으로 다 쓰고 사진을 찍어 올리면 그 주 필사 열매가 모두 ${REWARD.photo}개예요. 화면에 따라 쓰거나 공책 체크로 마치면 ${REWARD.copy}개예요.`];

// 처음 들어온 집이면 가이드를 먼저 보여 준다 (기기마다 한 번)
export function firstVisit(kind) {
  const key = `kv.guide.${kind}`;
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, '1');
  } catch (e) { return false; }
  return true;
}

export function face(avatar) {
  const cv = h('canvas', { width: 80, height: 80, class: 'fb-face', 'aria-hidden': 'true' });
  drawFaceIcon(cv, normalizeAvatar(avatar));
  return cv;
}

function timeLabel(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours() < 12 ? '오전' : '오후'} ${((d.getHours() + 11) % 12) + 1}시 ${String(d.getMinutes()).padStart(2, '0')}분`;
}

export function reactionBar(entry, { kind, key, rpc, getToken, onSessionLost }) {
  const counts = { ...(entry.reactions && entry.reactions.counts) };
  const mine = new Set((entry.reactions && entry.reactions.mine) || []);
  const bar = h('div', { class: 'rx' + (entry.me ? ' mine' : '') });
  const draw = () => {
    bar.replaceChildren(...REACTIONS.filter(([id]) => !entry.me || counts[id]).map(([id, emo, label]) => {
      const n = counts[id] || 0;
      if (entry.me) {
        return n ? h('span', { class: 'rx-got', title: label }, emo, h('b', {}, String(n))) : null;
      }
      return h('button', {
        class: 'rx-btn', type: 'button', 'aria-pressed': String(mine.has(id)), title: label,
        onclick: async (e) => {
          const on = !mine.has(id);
          e.currentTarget.disabled = true;
          try {
            const r = await rpc('kids_react', { p_token: getToken(), p_kind: kind, p_target: entry.child || entry.id, p_key: entry.key || key, p_reaction: id, p_on: on });
            Object.keys(counts).forEach((k) => delete counts[k]);
            Object.assign(counts, r.counts || {});
            mine.clear();
            (r.mine || []).forEach((m) => mine.add(m));
            if (on) toast({
              clap: `${entry.name}에게 박수를 보냈어요`,
              heart: `${entry.name}에게 마음을 보냈어요`,
              pray: `${josa(entry.name, '을', '를')} 위해 기도할게요`,
              metoo: `${entry.name}처럼 나도 해 볼래요!`,
            }[id]);
          } catch (err) {
            if (err.code === 'SESSION') return onSessionLost();
            toast(message(err));
          }
          draw();
        },
      }, h('span', { class: 'rx-emo' }, emo), h('span', { class: 'rx-label' }, label), n ? h('b', {}, String(n)) : null);
    }));
    if (entry.me && !bar.children.length) bar.append(h('span', { class: 'rx-none' }, '친구들의 응원을 기다려요'));
  };
  draw();
  return bar;
}

// entries: [{id, name, avatar, me, at, text, private, hidden, passed, count, reactions}]
export function friendBoard({ title, empty, entries, kind, key, rpc, getToken, onSessionLost, badge, extra }) {
  const wrap = h('section', { class: 'fboard' },
    h('div', { class: 'sub-head' }, h('h3', {}, title), h('p', {}, entries.length ? `${entries.length}명` : '')));
  if (!entries.length) {
    wrap.append(h('p', { class: 'fb-empty' }, empty));
    return wrap;
  }
  const list = h('ol', { class: 'fb-list' });
  entries.forEach((e, i) => {
    const rank = i < 3 ? h('span', { class: `fb-rank r${i + 1}`, title: `${i + 1}번째` }, String(i + 1)) : h('span', { class: 'fb-rank' }, String(i + 1));
    let body = null;
    if (e.text) body = h('p', { class: 'fb-text' }, e.word ? h('span', { class: 'fb-word' }, `마음에 닿은 말 · ${e.word}`) : null, e.text);
    else if (e.hidden && e.me) body = h('p', { class: 'fb-note' }, '선생님이 이 글을 친구들에게 보이지 않게 해 두었어요.');
    else if (e.private) body = h('p', { class: 'fb-note' }, e.me ? '나만 보기로 했어요.' : '글은 나만 보기로 했대요.');
    list.append(h('li', { class: 'fb-item' + (e.me ? ' me' : '') },
      rank,
      face(e.avatar),
      h('div', { class: 'fb-main' },
        h('div', { class: 'fb-name' }, e.name, e.me ? h('span', { class: 'tag tag-soft' }, '나') : null, badge ? badge(e) : null,
          h('span', { class: 'fb-time' }, timeLabel(e.at))),
        body,
        extra ? extra(e) : null,
        reactionBar(e, { kind, key, rpc, getToken, onSessionLost }))));
  });
  wrap.append(list);
  return wrap;
}

// 이야기(필사)는 절 번호 없이 문단으로 쓴다
export const isStory = (passage) => Array.isArray(passage) && passage.length > 0 && passage.every((v) => !v.n);
export function passageBlock(passage) {
  if (isStory(passage)) return h('div', { class: 'passage story' }, passage.map((v) => h('p', {}, v.t)));
  return h('div', { class: 'passage' }, passage.map((v) => h('p', {}, h('sup', {}, v.n), v.t)));
}

export function dayLabel(iso) {
  const d = new Date(iso + 'T00:00:00');
  const w = ['주일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][d.getDay()];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${w}`;
}
