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
  const price = app.getByLabel('Prezzo senza IVA (€)', { exact: true });
  await price.pressSequentially('3.50');
  await expect(price).toHaveValue('3.50'); // ridisegnare non tocca un numero a metà
  await app.getByLabel('Unità nel primo mese di vendita', { exact: true }).fill('1000');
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
  await app.getByLabel('Prezzo senza IVA (€)', { exact: true }).fill('10');
  await app.getByLabel('Unità nel primo mese di vendita', { exact: true }).fill('100');
  await expect(app.locator('#figs')).toContainText('Base, cassa dopo 36 mesi');
  await expect(issues).not.toHaveText(before ?? '');
  const figures = await app.locator('#figs').textContent();
  await app.getByLabel('Prezzo senza IVA (€)', { exact: true }).fill('20');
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
    await expect(app.locator('nav .current')).toHaveCount(1); // la freccia è solo sul passo aperto
    await expect(app.locator('nav [aria-current] .current')).toBeVisible();
  }
  await app.locator('#chart svg').focus();
  await app.keyboard.press('ArrowRight');
  await expect(app.locator('.tooltip')).toContainText('Mese 1');
  await expect(app.locator('.tooltip')).toContainText('Ti fermi sotto 17.000');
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

test('le icone info spiegano i campi della prova con mouse e tastiera', async ({ app }) => {
  await enter(app, EXAMPLE);
  await goTo(app, 'Clienti e mercato');
  const icons = app.getByRole('button', { name: /^Spiegazione: / });
  await expect(icons).toHaveCount(8);
  // L'icona non entra nel nome del campo.
  await expect(app.getByRole('textbox', { name: 'Costo della prova (€)', exact: true })).toHaveValue('250');

  const icon = app.getByRole('button', { name: 'Spiegazione: Risultato per fermarsi' });
  const tip = app.locator('#f-market-stopThreshold-info');
  await expect(tip).toBeHidden();
  await icon.hover();
  await expect(tip).toBeVisible();
  await tip.hover(); // si può raggiungere il testo senza che si chiuda
  await expect(tip).toBeVisible();
  await app.mouse.move(0, 0);
  await expect(tip).toBeHidden();

  await app.locator('#f-market-proceedThreshold').focus();
  await app.keyboard.press('Tab'); // icona di «proseguire»
  await app.keyboard.press('Tab'); // campo «fermarsi»
  await app.keyboard.press('Tab');
  await expect(icon).toBeFocused();
  await expect(tip).toBeVisible();
  await app.keyboard.press('Escape');
  await expect(tip).toBeHidden();

  await app.setViewportSize({ width: 320, height: 700 });
  for (const one of await icons.all()) {
    // Misurato appena si apre: il riquadro non deve comparire altrove e poi spostarsi.
    const box = await one.evaluate((button) => {
      button.scrollIntoView({ block: 'center' });
      (button as HTMLElement).click();
      const { x, y, width } = (button.nextElementSibling as Element).getBoundingClientRect();
      return { x, y, width };
    });
    expect(box.width).toBeGreaterThan(0);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(box.y).toBeGreaterThanOrEqual(0);
    const settled = await app.locator('.info-tip:popover-open').boundingBox();
    expect(settled?.x).toBeCloseTo(box.x, 0);
    expect(settled?.y).toBeCloseTo(box.y, 0);
    await app.keyboard.press('Escape');
  }
});

test.describe('con il tocco', () => {
  test.use({ hasTouch: true });
  test('un tocco apre la spiegazione e uno fuori la chiude', async ({ app }) => {
    await enter(app, EXAMPLE);
    await goTo(app, 'Clienti e mercato');
    const tip = app.locator('#f-market-testUnlocks-info');
    await app.getByRole('button', { name: 'Spiegazione: Spesa che sblocca' }).tap();
    await expect(tip).toBeVisible();
    await app.getByRole('heading', { name: 'Prove raccolte' }).tap();
    await expect(tip).toBeHidden();
  });
});

test('gli asset si aggiungono e si modificano in una finestra; l’elenco è testo', async ({ app }) => {
  await createPlan(app, 'Prova');
  await goTo(app, 'Asset');
  const dialog = app.getByRole('dialog');
  const name = dialog.getByLabel('Asset', { exact: true });
  const rows = app.locator('.assets li');

  // Dal riquadro la categoria è già scelta.
  await app.getByRole('button', { name: 'Aggiungi asset in Capitale' }).click();
  await expect(name).toBeFocused();
  await expect(dialog.getByLabel('Categoria')).toHaveValue('capital');
  await name.fill('   ');
  await dialog.getByRole('button', { name: 'Salva' }).click();
  await expect(dialog).toBeVisible(); // senza un nome non si salva
  await name.fill('Risparmi');
  await dialog.getByLabel('Come lo usi, o come lo ottieni').fill('Coprono i primi sei mesi');
  await dialog.getByRole('button', { name: 'Salva' }).click();
  await expect(dialog).toBeHidden();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Capitale · Disponibile · Importante');
  await expect(rows).toContainText('Coprono i primi sei mesi');
  await expect(app.locator('main input, main textarea')).toHaveCount(0);

  // Annullare non cambia nulla, né aggiungendo né modificando.
  await app.getByRole('button', { name: 'Aggiungi asset', exact: true }).click();
  await name.fill('Da scartare');
  await dialog.getByRole('button', { name: 'Annulla' }).click();
  await app.getByRole('button', { name: 'Modifica Risparmi' }).click();
  await name.fill('Da scartare');
  await app.keyboard.press('Escape');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Risparmi');

  await app.getByRole('button', { name: 'Modifica Risparmi' }).click();
  await expect(name).toHaveValue('Risparmi');
  await name.fill('Risparmi di famiglia');
  await dialog.getByLabel('Stato').selectOption('needed');
  await name.press('Enter');
  await expect(rows).toContainText('Da ottenere');
  await expect(app.locator('.cover')).toContainText('Risparmi di famiglia (da ottenere)');
  await saved(app);
  await app.reload();
  await expect(rows).toContainText('Risparmi di famiglia');

  await app.getByRole('button', { name: 'Modifica Risparmi di famiglia' }).click();
  await dialog.getByRole('button', { name: 'Elimina' }).click();
  await expect(rows).toHaveCount(0);
  await app.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
  await expect(rows).toContainText('Risparmi di famiglia');
});

for (const native of [true, false])
  test(`le aree di testo crescono e calano con il testo, ${native ? 'con' : 'senza'} field-sizing`, async ({
    app,
  }) => {
    if (!native) {
      // Come un browser che non conosce la proprietà.
      await app.addInitScript(() => {
        CSS.supports = () => false;
        document.addEventListener('DOMContentLoaded', () => {
          const style = new CSSStyleSheet();
          style.replaceSync('textarea { field-sizing: fixed !important; }');
          document.adoptedStyleSheets = [style];
        });
      });
      await app.reload();
    }
    await createPlan(app, 'Prova');
    const area = app.getByLabel(/^Problema/);
    const height = () => area.evaluate((x) => (x as HTMLElement).offsetHeight);
    const overflow = () => area.evaluate((x) => x.scrollHeight - x.clientHeight);
    await area.fill('Una riga');
    const short = await height();
    await area.fill('Una riga\n'.repeat(12));
    await expect.poll(height).toBeGreaterThan(short + 200);
    expect(await overflow()).toBeLessThanOrEqual(1);
    await area.fill('Una riga');
    await expect.poll(height).toBe(short);
    // Più stretta: lo stesso testo occupa più righe e resta tutto visibile.
    await area.fill('parola '.repeat(60));
    const wide = await height();
    await app.setViewportSize({ width: 390, height: 800 });
    await expect.poll(height).toBeGreaterThan(wide);
    await expect.poll(overflow).toBeLessThanOrEqual(1);
  });

test('su uno schermo largo il progetto occupa tutta la larghezza, senza scorrere di lato', async ({
  app,
}) => {
  await enter(app, EXAMPLE);
  for (const width of [2560, 1920, 1500, 1280, 1000, 390]) {
    await app.setViewportSize({ width, height: 900 });
    for (const step of ['Clienti e mercato', 'Worst e best case']) {
      await goTo(app, step);
      const { page, layout } = await app.evaluate(() => ({
        page: document.documentElement.scrollWidth,
        layout: document.querySelector('.lay')?.getBoundingClientRect().width,
      }));
      expect(page, `${step}, ${width}`).toBeLessThanOrEqual(width);
      expect(layout, `${step}, ${width}`).toBeGreaterThan(width - 20);
    }
  }
});

test('le aree degli asset restano una matrice tre per due', async ({ app }) => {
  await enter(app, EXAMPLE);
  await goTo(app, 'Asset');
  const columns = () =>
    app.locator('.cover').evaluate((x) => getComputedStyle(x).gridTemplateColumns.split(' ').length);
  for (const width of [2560, 1920, 1300, 900, 700]) {
    await app.setViewportSize({ width, height: 900 });
    expect(await columns(), `larghezza ${width}`).toBe(3);
  }
  await app.setViewportSize({ width: 390, height: 800 });
  expect(await columns()).toBe(2);
});

test('la matrice dei rischi occupa tutta la larghezza disponibile', async ({ app }) => {
  await enter(app, EXAMPLE);
  await goTo(app, 'Rischi');
  for (const width of [1920, 1300, 390]) {
    await app.setViewportSize({ width, height: 900 });
    const [matrix, main] = await Promise.all([
      app.locator('.mx').boundingBox(),
      app.locator('#main').boundingBox(),
    ]);
    expect(matrix?.width, `larghezza ${width}`).toBeCloseTo(main?.width ?? 0, 0);
  }
});

test('nella matrice nome e dettagli di un rischio compaiono in un riquadro', async ({ app }) => {
  await enter(app, EXAMPLE);
  await goTo(app, 'Rischi');
  const dot = app.getByRole('button', { name: 'Rischio 1: Molte disdette dopo i primi due mesi' });
  const tip = app.locator('.info-tip:popover-open');
  await dot.hover();
  await expect(tip).toContainText('Molte disdette dopo i primi due mesi');
  await expect(tip).toContainText('Mercato · peso 15 su 25');
  await expect(tip).toContainText('Come lo riduci: Pausa libera e scelta del contenuto');
  await expect(tip).toContainText('Segnale d’allarme: Più di 3 disdette su 30 in un mese');
  await app.mouse.move(0, 0);
  await expect(tip).toHaveCount(0);
  await app.getByRole('button', { name: /^Rischio 2:/ }).hover();
  await expect(tip).toContainText('Come lo riduci: da scrivere');
  await app.mouse.move(0, 0);
  await app.keyboard.press('Tab'); // la tastiera apre il riquadro come il mouse
  await dot.focus();
  await expect(tip).toContainText('Molte disdette');
});

test('il riepilogo presenta l’idea, poi l’essenziale, e si chiude con verifiche, rischio e guadagno', async ({
  app,
}) => {
  await enter(app, EXAMPLE);
  await goTo(app, 'Riepilogo');
  const overview = app.getByRole('region', { name: 'Conclusioni' });
  await expect(app.locator('#report > :last-child')).toHaveClass('overview'); // dopo aver presentato il piano
  await expect(overview.locator('.gates li')).toHaveCount(3);
  await expect(overview.locator('.gates li').first()).toContainText('Superata');
  await expect(overview.locator('.gates li').nth(1)).toContainText('Non ancora superata');
  await expect(overview).toContainText('rischi più di quanto guadagni');
  const row = (name: string) => overview.locator('.risk-return tbody tr').filter({ hasText: name });
  await expect(row('Worst')).toContainText('oltre il limite');
  await expect(row('Base')).toContainText('entro il limite');
  const report = app.locator('#report');
  expect((await report.locator('h3').allTextContents()).slice(0, 3)).toEqual([
    'Idea',
    'In breve',
    'Obiettivi e limiti',
  ]);
  await expect(report).toContainText('Superate 1 su 3. Da completare: I conti reggono? Regge alle critiche?');
  await expect(report).toContainText('fino a 51.190 € a rischio e 31.629 € di utile in tre anni');
  await expect(report.locator('.chart')).toContainText(/[Mm]ese 11/);
  await expect(report).toContainText('Quanto margine hai sugli imprevisti');
  // I numeri della matrice sono quelli dell'elenco che segue.
  await expect(
    app.getByRole('button', { name: 'Rischio 1: Molte disdette dopo i primi due mesi' }),
  ).toBeVisible();
  await expect(
    app.getByRole('button', { name: 'Ipotesi 1: Le famiglie restano abbonate almeno sei mesi' }),
  ).toBeVisible();
  for (const width of [1920, 390]) {
    await app.setViewportSize({ width, height: 900 });
    expect(await app.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('un piano vuoto ha comunque un riepilogo, senza grafici', async ({ app }) => {
  await createPlan(app, 'Vuoto');
  await goTo(app, 'Riepilogo');
  await expect(app.getByRole('region', { name: 'Conclusioni' })).toContainText('Compila prezzo e volumi');
  await expect(app.locator('.document .chart, .document .mx')).toHaveCount(0);
});
