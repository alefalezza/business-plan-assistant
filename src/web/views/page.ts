/* Struttura della pagina: testata, navigazione, passo aperto, punti da rivedere e finestre. */
import { html, nothing, type TemplateResult } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { examplePlan } from '../../shared/content/example.ts';
import { SCENARIOS } from '../../shared/domain/levers.ts';
import { verdict } from '../../shared/domain/verdict.ts';
import { euro } from '../../shared/formatting.ts';
import { BUSINESS_TYPES, type BusinessType, newPlan, type Plan } from '../../shared/schema/plan.ts';
import { STEPS, type Step } from '../../shared/steps.ts';
import { advisorPanel } from '../advisor/panel.ts';
import type { App } from '../app.ts';
import { issueList } from '../components/common.ts';
import { assetsView } from './assets.ts';
import { decisionsView } from './decisions.ts';
import { createEconomicsView } from './economics.ts';
import { ideaView } from './idea.ts';
import { marketView } from './market.ts';
import { opportunitiesView } from './opportunities.ts';
import { risksView } from './risks.ts';
import { scenariosView } from './scenarios.ts';
import { summaryView } from './summary.ts';
import { validationView } from './validation.ts';

const VIEWS: Record<Step, (app: App) => TemplateResult> = {
  idea: ideaView,
  market: marketView,
  assets: assetsView,
  opportunities: opportunitiesView,
  risks: risksView,
  economics: createEconomicsView(),
  scenarios: scenariosView,
  decisions: decisionsView,
  validation: validationView,
  summary: summaryView,
};
const OPEN_EXAMPLE = '+example';
/** Passi che riassumono tutto il piano: mostrano solo i punti critici, di ogni passo. */
const SUMMARY_STEPS: readonly Step[] = ['validation', 'summary'];

const planName = (plan: Plan) =>
  (plan.idea.name || 'Piano senza nome') + (plan.isExample ? ' (esempio)' : '');
const newPlanDialogElement = () => document.getElementById('new-plan') as HTMLDialogElement;

const planPicker = ({ store }: App) => {
  const { plan, plans } = store;
  const open = (e: Event) => {
    const id = (e.target as HTMLSelectElement).value;
    const chosen = id === OPEN_EXAMPLE ? examplePlan() : plans.find((p) => p.id === id);
    if (chosen) store.open(chosen);
  };
  return html`<select id="pick" aria-label="Piano aperto" @change=${open}>
    ${plans.map((p) => html`<option value=${p.id} .selected=${live(p === plan)}>${planName(p)}</option>`)}
    ${
      plans.some((p) => p.isExample && p.id === 'example')
        ? nothing
        : html`<option value=${OPEN_EXAMPLE}>Apri l’esempio</option>`
    }
  </select>`;
};

const deletePlan = ({ store, toasts }: App) => {
  const { name } = store.plan.idea;
  const undo = store.remove(examplePlan);
  toasts.show(`“${name || 'Piano'}” eliminato.`, undo);
};

const saveStatusText = ({ store }: App) => {
  const { plan, saveStatus } = store;
  if (saveStatus === 'conflict')
    return html`Questo piano è stato modificato in un’altra scheda. Quale copia vuoi tenere?
      <button class="btn" @click=${() => store.resolveConflict('local')}>Questa</button>
      <button class="btn" @click=${() => store.resolveConflict('remote')}>L’altra</button>`;
  const example = plan.isExample ? 'Esempio inventato: numeri, clienti e prove non sono reali. ' : '';
  if (saveStatus === 'error')
    return `${example}Salvataggio non riuscito: controlla che l’app sia avviata. Riprovo tra poco.`;
  if (!plan.updatedAt) return `${example}Crea un nuovo piano per usare i tuoi dati.`;
  return example + (saveStatus === 'saved' ? 'Salvato su questo computer.' : 'Salvataggio in corso.');
};

const header = (app: App) => {
  const { store, conversation } = app;
  const { plan, results } = store;
  const toggleAdvisor = () => {
    conversation.show(!conversation.isOpen);
    if (conversation.isOpen) document.getElementById('question')?.focus();
  };
  return html`<header class="band">
    <div class="wrap">
      <div class="top">
        <b>Assistente business plan</b>
        ${planPicker(app)}
        <button class="btn" id="new" @click=${() => newPlanDialogElement().showModal()}>Nuovo piano</button>
        <button class="btn" id="delplan" @click=${() => deletePlan(app)}>Elimina</button>
        <button class="btn ai" id="open-advisor" @click=${toggleAdvisor}>Consulente IA</button>
      </div>
      <div class="head">
        <div>
          <h1 id="name">${plan.idea.name || 'Piano senza nome'}</h1>
          <p id="verdict">${verdict(results)}</p>
        </div>
        <div class="figs" id="figs">
          ${
            results.computable
              ? SCENARIOS.map(
                  (s) =>
                    html`<div>
                      ${s.name}, cassa dopo 36 mesi<strong>${euro(results[s.key].finalCash)}</strong>
                    </div>`,
                )
              : nothing
          }
        </div>
      </div>
      <p class="note" id="status" role="status">${saveStatusText(app)}</p>
    </div>
  </header>`;
};

const navigation = ({ store }: App) => {
  const status = (step: Step) => {
    if (step === 'summary') return nothing;
    const openCount = store.openIssues(step).length;
    return openCount
      ? html`<i title="${openCount} da rivedere">${openCount}</i>`
      : html`<i class="ok">fatto</i>`;
  };
  return html`<nav id="nav" aria-label="Passi del piano">
    ${STEPS.map(
      ({ key, name }) =>
        html`<a href="#${key}" aria-current=${key === store.step ? 'step' : nothing}
          >${name}${status(key)}</a
        >`,
    )}
  </nav>`;
};

const reviewSidebar = ({ store }: App) => {
  const { step, outcomes } = store;
  const isSummary = SUMMARY_STEPS.includes(step);
  const issues = isSummary
    ? store.openIssues().filter((e) => e.severity === 'critical')
    : store.openIssues(step);
  return html`<aside id="aside" aria-label="Punti da rivedere">
    <h3>${isSummary ? 'Punti critici' : 'Da rivedere qui'}</h3>
    <ul>
      ${issues.length ? issueList(issues) : html`<li>Nessun punto aperto in questo passo.</li>`}
    </ul>
    <p class="note">
      ${outcomes.filter((e) => e.passed).length} controlli superati su ${outcomes.length} in tutto il piano. Sono
      regole pratiche, non una garanzia.
    </p>
  </aside>`;
};

const adjacentSteps = (step: Step) => {
  const index = STEPS.findIndex((p) => p.key === step);
  const previous = STEPS[index - 1];
  const following = STEPS[index + 1];
  return html`<div class="foot">
    ${
      previous
        ? html`<a class="btn" href="#${previous.key}">Indietro: ${previous.name}</a>`
        : html`<span></span>`
    }
    ${following ? html`<a class="btn pri" href="#${following.key}">Avanti: ${following.name}</a>` : nothing}
  </div>`;
};

const newPlanFromForm = ({ store }: App, e: SubmitEvent) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const data = new FormData(form);
  const plan = newPlan();
  plan.idea.name = String(data.get('name')).trim();
  plan.businessType = data.get('type') as BusinessType;
  newPlanDialogElement().close();
  form.reset();
  store.add(plan);
  location.hash = 'idea';
};

const newPlanDialog = (app: App) =>
  html`<dialog id="new-plan" aria-labelledby="dlg-t">
    <h2 id="dlg-t">Nuovo piano</h2>
    <form @submit=${(e: SubmitEvent) => newPlanFromForm(app, e)}>
      <label for="nn"
        >Nome del progetto<input id="nn" name="name" required maxlength="80" autocomplete="off"
      /></label>
      <label for="nt"
        >Tipo di attività<select id="nt" name="type">
          ${Object.entries(BUSINESS_TYPES).map(([k, name]) => html`<option value=${k}>${name}</option>`)}
        </select></label
      >
      <p class="lead" style="margin: 0">
        Il tipo cambia i suggerimenti pronti di asset, opportunità e rischi. Puoi modificarlo quando vuoi.
      </p>
      <div class="foot" style="margin: 0">
        <button type="button" class="btn" @click=${() => newPlanDialogElement().close()}>Annulla</button>
        <button class="btn pri">Crea il piano</button>
      </div>
    </form>
  </dialog>`;

const toast = ({ toasts }: App) => {
  const { current } = toasts;
  const undo = () => {
    current?.undo?.();
    toasts.close();
  };
  return html`<div id="toast" role="status" ?hidden=${!current}>
    <span>${current?.text}</span>
    ${current?.undo ? html`<button @click=${undo}>Annulla</button>` : nothing}
  </div>`;
};

export const page = (app: App) => {
  const { step } = app.store;
  return html`${header(app)}
    <div class="wrap lay">
      ${navigation(app)}
      <main id="main">${VIEWS[step](app)} ${adjacentSteps(step)}</main>
      ${reviewSidebar(app)}
    </div>
    ${advisorPanel(app)} ${toast(app)} ${newPlanDialog(app)}`;
};
