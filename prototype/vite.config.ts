import { defineConfig } from 'vite';
import { connectSources } from './lib/providers.ts';

const POLICY = [
  "default-src 'self'",
  `connect-src 'self' ${connectSources().join(' ')}`,
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');

// `localhost`: OpenRouter lo ammette come ritorno dall'accesso.
const LOCAL = { host: 'localhost', port: 5190, strictPort: true };

export default defineConfig({
  build: { target: 'esnext', assetsInlineLimit: 0 },
  server: LOCAL,
  preview: LOCAL,
  plugins: [
    {
      name: 'protected-page',
      apply: 'build',
      transformIndexHtml: () => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'content-security-policy', content: POLICY },
          injectTo: 'head-prepend',
        },
        { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
      ],
    },
  ],
});
