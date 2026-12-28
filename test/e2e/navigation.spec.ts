import { card, createPlan, EXAMPLE, enter, expect, goTo, saved, test, toDashboard } from './app.ts';

const heading = { level: 1 } as const;

test('ogni scheda ricarica il proprio progetto, nello stesso passo', async ({ app, address, context }) => {
  await createPlan(app, 'Primo');
  await goTo(app, 'Rischi');
  await saved(app);
  const other = await context.newPage();
  await other.goto(address);
  await createPlan(other, 'Secondo');
  await goTo(other, 'Asset');
  await saved(other);

  await app.reload();
  await expect(app.getByRole('heading', heading)).toHaveText('Primo');
  await expect(app.locator('nav [aria-current]')).toContainText('Rischi');
  await other.reload();
  await expect(other.getByRole('heading', heading)).toHaveText('Secondo');
  await expect(other.locator('nav [aria-current]')).toContainText('Asset');
});

test('senza un passo valido si apre il primo, e l’indirizzo contiene solo id e passo', async ({ app }) => {
  await createPlan(app, 'Panificio Rossi');
  await saved(app);
  await expect(app).toHaveURL(/#\/piani\/p[a-z0-9]+\/idea$/);
  const project = app.url().replace(/\/idea$/, '');
  for (const address of [project, `${project}/inventato`]) {
    await app.goto('about:blank');
    await app.goto(address);
    await expect(app).toHaveURL(`${project}/idea`);
    await expect(app.getByRole('heading', heading)).toHaveText('Panificio Rossi');
    await expect(app.locator('nav [aria-current]')).toContainText('Idea');
  }
});

test('un progetto che non c’è porta alla dashboard e lo spiega', async ({ app, address }) => {
  for (const [path, message] of [
    ['#/piani/00000000-0000-4000-8000-000000000000/risks', 'Questo progetto non è in questo browser.'],
    ['#/altro', ''],
  ]) {
    await app.goto('about:blank');
    await app.goto(new URL(path ?? '', address).href);
    await expect(app).toHaveURL(/#\/$/);
    await expect(app.getByRole('heading', heading)).toHaveText('I tuoi progetti');
    await expect(app.locator('#toast')).toHaveText(message ?? '');
  }
});

test('dopo aver eliminato un progetto, Indietro non lo riapre e Annulla resta disponibile', async ({
  app,
}) => {
  await createPlan(app, 'Da eliminare');
  await toDashboard(app);
  await card(app, 'Da eliminare').getByRole('button', { name: 'Altre azioni' }).click();
  await card(app, 'Da eliminare').getByRole('button', { name: 'Elimina', exact: true }).click();
  await app.getByRole('dialog').getByRole('button', { name: 'Elimina' }).click();
  await app.goBack();
  await expect(app.getByRole('heading', heading)).toHaveText('I tuoi progetti');
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(card(app, 'Da eliminare')).toBeVisible();
});

test('Indietro e Avanti seguono dashboard, progetti e passi, senza perdere modifiche', async ({ app }) => {
  await enter(app, EXAMPLE);
  await app.getByLabel(/^Problema/).fill('Scritto prima di cambiare passo');
  await app.getByRole('link', { name: 'Avanti: Clienti e mercato' }).click();
  await expect(app.locator('nav [aria-current]')).toContainText('Clienti e mercato');
  await app.goBack();
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Scritto prima di cambiare passo');
  await app.goBack();
  await expect(app.getByRole('heading', heading)).toHaveText('I tuoi progetti');
  await app.goForward();
  await app.goForward();
  await expect(app.locator('nav [aria-current]')).toContainText('Clienti e mercato');
});
