import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/web',
  publicDir: 'statici',
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
    assetsInlineLimit: 0, // la CSP accetta font e script solo dal server
  },
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } },
});
