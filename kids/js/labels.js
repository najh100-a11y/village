// 진숲 어린이 마을 — 특수 건물 큰 이름표 (2026-12-09)
// 목사님 요청: "특수 건물들에 표지판이 더 크고 잘 보이면 좋겠어. 처음 게임을 해도 직관적으로 알도록"
// 건물 문 앞 위쪽에 아이콘과 이름이 적힌 큰 이름표를 띄운다. 이름표는 늘 화면을 보고, 가까운 것만 또렷하고 멀어지면 흐려진다.
// 색: 초록은 말씀과 마을 살림, 주황은 놀이, 파랑은 일터와 회사.
import { TD_ON } from './tddate.js';
import * as THREE from './three.module.min.js';

const FONT = '"Maplestory Bold", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const G = '#3E8F4A', O = '#E0702F', B = '#2F6FB8';
// 문 id: [아이콘, 이름, 색]
const LABELS = {
  memory: ['📖', '암송의 집', G], library: TD_ON ? ['💡', '통독 등대', G] : ['✍️', '필사 도서관', G], qt: ['🌿', '묵상의 숲', G], home: ['🏠', '내 집', G],
  shop: ['🛒', '열매 상점', G], bank: ['🏦', '열매 은행', G], econ_board: ['📊', '마을 물가판', G], bakery: ['🥖', '진숲 빵집', G],
  fish: ['🎣', '연못 낚시터', O], omok: ['⚫', '오목 놀이터', O], cook: ['🍳', '숲속 부엌', O], art: ['🎨', '그림 공방', O],
  dungeon: ['🕯️', '새벽 동굴', O], carousel: ['🎠', '놀이동산', O], race: ['🏁', '레이싱 경기장', O], sea: ['🎣', '바다 낚시 나루터', O],
  ark: ['🚢', '노아의 방주', O], turtle_beach: ['🐢', '바다거북 나루', O], getbol: ['🦀', '진숲 갯벌', O], cafe: ['☕', '진숲 쉼터', G], sing: ['🎤', '진숲 노래방', O], photo: ['📸', '진숲 네컷 사진관', O], swimbeach: ['🏖️', '진숲 해수욕장', O], ladder: ['🪜', '야곱의 사닥다리', G],
  harbor: ['⚓', '무역 항구', B], co_wood: ['🪚', '진숲 목공소', B], co_power: ['⚡', '진숲 전력', B], co_car: ['🚗', '진숲 자동차 공장', B],
  co_build: ['🏗️', '진숲 건설', B], co_ship: ['🛠️', '진숲 조선소', B], mill: ['🌾', '진숲 방앗간', B], field_office: ['🌱', '들판 관리소', B],
  field_tools: ['🧰', '농기구 가게', B], air_tower: ['🛩️', '진숲 비행장', B],
  school: ['🏫', '진숲 직업학교', G], craft: ['🧰', '작업실', G], co_oil: ['🛢️', '진숲 정유', B], gas: ['⛽', '진숲 주유소', B], mk_office: ['🏪', '장터 사무소', G], mk_ware: ['📦', '도매상', B],
};
// 여러 문을 한 이름표로: 문 id 앞부분이 같은 것들의 가운데
const GROUPS = [
  { pre: 'bg_', icon: '🎲', text: '보드게임 공원', col: O },
  { pre: 'nbm_', icon: '🏘️', text: '이웃 마을', col: G },
  { pre: 'gym_', icon: '🏋️', text: '진숲 체육관', col: O, y: 6.4 },
];
const NEAR = 21, FAR = 31; // 2026-12-24 땅이 둥글게 넘어가면서 줄였다 (예전 40, 58). 지평선 너머 이름표가 땅에 겹쳐 뜨지 않게
// 예전 설명: 이 거리까지 또렷하게, 그 너머로 흐려지다가 사라진다

function makeTex(icon, text, col) {
  const H = 112, pad = 34;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `62px ${FONT}`;
  const w = Math.ceil(ctx.measureText(`${icon} ${text}`).width) + pad * 2;
  c.width = w; c.height = H + 22;
  const x = c.getContext('2d');
  const r = 44;
  x.beginPath(); x.moveTo(r + 6, 6); x.arcTo(w - 6, 6, w - 6, H, r); x.arcTo(w - 6, H, 6, H, r); x.arcTo(6, H, 6, 6, r); x.arcTo(6, 6, w - 6, 6, r); x.closePath();
  x.fillStyle = '#FFFDF7'; x.fill();
  x.lineWidth = 10; x.strokeStyle = col; x.stroke();
  x.fillStyle = col; x.beginPath(); x.moveTo(w / 2 - 18, H - 2); x.lineTo(w / 2 + 18, H - 2); x.lineTo(w / 2, H + 18); x.fill();
  x.font = `62px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#4E3626';
  x.fillText(`${icon} ${text}`, w / 2, H / 2 + 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { t, aspect: c.width / c.height };
}

// 이름표 자리: 문 앞, 건물 높이의 3/5쯤. 지붕 위에 두면 화면 위로 잘 나가서 문 앞 간판처럼 단다.
// 벽이나 나무에 가리지 않게 늘 맨 앞에 그린다(depthTest 끔). 멀리 있는 것은 거리로 흐리게 한다
function spotOf(d) {
  const p = { x: d.pos.x, y: d.pos.y > 1 ? d.pos.y + 6.3 : 3.6, z: d.pos.z }; // 언덕 위 사닥다리는 알림 단추에 가리지 않게 더 높이
  if (!d.group) return p;
  const b = new THREE.Box3().setFromObject(d.group);
  if (b.isEmpty()) return p;
  if (d.pos.y > 1) return p; // 언덕 위
  p.y = Math.min(Math.max(b.max.y * 0.6, 2.9), 4.6); // 너무 높으면 화면 위로 나가서 문 위쯤에 둔다
  return p;
}

export function buildLabels(v) {
  const list = [];
  const add = (icon, text, col, p) => {
    const { t, aspect } = makeTex(icon, text, col);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, depthTest: false, transparent: true }));
    const hgt = 1.3;
    s.scale.set(hgt * aspect, hgt, 1);
    s.position.set(p.x, p.y, p.z);
    s.renderOrder = 6;
    s.userData.noPick = true;
    v.overScene.add(s); // 먼 곳을 흐리게 한 뒤에 따로 그려 글씨가 늘 또렷하다 (js/focus.js, 2026-12-24)
    list.push({ s, icon, text, col, x: p.x, z: p.z });
  };
  function build() {
    for (const L of list) { L.s.material.map.dispose(); L.s.material.dispose(); v.overScene.remove(L.s); }
    list.length = 0;
    for (const d of v.doors) {
      const L = LABELS[d.id];
      if (L && !d.sub) add(L[0], L[1], L[2], spotOf(d)); // sub: 같은 곳으로 들어가는 옆문
    }
    for (const g of GROUPS) {
      const ds = v.doors.filter((d) => d.id.startsWith(g.pre));
      if (!ds.length) continue;
      const x = ds.reduce((a, d) => a + d.pos.x, 0) / ds.length, z = ds.reduce((a, d) => a + d.pos.z, 0) / ds.length;
      add(g.icon, g.text, g.col, { x, y: g.y || 4.2, z });
    }
  }
  let count = -1;
  const sync = () => { if (v.doors.length !== count) { count = v.doors.length; build(); } }; // 문이 늘면(이웃 마을, 내 집) 다시 만든다
  sync();
  // 글꼴이 늦게 들어오면 한 번 더 그린다
  try { if (document.fonts && document.fonts.load) document.fonts.load(`62px ${FONT}`).then(() => build()).catch(() => {}); } catch (e) { /* 그대로 */ }

  let acc = 0, tick = 0;
  return {
    rebuild: build,
    update(dt) {
      acc += dt;
      if (acc < 0.1) return; // 열 번에 한 번만 셈한다
      acc = 0;
      if ((tick = (tick + 1) % 20) === 0) sync();
      const pp = v.player ? v.player.root.position : null, cp = v.camPos || null;
      const show = v.mode === 'play' && !v.atHome;
      for (const L of list) {
        let op = 0;
        if (show && pp) {
          const dd = Math.hypot(L.x - pp.x, L.z - pp.z);
          op = dd <= NEAR ? 1 : Math.max(0, 1 - (dd - NEAR) / (FAR - NEAR));
          // 카메라 바로 앞에 있는 이름표는 화면을 크게 가리므로 흐리게 한다
          if (cp) { const dc = Math.hypot(L.x - cp.x, L.s.position.y - cp.y, L.z - cp.z); if (dc < 14) op *= Math.max(0, (dc - 8) / 6); }
        }
        L.s.visible = op > 0.02;
        L.s.material.opacity = op;
      }
    },
  };
}
