/* Nome, logo e icone. */
import { APP_NAME as NAME } from '../../src/shared/appName.ts';
import { createPlan, expect, test } from './app.ts';

test('dashboard e progetto mostrano logo e nome, letto una volta sola', async ({ app }) => {
  await expect(app).toHaveTitle(NAME);
  const check = async () => {
    const header = app.getByRole('banner');
    await expect(header.locator('.logo svg')).toBeVisible();
    await expect(header.getByText(NAME)).toHaveCount(1);
    expect((await header.ariaSnapshot()).split(NAME)).toHaveLength(2);
  };
  await check();
  await createPlan(app, 'Con logo');
  await check();
});

test('a 390 pixel la testata è intera e la pagina non scorre di lato', async ({ app }) => {
  await app.setViewportSize({ width: 390, height: 800 });
  await createPlan(app, 'Schermo stretto');
  for (const part of await app.locator('.logo, .tools .btn').all()) {
    const box = await part.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 390).toBe(true);
  }
  // Dove il testo è nascosto, il comando conserva il nome.
  await expect(app.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  await expect(app.getByRole('button', { name: 'Scarica il progetto' })).toBeVisible();
  // La pagina nasconde ciò che esce di lato: si misura il contenuto.
  expect(await app.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390);
});

test('icona della scheda e icone dell’app si caricano, con il nome nel manifest', async ({
  app,
  address,
}) => {
  const icon = await app.locator('link[rel="icon"]').evaluate((link: HTMLLinkElement) => link.href);
  const manifest = await (await app.request.get(`${address}manifest.webmanifest`)).json();
  expect(manifest.name).toBe(NAME);
  const files = manifest.icons.map((i: { src: string }) => new URL(i.src, address).href);
  const widths = await app.evaluate(
    (all) =>
      Promise.all(
        all.map(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return image.naturalWidth;
        }),
      ),
    [icon, ...files],
  );
  expect(widths).toEqual([144, 192, 512, 512]);
});
