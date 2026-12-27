import assert from 'node:assert/strict';
import { test } from 'vitest';
import { examplePlan } from '../../src/shared/content/example.ts';
import { newPlan } from '../../src/shared/schema/plan.ts';
import { PlanFileError, readPlanFile, writePlanFile } from '../../src/shared/schema/planFile.ts';

const withChat = () => {
  const plan = examplePlan();
  plan.updatedAt = 42;
  plan.chat.push({
    role: 'user',
    text: 'Domanda riservata',
    proposals: [],
    sources: [{ url: 'https://a.example', title: 'Fonte' }],
  });
  return plan;
};

test('un file scaricato si rilegge uguale, con uno o più piani', () => {
  const plans = [withChat(), newPlan()];
  assert.deepEqual(readPlanFile(writePlanFile(plans)), plans);
  const file = JSON.parse(writePlanFile(plans));
  assert.equal(file.format, 'business-plan-assistant');
  assert.equal(file.version, 1);
  assert.ok(Date.parse(file.exportedAt));
});

test('senza conversazione il file non ne contiene traccia, e il piano la conserva', () => {
  const plan = withChat();
  const content = writePlanFile([plan], { chat: false });
  assert.ok(!content.includes('Domanda riservata') && !content.includes('a.example'));
  assert.equal(plan.chat.length, 1);
  assert.deepEqual(readPlanFile(content), [{ ...plan, chat: [] }]);
});

test('i file che non si possono leggere vengono rifiutati con il motivo', () => {
  const file = JSON.parse(writePlanFile([newPlan()]));
  const reject = (content: unknown, reason: RegExp) =>
    assert.throws(
      () => readPlanFile(typeof content === 'string' ? content : JSON.stringify(content)),
      (error) => error instanceof PlanFileError && reason.test(error.message),
    );
  for (const content of ['non è JSON', 'null', '[]', '{}', { ...file, plans: [] }, { ...file, plans: [{}] }])
    reject(content, /non è una copia/);
  reject(newPlan(), /non è una copia/);
  reject({ ...file, version: 'x' }, /non è una copia/);
  reject({ ...file, version: 2 }, /più recente/);
});

test('due piani con lo stesso id nello stesso file restano separati', () => {
  const plan = newPlan();
  const [a, b] = readPlanFile(writePlanFile([plan, plan]));
  assert.equal(a?.id, plan.id);
  assert.notEqual(b?.id, plan.id);
});
