import { createPlan, expect, goTo, saved, test } from './app.ts';

test('ciò che scrivi resta dopo aver ricaricato la pagina', async ({ app }) => {
  await createPlan(app, 'Panificio');
  await app.getByLabel(/^Problema/).fill('Il pane fresco finisce alle dieci.');
  await app.locator('#f-businessType').selectOption('production');
  await goTo(app, 'Piano economico');
  const price = app.getByLabel('Prezzo senza IVA (€)');
  await price.pressSequentially('3.50');
  await expect(price).toHaveValue('3.50'); // ridisegnare non tocca un numero a metà
  await app.getByLabel('Unità nel primo mese di vendita').fill('1000');
  await app.locator('#f-economics-vatRegime').selectOption('monthly');
  await expect(app.locator('#figs')).toContainText('Base, cassa dopo 36 mesi');
  await saved(app);

  await app.reload();
  await expect(app.locator('#f-economics-vatRegime')).toHaveValue('monthly');
  await expect(app.locator('#f-economics-revenueLines-0-price')).toHaveValue('3.5');
  await goTo(app, 'Idea');
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Il pane fresco finisce alle dieci.');
  await expect(app.locator('#f-businessType')).toHaveValue('production');
});

test('cambiare piano non mescola i dati e non perde modifiche', async ({ app }) => {
  await createPlan(app, 'Primo');
  await app.getByLabel(/^Problema/).fill('Problema del primo');
  await createPlan(app, 'Secondo'); // subito, prima del salvataggio automatico
  await expect(app.getByLabel(/^Problema/)).toHaveValue('');
  await saved(app);
  await app.reload();
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('Secondo');
  await app.getByLabel('Piano aperto').selectOption({ label: 'Primo' });
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Problema del primo');
});

test('voci di un elenco: aggiungi, scrivi, elimina, annulla', async ({ app }) => {
  await createPlan(app, 'Prova');
  await goTo(app, 'Rischi');
  await app.getByRole('button', { name: 'Aggiungi rischio' }).click();
  const name = app.locator('#f-risks-0-name');
  await expect(name).toBeFocused();
  await name.pressSequentially('Affitto più caro');
  await expect(app.locator('.entry summary b')).toHaveText('Affitto più caro');
  await expect(name).toBeVisible(); // la voce resta aperta mentre si scrive il nome
  await app.locator('#f-risks-0-impact').selectOption('5');
  await expect(app.locator('.entry summary')).toContainText('peso 15');

  await app.locator('main').getByRole('button', { name: 'Elimina' }).click();
  await expect(app.locator('.entry')).toHaveCount(0);
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(app.locator('.entry summary b')).toHaveText('Affitto più caro');
  await app.getByRole('button', { name: '+ I costi fissi crescono' }).click();
  await expect(app.locator('.entry')).toHaveCount(2);
});

test('eliminare un piano si può annullare', async ({ app }) => {
  await createPlan(app, 'Da tenere');
  await saved(app);
  await app.locator('#delplan').click();
  await expect(app.getByRole('heading', { level: 1 })).not.toHaveText('Da tenere');
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('Da tenere');
  await saved(app);
  await app.reload();
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('Da tenere');
});

test('una copia scaricata si può ricaricare; un altro file no', async ({ app }) => {
  await goTo(app, 'Riepilogo');
  const download = app.waitForEvent('download');
  await app.getByRole('button', { name: 'Scarica una copia del piano' }).click();
  const file = await (await download).path();
  const upload = app.locator('#imp');
  await upload.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(app.locator('#toast')).toContainText('non è una copia');
  await upload.setInputFiles(file);
  await expect(app.locator('#toast')).toContainText('Piano caricato.');
  await expect(app.getByLabel('Piano aperto').locator('option')).toHaveCount(2);
});

test('tutti i passi si aprono, e il grafico si legge con la tastiera', async ({ app }) => {
  for (const step of [
    'Clienti e mercato',
    'Asset',
    'Opportunità',
    'Rischi',
    'Piano economico',
    'Decisioni',
    'Validazione',
    'Riepilogo',
    'Worst e best case',
  ]) {
    await goTo(app, step);
    await expect(app.locator('nav [aria-current]')).toContainText(step);
  }
  await app.locator('#chart svg').focus();
  await app.keyboard.press('ArrowRight');
  await expect(app.locator('.tooltip')).toContainText('Mese 1');
});

test('due schede aperte sullo stesso piano: si sceglie quale copia tenere', async ({ app, context }) => {
  await createPlan(app, 'Condiviso');
  await saved(app);
  const other = await context.newPage();
  await other.goto(app.url());
  await other.getByLabel(/^Problema/).fill('Scritto nell’altra scheda');
  await saved(other);

  await app.getByLabel(/^Problema/).fill('Scritto qui');
  const status = app.locator('#status');
  await expect(status).toContainText('modificato in un’altra scheda');
  await status.getByRole('button', { name: 'L’altra' }).click();
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Scritto nell’altra scheda');
  await saved(app);
});
