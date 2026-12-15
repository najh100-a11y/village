#!/usr/bin/env python3
# 진숲 노래방 곡 자료 만들기 (2026-12-15): Open Hymnal Project의 ABC 악보(퍼블릭 도메인) -> js/karaoke-data.js
# 쓰는 법: git clone https://github.com/mzealey/openhymnal (openhymnal.org 자료를 옮겨 둔 저장소) 한 뒤
#   python3 tools/make_karaoke.py <openhymnal 폴더> js/karaoke-data.js
# 우리말 가사(아래 SONGS의 lines)는 새찬송가(21세기 찬송가) 1절이다. 음표 하나에 한 글자, '~'는 앞 글자를 끄는 음.
# 줄마다 글자 수가 음표 수와 맞지 않거나 붙임줄 음에 글자를 넣으면 멈춘다.
# 아래 ABC 해석기는 이 찬송 파일들에 쓰인 것만 읽는다 (음, 화음, 길이, 붙임줄, 임시표, 쉼표, 가사, 전주 표시 !sintro! !eintro!).
import json, re, sys
from fractions import Fraction as F

OH = sys.argv[1] if len(sys.argv) > 1 else 'openhymnal'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'js/karaoke-data.js'


KEYS = {  # 조표: 올리거나 내리는 음
    'C': {}, 'G': {'F': 1}, 'D': {'F': 1, 'C': 1}, 'A': {'F': 1, 'C': 1, 'G': 1},
    'F': {'B': -1}, 'Bb': {'B': -1, 'E': -1}, 'Eb': {'B': -1, 'E': -1, 'A': -1}, 'Ab': {'B': -1, 'E': -1, 'A': -1, 'D': -1},
}
BASE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

def parse(path):
    raw = open(path, encoding='latin-1').read().split('\n')
    head = {}
    voices = {}  # name -> list of music strings
    lyr = {}  # name -> list of (verse-1 lyric line) per music line
    cur = None
    for ln in raw:
        if ln.startswith('%'):
            continue
        m = re.match(r'^([A-Za-z]):\s*(.*)$', ln)
        if m and m.group(1) in 'XTCSMLKQ' and not ln.startswith('[V'):
            head.setdefault(m.group(1), []).append(m.group(2).split('%')[0].strip())
            continue
        if ln.startswith('V:'):
            continue
        m = re.match(r'^\[V:\s*([A-Za-z0-9]+)\]\s*(.*)$', ln)
        if m:
            cur = m.group(1)
            voices.setdefault(cur, []).append(m.group(2))
            lyr.setdefault(cur, []).append(None)
            continue
        if ln.startswith('w:') and cur:
            if lyr[cur][-1] is None:
                lyr[cur][-1] = ln[2:].strip()
            continue
    key = head['K'][0].split()[0]
    ks = KEYS[key]
    unit = F(1, 4)
    L = head.get('L', ['1/4'])[0]
    num, den = L.split('/')
    unit = F(int(num), int(den))
    beat = unit / F(1, 4)  # 한 박(4분음표) 기준

    def notes_of(text):
        """음악 줄 -> 사건 목록 [(시작박, 길이박, [midi...] 또는 None(쉼표), tie)] """
        out = []
        t = F(0)
        acc = {}
        marks = {}
        i = 0
        s = text
        def dur_at(j):
            m = re.match(r'(\d*)(/*)(\d*)', s[j:])
            a, sl, b = m.group(1), m.group(2), m.group(3)
            d = F(int(a)) if a else F(1)
            if sl:
                if b:
                    d = d / int(b)
                else:
                    d = d / (2 ** len(sl))
            return d, j + len(m.group(0))
        def pitch_at(j):
            m = re.match(r"(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)", s[j:])
            if not m:
                return None, j
            a, l, o = m.group(1), m.group(2), m.group(3)
            octv = 4 if l.isupper() else 5
            octv += o.count("'") - o.count(',')
            L_ = l.upper()
            k = (L_, octv)
            if a:
                acc[k] = {'^': 1, '^^': 2, '_': -1, '__': -2, '=': 0}[a]
            sh = acc.get(k, ks.get(L_, 0))
            midi = 12 * (octv + 1) + BASE[L_] + sh
            return midi, j + len(m.group(0))
        while i < len(s):
            c = s[i]
            if c in ' \t()':
                i += 1; continue
            if c == '!':
                j = s.index('!', i + 1)
                nm = s[i + 1:j]
                if nm in ('sintro', 'eintro'):
                    marks[nm] = t
                i = j + 1; continue
            if c == '"':
                i = s.index('"', i + 1) + 1; continue
            if c in '|:]':
                acc = {}
                i += 1; continue
            if c == '[' and re.match(r'\[[A-Za-z]:', s[i:]):
                i = s.index(']', i) + 1; continue
            if c == '[':
                j = i + 1
                ps = []
                dch = None
                while s[j] != ']':
                    if s[j] in '-':
                        j += 1; continue
                    p, j2 = pitch_at(j)
                    if p is None:
                        raise ValueError('chord ' + s[i:i + 20])
                    d, j = dur_at(j2)
                    ps.append(p)
                    dch = d
                j += 1
                d2, j3 = dur_at(j)
                d = (dch or F(1)) * d2
                tie = j3 < len(s) and s[j3] == '-'
                if tie:
                    j3 += 1
                out.append([t, d * beat, ps, tie])
                t += d * beat
                i = j3; continue
            if c in 'zx':
                d, j = dur_at(i + 1)
                out.append([t, d * beat, None, False])
                t += d * beat
                i = j; continue
            p, j = pitch_at(i)
            if p is not None:
                d, j = dur_at(j)
                tie = j < len(s) and s[j] == '-'
                if tie:
                    j += 1
                out.append([t, d * beat, [p], tie])
                t += d * beat
                i = j; continue
            raise ValueError('?? ' + repr(s[i:i + 20]) + ' in ' + path)
        return out, t, marks

    def lyr_tokens(line):
        line = re.sub(r'^\d+\.~', '', line.strip())
        toks = []
        for word in line.split():
            # 하이픈으로 나뉜 음절 (끝 하이픈은 다음 음절과 한 낱말)
            parts = word.replace('~', ' ').split('-')
            for k, p in enumerate(parts):
                if p == '' and k == len(parts) - 1:
                    continue
                if p in ('*', '_'):
                    toks.append(None)
                else:
                    toks.append({'s': p, 'h': k < len(parts) - 1 and parts[k + 1] != '' or (k < len(parts) - 1)})
        return toks

    res = {'title': head['T'][0], 'credits': head.get('C', []), 'source': head.get('S', []), 'meter': head.get('M', [''])[0], 'key': key,
           'tempo': None, 'voices': {}, 'lines': []}
    q = re.search(r'\[Q:1/4=(\d+)\]', '\n'.join(sum(voices.values(), [])))
    res['tempo'] = int(q.group(1)) if q else 100
    for name, lines in voices.items():
        ev = []
        t0 = F(0)
        for k, txt in enumerate(lines):
            ns, dt, mk = notes_of(txt)
            for e in ns:
                e[0] += t0
            for k2, v2 in mk.items():
                res.setdefault('intro', {}).setdefault(name, {})[k2] = t0 + v2
            if lyr[name][k] is not None:
                res['lines'].append({'voice': name, 'start': len([x for x in ev if x[2] is not None]), 'tokens': lyr_tokens(lyr[name][k])})
            ev += ns
            t0 += dt
        res['voices'][name] = ev
    return res


# 기뻐하며 경배하세: 우리 찬송가책 악보는 셋째 줄 끝 '변'이 한 박 먼저 나오고(붙임줄로 넷째 줄 첫 박까지), 넷째 줄 '주'가 도-라 두 음이다.
# 1905년 악보(아래 ABC)의 그 자리를 그렇게 고친다: 레(2박) -> 레(1박), 시(변)를 한 박 앞당겨 2박, 넷째 줄 여덟째 음 라를 도·라(반 박씩)로.
# 반주도 '변' 박에서 G 화음이 되게 테너와 베이스를 나눈다 (알토 레는 G 화음에도 맞아 그대로)
def tweak_joyful(sop, en, alto, ten, bas):
    D, B = sop[46], sop[47]
    assert D[2] == 62 and B[2] == 71 and D[1] == 2, (D, B)
    t4 = D[0] + 1
    D[1] = F(1)
    B[0] = t4; B[1] = F(2)
    A = sop[54]
    assert A[2] == 69 and A[1] == 1, A
    A[1] = F(1, 2); A[2] = 72
    sop.insert(55, [A[0] + F(1, 2), F(1, 2), 69, False])
    en.insert(55, '~')
    for ev, m in ((ten, 55), (bas, 43)):
        i = next(k for k, e in enumerate(ev) if e[0] == D[0] and e[2] is not None)
        assert ev[i][1] == 2, ev[i]
        ev[i][1] = F(1)
        ev.insert(i + 1, [t4, F(1), m, False])

# 우리말 가사: 새찬송가(21세기 찬송가, 한국찬송가공회) 1절. 목사님이 정하셨다(2026-12-15). 음표 하나에 한 글자, '~'는 앞 글자를 끄는 음
SONGS = [
  dict(id='jesus', file='Jesus_Loves_Me/Jesus_Loves_Me-untitled', ko='예수 사랑하심을', num=563, en='Jesus Loves Me', tempo=104, beats=4,
       words='Anna B. Warner, 1860', music='William B. Bradbury, 1862',
       lines=['예수 사랑하심을', '성경에서 배웠네', '우리들은 약하나', '예수 권세 많도다',
              '날 사랑하심', '날 사랑하심', '날 사랑하심', '성경에 쓰였네'],
       show=[(0, 1), (2, 3), (4, 5), (6, 7)]),
  dict(id='manger', file='Away_In_A_Manger/Away_In_A_Manger-Mueller', ko='그 어린 주 예수', num=114, en='Away in a Manger', tempo=96, beats=3,
       words='작자 모름, 1885', music='James R. Murray, 1887',
       lines=['그 어린 주 예수 눌 자리 없어', '그 귀하신 몸이 구유에 있네', '저 하늘의 별들 반짝이는데', '그 어린 주 예수 꼴 위에 자네'],
       show=[(0,), (1,), (2,), (3,)]),
  dict(id='silent', file='Silent_Night/Silent_Night-Stille_Nacht', ko='고요한 밤 거룩한 밤', num=109, en='Silent Night', tempo=66, beats=3,
       words='Joseph Mohr, 1818 (영어 John F. Young, 1859)', music='Franz X. Gruber, 1818',
       lines=['고요한 밤', '거룩한 밤', '어둠에', '묻힌 밤', '주의 부~모', '앉~아서', '감사기~도', '드~릴 때', '아기 잘도 잔다', '아기 잘도 잔~~다'],
       show=[(0, 1), (2, 3), (4, 5), (6, 7), (8,), (9,)]),
  dict(id='joy', file='Joy_To_The_World/Joy_To_The_World-Antioch', ko='기쁘다 구주 오셨네', num=115, en='Joy to the World', tempo=84, beats=2,
       words='Isaac Watts, 1719', music='Lowell Mason 편곡 (헨델의 곡에서)',
       lines=['기쁘다 구주 오셨네', '만백성 맞으라', '온 교~회~여~~', '다 일~어~나~~', '다 찬양하여~라', '다~ 찬양하여~라', '다~ 찬~양 찬~양~ 하여라'],
       show=[(0, 1), (2, 3), (4,), (5,), (6,)]),
  dict(id='joyful', file='Joyful_Joyful_We_Adore_Thee/Joyful_Joyful_We_Adore_Thee-Ode_To_Joy', ko='기뻐하며 경배하세', num=64, en='Joyful, Joyful, We Adore Thee', tempo=104, beats=4,
       words='Henry van Dyke, 1907', music='Ludwig van Beethoven, 1824 (Edward Hodges 편곡, 1864)', tweak=tweak_joyful, intro=(55.0, 64.0),  # 전주는 한 박 먼저 나오는 '변'부터
       lines=['기뻐하며 경배하세', '영광의 주 하나님', '주 앞에서 우리 마음', '피어나는 꽃 같아',
              '죄와 슬픔 사라~지고', '의심~ 구름 걷히니', '변함없는 기쁨의 주~', '밝은 빛을 주시네'],
       show=[(0, 1), (2, 3), (4, 5), (6, 7)]),
  dict(id='grace', file='Amazing_Grace/Amazing_Grace-New_Britain', ko='나 같은 죄인 살리신', num=305, en='Amazing Grace', tempo=88, beats=3,
       words='John Newton, 1779', music='James P. Carrell, David L. Clayton, 1831',
       lines=['나 같은~ 죄인 살리신', '주 은혜~ 놀라워~', '잃었~던~ 생명 찾~았~고', '광명을~ 얻었네~'],
       show=[(0,), (1,), (2,), (3,)]),
  dict(id='doxology', file='Praise_God_From_Whom_All_Blessings_Flow/Praise_God_From_Whom_All_Blessings_Flow-Old_100th', ko='만복의 근원 하나님', num=1, en='Doxology', tempo=100, beats=4,
       words='Thomas Ken, 1674', music='Louis Bourgeois로 알려짐, 1551년 무렵 (Old 100th)',
       lines=['만복의 근원 하나님', '온 백성 찬송 드리고', '저 천사여 찬송하세', '찬송 성부 성자 성령'],
       show=[(0,), (1,), (2,), (3,)]),
]

def slots(line):
    """'예수 나를' -> 낱말들: [['예','수'],['나','를']] ('~'는 끄는 음 한 칸)"""
    out = []
    for w in line.split(' '):
        if not w:
            continue
        out.append([c for c in w])
    return out

def main():
    data = []
    for S in SONGS:
        r = parse(OH + '/Complete/' + S['file'] + '.abc')
        V = r['voices']
        two = 'S1V1' in V
        sop_v = V['S1V1' if two else 'S1']
        def pick(ev, hi):
            return [[e[0], e[1], (max(e[2]) if hi else min(e[2])) if e[2] else None, e[3]] for e in ev]
        sop = [e for e in pick(sop_v, True) if e[2] is not None]
        if two:
            alto, ten, bas = pick(V['S1V2'], True), pick(V['S2V1'], True), pick(V['S2V2'], False)
        else:
            alto, ten, bas = pick(V['S1'], False), pick(V['S2'], True), pick(V['S2'], False)
        # 영어 원문 1절 (ABC 가사 그대로, 끄는 음은 '~')
        en = []
        for Lr in r['lines']:
            if Lr['voice'] != ('S1V1' if two else 'S1'):
                continue
            for tk in Lr['tokens']:
                en.append('~' if tk is None else tk['s'] + ('-' if tk['h'] else ''))
        if len(en) != len(sop):
            raise SystemExit(f"{S['id']}: 영어 가사 {len(en)} != 음표 {len(sop)}")
        # 우리 찬송가책 악보와 다른 곳 맞추기 (노래마다)
        if S.get('tweak'):
            S['tweak'](sop, en, alto, ten, bas)
        # 소프라노 줄 (가사): 붙임줄로 이어진 음은 앞 음을 끈다
        n = len(sop)
        tied = [False] * n
        for i in range(1, n):
            tied[i] = bool(sop[i - 1][3]) and sop[i - 1][2] == sop[i][2]
        # 우리말 가사 칸 맞추기
        ko = []
        line_ranges = []
        k = 0
        for L in S['lines']:
            ws = slots(L)
            cnt = sum(len(w) for w in ws)
            line_ranges.append((k, k + cnt))
            for w in ws:
                for c in w:
                    if k >= n:
                        raise SystemExit(f"{S['id']}: 가사가 음표보다 많다 ({L})")
                    if tied[k] and c != '~':
                        raise SystemExit(f"{S['id']}: 붙임줄 음 {k}에 글자 '{c}' ({L})")
                    if c == '~' and (k == 0 or ko[-1] is None):
                        pass
                    ko.append(c)
                    k += 1
        if k != n:
            raise SystemExit(f"{S['id']}: 가사 칸 {k} != 음표 {n}")
        for i in range(n):
            if tied[i] and en[i] != '~':
                raise SystemExit(f"{S['id']}: 영어 붙임줄 {i}")
        # 반주: 알토, 테너, 베이스 (붙임줄은 하나로, 소프라노와 같은 음 같은 때는 뺀다)
        def merge(ev):
            out = []
            for e in ev:
                if e[2] is None:
                    continue
                if out and out[-1]['tie'] and out[-1]['m'] == e[2] and out[-1]['t'] + out[-1]['d'] == e[0]:
                    out[-1]['d'] += e[1]; out[-1]['tie'] = e[3]; continue
                out.append({'t': e[0], 'd': e[1], 'm': e[2], 'tie': e[3]})
            return out
        sop_m = merge([[e[0], e[1], e[2], e[3]] for e in sop])
        sset = {(e['t'], e['m']) for e in sop_m}
        acc = []
        for vi, ev in ((1, alto), (2, ten), (3, bas)):
            for e in merge(ev):
                if vi == 1 and (e['t'], e['m']) in sset:
                    continue
                if vi == 3 and two is False and any(a['t'] == e['t'] and a['m'] == e['m'] for a in merge(ten)):
                    continue  # 한 줄 화음에서 테너와 베이스가 같은 음이면 한 번만
                acc.append([float(e['t']), float(e['d']), e['m'], vi])
        acc.sort()
        total = float(sum(e[1] for e in sop_v))
        intro = r.get('intro', {}).get('S1V1' if two else 'S1')
        if S.get('intro'):  # 전주 자리를 노래마다 정한 것
            i0, i1 = S['intro']
        elif intro:
            i0, i1 = float(intro['sintro']), float(intro['eintro'])
        else:  # 전주 표시가 없으면 마지막 줄
            i0, i1 = float(sop[line_ranges[-1][0]][0]), total
        mel = [[float(e[0]), float(e[1]), e[2]] + ([1] if tied[i] else []) for i, e in enumerate(sop)]
        # 화면 줄: show = 줄 묶음 (한 화면 줄에 가사 줄 몇 개)
        show = [[line_ranges[g[0]][0], line_ranges[g[-1]][1]] for g in S['show']]
        ko_line = [' '.join(''.join(w) for w in slots(S['lines'][i]) ) for i in range(len(S['lines']))]
        data.append({
            'id': S['id'], 'ko': S['ko'], 'num': S['num'], 'en': S['en'], 'tempo': S['tempo'], 'beats': S['beats'],
            'words': S['words'], 'music': S['music'], 'setting': next((c.split('Setting:')[-1].strip() for c in r['credits'] if 'Setting:' in c), ''),
            'source': r['source'][0].replace('Music source:', '').strip() if r['source'] else '',
            'len': total, 'intro': [i0, i1],
            'mel': mel, 'acc': acc,
            'koLines': [[a, b, S['lines'][i]] for i, (a, b) in enumerate(line_ranges)],
            'show': show,
            'en_s': en,
        })
        print(S['id'], 'notes', n, 'acc', len(acc), 'len', total, 'intro', i0, i1, 'lines', [b - a for a, b in line_ranges])
    js = ['// 진숲 어린이 마을 — 진숲 노래방 곡 자료 (2026-12-15). tools/make_karaoke.py가 만든 파일: 손으로 고치지 않는다',
          '// 곡조와 화음, 영어 가사: Open Hymnal Project(퍼블릭 도메인) ABC 악보에서 옮겼다. 우리말 가사: 새찬송가(21세기 찬송가) 1절',
          '// mel: 멜로디 [시작 박, 길이 박, MIDI, (1이면 앞 음에서 이어 끄는 음)]. acc: 반주 [시작, 길이, MIDI, 성부(1 알토, 2 테너, 3 베이스)]',
          '// koLines: [첫 음, 끝 음(다음 줄 첫 음), 우리말 가사] — 음표 하나에 한 글자, 띄어쓰기는 낱말 사이, ~는 앞 글자를 끈다',
          '// en_s: 음표마다 영어 원문 한 마디(끝 -는 다음 마디와 한 낱말, ~는 끄는 음). show: 화면에 한 번에 보이는 줄 [첫 음, 끝 음]',
          'export const SING_SONGS = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';', '']
    open(OUT, 'w').write('\n'.join(js))

main()
