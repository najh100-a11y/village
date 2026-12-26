// 진숲 어린이 마을 — 목수만 만드는 '마을 새집' 아홉 가지 (2026-12-27)
// 등급(lv)과 며칠 걸어 두는지는 서버(sql/2026-12-27-jobwork.sql kids__jobwork_jobs)가 정한다. 여기에는 이름과 재는 길이, 그림, 새 이야기만 둔다.
// 새 네 종은 우리나라 숲에 단 인공 새집에서 새끼를 친 기록이 있는 새다 (한국 연구 논문, koreascience.kr JAKO200810103491334).
// 박새가 알을 12~13일 품고 새끼를 16~20일 기른다는 말과 곤줄박이 이야기는 한국민족문화대백과사전, 넥타이 무늬와 땅콩, 도토리, 나무 꼭대기 이야기는 국가유산청 「궁궐의 새」로 확인했다.
export const WALLS = [['나무색', '#C98E57'], ['크림색', '#F3E3C0'], ['하늘색', '#9CCBE8'], ['분홍색', '#F2AEBB'], ['연두색', '#B5D58A'], ['노란색', '#F4D06A']];
export const ROOFS = [['빨간 지붕', '#C9483B'], ['파란 지붕', '#3F73B8'], ['초록 지붕', '#4E9A57'], ['밤색 지붕', '#7A4E2D'], ['보라 지붕', '#8A6BB8'], ['주황 지붕', '#E58A3C']];
export const splitLook = (s) => { const m = /^([0-5])-([0-5])$/.exec(s || ''); return m ? [+m[1], +m[2]] : [0, 0]; };
export const HOUSES = {
  gable: { name: '세모지붕 새집', lv: 0, about: '뾰족한 지붕에서 빗물이 잘 흘러내려요.', cut: [['앞판', 12], ['옆판', 9], ['지붕판', 15]] },
  round: { name: '둥근지붕 새집', lv: 0, about: '지붕이 무지개처럼 둥글어요.', cut: [['앞판', 11], ['옆판', 8], ['바닥판', 13]] },
  log: { name: '통나무 새집', lv: 0, about: '속을 파낸 통나무에 뚜껑을 덮었어요.', cut: [['통나무', 14], ['뚜껑', 10], ['바닥판', 7]] },
  two: { name: '이층 새집', lv: 1, about: '문이 위아래로 둘이에요.', cut: [['앞판', 18], ['옆판', 9], ['가운데 마루', 11], ['지붕판', 15]] },
  mush: { name: '버섯 새집', lv: 1, about: '하얀 점이 콕콕 박힌 버섯 모양이에요.', cut: [['기둥', 13], ['지붕판', 17], ['바닥판', 8]] },
  post: { name: '우체통 새집', lv: 1, about: '깃발이 달린 우체통을 닮았어요.', cut: [['앞판', 10], ['옆판', 16], ['깃대', 6]] },
  bell: { name: '종탑 새집', lv: 2, about: '지붕 위에 작은 종탑과 십자가가 있어요.', cut: [['앞판', 14], ['옆판', 12], ['종탑', 7], ['지붕판', 16]] },
  castle: { name: '성 새집', lv: 2, about: '네모난 이가 솟은 성벽과 깃발이 멋져요.', cut: [['앞판', 13], ['성벽', 17], ['깃대', 5], ['바닥판', 15]] },
  ark: { name: '방주 새집', lv: 2, about: '노아의 방주처럼 배 위에 집을 올렸어요.', cut: [['배 옆판', 19], ['배 바닥', 14], ['방', 9], ['지붕판', 12]] },
};
export const HOUSE_IDS = Object.keys(HOUSES);

// 찾아오는 새: cap 머리, cheek 뺨, body 등, belly 배, tie 배 가운데 검은 띠
export const BIRDS = [
  { name: '박새', cap: '#23262B', cheek: '#FFFFFF', body: '#7F98A8', belly: '#FBF8EE', tie: true, fact: '목에서 배 가운데까지 넥타이처럼 검은 띠가 있어요. 사람이 달아 준 새집에도 잘 살아요.' },
  { name: '곤줄박이', cap: '#23262B', cheek: '#F7E7C6', body: '#6E7F92', belly: '#C8713C', fact: '사람 손에 있는 땅콩을 물어 갈 만큼 사람과 가깝게 지내요. 이끼와 풀로 그릇처럼 생긴 둥지를 지어요.' },
  { name: '쇠박새', cap: '#23262B', cheek: '#FFFFFF', body: '#A5977F', belly: '#F1E8D6', fact: '가을에 도토리 같은 열매를 나무 틈에 숨겨 두었다가 꺼내 먹어요.' },
  { name: '진박새', cap: '#15171A', cheek: '#FFFFFF', body: '#5F7284', belly: '#EFE7DA', fact: '나무 꼭대기를 돌아다니며 먹이를 찾아요.' },
];
export const birdOf = (id) => BIRDS[(Number(id) * 7 + 3) % BIRDS.length];
export const chicksOf = (id) => 2 + (Number(id) % 2);
// 며칠째인지에 따라 새집에 생기는 일 (마을에서는 이레 만에 다 자란다)
export const AGES = [
  () => '오늘 달았어요. 어떤 새가 찾아올까요?',
  (b) => `${b.name}가 찾아와 집을 살펴봐요.`,
  (b) => `${b.name}가 둥지를 지어요.`,
  (b) => `${b.name}가 알을 낳아 품고 있어요.`,
  () => '새끼가 알에서 나왔어요!',
  () => '새끼가 무럭무럭 자라요.',
  () => '새끼가 다 자랐어요. 내일이면 둥지를 떠나요.',
];
export const ageText = (w) => AGES[Math.max(0, Math.min(6, w.age || 0))](birdOf(w.id));

// ---------- 그림 (300×180) ----------
const dark = (hex, k = 0.78) => { const n = parseInt(hex.slice(1), 16); return `#${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0')).join('')}`; };
const hole = (x, y, r = 13) => `<circle cx="${x}" cy="${y}" r="${r + 2.5}" fill="#8A5A34"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2B1C14"/><rect x="${x - 2.5}" y="${y + r + 5}" width="5" height="9" rx="2.5" fill="#8A5A34"/>`;
// 구멍 자리 (새가 고개를 내미는 곳)
const HOLES = { gable: [150, 92], round: [150, 92], log: [150, 92], two: [150, 122], mush: [150, 116], post: [150, 96], bell: [150, 114], castle: [150, 104], ark: [150, 74] };
const DRAW = {
  gable: (w, r) => `<path d="M104 74 150 34 196 74V146H104Z" fill="${w}"/><path d="M104 146V74l8-7V146Z" fill="${dark(w)}"/><path d="M92 82 150 28 208 82 198 92 150 47 102 92Z" fill="${r}"/>`,
  round: (w, r) => `<path d="M106 80a44 44 0 0 1 88 0V146H106Z" fill="${w}"/><path d="M96 88V80a54 54 0 0 1 108 0v8h-12V80a42 42 0 0 0-84 0v8Z" fill="${r}"/>`,
  log: (w, r) => `<rect x="110" y="46" width="80" height="100" rx="10" fill="${w}"/><g stroke="${dark(w)}" stroke-width="3" fill="none" stroke-linecap="round"><path d="M122 60v28M178 58v40M126 104v30M174 112v24"/></g><path d="M98 48q52-28 104 0l-4 10H102Z" fill="${r}"/>`,
  two: (w, r) => `<path d="M110 58 150 26 190 58V152H110Z" fill="${w}"/><rect x="104" y="92" width="92" height="7" fill="${dark(w)}"/><path d="M98 66 150 20 202 66 193 75 150 37 107 75Z" fill="${r}"/>${hole(150, 72, 10)}`,
  mush: (w, r) => `<path d="M118 88h64q-2 40 8 60H110q10-20 8-60Z" fill="${w}"/><path d="M82 92q4-62 68-62t68 62q-68 16-136 0Z" fill="${r}"/><g fill="#FFFDF7"><circle cx="118" cy="66" r="9"/><circle cx="152" cy="50" r="10"/><circle cx="186" cy="70" r="8"/><circle cx="150" cy="80" r="6"/></g>`,
  post: (w, r) => `<path d="M104 146V84a46 40 0 0 1 92 0v62Z" fill="${r}"/><path d="M114 146V88a36 32 0 0 1 72 0v58Z" fill="${w}"/><rect x="196" y="62" width="5" height="44" fill="#6B4A35"/><path d="M201 62h24v15h-24Z" fill="#E8484A"/>`,
  bell: (w, r) => `<path d="M100 92 150 58 200 92V150H100Z" fill="${w}"/><path d="M90 98 150 54 210 98 202 107 150 69 98 107Z" fill="${r}"/><rect x="137" y="34" width="26" height="30" fill="${w}"/><path d="M131 38 150 18 169 38Z" fill="${r}"/><path d="M145 52q0-10 5-10t5 10l2 4h-14Z" fill="#E8B93C"/><path d="M148.5 4h3v5h5v3h-5v8h-3v-8h-5V9h5Z" fill="#8A5A34"/>`,
  castle: (w, r) => `<path d="M96 60h14v12h12V60h14v12h28V60h14v12h12V60h14v90H96Z" fill="${w}"/><rect x="96" y="82" width="108" height="6" fill="${dark(w)}"/><rect x="148" y="26" width="4" height="46" fill="#6B4A35"/><path d="M152 26l28 9-28 9Z" fill="${r}"/><rect x="92" y="146" width="116" height="8" rx="3" fill="${r}"/>`,
  ark: (w, r) => `<path d="M112 56h76v46h-76Z" fill="${w}"/><path d="M102 60 150 32 198 60 192 69H108Z" fill="${r}"/><path d="M76 100h148q-8 50-40 50h-68q-32 0-40-50Z" fill="${dark(w, 0.86)}"/><g stroke="${dark(w, 0.66)}" stroke-width="3"><path d="M82 116h136M90 132h120"/></g>`,
};
const birdHead = (b, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="11" fill="${b.cap}"/><ellipse cx="-4" cy="3" rx="5.5" ry="4.5" fill="${b.cheek}"/><ellipse cx="5" cy="3" rx="5" ry="4.5" fill="${b.cheek}"/><circle cx="-4" cy="-2" r="1.7" fill="#fff"/><circle cx="4.5" cy="-2" r="1.7" fill="#fff"/><path d="M-2.5 2 0 7 2.5 2Z" fill="#3A3A40"/></g>`;
const birdBody = (b, x, y, s = 1, twig = false) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M12 6 34 14 14 16Z" fill="${b.body}"/><ellipse cx="4" cy="8" rx="17" ry="14" fill="${b.body}"/><ellipse cx="-2" cy="11" rx="12" ry="11" fill="${b.belly}"/>${b.tie ? `<path d="M-6 2h6l-1 19h-4Z" fill="${b.cap}"/>` : ''}<circle cx="-6" cy="-7" r="10" fill="${b.cap}"/><ellipse cx="-8" cy="-4" rx="6" ry="4.5" fill="${b.cheek}"/><circle cx="-9" cy="-9" r="1.8" fill="#fff"/><path d="M-15-7-22-5-15-3Z" fill="#3A3A40"/>${twig ? '<path d="M-34-9-14-2M-28-7l-3-5" stroke="#8A5A34" stroke-width="2.5" stroke-linecap="round"/>' : ''}<path d="M-1 21v6M5 21v6" stroke="#5B4A3A" stroke-width="2"/></g>`;
const chick = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="8" fill="#C9BBA2"/><circle cx="-3" cy="-2" r="1.3" fill="#222"/><circle cx="3" cy="-2" r="1.3" fill="#222"/><path d="M-5 1 0 8 5 1 0-1Z" fill="#F6C945" stroke="#E08A2C"/></g>`;
// w: { item, look, id, age }. 만드는 중에는 age를 주지 않는다
export function houseSvg(item, look, w = null) {
  const [a, b] = splitLook(look), W = WALLS[a][1], R = ROOFS[b][1], id = DRAW[item] ? item : 'gable', [hx, hy] = HOLES[id];
  let s = `<ellipse cx="150" cy="158" rx="78" ry="8" fill="#5B8A4A" opacity=".25"/><rect x="70" y="150" width="160" height="10" rx="5" fill="#8A5A34"/>${DRAW[id](W, R)}${hole(hx, hy)}`;
  if (w && w.age > 0) {
    const q = birdOf(w.id), n = chicksOf(w.id);
    if (w.age === 1) s += birdBody(q, 236, 124, 1);
    else if (w.age === 2) s += birdBody(q, 236, 124, 1, true);
    else if (w.age === 3) s += birdHead(q, hx, hy + 1, 1.05);
    else { for (let i = 0; i < n; i++) s += chick(hx + (i - (n - 1) / 2) * (n > 2 ? 9 : 11), hy + 3 - (i % 2) * 3, w.age > 4 ? 0.95 : 0.75); s += birdBody(q, 236, 124, 1); }
  }
  return s;
}
export function houseName(item, look) { const [a, b] = splitLook(look); return `${WALLS[a][0]} 벽에 ${ROOFS[b][0]}, ${HOUSES[item].name}`; }
