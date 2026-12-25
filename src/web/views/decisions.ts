import { html } from 'lit-html';
import type { App } from '../app.ts';
import { bootstrapFormalities } from '../components/bootstrapPanels.ts';
import { stepHeader } from '../components/common.ts';
import { list } from '../components/itemList.ts';

export const decisionsView = (app: App) =>
  html`${stepHeader(app, 'Cosa hai deciso, e perché?', 'Registra le scelte, le alternative scartate e cosa ti farebbe cambiare idea. Così le ritrovi quando le condizioni cambiano.')}
  ${list(app, 'decisions')} ${bootstrapFormalities(app)}`;
