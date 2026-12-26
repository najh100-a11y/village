// 진숲 어린이 마을 — 제빵사만 굽는 '오늘의 빵' 아홉 가지 (2026-12-27)
// 값과 배부름, 등급(lv), 한 판의 수는 서버(sql/2026-12-27-baker.sql)가 정한다. 여기에는 이름과 만드는 차례, 그림만 둔다.
// weigh: 저울로 재는 재료 [이름, 그림, 그램, 색]. shape: 손으로 빚는 차례 { name 이름, act 손짓(tap 누르기, swipe 밀기, spin 둥글리기), n 몇 번, pic 그림, lead 말 }
// 케이크(deco)는 빚기 대신 반죽을 틀에 담고, 구운 다음 크림 색과 올릴 것을 골라 꾸민다.
const FLOUR = (g) => ['밀가루', '🌾', g, '#FBF6EA'];
const WATER = (g) => ['물', '💧', g, '#BFE3F5'], MILK = (g) => ['우유', '🥛', g, '#FFFFFF'], BUTTER = (g) => ['버터', '🧈', g, '#F7D978'], SUGAR = (g) => ['설탕', '🍚', g, '#FFFDF6'];
const ROUND = { name: '둥글리기', act: 'spin', n: 3, pic: 'ball', lead: '반죽 위에서 손가락을 빙글빙글 돌려 동그랗게 빚어요.' };
const ROLL = { name: '밀대로 밀기', act: 'swipe', n: 4, pic: 'sheet', lead: '밀대로 반죽을 쭉쭉 밀어 납작하게 펴요. 옆으로 문질러요.' };

export const BREADS = {
  redbean: { name: '단팥빵', unit: '개', icon: '🫓', lv: 0, about: '달콤한 팥소를 품은 동그란 빵이에요.',
    weigh: [FLOUR(250), WATER(150), ['팥소', '🫘', 240, '#6B2F2A']],
    shape: [ROUND, { name: '팥소 넣기', act: 'tap', n: 3, pic: 'bean', lead: '가운데에 팥소를 듬뿍 올려요. 톡톡 눌러요.' }, { name: '오므리기', act: 'tap', n: 4, pic: 'wrap', lead: '가장자리를 모아 꼭꼭 오므려요. 네 군데를 눌러요.' }, { name: '깨 뿌리기', act: 'tap', n: 5, pic: 'sesame', lead: '한가운데에 검은깨를 뿌려요.' }] },
  cream: { name: '크림빵', unit: '개', icon: '🍮', lv: 0, about: '노란 크림을 넣고 반으로 접은 빵이에요.',
    weigh: [FLOUR(250), MILK(160), ['노란 크림', '🍮', 240, '#FBD868']],
    shape: [ROUND, ROLL, { name: '크림 올리기', act: 'tap', n: 3, pic: 'dollop', lead: '반죽 한쪽에 노란 크림을 올려요.' }, { name: '반으로 접기', act: 'swipe', n: 1, pic: 'half', lead: '반죽을 쓱 밀어 반으로 접어요.' }, { name: '칼집 내기', act: 'tap', n: 4, pic: 'slit', lead: '둥근 가장자리에 칼집을 넣어요. 네 번 눌러요.' }] },
  cupcake: { name: '컵케이크', unit: '개', icon: '🧁', lv: 0, deco: true, about: '한 손에 쏙 들어오는 작은 케이크예요.',
    weigh: [FLOUR(120), SUGAR(100), BUTTER(100)],
    shape: [{ name: '거품 내기', act: 'spin', n: 4, pic: 'whip', lead: '거품기를 빙글빙글 돌려 반죽을 폭신하게 해요.' }, { name: '컵에 담기', act: 'tap', n: 6, pic: 'cups', lead: '컵 여섯 개에 반죽을 담아요. 여섯 번 눌러요.' }] },
  cinnamon: { name: '시나몬롤', unit: '개', icon: '🍥', lv: 1, about: '계핏가루를 뿌려 돌돌 만 달팽이 모양 빵이에요.',
    weigh: [FLOUR(300), MILK(180), ['계핏가루', '🟤', 10, '#9A5B32']],
    shape: [ROLL, { name: '버터 바르기', act: 'swipe', n: 3, pic: 'butter', lead: '녹인 버터를 골고루 발라요.' }, { name: '계핏가루 뿌리기', act: 'tap', n: 5, pic: 'cinn', lead: '계핏가루를 솔솔 뿌려요.' }, { name: '돌돌 말기', act: 'swipe', n: 4, pic: 'roll', lead: '한쪽 끝부터 돌돌 말아요. 옆으로 문질러요.' }, { name: '썰기', act: 'tap', n: 5, pic: 'slice', lead: '다섯 번 썰면 여섯 조각이 돼요. 썬 자리에 달팽이 무늬가 보여요.' }] },
  croissant: { name: '크루아상', unit: '개', icon: '🥐', lv: 1, about: '반죽과 버터를 겹겹이 접어 바삭한 결을 낸 빵이에요.',
    weigh: [FLOUR(250), WATER(130), BUTTER(140)],
    shape: [ROLL, { name: '버터 올리기', act: 'tap', n: 1, pic: 'bblock', lead: '가운데에 납작한 버터를 올려요.' }, { name: '접고 또 밀기', act: 'swipe', n: 3, pic: 'fold', lead: '반죽을 접고 밀기를 세 번 해요. 할 때마다 버터 층이 늘어나요.' }, { name: '세모로 자르기', act: 'tap', n: 3, pic: 'tri', lead: '길쭉한 세모로 잘라요.' }, { name: '돌돌 말기', act: 'swipe', n: 3, pic: 'cres', lead: '넓은 쪽부터 뾰족한 끝까지 돌돌 말아요.' }] },
  cake: { name: '생크림 케이크', unit: '조각', icon: '🍰', lv: 1, deco: true, about: '폭신한 빵에 크림을 바르고 마음대로 꾸민 케이크예요.',
    weigh: [FLOUR(100), SUGAR(100), ['생크림', '🥛', 300, '#FFFDF8']],
    shape: [{ name: '거품 내기', act: 'spin', n: 5, pic: 'whip', lead: '거품기를 빙글빙글 돌려요. 달걀 거품이 케이크를 부풀게 해요.' }, { name: '틀에 붓기', act: 'tap', n: 3, pic: 'pan', lead: '둥근 틀에 반죽을 부어요.' }] },
  bear: { name: '곰돌이 빵', unit: '개', icon: '🐻', lv: 2, about: '초콜릿 눈이 반짝이는 곰 얼굴 빵이에요.',
    weigh: [FLOUR(250), MILK(160), ['코코아 가루', '🍫', 10, '#6A4128']],
    shape: [ROUND, { name: '귀 붙이기', act: 'tap', n: 2, pic: 'ears', lead: '작은 반죽으로 귀 둘을 붙여요.' }, { name: '주둥이 붙이기', act: 'tap', n: 1, pic: 'snout', lead: '하얀 반죽으로 주둥이를 붙여요.' }, { name: '눈과 코', act: 'tap', n: 3, pic: 'eyes', lead: '초콜릿으로 눈 둘과 코를 콕콕 붙여요.' }] },
  applepie: { name: '사과 파이', unit: '조각', icon: '🥧', lv: 2, about: '졸인 사과를 담고 반죽 띠를 엇갈려 덮은 파이예요.',
    weigh: [FLOUR(200), BUTTER(120), ['사과', '🍎', 400, '#F0C268']],
    shape: [{ name: '파이 판에 깔기', act: 'swipe', n: 3, pic: 'crust', lead: '반죽을 밀어 파이 판에 깔아요.' }, { name: '사과 담기', act: 'tap', n: 5, pic: 'apple', lead: '달콤하게 졸인 사과를 담아요.' }, { name: '격자 덮기', act: 'tap', n: 6, pic: 'lattice', lead: '길게 자른 반죽 띠를 가로세로로 덮어요. 여섯 줄이에요.' }, { name: '달걀물 바르기', act: 'swipe', n: 3, pic: 'wash', lead: '달걀물을 바르면 구울 때 반질반질해져요.' }] },
  rainbow: { name: '무지개 케이크', unit: '조각', icon: '🌈', lv: 2, deco: true, about: '자르면 일곱 색 층이 나오는 높다란 케이크예요.',
    weigh: [FLOUR(200), SUGAR(180), ['생크림', '🥛', 400, '#FFFDF8']],
    shape: [{ name: '거품 내기', act: 'spin', n: 5, pic: 'whip', lead: '거품기를 빙글빙글 돌려 반죽을 폭신하게 해요.' }, { name: '일곱 색 물들이기', act: 'tap', n: 7, pic: 'dye', lead: '빨강부터 보라까지, 그릇마다 색을 한 방울씩 넣어요.' }, { name: '틀에 붓기', act: 'tap', n: 3, pic: 'pan', lead: '색마다 따로 틀에 부어요.' }] },
};
export const BREAD_IDS = Object.keys(BREADS);
// 케이크 꾸미기: 크림 색과 올릴 것 (서버가 이 이름만 받는다)
export const CREAMS = { white: ['하얀 크림', '#FFFDF7'], pink: ['딸기 크림', '#F9C6D3'], choco: ['초콜릿 크림', '#8A5A3E'], mint: ['민트 크림', '#BFE8D3'] };
export const TOPS = { berry: ['딸기', '🍓', '#E23B45'], cherry: ['체리', '🍒', '#B3122E'], cookie: ['과자', '🍪', '#C68A4A'], star: ['별 사탕', '⭐', '#F5C53A'] };
export const RAINBOW = ['#E8504A', '#F28C3A', '#F6CF45', '#63B86A', '#4C9BD9', '#4A5FB5', '#8C5BB0'];
export const splitDeco = (d) => { const [c, t] = String(d || 'white-berry').split('-'); return [CREAMS[c] ? c : 'white', TOPS[t] ? t : 'berry']; };
// 꾸민 케이크 이름: '딸기 크림에 체리를 올린 컵케이크'
export function breadName(id, deco) {
  const B = BREADS[id];
  if (!B) return '빵';
  if (!B.deco || !deco) return B.name;
  const [c, t] = splitDeco(deco), n = TOPS[t][0], last = n.charCodeAt(n.length - 1);
  return `${CREAMS[c][0]}에 ${n}${(last - 0xac00) % 28 ? '을' : '를'} 올린 ${B.name}`;
}
// 만드는 차례 (제빵실 놀이. js/jobstages.js chain): 재료 재기, 빚기, 굽기, (케이크면) 꾸미기
export function bakeSteps(id) {
  const B = BREADS[id];
  return [
    { engine: 'weigh', name: '재료 재기', items: B.weigh, lead: '저울을 보면서 재료를 알맞게 담아요.' },
    { engine: 'shape', name: B.deco ? '반죽하기' : '빵 빚기', steps: B.shape },
    { engine: 'timing', name: '오븐에 굽기', art: 'oven', pic: id, n: 2, zone: 0.2, shrink: 0, speed: 0.4, miss: 3, btn: '🧤 꺼내기', lead: '노릇노릇한 초록 칸에 올 때 꺼내요. 두 판을 구워요.' },
    ...(B.deco ? [{ engine: 'deco', name: '꾸미기', kind: id }] : []),
  ];
}

// ---------- 그림 (작은 SVG, 300×180) ----------
const D = '#F7E4BC', DL = '#D8B679', BK = '#DDA052', BL = '#A96C2E';
const el = (cx, cy, rx, ry, f, s = '', w = 3) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}"` : ''}/>`;
const path = (d, f, s = '', w = 3) => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`;
const line = (x1, y1, x2, y2, s, w = 4) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const rect = (x, y, w, h, r, f, s = '', sw = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${sw}"` : ''}/>`;
const mix = (n, f) => Array.from({ length: Math.round(n) }, (_, i) => f(i)).join('');
const swirl = (x, y, r, s) => path(`M${x + r * 0.78} ${y}A${r * 0.78} ${r * 0.7} 0 1 1 ${x} ${y - r * 0.7}A${r * 0.5} ${r * 0.46} 0 1 1 ${x - r * 0.45} ${y}A${r * 0.26} ${r * 0.24} 0 1 0 ${x} ${y - r * 0.2}`, 'none', s, Math.max(2, r * 0.13));
const bowl = (f, k = 0.7) => el(150, 92, 74, 22, '#DCE7EE', '#A9BCC8') + el(150, 94, 64 * k + 6, 17 * k + 2, f) + path('M76 92C80 146 108 158 150 158C192 158 220 146 224 92C214 112 186 114 150 114C114 114 86 112 76 92Z', '#EDF4F8', '#A9BCC8');
export function creamFill(c) { return (CREAMS[c] || CREAMS.white)[1]; }
function topPic(t, x, y, s = 1) {
  if (t === 'berry') return path(`M${x - 8 * s} ${y - 5 * s}C${x - 9 * s} ${y + 4 * s} ${x - 3 * s} ${y + 10 * s} ${x} ${y + 10 * s}C${x + 3 * s} ${y + 10 * s} ${x + 9 * s} ${y + 4 * s} ${x + 8 * s} ${y - 5 * s}Z`, '#E23B45', '#A81F2D', 1.5) + path(`M${x - 8 * s} ${y - 5 * s}L${x} ${y - 10 * s}L${x + 8 * s} ${y - 5 * s}Z`, '#4FA35A');
  if (t === 'cherry') return el(x, y + 2 * s, 8 * s, 8 * s, '#B3122E', '#7C0C20', 1.5) + path(`M${x} ${y - 5 * s}Q${x + 2 * s} ${y - 14 * s} ${x + 9 * s} ${y - 16 * s}`, 'none', '#5C7A33', 2);
  if (t === 'cookie') return el(x, y, 9 * s, 9 * s, '#C68A4A', '#8E5B28', 1.5) + el(x - 3 * s, y - 2 * s, 1.8 * s, 1.8 * s, '#5A3420') + el(x + 3 * s, y + 1 * s, 1.8 * s, 1.8 * s, '#5A3420') + el(x - 1 * s, y + 4 * s, 1.6 * s, 1.6 * s, '#5A3420');
  const pt = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = (i % 2 ? 4.6 : 10) * s; return `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; });
  return path(`M${pt.join('L')}Z`, '#F5C53A', '#C9912A', 1.5);
}
export const TOP_SPOTS = [[98, 78], [150, 68], [202, 78], [112, 96], [188, 96], [150, 102]];
// 꾸민 케이크: k 0~1 크림 바르기, tops 올린 수
export function cakePic(kind, c, t, k = 1, tops = 6) {
  const f = creamFill(c), e = c === 'choco' ? '#5E3A26' : '#D9B9A8';
  if (kind === 'cupcake') return mix(3, (i) => { const x = 82 + i * 68; return path(`M${x - 24} 108L${x - 17} 148L${x + 17} 148L${x + 24} 108Z`, '#F2A65A', '#B9722F', 2) + line(x - 9, 112, x - 6, 146, '#D98A3E', 2) + line(x + 9, 112, x + 6, 146, '#D98A3E', 2) + el(x, 106, 27, 11, '#E3B06A', BL, 2)
    + (k > 0 ? `<g opacity="${Math.min(1, k * 1.4)}">${el(x, 100, 26 * Math.max(0.3, k), 11, f, e, 2)}${k > 0.4 ? el(x, 88, 18, 9, f, e, 2) : ''}${k > 0.75 ? el(x, 78, 10, 6, f, e, 2) : ''}</g>` : '') + (tops > i * 2 ? topPic(t, x, 66, 0.95) : '') + (tops > i * 2 + 1 ? topPic(t, x + 17, 90, 0.5) : ''); });
  const hgt = kind === 'rainbow' ? 74 : 50, y0 = 84, cut = kind === 'rainbow';
  let s = el(150, y0 + hgt, 92, 26, '#E9EEF2', '#B9C4CC', 2) + path(`M66 ${y0}V${y0 + hgt - 6}A84 22 0 0 0 234 ${y0 + hgt - 6}V${y0}Z`, '#E8BE7A', BL, 2) + el(150, y0, 84, 22, '#EFCB8C', BL, 2);
  if (k > 0) s += `<g opacity="${Math.min(1, k * 1.3)}">${path(`M66 ${y0}V${y0 + (hgt - 6) * k}${mix(6, (i) => `q14 ${10 + (i % 2) * 6} 28 ${(i < 3 ? 1 : -1) * 5}`)}V${y0}Z`, f, e, 2)}${el(150, y0, 84, 22, f, e, 2)}</g>`;
  if (cut && k >= 1) s += path(`M150 ${y0}L186 ${y0 + 20}V${y0 + hgt + 12}L150 ${y0 + 10}Z`, '#FFF7E6') + mix(7, (i) => path(`M150 ${y0 + 2 + i * 8}L186 ${y0 + 21 + i * 9}V${y0 + 29 + i * 9}L150 ${y0 + 9 + i * 8}Z`, RAINBOW[i]));
  return s + TOP_SPOTS.slice(0, tops).map(([x, y]) => topPic(t, x, y - 6)).join('');
}
// 만드는 동안의 그림: p는 그 손짓이 얼마나 되었는지 (0~1)
const base = (f = D, s = DL) => el(150, 118, 92, 32, f, s);
export const PICS = {
  ball: (p) => { const w = (1 - p) * 14; return path(`M${92 - w} 122C${88 - w} ${84 + w} ${118 + w} ${66 + w * 0.8} 150 ${66 - w * 0.3}C${184 - w} ${64 + w} ${212 + w} ${86 - w * 0.5} ${208 + w * 0.6} 122C204 144 180 148 150 148C120 148 96 ${144 + w * 0.3} ${92 - w} 122Z`, D, DL) + el(128, 92, 16, 8, 'rgba(255,255,255,.6)'); },
  bean: (p) => base() + el(150, 110, 14 + 32 * p, 8 + 18 * p, '#6B2F2A', '#4A1E1B') + (p > 0.3 ? el(140, 102, 8, 4, 'rgba(255,255,255,.22)') : ''),
  wrap: (p) => el(150, 112, 74 - 12 * p, 34 + 6 * p, D, DL) + (p < 1 ? el(150, 104, 40 * (1 - p), 18 * (1 - p), '#6B2F2A') : '') + mix(8, (i) => { const a = (i / 8) * Math.PI * 2; return line(150 + Math.cos(a) * 12 * (1.4 - p), 104 + Math.sin(a) * 6 * (1.4 - p), 150 + Math.cos(a) * 44, 106 + Math.sin(a) * 20, DL, 2); }),
  sesame: (p, b) => el(150, 116, 74, 38, b ? BK : D, b ? BL : DL) + el(126, 98, 20, 8, 'rgba(255,255,255,.45)') + [[150, 104], [140, 110], [160, 110], [146, 98], [156, 98]].slice(0, Math.round(p * 5)).map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.4" fill="#2E2622" transform="rotate(${(x * 37) % 90} ${x} ${y})"/>`).join(''),
  sheet: (p) => el(150, 116, 58 + 52 * p, 40 - 6 * p, D, DL) + `<g transform="translate(${Math.sin(p * 12) * 40} 0)">${rect(70, 72, 160, 20, 10, '#C98E57', '#8F5E31')}${rect(48, 77, 22, 10, 5, '#8F5E31')}${rect(230, 77, 22, 10, 5, '#8F5E31')}</g>`,
  dollop: (p) => el(150, 116, 108, 34, D, DL) + el(196, 112, 10 + 32 * p, 6 + 14 * p, '#FBD868', '#D9A72E'),
  half: (p) => (p < 1 ? el(150, 116, 108, 34, D, DL) + el(196, 112, 42, 20, '#FBD868', '#D9A72E') : '') + (p > 0 ? path('M84 128C84 92 116 74 150 74C184 74 216 92 216 128C216 138 84 138 84 128Z', D, DL) + path('M92 132C120 138 180 138 208 132', 'none', '#E8B93E', 4) : ''),
  slit: (p, b) => path('M84 128C84 92 116 74 150 74C184 74 216 92 216 128C216 138 84 138 84 128Z', b ? BK : D, b ? BL : DL) + path('M92 132C120 138 180 138 208 132', 'none', '#F3C94B', 5) + [[100, 96, 110, 106], [130, 80, 134, 94], [170, 80, 166, 94], [200, 96, 190, 106]].slice(0, Math.round(p * 4)).map(([a, c, d, e]) => line(a, c, d, e, b ? '#8A5522' : '#B98F4E', 4)).join(''),
  butter: (p) => rect(52, 86, 196, 60, 14, D, DL) + `<clipPath id="bkb"><rect x="52" y="86" width="${196 * p}" height="60"/></clipPath><g clip-path="url(#bkb)">${rect(60, 93, 180, 46, 10, '#FBE28A')}</g>` + `<g transform="translate(${52 + 180 * p} 70)">${rect(-7, 0, 14, 40, 4, '#C98E57', '#8F5E31', 2)}${rect(-11, 36, 22, 14, 3, '#F4EFE4', '#B9B09C', 2)}</g>`,
  cinn: (p) => rect(52, 86, 196, 60, 14, D, DL) + rect(60, 93, 180, 46, 10, '#FBE28A') + mix(60 * p, (i) => el(66 + ((i * 53) % 168), 97 + ((i * 29) % 38), 3, 2, '#9A5B32')),
  roll: (p) => { const w = 196 * (1 - p); return p >= 1 ? rect(58, 88, 184, 56, 27, D, DL) + path('M78 98C120 92 180 92 206 96', 'none', 'rgba(255,255,255,.6)', 6) + el(224, 116, 20, 27, D, DL) + swirl(224, 116, 21, '#9A5B32') : rect(52, 98, w, 48, 10, '#EBC98A', DL) + rect(52 + w - 14, 86 - p * 6, 34 + 20 * p, 62, 24, D, DL) + swirl(52 + w + 6 + 8 * p, 116, 20 + 4 * p, '#9A5B32'); },
  slice: (p, b) => { const n = Math.round(p * 5); return mix(6, (i) => { const x = 60 + i * 36, off = i <= n && n ? 0 : 0; return n > i || (n === 5 && i === 5) ? el(x + off, 114, 19, 26, b ? BK : D, b ? BL : DL, 2) + swirl(x, 114, 20, '#8E4F28') : rect(x - 18, 88, 36, 52, 6, D, DL, 2); }) + (n < 5 ? line(78 + n * 36, 70, 78 + n * 36, 146, '#9FB0BC', 4) : ''); },
  bblock: (p) => rect(52, 82, 196, 66, 14, D, DL) + (p > 0 ? rect(108, 94, 84, 42, 6, '#F7D978', '#D2A83C') : ''),
  fold: (p) => { const n = 2 + Math.round(p * 3) * 3; return rect(70, 126 - n * 5, 160, n * 5 + 18, 10, D, DL) + mix(n, (i) => line(78, 136 - i * 5, 222, 136 - i * 5, '#F2C94C', 1.6)); },
  tri: (p) => rect(48, 84, 204, 60, 10, D, DL) + [0, 1, 2].slice(0, Math.round(p * 3)).map((i) => path(`M${64 + i * 62} 140L${92 + i * 62} 88L${120 + i * 62} 140Z`, '#FBEBC8', '#B98F4E', 2)).join(''),
  cres: (p, b) => (p < 1 ? path(`M${110 - 10 * p} 146L150 ${70 + 50 * p}L${190 + 10 * p} 146Z`, D, DL) + rect(104, 128 - 14 * p, 92, 20 + 8 * p, 12, '#F9EACB', DL)
    : path('M70 134C74 96 112 74 150 74C188 74 226 96 230 134C214 120 198 116 184 122C172 112 128 112 116 122C102 116 86 120 70 134Z', b ? BK : D, b ? BL : DL) + mix(5, (i) => line(104 + i * 23, [92, 80, 76, 80, 92][i], 110 + i * 20, [116, 114, 113, 114, 116][i], b ? '#A8682B' : DL, 3))),
  ears: (p) => mix(2 * p, (i) => el(104 + i * 92, 74, 20, 19, '#D9A673', '#9C6B3C') + el(104 + i * 92, 76, 10, 9, '#F3D3A6')) + el(150, 108, 66, 46, '#D9A673', '#9C6B3C'),
  snout: (p) => PICS.ears(1) + (p > 0 ? el(150, 122, 26, 18, '#F8E6C6', '#C9A06A', 2) : ''),
  eyes: (p, b) => (b ? PICS.snout(1).replace(/#D9A673/g, '#C98743').replace(/#9C6B3C/g, '#8A5426') : PICS.snout(1)) + [[126, 100, 6, 7], [174, 100, 6, 7], [150, 114, 8, 6]].slice(0, Math.round(p * 3)).map(([x, y, a, c]) => el(x, y, a, c, '#3A2418') + el(x - 2, y - 2, 1.6, 1.6, '#fff')).join(''),
  crust: (p) => el(150, 116, 100, 38, '#C9D2D8', '#8E9BA5') + el(150, 112, 88 * (0.55 + 0.45 * p), 30 * (0.55 + 0.45 * p), D, DL),
  apple: (p) => PICS.crust(1) + mix(20 * p, (i) => el(150 + Math.cos(i * 2.4) * (12 + (i % 5) * 13), 112 + Math.sin(i * 2.4) * (4 + (i % 5) * 4.4), 13, 7, ['#F0C268', '#E9B24E', '#F6D48C'][i % 3], '#C98F34', 1.5)),
  lattice: (p, b) => { const n = Math.round(p * 6), f = b ? BK : D, s = b ? BL : DL; return `<clipPath id="bkl"><ellipse cx="150" cy="112" rx="90" ry="32"/></clipPath>` + PICS.apple(1) + `<g clip-path="url(#bkl)">${mix(Math.min(3, n), (i) => rect(100 + i * 40, 76, 16, 76, 2, f, s, 2))}${mix(Math.max(0, n - 3), (i) => rect(56, 90 + i * 17, 190, 9, 2, f, s, 2))}</g>` + `<ellipse cx="150" cy="112" rx="91" ry="32" fill="none" stroke="${f}" stroke-width="9"/><ellipse cx="150" cy="112" rx="96" ry="36" fill="none" stroke="${s}" stroke-width="2"/>`; },
  wash: (p, b) => PICS.lattice(1, b) + (b ? '' : `<ellipse cx="150" cy="112" rx="${92 * p}" ry="${32 * p}" fill="rgba(255,196,60,.35)"/>`),
  whip: (p) => bowl(p > 0.6 ? '#FFF6DC' : '#F6DE9A', 0.7 + 0.3 * p) + mix(6 * p, (i) => el(114 + i * 14, 92 - (i % 2) * 6, 9, 5, '#FFFBEF')) + `<g transform="rotate(${Math.sin(p * 30) * 14} 150 90)">${line(150, 28, 150, 60, '#8E9BA5', 8)}${path('M150 58C132 72 136 98 150 100C164 98 168 72 150 58Z', 'none', '#8E9BA5', 3)}${line(150, 58, 150, 100, '#8E9BA5', 2)}</g>`,
  cups: (p) => mix(6, (i) => { const x = 60 + (i % 6) * 36; return path(`M${x - 15} 104L${x - 10} 140L${x + 10} 140L${x + 15} 104Z`, '#F2A65A', '#B9722F', 2) + (i < Math.round(p * 6) ? el(x, 104, 15, 6, '#F6DE9A', DL, 2) : el(x, 104, 15, 5, '#FFE7C8', '#B9722F', 2)); }),
  pan: (p) => path('M78 92V138C78 154 222 154 222 138V92Z', '#A9B6BF', '#7D8B95') + el(150, 92, 72, 20, '#8E9BA5', '#7D8B95') + (p > 0 ? el(150, 112 - 18 * p, 66, 17, '#F6DE9A', DL, 2) : ''),
  dye: (p) => mix(7, (i) => { const x = 48 + i * 34, y = i % 2 ? 126 : 100; return el(x, y, 21, 14, '#EDF4F8', '#A9BCC8', 2) + el(x, y - 1, 16, 9, i < Math.round(p * 7) ? RAINBOW[i] : '#F9EBC6'); }),
};
// 다 구운 모습 (차림표, 진열대, 가방)
const DONE = { redbean: 'sesame', cream: 'slit', cinnamon: 'slice', croissant: 'cres', bear: 'eyes', applepie: 'wash' };
export function doneSvg(id, deco) {
  if (BREADS[id] && BREADS[id].deco) { const [c, t] = splitDeco(deco); return cakePic(id, c, t); }
  if (id === 'cinnamon') return el(150, 108, 58, 42, BK, BL) + swirl(150, 108, 54, '#8E4F28') + path('M112 88C130 78 172 78 190 90', 'none', 'rgba(255,255,255,.75)', 6);
  return PICS[DONE[id] || 'sesame'](1, true);
}
const NS = 'http://www.w3.org/2000/svg';
export function svgBox(inner, cls = 'bk-svg') { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 300 180'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); s.innerHTML = inner; return s; }
export const breadPic = (id, deco, cls) => { const s = svgBox(doneSvg(id, deco), cls || 'bk-pic'); s.setAttribute('viewBox', BREADS[id] && BREADS[id].deco ? '44 42 212 132' : '40 46 220 116'); return s; };
// 오븐에 들어갈 때의 모습 (js/jobstages.js art oven): 빵은 빚은 그대로, 케이크는 틀이나 컵에 담긴 반죽
export const ovenSvg = (id) => { const S = BREADS[id].shape; return PICS[S[S.length - 1].pic](1); };
