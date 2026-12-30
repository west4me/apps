# Cuts the recordings used by sound.js: evens the loudness, makes seamless loops, and packs short sounds into one file.
# python3 sounds.py FOLDER, where FOLDER holds the originals under the names used below. Needs numpy and ffmpeg.
import sys, os, json, subprocess, glob
import numpy as np
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'snd'); os.makedirs(OUT, exist_ok=True); SR = 32000
def read(n, lo=0, hi=0):
    f = glob.glob(f'{SRC}/{n}.*')[0]; F = ([f'highpass=f={lo}'] if lo else []) + ([f'lowpass=f={hi}'] if hi else [])
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR)] + (['-af', ','.join(F)] if F else []) + ['-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(b, 'float32').copy()
def save(n, x, q):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', q, f'{OUT}/{n}.mp3'], input=np.clip(x, -.98, .98).astype('float32').tobytes(), check=True); print(n, round(len(x) / SR, 1), 's', os.path.getsize(f'{OUT}/{n}.mp3') >> 10, 'KB')
rms = lambda x: float(np.sqrt(np.mean(x * x)) + 1e-9)
def steady(x, sec):                                  # the calmest stretch: no knocks, voices or bumps
    n = int(sec * SR); h = SR // 4; e = np.array([rms(x[i:i + h]) for i in range(0, len(x) - h, h)]); p = np.array([np.abs(x[i:i + h]).max() for i in range(0, len(x) - h, h)]); w = min(len(e) - 1, n // h); best = min(range(0, max(1, len(e) - w), 2), key=lambda i: e[i:i + w].std() / e[i:i + w].mean() + .15 * p[i:i + w].max() / e[i:i + w].mean()); return x[best * h:best * h + n]
def loop(n, src, sec, level, a=None, lo=40, hi=0, q='64k', wrap=1.5):
    x = read(src, lo, hi); fade = int(wrap * SR); x = steady(x, sec + wrap) if a is None else x[int(a * SR):int((a + sec + wrap) * SR)]; L = len(x) - fade; t = np.linspace(0, np.pi / 2, fade); y = x[:L].copy(); y[:fade] = x[:fade] * np.sin(t) + x[L:L + fade] * np.cos(t); y *= level / rms(y); k = np.abs(y).max(); y = y if k < .95 else np.tanh(y * 1.1) / 1.1
    w = int(.3 * SR); save(n, np.concatenate([y[-w // 2:], y, y[:w]]), q); return L / SR
def shot(n, a=None, b=None, lo=60, hi=0, level=.12, cap=.9):  # one sound, trimmed to where it starts and dies away
    x = read(n, lo, hi); x = x if a is None else x[int(a * SR):int(b * SR)]; h = SR // 200; e = np.array([np.abs(x[i:i + h]).max() for i in range(0, len(x), h)]); on = np.nonzero(e > e.max() * .06)[0]; x = x[on[0] * h:(on[-1] + 6) * h].copy(); k = SR // 500; x[:k] *= np.linspace(0, 1, k); f = min(len(x) // 3, SR // 12); x[-f:] *= np.linspace(1, 0, f) ** 2
    w = np.sort(np.abs(x))[-max(1, len(x) // 5):]; return x * min(level / rms(w) * 2, cap / np.abs(x).max())
def pops(n, k):                                      # the sharpest cracks in a fire
    x = read(n, 500); h = SR // 50; e = np.array([np.abs(x[i:i + h]).max() for i in range(0, len(x) - h, h)]); out = []
    for i in np.argsort(-e):
        if len(out) < k and all(abs(i - j) > 12 for j in out) and 3 < i < len(e) - 12: out.append(i)
    r = []
    for i in out: y = x[i * h - SR // 100:i * h + SR // 9].copy(); y *= np.exp(-np.linspace(0, 5, len(y))); r.append(y / np.abs(y).max() * .7)
    return r
def many(p, **k): return [shot(os.path.splitext(os.path.basename(f))[0], **k) for f in sorted(glob.glob(f'{SRC}/{p}.*'))]
have = lambda n: bool(glob.glob(f'{SRC}/{n}.*'))
S = {
    'thud': many('default_dirt_footstep.*', level=.16) + many('default_place_node.*', level=.16, hi=2500), 'knock': many('default_wood_footstep.*') + many('default_dug_node.*'), 'snap': many('default_dig_choppy.*', level=.14),
    'step': many('default_grass_footstep.*', level=.1), 'gravel': many('default_gravel_footstep.*'), 'snow': many('default_snow_footstep.*'), 'splash': many('default_water_footstep.*', level=.14), 'rustle': many('default_dig_snappy') + many('default_sand_footstep.*', level=.08, hi=7000) + many('default_grass_footstep.*', level=.1, lo=400),
    'crackle': pops('fireplace', 9), 'eagle': [shot('eagle1', lo=700, level=.2)], 'raven': [shot('raven1', .3, 1.2, lo=250, hi=6000, level=.2), shot('raven1', 3.35, 5.4, lo=250, hi=6000, level=.2)] + [shot('raven2', 3.8, 9, lo=250, level=.2)] }
S.update({'cord': [shot('saw', 0, .3, lo=80, level=.1)], 'crack': [shot('treecrack', a, b, level=.13) for a, b in ((0, .3), (.33, .5), (.54, .68), (.7, .95), (1.15, 1.3), (1.5, 1.72))], 'fall': [np.concatenate([0 * np.zeros(1), shot('treefall', level=.26)]), shot('treecrack', .95, 2.35, level=.2)]})
CUT = {'loon1': (0, 9), 'gull1': (0, 6), 'thrush1': (0, 8), 'jay1': (0, 5)}
for k, n, lo in (('jay', 'jay1', 600), ('gull', 'gull1', 400), ('loon', 'loon1', 300), ('thrush', 'thrush1', 1200)):
    if have(n): S[k] = [shot(n, *CUT[n], lo=lo, level=.2)]
LOOPS = { 'wind': loop('wind', 'wind', 12, .11, lo=60, hi=5000), 'rain': loop('rain', 'rain', 22, .09, lo=120), 'brook': loop('brook', 'stream', 20, .1, lo=90), 'engine': loop('engine', 'engine', 2.4, .16, a=0, lo=30, hi=6000, wrap=.08), }
def lay(srcs, sec, level, n, name, lo=60):           # short recordings laid end over end into one long steady one
    R = np.random.default_rng(3); L = int(sec * SR); y = np.zeros(L); xs = [read(s, lo) for s in srcs]
    for i in range(n): x = xs[i % len(xs)]; m = min(len(x), L); x = x[:m] * np.sin(np.linspace(0, np.pi, m)) ** .7; at = int((i + .4 * R.random()) / n * L); ix = (at + np.arange(m)) % L; y[ix] += x * (.8 + .4 * R.random())
    y *= level / rms(y); y = np.tanh(y * 1.1) / 1.1; w = int(.3 * SR); save(name, np.concatenate([y[-w // 2:], y, y[:w]]), '56k'); return L / SR
LOOPS['saw'] = loop('saw', 'saw', 1.15, .16, a=.58, lo=60, hi=9000, wrap=.25); LOOPS['lap'] = lay([f'env_sounds_water.{i}' for i in (1, 2, 3, 4)], 18, .1, 8, 'lap'); LOOPS['gravel'] = loop('gravel', 'gravel', 2.6, .12, a=0, lo=80, wrap=.12)
out, at, T = [np.zeros(SR // 5)], .2, {}
for k, L in S.items():
    T[k] = []
    for x in L: T[k].append([round(at, 3), round(len(x) / SR, 3)]); out += [x, np.zeros(int(.25 * SR))]; at += len(x) / SR + int(.25 * SR) / SR
save('shots', np.concatenate(out), '80k'); json.dump({'loops': {k: round(v, 4) for k, v in LOOPS.items()}, 'shots': T}, open(f'{OUT}/list.json', 'w'), separators=(',', ':')); print({k: len(v) for k, v in T.items()})
