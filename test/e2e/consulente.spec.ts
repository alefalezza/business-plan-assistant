import { creaPiano, expect, salvato, test, vaiA } from './app.ts';

test('le proposte entrano nel piano solo dopo un sì, e si possono annullare', async ({ app }) => {
  await creaPiano(app, 'Con consulente');
  await vaiA(app, 'Rischi');
  await app.locator('main').getByRole('button', { name: 'Trova rischi che mi sfuggono' }).click();
  const pannello = app.locator('#consulente');
  await expect(pannello.locator('.testo')).toHaveText('Ecco due proposte.');
  await expect(pannello.locator('.card')).toHaveCount(2);
  await expect(app.locator('main .voce')).toHaveCount(0);

  await pannello.getByRole('button', { name: 'Inserisci', exact: true }).first().click();
  await expect(app.locator('main .voce summary')).toContainText('Il fornitore chiude');
  await expect(app.locator('main .voce summary')).toContainText('proposta IA, da verificare');
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(app.locator('main .voce')).toHaveCount(0);

  await pannello.getByRole('button', { name: 'Inserisci tutte (2)' }).click();
  await vaiA(app, 'Piano economico');
  await expect(app.getByLabel('Capitale proprio (€)')).toHaveValue('12500');
  await salvato(app);
  await app.reload();
  await app.getByRole('button', { name: 'Consulente IA' }).click();
  await expect(app.locator('.card.fatta')).toHaveCount(2);

  await vaiA(app, 'Validazione');
  await app.locator('.daver').getByRole('button', { name: 'Ho verificato' }).first().click();
  await expect(app.locator('.daver li')).toHaveCount(1);
});

test('si scrive al consulente con Invio, e il campo si svuota', async ({ app }) => {
  await app.getByRole('button', { name: 'Consulente IA' }).click();
  const campo = app.getByLabel('Scrivi al consulente');
  await expect(campo).toBeFocused();
  await campo.fill('Cosa ne pensi?');
  await campo.press('Enter');
  await expect(campo).toHaveValue('');
  await expect(app.locator('.io')).toHaveText('Cosa ne pensi?');
  await expect(app.locator('.lui .testo')).toHaveText('Ecco due proposte.');
});
