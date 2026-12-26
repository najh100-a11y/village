// 진숲 어린이 마을 — 길 닦는 사람만 만드는 '무늬 길' 아홉 가지 (2026-12-27)
// 등급(lv)과 며칠 두는지는 서버(kids__jobwork_jobs)가 정한다. 모양 글자(look)는 왼쪽 위 네 칸 네 줄의 돌 색 열여섯 글자이고, 거울처럼 네 번 비춰 여덟 칸 여덟 줄이 된다.
// 돌 그림은 한 칸을 0~1로 본 path 글자라서 창의 그림(SVG)과 3D 바닥(canvas Path2D)이 함께 쓴다.
// 확인한 사실: 보도블록은 모래를 판판하게 깔고 그 위에 틈을 조금 두고 놓은 뒤, 판 다짐기로 두 번 넘게 다지고 마른 모래를 빗자루로 쓸어 틈을 채운다(아이오와 주립대학교 농촌지도소의 블록 깔기 안내).
//   수평기는 방울이 가운데 있으면 판판한 자리이고, 기울면 방울이 높은 쪽으로 간다(위키백과 영문판 Spirit level, The Tool Trunk).
export const STONES = [['크림색', '#F1E4C6'], ['벽돌색', '#CC6B4E'], ['하늘색', '#7DB7DE'], ['풀색', '#7DB36B'], ['노란색', '#F0C04E'], ['먹색', '#59616F']];
const poly = (n, r1, r2, a0 = -Math.PI / 2) => `M${Array.from({ length: n * 2 }, (_, i) => { const a = a0 + (i * Math.PI) / n, r = i % 2 ? r2 : r1; return `${(0.5 + Math.cos(a) * r).toFixed(3)} ${(0.5 + Math.sin(a) * r).toFixed(3)}`; }).join('L')}Z`;
const circ = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
const rr = (x, y, w, t, r = 0.07) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + t - r}Q${x + w} ${y + t} ${x + w - r} ${y + t}H${x + r}Q${x} ${y + t} ${x} ${y + t - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const pie = (r) => `M1 1L${1 - r} 1A${r} ${r} 0 0 1 1 ${1 - r}Z`;
const petals = Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; return circ(+(0.5 + Math.cos(a) * 0.245).toFixed(3), +(0.5 + Math.sin(a) * 0.245).toFixed(3), 0.19); }).join('');
const slab = rr(0.04, 0.04, 0.92, 0.92, 0.08);
// 칸마다 그릴 겹: [path, 빛깔] 빛깔 0 고른 색, 1 밝게, 2 어둡게, 3 밝은 바탕돌, 4 노란 꽃술
const SHAPE = {
  square: () => [[rr(0.05, 0.05, 0.9, 0.9, 0.1), 0], [rr(0.14, 0.14, 0.72, 0.72, 0.08), 1]],
  round: () => [[circ(0.5, 0.5, 0.46), 0], [circ(0.42, 0.4, 0.2), 1]],
  dia: () => [['M.05 .05H.44L.05 .44ZM.95 .05V.44L.56 .05ZM.95 .95H.56L.95 .56ZM.05 .95V.56L.44 .95Z', 1], ['M.5 .07L.93 .5 .5 .93 .07 .5Z', 0]],
  brick: (x, y) => ((x + y) % 2 ? [[rr(0.04, 0.04, 0.43, 0.92), 0], [rr(0.53, 0.04, 0.43, 0.92), 2]] : [[rr(0.04, 0.04, 0.92, 0.43), 0], [rr(0.04, 0.53, 0.92, 0.43), 2]]),
  fan: () => [[slab, 3], [pie(0.95), 0], [pie(0.7), 1], [pie(0.44), 0]],
  leaf: () => [[slab, 3], ['M.08 .08Q.86 .06 .92 .92Q.06 .86 .08 .08Z', 0], ['M.16 .13L.9 .87 .87 .9 .13 .16Z', 1]],
  star: () => [[slab, 3], [poly(5, 0.46, 0.2), 0]],
  hexa: () => [['M.5 .02L.96 .26V.74L.5 .98 .04 .74V.26Z', 0], ['M.5 .2L.79 .35V.65L.5 .8 .21 .65V.35Z', 1]],
  flower: () => [[slab, 3], [petals, 0], [circ(0.5, 0.5, 0.13), 4]],
};
export const PATHS9 = {
  square: { name: '네모돌 길', lv: 0, about: '반듯한 네모돌을 줄지어 놓아요. 무늬가 가장 또렷하게 보여요.', look: '2020020220200204' },
  round: { name: '조약돌 길', lv: 0, about: '냇가 돌처럼 동글동글한 돌을 놓아요.', look: '5555500050425024' },
  dia: { name: '마름모 길', lv: 0, about: '돌을 비스듬히 세워 놓아 마름모가 줄지어요.', look: '0001001201241243' },
  brick: { name: '벽돌 길', lv: 1, about: '벽돌을 두 장씩 눕히고 세워서 바구니 짜듯 놓아요.', look: '1111100110411014' },
  fan: { name: '부채 길', lv: 1, about: '부채를 펼친 듯한 돌이 가운데를 보고 둘러서요.', look: '2222233323442341' },
  leaf: { name: '나뭇잎 길', lv: 1, about: '나뭇잎 돌이 가운데에서 바깥으로 뻗어 나가요.', look: '3333311331433314' },
  star: { name: '별 길', lv: 2, about: '밤하늘처럼 별 돌을 가득 박아요.', look: '5252252552542545' },
  hexa: { name: '벌집 길', lv: 2, about: '꿀벌이 짓는 벌집처럼 여섯모로 깎은 돌을 놓아요.', look: '4141141441041401' },
  flower: { name: '꽃 길', lv: 2, about: '한 칸마다 꽃잎 다섯 장이 피어요.', look: '1313313113511315' },
};
export const isLook = (s) => /^[0-5]{16}$/.test(s || '');
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (c, to, t) => `#${hex(c).map((v, i) => Math.round(v + (hex(to)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
export const shade = (k, s) => { const c = (STONES[k] || STONES[0])[1]; return s === 1 ? mix(c, '#FFFFFF', 0.28) : s === 2 ? mix(c, '#3A2A20', 0.13) : s === 3 ? '#FBF4E2' : s === 4 ? '#FFE07A' : c; };
export const stone = (item, x, y) => (SHAPE[item] || SHAPE.square)(x, y); // 왼쪽 위 네 칸 네 줄 안에서만 부른다
export const FLIP = [[0, 0, 1, 1], [8, 0, -1, 1], [0, 8, 1, -1], [8, 8, -1, -1]]; // 거울 네 장: [옮기기 x, y, 뒤집기 x, y]
// 여덟 칸 여덟 줄에서 이 칸은 무늬 글자의 몇째인가
export const lookAt = (cx, cy) => (cy < 4 ? cy : 7 - cy) * 4 + (cx < 4 ? cx : 7 - cx);
export function quarterSvg(item, look) {
  let s = '';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) s += `<g transform="translate(${x} ${y})">${stone(item, x, y).map(([d, k]) => `<path d="${d}" fill="${shade(+look[y * 4 + x], k)}"/>`).join('')}</g>`;
  return s;
}
export function tileSvg(item, look, grout = '#D8C08C') { // 0~8 칸 자리에 그린다
  const q = quarterSvg(item, isLook(look) ? look : PATHS9[item].look);
  return `<rect width="8" height="8" fill="${grout}"/>${FLIP.map(([a, b, c, d]) => `<g transform="translate(${a} ${b}) scale(${c} ${d})">${q}</g>`).join('')}`;
}
export const pathSvg = (item, look) => `<rect x="-20" y="-20" width="340" height="220" fill="#A9D08E"/><path d="M52 34q8-12 16 0M236 150q8-12 16 0M58 128q7-11 14 0M232 40q7-11 14 0" fill="none" stroke="#7FB069" stroke-width="3"/><rect x="74" y="10" width="162" height="162" rx="7" fill="#B9AFA2"/><g transform="translate(81 17) scale(18.5)">${tileSvg(item, look)}</g>`;
export function pathName(item, look) { // 많이 쓴 색 하나나 둘로 부른다
  const n = {}; for (const c of isLook(look) ? look : '0') n[c] = (n[c] || 0) + 1;
  const top = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 2).map((k) => STONES[k][0]);
  return `${top.length > 1 ? `${top[0]}과 ${top[1]}` : top[0]} ${PATHS9[item].name}`;
}
// 3D 바닥에 쓸 그림 (js/pathyard.js)
export function drawTile(g, item, look, size) {
  const k = size / 8, L = isLook(look) ? look : PATHS9[item].look;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#D8C08C'; g.fillRect(0, 0, size, size);
  for (const [a, b, c, d] of FLIP) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.setTransform(c * k, 0, 0, d * k, (a + x * c) * k, (b + y * d) * k);
    for (const [p, s] of stone(item, x, y)) { g.fillStyle = shade(+L[y * 4 + x], s); g.fill(new Path2D(p)); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
