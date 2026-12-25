import { html } from 'lit-html';
import { named, type Plan } from '../../shared/schema/plan.ts';
import { ASSET_CATEGORIES } from '../../shared/schema/sections.ts';
import type { App } from '../app.ts';
import { stepHeader } from '../components/common.ts';
import { list } from '../components/itemList.ts';
import { suggestions } from '../components/suggestions.ts';

const coverage = ({ assets }: Plan) =>
  html`<div class="cover">
    ${ASSET_CATEGORIES.map((category) => {
      const items = named(assets).filter((x) => x.category === category.value);
      return html`<div class=${items.length ? '' : 'no'}>
        <b>${category.label}</b>${
          items.length
            ? items.map(
                (x) => html`<span>${x.name}${x.status === 'available' ? '' : ' (da ottenere)'}</span>`,
              )
            : 'Nessun asset'
        }
      </div>`;
    })}
  </div>`;

export const assetsView = (app: App) =>
  html`${stepHeader(app, 'Su cosa puoi contare?', 'Elenca ciò che hai già e ciò che devi procurarti. Le aree bordate in arancione sono scoperte.')}
  ${coverage(app.store.plan)} ${list(app, 'assets')} ${suggestions(app, 'assets')}`;
