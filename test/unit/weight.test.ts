import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'vitest';
import { type Chunk, initialWeight } from '../../build/weight.ts';

const chunk = (kilobytes: number, imports: string[] = [], isEntry = false): Chunk => ({
  type: 'chunk',
  code: randomBytes(kilobytes * 500).toString('hex'), // la compressione dimezza le cifre esadecimali
  isEntry,
  imports,
});

test('il peso iniziale conta il codice caricato subito, una volta sola, e non quello al bisogno', () => {
  const weight = initialWeight({
    'index.js': chunk(20, ['a.js', 'b.js'], true),
    'a.js': chunk(10, ['b.js']),
    'b.js': chunk(10, ['a.js']),
    'claudeApi.js': chunk(100, ['index.js']),
    'style.css': { type: 'asset' },
  });
  assert.ok(weight > 20 && weight < 26, String(weight));
});
