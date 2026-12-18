// Obor 2.0 service worker: lets the installed game open and play offline.
// Online, every file is fetched fresh from the server (so updates show up right away)
// and the copy is saved; offline, the saved copy is used. Bump VERSION to clear old copies.
const VERSION = 'obor2-v11';
const CORE = [
  './',
  'index.html',
  'about.html',
  'obor-body.svg',
  'grass.svg',
  'favicon.svg',
  'obor-point.svg',
  'obor-think.svg',
  'obor-hungry.svg',
  'obor-grumpy.svg',
  'obor-boo.svg',
  'obor-chomp.svg',
  'obor-cheer.svg',
  'icon-192.png',
  'icon-512.png',
  'manifest.json',
  'fonts/luckiest-guy.woff2',
  'fonts/fredoka-500.woff2',
  'fonts/fredoka-600.woff2',
  'fonts/fredoka-700.woff2',
  '/obor/img/obor.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      // Add files one by one so a single missing file doesn't stop the install.
      .then(cache => Promise.all(CORE.map(url => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;

  // Fonts never change: use the saved copy when there is one.
  if (isFont) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy));
        }
        return res;
      }))
    );
    return;
  }

  // Game files: network first, saved copy when offline.
  event.respondWith(
    fetch(req).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() =>
      caches.match(req, { ignoreSearch: true }).then(hit =>
        hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())
      )
    )
  );
});
