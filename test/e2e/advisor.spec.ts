import { createPlan, EXAMPLE, enter, expect, goTo, saved, test } from './app.ts';

test('le proposte entrano nel piano solo dopo un sì, e si possono annullare', async ({ app }) => {
  await createPlan(app, 'Con consulente');
  await goTo(app, 'Rischi');
  await app.locator('main').getByRole('button', { name: 'Trova rischi che mi sfuggono' }).click();
  const panel = app.locator('#advisor');
  await expect(panel.locator('.text')).toHaveText('Ecco due proposte.');
  await expect(panel.locator('.card')).toHaveCount(2);
  await expect(app.locator('main .entry')).toHaveCount(0);

  await panel.getByRole('button', { name: 'Inserisci', exact: true }).first().click();
  await expect(app.locator('main .entry summary')).toContainText('Il fornitore chiude');
  await expect(app.locator('main .entry summary')).toContainText('proposta IA, da verificare');
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(app.locator('main .entry')).toHaveCount(0);

  await panel.getByRole('button', { name: 'Inserisci tutte (2)' }).click();
  await goTo(app, 'Piano economico');
  await expect(app.getByLabel('Capitale proprio (€)')).toHaveValue('12500');
  await saved(app);
  await app.reload();
  await app.getByRole('button', { name: 'Consulente IA' }).click();
  await expect(app.locator('.card.done')).toHaveCount(2);

  await goTo(app, 'Validazione');
  await app.locator('.to-confirm').getByRole('button', { name: 'Ho verificato' }).first().click();
  await expect(app.locator('.to-confirm li')).toHaveCount(1);
});

test('si scrive al consulente con Invio, e il campo si svuota', async ({ app }) => {
  await enter(app, EXAMPLE);
  await app.getByRole('button', { name: 'Consulente IA' }).click();
  const field = app.getByLabel('Scrivi al consulente');
  await expect(field).toBeFocused();
  await field.fill('Cosa ne pensi?');
  await field.press('Enter');
  await expect(field).toHaveValue('');
  await expect(app.locator('.from-user')).toHaveText('Cosa ne pensi?');
  await expect(app.locator('.from-advisor .text')).toHaveText('Ecco due proposte.');
});
