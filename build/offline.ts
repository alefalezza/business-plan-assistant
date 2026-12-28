/* Scrive nella build il service worker con l'elenco dei file da conservare per l'uso senza rete. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';

const SOURCE = new URL('../src/web/serviceWorker.js', import.meta.url);

/*
 * In sviluppo: `pnpm start` usa lo stesso indirizzo e il suo service worker continuerebbe a mostrare la vecchia
 * build. Il browser ne cerca da solo una nuova versione: trova questa, che toglie la copia e ricarica la pagina.
 * I piani non sono nella copia e restano dove sono.
 */
const REMOVAL = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  const remove = async () => {
    const names = await caches.keys();
    const prefix = 'bpa ' + self.registration.scope + ' ';
    await Promise.all(names.filter((n) => n.startsWith(prefix)).map((n) => caches.delete(n)));
    await self.registration.unregister();
    for (const page of await self.clients.matchAll({ type: 'window' })) page.navigate(page.url);
  };
  event.waitUntil(remove());
});
`;

export const removeOffline = (): Plugin => ({
  name: 'remove-offline',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.split('?')[0] !== `${server.config.base}sw.js`) return next();
      res.setHeader('content-type', 'text/javascript');
      res.setHeader('cache-control', 'no-store');
      res.end(REMOVAL);
    });
  },
});

export const offline = (): Plugin => {
  let folder = '';
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      folder = join(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => join(entry.parentPath, entry.name))
        .sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(file.slice(folder.length)).update(readFileSync(file));
      const addresses = files
        .map((file) => file.slice(folder.length + 1).replaceAll(sep, '/'))
        .map((file) => (file === 'index.html' ? './' : file));
      const worker = readFileSync(SOURCE, 'utf8')
        .replace("'VERSIONE'", () => JSON.stringify(hash.digest('hex').slice(0, 16)))
        .replace("['FILE']", () => JSON.stringify(addresses));
      writeFileSync(join(folder, 'sw.js'), worker);
    },
  };
};
