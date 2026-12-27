// 진숲 어린이 마을 — 진숲 서핑 해변 섬 (2026-12-27)
// 둘레 길 남쪽 문으로만 가는 섬(js/isles.js OUT_ISLES surf). 북쪽 바닷가에 파도가 친다(js/surfwave.js).
// 서핑 가게(보드 사기와 빌리기), 파도 기록판, 파도 타러 가는 곳이 있다. 창은 js/surfui.js, 파도타기는 js/surf.js.
// 흑백 바둑판 깃발: 영국 RNLI 안전요원이 있는 바닷가에서 서핑보드처럼 동력 없는 탈것이 다니는 곳을 알리는 깃발이다 (README '진숲 서핑 해변')
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { outById, outF, beachSlopeY, makeTree } from './isles.js';
import { plantOut } from './outisles.js';
import { buildBoard } from './surfboard.js';
import { BOARDS } from './surf-data.js';

const O = outById('surf'), FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export const SURF_SHOP = { x: 15, z: -2.6, hw: 3.6, hd: 2.1 }, SURF_SCORE = { x: -14, z: -4.2 }, SURF_OUT = { x: 0, z: -13.6 };
export const surfW = (x, z) => ({ x: O.x + x, z: O.z + z });
const DOORS = { surf_shop: surfW(SURF_SHOP.x - 0.4, SURF_SHOP.z + SURF_SHOP.hd + 1.5), surf_board: surfW(SURF_SCORE.x, SURF_SCORE.z + 1.7), surf_go: surfW(SURF_OUT.x, SURF_OUT.z + 0.6) };
export const surfDoor = (id) => DOORS[id];
export function surfRoadPoints() { return [[0, 6.4], [0, 1], [0, -5], [0, -10], [0, -14], [8, 3], [15, 3.4], [24, 2], [-8, 1.5], [-14, 0.4], [-24, 0], [9, -10.4], [-9, -10], [20, -10], [-20, -10], [12, -15], [-12, -15], [24, -15], [-24, -15]].map(([x, z]) => [O.x + x, O.z + z]); }

const mk = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, typeof c === 'string' ? toon(c) : c); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), c, x, y, z);
const cyl = (a, b, h, c, x, y, z, n = 10) => mk(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z);
const yAt = (x, z) => { const f = outF(O, O.x + x, O.z + z); return f > 0 ? beachSlopeY(f) : 0; };
function canvas(W, H, draw) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const paint = (a) => { const x = c.getContext('2d'); x.clearRect(0, 0, W, H); draw(x, a); t.needsUpdate = true; };
  return { t, paint };
}

export function buildSurfBeach(v, { signMesh }) {
  const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }), root = new THREE.Group(), deco = new THREE.Group();
  root.position.set(O.x, 0, O.z); v.scene.add(root); root.add(deco);
  const stop = (x, z, r, soft = true) => v.addObstacleCircle(O.x + x, O.z + z, r, soft);

  { // 모래 비탈: 풀밭 끝에서 물속까지. 양옆 끝은 섬의 모래밭 높이로 잇는다
    const NX = 100, NZ = 22, X0 = -46, Z0 = -21, Z1 = -10, P = [], C = [], I = [], ok = [], dry = new THREE.Color('#F5E5B8'), wet = new THREE.Color('#CFB27E'), c = new THREE.Color();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = X0 + (i / NX) * -2 * X0, z = Z0 + ((Z1 - Z0) * j) / NZ, F = outF(O, O.x + x, O.z + z), s = 1 - THREE.MathUtils.smoothstep(Math.abs(x), 39, 44);
      ok.push(F > -0.9);
      P.push(x, (F <= 0 ? -0.03 : -0.97 + (beachSlopeY(F) + 0.97) * (F < 5 ? s : 1)) + (F > 0 ? 0.012 : 0), z);
      c.copy(dry).lerp(wet, THREE.MathUtils.smoothstep(F, 2.6, 4.6)); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, e = a + NX + 1, f = e + 1; if (ok[a] && ok[b] && ok[e] && ok[f]) I.push(a, e, b, b, e, f); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const sand = new THREE.Mesh(g, VC); sand.receiveShadow = true; root.add(sand);
  }

  { // 문에서 바다까지 나무 길
    const tones = ['#D8B27C', '#CFA66D', '#DDBB88'];
    for (let i = 0, z = 6.6; z > -11.4; i++, z -= 0.62) { const o = box(2.7 + (i % 3) * 0.12, 0.05, 0.54, tones[i % 3], (i % 2) * 0.05, 0.026, z); o.castShadow = false; deco.add(o); }
    for (let i = 0, x = 1.7; x < 13.6; i++, x += 0.62) { const o = box(0.54, 0.05, 1.7, tones[i % 3], x, 0.024, 1.3); o.castShadow = false; deco.add(o); }
    for (let i = 0, x = -1.7; x > -13.4; i++, x -= 0.62) { const o = box(0.54, 0.05, 1.7, tones[i % 3], x, 0.024, -0.9); o.castShadow = false; deco.add(o); }
  }

  // ---------- 서핑 가게 ----------
  const shop = new THREE.Group(); shop.position.set(SURF_SHOP.x, 0, SURF_SHOP.z);
  {
    const g = new THREE.Group(), { hw, hd } = SURF_SHOP, W = hw * 2, D = hd * 2;
    g.add(box(W + 0.5, 0.22, D + 0.5, '#C9A06A', 0, 0.11, 0));
    for (let i = 0; i < 12; i++) g.add(box(W / 12 - 0.02, 2.5, 0.14, i % 2 ? '#7CCBE3' : '#8BD6EA', -hw + (i + 0.5) * (W / 12), 1.47, -hd + 0.07)); // 뒷벽 널
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) g.add(box(0.14, 2.5, D / 7 - 0.02, i % 2 ? '#7CCBE3' : '#8BD6EA', s * (hw - 0.07), 1.47, -hd + (i + 0.5) * (D / 7)));
    g.add(box(1.7, 2.5, 0.14, '#8BD6EA', hw - 0.85, 1.47, hd - 0.07), box(0.5, 2.5, 0.14, '#7CCBE3', -hw + 0.25, 1.47, hd - 0.07), box(W, 0.5, 0.16, '#FFFDF7', 0, 2.55, hd - 0.06)); // 앞은 트여 있다
    g.add(box(2.1, 0.95, 0.5, '#E7C48C', 1.15, 0.7, hd - 0.55), box(2.3, 0.08, 0.66, '#FFFDF7', 1.15, 1.2, hd - 0.55)); // 계산대
    // 짚 지붕
    for (const [k, y, c] of [[1, 2.82, '#D9B263'], [0.82, 3.2, '#E3C077'], [0.6, 3.56, '#D9B263'], [0.34, 3.92, '#E8CA86']]) { const q = new THREE.CylinderGeometry(0.7 * k, k, 0.5, 4, 1); q.rotateY(Math.PI / 4); q.scale((hw + 0.7) * 1.42, 1, (hd + 0.75) * 1.42); q.computeVertexNormals(); g.add(mk(q, c, 0, y + 0.16, 0)); }
    mergeColored(g, VC); shop.add(g);
    if (signMesh) { const s = signMesh('진숲 서핑 가게', 3.4, { bg: '#FFF6E4', fg: '#1F6E96', border: '#F28C5A' }); s.position.set(0, 3.42, hd + 0.98); s.rotation.x = -0.1; shop.add(s); }
    // 앞마당 보드 걸이: 파는 보드 다섯
    const rack = [['long', 1, 1], ['fun', 2, 3], ['fish', 5, 5], ['short', 3, 2], ['sponge', 0, 0]];
    rack.forEach(([k, c, d], i) => { const b = buildBoard(k, c, d), x = -3.05 + i * 0.72; b.rotation.set(-Math.PI / 2 - 0.16, 0, 0); b.position.set(x, BOARDS[k].len / 2 + 0.06, hd + 0.52); shop.add(b); });
    const bar = new THREE.Group(); bar.add(box(3.8, 0.07, 0.07, '#8B5E3C', -1.6, 1.05, hd + 0.36), box(3.8, 0.07, 0.07, '#8B5E3C', -1.6, 1.6, hd + 0.28)); for (const x of [-3.5, 0.3]) bar.add(box(0.09, 1.75, 0.09, '#8B5E3C', x, 0.87, hd + 0.3)); mergeColored(bar, VC); shop.add(bar);
    // 옆 벽에 걸린 보드
    { const b = buildBoard('long', 4, 4); b.rotation.set(0, 0, Math.PI / 2); b.position.set(-hw - 0.14, 1.75, 0); shop.add(b); }
    v.addObstacleBox(O.x + SURF_SHOP.x, O.z + SURF_SHOP.z + 0.25, hw + 0.15, hd + 0.35);
  }
  shop.userData.pick = { type: 'building', id: 'surf_shop' }; root.add(shop); v.pickRoots.push(shop);
  v.doors.push({ id: 'surf_shop', name: '진숲 서핑 가게', pos: new THREE.Vector3(DOORS.surf_shop.x, 0, DOORS.surf_shop.z), group: shop });

  // ---------- 파도 기록판 ----------
  const sb = new THREE.Group(); sb.position.set(SURF_SCORE.x, 0, SURF_SCORE.z);
  const score = canvas(768, 480, (x, rows) => {
    x.fillStyle = '#0F4C75'; x.fillRect(0, 0, 768, 480); x.fillStyle = '#F6D55C'; x.fillRect(0, 0, 768, 10); x.fillRect(0, 470, 768, 10);
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `52px ${FONT}`; x.fillText('이번 주 최고의 파도', 384, 62);
    const L = (rows || []).slice(0, 5);
    if (!L.length) { x.font = `40px ${FONT}`; x.fillStyle = '#BFE6FA'; x.fillText('아직 기록이 없어요', 384, 230); x.fillText('첫 파도를 타 볼까요?', 384, 292); return; }
    L.forEach((r, i) => { const y = 142 + i * 66; x.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.13)'; x.fillRect(34, y - 30, 700, 60); x.font = `40px ${FONT}`; x.textAlign = 'left'; x.fillStyle = i ? '#FFFFFF' : '#F6D55C'; x.fillText(`${i + 1}`, 62, y + 2); let n = String(r.name || '친구'); while (n.length > 1 && x.measureText(n).width > 400) n = n.slice(0, -1); x.fillText(n, 124, y + 2); x.textAlign = 'right'; x.fillText((r.score / 10).toFixed(1), 712, y + 2); });
  });
  {
    const g = new THREE.Group(); g.add(cyl(0.11, 0.13, 3.5, '#8B5E3C', -2, 1.75, 0), cyl(0.11, 0.13, 3.5, '#8B5E3C', 2, 1.75, 0), box(4.5, 2.95, 0.16, '#FFFDF7', 0, 2.05, 0), box(4.8, 0.16, 0.5, '#F28C5A', 0, 3.6, 0.02)); mergeColored(g, VC);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(4.24, 2.65), new THREE.MeshBasicMaterial({ map: score.t, toneMapped: false })); p.position.set(0, 2.05, 0.09); sb.add(g, p); score.paint([]);
    for (const s of [-1, 1]) stop(SURF_SCORE.x + s * 2, SURF_SCORE.z, 0.16);
    v.addObstacleBox(O.x + SURF_SCORE.x, O.z + SURF_SCORE.z, 2.3, 0.2);
    // 심판 책상과 의자: 파도마다 0.1점에서 10점까지 점수를 매긴다
    const t = new THREE.Group(); t.add(box(2.6, 0.08, 0.7, '#FFFDF7', 5.2, 0.78, 0.2), box(2.5, 0.7, 0.06, '#F28C5A', 5.2, 0.4, 0.5)); for (const s of [-1, 1]) t.add(box(0.08, 0.78, 0.6, '#8B5E3C', 5.2 + s * 1.2, 0.39, 0.2)); for (let i = 0; i < 3; i++) { t.add(box(0.5, 0.06, 0.5, '#5DA9E9', 4.4 + i * 0.8, 0.46, -0.6), box(0.5, 0.5, 0.06, '#5DA9E9', 4.4 + i * 0.8, 0.76, -0.84)); } mergeColored(t, VC); sb.add(t);
    v.addObstacleBox(O.x + SURF_SCORE.x + 5.2, O.z + SURF_SCORE.z - 0.1, 1.35, 0.75);
  }
  sb.userData.pick = { type: 'building', id: 'surf_board' }; root.add(sb); v.pickRoots.push(sb);
  v.doors.push({ id: 'surf_board', name: '파도 기록판', pos: new THREE.Vector3(DOORS.surf_board.x, 0, DOORS.surf_board.z), group: sb });

  // ---------- 파도 타러 가는 곳: 흑백 바둑판 깃발 둘과 팻말 ----------
  const out = new THREE.Group(), flags = [];
  {
    const F = canvas(128, 96, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? '#1E1E24' : '#FFFFFF'; x.fillRect(i * 32, j * 32, 32, 32); } }); F.paint();
    const mat = new THREE.MeshToonMaterial({ map: F.t, side: THREE.DoubleSide, gradientMap: toonGradient() }), g = new THREE.Group();
    for (const s of [-1, 1]) {
      const x = s * 3.6, z = -15.2, y = yAt(x, z); g.add(cyl(0.05, 0.06, 3.4, '#FFFDF7', x, y + 1.7, z, 8), mk(new THREE.SphereGeometry(0.09, 8, 6), '#F6C945', x, y + 3.45, z));
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.05, 10, 1), mat); f.geometry.translate(0.75, 0, 0); f.position.set(x + 0.04, y + 2.8, z); f.castShadow = true; out.add(f); flags.push(f);
      stop(x, z, 0.1);
    }
    g.add(box(0.12, 1.5, 0.12, '#8B5E3C', -3.6, 0.72, -10.4), box(0.12, 1.5, 0.12, '#8B5E3C', -1.95, 0.72, -10.4)); mergeColored(g, VC); out.add(g);
    if (signMesh) { const s = signMesh('파도 타러 가는 곳', 2.3, { bg: '#E3F5FC', fg: '#1F5A73', border: '#3D9CC4' }); s.position.set(-2.78, 1.45, -10.3); out.add(s); }
    for (const x of [-3.6, -1.95]) stop(x, -10.4, 0.12);
  }
  out.userData.pick = { type: 'building', id: 'surf_go' }; root.add(out); v.pickRoots.push(out);
  v.doors.push({ id: 'surf_go', name: '파도 타러 가는 곳', pos: new THREE.Vector3(DOORS.surf_go.x, 0, DOORS.surf_go.z), group: out });

  // ---------- 바닷가 꾸미기 ----------
  for (const [x, z, a, b] of [[9.5, -15, '#EF6461', '#FFFDF7'], [22.5, -14.8, '#F6D55C', '#FFFDF7'], [-20.5, -15, '#5DA9E9', '#FFFDF7'], [31, -14.4, '#8BD6B0', '#FFFDF7'], [-30.5, -14.6, '#F6A2C4', '#FFFDF7']]) {
    const y = yAt(x, z); deco.add(cyl(0.05, 0.05, 2.3, '#FFFDF7', x, y + 1.1, z, 8));
    for (let k = 0; k < 8; k++) deco.add(mk(new THREE.ConeGeometry(1.45, 0.6, 3, 1, false, (k / 8) * Math.PI * 2, Math.PI / 4), k % 2 ? a : b, x, y + 2.35, z));
    const t = box(1.0, 0.03, 1.9, a, x + 0.95, yAt(x + 0.95, z) + 0.05, z); t.rotation.x = -0.19; deco.add(t); stop(x, z, 0.12);
  }
  { // 안전요원 망루: 사다리, 빨간 지붕, 튜브
    const x = -9.4, z = -14.4, y = yAt(x, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) deco.add(box(0.12, 2.6, 0.12, '#FFFDF7', x + sx * 0.75, y + 1.1, z + sz * 0.75), box(0.09, 1.5, 0.09, '#FFFDF7', x + sx * 0.75, y + 3.0, z + sz * 0.75));
    deco.add(box(1.9, 0.12, 1.9, '#F2C94C', x, y + 2.35, z), mk(new THREE.ConeGeometry(1.65, 0.7, 4), '#E5484D', x, y + 4.05, z).rotateY(Math.PI / 4), box(1.6, 0.5, 0.06, '#E5484D', x, y + 2.75, z - 0.8));
    for (let k = 0; k < 5; k++) deco.add(box(0.7, 0.07, 0.07, '#8B5E3C', x, y + 0.35 + k * 0.45, z + 0.86));
    const ring = mk(new THREE.TorusGeometry(0.28, 0.09, 8, 20), '#F08A3C', x + 0.8, y + 1.5, z + 0.82); deco.add(ring); v.addObstacleBox(O.x + x, O.z + z, 0.95, 0.95);
  }
  // 모래에 꽂아 둔 보드와 눕혀 둔 보드
  for (const [k, c, d, x, z, r] of [['fun', 1, 2, 5.7, -14.2, 0.3], ['long', 5, 4, 6.5, -14.5, -0.2], ['short', 4, 1, 7.2, -14.1, 0.25]]) { const b = buildBoard(k, c, d); b.rotation.set(-Math.PI / 2 + 0.1, 0, r * 0.4, 'YXZ'); b.rotation.y = r; b.position.set(x, yAt(x, z) + BOARDS[k].len / 2 - 0.3, z); root.add(b); stop(x, z, 0.2); }
  { const b = buildBoard('fish', 6, 5), x = 23.9, z = -15.6; b.rotation.set(-0.19, 0.5, 0, 'YXZ'); b.position.set(x, yAt(x, z) + 0.12, z); root.add(b); }
  { // 안전 약속 팻말
    const S = canvas(640, 400, (x) => { x.fillStyle = '#FFFDF7'; x.fillRect(0, 0, 640, 400); x.strokeStyle = '#E5484D'; x.lineWidth = 16; x.strokeRect(8, 8, 624, 384); x.fillStyle = '#C4363C'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `48px ${FONT}`; x.fillText('진짜 바다에서는', 320, 70); x.fillStyle = '#3B3B42'; x.font = `38px ${FONT}`; ['꼭 어른과 함께 가요', '구명조끼를 입어요', '혼자 파도를 타지 않아요', '모래밭에서 먼저 연습해요'].forEach((t, i) => x.fillText(t, 320, 148 + i * 62)); }); S.paint();
    const g = new THREE.Group(), x = 5.2, z = -9.7; g.add(box(0.12, 1.9, 0.12, '#8B5E3C', x - 0.95, 0.95, z), box(0.12, 1.9, 0.12, '#8B5E3C', x + 0.95, 0.95, z), box(2.3, 1.45, 0.08, '#8B5E3C', x, 1.55, z)); mergeColored(g, VC); root.add(g);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.375), new THREE.MeshBasicMaterial({ map: S.t, toneMapped: false })); p.position.set(x, 1.55, z + 0.075); root.add(p); for (const s of [-1, 1]) stop(x + s * 0.95, z, 0.12);
  }
  { // 풀밭의 들꽃과 풀포기, 모래밭의 조개껍데기
    let s = 91; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pal = ['#FFFDF7', '#F6C945', '#F28BA8', '#C9B6F2'];
    for (let i = 0; i < 90; i++) {
      const x = (rnd() - 0.5) * 82, z = -10.5 + rnd() * 21.5;
      if (outF(O, O.x + x, O.z + z) > -1 || Math.abs(x) < 2 || (Math.abs(x) < 14 && z > -2.2 && z < 2.6) || Math.abs(x - SURF_SHOP.x) < 4.4 && Math.abs(z - SURF_SHOP.z) < 3.4) continue;
      if (i % 3) { for (let k = 0; k < 3; k++) { const t = mk(new THREE.ConeGeometry(0.05, 0.26 + rnd() * 0.16, 4), k ? '#6FB648' : '#7FC457', x + (k - 1) * 0.08, 0.13, z + rnd() * 0.08); t.rotation.z = (1 - k) * 0.3; t.castShadow = false; deco.add(t); } } else { const f = mk(new THREE.SphereGeometry(0.075, 7, 5), pal[i % 4], x, 0.2, z); f.castShadow = false; deco.add(f, cyl(0.014, 0.014, 0.2, '#5FA63E', x, 0.1, z, 4)); }
    }
    for (let i = 0; i < 26; i++) { const x = (rnd() - 0.5) * 70, z = -14 - rnd() * 3.2, o = mk(new THREE.SphereGeometry(0.07 + rnd() * 0.05, 7, 5), ['#FFF6EA', '#F7C9B6', '#E9D3F0'][i % 3], x, yAt(x, z) + 0.02, z); o.scale.y = 0.45; o.castShadow = false; deco.add(o); }
  }
  mergeColored(deco, VC);
  // 야자나무: 풀밭 북쪽 끝 (바다가 보이게 듬성듬성)
  for (const [x, z, k] of [[-6.4, -9.6, 1.05], [11.2, -9.9, 1.1], [21.5, -9.2, 1], [-19, -9.4, 1.15], [28.4, -8.6, 1.1], [-27, -9, 1], [35.5, -7.6, 1.05], [-35, -7.4, 1.1], [23.5, 1.2, 1], [-23.4, 1.5, 1.05]]) { const t = makeTree('palm', k); t.position.set(x, 0, z); t.rotation.y = x; root.add(t); stop(x, z, 0.34, false); }
  void plantOut;
  for (const [kind, x, z, k] of [['round', -30, 6.8, 1], ['palm', -22, 8.4, 1], ['round', -14.5, 8.8, 0.9], ['palm', -7.6, 9.3, 0.95], ['palm', 7.6, 9.3, 1], ['round', 15, 8.7, 0.9], ['palm', 22.6, 8.2, 1.05], ['round', 31, 7, 1], ['round', 38, 2.6, 0.95], ['round', -38.4, 2, 1]]) { const t = makeTree(kind, k); t.position.set(x, 0, z); t.rotation.y = x * 2; root.add(t); stop(x, z, 0.38 * k, false); }

  // 깃발이 바람에 나부낀다 (가까이 있을 때만)
  v.tickers = v.tickers || [];
  let T = 0;
  v.tickers.push((dt) => {
    if (v.atHome || Math.abs(v.camLook.z - O.z) > 90) return;
    T += Math.min(dt || 0.016, 0.1);
    for (const f of flags) { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 3.4 - T * 5.2) * 0.13 * x); } p.needsUpdate = true; f.geometry.computeVertexNormals(); f.rotation.y = 0.35 + Math.sin(T * 0.6) * 0.15; }
  });
  return { root, setBoard: (rows) => score.paint(rows) };
}
