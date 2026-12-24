/* Server dell'app: file statici, archivio dei piani e consulente IA. */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { z } from 'zod';
import {
  type InviaEvento,
  type RichiestaConsulente,
  schemaRichiestaConsulente,
} from '../shared/protocollo.ts';
import type { Archivio } from './archivio.ts';
import { ErroreHttp, INTESTAZIONI_SICUREZZA, leggiJson, rispondiJson } from './http.ts';
import { serviFile } from './statici.ts';

export type Consulente = (
  richiesta: RichiestaConsulente,
  invia: InviaEvento,
  signal: AbortSignal,
) => Promise<void>;

interface Dipendenze {
  archivio: Archivio;
  /** Null se manca la chiave API. */
  consulente: Consulente | null;
  modello: string;
  cartellaWeb: string;
  hostAmmessi: readonly string[];
}
type Gestore = (req: IncomingMessage, res: ServerResponse, id: string) => Promise<void> | void;

const schemaSalvataggio = z.object({
  versione: z.number().int().min(0),
  piano: z.looseObject({ id: z.string(), upd: z.number().optional() }),
});

const creaRotte = ({ archivio, consulente, modello }: Dipendenze): Record<string, Gestore> => ({
  'GET /api/stato': (_req, res) => rispondiJson(res, 200, { ia: !!consulente, modello }),

  'GET /api/piani': (_req, res) => rispondiJson(res, 200, archivio.tutti()),

  'PUT /api/piani/:id': async (req, res, id) => {
    const { piano, versione } = await leggiJson(req, schemaSalvataggio);
    if (piano.id !== id) throw new ErroreHttp(400, 'Identificativo non coerente');
    const risultato = archivio.salva(piano, versione);
    if (risultato.esito === 'conflitto') rispondiJson(res, 409, risultato.attuale);
    else rispondiJson(res, 200, { versione: risultato.versione });
  },

  'DELETE /api/piani/:id': (_req, res, id) => {
    archivio.elimina(id);
    rispondiJson(res, 200, { ok: true });
  },

  'POST /api/consulente': async (req, res) => {
    if (!consulente) throw new ErroreHttp(503, 'Consulente IA non configurato');
    const richiesta = await leggiJson(req, schemaRichiestaConsulente);
    res.writeHead(200, {
      ...INTESTAZIONI_SICUREZZA,
      'content-type': 'application/x-ndjson; charset=utf-8',
      'cache-control': 'no-store',
    });
    const interruzione = new AbortController();
    res.on('close', () => interruzione.abort());
    await consulente(richiesta, (evento) => res.write(`${JSON.stringify(evento)}\n`), interruzione.signal);
    res.end();
  },
});

/** Un altro sito aperto nel browser non deve poter usare l'app, nemmeno puntando il suo nome a questo computer. */
const controllaOrigine = (req: IncomingMessage, hostAmmessi: readonly string[]) => {
  const nome = (req.headers.host ?? '').toLowerCase().replace(/:\d+$/, '');
  if (!hostAmmessi.includes(nome)) throw new ErroreHttp(403, 'Host non ammesso');
  const sito = req.headers['sec-fetch-site'];
  if (sito !== undefined && sito !== 'same-origin' && sito !== 'none')
    throw new ErroreHttp(403, 'Origine non ammessa');
};

export const creaApp = (dipendenze: Dipendenze) => {
  const rotte = creaRotte(dipendenze);

  const gestisci = async (req: IncomingMessage, res: ServerResponse) => {
    const { pathname } = new URL(req.url ?? '/', 'http://locale');
    if (!pathname.startsWith('/api/')) {
      if (req.method !== 'GET') throw new ErroreHttp(404, 'Non trovato');
      return serviFile(dipendenze.cartellaWeb, pathname, res);
    }
    controllaOrigine(req, dipendenze.hostAmmessi);
    const id = /^\/api\/piani\/([\w-]{1,60})$/.exec(pathname)?.[1] ?? '';
    const rotta = rotte[`${req.method} ${id ? '/api/piani/:id' : pathname}`];
    if (!rotta) throw new ErroreHttp(404, 'Non trovato');
    return rotta(req, res, id);
  };

  return createServer(async (req, res) => {
    try {
      await gestisci(req, res);
    } catch (errore) {
      const previsto = errore instanceof ErroreHttp;
      if (!previsto) console.error(errore);
      if (res.headersSent) res.end();
      else
        rispondiJson(res, previsto ? errore.stato : 500, {
          errore: previsto ? errore.message : 'Errore interno',
        });
    }
  });
};
