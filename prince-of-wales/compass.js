// The compass across the top of the screen: which way you are looking, and where the truck, the cabin and the canoe are.
const DIR = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], LONG = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], P = Math.PI, SPAN = P * .62;
const wrap = a => { a = (a + P) % (2 * P); return (a < 0 ? a + 2 * P : a) - P; }, far = d => d < 300 ? `${Math.round(d * 3.281 / 10) * 10} ft` : `${(d / 1609.34).toFixed(1)} mi`;
const ICON = {
  truck(c, x, y) { c.fillStyle = '#e2523f'; c.fillRect(x - 6, y - 3, 12, 5); c.fillRect(x - 1, y - 7, 5, 5); c.fillStyle = '#14201b'; c.beginPath(); c.arc(x - 3, y + 2.5, 1.9, 0, 7); c.arc(x + 3.4, y + 2.5, 1.9, 0, 7); c.fill(); },
  cabin(c, x, y) { c.fillStyle = '#f2c14e'; c.beginPath(); c.moveTo(x - 7, y - 1); c.lineTo(x, y - 7.5); c.lineTo(x + 7, y - 1); c.closePath(); c.fill(); c.fillRect(x - 4.6, y - 1.5, 9.2, 6); },
  canoe(c, x, y) { c.fillStyle = '#7fd0a0'; c.beginPath(); c.moveTo(x - 7.5, y - 3.5); c.quadraticCurveTo(x, y + 1, x + 7.5, y - 3.5); c.quadraticCurveTo(x + 4, y + 4, x, y + 4); c.quadraticCurveTo(x - 4, y + 4, x - 7.5, y - 3.5); c.fill(); }
};
export class Compass {
  constructor(el) { this.el = el; this.c = el.getContext('2d'); this.key = ''; }
  // h: heading in radians, clockwise from north. marks: [kind, x, z]
  draw(h, x, z, marks) {
    const el = this.el, M = marks.map(([k, a, b]) => ({ k, d: Math.hypot(a - x, b - z), o: wrap(Math.atan2(a - x, z - b) - h) })).filter(m => m.d > 6), key = Math.round(h * 300) + '|' + innerWidth + innerHeight + M.map(m => m.k + Math.round(m.o * 200) + far(m.d)); if (key === this.key) return; this.key = key;
    const W = el.clientWidth, H = el.clientHeight, r = Math.min(3, devicePixelRatio || 1); if (!W) return void (this.key = ''); if (el.width !== Math.round(W * r) || el.height !== Math.round(H * r)) { el.width = Math.round(W * r); el.height = Math.round(H * r); } const c = this.c, mid = W / 2, at = o => mid + o / SPAN * W, dim = px => Math.max(0, Math.min(1, Math.min(px, W - px) / 34));
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 5 * r;
    for (let i = 0; i < 24; i++) { const o = wrap(i * P / 12 - h), px = at(o); if (px < 0 || px > W) continue; c.globalAlpha = dim(px); c.fillStyle = i ? '#f3f1e8' : '#f2c14e'; if (i % 3) { c.globalAlpha *= .6; c.fillRect(px - .75, 12, 1.5, 6); } else { c.font = `${i % 6 ? 600 : 800} ${i % 6 ? 12 : 17}px system-ui,-apple-system,"Segoe UI",sans-serif`; c.fillText(DIR[i / 3], px, 20); } }
    c.globalAlpha = 1; c.fillStyle = '#f3f1e8'; c.beginPath(); c.moveTo(mid - 5, 0); c.lineTo(mid + 5, 0); c.lineTo(mid, 6); c.closePath(); c.fill();
    M.sort((a, b) => Math.abs(b.o) - Math.abs(a.o)); M.forEach((m, i) => { const px = Math.max(10, Math.min(W - 10, at(m.o))), off = Math.abs(m.o) > SPAN / 2; c.globalAlpha = off ? .6 : 1; ICON[m.k](c, px, 33); if (i === M.length - 1 && !off) { c.font = '600 11px system-ui,-apple-system,"Segoe UI",sans-serif'; c.fillStyle = '#f3f1e8'; c.fillText(far(m.d), Math.max(22, Math.min(W - 22, px)), 48); } }); c.globalAlpha = 1;
    const q = Math.round(((h % (2 * P)) + 2 * P) / (P / 4)) % 8; if (q !== this.q) { this.q = q; el.setAttribute('aria-label', 'Compass. Facing ' + LONG[q]); }
  }
}
