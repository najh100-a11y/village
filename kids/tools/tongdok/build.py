#!/usr/bin/env python3
"""통독 이야기 원고(2027-*.txt)를 읽어 검사하고 서버에 넣을 JSON(2027-01.json)과 js/tongdok-data.js를 만든다.
서버에는 kids__td_load(jsonb)로 넣는다(sql/2026-12-26-tongdok.sql).
쓰기: python3 tools/tongdok/build.py 2027-01   (tools/tongdok/2027-01-*.txt를 모두 읽는다)
원고 꼴: @ 날짜 | 본문 | 제목 / flow / s(문단) / lens / q: 물음 | *맞는 답 | 답 | 답 / qt: 본문 | 제목 / v: 절 | 말씀 / note / ask / pray / act"""
import sys, re, json, glob, os
D = os.path.dirname(os.path.abspath(__file__))
def parse(path):
    out, cur = [], None
    for n, ln in enumerate(open(path, encoding='utf-8'), 1):
        ln = ln.rstrip('\n').strip()
        if not ln: continue
        if ln.startswith('@ '):
            d, ref, title = [x.strip() for x in ln[2:].split('|')]
            cur = {'day': d, 'ref': ref, 'title': title, 'flow': '', 'story': [], 'lens': '', 'quiz': None, 'qt': {'verses': [], 'questions': []}}
            out.append(cur); continue
        k, v = ln.split(':', 1); v = v.strip(); q = cur['qt']
        if k == 's': cur['story'].append(v)
        elif k in ('flow', 'lens'): cur[k] = v
        elif k == 'q':
            p = [x.strip() for x in v.split('|')]; a = [i for i, x in enumerate(p[1:]) if x.startswith('*')]
            assert len(a) == 1 and len(p) == 4, (path, n)
            cur['quiz'] = {'q': p[0], 'o': [x.lstrip('*').strip() for x in p[1:]], 'a': a[0]}
        elif k == 'qt': q['ref'], q['title'] = [x.strip() for x in v.split('|')]
        elif k == 'v': a, b = v.split('|', 1); q['verses'].append({'n': a.strip(), 't': b.strip()})
        elif k == 'note': q['note'] = v
        elif k == 'ask': q['questions'].append(v)
        elif k == 'pray': q['prayer'] = v
        elif k == 'act': q['action'] = v
        else: raise SystemExit(f'{path}:{n} 모르는 칸 {k}')
    return out
def load(month):
    days = []
    for f in sorted(glob.glob(f'{D}/{month}-*.txt')): days += parse(f)
    days.sort(key=lambda x: x['day'])
    for x in days:
        q = x['qt']; w = x['day']
        assert len(x['story']) >= 3 and x['flow'] and x['lens'] and x['quiz'], w
        assert q['verses'] and q['note'] and len(q['questions']) == 2 and q['prayer'] and q['action'], w
        assert len(x['title']) <= 40 and len(q['title']) <= 40 and len(q['ref']) <= 60 and len(q['note']) <= 600 and len(q['prayer']) <= 400 and len(q['action']) <= 300, w
        txt = json.dumps(x, ensure_ascii=False)
        assert not re.search(r'[—→①-⑨]', txt), w
    return days
if __name__ == '__main__':
    days = load(sys.argv[1])
    for x in days:
        n = sum(len(re.sub(r'\s', '', p)) for p in x['story']); print(x['day'], x['ref'], x['title'], '이야기', n, '돋보기', len(x['lens']))
    print(len(days), '일')
    # 체험판과 선생님 화면이 읽는 js/tongdok-data.js: 지금까지 쓴 달을 모두 모은다
    months = sorted({re.match(r'(\d{4}-\d{2})-', os.path.basename(f)).group(1) for f in glob.glob(f'{D}/20*-*.txt')})
    every = [x for m in months for x in load(m)]
    out = os.path.join(D, '..', '..', 'js', 'tongdok-data.js')
    open(out, 'w', encoding='utf-8').write('// 진숲 어린이 마을 — 통독 이야기와 그날의 묵상 (tools/tongdok/build.py가 원고에서 만든다. 손으로 고치지 않는다)\n'
        '// 이야기는 개역한글과 대조했고, 묵상 본문도 개역한글을 보며 쉬운 우리말로 풀어 옮겼다. 마을에 NJHV(나종현 번역) 초안이 있던 절(2월 1~6일과 8일)만 그 글을 그대로 썼다. 날짜와 본문 차례, 묵상할 절은 교회 통독 앱(tongdok)의 일정을 따른다.\n'
        'export default ' + json.dumps(every, ensure_ascii=False, indent=1) + ';\n')
    json.dump(days, open(f'{D}/{sys.argv[1]}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('js/tongdok-data.js', len(every), '일')
