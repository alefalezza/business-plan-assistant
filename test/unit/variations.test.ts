import assert from 'node:assert/strict';
import { test } from 'vitest';
import { STARTERS } from '../../src/shared/content/economicStarters.ts';
import { OPTIONAL_FIELDS } from '../../src/shared/content/economicsHelp.ts';
import { examplePlan } from '../../src/shared/content/example.ts';
import { analyze } from '../../src/shared/domain/analysis.ts';
import { LEVERS } from '../../src/shared/domain/levers.ts';
import { margins, sharePercent, tightMargins } from '../../src/shared/domain/margins.ts';
import { calculate } from '../../src/shared/domain/model/calculate.ts';
import { assessStopPlan, suggestedStopCash } from '../../src/shared/domain/stopPlan.ts';
import { currentPreset, leverEffect, PRESETS, wrongDirection } from '../../src/shared/domain/variations.ts';
import { newPlan } from '../../src/shared/schema/plan.ts';
import { ECONOMIC_SECTIONS, fieldsOf, parseItem } from '../../src/shared/schema/sections.ts';

test('un piano nuovo parte dalle stime ragionate; una modifica a mano non è più un insieme pronto', () => {
  const plan = newPlan();
  assert.equal(currentPreset(plan)?.key, 'medium');
  plan.scenarios.worst.volume = -21;
  assert.equal(currentPreset(plan), undefined);
});

test('negli insiemi pronti il worst peggiora sempre, il best mai, e l’ampiezza cresce', () => {
  for (const { values } of PRESETS)
    for (const lever of LEVERS) {
      assert.equal(wrongDirection(lever, 'worst', values.worst[lever.key]), false, lever.key);
      assert.equal(wrongDirection(lever, 'best', values.best[lever.key]), false, lever.key);
    }
  const cash = PRESETS.map(({ values }) => calculate(examplePlan().economics, values.worst).minimumCash);
  assert.deepEqual(
    cash,
    cash.toSorted((a, b) => b - a),
  );
});

test('un segno sbagliato si riconosce in entrambi gli scenari', () => {
  const lever = (key: string) => LEVERS.find((l) => l.key === key) ?? assert.fail();
  assert.equal(wrongDirection(lever('price'), 'worst', 5), true);
  assert.equal(wrongDirection(lever('fixedCosts'), 'worst', -5), true);
  assert.equal(wrongDirection(lever('fixedCosts'), 'best', 5), true);
  assert.equal(wrongDirection(lever('price'), 'best', 0), false);
});

test('l’effetto di una variazione è scritto con i numeri del piano', () => {
  const plan = examplePlan();
  const after = (key: Parameters<typeof leverEffect>[1], x: number) =>
    leverEffect(plan, key)?.after(x).replace('\u00a0', ' ');
  assert.equal(after('price', -5), '16,15 €');
  assert.equal(after('volume', -20), '96');
  assert.equal(after('growth', -30), '7%');
  assert.equal(after('delay', 2), 'mese 5');
  assert.equal(after('collectionDays', 15), '25 giorni');
  assert.equal(leverEffect(newPlan(), 'price'), null);
});

test('margini: ordinati, e la percentuale va d’accordo con il giudizio', () => {
  const plan = examplePlan();
  const list = margins(plan, analyze(plan));
  assert.equal(list[0]?.lever.key, 'growth'); // nell'esempio da sola finisce la cassa
  assert.ok(tightMargins(list).includes(list[0]));
  for (const margin of list) assert.equal(sharePercent(margin) >= 100, !margin.holds, margin.lever.key);
  // Un worst case che migliora non consuma margine.
  plan.scenarios.worst.price = 10;
  const price = margins(plan, analyze(plan)).find((m) => m.lever.key === 'price');
  assert.equal(price?.share, 0);
});

test('la soglia suggerita supera la verifica, e manca solo se nessuna la supera', () => {
  const plan = examplePlan();
  plan.scenarios.contingencyPlan = 'Rinvio l’assunzione, disdico il magazzino e chiudo con i fornitori.';
  for (const [maxLoss, exists] of [
    [null, true],
    [30000, false],
    [50000, false],
    [60000, true],
  ] as const) {
    plan.goals.maxLoss = maxLoss;
    const results = analyze(plan);
    const passes = (stopCash: number | null) => {
      plan.scenarios.stopCash = stopCash;
      return assessStopPlan(plan, results).passed;
    };
    const suggestion = suggestedStopCash(plan, results);
    assert.equal(suggestion !== null, exists, `perdita massima ${maxLoss}`);
    if (suggestion !== null) assert.ok(passes(suggestion), `perdita massima ${maxLoss}`);
    else for (let x = 100; x < 60000; x += 100) assert.equal(passes(x), false, `soglia ${x}`);
  }
  assert.equal(suggestedStopCash(newPlan(), analyze(newPlan())), null);
});

test('le voci tipiche usano solo campi che esistono e hanno un importo', () => {
  for (const section of ['fixedCosts', 'staff', 'investments'] as const)
    for (const item of Object.values(STARTERS[section]).flat()) {
      const parsed = parseItem(section, item) as Record<string, unknown>;
      for (const [key, value] of Object.entries(item)) assert.equal(parsed[key], value, item.name);
      assert.ok(Number(parsed.amount ?? parsed.grossSalary) > 0, item.name);
    }
});

test('i campi ripiegati esistono nella loro sezione', () => {
  for (const section of ECONOMIC_SECTIONS) {
    const keys = fieldsOf(section).map(([key]) => key);
    for (const key of OPTIONAL_FIELDS[section] ?? []) assert.ok(keys.includes(key), `${section}.${key}`);
  }
});
