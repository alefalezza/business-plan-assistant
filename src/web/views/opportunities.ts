import { html, nothing } from 'lit-html';
import { named, type Plan, priority } from '../../shared/schema/plan.ts';
import type { App } from '../app.ts';
import { stepHeader } from '../components/common.ts';
import { list } from '../components/itemList.ts';
import { suggestions } from '../components/suggestions.ts';

const MAX_PRIORITY = 25;

const bars = ({ opportunities }: Plan) => {
  const items = named(opportunities).toSorted((a, b) => priority(b) - priority(a));
  return items.length
    ? html`<div class="bars">
        ${items.map(
          (x) =>
            html`<div>
              <span>${x.name}</span
              ><span><u style="width:${(priority(x) / MAX_PRIORITY) * 100}%"></u></span
              ><span>${priority(x)}</span>
            </div>`,
        )}
      </div>`
    : nothing;
};

export const opportunitiesView = (app: App) =>
  html`${stepHeader(app, 'Dove puoi crescere?', 'La priorità è impatto per probabilità, da 1 a 25.')}
  ${bars(app.store.plan)} ${list(app, 'opportunities')} ${suggestions(app, 'opportunities')}`;
