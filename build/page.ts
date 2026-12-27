/* Protezioni e indirizzo scritti nella pagina: chi la ospita può non permettere header propri. */
import type { HtmlTagDescriptor, Plugin } from 'vite';

/** Uniche destinazioni ammesse: l'app, Anthropic e i programmi su questo computer. */
const POLICY = [
  "default-src 'self'",
  "connect-src 'self' https://api.anthropic.com http://localhost:* http://127.0.0.1:*",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');

const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({
  tag: 'meta',
  attrs,
  injectTo: 'head-prepend',
});

/** Legge PUBLIC_URL, l'indirizzo di pubblicazione. Se manca, l'app funziona a qualunque indirizzo. */
export const readPublicUrl = (value: string | undefined) => {
  if (!value?.trim()) return null;
  const url = URL.parse(value.trim());
  const local = url?.hostname === 'localhost' || url?.hostname === '127.0.0.1';
  if (!url || (url.protocol !== 'https:' && !(local && url.protocol === 'http:')))
    throw new Error(`PUBLIC_URL deve essere un indirizzo https completo, non "${value}"`);
  url.search = '';
  url.hash = '';
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
};

export const protectedPage = (publicUrl: URL | null): Plugin => ({
  name: 'protected-page',
  apply: 'build', // in sviluppo Vite usa connessioni proprie
  transformIndexHtml: () => [
    meta({ 'http-equiv': 'content-security-policy', content: POLICY }),
    meta({ name: 'referrer', content: 'no-referrer' }),
    ...(publicUrl
      ? [{ tag: 'link', attrs: { rel: 'canonical', href: publicUrl.href }, injectTo: 'head' as const }]
      : []),
  ],
});
