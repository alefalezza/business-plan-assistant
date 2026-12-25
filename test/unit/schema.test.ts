import assert from 'node:assert/strict';
import { test } from 'vitest';
import { examplePlan } from '../../src/shared/content/example.ts';
import { analyze } from '../../src/shared/domain/analysis.ts';
import { applyRules } from '../../src/shared/domain/rules/index.ts';
import { unconfirmed } from '../../src/shared/domain/unconfirmed.ts';
import { parsePlan } from '../../src/shared/schema/plan.ts';
import { parseModelProposal } from '../../src/shared/schema/proposals.ts';

// biome-ignore lint/suspicious/noExplicitAny: qui si costruiscono apposta dati non validi
type Raw = any;
const copy = (x: unknown): Raw => JSON.parse(JSON.stringify(x));
const strip = (object: Raw, ...keys: string[]) => {
  for (const k of keys) delete object[k];
};

test('un piano incompleto si apre con i valori predefiniti', () => {
  const partial = copy(examplePlan());
  partial.id = 'incompleto';
  strip(partial, 'goals', 'gates', 'objections', 'aiFields');
  strip(partial.idea, 'offering', 'request');
  strip(partial.scenarios, 'contingencyPlan', 'stopCash');
  strip(partial.economics, 'vatRegime', 'taxAdvance');
  for (const x of partial.economics.revenueLines) strip(x, 'salesVat', 'purchaseVat');
  for (const x of partial.hypotheses) strip(x, 'basis', 'source');

  const plan = parsePlan(partial);
  assert.equal(plan.id, 'incompleto');
  assert.equal(plan.idea.name, 'Orto in Cassetta');
  assert.equal(plan.hypotheses[2]?.outcome, 'confirmed');
  assert.equal(plan.hypotheses[2]?.basis, 'hypothesis');
  assert.equal(plan.goals.maxLoss, null);
  assert.equal(plan.economics.vatRegime, 'quarterly');
  assert.equal(plan.economics.revenueLines[0]?.salesVat, 22);
  assert.equal(plan.gates.finances.decision, 'undecided');
  assert.deepEqual(parsePlan(copy(plan)), plan);
});

test('senza un regime IVA la cassa non la considera, e una regola lo segnala', () => {
  const plan = examplePlan();
  plan.economics.vatRegime = '';
  assert.equal(analyze(plan).base.maxVatCredit, 0);
  assert.equal(applyRules(plan, analyze(plan)).find((e) => e.id === 'vat-regime')?.passed, false);
});

test('dati senza senso danno sempre un piano valido', () => {
  for (const data of [
    null,
    'text',
    3,
    [],
    { idea: 1, economics: 'x', chat: {}, competitors: ['a', null, 3] },
  ]) {
    const plan = parsePlan(data);
    assert.equal(plan.idea.name, '');
    assert.equal(analyze(plan).base.finalCash, 0);
  }
});

test('un file importato non può inserire valori non validi con una proposta già pronta', () => {
  const malicious = '"><img src=x onerror=alert(1)>';
  const proposal = (section: string, reference: string, item: unknown) => ({
    action: 'update',
    section,
    reference,
    reason: '',
    item,
  });
  const plan = parsePlan({
    ...copy(examplePlan()),
    chat: [
      {
        role: 'assistant',
        text: '',
        proposals: [
          proposal('field', 'economics.equity', { value: malicious }),
          proposal('field', 'goals.maxLoss', { value: 1 }),
          proposal('field', '__proto__.x', { value: 1 }),
          proposal('revenueLines', 'Cassetta piccola', 'non un oggetto'),
          proposal('revenueLines', 'Cassetta piccola', { price: malicious, unknownField: 1 }),
          { ...proposal('field', 'economics.equity', { value: 5000 }), status: 'accepted' },
        ],
      },
    ],
  });
  assert.deepEqual(plan.chat[0]?.proposals, [
    { ...proposal('field', 'economics.equity', { value: 5000 }), status: 'accepted' },
  ]);
});

test('ciò che propone l’IA entra come ipotesi', () => {
  const parse = (section: string, action: string, fields: Record<string, string>, reference = '') =>
    parseModelProposal({
      action,
      section,
      reference,
      reason: '',
      fields: Object.entries(fields).map(([field, value]) => ({ field, value })),
    })?.item;
  assert.deepEqual(
    parse('hypotheses', 'add', { name: 'Il mercato cresce', basis: 'fact', outcome: 'confirmed' }),
    {
      name: 'Il mercato cresce',
      basis: 'hypothesis',
    },
  );
  assert.deepEqual(parse('objections', 'add', { name: 'Costa troppo', raisedBy: 'customer' }), {
    name: 'Costa troppo',
    basis: 'hypothesis',
    raisedBy: 'ai',
  });
  assert.equal(parse('hypotheses', 'update', { basis: 'fact' }, 'x'), undefined);
  assert.equal(parse('field', 'update', { value: '1' }, 'goals.maxLoss'), undefined);
  assert.deepEqual(parse('field', 'update', { value: '1.234,5 €' }, 'economics.equity'), { value: 1234.5 });
});

test('si ricorda che cosa la persona deve ancora verificare', () => {
  const plan = parsePlan({
    aiFields: { 'market.potentialCustomers': true, 'x.y': true },
    competitors: [{ name: 'A', ai: true }],
  });
  assert.deepEqual(
    unconfirmed(plan).map((x) => (x.type === 'field' ? x.path : x.item.name)),
    ['A', 'market.potentialCustomers'],
  );
});
