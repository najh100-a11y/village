// 진숲 어린이 마을 — 하나님 나라의 일 (청지기 헌금 창의 게시판, 2026-12-08)
// 목사님의 틀: 하나님 나라는 정의로운 일을 이루어 가고, 사랑을 나누는 일을 넓혀 가는 것이며, 그 일에 헌신한 이들의 생계와 사역을 돕는 것도 포함한다.
// 그 세 갈래(GROUPS)로 아홉 가지를 골랐다. 선생님이 '우리 교회가 함께하는 사역' 카드를 더 올릴 수 있다(서버 kids_kingdom).
// 숫자는 모두 그 단체나 유엔 기관이 직접 낸 자료에서 확인했고, 언제 기준인지 함께 적었다 (2026년 12월 8일에 확인).
// 그림은 이 앱에서 직접 그린 것이다 (단체의 사진이나 영상은 가져오지 않고, 공식 누리집으로 가는 연결만 단다).
// 성경 구절은 개역한글판 그대로다 (bible.com KRV에서 확인).
// 마을 열매는 진짜 돈이 아니라서 이 단체들에 보내지지 않는다. 화면에도 그렇게 적는다.

const svg = (body) => `<svg viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
// 하늘과 땅 바탕
const bg = (sky, ground) => `<rect width="160" height="100" fill="${sky}"/><path d="M0 74 Q40 66 80 72 T160 70 V100 H0z" fill="${ground}"/>`;
const ART = {
  // 펼친 성경과 여러 나라 글자 말풍선
  bible: svg(`${bg('#DDF0FB', '#B9E08F')}
    <path d="M30 70 Q55 60 80 68 Q105 60 130 70 V82 Q105 74 80 82 Q55 74 30 82z" fill="#8B5E3C"/>
    <path d="M33 68 Q56 58 79 66 V79 Q56 71 33 79z" fill="#FFFDF4"/><path d="M81 66 Q104 58 127 68 V79 Q104 71 81 79z" fill="#FFFDF4"/>
    <path d="M40 66h30M40 71h28M90 66h30M90 71h28" stroke="#C9B79A" stroke-width="2"/>
    <g font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">
      <circle cx="38" cy="30" r="14" fill="#FFFFFF"/><text x="38" y="35" fill="#2F6F62">가</text>
      <circle cx="80" cy="20" r="14" fill="#FFFFFF"/><text x="80" y="25" fill="#C0603A">A</text>
      <circle cx="122" cy="30" r="14" fill="#FFFFFF"/><text x="122" y="35" fill="#2F5F8A">あ</text>
    </g>
    <path d="M80 36 V56" stroke="#F2C14E" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 5"/>`),
  // 우물과 물 한 그릇
  water: svg(`${bg('#E3F4FF', '#C9E6A5')}
    <ellipse cx="62" cy="76" rx="26" ry="7" fill="#8C8C8C"/><rect x="36" y="56" width="52" height="20" rx="4" fill="#B0A89A"/>
    <path d="M40 56 V30 M84 56 V30" stroke="#8B5E3C" stroke-width="4"/><path d="M34 32 L62 18 L90 32z" fill="#C0603A"/>
    <path d="M62 30 V46" stroke="#6B4429" stroke-width="2"/><rect x="55" y="46" width="14" height="11" rx="2" fill="#7EC8F2"/>
    <path d="M118 46 C118 46 108 60 108 66 a10 10 0 0 0 20 0 C128 60 118 46 118 46z" fill="#5FB0E6"/>
    <path d="M114 66 a5 5 0 0 0 4 5" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  // 김이 나는 밥 한 그릇과 두 손
  food: svg(`${bg('#FFF4DE', '#D7E9B0')}
    <path d="M44 56 H116 Q112 84 80 84 Q48 84 44 56z" fill="#F49A4C"/><ellipse cx="80" cy="56" rx="36" ry="8" fill="#FFFDF4"/>
    <path d="M62 44 q-4 -6 0 -12 q4 -6 0 -12 M80 42 q-4 -6 0 -12 q4 -6 0 -12 M98 44 q-4 -6 0 -12 q4 -6 0 -12" stroke="#D9C9A8" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M20 80 Q34 70 46 74 L50 82 Q34 86 20 88z" fill="#F2C9A5"/><path d="M140 80 Q126 70 114 74 L110 82 Q126 86 140 88z" fill="#C98E62"/>`),
  // 지붕에 하트가 있는 작은 교회와 손잡은 아이 둘
  kids: svg(`${bg('#EAF6FF', '#BFE39A')}
    <rect x="58" y="34" width="44" height="34" fill="#FFF6E0"/><path d="M52 36 L80 14 L108 36z" fill="#EF6461"/>
    <path d="M80 4 V16 M75 8 H85" stroke="#F2C14E" stroke-width="3" stroke-linecap="round"/><rect x="74" y="48" width="12" height="20" rx="6" fill="#8B5E3C"/>
    <circle cx="34" cy="56" r="7" fill="#C98E62"/><rect x="28" y="63" width="12" height="16" rx="5" fill="#7EC8F2"/>
    <circle cx="126" cy="56" r="7" fill="#F2C9A5"/><rect x="120" y="63" width="12" height="16" rx="5" fill="#F6A2C4"/>
    <path d="M40 70 Q60 64 80 72 Q100 64 120 70" stroke="#6B4429" stroke-width="2" fill="none"/>
    <path d="M80 26 c-3 -4 -9 -2 -8 3 c1 4 8 8 8 8 s7 -4 8 -8 c1 -5 -5 -7 -8 -3z" fill="#FFFDF7"/>`),
  // 바다 위 하얀 병원선 (배에 하트)
  ship: svg(`<rect width="160" height="100" fill="#DDF0FB"/><path d="M0 70 Q20 64 40 70 T80 70 T120 70 T160 70 V100 H0z" fill="#5FB0E6"/>
    <path d="M22 58 H138 L126 76 H34z" fill="#FFFFFF" stroke="#2F5F8A" stroke-width="2"/><rect x="48" y="40" width="64" height="18" rx="3" fill="#FFFFFF" stroke="#2F5F8A" stroke-width="2"/>
    <rect x="66" y="26" width="28" height="14" rx="3" fill="#FFFFFF" stroke="#2F5F8A" stroke-width="2"/>
    <path d="M60 47h6M72 47h6M84 47h6M96 47h6" stroke="#7EC8F2" stroke-width="4"/>
    <path d="M80 70 c-3 -4 -9 -2 -8 3 c1 4 8 8 8 8 s7 -4 8 -8 c1 -5 -5 -7 -8 -3z" fill="#EF6461"/>
    <path d="M10 86 q8 -4 16 0 M120 88 q8 -4 16 0" stroke="#FFFFFF" stroke-width="2" fill="none"/>`),
  // 해가 뜬 아침의 천막과 열린 문, 반가운 손
  tent: svg(`${bg('#FFF1D6', '#D9E8B8')}<circle cx="130" cy="22" r="12" fill="#F6C143"/>
    <path d="M30 76 L62 30 L94 76z" fill="#7EA6F2"/><path d="M62 30 L52 76 H72z" fill="#FFFDF4"/>
    <path d="M100 76 L120 48 L140 76z" fill="#A98BE0"/>
    <path d="M14 70 q6 -10 12 -4 q4 4 -2 10z" fill="#F2C9A5"/>
    <path d="M44 22 c-3 -4 -9 -2 -8 3 c1 4 8 8 8 8 s7 -4 8 -8 c1 -5 -5 -7 -8 -3z" fill="#EF6461"/>`),
  // 저울과 책가방을 멘 아이 (일 대신 학교로)
  justice: svg(`${bg('#EEF1FF', '#C9E6A5')}
    <path d="M80 14 V60 M56 60 H104" stroke="#6B4429" stroke-width="4" stroke-linecap="round"/><path d="M40 26 H120" stroke="#6B4429" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 26 L28 48 H52z M120 26 L108 48 H132z" fill="none" stroke="#6B4429" stroke-width="2"/>
    <path d="M26 48 a14 6 0 0 0 28 0z" fill="#F2C14E"/><path d="M106 48 a14 6 0 0 0 28 0z" fill="#F2C14E"/>
    <circle cx="80" cy="12" r="5" fill="#F2C14E"/>
    <circle cx="132" cy="64" r="6" fill="#C98E62"/><rect x="126" y="70" width="12" height="13" rx="4" fill="#7EC8F2"/><rect x="137" y="70" width="7" height="10" rx="2" fill="#EF6461"/>`),
  // 짐을 멘 선교사와 그를 받쳐 주는 손들
  workers: svg(`${bg('#FFF6E3', '#C9E6A5')}
    <circle cx="80" cy="30" r="9" fill="#F2C9A5"/><rect x="71" y="39" width="18" height="24" rx="6" fill="#3E8E7E"/><rect x="88" y="41" width="10" height="16" rx="3" fill="#B98A55"/>
    <path d="M74 63 V74 M86 63 V74" stroke="#6B4429" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 82 Q60 70 80 76 Q100 70 120 82" stroke="#F49A4C" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M34 86 q6 -10 14 -6 M126 86 q-6 -10 -14 -6" stroke="#C98E62" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M120 22 c-3 -4 -9 -2 -8 3 c1 4 8 8 8 8 s7 -4 8 -8 c1 -5 -5 -7 -8 -3z" fill="#EF6461"/>`),
  // 우리 동네 집들과 하트
  town: svg(`${bg('#E8F6EA', '#BFE39A')}
    <rect x="18" y="46" width="34" height="28" fill="#FFF6E0"/><path d="M14 48 L35 30 L56 48z" fill="#3E8E7E"/>
    <rect x="64" y="40" width="34" height="34" fill="#F3E6CC"/><path d="M60 42 L81 24 L102 42z" fill="#EC7A5C"/>
    <rect x="110" y="48" width="32" height="26" fill="#FFF6E0"/><path d="M106 50 L126 32 L146 50z" fill="#2F5F8A"/>
    <rect x="30" y="58" width="10" height="16" fill="#8B5E3C"/><rect x="76" y="56" width="10" height="18" fill="#8B5E3C"/><rect x="121" y="58" width="10" height="16" fill="#8B5E3C"/>
    <path d="M81 12 c-3 -4 -9 -2 -8 3 c1 4 8 8 8 8 s7 -4 8 -8 c1 -5 -5 -7 -8 -3z" fill="#EF6461"/>`),
};

export const KINGDOM = [
  {
    id: 'justice', title: '억울한 사람의 편에 서기', art: ART.justice,
    text: '가난하다는 이유로 억지로 일하거나, 물건처럼 팔려 가거나, 폭력을 당하는 사람들이 있어요. 그런 사람들을 지키고, 나쁜 일이 다시 일어나지 않게 세상을 바꾸는 일이에요. IJM(International Justice Mission) 같은 단체는 1997년부터 강제로 일하게 하는 것과 사람을 사고파는 일에서 사람들을 지켜 왔어요.',
    fact: '2024년에 학교 대신 일을 해야 했던 어린이(아동 노동)는 약 1억 3,800만 명이에요. 그 가운데 약 5,400만 명은 건강과 안전을 해칠 수 있는 위험한 일을 했어요.',
    src: '국제노동기구(ILO)·유니세프 「아동 노동: 2024 세계 추정」, 2025년 6월 발표',
    verse: ['아모스 5장 24절', '오직 공법을 물 같이, 정의를 하수 같이 흘릴찌로다'],
    pray: '억지로 일하는 어린이들이 학교에 가고, 억울한 사람들이 보호받게 해 주세요.',
    links: [['IJM (영어)', 'https://ijm.org/creating-safer-world-together'], ['국제노동기구 발표 (영어)', 'https://www.ilo.org/resource/news/despite-progress-child-labour-still-affects-138-million-children-globally']],
  },
  {
    id: 'bible', title: '모든 말로 읽는 성경', art: ART.bible,
    text: '성경 번역 선교사들은 아직 성경이 없는 말을 쓰는 사람들이 자기 말로 하나님 말씀을 읽을 수 있게, 그곳에서 오래 살며 그곳 사람들과 함께 번역해요. 그분들의 생활과 일을 돕는 것도 하나님 나라의 일이에요.',
    fact: '세상에는 지금 쓰는 말(언어)이 7,396개 있어요. 그 가운데 4,457개 말로 번역이 진행되고 있고, 544개 말은 아직 번역을 시작하지 못했어요. 이 544개 말을 쓰는 사람은 3,680만 명이에요.',
    src: '위클리프 국제연대(Wycliffe Global Alliance), 2025년 8월 1일 기준',
    verse: ['시편 119편 105절', '주의 말씀은 내 발에 등이요 내 길에 빛이니이다'],
    pray: '성경을 번역하는 분들이 건강하고 지치지 않게 지켜 주세요.',
    links: [['위클리프 국제연대 (영어)', 'https://wycliffe.net/2025/08/25/2025-scripture-access-statistics/']],
  },
  {
    id: 'water', title: '깨끗한 물 한 그릇', art: ART.water,
    text: '우물을 파고, 물을 깨끗하게 하는 시설을 만들고, 손 씻는 법을 함께 배우는 일이에요.',
    fact: '세계 사람 4명 가운데 1명, 21억 명은 아직 안전하게 관리되는 마실 물(집에서 필요할 때 언제든 마실 수 있는 오염되지 않은 물)을 쓰지 못해요. 1억 600만 명은 강이나 연못 같은 곳의 물을 깨끗하게 하지 않고 그대로 마셔요.',
    src: '세계보건기구(WHO)·유니세프 보고서, 2025년 8월 26일 발표',
    verse: ['마태복음 10장 42절', '또 누구든지 제자의 이름으로 이 소자 중 하나에게 냉수 한 그릇이라도 주는 자는 내가 진실로 너희에게 이르노니 그 사람이 결단코 상을 잃지 아니하리라 하시니라'],
    pray: '깨끗한 물이 없는 마을에 맑은 물이 생기게 해 주세요.',
    links: [['월드비전 (식수위생사업)', 'https://www.worldvision.or.kr/'], ['세계보건기구 발표 (영어)', 'https://www.who.int/news/item/26-08-2025-1-in-4-people-globally-still-lack-access-to-safe-drinking-water---who--unicef']],
  },
  {
    id: 'food', title: '배고픈 이웃과 나누는 밥', art: ART.food,
    text: '먹을 것을 나누고, 스스로 농사를 잘 지을 수 있게 씨앗과 방법을 함께 나누는 일이에요.',
    fact: '2024년에 세계 인구의 8.2%, 약 6억 7,300만 명이 배고픔을 겪었어요.',
    src: '유엔 「세계 식량 안보와 영양 현황 2025」, 2025년 7월 28일 발표',
    verse: ['마태복음 25장 35절', '내가 주릴 때에 너희가 먹을 것을 주었고 목마를 때에 마시게 하였고 나그네 되었을 때에 영접하였고'],
    pray: '배고픈 친구들이 오늘도 먹을 것을 얻고, 나누는 사람이 많아지게 해 주세요.',
    links: [['기아대책', 'https://www.kfhi.or.kr/'], ['세계보건기구 발표 (영어)', 'https://www.who.int/news/item/28-07-2025-global-hunger-declines-but-rises-in-africa-and-western-asia-un-report']],
  },
  {
    id: 'kids', title: '어린이를 돌보는 교회', art: ART.kids,
    text: '가난한 마을의 교회가 어린이 한 명 한 명을 이름으로 알고, 먹이고, 가르치고, 예수님의 사랑을 전해요.',
    fact: '컴패션은 29개 나라에서 9,263개가 넘는 지역 교회와 함께 230만 명이 넘는 어린이를 돌봐요.',
    src: '컴패션 인터내셔널, 2025년 자료',
    verse: ['마가복음 10장 14절', '예수께서 보시고 분히 여겨 이르시되 어린 아이들의 내게 오는 것을 용납하고 금하지 말라 하나님의 나라가 이런 자의 것이니라'],
    pray: '세계 곳곳의 어린이 친구들이 건강하게 자라고 하나님의 사랑을 알게 해 주세요.',
    links: [['한국컴패션', 'https://www.compassion.or.kr/']],
  },
  {
    id: 'ship', title: '아픈 사람을 고치는 병원선', art: ART.ship,
    text: '머시쉽은 병원이 있는 큰 배를 아프리카 바닷가 나라들에 보내요. 배에 탄 의사와 간호사 자원봉사자들이 무료로 수술을 해 줘요.',
    fact: '1978년에 시작했고, 지금은 아프리카 머시호와 글로벌 머시호 두 척이 아프리카 바닷가를 다녀요. 자원봉사자는 60개가 넘는 나라에서 와요.',
    src: '머시쉽(Mercy Ships) 공식 누리집',
    verse: ['마태복음 9장 35절', '예수께서 모든 성과 촌에 두루 다니사 저희 회당에서 가르치시며 천국 복음을 전파하시며 모든 병과 모든 약한 것을 고치시니라'],
    pray: '병원선에서 일하는 분들과 수술을 기다리는 사람들을 지켜 주세요.',
    links: [['머시쉽 (영어)', 'https://www.mercyships.org/']],
  },
  {
    id: 'tent', title: '집을 떠난 이웃 맞이하기', art: ART.tent,
    text: '전쟁과 박해와 폭력 때문에 집을 떠나야 했던 이웃에게 머물 곳과 먹을 것을 나누고, 낯선 곳에서 다시 살아가도록 돕는 일이에요.',
    fact: '2025년 6월 말까지 집을 떠나 피해야 했던 사람은 1억 1,730만 명이에요. 그 가운데 약 4,250만 명은 다른 나라로 피한 난민이에요.',
    src: '유엔난민기구(UNHCR), 2025년 6월 말 기준',
    verse: ['마태복음 25장 40절', '임금이 대답하여 가라사대 내가 진실로 너희에게 이르노니 너희가 여기 내 형제 중에 지극히 작은 자 하나에게 한 것이 곧 내게 한 것이니라 하시고'],
    pray: '집을 떠난 친구들이 안전한 곳에서 따뜻하게 지내게 해 주세요.',
    links: [['유엔난민기구 (영어)', 'https://www.unhcr.org/about-unhcr/who-we-are/figures-glance']],
  },
  {
    id: 'workers', title: '선교사님과 사역자의 삶과 일 돕기', art: ART.workers,
    text: '하나님 나라의 일에 삶을 드린 선교사님과 사역자들이 있어요. 그분들이 먹고 지내며 일을 계속할 수 있도록 교회와 성도들이 함께 돕는 것도 하나님 나라의 일이에요.',
    fact: "바울도 빌립보 교회가 보낸 도움으로 복음을 전했어요. '데살로니가에 있을 때에도 너희가 한번 두번 나의 쓸 것을 보내었도다' (빌립보서 4장 16절)",
    src: '',
    verse: ['고린도전서 9장 14절', '이와 같이 주께서도 복음 전하는 자들이 복음으로 말미암아 살리라 명하셨느니라'],
    pray: '선교사님과 사역자들이 필요한 것을 채움 받고, 기쁘게 일하게 해 주세요.',
    links: [],
  },
  {
    id: 'town', title: '우리 동네 이웃 섬기기', art: ART.town,
    text: '하나님 나라의 일은 먼 나라에서만 하는 일이 아니에요. 혼자 계신 어르신께 먼저 인사하고, 아픈 친구를 찾아가고, 동네를 깨끗하게 하는 것도 하나님 나라의 일이에요.',
    fact: '이번 주에 우리 동네에서 할 수 있는 일을 하나 정해 봐요.',
    src: '',
    verse: ['베드로전서 4장 10절', '각각 은사를 받은대로 하나님의 각양 은혜를 맡은 선한 청지기 같이 서로 봉사하라'],
    pray: '우리 동네 이웃들을 사랑으로 섬기게 해 주세요.',
    links: [],
  },
];
// 세 갈래 (게시판 차례)
export const GROUPS = [
  { id: 'justice', icon: '⚖️', title: '정의로운 일을 이루어 가는 일', ids: ['justice', 'tent'] },
  { id: 'love', icon: '💗', title: '사랑을 나누는 일을 넓혀 가는 일', ids: ['water', 'food', 'kids', 'ship', 'town'] },
  { id: 'support', icon: '🤝', title: '헌신한 이들의 삶과 사역을 돕는 일', ids: ['bible', 'workers'], church: true },
];
export const INTRO = {
  text: '하나님 나라는 정의로운 일을 이루어 가고, 사랑을 나누는 일을 넓혀 가는 거예요. 그 일에 삶을 드린 사람들이 살아가며 일할 수 있게 돕는 것도 하나님 나라의 일이에요.',
  verse: ['미가 6장 8절', '사람아 주께서 선한 것이 무엇임을 네게 보이셨나니 여호와께서 네게 구하시는 것이 오직 공의를 행하며 인자를 사랑하며 겸손히 네 하나님과 함께 행하는 것이 아니냐'],
};
// 선생님이 올린 '우리 교회가 함께하는 사역' 카드를 게시판 카드 모양으로
export function churchCard(c) {
  return { id: `c${c.id}`, title: c.title, art: ART.workers, text: c.body, fact: '', src: '', church: true,
    verse: null, pray: '이 사역과 함께하는 분들을 위해 함께 기도해요.', links: c.link ? [['더 알아보기', c.link]] : [] };
}
// 이번 주에 함께 기도할 일 (주마다 돌아가며, 일요일에 바뀐다). list: 기본 카드와 교회 카드
export function weekFocus(weekIso, list = KINGDOM) {
  const t = Date.parse(`${weekIso}T12:00:00Z`);
  const n = Number.isFinite(t) ? Math.round(t / (7 * 86400000)) : 0;
  return list[((n % list.length) + list.length) % list.length];
}
export const OFFER_VERSES = {
  all: ['역대상 29장 14절', '나와 나의 백성이 무엇이관대 이처럼 즐거운 마음으로 드릴 힘이 있었나이까 모든 것이 주께로 말미암았사오니 우리가 주의 손에서 받은 것으로 주께 드렸을 뿐이니이다'],
  joy: ['고린도후서 9장 7절', '각각 그 마음에 정한 대로 할 것이요 인색함으로나 억지로 하지 말찌니 하나님은 즐겨 내는 자를 사랑하시느니라'],
  steward: ['베드로전서 4장 10절', '각각 은사를 받은대로 하나님의 각양 은혜를 맡은 선한 청지기 같이 서로 봉사하라'],
};
