// 진숲 어린이 마을 — Kenney 3D 모델 꾸러미 (2026-12-09)
// 모델: Kenney (www.kenney.nl), Creative Commons Zero (CC0). tools/pack_models.mjs가 쓰는 것만 models/<꾸러미>.glb로 묶는다.
// 불러온 모델은 마을의 다른 물건과 같은 툰 재질(그늘 세 톤, 테두리 빛, 색 보정)로 바꿔 그린다.
// 그림 한 장(colormap)을 같이 쓰는 꾸러미는 색만 바꾼 그림(variant)을 만들어 건물마다 벽·지붕 색을 고를 수 있다.
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';
import { toonGradient } from './avatar.js';

const packs = new Map(); // 이름 -> { protos: Map, image, tex }
const matCache = new Map();
let loader = null;

// 그림 좌표 바꿈(KHR_texture_transform)을 모양의 uv에 미리 넣어 둔다. 그러면 모든 조각이 재질 하나를 같이 쓸 수 있다
function bakeUv(mesh) {
  const map = mesh.material && mesh.material.map;
  const uv = mesh.geometry.attributes.uv;
  if (!map || !uv) return;
  map.updateMatrix();
  const e = map.matrix.elements;
  const ident = e[0] === 1 && e[1] === 0 && e[3] === 0 && e[4] === 1 && e[6] === 0 && e[7] === 0;
  if (ident) return;
  const g = mesh.geometry.clone(), a = g.attributes.uv, v = new THREE.Vector2();
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix3(map.matrix); a.setXY(i, v.x, v.y); }
  mesh.geometry = g;
}

// 체험판(claude.ai 아티팩트)은 .glb를 내주지 않아서 같은 모델을 glTF JSON(.json)으로 둔다 (tools/glb_to_json.mjs)
const EXT = (typeof window !== 'undefined' && window.KV_MODEL_EXT) || '.glb';
export async function loadPacks(names, base = 'models/') {
  if (!loader) loader = new GLTFLoader();
  await Promise.all(names.filter((n) => !packs.has(n)).map(async (n) => {
    const v = typeof window !== 'undefined' && window.KV_MODEL_V ? `?v=${window.KV_MODEL_V}` : ''; // 배포할 때 tools/stamp_versions.py가 붙이는 표
    const gl = await loader.loadAsync(`${base}${n}${EXT}${v}`);
    const protos = new Map();
    let image = null;
    for (const node of gl.scene.children) {
      node.traverse((o) => {
        if (!o.isMesh) return;
        if (o.material.map && !image) image = o.material.map.image;
        bakeUv(o);
        o.userData.shared = true;
      });
      node.position.set(0, 0, 0);
      protos.set(node.name, node);
    }
    packs.set(n, { protos, image, tex: new Map() });
  }));
}
export const hasPack = (n) => packs.has(n);
export const pieceNames = (n) => (packs.has(n) ? [...packs.get(n).protos.keys()] : []);

// 색만 바꾼 그림: swaps = [[칸 x, 칸 y, '#색'], ...] (그림을 64×128 칸으로 나눈 자리, 칸 안의 밝고 어두운 결은 그대로 둔다)
function variantTexture(pack, key, swaps) {
  const P = packs.get(pack);
  if (P.tex.has(key)) return P.tex.get(key);
  const img = P.image;
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  if (swaps.length) {
    const d = ctx.getImageData(0, 0, c.width, c.height), px = d.data, cw = c.width / 8, ch = c.height / 4;
    for (const [cx, cy, hex] of swaps) {
      const to = new THREE.Color(hex), x0 = Math.round(cx * cw), y0 = Math.round(cy * ch);
      const bi = ((y0 + 2) * c.width + x0 + 2) * 4, base = [px[bi], px[bi + 1], px[bi + 2]];
      const T = [to.r * 255, to.g * 255, to.b * 255];
      for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) {
        const i = (y * c.width + x) * 4;
        for (let k = 0; k < 3; k++) px[i + k] = Math.max(0, Math.min(255, T[k] * (px[i + k] / Math.max(1, base[k]))));
      }
    }
    ctx.putImageData(d, 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false; // glTF 그림은 뒤집지 않는다
  t.magFilter = THREE.NearestFilter; // 색 칸 경계가 번지지 않게
  t.minFilter = THREE.NearestMipmapLinearFilter;
  P.tex.set(key, t);
  return t;
}

function toonFor(pack, mat, variant, recolor) {
  if (mat.map) {
    const vk = variant ? JSON.stringify(variant) : '';
    const key = `${pack}|tex|${vk}`;
    if (!matCache.has(key)) matCache.set(key, new THREE.MeshToonMaterial({ map: variantTexture(pack, vk, variant || []), gradientMap: toonGradient() }));
    return matCache.get(key);
  }
  const hex = (recolor && recolor[mat.name]) || '#' + mat.color.getHexString();
  const key = `${pack}|col|${hex}|${mat.transparent ? mat.opacity : ''}`;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGradient(), transparent: mat.transparent, opacity: mat.opacity }));
  return matCache.get(key);
}

// 꾸러미의 조각 하나를 복사한다 (모양은 같이 쓰고, 재질은 툰으로). opts: variant(색 바꾼 그림), recolor({재질 이름: 색}), shadow
export function piece(pack, name, { variant = null, recolor = null, shadow = true } = {}) {
  const P = packs.get(pack);
  const proto = P && P.protos.get(name);
  if (!proto) { console.warn('model missing', pack, name); return new THREE.Group(); }
  const o = proto.clone(true);
  o.traverse((m) => {
    if (!m.isMesh) return;
    m.material = toonFor(pack, m.material, variant, recolor);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.userData.shared = true;
  });
  return o;
}

// 자리와 방향을 정해 그룹에 놓는다 (rot는 y축 회전, 라디안)
export function put(group, pack, name, x, y, z, rot = 0, s = 1, opts) {
  const o = piece(pack, name, opts);
  o.position.set(x, y, z);
  o.rotation.y = rot;
  if (Array.isArray(s)) o.scale.set(s[0], s[1], s[2]); else o.scale.setScalar(s);
  group.add(o);
  return o;
}
