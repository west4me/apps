# Builds tex/twigs.webp, the sheet of twigs, leaves and fronds that near trees and brush are made of.
# Every leaf is a photo scan from Poly Haven (CC0): fir_tree_01, shrub_01, tree_small_02, island_tree_02, fern_02, nettle_plant.
# python3 leaves.py FOLDER, where FOLDER holds NAME_d.jpg (color) and NAME_a.png (cutout) for each, at 2K.
import sys, math, random, glob, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = sys.argv[1]; S = 512; HERE = os.path.dirname(os.path.abspath(__file__)); R = random.Random(4); K = 2048 / 500
def load(n):
    d = Image.open(f'{SRC}/{n}_d.jpg').convert('RGB'); a = np.asarray(Image.open(f'{SRC}/{n}_a.png')).astype(float)
    if a.ndim > 2: a = a[..., 0]
    a = a / (65535 if a.max() > 255 else 255); a = np.clip((a - .45) * 6, 0, 1); d.putalpha(Image.fromarray((a * 255).astype('uint8'))); return d
def cut(im, x0, y0, x1, y1, turn=0, solo=5):      # one leaf or twig, stem at the bottom, trimmed
    q = im.crop([int(v * K) for v in (x0, y0, x1, y1)])
    if solo:
        m = q.getchannel('A').point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MinFilter(solo)); w, h = m.size; best = None
        for fx, fy in [(.5, .5), (.45, .5), (.55, .5), (.5, .4), (.5, .6)]:
            p = (int(w * fx), int(h * fy))
            if m.getpixel(p) == 255: t = m.copy(); ImageDraw.floodfill(t, p, 128); best = t.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(solo + 2)); break
        if best: a = Image.fromarray(np.minimum(np.asarray(q.getchannel('A')), np.asarray(best))); q.putalpha(a)
    if turn: q = q.rotate(turn, Image.BICUBIC, expand=True)
    return q.crop(q.getchannel('A').getbbox())
fir, sh, sm, isl, fe, ne = [load(n) for n in ('fir_tree_01', 'shrub_01', 'tree_small_02', 'island_tree_02', 'fern_02', 'nettle_plant')]
FIR = [cut(fir, *b, solo=0) for b in [(155, 198, 322, 392), (317, 224, 480, 418), (326, 20, 472, 188), (93, 20, 215, 158)]]
BIG = [cut(sh, *b, solo=13) for b in [(216, 2, 344, 206), (368, 60, 444, 176), (99, 202, 240, 405), (353, 194, 467, 387)]]
OVAL = [cut(sm, *b, turn=-90, solo=47) for b in [(2, 87, 104, 147), (2, 153, 106, 210), (118, 202, 208, 252), (128, 268, 210, 314), (110, 375, 218, 428)]]
def oval(q):                                         # round off the corners where a neighbor leaf was cut away
    w, h = q.size; y, x = np.mgrid[0:h, 0:w]; e = np.abs((x - w / 2) / (w / 2)) ** 2.1 + np.abs((y - h / 2) / (h / 2)) ** 2.1; a = np.asarray(q.getchannel('A')) * np.clip((1 - e) * 14, 0, 1); q = q.copy(); q.putalpha(Image.fromarray(a.astype('uint8'))); return q
OVAL = [oval(q) for q in OVAL]
LONG = [cut(isl, *b) for b in [(80, 6, 172, 200), (256, 20, 328, 184), (4, 8, 76, 202)]]
FERN = [cut(fe, *b, solo=0) for b in [(40, 50, 120, 478), (153, 6, 230, 386), (356, 50, 424, 450)]]
NET = cut(ne, 181, 306, 300, 424)
class Cell:                                          # drawn at double size; y runs up from the stem at the bottom middle
    def __init__(s): s.im = Image.new('RGBA', (S * 2, S * 2))
    def put(s, im, x, y, h, ang, dim=1, w=1):        # stem end at x, y (0 to 1), h tall, turned ang degrees clockwise from straight up
        n = S * 2; H = max(2, int(h * n)); q = im.resize((max(2, int(im.width * H / im.height * w)), H), Image.LANCZOS)
        if R.random() < .5: q = q.transpose(Image.FLIP_LEFT_RIGHT)
        if dim != 1: r, g, b, a = q.split(); q = Image.merge('RGBA', [c.point(lambda v: min(255, int(v * dim))) for c in (r, g, b)] + [a])
        c = Image.new('RGBA', (q.width, H * 2)); c.paste(q, (0, 0)); r = c.rotate(-ang, Image.BICUBIC, expand=True); s.im.alpha_composite(Image.new('RGBA', (1, 1))); px, py = int(x * n - r.width / 2), int((1 - y) * n - r.height / 2)
        t = Image.new('RGBA', s.im.size); t.paste(r, (px, py)); s.im = Image.alpha_composite(s.im, t)
    def stem(s, pts, w0, w1, col):
        d = ImageDraw.Draw(s.im); n = S * 2
        for i in range(len(pts) - 1):
            (a, b), (c, e) = pts[i], pts[i + 1]; d.line([a * n, (1 - b) * n, c * n, (1 - e) * n], fill=col + (255,), width=max(2, int((w0 + (w1 - w0) * i / len(pts)) * n)))
    def berries(s, k, col, r, n=1):
        d = ImageDraw.Draw(s.im); N = S * 2
        for _ in range(k * 3):
            x, y = .2 + .6 * R.random(), .25 + .6 * R.random()
            if s.im.getpixel((int(x * N), int((1 - y) * N)))[3] < 200: continue
            for j in range(n):
                X, Y = x + (R.random() - .5) * r * 2.6 * (n > 1), y + (R.random() - .5) * r * 2.6 * (n > 1)
                for f, m in ((1, .55), (.8, 1), (.3, 1.7)): q = r * f; o = r * .25 * (1 - f); d.ellipse([(X - q - o) * N, (1 - Y - q - o) * N, (X + q - o) * N, (1 - Y + q - o) * N], fill=tuple(min(255, int(c * m)) for c in col) + (255,))
line = lambda b=.05, n=12, top=.97: [(.5 + b * math.sin(i / n * 2.6), i / n * top) for i in range(n + 1)]
def conifer(wide, dens, lift):                       # a flat spray of needled twigs on one stem
    c = Cell(); P = line(.02); c.stem(P, .012, .005, (74, 54, 36))
    for layer, dim in ((0, .62), (1, 1)):
        for i in range(dens):
            t = (i + R.random() * .5) / dens; e = 1 if i % 2 else -1; x, y = P[min(12, int(t * 12))]; h = wide * (math.sin(min(1, .25 + t * .9) * 2.6) * .75 + .25) * (.85 + .3 * R.random()) * (1 - .35 * t); c.put(R.choice(FIR), x, y * .93, min(h, .98 - y * .93 + .04) if t > .85 else h, e * (lift + 14 * R.random() - 30 * t), dim)
    c.put(FIR[0], .5, .76, .24, 0); return c
def twiglet(imgs, n, size, ang, col, wide=.27, w=1):  # one narrow twig, kept to the middle half of its cell, for limbs built from many small pieces
    c = Cell(); P = line(.015); c.stem(P, .010, .004, col)
    for layer, dim in ((0, .62), (1, 1)):
        for i in range(n):
            t = (i + R.random() * .5) / n; e = 1 if i % 2 else -1; x, y = P[min(12, int(t * 12))]; h = size * (1.08 - .5 * t) * (.8 + .4 * R.random()); A = e * (ang + 14 * R.random() - 26 * t); h = min(h, (wide + .02 * R.random()) / max(.2, abs(math.sin(math.radians(A)))), (.985 - y) / max(.2, math.cos(math.radians(A)))); c.put(R.choice(imgs), x, y, h, A, dim * (.9 + .2 * R.random()), w)
    c.put(imgs[0], P[-1][0], .97 - size * .55, size * .55, 0); return c
def drawnlet(n):                                     # the same, from a spray drawn for trees.webp
    x, y = n % 4 * 512, n // 4 * 512; q = Image.open(f'{HERE}/../tex/trees.webp').convert('RGBA').crop((x, y, x + 512, y + 512)); q = q.crop(q.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox()); return twiglet([q], 9, .36, 50, (96, 78, 48))
def berry(c, col, n=1):                              # a ball in the empty bottom left corner, for berries that are real shapes
    d = ImageDraw.Draw(c.im); N = S * 2; d.rectangle([0, N * .86, N * .14, N], fill=col + (255,)); [d.ellipse([N * (.07 - r) - r * N * .2, N * (.93 - r) - r * N * .3, N * (.07 + r) - r * N * .2, N * (.93 + r) - r * N * .3], fill=tuple(min(255, int(v * m)) for v in col) + (255,)) for r, m in ((.05, 1.25), (.03, 1.6), (.014, 2.1))]; return c
def sprig(leaves, n, size, ang, col, trio=False, b=.05, w=1):   # leaves one after another up a twig
    c = Cell(); P = line(b, 12, .8); c.stem(P, .013, .006, col)
    for layer, dim in ((0, .66), (1, 1)):
        for i in range(n):
            t = .1 + .9 * (i + .5 * layer) / n; e = 1 if (i + layer) % 2 else -1; x, y = P[min(12, int(t * 12))]; h = size * (.8 + .35 * R.random()) * (1.05 - .3 * t); A = e * (ang + 22 * R.random() - 25 * t) + layer * 6
            if trio:
                L = .1; a = math.radians(A); X, Y = x + math.sin(a) * L, y + math.cos(a) * L; c.stem([(x, y), (X, Y)], .006, .005, col)
                for q, s in ((-62, .8), (62, .8), (0, 1)): c.put(R.choice(leaves), X, Y, h * s, A + q, dim * (.9 + .2 * R.random()), w)
            else: c.put(R.choice(leaves), x, y, h, A, dim * (.88 + .24 * R.random()), w)
    c.put(leaves[0], P[-1][0], P[-1][1] - .01, min(size, .99 - P[-1][1]), 4, 1.05, w); return c
def spray(leaves, nb, per, size, col, ang=48, b=.05):  # a small branch: side twigs off one stem, each with its own leaves
    c = Cell(); P = line(b, 12, .82)
    for layer, dim in ((0, .6), (1, 1)):
        for i in range(nb):
            t = .06 + .94 * (i + .5 * layer) / nb; e = 1 if (i + layer) % 2 else -1; x, y = P[min(12, int(t * 12))]; L = .36 * (1 - .62 * t) * (.8 + .4 * R.random()); A = math.radians(e * (ang + 14 * R.random())); Q = [(x + math.sin(A) * L * k / 4, y + math.cos(A) * L * k / 4 - .02 * (k / 4) ** 2) for k in range(5)]; c.stem(Q, .006, .004, tuple(int(v * dim) for v in col))
            for j in range(per): u = (j + 1) / per; q = Q[min(4, int(u * 4))]; f = 1 if j % 2 else -1; c.put(R.choice(leaves), q[0], q[1], size * (.75 + .4 * R.random()), math.degrees(A) + (f * (50 + 20 * R.random()) if j < per - 1 else 0), dim * (.86 + .26 * R.random()))
        if not layer: c.stem(P, .012, .005, col)
    for k in range(4): c.put(R.choice(leaves), P[-1][0], P[-1][1] - .03 * k, size, (k - 1.5) * 34, 1.05)
    return c
def drawn(n):                                        # a spray already drawn for trees.webp
    c = Cell(); x, y = n % 4 * 512, n // 4 * 512; q = Image.open(f'{HERE}/../tex/trees.webp').convert('RGBA').crop((x, y, x + 512, y + 512)); c.im.paste(q.resize((S * 2, S * 2), Image.LANCZOS)); return c
def lady():                                          # twice-divided frond: little fronds along a long stem
    c = Cell(); P = line(.01, 12, .96); c.stem(P, .010, .004, (96, 120, 52))
    for i in range(44): t = .12 + .86 * i / 44; e = 1 if i % 2 else -1; c.put(FERN[i % 3], .5, t * .96, .44 * math.sin(min(1, .22 + t * 1.05) * 2.75) * (1 - .1 * t) + .03, e * (72 - 20 * t), .88 + .2 * R.random(), 1.15)
    return c
CLUB = [(0, .60, .27), (41, .55, .25), (-41, .55, .25), (84, .43, .22), (-84, .43, .22), (134, .25, .15), (-134, .25, .15)]   # devil's club lobes: angle, length, width
def club():                                          # shaped like a maple leaf: seven pointed, toothed lobes with real gaps between, veins running to each tip. Surface from the scanned leaf.
    c = Cell(); n = S * 2; ox, oy = .5, .33; M = Image.new('L', (n, n)); d = ImageDraw.Draw(M); V = Image.new('L', (n, n)); v = ImageDraw.Draw(V); D = Image.new('L', (n, n)); k = ImageDraw.Draw(D)
    for a, L, W in CLUB:
        A = math.radians(a); at = lambda t, w: ((ox + math.sin(A) * L * t + math.cos(A) * w) * n, (1 - oy - math.cos(A) * L * t + math.sin(A) * w) * n); E = lambda t: W * .5 * (.55 + .45 * min(1, t / .5) if t < .5 else ((1 - t) / .5) ** .82)
        side = lambda e: [at(t / 60, e * E(t / 60) * (1 + (.17 if t % 4 == 0 else .04 if t % 4 == 1 else -.05)) + (e * .006 if t % 12 == 0 else 0)) for t in range(0, 61)]; d.polygon(side(-1) + side(1)[::-1], fill=255)
        v.line([at(0, 0), at(.97, 0)], fill=210, width=int(n * .006))
        for i in range(1, 9):
            t = .08 + i * .1
            for e in (-1, 1): v.line([at(t, 0), at(min(.99, t + .11), e * E(min(.95, t + .11)) * .92)], fill=130, width=int(n * .0028)); k.line([at(t + .05, e * .004), at(min(.99, t + .155), e * E(min(.95, t + .155)) * .9)], fill=110, width=int(n * .012))
    q = BIG[0]; w, h = q.size; p = q.crop((int(w * .3), int(h * .35), int(w * .7), int(h * .75))).convert('RGB').resize((n // 2, n // 2), Image.LANCZOS); T = Image.new('RGB', (n, n)); [T.paste(p if (i + j) % 2 else p.transpose(Image.FLIP_LEFT_RIGHT), (i * n // 2, j * n // 2)) for i in range(2) for j in range(2)]
    t = np.asarray(T).astype(float); t = t.mean((0, 1)) + (t - t.mean((0, 1))) * .55; vv = np.asarray(V.filter(ImageFilter.GaussianBlur(1.6))).astype(float)[..., None] / 255; dd = np.asarray(D.filter(ImageFilter.GaussianBlur(5))).astype(float)[..., None] / 255; y, x = np.mgrid[0:n, 0:n] / n; r = np.hypot(x - ox, 1 - y - oy)[..., None]
    t = t * (.84 + .34 * r) * (1 - .42 * dd) * (1 + .5 * vv) + vv * [26, 30, 6]; im = Image.fromarray(np.clip(t, 0, 255).astype('uint8')).convert('RGBA'); im.putalpha(M.filter(ImageFilter.GaussianBlur(.8))); c.im = im; return c
def frond():
    c = Cell(); c.put(FERN[1], .25, .01, .97, 0, 1, 1.5); c.put(FERN[0], .75, .01, .97, 0, 1, 1.5); return c
def trio():                                          # salmonberry: one leaf of three parts
    c = Cell(); c.stem([(.5, 0), (.5, .36)], .010, .008, (126, 122, 60))
    for a, h in ((-68, .46), (68, .46), (0, .62)): c.put(R.choice(BIG[:3]), .5, .35, h, a, .94 + .14 * R.random(), .95)
    return c
def cabbage():
    c = Cell(); c.put(LONG[0], .5, .0, .99, 0, 1.1, 1.0); return c
C = [twiglet(FIR, 15, .30, 58, (74, 54, 36)), twiglet(FIR, 19, .25, 46, (84, 62, 42)), drawnlet(2), spray(BIG, 13, 5, .155, (110, 98, 80)),
     trio(), sprig(OVAL, 5, .34, 52, (128, 92, 60), b=.04, w=1.12), sprig(LONG, 4, .46, 56, (112, 104, 74), b=.02, w=.9), frond(),
     lady(), club(), cabbage(), sprig(OVAL, 8, .25, 52, (104, 124, 62), b=.03), drawn(7), drawnlet(3), drawnlet(4), drawnlet(5)]
berry(C[4], (170, 66, 28)); berry(C[5], (58, 70, 120)); berry(C[6], (120, 20, 14)); berry(C[11], (128, 24, 17)); berry(C[9], (128, 22, 14))
# average colors to match: the drawn cells they replace, so near and far trees agree
GOAL = {0: (.075, .119, .028), 1: (.062, .101, .033), 3: (.090, .150, .030), 4: (.104, .16, .025), 5: (.115, .16, .03), 6: (.096, .155, .03), 7: (.055, .115, .02), 8: (.083, .15, .023), 9: (.093, .173, .03), 10: (.097, .19, .027), 11: (.115, .175, .045)}
out = np.zeros((S * 4, S * 4, 4), 'uint8')
for i, c in enumerate(C):
    im = c.im.resize((S, S), Image.LANCZOS); q = np.asarray(im).astype(float) / 255; a = q[..., 3]; lin = q[..., :3] ** 2.2; m = a > .6; mean = lin[m].mean(0); print(i, mean.round(3), 'cover', round(m.mean(), 2))
    if i in GOAL:
        g = np.array(GOAL[i]); lum = lin @ [.3, .6, .1]; k = g / mean; green = np.clip((q[..., 1] - q[..., 0] * .95) * 12, 0, 1)[..., None]; lin = lin * (k * green + (g.mean() / mean.mean()) * (1 - green))
    q[..., :3] = np.clip(lin, 0, 1) ** (1 / 2.2)
    # spread leaf color out under the empty parts, so edges don't go dark in the distance
    rgb = Image.fromarray((q[..., :3] * 255).astype('uint8')); w = Image.fromarray((a > .5).astype('uint8') * 255); acc = np.asarray(rgb).astype(float) * (a > .5)[..., None]; fill = np.zeros_like(acc); have = np.zeros(a.shape)
    for r in (2, 6, 18, 50, 140):
        b = np.stack([np.asarray(Image.fromarray(acc[..., j].astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) for j in range(3)], -1); n = np.asarray(w.filter(ImageFilter.GaussianBlur(r))).astype(float) / 255; ok = (n > .03) & (have == 0); fill[ok] = (b / np.maximum(n, .02)[..., None])[ok]; have[ok] = 1
    miss = have == 0; fill[miss] = acc[a > .5].mean(0); q8 = np.where((a > .5)[..., None], q[..., :3] * 255, np.clip(fill, 0, 255)); y, x = i // 4 * S, i % 4 * S; A = a.copy(); A[:3] = A[-3:] = 0; A[:, :3] = A[:, -3:] = 0
    out[y:y + S, x:x + S, :3] = q8; out[y:y + S, x:x + S, 3] = A * 255
Image.fromarray(out).save(f'{HERE}/../tex/twigs.webp', quality=86, exact=True, alpha_quality=90)
