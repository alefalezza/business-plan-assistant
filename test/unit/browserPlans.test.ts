import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { test } from 'vitest';
import { newPlan } from '../../src/shared/schema/plan.ts';
import { createBrowserPlans } from '../../src/web/saving/browserPlans.ts';
import { ConflictError } from '../../src/web/saving/transport.ts';

const planNamed = (name: string) => {
  const plan = newPlan();
  plan.idea.name = name;
  return plan;
};
/** Due schede dello stesso browser. */
const twoTabs = () => {
  const factory = new IDBFactory();
  return [createBrowserPlans(() => factory), createBrowserPlans(() => factory)] as const;
};
const names = async (archive: ReturnType<typeof createBrowserPlans>) =>
  (await archive.load()).map(({ plan, version }) => `${plan.idea.name} ${version}`).sort();

test('salva, rilegge ed elimina un piano, contando le versioni', async () => {
  const [tab, other] = twoTabs();
  const plan = planNamed('A');
  assert.equal(await tab.save(plan, 0), 1);
  plan.idea.name = 'A2';
  assert.equal(await tab.save(plan, 1), 2);
  assert.deepEqual(await names(other), ['A2 2']);
  assert.deepEqual((await other.load())[0]?.plan, plan);
  await tab.remove(plan.id);
  assert.deepEqual(await names(other), []);
});

test('chi parte da una versione superata riceve un conflitto, non un falso "salvato"', async () => {
  const [tab, other] = twoTabs();
  const plan = planNamed('A');
  await tab.save(plan, 0);
  const changed = structuredClone(plan);
  changed.idea.name = 'Altra scheda';
  await other.save(changed, 1);
  await assert.rejects(tab.save(plan, 1), (error) => {
    assert.ok(error instanceof ConflictError);
    assert.deepEqual(error.current, { plan: changed, version: 2 });
    return true;
  });
  assert.deepEqual(await names(tab), ['Altra scheda 2']);
  // Nuovo tentativo di un salvataggio già riuscito: il contenuto è già quello.
  assert.equal(await other.save(changed, 1), 2);
});

test('di due salvataggi contemporanei dalla stessa versione ne passa uno solo', async () => {
  const [tab, other] = twoTabs();
  const plan = planNamed('A');
  await tab.save(plan, 0);
  const versions = ['B', 'C'].map((name) => ({ ...plan, idea: { ...plan.idea, name } }));
  const outcomes = await Promise.allSettled([
    tab.save(versions[0] as typeof plan, 1),
    other.save(versions[1] as typeof plan, 1),
  ]);
  assert.deepEqual(outcomes.map((o) => o.status).sort(), ['fulfilled', 'rejected']);
});

test('la data della copia non cambia né piano né versione, e resta dopo un salvataggio', async () => {
  const factory = new IDBFactory();
  const open = () => createBrowserPlans(() => factory);
  const [tab, other] = [open(), open()];
  const plan = planNamed('A');
  plan.updatedAt = 7;
  await tab.save(plan, 0);
  await tab.markCopied([plan.id, 'inesistente'], 1000);
  assert.deepEqual(await names(other), ['A 1']);
  assert.equal(other.copiedAt(plan.id), 1000);
  assert.equal((await other.load())[0]?.plan.updatedAt, 7);
  assert.equal(await other.save(planNamed('B'), 0), 1);
  plan.idea.name = 'A2';
  assert.equal(await other.save(plan, 1), 2);
  const reopened = open();
  await reopened.load();
  assert.equal(reopened.copiedAt(plan.id), 1000);
});
