# python3 scans.py SCANS : replaces nine of the twelve ground pictures with photo scans of real moss, bark, rock and gravel. Run it after ground.py and bark.py.
# SCANS holds NAME_Color.jpg, NAME_NormalGL.jpg, NAME_Displacement.jpg and NAME_AmbientOcclusion.jpg, 1K, from ambientcg.com and polyhaven.com (all CC0, free for any use).
import os, sys, numpy as np
from PIL import Image
D, N = sys.argv[1], 512; C, G = '../tex/ground_c.webp', '../tex/ground_n.webp'
# layer: scan, how much of its own hue to keep, contrast, depth
USE = {0: ('Moss003', .75, .92, 1.5), 1: ('Ground048', .8, 1.15, 1.3), 2: ('Rock030', .5, 1.15, 1.6), 4: ('ganges_river_pebbles', .8, 1.05, 1.4), 6: ('Grass004', .7, 1.1, 1.2), 8: ('rocky_trail', .35, 1.15, 1.6), 9: ('Bark001', .7, 1., 1.3), 10: ('chinese_cedar_bark', .8, 1.2, 2.), 11: ('Bark007', .35, 1.2, 1.6)}
f = np.fft.fftfreq(N); F2 = f[:, None] ** 2 + f[None] ** 2; blur = lambda h, s: np.fft.ifft2(np.fft.fft2(h) * np.exp(-2 * np.pi ** 2 * s * s * F2)).real
load = lambda p, m='RGB': np.asarray(Image.open(p).convert(m).resize((N, N), Image.LANCZOS)).astype(float) / 255
lin = lambda c: np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
gray = lambda h: h - h.min() if h.max() == h.min() else (h - np.percentile(h, 1)) / (np.percentile(h, 99.5) - np.percentile(h, 1))
c0, g0 = (np.asarray(Image.open(p).convert('RGB')).astype(float) / 255 for p in (C, G)); c0, g0 = c0.copy(), g0.copy(); W = np.array([.2126, .7152, .0722])
for i, (k, hue, con, deep) in USE.items():
    s = slice(i * N, i * N + N); c = lin(load(f'{D}/{k}_Color.jpg')); was = lin(c0[s]).mean((0, 1)); l = c @ W
    low = blur(l, 50) / l.mean(); c = c / low[..., None] ** .8                                  # even out big light and dark patches, which would show as a repeat
    m = c.mean((0, 1)); l = c @ W; c = (l / l.mean())[..., None] ** (1 - hue) * (c / m) ** hue * was                      # keep the average color the shaders were tuned for
    q = f'{D}/{k}_AmbientOcclusion.jpg'; ao = load(q, 'L') if os.path.exists(q) else np.ones((N, N)); c = np.clip(c, 0, None); l = np.clip((c @ W) / (was @ W), 1e-4, None); c *= (l ** (con - 1))[..., None] * (ao / ao.mean())[..., None] ** .7; c *= was / np.clip(c, 0, 1).mean((0, 1))
    n = load(f'{D}/{k}_NormalGL.jpg') * 2 - 1; xy = n[..., :2] / n[..., 2:].clip(.2) * deep; xy /= np.sqrt((xy ** 2).sum(-1, keepdims=True) + 1)
    h = Image.open(f'{D}/{k}_Displacement.jpg'); h = np.asarray(h.convert('F') if h.mode.startswith('I') or h.mode == 'F' else h.convert('L')).astype(float); h = np.asarray(Image.fromarray(h.astype(np.float32)).resize((N, N), Image.LANCZOS)); h = np.clip(gray(h - .6 * blur(h, 60)), 0, 1)
    c0[s] = srgb(np.clip(c, 0, 1)); g0[s] = np.dstack([xy * .5 + .5, h]); print(i, k, was.round(3))
for a, p, q in ((c0, C, 84), (g0, G, 84)): Image.fromarray((a.clip(0, 1) * 255 + .5).astype(np.uint8)).save(p, quality=q, method=6)
