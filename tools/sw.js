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

// Activation is requested explicitly from the options screen between runs.
self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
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
  event.respondWith((async () => {
    // A storage error should still allow an online launch.
    const cache = await caches.open(cacheName).catch(() => null);
    const hit = await cache?.match(key).catch(() => undefined);
    if (hit) return hit;
    // Repair individual entries lost to storage pressure on the next online visit.
    const response = await fetch(request);
    if (cache && response.ok && !response.redirected) {
      await cache.put(key, response.clone()).catch(() => {});
    }
    return response;
  })());
});
