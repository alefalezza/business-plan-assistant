import { html } from 'lit-html';
import { ADJUSTED_SCENARIOS, LEVERS, leverLabel, SCENARIOS } from '../../shared/domain/levers.ts';
import { assessStopPlan } from '../../shared/domain/stopPlan.ts';
import { euro } from '../../shared/formatting.ts';
import type { App } from '../app.ts';
import { figures, noNumbers, stepHeader } from '../components/common.ts';
import { bindPath, numberInput, planFields } from '../components/fields.ts';
import { gatePanel } from '../components/gatePanel.ts';
import { breakingPointsTable, comparisonTable } from '../components/tables.ts';

const adjustments = (app: App) =>
  html`<div class="scroll">
    <table>
      <thead>
        <tr>
          <th>Ipotesi</th>
          <th>Worst</th>
          <th>Best</th>
        </tr>
      </thead>
      <tbody>
        ${LEVERS.map((lever) => {
          const label = leverLabel(lever);
          return html`<tr>
            <td>${label}</td>
            ${ADJUSTED_SCENARIOS.map(
              (s) =>
                html`<td>
                  ${numberInput(bindPath(app, `scenarios.${s}.${lever.key}`), `${label}, ${s} case`)}
                </td>`,
            )}
          </tr>`;
        })}
      </tbody>
    </table>
  </div>`;

const leverWeights = ({ store }: App) => {
  const { weights } = store.results;
  const maximum = Math.max(1, weights[0]?.cashLost ?? 0);
  return html`<div class="bars">
    ${weights.map(({ lever, cashLost }) => {
      const width = Math.max(0, (cashLost / maximum) * 100);
      return html`<div>
        <span>${lever.name}</span><span><u style="width:${width}%;background:var(--w)"></u></span
        ><span>${euro(-cashLost)}</span>
      </div>`;
    })}
  </div>`;
};

const possibleLoss = ({ store }: App) => {
  const { plan, results } = store;
  const maxLoss = plan.goals.maxLoss;
  return html`<div class="box loss">
    <p class="lead" style="margin-top:0">
      Capitale versato, debito da restituire e IVA da versare, meno la cassa rimasta, nel mese peggiore. Non
      conta quanto ricaveresti dai beni usati, i crediti da incassare, l’IVA a credito e le fatture o imposte
      ancora da pagare.
    </p>
    ${figures([
      ...SCENARIOS.map((s) => ({ label: s.name, value: euro(results[s.key].peakLoss) })),
      { label: 'La tua perdita massima', value: maxLoss === null ? 'da indicare' : euro(maxLoss) },
    ])}
    <p>${assessStopPlan(plan, results).text}</p>
  </div>`;
};

export const scenariosView = (app: App) => {
  const { numberField, textArea } = planFields(app);
  const { plan, results } = app.store;
  const ifComputable = (view: () => unknown) => (results.computable ? view() : noNumbers);
  return html`${stepHeader(app, 'E se va male? E se va bene?', 'Ogni scenario cambia le ipotesi del caso base. Nel worst case peggiora tutto insieme: serve a decidere quando fermarti, non è la somma da avere in banca. I valori iniziali sono una proposta: adattali alla tua attività.')}
    <div class="leg">
      <span style="--c:var(--w)">Worst case</span><span style="--c:var(--b)">Caso base</span
      ><span style="--c:var(--g)">Best case</span>
    </div>
    ${app.chart(results)}
    <h3>Confronto</h3>
    ${ifComputable(() => comparisonTable(results))}
    <h3>Variazioni rispetto al caso base</h3>
    ${adjustments(app)}
    <h3>Dove si rompe il piano</h3>
    <p class="lead" style="margin-top:0">
      Per ogni voce, il primo peggioramento che da solo porta la cassa sotto zero. In alto quelle con meno
      margine rispetto al tuo worst case. Chiediti quanto è plausibile ciascuna.
    </p>
    ${ifComputable(() => breakingPointsTable(plan, results))}
    <h3>Quale leva pesa di più</h3>
    <p class="lead" style="margin-top:0">
      Quanto scende la cassa minima se una sola voce peggiora del 10%. Dedica il tempo alle prime due o tre.
    </p>
    ${ifComputable(() => leverWeights(app))}
    <h3>Quando ti fermi</h3>
    ${ifComputable(() => possibleLoss(app))}
    <div class="g2">
      ${numberField('scenarios.stopCash', 'Cassa sotto la quale ti fermi (€)', 'Decidila ora: a metà strada è molto più difficile.', 'full')}
      ${textArea('scenarios.contingencyPlan', 'Cosa fai se si avvicina il worst case', 'Cosa tagli, cosa rinvii, a chi chiedi denaro e come chiudi se raggiungi la soglia.')}
    </div>
    ${gatePanel(app, 'finances')}`;
};
