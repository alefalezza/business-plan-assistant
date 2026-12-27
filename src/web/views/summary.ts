import { html } from 'lit-html';
import type { App } from '../app.ts';
import { stepHeader } from '../components/common.ts';
import { loadButton } from '../components/planFiles.ts';
import { accountsToCsv, download, downloadPlans } from '../importExport.ts';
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

/** Il file contiene anche la conversazione, salvo richiesta diversa. */
const downloadCopy = (app: App) => {
  const { plan } = app.store;
  const chat = (document.getElementById('with-chat') as HTMLInputElement).checked;
  downloadPlans(app, plan.idea.name, [plan], chat);
};

export const summaryView = (app: App) => {
  const { store } = app;
  const { plan } = store;
  return html`${stepHeader(app, 'Il piano in una pagina', 'Si aggiorna da solo con quello che scrivi nei passi precedenti.')}
    <div class="chips" style="margin-bottom:28px">
      <button class="btn pri" @click=${() => print()}>Stampa o salva in PDF</button>
      <button
        class="btn"
        @click=${() => download(plan.idea.name, 'csv', 'text/csv', accountsToCsv(store.results))}
      >
        Scarica i conti mensili
      </button>
      <button class="btn" @click=${() => downloadCopy(app)}>Scarica una copia del piano</button>
      <button class="btn" @click=${() => copyText(app)}>Copia il testo</button>
      ${loadButton(app, 'Carica una copia')}
      <label class="check" for="with-chat"
        ><input type="checkbox" id="with-chat" checked />Nella copia includi la conversazione con il
        consulente</label
      >
      <p class="note">La copia non è cifrata: chi ha il file può leggere il piano.</p>
    </div>
    <div class="document">${planDocument(store)}</div>`;
};
