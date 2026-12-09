// 체험판(claude.ai 아티팩트)은 .glb 파일을 내주지 않아서, 같은 모델을 그림과 버퍼를 안에 넣은 glTF JSON(.json)으로 바꾼다 (2026-12-09).
// 쓰는 법: node tools/glb_to_json.mjs <입력.glb> <출력.json>   (@gltf-transform/core, extensions 필요)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import fs from 'node:fs';
const [src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const { json, resources } = await io.writeJSON(doc, { format: 'gltf' });
const b64 = (u8) => Buffer.from(u8).toString('base64');
for (const b of json.buffers || []) if (b.uri && resources[b.uri]) b.uri = `data:application/octet-stream;base64,${b64(resources[b.uri])}`;
for (const im of json.images || []) if (im.uri && resources[im.uri]) im.uri = `data:${im.mimeType || 'image/png'};base64,${b64(resources[im.uri])}`;
fs.writeFileSync(dst, JSON.stringify(json));
console.log(dst, (fs.statSync(dst).size / 1024).toFixed(0) + 'KB');
