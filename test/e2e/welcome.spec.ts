/* Benvenuto del primo accesso, piè di pagina e avviso. */
import { test as base, expect } from '@playwright/test';
import { serveFiles } from '../support/files.ts';

const test = base.extend<{ address: string }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright richiede un oggetto destrutturato
  address: async ({}, use) => {
    const server = await serveFiles();
    await use(server.address);
    await server.stop();
  },
});

test('il benvenuto compare al primo accesso e, una volta chiuso, non torna', async ({ page, address }) => {
  await page.goto(address);
  const intro = page.getByRole('region', { name: 'Benvenuto' });
  await expect(intro).toBeVisible();
  await expect(intro.getByRole('link', { name: 'Lascia un commento su GitHub' })).toHaveAttribute(
    'href',
    /\/issues\/new$/,
  );
  await expect(intro.getByRole('link', { name: 'PWA' })).toHaveAttribute('href', /wikipedia\.org/);
  await expect(page.locator('#welcome')).toBeHidden();
  await intro.getByRole('button', { name: 'iniziamo' }).click();
  await expect(intro).toBeHidden();
  await expect(page.getByRole('button', { name: 'Nuovo progetto' })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(intro).toBeHidden();
});

test('il pulsante sotto la testata apre e chiude il benvenuto', async ({ page, address }) => {
  await page.goto(address);
  const intro = page.getByRole('region', { name: 'Benvenuto' });
  const toggle = page.getByRole('main').getByRole('button', { name: 'Come funziona' });
  // Il titolo della dashboard, richiuso, resta nella pagina: si guarda il suo contenitore.
  const title = page.locator('.fold', { hasText: 'I tuoi progetti' });
  const height = async () => (await title.boundingBox())?.height;
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(await height()).toBe(0);
  await toggle.click();
  await expect(intro).toBeHidden();
  await expect.poll(height).toBeGreaterThan(40);
  await expect(title).toHaveCSS('opacity', '1');
  await toggle.click();
  await expect(intro.getByRole('heading', { level: 2 })).toBeFocused();
  await intro.getByRole('button', { name: 'iniziamo' }).click();
  await expect(intro).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('le informazioni si aprono solo dal piè di pagina, che non sposta il contenuto', async ({
  page,
  address,
}) => {
  await page.goto(address);
  await page.getByRole('button', { name: 'iniziamo' }).click();
  await expect(page.getByRole('region', { name: 'Benvenuto' })).toBeHidden();
  // Misurati insieme: la pagina può essere ancora in movimento.
  const gap = await page.evaluate(() => {
    const edge = (tag: string) => document.querySelector(tag)?.getBoundingClientRect();
    return (edge('main')?.top ?? NaN) - (edge('header')?.bottom ?? NaN);
  });
  expect(gap).toBeCloseTo(0);

  const opener = page.getByRole('contentinfo').getByRole('button', { name: 'Privacy e informazioni' });
  const notice = page.getByRole('region', { name: 'Privacy e informazioni' });
  await expect(notice).toBeHidden();
  await opener.click();
  await expect(notice.getByRole('heading')).toBeFocused();
  await notice.getByRole('button', { name: 'Chiudi' }).click();
  await expect(notice).toBeHidden();
  await expect(opener).toBeFocused();
});

test('su uno schermo stretto le informazioni si aprono sotto il piè di pagina e si portano in vista', async ({
  page,
  address,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(address);
  await page.getByRole('contentinfo').getByRole('button').click();
  const notice = page.locator('#welcome');
  await expect(notice.getByRole('heading')).toBeInViewport();
  // Misurati insieme: lo scorrimento può essere ancora in corso.
  const below = await notice.evaluate(
    (section) =>
      section.getBoundingClientRect().top >=
      (document.querySelector('footer')?.getBoundingClientRect().bottom ?? Infinity) - 1,
  );
  expect(below).toBe(true);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390);
});
