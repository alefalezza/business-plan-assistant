/* Server di soli file e senza header di sicurezza, come lo spazio web più semplice. */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

export const serveFiles = async ({ folder = DIST, path = '/' } = {}) => {
  let current = folder;
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://x');
    const name = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    const file = join(current, normalize(name.slice(path.length)));
    if (
      !name.startsWith(path) ||
      !file.startsWith(current) ||
      !existsSync(file) ||
      !statSync(file).isFile()
    ) {
      res.writeHead(404).end();
      return;
    }
    // Molti server, compreso quello di Vite, aggiungono Vary: la copia per l'uso senza rete deve reggerlo.
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    res.writeHead(200, { 'content-type': type, vary: 'Origin' });
    createReadStream(file).pipe(res);
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  return {
    address: `http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`,
    /** Pubblica un'altra build allo stesso indirizzo. */
    publish: (other: string) => {
      current = other;
    },
    async stop() {
      if (!server.listening) return;
      server.closeAllConnections();
      await new Promise((ok) => server.close(ok));
    },
  };
};
