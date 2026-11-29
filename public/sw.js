// Bump CACHE_NAME when the caching strategy changes; hashed build assets are pruned automatically.
const CACHE_NAME = 'pulsetrack-v7';
const isHashedAsset = path => path.startsWith('/assets/');
const isMedal = path => path.startsWith('/medals/');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(['/'])));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('pulsetrack-') && k !== CACHE_NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const BUILD_MARKER = '/__pulsetrack-build';

// When index.html points at a new build, drop hashed assets from earlier builds.
// Lazy chunks of the current build are fetched (and cached) again on first use.
async function pruneAssets(cache, html) {
  const referenced = [...new Set([...html.matchAll(/\/assets\/[^"'\s)]+/g)].map(m => m[0]))].sort();
  if (!referenced.length) return;
  const signature = referenced.join('\n');
  const marker = await cache.match(BUILD_MARKER);
  const previous = marker ? await marker.text() : null;
  if (previous === signature) return;
  await cache.put(BUILD_MARKER, new Response(signature));
  if (previous === null) return;
  const keep = new Set(referenced);
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname;
    if (isHashedAsset(path) && !keep.has(path)) await cache.delete(request);
  }
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  const path = new URL(e.request.url).pathname;
  e.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const cached = await cache.match(e.request);
    // Content-hashed files never change: serve from cache.
    if (cached && isHashedAsset(path)) return cached;
    const network = fetch(e.request).then(async fresh => {
      if (fresh.ok) {
        await cache.put(e.request, fresh.clone());
        if (e.request.mode === 'navigate') fresh.clone().text().then(html => pruneAssets(cache, html)).catch(() => {});
      }
      return fresh;
    });
    // Medal images keep a stable name: show the cached copy and refresh it in the background.
    if (cached && isMedal(path)) { e.waitUntil(network.catch(() => {})); return cached; }
    try { return await network; }
    catch {
      if (cached) return cached;
      // Never return HTML for a missing 3D chunk; allow the image fallback to handle it.
      return e.request.mode === 'navigate' ? (await cache.match('/')) || Response.error() : Response.error();
    }
  }));
});
