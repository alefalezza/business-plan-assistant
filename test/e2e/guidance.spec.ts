import { createPlan, EXAMPLE, enter, expect, goTo, saved, test } from './app.ts';

test('chi non è esperto arriva a un risultato con cinque risposte', async ({ app }) => {
  await createPlan(app, 'Prova');
  await app.locator('#f-businessType').selectOption('retail');
  await goTo(app, 'Piano economico');
  const steps = app.getByRole('region', { name: 'Da dove partire' });
  await expect(steps.locator('li.yes')).toHaveCount(0);

  await app.locator('#f-economics-revenueLines-0-price').fill('20');
  await app.locator('#f-economics-revenueLines-0-variableCost').fill('6');
  await app.locator('#f-economics-revenueLines-0-initialUnits').fill('400');
  await expect(app.locator('.reading')).toContainText('In parole semplici');
  await app.getByRole('button', { name: '+ Il mio compenso' }).click();
  await app.getByRole('button', { name: '+ Affitto del locale, 1.000 €' }).click();
  await app.getByRole('button', { name: '+ Pratiche di avvio' }).click();
  await expect(app.getByRole('button', { name: '+ Affitto del locale' })).toHaveCount(0);
  await steps.getByRole('button', { name: 'Quanti soldi hai per iniziare' }).click();
  await expect(app.getByRole('heading', { name: '5. Soldi e tempi per partire' })).toBeInViewport();
  await app.locator('#f-economics-equity').fill('30000');
  await expect(steps.locator('li.yes')).toHaveCount(5);

  // Il prestito mostra tasso e durata, già compilati, solo se c'è.
  await expect(app.locator('#f-economics-interestRate')).toHaveCount(0);
  await app.locator('#f-economics-loan').fill('10000');
  await expect(app.locator('#f-economics-interestRate')).toHaveValue('6');
  await saved(app);
});

test('i dettagli facoltativi sono ripiegati, e aprirli non chiude la voce', async ({ app }) => {
  await createPlan(app, 'Prova');
  await goTo(app, 'Piano economico');
  const vat = app.locator('#f-economics-revenueLines-0-salesVat');
  await expect(vat).toBeHidden();
  const more = app.getByText('Altri dettagli, già impostati o facoltativi');
  await more.click();
  await expect(vat).toHaveValue('22');
  await more.click();
  await expect(vat).toBeHidden();
  await expect(app.locator('#f-economics-revenueLines-0-price')).toBeVisible();
  await app.getByRole('button', { name: 'Spiegazione: Prezzo senza IVA (€)' }).hover();
  await expect(app.locator('.info-tip:popover-open')).toContainText('tolta l’IVA');
});

test('una risposta imposta le variazioni, si annulla, e a mano si vede l’effetto', async ({ app }) => {
  await enter(app, EXAMPLE);
  await goTo(app, 'Worst e best case');
  const volume = app.locator('#f-scenarios-worst-volume');
  const preset = app.getByRole('button', { name: /^Quasi tutto da verificare/ });
  const tune = app.getByText('Regola le variazioni una per una');
  if (!(await volume.isVisible())) await tune.click();
  const before = await volume.inputValue();
  await preset.click();
  await expect(preset).toHaveAttribute('aria-pressed', 'true');
  await expect(volume).toHaveValue('-35');
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(volume).toHaveValue(before);

  await preset.click();
  const row = app.locator('.adjustments tr').filter({ has: volume });
  await expect(row).toContainText('120. Se va male 78');
  await volume.fill('35');
  await expect(row).toContainText('Controlla il segno');
  await expect(preset).toHaveAttribute('aria-pressed', 'false');
  await volume.fill('-35');
  await expect(row).not.toContainText('Controlla il segno');
  await expect(volume).toBeVisible(); // tornare ai valori pronti non chiude il riquadro
});

test('il punto di rottura è spiegato con i numeri del piano, e la soglia si può accettare', async ({
  app,
}) => {
  await enter(app, EXAMPLE);
  await goTo(app, 'Worst e best case');
  await expect(app.locator('.bar-legend li')).toHaveCount(3);
  await expect(app.getByText('Leggiamo la prima riga.').locator('..')).toContainText('il piano non regge');
  await expect(app.getByText('Da dove cominciare.').locator('../..')).toContainText('Velocità di crescita');
  const suggested = app.getByRole('button', { name: /^Usa la soglia suggerita/ });
  await expect(suggested).toHaveCount(0); // quella dell'esempio va già bene
  await app.locator('#f-scenarios-stopCash').fill('');
  await suggested.click();
  await expect(app.locator('#f-scenarios-stopCash')).not.toHaveValue('');
  await expect(suggested).toHaveCount(0);
});
