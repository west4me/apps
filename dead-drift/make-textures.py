"""Paints the seamless wood, metal and foam in tex/. Run after changing anything here: python3 dead-drift/make-textures.py
Then bump ?v= on them in style.css. Needs numpy, scipy and opencv-python."""
import os
import cv2, numpy as np
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex")
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(11)
def n(h, w, sy, sx):  # smooth noise that wraps at the edges, about -1 to 1
    a = gf(rng.standard_normal((h, w)), (sy, sx), mode="wrap"); return a / (np.abs(a).max() * .75)
def ramp(t, cols):
    t = np.clip(t, 0, 1) * (len(cols) - 1); i = np.minimum(t.astype(int), len(cols) - 2); f = (t - i)[..., None]; c = np.array(cols, float); return c[i] * (1 - f) + c[i + 1] * f
def save(name, rgb, q): cv2.imwrite(os.path.join(out, name), np.clip(rgb, 0, 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])

def wood(h, w, knots):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    bend = n(h, w, 26, 170) * 15 + n(h, w, 9, 70) * 3
    dark = np.zeros((h, w))
    for ky, kx, r in knots:  # grain flows around each knot
        dy = (y - ky + h / 2) % h - h / 2; dx = (x - kx + w / 2) % w - w / 2; d = np.hypot(dx / 2.3, dy)
        bend += np.sign(dy + .01) * r * 1.25 * np.exp(-(d / (r * 1.5)) ** 2); dark += np.exp(-(d / (r * .5)) ** 2) * .55 + .16 * np.exp(-((d - r * .62) / (r * .13)) ** 2)
    rings = np.sin((y + bend) * 2 * np.pi / h * round(h / 21)) * .5 + .5
    fine = mc(n(h, w, .8, 46), [(y + bend) % h, x], order=1, mode="wrap")
    pores = np.clip(mc(n(h, w, .6, 12), [(y + bend * .8) % h, x], order=1, mode="wrap") - .42, 0, 1)
    t = .47 + rings * .17 + fine * .17 + n(h, w, 40, 220) * .13 - pores * .75 - dark
    return ramp(t, [(38, 26, 18), (66, 45, 31), (90, 63, 43), (113, 82, 57), (133, 101, 73)])
save("wood.webp", wood(200, 1200, [(60, 330, 15), (142, 930, 11)]), 76)
b = np.vstack([wood(168, 1200, k) for k in ([(70, 860, 15)], [(110, 260, 12)], [(52, 560, 11), (120, 1080, 9)])])
for i in range(3):  # shadowed gaps between the boards, lit top edges
    s = i * 168
    for k, m in ((0, .30), (1, .34), (2, .62), (3, 1.22), (4, 1.12), (165, .86), (166, .68), (167, .46)): b[s + k] *= m
save("boards.webp", b, 76)
m = 168 + n(256, 512, .55, 80) * 13 + n(256, 512, .5, 14) * 5 + n(256, 512, 60, 120) * 5
save("metal.webp", np.dstack([m * .955, m, m * 1.018]), 82)
f = 214 + n(256, 256, 1.1, 1.1) * 7 + n(256, 256, 2.6, 2.6) * 5 - np.clip(n(256, 256, .8, .8) - .45, 0, 1) * 46
save("foam.webp", np.dstack([f * .975, f, f * 1.008]), 74)
