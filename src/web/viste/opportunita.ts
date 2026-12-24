import { html, nothing } from 'lit-html';
import { conNome, type Piano, priorita } from '../../shared/schema/piano.ts';
import type { App } from '../app.ts';
import { intestazione } from '../componenti/comuni.ts';
import { elenco } from '../componenti/elenco.ts';
import { suggerimenti } from '../componenti/suggerimenti.ts';

const PRIORITA_MASSIMA = 25;

const barre = ({ opp }: Piano) => {
  const voci = conNome(opp).toSorted((a, b) => priorita(b) - priorita(a));
  return voci.length
    ? html`<div class="bars">
        ${voci.map(
          (x) =>
            html`<div>
              <span>${x.n}</span
              ><span><u style="width:${(priorita(x) / PRIORITA_MASSIMA) * 100}%"></u></span
              ><span>${priorita(x)}</span>
            </div>`,
        )}
      </div>`
    : nothing;
};

export const vistaOpportunita = (app: App) =>
  html`${intestazione(app, 'Dove puoi crescere?', 'La priorità è impatto per probabilità, da 1 a 25.')}
  ${barre(app.store.piano)} ${elenco(app, 'opp')} ${suggerimenti(app, 'opp')}`;
