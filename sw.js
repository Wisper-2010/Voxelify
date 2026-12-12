// Service worker for Voxelify: the app opens and plays offline after the first visit.
// - app shell (index.html, manifest, icons) is cached on install;
// - page loads: network first (updates arrive at once), cache when offline;
// - other same-origin files: from cache instantly, refreshed in the background;
// - other sites (e.g. the lyrics search on lrclib.net) are never touched.
// To ship an update of the shell, bump VERSION: old caches are deleted on activate.
const VERSION='voxelify.v1.0-b115';
const SHELL = ['./', 'index.html', 'firebase-config.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'art/splash.png', 'art/splash-wide.jpg', 'art/m/box.png', 'art/m/search.png', 'art/m/sleep.png', 'art/m/cable.png', 'art/c/vcat-purple.jpg', 'art/c/vcat-blue.jpg', 'art/c/vcat-pink.jpg', 'art/c/vcat-gold.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // only older versions of this app's own cache: other apps on the same domain and the shared-files caches stay
      .then(keys => Promise.all(keys.filter(k => /^voxelify\.v\d/.test(k) && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // "Share → Voxelify" (Android): keep the shared files for a moment, then open the app, which adds them to the library
  if (req.method === 'POST' && url.origin === self.location.origin && url.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData(), files = fd.getAll('audio').filter(f => f && f.size), c = await caches.open('voxelify-share');
        let i = 0;
        for (const f of files) await c.put(new Request('./__shared/' + Date.now() + '-' + (i++)), new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name || 'track') } }));
      } catch (err) {}
      return Response.redirect('./index.html?shared=1', 303);
    })());
    return;
  }
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req)
        .then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; })
        .catch(() => hit);
      return hit || net;
    })
  );
});

// a notification says only what happened and from whom: "You are being called" or "New messages from …"; what was written stays between the people.
// The words come in the person's language (the app keeps them in the cache "voxelify-nt"); a notification without details says that something is new.
self.addEventListener('push', e => {
  let d = null; try { d = e.data ? e.data.json() : null; } catch (x) { d = null; }
  e.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (l.some(c => c.visibilityState === 'visible')) return;
    const ru = /^ru/i.test(self.navigator.language);
    let T = { call: ru ? 'Вам звонят' : 'You are being called', msg: ru ? 'Новые сообщения от {name}' : 'New messages from {name}', dev: ru ? 'Вас ждёт музыка' : 'Music is waiting for you', any: ru ? 'Новое в Voxelify' : 'Something new in Voxelify' };
    try { const r = await caches.match(new URL('__nt', self.registration.scope).href); if (r) T = Object.assign(T, await r.json()); } catch (x) {}
    const k = d && typeof d.k === 'string' ? d.k : '', n = d && typeof d.n === 'string' ? d.n.slice(0, 40) : '', g = d && typeof d.g === 'string' ? d.g.slice(0, 60) : '';
    const o = { icon: 'icon-192.png', badge: 'icon-192.png' };
    if (k === 'call') return self.registration.showNotification(T.call, { ...o, body: [n, g].filter(Boolean).join(' · '), tag: 'vx-call', renotify: true, requireInteraction: true, vibrate: [300, 200, 300, 200, 300] });
    if (k === 'msg' && n) return self.registration.showNotification(String(T.msg).replace('{name}', n), { ...o, body: g, tag: 'vx-m-' + n, renotify: true });
    if (k === 'dev') return self.registration.showNotification(T.dev, { ...o, tag: 'vx-dev' });
    return self.registration.showNotification('Voxelify', { ...o, body: T.any, tag: 'vx' });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
