// Сервис-воркер Voxelify: после первого захода приложение открывается и играет без интернета.
// - основа приложения (index.html, manifest, значки) сохраняется при установке;
// - загрузка страницы: сначала сеть (обновления приходят сразу), без интернета — сохранённое;
// - остальные файлы сайта: сразу из сохранённого, обновляются в фоне;
// - чужие сайты (например, поиск текстов на lrclib.net) не трогаем.
// Чтобы выпустить обновление, увеличьте VERSION: старое сохранённое удалится само.
const VERSION='voxelify.v1.0.0-b178';
const SHELL = ['./', 'index.html', 'firebase-config.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'art/splash.png', 'art/splash-wide.jpg', 'art/m/box.png', 'art/m/search.png', 'art/m/sleep.png', 'art/m/cable.png', 'art/c/vcat-purple.jpg', 'art/c/vcat-blue.jpg', 'art/c/vcat-pink.jpg', 'art/c/vcat-gold.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // только старые версии этого приложения: другие приложения на том же адресе и присланные файлы остаются
      .then(keys => Promise.all(keys.filter(k => /^voxelify\.v\d/.test(k) && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // «Поделиться → Voxelify» (Android): держим файлы минуту, потом открываем приложение, и оно кладёт их в библиотеку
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

// уведомление показывает само сообщение: имя в заголовке, под ним текст. Текст приходит в push (t), а если Voxelify открыт в фоне, его знает страница.
// Когда текста нет, остаётся «Новые сообщения от …».
// Слова на языке человека (приложение хранит их в voxelify-nt); уведомление без подробностей говорит, что есть новое.
// спросить у открытой страницы её последнее уведомление; не ответила за 2,5 секунды — null
const askPage = (c, n) => new Promise(ok => {
  const m = new MessageChannel();
  m.port1.onmessage = x => ok(x.data);
  setTimeout(() => ok(null), 2500);
  c.postMessage({ vx: 'note', n }, [m.port2]);
});
self.addEventListener('push', e => {
  let d = null; try { d = e.data ? e.data.json() : null; } catch (x) { d = null; }
  e.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (l.some(c => c.visibilityState === 'visible')) return;
    const ru = /^ru/i.test(self.navigator.language);
    let T = { call: ru ? 'Вам звонят' : 'You are being called', msg: ru ? 'Новые сообщения от {name}' : 'New messages from {name}', dev: ru ? 'Вас ждёт музыка' : 'Music is waiting for you', any: ru ? 'Новое в Voxelify' : 'Something new in Voxelify' };
    try { const r = await caches.match(new URL('__nt', self.registration.scope).href); if (r) T = Object.assign(T, await r.json()); } catch (x) {}
    const k = d && typeof d.k === 'string' ? d.k : '', n = d && typeof d.n === 'string' ? d.n.slice(0, 40) : '', g = d && typeof d.g === 'string' ? d.g.slice(0, 60) : '', t = d && typeof d.t === 'string' ? d.t.slice(0, 140) : '';
    // «Не беспокоить»: уведомление приходит без звука и вибрации
    const o = { icon: 'icon-192.png', badge: 'icon-192.png', ...(T.q ? { silent: true } : {}) };
    if (k === 'call') return self.registration.showNotification(T.call, { ...o, body: [n, g].filter(Boolean).join(' · '), tag: 'vx-call', renotify: true, requireInteraction: true, ...(T.q ? {} : { vibrate: [300, 200, 300, 200, 300] }) });
    if (k === 'msg' && n) {
      const x = l.length ? await askPage(l[0], n) : null;
      if (x && x.title && x.body) return self.registration.showNotification(x.title, { ...o, body: x.body, tag: x.tag });
      if (t) return self.registration.showNotification([n, g].filter(Boolean).join(' · '), { ...o, body: t, tag: 'vx-m-' + n, renotify: true });
    }
    if (k === 'msg' && n) return self.registration.showNotification(String(T.msg).replace('{name}', n), { ...o, body: g, tag: 'vx-m-' + n, renotify: true });
    if (k === 'dev') return self.registration.showNotification(T.dev, { ...o, tag: 'vx-dev' });
    return self.registration.showNotification('Voxelify', { ...o, body: T.any, tag: 'vx' });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
