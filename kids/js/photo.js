// 진숲 어린이 마을 — 진숲 네컷 사진관 (2026-12-16)
// 친구들(네 명까지)과 마을 모습(아바타)으로 네 컷을 찍는다. 실제 카메라는 쓰지 않는다.
// 방장이 사진관 문을 열면 방이 생기고, 친구를 부르거나 사진관 문을 누른 친구가 들어온다 (긴 줄넘기와 같은 방식).
// 한 컷마다 5초를 세는 동안 저마다 자세(12가지)를 고르고, 0이 되면 찰칵. 네 컷을 다 찍으면 방장이 테두리 색,
// 정해진 문구, 스티커(네 개까지)로 꾸며 인화한다(방장만 열매 2개). 인화한 사진은 사진관 벽, 함께 찍은 아이들의 사진첩에
// 들어가고, 사진첩에서 내 집 액자(내 방 뒤 벽)에 걸 수 있다. 서버: sql/2026-12-16-photo.sql
// 방 안 이야기 (방 채널): L 자리와 배경, K 몇 번째 컷 세기 시작, P 내 자세, C 찍은 컷의 자세들, D 꾸민 것, F 인화함, B 다시 찍기
// 마을 채널: pbo 열린 사진관 알림, pbj 들어가도 되는지 묻기, pbjr 방장의 대답
import * as THREE from './three.module.min.js';
import { Avatar } from './avatar.js';
import { drawFace, drawFaceIcon, normalizeAvatar } from './face.js';
import { h, modal, toast, confetti, josa, showImage } from './ui.js';
import { message } from './api.js';
import { sfx } from './sound.js';
import { toJpeg, jpegUrl } from './images.js';
import { friendPicker } from './play.js';

export const PB = { max: 4, cuts: 4, count: 5, price: 2 };

// 자세: face는 얼굴만 그 컷에서 바꾼다 (윙크, 깜짝 등), prop은 손에 드는 것
export const POSES = [
  { id: 'smile', name: '방긋', icon: '😊' },
  { id: 'wave', name: '안녕', icon: '👋' },
  { id: 'hurray', name: '만세', icon: '🙌' },
  { id: 'wide', name: '짠!', icon: '✨' },
  { id: 'jump', name: '점프', icon: '⭐' },
  { id: 'wink', name: '윙크', icon: '😉', face: { eyes: 'wink' } },
  { id: 'wow', name: '깜짝', icon: '😮', face: { mouth: 'o' } },
  { id: 'heart', name: '하트', icon: '💗', prop: 'heart' },
  { id: 'flower', name: '꽃 선물', icon: '🌷', prop: 'flower' },
  { id: 'pray', name: '기도', icon: '🙏', face: { closed: true } },
  { id: 'tongue', name: '메롱', icon: '😛', face: { mouth: 'tongue' } },
  { id: 'bow', name: '꾸벅', icon: '🙇' },
];
// 배경 (사진 뒤 천)
export const BGS = [
  { name: '분홍', a: '#FFD6E5', b: '#FFB3CF' }, { name: '하늘', a: '#D4ECFF', b: '#A9D6FA' }, { name: '민트', a: '#D2F5E6', b: '#A6E6CB' },
  { name: '레몬', a: '#FFF6C9', b: '#FFE58F' }, { name: '보라', a: '#E8DCFF', b: '#CDB8F7' }, { name: '하양', a: '#FFFFFF', b: '#ECE6DC' },
];
// 테두리 (사진 띠 바탕과 글씨 색)
export const FRAMES = [
  { name: '하양', c: '#FFFFFF', ink: '#5A3D2B' }, { name: '까망', c: '#2E2A33', ink: '#FFFFFF' }, { name: '분홍', c: '#FFC6DA', ink: '#8A3B5C' },
  { name: '하늘', c: '#BCDDFB', ink: '#2D5A87' }, { name: '민트', c: '#BFEBD4', ink: '#2F6B4A' }, { name: '레몬', c: '#FFEE9E', ink: '#7A5B12' },
  { name: '보라', c: '#D6C6F5', ink: '#5A3E8C' }, { name: '나무', c: '#E6CFAE', ink: '#6B4A2B' },
];
// 정해진 문구 (아이가 글을 쓰지 않는다). '항상 기뻐하라'는 데살로니가전서 5장 16절 개역한글
export const CAPTIONS = [
  '우리는 진숲 친구!', '함께라서 좋아요', '항상 기뻐하라 (살전 5:16)', '오늘도 신나게!', '사랑해요, 친구야',
  '최고의 하루', '반짝반짝 우리', '웃음 가득 우리 마을', '하나님이 지으신 우리', '메리 크리스마스!',
];
export const STICKERS = [
  { id: 'star', name: '별' }, { id: 'heart', name: '하트' }, { id: 'flower', name: '꽃' }, { id: 'sparkle', name: '반짝' },
  { id: 'cloud', name: '구름' }, { id: 'rainbow', name: '무지개' }, { id: 'note', name: '음표' }, { id: 'sun', name: '해님' },
  { id: 'crown', name: '왕관' }, { id: 'cross', name: '십자가' }, { id: 'balloon', name: '풍선' }, { id: 'ribbon', name: '리본' },
];
const ST_MAX = 4;

// ---------- 사진 띠 크기 (인생네컷처럼 세로로 긴 띠) ----------
const SW = 360, CW = 320, CH = 240, MX = 20, MT = 20, GAP = 12, FOOT = 104;
const SH = MT + PB.cuts * CH + (PB.cuts - 1) * GAP + FOOT;
const cutY = (i) => MT + i * (CH + GAP);
// 스티커 자리: 컷마다 하나씩 (첫 컷 오른쪽 위, 둘째 왼쪽 아래, 셋째 왼쪽 위, 넷째 오른쪽 아래)
const ST_AT = [[MX + CW - 34, cutY(0) + 34, -0.2], [MX + 34, cutY(1) + CH - 32, 0.18], [MX + 34, cutY(2) + 34, 0.12], [MX + CW - 34, cutY(3) + CH - 32, -0.15]];

// ---------- 스티커 그리기 (글꼴에 기대지 않는 그림) ----------
function starPath(c, x, y, r, n = 5, inner = 0.45) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
function heartPath(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.85);
  c.bezierCurveTo(x - s * 1.25, y + s * 0.05, x - s * 0.75, y - s * 0.95, x, y - s * 0.35);
  c.bezierCurveTo(x + s * 0.75, y - s * 0.95, x + s * 1.25, y + s * 0.05, x, y + s * 0.85);
  c.closePath();
}
function fillLine(c, fill, line = '#FFFFFF', lw = 4) { c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = lw; c.stroke(); c.fillStyle = fill; c.fill(); }
export function drawSticker(c, id, x, y, s = 26, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const k = s / 26;
  c.scale(k, k);
  switch (id) {
    case 'star': starPath(c, 0, 2, 26); fillLine(c, '#FFD84D', '#FFFFFF', 5); c.fillStyle = '#FFF4B8'; starPath(c, -5, -3, 7); c.fill(); break;
    case 'heart': heartPath(c, 0, 0, 24); fillLine(c, '#FF6B9A', '#FFFFFF', 5); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-9, -7, 5, 3, -0.6, 0, Math.PI * 2); c.fill(); break;
    case 'flower':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * 13, Math.sin(a) * 13, 11, 0, Math.PI * 2); fillLine(c, '#FFA8C8', '#FFFFFF', 3); }
      c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); fillLine(c, '#FFD84D', '#FFFFFF', 3); break;
    case 'sparkle':
      starPath(c, 0, 0, 27, 4, 0.28); fillLine(c, '#FFE066', '#FFFFFF', 4);
      starPath(c, 18, -16, 9, 4, 0.3); fillLine(c, '#FFFFFF', '#FFE066', 2); break;
    case 'cloud':
      c.beginPath(); c.arc(-12, 4, 11, 0, Math.PI * 2); c.arc(2, -4, 15, 0, Math.PI * 2); c.arc(15, 5, 10, 0, Math.PI * 2); c.rect(-12, 4, 27, 11);
      c.lineWidth = 7; c.strokeStyle = '#B9DCF7'; c.stroke(); c.fillStyle = '#FFFFFF'; c.fill(); break;
    case 'rainbow':
      ['#FF7B7B', '#FFB55C', '#FFE066', '#7FD67F', '#6FB8F2', '#A98BF0'].forEach((col, i) => { c.beginPath(); c.arc(0, 12, 28 - i * 4, Math.PI, 0); c.lineWidth = 4.4; c.strokeStyle = col; c.stroke(); });
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(-22, 13, 7, 0, Math.PI * 2); c.arc(22, 13, 7, 0, Math.PI * 2); c.fill(); break;
    case 'note':
      c.fillStyle = '#7C5CE0'; c.strokeStyle = '#FFFFFF'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(-8, 14, 9, 7, -0.4, 0, Math.PI * 2); c.stroke(); c.fill();
      c.beginPath(); c.rect(-1.5, -20, 5, 34); c.fill();
      c.beginPath(); c.moveTo(3, -20); c.quadraticCurveTo(18, -14, 15, 0); c.quadraticCurveTo(12, -9, 3, -10); c.closePath(); c.fill(); break;
    case 'sun':
      c.fillStyle = '#FFB547';
      for (let i = 0; i < 10; i++) { c.save(); c.rotate((i / 10) * Math.PI * 2); c.beginPath(); c.moveTo(-4, -17); c.lineTo(0, -27); c.lineTo(4, -17); c.fill(); c.restore(); }
      c.beginPath(); c.arc(0, 0, 16, 0, Math.PI * 2); fillLine(c, '#FFD84D', '#FFFFFF', 3);
      c.fillStyle = '#7A4A1E'; c.beginPath(); c.arc(-5, -3, 2, 0, Math.PI * 2); c.arc(5, -3, 2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(0, 3, 6, 0.2, Math.PI - 0.2); c.lineWidth = 2; c.strokeStyle = '#7A4A1E'; c.stroke(); break;
    case 'crown':
      c.beginPath(); c.moveTo(-24, 14); c.lineTo(-26, -12); c.lineTo(-12, 0); c.lineTo(0, -18); c.lineTo(12, 0); c.lineTo(26, -12); c.lineTo(24, 14); c.closePath();
      fillLine(c, '#FFC93C', '#FFFFFF', 4);
      [[-26, -12], [0, -18], [26, -12]].forEach(([px, py]) => { c.beginPath(); c.arc(px, py, 4, 0, Math.PI * 2); c.fillStyle = '#FF6B9A'; c.fill(); });
      c.fillStyle = '#6FB8F2'; c.beginPath(); c.arc(0, 6, 4, 0, Math.PI * 2); c.fill(); break;
    case 'cross':
      c.beginPath(); c.rect(-5, -25, 10, 50); c.rect(-17, -13, 34, 10); c.lineWidth = 6; c.strokeStyle = '#FFFFFF'; c.lineJoin = 'round'; c.stroke();
      c.fillStyle = '#E6A93A'; c.fillRect(-5, -25, 10, 50); c.fillRect(-17, -13, 34, 10);
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-3, -23, 3, 46); break;
    case 'balloon':
      c.strokeStyle = '#9C8B7A'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(-5, 22, 2, 28); c.stroke();
      c.beginPath(); c.ellipse(0, -6, 15, 19, 0, 0, Math.PI * 2); fillLine(c, '#6FB8F2', '#FFFFFF', 4);
      c.beginPath(); c.moveTo(-4, 14); c.lineTo(4, 14); c.lineTo(0, 10); c.fillStyle = '#6FB8F2'; c.fill();
      c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.ellipse(-6, -13, 4, 6, -0.4, 0, Math.PI * 2); c.fill(); break;
    case 'ribbon':
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-14, -18, -30, -10, -24, 4); c.bezierCurveTo(-20, 14, -8, 8, 0, 0); c.closePath(); fillLine(c, '#FF7FA8', '#FFFFFF', 4);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(14, -18, 30, -10, 24, 4); c.bezierCurveTo(20, 14, 8, 8, 0, 0); c.closePath(); fillLine(c, '#FF7FA8', '#FFFFFF', 4);
      c.beginPath(); c.moveTo(-3, 2); c.lineTo(-11, 22); c.lineTo(-4, 19); c.lineTo(0, 24); c.lineTo(2, 3); fillLine(c, '#FF5C8F', '#FFFFFF', 3);
      c.beginPath(); c.arc(0, 0, 6, 0, Math.PI * 2); fillLine(c, '#FF5C8F', '#FFFFFF', 3); break;
    default: break;
  }
  c.restore();
}

// ---------- 자세 ----------
// 아바타의 기본 움직임(update) 뒤에 팔, 다리, 몸을 덮어쓴다. t: 시간 (미리 보기에서 손을 흔들 때), still: 사진 (움직이지 않는다)
function poseFn(id, still) {
  return (a, dt, t) => {
    const L = a.arms[0], Rr = a.arms[1];
    const wob = still ? 0 : Math.sin(t * 7);
    a.body.rotation.x = 0;
    a.body.position.y = still ? 0 : a.body.position.y;
    a.head.rotation.z = 0;
    a.head.rotation.x = 0;
    a.legs[0].rotation.x = a.legs[1].rotation.x = 0;
    L.rotation.set(0, 0, -0.2); Rr.rotation.set(0, 0, 0.2);
    switch (id) {
      case 'wave': Rr.rotation.set(-0.25, 0, 2.05 + 0.25 * wob); a.head.rotation.z = -0.08; break;
      case 'hurray': L.rotation.set(-0.25, 0, -2.15); Rr.rotation.set(-0.25, 0, 2.15); a.body.position.y += 0.05; break;
      case 'wide': L.rotation.set(-0.15, 0, -1.45); Rr.rotation.set(-0.15, 0, 1.45); break;
      case 'jump':
        a.body.position.y = 0.42; L.rotation.set(-0.3, 0, -2.05); Rr.rotation.set(-0.3, 0, 2.05);
        a.legs[0].rotation.x = -0.75; a.legs[1].rotation.x = 0.5; break;
      case 'wink': Rr.rotation.set(-0.45, 0, 1.95); a.head.rotation.z = 0.12; break;
      case 'wow': L.rotation.set(-0.6, 0, -1.2); Rr.rotation.set(-0.6, 0, 1.2); a.body.rotation.x = -0.06; break;
      case 'heart': Rr.rotation.set(-1.25, 0, 0.05); L.rotation.set(-1.15, 0, -0.05); a.head.rotation.z = -0.1; break;
      case 'flower': Rr.rotation.set(-1.35, 0, 0.25); a.head.rotation.z = 0.08; break;
      case 'pray': L.rotation.set(-1.0, 0, 0.42); Rr.rotation.set(-1.0, 0, -0.42); a.head.rotation.x = 0.12; break;
      case 'tongue': L.rotation.set(0, 0, -0.55); Rr.rotation.set(0, 0, 0.55); a.head.rotation.z = 0.16; break;
      case 'bow': a.body.rotation.x = 0.42; L.rotation.set(0.2, 0, -0.1); Rr.rotation.set(0.2, 0, 0.1); break;
      default: break; // 방긋: 팔을 내리고 똑바로
    }
  };
}
// 손에 드는 것 (하트 판, 꽃)
function buildProp(kind) {
  const g = new THREE.Group();
  const m = (c) => new THREE.MeshToonMaterial({ color: c });
  if (kind === 'heart') {
    const s = new THREE.Shape();
    s.moveTo(0, -0.17); s.bezierCurveTo(-0.26, 0.01, -0.16, 0.2, 0, 0.09); s.bezierCurveTo(0.16, 0.2, 0.26, 0.01, 0, -0.17);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
    const hm = new THREE.Mesh(geo, m('#FF5C8F'));
    hm.scale.setScalar(1.25);
    hm.position.set(-0.27, -0.12, 0.02); // 가슴 가운데 앞
    hm.rotation.x = Math.PI / 2 - 1.25; // 팔을 앞으로 든 만큼 되돌려 카메라 쪽을 본다
    g.add(hm);
  } else if (kind === 'flower') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), m('#4F9E45'));
    stem.position.set(0, -0.08, 0);
    g.add(stem);
    const top = new THREE.Group();
    top.position.set(0, -0.25, 0);
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), m(i % 2 ? '#FF8FB8' : '#FFB3CF'));
      const a = (i / 6) * Math.PI * 2;
      p.position.set(Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06);
      top.add(p);
    }
    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), m('#FFD84D'));
    top.add(mid);
    g.add(top);
    g.scale.setScalar(1.7);
  }
  return g;
}
// 얼굴: 자세에 따라 그 컷에서만 바꾼다 (closed: 눈을 감는다)
function paintFace(a, face) {
  const key = face ? JSON.stringify(face) : '';
  if (a._faceKey === key) return;
  a._faceKey = key;
  const d = face ? { ...a.data, ...face } : a.data;
  a.faceTex.forEach((t, i) => {
    const cv = t.image;
    drawFace(cv.getContext('2d'), d, { blink: i === 1 || !!(face && face.closed) });
    t.needsUpdate = true;
  });
}
function applyPose(a, id, still) {
  const P = POSES.find((p) => p.id === id) || POSES[0];
  if (a._poseId !== id || a._still !== still) {
    a._poseId = id;
    a._still = still;
    a.pose = poseFn(P.id, still);
    if (a.held) a.drop();
    if (P.prop) a.hold(buildProp(P.prop), 1);
  }
  paintFace(a, P.face || null);
}

// ---------- 사진 찍는 곳 (따로 그리는 작은 3D 장면) ----------
let ST = null;
function studio() {
  if (ST) return ST;
  const canvas = document.createElement('canvas');
  canvas.width = CW * 2; canvas.height = CH * 2;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(CW * 2, CH * 2, false);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#E8D9C8', 1.7));
  const key = new THREE.DirectionalLight('#FFF6EA', 1.5);
  key.position.set(1.5, 4, 6);
  scene.add(key);
  // 뒤 천: 위는 연하고 아래는 짙은 색, 작은 물방울 무늬
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 64; bgCanvas.height = 256;
  const bgTex = new THREE.CanvasTexture(bgCanvas);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshBasicMaterial({ map: bgTex }));
  back.position.set(0, 3, -1.6);
  scene.add(back);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.2);
  scene.add(floor);
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(60,40,30,.35)'); g.addColorStop(1, 'rgba(60,40,30,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const cam = new THREE.PerspectiveCamera(26, CW / CH, 0.1, 60);
  ST = { canvas, renderer, scene, cam, bgCanvas, bgTex, back, shadowTex, people: [], bg: -1 };
  return ST;
}
function setBackdrop(bg) {
  const S = studio();
  if (S.bg === bg) return;
  S.bg = bg;
  const B = BGS[bg] || BGS[0];
  const x = S.bgCanvas.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, B.a); g.addColorStop(1, B.b);
  x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  x.fillStyle = 'rgba(255,255,255,.45)';
  for (let r = 0; r < 16; r++) for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(8 + k * 16 + (r % 2) * 8, 8 + r * 16, 2.2, 0, Math.PI * 2); x.fill(); }
  S.bgTex.needsUpdate = true;
}
// 사진에 설 사람들: [{ id, avatar }]. 이미 있는 아바타는 그대로 쓴다
function setPeople(list) {
  const S = studio();
  const keep = new Map(S.people.map((p) => [p.id + '|' + p.key, p]));
  const next = list.map((p, i) => {
    const key = JSON.stringify(p.avatar || {});
    let e = keep.get(p.id + '|' + key);
    if (e) keep.delete(p.id + '|' + key);
    else {
      const av = new Avatar(normalizeAvatar(p.avatar));
      av.setUmbrella && av.setUmbrella(false);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshBasicMaterial({ map: S.shadowTex, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.01;
      av.root.add(sh);
      S.scene.add(av.root);
      e = { id: p.id, key, av };
    }
    return e;
  });
  for (const e of keep.values()) { S.scene.remove(e.av.root); e.av.dispose(); }
  S.people = next;
  const n = next.length, gap = 1.16;
  next.forEach((e, i) => {
    const x = (i - (n - 1) / 2) * gap;
    e.av.root.position.set(x, 0, 0);
    e.av.root.rotation.y = -x * 0.1;
  });
  // 모두 들어오게 카메라 거리
  const tanH = Math.tan(THREE.MathUtils.degToRad(13));
  const hw = Math.max(1.25, (n * gap) / 2 + 0.25);
  const d = Math.max(hw / (tanH * (CW / CH)), 1.22 / tanH);
  S.cam.position.set(0, 1.05, d);
  S.cam.lookAt(0, 1.02, 0);
}
// poses: 사람마다 자세 id. still이면 움직임 없이 (사진)
function poseAll(poses, still, dt = 0) {
  const S = studio();
  S.people.forEach((e, i) => {
    const a = e.av;
    applyPose(a, poses[i] || 'smile', still);
    if (still) { a.nextBlink = 99; a.blinkLeft = 0; a.hop = 0; a.jumpT = 0; }
    a.update(still ? 0 : dt, false);
    if (still && a.faceMat) a.faceMat.map = a.faceTex[0];
  });
}
function renderStudio() { const S = studio(); S.renderer.render(S.scene, S.cam); return S.canvas; }
// 한 컷: 지금 사람들과 자세로 그려 작은 캔버스에 옮긴다
function shoot(poses) {
  poseAll(poses, true);
  const src = renderStudio();
  const c = document.createElement('canvas');
  c.width = CW * 2; c.height = CH * 2;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

// 한 컷 그림 (시험과 도구용): list [{ id, avatar }], poses 자세 id들, bg 배경 번호
export function previewCut(list, poses, bg = 0) { setPeople(list); setBackdrop(bg); return shoot(poses); }

// ---------- 사진 띠 만들기 ----------
function roundRect(c, x, y, w, hh, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, hh, r) : c.rect(x, y, w, hh); }
const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const FONT_L = '"Maplestory", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
function fitText(c, text, max, size, font) {
  let s = size;
  c.font = `${s}px ${font}`;
  while (s > 11 && c.measureText(text).width > max) { s -= 1; c.font = `${s}px ${font}`; }
}
// cuts: 컷 캔버스 넷, deco: { f, cap, st }, names: 함께 찍은 아이들, at: 찍은 날
export function composeStrip(cuts, deco, names, at = new Date()) {
  const F = FRAMES[deco.f] || FRAMES[0];
  const c = document.createElement('canvas');
  const K = 2;
  c.width = SW * K; c.height = SH * K;
  const x = c.getContext('2d');
  x.scale(K, K);
  x.fillStyle = F.c;
  x.fillRect(0, 0, SW, SH);
  if (F.c === '#FFFFFF') { x.strokeStyle = '#E8E0D4'; x.lineWidth = 2; x.strokeRect(1, 1, SW - 2, SH - 2); }
  for (let i = 0; i < PB.cuts; i++) {
    const y = cutY(i);
    x.save();
    roundRect(x, MX, y, CW, CH, 6);
    x.clip();
    if (cuts[i]) x.drawImage(cuts[i], MX, y, CW, CH);
    else { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(MX, y, CW, CH); }
    x.restore();
  }
  (deco.st || []).slice(0, ST_MAX).forEach((id, i) => { const [sx, sy, r] = ST_AT[i]; drawSticker(x, id, sx, sy, 24, r); });
  const fy = cutY(PB.cuts - 1) + CH;
  x.fillStyle = F.ink;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const cap = CAPTIONS[deco.cap];
  if (cap) { fitText(x, cap, SW - 40, 24, FONT); x.fillText(cap, SW / 2, fy + 30); }
  fitText(x, (names || []).join(' · '), SW - 40, 13, FONT_L);
  x.globalAlpha = 0.85;
  x.fillText((names || []).join(' · '), SW / 2, fy + (cap ? 58 : 40));
  x.globalAlpha = 0.7;
  x.font = `12px ${FONT}`;
  const d = new Date(at);
  x.fillText(`진숲 네컷  ${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, SW / 2, fy + (cap ? 82 : 66));
  x.globalAlpha = 1;
  return c;
}

// ---------- 사진관 ----------
export function createPhoto(o) {
  // o: { v, hub, rpc, getToken, getMe, getPerson, onlineFriends, sendNet, setActivity, onSessionLost, setFruits, getFruits, features, onFramed, onPrinted }
  let S = null; // 지금 방
  let tab = 'shoot';
  let ad = null; // 다른 아이가 연 사진관 (가장 새 것)
  let joining = null;
  let adTimer = null, raf = 0, lastT = 0, countTimer = null;
  let wall = { at: 0, list: [] };
  const myId = () => (o.getMe() || {}).id;
  const meP = () => { const m = o.getMe() || {}; return { id: m.id, name: m.village_name || '나', avatar: m.avatar }; };
  const person = (id) => (id === myId() ? meP() : { id, ...(o.getPerson(id) || { name: '친구', avatar: null }) });
  const nameOf = (id) => person(id).name || '친구';
  const nowS = () => performance.now() / 1000;
  const fail = (e) => { if (e && e.code === 'SESSION') { modal.close(); o.onSessionLost(); return true; } toast(e && e.code === 'NO_FRUIT' ? `열매가 ${PB.price}개 있어야 인화할 수 있어요.` : e && e.code === 'PHOTO_DAY' ? '오늘은 사진을 많이 찍었어요. 내일 또 찍어요!' : message(e), 3000); return false; };
  const people = () => (S ? S.slots.filter(Boolean) : []);
  const isOpen = () => !!document.querySelector('#modal.photo-sheet') && modal.isOpen;

  // ----- 화면 -----
  const root = h('div', { class: 'pb' });
  function tabs() {
    const t = (id, label) => h('button', { class: 'tab' + (tab === id ? ' on' : ''), type: 'button', 'aria-pressed': String(tab === id), onclick: () => go(id) }, label);
    return h('div', { class: 'art-tabs pb-tabs' }, t('shoot', '📸 사진 찍기'), t('wall', '🖼️ 사진관 벽'), t('album', '📒 내 사진첩'));
  }
  function go(id) {
    if (S && S.phase !== 'lobby' && S.phase !== 'done' && id !== 'shoot') { toast('사진을 다 찍고 나서 볼 수 있어요.', 2200); return; }
    tab = id;
    draw();
  }
  function draw() {
    stopLoop();
    if (tab === 'wall') return drawWall();
    if (tab === 'album') return drawAlbum();
    if (!S) return drawIntro();
    if (S.phase === 'lobby') return drawLobby();
    if (S.phase === 'shoot') return drawShoot();
    if (S.phase === 'deco') return drawDeco();
    return drawDone();
  }
  function setBody(...kids) { root.replaceChildren(tabs(), ...kids); }

  function drawIntro() {
    setBody(h('div', { class: 'pb-intro' },
      h('p', { class: 'pb-lead' }, '친구들과 마을 모습으로 네 컷 사진을 찍어요. 한 컷마다 5초 동안 자세를 골라요.'),
      h('p', { class: 'pb-note' }, `네 명까지 함께 찍을 수 있어요. 인화는 방장만 열매 ${PB.price}개를 내요. 인화한 사진은 사진관 벽과 함께 찍은 친구들의 사진첩에 들어가요.`),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => enter() }, '📸 사진 찍으러 들어가기'))));
  }

  // 미리 보기 화면 (살아 움직이는 작은 3D)
  function liveView() {
    const St = studio();
    St.canvas.className = 'pb-live';
    return h('div', { class: 'pb-stage' }, St.canvas, h('div', { class: 'pb-count', hidden: true }), h('div', { class: 'pb-flash' }));
  }
  function startLoop() {
    stopLoop();
    lastT = performance.now();
    const step = (t) => {
      raf = requestAnimationFrame(step);
      if (!isOpen()) return;
      const dt = Math.min(0.05, (t - lastT) / 1000);
      lastT = t;
      if (!S) return;
      poseAll(S.slots.filter(Boolean).map((id) => S.pose.get(id) || 'smile'), false, dt);
      renderStudio();
    };
    raf = requestAnimationFrame(step);
  }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function refreshPeople() {
    if (!S) return;
    setPeople(S.slots.filter(Boolean).map((id) => ({ id, avatar: person(id).avatar })));
    setBackdrop(S.bg);
  }
  function roster() {
    return h('div', { class: 'pb-roster' }, S.slots.map((id, i) => {
      if (!id) return h('div', { class: 'pb-seat empty' }, h('span', {}, '빈 자리'));
      const cv = h('canvas', { width: 64, height: 64, class: 'pb-face', 'aria-hidden': 'true' });
      drawFaceIcon(cv, normalizeAvatar(person(id).avatar));
      return h('div', { class: 'pb-seat' + (id === myId() ? ' me' : '') }, cv, h('span', {}, nameOf(id) + (i === 0 ? ' (방장)' : '')));
    }));
  }
  function drawLobby() {
    refreshPeople();
    const host = S.host;
    const bgRow = h('div', { class: 'pb-swatches', role: 'group', 'aria-label': '배경 색' }, BGS.map((b, i) => h('button', {
      class: 'pb-sw' + (S.bg === i ? ' on' : ''), type: 'button', title: b.name, 'aria-label': `배경 ${b.name}`, 'aria-pressed': String(S.bg === i),
      style: `--c:${b.b}`, disabled: !host, onclick: () => { S.bg = i; sendRoster(); draw(); },
    })));
    setBody(h('div', { class: 'pb-main' },
      h('div', { class: 'pb-left' }, liveView(), roster()),
      h('div', { class: 'pb-right' },
        host
          ? h('div', { class: 'row' },
            h('button', { class: 'btn btn-soft', type: 'button', onclick: () => pickFriend() }, '👋 친구 부르기'),
            h('button', { class: 'btn btn-go', type: 'button', onclick: () => startShoot() }, `📸 찍기 시작 (${PB.cuts}컷)`))
          : h('p', { class: 'pb-note' }, `${josa(nameOf(S.slots[0]), '이가', '가')} '찍기 시작'을 누르면 네 번 찍어요. 그동안 자세를 미리 골라 봐도 돼요.`),
        h('div', { class: 'pb-opts' }, h('b', {}, '배경'), bgRow),
        h('div', { class: 'pb-opts' }, h('b', {}, '내 자세'), posePad()),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { leave(); draw(); } }, '사진관 나가기')))));
    startLoop();
  }
  function posePad() {
    const mine = S.pose.get(myId()) || 'smile';
    return h('div', { class: 'pb-poses', role: 'group', 'aria-label': '자세 고르기' }, POSES.map((p) => h('button', {
      class: 'pb-pose' + (mine === p.id ? ' on' : ''), type: 'button', 'aria-pressed': String(mine === p.id),
      onclick: (e) => { setMyPose(p.id); for (const b of e.currentTarget.parentNode.children) { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-pressed', String(b === e.currentTarget)); } },
    }, h('span', { class: 'pb-pi' }, p.icon), h('span', {}, p.name))));
  }
  function setMyPose(id) {
    if (!S) return;
    S.pose.set(myId(), id);
    sfx.tap();
    if (S.room) S.room.send('P', { p: POSES.findIndex((x) => x.id === id) });
  }
  function drawShoot() {
    refreshPeople();
    const dots = h('div', { class: 'pb-dots' }, Array.from({ length: PB.cuts }, (_, i) => h('span', { class: i < S.cuts.length ? 'done' : i === S.cut ? 'now' : '' })));
    setBody(h('div', { class: 'pb-main' },
      h('div', { class: 'pb-left' }, liveView(), dots),
      h('div', { class: 'pb-right' }, h('p', { class: 'pb-lead' }, `${S.cut + 1}번째 컷! 숫자가 0이 되기 전에 자세를 골라요.`), posePad())));
    startLoop();
    showCount();
  }
  function showCount() {
    const el = root.querySelector('.pb-count');
    if (!el || !S || S.phase !== 'shoot' || !S.countEnd) return;
    const left = Math.ceil(S.countEnd - nowS());
    el.hidden = left <= 0;
    el.textContent = String(Math.max(1, left));
  }
  function flash() {
    const f = root.querySelector('.pb-flash');
    if (f) { f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
    sfx.shutter ? sfx.shutter() : sfx.pop();
  }
  function stripNow() {
    const names = people().map(nameOf);
    return composeStrip(S.imgs, S.deco, names, S.at || new Date());
  }
  function drawDeco() {
    stopLoop();
    const host = S.host;
    const strip = stripNow();
    strip.className = 'pb-strip';
    const frameRow = h('div', { class: 'pb-swatches' }, FRAMES.map((f, i) => h('button', {
      class: 'pb-sw' + (S.deco.f === i ? ' on' : ''), type: 'button', title: f.name, 'aria-label': `테두리 ${f.name}`, 'aria-pressed': String(S.deco.f === i),
      style: `--c:${f.c}`, disabled: !host, onclick: () => { S.deco.f = i; sendDeco(); draw(); },
    })));
    const capRow = h('div', { class: 'pb-caps' }, [h('button', { class: 'pb-cap' + (S.deco.cap < 0 ? ' on' : ''), type: 'button', disabled: !host, onclick: () => { S.deco.cap = -1; sendDeco(); draw(); } }, '글 없이'),
      ...CAPTIONS.map((t, i) => h('button', { class: 'pb-cap' + (S.deco.cap === i ? ' on' : ''), type: 'button', disabled: !host, onclick: () => { S.deco.cap = i; sendDeco(); draw(); } }, t))]);
    const stRow = h('div', { class: 'pb-stickers' }, STICKERS.map((s) => {
      const cv = h('canvas', { width: 64, height: 64, 'aria-hidden': 'true' });
      drawSticker(cv.getContext('2d'), s.id, 32, 32, 22);
      const on = S.deco.st.includes(s.id);
      return h('button', { class: 'pb-st' + (on ? ' on' : ''), type: 'button', title: s.name, 'aria-label': `스티커 ${s.name}`, 'aria-pressed': String(on), disabled: !host, onclick: () => {
        const k = S.deco.st.indexOf(s.id);
        if (k >= 0) S.deco.st.splice(k, 1);
        else if (S.deco.st.length >= ST_MAX) { toast(`스티커는 ${ST_MAX}개까지 붙여요. 붙인 것을 한 번 더 누르면 떼요.`, 2600); return; }
        else S.deco.st.push(s.id);
        sendDeco(); draw();
      } }, cv);
    }));
    const fruits = o.getFruits ? o.getFruits() : null;
    setBody(h('div', { class: 'pb-deco' },
      h('div', { class: 'pb-strip-wrap' }, strip),
      h('div', { class: 'pb-deco-side' },
        host ? h('p', { class: 'pb-lead' }, '사진을 꾸며요!') : h('p', { class: 'pb-lead' }, `${josa(nameOf(S.slots[0]), '이가', '가')} 사진을 꾸미고 있어요.`),
        h('div', { class: 'pb-opts' }, h('b', {}, '테두리'), frameRow),
        h('div', { class: 'pb-opts' }, h('b', {}, '글'), capRow),
        h('div', { class: 'pb-opts' }, h('b', {}, `스티커 (${S.deco.st.length}/${ST_MAX})`), stRow),
        host
          ? h('div', { class: 'row' },
            h('button', { class: 'btn btn-soft', type: 'button', onclick: () => backToLobby(true) }, '다시 찍기'),
            h('button', { class: 'btn btn-go', type: 'button', disabled: !!S.printing, onclick: () => print() }, `🖨️ 인화하기 (열매 ${PB.price}개)`))
          : h('p', { class: 'pb-note' }, '방장이 인화하면 내 사진첩에도 들어와요.'),
        host && Number.isFinite(fruits) ? h('p', { class: 'pb-note' }, `지금 열매 ${fruits}개`) : null)));
  }
  function drawDone() {
    stopLoop();
    const strip = stripNow();
    strip.className = 'pb-strip';
    const hang = h('button', { class: 'btn btn-sun', type: 'button', onclick: async () => {
      hang.disabled = true;
      try { await o.rpc('kids_photo_frame_set', { p_token: o.getToken(), p_id: S.photoId }); } catch (e) { hang.disabled = false; fail(e); return; }
      sfx.ding();
      toast('우리 집 내 방 액자에 걸었어요!', 2600);
      if (o.onFramed) o.onFramed();
    } }, '🖼️ 우리 집 액자에 걸기');
    setBody(h('div', { class: 'pb-deco' },
      h('div', { class: 'pb-strip-wrap' }, strip),
      h('div', { class: 'pb-deco-side' },
        h('p', { class: 'pb-lead' }, '인화했어요! 사진관 벽과 내 사진첩에 걸렸어요.'),
        S.photoId ? hang : null,
        S.host
          ? h('div', { class: 'row' }, h('button', { class: 'btn btn-go', type: 'button', onclick: () => backToLobby(true) }, '📸 또 찍기'))
          : h('p', { class: 'pb-note' }, '방장이 또 찍기를 누르면 다시 찍어요.'),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { leave(); draw(); } }, '사진관 나가기')))));
  }

  // ----- 사진관 벽과 사진첩 -----
  async function loadWall(force = false) {
    if (!o.getToken()) return wall.list;
    if (!force && Date.now() - wall.at < 60000) return wall.list;
    try { wall = { at: Date.now(), list: await o.rpc('kids_photo_wall', { p_token: o.getToken() }) || [] }; } catch (e) { if (e && e.code === 'SESSION') o.onSessionLost(); }
    if (o.onWall) o.onWall(wall.list);
    return wall.list;
  }
  const dateOf = (at) => { const d = new Date(at); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  async function bigPhoto(it) {
    try { const r = await o.rpc('kids_photo_get', { p_token: o.getToken(), p_id: it.id }); showImage(jpegUrl(r.image), `${it.names.join(' · ')} · ${dateOf(it.at)}`); } catch (e) { fail(e); }
  }
  function photoCard(it, extra = null) {
    return h('div', { class: 'pb-card' + (it.hidden ? ' off' : '') },
      h('button', { class: 'pb-thumb', type: 'button', 'aria-label': '크게 보기', onclick: () => bigPhoto(it) }, h('img', { src: jpegUrl(it.thumb), alt: `${it.names.join(', ')}의 네컷 사진` })),
      h('p', {}, it.names.join(' · ')), h('p', { class: 'pb-date' }, dateOf(it.at)), extra);
  }
  async function drawWall() {
    setBody(h('p', { class: 'pb-note' }, '불러오는 중…'));
    const list = await loadWall(true);
    if (tab !== 'wall') return;
    setBody(h('p', { class: 'pb-note' }, '마을 친구들이 찍은 최근 네컷 사진이에요. 누르면 크게 봐요.'),
      list.length ? h('div', { class: 'pb-grid' }, list.map((it) => photoCard(it))) : h('p', { class: 'fb-empty' }, '아직 걸린 사진이 없어요. 첫 사진을 찍어 봐요!'));
  }
  async function drawAlbum() {
    setBody(h('p', { class: 'pb-note' }, '불러오는 중…'));
    let r;
    try { r = await o.rpc('kids_photo_album', { p_token: o.getToken() }); } catch (e) { fail(e); return; }
    if (tab !== 'album') return;
    const list = r.list || [];
    const card = (it) => {
      const on = r.frame === it.id;
      const b = it.hidden ? h('p', { class: 'pb-date' }, '선생님이 벽에서 내린 사진이에요')
        : h('button', { class: 'btn btn-soft btn-small', type: 'button', disabled: on, onclick: async () => {
          try { await o.rpc('kids_photo_frame_set', { p_token: o.getToken(), p_id: it.id }); } catch (e) { fail(e); return; }
          sfx.ding(); toast('우리 집 내 방 액자에 걸었어요!', 2400);
          if (o.onFramed) o.onFramed();
          drawAlbum();
        } }, on ? '🖼️ 액자에 걸려 있어요' : '🖼️ 액자에 걸기');
      return photoCard(it, b);
    };
    setBody(h('p', { class: 'pb-note' }, '내가 함께 찍힌 사진이에요. 하나를 골라 우리 집 내 방 액자에 걸 수 있어요.'),
      r.frame ? h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: async () => {
        try { await o.rpc('kids_photo_frame_set', { p_token: o.getToken(), p_id: null }); } catch (e) { fail(e); return; }
        toast('액자에서 사진을 내렸어요.', 2200); if (o.onFramed) o.onFramed(); drawAlbum();
      } }, '액자 비우기')) : null,
      list.length ? h('div', { class: 'pb-grid' }, list.map(card)) : h('p', { class: 'fb-empty' }, '아직 찍은 사진이 없어요.'));
  }

  // ----- 방 -----
  const freshAd = () => (ad && nowS() - ad.at < 40 && o.getPerson(ad.host) && ad.s !== 2 ? ad : null);
  function newRoom(room, host, slots) {
    S = { room, host, slots, phase: 'lobby', bg: 0, pose: new Map(), cut: 0, cuts: [], imgs: [], deco: { f: 0, cap: 0, st: [] }, photoId: null, at: null };
    if (room) {
      room.on('msg', (m, from) => onRoomMsg(m, from));
      room.on('left', (id) => onLeft(id));
    }
    if (o.setActivity) o.setActivity('photo');
  }
  function open() {
    tab = 'shoot';
    if (!isOpen()) modal.open('📸 진숲 네컷 사진관', root, { cls: 'photo-sheet', onClose: () => closeAll() });
    if (o.v) o.v.setPaused(true);
    if (!S) { const a = freshAd(); if (a && a.host !== myId()) { requestJoin(a); drawIntro(); return; } }
    if (!S) enter(true);
    else draw();
  }
  function enter(quiet = false) {
    if (S) { draw(); return; }
    const a = freshAd();
    if (!quiet && a && a.host !== myId()) { requestJoin(a); return; }
    const room = o.hub ? o.hub.openRoom('photo', null) : null;
    newRoom(room, true, [myId(), '', '', '']);
    S.pose.set(myId(), 'smile');
    advertise();
    clearInterval(adTimer);
    adTimer = setInterval(() => advertise(), 4000);
    draw();
  }
  // 친구가 부른 방에 들어간다 (초대 카드에서 '좋아!')
  function join(session) {
    if (S) leave(true);
    newRoom(session, false, [session.hostId, myId(), '', '']);
    S.pose.set(myId(), 'smile');
    joinedRpc(session.gid);
    tab = 'shoot';
    modal.open('📸 진숲 네컷 사진관', root, { cls: 'photo-sheet', onClose: () => closeAll() });
    if (o.v) o.v.setPaused(true);
    draw();
  }
  function joinedRpc(gid) {
    o.rpc('kids_photo_join', { p_token: o.getToken(), p_gid: gid }).catch((e) => { if (e && e.code === 'SESSION') o.onSessionLost(); });
  }
  function requestJoin(a) {
    if (joining || !o.sendNet) return;
    joining = { g: a.g, host: a.host, timer: setTimeout(() => { if (joining && joining.g === a.g) { joining = null; toast('방장이 대답이 없어요. 혼자 찍거나 조금 뒤에 다시 들어와요.', 2800); } }, 9000) };
    o.sendNet('pbj', { to: a.host, g: a.g });
    toast(`${josa(nameOf(a.host), '이가', '가')} 사진관에 있어요. 함께 찍어도 되는지 물어보는 중이에요…`, 2600);
  }
  function onJoinAsk(from, g) {
    const reply = (ok, b = 0) => o.sendNet && o.sendNet('pbjr', { to: from, g, ok, b });
    if (!S || !S.host || !S.room || S.room.gid !== g) { reply(false, 2); return; }
    if (S.slots.includes(from)) { reply(true); return; }
    if (S.phase !== 'lobby' && S.phase !== 'done') { reply(false, 3); return; }
    const i = S.slots.indexOf('');
    if (i < 0) { reply(false, 1); return; }
    S.slots[i] = from;
    S.room.members.add(from);
    reply(true);
    sfx.ding();
    toast(`${josa(nameOf(from), '이가', '가')} 사진관에 들어왔어요!`, 2400);
    if (S.phase === 'done') backToLobby(true); else sendRoster();
  }
  function onJoinReply(from, p) {
    if (!joining || joining.g !== p.g || joining.host !== from) return;
    clearTimeout(joining.timer);
    joining = null;
    if (!p.ok) {
      if (p.b === 2) ad = null;
      toast(p.b === 1 ? `사진관이 꽉 찼어요 (${PB.max}명까지). 혼자 찍어도 돼요.` : p.b === 3 ? '지금 찍는 중이에요. 다 찍고 나면 다시 들어와요.' : '그 사진관 방은 벌써 닫혔어요.', 2800);
      if (isOpen() && !S) enter(true);
      return;
    }
    if (S || !o.hub) return;
    const room = o.hub.joinRoom(p.g, 'photo', from);
    newRoom(room, false, [from, myId(), '', '']);
    S.pose.set(myId(), 'smile');
    joinedRpc(p.g);
    if (!isOpen()) { modal.open('📸 진숲 네컷 사진관', root, { cls: 'photo-sheet', onClose: () => closeAll() }); if (o.v) o.v.setPaused(true); }
    tab = 'shoot';
    draw();
  }
  function pickFriend() {
    if (!S || !S.host) return;
    const inRoom = new Set(people());
    const list = (o.onlineFriends ? o.onlineFriends() : []).filter((f) => f && !inRoom.has(f.id));
    const back = () => draw();
    setBody(h('div', { class: 'talk' }, h('p', {}, `누구를 부를까요? (${PB.max}명까지)`),
      friendPicker(list, (f) => { back(); invite(f); }, '지금 마을에 있는 친구가 없어요. 친구가 들어오면 여기에 보여요.'),
      h('div', { class: 'row' }, h('button', { class: 'btn btn-plain', type: 'button', onclick: back }, '돌아가기'))));
    stopLoop();
  }
  async function invite(f) {
    if (!S || !S.host || !S.room) return;
    if (!S.slots.includes('')) { toast(`${PB.max}명까지 함께 찍어요.`, 2400); return; }
    toast(`${josa(f.name, '을', '를')} 부르는 중이에요…`, 2000);
    const r = await S.room.invite(f.id);
    if (!S || !S.host) return;
    if (r.ok) {
      if (!S.slots.includes(f.id)) { const i = S.slots.indexOf(''); if (i >= 0) S.slots[i] = f.id; }
      if (r.bot) S.pose.set(f.id, 'wave');
      sfx.ding();
      toast(`${josa(f.name, '이가', '가')} 왔어요!`, 2000);
      sendRoster();
    } else {
      const why = { busy: `${josa(f.name, '은', '는')} 지금 다른 놀이를 하고 있어요.`, no: `${josa(f.name, '이', '가')} 다음에 하재요.`, timeout: `${josa(f.name, '이', '가')} 대답이 없어요.`, off: '지금은 친구와 연결되지 않아요.' }[r.reason];
      if (why) toast(why, 2600);
    }
  }
  function sendRoster() {
    if (!S || !S.host) return;
    if (S.room) S.room.send('L', { sl: S.slots, bg: S.bg });
    advertise();
    if (S.phase === 'lobby' && isOpen() && tab === 'shoot') draw();
  }
  function advertise() {
    if (!S || !S.host || !S.room || !o.sendNet) return;
    o.sendNet('pbo', { g: S.room.gid, n: people().length, m: PB.max, s: S.phase === 'lobby' || S.phase === 'done' ? 0 : 1 });
  }
  const isBot = (id) => !!(S && S.room && S.room.bots && S.room.bots.has(id));

  // 찍기: 방장이 컷마다 세기를 시작하고, 0이 되면 모두의 자세를 모아 알린다
  function startShoot() {
    if (!S || !S.host || S.phase !== 'lobby') return;
    S.phase = 'shoot';
    S.cut = 0; S.cuts = []; S.imgs = []; S.deco = { f: 0, cap: 0, st: [] }; S.photoId = null; S.at = new Date();
    advertise();
    beginCut(0);
  }
  function beginCut(i) {
    S.cut = i;
    S.countEnd = nowS() + PB.count;
    if (S.host) {
      for (const id of people()) if (isBot(id)) S.pose.set(id, POSES[1 + Math.floor(Math.random() * (POSES.length - 1))].id);
      if (S.room) S.room.send('K', { i, bg: S.bg, sl: S.slots });
    }
    if (isOpen() && tab !== 'shoot') tab = 'shoot';
    draw();
    clearInterval(countTimer);
    countTimer = setInterval(() => {
      if (!S || S.phase !== 'shoot') { clearInterval(countTimer); return; }
      showCount();
      const left = S.countEnd - nowS();
      if (left > 0.6 && left < 3.05 && Math.abs(left - Math.round(left)) < 0.06) sfx.tick();
      if (left <= 0) {
        clearInterval(countTimer);
        flash();
        if (S.host) takeCut(i, people().map((id) => S.pose.get(id) || 'smile'));
      }
    }, 100);
  }
  function takeCut(i, ps) {
    if (!S || S.cuts[i]) return;
    S.cuts[i] = ps;
    S.imgs[i] = shoot(ps);
    if (S.host && S.room) S.room.send('C', { i, ps: ps.map((id) => POSES.findIndex((p) => p.id === id)) });
    if (i + 1 < PB.cuts) {
      if (S.host) setTimeout(() => { if (S && S.phase === 'shoot') beginCut(i + 1); }, 1400);
    } else setTimeout(() => { if (S && S.phase === 'shoot') { S.phase = 'deco'; advertise(); if (isOpen()) { tab = 'shoot'; draw(); } } }, 900);
  }
  function sendDeco() { if (S && S.host && S.room) S.room.send('D', { f: S.deco.f, cap: S.deco.cap, st: S.deco.st.map((id) => STICKERS.findIndex((x) => x.id === id)) }); }
  function backToLobby(send) {
    if (!S) return;
    S.phase = 'lobby'; S.cuts = []; S.imgs = []; S.photoId = null;
    if (send && S.host && S.room) { S.room.send('B', {}); sendRoster(); }
    if (isOpen()) { tab = 'shoot'; draw(); }
  }
  async function print() {
    if (!S || !S.host || S.printing || S.imgs.length < PB.cuts) return;
    S.printing = true;
    draw();
    const strip = stripNow();
    let big, small;
    try {
      big = toJpeg(strip, { maxSide: 1100, quality: 0.86, maxBytes: 150000 });
      small = toJpeg(strip, { maxSide: 368, quality: 0.8, maxBytes: 28000 });
    } catch (e) { S.printing = false; toast('사진을 만들지 못했어요. 다시 눌러 봐요.', 2600); draw(); return; }
    const data = { v: 1, bg: S.bg, f: S.deco.f, cap: S.deco.cap, st: S.deco.st, c: S.cuts };
    let r;
    try {
      r = await o.rpc('kids_photo_take', { p_token: o.getToken(), p_gid: S.room ? S.room.gid : '', p_people: people(), p_data: data, p_image: big.b64, p_thumb: small.b64 });
    } catch (e) { if (S) { S.printing = false; draw(); } fail(e); return; }
    if (!S) return;
    S.printing = false;
    S.photoId = r.id;
    S.phase = 'done';
    if (Number.isFinite(r.fruits) && o.setFruits) o.setFruits(r.fruits);
    if (S.room) S.room.send('F', { id: r.id });
    advertise();
    confetti();
    wall.at = 0;
    loadWall(true);
    if (o.onPrinted) o.onPrinted();
    draw();
  }

  function onRoomMsg(m, from) {
    if (!S) return;
    const hostId = S.slots[0];
    if (m.t === 'P') { // 친구의 자세
      const p = POSES[m.p];
      if (p && S.slots.includes(from)) S.pose.set(from, p.id);
      return;
    }
    if (from !== hostId) return; // 아래는 방장만 보낸다
    if (m.t === 'L' || m.t === 'K') {
      if (Array.isArray(m.sl)) {
        const sl = m.sl.slice(0, PB.max).map((x) => (typeof x === 'string' ? x : ''));
        if (!sl.includes(myId())) { toast('사진관 방에서 나왔어요.', 2200); leave(true); if (isOpen()) draw(); return; }
        S.slots = sl;
        if (S.room && S.room.setMembers) S.room.setMembers(sl.filter(Boolean));
      }
      if (Number.isInteger(m.bg) && BGS[m.bg]) S.bg = m.bg;
      if (m.t === 'K' && Number.isInteger(m.i)) {
        if (m.i === 0) { S.cuts = []; S.imgs = []; S.deco = { f: 0, cap: 0, st: [] }; S.photoId = null; S.at = new Date(); }
        S.phase = 'shoot';
        beginCut(m.i);
        return;
      }
      if (S.phase === 'lobby' && isOpen() && tab === 'shoot') draw();
      return;
    }
    if (m.t === 'C' && Number.isInteger(m.i) && Array.isArray(m.ps)) {
      const ids = people();
      takeCut(m.i, ids.map((_, k) => (POSES[m.ps[k]] || POSES[0]).id));
      return;
    }
    if (m.t === 'D') {
      if (Number.isInteger(m.f) && FRAMES[m.f]) S.deco.f = m.f;
      if (Number.isInteger(m.cap) && m.cap >= -1 && m.cap < CAPTIONS.length) S.deco.cap = m.cap;
      if (Array.isArray(m.st)) S.deco.st = m.st.map((k) => (STICKERS[k] || {}).id).filter(Boolean).slice(0, ST_MAX);
      if (S.phase === 'deco' && isOpen() && tab === 'shoot') draw();
      return;
    }
    if (m.t === 'F' && typeof m.id === 'string') {
      S.photoId = m.id; S.phase = 'done';
      if (isOpen()) { sfx.success(); tab = 'shoot'; draw(); }
      wall.at = 0;
      return;
    }
    if (m.t === 'B') { backToLobby(false); }
  }
  function onLeft(id) {
    if (!S) return;
    if (!S.host && id === S.slots[0]) {
      toast('방장이 사진관을 나갔어요.', 2400);
      leave(true);
      if (isOpen()) draw();
      return;
    }
    const i = S.slots.indexOf(id);
    if (i > 0 && S.host) {
      S.slots.splice(i, 1); S.slots.push('');
      S.pose.delete(id);
      toast(`${josa(nameOf(id), '이가', '가')} 사진관에서 나갔어요.`, 2000);
      if (S.phase === 'shoot' || S.phase === 'deco') { toast('함께 찍던 친구가 나가서 처음부터 다시 찍어요.', 2600); backToLobby(true); }
      else sendRoster();
    }
  }
  function leave(quiet = false) {
    clearInterval(adTimer); adTimer = null;
    clearInterval(countTimer);
    stopLoop();
    if (!S) return;
    if (S.host && o.sendNet && S.room) o.sendNet('pbo', { g: S.room.gid, n: 0, m: PB.max, s: 2 });
    if (S.room) S.room.close();
    S = null;
    if (o.setActivity) o.setActivity('');
    if (!quiet) sfx.close();
  }
  function closeAll() {
    leave(true);
    stopLoop();
    if (o.v) o.v.setPaused(false);
  }

  // 마을 채널: 열린 사진관 알림과 들어가기
  function onNet(type, from, p) {
    if (type === 'pbo') {
      if (p.s === 2) { if (ad && ad.g === p.g) ad = null; return; }
      ad = { ...p, host: from, at: nowS() };
      return;
    }
    if (type === 'pbj') { onJoinAsk(from, p.g); return; }
    if (type === 'pbjr') onJoinReply(from, p);
  }
  function peerLeft(id) {
    if (ad && ad.host === id) ad = null;
  }

  return {
    open, join, onNet, peerLeft, loadWall,
    get active() { return !!S; },
    get wallList() { return wall.list; },
  };
}
