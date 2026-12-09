# 진숲 어린이 마을 — 효과음 묶기 (2026-12-09)
# 공개 저작권(CC0, CC BY, MIT)이 밝혀진 효과음 파일에서 쓸 부분만 잘라 크기를 고르게 맞추고,
# 한 파일(audio/sfx.mp3)에 차례로 이어 붙인 뒤 자리표(audio/sfx.json)를 쓴다. js/sound.js가 이 둘을 읽는다.
# 파일마다 출처와 라이선스는 audio/sfx-credits.md에 적는다.
# 쓰는 법: python3 tools/make_sfx.py <원본 폴더>
#   원본 폴더 안에 아래 저장소를 받아 둔다 (git clone --depth 1):
#     Starter-Kit-3D-Platformer, Starter-Kit-Racing, Starter-Kit-City-Builder (github.com/KenneyNL)
#     dogblocks (github.com/HybridDog/dogblocks)
#     mc2 (github.com/MineClone2/MineClone2, mods/ENTITIES/mobs_mc/sounds만 있으면 된다)
#     mtg (github.com/luanti-org/minetest_game, mods/default/sounds만 있으면 된다)
#     pa28 (github.com/APercy/pa28), airutils (github.com/APercy/airutils) — 비행기 엔진 소리 (2026-12-09)
# ffmpeg와 numpy가 있어야 한다.
import json, os, subprocess, sys
import numpy as np

SR = 44100
GAP = 0.25  # 소리 사이 빈 칸 (초)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'

KP = 'Starter-Kit-3D-Platformer/sounds/'
KR = 'Starter-Kit-Racing/audio/'
KC = 'Starter-Kit-City-Builder/sounds/'
DB = 'dogblocks/sounds/'
MC = 'mc2/mods/ENTITIES/mobs_mc/sounds/'
MT = 'mtg/mods/default/sounds/'
PA = 'pa28/sounds/'
AU = 'airutils/sounds/'

# 이름: [(파일, 고르기), ...]. 고르기: None(전부), ('split',)(조용한 틈으로 나눈 조각마다), ('loud', 길이)(가장 큰 부분), ('seg', 시작, 길이)
# 소리마다 끝을 부드럽게 줄이는 길이(fade)와 크기(rms: 0.05초 창의 가장 큰 RMS를 이 dBFS로).
# 크기는 휴대폰·태블릿 스피커가 내는 높이(400Hz 위)에서 잰다 (2026-12-09: 낮은 소리가 많은 소리가 휴대폰에서 작게 들렸다).
# hp: 이 높이 아래의 낮은 울림을 던다 (기본 90Hz. '뽁', '톡'처럼 쿵 하는 바닥 소리가 섞인 것은 더 높게)
CLIPS = {
    'jump': dict(src=[(KP + 'jump.ogg', None)], rms=-14),
    'land': dict(src=[(KP + 'land.ogg', None)], rms=-14, hp=200),
    'coin': dict(src=[(KP + 'coin.ogg', None)], rms=-14),
    'step': dict(src=[(KP + 'walking.ogg', ('split',))], rms=-14, hp=200),
    'sand': dict(src=[(MT + f'default_sand_footstep.{i}.ogg', None) for i in (1, 2, 3)], rms=-14),
    'pop': dict(src=[(KC + f'placement-{c}.ogg', None) for c in 'abcd'], rms=-14, hp=250),
    'crash': dict(src=[(KR + 'impact.ogg', None)], rms=-14, fade=0.12, hp=150),
    'dig': dict(src=[(MT + f'default_gravel_dig.{i}.ogg', None) for i in (1, 2)], rms=-14),
    'splash': dict(src=[(MT + f'default_water_footstep.{i}.ogg', ('loud', 0.55)) for i in (1, 2, 3)], rms=-14, fade=0.18, fadein=0.03),
    'woof': dict(src=[(DB + f'dogblocks_lb.{i}.ogg', None) for i in (0, 1, 2, 3)], rms=-14),
    'meow': dict(src=[(MC + 'mobs_mc_cat_idle.1.ogg', None)], rms=-14, fade=0.06),
    'purr': dict(src=[(MC + 'mobs_mc_cat_idle.2.ogg', ('loud', 1.4))], rms=-14, fade=0.3, fadein=0.12),
    'chick': dict(src=[(MC + 'mobs_mc_chicken_child.ogg', None)], rms=-14),
    'parrot': dict(src=[(MC + 'mobs_mc_parrot_random.2.ogg', None), (MC + 'mobs_mc_parrot_random.1.ogg', ('seg', 0.0, 0.58))], rms=-14, fade=0.06),
    'sniff': dict(src=[(MC + f'mobs_mc_rabbit_random.{i}.ogg', None) for i in (1, 2, 3, 4)], rms=-14),
    # 곰 으르렁 녹음은 소리가 거의 다 200Hz 아래라 휴대폰·태블릿 스피커로는 잘 안 들린다 (2026-12-09 목사님: '티라노 크아앙 소리가 잘 안 들리네').
    # 그래서 아주 낮은 소리를 덜고 살짝 찌그러뜨려 스피커가 내는 높이(300~2500Hz)에 배음을 만들고, 그 높이에서 잰 크기로 맞춘다 (proc 'roar', phone)
    'growl': dict(src=[(MC + f'mobs_mc_bear_growl.{i}.ogg', ('loud', 1.3)) for i in (1, 2, 3)], rms=-14, fade=0.3, fadein=0.06, proc='roar'),
    'eat': dict(src=[(MC + 'mobs_mc_animal_eat_generic.ogg', None)], rms=-14),
}

# 엔진 소리 (2026-12-09 목사님: '자동차 소리와 비행기 소리도 좀 제대로 해 보자').
# 녹음에서 한 바퀴(len초 안팎, 엔진이 한 번 터지는 박자에 맞춰 이음매가 가장 비슷한 길이)를 잘라, 끝을 앞과 겹쳐(xf초) 이음매 없이 되풀이되게 만든다.
# js/sound.js의 engine()이 이 한 바퀴를 끝없이 돌리며 빠르기에 따라 높낮이와 크기를 바꾼다.
# 파일에는 [한 바퀴 끝 pad초][한 바퀴][한 바퀴 앞 pad초]로 넣는다 (mp3로 줄일 때 이음매 둘레가 뭉개지지 않게). 자리표 loops: [시작, 길이, pad, 한 바퀴 길이]
# at: 자를 곳을 찾기 시작할 자리(초). whole: 파일 전체가 이미 한 바퀴인 짧은 녹음
LOOPS = {
    'eng_car': dict(src=KR + 'engine.ogg', at=1.0, len=2.0, rms=-17, hp=110, boost=0.8),
    'eng_moto': dict(src=KR + 'engine-motorcycle.ogg', at=1.0, len=2.0, rms=-17, hp=110, boost=0.8),
    # 경비행기 엔진: 낮은 울림(pa28)은 휴대폰에서 거의 안 들려서 으르렁처럼 배음을 만든다. 프로펠러 붕붕 소리(airutils)는 그대로
    'eng_prop': dict(src=PA + 'pa28_engine.ogg', whole=True, rms=-17, proc='roar'),
    'eng_buzz': dict(src=AU + 'airutils_engine.ogg', whole=True, rms=-17, hp=150),
}
LOOP_PAD = 0.06
LOOP_XF = 0.04


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    return x - x.mean()


def win_rms(x, w=int(0.05 * SR)):
    if len(x) <= w:
        return np.array([np.sqrt(np.mean(x ** 2))])
    c = np.cumsum(np.concatenate([[0], x ** 2]))
    return np.sqrt((c[w:] - c[:-w]) / w)


def filt(x, H):
    # 주파수 응답 H(f)로 거른다 (짧은 소리라 한 번에 FFT로)
    n = 1 << int(np.ceil(np.log2(len(x) + SR // 10)))
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(X * H(np.maximum(f, 1.0)), n)[:len(x)]


def highpass(x, fc, order=2):
    return filt(x, lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * order)))


def phone_view(x):
    # 휴대폰·태블릿 작은 스피커가 내는 소리만 (400Hz 아래를 거의 못 낸다)
    return highpass(x, 400, 2)


def roar(x):
    # 아주 낮은 소리를 덜고(220Hz 아래), 살짝 찌그러뜨려 배음을 만들고, 500~2500Hz를 키운 뒤, 남은 낮은 울림(150Hz 아래)을 한 번 더 던다
    y = highpass(x, 220, 3)
    y = y / max(1e-9, np.abs(y).max())
    y = np.tanh(4.0 * y) / np.tanh(4.0)
    band = filt(y, lambda f: 1 / np.sqrt(1 + (500 / f) ** 4) / np.sqrt(1 + (f / 2500) ** 4))
    return highpass(y + 1.5 * band, 150, 2)


def trim(x, rel_db=-45):
    # 앞뒤의 조용한 부분을 자른다 (가장 큰 소리보다 rel_db 아래). 앞에는 5ms를 남긴다
    e = np.abs(x)
    thr = e.max() * 10 ** (rel_db / 20)
    idx = np.where(e > thr)[0]
    if not len(idx):
        return x
    a = max(0, idx[0] - int(0.005 * SR))
    b = min(len(x), idx[-1] + int(0.01 * SR))
    return x[a:b]


def split(x, gap=0.06, rel_db=-30):
    # 조용한 틈(gap초 넘게 rel_db 아래)으로 나눈다 (발소리 여러 걸음이 든 파일)
    e = win_rms(x, int(0.01 * SR))
    thr = e.max() * 10 ** (rel_db / 20)
    on = e > thr
    parts, start, quiet = [], None, 0
    for i, v in enumerate(on):
        if v:
            if start is None:
                start = i
            quiet = 0
        elif start is not None:
            quiet += 1
            if quiet > gap * SR:
                parts.append((start, i - quiet + int(0.02 * SR)))
                start, quiet = None, 0
    if start is not None:
        parts.append((start, len(x)))
    return [x[max(0, a - int(0.004 * SR)):b] for a, b in parts if b - a > 0.03 * SR]


def pick(x, how):
    if how is None:
        return [trim(x)]
    if how[0] == 'split':
        return [trim(p) for p in split(x)]
    if how[0] == 'seg':
        a = int(how[1] * SR)
        return [trim(x[a:a + int(how[2] * SR)])]
    if how[0] == 'loud':  # 가장 큰 부분 (길이 how[1]초)
        n = int(how[1] * SR)
        if len(x) <= n:
            return [trim(x)]
        e = win_rms(x, n)
        a = int(np.argmax(e))
        return [x[a:a + n]]
    raise ValueError(how)


def shape(x, rms_db, fade=0.02, fadein=0.002, proc=None, hp=90):
    x = roar(x) if proc == 'roar' else highpass(x, hp, 2)
    fi, fo = max(1, int(fadein * SR)), max(1, int(fade * SR))
    fi, fo = min(fi, len(x) // 3), min(fo, len(x) // 2)
    x[:fi] *= np.linspace(0, 1, fi)
    x[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    g = 10 ** (rms_db / 20) / max(1e-9, win_rms(phone_view(x)).max())
    g = min(g, 0.95 / max(1e-9, np.abs(x).max()))  # 깨지지 않게
    return x * g


def brighten(x, hp, boost):
    # 낮은 울림을 덜고, 휴대폰이 잘 내는 높이(400~2500Hz)를 boost만큼 더한다
    y = highpass(x, hp, 2)
    if boost:
        y = y + boost * filt(y, lambda f: 1 / np.sqrt(1 + (400 / f) ** 4) / np.sqrt(1 + (f / 2500) ** 4))
    return y


def make_loop(x, c):
    xf = int(LOOP_XF * SR)
    if c.get('whole'):
        a, L = 0, len(x) - xf
    else:
        # 이음매 찾기: 시작 둘레 0.08초와 가장 비슷하게 생긴 자리를 len±0.25초 안에서 고른다
        a, w = int(c['at'] * SR), int(0.08 * SR)
        ref = x[a + xf:a + xf + w]
        best, L = -2, int(c['len'] * SR)
        for cand in range(int((c['len'] - 0.25) * SR), int((c['len'] + 0.25) * SR), 8):
            seg = x[a + xf + cand:a + xf + cand + w]
            r = float(np.dot(ref, seg) / (np.linalg.norm(ref) * np.linalg.norm(seg) + 1e-9))
            if r > best:
                best, L = r, cand
        print(f'  loop seam match {best:.3f} at {L / SR:.3f}s')
    body = x[a + xf:a + xf + L].copy()
    # 끝 xf를 한 바퀴 바로 앞 소리와 겹친다 (같은 힘으로 바뀌게)
    k = np.linspace(0, 1, xf)
    body[-xf:] = body[-xf:] * np.cos(k * np.pi / 2) + x[a:a + xf] * np.sin(k * np.pi / 2)
    return body


def main():
    pieces, table = [], {}
    t = GAP
    for name, c in CLIPS.items():
        table[name] = []
        for path, how in c['src']:
            for part in pick(load(os.path.join(SRC, path)), how):
                y = shape(part, c['rms'], c.get('fade', 0.02), c.get('fadein', 0.002), c.get('proc'), c.get('hp', 90))
                pieces.append(np.zeros(int(GAP * SR)))
                pieces.append(y)
                table[name].append([round(t, 4), round(len(y) / SR, 4)])
                t += len(y) / SR + GAP
    loops = {}
    pad = int(LOOP_PAD * SR)
    for name, c in LOOPS.items():
        x = load(os.path.join(SRC, c['src']))
        x = roar(x) if c.get('proc') == 'roar' else brighten(x, c.get('hp', 90), c.get('boost', 0))
        body = make_loop(x, c)
        g = 10 ** (c['rms'] / 20) / max(1e-9, win_rms(phone_view(np.tile(body, 3))).max())
        body = body * min(g, 0.95 / max(1e-9, np.abs(body).max()))
        piece = np.concatenate([body[-pad:], body, body[:pad]])
        pieces.append(np.zeros(int(GAP * SR)))
        pieces.append(piece)
        loops[name] = [round(t, 6), round(len(piece) / SR, 6), round(pad / SR, 6), round(len(body) / SR, 6)]
        t += len(piece) / SR + GAP
    pieces.append(np.zeros(int(GAP * SR)))
    allx = np.concatenate(pieces).astype(np.float32)
    out = os.path.join(ROOT, 'audio')
    tmp = os.path.join(out, '_sfx.f32')
    allx.tofile(tmp)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '96k', os.path.join(out, 'sfx.mp3')], check=True)
    os.remove(tmp)
    onset = int(np.argmax(np.abs(allx) > 0.01)) / SR  # 첫 소리 자리 (js/sound.js가 mp3를 푼 뒤 어긋남을 맞춘다)
    json.dump({'gap': GAP, 'onset': round(onset, 5), 'clips': table, 'loops': loops}, open(os.path.join(out, 'sfx.json'), 'w'), separators=(',', ':'))
    print('sfx.mp3', round(len(allx) / SR, 2), 's,', sum(len(v) for v in table.values()), 'clips,', os.path.getsize(os.path.join(out, 'sfx.mp3')) // 1024, 'KB')
    for k, v in table.items():
        print(f'  {k}: {len(v)} x', ', '.join(f'{d:.2f}s' for _, d in v))
    for k, v in loops.items():
        print(f'  {k}: loop {v[3]:.3f}s')


main()
