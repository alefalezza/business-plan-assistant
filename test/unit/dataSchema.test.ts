import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { z } from 'zod';
import {
  DOCUMENT_FILE,
  planFileSchema,
  SCHEMA_FILE,
  schemaText,
  withTables,
} from '../../build/dataSchema.ts';
import { examplePlan } from '../../src/shared/content/example.ts';
import { newPlan } from '../../src/shared/schema/plan.ts';
import { readPlanFile, writePlanFile } from '../../src/shared/schema/planFile.ts';

const document = readFileSync(DOCUMENT_FILE, 'utf8');
const validator = () => z.fromJSONSchema(planFileSchema() as Parameters<typeof z.fromJSONSchema>[0]);

test('schema e tabelle del documento sono aggiornati: altrimenti esegui pnpm schema', () => {
  assert.equal(readFileSync(SCHEMA_FILE, 'utf8'), schemaText());
  assert.equal(document, withTables(document));
});

test('i file scritti dall’app rispettano lo schema', () => {
  const file = JSON.parse(writePlanFile([newPlan(), examplePlan()]));
  const result = validator().safeParse(file);
  assert.ok(result.success, result.success ? '' : z.prettifyError(result.error));
});

test('lo schema rifiuta campi sconosciuti e valori non ammessi', () => {
  const file = JSON.parse(writePlanFile([examplePlan()]));
  // biome-ignore lint/suspicious/noExplicitAny: il piano viene guastato apposta
  type Broken = any;
  for (const change of [
    (p: Broken) => (p.inventato = 1),
    (p: Broken) => (p.risks[0].impact = '9'),
    (p: Broken) => (p.risks[0].inventato = 'x'),
    (p: Broken) => (p.economics.equity = 'molto'),
    (p: Broken) => p.chat.push({ role: 'user', text: '', proposals: [{}], sources: [] }),
  ]) {
    const copy = structuredClone(file);
    change(copy.plans[0]);
    assert.equal(validator().safeParse(copy).success, false, String(change));
  }
});

test('lo schema accetta un file parziale, che poi viene completato', () => {
  const example = /```json\n([\s\S]*?)```/.exec(document)?.[1] ?? '';
  const partial = JSON.parse(example);
  partial.plans[0].risks = [{ name: 'Il fornitore chiude' }];
  partial.plans[0].economics = { seasonality: [50], revenueLines: [{ price: 10 }] };
  assert.ok(validator().safeParse(partial).success);

  const [plan] = readPlanFile(JSON.stringify(partial));
  assert.ok(plan);
  assert.equal(plan.idea.name, 'Il mio progetto');
  assert.deepEqual(Object.keys(plan), Object.keys(newPlan()));
  assert.equal(plan.risks[0]?.impact, '3');
  assert.equal(plan.economics.seasonality.length, 12);
  assert.ok(validator().safeParse(JSON.parse(writePlanFile([plan]))).success);
});

test('lo schema rifiuta ciò che l’app rifiuta', () => {
  for (const plan of [{ idea: {} }, { economics: {} }]) {
    const file = { format: 'business-plan-assistant', version: 1, plans: [plan] };
    assert.equal(validator().safeParse(file).success, false);
    assert.throws(() => readPlanFile(JSON.stringify(file)));
  }
});
