/* Server dell'app: file statici e consulente IA. */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { type AdvisorRequest, advisorRequestSchema, type SendEvent } from '../shared/protocol.ts';
import { HttpError, readJson, SECURITY_HEADERS, sendJson } from './http.ts';
import { serveFile } from './staticFiles.ts';

export type Advisor = (request: AdvisorRequest, send: SendEvent, signal: AbortSignal) => Promise<void>;

interface Dependencies {
  /** Null se manca la chiave API. */
  advisor: Advisor | null;
  model: string;
  webDir: string;
  allowedHosts: readonly string[];
}
type Handler = (req: IncomingMessage, res: ServerResponse) => Promise<void> | void;

const createRoutes = ({ advisor, model }: Dependencies): Record<string, Handler> => ({
  'GET /api/status': (_req, res) => sendJson(res, 200, { ai: !!advisor, model }),

  'POST /api/advisor': async (req, res) => {
    if (!advisor) throw new HttpError(503, 'Consulente IA non configurato');
    const request = await readJson(req, advisorRequestSchema);
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'content-type': 'application/x-ndjson; charset=utf-8',
      'cache-control': 'no-store',
    });
    const abortController = new AbortController();
    res.on('close', () => abortController.abort());
    await advisor(request, (event) => res.write(`${JSON.stringify(event)}\n`), abortController.signal);
    res.end();
  },
});

/** Un altro sito aperto nel browser non deve poter usare l'app, nemmeno puntando il suo nome a questo computer. */
const checkOrigin = (req: IncomingMessage, allowedHosts: readonly string[]) => {
  const name = (req.headers.host ?? '').toLowerCase().replace(/:\d+$/, '');
  if (!allowedHosts.includes(name)) throw new HttpError(403, 'Host non ammesso');
  const site = req.headers['sec-fetch-site'];
  if (site !== undefined && site !== 'same-origin' && site !== 'none')
    throw new HttpError(403, 'Origine non ammessa');
};

export const createApp = (dependencies: Dependencies) => {
  const routes = createRoutes(dependencies);

  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    if (!pathname.startsWith('/api/')) {
      if (req.method !== 'GET') throw new HttpError(404, 'Non trovato');
      return serveFile(dependencies.webDir, pathname, res);
    }
    checkOrigin(req, dependencies.allowedHosts);
    const route = routes[`${req.method} ${pathname}`];
    if (!route) throw new HttpError(404, 'Non trovato');
    return route(req, res);
  };

  return createServer(async (req, res) => {
    try {
      await handle(req, res);
    } catch (error) {
      const expected = error instanceof HttpError;
      if (!expected) console.error(error);
      if (res.headersSent) res.end();
      else
        sendJson(res, expected ? error.status : 500, {
          error: expected ? error.message : 'Errore interno',
        });
    }
  });
};
