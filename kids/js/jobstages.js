// 진숲 어린이 마을 — 마을 일 세 단계 (2026-12-08)
// 마을의 모든 일(고치기, 닦기, 점검, 길 메우기, 조립, 배, 수출 가구·빵)은 세 단계로 나뉜다.
// 한 아이는 같은 일에서 한 단계만 하고(서버 kids_job_done이 막는다), 다음 단계는 다른 친구가 한다.
// 단계마다 손이 더 가는 놀이를 한다. 실수가 너무 많거나 시간이 다 되면 그 단계를 처음부터 다시 한다.
// 놀이 엔진 다섯: timing(바늘이 초록 칸에 올 때 누르기), order(정해진 차례대로 시간 안에), hold(꾹 눌러 채우다가 초록 칸에서 떼기),
// wipe(시간 안에 문질러 닦기), taps(나타났다 사라지는 것을 재빨리 누르기).
import { h } from './ui.js';
import { sfx } from './sound.js';
import { FRACTIONS } from './oil-data.js';
import { weigh, shape, deco } from './bakestudio.js';
import { ruler, joint, paint } from './woodstudio.js';
import { conduct, circuit, bulbs, lightpaint } from './lightstudio.js';
import { gasfill, inflate, windfly, balloonpaint } from './balloonstudio.js';
import { leak, trim, loadline, boatpaint } from './boatstudio.js';
import { level, lay, pathpaint, tamp } from './pathstudio.js';
import { clinic, nuts, wash, carpaint } from './garagestudio.js';
import { BREADS, ovenSvg, svgBox } from './baker-data.js';

const buzz = (ms = 18) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 그대로 */ } };
const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; } return b; };

// ---------- 일마다 세 단계 ----------
// timing의 speed: 바늘이 1초에 가는 거리(막대 전체 폭을 1로). 바늘은 일정한 속도로 왔다 갔다 한다 (2026-12-09 고침: 너무 빨라 맞추기 어려웠다)
const T = (o) => ({ engine: 'timing', n: 5, zone: 0.22, shrink: 0.015, speed: 0.8, miss: 2, ...o });
const O = (o) => ({ engine: 'order', time: 16, miss: 2, ...o });
const H = (o) => ({ engine: 'hold', rounds: 3, zone: [0.7, 0.9], shrink: 0.03, speed: 0.45, miss: 2, ...o });
const W = (o) => ({ engine: 'wipe', cols: 6, rows: 4, need: 1, time: 25, ...o });
const P = (o) => ({ engine: 'taps', n: 6, life: 1500, miss: 2, ...o });
export const STAGES = {
  repair: [
    P({ name: '낡은 못 뽑기', icon: '🔩', theme: 'wood', lead: '녹슨 못이 튀어나오면 사라지기 전에 재빨리 눌러 뽑아요.' }),
    T({ name: '새 널빤지 자르기', art: 'saw', btn: '🪚 쓱싹!', speed: 0.75, lead: '톱이 초록 칸에 올 때 눌러 곧게 잘라요. 다섯 번 켜요.' }),
    T({ name: '못 박기', art: 'nails', n: 6, zone: 0.2, speed: 0.85, btn: '🔨 쾅!', lead: '바늘이 초록 칸에 올 때 망치를 내리쳐요. 못 셋에 두 번씩.' }),
  ],
  boatfix: [
    P({ name: '들뜬 널빤지 떼기', icon: '🔩', theme: 'hull', lead: '들뜬 널빤지의 못이 튀어나오면 재빨리 눌러 뽑아요.' }),
    H({ name: '틈 메우기', btn: '꾹 눌러 메우기', fill: '#8A6A4A', lead: '널빤지 사이 틈에 메움 재료를 채워요. 꾹 누르고 있다가 초록 칸에서 손을 떼요. 넘치면 다시!' }),
    T({ name: '못 박기', art: 'nails', hull: true, n: 6, zone: 0.2, speed: 0.85, btn: '🔨 쾅!', lead: '바늘이 초록 칸에 올 때 망치를 내리쳐요. 못 셋에 두 번씩.' }),
  ],
  clean: [
    P({ name: '나뭇잎 털기', icon: '🍂', theme: 'panel', lead: '판 위에 떨어진 나뭇잎을 재빨리 눌러 털어 내요.' }),
    W({ name: '솔로 문지르기', cell: 'dust', need: 2, time: 25, lead: '먼지 낀 칸을 두 번씩 문질러요. 시간 안에 다 닦아야 해요.' }),
    W({ name: '물로 헹구기', cell: 'water', need: 1, time: 14, lead: '물기를 남김없이 닦아 내요. 시간이 짧아요!' }),
  ],
  snow: [
    W({ name: '눈 쓸기', cell: 'snow', need: 2, time: 25, lead: '판 위의 눈을 두 번씩 쓸어 내요. 시간 안에 다 해야 해요.' }),
    H({ name: '얼음 녹이기', btn: '♨️ 꾹 눌러 녹이기', fill: '#7FC4F0', lead: '따뜻한 물로 얼음을 녹여요. 꾹 누르고 있다가 초록 칸에서 손을 떼요. 너무 오래 부으면 다시!' }),
    W({ name: '판 닦기', cell: 'water', need: 1, time: 14, lead: '녹은 물기를 남김없이 닦아 내요.' }),
  ],
  inspect: [
    H({ name: '날개 멈추기', rounds: 2, btn: '⏹️ 꾹 눌러 멈추기', fill: '#E2A23A', lead: '브레이크를 꾹 눌러 날개를 천천히 멈춰요. 초록 칸에서 손을 떼요.' }),
    O({ name: '볼트 조이기', art: 'bolts', time: 14, miss: 1, parts: [1, 2, 3, 4, 5, 6].map((k) => ({ name: `${k}번 볼트`, icon: '🔩' })), lead: '1번 볼트부터 6번까지 차례대로 조여요. 시간 안에!' }),
    P({ name: '금 간 곳 찾기', icon: '🔍', theme: 'blade', lead: '날개를 살피다 반짝이는 곳이 보이면 재빨리 눌러 표시해요.' }),
  ],
  pave: [
    P({ name: '부스러기 쓸어 내기', icon: '🪨', theme: 'road', n: 7, life: 1400, lead: '구멍 속 돌 부스러기가 보이면 재빨리 눌러 쓸어 내요.' }),
    H({ name: '아스팔트 붓기', btn: '꾹 눌러 붓기', fill: '#3B3B42', lead: '아스팔트를 꾹 눌러 붓다가 초록 칸에서 손을 떼요. 세 번 부어요. 넘치면 다시!' }),
    T({ name: '쿵쿵 다지기', art: 'tamp', btn: '🔨 쿵!', speed: 0.8, lead: '바늘이 초록 칸에 올 때 눌러 볼록한 곳을 다져요.' }),
  ],
  assemble: [
    O({ name: '뼈대와 바퀴', art: 'car', parts: [{ name: '뼈대', icon: '🔩' }, { name: '바퀴', icon: '⚫', n: 4 }], lead: '뼈대를 놓고 바퀴 넷을 달아요. 차례대로, 시간 안에!' }),
    O({ name: '몸체와 운전대', art: 'car', parts: [{ name: '몸체', icon: '🚗' }, { name: '문', icon: '🚪', n: 2 }, { name: '운전대', icon: '⭕' }, { name: '의자', icon: '💺', n: 2 }], lead: '몸체, 문 둘, 운전대, 의자 둘. 차례대로, 시간 안에!' }),
    H({ name: '칠하고 불빛 켜기', btn: '🎨 꾹 눌러 칠하기', fill: '#D9483B', lead: '칠을 알맞게 뿌려요. 꾹 누르고 있다가 초록 칸에서 손을 떼요. 흘러내리면 다시!' }),
  ],
  shipbuild: [
    O({ name: '용골과 늑골', art: 'ship', parts: [{ name: '용골', icon: '🪵' }, { name: '늑골', icon: '🦴', n: 5 }], lead: '배 밑바닥 한가운데에 용골을 놓고 늑골 다섯을 세워요. 차례대로, 시간 안에!' }),
    T({ name: '널빤지 박기', art: 'nails', hull: true, n: 6, zone: 0.2, speed: 0.85, btn: '🔨 쾅!', lead: '늑골에 널빤지를 대고 못을 박아요. 바늘이 초록 칸에 올 때!' }),
    O({ name: '돛대 세우기', art: 'ship', parts: [{ name: '갑판', icon: '🟧' }, { name: '돛대', icon: '🪵' }, { name: '돛', icon: '⛵' }, { name: '밧줄', icon: '🪢', n: 2 }, { name: '물 검사', icon: '💧' }], lead: '갑판, 돛대, 돛, 밧줄 둘, 물 검사. 차례대로, 시간 안에!' }),
  ],
  furniture: [
    T({ name: '나무 자르기', art: 'saw', btn: '🪚 쓱싹!', speed: 0.75, lead: '톱이 초록 칸에 올 때 눌러 곧게 잘라요. 다섯 번 켜요.' }),
    W({ name: '사포질', cell: 'wood', need: 2, time: 25, lead: '거친 나무를 두 번씩 문질러 매끈하게 해요. 시간 안에!' }),
    O({ name: '다리 달고 칠하기', art: 'furn', parts: [{ name: '다리', icon: '🦵', n: 4 }, { name: '등받이', icon: '🪑' }, { name: '칠하기', icon: '🖌️' }], lead: '다리 넷, 등받이, 칠하기. 차례대로, 시간 안에!' }),
  ],
  scrape: [
    W({ name: '위쪽 따개비 떼기', cell: 'barnacle', rows: 3, need: 2, time: 22, lead: '물 위쪽 따개비를 두 번씩 긁어 떼어 내요. 시간 안에!' }),
    W({ name: '아래쪽 따개비 떼기', cell: 'barnacle', rows: 3, need: 3, time: 28, lead: '물 아래쪽 따개비는 더 단단해요. 세 번씩 긁어요.' }),
    H({ name: '배 바닥 칠하기', btn: '🖌️ 꾹 눌러 칠하기', fill: '#B03A3A', lead: '배 바닥에 칠을 알맞게 해요. 꾹 누르고 있다가 초록 칸에서 손을 떼요.' }),
  ],
  bakeorder: [
    T({ name: '반죽 치대기', art: 'knead', n: 8, zone: 0.26, shrink: 0.01, speed: 0.7, miss: 3, btn: '👐 꾹!', lead: '반죽이 초록 칸에 올 때마다 꾹 치대요. 여덟 번!' }),
    T({ name: '오븐에서 굽기', art: 'oven', n: 2, zone: 0.18, shrink: 0, speed: 0.4, miss: 2, btn: '🧤 꺼내기', lead: '빵 색이 노릇노릇한 초록 칸에 올 때 꺼내요. 두 판을 구워요.' }),
    P({ name: '상자에 담기', icon: '🍞', theme: 'box', n: 8, life: 1300, lead: '오븐에서 나온 빵이 보이면 재빨리 눌러 상자에 담아요.' }),
  ],
  // 직업학교 제빵사 수업 (2026-12-27): 누구나 하는 빵 굽기와 달리 저울로 재고 손으로 빚는다. 시험은 빚어서 굽기까지
  baker: [
    { engine: 'weigh', name: '저울로 재료 재기', items: BREADS.redbean.weigh, lead: '제빵사는 눈대중으로 하지 않고 저울로 재요. 꾹 눌러 담다가 초록 칸에서 손을 떼요.' },
    { engine: 'shape', name: '단팥빵 빚기', steps: BREADS.redbean.shape },
    { engine: 'chain', name: '크림빵을 빚어 굽기', parts: [{ engine: 'shape', steps: BREADS.cream.shape }, T({ art: 'oven', pic: 'cream', n: 3, zone: 0.18, shrink: 0, speed: 0.42, miss: 2, btn: '🧤 꺼내기', lead: '빵 색이 노릇노릇한 초록 칸에 올 때 꺼내요. 세 판을 구워요.' })] },
  ],
  // 직업학교 목수 수업 (2026-12-27): 누구나 하는 가구 만들기와 달리 자로 재서 자르고 홈을 맞춘다
  carpenter: [
    { engine: 'ruler', name: '재고 자르기', items: [['널빤지', 8], ['다리', 13], ['등받이', 17]], lead: '목수는 먼저 재고 나서 잘라요. 연필을 끌어 자의 눈금에 맞추고 금을 그어요.' },
    { engine: 'joint', name: '짜맞춤', n: 4, cells: 4, picks: 3, lead: '못을 쓰지 않고 나무끼리 끼워 맞춰요. 홈에 빈틈없이 들어갈 조각을 골라요.' },
    { engine: 'chain', name: '재고 맞추고 못 박기', parts: [{ engine: 'ruler', items: [['상판', 16]], lead: '상판부터 재서 잘라요.' }, { engine: 'joint', n: 2, cells: 5, picks: 3, lead: '다리를 끼울 홈을 맞춰요.' }, T({ art: 'nails', n: 6, zone: 0.2, speed: 0.85, btn: '🔨 쾅!', lead: '바늘이 초록 칸에 올 때 망치를 내리쳐요. 못 셋에 두 번씩.' })] },
  ],
  // 직업학교 정비사 수업 (2026-12-27): 누구나 하는 조립과 달리 살펴보고 까닭을 찾아 고친다
  mechanic: [
    { engine: 'clinic', name: '고장 찾기', n: 2, item: 'open' },
    { engine: 'nuts', name: '바퀴 끼우기', lead: '너트 다섯 개를 별을 그리듯 건너편으로 옮겨 가며 조여요. 먼저 절반 힘으로 골라요.' },
    { engine: 'chain', name: '고장 찾아 고치고 세차하기', parts: [{ engine: 'clinic', n: 3, item: 'truck' }, { engine: 'nuts' }, { engine: 'wash', item: 'truck' }] },
  ],
  // 직업학교 전기 기술자 수업 (2026-12-27): 전기가 다니는 길을 손으로 이어 본다
  electric: [
    { engine: 'conduct', name: '끊어진 곳 잇기', n: 4 },
    { engine: 'circuit', name: '전깃줄 잇기', cols: 4, rows: 4 },
    { engine: 'chain', name: '전선 잇고 전구 달기', parts: [{ engine: 'conduct', n: 2 }, { engine: 'circuit', cols: 4, rows: 5 }, { engine: 'bulbs', n: 2 }] },
  ],
  // 직업학교 길 닦는 사람 수업 (2026-12-27): 모래를 고르고, 돌을 끼우고, 다진다
  paver: [
    { engine: 'level', name: '수평 맞추기', n: 3 },
    { engine: 'lay', name: '돌 끼워 맞추기', cols: 5, rows: 4 },
    { engine: 'chain', name: '고르고 끼우고 다지기', parts: [{ engine: 'level', n: 2 }, { engine: 'lay', cols: 6, rows: 4 }, { engine: 'tamp', item: 'brick' }] },
  ],
  // 직업학교 배 만드는 사람 수업 (2026-12-27): 틈을 메우고, 균형을 맞추고, 알맞게 싣는다
  shipwright: [
    { engine: 'leak', name: '틈 메우기', n: 8 },
    { engine: 'trim', name: '짐 균형 맞추기', n: 2 },
    { engine: 'chain', name: '메우고 맞추고 싣기', parts: [{ engine: 'leak', n: 6 }, { engine: 'trim', n: 1, hard: true }, { engine: 'loadline', n: 2 }] },
  ],
  // 직업학교 정유 기술자 수업 (2026-12-27): 원유를 나누고, 나온 가스를 알맞게 담고, 그 가스로 열기구를 띄운다
  refiner: [
    O({ name: '기름 나누기', art: 'tower', time: 25, parts: FRACTIONS.map(([name, icon]) => ({ name, icon })), lead: '원유를 데우면 끓는 온도가 낮은 것부터 김이 되어 탑 위로 올라가요. 맨 위 칸부터 아래로 차례대로 꺼내요.' }),
    { engine: 'gasfill', name: '가스통 채우기', n: 3 },
    { engine: 'chain', name: '담고 띄우고 날기', parts: [{ engine: 'gasfill', n: 2 }, { engine: 'inflate', n: 6 }, { engine: 'windfly', n: 4 }] },
  ],
  // 진숲 정유 (2026-12-25): 배에서 원유를 옮기고, 데워서 나누고, 기름차에 싣는다. 나누는 차례는 끓는 온도가 낮은 것부터 (oil-data.js FRACTIONS)
  refine: [
    T({ name: '원유 옮기기', art: 'pump', n: 5, zone: 0.24, speed: 0.75, btn: '🛢️ 펌프 쭉!', lead: '배에 실린 원유를 탱크로 옮겨요. 바늘이 초록 칸에 올 때 펌프를 눌러요. 다섯 번!' }),
    O({ name: '데워서 나누기', art: 'tower', time: 20, parts: FRACTIONS.map(([name, icon]) => ({ name, icon })), lead: '원유를 데우면 끓는 온도가 낮은 것부터 김이 되어 위로 올라가요. 맨 위 칸부터 아래로 차례대로 꺼내요.' }),
    H({ name: '기름차에 싣기', btn: '⛽ 꾹 눌러 싣기', fill: '#F2C94C', lead: '나눈 기름을 기름차에 실어요. 꾹 누르고 있다가 초록 칸에서 손을 떼요. 넘치면 다시!' }),
  ],
};
export const stagesOf = (kind) => STAGES[kind] || STAGES.repair;

// ---------- 그림 ----------
function art(kind, opt) {
  if (kind === 'nails') {
    const nails = [0, 1, 2].map(() => h('span', { class: 'wk-nail' }));
    const el = h('div', { class: 'wk-plank' + (opt.hull ? ' hull' : '') }, nails);
    return { el, set: (k, n) => {
      const hit = Math.round(k * n), per = Math.max(1, Math.round(n / 3)), cur = Math.min(2, Math.floor(hit / per));
      nails.forEach((x, i) => { const d = Math.max(0, Math.min(per, hit - i * per)); x.style.height = `${Math.max(6, 34 - (d / per) * 28)}px`; x.classList.toggle('in', d >= per); x.classList.toggle('now', i === cur && d < per); });
    } };
  }
  if (kind === 'saw') {
    const cut = h('i', { class: 'jg-cut' });
    const el = h('div', { class: 'jg-board' }, h('i', { class: 'jg-line' }), cut, h('span', { class: 'jg-saw', 'aria-hidden': 'true' }, '🪚'));
    return { el, set: (k) => { el.style.setProperty('--k', String(k)); } };
  }
  if (kind === 'pan') { // 프라이팬: 누를 때마다 뒤집힌다 (내 가게 간식 만들기, 2026-12-25)
    const food = h('b', { 'aria-hidden': 'true' }, opt.pic || '🍳'), el = h('div', { class: 'jg-pan' }, food);
    let n = 0;
    return { el, set: (k) => { food.style.transform = `translateY(${k ? -2 : 0}px) rotateX(${(n = k ? n + 1 : 0) * 180}deg)`; food.style.filter = `brightness(${1.12 - k * 0.22}) saturate(${0.8 + k * 0.6})`; } };
  }
  if (kind === 'craft') { // 직업 작품: 차례대로 할 때마다 흐리던 작품이 또렷해진다 (작업실, 2026-12-25)
    const el = h('div', { class: 'jg-craft', role: 'img', 'aria-hidden': 'true' }, opt.pic ? h('img', { src: opt.pic, alt: '' }) : h('b', {}, '🧰'));
    return { el, set: (k) => { el.style.setProperty('--k', String(k)); } };
  }
  if (kind === 'stitch') { // 천 위의 바늘땀 (내 가게 소품 만들기, 2026-12-25)
    const el = h('div', { class: 'jg-cloth' }, h('i', {}), h('span', { 'aria-hidden': 'true' }, '🪡'));
    return { el, set: (k) => { el.style.setProperty('--k', String(k)); } };
  }
  if (kind === 'tamp') {
    const el = h('div', { class: 'jg-road' }, h('i', { class: 'jg-bump' }));
    return { el, set: (k) => { el.style.setProperty('--k', String(k)); } };
  }
  if (kind === 'oven' && BREADS[opt.pic]) { // 빚은 빵이 오븐 속에서 노릇해진다 (제빵실, 2026-12-27)
    const s = svgBox(ovenSvg(opt.pic)), el = h('div', { class: 'bake-stage bk-oven' }, s);
    return { el, set: (k) => { s.style.filter = `sepia(${(k * 0.55).toFixed(2)}) saturate(${(1 + k * 1.1).toFixed(2)}) brightness(${(1.02 - k * 0.2).toFixed(2)})`; } };
  }
  if (kind === 'knead' || kind === 'oven') {
    const dough = h('i', { class: 'bk-dough' + (kind === 'oven' ? ' rise in-oven' : '') });
    const el = h('div', { class: 'bake-stage' }, dough);
    return { el, dough, set: (k) => { if (kind === 'oven') dough.style.filter = `brightness(${1.1 - k * 0.3}) saturate(${1 + k * 0.6})`; else dough.style.transform = `scale(${1 + k * 0.25}, ${1 + k * 0.2})`; } };
  }
  if (kind === 'pump') { // 배(왼쪽)에서 탱크(오른쪽)로 원유가 옮겨 간다
    const el = h('div', { class: 'jg-pump', 'aria-hidden': 'true' }, h('span', { class: 'jp-ship' }, h('i', {}), h('b', {}, '🚢')), h('span', { class: 'jp-pipe' }, h('i', {})), h('span', { class: 'jp-tank' }, h('i', {}), h('b', {}, '원유 탱크')));
    return { el, set: (k) => { el.style.setProperty('--k', String(k)); el.classList.remove('go'); void el.offsetWidth; if (k > 0) el.classList.add('go'); } };
  }
  if (kind === 'tower') { // 증류탑: 위 칸부터 하나씩 불이 켜진다
    const rows = FRACTIONS.map(([name, icon, use], i) => h('li', { style: `--i:${i}` }, h('b', {}, `${icon} ${name}`), h('small', {}, use)));
    const el = h('div', { class: 'jg-tower' }, h('span', { class: 'jt-hint' }, '가벼워요'), h('ol', {}, rows), h('span', { class: 'jt-hint' }, '무거워요 🔥'));
    return { el, set: (k) => { const n = Math.round(k * rows.length); rows.forEach((x, i) => { x.classList.toggle('on', i < n); x.classList.toggle('now', i === n); }); } };
  }
  const big = { car: '🚗', ship: '🚢', furn: '🪑', bolts: '⚙️' }[kind] || '🔧';
  const chips = h('div', { class: 'wb-chips' });
  const el = h('div', { class: 'wk-build ' + (kind === 'ship' ? 'ship' : kind === 'car' ? 'car' : 'furn'), role: 'img', 'aria-hidden': 'true' }, h('span', { class: 'wb-big' }, big), chips);
  return { el, chips, set: (k) => { el.style.setProperty('--k', String(k)); } };
}

// ---------- 엔진 ----------
// 모든 엔진은 { els, stop } 를 돌려준다. 다 하면 win(), 실패하면 스스로 처음부터 다시 한다.
function failBox(msg, text) { sfx.bonk(); buzz(60); msg.textContent = text; msg.classList.add('bad'); setTimeout(() => msg.classList.remove('bad'), 900); }

function timing(d, win) {
  let hits = 0, misses = 0, pos = 0, t0 = performance.now(), raf = 0, lock = false, zc = 0.5, shown = false;
  const a = art(d.art, d);
  const needle = h('b', { class: 'wk-needle' });
  const zone = h('span', { class: 'wk-zone' }, h('i', {}, '지금!'));
  const meter = h('div', { class: 'wk-meter', 'aria-hidden': 'true' }, zone, needle);
  const count = h('p', { class: 'jg-count' });
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, d.lead);
  const width = () => Math.max(0.14, d.zone - hits * d.shrink);
  // 바늘 자리: 0에서 1까지 일정한 속도로 갔다가 돌아온다(삼각파). 누른 그 순간의 자리로 판정한다
  const posAt = (now) => { const x = (((now - t0) / 1000) * d.speed) % 2; return x <= 1 ? x : 2 - x; };
  const place = () => { const w = width(); zc = 0.15 + w / 2 + Math.random() * (0.7 - w); zone.style.left = `${(zc - w / 2) * 100}%`; zone.style.width = `${w * 100}%`; };
  const paint = () => { count.textContent = `${hits}/${d.n} · 실수 ${misses}/${d.miss}`; a.set(hits / d.n, d.n); };
  const reset = () => { hits = 0; misses = 0; lock = false; place(); paint(); };
  const tick = () => {
    if (!meter.isConnected) { raf = 0; return; }
    pos = posAt(performance.now());
    needle.style.left = `${pos * 100}%`;
    // 바늘이 초록 칸 안에 들어온 동안 칸이 밝아지고 '지금!'이 보이며 단추가 살짝 커진다 (2027-01-02 건의 191번: '초록 칸에서 누르라'는 말을 알기 어려웠다)
    const inZone = Math.abs(pos - zc) <= width() / 2;
    if (inZone !== shown) { shown = inZone; meter.classList.toggle('in', inZone); btn.classList.toggle('wk-now', inZone); }
    raf = requestAnimationFrame(tick);
  };
  const press = () => {
    if (lock) return;
    const w = width();
    pos = posAt(performance.now());
    if (Math.abs(pos - zc) <= w / 2 + 0.04) { // 눈으로 보고 누르는 동안 바늘이 조금 지나가도 봐준다
      hits++;
      (d.art === 'saw' ? sfx.chop : d.art === 'knead' ? sfx.pop : d.art === 'oven' ? sfx.ding : sfx.hammer)();
      buzz();
      if (a.dough && d.art === 'knead') { a.dough.classList.remove('squish'); void a.dough.offsetWidth; a.dough.classList.add('squish'); }
      paint();
      if (hits >= d.n) { lock = true; msg.textContent = '잘했어요! 이 단계를 마쳤어요.'; sfx.ding(); setTimeout(win, 500); return; }
      msg.textContent = '좋아요! 다음!';
      place();
    } else {
      misses++;
      shake(a.el);
      if (misses > d.miss) { lock = true; failBox(msg, '실수가 너무 많아요. 이 단계를 처음부터 다시 해요.'); setTimeout(reset, 1100); return; }
      failBox(msg, '삐끗! 움직이는 까만 바늘이 초록 칸 안에 들어와 \'지금!\'이 보일 때 눌러요.');
      paint();
    }
  };
  place(); paint();
  // 손가락이 닿는 순간 판정한다(휴대폰은 click이 손을 뗄 때 와서 늦다). 자판 Enter·Space는 click으로
  const btn = h('button', { class: 'btn btn-go wk-big jg-holdbtn', type: 'button' }, d.btn);
  raf = requestAnimationFrame(tick);
  // 손가락으로 누른 뒤 따라오는 click은 두 번 누른 것으로 세지 않는다(몇몇 휴대폰은 이 click의 detail이 0이다)
  let lastDown = -1e9;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); lastDown = performance.now(); press(); });
  btn.addEventListener('click', () => { if (performance.now() - lastDown > 700) press(); });
  return { els: [a.el, meter, count, msg, h('div', { class: 'row' }, btn)],
    stop: () => { if (raf) cancelAnimationFrame(raf); raf = 0; } };
}

function order(d, win) {
  const seq = d.parts.flatMap((p) => Array.from({ length: p.n || 1 }, () => p));
  let idx = 0, misses = 0, lock = false, t0 = 0, raf = 0;
  const a = art(d.art, d);
  const bar = h('b', {});
  const timer = h('div', { class: 'wk-hold jg-timer', 'aria-hidden': 'true' }, bar);
  const count = h('p', { class: 'jg-count' });
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, d.lead);
  const box = h('div', { class: 'wk-parts' });
  const paint = () => { count.textContent = `${idx}/${seq.length} · 실수 ${misses}/${d.miss}`; a.set(idx / seq.length); };
  function build() {
    const left = new Map();
    for (const p of seq.slice(idx)) left.set(p.name, (left.get(p.name) || 0) + 1);
    box.replaceChildren(...shuffle(d.parts).map((p) => {
      const n = left.get(p.name) || 0;
      const b = h('button', { class: 'wk-part' + (n ? '' : ' ok'), type: 'button', disabled: !n }, h('span', { 'aria-hidden': 'true' }, p.icon), p.name, p.n ? h('small', {}, ` ×${n}`) : null);
      b.addEventListener('click', () => {
        if (lock) return;
        if (seq[idx].name !== p.name) {
          misses++; shake(a.el);
          if (misses > d.miss) { lock = true; failBox(msg, '차례를 너무 많이 틀렸어요. 이 단계를 처음부터 다시 해요.'); setTimeout(reset, 1100); return; }
          failBox(msg, `차례가 아니에요. 지금은 '${seq[idx].name}' 차례예요.`); paint(); return;
        }
        a.chips && a.chips.append(h('i', { 'aria-hidden': 'true' }, p.icon));
        idx++; sfx.chop(); buzz(); paint();
        if (idx >= seq.length) { lock = true; stopT(); msg.textContent = '잘했어요! 이 단계를 마쳤어요.'; sfx.ding(); setTimeout(win, 500); return; }
        build();
      });
      return b;
    }));
  }
  const stopT = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const run = () => {
    if (!timer.isConnected) { raf = 0; return; }
    const k = Math.max(0, 1 - (performance.now() - t0) / (d.time * 1000));
    bar.style.width = `${k * 100}%`;
    if (k <= 0) { lock = true; failBox(msg, '시간이 다 됐어요. 이 단계를 처음부터 다시 해요.'); setTimeout(reset, 1100); raf = 0; return; }
    raf = requestAnimationFrame(run);
  };
  function reset() { idx = 0; misses = 0; lock = false; if (a.chips) a.chips.replaceChildren(); build(); paint(); t0 = performance.now(); stopT(); raf = requestAnimationFrame(run); }
  build(); paint(); t0 = performance.now(); raf = requestAnimationFrame(run);
  return { els: [a.el, timer, count, msg, box], stop: stopT };
}

function hold(d, win) {
  let round = 0, misses = 0, level = 0, holding = false, lock = false, raf = 0, last = 0;
  const zoneOf = () => { const s = round * d.shrink; return [d.zone[0] + s / 2, d.zone[1] - s / 2]; };
  const fill = h('i', { class: 'jg-fill', style: `background:${d.fill}` });
  const zone = h('span', { class: 'jg-zone' });
  const tank = h('div', { class: 'jg-tank', 'aria-hidden': 'true' }, zone, fill);
  const count = h('p', { class: 'jg-count' });
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, d.lead);
  const paint = () => {
    const [a, b] = zoneOf();
    zone.style.bottom = `${a * 100}%`; zone.style.height = `${(b - a) * 100}%`;
    fill.style.height = `${Math.min(1, level) * 100}%`;
    count.textContent = `${round}/${d.rounds}번 · 실수 ${misses}/${d.miss}`;
  };
  const tick = (t) => {
    if (!tank.isConnected) { raf = 0; return; }
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (holding && !lock) {
      level += dt * d.speed * (1 + level * 0.6); // 차오를수록 조금 빨라진다
      if (level >= 1) { level = 1; holding = false; over(); }
      paint();
    }
    raf = requestAnimationFrame(tick);
  };
  function over() {
    misses++; shake(tank);
    if (misses > d.miss) { lock = true; failBox(msg, '너무 많이 넘쳤어요. 이 단계를 처음부터 다시 해요.'); setTimeout(reset, 1100); return; }
    failBox(msg, '넘쳤어요! 덜어 내고 다시 채워요.'); level = 0; paint();
  }
  const release = () => {
    if (!holding || lock) return;
    holding = false;
    const [a, b] = zoneOf();
    if (level < a) { msg.textContent = '조금 모자라요. 더 눌러 채워요.'; return; }
    if (level > b) { over(); return; }
    round++; sfx.ding(); buzz();
    if (round >= d.rounds) { lock = true; paint(); msg.textContent = '딱 알맞아요! 이 단계를 마쳤어요.'; setTimeout(win, 500); return; }
    msg.textContent = `딱 알맞아요! ${d.rounds - round}번 더.`; level = 0; paint();
  };
  const press = () => { if (lock) return; holding = true; };
  const btn = h('button', { class: 'btn btn-go wk-big jg-holdbtn', type: 'button' }, d.btn);
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); try { btn.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } });
  btn.addEventListener('pointerup', release); btn.addEventListener('pointercancel', release);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(); } });
  btn.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); release(); } });
  function reset() { round = 0; misses = 0; level = 0; holding = false; lock = false; paint(); }
  paint();
  last = performance.now(); raf = requestAnimationFrame(tick);
  return { els: [h('div', { class: 'jg-tank-row' }, tank), count, msg, h('div', { class: 'row' }, btn)], stop: () => { if (raf) cancelAnimationFrame(raf); raf = 0; } };
}

function wipe(d, win) {
  const C = d.cols, R = d.rows, N = C * R;
  let dirt = new Array(N).fill(d.need), done = false, t0 = 0, raf = 0, down = false, last = -1, sounds = 0;
  const cells = dirt.map(() => h('i', { class: 'wk-cell ' + d.cell }));
  const grid = h('div', { class: 'wk-panel jg-grid ' + d.cell, style: `grid-template-columns:repeat(${C},1fr);grid-template-rows:repeat(${R},1fr);aspect-ratio:${C}/${R}`, role: 'img', 'aria-label': '닦을 곳' },
    cells.map((c) => h('span', { class: 'wk-pv ' + d.cell }, c)));
  const bar = h('b', {});
  const timer = h('div', { class: 'wk-hold jg-timer', 'aria-hidden': 'true' }, bar);
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, d.lead);
  const count = h('p', { class: 'jg-count' });
  const paint = () => { cells.forEach((c, i) => { c.style.opacity = String(dirt[i] / d.need); }); count.textContent = `깨끗한 칸 ${dirt.filter((x) => x <= 0).length}/${N}`; };
  const clean = (i) => {
    if (done || i < 0 || i >= N || dirt[i] <= 0) return;
    dirt[i]--;
    if (++sounds % 3 === 0) sfx.rustle();
    paint();
    if (dirt.every((x) => x <= 0)) { done = true; stopT(); msg.textContent = '반짝반짝! 이 단계를 마쳤어요.'; sfx.ding(); setTimeout(win, 500); }
  };
  const cellAt = (e) => {
    const r = grid.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * C), y = Math.floor(((e.clientY - r.top) / r.height) * R);
    return x >= 0 && x < C && y >= 0 && y < R ? y * C + x : -1;
  };
  grid.addEventListener('pointerdown', (e) => { down = true; try { grid.setPointerCapture(e.pointerId); } catch (er) { /* 그대로 */ } last = cellAt(e); clean(last); });
  grid.addEventListener('pointermove', (e) => { if (!down) return; const i = cellAt(e); if (i !== last) { last = i; clean(i); } });
  const up = () => { down = false; last = -1; };
  grid.addEventListener('pointerup', up); grid.addEventListener('pointercancel', up);
  const stopT = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const run = () => {
    if (!timer.isConnected) { raf = 0; return; }
    const k = Math.max(0, 1 - (performance.now() - t0) / (d.time * 1000));
    bar.style.width = `${k * 100}%`;
    if (k <= 0 && !done) { done = true; failBox(msg, '시간이 다 됐어요. 이 단계를 처음부터 다시 해요.'); setTimeout(reset, 1100); raf = 0; return; }
    raf = requestAnimationFrame(run);
  };
  function reset() { dirt = new Array(N).fill(d.need); done = false; paint(); t0 = performance.now(); stopT(); raf = requestAnimationFrame(run); }
  // 자판으로: 남은 칸이 있는 줄을 한 번씩 닦는다
  const rowBtn = h('button', { class: 'btn btn-soft btn-small', type: 'button', onclick: () => { const i = dirt.findIndex((x) => x > 0); if (i < 0) return; const r0 = Math.floor(i / C) * C; for (let k = r0; k < r0 + C; k++) if (dirt[k] > 0) clean(k); } }, '한 줄 닦기');
  paint(); t0 = performance.now(); raf = requestAnimationFrame(run);
  return { els: [grid, timer, count, msg, h('div', { class: 'row' }, rowBtn)], stop: stopT };
}

function taps(d, win) {
  let hits = 0, misses = 0, lock = false, timer = 0, gap = 0;
  const arena = h('div', { class: 'jg-arena ' + (d.theme || 'wood'), role: 'group', 'aria-label': '나타나는 것을 눌러요' });
  const count = h('p', { class: 'jg-count' });
  const msg = h('p', { class: 'wk-msg', 'aria-live': 'polite' }, d.lead);
  const paint = () => { count.textContent = `${hits}/${d.n} · 놓친 것 ${misses}/${d.miss}`; };
  const clear = () => { clearTimeout(timer); clearTimeout(gap); timer = 0; gap = 0; };
  function spawn() {
    if (!arena.isConnected || lock) return;
    const life = Math.max(700, d.life - hits * 60);
    const x = 8 + Math.random() * 78, y = 10 + Math.random() * 70;
    const t = h('button', { class: 'jg-target', type: 'button', style: `left:${x}%;top:${y}%`, 'aria-label': '누르기' }, d.icon);
    t.addEventListener('pointerdown', (e) => { e.preventDefault(); got(t); });
    t.addEventListener('click', () => got(t));
    arena.replaceChildren(t);
    t.focus({ preventScroll: true });
    timer = setTimeout(() => { if (t.isConnected && !t.disabled) missed(t); }, life);
  }
  function got(t) {
    if (lock || t.disabled) return;
    t.disabled = true; clearTimeout(timer);
    hits++; sfx.tick(); buzz(); t.classList.add('hit'); paint();
    if (hits >= d.n) { lock = true; msg.textContent = '잘했어요! 이 단계를 마쳤어요.'; sfx.ding(); setTimeout(win, 500); return; }
    gap = setTimeout(spawn, 260 + Math.random() * 380);
  }
  function missed(t) {
    t.disabled = true; t.classList.add('gone');
    misses++; paint();
    if (misses > d.miss) { lock = true; failBox(msg, '너무 많이 놓쳤어요. 이 단계를 처음부터 다시 해요.'); gap = setTimeout(reset, 1200); return; }
    failBox(msg, '앗, 놓쳤어요! 더 빨리!');
    gap = setTimeout(spawn, 500);
  }
  function reset() { clear(); hits = 0; misses = 0; lock = false; paint(); msg.textContent = d.lead; gap = setTimeout(spawn, 600); }
  paint();
  const start = h('button', { class: 'btn btn-go', type: 'button', onclick: () => { start.remove(); gap = setTimeout(spawn, 400); } }, '시작!');
  arena.append(start);
  return { els: [arena, count, msg], stop: clear };
}

// 여러 놀이를 이어서 한다 (제빵실: 재기, 빚기, 굽기, 꾸미기). show(i): 지금 몇 번째 놀이인지 알려 준다. 끝나면 놀이마다 돌려준 값 가운데 마지막 것을 win에 준다
function chain(d, win) {
  let i = 0, g = null, out;
  const box = h('div', { class: 'jg-chain' });
  const next = () => {
    if (d.show) d.show(i);
    g = ENGINE[d.parts[i].engine](d.parts[i], (v) => { if (v !== undefined) out = v; g.stop(); i++; if (i < d.parts.length) next(); else win(out); }, out);
    box.replaceChildren(...g.els);
  };
  next();
  return { els: [box], stop: () => { if (g) g.stop(); } };
}
const ENGINE = { timing, order, hold, wipe, taps, weigh, shape, deco, ruler, joint, paint, clinic, nuts, wash, carpaint, conduct, circuit, bulbs, lightpaint, level, lay, pathpaint, tamp, leak, trim, loadline, boatpaint, gasfill, inflate, windfly, balloonpaint, chain };
// 놀이 하나만 빌려 쓸 때 (내 가게 물건 만들기 js/store.js): { els, stop }
export const miniGame = (d, win) => ENGINE[d.engine](d, win);

// ---------- 한 단계 놀이 ----------
// j: 서버 일감 { kind, step, steps, crew }. win: 단계를 마치면 부른다. setStop: 화면을 떠날 때 멈출 것을 알려 준다
export function stageGame(j, { title, icon, win, back, setStop }) {
  const list = stagesOf(j.kind), s = Math.max(0, Math.min(list.length - 1, j.step || 0)), d = list[s];
  const crew = j.crew || [];
  const strip = h('ol', { class: 'fd-steps jg-steps' }, list.map((x, i) => h('li', { class: i < s ? 'done' : i === s ? 'now' : '' },
    x.name, i < s && crew[i] ? h('small', {}, ` (${crew[i]})`) : null)));
  const g = ENGINE[d.engine](d, win);
  setStop(g.stop);
  return [h('p', { class: 'result-big' }, `${icon} ${title}`), h('p', { class: 'jg-stage' }, `${s + 1}단계: ${d.name}`), strip, ...g.els,
    h('div', { class: 'row' }, h('button', { class: 'btn btn-plain btn-small', type: 'button', onclick: () => { g.stop(); back(); } }, '그만두기'))];
}
