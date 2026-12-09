// 진숲 어린이 마을 — 움직이지 않는 모양 합치기 (그리기 횟수 줄이기)
import * as THREE from './three.module.min.js';

// 같은 재질끼리 하나로 합쳐 그리기 횟수를 줄인다 (움직이지 않는 물건용)
export function mergeGeos(items) {
  let vc = 0, ic = 0;
  for (const { geo } of items) {
    vc += geo.attributes.position.count;
    ic += geo.index ? geo.index.count : geo.attributes.position.count;
  }
  const P = new Float32Array(vc * 3), N = new Float32Array(vc * 3), U = new Float32Array(vc * 2), I = new Uint32Array(ic);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (const { geo, m } of items) {
    nm.getNormalMatrix(m);
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      P[(vo + i) * 3] = v.x; P[(vo + i) * 3 + 1] = v.y; P[(vo + i) * 3 + 2] = v.z;
      if (nor) {
        v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        N[(vo + i) * 3] = v.x; N[(vo + i) * 3 + 1] = v.y; N[(vo + i) * 3 + 2] = v.z;
      }
      if (uv) { U[(vo + i) * 2] = uv.getX(i); U[(vo + i) * 2 + 1] = uv.getY(i); }
    }
    if (geo.index) { for (let j = 0; j < geo.index.count; j++) I[io + j] = geo.index.getX(j) + vo; io += geo.index.count; } else {
      for (let j = 0; j < pos.count; j++) I[io + j] = vo + j;
      io += pos.count;
    }
    vo += pos.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  // 모두 같은 다른 속성(꼭짓점 색, 크리스마스 전구의 반짝임 aTw)은 그대로 이어 붙인다
  for (const name of Object.keys(items[0].geo.attributes)) {
    if (name === 'position' || name === 'normal' || name === 'uv') continue;
    const k = items[0].geo.attributes[name].itemSize;
    if (!items.every(({ geo }) => geo.attributes[name] && geo.attributes[name].itemSize === k)) continue;
    const A = new Float32Array(vc * k);
    let o = 0;
    for (const { geo } of items) {
      const at = geo.attributes[name];
      for (let i = 0; i < at.count; i++) for (let j = 0; j < k; j++) A[(o + i) * k + j] = at.getComponent(i, j);
      o += at.count;
    }
    out.setAttribute(name, new THREE.BufferAttribute(A, k));
  }
  out.setIndex(new THREE.BufferAttribute(I, 1));
  out.computeBoundingSphere();
  return out;
}
export function mergeStatic(root, { shallow = false } = {}) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const buckets = new Map();
  const victims = [];
  const visit = (o) => {
    if (o === root) return;
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.noMerge) return;
    if (!o.visible) { victims.push(o); return; }
    const key = o.material.uuid;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, items: [], cast: false });
    const b = buckets.get(key);
    b.items.push({ geo: o.geometry, m: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
    b.cast = b.cast || o.castShadow;
    victims.push(o);
  };
  if (shallow) [...root.children].forEach(visit); else root.traverse(visit);
  for (const o of victims) { o.parent.remove(o); if (!o.userData.shared) o.geometry.dispose(); } // 모델 꾸러미 조각은 모양을 같이 쓰므로 지우지 않는다
  for (const { mat, items, cast } of buckets.values()) {
    const mesh = new THREE.Mesh(mergeGeos(items), mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
// 색만 다른 부품들을 꼭짓점 색으로 바꿔 한 번에 그린다 (놀이기구, 동물처럼 부품이 많은 것).
// 그림(map)이 있거나 밤에 빛나는(emissive) 재질, 투명한 재질은 그대로 두고 mergeStatic이 따로 합친다.
// 같이 쓰는 모양(geometry)은 지우지 않는다.
export function mergeColored(root, vcMat) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const items = [], victims = [];
  let cast = false;
  root.traverse((o) => {
    if (o === root || !o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.noMerge || !o.visible) return;
    const mt = o.material;
    if (mt.map || mt.transparent || mt.alphaTest > 0 || mt.side !== vcMat.side || !mt.color || mt.vertexColors) return;
    if (mt.emissive && mt.emissive.getHex() !== 0) return;
    items.push({ geo: o.geometry, m: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), color: mt.color });
    cast = cast || o.castShadow;
    victims.push(o);
  });
  if (!items.length) return null;
  for (const o of victims) o.parent.remove(o);
  const geo = mergeGeos(items);
  const C = new Float32Array(geo.attributes.position.count * 3);
  let vo = 0;
  for (const { geo: g, color } of items) {
    const n = g.attributes.position.count;
    for (let i = 0; i < n; i++) { C[(vo + i) * 3] = color.r; C[(vo + i) * 3 + 1] = color.g; C[(vo + i) * 3 + 2] = color.b; }
    vo += n;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const mesh = new THREE.Mesh(geo, vcMat);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  mesh.userData.noMerge = true;
  root.add(mesh);
  return mesh;
}
// 여러 그루의 나무처럼 같은 모양을 여러 번 그릴 때
export class Instancer {
  constructor(scene) { this.scene = scene; this.map = new Map(); }
  addGroup(group) {
    group.updateMatrixWorld(true);
    group.traverse((o) => {
      if (!o.isMesh) return;
      const k = o.geometry.uuid + o.material.uuid;
      if (!this.map.has(k)) this.map.set(k, { geo: o.geometry, mat: o.material, ms: [], cast: o.castShadow });
      this.map.get(k).ms.push(o.matrixWorld.clone());
    });
  }
  build() {
    for (const { geo, mat, ms, cast } of this.map.values()) {
      const im = new THREE.InstancedMesh(geo, mat, ms.length);
      ms.forEach((mm, i) => im.setMatrixAt(i, mm));
      im.castShadow = cast;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      this.scene.add(im);
    }
  }
}

