import { html } from 'lit-html';
import { HIGH_PRIORITY, MEDIUM_PRIORITY } from '../../shared/domain/thresholds.ts';
import { type Plan, priority } from '../../shared/schema/plan.ts';
import type { App } from '../app.ts';
import { stepHeader } from '../components/common.ts';
import { list } from '../components/itemList.ts';
import { suggestions } from '../components/suggestions.ts';

const LEVELS = [1, 2, 3, 4, 5];
const color = (weight: number) => (weight >= HIGH_PRIORITY ? 'h' : weight >= MEDIUM_PRIORITY ? 'm' : '');

const matrix = ({ risks }: Plan) => {
  const numbered = risks.map((risk, i) => ({ risk, position: i + 1 }));
  const cell = (impact: number, probability: number) =>
    html`<div class=${color(impact * probability)}>
      ${numbered
        .filter(
          ({ risk: r }) =>
            Number(r.impact) === impact && Number(r.probability) === probability && r.name.trim(),
        )
        .map(({ risk, position }) => html`<b title=${risk.name}>${position}</b>`)}
    </div>`;
  const axis = (text: unknown) => html`<div class="ax">${text}</div>`;
  return html`<p class="note" style="margin:0 0 6px">
      In verticale l’impatto, in orizzontale la probabilità. I numeri seguono l’ordine dell’elenco.
    </p>
    <div class="mx">
      ${LEVELS.toReversed().map((i) => html`${axis(i)}${LEVELS.map((p) => cell(i, p))}`)}
      ${axis('')}${LEVELS.map(axis)}
    </div>
    <ol style="padding-left:22px;font-size:15px">
      ${risks.map((x) => html`<li>${x.name || 'Senza nome'}: ${priority(x)} su 25</li>`)}
    </ol>`;
};

export const risksView = (app: App) =>
  html`${stepHeader(app, 'Cosa può andare storto?', 'I rischi in alto a destra pesano di più e vogliono una contromisura e un segnale d’allarme.')}
    ${matrix(app.store.plan)}
    <div style="height:24px"></div>
    ${list(app, 'risks')} ${suggestions(app, 'risks')}`;
