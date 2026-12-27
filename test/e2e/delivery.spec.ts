/* L'app è fatta di soli file: indirizzo, limiti di rete della pagina e incorporamento. */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { serveFiles } from '../support/files.ts';
import { createPlan, expect, saved, test } from './app.ts';

test('la pagina blocca da sé le destinazioni estranee', async ({ page, address }) => {
  const outside: string[] = [];
  await page.route(/example\.com|anthropic\.com/, async (route) => {
    outside.push(new URL(route.request().url()).hostname);
    await route.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: 'ok' });
  });
  await page.goto(address);
  const contact = (url: string) =>
    page.evaluate(
      (u) =>
        fetch(u).then(
          () => 'passa',
          () => 'bloccata',
        ),
      url,
    );
  expect(await contact('https://example.com/dati')).toBe('bloccata');
  expect(await contact('https://api.anthropic.com/v1/models')).toBe('passa');
  expect(outside).toEqual(['api.anthropic.com']);
});

test('nell’uso normale tutte le richieste vanno all’origine dell’app', async ({ page, address }) => {
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  await page.goto(address);
  await createPlan(page, 'Solo qui');
  await saved(page);
  expect(urls.length).toBeGreaterThan(3);
  expect(urls.filter((u) => !u.startsWith(address) && !/^(blob|data):/.test(u))).toEqual([]);
});

test('dentro un’altra pagina l’app non parte', async ({ page, address }) => {
  const host = createServer((_req, res) =>
    res.writeHead(200, { 'content-type': 'text/html' }).end(`<iframe src="${address}"></iframe>`),
  );
  await new Promise<void>((ok) => host.listen(0, '127.0.0.1', ok));
  await page.goto(`http://127.0.0.1:${(host.address() as AddressInfo).port}`);
  const frame = page.frameLocator('iframe');
  await expect(frame.locator('body')).toHaveText('Apri l’app in una finestra propria.');
  await expect(frame.locator('#app')).toHaveCount(0);
  host.closeAllConnections();
  await new Promise((ok) => host.close(ok));
});

test('funziona in una sottocartella', async ({ page }) => {
  const server = await serveFiles({ path: '/strumenti/piano/' });
  const failed: string[] = [];
  page.on('response', (r) => {
    if (!r.ok()) failed.push(r.url());
  });
  await page.goto(server.address);
  await createPlan(page, 'In sottocartella');
  await saved(page);
  expect(await page.evaluate(() => document.fonts.ready.then((f) => f.check('16px Inter')))).toBe(true);
  expect(failed).toEqual([]);
  await server.stop();
});
