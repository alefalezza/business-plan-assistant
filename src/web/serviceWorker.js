/*
 * Uso senza rete: conserva solo i file dell'app, mai piani, chiavi o risposte del consulente.
 * La build sostituisce versione ed elenco dei file (vedi build/offline.ts).
 */
const VERSION = 'VERSIONE';
const FILES = ['FILE'];

const PREFIX = `bpa ${self.registration.scope} `;
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  const requests = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  const removeOld = async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
  };
  event.waitUntil(removeOld());
});

// La nuova versione aspetta finché la persona non accetta l'aggiornamento.
self.addEventListener('message', (event) => {
  if (event.data === 'update') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const answer = async () => {
    const cache = await caches.open(CACHE);
    // Con «Vary: Origin», che molti server aggiungono, gli script non risulterebbero nella copia.
    const options = { ignoreSearch: true, ignoreVary: true };
    const found = await cache.match(request.mode === 'navigate' ? './' : request, options);
    return found ?? fetch(request);
  };
  event.respondWith(answer());
});
