import { html } from 'lit-html';
import { conNome, type Piano } from '../../shared/schema/piano.ts';
import { CATEGORIE_ASSET } from '../../shared/schema/sezioni.ts';
import type { App } from '../app.ts';
import { intestazione } from '../componenti/comuni.ts';
import { elenco } from '../componenti/elenco.ts';
import { suggerimenti } from '../componenti/suggerimenti.ts';

const copertura = ({ asset }: Piano) =>
  html`<div class="cover">
    ${CATEGORIE_ASSET.map((categoria) => {
      const voci = conNome(asset).filter((x) => x.c === categoria);
      return html`<div class=${voci.length ? '' : 'no'}>
        <b>${categoria}</b>${
          voci.length
            ? voci.map((x) => html`<span>${x.n}${x.s === 'Disponibile' ? '' : ' (da ottenere)'}</span>`)
            : 'Nessun asset'
        }
      </div>`;
    })}
  </div>`;

export const vistaAsset = (app: App) =>
  html`${intestazione(app, 'Su cosa puoi contare?', 'Elenca ciò che hai già e ciò che devi procurarti. Le aree bordate in arancione sono scoperte.')}
  ${copertura(app.store.piano)} ${elenco(app, 'asset')} ${suggerimenti(app, 'asset')}`;
