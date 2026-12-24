import { html } from 'lit-html';
import type { App } from '../app.ts';
import { intestazione } from '../componenti/comuni.ts';
import { contiInCsv, importaPiano, scarica } from '../esportazione.ts';
import { documento } from './documento.ts';

const copiaTesto = async ({ avvisi }: App) => {
  // biome-ignore lint/performance/useDomNodeTextContent: innerText conserva gli a capo del documento
  const testo = document.getElementById('report')?.innerText ?? '';
  try {
    await navigator.clipboard.writeText(testo);
    avvisi.mostra('Testo copiato.');
  } catch {
    avvisi.mostra('Il browser non permette la copia: seleziona il testo a mano.');
  }
};

const caricaCopia = async ({ store, avvisi }: App, e: Event) => {
  const campo = e.target as HTMLInputElement;
  const file = campo.files?.[0];
  if (!file) return;
  try {
    store.aggiungi(importaPiano(await file.text()));
    avvisi.mostra('Piano caricato.');
  } catch {
    avvisi.mostra('Questo file non è una copia di un piano.');
  }
  campo.value = '';
};

export const vistaRiepilogo = (app: App) => {
  const { store } = app;
  const { piano } = store;
  return html`${intestazione(app, 'Il piano in una pagina', 'Si aggiorna da solo con quello che scrivi nei passi precedenti.')}
    <div class="chips" style="margin-bottom:28px">
      <button class="btn pri" @click=${() => print()}>Stampa o salva in PDF</button>
      <button class="btn" @click=${() => scarica(piano, 'csv', 'text/csv', contiInCsv(store.risultati))}>
        Scarica i conti mensili
      </button>
      <button
        class="btn"
        @click=${() => scarica(piano, 'json', 'application/json', JSON.stringify(piano, null, 2))}
      >
        Scarica una copia del piano
      </button>
      <button class="btn" @click=${() => copiaTesto(app)}>Copia il testo</button>
      <span
        ><input
          type="file"
          id="imp"
          class="vh"
          accept=".json,application/json"
          @change=${(e: Event) => caricaCopia(app, e)}
        /><label for="imp" class="btn">Carica una copia</label></span
      >
    </div>
    <div class="documento">${documento(store)}</div>`;
};
