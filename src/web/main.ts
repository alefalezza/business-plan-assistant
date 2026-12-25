/* Avvio dell'app nel browser. */
import './style.css';
import { render } from 'lit-html';
import { EXAMPLE_ID, examplePlan } from '../shared/content/example.ts';
import type { ServerStatus } from '../shared/protocol.ts';
import { type Plan, parsePlan } from '../shared/schema/plan.ts';
import { isStep } from '../shared/steps.ts';
import { createConversation } from './advisor/conversation.ts';
import { followConversation } from './advisor/panel.ts';
import { type App, DASHBOARD } from './app.ts';
import { createChart } from './components/chart.ts';
import { loadPlans, plansApi } from './saving/api.ts';
import { createSaveQueue } from './saving/saveQueue.ts';
import { recall, remember } from './state/browserMemory.ts';
import { createStore } from './state/store.ts';
import { createToasts } from './state/toasts.ts';
import { page } from './views/page.ts';

const LAST_OPENED = 'bpa-last-plan';

const enableAdvisor = async ({ conversation }: App) => {
  const response = await fetch('/api/status');
  const status: ServerStatus = await response.json();
  if (status.ai) conversation.configure(status.model);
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

  const queue = createSaveQueue({ transport: plansApi, onChange: redraw });
  let saved: Plan[] = [];
  let loaded = true;
  try {
    saved = (await loadPlans()).map(({ plan, version }) => {
      const parsed = parsePlan(plan);
      queue.register(parsed.id, version);
      return parsed;
    });
  } catch (error) {
    console.error(error);
    loaded = false;
  }

  const last = recall(LAST_OPENED);
  const initial = saved.find((p) => p.id === last) ?? (last === EXAMPLE_ID ? examplePlan() : undefined);
  const store = createStore({ queue, initial, plans: saved, remember: (id) => remember(LAST_OPENED, id) });
  const toasts = createToasts(redraw);
  const conversation = createConversation({ store, toasts, redraw });
  app = { store, toasts, conversation, chart: createChart(redraw), plansLoaded: loaded, redraw };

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
    if (queue.onClose()) e.preventDefault();
  });
  changePage();
  if (!loaded)
    toasts.show(
      'Non riesco a leggere i piani salvati: controlla che l’app sia avviata e ricarica la pagina.',
    );
  // Se il consulente non risponde, il resto dell'app funziona lo stesso.
  await enableAdvisor(app).catch(console.error);
};

void start();
