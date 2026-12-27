/* Pagina iniziale: i progetti salvati, l'esempio e la creazione di un progetto. */
import { html, nothing } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import { EXAMPLE_ID, examplePlan } from '../../shared/content/example.ts';
import { formatDay } from '../../shared/formatting.ts';
import { BUSINESS_TYPES, type BusinessType, newPlan, type Plan } from '../../shared/schema/plan.ts';
import type { App } from '../app.ts';
import { NOT_KEPT, SAVE_FAILED } from '../components/common.ts';
import { loadButton } from '../components/planFiles.ts';
import { downloadPlans, downloadProject } from '../importExport.ts';
import { recall, remember } from '../state/browserMemory.ts';

const EXAMPLE_HIDDEN = 'bpa-example-hidden';

const projectName = (plan: Plan) => plan.idea.name || 'Progetto senza nome';
const dialogElement = (id: string) => document.getElementById(id) as HTMLDialogElement;

const enter = ({ store }: App, plan: Plan) => {
  store.open(plan);
  location.hash = 'idea';
};

/** Il menu è sopra la pagina, fuori dalla card: va messo sotto il suo pulsante. */
const placeMenu = (e: ToggleEvent) => {
  if (e.newState !== 'open') return;
  const menu = e.target as HTMLElement;
  const button = document.querySelector(`[popovertarget="${menu.id}"]`);
  if (!button) return;
  const { right, bottom } = button.getBoundingClientRect();
  menu.style.left = `${Math.max(8, right + scrollX - menu.offsetWidth)}px`;
  menu.style.top = `${bottom + scrollY + 4}px`;
};

const projectMenu = (app: App, plan: Plan, askDelete: (plan: Plan) => void) => {
  const id = `menu-${plan.id}`;
  const choose = (action: () => void) => () => {
    document.getElementById(id)?.hidePopover();
    action();
  };
  return html`<button
      class="menu-button"
      popovertarget=${id}
      aria-label="Altre azioni per ${projectName(plan)}"
    >
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
        <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
    </button>
    <div class="menu" id=${id} popover @toggle=${placeMenu}>
      <button @click=${choose(() => downloadProject(app, plan))}>Scarica il progetto</button>
      <button class="danger" @click=${choose(() => askDelete(plan))}>Elimina</button>
    </div>`;
};

const projectCard = (app: App, plan: Plan, askDelete: (plan: Plan) => void) => {
  const saved = plan.updatedAt > 0;
  const copiedAt = app.protection.copiedAt(plan.id);
  return html`<li class="project">
    <div class="project-top">
      <h2>${projectName(plan)}</h2>
      ${projectMenu(app, plan, askDelete)}
    </div>
    <p class="project-summary">${plan.idea.summary}</p>
    <p class="project-info">
      ${plan.isExample ? 'Esempio con dati inventati' : BUSINESS_TYPES[plan.businessType]}
      ${saved ? html`<br />Modificato il ${formatDay(plan.updatedAt)}<br />${copiedAt ? `Copia scaricata il ${formatDay(copiedAt)}` : 'Copia mai scaricata'}` : nothing}
    </p>
    <button class="btn pri" aria-label="Accedi a ${projectName(plan)}" @click=${() => enter(app, plan)}>
      Accedi
    </button>
  </li>`;
};

const createFromForm = (app: App, e: SubmitEvent) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const data = new FormData(form);
  const plan = newPlan();
  plan.idea.name = String(data.get('name')).trim();
  plan.businessType = data.get('type') as BusinessType;
  dialogElement('new-plan').close();
  form.reset();
  app.store.add(plan);
  location.hash = 'idea';
};

const newProjectDialog = (app: App) =>
  html`<dialog id="new-plan" aria-labelledby="new-plan-title">
    <h2 id="new-plan-title">Nuovo progetto</h2>
    <form @submit=${(e: SubmitEvent) => createFromForm(app, e)}>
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
        <button type="button" class="btn" @click=${() => dialogElement('new-plan').close()}>Annulla</button>
        <button class="btn pri">Crea il progetto</button>
      </div>
    </form>
  </dialog>`;

const deleteDialog = (plan: Plan | null, remove: (plan: Plan) => void) => {
  const close = () => dialogElement('delete-plan').close();
  const confirm = () => {
    close();
    if (!plan) return;
    remove(plan);
    document.getElementById('new')?.focus(); // il pulsante da cui si era partiti non c'è più
  };
  return html`<dialog id="delete-plan" aria-labelledby="delete-plan-title">
    <h2 id="delete-plan-title">Eliminare “${plan && projectName(plan)}”?</h2>
    <p class="lead">Elimini tutto il progetto, compresa la conversazione con il consulente IA.${plan?.id === EXAMPLE_ID ? ' Potrai rimettere l’esempio originale dalla dashboard.' : nothing}</p>
    <div class="foot">
      <button class="btn" autofocus @click=${close}>Annulla</button>
      <button class="btn danger" @click=${confirm}>Elimina</button>
    </div>
  </dialog>`;
};

const statusText = ({ store, protection }: App) => {
  if (!protection.available) return NOT_KEPT;
  if (store.saveStatus === 'error') return SAVE_FAILED;
  return 'I progetti sono salvati solo in questo browser.';
};

/** Copie su file: sono l'unica difesa se i dati del browser vengono cancellati. */
const copies = (app: App, saved: Plan[]) => {
  const downloadAll = () => downloadPlans(app, `progetti ${new Date().toISOString().slice(0, 10)}`, saved);
  return html`<div class="chips copies">
    ${
      saved.length
        ? html`<button class="btn" @click=${downloadAll}>Scarica tutti i progetti</button>`
        : nothing
    }
    ${loadButton(app, 'Carica da un file')}
    ${
      saved.length
        ? html`<p class="note">
            ${app.protection.atRisk ? html`<b id="at-risk">Il browser può cancellare i progetti se manca spazio o non usi l’app da tempo: scarica una copia.</b>` : nothing}
            Il file non è cifrato e contiene anche le conversazioni con il consulente.
          </p>`
        : nothing
    }
  </div>`;
};

export const createDashboardView = () => {
  let toDelete: Plan | null = null;
  let exampleHidden = recall(EXAMPLE_HIDDEN) === 'yes';
  const hideExample = (hidden: boolean) => {
    exampleHidden = hidden;
    remember(EXAMPLE_HIDDEN, hidden ? 'yes' : 'no');
  };
  return (app: App) => {
    const { plans } = app.store;
    // L'esempio sta in fondo finché non viene eliminato; una volta modificato è un progetto come gli altri.
    const saved = plans.filter((p) => p.updatedAt > 0);
    const example = plans.find((p) => p.id === EXAMPLE_ID) ?? examplePlan();
    const exampleSaved = saved.includes(example);
    const cards = exampleSaved || exampleHidden ? saved : [...saved, example];
    const remove = (plan: Plan) => {
      const isExample = plan.id === EXAMPLE_ID;
      if (isExample) hideExample(true);
      const restore = app.store.remove(plan);
      app.toasts.show(`“${projectName(plan)}” eliminato.`, () => {
        if (isExample) hideExample(false);
        restore();
      });
    };
    const restoreExample = () => {
      hideExample(false);
      app.redraw();
    };
    const askDelete = (plan: Plan) => {
      toDelete = plan;
      app.redraw();
      dialogElement('delete-plan').showModal();
    };
    return html`<header class="band">
        <div class="wrap">
          <div class="top"><b>Assistente business plan</b></div>
          <h1>I tuoi progetti</h1>
          <p class="note" id="status" role="status">${statusText(app)}</p>
        </div>
      </header>
      <main id="main" class="wrap dashboard">
        <ul class="projects">
          <li>
            <button class="new-project" id="new" @click=${() => dialogElement('new-plan').showModal()}>
              <span aria-hidden="true">+</span>Nuovo progetto
            </button>
          </li>
          ${repeat(
            cards,
            (p) => p.id,
            (p) => projectCard(app, p, askDelete),
          )}
        </ul>
        ${copies(app, saved)}
        ${
          exampleHidden && !exampleSaved
            ? html`<button class="btn restore-example" @click=${restoreExample}>Rimetti l’esempio</button>`
            : nothing
        }
      </main>
      ${newProjectDialog(app)} ${deleteDialog(toDelete, remove)}`;
  };
};
