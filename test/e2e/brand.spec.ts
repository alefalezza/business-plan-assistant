/* Nome, logo e icone. */
import { APP_NAME as NAME } from '../../src/shared/appName.ts';
import { createPlan, EXAMPLE, enter, expect, goTo, test } from './app.ts';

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

test('il piè di pagina mostra il nome, e nella stampa resta senza le informazioni sulla privacy', async ({
  app,
}) => {
  await enter(app, EXAMPLE);
  await goTo(app, 'Riepilogo');
  const footer = app.getByRole('contentinfo');
  const privacy = footer.getByRole('button', { name: 'Privacy e informazioni' });
  await expect(footer.getByText(NAME)).toBeVisible();
  await privacy.click();
  await expect(app.locator('#welcome')).toBeVisible();

  await app.emulateMedia({ media: 'print' });
  await expect(footer.getByText(NAME)).toBeVisible();
  await expect(footer.locator('.logo svg')).toBeVisible();
  await expect(privacy).toBeHidden();
  await expect(app.locator('#welcome')).toBeHidden();
  await expect(app.locator('.document')).toBeVisible();
});

for (const half of [0, 1])
  test(`nel PDF il piè di pagina non resta mai da solo, a ogni lunghezza del piano (${half + 1} di 2)`, async ({
    app,
  }) => {
    test.slow(); // genera molti PDF
    /** Pagine del PDF, contate nel file. */
    const pages = async () =>
      (await app.pdf({ format: 'A4' })).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;
    await enter(app, EXAMPLE);
    await goTo(app, 'Riepilogo');
    const styled = async (content: string) => {
      const style = await app.addStyleTag({ content });
      return () => style.evaluate((x) => (x as Element).remove());
    };
    // Lo spazio è dentro l'ultimo blocco: un margine in cima al foglio verrebbe ignorato. La fine scende fino in fondo.
    for (let space = half * 40; space < 960; space += 80) {
      const removeSpace = await styled(`.closing { padding-top: ${space}px; }`);
      const withFooter = await pages();
      const showFooter = await styled('.site-footer { display: none; }');
      expect(withFooter, `spazio ${space}`).toBe(await pages());
      await showFooter();
      await removeSpace();
    }
  });
