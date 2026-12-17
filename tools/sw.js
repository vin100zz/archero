// VERSION and FILES are generated after the production build.
const scope = self.registration.scope;
const prefix = `meche:${scope}:`;
const cacheName = prefix + VERSION;
const urls = new Set(FILES.map(file => new URL(file, scope).href));
const index = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  // Keep the previous version active until the entire new build is available.
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...urls].map(url => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const key = url.href === scope ? index : url.href;
  if (!urls.has(key)) return;
  event.respondWith(caches.match(key, { cacheName }).then(hit => hit || fetch(request)));
});
