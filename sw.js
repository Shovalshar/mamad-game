// Offline app shell. Same-origin files are network-first, so a new deploy shows up on the next load
// while online; the cache is the fallback offline. Bump VERSION when the shell list changes.
// The base version (/basic/) is a second copy on the same origin: its caches get their own name, so neither
// copy's cleanup deletes the other's.
const PREFIX = new URL(self.registration.scope).pathname.endsWith('/basic/') ? 'mamad-basic-v' : 'mamad-v';
const VERSION = PREFIX + '22';
const SHELL = [
  './', 'index.html', 'css/style.css',
  'js/boot.js', 'js/main.js', 'js/audio.js', 'js/characters.js', 'js/art.js', 'js/puzzle.js', 'js/intercept.js', 'js/daily.js', 'js/share.js', 'js/campaign.js', 'js/duets.js', 'js/edition.js', 'js/voices.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  ...['ui', 'pick', 'place', 'invalid', 'clear1', 'clear2', 'clear3', 'coin', 'ability', 'gameover', 'wave-clear', 'siren', 'launch', 'boom-small', 'boom-big'].map((n) => `sfx/${n}.mp3`),
  'fonts/fredoka-hebrew.woff2', 'fonts/fredoka-latin.woff2', 'fonts/rubik-hebrew.woff2', 'fonts/rubik-latin.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// Only this app's older caches are removed; anything else on the origin is left alone.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Network first (bypassing the HTTP cache), refresh the cached copy, fall back to it offline.
  e.respondWith((async () => {
    try {
      // A navigate Request cannot be cloned with an init, so rebuild it from the URL.
      const fresh = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' });
      const res = await fetch(fresh);
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    } catch {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return (await caches.match('index.html')) || Response.error();
      return Response.error();
    }
  })());
});
