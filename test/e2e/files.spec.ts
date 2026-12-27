import { readFileSync } from 'node:fs';
import {
  card,
  createPlan,
  downloadWith,
  EXAMPLE,
  enter,
  expect,
  goTo,
  saved,
  storedNames,
  test,
  toDashboard,
  withClaude,
} from './app.ts';

test('tutti i progetti scaricati si ritrovano in un browser vuoto', async ({ app, address, browser }) => {
  await createPlan(app, 'Primo');
  await app.getByLabel(/^Problema/).fill('Problema del primo');
  await toDashboard(app);
  await createPlan(app, 'Secondo');
  await toDashboard(app);
  await expect(card(app, 'Primo')).toContainText('Copia mai scaricata');
  const file = await downloadWith(app, 'Scarica tutti i progetti');
  await expect(card(app, 'Primo')).toContainText('Copia scaricata il');
  await expect.poll(() => storedNames(app)).toEqual(['Primo', 'Secondo']);
  await app.reload();
  await expect(card(app, 'Secondo')).toContainText('Copia scaricata il');

  const empty = await (await browser.newContext()).newPage();
  await empty.goto(address);
  await empty.locator('#imp').setInputFiles(file);
  await expect(empty.locator('#toast')).toContainText('2 piani caricati.');
  await expect(card(empty, 'Secondo')).toBeVisible();
  await enter(empty, 'Primo');
  await expect(empty.getByLabel(/^Problema/)).toHaveValue('Problema del primo');
  await saved(empty);
  await empty.context().close();
});

test('un piano già presente si sostituisce o si affianca solo dopo una scelta', async ({ app }) => {
  await createPlan(app, 'Bottega');
  const problem = app.getByLabel(/^Problema/);
  await problem.fill('Scritto prima');
  await goTo(app, 'Riepilogo');
  const file = await downloadWith(app, 'Scarica una copia del piano');
  await goTo(app, 'Idea');
  await problem.fill('Scritto dopo');
  await saved(app);
  await goTo(app, 'Riepilogo');
  const dialog = app.getByRole('dialog');
  const load = () => app.locator('#imp').setInputFiles(file);

  await load();
  await expect(dialog).toContainText('Questo progetto c’è già');
  await expect(dialog).toContainText(/In questo browser: .*\(più recente\)/);
  await dialog.getByRole('button', { name: 'Annulla' }).click();
  await goTo(app, 'Idea');
  await expect(problem).toHaveValue('Scritto dopo');

  await goTo(app, 'Riepilogo');
  await load();
  await dialog.getByRole('button', { name: 'Sostituisci' }).click();
  await expect(card(app, 'Bottega')).toHaveCount(1);
  await enter(app, 'Bottega');
  await expect(problem).toHaveValue('Scritto prima');
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(problem).toHaveValue('Scritto dopo');

  await toDashboard(app);
  await load();
  await dialog.getByRole('button', { name: 'Tieni entrambi' }).click();
  await expect(card(app, 'Bottega')).toHaveCount(2);
  await expect.poll(() => storedNames(app)).toEqual(['Bottega', 'Bottega']);
});

test('un file estraneo o troppo recente non cambia nulla', async ({ app }) => {
  const load = (content: string) =>
    app
      .locator('#imp')
      .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(content) });
  await load('{}');
  await expect(app.locator('#toast')).toContainText('non è una copia');
  await load('{"format":"business-plan-assistant","version":99,"plans":[{}]}');
  await expect(app.locator('#toast')).toContainText('Aggiorna l’app');
  expect(await storedNames(app)).toEqual([]);
});

test('la conversazione si può escludere dalla copia, e nel browser resta', async ({ app }) => {
  await withClaude(app);
  await enter(app, EXAMPLE);
  await app.getByRole('button', { name: 'Consulente IA' }).click();
  await app.getByLabel('Scrivi al consulente').fill('Domanda riservata');
  await app.getByLabel('Scrivi al consulente').press('Enter');
  await expect(app.locator('.from-advisor .text')).toHaveText('Ecco due proposte.');
  await goTo(app, 'Riepilogo');
  const download = async () => readFileSync(await downloadWith(app, 'Scarica una copia del piano'), 'utf8');
  expect(await download()).toContain('Domanda riservata');
  await app.getByLabel(/^Nella copia includi/).uncheck();
  expect(await download()).not.toContain('Domanda riservata');
  await expect(app.locator('.from-user')).toHaveText('Domanda riservata');
});

test('un singolo progetto si scarica dalla sua card e da ogni passo', async ({ app }) => {
  const namesIn = (file: string) =>
    JSON.parse(readFileSync(file, 'utf8')).plans.map((p: { idea: { name: string } }) => p.idea.name);
  await createPlan(app, 'Primo');
  await toDashboard(app);
  await createPlan(app, 'Secondo');
  await goTo(app, 'Rischi');
  expect(namesIn(await downloadWith(app, 'Scarica il progetto'))).toEqual(['Secondo']);
  await toDashboard(app);
  const first = card(app, 'Primo');
  await expect(first).toContainText('Copia mai scaricata');
  await first.getByRole('button', { name: 'Altre azioni' }).click();
  const download = app.waitForEvent('download');
  await first.getByRole('button', { name: 'Scarica il progetto' }).click();
  expect(namesIn(await (await download).path())).toEqual(['Primo']);
  await expect(first).toContainText('Copia scaricata il');
});
