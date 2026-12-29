import assert from 'node:assert/strict';
import { test } from 'vitest';
import { examplePlan } from '../../src/shared/content/example.ts';
import { analyze } from '../../src/shared/domain/analysis.ts';
import { assessGates, type GateKey } from '../../src/shared/domain/gates.ts';
import { calculate } from '../../src/shared/domain/model/calculate.ts';
import { riskReturn, riskReturnText } from '../../src/shared/domain/riskReturn.ts';
import { applyRules, RULES } from '../../src/shared/domain/rules/index.ts';
import { assessStopPlan } from '../../src/shared/domain/stopPlan.ts';
import { newPlan, type Plan } from '../../src/shared/schema/plan.ts';

const passed = (plan: Plan, key: GateKey) =>
  assessGates(plan, analyze(plan)).find((v) => v.key === key)?.passed;
const rule = (plan: Plan, id: string, today?: string) =>
  applyRules(plan, analyze(plan), today).find((e) => e.id === id)?.passed;

test('un piano vuoto non supera nessuna verifica', () => {
  const plan = newPlan();
  assert.deepEqual(
    assessGates(plan, analyze(plan)).map((v) => v.passed),
    [false, false, false],
  );
});

test('verifica della domanda: conta la soglia fissata', () => {
  const plan = examplePlan();
  assert.equal(passed(plan, 'demand'), true);
  plan.market.testResult = 4;
  assert.equal(passed(plan, 'demand'), false);
});

test('verifica dei conti: il worst case non deve reggere, ma serve una soglia che scatti in tempo', () => {
  const plan = examplePlan();
  plan.scenarios.worst.growth = -20; // nell'esempio il -30% da solo finisce la cassa
  assert.ok(analyze(plan).worst.minimumCash < 0);
  plan.scenarios.contingencyPlan = 'Rinvio l’assunzione, disdico il magazzino e chiudo con i fornitori.';
  assert.equal(passed(plan, 'finances'), true);
  const isNotEnough = (reason: string, change: (p: Plan) => void) => {
    const copy = structuredClone(plan);
    change(copy);
    assert.equal(assessStopPlan(copy, analyze(copy)).passed, false, reason);
  };
  isNotEnough('soglia assente', (p) => {
    p.scenarios.stopCash = null;
  });
  isNotEnough('scatta dopo la perdita massima', (p) => {
    p.scenarios.stopCash = 0;
  });
  isNotEnough('scatta anche nel caso base', (p) => {
    p.scenarios.stopCash = 25000;
  });
  isNotEnough('azione non scritta', (p) => {
    p.scenarios.contingencyPlan = '';
  });
});

test('un solo imprevisto che finisce la cassa è critico', () => {
  const plan = examplePlan();
  assert.equal(rule(plan, 'single-shock'), false);
  assert.equal(passed(plan, 'finances'), false);
  plan.scenarios.worst.growth = -20;
  assert.equal(rule(plan, 'single-shock'), true);
});

test('punti di rottura: il valore trovato rompe il piano, quello prima no', () => {
  const plan = examplePlan();
  const { breakingPoints, weights } = analyze(plan);
  for (const { lever, value } of breakingPoints) {
    if (value === null) continue;
    const minimumCash = (x: number) => calculate(plan.economics, { [lever.key]: x }).minimumCash;
    assert.ok(minimumCash(value) < 0, lever.name);
    assert.ok(minimumCash(value - Math.sign(value)) >= 0, lever.name);
  }
  assert.equal(weights[0]?.lever.key, 'price');
});

test('proseguire senza superare la verifica richiede un motivo', () => {
  const plan = examplePlan();
  plan.gates.finances.decision = 'proceed';
  assert.equal(rule(plan, 'proceed-without-finances'), false);
  plan.gates.finances.reason = 'Ho un socio pronto a coprire la differenza.';
  assert.equal(rule(plan, 'proceed-without-finances'), true);
});

test('le scadenze dipendono dalla data passata, non da quella del computer', () => {
  const plan = examplePlan();
  assert.equal(rule(plan, 'overdue-tests', '2027-01-31'), true);
  assert.equal(rule(plan, 'overdue-tests', '2027-02-01'), false);
});

test('ogni regola ha un identificativo unico', () => {
  assert.equal(new Set(RULES.map((r) => r.id)).size, RULES.length);
});

test('rischio e guadagno: perdita, utile dei tre anni e limite scelto', () => {
  const plan = examplePlan();
  const results = analyze(plan);
  const [worst, base, best] = riskReturn(plan, results);
  assert.ok(worst && base && best);
  assert.equal(base.loss, results.base.peakLoss);
  assert.equal(
    Math.round(base.profit),
    Math.round(results.base.years.reduce((sum, year) => sum + year.netProfit, 0)),
  );
  assert.deepEqual([worst.withinLimit, base.withinLimit, best.withinLimit], [false, true, true]);
  assert.match(
    riskReturnText(plan, results),
    /rischi più di quanto guadagni.*Se va male tutto insieme superi/,
  );

  plan.goals.maxLoss = 1000;
  assert.match(riskReturnText(plan, analyze(plan)), /già nel caso base/);
  plan.goals.maxLoss = null;
  assert.equal(riskReturn(plan, analyze(plan))[0]?.withinLimit, null);
  assert.match(riskReturnText(plan, analyze(plan)), /Indica nel passo Idea/);
  for (const line of plan.economics.revenueLines) line.price = 1;
  assert.match(riskReturnText(plan, analyze(plan)), /non guadagni nulla/);
});
