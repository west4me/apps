# python3 ground.py TILES OLD_COLOR OLD_NORMAL : packs the photographed tiles (see ground.mjs) and the four older drawn ones into the ground textures.
# Color has the soft shade between things baked in. The normal picture keeps slope in red and green, and height in blue.
import sys, numpy as np
from PIL import Image
D, OC, ON = sys.argv[1:4]; N = 512; f = np.fft.fftfreq(N) ; F2 = f[:, None] ** 2 + f[None] ** 2
blur = lambda h, s: np.fft.ifft2(np.fft.fft2(h) * np.exp(-2 * np.pi ** 2 * s * s * F2)).real
load = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(np.float64) / 255
down = lambda a: a.reshape(N, a.shape[0] // N, N, a.shape[0] // N, -1).mean((1, 3))
def shade(h): return np.clip(1 + sum(k * np.minimum(h - blur(h, s), .012) for s, k in ((2, 26), (6, 18), (16, 9))), .22, 1.25)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def tall(h): h = h - blur(h, 60); a, b = np.percentile(h, [1, 99.5]); return np.clip((h - a) / (b - a), 0, 1)
oc, on = load(OC), load(ON); C, H = [], []
def old(i):
    c, n = oc[i * N:i * N + N], on[i * N:i * N + N]; gx, g = -(n[..., 0] * 2 - 1), n[..., 1] * 2 - 1; fx, fy = f[None, :], f[:, None]; q = F2.copy(); q[0, 0] = 1; e = lambda s: np.abs(np.fft.fft2(gx) * fy - np.fft.fft2(g * s) * fx).sum(); s = 1 if e(1) < e(-1) else -1; print('older', i, 'green is', 'up' if s > 0 else 'down')
    h = np.fft.ifft2((np.fft.fft2(gx) * fx + np.fft.fft2(g * s) * fy) / (2j * np.pi * q)).real; n = np.dstack([n[..., 0], g * s * .5 + .5]); C.append(c); H.append(np.dstack([n[..., 0], n[..., 1], tall(h)]))
def new(k, up=1.):
    c = down(load(f'{D}/{k}_c.png') ** 2); n = down(load(f'{D}/{k}_n.png') * 2 - 1); r = np.asarray(Image.open(f'{D}/{k}_h.png').convert('RGB')).astype(np.float64); h = down((r[..., :1] + r[..., 1:2] / 255) / 256)[..., 0] / 4
    s = shade(h); c = srgb(c * s[..., None] * up); L = n[..., 1].clip(.25); x, z = n[..., 0] / L, n[..., 2] / L; l = np.sqrt(x * x + z * z + 1); C.append(c); H.append(np.dstack([x / l * .5 + .5, -z / l * .5 + .5, tall(h)])); print(k, (c ** 2.2).mean((0, 1)).round(3))
new('moss', 1); new('duff', 1); old(2); old(3); old(4); old(5); new('grass', 1); new('bog', 1); new('gravel', 1)
for a, p, q in ((C, '../tex/ground_c.webp', 80), (H, '../tex/ground_n.webp', 82)): Image.fromarray((np.vstack(a) * 255 + .5).clip(0, 255).astype(np.uint8)).save(p, quality=q, method=6)
