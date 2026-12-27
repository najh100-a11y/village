// 진숲 어린이 마을 — 배 만드는 사람만 만드는 '새 배' 아홉 척 (2026-12-27)
// 등급(lv)과 며칠 띄워 두는지는 서버(kids__jobwork_jobs)가 정한다. 배는 옆에서 본 부품 목록(parts)으로 적고 그림(boatSvg)과 3D(js/boatpier.js)가 함께 쓴다.
// 확인한 사실: 뱃밥은 배에 물이 새지 않도록 틈을 메우는 낡은 밧줄이나 천이다(WordReference 영한사전 oakum). 무게가 다르면 무거운 쪽을 받침점에 더 가까이 놓아야 수평이 잡힌다(비상교육 4학년 과학 요점).
//   짐을 알맞게 실은 배는 물에 잠긴 자리가 배 옆의 만재흘수선과 같고, 너무 실으면 그 선이 물에 잠긴다(미국 해양대기청 NOAA). 쇄빙선은 얼음을 깨며 길을 내는 배이고(정책브리핑), 예인선은 다른 배를 끌거나 민다(International Marine).
// 길이는 배 한 척이 2쯤, x는 뱃머리 쪽이 +, y는 물 높이가 0. 색 글자 a 배 색, b 돛과 지붕 색
// 부품: b 상자 [x, y, w, h, 두께, 색], c 기둥 [x, y, 반지름, h, 색], s 돛 [점들, 색, z], l 줄 [x1, y1, x2, y2, 굵기, 색], w 창 [x0, x1, y, 몇 개, 두께, 크기], r 고리 [x, y, 반지름, 두께]
const W = '#FFFDF5', WD = '#B98552', DK = '#4A4F57', GL = '#8FD0F0';
export const BOATS = {
  raft: { name: '뗏목', lv: 0, about: '통나무를 나란히 묶어 만든 배예요. 가장 단순하지만 물에 잘 떠요.', look: '3-1', logs: 6, parts: [['l', -0.15, 0.2, -0.15, 1.35, 0.06, WD], ['l', -0.6, 1.2, 0.3, 1.2, 0.045, WD], ['s', [[-0.56, 1.17], [0.26, 1.17], [0.2, 0.5], [-0.5, 0.5]], 'b', 0.05], ['b', 0.6, 0.2, 0.3, 0.24, 0.36, 'a'], ['b', -0.75, 0.2, 0.2, 0.2, 0.3, WD]] },
  row: { name: '노 젓는 배', lv: 0, about: '노 두 개로 물을 뒤로 밀면 배가 앞으로 나아가요.', look: '1-0', hull: { L: 1.9, B: 0.78, D: 0.28, S: 0.14, F: 0.16 }, parts: [['b', -0.4, 0.27, 0.16, 0.06, 0.66, WD], ['b', 0.15, 0.29, 0.16, 0.06, 0.66, WD], ['o', -0.1, 0.36], ['c', -0.4, 0.33, 0.1, 0.12, 'b']] },
  sail: { name: '돛단배', lv: 0, about: '돛에 바람을 담아 나아가요. 바람이 자면 배도 쉬어요.', look: '0-0', hull: { L: 1.8, B: 0.7, D: 0.26, S: 0.14, F: 0.18 }, parts: [['l', 0.05, 0.25, 0.05, 1.55, 0.05, WD], ['l', -0.75, 0.42, 0.05, 0.42, 0.04, WD], ['s', [[0, 1.5], [0, 0.46], [-0.72, 0.46]], 'b', 0.02], ['s', [[0.11, 1.35], [0.11, 0.46], [0.72, 0.42]], W, 0.02], ['b', 0.05, 1.5, 0.05, 0.05, 0.05, 'a']] },
  tug: { name: '예인선', lv: 1, about: '몸집은 작아도 힘이 세서 커다란 배를 끌거나 밀어 줘요.', look: '0-3', hull: { L: 1.6, B: 0.86, D: 0.32, S: 0.2, F: 0.22, stripe: 1 }, parts: [['b', 0.12, 0.34, 0.66, 0.34, 0.56, W], ['b', 0.22, 0.68, 0.42, 0.3, 0.46, W], ['b', 0.22, 0.98, 0.52, 0.06, 0.56, 'b'], ['w', 0.08, 0.36, 0.83, 3, 0.46, 0.11], ['c', -0.32, 0.34, 0.12, 0.62, 'b'], ['c', -0.32, 0.96, 0.13, 0.1, DK], ['r', -0.45, 0.2, 0.12, 0.05], ['r', 0, 0.2, 0.12, 0.05], ['r', 0.42, 0.26, 0.12, 0.05], ['l', 0.4, 1.04, 0.4, 1.36, 0.03, DK]] },
  fisher: { name: '고깃배', lv: 1, about: '새벽 바다로 나가 그물을 내리고 물고기를 가득 싣고 돌아와요.', look: '1-1', hull: { L: 1.9, B: 0.76, D: 0.3, S: 0.24, F: 0.2, stripe: 1 }, parts: [['b', -0.42, 0.3, 0.5, 0.5, 0.52, W], ['b', -0.42, 0.8, 0.6, 0.06, 0.62, 'b'], ['w', -0.56, -0.28, 0.62, 2, 0.52, 0.13], ['l', 0.05, 0.3, 0.05, 1.3, 0.045, WD], ['l', 0.05, 1.25, 0.8, 0.95, 0.035, WD], ['l', 0.05, 1.25, -0.42, 0.86, 0.015, DK], ['l', 0.78, 0.96, 0.62, 0.5, 0.012, DK], ['b', 0.38, 0.34, 0.24, 0.16, 0.34, '#6FA8C9'], ['b', 0.62, 0.38, 0.2, 0.14, 0.28, '#D9A56A'], ['g', 0.2, 0.75, 1.14, 4]] },
  ferry: { name: '여객선', lv: 1, about: '섬과 섬 사이를 오가며 사람을 실어 날라요.', look: '4-2', hull: { L: 2.1, B: 0.86, D: 0.3, S: 0.14, F: 0.2, stripe: 1 }, parts: [['b', -0.1, 0.32, 1.46, 0.3, 0.66, W], ['b', -0.18, 0.62, 1.12, 0.26, 0.54, W], ['b', -0.18, 0.88, 1.24, 0.05, 0.64, 'b'], ['w', -0.7, 0.5, 0.48, 7, 0.66, 0.12], ['w', -0.6, 0.26, 0.76, 5, 0.54, 0.12], ['c', -0.4, 0.93, 0.1, 0.28, 'a'], ['l', 0.25, 0.93, 0.25, 1.25, 0.03, DK]] },
  tall: { name: '범선', lv: 2, about: '돛대 셋에 돛을 여러 장 달고 바람을 타며 먼바다를 건너요.', look: '0-0', hull: { L: 2.1, B: 0.72, D: 0.36, S: 0.18, F: 0.24, stripe: 2 }, parts: [['l', -0.62, 0.3, -0.62, 1.32, 0.045, WD], ['l', -0.02, 0.3, -0.02, 1.62, 0.05, WD], ['l', 0.55, 0.3, 0.55, 1.4, 0.045, WD], ['l', 0.95, 0.52, 1.32, 0.72, 0.035, WD], ...[[-0.62, 1.24, 0.42], [-0.02, 1.52, 0.52], [0.55, 1.32, 0.44]].flatMap(([x, y, w]) => [['s', [[x - w * 0.42, y], [x + w * 0.42, y], [x + w * 0.5, y - w * 0.68], [x - w * 0.5, y - w * 0.68]], 'b', 0.06], ['s', [[x - w * 0.52, y - w * 0.8], [x + w * 0.52, y - w * 0.8], [x + w * 0.6, y - w * 1.5], [x - w * 0.6, y - w * 1.5]], 'b', 0.06]]), ['s', [[0.82, 1.1], [1.26, 0.72], [0.9, 0.62]], 'b', 0.01], ['b', -0.85, 0.36, 0.34, 0.16, 0.5, WD]] },
  cruise: { name: '유람선', lv: 2, about: '층마다 창이 줄지어 있어서 바다 구경하기에 좋아요.', look: '5-1', hull: { L: 2.3, B: 0.84, D: 0.34, S: 0.2, F: 0.24, stripe: 1 }, parts: [['b', -0.08, 0.36, 1.7, 0.24, 0.68, W], ['b', -0.14, 0.6, 1.4, 0.22, 0.58, W], ['b', -0.18, 0.82, 1.04, 0.2, 0.48, W], ['b', -0.18, 1.02, 1.12, 0.04, 0.54, 'b'], ['w', -0.82, 0.62, 0.49, 10, 0.68, 0.09], ['w', -0.72, 0.42, 0.71, 8, 0.58, 0.09], ['w', -0.6, 0.22, 0.92, 6, 0.48, 0.09], ['c', -0.42, 1.06, 0.11, 0.3, 'b'], ['c', -0.08, 1.06, 0.11, 0.3, 'b'], ['c', -0.42, 1.36, 0.12, 0.06, DK], ['c', -0.08, 1.36, 0.12, 0.06, DK]] },
  ice: { name: '쇄빙선', lv: 2, about: '단단한 뱃머리로 언 바다의 얼음을 깨뜨려 길을 내요.', look: '0-0', hull: { L: 2.1, B: 0.88, D: 0.44, S: 0.12, F: 0.26, stripe: 1, slope: 1 }, floes: 1, parts: [['b', 0.12, 0.46, 0.7, 0.34, 0.64, W], ['b', 0.2, 0.8, 0.5, 0.26, 0.54, W], ['b', 0.2, 1.06, 0.6, 0.05, 0.64, 'b'], ['w', -0.12, 0.4, 0.64, 5, 0.64, 0.11], ['w', 0.04, 0.38, 0.93, 4, 0.54, 0.11], ['c', -0.4, 0.46, 0.13, 0.5, 'b'], ['c', -0.4, 0.96, 0.14, 0.08, DK], ['l', 0.2, 1.1, 0.2, 1.5, 0.035, DK], ['l', -0.75, 0.5, -0.75, 1.1, 0.05, '#E8933C'], ['l', -0.75, 1.08, -1.05, 0.85, 0.04, '#E8933C']] },
};
export const BOAT_IDS = Object.keys(BOATS);
export const HULLS = [['빨간', '#D9483B'], ['파란', '#3E7CB1'], ['초록', '#3F8F63'], ['노란', '#EDB93C'], ['하얀', '#F1EDE2'], ['남색', '#34507F']];
export const TOPS = [['하양', '#FFFDF5'], ['주황', '#F08A3C'], ['하늘', '#7CC4EA'], ['분홍', '#F59AB5'], ['연두', '#A5CF58'], ['보라', '#9A7FD0']];
export const boatLook = (s) => { const m = /^([0-5])-([0-5])$/.exec(s || ''); return m ? [+m[1], +m[2]] : [0, 0]; };
export const boatName = (item, look) => `${HULLS[boatLook(look)[0]][0]} ${BOATS[item].name}`;
export const paintOf = (look) => { const [a, b] = boatLook(look); return (c) => (c === 'a' ? HULLS[a][1] : c === 'b' ? TOPS[b][1] : c); };
export const GLASS = GL;

// 배 몸 옆모습: 고물(왼쪽)에서 이물(오른쪽)까지. 3D도 같은 셈을 쓴다
export const deckY = (H, t) => H.D + H.S * t * t;
export function hullSide(H, y0 = null) { // y0: 갑판에서 이만큼 아래까지만 (줄무늬)
  const L = H.L / 2, top = [], n = 10, rake = H.slope ? 0.42 : 0.24;
  for (let i = 0; i <= n; i++) { const t = i / n; top.push([-L + H.L * t, deckY(H, t)]); }
  if (y0 !== null) return [...top, ...top.map(([x, y], i) => [x - (i === n ? 0.06 : 0), y - y0]).reverse()];
  return [...top, [L - rake * 0.5, 0], [L - rake, -H.F], [-L + 0.12, -H.F], [-L, H.D * 0.4]];
}
const K = 76, X = (x) => (152 + x * K).toFixed(1), Y = (y) => (132 - y * K).toFixed(1), P = (a) => `M${a.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L')}Z`;
// 배 그림만 (물은 빼고). 놀이판에서도 쓴다
export function boatParts(item, look) {
  const B = BOATS[item], C = paintOf(look), out = [];
  const ink = 'stroke="#3A2A20" stroke-opacity=".28" stroke-width="1.2"';
  const back = [], front = [];
  for (const p of B.parts) {
    const [k, ...q] = p;
    if (k === 'b') back.push(`<rect x="${X(q[0] - q[2] / 2)}" y="${Y(q[1] + q[3])}" width="${(q[2] * K).toFixed(1)}" height="${(q[3] * K).toFixed(1)}" rx="2.5" fill="${C(q[5])}" ${ink}/>`);
    if (k === 'c') back.push(`<rect x="${X(q[0] - q[2])}" y="${Y(q[1] + q[3])}" width="${(q[2] * 2 * K).toFixed(1)}" height="${(q[3] * K).toFixed(1)}" rx="2" fill="${C(q[4])}" ${ink}/>`);
    if (k === 's') back.push(`<path d="${P(q[0])}" fill="${C(q[1])}" stroke-linejoin="round" ${ink}/>`);
    if (k === 'l') back.push(`<path d="M${X(q[0])} ${Y(q[1])}L${X(q[2])} ${Y(q[3])}" stroke="${C(q[5])}" stroke-width="${Math.max(1.5, q[4] * K).toFixed(1)}" stroke-linecap="round"/>`);
    if (k === 'w') for (let i = 0; i < q[3]; i++) back.push(`<rect x="${X(q[0] + ((q[1] - q[0]) * i) / Math.max(1, q[3] - 1) - q[5] / 2)}" y="${Y(q[2] + q[5] / 2)}" width="${(q[5] * K).toFixed(1)}" height="${(q[5] * K).toFixed(1)}" rx="2" fill="${GL}" stroke="#5B7C90" stroke-width=".8"/>`);
    if (k === 'g') for (let i = 0; i < q[3]; i++) { const t = (i + 0.5) / q[3], x = q[0] + (q[1] - q[0]) * t; back.push(`<circle cx="${X(x)}" cy="${Y(q[2] - t * 0.22)}" r="4" fill="#FFE98A" stroke="#C9A02E" stroke-width="1"/>`); }
    if (k === 'r') front.push(`<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="${(q[2] * K * 0.8).toFixed(1)}" fill="none" stroke="#2B2D33" stroke-width="${(q[3] * K * 1.2).toFixed(1)}"/>`);
    if (k === 'o') front.push(`<path d="M${X(q[0])} ${Y(q[1])}L${X(q[0] - 0.5)} ${Y(-0.12)}" stroke="${WD}" stroke-width="4" stroke-linecap="round"/><path d="M${X(q[0] - 0.42)} ${Y(-0.02)}L${X(q[0] - 0.56)} ${Y(-0.2)}" stroke="${WD}" stroke-width="9" stroke-linecap="round"/>`);
  }
  out.push(...back);
  if (B.logs) { out.push(`<rect x="${X(-0.98)}" y="${Y(0.2)}" width="${(1.96 * K).toFixed(1)}" height="${(0.3 * K).toFixed(1)}" rx="10" fill="#B98552" ${ink}/><path d="M${X(-0.85)} ${Y(0.12)}H${X(0.8)}M${X(-0.7)} ${Y(0.02)}H${X(0.6)}" stroke="#8E6237" stroke-width="2"/>${[-0.55, 0.55].map((x) => `<rect x="${X(x)}" y="${Y(0.22)}" width="9" height="${(0.34 * K).toFixed(1)}" rx="3" fill="#E6CF9C"/>`).join('')}`); } else {
    const H = B.hull; out.push(`<path d="${P(hullSide(H))}" fill="${C('a')}" stroke-linejoin="round" ${ink}/>`);
    if (H.stripe) out.push(`<path d="${P(hullSide(H, 0.09))}" fill="${H.stripe === 2 ? '#E8B93C' : C('b')}" stroke-linejoin="round" ${ink}/>`);
  }
  return out.join('') + front.join('');
}
const floes = '<g fill="#F4FBFF" stroke="#BFD9E8" stroke-width="1.5"><path d="M232 134l22-6 20 6-6 12h-32ZM40 138l16-6 20 5-5 10H48Z"/></g>';
export function boatSvg(item, look) {
  const id = BOATS[item] ? item : 'sail';
  return `<rect x="-20" y="-20" width="340" height="220" fill="#CDE9F7"/><circle cx="244" cy="26" r="13" fill="#FFE08A"/><path d="M62 34q8-10 18-4 10-8 18 4Z" fill="#fff"/>${boatParts(id, look)}<path d="M-20 137q12-7 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0v70H-20Z" fill="#4C9BC9" opacity=".9"/><path d="M70 156q10-5 20 0t20 0M176 164q10-5 20 0t20 0" stroke="#BFE3F5" stroke-width="3" fill="none" stroke-linecap="round"/>${BOATS[id].floes ? floes : ''}`;
}
