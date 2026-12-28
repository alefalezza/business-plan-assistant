import { readFileSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Page } from '@playwright/test';
import { endChunk, localStream, textChunk, usageChunk } from '../support/local.ts';
import {
  createPlan,
  downloadWith,
  EXAMPLE,
  enter,
  expect,
  fakeClaude,
  goTo,
  KEY,
  saved,
  test,
  toDashboard,
  withClaude,
} from './app.ts';

const openAdvisor = async (page: Page) => {
  await enter(page, EXAMPLE);
  await page.getByRole('button', { name: 'Consulente IA' }).click();
  return page.locator('#advisor');
};
const setUpClaude = async (page: Page, remember = false) => {
  await page.getByLabel('Claude, con la tua chiave').check();
  await page.getByLabel('Chiave API').fill(KEY);
  if (remember) await page.getByLabel('Ricorda la chiave').check();
  await page.getByRole('button', { name: 'Verifica e attiva' }).click();
  await expect(page.getByLabel('Scrivi al consulente')).toBeVisible();
};
const question = async (page: Page, text: string) => {
  await page.getByLabel('Scrivi al consulente').fill(text);
  await page.getByRole('button', { name: 'Invia', exact: true }).click();
};
/** Programma locale finto. */
const fakeLocal = async (page: Page) => {
  const bodies: string[] = [];
  await page.route('http://localhost:11434/**', async (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (route.request().url().endsWith('/models')) {
      await route.fulfill({ headers, json: { data: [{ id: 'piccolo' }, { id: 'grande' }] } });
      return;
    }
    bodies.push(route.request().postData() ?? '');
    const body = localStream([textChunk('Risposta locale.'), endChunk(), usageChunk(100)]);
    await route.fulfill({ headers, contentType: 'text/event-stream', body });
  });
  return bodies;
};
/** Programma locale finto che scrive la risposta un pezzo alla volta, quando lo decide il test. */
const slowLocal = async () => {
  const asked = Promise.withResolvers<ServerResponse>();
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  const server = createServer((request, response) => {
    response.writeHead(200, { ...cors, 'content-type': 'text/event-stream' });
    if (request.method === 'OPTIONS') response.end();
    else asked.resolve(response);
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  return {
    address: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    write: async (text: string) =>
      void (await asked.promise).write(`data: ${JSON.stringify(textChunk(text))}\n\n`),
    end: async () => void (await asked.promise).end(localStream([endChunk(), usageChunk(9000)])),
    stop: () => new Promise((closed) => server.close(closed)),
  };
};

test('le proposte entrano nel piano solo dopo un sì, e si possono annullare', async ({ app }) => {
  await withClaude(app);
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
  await withClaude(app);
  await openAdvisor(app);
  const field = app.getByLabel('Scrivi al consulente');
  await expect(field).toBeFocused();
  await field.fill('Cosa ne pensi?');
  await field.press('Enter');
  await expect(field).toHaveValue('');
  await expect(app.locator('.from-user')).toHaveText('Cosa ne pensi?');
  await expect(app.locator('.from-advisor .text')).toHaveText('Ecco due proposte.');
});

test('alla prima apertura il consulente è spento e spiega le scelte', async ({ app }) => {
  const requests = await fakeClaude(app);
  const panel = await openAdvisor(app);
  await expect(panel.getByLabel('Spento')).toBeChecked();
  await expect(panel).toContainText('Il piano va ad Anthropic a ogni domanda. Si paga a consumo.');
  await expect(panel).toContainText('i dati non escono dal computer');
  await expect(app.getByLabel('Scrivi al consulente')).toHaveCount(0);
  await goTo(app, 'Rischi'); // il resto dell'app funziona
  await expect(app.locator('main .entry').first()).toBeVisible();
  expect(requests).toEqual([]);
});

test('la domanda parte solo dopo il consenso, chiesto una volta per destinatario', async ({ app }) => {
  const requests = await fakeClaude(app);
  const localBodies = await fakeLocal(app);
  const panel = await openAdvisor(app);
  await setUpClaude(app);
  await expect(panel.locator('#advisor-model')).toContainText('claude-opus-5-6');
  await expect(panel.locator('#advisor-model')).toContainText('vanno ad Anthropic');
  // La verifica della chiave non contiene dati del piano.
  expect(requests.map((r) => [r.path, r.body])).toEqual([['/v1/models/claude-opus-5-6', '']]);

  await question(app, 'Prima domanda');
  const consent = panel.locator('#consent');
  await expect(consent).toContainText('Piano, risultati e conversazione vanno ad Anthropic');
  await consent.getByRole('button', { name: 'Non inviare' }).click();
  await expect(app.getByLabel('Scrivi al consulente')).toHaveValue('Prima domanda');
  expect(requests).toHaveLength(1);

  await question(app, 'Prima domanda');
  await consent.getByRole('button', { name: 'Invia', exact: true }).click();
  await expect(panel.locator('.from-advisor .text')).toHaveText('Ecco due proposte.');
  await question(app, 'Seconda domanda');
  await expect(panel.locator('.from-advisor .text')).toHaveCount(2);
  await expect(consent).toHaveCount(0);

  await panel.getByRole('button', { name: 'Impostazioni' }).click();
  await panel.getByLabel('Un programma su questo computer').check();
  await panel.getByRole('button', { name: 'Cerca i modelli' }).click();
  await panel.locator('#local-model').selectOption('grande');
  await panel.getByRole('button', { name: 'Attiva' }).click();
  await question(app, 'Terza domanda');
  await expect(consent).toContainText('programma su questo computer');
  expect(localBodies).toEqual([]);
  await consent.getByRole('button', { name: 'Invia', exact: true }).click();
  await expect(panel.locator('.from-advisor .text').last()).toHaveText('Risposta locale.');
  expect(JSON.parse(localBodies[0] ?? '').model).toBe('grande');
});

test('con un programma locale niente ricerca web, e avviso se il testo è stato tagliato', async ({ app }) => {
  await fakeLocal(app);
  const panel = await openAdvisor(app);
  await panel.getByLabel('Un programma su questo computer').check();
  await panel.getByRole('button', { name: 'Cerca i modelli' }).click();
  await panel.getByRole('button', { name: 'Attiva' }).click();
  await expect(panel.locator('#advisor-model')).toContainText('Se il modello scelto è remoto');
  await expect(panel.getByLabel('Cerca anche sul web')).toBeDisabled();
  await goTo(app, 'Clienti e mercato');
  await expect(panel.getByText('senza ricerca web: fonti da controllare a mano').first()).toBeVisible();
  await question(app, 'Ciao');
  await panel.locator('#consent').getByRole('button', { name: 'Invia', exact: true }).click();
  await expect(panel.getByRole('note')).toContainText('potrebbe non aver letto tutto');
});

test('la conversazione segue la risposta, ma non se si sta rileggendo più su', async ({ app }) => {
  const program = await slowLocal();
  await app.evaluate((localAddress) => {
    const settings = {
      kind: 'local',
      localAddress,
      localModel: 'lento',
      consents: [`local ${localAddress}`],
    };
    localStorage.setItem('bpa-advisor', JSON.stringify(settings));
  }, program.address);
  await app.reload();
  const panel = await openAdvisor(app);
  await question(app, 'Ciao');
  const conversation = panel.locator('#conversation');
  const toBottom = () =>
    conversation.evaluate((el) => Math.round(el.scrollHeight - el.scrollTop - el.clientHeight));

  await program.write('Riga.\n'.repeat(100));
  await expect(conversation).toContainText('Riga.');
  await expect.poll(toBottom).toBeLessThan(2);
  await conversation.evaluate((el) => {
    el.scrollTop = 200;
  });
  await program.write(`${'Altra riga.\n'.repeat(50)}Fine.`);
  await expect(conversation).toContainText('Fine.');
  expect(await conversation.evaluate((el) => el.scrollTop)).toBe(200);
  await program.end();
  await expect(panel.getByRole('button', { name: 'Invia', exact: true })).toBeVisible();
  expect(await conversation.evaluate((el) => el.scrollTop)).toBe(200);
  await program.stop();
});

test('la chiave dura quanto la scheda, salvo richiesta di ricordarla, e si cancella', async ({
  app,
  address,
}) => {
  await fakeClaude(app);
  const inNewTab = async () => {
    const page = await app.context().newPage();
    await page.goto(address);
    await openAdvisor(page);
    return page;
  };
  await openAdvisor(app);
  await setUpClaude(app);
  await app.reload();
  await app.getByRole('button', { name: 'Consulente IA' }).click();
  await expect(app.getByLabel('Scrivi al consulente')).toBeVisible();
  const second = await inNewTab();
  await expect(second.getByLabel('Chiave API')).toHaveValue('');
  await expect(second.getByLabel('Scrivi al consulente')).toHaveCount(0);

  await setUpClaude(second, true);
  const third = await inNewTab();
  await expect(third.getByLabel('Scrivi al consulente')).toBeVisible();
  await third.getByRole('button', { name: 'Impostazioni' }).click();
  await third.getByRole('button', { name: 'Cancella la chiave' }).click();
  await expect(third.getByLabel('Scrivi al consulente')).toHaveCount(0);
  const stored = await third.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
  expect(stored).not.toContain(KEY);
});

test('la chiave non finisce nei file scaricati e va solo ad Anthropic', async ({ app, address }) => {
  const leaks: string[] = [];
  app.on('request', async (r) => {
    if (r.url().startsWith(address) && JSON.stringify([r.url(), await r.allHeaders()]).includes(KEY))
      leaks.push(r.url());
  });
  const requests = await withClaude(app);
  await createPlan(app, 'Con chiave');
  await app.getByRole('button', { name: 'Consulente IA' }).click();
  await question(app, 'Ciao');
  await expect(app.locator('.from-advisor .text')).toHaveText('Ecco due proposte.');
  await saved(app);
  await toDashboard(app);
  const file = readFileSync(await downloadWith(app, 'Scarica tutti i progetti'), 'utf8');
  expect(file).toContain('Ecco due proposte.');
  expect(file).not.toContain(KEY);
  expect(requests.every((r) => r.key === `Bearer ${KEY}` && !r.body.includes(KEY))).toBe(true);
  expect(leaks).toEqual([]);
});
