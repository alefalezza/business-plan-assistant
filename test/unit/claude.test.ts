import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, test } from 'vitest';
import { examplePlan } from '../../src/shared/content/example.ts';
import type { AdvisorEvent, AdvisorRequest } from '../../src/web/advisor/protocol.ts';
import { askClaude, checkClaude } from '../../src/web/advisor/providers/claudeApi.ts';
import { claudeStream, type Exchange, proposing, REJECTED_KEY } from '../support/claude.ts';

let server: Server | undefined;
const stop = () => {
  server?.closeAllConnections();
  server?.close();
};
afterEach(stop);

/** API finta: uno scambio alla volta, poi rifiuta la chiave. */
const fakeApi = async (exchanges: Exchange[]) => {
  // biome-ignore lint/suspicious/noExplicitAny: corpo libero della richiesta
  const requests: any[] = [];
  server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    if (req.method === 'GET' && req.headers.authorization === 'Bearer valida') {
      requests.push(req.url);
      res.writeHead(200, { 'content-type': 'application/json' }).end('{"type":"model","id":"prova"}');
      return;
    }
    const exchange = body ? exchanges[requests.length] : undefined;
    requests.push(body && JSON.parse(body));
    if (exchange) res.writeHead(200, { 'content-type': 'text/event-stream' }).end(claudeStream(exchange));
    else res.writeHead(401, { 'content-type': 'application/json' }).end(REJECTED_KEY);
  });
  await new Promise<void>((ok) => server?.listen(0, '127.0.0.1', ok));
  return { baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, requests };
};
const { chat: _, ...plan } = examplePlan();
const question: AdvisorRequest = {
  messages: [
    { role: 'assistant', text: 'vecchio' },
    { role: 'user', text: 'Che rischi ho?' },
  ],
  web: false,
  step: 'risks',
  plan,
  results: null as unknown as AdvisorRequest['results'],
  openIssues: ['Punto'],
};
const answers = async (baseURL: string, request = question) => {
  const events: AdvisorEvent[] = [];
  const access = { apiKey: 'finta', baseURL, model: 'prova' };
  for await (const event of askClaude(access, request, new AbortController().signal)) events.push(event);
  return events;
};

test('il consulente inoltra testo e proposte e chiude il giro dello strumento', async () => {
  const proposals = [{ action: 'add', section: 'risks' }];
  const { baseURL, requests } = await fakeApi([
    proposing('Ecco.', proposals),
    { blocks: [{ type: 'text', text: 'Fine.' }], reason: 'end_turn' },
  ]);
  assert.deepEqual(await answers(baseURL), [
    { type: 'text', data: 'Ecco.' },
    { type: 'phase', data: 'Sto preparando le proposte.' },
    { type: 'proposals', data: proposals },
    { type: 'text', data: '\n\n' },
    { type: 'text', data: 'Fine.' },
  ]);
  assert.equal(requests[0].messages.length, 1);
  assert.equal(requests[0].messages[0].content[1].text, 'Che rischi ho?');
  const toolNames = requests[0].tools.map((t: { name: string }) => t.name);
  assert.deepEqual(toolNames, ['propose_changes']);
  assert.equal(requests[1].messages.at(-1).content[0].tool_use_id, 't1');
});

test('la ricerca web si aggiunge solo su richiesta', async () => {
  const { baseURL, requests } = await fakeApi([{ blocks: [], reason: 'end_turn' }]);
  await answers(baseURL, { ...question, web: true });
  const toolNames = requests[0].tools.map((t: { name: string }) => t.name);
  assert.deepEqual(toolNames, ['propose_changes', 'web_search']);
});

test('un errore dell’API diventa una spiegazione, senza la chiave', async () => {
  const { baseURL } = await fakeApi([]);
  const events = await answers(baseURL);
  assert.equal(events.length, 1);
  assert.match(String(events[0]?.data), /chiave API non è valida/);
  assert.doesNotMatch(String(events[0]?.data), /finta/);
});

test('la verifica della chiave distingue valida, rifiutata e rete assente', async () => {
  const { baseURL, requests } = await fakeApi([]);
  await checkClaude({ apiKey: 'valida', baseURL, model: 'prova' });
  assert.deepEqual(requests, ['/v1/models/prova']);
  await assert.rejects(checkClaude({ apiKey: 'altra', baseURL, model: 'prova' }), /non è valida/);
  stop();
  await assert.rejects(
    checkClaude({ apiKey: 'valida', baseURL, model: 'prova' }),
    /Controlla la connessione/,
  );
});
