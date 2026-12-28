// 진숲 어린이 마을 — 진숲 스키장 광장 (2026-12-28)
// 둘레 길 서쪽 문으로만 가는 섬(js/isles.js OUT_ISLES snow). 광장 북쪽으로 눈 덮인 산이 솟는다 (js/snowhill.js).
// 스키 하우스(장비 사기와 꾸미기), 겨울 운동회 기록판, 리프트 타는 곳(스키와 스노보드), 썰매장(썰매, 튜브, 얼음 썰매길)이 있다. 창은 js/snowui.js, 타는 것은 js/snow.js.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { outById, outF } from './isles.js';
import { buildGear } from './snowgear.js';
import { EVENTS, EVENT_IDS, showVal } from './snow-data.js';

const O = outById('snow'), FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export const SNOW_SHOP = { x: -15.5, z: -4.6, hw: 4.6, hd: 2.7 }, SNOW_SCORE = { x: 10.6, z: -7.4 }, SNOW_LIFT = { x: -34, z: -9.4 }, SNOW_SLED = { x: 31, z: -7.2 };
export const snowW = (x, z) => ({ x: O.x + x, z: O.z + z });
const DOORS = { snow_shop: snowW(SNOW_SHOP.x, SNOW_SHOP.z + SNOW_SHOP.hd + 1.5), snow_board: snowW(SNOW_SCORE.x, SNOW_SCORE.z + 1.8), snow_go: snowW(SNOW_LIFT.x, SNOW_LIFT.z + 2.2), snow_sled: snowW(SNOW_SLED.x, SNOW_SLED.z + 3.2) };
export const snowDoor = (id) => DOORS[id];
export function snowRoadPoints() { return [[0, 7], [0, 3], [0, -2], [0, -7], [0, -11.4], [-7, 0.6], [-15.5, 1], [-24, 0], [-34, -4], [-34, -8], [-40, -4], [8, -1], [10.6, -4.4], [18, 0], [25, -1], [31, -2.6], [38, -2], [-26, 7], [-12, 8], [12, 8], [26, 8.5], [36, 6], [20, -9.6], [-6, -10.6]].map(([x, z]) => [O.x + x, O.z + z]); }

const mk = (geo, c, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof c === 'string' ? toon(c) : c); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), c, x, y, z), cyl = (a, b, h, c, x, y, z, n = 10) => mk(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z), ball = (r, c, x, y, z, n = 14) => mk(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), c, x, y, z);
const SNOWY = '#F4F9FE', WOOD = ['#A9744A', '#9C693F', '#B47E53'];
function canvas(W, H, draw) { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const paint = (a) => { const x = c.getContext('2d'); x.clearRect(0, 0, W, H); draw(x, a); t.needsUpdate = true; }; return { t, paint }; }
// 눈 쌓인 지붕: 두 쪽 널과 그 위 두툼한 눈
function roof(g, W, D, y, rise, col) { const a = Math.atan2(rise, D / 2 + 0.5), L = Math.hypot(rise, D / 2 + 0.5) + 0.15; for (const s of [-1, 1]) { const p = box(W + 0.9, 0.16, L, col, 0, y + rise / 2, s * (D / 4 + 0.25)); p.rotation.x = s * a; const q = box(W + 0.7, 0.26, L - 0.18, SNOWY, 0, y + rise / 2 + 0.2, s * (D / 4 + 0.25)); q.rotation.x = s * a; g.add(p, q); } g.add(box(W + 0.74, 0.3, 0.5, SNOWY, 0, y + rise + 0.2, 0)); }
function snowman(k, scarf, hat) { const g = new THREE.Group(); g.add(ball(0.62, SNOWY, 0, 0.5, 0, 18), ball(0.44, SNOWY, 0, 1.28, 0, 18), ball(0.05, '#2E2A2A', -0.14, 1.38, 0.41, 8), ball(0.05, '#2E2A2A', 0.14, 1.38, 0.41, 8)); const n = mk(new THREE.ConeGeometry(0.06, 0.34, 8), '#F08A3C', 0, 1.28, 0.56); n.rotation.x = Math.PI / 2; g.add(n); const s = mk(new THREE.TorusGeometry(0.4, 0.09, 8, 22), scarf, 0, 0.98, 0); s.rotation.x = Math.PI / 2; g.add(s, box(0.16, 0.42, 0.08, scarf, 0.2, 0.76, 0.5)); for (const y of [0.36, 0.6]) g.add(ball(0.05, '#2E2A2A', 0, y, 0.6, 8)); for (const d of [-1, 1]) { const a = cyl(0.03, 0.025, 0.75, '#7A5638', d * 0.72, 0.95, 0, 5); a.rotation.z = d * -1.0; g.add(a); } if (hat) g.add(cyl(0.46, 0.46, 0.06, hat, 0, 1.62, 0, 18), cyl(0.29, 0.31, 0.42, hat, 0, 1.84, 0, 18)); else { const e = mk(new THREE.SphereGeometry(0.45, 16, 8, 0, 6.3, 0, 1.15), scarf, 0, 1.36, -0.02); g.add(e, ball(0.12, SNOWY, 0, 1.84, 0, 10)); } g.scale.setScalar(k); return g; }

export function buildSnowPark(v, { signMesh }) {
  const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }), root = new THREE.Group(), deco = new THREE.Group(); root.position.set(O.x, 0, O.z); v.scene.add(root); root.add(deco);
  const stop = (x, z, r, soft = true) => v.addObstacleCircle(O.x + x, O.z + z, r, soft);
  const door = (id, name, group) => { group.userData.pick = { type: 'building', id }; root.add(group); v.pickRoots.push(group); v.doors.push({ id, name, pos: new THREE.Vector3(DOORS[id].x, 0, DOORS[id].z), group }); };
  v.signMesh = signMesh; // 산 위 팻말은 산을 처음 만들 때 쓴다 (js/snow.js)

  { // 눈을 쓸어 낸 돌길
    const path = [[0, 0.6, 3.4, 21], [-8, 1, 15, 2.4], [-25, 0, 20, 2.4], [-34, -4, 2.8, 10], [5.4, -4, 11.4, 2.2], [15.6, 0.2, 32, 2.4], [31, -2, 3, 5.4]];
    for (const [x, z, w, d] of path) { const a = box(w + 0.4, 0.02, d + 0.4, '#C9D6E4', x, 0.014, z), b = box(w, 0.03, d, '#D9CDB8', x, 0.018, z); a.castShadow = b.castShadow = false; deco.add(a, b); }
  }

  // ---------- 스키 하우스 ----------
  const shop = new THREE.Group(); shop.position.set(SNOW_SHOP.x, 0, SNOW_SHOP.z);
  {
    const g = new THREE.Group(), { hw, hd } = SNOW_SHOP, W = hw * 2, D = hd * 2;
    g.add(box(W + 0.3, 0.7, D + 0.3, '#8C95A3', 0, 0.35, 0)); for (let i = 0; i < 6; i++) { const y = 0.9 + i * 0.4; g.add(cyl(0.21, 0.21, W + 0.5, WOOD[i % 3], 0, y, hd - 0.1, 8).rotateZ(Math.PI / 2), cyl(0.21, 0.21, W + 0.5, WOOD[i % 3], 0, y, -hd + 0.1, 8).rotateZ(Math.PI / 2)); for (const s of [-1, 1]) g.add(cyl(0.21, 0.21, D + 0.4, WOOD[(i + 1) % 3], s * (hw - 0.1), y + 0.2, 0, 8).rotateX(Math.PI / 2)); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(box(0.3, 0.42, D - i * 1.35, WOOD[i % 3], s * (hw - 0.1), 3.35 + i * 0.4, 0)); roof(g, W, D, 3.05, 1.95, '#A94C43');
    g.add(box(1.7, 2.15, 0.14, '#6B4429', 0, 1.45, hd + 0.12), box(1.3, 1.85, 0.1, '#D9574F', 0, 1.4, hd + 0.2), ball(0.07, '#F6C945', 0.42, 1.35, hd + 0.3, 8), box(2.2, 0.36, 0.9, '#9AA5B4', 0, 0.18, hd + 0.55)); for (const s of [-1, 1]) g.add(box(1.7, 1.15, 0.12, '#6B4429', s * 2.75, 1.75, hd + 0.12), box(1.46, 0.92, 0.1, '#FFE6A0', s * 2.75, 1.75, hd + 0.18), box(0.08, 0.92, 0.12, '#6B4429', s * 2.75, 1.75, hd + 0.2), box(1.9, 0.18, 0.4, SNOWY, s * 2.75, 1.16, hd + 0.24));
    g.add(box(0.9, 2.3, 0.9, '#8C95A3', -hw + 1.6, 4.9, -0.9), box(1.05, 0.2, 1.05, SNOWY, -hw + 1.6, 6.1, -0.9)); mergeColored(g, VC); shop.add(g);
    if (signMesh) { const s = signMesh('진숲 스키 하우스', 3.6, { bg: '#FFF6E4', fg: '#2E5F9C', border: '#D9574F' }); s.position.set(0, 3.36, hd + 0.62); shop.add(s); }
    // 앞에 세워 둔 스키와 보드
    [['ski', 0, 1], ['board', 4, 2], ['ski', 6, 3], ['board', 1, 4], ['board', 7, 5]].forEach(([k, c, p], i) => { const b = buildGear(k, c, p), x = [-4.1, -3.3, 1.6, 3.35, 4.1][i]; b.rotation.set(-Math.PI / 2 + 0.14, 0, 0); b.position.set(x, 0.76, hd + 0.62); shop.add(b); });
    v.addObstacleBox(O.x + SNOW_SHOP.x, O.z + SNOW_SHOP.z + 0.2, hw + 0.25, hd + 0.5);
  }
  door('snow_shop', '진숲 스키 하우스', shop);

  // ---------- 겨울 운동회 기록판 ----------
  const sb = new THREE.Group(); sb.position.set(SNOW_SCORE.x, 0, SNOW_SCORE.z);
  const score = canvas(900, 760, (x, week) => {
    x.fillStyle = '#1E4C86'; x.fillRect(0, 0, 900, 760); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `54px ${FONT}`; x.fillText('이번 주 겨울 운동회', 450, 56);
    const ids = EVENT_IDS.filter((id) => EVENTS[id].by);
    ids.forEach((id, i) => { const y = 136 + i * 78, r = week && week[id] && week[id][0]; x.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.14)'; x.fillRect(28, y - 34, 844, 68); x.textAlign = 'left'; x.fillStyle = '#CFE6FA'; x.font = `34px ${FONT}`; x.fillText(`${EVENTS[id].icon} ${EVENTS[id].name}`, 48, y + 2); x.fillStyle = r ? '#FFFFFF' : '#8FB2DB'; x.font = `36px ${FONT}`; let n = r ? String(r.name) : '첫 기록을 기다려요'; while (n.length > 1 && x.measureText(n).width > 250) n = n.slice(0, -1); x.fillText(n, 420, y + 2); if (r) { x.textAlign = 'right'; x.fillStyle = '#F6D55C'; x.fillText(showVal(id, r.val), 856, y + 2); } });
  });
  { const g = new THREE.Group(); g.add(cyl(0.13, 0.15, 4.3, '#7A5638', -2.4, 2.15, 0), cyl(0.13, 0.15, 4.3, '#7A5638', 2.4, 2.15, 0), box(5, 4.1, 0.18, '#FFFDF7', 0, 2.55, 0), box(5.4, 0.2, 0.7, '#D9574F', 0, 4.7, 0.02), box(5.3, 0.2, 0.62, SNOWY, 0, 4.86, 0.02)); mergeColored(g, VC); const p = new THREE.Mesh(new THREE.PlaneGeometry(4.62, 3.9), new THREE.MeshBasicMaterial({ map: score.t, toneMapped: false })); p.position.set(0, 2.55, 0.1); sb.add(g, p); score.paint(null); v.addObstacleBox(O.x + SNOW_SCORE.x, O.z + SNOW_SCORE.z, 2.6, 0.24);
    // 시상대
    const t = new THREE.Group(); [[0, 0.75, '#F6C945'], [-1.15, 0.5, '#C9D3DF'], [1.15, 0.36, '#D99A62']].forEach(([x, h, c]) => t.add(box(1.1, h, 1, SNOWY, 5.1 + x, h / 2, 0.2), box(1.12, 0.09, 1.02, c, 5.1 + x, h, 0.2))); mergeColored(t, VC); sb.add(t); v.addObstacleBox(O.x + SNOW_SCORE.x + 5.1, O.z + SNOW_SCORE.z + 0.2, 1.75, 0.55); }
  door('snow_board', '겨울 운동회 기록판', sb);

  // ---------- 리프트 타는 곳 ----------
  const lift = new THREE.Group(); lift.position.set(SNOW_LIFT.x, 0, SNOW_LIFT.z);
  { const g = new THREE.Group(); for (const x of [-2.6, 2.6]) g.add(box(0.3, 3.3, 0.3, WOOD[1], x, 1.65, 0)); g.add(box(6, 0.36, 0.5, WOOD[0], 0, 3.35, 0), box(6.1, 0.2, 0.7, SNOWY, 0, 3.62, 0)); for (const x of [-2, 2]) for (let i = 0; i < 3; i++) g.add(cyl(0.05, 0.05, 1, '#D9574F', x, 0.5, 0.9 + i * 0.9, 6)); for (const x of [-2, 2]) g.add(box(0.07, 0.07, 1.9, '#F6C945', x, 0.95, 1.8)); g.add(box(1.7, 2.2, 1.5, '#4F8FD6', 4.6, 1.1, 0.2), box(1.3, 0.8, 0.08, '#CFEFFA', 4.6, 1.45, 0.98), box(2.1, 0.2, 1.9, '#FFFDF7', 4.6, 2.3, 0.2), box(2.1, 0.18, 1.9, SNOWY, 4.6, 2.46, 0.2)); mergeColored(g, VC); lift.add(g);
    if (signMesh) { const s = signMesh('스키 리프트 타는 곳', 3.4, { bg: '#E3F1FC', fg: '#1F4F86', border: '#4F8FD6' }); s.position.set(0, 2.78, 0.2); lift.add(s); }
    [['ski', 2, 2], ['board', 5, 1]].forEach(([k, c, p], i) => { const b = buildGear(k, c, p); b.rotation.set(-Math.PI / 2 + 0.16, 0, 0); b.position.set(-3.3 - i * 0.5, 0.74, 0.3); lift.add(b); });
    for (const x of [-2.6, 2.6]) stop(SNOW_LIFT.x + x, SNOW_LIFT.z, 0.22); v.addObstacleBox(O.x + SNOW_LIFT.x + 4.6, O.z + SNOW_LIFT.z + 0.2, 1, 0.9); }
  door('snow_go', '스키 리프트 타는 곳', lift);

  // ---------- 썰매장 ----------
  const sl = new THREE.Group(); sl.position.set(SNOW_SLED.x, 0, SNOW_SLED.z);
  { const g = new THREE.Group(), W = 5.4, D = 3; for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) g.add(cyl(0.12, 0.14, 2.7, WOOD[1], x, 1.35, z, 8)); g.add(box(W, 2, 0.14, '#F7B267', 0, 1, -D / 2), box(W - 0.3, 0.85, 0.5, '#EF6F9A', 0, 0.43, D / 2 - 0.4), box(W, 0.1, 0.74, '#FFFDF7', 0, 0.9, D / 2 - 0.4)); roof(g, W, D, 2.65, 1.1, '#F28C38'); mergeColored(g, VC); sl.add(g);
    if (signMesh) { const s = signMesh('진숲 썰매장', 3, { bg: '#FFF1E0', fg: '#B34A1E', border: '#F28C38' }); s.position.set(0, 2.72, D / 2 + 0.52); sl.add(s); }
    [['sled', 0, 2, -3.7, 1.0, 0.4], ['sled', 4, 4, -3.9, 2.1, -0.3], ['tube', 2, 1, 3.8, 1.2, 0], ['tube', 7, 0, 4.1, 2.5, 0]].forEach(([k, c, p, x, z, r]) => { const b = buildGear(k, c, p); b.rotation.y = r; b.position.set(x, 0.02, z); sl.add(b); stop(SNOW_SLED.x + x, SNOW_SLED.z + z, 0.5); }); { const b = buildGear('tube', 0, 1); b.position.set(3.8, 0.42, 1.2); sl.add(b); } { const b = buildGear('sled', 6, 1); b.rotation.set(-Math.PI / 2 + 0.2, 0, 0); b.position.set(-2, 0.6, -D / 2 + 0.55); sl.add(b); }
    v.addObstacleBox(O.x + SNOW_SLED.x, O.z + SNOW_SLED.z, W / 2 + 0.15, D / 2 + 0.1); }
  door('snow_sled', '진숲 썰매장', sl);

  // ---------- 광장 꾸미기 ----------
  { // 얼음집
    const x = 27, z = 7.4, g = new THREE.Group(), dome = new THREE.SphereGeometry(1.75, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.add(mk(dome, '#DCEBF8', 0, 0, 0)); for (const y of [0.45, 0.9, 1.3]) { const t = mk(new THREE.TorusGeometry(Math.sqrt(1.76 * 1.76 - y * y), 0.03, 5, 40), '#B7D2EA', 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t); } const a = mk(new THREE.CylinderGeometry(0.72, 0.72, 1.1, 16, 1, false, 0, Math.PI), '#E8F2FB', 0, 0, 1.85); a.rotation.set(Math.PI / 2, Math.PI / 2, 0, 'YXZ'); a.rotation.set(-Math.PI / 2, 0, 0); a.rotateY(Math.PI / 2); g.add(a, mk(new THREE.CircleGeometry(0.52, 16, 0, Math.PI), '#54708F', 0, 0.01, 2.43)); g.position.set(x, 0, z); mergeColored(g, VC); root.add(g); stop(x, z, 1.95, false); stop(x, z + 1.9, 0.75, false);
  }
  const fire = []; { // 모닥불과 통나무 의자
    const x = -5.6, z = 5.6; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; deco.add(ball(0.17, '#8C95A3', x + Math.cos(a) * 0.72, 0.1, z + Math.sin(a) * 0.72, 8)); } for (let i = 0; i < 4; i++) { const l = cyl(0.09, 0.09, 1, '#7A5638', x, 0.28, z, 7); l.rotation.set(0.95, (i * Math.PI) / 2, 0, 'YXZ'); deco.add(l); } for (const [a, r] of [[0.6, 1.9], [2.6, 1.9], [4.5, 1.9]]) { const l = cyl(0.27, 0.27, 1.7, '#9C693F', x + Math.cos(a) * r, 0.27, z + Math.sin(a) * r, 10); l.rotation.set(Math.PI / 2, 0, a, 'YXZ'); l.rotation.set(0, -a, Math.PI / 2, 'YXZ'); l.rotation.set(Math.PI / 2, 0, 0); l.rotateZ(0); l.rotation.set(Math.PI / 2, 0, a); deco.add(l); stop(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.5); } stop(x, z, 0.85, false);
    for (const [h, r, c] of [[1.05, 0.34, '#F28C38'], [0.75, 0.24, '#F6C945'], [0.42, 0.13, '#FFF3C4']]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, 0.2 + h / 2, z); root.add(m); fire.push(m); }
  }
  for (const [x, z, k, sc, hat, r] of [[4.2, 9, 1, '#D9574F', '#2E3440', -0.3], [-10.4, 9.4, 0.8, '#43A35A', null, 0.4], [18.6, 8.6, 1.1, '#4F8FD6', null, -0.2], [-29.5, 6.4, 1, '#F6C945', '#6B4429', 0.5], [38.6, 1.4, 0.9, '#8E63C7', null, -0.6]]) { const s = snowman(k, sc, hat); s.position.set(x, 0, z); s.rotation.y = r; mergeColored(s, VC); root.add(s); stop(x, z, 0.62 * k); }
  { // 가로등과 줄 전구
    const L = [[-3, 8.4], [3, 8.4], [-3, 1.6], [3, 1.6], [-22, 2.2], [20.6, 2.4], [-30, -1.2], [36, -1.4]], pts = []; for (const [x, z] of L) { deco.add(cyl(0.06, 0.08, 3, '#3B4A60', x, 1.5, z, 7), box(0.5, 0.08, 0.5, '#3B4A60', x, 3.32, z), box(0.52, 0.12, 0.52, SNOWY, x, 3.42, z)); pts.push([x, 3.12, z]); stop(x, z, 0.14); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.36, 0.34), new THREE.MeshBasicMaterial({ color: '#FFE08A', toneMapped: false }), pts.length), M = new THREE.Matrix4(); pts.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(...p))); root.add(im);
  }
  { // 눈을 인 소나무와 눈 무더기: 산 쪽은 비워 둔다
    let s = 731; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, list = [[-43, 6, 1.1], [-40, 9.6, 0.9], [-35, 10, 1.05], [-24, 10.4, 0.95], [-18, 9.4, 0.8], [13.4, 10.6, 0.85], [22.6, 10.4, 1], [33, 10.2, 1.1], [39.5, 8, 0.95], [43, 3, 1.1], [43.5, -4, 0.95], [-23.6, -8.8, 1], [-8.4, -9.4, 0.85], [20.6, -10.2, 0.9], [24.4, -3.4, 0.8]];
    for (const [x, z, k] of list) { if (outF(O, O.x + x, O.z + z) > -1) continue; const t = new THREE.Group(); t.add(cyl(0.16, 0.22, 1, '#7A5638', 0, 0.4, 0, 7)); for (const [y, r, h] of [[1.5, 1.35, 1.7], [2.6, 1.05, 1.5], [3.6, 0.72, 1.35]]) t.add(mk(new THREE.ConeGeometry(r, h, 9), '#2F6B4F', 0, y, 0), mk(new THREE.ConeGeometry(r * 0.8, h * 0.72, 9), SNOWY, 0, y + h * 0.17, 0)); t.position.set(x, 0, z); t.scale.setScalar(k); t.rotation.y = rnd() * 6; mergeColored(t, VC); root.add(t); stop(x, z, 0.5 * k, false); }
    for (let i = 0; i < 34; i++) { const x = (rnd() - 0.5) * 84, z = -11 + rnd() * 22; if (outF(O, O.x + x, O.z + z) > -0.8 || Math.abs(x) < 3 || (z > -2.4 && z < 2.6) || (Math.abs(x + 34) < 3 && z < 2) || Math.abs(x - 31) < 5) continue; const r = 0.25 + rnd() * 0.45, m = ball(r, SNOWY, x, 0.02, z, 9); m.scale.y = 0.4; deco.add(m); }
  }
  { // 안전 약속 팻말 (자료는 README '진숲 스키장')
    const S = canvas(640, 430, (x) => { x.fillStyle = '#FFFDF7'; x.fillRect(0, 0, 640, 430); x.strokeStyle = '#4F8FD6'; x.lineWidth = 16; x.strokeRect(8, 8, 624, 414); x.fillStyle = '#1F4F86'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `48px ${FONT}`; x.fillText('진짜 스키장에서는', 320, 72); x.fillStyle = '#3B3B42'; x.font = `37px ${FONT}`; ['안전모와 보호대를 꼭 써요', '먼저 강습을 받아요', '실력에 맞는 슬로프를 골라요', '쉴 때는 가장자리로 비켜요'].forEach((t, i) => x.fillText(t, 320, 156 + i * 66)); }); S.paint();
    const g = new THREE.Group(), x = -26.4, z = -6.6; g.add(box(0.12, 1.9, 0.12, '#7A5638', x - 0.95, 0.95, z), box(0.12, 1.9, 0.12, '#7A5638', x + 0.95, 0.95, z), box(2.3, 1.6, 0.08, '#7A5638', x, 1.6, z), box(2.5, 0.12, 0.3, SNOWY, x, 2.45, z)); mergeColored(g, VC); root.add(g); const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.48), new THREE.MeshBasicMaterial({ map: S.t, toneMapped: false })); p.position.set(x, 1.6, z + 0.075); root.add(p); for (const s2 of [-1, 1]) stop(x + s2 * 0.95, z, 0.12);
  }
  mergeColored(deco, VC);
  v.tickers = v.tickers || []; let T = 0;
  v.tickers.push((dt) => { if (v.atHome || !v.snowNear) return; T += Math.min(dt || 0.016, 0.1); fire.forEach((m, i) => { m.scale.set(1 + Math.sin(T * 9 + i * 2) * 0.1, 1 + Math.sin(T * 11 + i) * 0.16, 1 + Math.cos(T * 8 + i) * 0.1); }); });
  return { root, setBoard: (week) => score.paint(week) };
}
