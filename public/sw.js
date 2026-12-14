/* MatcBuddy service worker: telefona bildirim (Web Push) ve "ana ekrana ekle".
   Uygulamanın kendisini önbelleğe almaz; sayfalar her zaman ağdan güncel yüklenir.
   Yalnızca internet yokken gösterilecek offline.html saklanır. Bkz. src/pwa.js, MatcBuddy/docs/push-api.md */

const OFFLINE_CACHE = 'mb-offline-v1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) => cache.addAll([new Request(OFFLINE_URL, { cache: 'reload' }), '/logo192.png']))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mb-offline-') && k !== OFFLINE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Sayfa açılışı (navigasyon): önce ağ; ağ yoksa "Bağlantı yok" sayfası. Diğer istekler hiç ellenmez.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.mode !== 'navigate' || req.method !== 'GET') return;
  event.respondWith(
    fetch(req).catch(() => caches.match(OFFLINE_URL).then((res) => res || Response.error()))
  );
});

// Sunucudan gelen bildirim: { title, body, url, tag }
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data && event.data.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'MatcBuddy', {
      body: data.body || '',
      icon: '/logo192.png',
      tag: data.tag,
      renotify: !!data.tag,
      data: { url: data.url || '/home' },
    })
  );
});

// Bildirime dokununca: açık bir pencere varsa onu ilgili sayfaya götür, yoksa yeni pencere aç
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/home', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      const win = wins.find((w) => w.url.startsWith(self.location.origin));
      if (win) return win.focus().then(() => win.navigate(url)).catch(() => self.clients.openWindow(url));
      return self.clients.openWindow(url);
    })
  );
});
