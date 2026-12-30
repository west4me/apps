# python3 bark.py : draws three kinds of bark (9 furrowed hemlock and spruce, 10 stringy cedar, 11 pale alder) and adds them under the first nine
# pictures in tex/ground_c.webp and tex/ground_n.webp. Every picture repeats without a seam. Run ground.py first if the ground changed.
import numpy as np
from PIL import Image
N = 1024; f = np.fft.fftfreq(N) * N; fy, fx = f[:, None], f[None]; rng = np.random.default_rng(5); yy, xx = np.mgrid[0:N, 0:N]
def noise(size, tall=1., slope=1.2):                                  # soft noise with blobs `size` px wide and `tall` times as high, about -1 to 1
    k = np.hypot(fx * size / N, fy * size * tall / N); a = np.fft.fft2(rng.normal(size=(N, N))) * np.where(k < 1, k ** .5, 1) / (1 + k ** 2) ** slope * np.exp(-(k / 9) ** 2); h = np.fft.ifft2(a).real; return h / h.std() / 2
def warp(h, dx, dy): x, y = xx + dx, yy + dy; i, j = np.floor(x).astype(int), np.floor(y).astype(int); a, b = x - i, y - j; g = lambda p, q: h[(j + q) % N, (i + p) % N]; return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
blur = lambda h, s: np.fft.ifft2(np.fft.fft2(h) * np.exp(-2 * np.pi ** 2 * s * s * (fx ** 2 + fy ** 2) / N ** 2)).real
mix = lambda a, b, t: a + (b - a) * t[..., None]
def furrow():
    w = noise(90, 1.5) * 26; p = np.abs(warp(noise(74, 5.5, 1.5), w, 0)); q = np.abs(warp(noise(58, 1.1, 1.5), w * .7, w)); a, b = sm(.0, .34, p), sm(.0, .2, q)
    plate = a * (.55 + .45 * b); flake = np.abs(warp(noise(22, 2.2, 1.4), w * .4, 0)); h = plate + .16 * sm(0, .3, flake) * plate + .1 * noise(9, 2.5) + .05 * noise(4) + .16 * noise(120, 2)
    c = mix(np.array([.035, .022, .016]), np.array([.17, .125, .095]), sm(.1, .62, plate)); c = mix(c, np.array([.27, .235, .205]), sm(.72, 1.2, h) * .8); c = mix(c, np.array([.2, .115, .07]), sm(.2, .9, noise(60, 3)) * .5 * plate)
    l = sm(.35, .75, noise(46) + .35 * noise(12)) * sm(.45, .9, plate); return h, mix(c, np.array([.33, .36, .29]), l * .55), 11
def string():
    w = noise(150, 3) * 18; p = np.abs(warp(noise(40, 16, 1.5), w, 0)); q = np.abs(warp(noise(15, 26, 1.4), w * .8, 0)); a, b = sm(0, .3, p), sm(0, .36, q); h = a * .7 + b * .32 * (.4 + .6 * a) + .1 * noise(5, 14) + .12 * noise(90, 4)
    c = mix(np.array([.045, .022, .014]), np.array([.22, .125, .08]), sm(.15, .95, h)); c = mix(c, np.array([.32, .265, .22]), sm(.55, 1.15, h + .35 * noise(70, 5)) * .75); return h, c, 9
def pale():
    w = noise(120) * 10; len_ = warp(noise(16, .22, 1.6), 0, w); s = sm(.75, 1.05, len_); lump = noise(150, 1.4); h = .5 + .13 * lump + .05 * noise(7) + .12 * s
    c = mix(np.array([.24, .225, .195]), np.array([.36, .345, .31]), sm(-.6, .6, noise(80) + .4 * noise(14))); c = mix(c, np.array([.56, .56, .52]), sm(.3, .5, noise(110, .8) + .22 * noise(16)) * .75); c = mix(c, np.array([.17, .19, .11]), sm(.45, .8, noise(70)) * .55); return h, mix(c, np.array([.09, .07, .055]), s * .75), 7
C, H = [], []
for make in (furrow, string, pale):
    h, c, k = make(); ao = np.clip(1 + .9 * np.minimum(h - blur(h, 14), .1) + .8 * np.minimum(h - blur(h, 4), .1), .25, 1.2); c = np.clip(c * ao[..., None], 0, 1); g = blur(h, 1.2) * k; x, y = (np.roll(g, 1, 1) - np.roll(g, -1, 1)) / 2, (np.roll(g, 1, 0) - np.roll(g, -1, 0)) / 2; l = np.sqrt(x * x + y * y + 1)
    a, b = np.percentile(h, [1, 99.5]); d = lambda z: z.reshape(512, 2, 512, 2, -1).mean((1, 3)); C.append(np.clip(np.where(d(c) < .0031308, d(c) * 12.92, 1.055 * d(c) ** (1 / 2.4) - .055), 0, 1)); H.append(d(np.dstack([x / l * .5 + .5, -y / l * .5 + .5, np.clip((h - a) / (b - a), 0, 1)])))
for new, p, q in ((C, '../tex/ground_c.webp', 82), (H, '../tex/ground_n.webp', 84)):
    old = np.asarray(Image.open(p).convert('RGB'))[:9 * 512]; Image.fromarray(np.vstack([old, (np.vstack(new) * 255 + .5).astype(np.uint8)])).save(p, quality=q, method=6)
