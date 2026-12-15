# 체험판(claude.ai 아티팩트) 폴더 만들기: 이 kids 폴더에서 복사하고 체험판 표시만 넣는다.
# 쓰는 법: python3 tools/build_demo.py <출력 폴더> <gltf-transform 설치 폴더>
#   설치 폴더는 미리 'npm i @gltf-transform/core @gltf-transform/extensions'를 해 둔 곳이다 (.glb 모델을 glTF JSON으로 바꾼다).
# 결과: <출력 폴더>/kids-village-demo.html (게시할 쪽), js, models(.json), fonts, icons, audio, teacher.html, manifest.webmanifest
# (2026-12-15 tools/SUGGESTIONS.md 예약 작업용으로 옮김. 예전 세션의 build_artifact.py와 같은 변환)
import glob, os, re, shutil, subprocess, sys

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DST = os.path.abspath(sys.argv[1])
GT = os.path.abspath(sys.argv[2])
lines = open(f'{SRC}/index.html', encoding='utf-8').read().split('\n')
out = []
in_head = True
for ln in lines:
    s = ln.strip()
    if in_head:
        if s.startswith('<!doctype') or s.startswith('<html') or s == '<head>' or s.startswith('<meta charset') or s.startswith('<meta name="viewport"'):
            continue
        if s.startswith('<title>'):
            out.append('<title>모여라 진숲 체험판</title>'); continue
        if s.startswith('<meta name="description"') or s.startswith('<meta name="theme-color"') or s.startswith('<meta name="apple-mobile-web-app-title"') or s.startswith('<meta property="og:'):
            continue
        if s == '</head>':
            continue
        if s == '<body>':
            in_head = False; continue
        out.append(ln); continue
    if s in ('</body>', '</html>'):
        continue
    # 체험판에는 파일 주소 표(import map, ?v=)를 쓰지 않는다
    if s.startswith('<!-- kv-importmap') or s.startswith('<script type="importmap">') or s.startswith('<script>window.KV_MODEL_V') or s == '<!-- /kv-importmap -->':
        continue
    ln = re.sub(r'(src="js/[^"?]+)\?v=[0-9a-f]+"', r'\1"', ln)
    if ln.strip() == '<script type="module" src="js/app.js"></script>':
        out.append('<script>window.KV_FORCE_DEMO = true; window.KV_MODEL_EXT = \'.json\';</script>')
    out.append(ln)
page = '\n'.join(out).rstrip('\n') + '\n'
os.makedirs(DST, exist_ok=True)
open(f'{DST}/kids-village-demo.html', 'w', encoding='utf-8').write(page)
for d in ['fonts', 'icons', 'audio', 'js', 'models']:
    if os.path.isdir(f'{DST}/{d}'): shutil.rmtree(f'{DST}/{d}')
    shutil.copytree(f'{SRC}/{d}', f'{DST}/{d}')
# 체험판은 .glb를 내주지 않으므로 모델 꾸러미를 glTF JSON으로 바꾼다 (모듈을 찾도록 설치 폴더 안에서 돌린다)
shutil.copy(f'{SRC}/tools/glb_to_json.mjs', f'{GT}/glb_to_json.mjs')
for g in glob.glob(f'{DST}/models/*.glb'):
    subprocess.run(['node', f'{GT}/glb_to_json.mjs', g, g[:-4] + '.json'], cwd=GT, check=True, capture_output=True)
    os.remove(g)
for f in ['teacher.html', 'manifest.webmanifest']:
    shutil.copy(f'{SRC}/{f}', f'{DST}/{f}')
t = open(f'{DST}/teacher.html', encoding='utf-8').read()
t = re.sub(r'<!-- kv-importmap.*?<!-- /kv-importmap -->\n', '', t, flags=re.S)
t = re.sub(r'(src="js/[^"?]+)\?v=[0-9a-f]+"', r'\1"', t)
open(f'{DST}/teacher.html', 'w', encoding='utf-8').write(t)
print('ok', len(page))
