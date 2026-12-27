/* Avvio dell'app nel browser. */
import './style.css';
import { render } from 'lit-html';
import { EXAMPLE_ID, examplePlan } from '../shared/content/example.ts';
import type { Plan } from '../shared/schema/plan.ts';
import { isStep } from '../shared/steps.ts';
import { createConversation } from './advisor/conversation.ts';
import { followConversation } from './advisor/panel.ts';
import { createAdvisorSettings, createMemory } from './advisor/settings.ts';
import { type App, DASHBOARD } from './app.ts';
import { createChart } from './components/chart.ts';
import { createPlanImport } from './planImport.ts';
import { createBrowserPlans, createMemoryPlans, type PlanArchive } from './saving/browserPlans.ts';
import { createProtection } from './saving/protection.ts';
import { createSaveQueue } from './saving/saveQueue.ts';
import { recall, remember } from './state/browserMemory.ts';
import { createStore } from './state/store.ts';
import { createToasts } from './state/toasts.ts';
import { watchForUpdates } from './updates.ts';
import { page } from './views/page.ts';

const LAST_OPENED = 'bpa-last-plan';

/** Apre l'archivio del browser; se non è disponibile l'app funziona lo stesso, ma non conserva nulla. */
const openArchive = async () => {
  const archive: PlanArchive = createBrowserPlans();
  try {
    return { archive, available: true, saved: await archive.load() };
  } catch (error) {
    console.warn('Archivio del browser non disponibile:', error);
    return { archive: createMemoryPlans(), available: false, saved: [] };
  }
};

const start = async () => {
  const root = document.getElementById('app') as HTMLElement;
  let app: App | null = null;
  const redraw = () => {
    const current = app;
    if (!current) return;
    document.body.classList.toggle('chat', current.conversation.isOpen && !current.store.onDashboard);
    followConversation(() => render(page(current), root));
  };

  const { archive, available, saved: rows } = await openArchive();
  const protection = createProtection({ archive, available, onChange: redraw });
  const queue = createSaveQueue({
    transport: {
      async save(plan, version) {
        const created = await archive.save(plan, version);
        void protection.request();
        return created;
      },
      remove: archive.remove,
    },
    onChange: redraw,
  });
  for (const { plan, version } of rows) queue.register(plan.id, version);
  const saved: Plan[] = rows.map(({ plan }) => plan);

  const last = recall(LAST_OPENED);
  const initial = saved.find((p) => p.id === last) ?? (last === EXAMPLE_ID ? examplePlan() : undefined);
  const store = createStore({ queue, initial, plans: saved, remember: (id) => remember(LAST_OPENED, id) });
  const toasts = createToasts(redraw);
  const advisorSettings = createAdvisorSettings({
    lasting: createMemory(() => localStorage),
    session: createMemory(() => sessionStorage),
    onChange: redraw,
  });
  const conversation = createConversation({ store, toasts, redraw, settings: advisorSettings });
  app = {
    store,
    toasts,
    conversation,
    advisorSettings,
    chart: createChart(redraw),
    protection,
    planImport: createPlanImport({ store, toasts, redraw }),
    redraw,
  };

  const changePage = () => {
    const anchor = location.hash.slice(1);
    const wasOnDashboard = store.onDashboard;
    if (!isStep(anchor) || !store.hasOpenPlan) {
      if (anchor !== DASHBOARD) history.replaceState(null, '', `#${DASHBOARD}`);
      store.showDashboard();
      scrollTo(0, 0);
      return;
    }
    store.goTo(anchor);
    if (wasOnDashboard) scrollTo(0, 0);
    const navigation = document.getElementById('nav');
    const current = navigation?.querySelector<HTMLElement>('[aria-current]');
    if (navigation && current) navigation.scrollLeft = current.offsetLeft - 60;
    const layoutTop = document.querySelector<HTMLElement>('.lay')?.offsetTop ?? 0;
    if (scrollY > layoutTop) scrollTo(0, layoutTop);
  };
  store.subscribe(redraw);
  addEventListener('hashchange', changePage);
  addEventListener('beforeunload', (e) => {
    const unsaved = queue.onClose();
    if (unsaved || (!available && store.plans.some((p) => p.updatedAt > 0))) e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void queue.flush();
  });
  changePage();
  void protection.check();
  watchForUpdates(app, queue).catch((error) => console.warn('Uso senza rete non disponibile:', error));
};

// Dentro un'altra pagina, che potrebbe ingannare chi clicca, l'app non parte.
if (window.top === window.self) void start();
else document.body.textContent = 'Apri l’app in una finestra propria.';
