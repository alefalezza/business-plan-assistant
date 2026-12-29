import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';

const css = readFileSync(new URL('../../src/web/style.css', import.meta.url), 'utf8');

/** Colori di un tema, letti dalle variabili in cima al foglio di stile. */
const palette = (theme: 'light' | 'dark') =>
  Object.fromEntries(
    [...css.matchAll(/--([\w-]+): light-dark\((#\w{6}), (#\w{6})\);/g)].map(([, name, light, dark]) => [
      name,
      theme === 'light' ? light : dark,
    ]),
  );

const luminance = (color: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const x = Number.parseInt(color.slice(i, i + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (one: string, other: string) => {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

const TEXT = 4.5;
const SHAPE = 3; // bordi, fuoco, linee dei grafici, simboli
const PAIRS: [minimum: number, colors: string[], backgrounds: string[]][] = [
  [TEXT, ['ink', 'mut', 'bad'], ['bg', 'band']],
  [TEXT, ['ink', 'mut'], ['field', 'field-hover']],
  [TEXT, ['ink'], ['risk-medium', 'risk-high']],
  [TEXT, ['ok'], ['band']],
  [TEXT, ['acc'], ['bg', 'band']], // passo aperto nel menu
  [TEXT, ['bandink'], ['band', 'band-mid', 'band-end', 'band-glow']],
  [TEXT, ['ink', 'mut', 'bad'], ['band', 'band-mid', 'side-glow']], // riquadro laterale
  [TEXT, ['accink'], ['acc']],
  [TEXT, ['bg'], ['ink', 'bad']],
  [SHAPE, ['acc'], ['bg', 'band', 'band-mid', 'band-end', 'band-glow']],
  [SHAPE, ['bord'], ['bg', 'band']],
  [SHAPE, ['bad'], ['field', 'field-hover']], // bordo di un campo sbagliato
  [SHAPE, ['acc'], ['field', 'field-hover']], // fuoco
  [SHAPE, ['warn', 'w', 'b', 'g'], ['bg']],
  [SHAPE, ['logo-b'], ['band']],
];

test.for(['light', 'dark'] as const)('i colori restano leggibili, tema %s', (theme) => {
  const colors = palette(theme);
  const tooLow: string[] = [];
  for (const [minimum, names, backgrounds] of PAIRS)
    for (const name of names)
      for (const background of backgrounds) {
        const [one, other] = [colors[name], colors[background]];
        assert.ok(one && other, `manca --${name} o --${background}`);
        const value = contrast(one, other);
        if (value < minimum) tooLow.push(`${name} su ${background}: ${value.toFixed(2)}`);
      }
  assert.deepEqual(tooLow, []);
});
