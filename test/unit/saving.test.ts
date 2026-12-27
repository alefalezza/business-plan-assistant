import assert from 'node:assert/strict';
import { afterEach, beforeEach, test, vi } from 'vitest';
import { examplePlan } from '../../src/shared/content/example.ts';
import { newPlan, type Plan } from '../../src/shared/schema/plan.ts';
import { createConversation } from '../../src/web/advisor/conversation.ts';
import type { AdvisorEvent, AdvisorProvider } from '../../src/web/advisor/protocol.ts';
import { createSaveQueue } from '../../src/web/saving/saveQueue.ts';
import { ConflictError, type PlanTransport } from '../../src/web/saving/transport.ts';
import { createStore } from '../../src/web/state/store.ts';
import { createToasts } from '../../src/web/state/toasts.ts';

/** Archivio finto, con le stesse regole sulle versioni di quello vero. */
const createFakeArchive = () => {
  const rows = new Map<string, { plan: Plan; version: number }>();
  const server = {
    broken: false,
    rows,
    transport: {
      async save(plan, version) {
        if (server.broken) throw new Error('spazio');
        const row = rows.get(plan.id);
        if (row && row.version !== version) throw new ConflictError(structuredClone(row));
        rows.set(plan.id, { plan: structuredClone(plan), version: version + 1 });
        return version + 1;
      },
      async remove(id) {
        if (server.broken) throw new Error('rete');
        rows.delete(id);
      },
    } satisfies PlanTransport as PlanTransport,
  };
  return server;
};
const create = () => {
  const server = createFakeArchive();
  const queue = createSaveQueue({ transport: server.transport, onChange: () => {} });
  const store = createStore({ queue, initial: examplePlan() });
  const addPlan = (name: string) => {
    const plan = newPlan();
    plan.idea.name = name;
    store.add(plan);
    return plan;
  };
  const rename = (plan: Plan, name: string) =>
    store.update(plan, () => {
      plan.idea.name = name;
    });
  const saved = (plan: Plan) => server.rows.get(plan.id)?.plan.idea.name;
  return { server, queue, store, addPlan, rename, saved };
};
const elapse = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test('più modifiche ravvicinate diventano un solo salvataggio', async () => {
  const { server, store, addPlan, rename, saved } = create();
  const save = vi.spyOn(server.transport, 'save');
  const a = addPlan('A');
  rename(a, 'A2');
  rename(a, 'A3');
  assert.equal(store.saveStatus, 'saving');
  await elapse(600);
  assert.equal(save.mock.calls.length, 1);
  assert.equal(saved(a), 'A3');
  assert.equal(store.saveStatus, 'saved');
});

test('un salvataggio fallito si ritenta anche dopo aver cambiato piano', async () => {
  const { server, store, addPlan, rename, saved } = create();
  const a = addPlan('A');
  await elapse(600);
  server.broken = true;
  rename(a, 'A modificato');
  const b = addPlan('B');
  await elapse(700);
  assert.equal(store.saveStatus, 'error');
  server.broken = false;
  await elapse(5000);
  assert.equal(saved(a), 'A modificato');
  assert.equal(saved(b), 'B');
  assert.equal(store.saveStatus, 'saved');
});

test('una modifica arrivata durante l’invio viene salvata subito dopo', async () => {
  const { server, addPlan, rename, saved } = create();
  const { save } = server.transport;
  server.transport.save = async (...a) => {
    const version = await save(...a);
    await new Promise((ok) => setTimeout(ok, 2000));
    return version;
  };
  const a = addPlan('A');
  await elapse(700);
  rename(a, 'A2');
  await elapse(10_000);
  assert.equal(saved(a), 'A2');
});

test('un’eliminazione fallita si ritenta, e si può annullare', async () => {
  const { server, store, addPlan, saved } = create();
  const a = addPlan('A');
  await elapse(600);
  server.broken = true;
  store.remove(a);
  await elapse(10);
  assert.equal(saved(a), 'A');
  server.broken = false;
  await elapse(5000);
  assert.equal(saved(a), undefined);

  const b = addPlan('B');
  await elapse(600);
  const { updatedAt } = b;
  const undo = store.remove(b);
  assert.equal(store.hasOpenPlan, false);
  await elapse(10);
  assert.equal(saved(b), undefined);
  undo();
  await elapse(600);
  assert.equal(saved(b), 'B');
  assert.equal(store.hasOpenPlan, true);
  assert.equal(b.updatedAt, updatedAt);
});

test('due schede sullo stesso piano: il conflitto si vede e decide la persona', async () => {
  for (const keep of ['local', 'remote'] as const) {
    const { server, store, addPlan, rename, saved } = create();
    const a = addPlan('A');
    await elapse(600);
    const other = structuredClone(a);
    other.idea.name = 'Altra scheda';
    await server.transport.save(other, 1);
    rename(a, 'Questa scheda');
    await elapse(600);
    assert.equal(store.saveStatus, 'conflict');
    assert.equal(saved(a), 'Altra scheda');
    store.resolveConflict(keep);
    await elapse(600);
    const expected = keep === 'local' ? 'Questa scheda' : 'Altra scheda';
    assert.equal(saved(a), expected);
    assert.equal(store.plan.idea.name, expected);
    assert.equal(store.saveStatus, 'saved');
    rename(a, 'Dopo');
    await elapse(600);
    assert.equal(saved(a), 'Dopo');
  }
});

test('alla chiusura si salva ciò che è in attesa, e si avvisa finché non è scritto', async () => {
  const { server, queue, addPlan, rename, saved } = create();
  const a = addPlan('A');
  assert.equal(queue.onClose(), true);
  await elapse(0);
  assert.equal(saved(a), 'A');
  assert.equal(queue.onClose(), false);

  const { save } = server.transport;
  server.transport.save = async (...args) => {
    await new Promise((ok) => setTimeout(ok, 1000));
    return save(...args);
  };
  rename(a, 'A2');
  await elapse(700);
  assert.equal(queue.onClose(), true); // scrittura in corso
  await elapse(1000);
  assert.equal(queue.onClose(), false);
});

test('quando la pagina va in secondo piano si salva senza aspettare la pausa', async () => {
  const { queue, addPlan, saved } = create();
  const a = addPlan('A');
  void queue.flush();
  await elapse(0);
  assert.equal(saved(a), 'A');
});

test('un piano caricato sostituisce quello presente o gli si affianca, e si può annullare', async () => {
  for (const whenPresent of ['replace', 'keepBoth'] as const) {
    const { store, addPlan, saved } = create();
    const a = addPlan('Originale');
    await elapse(600);
    const { updatedAt } = a;
    const file = structuredClone(a);
    file.idea.name = 'Dal file';
    file.updatedAt = 5;
    const undo = store.importPlans([file], whenPresent);
    await elapse(600);
    const names = () => store.plans.filter((p) => p.updatedAt > 0).map((p) => p.idea.name);
    if (whenPresent === 'replace') {
      assert.deepEqual(names(), ['Dal file']);
      assert.equal(store.plan, a); // lo stesso oggetto resta aperto
      assert.equal(a.updatedAt, 5);
      assert.equal(saved(a), 'Dal file');
    } else {
      assert.deepEqual(names(), ['Originale', 'Dal file']);
      assert.equal(saved(file), 'Dal file');
    }
    undo();
    await elapse(600);
    assert.deepEqual(names(), ['Originale']);
    assert.equal(saved(a), 'Originale');
    assert.equal(a.updatedAt, updatedAt);
    if (whenPresent === 'keepBoth') assert.equal(saved(file), undefined);
  }
});

const withAdvisor = (events: AdvisorEvent[], consented = true) => {
  const base = create();
  let release = () => {};
  const delay = new Promise<void>((ok) => {
    release = ok;
  });
  const toasts = createToasts(() => {});
  const provider: AdvisorProvider = {
    recipient: 'finto',
    model: 'finto',
    destination: '',
    canSearchWeb: false,
    async *ask() {
      await delay;
      yield* events;
    },
  };
  const settings = {
    provider,
    hasConsent: () => consented,
    giveConsent: () => {
      consented = true;
    },
  };
  const conversation = createConversation({ store: base.store, toasts, redraw: () => {}, settings });
  return { ...base, toasts, conversation, release };
};

test('la risposta dell’IA si salva anche se intanto si apre un altro piano', async () => {
  const { server, addPlan, conversation, release } = withAdvisor([{ type: 'text', data: 'Ecco.' }]);
  const a = addPlan('A');
  const answer = conversation.ask('Che ne pensi?');
  addPlan('B');
  assert.equal(conversation.incoming, null);
  release();
  await answer;
  await elapse(600);
  assert.deepEqual(
    server.rows.get(a.id)?.plan.chat.map((m) => m.text),
    ['Che ne pensi?', 'Ecco.'],
  );
});

test('una domanda senza risposta torna nel campo di testo', async () => {
  const { addPlan, conversation, toasts, release } = withAdvisor([{ type: 'error', data: 'Riprova.' }]);
  const a = addPlan('A');
  conversation.write('Domanda');
  conversation.send();
  assert.equal(conversation.draft, '');
  release();
  await elapse(0);
  assert.equal(conversation.draft, 'Domanda');
  assert.deepEqual(a.chat, []);
  assert.equal(toasts.current?.text, 'Riprova.');
});

test('senza consenso la domanda aspetta, e torna nel campo se la persona rinuncia', async () => {
  const { addPlan, conversation, release } = withAdvisor([{ type: 'text', data: 'Ecco.' }], false);
  const a = addPlan('A');
  release();
  await conversation.ask('Domanda');
  assert.equal(conversation.waiting?.text, 'Domanda');
  assert.equal(a.chat.length, 0);
  conversation.answerConsent(false);
  assert.equal(conversation.draft, 'Domanda');

  conversation.send();
  conversation.answerConsent(true);
  await elapse(0);
  assert.deepEqual(
    a.chat.map((m) => m.text),
    ['Domanda', 'Ecco.'],
  );
});

test('una proposta non valida si scarta, il testo resta', async () => {
  const { addPlan, conversation, release } = withAdvisor([
    { type: 'text', data: 'Ecco.' },
    { type: 'proposals', data: [{ action: 'add', section: 'inesistente' }, null] },
  ]);
  const a = addPlan('A');
  release();
  await conversation.ask('Domanda');
  assert.equal(a.chat[1]?.text, 'Ecco.');
  assert.deepEqual(a.chat[1]?.proposals, []);
});
