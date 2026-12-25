import { html, nothing } from 'lit-html';
import { type Unconfirmed, unconfirmed } from '../../shared/domain/unconfirmed.ts';
import { euro, formatDate } from '../../shared/formatting.ts';
import { named, type Plan, readPath } from '../../shared/schema/plan.ts';
import { proposableField } from '../../shared/schema/proposableFields.ts';
import { type Item, SECTIONS } from '../../shared/schema/sections.ts';
import { STEPS } from '../../shared/steps.ts';
import type { App } from '../app.ts';
import { figures, issueList, stepHeader } from '../components/common.ts';
import { planFields } from '../components/fields.ts';
import { gatePanel } from '../components/gatePanel.ts';
import { list } from '../components/itemList.ts';
import { confirmField, confirmItem } from '../planActions.ts';

/** Che cosa si può comprare se la prova riesce: spesa, importo o entrambi. */
export const unlockedSpending = ({ unlocks, unlockedAmount }: Item<'hypotheses'>) =>
  [unlocks.trim(), unlockedAmount === null ? '' : euro(unlockedAmount)].filter(Boolean).join(' ');

const register = (plan: Plan) => {
  const hypotheses = named(plan.hypotheses);
  const count = (basis: Item<'hypotheses'>['basis']) => hypotheses.filter((x) => x.basis === basis).length;
  return hypotheses.length
    ? html`<div class="box">
        ${figures([
          { label: 'Fatti', value: count('fact') },
          { label: 'Stime', value: count('estimate') },
          { label: 'Ipotesi', value: count('hypothesis') },
        ])}
      </div>`
    : nothing;
};

const testFirst = (plan: Plan) => {
  const cost = (x: Item<'hypotheses'>) => x.cost ?? Number.MAX_VALUE;
  const hypotheses = named(plan.hypotheses)
    .filter((x) => x.importance !== '1' && (x.outcome === 'pending' || x.outcome === 'running'))
    .sort((a, b) => Number(b.importance) - Number(a.importance) || cost(a) - cost(b));
  if (!hypotheses.length) return nothing;
  const details = (x: Item<'hypotheses'>) =>
    [
      x.cost === null ? 'costo da indicare' : `costo ${euro(x.cost)}`,
      x.dueDate ? `entro il ${formatDate(x.dueDate)}` : 'scadenza da indicare',
      unlockedSpending(x) && `sblocca: ${unlockedSpending(x)}`,
    ]
      .filter(Boolean)
      .join(', ');
  return html`<h3>Da provare per prime</h3>
    <ol class="test-order">
      ${hypotheses.map((x) => html`<li><b>${x.name}</b>${details(x)}</li>`)}
    </ol>`;
};

const unconfirmedProposals = (app: App) => {
  const { plan } = app.store;
  const proposals = unconfirmed(plan);
  if (!proposals.length) return nothing;
  const describe = (x: Unconfirmed) =>
    x.type === 'field'
      ? {
          title: proposableField(x.path)?.label,
          text: readPath(plan, x.path),
          confirm: () => confirmField(app, x.path),
        }
      : {
          title: x.item.name || 'Senza nome',
          text: SECTIONS[x.section].name,
          confirm: () => confirmItem(app, x.item),
        };
  return html`<h3>Proposte dell’IA da verificare</h3>
    <p class="lead" style="margin-top:0">
      Sono nel piano, ma restano ipotesi. Controlla la fonte o il calcolo, poi confermale.
    </p>
    <ul class="to-confirm">
      ${proposals.map(describe).map(
        ({ title, text, confirm }) =>
          html`<li>
            <span><b>${title}</b>${text}</span
            ><button class="btn" @click=${confirm}>Ho verificato</button>
          </li>`,
      )}
    </ul>`;
};

const allIssues = ({ store }: App) => {
  const groups = STEPS.map((step) => ({ ...step, issues: store.openIssues(step.key) })).filter(
    (g) => g.issues.length,
  );
  return groups.length
    ? groups.map(
        (g) =>
          html`<p style="margin-top:20px">
              <a href="#${g.key}" style="color:inherit;font-weight:600">${g.name}</a>
            </p>
            <ul class="find">
              ${issueList(g.issues)}
            </ul>`,
      )
    : html`<p>Nessun punto aperto. Fai rileggere il piano a qualcuno che non conosce l’idea.</p>`;
};

export const validationView = (app: App) => {
  const { numberField, textArea } = planFields(app);
  const { plan } = app.store;
  return html`${stepHeader(app, 'Cosa devi ancora dimostrare?', 'Il registro raccoglie le affermazioni da cui dipende il piano. È un fatto se hai una prova, una stima se hai un calcolo, un’ipotesi se è solo un’idea tua o dell’IA. Verifica per prime quelle decisive e poco costose da provare.')}
    ${register(plan)} ${testFirst(plan)} ${list(app, 'hypotheses')} ${unconfirmedProposals(app)}
    <h3>Critiche ricevute</h3>
    <p class="lead" style="margin-top:0">
      Fai leggere il <a href="#summary">riepilogo</a> ad almeno tre persone: un esperto del settore, un
      commercialista e uno scettico. Le critiche simulate dall’IA aiutano a prepararti, ma non contano come
      lettori.
    </p>
    ${list(app, 'objections')}
    ${gatePanel(
      app,
      'objections',
      html`${numberField('gates.objections.readers', 'Persone che hanno criticato il piano', undefined, 'full')}
      ${textArea('idea.request', 'La richiesta in una frase', 'Che cosa chiedi, per farne che cosa e che cosa offri in cambio.')}`,
    )}
    <h3>Tutti i punti da rivedere</h3>
    ${allIssues(app)}`;
};
