import assert from 'node:assert/strict';
import { test } from 'vitest';
import {
  FORMALITY_ADVICE,
  PUBLIC_EMPLOYEE_ADVICE,
  SAVING_ADVICE,
} from '../../src/shared/content/bootstrap.ts';
import { examplePlan } from '../../src/shared/content/example.ts';
import { SOURCES } from '../../src/shared/content/sources.ts';
import { analyze } from '../../src/shared/domain/analysis.ts';
import { fullTimeMonth, personalMonths, taxMismatch } from '../../src/shared/domain/bootstrap.ts';
import { applyRules } from '../../src/shared/domain/rules/index.ts';
import { type Plan, parsePlan } from '../../src/shared/schema/plan.ts';
import { proposableField } from '../../src/shared/schema/proposableFields.ts';

const outcomes = (plan: Plan) =>
  applyRules(plan, analyze(plan), '2027-01-01').filter((e) => e.id.startsWith('bootstrap-'));
const rule = (plan: Plan, id: string) => outcomes(plan).find((e) => e.id === `bootstrap-${id}`);
const smallPlan = () => {
  const plan = examplePlan();
  plan.bootstrap.enabled = 'yes';
  return plan;
};

test('un piano salvato prima del percorso si apre senza nuovi punti aperti', () => {
  const { bootstrap: _, ...old } = JSON.parse(JSON.stringify(examplePlan()));
  const plan = parsePlan(old);
  assert.equal(plan.bootstrap.enabled, '');
  assert.equal(plan.bootstrap.formalities.registration, 'todo');
  assert.deepEqual(outcomes(plan), []);
  const { bootstrap: __, ...rest } = plan;
  assert.deepEqual(rest, old);
});

test('valori non validi tornano a quelli iniziali', () => {
  const plan = parsePlan({ bootstrap: { enabled: 'forse', savings: { barter: 'x' }, formalities: 3 } });
  assert.equal(plan.bootstrap.enabled, '');
  assert.equal(plan.bootstrap.savings.barter, '');
  assert.equal(plan.bootstrap.formalities.incentives, 'todo');
});

test('risparmi di casa: mesi coperti e minimo prudente', () => {
  const plan = smallPlan();
  assert.equal(personalMonths(plan.bootstrap), null);
  Object.assign(plan.bootstrap, { livingCosts: 1500, otherIncome: 500, personalSavings: 5900 });
  assert.equal(personalMonths(plan.bootstrap), 5.9);
  assert.equal(rule(plan, 'personal-savings')?.passed, false);
  plan.bootstrap.personalSavings = 6000;
  assert.equal(rule(plan, 'personal-savings')?.passed, true);
  Object.assign(plan.bootstrap, { otherIncome: 1500, personalSavings: null });
  assert.equal(rule(plan, 'personal-savings')?.passed, true);
});

test('passaggio al tempo pieno: primo mese con i ricavi fissati', () => {
  const plan = smallPlan();
  Object.assign(plan.bootstrap, { currentWork: 'employee', transition: 'keep' });
  assert.equal(rule(plan, 'transition')?.passed, false);
  plan.bootstrap.fullTimeRevenue = 5000;
  assert.equal(rule(plan, 'transition')?.passed, true);
  const results = analyze(plan);
  const month = fullTimeMonth(plan, results);
  assert.ok(month);
  assert.ok((results.base.months[month - 1]?.revenue ?? 0) >= 5000);
  assert.ok(results.base.months.slice(0, month - 1).every((m) => m.revenue < 5000));
  plan.bootstrap.fullTimeRevenue = 10_000_000;
  assert.equal(fullTimeMonth(plan, results), null);
});

test('lasciare subito il lavoro chiede prima la prova della domanda', () => {
  const plan = smallPlan();
  Object.assign(plan.bootstrap, { currentWork: 'employee', transition: 'quit' });
  assert.equal(rule(plan, 'quit-before-test')?.passed, true);
  plan.market.testResult = 1;
  assert.equal(rule(plan, 'quit-before-test')?.passed, false);
});

test('riserva di cassa: il caso base non la usa e la soglia per fermarsi non la supera', () => {
  const plan = smallPlan();
  const minimumCash = analyze(plan).base.minimumCash;
  assert.equal(rule(plan, 'cash-reserve')?.passed, false);
  plan.scenarios.stopCash = 1000;
  plan.bootstrap.cashReserve = Math.floor(minimumCash);
  assert.equal(rule(plan, 'cash-reserve')?.passed, true);
  plan.bootstrap.cashReserve = Math.ceil(minimumCash) + 1;
  assert.equal(rule(plan, 'cash-reserve')?.passed, false);
  Object.assign(plan.bootstrap, { cashReserve: 900 });
  assert.match(rule(plan, 'cash-reserve')?.advice ?? '', /almeno uguale/);
});

test('adempimenti: limiti del lavoro attuale e incentivi prima di aprire', () => {
  const plan = smallPlan();
  assert.equal(rule(plan, 'employer'), undefined);
  plan.bootstrap.currentWork = 'employee';
  assert.equal(rule(plan, 'employer')?.severity, 'warning');
  plan.bootstrap.currentWork = 'publicEmployee';
  assert.equal(rule(plan, 'employer')?.severity, 'critical');
  assert.equal(rule(plan, 'incentives-first'), undefined);
  plan.bootstrap.formalities.registration = 'done';
  assert.equal(rule(plan, 'incentives-first')?.passed, false);
  plan.bootstrap.formalities.incentives = 'notNeeded';
  assert.equal(rule(plan, 'incentives-first')?.passed, true);
});

test('forma giuridica e imposte dei conti devono corrispondere', () => {
  const plan = smallPlan(); // l'esempio usa le imposte delle società di capitali
  for (const [legalForm, mismatch] of [
    ['', false],
    ['individual', true],
    ['partnership', true],
    ['srls', false],
    ['other', false],
  ] as const) {
    plan.bootstrap.legalForm = legalForm;
    assert.equal(taxMismatch(plan), mismatch, legalForm);
  }
  plan.economics.taxRegime = 'flat';
  plan.bootstrap.legalForm = 'srl';
  assert.equal(taxMismatch(plan), true);
});

test('ogni consiglio ha una fonte raggiungibile solo via HTTPS', () => {
  const list = [...Object.values(SAVING_ADVICE), ...Object.values(FORMALITY_ADVICE), PUBLIC_EMPLOYEE_ADVICE];
  for (const { name, sources } of list) assert.ok(sources.length, name);
  for (const { url } of Object.values(SOURCES)) assert.equal(new URL(url).protocol, 'https:');
});

test('le scelte del percorso restano alla persona: l’IA non può proporle', () => {
  assert.equal(proposableField('bootstrap.cashReserve'), undefined);
});
