/* CLASH OF MAZIAR — سرویس‌ورکر (کش آفلاین) */
const V = 'clash-of-maziar-v5';
const CORE = ['./','index.html','game.html','music.js','welcome.html','about.html','howto.html','family.html','offline.html','style.css','pages.css','pages.js','cards.js','game.js','online.js','manifest.webmanifest',
  'icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-192.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  const ok = res => res && (res.ok || res.type === 'opaque');
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => { if (ok(res)) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('offline.html'))));
    return;
  }
  // فونت‌ها و عکس‌ها و بقیه: اول کش، همزمان به‌روزرسانی
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => { if (ok(res) && (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname))) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
