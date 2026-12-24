import { html } from 'lit-html';
import type { App } from '../app.ts';
import { intestazione } from '../componenti/comuni.ts';
import { elenco } from '../componenti/elenco.ts';

export const vistaDecisioni = (app: App) =>
  html`${intestazione(app, 'Cosa hai deciso, e perché?', 'Registra le scelte, le alternative scartate e cosa ti farebbe cambiare idea. Così le ritrovi quando le condizioni cambiano.')}
  ${elenco(app, 'dec')}`;
