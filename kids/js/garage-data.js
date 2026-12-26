// 진숲 어린이 마을 — 자동차 정비사만 하는 '고장 찾기' 자료 (2026-12-27)
// 등급(lv)과 며칠 세워 두는지는 서버(kids__jobwork_jobs)가 정한다. 여기에는 차 이름과 고장, 그림만 둔다.
// 확인한 사실: 와이퍼로 닦아도 유리가 깨끗해지지 않으면 고무가 닳았다는 뜻(기아 사용설명서), 타이어 홈이 1.6mm 아래면 갈고 얕은 홈은 빗길에서 물을 못 빼 준다(현대 사용설명서, 한국타이어),
//   100원 동전을 거꾸로 꽂아 이순신 장군의 모자가 보이면 갈 때가 됐다(YTN), 브레이크 패드가 닳으면 속에 든 쇠 조각이 닿아 끼익 소리를 내는 차가 많다(O'Reilly Auto Parts),
//   배터리에 전기가 모자라면 전조등이 어둡고 경적이 약하다, 바퀴 너트 다섯은 별 모양 차례로 먼저 절반 힘, 그다음 온 힘으로 조인다(콘티넨탈 타이어).
import { VEH_COLORS } from './vehicles-data.js';

const C_NAME = ['빨간', '주황색', '노란', '연두색', '초록색', '하늘색', '파란', '보라색', '분홍색', '하얀', '까만', '밤색'];
export const CAR_COLS = VEH_COLORS.map(([c, chip], i) => [C_NAME[i], c, chip]); // [이름 앞에 붙일 말, 색, 단추에 쓸 말]
export const STICKERS = [['무늬 없음', ''], ['줄무늬', '〰️'], ['하트 무늬', '💖'], ['별 무늬', '🌟'], ['번호 7', '7️⃣'], ['불꽃 무늬', '🔥'], ['번개 무늬', '⚡']]; // 차례가 js/vehicles-data.js SLOT_ITEMS.s와 같다
export const carLook = (s) => { const m = /^([0-9]|1[01])-([0-6])$/.exec(s || ''); return m ? [+m[1], +m[2]] : [0, 0]; };
// veh: 마을에 세울 탈것 모형 (js/vehicles-data.js)
export const CARS = {
  open: { name: '꼬마 자동차', lv: 0, veh: 'vh_car', about: '지붕이 없어서 바람을 맞으며 달려요.' },
  truck: { name: '꼬마 트럭', lv: 0, veh: 'vh_car_truck', about: '뒤 짐칸에 과일 상자를 싣고 다녀요.' },
  jeep: { name: '숲길 지프', lv: 0, veh: 'vh_car_jeep', about: '바퀴가 커서 울퉁불퉁한 숲길도 잘 가요.' },
  police: { name: '경찰차', lv: 1, veh: 'vh_car_police', about: '언제든 달려 나가야 해서 꼼꼼히 살펴요.' },
  fire: { name: '소방차', lv: 1, veh: 'vh_car_fire', about: '불이 나면 바로 나가야 해서 늘 채비를 마쳐 두어요.' },
  bus: { name: '관광버스', lv: 1, veh: 'vh_car_bus', about: '손님을 많이 태우니 바퀴와 브레이크가 튼튼해야 해요.' },
  cargo: { name: '큰 트럭', lv: 2, veh: 'vh_car_cargo', about: '무거운 짐을 싣고 멀리까지 다녀요.' },
  monster: { name: '몬스터 트럭', lv: 2, veh: 'vh_car_monster', about: '바퀴가 어린이 키만큼 커다래요.' },
  sport: { name: '스포츠카', lv: 2, veh: 'vh_car_sport', about: '몸이 낮아서 바람을 가르며 달려요.' },
};
export const FIRST = { open: '0-0', truck: '1-0', jeep: '2-0', police: '9-0', fire: '0-0', bus: '4-0', cargo: '6-0', monster: '3-0', sport: '7-0' }; // 칠하기 전 색
export const carName = (item, look) => { const [c, s] = carLook(look); return `${s ? `${STICKERS[s][0]}${s === 4 ? '을 붙인' : ' 붙인'} ` : ''}${CAR_COLS[c][0]} ${CARS[item].name}`; };

// ---------- 고장 찾기 ----------
// 살펴보는 일 여섯: [단추 글, 멀쩡할 때 하는 말, 짧은 이름]
export const TESTS = {
  key: ['🔑 시동', '부르릉! 시동이 한 번에 걸려요.', '시동'],
  light: ['💡 전조등', '두 불이 모두 환해요.', '전조등'],
  gauge: ['⛽ 연료 바늘', '바늘이 넉넉한 쪽을 가리켜요.', '연료 바늘'],
  brake: ['🛑 브레이크', '살살 굴려 보고 밟으니 조용히 멈춰요.', '브레이크'],
  wiper: ['🌧️ 와이퍼', '물을 뿌리고 돌리니 유리가 깨끗해져요.', '와이퍼'],
  tire: ['🛞 타이어', '네 바퀴가 모두 통통하고 홈도 깊어요.', '타이어'],
};
// 고장 일곱: say 차 주인이 하는 말(둘이나 셋이 같은 말을 한다. 말만 듣고는 모른다), bad { 살펴볼 곳: 이상한 점 }, part 고를 답, fix 고친 일, why 까닭
const COLD = '아침부터 시동이 걸리지 않아요.', RAIN = '비 오는 밤에 운전하기가 무서워요.', NOISE = '달리고 나면 자꾸 이상한 소리가 나요.';
export const FAULTS = {
  battery: { say: COLD, part: '🔋 배터리', bad: { key: '찰칵 소리만 나고 엔진이 돌지 않아요.', light: '두 불이 모두 희미해요.', gauge: '바늘은 넉넉한데 계기판 불이 희미해요.' }, fix: '새 배터리로 바꾸었어요.', why: '배터리에 전기가 모자라면 시동이 안 걸리고 전조등도 어두워져요.' },
  fuel: { say: COLD, part: '⛽ 연료', bad: { key: '쉬리릭 돌기만 하고 걸리지 않아요.', gauge: '바늘이 맨 아래에 있어요!' }, fix: '연료를 가득 채웠어요.', why: '전조등이 환했으니 배터리는 괜찮았어요. 태울 연료가 없어서 엔진이 돌지 못했어요.' },
  bulb: { say: RAIN, part: '💡 전조등 전구', bad: { light: '한쪽 불만 켜져요!' }, fix: '나간 전구를 새것으로 바꾸었어요.', why: '전조등은 밤길을 비추고, 맞은편에서 오는 사람에게 내 차가 있다고 알려 줘요.' },
  wiper: { say: RAIN, part: '🌧️ 와이퍼 고무', bad: { wiper: '닦은 자리에 물 줄이 그대로 남아요!' }, fix: '와이퍼 고무를 새것으로 바꾸었어요.', why: '닦아도 유리가 깨끗해지지 않으면 고무가 닳았거나 갈라졌다는 뜻이에요.' },
  tread: { say: RAIN, part: '🛞 닳은 타이어', bad: { tire: '홈이 얕아요. 100원 동전을 거꾸로 꽂으니 장군님 모자가 다 보여요!' }, fix: '홈이 깊은 새 타이어로 갈았어요.', why: '타이어 홈은 빗길에서 물을 빼 줘요. 홈이 닳으면 미끄러지기 쉬워요.' },
  pad: { say: NOISE, part: '🛑 브레이크 패드', bad: { brake: '끼이익! 높은 소리가 나고 패드가 얇아요.' }, fix: '브레이크 패드를 두꺼운 새것으로 바꾸었어요.', why: '패드가 다 닳으면 속에 든 쇠 조각이 닿아 끼익 소리로 알려 주는 차가 많아요.' },
  flat: { say: NOISE, part: '📌 타이어 구멍', bad: { tire: '못이 박혀서 바퀴 하나가 납작해요!' }, fix: '못을 뽑고 구멍을 때운 뒤 바람을 채웠어요.', why: '바람이 빠진 바퀴로 달리면 덜컹덜컹 소리가 나고 차가 기울어요.' },
};
export const FAULT_IDS = Object.keys(FAULTS);
// 그 부품이 고장인지 알려면 꼭 해 보아야 하는 일
export const PROOF = { battery: ['key', 'light'], fuel: ['key', 'gauge'], bulb: ['light'], wiper: ['wiper'], tread: ['tire'], pad: ['brake'], flat: ['tire'] };

// ---------- 차 그림 (300×180, 오른쪽이 앞) ----------
const dark = (hex, k = 0.78) => { const n = parseInt(hex.slice(1), 16); return `#${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0')).join('')}`; };
const wheel = (x, y = 134, r = 19) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#2B2D33"/><circle cx="${x}" cy="${y}" r="${r * 0.58}" fill="#C9D3DB"/><circle cx="${x}" cy="${y}" r="${r * 0.2}" fill="#6B7480"/></g>`;
const lamp = (x, y, h = 10) => `<rect x="${x}" y="${y - h / 2}" width="7" height="${h}" rx="3" fill="#FFF0A8" stroke="#C9A23C"/>`;
const GL = '#CDEBF7', INK = '#4A5058';
// 하나: [바퀴들, 무늬 붙일 자리 [x, y], 그림(색)]
const DRAW = {
  open: [[wheel(98), wheel(206)], [152, 116], (c) => `<rect x="104" y="72" width="16" height="34" rx="7" fill="#6B4A35"/><rect x="142" y="72" width="16" height="34" rx="7" fill="#6B4A35"/><path d="M178 98 164 62h7l24 36Z" fill="${GL}" stroke="${INK}" stroke-width="2"/><path d="M56 136v-26q0-10 12-11l34-3h84l30 5q26 4 28 16v19Z" fill="${c}"/><path d="M60 126h184" stroke="${dark(c)}" stroke-width="4"/>${lamp(238, 112)}`],
  truck: [[wheel(88), wheel(208)], [92, 114], (c) => `<g><rect x="54" y="80" width="26" height="20" fill="#C98E57"/><rect x="84" y="80" width="26" height="20" fill="#B97E48"/><g fill="#E8484A"><circle cx="61" cy="78" r="6"/><circle cx="73" cy="78" r="6"/></g><g fill="#F4A53C"><circle cx="91" cy="78" r="6"/><circle cx="103" cy="78" r="6"/></g></g><path d="M44 96h92v40H44Z" fill="${dark(c, 0.88)}"/><path d="M136 136V66q0-10 10-10h34q10 0 14 9l12 28 34 6q10 2 10 12v25Z" fill="${c}"/><path d="M150 68h28q4 0 6 4l10 24h-44Z" fill="${GL}" stroke="${INK}" stroke-width="2"/>${lamp(244, 112)}`],
  jeep: [[wheel(98, 132, 23), wheel(206, 132, 23)], [152, 112], (c) => `<path d="M84 92V56h74l24 36" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M160 58l22 34h6l-20-36Z" fill="${GL}" stroke="${INK}" stroke-width="2"/><rect x="104" y="72" width="16" height="24" rx="6" fill="#6B4A35"/><circle cx="54" cy="104" r="15" fill="#2B2D33"/><circle cx="54" cy="104" r="7" fill="#C9D3DB"/><path d="M62 136V90h126l6-2h44q8 0 8 9v39Z" fill="${c}"/><path d="M194 100h46" stroke="${dark(c)}" stroke-width="4"/>${lamp(240, 106, 12)}`],
  police: [[wheel(96), wheel(208)], [120, 116], (c) => `<rect x="138" y="48" width="14" height="10" rx="3" fill="#E8484A"/><rect x="152" y="48" width="14" height="10" rx="3" fill="#3F73D8"/><path d="M50 136v-24q0-10 12-12l24-3 24-32q5-7 14-7h48q9 0 15 6l28 32 28 5q12 2 12 14v21Z" fill="${c}"/><path d="M104 96l18-24q3-4 8-4h16v28ZM154 68h16q6 0 10 5l20 23h-46Z" fill="${GL}" stroke="${INK}" stroke-width="2"/><path d="M54 124h198" stroke="#FFFFFF" stroke-width="8" opacity=".85"/>${lamp(246, 112)}`],
  fire: [[wheel(88), wheel(212)], [104, 104], (c) => `<g stroke="#E8E4DA" stroke-width="4"><path d="M34 52h132M34 64h132"/><path d="M48 52v12M70 52v12M92 52v12M114 52v12M136 52v12M158 52v12" stroke-width="3"/></g><rect x="186" y="46" width="26" height="9" rx="4" fill="#4FA9DE"/><path d="M42 136V72h126V56h54q9 0 12 9l12 29q4 4 4 12v30Z" fill="${c}"/><path d="M182 68h34q4 0 6 4l9 22h-49Z" fill="${GL}" stroke="${INK}" stroke-width="2"/><path d="M42 122h208" stroke="#FFF6E6" stroke-width="7"/>${lamp(243, 110)}`],
  bus: [[wheel(84), wheel(216)], [150, 112], (c) => `<g fill="#6B4A35"><rect x="62" y="56" width="14" height="26" rx="6"/><rect x="98" y="56" width="14" height="26" rx="6"/><rect x="134" y="56" width="14" height="26" rx="6"/><rect x="170" y="56" width="14" height="26" rx="6"/></g><path d="M222 80 214 44h8l22 36Z" fill="${GL}" stroke="${INK}" stroke-width="2"/><path d="M34 136V86q0-8 8-8h200q9 0 12 9l8 26v23Z" fill="${c}"/><path d="M34 90h220" stroke="#FFF6E6" stroke-width="5"/>${lamp(253, 112)}`],
  cargo: [[wheel(72, 134, 18), wheel(112, 134, 18), wheel(218, 134, 18)], [198, 116], (c) => `<rect x="30" y="66" width="134" height="58" fill="#B98A57"/><path d="M30 80h134M30 94h134M30 108h134" stroke="#8E6237" stroke-width="3"/><path d="M34 62v66M97 62v66M160 62v66" stroke="#7A4E2D" stroke-width="5"/><rect x="28" y="122" width="150" height="10" fill="${INK}"/><path d="M172 136V54q0-9 9-9h40q9 0 13 9l12 34q6 4 6 14v34Z" fill="${c}"/><path d="M186 58h32q4 0 6 4l10 28h-48Z" fill="${GL}" stroke="${INK}" stroke-width="2"/>${lamp(245, 112)}`],
  monster: [[wheel(94, 122, 34), wheel(208, 122, 34)], [92, 72], (c) => `<rect x="80" y="98" width="142" height="10" rx="4" fill="${INK}"/><path d="M50 62h84v38H50Z" fill="${dark(c, 0.88)}"/><path d="M134 100V38q0-9 9-9h36q9 0 13 8l12 26 34 5q10 2 10 12v20Z" fill="${c}"/><path d="M148 41h28q4 0 6 4l10 20h-44Z" fill="${GL}" stroke="${INK}" stroke-width="2"/>${lamp(242, 78)}`],
  sport: [[wheel(94), wheel(212)], [150, 116], (c) => `<path d="M40 82h36v7H40Z" fill="${dark(c)}"/><path d="M56 88v16" stroke="${dark(c)}" stroke-width="6"/><path d="M42 136v-20q2-12 18-14l36-4 26-24q7-6 16-6h26q10 0 18 7l24 23 42 8q16 4 16 16v14Z" fill="${c}"/><path d="M114 98l18-17q4-3 9-3h23q6 0 10 4l18 16Z" fill="${GL}" stroke="${INK}" stroke-width="2"/><path d="M50 126h206" stroke="${dark(c)}" stroke-width="4"/>${lamp(252, 116, 8)}`],
};
const mark = (n, x, y) => [
  () => '', () => `<path d="M${x - 34} ${y - 4}h68M${x - 34} ${y + 5}h68" stroke="#FFFFFF" stroke-width="4"/>`,
  () => `<path d="M${x} ${y + 11}q-14-9-14-17a7 7 0 0 1 14-3 7 7 0 0 1 14 3q0 8-14 17Z" fill="#FF6FA5" stroke="#fff" stroke-width="2"/>`,
  () => `<path d="M${x} ${y - 13}l4 9 10 1-7.5 6.500 2 10-8.5-5-8.5 5 2-10-7.5-6.500 10-1Z" fill="#F7C93C" stroke="#fff" stroke-width="2"/>`,
  () => `<circle cx="${x}" cy="${y}" r="12" fill="#fff"/><path d="M${x - 5} ${y - 6}h10l-6 13" stroke="#2B2D33" stroke-width="3" fill="none"/>`,
  () => `<path d="M${x + 24} ${y + 8}h-46q8-4 6-14 8 2 10 6 0-8 8-12 2 8 10 8 8 2 12 12Z" fill="#FF8A3D" stroke="#FFE45C" stroke-width="2"/>`,
  () => `<path d="M${x + 4} ${y - 14}l-14 16h8l-4 12 14-16h-8Z" fill="#F7C93C" stroke="#fff" stroke-width="2"/>`,
][n]();
// 몬스터 트럭은 바퀴가 몸을 가리므로 무늬를 바퀴보다 먼저 그린다
export function carSvg(item, look) {
  const [c, s] = carLook(look), D = DRAW[item] || DRAW.open;
  return `<ellipse cx="150" cy="155" rx="112" ry="7" fill="#2B2D33" opacity=".16"/>${D[2](CAR_COLS[c][1])}${mark(s, ...D[1])}${D[0].join('')}`;
}

// ---------- 가까이 본 그림: 살펴본 곳과 그 결과 ----------
const say = (t, x = 150, y = 28, c = '#3A3640') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="20" font-weight="700" fill="${c}">${t}</text>`;
const BADC = '#C9483B';
const beam = (x, on) => `${on ? `<path d="M${x - 14} 92 ${x - 34} 172h68L${x + 14} 92Z" fill="#FFE98A" opacity="${on === 1 ? 0.75 : 0.22}"/>` : ''}<circle cx="${x}" cy="88" r="17" fill="${on === 1 ? '#FFF6C2' : on ? '#C9B878' : '#6B7480'}" stroke="#F4F1EA" stroke-width="4"/>${on ? '' : `<path d="M${x - 6} 82l12 12M${x + 6} 82l-12 12" stroke="#2B2D33" stroke-width="3"/>`}`;
const disc = (thin) => `<circle cx="138" cy="102" r="60" fill="#C9D3DB" stroke="#8A939E" stroke-width="4"/><circle cx="138" cy="102" r="20" fill="#8A939E"/><g fill="#6B7480">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${138 + Math.cos((a * Math.PI) / 180) * 33}" cy="${102 + Math.sin((a * Math.PI) / 180) * 33}" r="5"/>`).join('')}</g><rect x="${thin ? 190 : 176}" y="70" width="${thin ? 6 : 20}" height="62" rx="3" fill="#7A4E2D"/><path d="M196 62h26q8 0 8 8v62q0 8-8 8h-26Z" fill="#C9483B"/>`;
export const SCENE = {
  key: (f) => {
    const ok = f !== 'battery' && f !== 'fuel';
    return `<rect x="70" y="62" width="160" height="84" rx="14" fill="#8A939E"/><rect x="84" y="46" width="132" height="22" rx="8" fill="${ok ? '#4CAF6A' : '#6B7480'}"/><g fill="#5B6470"><rect x="92" y="78" width="20" height="54" rx="6"/><rect x="122" y="78" width="20" height="54" rx="6"/><rect x="152" y="78" width="20" height="54" rx="6"/><rect x="182" y="78" width="20" height="54" rx="6"/></g>${ok ? '<g stroke="#F4A53C" stroke-width="5" stroke-linecap="round"><path d="M52 74 36 64M50 104H30M52 134l-16 10M248 74l16-10M250 104h20M248 134l16 10"/></g>' : ''}${say(ok ? '부르릉!' : f === 'battery' ? '찰칵…' : '쉬리릭… 쉬리릭…', 150, 30, ok ? '#2F7D46' : BADC)}`;
  },
  light: (f) => `<rect width="300" height="180" fill="#2E3350"/>${beam(96, f === 'battery' ? 2 : 1)}${beam(204, f === 'battery' ? 2 : f === 'bulb' ? 0 : 1)}<path d="M70 76V50q4-22 26-24h108q22 2 26 24v26q-12-8-26-8H96q-14 0-26 8Z" fill="#4FA9DE"/><rect x="122" y="80" width="56" height="18" rx="6" fill="#23263C"/><path d="M96 32h108l12 24H84Z" fill="${GL}"/>`,
  gauge: (f) => {
    const a = ((f === 'fuel' ? 205 : 325) * Math.PI) / 180, x = 150 + Math.cos(a) * 72, y = 132 + Math.sin(a) * 72;
    return `<rect width="300" height="180" fill="${f === 'battery' ? '#1C1D22' : '#2E3350'}"/><g opacity="${f === 'battery' ? 0.4 : 1}"><path d="M58 132a92 92 0 0 1 184 0" fill="none" stroke="#F4F1EA" stroke-width="8"/><path d="M58 132a92 92 0 0 1 12-46" fill="none" stroke="#E8484A" stroke-width="8"/><path d="M150 132 ${x.toFixed(1)} ${y.toFixed(1)}" stroke="#FFB03C" stroke-width="7" stroke-linecap="round"/><circle cx="150" cy="132" r="11" fill="#F4F1EA"/><g fill="#F4F1EA" font-size="22" font-weight="700" text-anchor="middle"><text x="58" y="160">E</text><text x="242" y="160">F</text></g><text x="150" y="168" text-anchor="middle" font-size="15" fill="#F4F1EA">E 비었음, F 가득</text></g>`;
  },
  brake: (f) => `${disc(f === 'pad')}${f === 'pad' ? `<g stroke="${BADC}" stroke-width="4" fill="none"><path d="M240 62l12-8-2 14 14-6M240 142l12 8-2-14 14 6"/></g>` : ''}${say(f === 'pad' ? '끼이익!' : '스윽', 256, 40, f === 'pad' ? BADC : '#2F7D46')}<path d="M${f === 'pad' ? 193 : 186} 134v18" stroke="#5B4227" stroke-width="2.5"/><text x="190" y="170" text-anchor="middle" font-size="16" font-weight="700" fill="#5B4227">${f === 'pad' ? '얇은 패드' : '두꺼운 패드'}</text>`,
  wiper: (f) => {
    const drops = [[60, 50], [90, 36], [130, 28], [176, 30], [214, 42], [240, 62], [46, 80], [252, 92]].map(([x, y]) => `<path d="M${x} ${y}q-5 8 0 11 5-3 0-11Z" fill="#7FB9E0"/>`).join('');
    return `<path d="M40 150 62 30q4-12 18-12h140q14 0 18 12l22 120Z" fill="#DDF1FA" stroke="${INK}" stroke-width="5"/>${drops}<path d="M72 148a78 78 0 0 1 156 0Z" fill="#F6FDFF"/>${f === 'wiper' ? '<g fill="none" stroke="#7FB9E0" stroke-width="6" opacity=".9"><path d="M88 148a62 62 0 0 1 124 0"/><path d="M104 148a46 46 0 0 1 92 0" stroke-dasharray="22 9"/><path d="M122 148a28 28 0 0 1 56 0"/></g>' : '<path d="M118 90l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z" fill="#F7C93C"/>'}<path d="M150 150 204 92" stroke="#2B2D33" stroke-width="6" stroke-linecap="round"/><circle cx="150" cy="150" r="7" fill="#2B2D33"/>`;
  },
  tire: (f) => {
    if (f === 'flat') return `<path d="M30 152h240" stroke="#8A939E" stroke-width="6"/><path d="M92 92a58 58 0 1 1 116 0q0 26 16 40 10 18-10 18H86q-20 0-10-18 16-14 16-40Z" fill="#2B2D33"/><circle cx="150" cy="92" r="33" fill="#C9D3DB"/><circle cx="150" cy="92" r="9" fill="#6B7480"/><path d="M203 104l20-8" stroke="#D9A73E" stroke-width="6" stroke-linecap="round"/><path d="M220 88l6 16" stroke="#D9A73E" stroke-width="5" stroke-linecap="round"/>${say('푸시식…', 246, 60, BADC)}`;
    const d = f === 'tread' ? 8 : 40; // 동전이 들어가는 깊이
    return `<g transform="translate(150 ${66 + d})"><circle r="30" fill="#D5DAE0" stroke="#9AA3AD" stroke-width="3"/><path d="M-9-18q9-8 18 0l-3 8h-12Z" fill="#B4BBC4"/><ellipse cy="-2" rx="11" ry="13" fill="#EEF1F4"/><path d="M-5-6h3M2-6h3" stroke="#6B7480" stroke-width="2"/><path d="M-20 8h40l-7 5q-3 13-13 13T-13 13Z" fill="#6B7480"/></g><rect x="22" y="94" width="256" height="58" rx="8" fill="#3A3D45"/>${[50, 92, 194, 236].map((x) => `<rect x="${x}" y="94" width="14" height="${f === 'tread' ? 7 : 34}" fill="#E9E4DA"/>`).join('')}<path d="M118 94h64" stroke="#15171A" stroke-width="4"/>${say(f === 'tread' ? '모자가 다 보여요' : '모자가 홈에 숨었어요', 150, f === 'tread' ? 28 : 50, f === 'tread' ? BADC : '#2F7D46')}`;
  },
};
