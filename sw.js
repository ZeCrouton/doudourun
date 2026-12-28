// Doudou Run : jeu disponible hors ligne une fois installé.
// Réseau d'abord (toujours la dernière version), copie locale si pas de réseau ou trop lent.
const CACHE = 'doudou-run';
const FICHIERS = ['./', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'icone-180.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE); for (const r of await c.keys()) if (r.url.includes('maj=')) await c.delete(r);
  await self.clients.claim();
})()));
const date = (r) => Date.parse(r?.headers.get('last-modified')) || 0;

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('maj')) return;   // ?maj= : la page cherche une nouvelle version, toujours en direct
  const cle = e.request.mode === 'navigate' ? './' : e.request;
  const reseau = fetch(u.href, { cache: 'no-cache' }).then(async (r) => {
    if (!r.ok) return r;
    // Juste après une mise en ligne, l'hébergeur peut encore servir l'ancienne version : elle ne remplace jamais une copie plus récente.
    const c = await caches.open(CACHE), la = await c.match(cle, { ignoreSearch: true });
    if (la && date(la) > date(r)) return la;
    const copie = r.clone(); await c.put(cle, copie); return r;
  });
  e.waitUntil(reseau.catch(() => {}));
  e.respondWith((async () => {
    const local = await caches.match(cle, { ignoreSearch: true });
    if (!local) return reseau;
    const lent = new Promise((ok) => setTimeout(() => ok(local), 4000));
    return Promise.race([reseau.catch(() => local), lent]);
  })());
});
