// Home Screen app: starts the offline helper (sw.js), saves the whole map to the phone, and moves a game between Safari and the app.
import { V } from './world.js?v=12';
const LAND = 'pow-data-' + V.split('=')[1], KEYS = ['camp', 'at', 'hour', 'sky'], MARK = 'POW1:';
export const app = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => { });
if (app) navigator.storage?.persist?.().catch(() => { });

// The button that saves every map tile. Stops when tapped again; carries on from where it stopped.
export function keeper(btn, base, tiles) {
  if (!globalThis.caches) { btn.hidden = true; return; }
  const urls = tiles.map(k => base + 'data/t/' + k + '.bin' + V), idle = 'Save map for offline (39 MB)', done = 'The whole island is saved for offline'; let on = false;
  const left = async () => { const have = new Set((await (await caches.open(LAND)).keys()).map(r => r.url)); return urls.filter(u => !have.has(u)); };
  const show = n => { btn.textContent = n ? n < urls.length * .9 ? `Finish saving the island (${Math.round(100 - n / urls.length * 100)}% saved)` : idle : done; btn.disabled = !n; };
  left().then(l => { if (!on) show(l.length); }).catch(() => { btn.hidden = true; });
  btn.onclick = async () => {
    if (on) { on = false; return; }
    on = true; let l, bad = 0, why = '';
    try {
      navigator.storage?.persist?.().catch(() => { }); l = await left(); const c = await caches.open(LAND), all = l.slice(); let n = l.length;
      const say = () => { btn.textContent = `Saving the island… ${Math.floor(100 - n / urls.length * 100)}% (tap to stop)`; }; say();
      await Promise.all(Array.from({ length: 6 }, async () => { while (on && all.length && bad < 4) { const u = all.pop(); try { const r = await fetch(u); if (!r.ok) throw new Error('missing'); await c.put(u, r); n--; if (on) say(); } catch (e) { bad++; why = e.name; } } }));
      l = await left(); show(l.length);
    } catch (e) { bad++; why = e.name; }
    if (bad && l?.length !== 0) { btn.disabled = false; btn.textContent = why === 'QuotaExceededError' ? 'Your phone is out of room. Tap to try again' : 'Lost the connection. Tap to carry on'; }
    on = false;
  };
}

// Safari and the Home Screen app keep separate saves, so a game is carried across by copy and paste.
export async function copyGame(save) {
  const o = {}; for (const k of KEYS) { const v = save.get(k, null); if (v !== null) o[k] = v; }
  await navigator.clipboard.writeText(MARK + JSON.stringify(o));
}
const num = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), spot = a => a && [a.x, a.z, a.yaw].every(Number.isFinite) && ['walk', 'truck', 'canoe'].includes(a.mode) && (!a.t || num(a.t)) && (!a.c || num(a.c)) && (a.mode !== 'canoe' || a.c);
export async function pasteGame(save) {
  const t = (await navigator.clipboard.readText()).trim(); let o; try { o = t.startsWith(MARK) && JSON.parse(t.slice(MARK.length)); } catch { }
  if (!o || !(o.camp || o.at) || o.camp && !(spot(o.camp.at) && Number.isFinite(o.camp.s?.day) && Number.isFinite(o.camp.s?.hour)) || o.at && !spot(o.at)) return false;
  for (const k of KEYS) if (o[k] !== undefined) save.set(k, o[k]);
  return true;
}
