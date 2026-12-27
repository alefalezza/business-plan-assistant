import { card, createPlan, expect, saved, storedNames, test, toDashboard } from './app.ts';

test('creare, modificare ed eliminare un piano non invia nulla in rete', async ({ app }) => {
  const requests: string[] = [];
  app.on('request', (r) => requests.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
  await createPlan(app, 'Riservato');
  await app.getByLabel(/^Problema/).fill('Segreto');
  await saved(app);
  await toDashboard(app);
  await card(app, 'Riservato').getByRole('button', { name: 'Altre azioni' }).click();
  await card(app, 'Riservato').getByRole('button', { name: 'Elimina', exact: true }).click();
  await app.getByRole('dialog').getByRole('button', { name: 'Elimina' }).click();
  await expect.poll(() => storedNames(app)).toEqual([]);
  // Restano solo letture: file dell'app, stato del consulente.
  expect(requests.filter((r) => !r.startsWith('GET ') || /Riservato|Segreto/.test(r))).toEqual([]);
});

test('chi chiude prima del salvataggio riceve una richiesta di conferma', async ({ app }) => {
  await createPlan(app, 'In fretta');
  await saved(app);
  await app.getByLabel(/^Problema/).fill('Appena scritto');
  const asked = app.waitForEvent('dialog');
  await app.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe('beforeunload');
  await dialog.dismiss();
  await saved(app);
});

test('senza archivio l’app funziona e avvisa che nulla viene conservato', async ({ page, address }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('bloccato', 'SecurityError');
    };
  });
  await page.goto(address);
  const status = page.locator('#status');
  await expect(status).toContainText('non permette di conservare');
  await createPlan(page, 'Provvisorio');
  await expect(status).toContainText('non permette di conservare');
  await toDashboard(page);
  await expect(page.getByRole('button', { name: 'Scarica tutti i progetti' })).toBeVisible();
});

test('se lo spazio finisce lo dice, e riprova senza perdere le modifiche', async ({ app }) => {
  await createPlan(app, 'Grande');
  await saved(app);
  await app.evaluate(() => {
    const { put } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('pieno', 'QuotaExceededError');
    };
    Object.assign(window, {
      freeSpace: () => {
        IDBObjectStore.prototype.put = put;
      },
    });
  });
  await app.getByLabel(/^Problema/).fill('Da non perdere');
  await expect(app.locator('#status')).toContainText('Salvataggio non riuscito');
  await expect(app.locator('#status')).toContainText('Scarica una copia');
  await app.evaluate(() => (window as unknown as { freeSpace: () => void }).freeSpace());
  await expect(app.locator('#status')).toContainText('Salvato in questo browser.', { timeout: 8000 });
  await app.reload();
  await expect(app.getByLabel(/^Problema/)).toHaveValue('Da non perdere');
});

for (const granted of [true, false])
  test(`conservazione permanente ${granted ? 'concessa' : 'negata'}: ${granted ? 'nessun avviso' : 'avviso in dashboard'}`, async ({
    page,
    address,
  }) => {
    await page.addInitScript((answer) => {
      let asked = 0;
      navigator.storage.persisted = async () => false;
      navigator.storage.persist = async () => {
        asked++;
        document.documentElement.dataset.asked = String(asked);
        return answer;
      };
    }, granted);
    await page.goto(address);
    await expect(page.locator('#at-risk')).toHaveCount(0); // niente da proteggere
    await expect(page.locator('html')).not.toHaveAttribute('data-asked');
    await createPlan(page, 'Prezioso');
    await saved(page);
    await expect(page.locator('html')).toHaveAttribute('data-asked', '1');
    await toDashboard(page);
    await expect(page.locator('#at-risk')).toHaveCount(granted ? 0 : 1);
  });
