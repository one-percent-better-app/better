// Damit die App auch ohne Internet startet: zuerst die neueste Version laden, sonst die gespeicherte.
const CACHE = 'one-percent-better';
const FILES = ['./', 'styles.css', 'app.js', 'quotes.js', 'sync.js', 'push.js', 'konto.js', 'quests.js', 'game.js', 'training.js', 'icon.svg', 'manifest.webmanifest', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true }))
    || (e.request.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
// Erinnerung am Abend anzeigen und beim Antippen die App öffnen
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch { /* ohne Text */ }
  e.waitUntil(self.registration.showNotification(m.title || '1% Better Everyday', { body: m.body || 'Deine Quests warten.', icon: 'icon-192.png', tag: 'erinnerung' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => all[0] ? all[0].focus() : self.clients.openWindow('./')));
});
