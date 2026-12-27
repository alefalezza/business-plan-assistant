/* Scrive nella build il service worker con l'elenco dei file da conservare per l'uso senza rete. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';

const SOURCE = new URL('../src/web/serviceWorker.js', import.meta.url);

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
