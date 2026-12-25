const CACHE = 'eml-christmas-studio-v10';
const SHELL = [
  './', './index.html', './styles.css', './gallery.js', './create.html', './create.css', './create.js', './templates.js',
  './manifest.webmanifest', './assets/icon.png', './assets/ets-logo.png', './assets/christmas-studio-social-og.jpg',
  './assets/art-winter-forest.jpg', './assets/art-hearth.jpg', './assets/art-golden-paper.jpg', './assets/art-new-year.jpg'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('eml-christmas-studio-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const cacheKey = url.pathname.endsWith('/create.html') ? `${url.origin}${url.pathname}` : event.request;
  event.respondWith(caches.match(cacheKey).then(cached => cached || fetch(event.request).then(response => {
    if (!response.ok || response.type === 'opaque') return response;
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match('./index.html'))));
});
