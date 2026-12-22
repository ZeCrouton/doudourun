// Doudou Run : jeu disponible hors ligne une fois installé.
// Réseau d'abord (toujours la dernière version), copie locale si pas de réseau ou trop lent.
const CACHE = 'doudou-run';
const FICHIERS = ['./', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'icone-180.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const cle = e.request.mode === 'navigate' ? './' : e.request;
  const reseau = fetch(u.href, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) { const copie = r.clone(); await (await caches.open(CACHE)).put(cle, copie); }
    return r;
  });
  e.waitUntil(reseau.catch(() => {}));
  e.respondWith((async () => {
    const local = await caches.match(cle, { ignoreSearch: true });
    if (!local) return reseau;
    const lent = new Promise((ok) => setTimeout(() => ok(local), 4000));
    return Promise.race([reseau.catch(() => local), lent]);
  })());
});
