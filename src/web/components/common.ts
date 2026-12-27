/* Pezzi di interfaccia usati in più passi. */
import { html, nothing } from 'lit-html';
import type { Criterion } from '../../shared/domain/gates.ts';
import type { RuleOutcome } from '../../shared/domain/rules/index.ts';
import { euro } from '../../shared/formatting.ts';
import { ACTIONS } from '../advisor/actions.ts';
import type { App } from '../app.ts';

export const amount = (x: number) => html`<span class=${x < -0.5 ? 'neg' : ''}>${euro(x)}</span>`;

export const noNumbers = html`<p class="lead">
  Compila prezzo e volumi nel piano economico per vedere i risultati.
</p>`;

export const figures = (items: readonly { label: string; value: unknown }[]) =>
  html`<div class="figs">
    ${items.map((v) => html`<div>${v.label}<strong>${v.value}</strong></div>`)}
  </div>`;

export const issueList = (outcomes: readonly RuleOutcome[]) =>
  outcomes.map((e) => {
    const critical = e.severity === 'critical';
    return html`<li>
      <span class="sev ${critical ? 'g' : ''}">${critical ? 'Critico' : 'Da chiarire'}</span><b>${e.title}</b
      >${e.advice}
    </li>`;
  });

export const criteria = (list: readonly Criterion[]) =>
  html`<ul class="criteria">
    ${list.map(
      (c) =>
        html`<li class=${c.passed ? 'yes' : ''}><b>${c.passed ? 'Sì' : 'No'}</b><span>${c.text}</span></li>`,
    )}
  </ul>`;

export const actionButtons = ({ store, conversation, advisorSettings }: App) =>
  ACTIONS[store.step].map((action) => {
    const limited = action.web && !advisorSettings.provider?.canSearchWeb;
    return html`<button class="btn" @click=${() => conversation.run(action)}>
      ${action.label}${limited ? ' (senza ricerca web: fonti da controllare a mano)' : ''}
    </button>`;
  });

/** Titolo del passo, spiegazione e domande pronte per il consulente. */
export const stepHeader = (app: App, title: string, explanation: unknown) =>
  html`<h2>${title}</h2>
    <p class="lead">${explanation}</p>
    ${
      app.conversation.active
        ? html`<div class="chips guided" role="group" aria-label="Azioni del consulente IA">
            ${actionButtons(app)}
          </div>`
        : nothing
    }`;

/** Il browser non concede un archivio. */
export const NOT_KEPT =
  'Questo browser non permette di conservare i dati: scarica una copia prima di chiudere, o perdi ciò che hai scritto.';
export const SAVE_FAILED =
  'Salvataggio non riuscito: forse lo spazio del browser è finito. Scarica una copia per sicurezza, intanto riprovo.';
