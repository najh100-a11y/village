#!/usr/bin/env python3
"""통독 이야기 원고(2027-*.txt)를 읽어 검사하고 JSON, 서버 SQL, 검토용 글(md)로 바꾼다.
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
