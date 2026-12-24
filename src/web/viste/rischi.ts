import { html } from 'lit-html';
import { PRIORITA_ALTA, PRIORITA_MEDIA } from '../../shared/dominio/soglie.ts';
import { type Piano, priorita } from '../../shared/schema/piano.ts';
import type { App } from '../app.ts';
import { intestazione } from '../componenti/comuni.ts';
import { elenco } from '../componenti/elenco.ts';
import { suggerimenti } from '../componenti/suggerimenti.ts';

const LIVELLI = [1, 2, 3, 4, 5];
const colore = (peso: number) => (peso >= PRIORITA_ALTA ? 'h' : peso >= PRIORITA_MEDIA ? 'm' : '');

const matrice = ({ risk }: Piano) => {
  const numerati = risk.map((rischio, i) => ({ rischio, posizione: i + 1 }));
  const casella = (impatto: number, probabilita: number) =>
    html`<div class=${colore(impatto * probabilita)}>
      ${numerati
        .filter(({ rischio: r }) => Number(r.i) === impatto && Number(r.p) === probabilita && r.n.trim())
        .map(({ rischio, posizione }) => html`<b title=${rischio.n}>${posizione}</b>`)}
    </div>`;
  const asse = (testo: unknown) => html`<div class="ax">${testo}</div>`;
  return html`<p class="note" style="margin:0 0 6px">
      In verticale l’impatto, in orizzontale la probabilità. I numeri seguono l’ordine dell’elenco.
    </p>
    <div class="mx">
      ${LIVELLI.toReversed().map((i) => html`${asse(i)}${LIVELLI.map((p) => casella(i, p))}`)}
      ${asse('')}${LIVELLI.map(asse)}
    </div>
    <ol style="padding-left:22px;font-size:15px">
      ${risk.map((x) => html`<li>${x.n || 'Senza nome'}: ${priorita(x)} su 25</li>`)}
    </ol>`;
};

export const vistaRischi = (app: App) =>
  html`${intestazione(app, 'Cosa può andare storto?', 'I rischi in alto a destra pesano di più e vogliono una contromisura e un segnale d’allarme.')}
    ${matrice(app.store.piano)}
    <div style="height:24px"></div>
    ${elenco(app, 'risk')} ${suggerimenti(app, 'risk')}`;
