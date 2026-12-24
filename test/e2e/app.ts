/* Ogni test ha il suo server, con un archivio vuoto, e fallisce se la pagina scrive un errore in console. */
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as base, expect, type Page } from '@playwright/test';
import { creaApp } from '../../src/server/app.ts';
import { creaArchivio } from '../../src/server/archivio.ts';

export { expect };

export const test = base.extend<{ indirizzo: string; app: Page }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright richiede un oggetto destrutturato
  indirizzo: async ({}, usa) => {
    const cartella = mkdtempSync(join(tmpdir(), 'bpa-e2e-'));
    const archivio = creaArchivio(cartella);
    const server = creaApp({
      archivio,
      modello: 'finto',
      cartellaWeb: fileURLToPath(new URL('../../dist/', import.meta.url)),
      hostAmmessi: ['127.0.0.1'],
      consulente: async (_richiesta, invia) => {
        invia({ tipo: 'testo', dato: 'Ecco due proposte.' });
        invia({
          tipo: 'proposte',
          dato: [
            {
              azione: 'aggiungi',
              sezione: 'risk',
              riferimento: '',
              perche: 'Capita spesso.',
              campi: [
                { campo: 'n', valore: 'Il fornitore chiude' },
                { campo: 'i', valore: '4' },
              ],
            },
            {
              azione: 'modifica',
              sezione: 'campo',
              riferimento: 'eco.cap',
              perche: '',
              campi: [{ campo: 'valore', valore: '12500' }],
            },
          ],
        });
      },
    });
    await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
    await usa(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    server.closeAllConnections();
    await new Promise((ok) => server.close(ok));
    archivio.chiudi();
    rmSync(cartella, { recursive: true });
  },
  app: async ({ page, indirizzo }, usa) => {
    const errori: string[] = [];
    page.on('pageerror', (e) => errori.push(e.message));
    page.on('console', (m) => {
      // Un 409 è la risposta prevista quando due schede salvano lo stesso piano.
      if (m.type() === 'error' && !m.text().includes('409')) errori.push(m.text());
    });
    await page.goto(indirizzo);
    await usa(page);
    expect(errori).toEqual([]);
  },
});

export const creaPiano = async (page: Page, nome: string) => {
  await page.getByRole('button', { name: 'Nuovo piano' }).click();
  await page.getByRole('dialog').getByLabel('Nome del progetto').fill(nome);
  await page.getByRole('button', { name: 'Crea il piano' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(nome);
};
export const vaiA = (page: Page, passo: string) =>
  page.getByRole('navigation').getByRole('link', { name: passo }).click();
export const salvato = (page: Page) =>
  expect(page.locator('#status')).toContainText('Salvato su questo computer.');
