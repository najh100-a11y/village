# 배포하기 전에 실행한다: python3 tools/stamp_versions.py
# js 파일마다 내용으로 만든 짧은 표(?v=…)를 붙여 index.html과 teacher.html의 import map을 새로 쓴다.
# 깃허브 페이지는 브라우저가 파일을 10분 동안 다시 쓰게 해서, 고친 파일이 기기마다 늦게 들어가거나
# 새 파일과 옛 파일이 섞일 수 있었다(2026-12-09). 내용이 바뀐 파일은 주소가 바뀌어 바로 새로 받는다.
# import map을 모르는 오래된 브라우저는 이 줄을 건너뛰고 예전처럼 그대로 연다.
import hashlib, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def ver(rel):
    return hashlib.sha1(open(os.path.join(ROOT, rel), 'rb').read()).hexdigest()[:8]


js = sorted(f for f in os.listdir(os.path.join(ROOT, 'js')) if f.endswith('.js'))
imap = {'imports': {f'./js/{f}': f'./js/{f}?v={ver("js/" + f)}' for f in js}}
# 3D 모델 꾸러미(models/*.glb)도 내용이 바뀌면 주소가 바뀌게 한 표를 붙인다 (js/models.js가 KV_MODEL_V를 읽는다. 2026-12-09)
mh = hashlib.sha1()
for f in sorted(os.listdir(os.path.join(ROOT, 'models'))):
    if f.endswith('.glb'):
        mh.update(f.encode()); mh.update(open(os.path.join(ROOT, 'models', f), 'rb').read())
# 효과음 묶음(audio/sfx.mp3, sfx.json)도 같은 방법으로 (js/sound.js가 KV_SFX_V를 읽는다)
sh = hashlib.sha1()
for f in ('sfx.mp3', 'sfx.json'):
    sh.update(open(os.path.join(ROOT, 'audio', f), 'rb').read())
block = ('<!-- kv-importmap: tools/stamp_versions.py가 만든다. 손으로 고치지 않는다 -->\n'
         '<script type="importmap">' + json.dumps(imap, separators=(',', ':')) + '</script>\n'
         f'<script>window.KV_MODEL_V = \'{mh.hexdigest()[:8]}\'; window.KV_SFX_V = \'{sh.hexdigest()[:8]}\';</script>\n'
         '<!-- /kv-importmap -->\n')
for page, entry in [('index.html', 'app.js'), ('teacher.html', 'teacher.js')]:
    p = os.path.join(ROOT, page)
    s = open(p, encoding='utf-8').read()
    s = re.sub(r'<!-- kv-importmap.*?<!-- /kv-importmap -->\n', '', s, flags=re.S)
    tag = re.compile(r'<script type="module" src="js/' + re.escape(entry) + r'(\?v=[0-9a-f]+)?"></script>')
    m = tag.search(s)
    assert m, f'{page}: {entry} 줄을 찾지 못했다'
    s = s[:m.start()] + block + f'<script type="module" src="js/{entry}?v={ver("js/" + entry)}"></script>' + s[m.end():]
    s = re.sub(r'<script src="js/supabase\.umd\.js(\?v=[0-9a-f]+)?"></script>', f'<script src="js/supabase.umd.js?v={ver("js/supabase.umd.js")}"></script>', s)
    open(p, 'w', encoding='utf-8').write(s)
    print(page, 'ok', len(js), 'files')
