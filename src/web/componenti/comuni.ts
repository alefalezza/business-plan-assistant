/* Pezzi di interfaccia usati in più passi. */
import { html, nothing } from 'lit-html';
import type { Esito } from '../../shared/dominio/regole/index.ts';
import type { Criterio } from '../../shared/dominio/verifiche.ts';
import { euro } from '../../shared/formati.ts';
import type { App } from '../app.ts';
import { AZIONI } from '../consulente/azioni.ts';

export const importo = (x: number) => html`<span class=${x < -0.5 ? 'neg' : ''}>${euro(x)}</span>`;

export const senzaNumeri = html`<p class="lead">
  Compila prezzo e volumi nel piano economico per vedere i risultati.
</p>`;

export const cifre = (voci: readonly { etichetta: string; valore: unknown }[]) =>
  html`<div class="figs">
    ${voci.map((v) => html`<div>${v.etichetta}<strong>${v.valore}</strong></div>`)}
  </div>`;

export const puntiDaRivedere = (esiti: readonly Esito[]) =>
  esiti.map((e) => {
    const critico = e.gravita === 'critico';
    return html`<li>
      <span class="sev ${critico ? 'g' : ''}">${critico ? 'Critico' : 'Da chiarire'}</span><b>${e.titolo}</b
      >${e.consiglio}
    </li>`;
  });

export const criteri = (elenco: readonly Criterio[]) =>
  html`<ul class="criteri">
    ${elenco.map(
      (c) =>
        html`<li class=${c.superato ? 'si' : ''}><b>${c.superato ? 'Sì' : 'No'}</b><span>${c.testo}</span></li>`,
    )}
  </ul>`;

export const pulsantiAzioni = ({ store, conversazione }: App) =>
  AZIONI[store.passo].map(
    (azione) =>
      html`<button class="btn" @click=${() => conversazione.esegui(azione)}>${azione.etichetta}</button>`,
  );

/** Titolo del passo, spiegazione e domande pronte per il consulente. */
export const intestazione = (app: App, titolo: string, spiegazione: unknown) =>
  html`<h2>${titolo}</h2>
    <p class="lead">${spiegazione}</p>
    ${
      app.conversazione.attiva
        ? html`<div class="chips guida" role="group" aria-label="Azioni del consulente IA">
            ${pulsantiAzioni(app)}
          </div>`
        : nothing
    }`;
