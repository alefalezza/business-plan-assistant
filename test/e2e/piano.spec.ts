import { creaPiano, expect, salvato, test, vaiA } from './app.ts';

test('ciò che scrivi resta dopo aver ricaricato la pagina', async ({ app }) => {
  await creaPiano(app, 'Panificio');
  await app.getByLabel(/^Problema/).fill('Il pane fresco finisce alle dieci.');
  await vaiA(app, 'Piano economico');
  const prezzo = app.getByLabel('Prezzo senza IVA (€)');
  await prezzo.pressSequentially('3.50');
  await expect(prezzo).toHaveValue('3.50'); // ridisegnare non tocca un numero a metà
  await app.getByLabel('Unità nel primo mese di vendita').fill('1000');
  await app.locator('#f-eco-iva').selectOption('mese');
  await expect(app.locator('#figs')).toContainText('Base, cassa dopo 36 mesi');
  await salvato(app);

  await app.reload();
  await expect(app.locator('#f-eco-iva')).toHaveValue('mese');
  await expect(app.locator('#f-eco-linee-0-p')).toHaveValue('3.5');
  await vaiA(app, 'Idea');
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Il pane fresco finisce alle dieci.');
});

test('cambiare piano non mescola i dati e non perde modifiche', async ({ app }) => {
  await creaPiano(app, 'Primo');
  await app.getByLabel(/^Problema/).fill('Problema del primo');
  await creaPiano(app, 'Secondo'); // subito, prima del salvataggio automatico
  await expect(app.getByLabel(/^Problema/)).toHaveValue('');
  await salvato(app);
  await app.reload();
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('Secondo');
  await app.getByLabel('Piano aperto').selectOption({ label: 'Primo' });
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Problema del primo');
});

test('voci di un elenco: aggiungi, scrivi, elimina, annulla', async ({ app }) => {
  await creaPiano(app, 'Prova');
  await vaiA(app, 'Rischi');
  await app.getByRole('button', { name: 'Aggiungi rischio' }).click();
  const nome = app.locator('#f-risk-0-n');
  await expect(nome).toBeFocused();
  await nome.pressSequentially('Affitto più caro');
  await expect(app.locator('.voce summary b')).toHaveText('Affitto più caro');
  await expect(nome).toBeVisible(); // la voce resta aperta mentre si scrive il nome
  await app.locator('#f-risk-0-i').selectOption('5');
  await expect(app.locator('.voce summary')).toContainText('peso 15');

  await app.locator('main').getByRole('button', { name: 'Elimina' }).click();
  await expect(app.locator('.voce')).toHaveCount(0);
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(app.locator('.voce summary b')).toHaveText('Affitto più caro');
  await app.getByRole('button', { name: '+ I costi fissi crescono' }).click();
  await expect(app.locator('.voce')).toHaveCount(2);
});

test('eliminare un piano si può annullare', async ({ app }) => {
  await creaPiano(app, 'Da tenere');
  await salvato(app);
  await app.locator('#delplan').click();
  await expect(app.getByRole('heading', { level: 1 })).not.toHaveText('Da tenere');
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('Da tenere');
  await salvato(app);
  await app.reload();
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('Da tenere');
});

test('una copia scaricata si può ricaricare; un altro file no', async ({ app }) => {
  await vaiA(app, 'Riepilogo');
  const scaricamento = app.waitForEvent('download');
  await app.getByRole('button', { name: 'Scarica una copia del piano' }).click();
  const file = await (await scaricamento).path();
  const carica = app.locator('#imp');
  await carica.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(app.locator('#toast')).toContainText('non è una copia');
  await carica.setInputFiles(file);
  await expect(app.locator('#toast')).toContainText('Piano caricato.');
  await expect(app.getByLabel('Piano aperto').locator('option')).toHaveCount(2);
});

test('tutti i passi si aprono, e il grafico si legge con la tastiera', async ({ app }) => {
  for (const passo of [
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
    await vaiA(app, passo);
    await expect(app.locator('nav [aria-current]')).toContainText(passo);
  }
  await app.locator('#chart svg').focus();
  await app.keyboard.press('ArrowRight');
  await expect(app.locator('.tip')).toContainText('Mese 1');
});

test('due schede aperte sullo stesso piano: si sceglie quale copia tenere', async ({ app, context }) => {
  await creaPiano(app, 'Condiviso');
  await salvato(app);
  const altra = await context.newPage();
  await altra.goto(app.url());
  await altra.getByLabel(/^Problema/).fill('Scritto nell’altra scheda');
  await salvato(altra);

  await app.getByLabel(/^Problema/).fill('Scritto qui');
  const stato = app.locator('#status');
  await expect(stato).toContainText('modificato in un’altra scheda');
  await stato.getByRole('button', { name: 'L’altra' }).click();
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Scritto nell’altra scheda');
  await salvato(app);
});
