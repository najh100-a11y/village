// 진숲 어린이 마을 — Kenney 모델 묶기 (2026-12-09)
// models/packs.json에 적은 꾸러미마다, 쓰는 GLB 파일들을 하나의 GLB(models/<꾸러미>.glb)로 묶는다.
// 파일 하나하나는 이름이 같은 노드 하나가 된다. 같은 그림(colormap)은 한 번만 넣는다.
// 쓰는 법: npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4
//          node tools/pack_models.mjs <Kenney 꾸러미들이 들어 있는 폴더>
// 원본: Kenney (www.kenney.nl), Creative Commons Zero (CC0). 꾸러미마다 License.txt를 models/licenses/에 함께 둔다.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, dedup, prune, unpartition } from '@gltf-transform/functions';
import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here, '..', 'models');
const packs = JSON.parse(fs.readFileSync(path.join(out, 'packs.json'), 'utf8'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
fs.mkdirSync(path.join(out, 'licenses'), { recursive: true });
for (const [name, p] of Object.entries(packs)) {
  if (name.startsWith('_')) continue;
  const doc = await io.read(path.join(root, p.src, `${p.files[0]}.glb`));
  const main = doc.getRoot().listScenes()[0];
  main.setName(`pack-${name}`); // 장면 이름이 첫 모델 이름과 같으면 GLTFLoader가 모델 이름 뒤에 _1을 붙인다
  const wrap = (scene, file) => {
    const n = doc.createNode(file);
    for (const c of scene.listChildren()) { scene.removeChild(c); n.addChild(c); }
    return n;
  };
  const first = wrap(main, p.files[0]);
  main.addChild(first);
  for (const file of p.files.slice(1)) {
    const src = await io.read(path.join(root, p.src, `${file}.glb`));
    const map = mergeDocuments(doc, src);
    for (const sc of src.getRoot().listScenes()) {
      const t = map.get(sc);
      main.addChild(wrap(t, file));
      t.dispose();
    }
  }
  await doc.transform(dedup(), prune(), unpartition());
  const bin = await io.writeBinary(doc);
  fs.writeFileSync(path.join(out, `${name}.glb`), bin);
  fs.copyFileSync(path.join(root, p.src, 'License.txt'), path.join(out, 'licenses', `${p.src}.txt`));
  console.log(name, p.files.length, 'models', (bin.length / 1024).toFixed(0) + 'KB');
}
