import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type RequestListener, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test, vi } from 'vitest';
import { createAdvisor } from '../../src/server/advisor/respond.ts';
import { createApp } from '../../src/server/app.ts';
import { readConfig } from '../../src/server/config.ts';
import { createPlanStore, type PlanStore } from '../../src/server/planStore.ts';
import type { AdvisorEvent } from '../../src/shared/protocol.ts';

let folder: string;
let store: PlanStore;
let server: Server;
let base: string;
const cleanups: (() => void)[] = [];

const subscribe = (s: Server) =>
  new Promise<string>((ok) => {
    s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as AddressInfo).port}`));
  });

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'bpa-'));
  writeFileSync(join(folder, 'index.html'), 'pagina');
  store = createPlanStore(folder);
  server = createApp({
    store,
    advisor: null,
    model: 'prova',
    webDir: folder,
    allowedHosts: readConfig({}).allowedHosts,
  });
  base = await subscribe(server);
});
afterEach(() => {
  server.closeAllConnections();
  server.close();
  store.close();
  for (const close of cleanups.splice(0)) close();
  rmSync(folder, { recursive: true });
});

const put = (id: string, body: unknown) =>
  fetch(`${base}/api/plans/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
/** fetch non permette di cambiare l'header Host. */
const statusWith = (headers: Record<string, string>, path = '/api/plans') =>
  new Promise<number | undefined>((ok) => {
    request(`${base}${path}`, { headers }, (r) => {
      r.resume();
      ok(r.statusCode);
    }).end();
  });

test('salva, rilegge ed elimina un piano, contando le versioni', async () => {
  const plan = { id: 'a', updatedAt: 1, idea: { name: 'A' } };
  assert.deepEqual(await (await put('a', { plan, version: 0 })).json(), { version: 1 });
  const after = { ...plan, updatedAt: 2 };
  assert.deepEqual(await (await put('a', { plan: after, version: 1 })).json(), { version: 2 });
  assert.deepEqual(await (await fetch(`${base}/api/plans`)).json(), [{ plan: after, version: 2 }]);
  await fetch(`${base}/api/plans/a`, { method: 'DELETE' });
  assert.deepEqual(await (await fetch(`${base}/api/plans`)).json(), []);
});

test('chi parte da una versione superata riceve un conflitto, non un falso "salvato"', async () => {
  await put('a', { plan: { id: 'a', updatedAt: 1 }, version: 0 });
  await put('a', { plan: { id: 'a', updatedAt: 2 }, version: 1 });
  const conflict = await put('a', { plan: { id: 'a', updatedAt: 3 }, version: 1 });
  assert.equal(conflict.status, 409);
  assert.deepEqual(await conflict.json(), { plan: { id: 'a', updatedAt: 2 }, version: 2 });
  // Nuovo tentativo dopo una risposta andata persa: il contenuto è già quello.
  assert.equal((await put('a', { plan: { id: 'a', updatedAt: 2 }, version: 1 })).status, 200);
});

test('risponde solo a questo computer e alle proprie pagine', async () => {
  assert.equal(readConfig({}).address, '127.0.0.1');
  assert.equal(await statusWith({}), 200);
  assert.equal(await statusWith({ host: 'localhost:8080' }), 200);
  assert.equal(await statusWith({ host: 'sito-malevolo.example' }), 403);
  assert.equal(await statusWith({ 'sec-fetch-site': 'cross-site' }), 403);
});

test('richieste non valide ricevono un errore chiaro', async () => {
  assert.equal((await put('a', { plan: { id: 'b' }, version: 0 })).status, 400);
  assert.equal((await put('a', { plan: { id: 'a' } })).status, 400);
  assert.equal((await fetch(`${base}/api/plans/a`, { method: 'PUT', body: 'x' })).status, 415);
  assert.equal((await fetch(`${base}/api/other`)).status, 404);
  const advisor = await fetch(`${base}/api/advisor`, { method: 'POST' });
  assert.equal(advisor.status, 503);
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal(await statusWith({}, '/%E0%A4%A'), 400);
  assert.equal(await statusWith({}, '/..%2f..%2fpackage.json'), 404);
  assert.equal(await statusWith({}, '/plans.sqlite'), 404);
});

/** API finta: risponde in streaming con i blocchi indicati, uno scambio alla volta. */
const fakeApi = async (exchanges: { blocks: object[]; reason: string }[]) => {
  // biome-ignore lint/suspicious/noExplicitAny: corpo libero della richiesta
  const requests: any[] = [];
  const handler: RequestListener = async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    requests.push(JSON.parse(body));
    const exchange = exchanges[requests.length - 1];
    if (!exchange) {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end('{"type":"error","error":{"type":"authentication_error","message":"no"}}');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const send = (type: string, data: object) =>
      res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    const usage = { input_tokens: 1, output_tokens: 1 };
    send('message_start', {
      message: {
        id: 'm',
        type: 'message',
        role: 'assistant',
        model: 'x',
        content: [],
        stop_reason: null,
        usage,
      },
    });
    // biome-ignore lint/suspicious/noExplicitAny: blocchi di prova
    exchange.blocks.forEach((block: any, index) => {
      const text = block.type === 'text';
      send('content_block_start', {
        index,
        content_block: text ? { type: 'text', text: '' } : { ...block, input: {} },
      });
      send('content_block_delta', {
        index,
        delta: text
          ? { type: 'text_delta', text: block.text }
          : { type: 'input_json_delta', partial_json: JSON.stringify(block.input) },
      });
      send('content_block_stop', { index });
    });
    send('message_delta', { delta: { stop_reason: exchange.reason, stop_sequence: null }, usage });
    send('message_stop', {});
    res.end();
  };
  const fake = createServer(handler);
  cleanups.push(() => {
    fake.closeAllConnections();
    fake.close();
  });
  return { baseURL: await subscribe(fake), requests };
};
const question = {
  messages: [
    { role: 'assistant' as const, text: 'vecchio' },
    { role: 'user' as const, text: 'Che rischi ho?' },
  ],
  web: false,
  step: 'Rischi',
  plan: { idea: { name: 'A' } },
  results: null,
  openIssues: ['Punto'],
};

test('il consulente inoltra testo e proposte e chiude il giro dello strumento', async () => {
  const proposals = [{ action: 'add', section: 'risks' }];
  const { baseURL, requests } = await fakeApi([
    {
      blocks: [
        { type: 'text', text: 'Ecco.' },
        { type: 'tool_use', id: 't1', name: 'propose_changes', input: { proposals } },
      ],
      reason: 'tool_use',
    },
    { blocks: [{ type: 'text', text: 'Fine.' }], reason: 'end_turn' },
  ]);
  const events: AdvisorEvent[] = [];
  const respond = createAdvisor({ apiKey: 'finta', baseURL, model: 'prova' });
  await respond(question, (e) => events.push(e), new AbortController().signal);
  assert.deepEqual(events, [
    { type: 'text', data: 'Ecco.' },
    { type: 'phase', data: 'Sto preparando le proposte.' },
    { type: 'proposals', data: proposals },
    { type: 'text', data: '\n\n' },
    { type: 'text', data: 'Fine.' },
  ]);
  assert.equal(requests[0].messages.length, 1);
  assert.equal(requests[0].messages[0].content[1].text, 'Che rischi ho?');
  assert.deepEqual(
    requests[0].tools.map((t: { name: string }) => t.name),
    ['propose_changes'],
  );
  assert.equal(requests[1].messages.at(-1).content[0].tool_use_id, 't1');
});

test('un errore dell’API diventa una spiegazione per la persona', async () => {
  const { baseURL } = await fakeApi([]);
  const silenced = vi.spyOn(console, 'error').mockImplementation(() => {});
  const events: AdvisorEvent[] = [];
  const respond = createAdvisor({ apiKey: 'finta', baseURL, model: 'prova' });
  await respond(question, (e) => events.push(e), new AbortController().signal);
  silenced.mockRestore();
  assert.equal(events.length, 1);
  assert.match(String(events[0]?.data), /chiave API non è valida/);
});
