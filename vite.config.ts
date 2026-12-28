import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { appName } from './build/appName.ts';
import { offline, removeOffline } from './build/offline.ts';
import { protectedPage, readPublicUrl } from './build/page.ts';
import { weightLimit } from './build/weight.ts';

// Porta fissa: con un'altra il browser aprirebbe un archivio diverso, vuoto.
const LOCAL = { host: '127.0.0.1', port: 8080, strictPort: true };

export default defineConfig(({ mode }) => {
  // Da variabile d'ambiente oppure dal file .env
  const publicUrl = readPublicUrl(loadEnv(mode, import.meta.dirname, 'PUBLIC_URL').PUBLIC_URL);
  return {
    root: 'src/web',
    publicDir: 'public',
    base: publicUrl?.pathname ?? './',
    build: {
      outDir: '../../dist',
      emptyOutDir: true,
      assetsInlineLimit: 0, // la CSP accetta font e script solo dalla propria origine
    },
    server: LOCAL,
    preview: LOCAL,
    plugins: [react(), protectedPage(publicUrl), weightLimit(), appName(), offline(), removeOffline()],
  };
});
