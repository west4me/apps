"""Draws the app icon: a brown trout seen from above, rising to a dry fly. Run after changing anything here:
python3 dead-drift/make-icon.py   (needs playwright; writes favicon.svg, icon-512.png, icon-192.png, apple-touch-icon.png, icon-maskable.png)"""
import math, os, random
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
INK = "#0b1f27"
# spine, nose first: curled round the fly, so it fills the square and stays inside a round mask
SP = [(268, 212), (92, 232), (70, 446), (344, 424)]


def at(t):
    a, b, c, d = SP
    u = 1 - t
    x, y = (u**3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t**3 * d[i] for i in (0, 1))
    dx, dy = (3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]) for i in (0, 1))
    n = math.hypot(dx, dy)
    return x, y, dx / n, dy / n


def pt(t, side):  # a point `side` px off the spine
    x, y, dx, dy = at(t)
    return x - dy * side, y + dx * side


W = [(0, 7), (.03, 17), (.09, 33), (.18, 47), (.32, 59), (.48, 55), (.66, 40), (.85, 22), (1, 14)]


def half(t):
    for (a, p), (b, q) in zip(W, W[1:]):
        if t <= b:
            k = (t - a) / (b - a)
            k = k * k * (3 - 2 * k) if a > .4 else math.sin(k * math.pi / 2) if a < .03 else k
            return p + (q - p) * k
    return W[-1][1]


def smooth(P, close=True):
    n = len(P)
    d = "M%.1f %.1f" % P[0]
    for i in range(n if close else n - 1):
        g = lambda k: P[k % n] if close else P[max(0, min(n - 1, k))]
        a, b, c, e = g(i - 1), g(i), g(i + 1), g(i + 2)
        d += "C%.1f %.1f %.1f %.1f %.1f %.1f" % (b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, *c)
    return d + ("Z" if close else "")


def band(k, t0=0., t1=1., n=22):
    T = [t0 + (t1 - t0) * i / n for i in range(n + 1)]
    return smooth([pt(t, half(t) * k) for t in T] + [pt(t, -half(t) * k) for t in reversed(T)])


def fin(t, side, length, back, wide):
    s = side
    a, b = pt(t, s * half(t) * .8), pt(t + wide, s * half(t + wide) * .8)
    x, y, dx, dy = at(t)
    tip = (a[0] - dy * s * length + dx * back, a[1] + dx * s * length + dy * back)
    m1 = ((a[0] + tip[0]) / 2 - dx * 9, (a[1] + tip[1]) / 2 - dy * 9)
    m2 = ((b[0] + tip[0]) / 2 + dx * 9, (b[1] + tip[1]) / 2 + dy * 9)
    p = f'M{a[0]:.1f} {a[1]:.1f}Q{m1[0]:.1f} {m1[1]:.1f} {tip[0]:.1f} {tip[1]:.1f}Q{m2[0]:.1f} {m2[1]:.1f} {b[0]:.1f} {b[1]:.1f}Z'
    rays = "".join(f'M{a[0]+(b[0]-a[0])*k:.1f} {a[1]+(b[1]-a[1])*k:.1f}L{tip[0]+(m2[0]-tip[0])*k*.7:.1f} {tip[1]+(m2[1]-tip[1])*k*.7:.1f}' for k in (.3, .6))
    return f'<path d="{p}" fill="#e79a3c" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/><path d="{rays}" stroke="#a85f1c" stroke-width="3.5" fill="none" stroke-linecap="round"/>'


def tail():
    x, y, dx, dy = at(1)
    L = lambda f, s: (x + dx * f - dy * s, y + dy * f + dx * s)
    P = [L(-10, 12), L(26, 24), L(62, 50), L(48, 14), L(43, 0), L(48, -14), L(62, -50), L(26, -24), L(-10, -12)]
    f = lambda p: "%.1f %.1f" % p
    d = f'M{f(P[0])}Q{f(P[1])} {f(P[2])}Q{f(P[3])} {f(P[4])}Q{f(P[5])} {f(P[6])}Q{f(P[7])} {f(P[8])}Z'
    r = "".join(f'M{f(L(8, s*.35))}L{f(L(41 if abs(s) > 8 else 33, s))}' for s in (-30, -14, 0, 14, 30))
    return f'<path d="{d}" fill="#c98434" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/><path d="{r}" stroke="#8a5320" stroke-width="3.5" fill="none" stroke-linecap="round"/>'


def spots(small):
    r, out, got = random.Random(11), "", []
    for _ in range(4000):
        t, k = r.uniform(.25, .93), r.uniform(-.74, .74)
        x, y = pt(t, half(t) * k)
        q = (11.5 if small else 10) * (1.05 - t * .45) * r.uniform(.8, 1.15)
        if any(math.hypot(x - a, y - b) < q + c + (11 if small else 9.5) for a, b, c in got):
            continue
        got.append((x, y, q))
        red = abs(k) > .52 and len(got) % 2 == 0
        if red:
            out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{q*1.35:.1f}" fill="#f6dc9a"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{q*.8:.1f}" fill="#d8432b"/>'
        else:
            out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{q:.1f}" fill="#33280f"/>'
    return out


def fly(x, y, k):  # spent mayfly from above
    return f'''<g transform="translate({x} {y}) rotate(38) scale({k})" stroke="{INK}" stroke-linejoin="round" stroke-linecap="round">
<path d="M0 30L-13 62M0 30V66M0 30L13 62" stroke-width="10" fill="none"/><path d="M0 30L-13 62M0 30V66M0 30L13 62" stroke="#ffd23f" stroke-width="4" fill="none"/>
<path d="M-4-8C-34-34-72-30-74-10C-74 8-34 12-4 6Z" fill="#fff" stroke-width="7"/><path d="M4-8C34-34 72-30 74-10C74 8 34 12 4 6Z" fill="#fff" stroke-width="7"/>
<path d="M-14-6L-56-13M14-6L56-13" stroke="#a9bfc7" stroke-width="4" fill="none"/>
<path d="M0-30C13-30 14-14 12 0C10 18 6 34 0 36C-6 34-10 18-12 0C-14-14-13-30 0-30Z" fill="#ffd23f" stroke-width="7"/><path d="M-9 8H9M-7 19H7" stroke="#c98a12" stroke-width="4.5"/></g>'''


def art(small=False):
    x, y, dx, dy = at(.085)
    eyes = "".join(f'<circle cx="{pt(.115, s*half(.115)*.74)[0]:.1f}" cy="{pt(.115, s*half(.115)*.74)[1]:.1f}" r="9.500" fill="#ffd23f" stroke="{INK}" stroke-width="5"/><circle cx="{pt(.112, s*half(.112)*.78)[0]:.1f}" cy="{pt(.112, s*half(.112)*.78)[1]:.1f}" r="4" fill="{INK}"/>' for s in (1, -1))
    gill = "".join(f'<path d="{smooth([pt(.2, s*half(.2)*.92), pt(.225, s*half(.2)*.6), pt(.215, s*half(.2)*.3)], False)}" stroke="#4a3a14" stroke-width="5" fill="none" stroke-linecap="round"/>' for s in (1, -1))
    cx, cy = 322, 170
    fish = fin(.25, 1, 58, 30, .09) + fin(.27, -1, 34, 34, .08) + fin(.6, 1, 40, 26, .08) + fin(.62, -1, 26, 26, .07)
    fish += f'''<path d="{band(1)}" fill="#ffcf5e" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/><path d="{band(.84,.015,1)}" fill="#e3a93f"/><path d="{band(.56,.03,1)}" fill="#b3913a"/>{spots(small)}{gill}{eyes}'''
    fish = tail() + fish
    dfin = smooth([pt(.4, 0), pt(.47, 9), pt(.56, 6), pt(.6, 0), pt(.56, -6), pt(.47, -9)])
    fish += f'<path d="{dfin}" fill="#d8892f" stroke="{INK}" stroke-width="5"/>'
    return f'''<rect x="-60" y="-60" width="632" height="632" fill="url(#w)"/>
<g fill="none" stroke="#fff" stroke-linecap="round"><circle cx="{cx}" cy="{cy}" r="118" stroke-width="11" opacity=".45"/></g>
<g transform="translate(16 20)" opacity=".28"><path d="{band(1.06)}" fill="#04171e"/></g>
{fish}
<circle cx="{cx}" cy="{cy}" r="70" fill="none" stroke="#fff" stroke-width="12" opacity=".92"/>
{fly(cx, cy, .92 if small else .8)}'''


def svg(small=False, box="22 26 468 468"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"><defs><radialGradient id="w" cx=".65" cy=".34" r=".85"><stop offset="0" stop-color="#2f93a0"/><stop offset=".55" stop-color="#1b6070"/><stop offset="1" stop-color="#0f3b49"/></radialGradient></defs>{art(small)}</svg>'


if __name__ == "__main__":
    open(HERE + "/favicon.svg", "w").write(svg(True, "118 62 292 292"))
    with sync_playwright() as p:
        b = p.chromium.launch()
        for n, s, box in (("icon-512", 512, None), ("icon-192", 192, None), ("apple-touch-icon", 180, None), ("icon-maskable", 512, "-30 -14 560 560")):
            g = b.new_page(viewport={"width": s, "height": s})
            g.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{s}px;height:{s}px}}</style>' + (svg(box=box) if box else svg()))
            g.screenshot(path=f"{HERE}/{n}.png")
        b.close()
