import assert from 'node:assert/strict';
import { test } from 'vitest';
import { examplePlan } from '../../src/shared/content/example.ts';
import { analyze } from '../../src/shared/domain/analysis.ts';
import { newPlan } from '../../src/shared/schema/plan.ts';
import { type Proposal, parseSavedProposal } from '../../src/shared/schema/proposals.ts';
import { newItem } from '../../src/shared/schema/sections.ts';
import { applyProposal } from '../../src/web/advisor/applyProposal.ts';
import { cashScale } from '../../src/web/components/scale.ts';
import { accountsToCsv, fileName } from '../../src/web/importExport.ts';

const proposal = (p: object) => parseSavedProposal({ reason: '', reference: '', ...p }) as Proposal;

test('annullare una proposta non tocca le modifiche fatte nel frattempo', () => {
  const plan = examplePlan();
  const undo = applyProposal(
    plan,
    proposal({ section: 'field', action: 'update', reference: 'idea.summary', item: { value: 'Nuova' } }),
  );
  assert.equal(plan.idea.summary, 'Nuova');
  assert.equal(plan.aiFields['idea.summary'], true);
  plan.idea.name = 'Scritto dopo';
  undo?.();
  assert.match(plan.idea.summary, /^Cassette settimanali/);
  assert.equal(plan.aiFields['idea.summary'], undefined);
  assert.equal(plan.idea.name, 'Scritto dopo');
});

test('annullare non cancella un campo riscritto a mano', () => {
  const plan = examplePlan();
  const undo = applyProposal(
    plan,
    proposal({ section: 'field', action: 'update', reference: 'economics.equity', item: { value: 1000 } }),
  );
  plan.economics.equity = 2000;
  undo?.();
  assert.equal(plan.economics.equity, 2000);
});

test('una voce aggiunta sostituisce quella vuota e l’annullamento la rimette', () => {
  const plan = newPlan();
  const empty = plan.economics.revenueLines[0];
  const undo = applyProposal(
    plan,
    proposal({ section: 'revenueLines', action: 'add', item: { name: 'Corso', price: 50 } }),
  );
  assert.deepEqual(plan.economics.revenueLines, [
    { ...newItem('revenueLines'), name: 'Corso', price: 50, ai: true },
  ]);
  undo?.();
  assert.deepEqual(plan.economics.revenueLines, [empty]);
});

test('una voce si aggiorna per nome, un campo alla volta', () => {
  const plan = examplePlan();
  const [risk] = plan.risks;
  assert.ok(risk);
  const before = { ...risk };
  const change = { section: 'risks', action: 'update', item: { mitigation: 'Nuova contromisura' } };
  const undo = applyProposal(plan, proposal({ ...change, reference: ` ${risk.name.toUpperCase()}` }));
  assert.deepEqual(risk, { ...before, mitigation: 'Nuova contromisura', ai: true });
  risk.impact = '1';
  undo?.();
  assert.deepEqual(risk, { ...before, impact: '1' });
  assert.equal(applyProposal(plan, proposal({ ...change, reference: 'Non esiste' })), null);
});

test('conti mensili in CSV: tre scenari per 36 mesi, con la virgola decimale', () => {
  const rows = accountsToCsv(analyze(examplePlan())).split('\r\n');
  assert.equal(rows.length, 1 + 3 * 36);
  assert.ok(rows[0]?.startsWith('\ufeffScenario;Mese;Unità;Ricavi;'));
  assert.ok(rows.slice(1).every((r) => r.split(';').length === 18 && !r.includes('.')));
});

test('il nome del file scaricato non ha accenti né spazi', () => {
  assert.equal(fileName('Caffè & Più'), 'caffe-piu');
});

test('l’asse del grafico contiene tutti i valori e passa dallo zero', () => {
  const { low, high, lines } = cashScale([-104_145, 79_642, 137_894]);
  assert.ok(low <= -104_145 && high >= 137_894);
  assert.ok(lines.some((x) => Math.abs(x) < 1e-6));
  assert.ok(lines.length <= 8);
});

test('un importo scritto dall’IA come testo si legge con la stessa regola dei campi', () => {
  for (const [written, value] of [
    ['1.500', 1500],
    ['€ 1.234,50', 1234.5],
    ['12,5%', 12.5],
    ['3.5', 3.5],
  ] as const) {
    const read = proposal({
      section: 'revenueLines',
      action: 'add',
      item: { name: 'Corso', price: written },
    });
    assert.equal((read.item as { price?: number }).price, value, written);
  }
});
