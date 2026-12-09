// 진숲 어린이 마을 — 동화 마을 건물 짓기 (Kenney Fantasy Town Kit 조각, CC0) (2026-12-09)
// 벽 조각(1×1)을 칸마다 세우고, 지붕 조각을 양쪽 비탈로 얹어 집 한 채를 만든다. 다 지으면 재질별로 합쳐 그리기 횟수를 줄인다.
// 그림(colormap) 칸: 회벽 [1,2], 나무 기둥 [4,3], 나무 판벽 [5,3], 빨간 지붕·차양 [0,3], 청록 지붕·차양 [1,3], 돌·쇠 [7,3], 산울타리 [3,3]
import * as THREE from './three.module.min.js';
import { put } from './models.js';
import { mergeStatic } from './merge.js';

export const CELL = { plaster: [1, 2], timber: [4, 3], plank: [5, 3], roofHigh: [0, 3], roofLow: [1, 3], stone: [7, 3], hedge: [3, 3] };
// 색 이름 -> 그림 칸 바꾸기 목록
export function palette({ plaster, timber, plank, roof, roofLow, stone, hedge } = {}) {
  const v = [];
  if (plaster) v.push([...CELL.plaster, plaster]);
  if (timber) v.push([...CELL.timber, timber]);
  if (plank) v.push([...CELL.plank, plank]);
  if (roof) v.push([...CELL.roofHigh, roof]);
  if (roofLow) v.push([...CELL.roofLow, roofLow]);
  if (stone) v.push([...CELL.stone, stone]);
  if (hedge) v.push([...CELL.hedge, hedge]);
  return v;
}
const R = (dx, dz) => Math.atan2(-dz, dx); // 바깥을 보는 방향 -> y축 회전
const woodName = (n) => (n.startsWith('wall') && !n.startsWith('wall-wood') ? n.replace(/^wall/, 'wall-wood') : n);

// 집 한 채. 가운데가 (0, 0), 앞(+z)이 문 쪽.
// W, D: 가로·세로 칸 수, cw: 칸 너비, floors: [{ h, wood, front: [칸마다 조각 이름], back, left, right }] (left·right는 앞에서 뒤로)
// roof: 'high'(가파른 빨간 지붕 조각) | 'low'(완만한 청록 지붕 조각) | 'none'(벽만), ridge: 'x'(용마루가 가로, 박공이 옆) | 'z'(박공이 앞), roofH: 지붕 높이
export function townHouse({ W = 3, D = 2, cw = 1.8, cd = null, floors = [{ h: 2.4 }], roof = 'high', ridge = 'x', roofH = 2.2, variant = null, eave = 0.15, extras = null }) {
  const g = new THREE.Group();
  const o = { variant };
  if (!cd) cd = cw;
  const x0 = -((W - 1) / 2) * cw, z0 = -((D - 1) / 2) * cd, hw = (W / 2) * cw, hd = (D / 2) * cd;
  let y = 0;
  for (const f of floors) {
    // 조각의 두께 방향(x)은 바깥을 보는 쪽 칸 크기로, 너비 방향(z)은 벽을 따라가는 칸 크기로 늘린다 (그래야 벽 바깥면이 건물 끝에 맞는다)
    const sF = [cd, f.h, cw], sS = [cw, f.h, cd];
    const nm = (n) => (f.wood ? woodName(n) : n);
    const side = (list, i, def) => nm((list && list[i]) || def);
    for (let i = 0; i < W; i++) {
      put(g, 'town', side(f.front, i, 'wall'), x0 + i * cw, y, hd - cd / 2, R(0, 1), sF, o);
      put(g, 'town', side(f.back, i, 'wall'), x0 + i * cw, y, -hd + cd / 2, R(0, -1), sF, o);
    }
    for (let j = 0; j < D; j++) {
      put(g, 'town', side(f.left, j, 'wall'), -hw + cw / 2, y, z0 + j * cd, R(-1, 0), sS, o);
      put(g, 'town', side(f.right, j, 'wall'), hw - cw / 2, y, z0 + j * cd, R(1, 0), sS, o);
    }
    y += f.h;
  }
  const piece = roof === 'high' ? 'roof-high' : 'roof';
  const ph = roof === 'high' ? 1.14 : 0.63;
  if (roof === 'none') { // 벽만 (지붕은 따로 얹는다)
  } else if (ridge === 'x') {
    const sd = hd + eave;
    for (let i = 0; i < W; i++) {
      put(g, 'town', piece, x0 + i * cw, y, sd / 2, R(0, -1), [sd, roofH / ph, cw * 1.001], o);
      put(g, 'town', piece, x0 + i * cw, y, -sd / 2, R(0, 1), [sd, roofH / ph, cw * 1.001], o);
    }
  } else {
    const sd = hw + eave;
    for (let j = 0; j < D; j++) {
      put(g, 'town', piece, -sd / 2, y, z0 + j * cd, R(1, 0), [sd, roofH / ph, cd * 1.001], o);
      put(g, 'town', piece, sd / 2, y, z0 + j * cd, R(-1, 0), [sd, roofH / ph, cd * 1.001], o);
    }
  }
  if (extras) extras(g, { x0, z0, hw, hd, top: y, cw, cd, o });
  g.userData.top = y;
  return g;
}

// 다 꾸민 건물을 재질별로 합친다 (움직이지 않는 것만)
export function bake(g) { mergeStatic(g); return g; }
