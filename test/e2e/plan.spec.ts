import {
  card,
  createPlan,
  EXAMPLE,
  enter,
  expect,
  goTo,
  saved,
  storedNames,
  test,
  toDashboard,
} from './app.ts';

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
  await expect(app.locator('#f-economics-revenueLines-0-price')).toHaveValue('3,5');
  await goTo(app, 'Idea');
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Il pane fresco finisce alle dieci.');
  await expect(app.locator('#f-businessType')).toHaveValue('production');
});

test('conti e punti aperti seguono subito la modifica di un campo', async ({ app }) => {
  await createPlan(app, 'Prova');
  await goTo(app, 'Piano economico');
  await expect(app.locator('#figs')).toBeEmpty();
  const issues = app.locator('nav [aria-current] i');
  const before = await issues.textContent();
  await app.getByLabel('Prezzo senza IVA (€)').fill('10');
  await app.getByLabel('Unità nel primo mese di vendita').fill('100');
  await expect(app.locator('#figs')).toContainText('Base, cassa dopo 36 mesi');
  await expect(issues).not.toHaveText(before ?? '');
  const figures = await app.locator('#figs').textContent();
  await app.getByLabel('Prezzo senza IVA (€)').fill('20');
  await expect(app.locator('#figs')).not.toHaveText(figures ?? '');
});

test('un numero si scrive un tasto alla volta, anche con virgola, segno e zeri finali', async ({ app }) => {
  await createPlan(app, 'Prova');
  await goTo(app, 'Worst e best case');
  const field = app.locator('#f-scenarios-stopCash');
  for (const [typed, shown, kept] of [
    ['1,5', '1,5', '1,5'],
    ['1.5', '1.5', '1,5'],
    ['1.500', '1.500', '1500'],
    ['-3', '-3', '-3'],
    ['10.0', '10.0', '10'],
  ] as const) {
    await field.fill('');
    await field.pressSequentially(typed);
    await expect(field).toHaveValue(shown);
    await goTo(app, 'Decisioni');
    await goTo(app, 'Worst e best case');
    await expect(field).toHaveValue(kept);
  }
});

test('un testo che non è un numero resta visibile, segnalato, e non cancella il valore', async ({ app }) => {
  await createPlan(app, 'Prova');
  await goTo(app, 'Worst e best case');
  const field = app.locator('#f-scenarios-stopCash');
  await field.fill('12');
  await field.pressSequentially('a');
  await field.blur();
  await expect(field).toHaveValue('12a');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(app.getByText('Non è un numero')).toBeVisible();
  await goTo(app, 'Decisioni');
  await goTo(app, 'Worst e best case');
  await expect(field).toHaveValue('12');
  await expect(field).not.toHaveAttribute('aria-invalid');
});

test('eliminando una voce e annullando, ognuna resta aperta o chiusa com’era', async ({ app }) => {
  await createPlan(app, 'Prova');
  await goTo(app, 'Rischi');
  for (const [i, name] of ['Uno', 'Due', 'Tre'].entries()) {
    await app.getByRole('button', { name: 'Aggiungi rischio' }).click();
    await app.locator(`#f-risks-${i}-name`).fill(name);
  }
  const open = () =>
    app
      .locator('.entry')
      .evaluateAll((all) =>
        all.map((x) => `${x.querySelector('b')?.textContent} ${(x as HTMLDetailsElement).open}`),
      );
  await app.locator('.entry summary').filter({ hasText: 'Due' }).click();
  await expect.poll(open).toEqual(['Uno true', 'Due false', 'Tre true']);
  await app.locator('.entry').first().getByRole('button', { name: 'Elimina' }).click();
  await expect.poll(open).toEqual(['Due false', 'Tre true']);
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect.poll(open).toEqual(['Uno true', 'Due false', 'Tre true']);
});

test('cambiare piano non mescola i dati e non perde modifiche', async ({ app }) => {
  await createPlan(app, 'Primo');
  await app.getByLabel(/^Problema/).fill('Problema del primo');
  await toDashboard(app);
  await createPlan(app, 'Secondo'); // subito, prima del salvataggio automatico
  await expect(app.getByLabel(/^Problema/)).toHaveValue('');
  await saved(app);
  await app.reload();
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('Secondo');
  await toDashboard(app);
  await enter(app, 'Primo');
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

test('eliminare un progetto chiede conferma e si può annullare', async ({ app }) => {
  await createPlan(app, 'Da tenere');
  await saved(app);
  await toDashboard(app);
  const project = card(app, 'Da tenere');
  const dialog = app.getByRole('dialog');
  const askDelete = async () => {
    await project.getByRole('button', { name: 'Altre azioni' }).click();
    await project.getByRole('button', { name: 'Elimina', exact: true }).click();
    await expect(dialog).toContainText('Eliminare “Da tenere”?');
  };
  await askDelete();
  await dialog.getByRole('button', { name: 'Annulla' }).click();
  await expect(project).toBeVisible();

  await askDelete();
  await dialog.getByRole('button', { name: 'Elimina' }).click();
  await expect(project).toHaveCount(0);
  await app.goBack(); // il progetto eliminato non si riapre
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('I tuoi progetti');
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(project).toBeVisible();

  await askDelete();
  await dialog.getByRole('button', { name: 'Elimina' }).click();
  await expect.poll(() => storedNames(app)).toEqual([]);
  await app.reload();
  await expect(card(app, EXAMPLE)).toBeVisible();
  await expect(project).toHaveCount(0);
});

test('la dashboard è la pagina iniziale; ricaricando un progetto si resta nel progetto', async ({
  app,
  address,
}) => {
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('I tuoi progetti');
  await enter(app, EXAMPLE);
  await goTo(app, 'Rischi');
  await app.reload();
  await expect(app.getByRole('heading', { level: 1 })).toHaveText(EXAMPLE);
  await expect(app.locator('nav [aria-current]')).toContainText('Rischi');
  await app.goto('about:blank');
  await app.goto(address);
  await expect(app.getByRole('heading', { level: 1 })).toHaveText('I tuoi progetti');
});

test('anche l’esempio si elimina, e si può rimettere', async ({ app }) => {
  const example = card(app, EXAMPLE);
  const removeExample = async () => {
    await example.getByRole('button', { name: 'Altre azioni' }).click();
    await example.getByRole('button', { name: 'Elimina', exact: true }).click();
    await app.getByRole('dialog').getByRole('button', { name: 'Elimina' }).click();
    await expect(example).toHaveCount(0);
  };
  await removeExample();
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(example).toBeVisible();
  await removeExample();
  await app.reload();
  await expect(app.getByRole('button', { name: 'Nuovo progetto' })).toBeVisible();
  await expect(example).toHaveCount(0);
  await app.getByRole('button', { name: 'Rimetti l’esempio' }).click();
  await enter(app, EXAMPLE);
});

test('tutti i passi si aprono, e il grafico si legge con la tastiera', async ({ app }) => {
  await enter(app, EXAMPLE);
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
  await app.locator('#chart svg').blur();
  await expect(app.locator('.tooltip')).toHaveCount(0);
  await app.locator('#chart svg').hover();
  await expect(app.locator('.tooltip')).toContainText(/Mese 1\d/);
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

test('gli importi in testata non si sovrappongono, neppure con il consulente aperto', async ({ app }) => {
  await enter(app, EXAMPLE);
  await app.getByRole('button', { name: 'Consulente IA' }).click();
  // Importi più lunghi di quelli dell'esempio.
  await app.locator('#figs strong').evaluateAll((all) => {
    for (const x of all) x.textContent = '-1.104.145 €';
  });
  for (const width of [1600, 1300, 1000, 900, 700, 390, 320]) {
    await app.setViewportSize({ width, height: 900 });
    const overlaps = await app.locator('#figs strong').evaluateAll((all) => {
      const boxes = all.map((x) => {
        const range = document.createRange();
        range.selectNodeContents(x);
        return range.getBoundingClientRect();
      });
      const band = document.querySelector('.band .wrap')?.getBoundingClientRect().right ?? 0;
      return boxes.some(
        (a, i) =>
          a.right > band ||
          boxes.some(
            (b, j) => j > i && a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top,
          ),
      );
    });
    expect(overlaps, `larghezza ${width}`).toBe(false);
  }
});
