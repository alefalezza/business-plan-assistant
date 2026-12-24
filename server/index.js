/* Server dell'app: file statici, archivio dei piani e consulente IA. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { creaArchivio } from './archivio.js';
import { creaConsulente } from './consulente.js';

const PORTA = Number(process.env.PORT) || 8080;
const MODELLO = process.env.MODELLO_IA?.trim() || 'claude-opus-5-6';
const CHIAVE = process.env.ANTHROPIC_API_KEY?.trim();
const PUBBLICA = fileURLToPath(new URL('../public/', import.meta.url));
const MAX_CORPO = 2_000_000;
const TIPI = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const SICUREZZA = {
  'content-security-policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};

const archivio = creaArchivio(process.env.CARTELLA_DATI || './dati');
const consulente = CHIAVE
  ? creaConsulente({
      apiKey: CHIAVE,
      baseURL: process.env.ANTHROPIC_BASE_URL?.trim() || undefined,
      modello: MODELLO,
    })
  : null;

class Errore extends Error {
  constructor(stato, messaggio) {
    super(messaggio);
    this.stato = stato;
  }
}
const json = (res, stato, dati) => {
  res.writeHead(stato, {
    ...SICUREZZA,
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(dati));
};
const leggi = async (req) => {
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw new Errore(415, 'Serve JSON');
  const pezzi = [];
  let peso = 0;
  for await (const p of req) {
    peso += p.length;
    if (peso > MAX_CORPO) throw new Errore(413, 'Piano troppo grande');
    pezzi.push(p);
  }
  try {
    const v = JSON.parse(Buffer.concat(pezzi).toString('utf8'));
    if (v && typeof v == 'object' && !Array.isArray(v)) return v;
  } catch {}
  throw new Errore(400, 'JSON non valido');
};

async function conversa(req, res) {
  if (!consulente) throw new Errore(503, 'Consulente IA non configurato');
  const c = await leggi(req);
  const messaggi = Array.isArray(c.messaggi) ? c.messaggi : [];
  if (
    messaggi.at(-1)?.ruolo != 'user' ||
    messaggi.some((m) => !['user', 'assistant'].includes(m?.ruolo) || typeof m.testo != 'string')
  )
    throw new Errore(400, 'Conversazione non valida');
  res.writeHead(200, {
    ...SICUREZZA,
    'content-type': 'application/x-ndjson; charset=utf-8',
    'cache-control': 'no-store',
  });
  const stop = new AbortController();
  res.on('close', () => stop.abort());
  const invia = (tipo, dato) => res.write(JSON.stringify({ tipo, dato }) + '\n');
  await consulente({ ...c, messaggi, web: c.web === true }, invia, stop.signal);
  res.end();
}

async function statico(percorso, res) {
  const file = normalize(join(PUBBLICA, percorso == '/' ? 'index.html' : decodeURIComponent(percorso)));
  if (!file.startsWith(PUBBLICA.endsWith(sep) ? PUBBLICA : PUBBLICA + sep) || !TIPI[extname(file)])
    throw new Errore(404, 'Non trovato');
  const dati = await readFile(file).catch(() => {
    throw new Errore(404, 'Non trovato');
  });
  res.writeHead(200, { ...SICUREZZA, 'content-type': TIPI[extname(file)], 'cache-control': 'no-cache' });
  res.end(dati);
}

const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://locale');
    // Un altro sito aperto nel browser non deve poter usare l'app.
    if (
      pathname.startsWith('/api/') &&
      !['same-origin', 'none', undefined].includes(req.headers['sec-fetch-site'])
    )
      throw new Errore(403, 'Origine non ammessa');
    const id = /^\/api\/piani\/([\w-]{1,60})$/.exec(pathname)?.[1];
    const rotta = `${req.method} ${id ? '/api/piani/:id' : pathname}`;
    if (rotta == 'GET /api/stato') json(res, 200, { ia: !!consulente, modello: MODELLO });
    else if (rotta == 'GET /api/piani') json(res, 200, archivio.tutti());
    else if (rotta == 'PUT /api/piani/:id') {
      const piano = await leggi(req);
      if (piano.id !== id) throw new Errore(400, 'Identificativo non coerente');
      archivio.salva(id, piano);
      json(res, 200, { ok: true });
    } else if (rotta == 'DELETE /api/piani/:id') {
      archivio.elimina(id);
      json(res, 200, { ok: true });
    } else if (rotta == 'POST /api/consulente') await conversa(req, res);
    else if (req.method == 'GET' && !pathname.startsWith('/api/')) await statico(pathname, res);
    else throw new Errore(404, 'Non trovato');
  } catch (e) {
    if (!e.stato) console.error(e);
    if (res.headersSent) res.end();
    else json(res, e.stato || 500, { errore: e.stato ? e.message : 'Errore interno' });
  }
});
server.listen(PORTA, () =>
  console.log(
    `Assistente business plan pronto sulla porta ${PORTA}. Consulente IA: ${consulente ? MODELLO : 'non attivo'}`,
  ),
);

for (const segnale of ['SIGTERM', 'SIGINT'])
  process.on(segnale, () => {
    server.closeAllConnections();
    server.close(() => {
      archivio.chiudi();
      process.exit(0);
    });
  });
