/* Ogni test ha il suo server e un browser vuoto, e fallisce se la pagina scrive un errore in console. */
import { test as base, expect, type Page } from '@playwright/test';
import { claudeStream, type Exchange, proposing } from '../support/claude.ts';
import { serveFiles } from '../support/files.ts';

export { expect };

export const test = base.extend<{ address: string; app: Page }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright richiede un oggetto destrutturato
  address: async ({}, use) => {
    const server = await serveFiles();
    await use(server.address);
    await server.stop();
  },
  // Il benvenuto del primo accesso si prova in welcome.spec.ts: qui è già stato letto.
  page: async ({ page }, use) => {
    // Lo script gira anche sulla pagina vuota, dove la memoria del browser è vietata.
    await page.addInitScript(() => {
      if (location.protocol.startsWith('http')) localStorage.setItem('bpa-welcome', 'seen');
    });
    await use(page);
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

export const KEY = 'chiave-di-prova';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const TWO_PROPOSALS = proposing('Ecco due proposte.', [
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
]);
/** API di Claude finta: propone due modifiche a ogni domanda. Ritorna le richieste ricevute. */
export const fakeClaude = async (page: Page) => {
  const requests: { path: string; key: string | undefined; body: string }[] = [];
  await page.context().route('https://api.anthropic.com/**', async (route) => {
    const request = route.request();
    const body = request.postData() ?? '';
    const path = new URL(request.url()).pathname;
    requests.push({ path, key: request.headers().authorization, body });
    if (path.startsWith('/v1/models/')) {
      await route.fulfill({ headers: CORS, json: { type: 'model', id: 'm', display_name: 'M' } });
      return;
    }
    const answered = body.includes('"tool_result"');
    const exchange: Exchange = answered ? { blocks: [], reason: 'end_turn' } : TWO_PROPOSALS;
    await route.fulfill({ headers: CORS, contentType: 'text/event-stream', body: claudeStream(exchange) });
  });
  return requests;
};
/** Apre l'app con Claude già configurato e il consenso già dato. */
export const withClaude = async (page: Page) => {
  const requests = await fakeClaude(page);
  await page.evaluate((key) => {
    localStorage.setItem('bpa-advisor', JSON.stringify({ kind: 'claude', consents: ['claude'] }));
    sessionStorage.setItem('bpa-claude-key', key);
  }, KEY);
  await page.reload();
  return requests;
};
