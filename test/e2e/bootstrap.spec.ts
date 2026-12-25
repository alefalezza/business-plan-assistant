import { createPlan, expect, goTo, saved, test } from './app.ts';

test('chi parte con poco segue il percorso in tre passi, e le risposte restano', async ({ app }) => {
  await createPlan(app, 'Piccolo inizio');
  await expect(app.locator('#bootstrap-start')).toHaveCount(0);
  await app.locator('#f-bootstrap-enabled').selectOption('yes');
  const start = app.locator('#bootstrap-start');
  await expect(start.getByRole('link', { name: 'Raffiee e Feng, 2014' }).first()).toBeVisible();
  await app.locator('#f-bootstrap-currentWork').selectOption('publicEmployee');
  await app.locator('#f-bootstrap-transition').selectOption('keep');
  await app.getByLabel(/^Ricavi al mese per passare/).fill('2500');
  await app.getByLabel('Spese di casa al mese (€)').fill('1500');
  await app.getByLabel(/^Risparmi che non metti/).fill('6000');
  await expect(start).toContainText('coprono 4 mesi di vita');

  await start.getByRole('link', { name: 'Piano economico' }).click();
  await app.getByLabel(/^Riserva di cassa dell’impresa/).fill('3000');
  await app.locator('#f-bootstrap-savings-barter').selectOption('use');
  await goTo(app, 'Decisioni');
  await expect(app.locator('#bootstrap-formalities')).toContainText(
    'Verificare i limiti del tuo lavoro pubblico',
  );
  await app.locator('#f-bootstrap-legalForm').selectOption('individual');
  await app.locator('#f-bootstrap-formalities-incentives').selectOption('done');
  await saved(app);

  await app.reload();
  await expect(app.locator('#f-bootstrap-legalForm')).toHaveValue('individual');
  await goTo(app, 'Riepilogo');
  const report = app.locator('#report');
  await expect(report).toContainText('tempo pieno da 2.500 € di ricavi al mese');
  await expect(report).toContainText('Scambiare servizi');
  await expect(report).toContainText('Leggere gli incentivi prima di aprire: fatto');

  await goTo(app, 'Idea');
  await app.locator('#f-bootstrap-enabled').selectOption('no');
  await goTo(app, 'Riepilogo');
  await expect(report).not.toContainText('Partire con poco');
});
