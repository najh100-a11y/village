// 진숲 어린이 마을 — 정유 기술자만 띄우는 '열기구' 아홉 가지 (2026-12-27)
// 등급(lv)과 며칠 띄워 두는지는 서버(kids__jobwork_jobs)가 정한다. 무늬는 풍선을 여덟 폭으로 편 자리(g 0~8)와 꼭대기에서 아래까지(v 0~1)로 적고, 그림(balloonSvg)과 3D(js/balloonfield.js)가 함께 쓴다.
// 확인한 사실: 프로판은 원유를 정제하거나 천연가스를 다룰 때 나온다(미국 에너지정보청 EIA). 요즘 열기구는 프로판을 태워 공기를 데우고, 데운 공기는 찬 공기보다 가벼워서 떠오른다(앨버커키 열기구 박물관).
//   처음에는 송풍기로 찬 바람을 4분의 3쯤 채우고, 버너는 짧게 켰다가 2~3초 쉬기를 되풀이한다(미국 연방항공청 FAA 열기구 비행 안내서 6장). 조종사는 높낮이를 바꿔 가고 싶은 쪽으로 부는 바람을 찾는다(앨버커키 열기구 박물관).
//   프로판은 따뜻해지면 부피가 늘어서 통에 80퍼센트까지만 채운다(케임브리지 소방서 훈련 자료).
export const MAINS = [['빨간', '#E2513F'], ['주황', '#F08A3C'], ['노란', '#F4C63D'], ['초록', '#4FA765'], ['파란', '#3F86CC'], ['보라', '#8B6CC7']];
export const SUBS = [['하양', '#FFFDF5'], ['노랑', '#FFE07A'], ['하늘', '#9AD6F2'], ['분홍', '#F9B3C6'], ['연두', '#BFE07A'], ['남색', '#34507F']];
const RAIN = ['#E2513F', '#F08A3C', '#F4C63D', '#4FA765', '#3F86CC', '#8B6CC7'];
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const rect = (g0, g1, v0, v1) => { const o = []; const n = Math.max(2, Math.ceil((g1 - g0) * 4)), m = Math.max(2, Math.ceil((v1 - v0) * 18)); for (let i = 0; i <= n; i++) o.push([g0 + ((g1 - g0) * i) / n, v0]); for (let i = 1; i <= m; i++) o.push([g1, v0 + ((v1 - v0) * i) / m]); for (let i = n - 1; i >= 0; i--) o.push([g0 + ((g1 - g0) * i) / n, v1]); for (let i = m - 1; i > 0; i--) o.push([g0, v0 + ((v1 - v0) * i) / m]); return o; };
const oval = (g, v, a, b, n = 20) => rep(n, (i) => [g + Math.cos((i / n) * Math.PI * 2) * a, v + Math.sin((i / n) * Math.PI * 2) * b]);
const at = (g, v, a, b, L) => L.map(([x, y]) => [g + x * a, v + y * b]); // -1~1로 적은 그림을 풍선 위 자리로 옮긴다
const HEART = rep(28, (i) => { const t = (i / 28) * Math.PI * 2; return [Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15]; });
const STAR = rep(10, (i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
const CROWN = [[-1, 0.75], [-1.05, -0.45], [-0.5, 0.1], [0, -0.85], [0.5, 0.1], [1.05, -0.45], [1, 0.75]];
const FISH = [...rep(15, (i) => { const a = Math.PI * 0.16 + (i / 14) * Math.PI * 1.68; return [Math.cos(a) * 0.72 - 0.18, Math.sin(a) * 0.62]; }), [0.95, -0.62], [0.78, 0], [0.95, 0.62]];
const twice = (f) => [0, 4].flatMap((k) => f(2 + k)); // 앞뒤로 하나씩
// 무늬: [점들, 빛깔] 빛깔 b 둘째 색, a 첫째 색, 그 밖은 색 글자
const ART = {
  stripe: () => rep(4, (i) => [rect(i * 2, i * 2 + 1, 0, 1), 'b']),
  check: () => rep(4, (i) => rep(5, (k) => [rect(i * 2 + (k % 2), i * 2 + 1 + (k % 2), 0.12 + k * 0.16, 0.28 + k * 0.16), 'b'])).flat(),
  dot: () => rep(3, (k) => rep(8, (i) => [oval(i + (k % 2 ? 0.5 : 0), 0.24 + k * 0.2, 0.27, 0.062), 'b'])).flat(),
  wave: () => rep(3, (k) => { const v = 0.24 + k * 0.2, top = rep(65, (i) => [i / 8, v + Math.sin((i / 64) * Math.PI * 16) * 0.028]); return [[...top, ...top.map(([g, y]) => [g, y + 0.085]).reverse()], 'b']; }),
  heart: () => twice((g) => [[at(g, 0.42, 0.95, 0.2, HEART), 'b'], [at(g - 0.42, 0.33, 0.16, 0.035, oval(0, 0, 1, 1, 12)), '#FFFFFF']]),
  star: () => [...twice((g) => [[at(g, 0.42, 0.98, 0.24, STAR), 'b']]), ...twice((g) => [[at(g + 2, 0.4, 0.45, 0.11, STAR), 'b'], [at(g + 1.35, 0.68, 0.22, 0.05, STAR), 'b'], [at(g - 1.35, 0.68, 0.22, 0.05, STAR), 'b']])],
  rainbow: () => RAIN.map((c, i) => [rect(0, 8, 0.1 + i * 0.12, 0.22 + i * 0.12), c]),
  fish: () => twice((g) => [[at(g, 0.43, 1.05, 0.2, FISH), 'b'], [oval(g - 0.62, 0.39, 0.09, 0.022, 12), '#2B2D33'], [at(g - 0.95, 0.62, 0.16, 0.035, oval(0, 0, 1, 1, 12)), 'b'], [at(g - 1.2, 0.27, 0.1, 0.024, oval(0, 0, 1, 1, 12)), 'b']]),
  crown: () => twice((g) => [[at(g, 0.44, 0.95, 0.2, CROWN), 'b'], [rect(g - 0.94, g + 0.94, 0.53, 0.575), 'a'], ...[[-1.0, 0.33], [0, 0.245], [1.0, 0.33]].map(([x, v]) => [oval(g + x, v, 0.13, 0.032, 12), 'b'])]),
};
export const BALLOONS = {
  stripe: { name: '줄무늬 열기구', lv: 0, about: '두 가지 색 천을 한 폭씩 번갈아 이었어요.', look: '0-0' },
  check: { name: '바둑판 열기구', lv: 0, about: '네모난 천을 바둑판처럼 엇갈려 이었어요.', look: '4-1' },
  dot: { name: '물방울 열기구', lv: 0, about: '동그란 무늬가 비눗방울처럼 둥둥 떠 있어요.', look: '3-0' },
  wave: { name: '물결 열기구', lv: 1, about: '파도 세 줄이 풍선을 빙 둘러요.', look: '4-0' },
  heart: { name: '하트 열기구', lv: 1, about: '땅에서 올려다보면 커다란 하트가 보여요.', look: '0-3' },
  star: { name: '별 열기구', lv: 1, about: '낮에도 별이 뜬 하늘 같아요.', look: '5-1' },
  rainbow: { name: '무지개 열기구', lv: 2, about: '여섯 가지 색을 한 줄씩 둘러 비 갠 하늘처럼 고와요.', look: '0-0' },
  fish: { name: '물고기 열기구', lv: 2, about: '바다에서 놀던 물고기가 하늘로 헤엄쳐 올라요.', look: '4-1' },
  crown: { name: '왕관 열기구', lv: 2, about: '금빛 왕관을 두른 가장 화려한 열기구예요.', look: '5-1' },
};
export const BALLOON_IDS = Object.keys(BALLOONS);
export const balloonLook = (s) => { const m = /^([0-5])-([0-5])$/.exec(s || ''); return m ? [+m[1], +m[2]] : [0, 0]; };
export const balloonName = (item, look) => `${item === 'rainbow' ? '' : `${MAINS[balloonLook(look)[0]][0]} `}${BALLOONS[item].name}`;
export const artOf = (item, look) => { const [a, b] = balloonLook(look), C = (c) => (c === 'a' ? MAINS[a][1] : c === 'b' ? SUBS[b][1] : c); return { base: MAINS[a][1], sub: SUBS[b][1], list: (ART[item] || ART.stripe)().map(([p, c]) => [p, C(c)]) }; };
// 풍선 옆모습: 꼭대기(v 0)에서 입구(v 1)까지 [반지름, 높이]. 위는 둥글고 아래는 곧게 좁아진다. 가장 넓은 곳이 반지름 1, 높이 0
const TH = (118 * Math.PI) / 180, JOIN = 0.6;
export function profile(v) {
  if (v <= JOIN) { const t = (v / JOIN) * TH; return [Math.sin(t), Math.cos(t)]; }
  const s = ((v - JOIN) / (1 - JOIN)) * 1.36; return [Math.sin(TH) + Math.cos(TH) * s, Math.cos(TH) - Math.sin(TH) * s];
}
export const MOUTH = profile(1); // 입구 반지름과 높이
// 그림: 앞에서 보이는 네 폭(g 0~4)
const sky = '<rect x="-20" y="-20" width="340" height="220" fill="#BFE4F7"/><path d="M58 60q9-12 20-5 12-10 22 5ZM214 106q8-10 18-4 10-9 19 4Z" fill="#fff"/><path d="M-20 178q80-22 170-10t170-6v40H-20Z" fill="#A9D08E"/>';
export function envelope(item, look, cx = 155, cy = 60, R = 46) {
  const A = artOf(item, look), P = ([g, v]) => { const [r, y] = profile(Math.max(0, Math.min(1, v))), a = ((Math.max(0, Math.min(4, g)) - 2) * Math.PI) / 4; return `${(cx + Math.sin(a) * r * R).toFixed(1)} ${(cy - y * R).toFixed(1)}`; };
  const rim = [...rep(31, (i) => [4, i / 30]), ...rep(31, (i) => [0, 1 - i / 30])];
  return `<path d="M${rim.map(P).join('L')}Z" fill="${A.base}"/>${A.list.filter(([p]) => p.some(([g]) => g > 0.02 && g < 3.98)).map(([p, c]) => `<path d="M${p.map(P).join('L')}Z" fill="${c}"/>`).join('')}<g fill="none" stroke="#3A2A20" stroke-opacity=".16" stroke-width="1.2">${[1, 2, 3].map((g) => `<path d="M${rep(21, (i) => P([g, i / 20])).join('L')}"/>`).join('')}</g><path d="M${rim.map(P).join('L')}Z" fill="none" stroke="#3A2A20" stroke-opacity=".3" stroke-width="1.6"/><path d="M${rep(12, (i) => P([0.55, 0.12 + i * 0.03])).join('L')}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>`;
}
export const basket = (cx, y, R, fire = 0) => { const w = R * 0.34, top = y + R * 0.3; return `<g stroke="#6B4A33" stroke-width="1.6"><path d="M${cx - R * 0.22} ${y}L${cx - w / 2} ${top}M${cx + R * 0.22} ${y}L${cx + w / 2} ${top}"/></g>${fire ? `<path d="M${cx - 5} ${top - 5}q-6-12 5-${16 + fire * 10}q11 ${4 + fire * 10} 5 ${16 + fire * 10}Z" fill="#FF9F3F"/><path d="M${cx - 2.5} ${top - 5}q-3-7 2.5-${9 + fire * 5}q6 ${3 + fire * 4} 2.5 ${9 + fire * 5}Z" fill="#FFF1A0"/>` : ''}<rect x="${cx - 4}" y="${top - 6}" width="8" height="5" rx="1" fill="#5B6470"/><rect x="${cx - w / 2}" y="${top}" width="${w}" height="${R * 0.36}" rx="3" fill="#C08A4E" stroke="#6B4A33" stroke-width="1.5"/><path d="M${cx - w / 2} ${top + R * 0.1}h${w}M${cx - w / 2} ${top + R * 0.2}h${w}" stroke="#8E6237" stroke-width="1.5"/><rect x="${cx - w / 2 - 1.5}" y="${top - 1}" width="${w + 3}" height="4" rx="2" fill="#8E6237"/>`; };
export const balloonSvg = (item, look) => { const id = BALLOONS[item] ? item : 'stripe', R = 46, cy = 54; return `${sky}${basket(155, cy - MOUTH[1] * R, R, 1)}${envelope(id, look, 155, cy, R)}`; };
// 3D 풍선에 두를 그림: 가로가 여덟 폭, 세로가 꼭대기에서 입구까지 (js/balloonfield.js)
export function drawWrap(g, item, look, W, H) {
  const A = artOf(item, look); g.fillStyle = A.base; g.fillRect(0, 0, W, H);
  for (const [p, c] of A.list) for (const s of [-8, 0, 8]) { g.fillStyle = c; g.beginPath(); p.forEach(([a, v], i) => { const x = ((a + s) / 8) * W, y = v * H; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); }
  g.strokeStyle = 'rgba(58,42,32,.2)'; g.lineWidth = Math.max(1, W / 420); for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo((i / 8) * W, 0); g.lineTo((i / 8) * W, H); g.stroke(); }
}
