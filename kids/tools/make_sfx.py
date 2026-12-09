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

# 이름: [(파일, 고르기), ...]. 고르기: None(전부), ('split',)(조용한 틈으로 나눈 조각마다), ('loud', 길이)(가장 큰 부분), ('seg', 시작, 길이)
# 소리마다 끝을 부드럽게 줄이는 길이(fade)와 크기(rms: 0.05초 창의 가장 큰 RMS를 이 dBFS로)
CLIPS = {
    'jump': dict(src=[(KP + 'jump.ogg', None)], rms=-14),
    'land': dict(src=[(KP + 'land.ogg', None)], rms=-14),
    'coin': dict(src=[(KP + 'coin.ogg', None)], rms=-14),
    'step': dict(src=[(KP + 'walking.ogg', ('split',))], rms=-14),
    'sand': dict(src=[(MT + f'default_sand_footstep.{i}.ogg', None) for i in (1, 2, 3)], rms=-14),
    'pop': dict(src=[(KC + f'placement-{c}.ogg', None) for c in 'abcd'], rms=-14),
    'click': dict(src=[(KC + 'rotate.ogg', None)], rms=-14, fade=0.008),
    'crash': dict(src=[(KR + 'impact.ogg', None)], rms=-14, fade=0.12),
    'dig': dict(src=[(MT + f'default_gravel_dig.{i}.ogg', None) for i in (1, 2)], rms=-14),
    'splash': dict(src=[(MT + f'default_water_footstep.{i}.ogg', ('loud', 0.55)) for i in (1, 2, 3)], rms=-14, fade=0.18, fadein=0.03),
    'woof': dict(src=[(DB + f'dogblocks_lb.{i}.ogg', None) for i in (0, 1, 2, 3)], rms=-14),
    'meow': dict(src=[(MC + 'mobs_mc_cat_idle.1.ogg', None)], rms=-14, fade=0.06),
    'purr': dict(src=[(MC + 'mobs_mc_cat_idle.2.ogg', ('loud', 1.4))], rms=-14, fade=0.3, fadein=0.12),
    'chick': dict(src=[(MC + 'mobs_mc_chicken_child.ogg', None)], rms=-14),
    'parrot': dict(src=[(MC + 'mobs_mc_parrot_random.2.ogg', None), (MC + 'mobs_mc_parrot_random.1.ogg', ('seg', 0.0, 0.58))], rms=-14, fade=0.06),
    'sniff': dict(src=[(MC + f'mobs_mc_rabbit_random.{i}.ogg', None) for i in (1, 2, 3, 4)], rms=-14),
    'growl': dict(src=[(MC + f'mobs_mc_bear_growl.{i}.ogg', ('loud', 1.3)) for i in (1, 2, 3)], rms=-14, fade=0.3, fadein=0.06),
    'eat': dict(src=[(MC + 'mobs_mc_animal_eat_generic.ogg', None)], rms=-14),
}


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    return x - x.mean()


def win_rms(x, w=int(0.05 * SR)):
    if len(x) < w:
        return np.array([np.sqrt(np.mean(x ** 2))])
    c = np.cumsum(np.concatenate([[0], x ** 2]))
    return np.sqrt((c[w:] - c[:-w]) / w)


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


def shape(x, rms_db, fade=0.02, fadein=0.002):
    x = x.copy()
    fi, fo = max(1, int(fadein * SR)), max(1, int(fade * SR))
    fi, fo = min(fi, len(x) // 3), min(fo, len(x) // 2)
    x[:fi] *= np.linspace(0, 1, fi)
    x[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    g = 10 ** (rms_db / 20) / max(1e-9, win_rms(x).max())
    g = min(g, 0.95 / max(1e-9, np.abs(x).max()))  # 깨지지 않게
    return x * g


def main():
    pieces, table = [], {}
    t = GAP
    for name, c in CLIPS.items():
        table[name] = []
        for path, how in c['src']:
            for part in pick(load(os.path.join(SRC, path)), how):
                y = shape(part, c['rms'], c.get('fade', 0.02), c.get('fadein', 0.002))
                pieces.append(np.zeros(int(GAP * SR)))
                pieces.append(y)
                table[name].append([round(t, 4), round(len(y) / SR, 4)])
                t += len(y) / SR + GAP
    pieces.append(np.zeros(int(GAP * SR)))
    allx = np.concatenate(pieces).astype(np.float32)
    out = os.path.join(ROOT, 'audio')
    tmp = os.path.join(out, '_sfx.f32')
    allx.tofile(tmp)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '96k', os.path.join(out, 'sfx.mp3')], check=True)
    os.remove(tmp)
    onset = int(np.argmax(np.abs(allx) > 0.01)) / SR  # 첫 소리 자리 (js/sound.js가 mp3를 푼 뒤 어긋남을 맞춘다)
    json.dump({'gap': GAP, 'onset': round(onset, 5), 'clips': table}, open(os.path.join(out, 'sfx.json'), 'w'), separators=(',', ':'))
    print('sfx.mp3', round(len(allx) / SR, 2), 's,', sum(len(v) for v in table.values()), 'clips,', os.path.getsize(os.path.join(out, 'sfx.mp3')) // 1024, 'KB')
    for k, v in table.items():
        print(f'  {k}: {len(v)} x', ', '.join(f'{d:.2f}s' for _, d in v))


main()
