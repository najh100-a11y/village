// 진숲 어린이 마을 — 전기 기술자만 만드는 '별빛 장식' 아홉 가지 (2026-12-27)
// 등급(lv)과 며칠 세워 두는지는 서버(kids__jobwork_jobs)가 정한다. 모양은 선(strokes)으로 적고 그림(lightSvg)과 3D(js/lightyard.js)가 함께 쓴다.
// 확인한 사실: 전기는 전지에서 나와 끊기지 않고 한 바퀴 이어진 길로만 흐른다(스미스소니언 과학교육센터 「공학 회로」, 한국교원대 과학영재교육 교재),
//   쇠붙이와 연필심은 전기가 잘 통하고 나무, 플라스틱, 유리, 고무는 잘 통하지 않는다(한국교원대 교재).
const seg = (...p) => p;
const curve = (f, n, a = 0, b = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));
const poly = (n, r1, r2, a0) => Array.from({ length: n * 2 + 1 }, (_, i) => { const a = a0 + (i * Math.PI) / n, r = i % 2 ? r2 : r1; return [Math.cos(a) * r, Math.sin(a) * r]; });
// 점은 가로 -50~50, 세로 -50~50 (위가 +)
export const LIGHTS = {
  star: { name: '별 불빛', lv: 0, about: '뾰족한 다섯 모서리에서 불빛이 반짝여요.', strokes: [poly(5, 48, 20, Math.PI / 2)] },
  moon: { name: '초승달 불빛', lv: 0, about: '밤마다 마당을 지키는 초승달이에요.', strokes: [curve((a) => [Math.cos(a) * 44 + 4, Math.sin(a) * 44], 22, 0.95, Math.PI * 2 - 0.95), curve((a) => [Math.cos(a) * 36 + 16, Math.sin(a) * 36], 16, 1.62, Math.PI * 2 - 1.62)] },
  heart: { name: '하트 불빛', lv: 0, about: '보는 사람 마음까지 환해져요.', strokes: [curve((a) => [16 * Math.sin(a) ** 3 * 2.8, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 2.8 + 4], 40)] },
  tree: { name: '나무 불빛', lv: 1, about: '세 층으로 가지를 뻗은 나무예요.', strokes: [seg([0, 50], [-20, 22], [-10, 22], [-32, -4], [-20, -4], [-42, -32], [42, -32], [20, -4], [32, -4], [10, 22], [20, 22], [0, 50]), seg([-7, -32], [-7, -48], [7, -48], [7, -32])] },
  fish: { name: '물고기 불빛', lv: 1, about: '꼬리를 살랑이며 밤하늘을 헤엄쳐요.', strokes: [curve((a) => [Math.cos(a) * 34 - 10, Math.sin(a) * 24], 28), seg([23, 4], [48, 24], [40, 0], [48, -24], [23, -4]), curve((a) => [Math.cos(a) * 3 - 28, Math.sin(a) * 3 + 6], 4)] },
  bell: { name: '종 불빛', lv: 1, about: '금방이라도 댕그랑 울릴 듯해요.', strokes: [seg([-42, -26], [-30, -14], [-27, 12], [-18, 32], [0, 40], [18, 32], [27, 12], [30, -14], [42, -26], [-42, -26]), curve((a) => [Math.cos(a) * 8, Math.sin(a) * 8 - 38], 8), curve((a) => [Math.cos(a) * 5, Math.sin(a) * 5 + 46], 6)] },
  crown: { name: '왕관 불빛', lv: 2, about: '뾰족한 끝마다 보석이 달렸어요.', strokes: [seg([-42, -30], [-46, 24], [-22, -2], [0, 36], [22, -2], [46, 24], [42, -30], [-42, -30]), seg([-41, -18], [41, -18]), curve((a) => [Math.cos(a) * 4, Math.sin(a) * 4 + 44], 5), curve((a) => [Math.cos(a) * 4 - 47, Math.sin(a) * 4 + 32], 5), curve((a) => [Math.cos(a) * 4 + 47, Math.sin(a) * 4 + 32], 5)] },
  dove: { name: '비둘기 불빛', lv: 2, about: '올리브 잎을 물고 방주로 돌아온 비둘기예요.', strokes: [seg([-48, 10], [-38, 18], [-28, 18], [-16, 6], [0, 6], [22, -4], [48, -6], [36, -18], [14, -28], [-10, -28], [-28, -16], [-36, 2], [-48, 10]), seg([-8, 4], [2, 46], [16, 30], [28, 32], [22, 14], [18, -2]), seg([-48, 10], [-50, -6], [-44, -12])] },
  boat: { name: '돛단배 불빛', lv: 2, about: '불빛 바다를 건너는 돛단배예요.', strokes: [seg([-46, -18], [46, -18], [30, -42], [-30, -42], [-46, -18]), seg([0, -18], [0, 48]), seg([6, 44], [38, -8], [6, -8], [6, 44]), seg([-6, 34], [-32, -8], [-6, -8], [-6, 34])] },
};
export const LIGHT_IDS = Object.keys(LIGHTS);
export const PALETTES = [['노란', ['#FFD84A']], ['빨강과 초록', ['#FF4D4D', '#3EDB6B']], ['파랑과 하양', ['#4C9BFF', '#F4FAFF']], ['분홍과 보라', ['#FF7AC0', '#A974FF']], ['무지개', ['#FF5A5A', '#FF9F3F', '#FFE14A', '#52DE74', '#4CB4FF', '#B27CFF']], ['따뜻한 하얀', ['#FFF1C9']]];
export const BLINKS = [['가만히 켜 두기', '가만히 빛나는'], ['번갈아 깜빡이기', '번갈아 깜빡이는'], ['줄지어 흐르기', '줄지어 흐르는']];
export const lightLook = (s) => { const m = /^([0-5])-([0-2])$/.exec(s || ''); return m ? [+m[1], +m[2]] : [0, 0]; };
export const lightName = (item, look) => { const [a, b] = lightLook(look), n = PALETTES[a][0]; return `${BLINKS[b][1]} ${n}${/[과와]/.test(n) ? ' 빛' : a === 4 ? '빛' : ''} ${LIGHTS[item].name.replace(' 불빛', '')} 장식`; };
// 선을 따라 전구를 고르게 늘어놓는다: [x, y, 몇째]
export function bulbsOf(item, gap = 8.5) {
  const out = [];
  for (const s of LIGHTS[item].strokes) {
    let L = 0; for (let i = 1; i < s.length; i++) L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
    const closed = Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < 0.01, n = Math.max(2, Math.round(L / gap)), step = L / (closed ? n : n - 1 || 1);
    let i = 1, at = 0;
    for (let k = 0; k < n; k++) {
      const want = k * step; let d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
      while (at + d < want - 1e-6 && i < s.length - 1) { at += d; i++; d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); }
      const t = d ? Math.min(1, (want - at) / d) : 0; out.push([s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t, out.length]);
    }
  }
  return out;
}
// 몇째 전구가 어느 묶음에서 켜지나. 색이 한쪽 묶음에 몰리지 않게 색을 한 바퀴 돌 때마다 하나씩 밀어 준다
export const phaseOf = (k, cols, parts) => (cols % parts ? k : k + Math.floor(k / cols)) % parts;
// 그림 (300×180). 깜빡임은 index.html의 .lt-p0~2가 맡는다
export function lightSvg(item, look) {
  const [a, b] = lightLook(look), C = PALETTES[a][1], X = (x) => (155 + x * 1.45).toFixed(1), Y = (y) => (84 - y * 1.45).toFixed(1), id = LIGHTS[item] ? item : 'star';
  const wire = LIGHTS[id].strokes.map((s) => `<path d="M${s.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L')}"/>`).join('');
  const phase = (k) => (b === 1 ? `lt-b1 lt-p${phaseOf(k, C.length, 2)}` : b === 2 ? `lt-b2 lt-p${phaseOf(k, C.length, 3)}` : '');
  return `<rect x="-20" y="-20" width="340" height="220" fill="#232A4A"/><path d="M-20 164h340v40H-20Z" fill="#2F4A3A"/><path d="M155 ${Y(-46)}V168" stroke="#5B6470" stroke-width="5"/><g fill="none" stroke="#4A527A" stroke-width="2.5">${wire}</g>${bulbsOf(id).map(([x, y, k]) => `<g class="${phase(k)}"><circle cx="${X(x)}" cy="${Y(y)}" r="8" fill="${C[k % C.length]}" opacity=".28"/><circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="${C[k % C.length]}"/></g>`).join('')}`;
}

// ---------- 불을 켜 보자: 끊어진 곳에 이을 물건 ----------
// [이름, 전기가 잘 통하나, 그림(가운데가 0,0, 너비 60쯤), 하는 말]
export const STUFF = [
  ['쇠 클립', 1, '<path d="M-26-7h44a7 7 0 0 1 0 14h-40a4 4 0 0 1 0-8h34" fill="none" stroke="#C9D3DB" stroke-width="4"/>', '쇠는 전기가 잘 통해요.'],
  ['은박지', 1, '<path d="M-30-10l12 4 10-6 14 5 12-5 12 6-4 14-14-3-10 5-14-5-14 4Z" fill="#DDE3EA" stroke="#9AA3AD" stroke-width="2"/>', '은박지는 알루미늄이라는 쇠붙이를 얇게 편 거예요. 전기가 잘 통해요.'],
  ['구리선', 1, '<path d="M-32 0q8-12 16 0t16 0 16 0 16 0" fill="none" stroke="#D9803F" stroke-width="5"/>', '구리는 전기가 아주 잘 통해서 전선 속에 넣어요.'],
  ['열쇠', 1, '<g fill="none" stroke="#D9B23E" stroke-width="5"><circle cx="-18" r="9"/><path d="M-9 0h40M20 0v9M29 0v7"/></g>', '쇠붙이로 만든 열쇠는 전기가 잘 통해요.'],
  ['연필심', 1, '<path d="M-30-3h52l10 3-10 3h-52Z" fill="#4A4D55"/>', '연필심은 쇠붙이가 아닌데도 전기가 통해요. 흑연으로 만들었거든요.'],
  ['지우개', 0, '<rect x="-26" y="-10" width="52" height="20" rx="5" fill="#F6A6C1"/><rect x="-6" y="-10" width="32" height="20" rx="3" fill="#4FA9DE"/>', '고무는 전기가 잘 통하지 않아요.'],
  ['나무젓가락', 0, '<path d="M-32-4h64M-32 4h64" stroke="#D9A56A" stroke-width="5" stroke-linecap="round"/>', '나무는 전기가 잘 통하지 않아요.'],
  ['플라스틱 빨대', 0, '<path d="M-32 0h50l12-8" stroke="#7FD0B8" stroke-width="8" fill="none"/>', '플라스틱은 전기가 잘 통하지 않아요. 그래서 전선 겉을 싸요.'],
  ['유리구슬', 0, '<circle r="13" fill="#8FD3F0"/><path d="M-6-3q6-8 12 0-6 8-12 0" fill="#F49A4C"/>', '유리는 전기가 잘 통하지 않아요.'],
];
