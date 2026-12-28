/* Scrive il nome dell'app al posto di %APP_NAME% nella pagina e nel manifest. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { APP_NAME } from '../src/shared/appName.ts';

const MANIFEST = 'manifest.webmanifest';
const escapeHtml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
/** Il manifest con il nome, senza rompere il JSON se il nome contiene virgolette. */
const readManifest = (folder: string) =>
  readFileSync(join(folder, MANIFEST), 'utf8').replaceAll('"%APP_NAME%"', () => JSON.stringify(APP_NAME));

export const appName = (): Plugin => {
  let outDir = '';
  return {
    name: 'app-name',
    configResolved(config) {
      if (config.command === 'build') outDir = join(config.root, config.build.outDir);
    },
    transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', () => escapeHtml(APP_NAME)),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== `${server.config.base}${MANIFEST}`) return next();
        res.setHeader('content-type', 'application/manifest+json');
        res.end(readManifest(server.config.publicDir));
      });
    },
    closeBundle() {
      if (outDir) writeFileSync(join(outDir, MANIFEST), readManifest(outDir));
    },
  };
};
