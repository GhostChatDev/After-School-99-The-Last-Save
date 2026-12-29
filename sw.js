const CACHE = 'after-school-99-last-save-v16-rewind-3';
const FILES = ['./', './index.html', './style.css', './css/game.css', './css/desktop.css', './css/era04.css', './css/controls.css', './manifest.webmanifest', './icon.svg', './js/logic.js', './js/missions.js', './js/missions2.js', './js/audio.js', './js/shop.js', './js/progress.js', './js/skins.js', './js/ads.js', './js/desktop.js', './js/desktop-ui.js', './js/game.js'];
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => Promise.all(FILES.map(u => cache.add(new Request(u, { cache: 'reload' }))))));
});
self.addEventListener('activate', event => {
  // Even an already-open page still running the OLD game code gets refreshed once here so it loads the new files.
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('after-school-99-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()).then(() => self.clients.matchAll({ type: 'window' })).then(wins => Promise.all(wins.map(w => w.navigate ? w.navigate(w.url).catch(() => {}) : null))).catch(() => {}));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(event.request, copy)).catch(() => {});
    return res;
  }).catch(() => caches.match(event.request)));
});
