// Lets the game open and play without signal once it has been opened with signal.
// CODE and DATA are the ?v= numbers used across the game. When you bump one there, bump it here too.
const CODE = '20', DATA = '2';
const SHELL = 'pow-code-' + CODE, LAND = 'pow-data-' + DATA;      // pwa.js uses the LAND name as well
const code = ['main', 'world', 'worker', 'gfx', 'forest', 'cover', 'land', 'solid', 'spots', 'relics', 'places', 'timber', 'lumber', 'compass', 'rigs', 'player', 'map', 'wildlife', 'camp', 'cabin', 'home', 'build', 'aunt', 'season', 'fall', 'winter', 'snow', 'shore', 'people', 'sound', 'pwa'].map(n => n + '.js').concat('style.css').map(n => n + '?v=' + CODE)
  .concat('./', 'three.module.min.js', 'manifest.json', 'icon-180.png', 'icon-192.png');
const data = ['data/meta.json.gz', 'data/over.bin', 'data/animals.bin', 'data/sat.webp', ...['trees', 'bark'].map(n => `tex/${n}.webp`)]
  .concat([15, 16, 17, 18, 19, 20].flatMap(i => [17, 18, 19, 20, 21, 22].map(j => `data/t/${i}_${j}.bin`)))
  .map(n => n + '?v=' + DATA).concat('tex/plants.webp?v=3', 'tex/ground_c.webp?v=5', 'tex/ground_n.webp?v=5', 'tex/twigs.webp?v=3', ...['list.json', 'wind.mp3', 'rain.mp3', 'brook.mp3', 'lap.mp3', 'engine.mp3', 'gravel.mp3', 'saw.mp3', 'shots.mp3'].map(n => `snd/${n}?v=2`));   // the map around the cabin

async function fill() {
  const [a, b] = await Promise.all([caches.open(SHELL), caches.open(LAND)]), miss = [];
  for (const u of data) if (!await b.match(u)) miss.push(u); for (const n of ['c', 'n']) for (const v of [2, 3, 4]) await b.delete(`tex/ground_${n}.webp?v=${v}`);
  await Promise.all([a.addAll(code.map(u => new Request(u, { cache: 'reload' }))), b.addAll(miss)]);
}
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
// other apps share this address, so only ever clear this game's own old copies
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pow-') && k !== SHELL && k !== LAND).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// The page itself comes from the web so updates show up; with no signal, or a very weak one, the saved page opens.
async function page(req, e) {
  const c = await caches.open(SHELL), old = await c.match('./'); if (!old) e.waitUntil(fill().catch(() => { }));
  const net = fetch(req.url, { cache: 'no-cache' }); if (!old) return net;
  return Promise.race([net.then(r => r.ok ? r : old), new Promise(ok => setTimeout(ok, 4000, old))]).catch(() => old);
}
// Everything else has its version in the address, so a saved copy never goes stale.
async function file(req, e) {
  const u = new URL(req.url), hit = await caches.match(req, { ignoreVary: true }); if (hit) return hit;
  const r = await fetch(req);
  if (r.status === 200 && u.searchParams.has('v')) { const copy = r.clone(); e.waitUntil(caches.open(/\/(data|tex)\//.test(u.pathname) ? LAND : SHELL).then(c => c.put(req, copy)).catch(() => { })); }
  return r;
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith(r.mode === 'navigate' ? page(r, e) : file(r, e));
});
