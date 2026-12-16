// 진숲 어린이 마을 — 진숲 네컷 사진관 건물 (2026-12-16)
// 노래방 동쪽 풀밭, 보드게임 공원 북쪽. 분홍 벽에 줄무늬 차양, 지붕 위 커다란 사진기, 문 위 '진숲 네컷 사진관' 간판.
// 문 오른쪽 '사진관 벽' 판에 마을 아이들이 인화한 최근 네컷 사진 네 장이 걸린다 (setWall). 문(문 id 'photo')을 누르면
// 사진관 창이 열린다 (js/photo.js, js/app.js의 openPhoto)
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { PHOTO } from './isles.js';

function mk(geo, mat, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const box = (g, w, h, d, c, x, y, z) => { const o = mk(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };
const cyl = (g, r0, r1, h, c, x, y, z, seg = 12) => { const o = mk(new THREE.CylinderGeometry(r0, r1, h, seg), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };
const ball = (g, r, c, x, y, z, seg = 10) => { const o = mk(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), typeof c === 'string' ? toon(c) : c, x, y, z); g.add(o); return o; };
const lit = (o) => { o.userData.noMerge = true; o.castShadow = false; return o; };

// 아직 사진이 없을 때 걸리는 빈 띠
function emptyStrip() {
  const c = document.createElement('canvas');
  c.width = 120; c.height = 368;
  const x = c.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 120, 368);
  x.fillStyle = '#F1E9F3';
  for (let i = 0; i < 4; i++) x.fillRect(7, 7 + i * 82, 106, 76);
  x.fillStyle = '#C9B6CF'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center';
  x.fillText('?', 60, 52 + 82);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
export function buildPhotoStudio(v, { signMesh }) {
  const P = PHOTO, W = P.w, D = P.d, H = 2.7, F = D / 2;
  const g = new THREE.Group();
  const wall = '#FFDCE8', wall2 = '#F4A9C2', trim = '#FFFFFF', roof = '#F27FA6', mint = '#8FDCC2', dark = '#3A2E3F';
  box(g, W, H, D, wall, 0, H / 2, 0);
  box(g, W + 0.08, 0.36, D + 0.08, wall2, 0, 0.18, 0);
  // 지붕과 하얀 테두리
  box(g, W + 0.34, 0.22, D + 0.34, roof, 0, H + 0.11, 0);
  for (const [w, d, x, z] of [[W + 0.34, 0.12, 0, F + 0.11], [W + 0.34, 0.12, 0, -F - 0.11], [0.12, D + 0.34, W / 2 + 0.11, 0], [0.12, D + 0.34, -W / 2 - 0.11, 0]]) box(g, w, 0.2, d, trim, x, H + 0.3, z);
  // 지붕 위 커다란 사진기 (몸통, 렌즈, 셔터 단추, 플래시)
  const cam = new THREE.Group();
  box(cam, 1.7, 0.95, 0.7, '#FFFFFF', 0, 0.48, 0);
  box(cam, 1.72, 0.2, 0.72, mint, 0, 0.6, 0);
  box(cam, 0.5, 0.22, 0.5, '#FFFFFF', -0.45, 1.05, 0);
  const lensRing = cyl(cam, 0.38, 0.38, 0.14, '#4A4458', 0, 0.48, 0.41, 24); lensRing.rotation.x = Math.PI / 2;
  const lens = cyl(cam, 0.26, 0.26, 0.16, '#7EC8F2', 0, 0.48, 0.45, 24); lens.rotation.x = Math.PI / 2;
  ball(cam, 0.07, '#FFFFFF', -0.08, 0.56, 0.53, 8);
  cyl(cam, 0.1, 0.1, 0.1, '#FF6B9A', 0.55, 1.0, 0.0, 14);
  cam.position.set(0.2, H + 0.22, -0.3);
  cam.rotation.y = -0.18;
  g.add(cam);
  const flash = v.glow('#FFF6B0');
  lit(box(g, 0.34, 0.2, 0.06, flash, 0.2 - 0.6, H + 0.22 + 0.82, -0.3 + 0.36));
  // 문: 가운데 유리문과 하얀 문틀, 분홍 커튼
  box(g, 1.4, 2.0, 0.06, dark, 0, 1.0, F + 0.03);
  box(g, 0.62, 1.7, 0.04, '#FF9EBE', -0.34, 1.07, F + 0.07);
  box(g, 0.62, 1.7, 0.04, '#FF9EBE', 0.34, 1.07, F + 0.07);
  for (const s of [-1, 1]) box(g, 0.1, 2.1, 0.12, trim, s * 0.75, 1.05, F + 0.05);
  box(g, 1.6, 0.12, 0.12, trim, 0, 2.08, F + 0.05);
  box(g, 1.8, 0.08, 0.5, '#F7C8D8', 0, 0.04, F + 0.3);
  // 줄무늬 차양 (문 위 간판 아래)
  for (let i = 0; i < 9; i++) {
    const s = box(g, W / 9 + 0.01, 0.06, 0.62, i % 2 ? '#FFFFFF' : '#FF7FA8', -W / 2 + (i + 0.5) * (W / 9), 2.3, F + 0.3);
    s.rotation.x = 0.32;
  }
  for (let i = 0; i < 18; i++) ball(g, 0.075, i % 2 ? '#FFFFFF' : '#FF7FA8', -W / 2 + (i + 0.5) * (W / 18), 2.17, F + 0.6, 8);
  // 간판
  const sg = signMesh('진숲 네컷 사진관', 3.4, { bg: '#FFFFFF', fg: '#E0457E', border: '#8FDCC2' });
  sg.position.set(0, 2.68, F + 0.08);
  g.add(sg);
  // 왼쪽 창: 안에 하얀 조명이 켜진 사진 부스 (밤에 빛난다)
  const warm = v.glow('#FFE9F2');
  lit(box(g, 1.3, 1.05, 0.04, warm, -1.95, 1.4, F + 0.03));
  box(g, 1.42, 0.08, 0.1, trim, -1.95, 1.95, F + 0.05);
  box(g, 1.42, 0.08, 0.1, trim, -1.95, 0.85, F + 0.05);
  for (const s of [-1, 1]) box(g, 0.08, 1.18, 0.1, trim, -1.95 + s * 0.67, 1.4, F + 0.05);
  // 창 안 작은 사진기 그림 (분홍 몸통과 렌즈)
  box(g, 0.5, 0.32, 0.03, '#FF8FB4', -1.95, 1.42, F + 0.07);
  const lc = cyl(g, 0.1, 0.1, 0.03, '#FFFFFF', -1.95, 1.42, F + 0.09, 16); lc.rotation.x = Math.PI / 2;
  // 오른쪽 '사진관 벽' 판: 나무 테두리와 연한 바탕, 네컷 사진 네 장
  const bx = 1.95, by = 1.35, bw = 1.62, bh = 1.62;
  box(g, bw + 0.12, bh + 0.12, 0.06, '#C99862', bx, by, F + 0.03);
  box(g, bw, bh, 0.04, '#FFF7EE', bx, by, F + 0.06);
  const tag = signMesh('사진관 벽', 0.9, { bg: '#8FDCC2', fg: '#FFFFFF', border: '#FFFFFF' });
  tag.position.set(bx, by + bh / 2 + 0.2, F + 0.08);
  g.add(tag);
  // 옆벽: 하트와 별 그림
  for (const s of [-1, 1]) {
    const hx = s * (W / 2 + 0.03);
    ball(g, 0.2, '#FF7FA8', hx, 1.6, 0.25, 10).scale.set(0.25, 1, 1);
    ball(g, 0.2, '#FF7FA8', hx, 1.6, -0.05, 10).scale.set(0.25, 1, 1);
    box(g, 0.04, 0.3, 0.3, '#FF7FA8', hx, 1.42, 0.1).rotation.x = Math.PI / 4;
  }
  // 앞쪽 전구 줄 (지붕 끝, 밤에 켜진다)
  const bulbA = v.glow('#FFE66D'), bulbB = v.glow('#FFB3CF');
  for (let i = 0; i < 10; i++) lit(ball(g, 0.06, i % 2 ? bulbA : bulbB, -W / 2 + 0.3 + i * ((W - 0.6) / 9), H - 0.06, F + 0.06, 8));
  // 화분 (양옆 바깥)
  for (const s of [-1, 1]) {
    cyl(g, 0.24, 0.18, 0.36, '#C8704B', s * (W / 2 + 0.3), 0.18, F + 0.25);
    ball(g, 0.3, '#5FAE4E', s * (W / 2 + 0.3), 0.55, F + 0.25);
    ball(g, 0.11, '#FFD84D', s * (W / 2 + 0.3) + 0.1, 0.74, F + 0.18, 8);
  }
  mergeColored(g, VC);
  // 사진 네 장 (합치지 않는다: 그림이 바뀐다)
  const slots = [];
  const sw = 0.34, sh = sw * (368 / 120), gap = (bw - 4 * sw) / 5;
  const empty = emptyStrip();
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({ map: empty, color: '#F2F2F2' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), mat);
    m.position.set(bx - bw / 2 + gap + sw / 2 + i * (sw + gap), by - 0.04, F + 0.09);
    m.rotation.z = [0.04, -0.03, 0.03, -0.05][i];
    m.userData.noMerge = true;
    g.add(m);
    slots.push({ m, mat, id: null });
  }
  v.spot('photo', '진숲 네컷 사진관', g, { x: P.x, z: P.z, rot: 0, door: F + 0.95, hw: W / 2 + 0.05, hd: F + 0.05 });
  // 노래방 쪽으로 이어지는 디딤돌
  const st = new THREE.Group();
  const stone = toon('#E8D8DE');
  [[-59.0, -14.3], [-60.0, -13.6], [-61.1, -13.1], [-62.2, -12.6]].forEach(([x, z], i) => { const o = mk(new THREE.CylinderGeometry(0.33 - (i % 2) * 0.05, 0.35, 0.05, 10), stone, x, 0.025, z); o.castShadow = false; st.add(o); });
  v.scene.add(st);

  // 사진관 벽에 걸 사진: list는 kids_photo_wall 결과 (최근 것부터, thumb는 JPEG base64)
  function setWall(list) {
    (list || []).slice(0, 4).forEach((it, i) => {
      const s = slots[i];
      if (!s || s.id === it.id || !it.thumb) return;
      s.id = it.id;
      const img = new Image();
      img.onload = () => {
        if (s.id !== it.id) return;
        const t = new THREE.Texture(img);
        t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        if (s.mat.map && s.mat.map !== empty) s.mat.map.dispose();
        s.mat.map = t;
        s.mat.color.set('#FFFFFF');
        s.mat.needsUpdate = true;
      };
      img.src = `data:image/jpeg;base64,${it.thumb}`;
    });
  }
  return { setWall };
}
