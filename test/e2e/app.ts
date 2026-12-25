/* Ogni test ha il suo server, con un archivio vuoto, e fallisce se la pagina scrive un errore in console. */
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as base, expect, type Page } from '@playwright/test';
import { createApp } from '../../src/server/app.ts';
import { createPlanStore } from '../../src/server/planStore.ts';

export { expect };

export const test = base.extend<{ address: string; app: Page }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright richiede un oggetto destrutturato
  address: async ({}, use) => {
    const folder = mkdtempSync(join(tmpdir(), 'bpa-e2e-'));
    const store = createPlanStore(folder);
    const server = createApp({
      store,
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
    store.close();
    rmSync(folder, { recursive: true });
  },
  app: async ({ page, address }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      // Un 409 è la risposta prevista quando due schede salvano lo stesso piano.
      if (m.type() === 'error' && !m.text().includes('409')) errors.push(m.text());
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
  expect(page.locator('#status')).toContainText('Salvato su questo computer.');
