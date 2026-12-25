// 진숲 어린이 마을 — 서버 호출
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const DEMO = new URLSearchParams(location.search).has('demo') || window.KV_FORCE_DEMO === true;
const demo = DEMO ? new (await import('./demo.js')).DemoBackend() : null;
if (demo) window.kvDemo = demo; // 체험판 시험용

export class ApiError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

export async function rpc(fn, args = {}) {
  if (demo) {
    await new Promise((r) => setTimeout(r, 120));
    return demo.call(fn, JSON.parse(JSON.stringify(args)));
  }
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify(args),
    });
  } catch (e) {
    throw new ApiError('NETWORK');
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!res.ok) throw new ApiError((data && data.message) || `HTTP_${res.status}`);
  return data;
}

const MESSAGES = {
  LOGIN_FAILED: '아이디나 비밀번호가 맞지 않아요.',
  LOCKED: '여러 번 틀려서 잠시 잠겼어요. 10분 뒤에 다시 하거나 선생님께 말해 주세요.',
  SESSION: '다시 로그인해 주세요.',
  NETWORK: '마을에 연결하지 못했어요. 인터넷을 확인해 주세요. 계속 안 되면 선생님께 알려 주세요.',
  BAD_NAME: '이름은 1~10글자로 써 주세요.',
  BAD_AVATAR: '꾸민 모습을 저장하지 못했어요. 다시 해 볼까요?',
  NOT_FOUND: '찾을 수 없어요. 화면을 새로 고쳐 주세요.',
  // 선생님 화면
  BAD_LOGIN_ID: '아이디는 한글·영문·숫자 2~12글자로 정해 주세요.',
  BAD_PIN: '아이 비밀번호는 숫자 4~6자리로 정해 주세요.',
  BAD_BIRTHDATE: '생년월일을 다시 확인해 주세요.',
  NO_CONSENT: '보호자 동의서를 받은 날짜를 넣어 주세요.',
  DUPLICATE_ID: '이미 쓰고 있는 아이디예요. 다른 아이디를 정해 주세요.',
  WEAK_PASSWORD: '비밀번호는 8글자 이상으로 정해 주세요.',
  WRONG_PASSWORD: '지금 비밀번호가 맞지 않아요.',
  BAD_CODE: '설정 코드가 맞지 않아요.',
  ALREADY: '이미 선생님 계정이 있어요. 로그인해 주세요.',
  BAD_REF: '구절 위치를 1~60글자로 써 주세요.',
  BAD_BODY: '구절 내용을 써 주세요. (1000글자까지)',
  NOT_PUBLISHED: '아이들에게 공개한 구절만 이번 주 말씀으로 정할 수 있어요.',
  CANNOT_DELETE_SELF: '지금 로그인한 선생님 계정은 지울 수 없어요.',
  EMPTY_ANSWER: '내 생각을 한 줄이라도 써 주세요.',
  TOO_LONG: '글이 너무 길어요. 조금 줄여 주세요.',
  SELF_REACTION: '내 글에는 응원을 보낼 수 없어요.',
  BAD_REACTION: '응원을 보내지 못했어요.',
  BAD_WEEK: '주간 계획은 주일(일요일) 날짜로 시작해야 해요.',
  NO_WEEK: '먼저 그 주의 주간 계획을 저장해 주세요.',
  BAD_PASSAGE: '본문은 한 줄에 한 절씩, "1 본문" 모양으로 써 주세요.',
  BAD_QUESTIONS: '질문은 한 줄에 하나씩, 다섯 개까지 쓸 수 있어요.',
  BAD_IMAGE: '사진이나 그림을 읽지 못했어요. 다시 해 볼까요?',
  IMAGE_TOO_BIG: '사진이 너무 커요. 다른 사진으로 해 볼까요?',
  ART_FULL: '그림을 40장까지 둘 수 있어요. 내 그림에서 하나를 지우고 다시 해 봐요.',
  ART_DAY: '오늘은 그림을 10장 그렸어요. 내일 또 그려요!',
  PHOTO_DAY: '오늘은 사진을 많이 찍었어요. 내일 또 찍어요!', // 네컷 사진관 (2026-12-16)
  BAD_PEOPLE: '함께 찍은 친구가 사진관에서 나간 것 같아요. 다시 찍어 봐요.',
  BAD_ROOM: '사진관 방이 닫혔어요. 다시 들어와 주세요.',
  BAD_PHOTO: '사진을 만들지 못했어요. 다시 해 봐요.',
  TOO_FAST: '조금만 쉬었다가 해요.',
  BAD_JUMP: '줄넘기 기록을 저장하지 못했어요. 다시 해 볼까요?',
  BAD_TEAM: '모둠 기록을 저장하지 못했어요. 함께 뛴 친구가 두 명 이상이어야 해요.',
  FISH_TIRED: '오늘은 물고기들이 쉬고 싶대요. 내일 또 와요!',
  NO_FISH: '물고기가 도망갔어요. 다시 던져 볼까요?',
  BAD_DISH: '요리 재료를 다시 골라 볼까요?',
  DISH_DAY: '오늘은 요리를 많이 올렸어요. 내일 또 만들어요!',
  OWN_DISH: '내가 만든 요리예요. 친구들이 먹으러 올 거예요!',
  NO_TABLE: '우리 집에 요리를 차릴 탁자가 없어요. 집 꾸미기에서 식탁을 놓고 꾸미기를 마친 뒤에 차려요.',
  BUG_DAY: '오늘은 곤충을 많이 잡았어요. 내일 또 잡아요!',
  BAD_BUG: '이 곤충은 잡을 수 없어요.',
  NO_FRUIT: '열매가 모자라요. 암송, 묵상, 필사를 하면 열매가 모여요.',
  BAG_FULL: '가방이 가득 찼어요. 불꽃을 먼저 터트려 봐요!',
  NO_ITEM: '가방에 그 물건이 없어요. 화면을 새로 열어 볼까요?',
  BAD_ITEM: '살 수 없는 물건이에요.',
  HAVE_PET: '벌써 우리 집 친구예요! 가방에서 데리고 다닐 수 있어요.',
  BAD_HOME: '집을 저장하지 못했어요. 다시 해 볼까요?',
  BAD_REWARD: '열매 숫자를 다시 골라 주세요. 공책 사진 열매는 필사 열매보다 적을 수 없어요.',
  NO_BANK: '은행에 맡긴 열매가 그만큼 없어요. 화면을 새로 열어 볼까요?',
  HAVE_SAVINGS: '벌써 든 적금이 있어요. 적금은 한 번에 하나씩 들어요.',
  NO_SAVINGS: '든 적금이 없어요. 화면을 새로 열어 볼까요?',
  SV_FULL: '적금을 다 넣었어요! 다음 일요일부터 찾을 수 있어요.',
  SV_WEEK: '이번 주 적금은 벌써 넣었어요. 다음 일요일부터 또 넣어요.',
  SV_NOT_YET: '아직 적금을 찾을 때가 아니에요. 다 넣은 다음 주 일요일부터 찾을 수 있어요.',
  NANUM_DONE: '나눔 통장 목표를 벌써 다 채웠어요! 다음 목표를 기다려 줘요.',
  BAD_BANK: '은행 숫자를 다시 골라 주세요.',
  BAD_N: '열매 수를 다시 골라 주세요.',
  OLD_APP: '마을이 새로 바뀌었어요. 화면을 새로 고친 뒤에 다시 해 주세요.',
  BAD_SPACE: '지을 수 없는 방이에요. 화면을 새로 열어 볼까요?',
  BUILT: '벌써 지은 방이에요!',
  BAD_STYLE: '벽지나 바닥을 다시 골라 주세요.',
  NOT_ENOUGH: '가진 물건보다 많이 놓을 수 없어요. 열매 상점에서 더 살 수 있어요.',
  BAD_KIND: '종류를 다시 골라 주세요.',
  EMPTY_FEEDBACK: '두 글자 넘게 써 주세요.',
  FEEDBACK_DAY: '오늘 넣을 수 있는 건의를 다 넣었어요. 내일 또 들려줘요!',
  HAVE_ITEM: '벌써 산 물건이에요! 옷장에서 입어 봐요.',
  HAVE_ROPE: '벌써 산 줄넘기예요! 줄넘기에서 골라 써 봐요.',
  NO_ROPE: '아직 사지 않은 줄넘기예요. 열매 상점에서 살 수 있어요.',
  HOME_LOCKED: '집 주인이 마을에 없어서 문이 잠겨 있어요. 친구가 마을에 들어오면 놀러 갈 수 있어요.',
  HAVE_HOUSE: '벌써 산 집 모양이에요! 내 집 꾸미기의 \'집 모양\'에서 골라요.',
  BED_MAX: '상자 텃밭은 여섯 개까지 가질 수 있어요. 가진 텃밭에 심어 가꿔요!',
  TIDE_HIGH: '물이 들어와서 지금은 갯벌에 들어갈 수 없어요. 물때판에서 물이 빠지는 때를 봐요.',
  GB_DAY: '오늘은 갯벌 친구를 많이 만났어요. 내일 또 와요!',
  HS_DAY: '오늘은 숨바꼭질을 아주 많이 했어요! 내일 또 해요.',
  BAD_DG: '새벽 동굴 기록을 저장하지 못했어요. 다음에 다시 해 볼까요?',
  DG_DAY: '오늘은 새벽 동굴을 아주 많이 탐험했어요! 내일 또 와요.',
  BAD_ARC: '도전 기록을 저장하지 못했어요. 다음에 다시 해 볼까요?',
  ARC_DAY: '도전 모드는 하루 10번까지예요. 오늘은 다 했어요! 내일 또 도전해요.',
  BAD_RACE: '경주 기록을 남기지 못했어요. 다음 판에 다시 달려 봐요.',
  NO_VEH: '아직 사지 않은 탈것이에요. 열매 상점의 탈것 칸에서 살 수 있어요.',
  NO_PART: '아직 사지 않은 부품이에요. 열매 상점의 탈것 칸에서 살 수 있어요.',
  RACE_DAY: '오늘은 경주 기록을 많이 남겼어요. 내일 또 달려요!',
  NOTE_SELF: '우리 집에는 인사를 남기지 않아요.',
  NOTE_AGAIN: '이 친구 집에는 방금 인사를 남겼어요. 10분 뒤에 또 남길 수 있어요.',
  NOTE_DAY: '오늘은 인사를 30번 남겼어요! 내일 또 남겨요.',
  NEED_HOUSE: '아직 사지 않은 집 모양이에요. 열매 상점에서 먼저 사요.',
  BAD_LOOK: '집 모양이나 지붕 색을 다시 골라 주세요.',
  NEED_ITEM: '🔒 표시가 있는 물건은 열매 상점에서 사야 입을 수 있어요.',
  SELL_DAY: '오늘 팔아서 받을 수 있는 열매를 다 받았어요. 내일 또 팔아요!',
  SELL_CLOSED: '지금은 팔기를 쉬고 있어요. 선생님께 물어보세요.',
  BAD_GIFT: '선물을 보내지 못했어요. 다시 골라 볼까요?',
  GIFT_DAY: '오늘은 선물을 많이 보냈어요. 선물은 하루에 열매 10개까지 보낼 수 있어요.',
  APP_OLD: '마을이 새로워졌어요. 화면을 새로 고쳐 주세요.',
  BAD_SALE: '할인은 0~50% 사이에서 10%씩, 팔기 한도는 0~30개로 정해 주세요.',
  NO_PET: '아직 데려오지 않은 친구예요. 열매 상점에서 데려와요.',
  NEED_VERSE: '말씀 구절을 암송해서 도장을 받으면 살 수 있는 옷이에요. 암송의 집에서 외워 볼까요?',
  NEED_PETWEAR: '아직 사지 않은 물건이에요. 열매 상점 동물 칸의 \'동물 옷\'에서 살 수 있어요.',
  BAD_WEAR: '동물 옷을 다시 골라 주세요.',
  ARK_DAY: '오늘은 짝 맞추기를 정말 많이 했어요. 기록판에는 내일 또 올려요!',
  NO_RUN: '시작한 지 너무 오래되어서 이 판은 기록판에 올리지 않았어요.',
  BAD_RUN: '이 판 기록을 확인하지 못해서 기록판에 올리지 않았어요.',
  BAD_LEVEL: '난이도를 다시 골라 주세요.',
  BAD_FRUITS: '열매 개수는 소수점 없이 0부터 9999까지 적어 주세요.',
  NO_RESIDENT: "아직 선생님 주민이 없어요. '선생님으로 마을 들어가기'를 먼저 한 번 눌러 주세요.",
  BAD_PETS: '함께 다닐 동물을 다시 골라 주세요.', // 2026-12-05부터 수 제한이 없어서, 같은 동물을 두 번 고르는 것처럼 잘못된 목록일 때만 나온다
  HAVE_PET_TO: '그 친구는 벌써 같은 동물을 키우고 있어요. 다른 친구나 다른 동물을 골라 볼까요?',
  PET_GIFT_DAY: '오늘은 동물 선물을 세 번 했어요. 동물 선물은 내일 또 할 수 있어요.',
  BAD_PET_NAME: '이름은 한글, 영어, 숫자로 8글자까지 지어 주세요. 나쁜 말이나 전화번호는 쓸 수 없어요.',
  NO_PLANT: '밭에 그 식물이 없어요. 집을 새로 열어 볼까요?',
  NOT_RIPE: '아직 덜 자랐어요. 조금 더 기다려요!',
  NOT_CROP: '꽃은 거두지 않고 밭에서 예쁘게 피어 있어요.',
  RIPE: '다 자랐어요! 이제 거둘 수 있어요.',
  WATERED: '벌써 물을 주었어요. 물은 12시간에 한 번 줄 수 있어요.',
  NO_CROP: '수확 바구니에 그만큼 없어요.',
  PRICE_CHANGED: '그사이 시세가 바뀌었어요. 새 값을 보고 다시 팔아요.',
  BAD_CARD: '제목은 1~40자, 내용은 1~400자로 써 주세요.',
  BAD_LINK: '연결 주소는 https:// 로 시작해야 해요.',
  NO_TITHE: '지금은 드릴 십일조가 없어요. 열매를 10개 벌 때마다 1개를 드릴 수 있어요.',
  NO_ORDER: '이 주문은 이제 없어요. 항구 창을 새로 열어 봐요.',
  ORDER_DONE: '마을 친구들이 이 주문을 벌써 다 채웠어요!',
  BAD_NOTICE: '공지는 1자에서 300자까지 쓸 수 있어요.',
  BAD_TRADE: '항구 숫자가 범위를 벗어났어요.',
  // 마을 들판 (2026-12-08)
  TAKEN: '다른 친구가 먼저 가진 땅이에요. 다른 빈 땅을 골라요.',
  OWNED: '벌써 내가 산 땅이에요.',
  FIELD_MAX: '땅은 한 사람이 정해진 칸 수까지만 가질 수 있어요.',
  RENTED: '벌써 빌렸어요.',
  RENT_MAX: '미리 빌려 두는 것은 4주까지예요.',
  NOT_MINE: '내 땅이 아니에요.',
  HAS_CROP: '작물이 자라고 있어요. 다 거둔 뒤에 할 수 있어요.',
  BAD_ACT: '이 땅에서는 할 수 없는 일이에요.',
  NEED_TOOL: '그 일에 쓸 도구가 없어요. 농기구 가게에서 사거나 빌려요.',
  PLOUGHED: '벌써 다 갈았어요.',
  NOT_PLOUGHED: '먼저 땅을 다 갈아요.',
  FLOODED: '벌써 물을 댔어요.',
  NOT_FLOODED: '먼저 물꼬를 열어 논에 물을 대요.',
  TOO_EARLY: '아직 그 일을 할 때가 아니에요. 땅 창에서 언제 하면 되는지 봐요.',
  NO_DRAIN: '지금은 논물을 뺄 때가 아니에요.',
  NO_REFILL: '지금은 다시 물을 댈 때가 아니에요.',
  DRAIN_FIRST: '논에 물이 차 있어요. 거두기 전에 먼저 논물을 빼요.',
  BAD_CROP: '이 땅에 심을 수 없는 작물이에요.',
  NO_CROP_HERE: '아직 아무것도 심지 않았어요.',
  WATER_ENOUGH: '물을 넉넉히 주었어요. 이제 자라기를 기다려요.',
  NO_WEED: '뽑을 잡초가 없어요.',
  HARVESTING: '거두기 시작한 뒤에는 김을 맬 수 없어요.',
  FERT_DONE: '비료는 한 번만 줘요.',
  RENT_OVER: '빌린 기간이 끝났어요. 더 빌리면 다시 농사를 지을 수 있어요.',
  NO_PLOT: '그런 땅이 없어요.',
  BAD_TOOL: '그런 도구가 없어요.',
  HAVE_TOOL: '벌써 가지고 있는 도구예요.',
  BAD_FIELD: '들판 숫자가 범위를 벗어났어요.',
  // 배고픔과 진숲 방앗간·빵집 (2026-12-08)
  NO_WHEAT: '밀이 모자라요. 마을 들판에서 밀을 길러 거둬 와요.',
  NO_FOOD: '밀가루나 빵이 모자라요. 화면을 새로 열어 볼까요?',
  FULL: '배가 불러요! 조금 더 놀다가 먹어요.',
  BREAD_GIFT_DAY: '오늘 나눠 줄 수 있는 빵을 다 나눠 주었어요. 내일 또 나눠요!',
  BAG_FULL_TO: '친구의 빵 바구니가 가득 찼어요(99개까지). 다른 친구에게 나눠 볼까요?',
  BAD_FOOD: '빵집 숫자가 범위를 벗어났어요.',
  // 마을 일터 (2026-12-08)
  SUNDAY: '오늘은 주일이에요. 일을 쉬고 내일 또 일해요.',
  NO_JOB: '그런 일이 없어요.',
  JOB_DONE: '친구가 먼저 고쳤거나 벌써 끝난 일이에요.',
  // 일 세 단계 (2026-12-08)
  STEP_MINE: '이 일에서 내 단계는 끝났어요. 다음 단계는 다른 친구가 해요.',
  STEP_TAKEN: '그사이 친구가 이 단계를 먼저 마쳤어요. 다음 단계를 볼까요?',
  JOB_CAP: '오늘은 일을 많이 했어요. 내일 또 일해요!',
  STORE_OFF: '지금은 선생님이 장터를 쉬게 했어요.',
  STORE_HAVE: '벌써 내 가게가 있어요. 한 사람이 한 곳만 차릴 수 있어요.',
  LOT_TAKEN: '방금 다른 친구가 그 터를 골랐어요. 다른 빈터를 골라 봐요.',
  NO_STORE: '가게를 찾지 못했어요.',
  STORE_MAX: '벌써 가장 큰 가게예요.',
  STOCK_LEFT: '진열한 물건을 다 판 다음에 바꿀 수 있어요.',
  NO_GUEST: '지금은 기다리는 손님이 없어요.',
  GUEST_CHANGED: '그사이 손님이 바뀌었어요. 다시 맞아 봐요.',
  NEED_LEVEL: '가게를 더 넓히면 할 수 있어요.',
  SHELF_FULL: '진열장이 가득 찼어요. 손님이 사 가면 더 만들어요.',
  HAVE_MAX: '같은 가구는 여섯 개까지 살 수 있어요.',
  BAD_LAYOUT: '그 자리에는 놓을 수 없어요. 다시 놓아 봐요.',
  SOLD_OUT: '방금 다 팔렸어요.',
  STORE_FULL: '이 가게는 오늘 장사가 끝났어요. 내일 다시 와요.',
  STORE_DAY: '이 가게에서는 오늘 살 만큼 샀어요. 다른 가게도 구경해 봐요.',
  TANK_FULL: '기름통이 가득 차 있어요. 조금 더 달리고 와요.',
  FUEL_OFF: '지금은 주유소가 쉬어요.',
  JOB_PAUSED: '지금은 선생님이 마을 일을 쉬게 했어요.',
  CAREER_OFF: '지금은 선생님이 직업학교를 쉬게 했어요.',
  COURSE_ON: '지금 다니는 과정을 먼저 마쳐요.',
  HAVE_CERT: '벌써 자격증을 받은 직업이에요.',
  NO_COURSE: '아직 다니는 과정이 없어요. 배우고 싶은 직업을 골라요.',
  LESSON_DAY: '오늘 수업은 벌써 마쳤어요. 내일 또 만나요!',
  COURSE_STEP: '수업 차례가 맞지 않아요. 창을 닫고 다시 열어 주세요.',
  NEED_CERT: '자격증을 먼저 받아야 해요.',
  CAREER_DAY: '직업은 하루에 한 번만 바꿀 수 있어요. 내일 다시 해 봐요.',
  BAD_WORKS: '일터 숫자가 범위를 벗어났어요.',
  // 주식 창구 (2026-12-09)
  STOCK_OFF: '선생님이 주식 창구를 잠시 닫아 두었어요.',
  STOCK_SUNDAY: '오늘은 주일이라 주식 창구도 쉬어요. 월요일에 다시 열어요.',
  STOCK_HOURS: '주식 창구는 월요일부터 토요일까지 아침 7시부터 밤 10시까지 열어요.',
  STOCK_CAP: '한 친구가 한 회사 주식을 가질 수 있는 만큼 다 가졌어요.',
  STOCK_LEFT: '이 회사 주식이 그만큼 남지 않았어요. 수를 줄여 볼까요?',
  STOCK_LOCKED: '산 지 사흘(72시간)이 지난 주식만 팔 수 있어요.',
  NO_SHARES: '그만큼 가진 주식이 없어요.',
  NO_STOCK: '그런 회사 주식은 없어요.',
  BAD_STOCKS: '주식 창구 숫자가 범위를 벗어났어요.',
  // 진숲 비행장 (2026-12-08)
  BAD_PLANE: '그런 비행기는 없어요.',
  BAD_COLOR: '그런 색은 없어요.',
  OWNED_PLANE: '벌써 가진 비행기예요. 격납고에서 타요!',
  NOT_MY_PLANE: '내 비행기만 색을 바꿀 수 있어요.',
  AIR_CLOSED: '지금은 선생님이 비행장을 잠깐 닫았어요.',
  NO_FLIGHT: '비행 기록을 찾지 못했어요.',
  BAD_RING: '고리 코스 기록이 맞지 않아요.',
  BAD_AIR: '비행장 숫자가 범위를 벗어났어요.',
  // 바다거북 나루 (2026-12-08)
  NO_TURTLE: '푸른바다거북이 있어야 바다를 헤엄칠 수 있어요.',
  BAD_SEA: '바다 기록이 맞지 않아요.',
  SHARE_DAY: '오늘은 나눔을 많이 했어요. 내일 또 나눠요!',
  OWN_SHARE: '내가 나눈 바구니예요. 친구들이 먹으러 올 거예요!',
  ATE_SHARE: '이 바구니에서는 벌써 하나 먹었어요. 친구들 몫도 남겨 줘요!',
  ALL_EATEN: '바구니가 벌써 다 비었어요.',
  CHAT_OFF: '지금은 글 대화가 꺼져 있어요. 말풍선 단추로 말해요.',
  CHAT_MUTED: '선생님이 글 대화를 잠시 쉬게 했어요. 말풍선 단추로 말해요.',
  EMPTY_CHAT: '할 말을 써 주세요.',
  CHAT_TIRED: '오늘은 글을 많이 썼어요. 내일 또 이야기해요!',
  BAD_STARS: '요리 기록을 저장하지 못했어요.',
  DIG_DAY: '오늘은 보물을 많이 캤어요. 내일 또 캐요!',
  SKIP_DAY: '오늘은 돌을 많이 던졌어요. 내일 또 해요!',
  PLAY_LOCKED: '놀이 마당이 아직 닫혀 있어요. 오늘 묵상(또는 이번 주 처음 하는 암송·필사)을 마치면 열려요.',
  BAD_JOIN_CODE: '가입 코드가 맞지 않아요. 선생님께 코드를 다시 물어보세요.',
  SIGNUP_CLOSED: '지금은 가입을 받지 않아요. 선생님께 말해 주세요.',
  SIGNUP_BUSY: '잠시 뒤에 다시 해 주세요.',
  NO_AGREE: '보호자와 함께 읽고 동의 칸에 표시해 주세요.',
  ALREADY_JOINED: '같은 이름과 생일로 이미 가입한 친구가 있어요. 아이디를 잊었다면 선생님께 물어보세요.',
  BAD_JOIN_CODE_FORMAT: '가입 코드는 한글·영문·숫자 4~12글자로 정해 주세요.',
};

export function message(err) {
  const code = (err && (err.code || err.message)) || '';
  if (MESSAGES[code]) return MESSAGES[code];
  if (String(code).startsWith('HTTP_5')) return '마을 서버가 잠시 쉬고 있어요. 조금 뒤에 다시 해 주세요.';
  return '문제가 생겼어요. 잠시 뒤 다시 해 주세요.';
}

const prefix = DEMO ? 'kv.demo.' : 'kv.';
// 체험판은 탭마다 따로 로그인할 수 있게 (두 탭으로 함께 접속을 시험해 볼 수 있다)
const box = () => (DEMO ? window.sessionStorage : window.localStorage);
export const store = {
  get(k) { try { return box().getItem(prefix + k); } catch (e) { return null; } },
  set(k, v) { try { box().setItem(prefix + k, v); } catch (e) { /* 저장 못 해도 계속 */ } },
  del(k) { try { box().removeItem(prefix + k); } catch (e) { /* 무시 */ } },
};
