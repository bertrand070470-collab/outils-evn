// Service worker de la carte Aires de Jeux (EVN Strasbourg)
// Ne gère QUE les fichiers de la carte : les autres outils du dépôt ne sont pas touchés.
// Stratégie « réseau d'abord » : toujours la dernière version en ligne, la copie en cache sert hors réseau.
const CACHE = 'aires-evn-v1';
const APP = ['Aires_Jeux_Strasbourg.html', 'manifest-aires.webmanifest', 'icon-aires-192.png', 'icon-aires-512.png'];
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
];
const appUrls = APP.map(f => new URL(f, self.registration.scope).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await Promise.all(appUrls.map(u => c.add(u).catch(() => {})));
    await Promise.all(LIBS.map(u => fetch(u, {mode: 'no-cors'}).then(r => c.put(u, r)).catch(() => {})));
  }));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('aires-evn-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url.split('#')[0], clean = url.split('?')[0];
  if (!appUrls.includes(clean) && !LIBS.includes(clean)) return; // tout le reste passe normalement
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(clean, copy));
      return r;
    }).catch(() => caches.match(clean))
  );
});
