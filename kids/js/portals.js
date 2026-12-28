// 진숲 어린이 마을 — 구역 문 (2026-12-24, 목사님 말씀: 땅이 넓어 돌아다니기 어려우니 게임처럼 화면이 바뀌며 옮겨 가게)
// 큰길마다 문이 둘 있다. 시내 쪽 문(둘레 길 바로 바깥)을 나서면 화면이 덮였다 걷히며 구역 안에 서고,
// 구역 쪽 문을 나서면 시내 둘레 길 안쪽에 선다. 큰길을 걷는 시간(가까운 구역 3초, 먼 구역 14초쯤)이 줄어든다.
// 문은 화살표로 걷거나 땅을 눌러 걸을 때만 열린다. 지도나 목록에서 고른 곳은 멀면(FAR) 바로 그 앞으로 옮겨 가고, 가까우면 문을 그냥 지나 걸어간다.
// 화면을 덮는 장막은 js/app.js(warpCurtain), 옮기는 일은 js/world.js(startWarp)가 한다.
import * as THREE from './three.module.min.js';
import { toon } from './avatar.js';
import { DISTRICTS, OUT_ISLES, zoneById, RING_ROAD, RACE_ISLE, RB_U } from './isles.js';
import { mergeStatic } from './merge.js';

export const FAR = 26; // 고른 곳이 이보다 멀면 걷지 않고 화면을 바꿔 옮겨 간다 (걸어서 5초쯤)
export const ZONES = {
  main: { name: '시내', icon: '🏡', col: '#8CCB7A' },
  park: { name: '놀이동산', icon: '🎡', col: '#F6B9CF' },
  pool: { name: '바닷가 마을', icon: '🏖️', col: '#7FD3EF' },
  nbr: { name: '이웃 마을', icon: '🏘️', col: '#F7D58A' },
  board: { name: '보드게임 공원', icon: '🎲', col: '#C9B6F2' },
  hide: { name: '숨바꼭질 숲', icon: '🌳', col: '#7CC46F' },
  race: { name: '레이싱 경기장', icon: '🏁', col: '#F0A46C' },
  field: { name: '마을 들판', icon: '🌾', col: '#E2B64A' },
  air: { name: '진숲 비행장', icon: '✈️', col: '#8FB8F0' },
  hill: { name: '진숲 언덕', icon: '⛰️', col: '#8CCB7A' },
  market: { name: '진숲 장터', icon: '🏪', col: '#F28BA8' }, // 문으로만 가는 섬 둘 (2026-12-25)
  oil: { name: '진숲 정유소', icon: '🛢️', col: '#F0A23C' },
  surf: { name: '진숲 서핑 해변', icon: '🏄', col: '#5BC4E8' }, // 2026-12-27
  snow: { name: '진숲 스키장', icon: '⛷️', col: '#8FC4F0' }, // 2026-12-28
};
// 문을 열고 들어가는 집 (구역은 아니지만 화면이 바뀌는 모습은 같다)
export const PLACES = {
  home: { name: '내 집', icon: '🏠', col: '#F7D58A' },
  visit: { name: '친구 집', icon: '🏡', col: '#F6B9CF' },
  out: { name: '마을', icon: '🌳', col: '#8CCB7A' },
};
const T_AT = RING_ROAD.r + RING_ROAD.hw + 1.6; // 시내 쪽 문 (시내 가운데에서 잰 거리)
const HALF = 2.5; // 문 너비의 반 (관광버스 너비 3.0이 지나간다)
// 구역 안에 제 문이 따로 있는 곳 (놀이동산 js/park.js GATE, 레이싱 경기장 js/raceisle.js GATE_B): 그 문에 장막만 드리운다.
// hw 지나는 반너비, veil [장막 반너비, 옆 높이, 둥근 위 높이], at 들어와 설 자리와 바라볼 쪽
const OWN = {
  park: { x: 0, z: 45, ux: 0, uz: 1, hw: 1.75, veil: [1.62, 3.0, 1.62], at: { x: 4.6, z: 47.6, yaw: 0.35 } },
  race: { x: RACE_ISLE.x - RB_U.x * 38.6, z: RACE_ISLE.z - RB_U.z * 38.6, ux: RB_U.x, uz: RB_U.z, hw: 2.1, veil: [1.98, 1.95, 0.001] },
};

// 문마다: 가운데 자리, 바깥(시내에서 멀어지는) 방향 u, 이 방향으로 지나면 열리는 쪽 dir, 가는 곳
const townDir = (d) => { // 시내 가운데에서 그 구역 큰길(따로 떨어진 섬은 시내 쪽 문)로 가는 방향
  if (d.out) { const a = (d.town * Math.PI) / 180; return { ux: Math.cos(a), uz: Math.sin(a) }; }
  const L = Math.hypot(d.gate.x, d.gate.z); return { ux: d.gate.x / L, uz: d.gate.z / L, L };
};
export const DOORS = [...DISTRICTS.flatMap((d) => {
  const { ux, uz, L } = townDir(d), D = L - 0.6;
  return [
    { id: d.id, side: 'town', to: d.id, x: ux * T_AT, z: uz * T_AT, ux, uz, dir: 1 },
    { id: d.id, side: 'far', to: 'main', x: ux * D, z: uz * D, ux, uz, dir: -1, ...(OWN[d.id] || {}) },
  ];
}), ...OUT_ISLES.flatMap((d) => { // 문으로만 가는 섬: 두 문 모두 꽃 달린 둥근 문이다 (섬 쪽 문은 남쪽 바닷가, u는 섬 안쪽)
  const { ux, uz } = townDir(d);
  return [
    { id: d.id, side: 'town', to: d.id, x: ux * T_AT, z: uz * T_AT, ux, uz, dir: 1, arch: true },
    { id: d.id, side: 'far', to: 'main', x: d.gate.x, z: d.gate.z, ux: 0, uz: -1, dir: -1, arch: true },
  ];
})];
// 옮겨 가서 설 자리와 바라볼 쪽: 구역은 문 안쪽 3.4, 시내는 그 구역 큰길 앞 둘레 길 안쪽
export function arrival(to, from = '') {
  if (to === 'main') {
    const d = zoneById(from);
    if (!d) return { x: 0, z: 4.5, yaw: Math.PI }; // 말씀 광장 남쪽 (마을에 들어올 때 서는 곳)
    const r = RING_ROAD.r - RING_ROAD.hw - 0.4, { ux, uz } = townDir(d);
    return { x: ux * r, z: uz * r, yaw: Math.atan2(-ux, -uz) };
  }
  const d = zoneById(to);
  if (!d) return null;
  const O = OWN[to], g = O || d.gate, dx = d.I.x - g.x, dz = d.I.z - g.z, l = Math.hypot(dx, dz) || 1;
  const w = d.out ? 6 : 3.4; // 문으로만 가는 섬은 문에 가리지 않게 조금 더 안쪽
  return (O && O.at) || { x: g.x + (dx / l) * w, z: g.z + (dz / l) * w, yaw: Math.atan2(dx, dz) };
}
// p0에서 p1로 가며 지난 문 (없으면 null)
export function crossed(p0, p1) {
  for (const d of DOORS) {
    if (Math.abs(p1.x - d.x) > 6 || Math.abs(p1.z - d.z) > 6) continue;
    const u0 = (p0.x - d.x) * d.ux + (p0.z - d.z) * d.uz, u1 = (p1.x - d.x) * d.ux + (p1.z - d.z) * d.uz;
    if (!(u0 * d.dir < 0 && u1 * d.dir >= 0)) continue;
    const w = -(p1.x - d.x) * d.uz + (p1.z - d.z) * d.ux;
    if (Math.abs(w) <= (d.hw || HALF)) return d;
  }
  return null;
}

// 문에 드리운 빛 장막 그림: 위에서 아래로 흐르는 빛줄기와 별 (구역 색은 재질 색으로)
let veilTex = null;
function veil() {
  if (veilTex) return veilTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.42)';
  x.fillRect(0, 0, 128, 256);
  let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 16; i++) {
    const px = r() * 128, w = 4 + r() * 12, g = x.createLinearGradient(px - w, 0, px + w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(px - w, 0, w * 2, 256);
  }
  x.fillStyle = '#FFFFFF';
  for (let i = 0; i < 26; i++) { // 네 갈래 별
    const px = 6 + r() * 116, py = 8 + r() * 240, q = 2 + r() * 4;
    x.beginPath();
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, m = k % 2 ? q * 0.28 : q; x.lineTo(px + Math.cos(a) * m, py + Math.sin(a) * m); }
    x.closePath();
    x.fill();
  }
  veilTex = new THREE.CanvasTexture(c);
  veilTex.colorSpace = THREE.SRGBColorSpace;
  veilTex.wrapS = veilTex.wrapT = THREE.RepeatWrapping;
  return veilTex;
}
const archGeo = (hw, side, top) => { // 아래는 네모, 위는 둥근 문 안쪽 모양
  const s = new THREE.Shape();
  s.moveTo(-hw, 0); s.lineTo(-hw, side);
  s.absellipse(0, side, hw, top, Math.PI, 0, true);
  s.lineTo(hw, 0);
  const g = new THREE.ShapeGeometry(s, 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + hw) / (hw * 2) * 1.6, p.getY(i) / 4);
  return g;
};

export class Portals {
  constructor(v, { signMesh }) {
    this.veils = [];
    const post = toon('#FFFDF7'), leaf = toon('#6DBE5A'), stone = toon('#D9CDB4');
    const M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };
    for (const d of DOORS) {
      const Z = ZONES[d.id], to = ZONES[d.to], yaw = Math.atan2(d.ux, d.uz);
      const g = new THREE.Group();
      const named = d.side === 'far' && !d.arch; // 구역 쪽은 이름 문(world.js buildGates)이나 제 문에 장막만 드리운다
      if (!named) {
        const top = toon(Z.col), R = HALF + 0.12, SIDE = 1.9, K = 0.86;
        for (const sx of [-1, 1]) {
          g.add(M(new THREE.CylinderGeometry(0.24, 0.28, SIDE, 12), post, sx * R, SIDE / 2, 0));
          g.add(M(new THREE.CylinderGeometry(0.4, 0.46, 0.26, 12), stone, sx * R, 0.13, 0));
          for (const [ox, oy, r] of [[0.18, 0.5, 0.2], [-0.16, 0.62, 0.16], [0.02, 0.86, 0.15]]) g.add(M(new THREE.IcosahedronGeometry(r, 1), leaf, sx * (R + ox), oy, 0.2));
          v.addObstacleCircle(d.x + Math.cos(yaw) * sx * R, d.z - Math.sin(yaw) * sx * R, 0.32);
        }
        const arc = M(new THREE.TorusGeometry(R, 0.24, 10, 30, Math.PI), top, 0, SIDE, 0);
        arc.scale.y = K;
        g.add(arc);
        for (let i = 0; i <= 8; i++) { // 둥근 테에 단 꽃
          const a = (i / 8) * Math.PI, c = ['#FFFDF7', '#F6D55C', '#F6A2C4'][i % 3];
          for (const s of [-1, 1]) g.add(M(new THREE.IcosahedronGeometry(0.13, 0), toon(c), Math.cos(a) * R, SIDE + Math.sin(a) * R * K, s * 0.24));
        }
        const label = `${to.name} 가는 문`;
        for (const s of [-1, 1]) {
          const sg = signMesh(label, 2.9, { bg: '#FFFDF7', fg: '#4E3626', border: Z.col });
          sg.position.set(0, SIDE + R * K + 0.42, s * 0.06);
          if (s < 0) sg.rotation.y = Math.PI;
          g.add(sg);
        }
      }
      g.position.set(d.x, 0, d.z);
      g.rotation.y = yaw;
      mergeStatic(g);
      v.scene.add(g);
      const mat = new THREE.MeshBasicMaterial({ map: veil().clone(), color: Z.col, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
      mat.map.needsUpdate = true;
      const w = new THREE.Mesh(named ? archGeo(...(d.veil || [2.33, 2.58, 0.001])) : archGeo(HALF - 0.1, 1.9, (HALF - 0.1) * 0.86), mat);
      w.position.copy(g.position);
      w.rotation.y = yaw;
      w.renderOrder = 3;
      v.scene.add(w);
      this.veils.push({ w, mat, d, ph: d.x + d.z });
    }
  }
  update(dt, t, at) {
    for (const q of this.veils) {
      const near = Math.hypot(at.x - q.d.x, at.z - q.d.z);
      q.w.visible = near < 90;
      if (near > 60) continue;
      q.mat.map.offset.set(Math.sin(t * 0.25 + q.ph) * 0.12, (t * 0.09 + q.ph) % 1);
      q.mat.opacity = 0.7 + 0.12 * Math.sin(t * 1.7 + q.ph) + (near < 6 ? 0.1 : 0);
    }
  }
}
