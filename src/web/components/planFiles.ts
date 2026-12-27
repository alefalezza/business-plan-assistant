/* Caricamento dei file di piani: pulsante e scelta per quelli già presenti. */
import { html, nothing } from 'lit-html';
import { formatMoment } from '../../shared/formatting.ts';
import type { App } from '../app.ts';
import { type Duplicate, IMPORT_DIALOG } from '../planImport.ts';

export const loadButton = ({ planImport }: App, label: string) => {
  const load = (e: Event) => {
    const field = e.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (file) void planImport.load(file);
  };
  return html`<span
    ><input type="file" id="imp" class="vh" accept=".json,application/json" @change=${load} /><label
      for="imp"
      class="btn"
      >${label}</label
    ></span
  >`;
};

const comparison = ({ incoming, present }: Duplicate) => {
  const date = (at: number, other: number) =>
    `${at ? formatMoment(at) : 'mai modificato'}${at > other ? ' (più recente)' : ''}`;
  return html`<li>
    <b>${present.idea.name || 'Progetto senza nome'}</b><br />
    Nel file: ${date(incoming.updatedAt, present.updatedAt)}<br />
    In questo browser: ${date(present.updatedAt, incoming.updatedAt)}
    ${
      present.chat.length && !incoming.chat.length
        ? html`<br />Il file non contiene la conversazione con il consulente: sostituendo la perdi.`
        : nothing
    }
  </li>`;
};

export const importDialog = ({ planImport }: App) => {
  const { duplicates } = planImport;
  const title = duplicates.length === 1 ? 'Questo progetto c’è già' : 'Questi progetti ci sono già';
  return html`<dialog id=${IMPORT_DIALOG} aria-labelledby="import-plan-title" @close=${planImport.closed}>
    <h2 id="import-plan-title">${title}</h2>
    <ul class="duplicates">${duplicates.map(comparison)}</ul>
    <div class="foot">
      <button class="btn" autofocus @click=${planImport.cancel}>Annulla</button>
      <button class="btn" @click=${() => planImport.choose('keepBoth')}>Tieni entrambi</button>
      <button class="btn danger" @click=${() => planImport.choose('replace')}>Sostituisci</button>
    </div>
  </dialog>`;
};
