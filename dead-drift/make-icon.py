"""Draws the app icon: the moment before the take. The fly sits on the film at the center of every ring; the trout is made of
simple curves and changes tone wherever a ring crosses it; orange is used for the fly and nothing else; the sky stays empty.
Flat color only. Run after changing anything here:
python3 dead-drift/make-icon.py   (needs playwright; writes favicon.svg, icon-512.png, icon-192.png, apple-touch-icon.png, icon-maskable.png)"""
import os
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))


def draw(wy=186,fx=326,nose=(301,220),ang=131,k=1.0,rings=(66,118,174,234,298,366,440,520),sky='#dde2e0',wat=('#17505b','#22636f'),
  back=('#8b642a','#b58741'),bel=('#f0e2bd','#d8c18a'),fin=('#6a4a1f','#8c6630'),fin2=('#c08a45','#a57236'),ink='#17150f',acc='#f0572a',acc2='#c43d18',fk=1.42,scale=.955):
    tf=f'translate({nose[0]} {nose[1]}) rotate({ang}) scale({k} {-k})'
    up='M0 -1C12 -26 52 -50 112 -50C180 -50 238 -20 292 -12L292 0L0 0Z';dn='M0 -1C10 18 50 44 110 44C178 44 238 19 292 12L292 0L0 0Z'
    tail='M286 -12C304 -17 326 -32 344 -50C334 -20 334 20 344 50C326 32 304 17 286 12Z'
    dor='M112 -46C122 -70 138 -84 160 -90C160 -70 166 -54 178 -38Z';ad='M240 -18C246 -30 254 -36 266 -38C262 -28 262 -20 264 -12Z'
    pel='M146 38C152 58 166 72 186 78C184 62 184 48 184 32Z';an='M214 26C220 44 232 54 250 58C248 44 246 30 246 18Z';pec='M66 14C92 14 116 24 134 42C108 46 82 38 66 14Z'
    def c(i,ps): return f'<clipPath id="{i}">'+''.join(f'<path transform="{tf}" d="{p}"/>' for p in ps)+'</clipPath>'
    d='<defs>'+c('b',[up])+c('l',[dn])+c('f',[tail,dor,ad])+c('g',[pel,an])+f'<clipPath id="w"><rect x="-99" y="{wy}" width="710" height="700"/></clipPath></defs>'
    def disc(C):
        n=len(rings);o=f'<rect x="-99" y="-99" width="710" height="710" fill="{C[n%2]}"/>'
        for i in range(n-1,-1,-1): o+=f'<circle cx="{fx}" cy="{wy}" r="{rings[i]}" fill="{C[i%2]}"/>'
        return o
    o=f'<rect x="-99" y="-99" width="710" height="710" fill="{sky}"/><g clip-path="url(#w)">{disc(wat)}'+''.join(f'<g clip-path="url(#{i})">{disc(C)}</g>' for i,C in (('f',fin),('g',fin2),('l',bel),('b',back)))+'</g>'
    g=f'<g transform="{tf}">'
    for x,y,r in [(72,-11,5),(82,-31,6),(102,-15,7.5),(118,-36,6.5),(136,-17,7.5),(154,-33,6),(171,-14,6.5),(188,-26,5),(205,-11,5.2),(222,-19,3.8),(239,-8,4),(258,-9,2.8)]: g+=f'<circle cx="{x}" cy="{y}" r="{r}" fill="{ink}"/>'
    g+=f'<path d="M50 -41C62 -22 62 14 48 34" fill="none" stroke="{ink}" stroke-width="4.5"/><path d="M2 4C12 12 20 15 31 16" fill="none" stroke="{ink}" stroke-width="4" stroke-linecap="round"/><circle cx="28" cy="-13" r="9" fill="{bel[0]}"/><circle cx="28" cy="-13" r="5.6" fill="{ink}"/><path d="{pec}" fill="{fin2[0]}"/></g>'
    f=f'<g transform="translate({fx} {wy}) scale({fk})"><path d="M-7 -4C-22 -30 -16 -58 12 -76C24 -52 20 -24 7 -4Z" fill="{acc}"/><path d="M12 -76C24 -52 20 -24 7 -4L0 -4C10 -26 14 -50 12 -76Z" fill="{acc2}"/><path d="M-30 -17C-14 -4 6 -4 25 -11C29 -9 29 -4 25 -2C8 7 -18 2 -30 -17Z" fill="{ink}"/><path d="M-29 -16C-38 -26 -48 -32 -60 -35M-29 -16C-42 -20 -52 -22 -64 -20" stroke="{ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>'
    b=o+g+f
    if scale!=1:b=f'<g transform="translate(256 256) scale({scale}) translate(-256 -256)">{b}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{d}{b}</svg>'


if __name__ == "__main__":
    icon, mask = draw(), draw(scale=.84)  # Android may crop to a circle, so that one sits further in
    open(os.path.join(HERE, "favicon.svg"), "w").write(icon)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, art, size in (("icon-512", icon, 512), ("icon-192", icon, 192), ("apple-touch-icon", icon, 180), ("icon-maskable", mask, 512)):
            g = b.new_page(viewport={"width": size, "height": size})
            g.set_content('<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + art)
            g.screenshot(path=os.path.join(HERE, name + ".png"))
        b.close()
