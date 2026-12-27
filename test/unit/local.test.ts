import assert from 'node:assert/strict';
import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, test, vi } from 'vitest';
import { examplePlan } from '../../src/shared/content/example.ts';
import { analyze } from '../../src/shared/domain/analysis.ts';
import { STEPS, type Step } from '../../src/shared/steps.ts';
import type { AdvisorEvent, AdvisorRequest } from '../../src/web/advisor/protocol.ts';
import { createLocal, listLocalModels, parseAddress } from '../../src/web/advisor/providers/local.ts';
import { buildLocalMessages } from '../../src/web/advisor/providers/localContext.ts';
import { summarizeResults } from '../../src/web/advisor/resultsSummary.ts';
import { callChunk, endChunk, localStream, textChunk, usageChunk } from '../support/local.ts';

let server: Server | undefined;
const stop = () => {
  server?.closeAllConnections();
  server?.close();
};
beforeEach(() => {
  vi.stubGlobal('location', { origin: 'https://app.example' });
});
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});

const serve = async (listener: RequestListener) => {
  server = createServer(listener);
  await new Promise<void>((ok) => server?.listen(0, '127.0.0.1', ok));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};
const request = (step: Step = 'risks', web = false): AdvisorRequest => {
  const { chat: _, ...plan } = examplePlan();
  return {
    messages: [{ role: 'user', text: 'Che rischi ho?' }],
    web,
    step,
    plan,
    results: summarizeResults(analyze(examplePlan())),
    openIssues: [],
  };
};
const ask = async (address: string, signal = new AbortController().signal) => {
  const events: AdvisorEvent[] = [];
  for await (const event of createLocal({ address, model: 'm' }).ask(request(), signal)) events.push(event);
  return events;
};
const answering = (chunks: object[]) => serve((_req, res) => res.writeHead(200).end(localStream(chunks)));

test('accetta solo indirizzi di questo computer', () => {
  assert.equal(parseAddress(' http://localhost:1234/v1 '), 'http://localhost:1234');
  assert.equal(parseAddress('http://127.0.0.1:11434'), 'http://127.0.0.1:11434');
  for (const wrong of [
    '',
    'localhost:1234',
    'https://localhost',
    'http://192.168.1.5:1234',
    'http://localhost.x.it',
  ])
    assert.throws(() => parseAddress(wrong), /questo computer/);
});

test('elenca i modelli, e spiega quando non ce ne sono', async () => {
  let body = '{"data":[{"id":"a"},{"id":"b"},{}]}';
  const address = await serve((_req, res) => res.writeHead(200).end(body));
  assert.deepEqual(await listLocalModels(address), ['a', 'b']);
  body = '{"data":[]}';
  await assert.rejects(listLocalModels(address), /non ha modelli/);
});

test('programma spento o origine rifiutata: dice che cosa controllare', async () => {
  const address = await serve((_req, res) => res.writeHead(403).end());
  const explanation = /avviato, che accetti richieste da https:\/\/app\.example.*permesso/;
  await assert.rejects(listLocalModels(address), explanation);
  assert.match(String((await ask(address))[0]?.data), explanation);
  stop();
  await assert.rejects(listLocalModels(address), explanation);
});

test('testo e proposte arrivano anche se lo strumento è spezzato in più parti', async () => {
  const proposals = [{ action: 'add', section: 'risks' }];
  const call = JSON.stringify({ proposals });
  const address = await answering([
    textChunk('Ecco'),
    textChunk(' qui.'),
    callChunk(call.slice(0, 12)),
    callChunk(call.slice(12)),
    endChunk('tool_calls'),
  ]);
  assert.deepEqual(await ask(address), [
    { type: 'text', data: 'Ecco' },
    { type: 'text', data: ' qui.' },
    { type: 'phase', data: 'Sto preparando le proposte.' },
    { type: 'proposals', data: proposals },
  ]);
});

test('una proposta illeggibile non toglie il testo', async () => {
  const address = await answering([textChunk('Ecco.'), callChunk('{"proposals": [rotto'), endChunk()]);
  const events = await ask(address);
  assert.deepEqual(
    events.map((e) => e.type),
    ['text', 'phase'],
  );
});

test('l’avviso di testo tagliato compare solo se i token dichiarati sono pochi', async () => {
  const notices = async (chunks: object[]) => {
    const events = await ask(await answering([textChunk('Ecco.'), endChunk(), ...chunks]));
    stop();
    return events.filter((e) => e.type === 'notice').length;
  };
  assert.equal(await notices([usageChunk(100)]), 1);
  assert.equal(await notices([usageChunk(4000)]), 0);
  assert.equal(await notices([]), 0);
});

test('l’interruzione chiude la richiesta verso il programma, senza errori', async () => {
  let closed: () => void = () => {};
  const wasClosed = new Promise<void>((ok) => {
    closed = ok;
  });
  const address = await serve((_req, res) => {
    res.on('close', closed);
    res.writeHead(200).write(`data: ${JSON.stringify(textChunk('Ecco'))}\n\n`);
  });
  const controller = new AbortController();
  const events: AdvisorEvent[] = [];
  for await (const event of createLocal({ address, model: 'm' }).ask(request(), controller.signal)) {
    events.push(event);
    controller.abort();
  }
  await wasClosed;
  assert.deepEqual(events, [{ type: 'text', data: 'Ecco' }]);
});

test('a ogni passo il piano d’esempio sta in 12.000 caratteri', () => {
  const sizes = STEPS.map(
    ({ key }) => [key, JSON.stringify(buildLocalMessages(request(key))).length] as const,
  );
  assert.deepEqual(
    sizes.filter(([, size]) => size > 12_000),
    [],
  );
});

test('il contesto ridotto tiene per intero il passo aperto e solo i nomi del resto', () => {
  const plan = examplePlan();
  const [risk] = plan.risks;
  const content = (step: Step, web = false) => buildLocalMessages(request(step, web)).at(-1)?.content ?? '';
  assert.ok(risk);
  const detail = Object.entries(risk).find(([key, v]) => key !== 'name' && String(v).length > 20)?.[1];
  assert.ok(detail);
  assert.ok(content('risks').includes(String(detail)));
  assert.ok(!content('assets').includes(String(detail)));
  assert.ok(content('assets').includes(risk.name));
  assert.match(content('risks', true), /Non puoi cercare sul web/);
});
