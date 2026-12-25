import { html } from 'lit-html';
import type { App } from '../app.ts';
import { stepHeader } from '../components/common.ts';
import { accountsToCsv, download, importPlan } from '../importExport.ts';
import { planDocument } from './planDocument.ts';

const copyText = async ({ toasts }: App) => {
  // biome-ignore lint/performance/useDomNodeTextContent: innerText conserva gli a capo del documento
  const text = document.getElementById('report')?.innerText ?? '';
  try {
    await navigator.clipboard.writeText(text);
    toasts.show('Testo copiato.');
  } catch {
    toasts.show('Il browser non permette la copia: seleziona il testo a mano.');
  }
};

const loadCopy = async ({ store, toasts }: App, e: Event) => {
  const field = e.target as HTMLInputElement;
  const file = field.files?.[0];
  if (!file) return;
  try {
    store.add(importPlan(await file.text()));
    toasts.show('Piano caricato.');
  } catch {
    toasts.show('Questo file non è una copia di un piano.');
  }
  field.value = '';
};

export const summaryView = (app: App) => {
  const { store } = app;
  const { plan } = store;
  return html`${stepHeader(app, 'Il piano in una pagina', 'Si aggiorna da solo con quello che scrivi nei passi precedenti.')}
    <div class="chips" style="margin-bottom:28px">
      <button class="btn pri" @click=${() => print()}>Stampa o salva in PDF</button>
      <button class="btn" @click=${() => download(plan, 'csv', 'text/csv', accountsToCsv(store.results))}>
        Scarica i conti mensili
      </button>
      <button
        class="btn"
        @click=${() => download(plan, 'json', 'application/json', JSON.stringify(plan, null, 2))}
      >
        Scarica una copia del piano
      </button>
      <button class="btn" @click=${() => copyText(app)}>Copia il testo</button>
      <span
        ><input
          type="file"
          id="imp"
          class="vh"
          accept=".json,application/json"
          @change=${(e: Event) => loadCopy(app, e)}
        /><label for="imp" class="btn">Carica una copia</label></span
      >
    </div>
    <div class="document">${planDocument(store)}</div>`;
};
