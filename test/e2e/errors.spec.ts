/* Errori provocati nell'interfaccia. Usano `page`: `app` fallisce se la pagina scrive un errore in console. */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import {
  card,
  createPlan,
  downloadWith,
  EXAMPLE,
  expect,
  goTo,
  saved,
  storedNames,
  test,
  toDashboard,
} from './app.ts';

/** Da qui in poi disegnare l'elenco che comincia con questa voce provoca un errore. */
const breakList = (page: Page, first: Record<string, string>) =>
  page.evaluate((expected) => {
    const { map } = Array.prototype;
    const [[key, value] = []] = Object.entries(expected);
    Array.prototype.map = function (this: unknown[], ...args: Parameters<typeof map>) {
      if (key && (this[0] as Record<string, unknown> | undefined)?.[key] === value)
        throw new Error('errore provocato');
      return map.apply(this, args);
    } as typeof map;
  }, first);

test('un errore in un passo lascia usabile il resto', async ({ page, address }) => {
  await page.goto(address);
  await createPlan(page, 'Resistente');
  await breakList(page, { name: 'Rischio di prova' });
  await goTo(page, 'Rischi');
  await page.getByRole('button', { name: 'Aggiungi rischio' }).click();
  await page.locator('#f-risks-0-name').fill('Rischio di prova');
  await expect(page.getByRole('alert')).toContainText('Questo passo non riesce a mostrarsi');
  await goTo(page, 'Idea');
  await page.getByLabel(/^Problema/).fill('Si può ancora scrivere');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await saved(page);
  await toDashboard(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('I tuoi progetti');
});

test('se il codice del progetto non si scarica la dashboard resta usabile, e ricaricando si apre', async ({
  page,
  address,
}) => {
  const code = '**/assets/project-*.js';
  await page.route(code, (route) => route.abort());
  await page.goto(address);
  await card(page, EXAMPLE).getByRole('button', { name: 'Accedi' }).click();
  await expect(page.getByRole('alert')).toContainText('Il progetto non si apre');
  await page.getByRole('link', { name: 'Torna alla dashboard' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('I tuoi progetti');
  await card(page, EXAMPLE).getByRole('button', { name: 'Accedi' }).click();
  await page.unroute(code);
  await page.getByRole('button', { name: 'Ricarica la pagina' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(EXAMPLE);
});

test('un errore nel consulente lascia modificabile il progetto', async ({ page, address }) => {
  await page.goto(address);
  await createPlan(page, 'Resistente');
  await breakList(page, { kind: 'off' });
  await page.getByRole('button', { name: 'Consulente IA' }).click();
  await expect(page.locator('#advisor')).toContainText('Il consulente non riesce a mostrarsi');
  await page.getByLabel(/^Problema/).fill('Si può ancora scrivere');
  await saved(page);
  await page.locator('#close-advisor').click();
  await expect(page.locator('#advisor')).toHaveCount(0);
});

test('se si rompe tutta la pagina l’ultima modifica si salva, si scarica e si ritrova', async ({
  page,
  address,
}) => {
  await page.goto(address);
  await createPlan(page, 'Prima');
  await saved(page);
  await breakList(page, { key: 'idea' });
  await page.getByLabel('Nome del progetto').fill('Dopo');
  await expect(page.getByRole('alert')).toContainText('L’app non riesce a mostrarsi');
  const file = await downloadWith(page, 'Scarica tutti i progetti');
  expect(readFileSync(file, 'utf8')).toContain('"Dopo"');
  await expect.poll(() => storedNames(page)).toEqual(['Dopo']);
  await page.getByRole('button', { name: 'Ricarica la pagina' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dopo');
});
