/* Installazione, uso senza rete e aggiornamenti, con il service worker attivo. */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';
import { createServer } from 'vite';
import { DIST, serveFiles } from '../support/files.ts';
import { card, createPlan, EXAMPLE, enter, goTo, KEY, saved, toDashboard, withClaude } from './app.ts';

/** Copia della build che dichiara un'altra versione. */
const createNextBuild = () => {
  const folder = mkdtempSync(join(tmpdir(), 'bpa-build-'));
  cpSync(DIST, folder, { recursive: true });
  const rewrite = (file: string, from: string | RegExp, to: string) => {
    const path = join(folder, file);
    const before = readFileSync(path, 'utf8');
    const after = before.replace(from, to);
    expect(after).not.toBe(before);
    writeFileSync(path, after);
  };
  rewrite('sw.js', /const VERSION = "\w+"/, 'const VERSION = "successiva"');
  rewrite('index.html', '<title>', '<title>Nuova: ');
  return folder;
};

const test = base.extend<{ server: Awaited<ReturnType<typeof serveFiles>>; nextBuild: string }>({
  serviceWorkers: 'allow',
  // Sottocartella: l'uso senza rete deve funzionare anche lì.
  // biome-ignore lint/correctness/noEmptyPattern: Playwright richiede un oggetto destrutturato
  server: async ({}, use) => {
    const server = await serveFiles({ path: '/piano/' });
    await use(server);
    await server.stop();
  },
  // biome-ignore lint/correctness/noEmptyPattern: Playwright richiede un oggetto destrutturato
  nextBuild: async ({}, use) => {
    const folder = createNextBuild();
    await use(folder);
    rmSync(folder, { recursive: true });
  },
});

/** Apre l'app e aspetta che la copia dei file sia completa. */
const open = async (page: Page, address: string) => {
  await page.goto(address);
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
};
const checkForUpdate = (page: Page) =>
  page.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration())?.update()));

test('a server spento si riapre, si modifica e si ritrova un piano', async ({ page, server }) => {
  await open(page, server.address);
  await createPlan(page, 'Senza rete');
  await saved(page);
  await server.stop();
  await page.reload();
  await page.getByLabel(/^Problema/).fill('Scritto senza rete');
  await saved(page);
  await page.goto('about:blank');
  await page.goto(server.address);
  await enter(page, 'Senza rete');
  await expect(page.getByLabel(/^Problema/)).toHaveValue('Scritto senza rete');
  await goTo(page, 'Piano economico');
  await expect(page.locator('main')).toContainText('Capitale proprio');
});

test('la copia dei file contiene solo l’app, anche dopo una conversazione', async ({ page, server }) => {
  await open(page, server.address);
  const requests = await withClaude(page);
  await createPlan(page, 'Riservato');
  await page.getByRole('button', { name: 'Consulente IA' }).click();
  await page.getByLabel('Scrivi al consulente').fill('Domanda riservata');
  await page.keyboard.press('Enter');
  await expect(page.locator('.from-advisor .text')).toHaveText('Ecco due proposte.');
  expect(requests.length).toBeGreaterThan(0);
  const copied = await page.evaluate(async () => {
    const found: { url: string; text: string }[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys())
        found.push({ url: request.url, text: (await (await cache.match(request))?.text()) ?? '' });
    }
    return found;
  });
  const listed = /const FILES = (\[.*?\]);/.exec(readFileSync(join(DIST, 'sw.js'), 'utf8'))?.[1] ?? '[]';
  const expected = (JSON.parse(listed) as string[]).map((file) => new URL(file, server.address).href);
  expect(expected.length).toBeGreaterThan(5);
  expect(copied.map((c) => c.url).sort()).toEqual(expected.sort());
  for (const secret of ['Domanda riservata', 'Ecco due proposte.', KEY])
    expect(copied.filter((c) => c.text.includes(secret))).toEqual([]);
});

test('senza rete una domanda a Claude spiega il problema e torna nel campo', async ({ page, server }) => {
  await open(page, server.address);
  await withClaude(page);
  await page.context().unroute('https://api.anthropic.com/**');
  await page.context().route('https://api.anthropic.com/**', (route) => route.abort('internetdisconnected'));
  await server.stop();
  await page.reload(); // anche il codice di Claude deve arrivare dalla copia
  await enter(page, EXAMPLE);
  await page.getByRole('button', { name: 'Consulente IA' }).click();
  await page.getByLabel('Scrivi al consulente').fill('Ci sei?');
  await page.keyboard.press('Enter');
  await expect(page.locator('#toast')).toContainText('Controlla la connessione', { timeout: 15_000 });
  await expect(page.getByLabel('Scrivi al consulente')).toHaveValue('Ci sei?');
});

test('la nuova versione aspetta il consenso, e prima di ricaricare salva in ogni scheda', async ({
  page,
  server,
  nextBuild,
}) => {
  await open(page, server.address);
  await page.reload();
  await createPlan(page, 'Primo');
  await saved(page);
  const other = await page.context().newPage();
  await other.goto(server.address);
  await createPlan(other, 'Secondo');
  await saved(other);

  server.publish(nextBuild);
  await checkForUpdate(page);
  const notice = page.locator('#update');
  await expect(notice).toBeVisible();
  await expect(other.locator('#update')).toBeVisible();
  await page.getByLabel(/^Problema/).fill('Scritto dopo l’avviso');
  await saved(page);
  await expect(notice).toBeVisible(); // non sparisce da solo
  await expect(page).not.toHaveTitle(/Nuova/);

  await other.getByLabel(/^Problema/).fill('Appena scritto altrove');
  await page.getByLabel(/^Problema/).fill('Appena scritto');
  await notice.getByRole('button').click();
  await expect(page).toHaveTitle(/Nuova/);
  await expect(other).toHaveTitle(/Nuova/);
  await toDashboard(page);
  await enter(page, 'Primo');
  await expect(page.getByLabel(/^Problema/)).toHaveValue('Appena scritto');
  await toDashboard(page);
  await enter(page, 'Secondo');
  await expect(page.getByLabel(/^Problema/)).toHaveValue('Appena scritto altrove');
});

test('se il salvataggio fallisce l’aggiornamento si ferma', async ({ page, server, nextBuild }) => {
  await open(page, server.address);
  await page.reload();
  await createPlan(page, 'Bloccato');
  await saved(page);
  server.publish(nextBuild);
  await checkForUpdate(page);
  await expect(page.locator('#update')).toBeVisible();
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('pieno', 'QuotaExceededError');
    };
  });
  await page.getByLabel(/^Problema/).fill('Da non perdere');
  await page.locator('#update').getByRole('button').click();
  await expect(page.locator('#toast')).toContainText('Prima di aggiornare va salvato tutto');
  await expect(page).not.toHaveTitle(/Nuova/);
  await expect(page.getByLabel(/^Problema/)).toHaveValue('Da non perdere');
});

test('dopo la build, il server di sviluppo toglie la vecchia copia e tiene i piani', async ({ page }) => {
  const built = await serveFiles();
  await open(page, built.address);
  await createPlan(page, 'Resta qui');
  await saved(page);
  await built.stop();
  const cacheDir = mkdtempSync(join(tmpdir(), 'bpa-vite-'));
  const port = Number(new URL(built.address).port);
  const dev = await createServer({ cacheDir, server: { port }, logLevel: 'error' });
  try {
    await dev.listen();
    await page.goto(built.address);
    await expect(page.locator('script[src="/@vite/client"]')).toBeAttached({ timeout: 15_000 });
    await expect(card(page, 'Resta qui')).toBeVisible({ timeout: 15_000 });
    const left = () =>
      page.evaluate(async () => [
        ...(await caches.keys()),
        ...(await navigator.serviceWorker.getRegistrations()).map((r) => r.scope),
      ]);
    await expect.poll(left).toEqual([]);
  } finally {
    await dev.close();
    rmSync(cacheDir, { recursive: true });
  }
});

test('Chrome considera l’app installabile', async ({ page, server }) => {
  await open(page, server.address);
  const chrome = await page.context().newCDPSession(page);
  const manifest = await chrome.send('Page.getAppManifest');
  expect(manifest.errors).toEqual([]);
  expect(manifest.url).toBe(`${server.address}manifest.webmanifest`);
  const { installabilityErrors } = await chrome.send('Page.getInstallabilityErrors');
  // I test girano in una finestra anonima, dove Chrome non installa nulla.
  expect(installabilityErrors.map((e) => e.errorId).filter((id) => id !== 'in-incognito')).toEqual([]);
  await expect(card(page, EXAMPLE)).toBeVisible();
});
