"""Repaints the river-picker pictures. Run after changing scene.js or a river's shape:
   python3 -m http.server 8123   (from the repo root)
   python3 dead-drift/make-thumbs.py
Then bump ?v= in thumb() in game.js. Needs playwright and opencv-python."""
import base64, os, sys
import cv2, numpy as np
from playwright.sync_api import sync_playwright
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "thumbs")
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.goto("http://localhost:8123/dead-drift/?debug"); g.wait_for_timeout(500)
    for i in (sys.argv[1:] or g.evaluate("Sim.RIVERS.map(r=>r.id)")):
        for s in ("winter", "spring", "summer", "fall"):
            d = base64.b64decode(g.evaluate("([i,s])=>__dd.thumb(i,s)", [i, s]).split(",")[1])
            im = cv2.resize(cv2.imdecode(np.frombuffer(d, np.uint8), 1), (320, 222), interpolation=cv2.INTER_AREA)
            cv2.imwrite(os.path.join(out, f"{i}-{s}.webp"), im, [cv2.IMWRITE_WEBP_QUALITY, 80])
    b.close()
