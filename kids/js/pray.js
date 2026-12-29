// 진숲 어린이 마을 — 마음을 올려 드리는 곳 (2026-12-29)
// 건의함(181번)에 "하나님께 드리고 싶은 말, 기분, 어떤 이야기든지 드릴 수 있는 공간이 필요해. 내가 말하고 싶은 것들이 예쁜 색깔의
// 연기를 입고 하나님께로 올라가는 거야"라는 글이 왔고, 목사님이 만들라고 했다. 자리는 목사님이 고른 진숲 언덕 꼭대기다.
// 아이가 쓴 글은 어디에도 남기지 않는다(목사님이 고름): 서버로 보내지 않고, 기기에도 적지 않고, 친구 화면에도 가지 않는다.
// 글은 이 화면에서 그림으로만 그려 연기와 함께 하늘로 올라가고, 다 올라가면 그림도 지운다.
import * as THREE from './three.module.min.js';
import { toon, toonGradient } from './avatar.js';
import { mergeColored } from './merge.js';
import { HILL } from './isles.js';

// 꼭대기 마당 남서쪽 안 (계단 네 줄과 등산로가 닿는 곳, 사닥다리, 깃발을 피했다). 기도 의자는 사닥다리 쪽(북동쪽)을 본다
export const PRAY = { x: HILL.x - 2.7, z: HILL.z + 0.8, ry: Math.atan2(-2.7, 2.5) };
export const PRAY_COLORS = [['#FF9EC7', '분홍'], ['#FFC861', '노랑'], ['#8FD6FF', '하늘'], ['#B8A2FF', '보라'], ['#8EE0A6', '연두'], ['#FFFFFF', '하양']];
// 연기와 함께 날리는 꽃가루와 반짝이 (2026-12-30, 건의함 184번). 여러 개 고를 수 있다. [색, 이름, 모양]
export const PRAY_SPARKS = [['#FF3FA4', '핫핑크 꽃가루', 'petal'], ['#62E3C4', '민트 꽃가루', 'petal'], ['#FF9A2E', '주황 꽃가루', 'petal'], ['#FFD23F', '금가루', 'dust'], ['#DDE3EC', '은가루', 'dust']];

const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const mk = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, toon(c)); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };

// 낮은 나무 기도 의자(무릎 판과 팔을 올리는 선반), 둘레 꽃, 팻말
export function buildPraySpot(v, { signMesh }) {
  const VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  const g = new THREE.Group(), wood = '#B07F4E', dark = '#7A5233', cushion = '#E8A0B4';
  g.add(mk(new THREE.BoxGeometry(1.1, 0.08, 0.42), wood, 0, 0.12, 0.25)); // 무릎 판
  g.add(mk(new THREE.BoxGeometry(1.0, 0.05, 0.36), cushion, 0, 0.185, 0.25));
  for (const s of [-1, 1]) {
    g.add(mk(new THREE.BoxGeometry(0.08, 0.12, 0.4), dark, s * 0.5, 0.05, 0.25));
    g.add(mk(new THREE.BoxGeometry(0.08, 0.82, 0.08), dark, s * 0.5, 0.41, -0.2)); // 기둥
  }
  g.add(mk(new THREE.BoxGeometry(1.14, 0.07, 0.3), wood, 0, 0.84, -0.16)); // 팔을 올리는 선반
  g.add(mk(new THREE.BoxGeometry(1.0, 0.5, 0.05), wood, 0, 0.55, -0.22));
  // 둘레 꽃 (뒤쪽 반원)
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.95 + (i / 8) * Math.PI * 1.1, r = 1.05, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8 - 0.05;
    g.add(mk(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 5), '#5FA84E', x, 0.11, z));
    g.add(mk(new THREE.SphereGeometry(0.075, 8, 6), ['#F7A1C4', '#FFE08A', '#B9A3F0', '#FFFFFF'][i % 4], x, 0.24, z));
  }
  mergeColored(g, VC);
  const sg = new THREE.Group();
  sg.add(mk(new THREE.CylinderGeometry(0.05, 0.06, 1.45, 8), dark, 0, 0.72, 0));
  mergeColored(sg, VC);
  const bd = signMesh('마음을 올려 드리는 곳', 1.7, { bg: '#FFFDF7', fg: '#6B4429', border: '#E8A0B4' });
  bd.position.set(0, 1.3, 0.05); sg.add(bd);
  sg.position.set(-1.15, 0, -0.55); sg.rotation.y = 0.35;
  g.add(sg);
  g.position.set(PRAY.x, HILL.H, PRAY.z);
  g.rotation.y = PRAY.ry;
  g.userData.pick = { type: 'building', id: 'pray' };
  v.scene.add(g);
  v.pickRoots.push(g);
  const c = Math.cos(PRAY.ry), s = Math.sin(PRAY.ry), w = (lx, lz) => ({ x: PRAY.x + lx * c + lz * s, z: PRAY.z - lx * s + lz * c });
  const p = w(0, -0.12); v.addObstacleBox(p.x, p.z, 0.6, 0.18, PRAY.ry);
  const q = w(-1.15, -0.55); v.addObstacleCircle(q.x, q.z, 0.1, true);
  const d = w(0, 0.95); // 무릎 판 앞, 아이가 서서 기도하는 자리
  v.doors.push({ id: 'pray', name: '마음을 올려 드리는 곳', pos: new THREE.Vector3(d.x, HILL.H, d.z) });
  return { stand: d };
}

// 둥근 연기 그림 (흰빛. 색은 재질 색으로 입힌다)
let puffTex = null;
function puff() {
  if (puffTex) return puffTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  puffTex = new THREE.CanvasTexture(c); puffTex.colorSpace = THREE.SRGBColorSpace;
  return puffTex;
}
// 꽃잎 그림(흰빛, 색은 재질 색으로)과 반짝이 그림(네 갈래 빛)
let petalTex = null, dustTex = null;
function petal() {
  if (petalTex) return petalTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.translate(32, 32); x.beginPath(); x.moveTo(0, -27); x.bezierCurveTo(19, -15, 17, 16, 0, 27); x.bezierCurveTo(-17, 16, -19, -15, 0, -27); x.closePath();
  const g = x.createLinearGradient(0, -27, 0, 27); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0.78)');
  x.fillStyle = g; x.fill();
  petalTex = new THREE.CanvasTexture(c); petalTex.colorSpace = THREE.SRGBColorSpace;
  return petalTex;
}
function dust() {
  if (dustTex) return dustTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 14);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#FFFFFF'; x.beginPath();
  x.moveTo(32, 2); x.quadraticCurveTo(35, 29, 62, 32); x.quadraticCurveTo(35, 35, 32, 62); x.quadraticCurveTo(29, 35, 2, 32); x.quadraticCurveTo(29, 29, 32, 2); x.fill();
  dustTex = new THREE.CanvasTexture(c); dustTex.colorSpace = THREE.SRGBColorSpace;
  return dustTex;
}
// 글을 몇 덩이로 나눈다 (문장 끝이나 띄어쓰기에서, 한 덩이 열여섯 자 안팎, 많아야 열 덩이)
export function prayChunks(text) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean), out = [];
  let cur = '';
  for (const w0 of words) {
    let w = w0;
    while (w.length > 16) { if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, 16)); w = w.slice(16); }
    if (!w) continue;
    if ((cur + ' ' + w).trim().length > 16) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
    if (/[.!?。~]$/.test(cur)) { out.push(cur); cur = ''; }
  }
  if (cur) out.push(cur);
  if (out.length > 10) { const rest = out.slice(9).join(' '); out.length = 9; out.push(rest.length > 16 ? rest.slice(0, 15) + '…' : rest); }
  return out.filter(Boolean);
}
function wordSprite(text, col) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 128;
  const x = c.getContext('2d'), deep = '#' + new THREE.Color(col).lerp(new THREE.Color('#2E2040'), 0.7).getHexString();
  x.font = `58px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.shadowColor = col; x.shadowBlur = 30; x.lineWidth = 16; x.strokeStyle = col; x.strokeText(text, 320, 66); // 고른 색 연기 테두리
  x.shadowBlur = 0; x.lineWidth = 8; x.strokeStyle = '#FFFFFF'; x.strokeText(text, 320, 66);
  x.fillStyle = deep; x.fillText(text, 320, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.04, depthWrite: true, depthTest: false, fog: false, toneMapped: false }));
  sp.scale.set(5.6, 1.12, 1); // 글자 자리에 깊이를 남겨 먼 곳 흐리기(focus.js)가 글자를 흐리지 않게 한다 (alphaTest로 글자 둘레만)
  sp.renderOrder = 5;
  return sp;
}

// 글을 연기에 실어 올려 보낸다. 이 화면에서만 그리고, 끝나면 그림과 재질을 모두 지운다. done(): 다 올라갔을 때
export function sendPrayer(v, text, color, done, sparks = []) {
  const at = v.player ? v.player.root.position.clone() : new THREE.Vector3(PRAY.x, HILL.H, PRAY.z);
  const chunks = prayChunks(text), col = new THREE.Color(color), root = new THREE.Group();
  v.scene.add(root);
  const tex = puff(), puffs = [], words = [];
  const N = 34 + chunks.length * 6;
  for (let i = 0; i < N; i++) {
    const m = new THREE.SpriteMaterial({ map: tex, color: col.clone().lerp(new THREE.Color('#FFFFFF'), Math.random() * 0.35), transparent: true, opacity: 0, depthWrite: false, fog: false });
    const s = new THREE.Sprite(m); root.add(s);
    puffs.push({ s, t0: (i / N) * (2.4 + chunks.length * 0.75), a: Math.random() * Math.PI * 2, r: 0.25 + Math.random() * 0.5, sp: 1.1 + Math.random() * 0.7, sz: 0.7 + Math.random() * 0.6 });
  }
  chunks.forEach((t, i) => { const s = wordSprite(t, color); s.material.opacity = 0; root.add(s); words.push({ s, t0: 0.6 + i * 0.75, a: i * 1.7 }); });
  // 고른 꽃가루와 반짝이: 연기를 따라 빙글빙글 돌며 올라가고, 꽃잎은 팔랑이고 반짝이는 깜빡인다
  const bits = [], picks = PRAY_SPARKS.filter(([c]) => sparks.includes(c));
  if (picks.length) {
    const M = 30 + chunks.length * 5, span = 2.4 + chunks.length * 0.75;
    for (let i = 0; i < M; i++) for (const [c, , kind] of picks) {
      const isP = kind === 'petal';
      const m = new THREE.SpriteMaterial({ map: isP ? petal() : dust(), color: new THREE.Color(c), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: isP });
      const s = new THREE.Sprite(m); root.add(s);
      bits.push({ s, isP, t0: Math.random() * span, a: Math.random() * Math.PI * 2, r: 0.3 + Math.random() * 0.9, sp: 0.9 + Math.random() * 0.8, sz: isP ? 0.2 + Math.random() * 0.1 : 0.13 + Math.random() * 0.09, ph: Math.random() * 6.3, spin: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 2.5) });
    }
  }
  const T = 0.6 + chunks.length * 0.75 + 7;
  let t = 0, over = false;
  // 기도하는 자세: 두 손을 모으고 고개를 숙인다
  const pl = v.player, pose = (av) => {
    av.arms[0].rotation.x = av.arms[1].rotation.x = -1.05;
    av.arms[0].rotation.z = 0.42; av.arms[1].rotation.z = -0.42;
    if (av.head) av.head.rotation.x = 0.32;
  };
  if (pl && !pl.pose) { pl.pose = pose; pl.root.rotation.y = PRAY.ry + Math.PI; }
  v.focusHold = true; // 올라가는 동안 먼 곳 흐리기(focus.js)를 쉬어 글자가 또렷하게 보이게
  document.body.classList.add('praying');
  const finish = () => {
    if (over) return;
    over = true;
    const i = (v.tickers || []).indexOf(tick);
    if (i >= 0) v.tickers.splice(i, 1);
    v.scene.remove(root);
    for (const p of puffs) p.s.material.dispose();
    for (const w of words) { w.s.material.map.dispose(); w.s.material.dispose(); }
    for (const b of bits) b.s.material.dispose();
    if (pl && pl.pose === pose) pl.pose = null;
    v.focusHold = false;
    document.body.classList.remove('praying');
    if (done) done();
  };
  const tick = (dt) => {
    t += Math.min(dt || 0.016, 0.1);
    for (const p of puffs) {
      const k = t - p.t0;
      if (k < 0) continue;
      const life = 6.5, u = k / life;
      if (u >= 1) { p.s.visible = false; continue; }
      const y = 1.0 + k * p.sp + k * k * 0.12, a = p.a + k * 0.9, r = p.r + k * 0.28;
      p.s.position.set(at.x + Math.cos(a) * r, at.y + y, at.z + Math.sin(a) * r);
      const sz = p.sz * (1 + k * 0.55);
      p.s.scale.set(sz, sz, 1);
      p.s.material.opacity = Math.min(1, k / 0.5) * (1 - u) * 0.9;
    }
    for (const b of bits) {
      const k = t - b.t0;
      if (k < 0) continue;
      const life = 6, u = k / life;
      if (u >= 1) { b.s.visible = false; continue; }
      const y = 0.9 + k * b.sp + k * k * 0.1, a = b.a + k * 1.1, r = b.r + k * 0.35;
      const sway = b.isP ? Math.sin(k * 3 + b.ph) * 0.18 : 0;
      b.s.position.set(at.x + Math.cos(a) * r + sway, at.y + y, at.z + Math.sin(a) * r);
      if (b.isP) { b.s.material.rotation = b.ph + k * b.spin; const fl = 0.55 + 0.45 * Math.abs(Math.cos(k * 4 + b.ph)); b.s.scale.set(b.sz * fl, b.sz * 1.4, 1); }
      else { const tw = 0.6 + 0.4 * Math.sin(k * 9 + b.ph); b.s.scale.set(b.sz * tw, b.sz * tw, 1); b.s.material.rotation = k * 0.8; }
      b.s.material.opacity = Math.min(1, k / 0.4) * (u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4) * (b.isP ? 0.95 : 0.65 + 0.35 * Math.sin(k * 11 + b.ph));
    }
    for (const w of words) {
      const k = t - w.t0;
      if (k < 0) continue;
      const u = k / 6;
      if (u >= 1) { w.s.visible = false; continue; }
      w.s.position.set(at.x + Math.sin(w.a + k * 0.6) * 0.35, at.y + 1.6 + k * 1.35 + k * k * 0.1, at.z + Math.cos(w.a + k * 0.6) * 0.2);
      w.s.material.opacity = Math.min(1, k / 0.6) * (u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45);
    }
    if (t >= T) setTimeout(finish, 0);
  };
  (v.tickers || (v.tickers = [])).push(tick);
  return finish; // 그만 볼 때
}
