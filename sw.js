/* Keeps painted art on the device after its first download. Code always comes from the network. */
const CACHE = 'lanternspoon-art-2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('lanternspoon-art-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !/\/(assets|world|motion|thumbs)\/[a-z0-9_]+\.(png|webp|jpg)$/.test(new URL(e.request.url).pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r; }));
});
