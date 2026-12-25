/* File dell'interfaccia, preparati da Vite nella cartella dist. */
import { readFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { HttpError, SECURITY_HEADERS } from './http.ts';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const decode = (path: string) => {
  try {
    return decodeURIComponent(path);
  } catch {
    throw new HttpError(400, 'Indirizzo non valido');
  }
};

export const serveFile = async (folder: string, path: string, res: ServerResponse) => {
  const root = folder.endsWith(sep) ? folder : folder + sep;
  const file = normalize(join(root, path === '/' ? 'index.html' : decode(path)));
  const type = MIME_TYPES[extname(file)];
  const notFound = new HttpError(404, 'Non trovato');
  if (!file.startsWith(root) || !type) throw notFound;
  const data = await readFile(file).catch(() => {
    throw notFound;
  });
  res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': type, 'cache-control': 'no-cache' });
  res.end(data);
};
