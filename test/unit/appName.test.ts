import assert from 'node:assert/strict';
import { test } from 'vitest';
import { toDisplayName } from '../../src/shared/appName.ts';

test('il nome del pacchetto diventa un nome leggibile', () => {
  assert.equal(toDisplayName('business-planner'), 'Business Planner');
  assert.equal(toDisplayName('@gruppo/piano_facile'), 'Piano Facile');
  assert.equal(toDisplayName('piano'), 'Piano');
});
