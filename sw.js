const CACHE = 'hank-wod-pwa-v1';
const SHARED = 'hank-wod-shared-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.pathname.endsWith('/share-target') && e.request.method === 'POST') {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData();
        const files = fd.getAll('screenshots');
        const c = await caches.open(SHARED);
        for (const k of await c.keys()) await c.delete(k);
        const keys = [];
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          if (f && f.arrayBuffer) {
            const key = '/__shared_img_' + i;
            await c.put(key, new Response(await f.arrayBuffer(), { headers: { 'Content-Type': f.type || 'image/jpeg' } }));
            keys.push(key);
          }
        }
        await c.put('/__shared_meta', new Response(JSON.stringify({ keys }), { headers: { 'Content-Type': 'application/json' } }));
      } catch {}
      return Response.redirect(url.pathname.replace(/\/share-target$/, '/') + '?tab=coach&shared=1', 303);
    })());
    return;
  }
  if (e.request.method === 'GET' && url.origin === self.location.origin) {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)).catch(() => {}); }
        return res;
      }).catch(() => caches.match(e.request))
    );
  }
});
