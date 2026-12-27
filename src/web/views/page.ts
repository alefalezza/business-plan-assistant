/* La pagina: dashboard, oppure progetto con testata, navigazione, passo aperto e punti da rivedere. */
import { html, nothing, type TemplateResult } from 'lit-html';
import { SCENARIOS } from '../../shared/domain/levers.ts';
import { verdict } from '../../shared/domain/verdict.ts';
import { euro } from '../../shared/formatting.ts';
import { STEPS, type Step } from '../../shared/steps.ts';
import { advisorPanel } from '../advisor/panel.ts';
import { type App, DASHBOARD } from '../app.ts';
import { issueList, NOT_KEPT, SAVE_FAILED } from '../components/common.ts';
import { importDialog } from '../components/planFiles.ts';
import { downloadProject } from '../importExport.ts';
import { assetsView } from './assets.ts';
import { createDashboardView } from './dashboard.ts';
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
const dashboardView = createDashboardView();
/** Passi che riassumono tutto il piano: mostrano solo i punti critici, di ogni passo. */
const SUMMARY_STEPS: readonly Step[] = ['validation', 'summary'];

const saveStatusText = ({ store, protection }: App) => {
  const { plan, saveStatus } = store;
  if (saveStatus === 'conflict')
    return html`Questo piano è stato modificato in un’altra scheda. Quale copia vuoi tenere?
      <button class="btn" @click=${() => store.resolveConflict('local')}>Questa</button>
      <button class="btn" @click=${() => store.resolveConflict('remote')}>L’altra</button>`;
  const example = plan.isExample ? 'Esempio inventato: numeri, clienti e prove non sono reali. ' : '';
  if (!protection.available) return example + NOT_KEPT;
  if (saveStatus === 'error') return example + SAVE_FAILED;
  if (!plan.updatedAt) return `${example}Crea un progetto dalla dashboard per usare i tuoi dati.`;
  return example + (saveStatus === 'saved' ? 'Salvato in questo browser.' : 'Salvataggio in corso.');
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
        <a class="btn" href="#${DASHBOARD}">Dashboard</a>
        <button class="btn" id="download-project" @click=${() => downloadProject(app, plan)}>
          Scarica il progetto
        </button>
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

/** Resta visibile finché la persona non sceglie: aggiornare ricarica la pagina. */
const updateNotice = ({ update }: App) =>
  update
    ? html`<div id="update" role="status">
        <span>È pronta una nuova versione dell’app.</span>
        <button class="btn" @click=${update}>Aggiorna ora</button>
      </div>`
    : nothing;

const project = (app: App) => {
  const { step } = app.store;
  return html`${header(app)}
    <div class="wrap lay">
      ${navigation(app)}
      <main id="main">${VIEWS[step](app)} ${adjacentSteps(step)}</main>
      ${reviewSidebar(app)}
    </div>
    ${advisorPanel(app)}`;
};

export const page = (app: App) =>
  html`${updateNotice(app)} ${app.store.onDashboard ? dashboardView(app) : project(app)} ${importDialog(app)} ${toast(app)}`;
