/* Ogni test ha il suo server e un browser vuoto, e fallisce se la pagina scrive un errore in console. */
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { test as base, expect, type Page } from '@playwright/test';
import { createApp } from '../../src/server/app.ts';

export { expect };

export const test = base.extend<{ address: string; app: Page }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright richiede un oggetto destrutturato
  address: async ({}, use) => {
    const server = createApp({
      model: 'finto',
      webDir: fileURLToPath(new URL('../../dist/', import.meta.url)),
      allowedHosts: ['127.0.0.1'],
      advisor: async (_request, send) => {
        send({ type: 'text', data: 'Ecco due proposte.' });
        send({
          type: 'proposals',
          data: [
            {
              action: 'add',
              section: 'risks',
              reference: '',
              reason: 'Capita spesso.',
              fields: [
                { field: 'name', value: 'Il fornitore chiude' },
                { field: 'impact', value: '4' },
              ],
            },
            {
              action: 'update',
              section: 'field',
              reference: 'economics.equity',
              reason: '',
              fields: [{ field: 'value', value: '12500' }],
            },
          ],
        });
      },
    });
    await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
    await use(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    server.closeAllConnections();
    await new Promise((ok) => server.close(ok));
  },
  app: async ({ page, address }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto(address);
    await use(page);
    expect(errors).toEqual([]);
  },
});

export const createPlan = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Nuovo progetto' }).click();
  await page.getByRole('dialog').getByLabel('Nome del progetto').fill(name);
  await page.getByRole('button', { name: 'Crea il progetto' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
};
/** Card di un progetto nella dashboard. */
export const card = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name });
export const enter = async (page: Page, name: string) => {
  await card(page, name).getByRole('button', { name: 'Accedi' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
};
export const EXAMPLE = 'Orto in Cassetta';
export const toDashboard = (page: Page) => page.getByRole('link', { name: 'Dashboard' }).click();
export const goTo = (page: Page, step: string) =>
  page.getByRole('navigation').getByRole('link', { name: step }).click();
export const saved = (page: Page) =>
  expect(page.locator('#status')).toContainText('Salvato in questo browser.');
/** Nomi dei piani conservati nel browser. */
export const storedNames = (page: Page) =>
  page.evaluate(async () => {
    const result = <T>(request: IDBRequest<T>) =>
      new Promise<T>((ok) => {
        request.onsuccess = () => ok(request.result);
      });
    const db = await result(indexedDB.open('business-plan-assistant'));
    const rows = await result(db.transaction('plans').objectStore('plans').getAll());
    db.close();
    return rows.map((r) => r.plan.idea.name as string).sort();
  });
/** Scarica un file premendo il pulsante indicato e ne ritorna il percorso. */
export const downloadWith = async (page: Page, button: string) => {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: button }).click();
  return (await download).path();
};
