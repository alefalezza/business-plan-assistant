/* File dell'interfaccia, preparati da Vite nella cartella dist. */
import { readFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { ErroreHttp, INTESTAZIONI_SICUREZZA } from './http.ts';

const TIPI: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const decodifica = (percorso: string) => {
  try {
    return decodeURIComponent(percorso);
  } catch {
    throw new ErroreHttp(400, 'Indirizzo non valido');
  }
};

export const serviFile = async (cartella: string, percorso: string, res: ServerResponse) => {
  const radice = cartella.endsWith(sep) ? cartella : cartella + sep;
  const file = normalize(join(radice, percorso === '/' ? 'index.html' : decodifica(percorso)));
  const tipo = TIPI[extname(file)];
  const nonTrovato = new ErroreHttp(404, 'Non trovato');
  if (!file.startsWith(radice) || !tipo) throw nonTrovato;
  const dati = await readFile(file).catch(() => {
    throw nonTrovato;
  });
  res.writeHead(200, { ...INTESTAZIONI_SICUREZZA, 'content-type': tipo, 'cache-control': 'no-cache' });
  res.end(dati);
};
