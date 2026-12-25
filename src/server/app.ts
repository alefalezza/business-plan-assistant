/* Server dell'app: file statici, archivio dei piani e consulente IA. */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { z } from 'zod';
import { type AdvisorRequest, advisorRequestSchema, type SendEvent } from '../shared/protocol.ts';
import { HttpError, readJson, SECURITY_HEADERS, sendJson } from './http.ts';
import type { PlanStore } from './planStore.ts';
import { serveFile } from './staticFiles.ts';

export type Advisor = (request: AdvisorRequest, send: SendEvent, signal: AbortSignal) => Promise<void>;

interface Dependencies {
  store: PlanStore;
  /** Null se manca la chiave API. */
  advisor: Advisor | null;
  model: string;
  webDir: string;
  allowedHosts: readonly string[];
}
type Handler = (req: IncomingMessage, res: ServerResponse, id: string) => Promise<void> | void;

const saveSchema = z.object({
  version: z.number().int().min(0),
  plan: z.looseObject({ id: z.string(), updatedAt: z.number().optional() }),
});

const createRoutes = ({ store, advisor, model }: Dependencies): Record<string, Handler> => ({
  'GET /api/status': (_req, res) => sendJson(res, 200, { ai: !!advisor, model }),

  'GET /api/plans': (_req, res) => sendJson(res, 200, store.all()),

  'PUT /api/plans/:id': async (req, res, id) => {
    const { plan, version } = await readJson(req, saveSchema);
    if (plan.id !== id) throw new HttpError(400, 'Identificativo non coerente');
    const result = store.save(plan, version);
    if (result.outcome === 'conflict') sendJson(res, 409, result.current);
    else sendJson(res, 200, { version: result.version });
  },

  'DELETE /api/plans/:id': (_req, res, id) => {
    store.remove(id);
    sendJson(res, 200, { ok: true });
  },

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
    const id = /^\/api\/plans\/([\w-]{1,60})$/.exec(pathname)?.[1] ?? '';
    const route = routes[`${req.method} ${id ? '/api/plans/:id' : pathname}`];
    if (!route) throw new HttpError(404, 'Non trovato');
    return route(req, res, id);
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
